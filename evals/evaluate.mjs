#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { readFindings } from '../skills/run/scripts/check-report.mjs'

const EVALS = import.meta.dirname
const PLUGIN = join(EVALS, '..')
const NEAR_LINES = 6
const FILES_THAT_ARE_NOT_COPIED = /(^|\/)(node_modules|\.venv|__pycache__|\.expo)(\/|$)/
const CITED_LINES = /`([^`\s]+\.[A-Za-z0-9]+):(\d+)(?:-(\d+))?/g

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

export function score(sample, findings) {
  const { defects, traps } = readAnswers(sample)
  const pair = (item) => ({ ...item, findings: findings.filter((finding) => matches(finding, sample, item)).map(({ id }) => id) })
  const pairedDefects = defects.map(pair)
  const usedForDefects = new Set(pairedDefects.flatMap((defect) => defect.findings))
  const pairedTraps = traps.map(pair).map((trap) => ({ ...trap, findings: trap.findings.filter((id) => !usedForDefects.has(id)) }))
  const used = new Set([...usedForDefects, ...pairedTraps.flatMap((trap) => trap.findings)])
  return {
    found: pairedDefects.filter((defect) => defect.findings.length > 0),
    missed: pairedDefects.filter((defect) => defect.findings.length === 0),
    falseFindings: pairedTraps.filter((trap) => trap.findings.length > 0),
    other: findings.filter(({ id }) => !used.has(id))
  }
}

export function describe(sample, { found, missed, falseFindings, other }) {
  const list = (title, rows) => (rows.length === 0 ? [] : ['', `${title}:`, ...rows.map((row) => `- ${row}`)])
  return [
    `${sample}: found ${found.length} of ${found.length + missed.length}, false ${falseFindings.length}, other ${other.length}`,
    ...list('Found', found.map(({ title, findings }) => `${title} (${findings.join(', ')})`)),
    ...list('Missed', missed.map(({ title }) => title)),
    ...list('False: the code is correct', falseFindings.map(({ title, findings }) => `${title} (${findings.join(', ')})`)),
    ...list('Other: read these by hand', other.map(({ id, severity, title }) => `${id} ${severity}: ${title}`))
  ].join('\n')
}

export function prepare(sample) {
  const project = join(mkdtempSync(join(tmpdir(), 'project-')), sample)
  const source = join(EVALS, 'samples', sample)
  cpSync(source, project, { recursive: true, filter: (path) => !FILES_THAT_ARE_NOT_COPIED.test(path.slice(source.length)) })
  const git = (...args) => execFileSync('git', ['-C', project, '-c', 'user.name=sample', '-c', 'user.email=sample@example.com', '-c', 'commit.gpgsign=false', ...args])
  git('init', '-q')
  git('add', '-A')
  git('commit', '-q', '-m', 'Start')
  return project
}

function readReport(folder) {
  return readFindings(
    readdirSync(folder)
      .filter((name) => /^FINDINGS.*\.md$/.test(name))
      .map((name) => ({ name, lines: readFileSync(join(folder, name), 'utf8').split('\n') }))
  )
}

function run(sample, budget) {
  const project = prepare(sample)
  console.log(`Audit of ${project}, ${budget ? `at most $${budget}` : 'no cost limit'}`)
  const { stdout, status } = spawnSync(
    'claude',
    ['-p', `/project-audit:run ${readAnswers(sample).scope}`, '--plugin-dir', PLUGIN, '--permission-mode', 'auto', '--output-format', 'json', ...(budget ? ['--max-budget-usd', budget] : [])],
    { cwd: project, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1024 ** 3, env: { ...process.env, CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS: '0' } }
  )
  const cost = stdout ? JSON.parse(stdout).total_cost_usd : undefined
  console.log(`Cost: ${cost === undefined ? 'not known' : `$${cost.toFixed(2)}`}`)
  if (status !== 0) throw new Error('the audit did not finish, so there is no score')
  return join(project, 'audit')
}

function main([command, sample, value]) {
  if (!sampleNames().includes(sample) || !['prepare', 'score', 'run'].includes(command) || (command === 'score' && !value)) {
    console.error(`Usage: evaluate.mjs prepare <sample> | score <sample> <audit folder> | run <sample> [<largest cost in USD>]\nSamples: ${sampleNames().join(', ')}`)
    return 2
  }
  if (command === 'prepare') {
    console.log(prepare(sample))
    return 0
  }
  const folder = command === 'run' ? run(sample, value) : resolve(value)
  if (!existsSync(folder)) throw new Error(`no report in ${folder}`)
  console.log(describe(sample, score(sample, readReport(folder))))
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
