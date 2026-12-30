#!/usr/bin/env node
import { existsSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { areaResults, checkedAreas, isOpen, markdownFiles, READINESS_PART, readFindings, SEVERITIES } from './check-report.mjs'
import { makePdfs, removeOldPdfs } from './make-pdf.mjs'

const OPTIONAL_TABLES = ['Personal data', 'Cryptography in use', 'Model calls', 'AI setup files']
const PARTS_OF_THE_SUMMARY = ['Overall result', 'Goal and answer', 'Result by area', READINESS_PART, 'Largest risks', 'What to do first', 'Effort', 'Decisions for you', 'Not checked']
const RESULT_PARTS = ['Overall result', 'Goal and answer', 'Result by area', READINESS_PART]
const ACTION_PARTS = ['Largest risks', 'What to do first', 'Effort', 'Decisions for you', 'Improvements']
const SECTIONS = {
  result: ['1. Result', 'Is it good or not? The overall risk, the answer to the goal, and the result of each area'],
  actions: ['2. Risks and next steps', 'What can happen, what to do first, how long it takes, and what you must decide'],
  list: ['3. List of findings', 'All open findings in one table, with severity and score'],
  details: ['4. Findings in detail', 'For each area: what happens, where it is in the code, and how to fix it'],
  plan: ['5. Plan', 'All tasks in their order, with the time'],
  decisions: ['6. Decisions', 'The questions for the owner, with the options'],
  limits: ['7. Scope and scores', 'What was checked and what was not, and what the scores mean'],
  compliance: ['8. Compliance readiness', 'For each standard: each requirement with its status, and the questions that the code cannot answer']
}
const SECTION_OF_FILE = { FINDINGS: 'list', PLAN: 'plan', DECISIONS: 'decisions', DETAILS: 'limits', COMPLIANCE: 'compliance' }
const SCALE = `| Severity | CVSS 3.1 score | Meaning |
| :--- | :--- | :--- |
| Critical | 9.0 to 10.0 | It causes loss now, or anybody without an account can cause it |
| High | 7.0 to 8.9 | It can cause a money error, data loss, access to data of others, or a failure that nobody sees |
| Medium | 4.0 to 6.9 | A real defect or risk with a limited effect |
| Low | 0.1 to 3.9 | A small effect, or a condition that is not present today |

- **Severity** is the rating for this project. Each finding has one.
- **CVSS** is the public standard for the score of a security problem. Only findings of security or cryptography and known vulnerabilities have it; the others show "n/a". It does not measure other defects, such as a wrong total. This audit chose the values, and a script calculated the score.
- **CWE** is the public list of types of weakness. **CVE** is the public ID of a known vulnerability in a package. A defect in the code of this project has no CVE.
- **Proof** says how the audit knows it. \`Test\`: a test showed it. \`Command\`: the output of a tool shows it. \`Code\`: the lines show it. \`Verify\`: it is probable, but somebody must check it.`
const FOUND_BY_NOTE = '- **Found by** says how many of the independent sets of reviewers found it. A low number does not make a finding less true: other agents tried to refute each critical, high, and medium one.'
const TEXT_FIELDS = { Effect: 'What happens', Evidence: 'Where and why', Fix: 'How to fix it', 'Severity note': 'Why this severity' }
const CODE_AT_START = /^[A-Z]{1,5}-\d+(?=:|$)/
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g
const DETAILS_LINK = /\s*\[Details\]\(DETAILS\.md\)/g
const PATHS_OF_THIS_COMPUTER = [homedir(), tmpdir(), '/private/tmp/', '/var/folders/', '.cache/codebase-checkup', '.cache/project-audit']

function anchorOf(heading) {
  return heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
}

function headingsOf(text) {
  return [...text.matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) => heading)
}

function linkInside(text) {
  const headings = headingsOf(text)
  const anchorOfCode = Object.fromEntries(headings.flatMap((heading) => (CODE_AT_START.test(heading) ? [[heading.match(CODE_AT_START)[0], anchorOf(heading)]] : [])))
  return text.replace(LINK, (link, label, target) => {
    if (/^https?:/.test(target)) return link
    if (anchorOfCode[label]) return `[${label}](#${anchorOfCode[label]})`
    const section = SECTION_OF_FILE[basename(target.split('#')[0], '.md').split('-')[0]] ?? (target.startsWith('#') && target.slice(1))
    return SECTIONS[section] ? `[${label}](#${anchorOf(SECTIONS[section][0])})` : label
  })
}

function parts(lines) {
  const starts = lines.flatMap((line, index) => (/^## /.test(line) ? [index] : []))
  return {
    head: lines.slice(0, starts[0]).join('\n').trim(),
    sections: starts.map((start, position) => ({ name: lines[start].slice(3).trim(), text: lines.slice(start + 1, starts[position + 1]).join('\n').trim() }))
  }
}

function deeper(text) {
  return text.replace(/^(#{1,5}) /gm, '$1# ')
}

function withoutTitle(lines) {
  return lines.join('\n').replace(/^\s*# .+\n/, '').trim()
}

function oneLine(text) {
  return text.trim().replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|')
}

function table(head, rows) {
  return [`| ${head.join(' | ')} |`, `| ${head.map(() => ':---').join(' | ')} |`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n')
}

function nameOf(severity) {
  return `${severity[0]}${severity.slice(1).toLowerCase()}`
}

function scoreOf({ CVSS: cvss = '' }) {
  return cvss.match(/^\d+\.\d/)?.[0] ?? ''
}

function taskLink(task = '') {
  return task.trim().replace(/^T-\d+$/, (id) => `[${id}](#plan)`)
}

function withLink(cwe) {
  return cwe.replace(/^CWE-(\d+)/, (code, number) => `[${code}](https://cwe.mitre.org/data/definitions/${number}.html)`)
}

function findingText({ id, title, severity, fields }) {
  const facts = [
    ['Severity', nameOf(severity)],
    ['CVSS', fields.CVSS],
    ['Weakness', fields.CWE && withLink(fields.CWE)],
    ['Known vulnerability', fields.CVE],
    ['Proof', fields.Proof],
    ['Found by', fields['Found by']],
    ['Status', /^Open\s*$/i.test(fields.Status ?? '') ? '' : fields.Status],
    ['Task', taskLink(fields.Task)]
  ].filter(([, value]) => value?.trim())
  const texts = Object.entries(TEXT_FIELDS).filter(([field]) => fields[field]?.trim())
  return [
    `#### ${id}: ${title}`,
    table(facts.map(([name]) => name), [facts.map(([, value]) => oneLine(value))]),
    ...texts.map(([field, name]) => `**${name}**: ${fields[field].trim()}`)
  ].join('\n\n')
}

function bySeverity(one, other) {
  return SEVERITIES.indexOf(one.severity) - SEVERITIES.indexOf(other.severity)
}

function findingList(findings, files) {
  const closed = findings.filter((finding) => !isOpen(finding)).length
  const rows = areaResults(findings, files)
    .flatMap(({ label, findings: own }) => own.map((finding) => ({ ...finding, label })))
    .sort(bySeverity)
    .map(({ id, title, severity, label, fields }) => [`[${id}](#list)`, oneLine(title), label, nameOf(severity), scoreOf(fields) || 'n/a', taskLink(fields.Task)])
  return [
    rows.length === 0 ? 'No open finding.' : table(['ID', 'Finding', 'Area', 'Severity', 'CVSS', 'Task'], rows),
    ...(closed > 0 ? [`Closed findings that are not in this report: ${closed}.`] : [])
  ].join('\n\n')
}

function findingDetails(findings, files) {
  const areas = areaResults(findings, files)
  return areas
    .map(({ label, result, findings: own }) => [`### ${label}: ${result}`, ...[...own].sort(bySeverity).map(findingText)].join('\n\n'))
    .join('\n\n')
}

function contents(keys) {
  return table(['Part', 'What you find there'], Object.entries(SECTIONS).filter(([key]) => keys.includes(key)).map(([key, [name, text]]) => [`[${name}](#${key})`, text]))
}

function planTable(lines) {
  const table = lines.filter((line) => /^\|/.test(line))
  return table.length === 0 ? 'None.' : table.join('\n')
}

function partOf(lines, heading) {
  const start = lines.findIndex((line) => new RegExp(`^#{1,6} (?:\\d+\\.\\s*)?${heading}`, 'i').test(line))
  if (start === -1) return ''
  const next = lines.findIndex((line, index) => index > start && /^#{1,6} /.test(line))
  return lines.slice(start + 1, next === -1 ? undefined : next).join('\n').trim()
}

export function buildReports(folder) {
  const files = markdownFiles(folder)
  const linesOf = (name) => files.find((file) => file.name === name)?.lines ?? []
  if (linesOf('README.md').length === 0) throw new Error(`no README.md of an audit in ${folder}`)
  const { head, sections } = parts(linesOf('README.md').join('\n').replace(DETAILS_LINK, '').split('\n'))
  const findings = readFindings(files)
  const show = (names, level) => names.flatMap((name) => sections.filter((section) => section.name === name).map(({ text }) => `${level} ${name}\n\n${text}`)).join('\n\n')
  const optionalTables = OPTIONAL_TABLES.map((name) => [name, partOf(linesOf('DETAILS.md'), name)]).filter(([, text]) => text)
  const areas = checkedAreas(files).map(({ label, checked, note }) => [label, checked, note ?? ''])
  const compliance = deeper(withoutTitle(linesOf('COMPLIANCE.md')))
  const texts = {
    result: show(RESULT_PARTS, '###'),
    actions: show(ACTION_PARTS, '###'),
    list: findingList(findings, files),
    details: findingDetails(findings, files),
    plan: planTable(linesOf('PLAN.md')),
    decisions: deeper(withoutTitle(linesOf('DECISIONS.md'))) || 'None.',
    limits: `### What was checked\n\n${table(['Area', 'Checked', 'Note'], areas)}\n\n### What was not checked\n\n${partOf(linesOf('DETAILS.md'), 'Not checked') || 'None.'}\n\n${optionalTables.map(([name, text]) => `### ${name}\n\n${text}\n\n`).join('')}### What the scores mean\n\n${[SCALE, ...(findings.some((finding) => isOpen(finding) && finding.fields['Found by']?.trim()) ? [FOUND_BY_NOTE] : [])].join('\n')}`,
    ...(compliance && { compliance })
  }
  const report = [
    head,
    '**Confidential.** This report describes open problems and where they are in the code. Share it only with people who fix them or are responsible for them.',
    `## Contents\n\n${contents(Object.keys(texts))}`,
    ...Object.entries(texts).map(([key, text]) => `## ${SECTIONS[key][0]}\n\n${text}`)
  ].join('\n\n')
  const summary = [
    head,
    '**Confidential.** This summary describes open problems. The full report explains each code, such as SEC-01, with its evidence and its fix.',
    show(PARTS_OF_THE_SUMMARY, '##')
  ].join('\n\n')
  return {
    'REPORT.md': `${linkInside(report)}\n`,
    'SUMMARY.md': `${summary.replace(LINK, (link, label, target) => (/^https?:/.test(target) ? link : label))}\n`
  }
}

export function privatePaths(reports) {
  return Object.entries(reports).flatMap(([name, text]) =>
    text.split('\n').flatMap((line) => {
      const path = PATHS_OF_THIS_COMPUTER.find((candidate) => line.includes(candidate))
      return path ? [`${name}: it has a path of this computer: ${path}`] : []
    })
  )
}

function main(args) {
  const withPdf = !args.includes('--no-pdf')
  const [folder] = args.filter((argument) => !['--pdf', '--no-pdf'].includes(argument))
  if (!folder || !existsSync(folder)) {
    console.error('Usage: build-report.mjs <output folder> [--no-pdf]')
    return 2
  }
  const reports = buildReports(resolve(folder))
  const pathProblems = privatePaths(reports)
  if (pathProblems.length > 0) {
    for (const problem of pathProblems) console.error(problem)
    console.error('Nothing was written. Remove these paths from the audit files, and run this again.')
    return 1
  }
  for (const [name, text] of Object.entries(reports)) {
    writeFileSync(join(folder, name), text)
    console.log(join(folder, name))
  }
  const oldFiles = removeOldPdfs(Object.keys(reports), resolve(folder))
  if (!withPdf) {
    for (const problem of oldFiles) console.log(`- ${problem}`)
    return 0
  }
  const { made, problems } = makePdfs(reports, resolve(folder))
  for (const file of made) console.log(file)
  if (made.length === Object.keys(reports).length) return 0
  console.log(`${made.length === 0 ? 'NO PDF WAS MADE' : 'NOT ALL PDF FILES WERE MADE'}. The Markdown files are complete. Reasons:`)
  for (const problem of new Set([...problems, ...oldFiles])) console.log(`- ${problem}`)
  console.log('To get the PDF: install Chrome or Edge, or set CHROME_PATH to the program file of a browser that is built on Chromium. Then run this again.')
  return 0
}

if (import.meta.filename === resolve(process.argv[1])) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (error) {
    console.error(`error: ${error.message}`)
    process.exitCode = 1
  }
}
