import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildApp } from '../src/app.ts'
import { hashToken, Store } from '../src/store.ts'

test('a guest books a room', async () => {
  const store = new Store(':memory:')
  store.database.exec("INSERT INTO guests VALUES (1, 'a@example.com', 'x', 'guest'); INSERT INTO rooms VALUES (1, 'Blue', 9000)")
  store.database.prepare('INSERT INTO sessions VALUES (?, 1, ?)').run(hashToken('one'), Date.now() + 60_000)
  const app = buildApp(store, { charge: async () => {}, mail: async () => {} })
  const answer = await app.inject({
    method: 'POST',
    url: '/bookings',
    headers: { authorization: 'Bearer one' },
    payload: { key: crypto.randomUUID(), roomId: 1, arrival: '2027-06-01', departure: '2027-06-03', people: 2, card: 'card-1' }
  })
  assert.equal(answer.statusCode, 200)
  assert.equal(answer.json().total_cents, 18000)
})
