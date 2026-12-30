import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { test } from 'node:test'
import { anchorLines, describePlan, parseRunOptions, partOf, prepare, readAnswers, readUsage, sampleNames, score, summarize } from '../evals/evaluate.mjs'

const items = (sample) => [...readAnswers(sample).defects, ...readAnswers(sample).traps]
const findingAt = (sample, { places: [place], title }, id, line = anchorLines(sample, place)[0]) => ({
  id,
  title,
  severity: 'HIGH',
  fields: { Evidence: `\`${place.file}:${line}\` shows it.` }
})

test('each answer names one line of its sample, and its words fit its own title', () => {
  for (const sample of sampleNames()) {
    const ids = items(sample).map(({ id }) => id)
    assert.equal(new Set(ids).size, ids.length, sample)
    for (const { id, title, about, places } of items(sample)) {
      for (const place of places) assert.equal(anchorLines(sample, place).length, 1, `${sample} ${id}: ${place.anchor}`)
      assert.match(title, new RegExp(about, 'i'), `${sample} ${id}`)
    }
  }
})

test('a report with all defects has the full score', () => {
  for (const sample of sampleNames()) {
    const { defects } = readAnswers(sample)
    const result = score(sample, defects.map((defect, index) => findingAt(sample, defect, `COR-${index}`)))
    assert.deepEqual([result.found.length, result.missed.length, result.falseFindings.length, result.other.length], [defects.length, 0, 0, 0], sample)
  }
})

test('missed, false, and other findings', () => {
  const [sample] = sampleNames()
  const { defects, traps } = readAnswers(sample)
  const wrongPlace = findingAt(sample, defects[0], 'COR-01', 1)
  const wrongTopic = { ...findingAt(sample, defects[0], 'COR-02'), title: 'Something else' }
  const trap = findingAt(sample, traps[0], 'COR-03')
  const result = score(sample, [wrongPlace, wrongTopic, trap])
  assert.equal(result.missed.length, defects.length)
  assert.deepEqual(result.falseFindings.map(({ id }) => id), [traps[0].id])
  assert.deepEqual(result.other.map(({ id }) => id), ['COR-01', 'COR-02'])
})

test('a prepared sample is a clean repository without the answers', () => {
  const [sample] = sampleNames()
  const project = prepare(sample)
  assert.equal(execFileSync('git', ['-C', project, 'status', '--porcelain'], { encoding: 'utf8' }), '')
  assert.ok(existsSync(join(project, 'README.md')))
  assert.ok(!readdirSync(project, { recursive: true }).some((path) => path.includes('answers')))
})

test('a part scores only its own defects, and its sample brings them in the second commit', () => {
  for (const sample of sampleNames()) {
    const { defects, parts = [] } = readAnswers(sample)
    for (const part of parts) {
      const all = score(sample, defects.map((defect, index) => findingAt(sample, defect, `COR-${index}`)), part)
      assert.deepEqual([all.found.map(({ id }) => id).sort(), all.missed, all.other], [[...part.defects].sort(), [], []], `${sample} ${part.name}`)
      assert.equal(all.outside.length, defects.length - part.defects.length)
      const project = prepare(sample, part)
      const git = (...args) => execFileSync('git', ['-C', project, ...args], { encoding: 'utf8' })
      assert.equal(git('rev-list', '--count', 'HEAD').trim(), part.before ? '2' : '1')
      for (const { file } of part.before ?? []) assert.equal(readFileSync(join(project, file), 'utf8'), readFileSync(join(import.meta.dirname, '../evals/samples', sample, file), 'utf8'))
    }
  }
  assert.equal(partOf('go-orders', undefined), undefined)
  assert.throws(() => partOf('go-orders', 'nope'), /Parts: flow, changes/)
})

test('the options of a run', () => {
  assert.deepEqual(parseRunOptions([]), { budget: undefined, runs: 1, thorough: false })
  assert.deepEqual(parseRunOptions(['10']), { budget: '10', runs: 1, thorough: false })
  assert.deepEqual(parseRunOptions(['--runs', '3', '2.50', '--thorough']), { budget: '2.50', runs: 3, thorough: true })
  assert.equal(parseRunOptions(['--part', 'flow']).part, 'flow')
  for (const args of [['ten'], ['0'], ['-5'], ['$10'], ['1', '2'], ['--runs'], ['--runs', '0'], ['--runs', '1.5'], ['--runs', 'x'], ['--three']]) assert.throws(() => parseRunOptions(args), undefined, args.join(' '))
})

test('the plan shows the largest total before the start', () => {
  assert.equal(describePlan({ budget: '2.50', runs: 3, thorough: true }), '3 audits in thorough mode, with a limit of $2.50 for each audit. Largest total: about $7.50')
  assert.equal(describePlan({ runs: 1, thorough: false }), '1 audit in standard mode, no cost limit')
})

test('the cost and the models come from the output of claude', () => {
  assert.deepEqual(readUsage('{"total_cost_usd":1.5,"modelUsage":{"model-a":{},"model-b":{}}}'), { cost: 1.5, models: ['model-a', 'model-b'] })
  for (const stdout of ['{}', '', 'no JSON', undefined, null]) assert.deepEqual(readUsage(stdout), { cost: undefined, models: [] })
})

test('the summary counts each defect and false finding over the runs that have a score', () => {
  const [sample] = sampleNames()
  const { defects, traps } = readAnswers(sample)
  const resultWith = (items) => ({ cost: 1.25, score: score(sample, items.map((item, index) => findingAt(sample, item, `COR-${index}`))) })
  const text = summarize(sample, [resultWith([defects[0], defects[1], traps[0]]), { cost: undefined }, resultWith([defects[0], traps[0]])])
  const lines = text.split('\n')
  for (const line of [
    `Found in each run, of ${defects.length}: 2, failed, 1`,
    'Lowest 1, highest 2',
    `- 2 of 2: ${defects[0].title}`,
    `- 1 of 2: ${defects[1].title}`,
    `- 0 of 2: ${defects[2].title}`,
    `- 2 of 2: ${traps[0].title}`,
    'Total cost: $2.50, without 1 of 3 runs with a cost that is not known'
  ]) assert.ok(lines.includes(line), `${line}\n\n${text}`)
  assert.ok(!text.includes(traps[1].title))
  assert.match(summarize(sample, [{ cost: 1 }, { cost: 2 }]), /failed, failed\nNo run has a score\.[^]*Total cost: \$3\.00/)
})

// A fake `claude`: no real audit starts. It saves its arguments, and the run with the number `failing` fails.
function evaluateWithFake(args, { failing = 0 } = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'fake-claude-'))
  const calls = join(folder, 'calls')
  writeFileSync(calls, '')
  const fake = join(folder, 'claude')
  writeFileSync(fake, `#!${process.execPath}
const { appendFileSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs')
appendFileSync(${JSON.stringify(calls)}, JSON.stringify(process.argv.slice(2)) + '\\n')
const number = readFileSync(${JSON.stringify(calls)}, 'utf8').trim().split('\\n').length
console.log(JSON.stringify({ total_cost_usd: 1, modelUsage: { 'fake-model': {} } }))
if (number === ${failing}) process.exit(1)
const prompt = process.argv.find((text) => text.startsWith('/codebase-checkup')) ?? ''
const folder = prompt.includes(' flow') ? 'audit/flow-x' : prompt.startsWith('/codebase-checkup compliance') ? 'audit/compliance' : 'audit'
mkdirSync(folder, { recursive: true })
writeFileSync(folder + '/FINDINGS.md', '')
`)
  chmodSync(fake, 0o755)
  const result = spawnSync(process.execPath, [join(import.meta.dirname, '../evals/evaluate.mjs'), ...args], { encoding: 'utf8', env: { ...process.env, PATH: `${folder}${delimiter}${process.env.PATH}` } })
  return { ...result, calls: readFileSync(calls, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) }
}

test('one run starts one standard audit, with the limit', () => {
  const [sample] = sampleNames()
  const { status, stdout, calls } = evaluateWithFake(['run', sample, '10'])
  assert.equal(status, 0)
  assert.deepEqual(calls.map(([, prompt]) => prompt), [`/codebase-checkup ${readAnswers(sample).scope}`])
  assert.deepEqual(calls[0].slice(-2), ['--max-budget-usd', '10'])
  assert.match(stdout, /Cost: \$1\.00\nModels: fake-model\n/)
  assert.doesNotMatch(stdout, /Summary/)
})

test('a run of a part starts the small audit and reads its folder', () => {
  const { status, stdout, calls } = evaluateWithFake(['run', 'go-orders', '--part', 'flow', '--thorough'])
  assert.equal(status, 0)
  assert.equal(calls[0][1], '/codebase-checkup flow "create an order" thorough')
  assert.match(stdout, /found 0 of 3/)
  assert.equal(evaluateWithFake(['run', 'go-orders', '--part', 'nope']).calls.length, 0)
})

test('a failed run does not stop the others, but the command ends with an error', () => {
  const [sample] = sampleNames()
  const { status, stdout, stderr, calls } = evaluateWithFake(['run', sample, '--runs', '3', '--thorough'], { failing: 2 })
  assert.equal(status, 1)
  assert.deepEqual(calls.map(([, prompt]) => prompt), Array(3).fill(`/codebase-checkup ${readAnswers(sample).scope} thorough`))
  assert.match(stderr, /did not finish/)
  assert.match(stdout, /: 0, failed, 0\nLowest 0, highest 0\n[^]*Total cost: \$3\.00/)
})

test('a wrong option starts no audit', () => {
  const { status, stderr, calls } = evaluateWithFake(['run', sampleNames()[0], '--runs', '0'])
  assert.equal(status, 2)
  assert.match(stderr, /--runs must be[^]*Usage/)
  assert.equal(calls.length, 0)
})
