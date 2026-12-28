import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { create } from '../skills/codebase-checkup/scripts/prepare-copy.mjs'
import { installCommand, installedVersion, scan, scanProblem, summarize } from '../skills/codebase-checkup/scripts/secrets.mjs'

const SCRIPT = join(import.meta.dirname, '../skills/codebase-checkup/scripts/secrets.mjs')
const needsGitleaks = { skip: installedVersion() ? false : 'gitleaks is not installed' }

function repository() {
  const folder = mkdtempSync(join(tmpdir(), 'repository with secrets '))
  const git = (...args) => execFileSync('git', ['-C', folder, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' }).trim()
  const commit = (path, text) => {
    writeFileSync(join(folder, path), text)
    git('add', '-A', '-f')
    git('commit', '-q', '-m', path)
  }
  git('init', '-q', '-b', 'main')
  commit('README.md', 'x\n')
  return { folder, git, commit }
}

// Made at run time, so that this repository holds nothing that looks like a secret.
const token = () => `ghp_${randomBytes(18).toString('hex')}`
const read = (file) => readFileSync(file, 'utf8')

test('a failed scan never looks like a clean one', () => {
  const clean = 'INF 4 commits scanned.\nINF no leaks found'
  assert.equal(scanProblem({ status: 0, messages: clean, commits: 5 }), undefined)
  assert.match(scanProblem({ status: 0, messages: `ERR [git] fatal: not a git repository\n${clean}`, commits: 5 }), /not a git repository/)
  assert.match(scanProblem({ status: 0, messages: 'INF 0 commits scanned.\nINF no leaks found', commits: 5 }), /read no commit/)
  assert.match(scanProblem({ status: 126, messages: '', commits: 5 }), /exit code 126/)
})

test('one secret in many places is one row, without its value', () => {
  const value = token()
  const leak = (File, Date) => ({ RuleID: 'r', Description: 'd', Secret: value, Match: `key = "${value}"`, File, Commit: 'c', Date })
  const [row, ...others] = summarize([leak('b.txt', '2030-01-02'), leak(`a-${value}.txt`, '2030-01-01')], () => ['b.txt'])
  assert.deepEqual(others, [])
  assert.deepEqual([row.context, row.numberOfPlaces, row.firstSeen, row.inCurrentCode], ['key = "***"', 2, '2030-01-01', true])
  assert.doesNotMatch(JSON.stringify(row), new RegExp(value))
})

test('without gitleaks, the script says how to install it', () => {
  const { status, stderr } = spawnSync(process.execPath, [SCRIPT, 'check'], { encoding: 'utf8', env: { ...process.env, PATH: '/nothing' } })
  assert.equal(status, 3)
  assert.match(stderr, /not installed/)
  assert.deepEqual(['darwin', 'win32', 'linux'].map((platform) => installCommand(platform).split(' ')[0]), ['brew', 'winget', 'See'])
})

test('the scan finds secrets in deleted files and other branches, in each repository', needsGitleaks, () => {
  const [first, second] = [repository(), repository()]
  const [current, deleted, branch, other] = [token(), token(), token(), token()]
  first.commit('now.txt', `token = "${current}"\n`)
  first.commit('old.txt', `token = "${deleted}"\n`)
  first.git('rm', '-q', 'old.txt')
  first.git('commit', '-q', '-m', 'remove')
  first.git('checkout', '-q', '-b', 'side')
  first.commit('side.txt', `token = "${branch}"\n`)
  first.git('checkout', '-q', 'main')
  second.commit('b.txt', `token = "${other}"\n`)
  const result = scan(create([first.folder, second.folder]).workFolder)
  assert.deepEqual(result.repositories.map(({ complete, inCurrentCode, onlyInHistory }) => [complete, inCurrentCode, onlyInHistory]), [[true, 1, 2], [true, 1, 0]])
  const saved = read(result.file)
  for (const value of [current, deleted, branch, other]) assert.doesNotMatch(saved, new RegExp(value))
  assert.deepEqual(JSON.parse(saved)[0].secrets[0].currentFiles, ['now.txt'])
})

test('a secret in base64 is found in the current code too', needsGitleaks, () => {
  const project = repository()
  const text = Buffer.from(`github_token = "${token()}"`).toString('base64')
  project.commit('secret.yaml', `data:\n  config: ${text}\n`)
  const [result] = scan(create([project.folder]).workFolder).repositories
  assert.deepEqual([result.inCurrentCode, result.onlyInHistory], [1, 0])
})

test('a secret in a pull request is found only when the scan asks for them', needsGitleaks, () => {
  const origin = repository()
  origin.git('checkout', '-q', '-b', 'request')
  origin.commit('request.txt', `token = "${token()}"\n`)
  origin.git('checkout', '-q', 'main')
  origin.git('update-ref', 'refs/pull/1/head', 'request')
  origin.git('branch', '-q', '-D', 'request')
  const clone = mkdtempSync(join(tmpdir(), 'clone '))
  execFileSync('git', ['clone', '-q', origin.folder, clone])
  const { workFolder } = create([clone])
  const [without] = scan(workFolder).repositories
  const [withThem] = scan(workFolder, { withPullRequests: true }).repositories
  assert.deepEqual([without.secrets, without.pullRequests, withThem.secrets, withThem.pullRequests], [0, 'not checked', 1, 'checked'])
  assert.equal(execFileSync('git', ['-C', clone, 'for-each-ref', 'refs/pull'], { encoding: 'utf8' }), '')
})

test('a shallow clone is not complete', needsGitleaks, () => {
  const origin = repository()
  origin.commit('old.txt', `token = "${token()}"\n`)
  origin.git('rm', '-q', 'old.txt')
  origin.git('commit', '-q', '-m', 'remove')
  const clone = mkdtempSync(join(tmpdir(), 'shallow '))
  execFileSync('git', ['clone', '-q', '--depth', '1', `file://${origin.folder}`, clone])
  const { workFolder } = create([clone])
  const [result] = scan(workFolder).repositories
  assert.deepEqual([result.secrets, result.complete], [0, false])
  assert.match(result.gaps.join(), /shallow/)
  assert.equal(spawnSync(process.execPath, [SCRIPT, 'scan', workFolder]).status, 1)
})
