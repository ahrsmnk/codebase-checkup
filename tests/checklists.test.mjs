import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { standards } from '../skills/codebase-checkup/scripts/check-report.mjs'

const SKILL = join(import.meta.dirname, '../skills/codebase-checkup')
const SCOPES = ['frontend', 'mobile', 'backend', 'infrastructure', 'all', 'ai-setup', 'compliance', 'related']
const LINES_THAT_THE_SKILL_PRINTS = 6

function checklists(kind) {
  const folder = join(SKILL, 'checklists', kind)
  return readdirSync(folder).map((file) => {
    const head = readFileSync(join(folder, file), 'utf8').split('\n').slice(0, LINES_THAT_THE_SKILL_PRINTS)
    const end = head.indexOf('---', 1)
    assert.ok(head[0] === '---' && end > 0, `${file}: the first ${LINES_THAT_THE_SKILL_PRINTS} lines do not hold the full header`)
    const header = Object.fromEntries(head.slice(1, end).map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()]))
    return { file, name: file.replace('.md', ''), header }
  })
}

test('each stack says when it applies', () => {
  for (const { file, header } of checklists('stacks')) assert.ok(header.detect, file)
})

test('each standard has its edition, the day of its check, and its own requirements', () => {
  const known = standards()
  assert.deepEqual(known.map(({ name }) => name).sort(), checklists('standards').map(({ name }) => name).sort())
  for (const { file, name, header } of checklists('standards')) {
    for (const key of ['label', 'detect', 'edition']) assert.ok(header[key], `${file}: no ${key}`)
    assert.match(header.checked, /^\d{4}-\d{2}-\d{2}$/, file)
    const { ids } = known.find((standard) => standard.name === name)
    assert.ok(ids.length > 0 && ids.every(Boolean), `${file}: no requirements`)
    assert.equal(new Set(ids).size, ids.length, `${file}: an ID is there 2 or more times`)
    assert.match(readFileSync(join(SKILL, 'checklists/standards', file), 'utf8'), /^## Questions for the owner$/m, file)
  }
})

test('the skill names each standard as an argument', () => {
  const head = readFileSync(join(SKILL, 'SKILL.md'), 'utf8').split('\n---\n')[0]
  for (const { name } of standards()) assert.ok(head.includes(`[${name}]`), name)
})

test('each area has its own prefix and known scopes, and a reviewer gets it', () => {
  const areas = checklists('areas')
  const steps = readFileSync(join(SKILL, 'SKILL.md'), 'utf8').split('## 4. Review')[1].split('## 5.')[0]
  assert.equal(new Set(areas.map(({ header }) => header.prefix)).size, areas.length)
  for (const { file, name, header } of areas) {
    assert.match(header.prefix, /^[A-Z]{2,5}$/, file)
    assert.ok(header.label, `${file}: no label`)
    for (const scope of header.scopes.split(', ')) assert.ok(SCOPES.includes(scope), `${file}: ${scope}`)
    assert.ok(steps.includes(`\`${name}\``), `${file}: step 4 of SKILL.md does not name it`)
  }
})
