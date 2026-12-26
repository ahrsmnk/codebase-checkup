#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const AREAS = join(import.meta.dirname, '../checklists/areas')
const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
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
const FIRST_PAGE_WORDS = 700
const FIRST_PAGE_PARTS = ['Goal and answer', 'Largest risks', 'What to do first', 'Decisions for you', 'Counts', 'Not checked', 'Improvements']
const FIRST_PAGE_LISTS = ['Largest risks', 'What to do first', 'Decisions for you', 'Not checked', 'Improvements']
const FIRST_PAGE_ITEMS = 5
const LIST_ITEM = /^(?:[-*]|\d+\.)\s+/
const CITED_LOCATION = /`([^`\s]+\.[A-Za-z0-9]+):(\d+)(?:-(\d+))?[^`]*`/g

function markdownFiles(folder) {
  return readdirSync(folder)
    .filter((name) => name.endsWith('.md'))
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

function isOpen(finding) {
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
  const planTasks = files.filter(({ name }) => name.startsWith('PLAN')).flatMap(({ lines: planLines }) => planLines.flatMap((line) => line.match(TASK_HEADING)?.[1] ?? []))
  const words = countWords(lines.join('\n'))
  return [
    ...(names.join('|') === FIRST_PAGE_PARTS.join('|') ? [] : [`README.md must have exactly these parts in this order: ${FIRST_PAGE_PARTS.join(', ')}`]),
    ...FIRST_PAGE_PARTS.filter((part) => names.includes(part) && !bodyOf(part).join('').trim()).map((part) => `README.md: the part "${part}" is empty. Write "None."`),
    ...FIRST_PAGE_LISTS.flatMap((part) => {
      const items = bodyOf(part).filter((line) => LIST_ITEM.test(line)).length
      return items > FIRST_PAGE_ITEMS ? [`README.md: "${part}" has ${items} items, the limit is ${FIRST_PAGE_ITEMS}`] : []
    }),
    ...bodyOf('What to do first')
      .filter((line) => LIST_ITEM.test(line) && !(line.match(/T-\d+/g) ?? []).some((task) => planTasks.includes(task)))
      .map((line) => `README.md: this action has no task of the plan: "${plainText(line).slice(0, 60)}"`),
    ...(words > FIRST_PAGE_WORDS ? [`README.md has ${words} words, the limit is ${FIRST_PAGE_WORDS}`] : []),
    ...longSentences('README.md', lines.join('\n'), SENTENCE_WORDS)
  ]
}

function areaLabels() {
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
  return [...duplicates(taskHeadings).map((task) => `${task} has 2 or more sections`), ...missingTasks, ...notInPlan]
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
    ...firstPageProblems(files),
    ...(files.some(({ name }) => name === 'DETAILS.md') ? [] : ['DETAILS.md does not exist'])
  ]
  return { findings, problems }
}

export function parseArguments(args) {
  const roots = { '': process.cwd() }
  let folder
  let countsOnly = false
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--counts') countsOnly = true
    else if (args[index] === '--root') {
      index += 1
      const [name, path] = args[index].includes('=') ? args[index].split('=') : ['', args[index]]
      roots[name] = resolve(path)
    } else folder = args[index]
  }
  return { folder, roots, countsOnly }
}

if (import.meta.filename === resolve(process.argv[1])) {
  const { folder, roots, countsOnly } = parseArguments(process.argv.slice(2))
  if (!folder || !existsSync(folder)) {
    console.error('Usage: check-report.mjs <output folder> [--counts] [--root <path>] [--root <name>=<path>]...')
    process.exitCode = 2
  } else if (countsOnly) {
    console.log(countTable(readFindings(markdownFiles(folder))))
  } else {
    const { findings, problems } = check(folder, roots)
    for (const problem of problems) console.error(problem)
    console.log(`${findings.length} findings, ${problems.length} problems`)
    process.exitCode = problems.length > 0 ? 1 : 0
  }
}
