#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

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
const FIRST_PAGE_WORDS = 750
const FIRST_PAGE_PARTS = ['Goal and answer', 'Largest risks', 'What to do first', 'Effort', 'Decisions for you', 'Counts', 'Not checked', 'Improvements']
const FIRST_PAGE_LISTS = ['Largest risks', 'Decisions for you', 'Not checked', 'Improvements']
const FIRST_PAGE_ITEMS = 5
const PART_WITH_PLACES = 'Improvements'
const PLACE_IN_CODE = /`[^`\s]+\.[A-Za-z0-9]+:\d+[^`]*`/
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
const LIST_ITEM = /^(?:[-*]|\d+\.)\s+/
const CITED_LOCATION = /`([^`\s]+\.[A-Za-z0-9]+):(\d+)(?:-(\d+))?[^`]*`/g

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

function firstPageProblems(files) {
  const lines = files.find(({ name }) => name === 'README.md')?.lines
  if (!lines) return ['README.md does not exist']
  const headings = lines.flatMap((line, index) => (/^## /.test(line) ? [{ name: line.slice(3).trim(), index }] : []))
  const names = headings.map(({ name }) => name)
  const bodyOf = (part) => {
    const position = names.indexOf(part)
    return position === -1 ? [] : lines.slice(headings[position].index + 1, headings[position + 1]?.index)
  }
  const words = countWords(lines.join('\n'))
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
    ...(words > FIRST_PAGE_WORDS ? [`README.md has ${words} words, the limit is ${FIRST_PAGE_WORDS}`] : []),
    ...longSentences('README.md', lines.join('\n'), SENTENCE_WORDS)
  ]
}

export function areaLabels() {
  return Object.fromEntries(markdownFiles(AREAS).map(({ lines }) => {
    const valueOf = (key) => lines.find((line) => line.startsWith(`${key}: `))?.slice(key.length + 2).trim()
    return [valueOf('prefix'), valueOf('label')]
  }))
}

export function countTable(findings) {
  const labels = areaLabels()
  const labelOf = (prefix) => labels[prefix] ?? prefix
  const open = findings.filter(isOpen)
  const prefixes = [...new Set(open.map(({ id }) => id.split('-')[0]))].sort((one, other) => labelOf(one).localeCompare(labelOf(other), 'en'))
  const count = (prefix, severity) =>
    open.filter((finding) => (!prefix || finding.id.startsWith(`${prefix}-`)) && finding.severity === severity).length
  const row = (label, prefix) => {
    const counts = SEVERITIES.map((severity) => count(prefix, severity))
    return `| ${label} | ${counts.join(' | ')} | ${counts.reduce((sum, value) => sum + value, 0)} |`
  }
  return [
    '| Open findings | Critical | High | Medium | Low | Total |',
    '| :--- | ---: | ---: | ---: | ---: | ---: |',
    ...prefixes.map((prefix) => row(labelOf(prefix), prefix)),
    row('Total')
  ].join('\n')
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
  return [...problems, ...lengthProblems(finding), ...locationProblems(finding, roots)]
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

export function check(folder, roots) {
  const files = markdownFiles(folder)
  const findings = readFindings(files)
  const readme = files.find(({ name }) => name === 'README.md')?.lines.join('\n') ?? ''
  const problems = [
    ...(findings.length === 0 ? ['No finding has a heading in the correct form, for example "## SEC-01"'] : []),
    ...duplicates(findings.map(({ id }) => id)).map((id) => `${id} is used 2 or more times`),
    ...findings.flatMap((finding) => findingProblems(finding, roots)),
    ...planProblems(findings, files),
    ...(readme.includes(countTable(findings)) ? [] : ['README.md does not have the exact table of --counts']),
    ...(readme.includes(effortTable(findings, files)) ? [] : ['README.md does not have the exact text of --effort']),
    ...firstPageProblems(files),
    ...(files.some(({ name }) => name === 'DETAILS.md') ? [] : ['DETAILS.md does not exist'])
  ]
  return { findings, problems }
}

export function parseArguments(args) {
  const roots = { '': process.cwd() }
  let folder
  let countsOnly = false
  let effortOnly = false
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--counts') countsOnly = true
    else if (args[index] === '--effort') effortOnly = true
    else if (args[index] === '--root') {
      index += 1
      const [name, path] = args[index].includes('=') ? args[index].split('=') : ['', args[index]]
      roots[name] = resolve(path)
    } else folder = args[index]
  }
  return { folder, roots, countsOnly, effortOnly }
}

if (import.meta.filename === resolve(process.argv[1])) {
  const { folder, roots, countsOnly, effortOnly } = parseArguments(process.argv.slice(2))
  if (!folder || !existsSync(folder)) {
    console.error('Usage: check-report.mjs <output folder> [--counts | --effort] [--root <path>] [--root <name>=<path>]...')
    process.exitCode = 2
  } else if (countsOnly) {
    console.log(countTable(readFindings(markdownFiles(folder))))
  } else if (effortOnly) {
    const files = markdownFiles(folder)
    console.log(effortTable(readFindings(files), files))
  } else {
    const { findings, problems } = check(folder, roots)
    for (const problem of problems) console.error(problem)
    console.log(`${findings.length} findings, ${problems.length} problems`)
    process.exitCode = problems.length > 0 ? 1 : 0
  }
}
