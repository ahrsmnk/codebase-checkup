import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { check, countTable, parseArguments, readFindings, sentences } from '../skills/run/scripts/check-report.mjs'

const finding = ({ id = 'SEC-01', severity = 'HIGH', status = 'Open', proof = 'Code', evidence = '`src/a.ts:2`', task = 'T-100', effect = 'e', fix = 'f' } = {}) =>
  `## ${id}\n\n**A title** — ${severity}\n\n- **Status**: ${status}\n- **Proof**: ${proof}\n- **Evidence**: ${evidence}\n- **Effect**: ${effect}\n- **Fix**: ${fix}\n- **Task**: ${task}\n`

const words = (count) => Array.from({ length: count }, () => 'word').join(' ')

const firstPage = (counts, { actions = '1. **Do it** Reason. [T-100](PLAN.md)', improvements = 'None.' } = {}) =>
  `# Audit\n\n## Goal and answer\n**Goal**: General audit\n\n## Largest risks\nNone.\n\n## What to do first\n${actions}\n\n## Decisions for you\nNone.\n\n## Counts\n\n${counts}\n\n## Not checked\n- Load.\n\n## Improvements\n${improvements}\n`

function problemsOf(findingsText, { plan = '| T-100 | SEC-01 |\n### T-100\n', readme, page } = {}) {
  const project = mkdtempSync(join(tmpdir(), 'report-'))
  const audit = join(project, 'audit')
  mkdirSync(audit)
  mkdirSync(join(project, 'src'))
  writeFileSync(join(project, 'src/a.ts'), 'one\ntwo\n')
  const counts = countTable(readFindings([{ name: 'FINDINGS.md', lines: findingsText.split('\n') }]))
  writeFileSync(join(audit, 'FINDINGS.md'), findingsText)
  writeFileSync(join(audit, 'PLAN.md'), plan)
  writeFileSync(join(audit, 'README.md'), readme ?? firstPage(counts, page))
  writeFileSync(join(audit, 'DETAILS.md'), '')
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
    [finding({ effect: `${words(20)}. ${words(20)}. ${words(20)}.` }), {}, /Effect has 60 words, the limit is 50/],
    [finding({ effect: `${words(26)}.` }), {}, /Effect: a sentence has 26 words, the limit is 25/],
    [finding({ fix: `${words(21)}.` }), {}, /Fix: a sentence has 21 words, the limit is 20/],
    [finding(), { page: { actions: '1. **Do it** Reason.' } }, /action has no task/],
    [finding(), { page: { actions: '1. Do it. [T-999](PLAN.md)' } }, /action has no task/],
    [finding(), { page: { improvements: '- One.\n'.repeat(6) } }, /"Improvements" has 6 items/],
    [finding(), { page: { improvements: '' } }, /"Improvements" is empty/],
    [finding(), { page: { improvements: `${words(20)}. `.repeat(40) } }, /README.md has \d+ words, the limit is 700/],
    [finding(), { readme: '## Counts\n' }, /exactly these parts/],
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

test('sentences: lists, tables, code, and links', () => {
  const text = 'One `a. b` two. Three [four](http://x.y/z).\n- Five\n- Six\n\n| a | b |\n\n```\ncode. code\n```\n1. Seven'
  assert.deepEqual(sentences(text), ['One code two.', 'Three four.', 'Five', 'Six', 'Seven'])
})

test('the counts use the full name of an area, and the prefix when no area has it', () => {
  const text = finding() + finding({ id: 'COR-01' }) + finding({ id: 'OLD-01' })
  const table = countTable(readFindings([{ name: 'F.md', lines: text.split('\n') }]))
  assert.deepEqual(table.split('\n').slice(2).map((row) => row.split(' | ')[0]), ['| Correctness', '| OLD', '| Security', '| Total'])
})
