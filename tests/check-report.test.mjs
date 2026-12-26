import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { check, countTable, effortTable, parseArguments, readFindings, sentences } from '../skills/run/scripts/check-report.mjs'

const finding = ({ id = 'SEC-01', severity = 'HIGH', status = 'Open', proof = 'Code', evidence = '`src/a.ts:2`', task = 'T-100', effect = 'e', fix = 'f' } = {}) =>
  `## ${id}\n\n**A title** — ${severity}\n\n- **Status**: ${status}\n- **Proof**: ${proof}\n- **Evidence**: ${evidence}\n- **Effect**: ${effect}\n- **Fix**: ${fix}\n- **Task**: ${task}\n`

const words = (count) => Array.from({ length: count }, () => 'word').join(' ')

const smallTask = '| T-100 | Do it | SEC-01 | S | 1 to 4 hours | 5 to 10 minutes | | Open |\n### T-100\n'
const action = (cells) => `| Action | Without it | Size | Person | Agent |\n| --- | --- | --- | --- | --- |\n| ${cells} |`
const firstPage = (counts, effort, { actions = action('Do it [T-100](PLAN.md) | Loss | S | 1 to 4 hours | 5 to 10 minutes'), improvements = 'None.' } = {}) =>
  `# Audit\n\n## Goal and answer\n**Goal**: General audit\n\n## Largest risks\nNone.\n\n## What to do first\n${actions}\n\n## Effort\n\n${effort}\n\n## Decisions for you\nNone.\n\n## Counts\n\n${counts}\n\n## Not checked\n- Load.\n\n## Improvements\n${improvements}\n`

function problemsOf(findingsText, { plan = smallTask, readme, page } = {}) {
  const project = mkdtempSync(join(tmpdir(), 'report-'))
  const audit = join(project, 'audit')
  mkdirSync(audit)
  mkdirSync(join(project, 'src'))
  writeFileSync(join(project, 'src/a.ts'), 'one\ntwo\n')
  const counts = countTable(readFindings([{ name: 'FINDINGS.md', lines: findingsText.split('\n') }]))
  const planFile = { name: 'PLAN.md', lines: plan.split('\n') }
  const effort = effortTable(readFindings([{ name: 'FINDINGS.md', lines: findingsText.split('\n') }]), [planFile])
  writeFileSync(join(audit, 'FINDINGS.md'), findingsText)
  writeFileSync(join(audit, 'PLAN.md'), plan)
  writeFileSync(join(audit, 'README.md'), readme ?? firstPage(counts, effort, page))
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
    [finding(), { plan: 'SEC-01\n### T-100\n' }, /T-100 has no row/],
    [finding(), { plan: smallTask.replace('| S |', '| |') }, /T-100: the plan has no size/],
    [finding(), { plan: smallTask.replace('1 to 4 hours', '1 day') }, /T-100: the size S needs a column with "1 to 4 hours"/],
    [finding(), { readme: 'Not checked' }, /exact table/],
    [finding({ effect: `${words(20)}. ${words(20)}. ${words(20)}.` }), {}, /Effect has 60 words, the limit is 50/],
    [finding({ effect: `${words(26)}.` }), {}, /Effect: a sentence has 26 words, the limit is 25/],
    [finding({ fix: `${words(21)}.` }), {}, /Fix: a sentence has 21 words, the limit is 20/],
    [finding(), { page: { actions: action('Do it | Loss | S | 1 to 4 hours | 5 to 10 minutes') } }, /action has no task/],
    [finding(), { page: { actions: action('Do it T-100 | | S | 1 to 4 hours | 5 to 10 minutes') } }, /does not say what happens/],
    [finding(), { page: { actions: action('Do it T-100 | Loss | M | 1 to 2 days | 10 to 30 minutes') } }, /T-100 needs a column with "S"/],
    [finding(), { page: { improvements: '- One.\n'.repeat(6) } }, /"Improvements" has 6 items/],
    [finding(), { page: { improvements: '' } }, /"Improvements" is empty/],
    [finding(), { page: { improvements: `${words(20)}. `.repeat(40) } }, /README.md has \d+ words, the limit is 750/],
    [finding(), { readme: '## Counts\n' }, /exactly these parts/],
    ['', {}, /No finding/]
  ]
  for (const [text, options, expected] of cases) assert.match(problemsOf(text, options).join('\n'), expected)
})

test('closed findings are not counted and need no task', () => {
  const text = finding({ status: 'Resolved (PR #4)', task: '', evidence: '`src/gone.ts:9`' }) + finding({ id: 'SEC-02', severity: 'LOW' })
  assert.match(countTable(readFindings([{ name: 'F.md', lines: text.split('\n') }])), /\| Total \| 0 \| 0 \| 0 \| 1 \| 1 \|/)
  assert.deepEqual(problemsOf(text, { plan: smallTask.replace('SEC-01', 'SEC-02') }), [])
})

test('arguments', () => {
  const { folder, roots, countsOnly, effortOnly } = parseArguments(['audit', '--root', '/p', '--root', 'api=/q', '--counts'])
  assert.deepEqual([folder, roots, countsOnly, effortOnly], ['audit', { '': '/p', api: '/q' }, true, false])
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

test('the effort has the needed tasks of severe findings, and no finished task', () => {
  const findings = readFindings([{ name: 'F.md', lines: (finding({ task: 'T-102' }) + finding({ id: 'SEC-02', severity: 'LOW', task: 'T-103' })).split('\n') }])
  const rows = ['| T-101 | a | M | | Open |', '| T-102 | b | L | T-101, T-104 | Open |', '| T-103 | c | S | | Open |', '| T-104 | d | XL | | Done |']
  const [, , severe, full] = effortTable(findings, [{ name: 'PLAN.md', lines: rows }]).split('\n')
  assert.match(severe, /\| 2 \| 4 to 7 days \| 0\.5 to 2 hours \|$/)
  assert.match(full, /\| 3 \| 4 to 7\.5 days \| 1 to 2 hours \|$/)
})

test('the sizes in report.md are the sizes that the script accepts', () => {
  const report = readFileSync(join(import.meta.dirname, '../skills/run/reference/report.md'), 'utf8')
  const sizes = [...report.matchAll(/^ {2}\| (S|M|L|XL) \| ([^|]+) \| ([^|]+) \|$/gm)]
  assert.equal(sizes.length, 4)
  for (const [, size, person, agent] of sizes) {
    const plan = smallTask.replace('S | 1 to 4 hours | 5 to 10 minutes', `${size} | ${person} | ${agent}`)
    assert.deepEqual(problemsOf(finding(), { plan }).filter((problem) => problem.startsWith('T-100')), [], size)
  }
})
