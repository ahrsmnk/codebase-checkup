import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { lastAuditedCommit, writeChanges } from '../skills/codebase-checkup/scripts/changes.mjs'
import { create } from '../skills/codebase-checkup/scripts/prepare-copy.mjs'

function repository() {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), 'changed project ')))
  const git = (...args) => execFileSync('git', ['-C', folder, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' }).trim()
  const write = (path, text) => {
    mkdirSync(dirname(join(folder, path)), { recursive: true })
    writeFileSync(join(folder, path), text)
  }
  const commit = (files) => {
    for (const [path, text] of Object.entries(files)) write(path, text)
    git('add', '-A', '-f')
    git('commit', '-q', '-m', 'x')
    return git('rev-parse', 'HEAD')
  }
  git('init', '-q', '-b', 'main')
  return { folder, git, write, commit }
}

const LONG = Array.from({ length: 30 }, (_, line) => `line ${line}`).join('\n')

test('the changes have no secret, no lock file text, and no audit', () => {
  const { folder, git, commit } = repository()
  const first = commit({ 'src/a b.ts': 'old\n', 'src/moved.ts': LONG, '.env': 'KEY=one', 'package-lock.json': '{}', 'audit/log.ts': 'x' })
  git('mv', 'src/moved.ts', 'src/new place.ts')
  commit({ 'src/a b.ts': 'new\n', '.env': 'KEY=two', 'package-lock.json': '{"a":1}', 'audit/log.ts': 'y', 'audit/changes-1/PLAN.md': 'finding' })
  const { workFolder } = create([folder])
  const changes = writeChanges(workFolder, first)
  assert.equal(changes.since, first)
  assert.deepEqual(changes.files, [
    { status: 'M', path: 'audit/log.ts' },
    { status: 'M', path: 'src/a b.ts' },
    { status: 'R', path: 'src/new place.ts', oldPath: 'src/moved.ts' }
  ])
  assert.deepEqual([changes.lockFiles, changes.hiddenSecretFiles, changes.changedLines], [['package-lock.json'], ['.env'], 4])
  const diff = readFileSync(changes.diff, 'utf8')
  assert.match(diff, /-old\n\+new/)
  assert.doesNotMatch(diff, /KEY=|package-lock|finding/)
})

test('a branch is compared with the place where it started', () => {
  const { folder, git, commit } = repository()
  const start = commit({ 'a.ts': '1' })
  git('checkout', '-q', '-b', 'work')
  commit({ 'b.ts': '1' })
  git('checkout', '-q', 'main')
  commit({ 'c.ts': '1' })
  git('checkout', '-q', 'work')
  const { workFolder } = create([folder])
  const changes = writeChanges(workFolder, 'main')
  assert.deepEqual([changes.since, changes.files.map(({ path }) => path)], [start, ['b.ts']])
  assert.throws(() => writeChanges(workFolder, 'nope'), /no commit "nope"/)
  assert.throws(() => writeChanges(workFolder, '--all'), /no commit "--all"/)
  assert.throws(() => writeChanges(workFolder), /no full audit/)
})

test('without changes, the list is empty', () => {
  const { folder, commit } = repository()
  const first = commit({ 'a.ts': '1' })
  const { files, changedLines } = writeChanges(create([folder]).workFolder, first)
  assert.deepEqual([files, changedLines], [[], 0])
})

test('the start is the last commit that audits cover without a gap', () => {
  const { folder, write, commit } = repository()
  const commits = ['1', '2', '3', '4', '5'].map((text) => commit({ 'a.ts': text }))
  const small = (name, since, until) => write(`audit/changes-${name}/README.md`, `# Audit\n\n2030-01-01, commit \`${until.slice(0, 8)}\`, scope backend\n\n**Covers only**: the changes since ${since}\n\n## Overall result\n`)
  write('audit/PLAN.md', '')
  write('audit/README.md', '# Audit\n\nToday\n\n## Overall result\n\ncommit abcdef1234\n')
  assert.throws(() => lastAuditedCommit(folder), /does not name its commit/)
  write('audit/README.md', `# Audit\n\n2030-01-01, commit ${commits[0]}, scope backend.\n\n## Overall result\n`)
  assert.equal(lastAuditedCommit(folder), commits[0])
  small('gap', commits[2], commits[4])
  assert.equal(lastAuditedCommit(folder), commits[0])
  small('next', commits[0], commits[1])
  assert.equal(lastAuditedCommit(folder), commits[1])
  small('bridge', commits[1], commits[3])
  assert.equal(lastAuditedCommit(folder), commits[4])
})
