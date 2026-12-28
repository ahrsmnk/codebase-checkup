import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { browserPlaces, makePdfs } from '../skills/codebase-checkup/scripts/make-pdf.mjs'

const SCRIPT = fileURLToPath(new URL('../skills/codebase-checkup/scripts/build-report.mjs', import.meta.url))
const REPORTS = { 'REPORT.md': '# Report\n', 'SUMMARY.md': '# Summary\n' }
const PRINTS = "require('fs').writeFileSync(process.argv.find((a) => a.startsWith('--print-to-pdf=')).slice(15), '%PDF-1.4 made by ' + __filename + ' %%EOF')"

const newFolder = () => mkdtempSync(join(tmpdir(), 'audit-'))

function fakeBrowser(code) {
  const file = join(newFolder(), 'browser.cjs')
  writeFileSync(file, `#!${process.execPath}\n${code}\n`, { mode: 0o755 })
  return file
}

test('Windows: Chrome, then Edge, in all usual folders', () => {
  const places = browserPlaces('win32', { ProgramFiles: 'C:\\Program Files', 'ProgramFiles(x86)': 'C:\\Program Files (x86)', LOCALAPPDATA: 'C:\\Users\\x\\AppData\\Local' }, 'C:\\Users\\x')
  const chrome = places.indexOf('C:\\Users\\x\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe')
  const edge = places.indexOf('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe')
  assert.ok(chrome >= 0 && chrome < edge)
})

test('CHROME_PATH comes first', () => {
  assert.equal(browserPlaces('linux', { CHROME_PATH: '/my/browser', PATH: '/bin' }, '/home/x')[0], '/my/browser')
})

test('when a browser fails or writes nothing, the next one makes the PDF files', () => {
  const folder = newFolder()
  const works = fakeBrowser(PRINTS)
  const { made, problems } = makePdfs(REPORTS, folder, ['/no/such/browser', fakeBrowser('process.exit(3)'), fakeBrowser(''), works])
  assert.deepEqual(made, [join(folder, 'REPORT.pdf'), join(folder, 'SUMMARY.pdf')])
  assert.ok(readFileSync(made[0], 'utf8').includes(works))
  assert.match(problems[0], /code 3/)
  assert.match(problems[1], /no complete PDF/)
})

test('without a browser that works, there is a reason and no error', () => {
  assert.match(makePdfs(REPORTS, newFolder(), []).problems.join(), /no Chrome, Edge/)
  const { made, problems } = makePdfs(REPORTS, newFolder(), [fakeBrowser('process.exit(1)')])
  assert.deepEqual([made.length, problems.length], [0, 1])
})

test('the script makes the PDF files by default, and removes old ones with --no-pdf', () => {
  const folder = newFolder()
  writeFileSync(join(folder, 'README.md'), '# Audit of x\n\n2030-01-01.\n\n## Goal and answer\n\nNo.\n')
  const run = (...args) => execFileSync(process.execPath, [SCRIPT, folder, ...args], { encoding: 'utf8', env: { ...process.env, CHROME_PATH: fakeBrowser(PRINTS) } })
  assert.match(run(), /REPORT\.pdf\n.*SUMMARY\.pdf\n$/)
  assert.ok(existsSync(join(folder, 'REPORT.pdf')))
  run('--no-pdf')
  assert.ok(!existsSync(join(folder, 'REPORT.pdf')))
  assert.ok(existsSync(join(folder, 'REPORT.md')))
})
