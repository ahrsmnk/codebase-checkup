#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { FILE, readFindings } from '../skills/codebase-checkup/scripts/check-report.mjs'

const EVALS = import.meta.dirname
const PLUGIN = join(EVALS, '..')
const USAGE = `Usage: evaluate.mjs prepare <sample> [<part>]
       evaluate.mjs score <sample> <audit folder> [<part>]
       evaluate.mjs run <sample> [<largest cost in USD>] [--runs <number>] [--thorough] [--part <name>]
The largest cost is for each audit, not for all runs together. The real cost can be a little higher.`
const NEAR_LINES = 6
const SCOPES_WITH_OWN_FOLDER = ['ai-setup', 'compliance']
const FILES_THAT_ARE_NOT_COPIED = /(^|\/)(node_modules|\.venv|__pycache__|\.expo)(\/|$)/
const CITED_LINES = new RegExp(`\`(${FILE}):(\\d+)(?:-(\\d+))?`, 'g')

export function sampleNames() {
  return readdirSync(join(EVALS, 'samples')).sort()
}

export function readAnswers(sample) {
  return JSON.parse(readFileSync(join(EVALS, 'answers', `${sample}.json`), 'utf8'))
}

export function anchorLines(sample, { file, anchor }) {
  const lines = readFileSync(join(EVALS, 'samples', sample, file), 'utf8').split('\n')
  return lines.flatMap((line, index) => (line.includes(anchor) ? [index + 1] : []))
}

export function partOf(sample, name) {
  if (name === undefined) return undefined
  const { parts = [] } = readAnswers(sample)
  const part = parts.find((one) => one.name === name)
  if (!part) throw new Error(`${sample} has no part "${name}". Parts: ${parts.map((one) => one.name).join(', ') || 'none'}`)
  return part
}

function citations(finding) {
  return [...(finding.fields.Evidence ?? '').matchAll(CITED_LINES)].map(([, file, from, to]) => ({ file, from: Number(from), to: Number(to ?? from) }))
}

function cites(finding, sample, place) {
  const [line] = anchorLines(sample, place)
  return citations(finding).some(
    ({ file, from, to }) => (file === place.file || file.endsWith(`/${place.file}`)) && line >= from - NEAR_LINES && line <= to + NEAR_LINES
  )
}

function matches(finding, sample, { places, about }) {
  const text = [finding.title, finding.fields.Evidence, finding.fields.Effect, finding.fields.Fix].join('\n')
  return new RegExp(about, 'i').test(text) && places.some((place) => cites(finding, sample, place))
}

export function score(sample, findings, part) {
  const { defects, traps } = readAnswers(sample)
  const pair = (item) => ({ ...item, findings: findings.filter((finding) => matches(finding, sample, item)).map(({ id }) => id) })
  const isInPart = ({ id }) => !part || part.defects.includes(id)
  const pairedDefects = defects.map(pair)
  const usedForDefects = new Set(pairedDefects.flatMap((defect) => defect.findings))
  const pairedTraps = traps.map(pair).map((trap) => ({ ...trap, findings: trap.findings.filter((id) => !usedForDefects.has(id)) }))
  const used = new Set([...usedForDefects, ...pairedTraps.flatMap((trap) => trap.findings)])
  return {
    found: pairedDefects.filter((defect) => isInPart(defect) && defect.findings.length > 0),
    missed: pairedDefects.filter((defect) => isInPart(defect) && defect.findings.length === 0),
    outside: pairedDefects.filter((defect) => !isInPart(defect) && defect.findings.length > 0),
    falseFindings: pairedTraps.filter((trap) => trap.findings.length > 0),
    other: findings.filter(({ id }) => !used.has(id))
  }
}

export function describe(sample, { found, missed, outside, falseFindings, other }) {
  const list = (title, rows) => (rows.length === 0 ? [] : ['', `${title}:`, ...rows.map((row) => `- ${row}`)])
  return [
    `${sample}: found ${found.length} of ${found.length + missed.length}, false ${falseFindings.length}, other ${other.length}`,
    ...list('Found', found.map(({ title, findings }) => `${title} (${findings.join(', ')})`)),
    ...list('Missed', missed.map(({ title }) => title)),
    ...list('Also found, outside of the part', outside.map(({ title, findings }) => `${title} (${findings.join(', ')})`)),
    ...list('False: the code is correct', falseFindings.map(({ title, findings }) => `${title} (${findings.join(', ')})`)),
    ...list('Other: read these by hand', other.map(({ id, severity, title }) => `${id} ${severity}: ${title}`))
  ].join('\n')
}

function replaceOnce(path, from, to) {
  const text = readFileSync(path, 'utf8')
  if (text.split(from).length !== 2) throw new Error(`${path} must have this text one time: ${from}`)
  writeFileSync(path, text.replace(from, () => to))
}

export function prepare(sample, part) {
  const project = join(mkdtempSync(join(tmpdir(), 'project-')), sample)
  const source = join(EVALS, 'samples', sample)
  cpSync(source, project, { recursive: true, filter: (path) => !FILES_THAT_ARE_NOT_COPIED.test(path.slice(source.length)) })
  const git = (...args) => execFileSync('git', ['-C', project, '-c', 'user.name=sample', '-c', 'user.email=sample@example.com', '-c', 'commit.gpgsign=false', ...args])
  const commit = (message) => {
    git('add', '-A')
    git('commit', '-q', '-m', message)
  }
  git('init', '-q')
  const steps = part?.before ?? []
  for (const { file, now, before } of steps) replaceOnce(join(project, file), now, before)
  commit('Start')
  if (steps.length > 0) {
    for (const { file, now, before } of steps) replaceOnce(join(project, file), before, now)
    commit('Change')
  }
  return project
}

function readReport(folder) {
  return readFindings(
    readdirSync(folder)
      .filter((name) => /^FINDINGS.*\.md$/.test(name))
      .map((name) => ({ name, lines: readFileSync(join(folder, name), 'utf8').split('\n') }))
  )
}

export function parseRunOptions(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { runs: { type: 'string', default: '1' }, thorough: { type: 'boolean', default: false }, part: { type: 'string' } } })
  const [budget, ...rest] = positionals
  if (rest.length > 0) throw new Error(`unknown argument: ${rest.join(' ')}`)
  if (budget !== undefined && !(/^\d+(\.\d+)?$/.test(budget) && Number(budget) > 0)) throw new Error(`the largest cost must be a number above 0, not "${budget}"`)
  if (!/^[1-9]\d*$/.test(values.runs)) throw new Error(`--runs must be a whole number from 1, not "${values.runs}"`)
  return { budget, runs: Number(values.runs), thorough: values.thorough, ...(values.part !== undefined && { part: values.part }) }
}

export function describePlan({ budget, runs, thorough }) {
  const audits = `${runs} ${runs === 1 ? 'audit' : 'audits'} in ${thorough ? 'thorough' : 'standard'} mode`
  return budget ? `${audits}, with a limit of $${budget} for each audit. Largest total: about ${dollars(runs * Number(budget))}` : `${audits}, no cost limit`
}

export function readUsage(stdout) {
  try {
    const { total_cost_usd: cost, modelUsage } = JSON.parse(stdout)
    return { cost, models: Object.keys(modelUsage ?? {}) }
  } catch {
    return { cost: undefined, models: [] }
  }
}

function dollars(value) {
  return value === undefined ? 'not known' : `$${value.toFixed(2)}`
}

function totalCost(costs) {
  const known = costs.filter((cost) => cost !== undefined)
  if (known.length === 0) return dollars(undefined)
  const total = dollars(known.reduce((sum, cost) => sum + cost, 0))
  return known.length === costs.length ? total : `${total}, without ${costs.length - known.length} of ${costs.length} runs with a cost that is not known`
}

export function summarize(sample, results, part) {
  const { defects: all, traps } = readAnswers(sample)
  const defects = all.filter(({ id }) => !part || part.defects.includes(id))
  const scores = results.flatMap((result) => (result.score ? [result.score] : []))
  const counts = scores.map(({ found }) => found.length)
  const times = (items, key) => items.map((item) => ({ ...item, count: scores.filter((one) => one[key].some(({ id }) => id === item.id)).length }))
  const rows = (items) => items.map(({ count, title }) => `- ${count} of ${scores.length}: ${title}`)
  const falseFindings = times(traps, 'falseFindings').filter(({ count }) => count > 0)
  return [
    `Summary of ${results.length} runs of ${sample}`,
    `Found in each run, of ${defects.length}: ${results.map((result) => result.score?.found.length ?? 'failed').join(', ')}`,
    ...(scores.length === 0
      ? ['No run has a score.']
      : [
          `Lowest ${Math.min(...counts)}, highest ${Math.max(...counts)}`,
          '',
          'Runs that found each defect:',
          ...rows(times(defects, 'found')),
          '',
          'Runs with each false finding:',
          ...(falseFindings.length > 0 ? rows(falseFindings) : ['None.'])
        ]),
    '',
    `Total cost: ${totalCost(results.map(({ cost }) => cost))}`
  ].join('\n')
}

function audit(sample, { budget, thorough }, part) {
  const project = prepare(sample, part)
  console.log(`Audit of ${project}`)
  const { stdout, status, error } = spawnSync(
    'claude',
    ['-p', `/codebase-checkup ${part?.arguments ?? readAnswers(sample).scope}${thorough ? ' thorough' : ''}`, '--plugin-dir', PLUGIN, '--permission-mode', 'auto', '--output-format', 'json', ...(budget ? ['--max-budget-usd', budget] : [])],
    { cwd: project, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1024 ** 3, env: { ...process.env, CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS: '0' } }
  )
  const { cost, models } = readUsage(stdout)
  console.log(`Cost: ${dollars(cost)}\nModels: ${models.join(', ') || 'not known'}`)
  try {
    if (error) throw error
    if (status !== 0) throw new Error('the audit did not finish, so there is no score')
    const result = scoreFolder(sample, part ? smallAuditIn(join(project, 'audit')) : join(project, 'audit', ownFolderOf(readAnswers(sample).scope)), part)
    console.log(describe(sample, result))
    return { cost, score: result }
  } catch (problem) {
    console.error(`error: ${problem.message}`)
    return { cost }
  }
}

function ownFolderOf(scope) {
  const [first] = scope.split(' ')
  return SCOPES_WITH_OWN_FOLDER.includes(first) ? first : ''
}

function smallAuditIn(folder) {
  const names = existsSync(folder) ? readdirSync(folder).filter((name) => /^(flow|changes)-/.test(name)) : []
  if (names.length !== 1) throw new Error(`${folder} must have one small audit, not ${names.length}`)
  return join(folder, names[0])
}

function run(sample, options) {
  const part = partOf(sample, options.part)
  console.log(describePlan(options))
  const results = []
  for (let number = 1; number <= options.runs; number += 1) {
    if (options.runs > 1) console.log(`\nRun ${number} of ${options.runs}`)
    results.push(audit(sample, options, part))
  }
  if (options.runs > 1) console.log(`\n${summarize(sample, results, part)}`)
  return results.every((result) => result.score) ? 0 : 1
}

function scoreFolder(sample, folder, part) {
  if (!existsSync(folder)) throw new Error(`no report in ${folder}`)
  return score(sample, readReport(folder), part)
}

function usageError(problem) {
  console.error(`${problem ? `error: ${problem}\n` : ''}${USAGE}\nSamples: ${sampleNames().join(', ')}`)
  return 2
}

function main([command, sample, ...rest]) {
  if (!sampleNames().includes(sample) || !['prepare', 'score', 'run'].includes(command) || (command === 'score' && !rest[0])) return usageError()
  if (command === 'prepare') {
    console.log(prepare(sample, partOf(sample, rest[0])))
    return 0
  }
  if (command === 'score') {
    console.log(describe(sample, scoreFolder(sample, resolve(rest[0]), partOf(sample, rest[1]))))
    return 0
  }
  let options
  try {
    options = parseRunOptions(rest)
    partOf(sample, options.part)
  } catch (error) {
    return usageError(error.message)
  }
  return run(sample, options)
}

if (import.meta.filename === resolve(process.argv[1])) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (error) {
    console.error(`error: ${error.message}`)
    process.exitCode = 1
  }
}
