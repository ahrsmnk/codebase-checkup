import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseAmount } from '../src/amount.ts'

test('an amount becomes cents', () => {
  assert.equal(parseAmount('12.50'), 1250)
  assert.equal(parseAmount('0'), null)
})
