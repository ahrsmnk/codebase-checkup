import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createApp } from '../src/app.js'
import { openStore } from '../src/store.js'

function start() {
  const calls = []
  const outside = { addContact: async (email) => calls.push(['contact', email]), reportError: async (error) => { throw error } }
  const app = createApp({ store: openStore(':memory:'), outside, photos: mkdtempSync(join(tmpdir(), 'photos-')) })
  const call = (method, path, { body = {}, token, query = '' } = {}) => app({ method, path, body, token, query: new URLSearchParams(query), address: '192.0.2.1' })
  const signUp = async (email) => (await call('POST', '/people', { body: { email, password: 'a long password', birthday: '1990-01-01' } })).cookie.match(/session=(\w+)/)[1]
  return { call, signUp, calls }
}

test('a person sees only the own diary, and the search works', async () => {
  const { call, signUp } = start()
  const [one, two] = [await signUp('one@example.com'), await signUp('two@example.com')]
  await call('POST', '/entries', { token: one, body: { day: '2030-01-01', mood: 2, text: 'Slept badly' } })
  assert.equal((await call('GET', '/entries', { token: one, query: 'q=slept' })).json.length, 1)
  assert.equal((await call('GET', '/entries', { token: two })).json.length, 0)
})

test('a deleted account cannot sign in', async () => {
  const { call, signUp } = start()
  const token = await signUp('one@example.com')
  assert.equal((await call('DELETE', '/me', { token })).status, 200)
  assert.equal((await call('GET', '/entries', { token })).status, 401)
  assert.equal((await call('POST', '/sessions', { body: { email: 'one@example.com', password: 'a long password' } })).status, 401)
})
