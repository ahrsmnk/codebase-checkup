import assert from 'node:assert/strict'
import { test } from 'node:test'
import { label } from '../src/labels/label.js'
import { priceInCents } from '../src/price.js'

test('the price follows the weight', () => {
  assert.equal(priceInCents(1000), 420)
  assert.equal(priceInCents(1001), 690)
  assert.throws(() => priceInCents(20_001), /too heavy/)
})

test('a label has 4 lines', () => {
  assert.equal(label({ name: 'Ann', street: 'Main Street 1', city: 'Town', code: 'P1' }), 'Ann\nMain Street 1\nTown\n* P1 *')
})
