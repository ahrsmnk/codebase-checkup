#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { canHoldSecrets, committedFiles, git, OUTPUT_FOLDERS, previousAuditFolders, readRun, splitByNull } from './prepare-copy.mjs'

const COMMIT_IN_HEAD = /\bcommit\W{1,3}([0-9a-f]{7,40})\b/i
const CHANGES_SINCE = /\bchanges since `?([0-9a-f]{7,40})\b/i
const LOCK_FILE = /^(go\.sum|npm-shrinkwrap\.json|Package\.resolved|.+\.lockb?|.+-lock\.(json|ya?ml)|packages\.lock\.json)$/

function headOf(folder) {
  const file = join(folder, 'README.md')
  return existsSync(file) ? readFileSync(file, 'utf8').split(/^## /m)[0] : ''
}

function commitOf(repository, name) {
  try {
    return git(repository, 'rev-parse', '--verify', '--quiet', '--end-of-options', `${name}^{commit}`).trim()
  } catch {
    throw new Error(`this repository has no commit "${name}"`)
  }
}

function isAncestor(repository, older, newer) {
  try {
    git(repository, 'merge-base', '--is-ancestor', older, newer)
    return true
  } catch {
    return false
  }
}

function changeAudits(repository, folder) {
  return readdirSync(folder)
    .filter((name) => name.startsWith('changes-'))
    .map((name) => headOf(join(folder, name)))
    .flatMap((head) => {
      const [since, until] = [head.match(CHANGES_SINCE)?.[1], head.match(COMMIT_IN_HEAD)?.[1]]
      return since && until ? [{ since: commitOf(repository, since), until: commitOf(repository, until) }] : []
    })
}

// An audit of changes counts only when it starts at code that an audit already covers. Else there is a gap.
export function lastAuditedCommit(repository) {
  const folder = OUTPUT_FOLDERS.map((name) => join(repository, name)).find((path) => existsSync(join(path, 'PLAN.md')))
  if (!folder) throw new Error('there is no full audit. Name the start: changes since <commit, tag, or branch>')
  const full = headOf(folder).match(COMMIT_IN_HEAD)?.[1]
  if (!full) throw new Error(`${folder}/README.md does not name its commit. Name the start: changes since <commit, tag, or branch>`)
  let covered = commitOf(repository, full)
  const audits = changeAudits(repository, folder)
  for (let next = covered; next; ) {
    covered = next
    next = audits.find(({ since, until }) => until !== covered && isAncestor(repository, since, covered) && isAncestor(repository, covered, until))?.until
  }
  return covered
}

function changedFiles(repository, range) {
  const fields = splitByNull(git(repository, 'diff', '--name-status', '-z', '-M', ...range))
  const files = []
  while (fields.length > 0) {
    const status = fields.shift()[0]
    const oldPath = status === 'R' || status === 'C' ? fields.shift() : undefined
    files.push({ status, path: fields.shift(), ...(oldPath && { oldPath }) })
  }
  return files
}

export function writeChanges(workFolder, since) {
  const { repositories: [{ original, state }] } = readRun(workFolder)
  const start = since ? commitOf(original, since) : lastAuditedCommit(original)
  let base
  try {
    base = git(original, 'merge-base', start, state.commit).trim()
  } catch {
    throw new Error(`"${since ?? start}" and the current commit have no common history`)
  }
  const auditFolders = new Set([base, state.commit].flatMap((commit) => previousAuditFolders(committedFiles(original, commit))))
  const range = [base, state.commit, '--', '.', ...[...auditFolders].map((folder) => `:(exclude,literal)${folder}`)]
  const all = changedFiles(original, range)
  const paths = ({ path, oldPath }) => [path, ...(oldPath ? [oldPath] : [])]
  const isHidden = (file) => paths(file).some(canHoldSecrets)
  const files = all.filter((file) => !isHidden(file))
  const lockFiles = files.filter(({ path }) => LOCK_FILE.test(basename(path)))
  const reviewed = files.filter((file) => !lockFiles.includes(file))
  const literal = reviewed.flatMap(paths).map((path) => `:(top,literal)${path}`)
  const diff = literal.length === 0 ? '' : git(original, 'diff', '--no-ext-diff', '--no-textconv', '--no-color', '-M', '--unified=10', base, state.commit, '--', ...literal)
  const diffFile = join(resolve(workFolder), 'measurements', 'changes.diff')
  writeFileSync(diffFile, diff)
  return {
    since: base,
    until: state.commit,
    diff: diffFile,
    changedLines: diff.split('\n').filter((line) => /^[+-](?!\+\+ |-- )/.test(line)).length,
    files: reviewed,
    lockFiles: lockFiles.map(({ path }) => path),
    hiddenSecretFiles: all.filter(isHidden).map(({ path }) => path)
  }
}

if (import.meta.filename === resolve(process.argv[1])) {
  const [workFolder, since, ...rest] = process.argv.slice(2)
  if (!workFolder || rest.length > 0) {
    console.error('Usage: changes.mjs <work folder> [<commit, tag, or branch>]')
    process.exitCode = 2
  } else {
    try {
      console.log(JSON.stringify(writeChanges(workFolder, since), null, 2))
    } catch (error) {
      console.error(`error: ${error.message}`)
      process.exitCode = 1
    }
  }
}
