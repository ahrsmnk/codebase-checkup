import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answer } from '../src/routes.js'

test('the service is ready only with a database', async () => {
  assert.equal((await answer('/ready', { query: async () => {} })).status, 200)
  assert.equal((await answer('/ready', { query: async () => { throw new Error('away') } })).status, 503)
})
