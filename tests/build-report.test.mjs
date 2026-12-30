import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildReports, privatePaths } from '../skills/codebase-checkup/scripts/build-report.mjs'
import { check } from '../skills/codebase-checkup/scripts/check-report.mjs'
import { toHtml } from '../skills/codebase-checkup/scripts/markdown-to-html.mjs'

const finding = (id, severity, status = 'Open') =>
  `## ${id}\n\n**Title of ${id}** — ${severity}\n\n- **Status**: ${status}\n- **Proof**: Code\n- **Evidence**: \`src/a.ts:1\`\n- **Effect**: e\n- **Fix**: f\n- **Task**: T-100\n`

const FILES = {
  'README.md': '# Audit of x\n\n2030-01-01. [Details](DETAILS.md)\n\n## Goal and answer\n\nNo. [COR-01](FINDINGS.md#cor-01) [T-100](PLAN.md) [D-01](DECISIONS.md) [old](history/a.md) [web](https://example.com)\n\n## Not checked\n\n- Load.\n\n## Improvements\n\n- Use `src/b.ts:4`.\n',
  'FINDINGS.md': `# Security\n\n${finding('SEC-01', 'LOW')}\n${finding('SEC-02', 'HIGH', 'Resolved (#1)')}\n# Correctness\n\n${finding('COR-01', 'HIGH')}`,
  'PLAN.md': '# Plan\n\n| Task | Size |\n| :--- | :--- |\n| T-100 | S |\n\n### T-100\n\n1. Secret step.\n',
  'DECISIONS.md': '# Decisions\n\n## D-01\n\n**Which one?**\n',
  'DETAILS.md': '# Details\n\n## Method\n\nThe work folder is hidden.\n\n## 5. Not checked\n\n- The gateway.\n\n## Refuted\n\nNone.\n'
}

function auditWith(files) {
  const folder = mkdtempSync(join(tmpdir(), 'audit-'))
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text)
  return folder
}

test('the report stands alone, with the most severe finding first', () => {
  const report = buildReports(auditWith(FILES))['REPORT.md']
  assert.ok(report.indexOf('#### COR-01:') < report.indexOf('#### SEC-01:'))
  assert.ok(!report.includes('SEC-02'))
  assert.match(report, /Closed findings that are not in this report: 1\./)
  assert.match(report, /\[COR-01\]\(#cor-01-title-of-cor-01\) \[T-100\]\(#5-plan\) \[D-01\]\(#d-01\) old \[web\]\(https:\/\/example\.com\)/)
  assert.match(report, /\| Title of COR-01 \| Correctness \| High \| n\/a \| \[T-100\]\(#5-plan\) \|/)
  assert.match(report, /### What was not checked\n\n- The gateway\.\n/)
  const html = toHtml(report)
  for (const [, anchor] of report.matchAll(/\]\(#([^)]+)\)/g)) assert.ok(html.includes(`id="${anchor}"`), anchor)
  assert.doesNotMatch(report, /\]\([^#h]|Secret step|work folder|Details/)
})

test('the table of personal data is in the report, only when the audit has one', () => {
  assert.doesNotMatch(buildReports(auditWith(FILES))['REPORT.md'], /Personal data/)
  const details = `${FILES['DETAILS.md']}\n## Personal data\n\n| Data | Stored in |\n| --- | --- |\n| Email | people |\n\n## Method 2\n`
  const reports = buildReports(auditWith({ ...FILES, 'DETAILS.md': details }))
  assert.match(reports['REPORT.md'], /### Personal data\n\n\| Data \| Stored in \|[^#]*\| Email \| people \|\n\n### What the scores mean/)
  assert.doesNotMatch(reports['SUMMARY.md'], /Personal data/)
  const withCalls = buildReports(auditWith({ ...FILES, 'DETAILS.md': `${details}\n## Model calls\n\n| Call | Input |\n| --- | --- |\n| Answer | Question |\n` }))['REPORT.md']
  assert.match(withCalls, /### Personal data\n[^#]*### Model calls\n\n\| Call \| Input \|[^#]*### What the scores mean/)
  const withCryptography = buildReports(auditWith({ ...FILES, 'DETAILS.md': `${details}\n## Cryptography in use\n\n| Purpose | Algorithm |\n| --- | --- |\n| Records | AES |\n` }))['REPORT.md']
  assert.match(withCryptography, /### Personal data\n[^#]*### Cryptography in use\n\n\| Purpose \| Algorithm \|/)
})

test('the summary has no places in the code and no findings', () => {
  const summary = buildReports(auditWith(FILES))['SUMMARY.md']
  assert.match(summary, /No\. COR-01 T-100 D-01 old \[web\]/)
  assert.doesNotMatch(summary, /src\/|Improvements|## Findings/)
})

test('a path of this computer is found', () => {
  assert.equal(privatePaths({ 'REPORT.md': 'fine: /home/node/app\n' }).length, 0)
  assert.match(privatePaths({ 'REPORT.md': `see ${homedir()}/x\n` })[0], /REPORT\.md/)
})

test('the check of the audit does not read the built files', () => {
  const folder = auditWith(FILES)
  const before = check(folder, { '': folder }).problems
  for (const [name, text] of Object.entries(buildReports(folder))) writeFileSync(join(folder, name), text)
  assert.deepEqual(check(folder, { '': folder }).problems, before)
})

test('HTML: text of the project cannot become code of the page', () => {
  const html = toHtml('# A & B\n\n**<img src=x onerror=alert(1)>** `<b>` [x](javascript:alert(1)) [y](#a-b)\n\n| a | b |\n| --- | --- |\n| 1 | `<i>` |\n\n1. One\n   - Inner\n2. Two\n')
  assert.doesNotMatch(html, /<img|<b>|<i>|href="javascript/)
  assert.match(html, /<h1 id="a--b">A &amp; B<\/h1>/)
  assert.match(html, /<a href="#a-b">y<\/a>/)
  assert.match(html, /<td><code>&lt;i&gt;<\/code><\/td>/)
  assert.match(html, /<ol><li>One<ul><li>Inner<\/li><\/ul><\/li><li>Two<\/li><\/ol>/)
})

test('the report shows how many sets found a finding, only when the audit says it', () => {
  const single = buildReports(auditWith(FILES))['REPORT.md']
  assert.doesNotMatch(single, /Found by/)
  const thorough = { ...FILES, 'FINDINGS.md': FILES['FINDINGS.md'].replaceAll('- **Proof**: Code\n', '- **Proof**: Code\n- **Found by**: 1 of 3 sets\n') }
  const folder = auditWith(thorough)
  const report = buildReports(folder)['REPORT.md']
  assert.match(report, /\| Proof \| Found by \| Task \|\n[^\n]*\n\| High \| Code \| 1 of 3 sets \|/)
  assert.match(report, /- \*\*Found by\*\* says/)
  const before = auditWith(FILES)
  assert.deepEqual(check(folder, { '': folder }).problems, check(before, { '': before }).problems)
})

test('the readiness for a standard has its own part, only when the audit checked one', () => {
  assert.doesNotMatch(buildReports(auditWith(FILES))['REPORT.md'], /Compliance readiness/)
  const compliance = '# Compliance readiness\n\n## HIPAA\n\n| Requirement | Status |\n| --- | --- |\n| 1 | [COR-01](FINDINGS.md#cor-01) |\n\n### Questions for the owner\n\n- Who?\n'
  const readme = FILES['README.md'].replace('## Not checked', '## Compliance readiness\n\nSee [the table](COMPLIANCE.md).\n\n## Not checked')
  const reports = buildReports(auditWith({ ...FILES, 'README.md': readme, 'COMPLIANCE.md': compliance }))
  assert.match(reports['REPORT.md'], /\| \[8\. Compliance readiness\]\(#8-compliance-readiness\) \|/)
  assert.match(reports['REPORT.md'], /See \[the table\]\(#8-compliance-readiness\)/)
  assert.match(reports['REPORT.md'], /## 8\. Compliance readiness\n\n### HIPAA\n[^#]*\[COR-01\]\(#cor-01-title-of-cor-01\)[^#]*#### Questions for the owner\n\n- Who\?\n$/)
  assert.match(reports['SUMMARY.md'], /## Compliance readiness\n\nSee the table\./)
  assert.doesNotMatch(reports['SUMMARY.md'], /Who\?/)
})
