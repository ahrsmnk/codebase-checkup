import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { canHoldSecrets, create, verify } from '../skills/run/scripts/prepare-copy.mjs'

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

test('verify permits audit documents and finds other changes', () => {
  const project = repositoryWith({ 'src/a.ts': 'x' })
  const { workFolder } = create([project])
  writeInside(project, 'audit/README.md', 'new')
  assert.deepEqual(verify(workFolder), [])
  writeInside(project, 'src/a.ts', 'changed')
  assert.equal(verify(workFolder).length, 1)
})
