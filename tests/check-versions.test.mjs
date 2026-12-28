import assert from 'node:assert/strict'
import { test } from 'node:test'
import { check } from '../skills/codebase-checkup/scripts/check-versions.mjs'

const today = new Date('2030-01-01')
const releases = [
  { name: '12', isEol: false, eolFrom: '2032-01-01', latest: { name: '12.1' } },
  { name: '11', isEol: false, eolFrom: '2030-03-01', latest: { name: '11.9' } },
  { name: '3.8', isEol: true, eolFrom: '2025-01-01', latest: { name: '3.8.20' } }
]
const fetchImplementation = async () => ({ ok: true, json: async () => ({ result: { releases } }) })
const statusOf = async (argument, options) => (await check(argument, { today, fetchImplementation, ...options })).status

test('support status', async () => {
  assert.equal(await statusOf('x=12.0.4'), 'supported')
  assert.equal(await statusOf('x=v11'), 'ENDS IN LESS THAN 6 MONTHS')
  assert.equal(await statusOf('x=3.8.1'), 'OUT OF SUPPORT')
})

test('no answer is never a good result', async () => {
  assert.match(await statusOf('x=99'), /^not checked/)
  assert.match(await statusOf('x'), /^not checked/)
  assert.match(await statusOf('x=1', { fetchImplementation: async () => ({ ok: false, status: 404 }) }), /^not checked.*404/)
  assert.match(await statusOf('x=1', { fetchImplementation: async () => { throw new Error('offline') } }), /^not checked: offline/)
})
