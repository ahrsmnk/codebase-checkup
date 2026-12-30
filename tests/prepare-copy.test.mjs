import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { canHoldSecrets, create, createSets, list, verify } from '../skills/codebase-checkup/scripts/prepare-copy.mjs'

function repositoryWith(files) {
  const folder = mkdtempSync(join(tmpdir(), 'audited project '))
  for (const [path, text] of Object.entries(files)) writeInside(folder, path, text)
  const git = (...args) => execFileSync('git', ['-C', folder, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args])
  git('init', '-q')
  git('add', '-A', '-f')
  git('commit', '-q', '-m', 'start')
  return folder
}

function writeInside(folder, path, text) {
  mkdirSync(dirname(join(folder, path)), { recursive: true })
  writeFileSync(join(folder, path), text)
}

test('names of files that can hold secrets', () => {
  for (const path of ['.env', 'a/.env.production', 'prod.env', 'terraform.tfstate', 'terraform.tfstate.backup', 'x/tfplan', 'keys/a.pem', 'prod.tfvars'])
    assert.equal(canHoldSecrets(path), true, path)
  for (const path of ['.env.example', 'keys/signing.pub.pem', 'src/environment.ts', 'main.tf', 'keyboard.ts'])
    assert.equal(canHoldSecrets(path), false, path)
})

test('the copy has the committed files without secrets and without the previous audit', () => {
  const project = repositoryWith({ 'src/a b.ts': 'x', '.env': 'KEY=1', '.env.example': 'KEY=', 'audit/PLAN.md': 'old', 'audit/README.md': 'old' })
  writeInside(project, 'not-committed.ts', 'x')
  const { repositories: [repository] } = create([project])
  assert.deepEqual(['src/a b.ts', '.env.example', '.env', 'audit/README.md', 'not-committed.ts'].map((path) => existsSync(join(repository.copy, path))), [true, true, false, false, false])
  assert.deepEqual(repository.hiddenSecretFiles, ['.env'])
  assert.deepEqual(repository.hiddenAuditFolders, ['audit'])
  assert.deepEqual(repository.state.changes, ['?? not-committed.ts'])
})

test('an audit folder that is product code stays in the copy', () => {
  const { repositories: [repository] } = create([repositoryWith({ 'audit/log.ts': 'x' })])
  assert.equal(existsSync(join(repository.copy, 'audit/log.ts')), true)
})

test('small audits without a full audit are not in the copy', () => {
  const { repositories: [repository] } = create([repositoryWith({ 'audit/log.ts': 'x', 'audit/flow-pay/PLAN.md': 'old', 'audit/flow-pay/FINDINGS.md': 'old', 'audit/ai-setup/PLAN.md': 'old', 'audit/secrets/PLAN.md': 'old', 'audit/compliance/PLAN.md': 'old' })])
  assert.deepEqual(repository.hiddenAuditFolders.sort(), ['audit/ai-setup', 'audit/compliance', 'audit/flow-pay', 'audit/secrets'])
  assert.deepEqual(['audit/log.ts', 'audit/flow-pay/FINDINGS.md'].map((path) => existsSync(join(repository.copy, path))), [true, false])
})

test('verify permits audit documents and finds other changes', () => {
  const project = repositoryWith({ 'src/a.ts': 'x' })
  const { workFolder } = create([project])
  writeInside(project, 'audit/README.md', 'new')
  assert.deepEqual(verify(workFolder), [])
  writeInside(project, 'src/a.ts', 'changed')
  assert.equal(verify(workFolder).length, 1)
})

test('each set has its own copy, and no set can change another', () => {
  const project = repositoryWith({ 'packages/b/index.js': 'original', '.env': 'KEY=1' })
  const { workFolder, repositories: [{ name, copy }] } = create([project])
  mkdirSync(join(copy, 'node_modules'))
  symlinkSync('../packages/b', join(copy, 'node_modules/b'))
  writeInside(workFolder, 'measurements/lists.md', 'rows')
  const sets = createSets(workFolder)
  assert.equal(new Set(sets.map(({ folder }) => folder)).size, 3)
  assert.deepEqual(JSON.parse(readFileSync(join(workFolder, 'sets.json'), 'utf8')), sets)
  for (const { folder, copies } of sets) {
    assert.deepEqual(copies, [join(folder, 'copies', name)])
    assert.equal(realpathSync(join(copies[0], 'node_modules/b')), realpathSync(join(copies[0], 'packages/b')))
    assert.equal(existsSync(join(copies[0], '.env')), false)
    for (const path of ['candidates', 'proofs', 'measurements/lists.md']) assert.ok(existsSync(join(folder, path)), path)
  }
  writeInside(sets[0].copies[0], 'node_modules/b/index.js', 'changed')
  for (const other of [copy, sets[1].copies[0], sets[2].copies[0]]) assert.equal(readFileSync(join(other, 'packages/b/index.js'), 'utf8'), 'original')
  assert.throws(() => createSets(workFolder), /exist already/)
  assert.deepEqual(verify(workFolder), [])
  writeInside(project, 'packages/b/index.js', 'changed')
  assert.equal(verify(workFolder).length, 1)
})

test('a folder with several repositories lists each one', () => {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), 'services ')))
  const git = (path, ...args) => execFileSync('git', ['-C', join(folder, path), '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { stdio: 'pipe' })
  for (const path of ['orders', 'group/billing', 'empty', 'orders/node_modules/x']) writeInside(folder, `${path}/a.js`, 'x')
  for (const path of ['orders', 'group/billing', 'empty', 'orders/node_modules/x']) git(path, 'init', '-q')
  for (const path of ['orders', 'group/billing']) {
    git(path, 'add', 'a.js')
    git(path, 'commit', '-q', '-m', 'x')
  }
  git('orders', 'worktree', 'add', '-q', join(folder, 'orders-work'))
  const { isRepository, repositories, left } = list(folder)
  assert.deepEqual([isRepository, repositories], [false, ['group/billing', 'orders'].map((name) => ({ name, path: join(folder, name) }))])
  assert.deepEqual(left, [{ name: 'empty', reason: 'no commit' }, { name: 'orders-work', reason: 'another worktree of a repository in this list' }])
  assert.deepEqual(list(join(folder, 'orders')), { isRepository: true, repositories: [{ name: 'orders', path: join(folder, 'orders') }], left: [] })
})
