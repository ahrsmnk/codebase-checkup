import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { anchorLines, prepare, readAnswers, sampleNames, score } from '../evals/evaluate.mjs'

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
