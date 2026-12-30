import assert from 'node:assert/strict'
import { createPublicKey, generateKeyPairSync, randomBytes } from 'node:crypto'
import { test } from 'node:test'
import { createApp } from '../src/app.js'
import { decryptBackup, encryptBackup } from '../src/backup.js'
import { isReceipt, makeReceiptKey } from '../src/receipts.js'
import { createSeal } from '../src/seal.js'
import { openStore } from '../src/store.js'

const archiveKey = generateKeyPairSync('rsa', { modulusLength: 3072 }).publicKey.export({ type: 'spki', format: 'pem' })

function start() {
  const store = openStore(':memory:')
  const receiptKey = makeReceiptKey()
  const copies = []
  const outside = { sendToNotary: async () => {}, sendToArchive: async (copy) => copies.push(copy) }
  const answer = createApp({ store, seal: createSeal(randomBytes(32)), outside, receiptKey, archiveKey })
  const call = (method, path, { lawyer = 'ann', body = {} } = {}) => answer({ method, path, lawyer, body })
  return { store, call, copies, publicKey: createPublicKey(receiptKey) }
}

test('a lawyer writes, corrects, and reads a record, and nobody else does', async () => {
  const { store, call, copies } = start()
  const { id } = (await call('POST', '/records', { body: { day: '2030-01-01', text: 'First text' } })).json
  assert.equal((await call('PUT', `/records/${id}`, { body: { day: '2030-01-01', text: 'Right text' } })).status, 200)
  assert.equal((await call('GET', `/records/${id}`)).json.text, 'Right text')
  assert.equal((await call('GET', `/records/${id}`, { lawyer: 'bob' })).status, 404)
  assert.equal((await call('GET', `/records/${id}`, { lawyer: '' })).status, 401)
  assert.ok(!store.record(id).sealed.includes('Right text'))
  assert.equal(copies.length, 2)
})

test('a receipt fits only its own record', async () => {
  const { call, publicKey } = start()
  const { id } = (await call('POST', '/records', { body: { day: '2030-01-01', text: 'Text' } })).json
  const { receipt } = (await call('GET', `/records/${id}`)).json
  assert.ok(isReceipt({ id, day: '2030-01-01', text: 'Text' }, receipt, publicKey))
  assert.ok(!isReceipt({ id, day: '2030-01-01', text: 'Other' }, receipt, publicKey))
})

test('a link opens one record', async () => {
  const { call } = start()
  const { id } = (await call('POST', '/records', { body: { day: '2030-01-01', text: 'Text' } })).json
  const { link } = (await call('POST', `/records/${id}/links`)).json
  assert.equal((await call('GET', link, { lawyer: '' })).json.text, 'Text')
  assert.equal((await call('GET', '/links/wrong', { lawyer: '' })).status, 404)
})

test('a backup can be read again with its passphrase', () => {
  const rows = [{ id: 1, sealed: 'x' }]
  assert.deepEqual(decryptBackup(encryptBackup(rows, 'a passphrase'), 'a passphrase'), rows)
})
