import { createServer } from 'node:http'
import { createApp } from './app.js'
import * as outside from './outside.js'
import { createSeal } from './seal.js'
import { openStore } from './store.js'

const LARGEST_BODY = 200_000
const { MAIN_KEY, ARCHIVE_KEY, RECEIPT_KEY } = process.env
if (!MAIN_KEY || !ARCHIVE_KEY || !RECEIPT_KEY) throw new Error('Set MAIN_KEY, ARCHIVE_KEY, and RECEIPT_KEY.')

const seal = createSeal(Buffer.from(MAIN_KEY, 'base64'))
const answer = createApp({ store: openStore('records.db'), seal, outside, receiptKey: RECEIPT_KEY, archiveKey: ARCHIVE_KEY })
let last = Promise.resolve()

// One request after the other, so that 2 new records never get the same ID.
function inOrder(work) {
  const result = last.then(work)
  last = result.catch(() => {})
  return result
}

async function readBody(request) {
  const parts = []
  let size = 0
  for await (const part of request) {
    size += part.length
    if (size > LARGEST_BODY) throw new Error('too large')
    parts.push(part)
  }
  const value = size === 0 ? {} : JSON.parse(Buffer.concat(parts).toString('utf8'))
  if (typeof value !== 'object' || value === null) throw new Error('no object')
  return value
}

const server = createServer(async (request, response) => {
  const reply = ({ status, json, etag }) => {
    const isSame = etag && request.headers['if-none-match'] === `"${etag}"`
    response.writeHead(isSame ? 304 : status, { 'content-type': 'application/json', 'cache-control': 'private, no-cache', 'x-content-type-options': 'nosniff', ...(etag && { etag: `"${etag}"` }) })
    response.end(isSame ? undefined : JSON.stringify(json))
  }
  let body
  try {
    body = await readBody(request)
  } catch {
    return reply({ status: 400, json: { error: 'This request cannot be read.' } })
  }
  try {
    const { pathname } = new URL(request.url, 'http://localhost')
    reply(await inOrder(() => answer({ method: request.method, path: pathname, lawyer: request.headers['x-lawyer'], body })))
  } catch (error) {
    console.error('request failed:', error.message)
    reply({ status: 500, json: { error: 'Something went wrong. Try again.' } })
  }
})
server.listen(8080, '127.0.0.1')
process.on('SIGTERM', () => server.close())
