import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApp } from '../src/app.js'
import { createSignIn } from '../src/sign-in.js'

function fakeRedis() {
  const values = new Map()
  return { get: async (key) => values.get(key) ?? null, set: async (key, value) => values.set(key, value), del: async (key) => values.delete(key) }
}

function start() {
  const mails = []
  const signIn = createSignIn({ redis: fakeRedis(), sendMail: async (email, subject, text) => mails.push(text) })
  const orders = { buy: async (email, event, seats) => (seats > 2 ? null : 7) }
  const app = createApp({ orders, signIn, events: {} })
  const call = (method, path, body = {}, token = '') => app({ method, path, body, token, query: new URLSearchParams() })
  return { call, mails }
}

test('a person signs in with the code and buys seats', async () => {
  const { call, mails } = start()
  await call('POST', '/codes', { email: 'Ann@example.com' })
  const code = /\d{6}/.exec(mails[0])[0]
  const { json } = await call('POST', '/sessions', { email: 'ann@example.com', code })
  assert.deepEqual((await call('POST', '/orders', { event: 1, seats: 2 }, json.session)).json, { order: 7 })
  assert.equal((await call('POST', '/orders', { event: 1, seats: 3 }, json.session)).status, 409)
})

test('a code stops after 5 wrong tries', async () => {
  const { call, mails } = start()
  await call('POST', '/codes', { email: 'ann@example.com' })
  const code = /\d{6}/.exec(mails[0])[0]
  for (let i = 0; i < 5; i++) await call('POST', '/sessions', { email: 'ann@example.com', code: code === '000000' ? '111111' : '000000' })
  assert.equal((await call('POST', '/sessions', { email: 'ann@example.com', code })).status, 401)
})

test('orders and payments need a sign-in', async () => {
  const { call } = start()
  assert.equal((await call('POST', '/orders', { event: 1, seats: 1 })).status, 401)
  assert.equal((await call('POST', '/payments', { payment: 'p', order: 1, cents: 1 })).status, 401)
})
