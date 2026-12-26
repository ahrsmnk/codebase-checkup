#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
const PROOFS = ['Test', 'Command', 'Code', 'Verify', 'Measured']
const REQUIRED_FIELDS = ['Status', 'Proof', 'Evidence', 'Effect', 'Fix', 'Task']
const CLOSED_STATUS = /^(Resolved|Closed|Accepted|Not needed)/i
const FINDING_HEADING = /^#{2,4} (?!T-|D-)([A-Z]{2,5}-\d{2,})\s*$/
const TASK_HEADING = /^#{2,4} (T-\d+)\b/
const TITLE_LINE = /^\*\*(.+)\*\* — ([A-Za-z]+)/
const FIELD_LINE = /^- \*\*([A-Za-z ]+)\*\*:\s*(.*)$/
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

export function countTable(findings) {
  const open = findings.filter(isOpen)
  const prefixes = [...new Set(open.map(({ id }) => id.split('-')[0]))].sort()
  const count = (prefix, severity) =>
    open.filter((finding) => (!prefix || finding.id.startsWith(`${prefix}-`)) && finding.severity === severity).length
  const row = (label, prefix) => {
    const counts = SEVERITIES.map((severity) => count(prefix, severity))
    return `| ${label} | ${counts.join(' | ')} | ${counts.reduce((sum, value) => sum + value, 0)} |`
  }
  return [
    '| Open findings | Critical | High | Medium | Low | Total |',
    '| :--- | ---: | ---: | ---: | ---: | ---: |',
    ...prefixes.map((prefix) => row(prefix, prefix)),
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
  return [...problems, ...locationProblems(finding, roots)]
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
    ...(/not checked/i.test(readme) ? [] : ['README.md has no part "Not checked"'])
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
