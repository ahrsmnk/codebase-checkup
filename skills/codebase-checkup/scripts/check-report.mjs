#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { baseScore, rating, VECTOR } from './cvss.mjs'

const AREAS = join(import.meta.dirname, '../checklists/areas')
const BUILT_FILES = ['REPORT.md', 'SUMMARY.md']
export const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
const PROOFS = ['Test', 'Command', 'Code', 'Verify', 'Measured']
const REQUIRED_FIELDS = ['Status', 'Proof', 'Evidence', 'Effect', 'Fix', 'Task']
const CLOSED_STATUS = /^(Resolved|Closed|Accepted|Not needed)/i
const FINDING_HEADING = /^#{2,4} (?!T-|D-)([A-Z]{2,5}-\d{2,})\s*$/
const TASK_HEADING = /^#{2,4} (T-\d+)\b/
const TITLE_LINE = /^\*\*(.+)\*\* — ([A-Za-z]+)/
const FIELD_LINE = /^- \*\*([A-Za-z ]+)\*\*:\s*(.*)$/
const TITLE_WORDS = 15
const FIELD_WORDS = { Evidence: 80, Effect: 50, Fix: 50 }
const SENTENCE_WORDS = 25
const INSTRUCTION_WORDS = 20
const FIRST_PAGE_WORDS = 650
const FIRST_PAGE_PARTS = ['Overall result', 'Goal and answer', 'Result by area', 'Largest risks', 'What to do first', 'Effort', 'Decisions for you', 'Not checked', 'Improvements']
const AREAS_HEADING = /^#{2,3} (?:\d+\.\s*)?Areas\s*$/i
const NOT_USED = 'Not used'
const CHECKED_VALUES = ['Yes', 'Partly', 'No', NOT_USED]
const FIRST_PAGE_LISTS = ['Largest risks', 'Decisions for you', 'Not checked', 'Improvements']
const FIRST_PAGE_ITEMS = 5
const PART_WITH_PLACES = 'Improvements'
// Some files have no extension. A general rule would also match `localhost:8080`.
export const FILE = '(?:[^`\\s:]*/)?(?:[^`\\s:/]+\\.[A-Za-z0-9]+|(?:Docker|Container|Make|Jenkins|Proc|Gem|Pod|Rake|Brew|Vagrant|Fast)file|Caddyfile|Tiltfile)'
const PLACE_IN_CODE = new RegExp(`\`${FILE}:\\d+[^\`]*\``)
const HOURS_PER_DAY = 8
const MINUTES_PER_HOUR = 60
const LONGEST_IN_MINUTES = 90
const SIZES = {
  S: { personHours: [1, 4], agentMinutes: [5, 10] },
  M: { personHours: [8, 16], agentMinutes: [10, 30] },
  L: { personHours: [24, 40], agentMinutes: [30, 90] },
  XL: { personHours: [48, 80], agentMinutes: [90, 240] }
}
const TASK_ROW = /^\|\s*(?:\[|\*\*)*(T-\d+)/
const FINISHED_TASK = /^(Done|Not needed)/i
const SEVERE = ['CRITICAL', 'HIGH']
const EFFORT_NOTE = 'These are estimates. A person knows the project, and the time has tests and review. An agent writes and tests the change; the review by a person is extra. Waiting for decisions is not included.'
const COVERAGE_LINE = /^\*\*Covers only\*\*:\s*(.*?)\.?\s*$/
const COVERAGE = /^(the secrets in git|the flow "[^"]+"|the changes since `?[0-9a-f]{7,40}`?)$/
const SMALL_AUDIT_FOLDER = /^((flow|changes)-|secrets$)/
const NO_FINDING = /^No finding\.\s*$/m
const LIST_ITEM = /^(?:[-*]|\d+\.)\s+/
const CITED_LOCATION = new RegExp(`\`(${FILE}):(\\d+)(?:-(\\d+))?[^\`]*\``, 'g')

export function markdownFiles(folder) {
  return readdirSync(folder)
    .filter((name) => name.endsWith('.md') && !BUILT_FILES.includes(name))
    .map((name) => ({ name, lines: readFileSync(join(folder, name), 'utf8').split('\n') }))
}

function readFields(lines) {
  const fields = {}
  let current
  for (const line of lines) {
    const field = line.match(FIELD_LINE)
    if (field) {
      current = field[1]
      fields[current] = field[2]
    } else if (current) {
      fields[current] += `\n${line}`
    }
  }
  return fields
}

export function readFindings(files) {
  return files.flatMap(({ name, lines }) => {
    const starts = lines.flatMap((line, index) => (FINDING_HEADING.test(line) ? [index] : []))
    return starts.map((start) => {
      const nextHeading = lines.findIndex((line, index) => index > start && /^#{1,4} /.test(line))
      const body = lines.slice(start + 1, nextHeading === -1 ? undefined : nextHeading)
      const title = body.map((line) => line.match(TITLE_LINE)).find(Boolean)
      return {
        id: lines[start].match(FINDING_HEADING)[1],
        file: name,
        title: title?.[1],
        severity: title?.[2].toUpperCase(),
        fields: readFields(body)
      }
    })
  })
}

export function isOpen(finding) {
  return !CLOSED_STATUS.test(finding.fields.Status ?? '')
}

function plainText(text) {
  return text
    .replace(/`[^`]*`/g, 'code')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*/g, '')
}

function countWords(text) {
  return plainText(text).split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length
}

export function sentences(text) {
  const blocks = text
    .replace(/```[\s\S]*?```/g, '\n\n')
    .split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+\.)\s)|\n(?=\s*[|#])/)
    .filter((block) => !/^\s*[|#]/.test(block))
  return blocks.flatMap((block) => plainText(block.trim().replace(LIST_ITEM, '')).split(/(?<=[.!?])\s+/)).filter((sentence) => countWords(sentence) > 0)
}

function longSentences(label, text, limit) {
  return sentences(text)
    .map((sentence) => ({ words: countWords(sentence), start: sentence.trim().split(/\s+/).slice(0, 6).join(' ') }))
    .filter(({ words }) => words > limit)
    .map(({ words, start }) => `${label}: a sentence has ${words} words, the limit is ${limit}: "${start} ..."`)
}

function lengthProblems({ id, title, fields }) {
  const titleWords = countWords(title ?? '')
  return [
    ...(titleWords > TITLE_WORDS ? [`${id}: the title has ${titleWords} words, the limit is ${TITLE_WORDS}`] : []),
    ...Object.entries(FIELD_WORDS).flatMap(([field, limit]) => {
      const text = fields[field] ?? ''
      const words = countWords(text)
      return [
        ...(words > limit ? [`${id}: ${field} has ${words} words, the limit is ${limit}`] : []),
        ...longSentences(`${id}: ${field}`, text, field === 'Fix' ? INSTRUCTION_WORDS : SENTENCE_WORDS)
      ]
    })
  ]
}

function firstPageProblems(findings, files) {
  const lines = files.find(({ name }) => name === 'README.md')?.lines
  if (!lines) return ['README.md does not exist']
  const headings = lines.flatMap((line, index) => (/^## /.test(line) ? [{ name: line.slice(3).trim(), index }] : []))
  const names = headings.map(({ name }) => name)
  const bodyOf = (part) => {
    const position = names.indexOf(part)
    return position === -1 ? [] : lines.slice(headings[position].index + 1, headings[position + 1]?.index)
  }
  const generated = generatedParts(findings, files)
  const ownText = withParts(lines.join('\n'), Object.fromEntries(Object.keys(generated).map((part) => [part, ''])))
  const words = countWords(ownText)
  return [
    ...(names.join('|') === FIRST_PAGE_PARTS.join('|') ? [] : [`README.md must have exactly these parts in this order: ${FIRST_PAGE_PARTS.join(', ')}`]),
    ...FIRST_PAGE_PARTS.filter((part) => names.includes(part) && !bodyOf(part).join('').trim()).map((part) => `README.md: the part "${part}" is empty. Write "None."`),
    ...FIRST_PAGE_LISTS.flatMap((part) => {
      const items = bodyOf(part).filter((line) => LIST_ITEM.test(line)).length
      return items > FIRST_PAGE_ITEMS ? [`README.md: "${part}" has ${items} items, the limit is ${FIRST_PAGE_ITEMS}`] : []
    }),
    ...FIRST_PAGE_PARTS.filter((part) => part !== PART_WITH_PLACES).flatMap((part) => {
      const place = bodyOf(part).join('\n').match(PLACE_IN_CODE)?.[0]
      return place ? [`README.md: "${part}" names the place ${place}. Only "${PART_WITH_PLACES}" can do that, because the summary is for people outside of the team`] : []
    }),
    ...firstActionProblems(bodyOf('What to do first'), files),
    ...(words > FIRST_PAGE_WORDS ? [`README.md has ${words} words of its own, the limit is ${FIRST_PAGE_WORDS}`] : []),
    ...longSentences('README.md', ownText, SENTENCE_WORDS),
    ...Object.entries(generated).filter(([part, content]) => bodyOf(part).join('\n').trim() !== content).map(([part]) => `README.md: "${part}" is not up to date. Run --fill`)
  ]
}

export function areaLabels() {
  return Object.fromEntries(markdownFiles(AREAS).map(({ lines }) => {
    const valueOf = (key) => lines.find((line) => line.startsWith(`${key}: `))?.slice(key.length + 2).trim()
    return [valueOf('prefix'), valueOf('label')]
  }))
}

function nameOf(severity) {
  return `${severity[0]}${severity.slice(1).toLowerCase()}`
}

function highest(findings) {
  return SEVERITIES.find((severity) => findings.some((finding) => finding.severity === severity))
}

export function prefixOf({ id }) {
  return id.split('-')[0]
}

export function checkedAreas(files) {
  const lines = files.find(({ name }) => name === 'DETAILS.md')?.lines ?? []
  const start = lines.findIndex((line) => AREAS_HEADING.test(line))
  if (start === -1) return []
  const next = lines.findIndex((line, index) => index > start && /^#{1,6} /.test(line))
  return lines
    .slice(start + 1, next === -1 ? undefined : next)
    .filter((line) => /^\|/.test(line))
    .slice(2)
    .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()))
    .map(([label, checked, note]) => ({ label, checked, note }))
}

export function areaResults(findings, files) {
  const labels = areaLabels()
  const open = findings.filter(isOpen)
  const labelOf = (finding) => labels[prefixOf(finding)] ?? prefixOf(finding)
  const checked = checkedAreas(files)
  const names = [...new Set([...checked.map(({ label }) => label), ...open.map(labelOf)])]
  const order = (severity) => (severity ? SEVERITIES.indexOf(severity) : SEVERITIES.length)
  return names
    .map((label) => {
      const own = open.filter((finding) => labelOf(finding) === label)
      const state = checked.find((area) => area.label === label)?.checked
      const severity = highest(own)
      const partly = state === 'Partly' ? ', partly checked' : ''
      if (state === 'No' || state === NOT_USED) return { label, findings: own, severity, result: state === 'No' ? 'Not checked' : NOT_USED }
      return { label, findings: own, severity, result: `${severity ? `${nameOf(severity)} risk` : 'No problem found'}${partly}` }
    })
    .sort((one, other) => order(one.severity) - order(other.severity) || one.label.localeCompare(other.label, 'en'))
}

export function coverage(files) {
  const lines = files.find(({ name }) => name === 'README.md')?.lines ?? []
  const end = lines.findIndex((line) => /^## /.test(line))
  return lines.slice(0, end === -1 ? undefined : end).map((line) => line.match(COVERAGE_LINE)?.[1]).find((value) => value !== undefined)
}

function coverageProblems(folder, files) {
  const covered = coverage(files)
  const isSmall = SMALL_AUDIT_FOLDER.test(basename(resolve(folder)))
  if (isSmall && covered === undefined) return ['README.md must say "**Covers only**: ..." before its first part, because this is not a full audit']
  if (!isSmall && covered !== undefined) return ['README.md says "Covers only", but this is the folder of the full audit. Use a folder flow-<name>, changes-<date>-<commit>, or secrets in it']
  return covered === undefined || COVERAGE.test(covered) ? [] : ['README.md: "Covers only" must be: the flow "<name>", or: the changes since <commit>, or: the secrets in git']
}

export function overallText(findings, files) {
  const covered = coverage(files)
  const risk = covered === undefined ? 'Overall risk' : 'Risk of this part'
  const open = findings.filter(isOpen)
  const severity = highest(open)
  const counts = SEVERITIES.map((name) => `${open.filter((finding) => finding.severity === name).length} ${name.toLowerCase()}`).join(', ')
  const gaps = checkedAreas(files).filter(({ checked }) => checked !== 'Yes' && checked !== NOT_USED).map(({ label }) => label)
  return [
    ...(covered === undefined ? [] : [`**This is not a full audit.** It covers only ${covered}, and says nothing about the other code.`]),
    severity ? `**${risk}: ${nameOf(severity)}.** Open findings: ${open.length} (${counts}).` : `**${risk}: no open finding.**`,
    'The risk is the highest severity of an open finding.',
    ...(gaps.length > 0 ? [`Not checked, or only partly: ${gaps.join(', ')}.`] : [])
  ].join(' ')
}

export function areaTable(findings, files) {
  const row = (label, result, own) => {
    const counts = SEVERITIES.map((severity) => own.filter((finding) => finding.severity === severity).length)
    return `| ${[label, result, ...counts, own.length].join(' | ')} |`
  }
  const severity = highest(findings.filter(isOpen))
  return [
    '| Area | Result | Critical | High | Medium | Low | Total |',
    '| :--- | :--- | ---: | ---: | ---: | ---: | ---: |',
    ...areaResults(findings, files).map(({ label, result, findings: own }) => row(label, result, own)),
    row('**All**', severity ? `${nameOf(severity)} risk` : 'No problem found', findings.filter(isOpen))
  ].join('\n')
}

function generatedParts(findings, files) {
  return { 'Overall result': overallText(findings, files), 'Result by area': areaTable(findings, files), Effort: effortTable(findings, files) }
}

function withParts(text, contents) {
  return Object.entries(contents).reduce((result, [part, content]) => {
    const lines = result.split('\n')
    const start = lines.findIndex((line) => line.trim() === `## ${part}`)
    if (start === -1) return result
    const next = lines.findIndex((line, index) => index > start && /^## /.test(line))
    return [...lines.slice(0, start + 1), '', content, '', ...(next === -1 ? [] : lines.slice(next))].join('\n')
  }, text)
}

function withScores(text) {
  return text.replace(/^(- \*\*CVSS\*\*:).*?(CVSS:3\.1\/[A-Z:/]+)\)?/gm, (line, field, vector) => {
    const score = baseScore(vector)
    return score === undefined ? line : `${field} ${scoreText(score)} (${vector})`
  })
}

function scoreText(score) {
  return `${score.toFixed(1)} ${rating(score)}`
}

export function fill(folder) {
  const change = (name, update) => {
    const path = join(folder, name)
    if (existsSync(path)) writeFileSync(path, update(readFileSync(path, 'utf8')))
  }
  for (const { name } of markdownFiles(folder)) if (name.startsWith('FINDINGS')) change(name, withScores)
  const files = markdownFiles(folder)
  change('README.md', (text) => withParts(text, generatedParts(readFindings(files), files)))
}

function scoreProblems({ id, severity, fields }) {
  const { CVSS: cvss = '', CWE: cwe = '', CVE: cve = '' } = fields
  const vector = cvss.match(VECTOR)?.[0]
  const score = vector && baseScore(vector)
  const needed = id.startsWith('SEC-')
  return [
    ...(needed && !cvss.trim() ? [`${id}: the field CVSS is empty. Give the vector, or "Not scored: <reason>"`] : []),
    ...(cvss.trim() && !vector && !/^Not scored: \S/.test(cvss) ? [`${id}: CVSS needs a vector of version 3.1, or "Not scored: <reason>"`] : []),
    ...(vector && score === undefined ? [`${id}: the CVSS vector is not complete: ${vector}`] : []),
    ...(score !== undefined && !cvss.startsWith(`${scoreText(score)} (`) ? [`${id}: the CVSS score must be "${scoreText(score)} (${vector})". Run --fill`] : []),
    ...(score !== undefined && rating(score).toUpperCase() !== severity && !fields['Severity note']?.trim()
      ? [`${id}: the severity is ${nameOf(severity ?? 'LOW')}, but CVSS says ${rating(score)}. Correct one, or give the reason in the field "Severity note"`]
      : []),
    ...(needed && !/^(CWE-\d+ \S|None: \S)/.test(cwe.trim()) ? [`${id}: the field CWE needs "CWE-<number> <name>", or "None: <reason>"`] : []),
    ...(cve.trim() && !/^(CVE-\d{4}-\d{4,}|GHSA(-[a-z0-9]{4}){3}|[A-Z]+-\d{4}-\d+)/.test(cve.trim()) ? [`${id}: the field CVE must start with the ID of an advisory`] : [])
  ]
}

function areaProblems(findings, files) {
  const labels = areaLabels()
  const areas = checkedAreas(files)
  if (areas.length === 0) return ['DETAILS.md has no table under the heading "Areas"']
  const known = Object.values(labels)
  return [
    ...areas.filter(({ label }) => !known.includes(label)).map(({ label }) => `DETAILS.md: unknown area "${label}". Use one of: ${known.join(', ')}`),
    ...areas.filter(({ checked }) => !CHECKED_VALUES.includes(checked)).map(({ label }) => `DETAILS.md: the area "${label}" needs ${CHECKED_VALUES.join(', ')} in the column "Checked"`),
    ...areas.filter(({ checked, note }) => checked !== 'Yes' && !note).map(({ label }) => `DETAILS.md: say why the area "${label}" was not fully checked, or how you know that the product does not use it`),
    ...areaResults(findings, files)
      .filter(({ label, findings: own }) => own.length > 0 && !areas.some((area) => area.label === label && area.checked !== 'No' && area.checked !== NOT_USED))
      .map(({ label }) => `DETAILS.md: the area "${label}" has findings, but the table does not say that it was checked`)
  ]
}

function inUnit([from, to], size, unit) {
  const halves = (value) => Math.max(0.5, Math.round((value / size) * 2) / 2)
  const [low, high] = [halves(from), halves(to)]
  return low === high ? `about ${high} ${unit}` : `${low} to ${high} ${unit}`
}

function personTime(hours) {
  return hours[1] <= HOURS_PER_DAY ? `${hours[0]} to ${hours[1]} hours` : inUnit(hours, HOURS_PER_DAY, 'days')
}

function agentTime(minutes) {
  return minutes[1] <= LONGEST_IN_MINUTES ? `${minutes[0]} to ${minutes[1]} minutes` : inUnit(minutes, MINUTES_PER_HOUR, 'hours')
}

function planRows(files) {
  return files.filter(({ name }) => name.startsWith('PLAN')).flatMap(({ lines }) =>
    lines.filter((line) => TASK_ROW.test(line)).map((line) => {
      const task = line.match(TASK_ROW)[1]
      const cells = line.split('|').slice(1, -1).map((cell) => cell.trim())
      return {
        task,
        cells,
        size: cells.find((cell) => Object.hasOwn(SIZES, cell)),
        needs: (line.match(/T-\d+/g) ?? []).filter((other) => other !== task),
        finished: cells.some((cell) => FINISHED_TASK.test(cell))
      }
    })
  )
}

function withNeeds(tasks, rows) {
  const all = new Set()
  const add = (task) => {
    if (all.has(task)) return
    all.add(task)
    rows.find((row) => row.task === task)?.needs.forEach(add)
  }
  tasks.forEach(add)
  return all
}

export function effortTable(findings, files) {
  const rows = planRows(files)
  const severeTasks = findings
    .filter((finding) => isOpen(finding) && SEVERE.includes(finding.severity))
    .flatMap((finding) => finding.fields.Task?.match(/T-\d+/g) ?? [])
  const severe = withNeeds(severeTasks, rows)
  const line = (label, selected) => {
    const open = selected.filter(({ size, finished }) => size && !finished)
    const sum = (key) => [0, 1].map((end) => open.reduce((total, { size }) => total + SIZES[size][key][end], 0))
    const times = open.length === 0 ? ['none', 'none'] : [personTime(sum('personHours')), agentTime(sum('agentMinutes'))]
    return `| ${[label, open.length, ...times].join(' | ')} |`
  }
  return [
    '| Work | Tasks | One person | One coding agent |',
    '| :--- | ---: | :--- | :--- |',
    line('Critical and high findings, with the tasks that they need', rows.filter(({ task }) => severe.has(task))),
    line('Full plan', rows),
    '',
    EFFORT_NOTE
  ].join('\n')
}

function sizeProblems(files) {
  return planRows(files).flatMap(({ task, cells, size }) => {
    if (!size) return [`${task}: the plan has no size (${Object.keys(SIZES).join(', ')}) in a column of its own`]
    const times = [personTime(SIZES[size].personHours), agentTime(SIZES[size].agentMinutes)]
    return times.filter((time) => !cells.includes(time)).map((time) => `${task}: the size ${size} needs a column with "${time}"`)
  })
}

function firstActionProblems(lines, files) {
  const rows = planRows(files)
  const actions = lines.filter((line) => /^\|/.test(line)).slice(2)
  return [
    ...(actions.length > FIRST_PAGE_ITEMS ? [`README.md: "What to do first" has ${actions.length} rows, the limit is ${FIRST_PAGE_ITEMS}`] : []),
    ...actions.flatMap((line) => {
      const row = rows.find(({ task }) => line.includes(task))
      const start = plainText(line).slice(0, 60)
      if (!row) return [`README.md: this action has no task of the plan: "${start}"`]
      if (!row.size) return []
      const cells = line.split('|').slice(1, -1).map((cell) => cell.trim())
      const expected = [row.size, personTime(SIZES[row.size].personHours), agentTime(SIZES[row.size].agentMinutes)]
      return [
        ...(cells[1] ? [] : [`README.md: the action for ${row.task} does not say what happens without it`]),
        ...expected.filter((value) => !cells.includes(value)).map((value) => `README.md: the action for ${row.task} needs a column with "${value}"`)
      ]
    })
  ]
}

function lineCount(path) {
  const text = readFileSync(path, 'utf8')
  return text.split('\n').length - (text.endsWith('\n') ? 1 : 0)
}

function locate(path, roots) {
  const [first, ...rest] = path.split('/')
  const candidates = [join(roots[''], path)]
  if (roots[first]) candidates.unshift(join(roots[first], rest.join('/')))
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile())
}

function locationProblems(finding, roots) {
  return [...(finding.fields.Evidence ?? '').matchAll(CITED_LOCATION)].flatMap(([, path, from, to]) => {
    const file = locate(path, roots)
    if (!file) return [`${finding.id}: the file ${path} does not exist. Write the path from the root of the repository`]
    const lines = lineCount(file)
    return Number(to ?? from) > lines ? [`${finding.id}: ${path} has ${lines} lines, not ${to ?? from}`] : []
  })
}

function findingProblems(finding, roots) {
  const problems = []
  if (!finding.title) problems.push(`${finding.id}: no line "**Title** — SEVERITY"`)
  else if (!SEVERITIES.includes(finding.severity)) problems.push(`${finding.id}: unknown severity ${finding.severity}`)
  if (!isOpen(finding)) return problems
  for (const field of REQUIRED_FIELDS) if (!finding.fields[field]?.trim()) problems.push(`${finding.id}: the field ${field} is empty`)
  const proof = finding.fields.Proof?.trim().split(/[\s,.(]/)[0]
  if (proof && !PROOFS.includes(proof)) problems.push(`${finding.id}: unknown proof ${proof}`)
  if (proof === 'Verify' && ['CRITICAL', 'HIGH'].includes(finding.severity)) problems.push(`${finding.id}: a finding with the proof Verify cannot be ${finding.severity}`)
  return [...problems, ...lengthProblems(finding), ...scoreProblems(finding), ...locationProblems(finding, roots)]
}

function duplicates(values) {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))]
}

function planProblems(findings, files) {
  const plan = files.find(({ name }) => name === 'PLAN.md')
  if (!plan) return ['PLAN.md does not exist']
  const taskHeadings = files.filter(({ name }) => name.startsWith('PLAN')).flatMap(({ lines }) => lines.flatMap((line) => line.match(TASK_HEADING)?.[1] ?? []))
  const missingTasks = findings.filter(isOpen).flatMap((finding) =>
    (finding.fields.Task?.match(/T-\d+/g) ?? []).filter((task) => !taskHeadings.includes(task)).map((task) => `${finding.id}: ${task} has no section in the plan`)
  )
  const planText = plan.lines.join('\n')
  const notInPlan = findings.filter((finding) => isOpen(finding) && !planText.includes(finding.id)).map(({ id }) => `${id}: the plan does not name it`)
  const tasksInTable = planRows(files).map(({ task }) => task)
  const notInTable = taskHeadings.filter((task) => !tasksInTable.includes(task)).map((task) => `${task} has no row in the table of the plan`)
  return [...duplicates(taskHeadings).map((task) => `${task} has 2 or more sections`), ...missingTasks, ...notInPlan, ...notInTable, ...sizeProblems(files)]
}

function saysNoFinding(files) {
  return coverage(files) !== undefined && files.some(({ name, lines }) => name === 'FINDINGS.md' && NO_FINDING.test(lines.join('\n')))
}

export function check(folder, roots) {
  const files = markdownFiles(folder)
  const findings = readFindings(files)
  const problems = [
    ...coverageProblems(folder, files),
    ...(findings.length === 0 && !saysNoFinding(files) ? ['No finding has a heading in the correct form, for example "## SEC-01"'] : []),
    ...duplicates(findings.map(({ id }) => id)).map((id) => `${id} is used 2 or more times`),
    ...findings.flatMap((finding) => findingProblems(finding, roots)),
    ...planProblems(findings, files),
    ...firstPageProblems(findings, files),
    ...areaProblems(findings, files),
    ...(files.some(({ name }) => name === 'DETAILS.md') ? [] : ['DETAILS.md does not exist'])
  ]
  return { findings, problems }
}

export function parseArguments(args) {
  const roots = { '': process.cwd() }
  let folder
  let shouldFill = false
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--fill') shouldFill = true
    else if (args[index] === '--root') {
      index += 1
      const [name, path] = args[index].includes('=') ? args[index].split('=') : ['', args[index]]
      roots[name] = resolve(path)
    } else folder = args[index]
  }
  return { folder, roots, shouldFill }
}

if (import.meta.filename === resolve(process.argv[1])) {
  const { folder, roots, shouldFill } = parseArguments(process.argv.slice(2))
  if (!folder || !existsSync(folder)) {
    console.error('Usage: check-report.mjs <output folder> [--fill] [--root <path>] [--root <name>=<path>]...')
    process.exitCode = 2
  } else {
    if (shouldFill) fill(folder)
    const { findings, problems } = check(folder, roots)
    for (const problem of problems) console.error(problem)
    console.log(`${findings.length} findings, ${problems.length} problems`)
    process.exitCode = problems.length > 0 ? 1 : 0
  }
}
