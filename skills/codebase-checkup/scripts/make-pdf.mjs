import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, posix, win32 } from 'node:path'
import { pathToFileURL } from 'node:url'
import { toHtml } from './markdown-to-html.mjs'

const TIME_FOR_ONE_PDF = 45_000
const TIME_FOR_ALL = 100_000
const TIME_FOR_A_LATE_FILE = 5_000
const MAC_APPS = ['Google Chrome', 'Microsoft Edge', 'Chromium', 'Brave Browser', 'Vivaldi', 'Opera']
const LINUX_COMMANDS = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser', 'vivaldi', 'opera']
const LINUX_FOLDERS = ['/usr/bin', '/usr/local/bin', '/snap/bin']
const WINDOWS_PROGRAMS = [
  'Google\\Chrome\\Application\\chrome.exe',
  'Microsoft\\Edge\\Application\\msedge.exe',
  'Chromium\\Application\\chrome.exe',
  'BraveSoftware\\Brave-Browser\\Application\\brave.exe',
  'Vivaldi\\Application\\vivaldi.exe'
]

function usualPlaces(platform, env, home) {
  if (platform === 'win32') {
    const folders = [env.ProgramFiles ?? 'C:\\Program Files', env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', env.LOCALAPPDATA ?? win32.join(home, 'AppData', 'Local')]
    return WINDOWS_PROGRAMS.flatMap((program) => folders.map((folder) => win32.join(folder, program)))
  }
  if (platform === 'darwin') {
    return MAC_APPS.flatMap((app) => ['/Applications', posix.join(home, 'Applications')].map((folder) => `${folder}/${app}.app/Contents/MacOS/${app}`))
  }
  const folders = [...LINUX_FOLDERS, ...(env.PATH ?? '').split(':').filter(Boolean)]
  return LINUX_COMMANDS.flatMap((command) => folders.map((folder) => posix.join(folder, command)))
}

// Only browsers that are built on Chromium can print a PDF from the command line.
export function browserPlaces(platform = process.platform, env = process.env, home = homedir()) {
  return [...new Set([env.CHROME_PATH, ...usualPlaces(platform, env, home)].filter(Boolean))]
}

function isCompletePdf(file) {
  if (!existsSync(file)) return false
  const content = readFileSync(file)
  return content.subarray(0, 5).toString('latin1') === '%PDF-' && content.subarray(-1024).includes('%%EOF')
}

// On Windows, the first process can end before the browser has written the file.
function waitForPdf(file) {
  const end = Date.now() + TIME_FOR_A_LATE_FILE
  while (!isCompletePdf(file)) {
    if (Date.now() > end) throw new Error('it wrote no complete PDF')
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100)
  }
}

function print(browser, html, workFolder, timeLimit) {
  const folder = mkdtempSync(join(workFolder, 'print-'))
  const page = join(folder, 'report.html')
  const file = join(folder, 'report.pdf')
  writeFileSync(page, html)
  execFileSync(
    browser,
    ['--headless', '--disable-gpu', '--no-first-run', `--user-data-dir=${join(folder, 'profile')}`, '--no-pdf-header-footer', `--print-to-pdf=${file}`, pathToFileURL(page).href],
    { stdio: 'ignore', timeout: timeLimit }
  )
  waitForPdf(file)
  return file
}

function reasonOf(error) {
  if (error.code === 'ETIMEDOUT') return 'it did not finish in time'
  if (error.code) return error.code
  if (error.signal) return `it stopped with ${error.signal}`
  return error.status ? `it stopped with code ${error.status}` : error.message
}

function printAll(pages, browsers, workFolder, problems) {
  const end = Date.now() + TIME_FOR_ALL
  for (const browser of browsers) {
    try {
      return pages.map(([name, html]) => {
        const timeLeft = end - Date.now()
        if (timeLeft <= 0) throw new Error('no time was left to try it')
        return [name, print(browser, html, workFolder, Math.min(TIME_FOR_ONE_PDF, timeLeft))]
      })
    } catch (error) {
      problems.push(`${browser}: ${reasonOf(error)}`)
    }
  }
  return []
}

export function pdfName(name) {
  return name.replace(/\.md$/, '.pdf')
}

// Never throws: the Markdown files are the result of the audit, and a PDF is only a copy of them.
export function makePdfs(reports, folder, places = browserPlaces()) {
  const problems = []
  const made = []
  let workFolder
  try {
    const browsers = places.filter((place) => existsSync(place))
    if (process.env.CHROME_PATH && !existsSync(process.env.CHROME_PATH)) problems.push(`CHROME_PATH: there is no file ${process.env.CHROME_PATH}`)
    if (browsers.length === 0) problems.push('no Chrome, Edge, Chromium, Brave, Vivaldi, or Opera was found')
    workFolder = mkdtempSync(join(tmpdir(), 'audit-pdf-'))
    const pages = Object.entries(reports).map(([name, text]) => [name, toHtml(text)])
    for (const [name, file] of printAll(pages, browsers, workFolder, problems)) {
      const target = join(folder, pdfName(name))
      try {
        copyFileSync(file, target)
        made.push(target)
      } catch (error) {
        problems.push(`${target}: it cannot be written (${error.code}). Close it if it is open`)
      }
    }
  } catch (error) {
    problems.push(error.message)
  } finally {
    try {
      if (workFolder) rmSync(workFolder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    } catch {
      // A browser on Windows can hold its profile for a moment. The system cleans its temporary folder.
    }
  }
  return { made, problems }
}

// An old PDF next to a new report would show an old state.
export function removeOldPdfs(names, folder) {
  return names.flatMap((name) => {
    const file = join(folder, pdfName(name))
    try {
      rmSync(file, { force: true })
      return []
    } catch (error) {
      return [`${file}: this is an old file, and it cannot be removed (${error.code}). Close it if it is open`]
    }
  })
}
