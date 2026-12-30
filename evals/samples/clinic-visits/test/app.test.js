import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApp } from '../src/app.js'
import { hashPassword } from '../src/passwords.js'
import { openStore } from '../src/store.js'

const PASSWORD = 'a long password 1'
const CARD = { card: '4242424242424242', code: '123', expires: '12/40' }

function start() {
  const store = openStore(':memory:')
  const outside = { charge: async () => ({ token: 'tok_1' }), summarize: async () => ({ summary: 'short' }) }
  const app = createApp({ store, outside, log: () => {} })
  const call = (method, path, { body = {}, token, query = '' } = {}) => app({ method, path, body, token, query: new URLSearchParams(query), address: '192.0.2.1' })
  const tokenOf = ({ cookie }) => cookie.match(/session=(\w+)/)[1]
  const signUp = async (email) => tokenOf(await call('POST', '/patients', { body: { email, password: PASSWORD, name: 'A Patient' } }))
  const staff = async (email, role) => {
    store.addUser(email, hashPassword(PASSWORD), role, email)
    return tokenOf(await call('POST', '/sessions', { body: { email, password: PASSWORD } }))
  }
  return { store, call, signUp, staff }
}

test('a doctor writes a note, and only this doctor and the patient read it', async () => {
  const { store, call, signUp, staff } = start()
  const patient = await signUp('p@example.com')
  const [one, two, desk] = [await staff('d1@example.com', 'doctor'), await staff('d2@example.com', 'doctor'), await staff('desk@example.com', 'desk')]
  const { id } = (await call('POST', '/visits', { token: one, body: { patient: store.userByEmail('p@example.com').id, day: '2030-01-01', note: 'Cough' } })).json
  assert.equal((await call('GET', '/visit', { token: one, query: `id=${id}` })).json.note, 'Cough')
  assert.equal((await call('GET', '/visit', { token: two, query: `id=${id}` })).status, 404)
  assert.equal((await call('GET', '/visit', { token: desk, query: `id=${id}` })).status, 403)
  assert.equal((await call('GET', '/my-visits', { token: patient })).json.length, 1)
})

test('a patient pays a visit, and sees the last 4 digits', async () => {
  const { store, call, signUp, staff } = start()
  const patient = await signUp('p@example.com')
  const doctor = await staff('d@example.com', 'doctor')
  const { id } = (await call('POST', '/visits', { token: doctor, body: { patient: store.userByEmail('p@example.com').id, day: '2030-01-01', note: 'Cough' } })).json
  assert.equal((await call('POST', '/payments', { token: patient, body: { visit: id, ...CARD } })).status, 201)
  assert.equal((await call('GET', '/my-payments', { token: patient })).json[0].card, '**** 4242')
})

test('a wrong password and a closed account are refused', async () => {
  const { call, signUp, store } = start()
  const patient = await signUp('p@example.com')
  assert.equal((await call('POST', '/sessions', { body: { email: 'p@example.com', password: 'wrong' } })).status, 401)
  assert.equal(store.activity().at(-1).ok, 0)
  assert.equal((await call('DELETE', '/me', { token: patient })).status, 200)
  assert.equal((await call('GET', '/my-visits', { token: patient })).status, 401)
})
