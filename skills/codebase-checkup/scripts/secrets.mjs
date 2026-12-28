#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { git, readRun, splitByNull } from './prepare-copy.mjs'

const NOT_INSTALLED = 3
const PLACES = 5
const MASK = '***'
const LONGEST_CONTEXT = 120
const LARGEST_OUTPUT = 1024 ** 3
const EXAMPLE = /example|sample|dummy|placeholder|change.?me|your[-_ ]|test|fake|x{6,}|(.)\1{7,}|1234567/i
const OWN_RULES = ['.gitleaks.toml', '.gitleaksignore']
// Pull requests of GitHub, and merge requests of GitLab. A normal clone does not have them.
const REQUEST_REFS = ['+refs/pull/*/head:refs/pull/*/head', '+refs/merge-requests/*/head:refs/merge-requests/*/head']

export function installCommand(platform = process.platform) {
  if (platform === 'darwin') return 'brew install gitleaks'
  if (platform === 'win32') return 'winget install --id Gitleaks.Gitleaks'
  return 'See https://github.com/gitleaks/gitleaks#installing'
}

export function installedVersion(command = 'gitleaks') {
  const { status, stdout } = spawnSync(command, ['version'], { encoding: 'utf8' })
  return status === 0 ? stdout.trim() : undefined
}

// gitleaks ends with "no leaks found" and without an error code when git fails, so its messages must be read too.
export function scanProblem({ status, messages, commits }) {
  const error = messages.split('\n').find((line) => /\b(ERR|FTL)\b/.test(line))
  if (status !== 0 || error) return `gitleaks failed: ${error?.trim() ?? `exit code ${status}`}`
  const scanned = Number(messages.match(/(\d+) commits scanned/)?.[1] ?? 0)
  return commits > 0 && scanned === 0 ? 'gitleaks read no commit' : undefined
}

// The longest line: the first line of a private key is the same in all keys.
function longestLine(secret) {
  return secret.split(/\r?\n/).reduce((longest, line) => (line.length > longest.length ? line : longest), '')
}

// gitleaks also decodes text, for example base64. The files do not have the decoded value, so the line of the file is the text to look for.
function textInFile(repository, { Secret: value, Tags: tags, File: file, Commit: commit, StartLine: line }) {
  if (!tags?.some((tag) => tag.startsWith('decoded'))) return longestLine(value)
  const { status, stdout } = spawnSync('git', ['-C', repository, 'show', `${commit}:${file}`], { encoding: 'utf8', maxBuffer: LARGEST_OUTPUT })
  return status === 0 ? stdout.split('\n')[line - 1]?.trim() : undefined
}

function filesWith(repository, leak) {
  const text = textInFile(repository, leak)
  if (!text) return []
  const { status, stdout } = spawnSync('git', ['-C', repository, 'grep', '--full-name', '-l', '-z', '-F', '-f', '-', 'HEAD', '--'], { input: `${text}\n`, encoding: 'utf8', maxBuffer: LARGEST_OUTPUT })
  if (status > 1) throw new Error('git could not search the current code')
  return splitByNull(stdout).map((name) => name.replace(/^HEAD:/, ''))
}

// The only place where values exist. The result has none: a value never goes to a file, to the output, or to the arguments of a process.
export function summarize(leaks, currentFiles) {
  const values = [...new Set(leaks.map(({ Secret: value }) => value).filter(Boolean))].sort((one, other) => other.length - one.length)
  const masked = (text) => values.reduce((result, value) => result.replaceAll(value, MASK), text)
  return values
    .map((value) => {
      const own = leaks.filter((leak) => leak.Secret === value).sort((one, other) => one.Date.localeCompare(other.Date))
      const files = currentFiles(own.at(-1))
      const context = masked(own[0].Match).split('\n')[0].slice(0, LONGEST_CONTEXT)
      return {
        rule: own[0].RuleID,
        description: own[0].Description,
        context: context === MASK ? undefined : context,
        looksLikeExample: EXAMPLE.test(value),
        inCurrentCode: files.length > 0,
        currentFiles: files.slice(0, PLACES).map(masked),
        firstSeen: own[0].Date,
        numberOfPlaces: own.length,
        places: own.slice(0, PLACES).map(({ File: file, Commit: commit }) => ({ file: masked(file), commit }))
      }
    })
    .sort((one, other) => Number(other.inCurrentCode) - Number(one.inCurrentCode) || Number(one.looksLikeExample) - Number(other.looksLikeExample))
}

function readHistory(repository) {
  const { status, stdout, stderr, error } = spawnSync(
    'gitleaks',
    ['git', '--no-banner', '--no-color', '--exit-code', '0', '--gitleaks-ignore-path', repository, '--report-format', 'json', '--report-path', '-', repository],
    { cwd: repository, encoding: 'utf8', maxBuffer: LARGEST_OUTPUT, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_NO_LAZY_FETCH: '1' } }
  )
  if (error) throw new Error(`gitleaks did not run: ${error.code}`)
  const commits = Number(git(repository, 'rev-list', '--all', '--count'))
  const problem = scanProblem({ status, messages: stderr, commits })
  return { leaks: problem ? [] : JSON.parse(stdout || '[]') ?? [], commits, problem }
}

function withRequests(repository, folder, use) {
  const mirror = join(folder, 'mirror.git')
  try {
    execFileSync('git', ['clone', '-q', '--mirror', repository, mirror], { stdio: 'ignore' })
    const address = git(repository, 'remote', 'get-url', 'origin').trim()
    execFileSync('git', ['-C', mirror, 'fetch', '-q', address, ...REQUEST_REFS], { stdio: 'ignore', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
    return use(mirror)
  } finally {
    rmSync(mirror, { recursive: true, force: true })
  }
}

function historyOf(repository, folder, withPullRequests) {
  if (!withPullRequests) return { ...readHistory(repository), pullRequests: 'not checked' }
  try {
    return { ...withRequests(repository, folder, readHistory), pullRequests: 'checked' }
  } catch {
    // The message of git can hold the address with a password, so it is not printed.
    return { ...readHistory(repository), pullRequests: 'not checked: git could not read them from origin' }
  }
}

function scanRepository({ name, original }, folder, withPullRequests) {
  const { leaks, commits, problem, pullRequests } = historyOf(original, folder, withPullRequests)
  const isShallow = git(original, 'rev-parse', '--is-shallow-repository').trim() === 'true'
  const gaps = [problem, isShallow && 'This is a shallow clone: older commits are not here. Run "git fetch --unshallow" and repeat'].filter(Boolean)
  return {
    name,
    complete: gaps.length === 0,
    gaps,
    commits,
    pullRequests,
    ownRules: OWN_RULES.filter((file) => existsSync(join(original, file))),
    secrets: summarize(leaks, (leak) => filesWith(original, leak))
  }
}

export function scan(workFolder, { withPullRequests = false } = {}) {
  const folder = join(resolve(workFolder), 'measurements')
  const { repositories } = readRun(workFolder)
  mkdirSync(folder, { recursive: true })
  const results = repositories.map((repository) => scanRepository(repository, folder, withPullRequests))
  const file = join(folder, 'secrets.json')
  writeFileSync(file, JSON.stringify(results, null, 2))
  return {
    file,
    repositories: results.map(({ secrets, ...result }) => ({
      ...result,
      secrets: secrets.length,
      inCurrentCode: secrets.filter(({ inCurrentCode }) => inCurrentCode).length,
      onlyInHistory: secrets.filter(({ inCurrentCode }) => !inCurrentCode).length
    }))
  }
}

function main([command, ...args]) {
  const options = args.filter((arg) => arg.startsWith('--'))
  const [workFolder, ...rest] = args.filter((arg) => !arg.startsWith('--'))
  const isCheck = command === 'check' && args.length === 0
  const isScan = command === 'scan' && workFolder && rest.length === 0 && options.every((option) => option === '--pull-requests')
  if (!isCheck && !isScan) {
    console.error(`Usage: ${relative(process.cwd(), process.argv[1])} check | scan <work folder> [--pull-requests]`)
    return 2
  }
  const version = installedVersion()
  if (!version) {
    console.error(`gitleaks is not installed. To install it: ${installCommand()}`)
    return NOT_INSTALLED
  }
  if (isCheck) {
    console.log(`gitleaks ${version}`)
    return 0
  }
  const result = scan(workFolder, { withPullRequests: options.length > 0 })
  console.log(JSON.stringify(result, null, 2))
  return result.repositories.every(({ complete }) => complete) ? 0 : 1
}

if (import.meta.filename === resolve(process.argv[1])) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (error) {
    console.error(`error: ${error.message}`)
    process.exitCode = 1
  }
}
