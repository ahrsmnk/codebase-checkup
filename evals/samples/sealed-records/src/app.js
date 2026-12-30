import { createHash, randomBytes } from 'node:crypto'
import { copyForArchive } from './archive.js'
import { signReceipt } from './receipts.js'

const DAY = /^\d{4}-\d{2}-\d{2}$/
const LONGEST_TEXT = 50_000
const LINK_TIME = 24 * 60 * 60 * 1000

const hash = (token) => createHash('sha256').update(token).digest('hex')
const isRecord = ({ day, text }) => DAY.test(day) && typeof text === 'string' && text.length > 0 && text.length <= LONGEST_TEXT
const wrong = { status: 400, json: { error: 'Write a day and a text.' } }
const notFound = { status: 404, json: { error: 'not found' } }

export function createApp({ store, seal, outside, receiptKey, archiveKey, now = Date.now }) {
  const ownRecord = (id, lawyer) => {
    const record = store.record(Number(id))
    return record?.lawyer === lawyer ? record : undefined
  }
  const reading = ({ id, day, sealed, receipt }) => {
    const json = { id, day, text: seal.open(id, sealed), receipt }
    // The browser compares this value to use its copy again.
    const etag = createHash('md5').update(JSON.stringify(json)).digest('hex')
    return { status: 200, json, etag }
  }

  async function save(record, write) {
    await outside.sendToNotary(record)
    await outside.sendToArchive(copyForArchive(record, archiveKey))
    write({ ...record, sealed: seal.seal(record.id, record.text), receipt: signReceipt(record, receiptKey) })
  }

  return async function answer({ method, path, lawyer, body }) {
    const [, kind, id, action] = path.split('/')
    if (method === 'GET' && kind === 'links') {
      const record = store.recordOfLink(hash(id ?? ''), now())
      return record ? reading(record) : notFound
    }
    if (!lawyer) return { status: 401, json: { error: 'Sign in first.' } }
    if (kind !== 'records') return notFound
    if (method === 'POST' && !id) {
      if (!isRecord(body)) return wrong
      const record = { id: store.nextId(), day: body.day, text: body.text }
      await save(record, (row) => store.add({ ...row, lawyer }))
      return { status: 201, json: { id: record.id } }
    }
    const old = ownRecord(id, lawyer)
    if (!old) return notFound
    if (method === 'GET' && !action) return reading(old)
    if (method === 'PUT' && !action) {
      if (!isRecord(body)) return wrong
      await save({ id: old.id, day: body.day, text: body.text }, store.change)
      return { status: 200, json: { id: old.id } }
    }
    if (method === 'POST' && action === 'links') {
      const token = randomBytes(32).toString('hex')
      store.addLink(hash(token), old.id, now() + LINK_TIME)
      return { status: 201, json: { link: `/links/${token}` } }
    }
    return notFound
  }
}
