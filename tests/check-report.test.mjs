import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { baseScore, rating } from '../skills/codebase-checkup/scripts/cvss.mjs'
import { areaTable, check, effortTable, fill, overallText, parseArguments, readFindings, readinessTable, sentences, standards } from '../skills/codebase-checkup/scripts/check-report.mjs'

const SCORES = '- **CVSS**: 7.5 High (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N)\n- **CWE**: CWE-862 Missing Authorization\n'
const AREAS = '## Areas\n\n| Area | Checked | Note |\n| --- | --- | --- |\n| Security | Yes | |\n'

const finding = ({ id = 'SEC-01', severity = 'HIGH', status = 'Open', proof = 'Code', evidence = '`src/a.ts:2`', task = 'T-100', effect = 'e', fix = 'f', scores = SCORES } = {}) =>
  `## ${id}\n\n**A title** — ${severity}\n\n- **Status**: ${status}\n- **Proof**: ${proof}\n${/^(SEC|CRY)-/.test(id) ? scores : ''}- **Evidence**: ${evidence}\n- **Effect**: ${effect}\n- **Fix**: ${fix}\n- **Task**: ${task}\n`

const words = (count) => Array.from({ length: count }, () => 'word').join(' ')

const smallTask = '| T-100 | Do it | SEC-01 | S | 1 to 4 hours | 5 to 10 minutes | | Open |\n### T-100\n'
const action = (cells) => `| Action | Without it | Size | Person | Agent |\n| --- | --- | --- | --- | --- |\n| ${cells} |`
const firstPage = ({ actions = action('Do it [T-100](PLAN.md) | Loss | S | 1 to 4 hours | 5 to 10 minutes'), improvements = 'None.', compliance = false } = {}) =>
  `# Audit\n\n## Overall result\n\n## Goal and answer\n**Goal**: General audit\n\n## Result by area\n\n${compliance ? '## Compliance readiness\n\n' : ''}## Largest risks\nNone.\n\n## What to do first\n${actions}\n\n## Effort\n\n## Decisions for you\nNone.\n\n## Not checked\n- Load.\n\n## Improvements\n${improvements}\n`

function problemsOf(findingsText, { plan = smallTask, readme, page, details = AREAS, folder = 'audit', covers, compliance } = {}) {
  const project = mkdtempSync(join(tmpdir(), 'report-'))
  const audit = join(project, folder)
  mkdirSync(audit, { recursive: true })
  mkdirSync(join(project, 'src'))
  writeFileSync(join(project, 'src/a.ts'), 'one\ntwo\n')
  writeFileSync(join(audit, 'FINDINGS.md'), findingsText)
  writeFileSync(join(audit, 'PLAN.md'), plan)
  writeFileSync(join(audit, 'README.md'), readme ?? firstPage(page).replace('# Audit\n', `# Audit\n${covers ? `\n**Covers only**: ${covers}\n` : ''}`))
  writeFileSync(join(audit, 'DETAILS.md'), details)
  if (compliance) writeFileSync(join(audit, 'COMPLIANCE.md'), compliance)
  if (!readme) fill(audit)
  return check(audit, { '': project, api: project }).problems
}

test('a correct report has no problems', () => {
  assert.deepEqual(problemsOf(finding()), [])
  assert.deepEqual(problemsOf(finding({ evidence: '`api/src/a.ts:1-2`' })), [])
  assert.deepEqual(problemsOf(finding({ evidence: 'The port of `localhost:8080` and `5432:5432`.' })), [])
})

test('each defect of a report is found', () => {
  const cases = [
    [finding() + finding(), {}, /used 2 or more times/],
    [finding({ evidence: '`src/b.ts:1`' }), {}, /does not exist/],
    [finding({ evidence: '`src/a.ts:3`' }), {}, /has 2 lines, not 3/],
    [finding({ evidence: '`deploy/Dockerfile:1`' }), {}, /deploy\/Dockerfile does not exist/],
    [finding({ severity: 'SEVERE' }), {}, /unknown severity/],
    [finding({ proof: 'Verify' }), {}, /cannot be HIGH/],
    [finding({ task: 'T-999' }), {}, /no section in the plan/],
    [finding({ task: '' }), {}, /field Task is empty/],
    [finding(), { plan: '### T-100\n' }, /plan does not name it/],
    [finding(), { plan: 'SEC-01\n### T-100\n' }, /T-100 has no row/],
    [finding(), { plan: smallTask.replace('| S |', '| |') }, /T-100: the plan has no size/],
    [finding(), { plan: smallTask.replace('1 to 4 hours', '1 day') }, /T-100: the size S needs a column with "1 to 4 hours"/],
    [finding(), { readme: '## Overall result\nGood.\n' }, /"Overall result" is not up to date/],
    [finding({ effect: `${words(20)}. ${words(20)}. ${words(20)}.` }), {}, /Effect has 60 words, the limit is 50/],
    [finding({ effect: `${words(26)}.` }), {}, /Effect: a sentence has 26 words, the limit is 25/],
    [finding({ fix: `${words(21)}.` }), {}, /Fix: a sentence has 21 words, the limit is 20/],
    [finding(), { page: { actions: action('Do it | Loss | S | 1 to 4 hours | 5 to 10 minutes') } }, /action has no task/],
    [finding(), { page: { actions: action('Do it T-100 | | S | 1 to 4 hours | 5 to 10 minutes') } }, /does not say what happens/],
    [finding(), { page: { actions: action('Do it T-100 | Loss | M | 1 to 2 days | 10 to 30 minutes') } }, /T-100 needs a column with "S"/],
    [finding(), { page: { improvements: '- One.\n'.repeat(6) } }, /"Improvements" has 6 items/],
    [finding(), { page: { improvements: '' } }, /"Improvements" is empty/],
    [finding(), { page: { improvements: `${words(20)}. `.repeat(40) } }, /README.md has \d+ words of its own, the limit is 650/],
    [finding(), { readme: '## Effort\n' }, /exactly these parts/],
    [finding(), { page: { actions: action('Do it T-100 in `src/a.ts:1` | Loss | S | 1 to 4 hours | 5 to 10 minutes') } }, /"What to do first" names the place/],
    [finding(), { details: '' }, /no table under the heading "Areas"/],
    [finding(), { details: AREAS.replace('Security', 'Safety') }, /unknown area "Safety"/],
    [finding(), { details: AREAS.replace('Yes', 'Partly') }, /say why the area "Security"/],
    [finding(), { details: AREAS.replace('Yes | |', 'No | No access |') }, /the table does not say that it was checked/],
    [finding(), { details: AREAS.replace('Yes | |', 'Not used | No server |') }, /the table does not say that it was checked/],
    [finding(), { details: AREAS.replace('Yes', 'Not used') }, /how you know that the product does not use it/],
    [finding({ scores: '' }), {}, /field CVSS is empty[^]*field CWE needs/],
    [finding({ id: 'CRY-01', scores: '' }), {}, /CRY-01: the field CVSS is empty[^]*field CWE needs/],
    [finding({ scores: SCORES.replace('/A:N', '') }), {}, /CVSS vector is not complete/],
    [finding({ severity: 'LOW' }), {}, /severity is Low, but CVSS says High/],
    [finding({ scores: `${SCORES}- **CVE**: yes\n` }), {}, /field CVE must start/],
    ['', {}, /No finding/]
  ]
  for (const [text, options, expected] of cases) assert.match(problemsOf(text, options).join('\n'), expected)
})

test('a small audit says what it covers, in its own folder', () => {
  const small = { folder: 'audit/flow-pay', covers: 'the flow "Pay"' }
  assert.deepEqual(problemsOf(finding(), small), [])
  assert.deepEqual(problemsOf(finding(), { folder: 'audit/changes-2030-01-01-1a2b3c4', covers: 'the changes since 1a2b3c4d.' }), [])
  assert.deepEqual(problemsOf(finding(), { folder: 'audit/secrets', covers: 'the secrets in git' }), [])
  assert.deepEqual(problemsOf('No finding.\n', { ...small, plan: '', page: { actions: 'None.' } }), [])
  assert.match(problemsOf('No finding.\n').join('\n'), /No finding has a heading/)
  assert.match(problemsOf(finding(), { folder: 'audit/flow-pay' }).join('\n'), /must say "\*\*Covers only/)
  assert.match(problemsOf(finding(), { covers: 'the flow "Pay"' }).join('\n'), /folder of the full audit/)
  assert.match(problemsOf(finding(), { ...small, covers: 'some code' }).join('\n'), /"Covers only" must be/)
  const files = [{ name: 'README.md', lines: ['**Covers only**: the flow "Pay".', '## Overall result', '**Covers only**: x'] }]
  assert.match(overallText([], files), /^\*\*This is not a full audit\.\*\* It covers only the flow "Pay", .*Risk of this part: no open finding/)
})

test('a script calculates the score, and a reason can explain a different severity', () => {
  const vector = SCORES.replace('7.5 High (', '').replace('A:N)', 'A:N')
  assert.deepEqual(problemsOf(finding({ scores: vector })), [])
  assert.deepEqual(problemsOf(finding({ severity: 'LOW', scores: `${SCORES}- **Severity note**: Only in a test.\n` })), [])
  assert.deepEqual(problemsOf(finding({ scores: '- **CVSS**: Not scored: only hygiene\n- **CWE**: None: no type fits\n' })), [])
})

test('a finding about quantum computers needs a reason and no score', () => {
  const scores = '- **CVSS**: Not scored: readiness for quantum computers\n- **CWE**: None: no weakness today\n'
  assert.deepEqual(problemsOf(finding({ id: 'CRY-01', severity: 'MEDIUM', scores }), { plan: smallTask.replace('SEC-01', 'CRY-01'), details: AREAS.replaceAll('Security', 'Cryptography') }), [])
})

test('CVSS 3.1 base scores', () => {
  // Published by NVD: CVE-2021-44228, CVE-2014-0160, CVE-2017-0144, CVE-2020-11022
  const known = {
    'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H': [10, 'Critical'],
    'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N': [7.5, 'High'],
    'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H': [8.8, 'High'],
    'CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N': [6.1, 'Medium'],
    'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H': [9.8, 'Critical'],
    'CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:C/C:H/I:H/A:H': [8.8, 'High'],
    'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N': [0, 'None']
  }
  for (const [vector, expected] of Object.entries(known)) assert.deepEqual([baseScore(vector), rating(baseScore(vector))], expected, vector)
  assert.equal(baseScore('CVSS:3.1/AV:X/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N'), undefined)
})

test('closed findings are not counted and need no task', () => {
  const text = finding({ status: 'Resolved (PR #4)', task: '', evidence: '`src/gone.ts:9`' }) + finding({ id: 'SEC-02', severity: 'LOW', scores: `${SCORES}- **Severity note**: n\n` })
  assert.match(areaTable(readFindings([{ name: 'F.md', lines: text.split('\n') }]), []), /\| \*\*All\*\* \| Low risk \| 0 \| 0 \| 0 \| 1 \| 1 \|/)
  assert.deepEqual(problemsOf(text, { plan: smallTask.replace('SEC-01', 'SEC-02') }), [])
})

test('arguments', () => {
  const { folder, roots, shouldFill } = parseArguments(['audit', '--root', '/p', '--root', 'api=/q', '--fill'])
  assert.deepEqual([folder, roots, shouldFill], ['audit', { '': '/p', api: '/q' }, true])
})

test('sentences: lists, tables, code, and links', () => {
  const text = 'One `a. b` two. Three [four](http://x.y/z).\n- Five\n- Six\n\n| a | b |\n\n```\ncode. code\n```\n1. Seven'
  assert.deepEqual(sentences(text), ['One code two.', 'Three four.', 'Five', 'Six', 'Seven'])
})

test('the result of each area: the worst first, with areas that were not checked', () => {
  const findings = readFindings([{ name: 'F.md', lines: (finding({ severity: 'LOW' }) + finding({ id: 'COR-01' }) + finding({ id: 'OLD-01' })).split('\n') }])
  const details = `${AREAS}| Performance | No | No server |\n| Data | Yes | |\n| Correctness | Partly | No time |\n| AI features | Not used | No model in the code |\n`
  const files = [{ name: 'DETAILS.md', lines: details.split('\n') }]
  assert.deepEqual(areaTable(findings, files).split('\n').slice(2).map((row) => row.split(' | ').slice(0, 2).join(': ').slice(2)), [
    'Correctness: High risk, partly checked',
    'OLD: High risk',
    'Security: Low risk',
    'AI features: Not used',
    'Data: No problem found',
    'Performance: Not checked',
    '**All**: High risk'
  ])
  assert.match(overallText(findings, files), /Overall risk: High\.\*\* Open findings: 3 \(0 critical, 2 high, 0 medium, 1 low\).*Performance, Correctness\.$/)
})

test('the effort has the needed tasks of severe findings, and no finished task', () => {
  const findings = readFindings([{ name: 'F.md', lines: (finding({ task: 'T-102' }) + finding({ id: 'SEC-02', severity: 'LOW', task: 'T-103' })).split('\n') }])
  const rows = ['| T-101 | a | M | | Open |', '| T-102 | b | L | T-101, T-104 | Open |', '| T-103 | c | S | | Open |', '| T-104 | d | XL | | Done |']
  const [, , severe, full] = effortTable(findings, [{ name: 'PLAN.md', lines: rows }]).split('\n')
  assert.match(severe, /\| 2 \| 4 to 7 days \| 0\.5 to 2 hours \|$/)
  assert.match(full, /\| 3 \| 4 to 7\.5 days \| 1 to 2 hours \|$/)
})

test('the sizes in report.md are the sizes that the script accepts', () => {
  const report = readFileSync(join(import.meta.dirname, '../skills/codebase-checkup/reference/report.md'), 'utf8')
  const sizes = [...report.matchAll(/^ {2}\| (S|M|L|XL) \| ([^|]+) \| ([^|]+) \|$/gm)]
  assert.equal(sizes.length, 4)
  for (const [, size, person, agent] of sizes) {
    const plan = smallTask.replace('S | 1 to 4 hours | 5 to 10 minutes', `${size} | ${person} | ${agent}`)
    assert.deepEqual(problemsOf(finding(), { plan }).filter((problem) => problem.startsWith('T-100')), [], size)
  }
})

const [STANDARD] = standards()
const readinessPage = () => ({ page: { compliance: true } })
const GAP_ROW = 'Gap found | [SEC-01](FINDINGS.md#sec-01)'
const complianceText = ({ rows = {}, label = STANDARD.label, note = '' } = {}) =>
  `# Compliance readiness\n\n## ${label}\n\n${note}\n\n| Requirement | What it asks | Status | Evidence or reason |\n| :--- | :--- | :--- | :--- |\n${STANDARD.ids
    .flatMap((id, index) => (rows[index] === null ? [] : [`| ${id} | What | ${rows[index] ?? 'Cannot tell from code | Ask the hosting'} |`]))
    .join('\n')}\n\n### Questions for the owner\n\n| A | B |\n| --- | --- |\n| c | d |\n`

test('a correct table of readiness has no problems, and the first page shows its result', () => {
  const compliance = complianceText({ rows: { 0: GAP_ROW, 1: 'Evidence found | `src/a.ts:1`', 2: 'Does not apply | No such data' } })
  assert.deepEqual(problemsOf(finding(), { ...readinessPage(), compliance }), [])
  assert.deepEqual(problemsOf(finding(), { ...readinessPage(), compliance, folder: 'audit/compliance', covers: `the readiness for ${STANDARD.label}` }), [])
})

test('each defect of a table of readiness is found', () => {
  const cases = [
    [{ rows: { 0: null } }, /has no row/],
    [{ rows: { 0: 'Fine | x' } }, /the status must be one of/],
    [{ rows: { 0: 'Gap found | We saw it' } }, /a gap needs a finding/],
    [{ rows: { 0: 'Gap found | [SEC-77](FINDINGS.md)' } }, /a gap needs a finding/],
    [{ rows: { 0: 'Evidence found | The README says so' } }, /needs a place in the code/],
    [{ rows: { 0: 'Evidence found | `src/a.ts:9`' } }, /has 2 lines, not 9/],
    [{ rows: { 0: 'Does not apply | ' } }, /give the evidence or the reason/],
    [{ label: 'SOC 2' }, /unknown standard "SOC 2"/],
    [{ note: 'The product is compliant.' }, /do not write "compliant"/]
  ]
  for (const [change, expected] of cases) assert.match(problemsOf(finding(), { ...readinessPage(), compliance: complianceText(change) }).join('\n'), expected)
  assert.match(problemsOf(finding(), { compliance: complianceText() }).join('\n'), /exactly these parts in this order: .*Result by area, Compliance readiness, Largest risks/)
  assert.match(problemsOf(finding(), { folder: 'audit/compliance', covers: 'the readiness for HIPAA' }).join('\n'), /COMPLIANCE\.md does not exist/)
  const closed = finding({ status: 'Resolved (#1)' }) + finding({ id: 'COR-01' })
  assert.match(problemsOf(closed, { ...readinessPage(), plan: smallTask.replace('SEC-01', 'COR-01'), compliance: complianceText({ rows: { 0: GAP_ROW } }) }).join('\n'), /its findings are closed/)
})

test('the result of a standard comes from its gaps', () => {
  const resultOf = (rows, severity) => {
    const files = [{ name: 'COMPLIANCE.md', lines: complianceText({ rows }).split('\n') }]
    const findings = readFindings([{ name: 'F.md', lines: finding({ severity }).split('\n') }])
    return readinessTable(findings, files).split('\n')[2].split(' | ').slice(1, 3)
  }
  assert.deepEqual(resultOf({}, 'HIGH'), ['No gap found in the code', '0'])
  assert.deepEqual(resultOf({ 0: GAP_ROW }, 'MEDIUM'), ['Gaps to close', '1'])
  assert.deepEqual(resultOf({ 0: GAP_ROW, 1: GAP_ROW }, 'HIGH'), ['Large gaps', '2'])
})
