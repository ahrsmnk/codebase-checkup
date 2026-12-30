#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { constants, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, relative, resolve } from 'node:path'

const SECRET_FILE_PATTERNS = [
  /^\.env(\..+)?$/i,
  /\.env$/i,
  /\.tfstate(\..+)?$/i,
  /^.*tfplan.*$/i,
  /\.(pem|key|p12|pfx|jks|keystore|p8|ppk)$/i,
  /^id_(rsa|dsa|ecdsa|ed25519)$/i,
  /^(\.netrc|\.pgpass|\.git-credentials|credentials|secrets\.(json|ya?ml))$/i,
  /\.(auto\.)?tfvars(\.json)?$/i
]
const SAFE_FILE_PATTERNS = [/\.(example|sample|template|dist)$/i, /\.pub(\.pem)?$/i]
const WORK_FOLDERS = process.env.CODEBASE_CHECKUP_WORK_FOLDERS ?? join(homedir(), '.cache', 'codebase-checkup')
const NUMBER_OF_SETS = 3
const FOLDER_LEVELS = 2
export const OUTPUT_FOLDERS = ['audit', 'docs/project-audit']
const SMALL_AUDIT = /^((flow|changes)-[^/]+|ai-setup|secrets|compliance)\/PLAN\.md$/

export function canHoldSecrets(path) {
  const name = basename(path)
  if (SAFE_FILE_PATTERNS.some((pattern) => pattern.test(name))) return false
  return SECRET_FILE_PATTERNS.some((pattern) => pattern.test(name))
}

export function git(repository, ...args) {
  return execFileSync('git', ['-C', repository, ...args], { encoding: 'utf8', maxBuffer: 1024 ** 3, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } })
}

export function splitByNull(text) {
  return text.split('\0').filter(Boolean)
}

function isInside(path, folder) {
  return path === folder || path.startsWith(`${folder}/`)
}

function repositoryState(repository) {
  const changes = splitByNull(git(repository, 'status', '--porcelain', '-z', '--untracked-files=all'))
  const changesOutsideOfAudit = changes.filter(
    (change) => !OUTPUT_FOLDERS.some((folder) => isInside(change.slice(3), folder))
  )
  return {
    commit: git(repository, 'rev-parse', 'HEAD').trim(),
    branch: git(repository, 'rev-parse', '--abbrev-ref', 'HEAD').trim(),
    changes: changesOutsideOfAudit.sort(),
    diff: git(repository, 'diff', 'HEAD', '--no-ext-diff', '--stat', '--', '.', ...OUTPUT_FOLDERS.map((folder) => `:(exclude)${folder}`))
  }
}

export function committedFiles(repository, commit) {
  return splitByNull(git(repository, 'ls-tree', '-r', '--name-only', '-z', commit))
}

export function previousAuditFolders(files) {
  return OUTPUT_FOLDERS.flatMap((folder) => {
    if (files.includes(`${folder}/PLAN.md`)) return [folder]
    return files.filter((file) => isInside(file, folder) && SMALL_AUDIT.test(file.slice(folder.length + 1))).map(dirname)
  })
}

function copyCommittedFiles(repository, target) {
  const files = committedFiles(repository, 'HEAD')
  const secretFiles = files.filter(canHoldSecrets)
  const auditFolders = previousAuditFolders(files)
  const exclusions = [...secretFiles, ...auditFolders].map((path) => `:(exclude,literal)${path}`)
  const archive = `${target}.tar`
  mkdirSync(target, { recursive: true })
  git(repository, 'archive', '--format=tar', `--output=${archive}`, 'HEAD', '--', '.', ...exclusions)
  execFileSync('tar', ['-xf', archive, '-C', target])
  rmSync(archive)
  return { files: files.length, secretFiles, auditFolders }
}

function uniqueName(name, usedNames) {
  let candidate = name
  for (let number = 2; usedNames.has(candidate); number += 1) candidate = `${name}-${number}`
  usedNames.add(candidate)
  return candidate
}

function tryGit(folder, ...args) {
  try {
    return execFileSync('git', ['-C', folder, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return undefined
  }
}

function repositoriesBelow(folder, levels) {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules')
    .map(({ name }) => join(folder, name))
    .flatMap((path) => {
      if (existsSync(join(path, '.git'))) return [path]
      return levels > 1 ? repositoriesBelow(path, levels - 1) : []
    })
}

export function list(path) {
  const folder = realpathSync(resolve(path))
  const root = tryGit(folder, 'rev-parse', '--show-toplevel')
  if (root) return { isRepository: true, repositories: [{ name: basename(root), path: root }], left: [] }
  // Worktrees of one repository have the same history, so only the first one counts.
  const histories = new Set()
  const repositories = []
  const left = []
  for (const repository of repositoriesBelow(folder, FOLDER_LEVELS)) {
    const history = tryGit(repository, 'rev-parse', '--path-format=absolute', '--git-common-dir')
    const name = relative(folder, repository)
    if (!history || !tryGit(repository, 'rev-parse', '--verify', 'HEAD')) left.push({ name, reason: 'no commit' })
    else if (histories.has(history)) left.push({ name, reason: 'another worktree of a repository in this list' })
    else repositories.push({ name, path: repository })
    histories.add(history)
  }
  return { isRepository: false, repositories, left }
}

export function create(paths) {
  const roots = paths.map((path) => git(resolve(path), 'rev-parse', '--show-toplevel').trim())
  mkdirSync(WORK_FOLDERS, { recursive: true })
  const workFolder = mkdtempSync(join(WORK_FOLDERS, `${basename(roots[0])}-${new Date().toISOString().slice(0, 10)}-`))
  for (const folder of ['candidates', 'verdicts', 'measurements', 'proofs', 'copies']) mkdirSync(join(workFolder, folder))
  const usedNames = new Set()
  const repositories = roots.map((root) => {
    const name = uniqueName(basename(root), usedNames)
    const copy = join(workFolder, 'copies', name)
    const { files, secretFiles, auditFolders } = copyCommittedFiles(root, copy)
    return { name, original: root, copy, committedFiles: files, hiddenSecretFiles: secretFiles, hiddenAuditFolders: auditFolders, state: repositoryState(root) }
  })
  const summary = { workFolder, createdAt: new Date().toISOString(), repositories }
  writeFileSync(join(workFolder, 'run.json'), JSON.stringify(summary, null, 2))
  return summary
}

export function readRun(workFolder) {
  const file = join(workFolder, 'run.json')
  if (!existsSync(file)) throw new Error(`No run.json in ${workFolder}`)
  return JSON.parse(readFileSync(file, 'utf8'))
}

export function createSets(workFolder) {
  const folder = resolve(workFolder)
  const { repositories } = readRun(folder)
  const list = join(folder, 'sets.json')
  if (existsSync(list)) throw new Error(`The sets exist already. Read ${list}`)
  mkdirSync(join(folder, 'sets'), { recursive: true })
  // A name without a number does not tell a reviewer that there are other sets.
  const sets = Array.from({ length: NUMBER_OF_SETS }, () => {
    const set = mkdtempSync(join(folder, 'sets', 'review-'))
    // Without verbatimSymlinks, a link of node_modules would point to the first copy.
    for (const name of ['copies', 'measurements']) cpSync(join(folder, name), join(set, name), { recursive: true, verbatimSymlinks: true, mode: constants.COPYFILE_FICLONE })
    for (const name of ['candidates', 'proofs']) mkdirSync(join(set, name))
    return { folder: set, copies: repositories.map(({ name }) => join(set, 'copies', name)) }
  })
  writeFileSync(list, JSON.stringify(sets, null, 2))
  return sets
}

export function verify(workFolder) {
  const { repositories } = readRun(workFolder)
  return repositories
    .filter(({ original, state }) => JSON.stringify(repositoryState(original)) !== JSON.stringify(state))
    .map(({ name, original, state }) => ({ name, original, before: state, after: repositoryState(original) }))
}

function main([command, ...args]) {
  if (command === 'list' && args.length === 1) {
    console.log(JSON.stringify(list(args[0]), null, 2))
    return 0
  }
  if (command === 'create' && args.length > 0) {
    console.log(JSON.stringify(create(args), null, 2))
    return 0
  }
  if (command === 'sets' && args.length === 1) {
    console.log(JSON.stringify(createSets(args[0]), null, 2))
    return 0
  }
  if (command === 'verify' && args.length === 1) {
    const differences = verify(args[0])
    if (differences.length === 0) {
      console.log('OK: the repositories are unchanged outside of the audit documents.')
      return 0
    }
    console.error(JSON.stringify(differences, null, 2))
    return 1
  }
  console.error(`Usage: ${relative(process.cwd(), process.argv[1])} list <folder> | create <repository>... | sets <work folder> | verify <work folder>`)
  return 2
}

if (import.meta.filename === resolve(process.argv[1])) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (error) {
    console.error(`error: ${error.message}`)
    process.exitCode = 1
  }
}
