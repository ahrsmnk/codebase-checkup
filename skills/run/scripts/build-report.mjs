#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { areaLabels, isOpen, markdownFiles, readFindings, SEVERITIES } from './check-report.mjs'
import { toHtml } from './markdown-to-html.mjs'

const PARTS_OF_THE_SUMMARY = ['Goal and answer', 'Largest risks', 'What to do first', 'Effort', 'Decisions for you', 'Counts', 'Not checked']
const FIELDS = ['Effect', 'Fix', 'Evidence', 'Proof', 'Task']
const SECTION_OF_FILE = { FINDINGS: 'findings', PLAN: 'plan', DECISIONS: 'decisions', DETAILS: 'everything-that-was-not-checked' }
const SCALE = `| Severity | Meaning |
| :--- | :--- |
| Critical | It causes loss now, or anybody without an account can cause it |
| High | It can cause a money error, data loss, access to data of others, or a failure that nobody sees |
| Medium | A real defect or risk with a limited effect |
| Low | A small effect, or a condition that is not present today |

**Proof** says how the audit knows it. \`Test\`: a test showed it. \`Command\`: the output of a tool shows it. \`Code\`: the lines show it. \`Verify\`: it is probable, but somebody must check it.`
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g
const DETAILS_LINK = /\s*\[Details\]\(DETAILS\.md\)/g
const PATHS_OF_THIS_COMPUTER = [homedir(), tmpdir(), '/private/tmp/', '/var/folders/', '.cache/project-audit']
const CHROME_PLACES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
]
const PDF_TIME_LIMIT = 60_000

function anchorOf(heading) {
  return heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
}

function headingsOf(text) {
  return [...text.matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) => heading)
}

function linkInside(text) {
  const anchors = new Set(headingsOf(text).map(anchorOf))
  return text.replace(LINK, (link, label, target) => {
    if (/^https?:/.test(target)) return link
    const [file, anchor = ''] = target.split('#')
    const section = SECTION_OF_FILE[basename(file, '.md').split('-')[0]]
    const found = [anchor, anchorOf(label), section].find((candidate) => candidate && anchors.has(candidate))
    return found ? `[${label}](#${found})` : label
  })
}

function parts(lines) {
  const starts = lines.flatMap((line, index) => (/^## /.test(line) ? [index] : []))
  return {
    head: lines.slice(0, starts[0]).join('\n').trim(),
    sections: starts.map((start, position) => ({ name: lines[start].slice(3).trim(), text: lines.slice(start + 1, starts[position + 1]).join('\n').trim() }))
  }
}

function deeper(text) {
  return text.replace(/^(#{1,5}) /gm, '$1# ')
}

function withoutTitle(lines) {
  return lines.join('\n').replace(/^\s*# .+\n/, '').trim()
}

function findingText({ id, title, severity, fields }, labels) {
  const status = /^Open/i.test(fields.Status ?? '') ? [] : [`- **Status**: ${fields.Status}`]
  const rows = FIELDS.filter((field) => fields[field]?.trim()).map((field) => `- **${field}**: ${fields[field].trim()}`)
  const prefix = id.split('-')[0]
  return [`#### ${id}`, '', `**${title}** (${labels[prefix] ?? prefix}, ${severity.toLowerCase()})`, '', ...status, ...rows].join('\n')
}

function findingsText(findings) {
  const labels = areaLabels()
  const open = findings.filter(isOpen)
  const closed = findings.length - open.length
  const groups = SEVERITIES.flatMap((severity) => {
    const group = open.filter((finding) => finding.severity === severity)
    return group.length === 0 ? [] : [`### ${severity[0]}${severity.slice(1).toLowerCase()}`, ...group.map((finding) => findingText(finding, labels))]
  })
  return [...(closed > 0 ? [`${closed} closed findings are not in this report.`] : []), ...groups].join('\n\n') || 'None.'
}

function planTable(lines) {
  const table = lines.filter((line) => /^\|/.test(line))
  return table.length === 0 ? 'None.' : table.join('\n')
}

function notChecked(lines) {
  const start = lines.findIndex((line) => /^#{1,6} (?:\d+\.\s*)?Not checked/i.test(line))
  if (start === -1) return 'None.'
  const next = lines.findIndex((line, index) => index > start && /^#{1,6} /.test(line))
  return lines.slice(start + 1, next === -1 ? undefined : next).join('\n').trim()
}

export function buildReports(folder) {
  const files = markdownFiles(folder)
  const linesOf = (name) => files.find((file) => file.name === name)?.lines ?? []
  if (linesOf('README.md').length === 0) throw new Error(`no README.md of an audit in ${folder}`)
  const { head, sections } = parts(linesOf('README.md').join('\n').replace(DETAILS_LINK, '').split('\n'))
  const show = (wanted) => wanted.map(({ name, text }) => `## ${name}\n\n${text}`)
  const report = [
    head,
    '**Confidential.** This report describes open problems and where they are in the code. Share it only with people who fix them or are responsible for them.',
    ...show(sections),
    `## Findings\n\n${SCALE}\n\n${findingsText(readFindings(files))}`,
    `## Plan\n\n${planTable(linesOf('PLAN.md'))}`,
    ...(linesOf('DECISIONS.md').length === 0 ? [] : [`## Decisions\n\n${deeper(withoutTitle(linesOf('DECISIONS.md')))}`]),
    `## Everything that was not checked\n\n${notChecked(linesOf('DETAILS.md'))}`
  ].join('\n\n')
  const summary = [
    head,
    '**Confidential.** This summary describes open problems. The full report explains each code, such as SEC-01, with its evidence and its fix.',
    ...show(sections.filter(({ name }) => PARTS_OF_THE_SUMMARY.includes(name)))
  ].join('\n\n')
  return {
    'REPORT.md': `${linkInside(report)}\n`,
    'SUMMARY.md': `${summary.replace(LINK, (link, label, target) => (/^https?:/.test(target) ? link : label))}\n`
  }
}

export function privatePaths(reports) {
  return Object.entries(reports).flatMap(([name, text]) =>
    text.split('\n').flatMap((line) => {
      const path = PATHS_OF_THIS_COMPUTER.find((candidate) => line.includes(candidate))
      return path ? [`${name}: it has a path of this computer: ${path}`] : []
    })
  )
}

function writePdf(chrome, name, text, folder) {
  const workFolder = mkdtempSync(join(tmpdir(), 'audit-pdf-'))
  const target = join(folder, name.replace(/\.md$/, '.pdf'))
  try {
    const page = join(workFolder, 'report.html')
    writeFileSync(page, toHtml(text))
    execFileSync(
      chrome,
      ['--headless', '--disable-gpu', '--no-first-run', `--user-data-dir=${join(workFolder, 'profile')}`, '--no-pdf-header-footer', `--print-to-pdf=${target}`, pathToFileURL(page).href],
      { stdio: 'ignore', timeout: PDF_TIME_LIMIT }
    )
  } finally {
    rmSync(workFolder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
  if (!existsSync(target)) throw new Error(`Chrome did not write ${target}`)
  return target
}

function main(args) {
  const pdf = args.includes('--pdf')
  const [folder] = args.filter((argument) => argument !== '--pdf')
  if (!folder || !existsSync(folder)) {
    console.error('Usage: build-report.mjs <output folder> [--pdf]')
    return 2
  }
  const reports = buildReports(resolve(folder))
  const problems = privatePaths(reports)
  if (problems.length > 0) {
    for (const problem of problems) console.error(problem)
    console.error('Nothing was written. Remove these paths from the audit files, and run this again.')
    return 1
  }
  for (const [name, text] of Object.entries(reports)) {
    writeFileSync(join(folder, name), text)
    console.log(join(folder, name))
  }
  if (!pdf) return 0
  const chrome = CHROME_PLACES.find((place) => place && existsSync(place))
  if (!chrome) {
    console.error('No PDF: Chrome, Chromium, or Edge was not found. Set CHROME_PATH, or print the .md file from your editor.')
    return 1
  }
  for (const [name, text] of Object.entries(reports)) console.log(writePdf(chrome, name, text, resolve(folder)))
  return 0
}

if (import.meta.filename === resolve(process.argv[1])) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (error) {
    console.error(`error: ${error.message}`)
    process.exitCode = 1
  }
}
