import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { check, countTable, parseArguments, readFindings } from '../skills/run/scripts/check-report.mjs'

const finding = ({ id = 'SEC-01', severity = 'HIGH', status = 'Open', proof = 'Code', evidence = '`src/a.ts:2`', task = 'T-100' } = {}) =>
  `## ${id}\n\n**A title** — ${severity}\n\n- **Status**: ${status}\n- **Proof**: ${proof}\n- **Evidence**: ${evidence}\n- **Effect**: e\n- **Fix**: f\n- **Task**: ${task}\n`

function problemsOf(findingsText, { plan = '| T-100 | SEC-01 |\n### T-100\n', readme } = {}) {
  const project = mkdtempSync(join(tmpdir(), 'report-'))
  const audit = join(project, 'audit')
  mkdirSync(audit)
  mkdirSync(join(project, 'src'))
  writeFileSync(join(project, 'src/a.ts'), 'one\ntwo\n')
  const counts = countTable(readFindings([{ name: 'FINDINGS.md', lines: findingsText.split('\n') }]))
  writeFileSync(join(audit, 'FINDINGS.md'), findingsText)
  writeFileSync(join(audit, 'PLAN.md'), plan)
  writeFileSync(join(audit, 'README.md'), readme ?? `${counts}\n\n## Not checked\n`)
  return check(audit, { '': project, api: project }).problems
}

test('a correct report has no problems', () => {
  assert.deepEqual(problemsOf(finding()), [])
  assert.deepEqual(problemsOf(finding({ evidence: '`api/src/a.ts:1-2`' })), [])
})

test('each defect of a report is found', () => {
  const cases = [
    [finding() + finding(), {}, /used 2 or more times/],
    [finding({ evidence: '`src/b.ts:1`' }), {}, /does not exist/],
    [finding({ evidence: '`src/a.ts:3`' }), {}, /has 2 lines, not 3/],
    [finding({ severity: 'SEVERE' }), {}, /unknown severity/],
    [finding({ proof: 'Verify' }), {}, /cannot be HIGH/],
    [finding({ task: 'T-999' }), {}, /no section in the plan/],
    [finding({ task: '' }), {}, /field Task is empty/],
    [finding(), { plan: '### T-100\n' }, /plan does not name it/],
    [finding(), { readme: 'Not checked' }, /exact table/],
    ['', {}, /No finding/]
  ]
  for (const [text, options, expected] of cases) assert.match(problemsOf(text, options).join('\n'), expected)
})

test('closed findings are not counted and need no task', () => {
  const text = finding({ status: 'Resolved (PR #4)', task: '', evidence: '`src/gone.ts:9`' }) + finding({ id: 'SEC-02', severity: 'LOW' })
  assert.match(countTable(readFindings([{ name: 'F.md', lines: text.split('\n') }])), /\| Total \| 0 \| 0 \| 0 \| 1 \| 1 \|/)
  assert.deepEqual(problemsOf(text, { plan: 'SEC-02\n### T-100\n' }), [])
})

test('arguments', () => {
  const { folder, roots, countsOnly } = parseArguments(['audit', '--root', '/p', '--root', 'api=/q', '--counts'])
  assert.deepEqual([folder, roots, countsOnly], ['audit', { '': '/p', api: '/q' }, true])
})
