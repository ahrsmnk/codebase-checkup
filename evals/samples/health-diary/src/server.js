import { createServer } from 'node:http'
import { createApp } from './app.js'
import * as outside from './outside.js'
import { openStore } from './store.js'

const LARGEST_BODY = 5_000_000
const answer = createApp({ store: openStore('diary.db'), outside, photos: 'photos' })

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
  const url = new URL(request.url, 'http://localhost')
  let body
  try {
    body = await readBody(request)
  } catch {
    response.writeHead(400).end()
    return
  }
  const token = /(?:^|; )session=([0-9a-f]{64})/.exec(request.headers.cookie ?? '')?.[1]
  // The proxy sets this header itself and removes the value of the client.
  const address = request.headers['x-real-ip'] ?? request.socket.remoteAddress
  const { status, json, type = 'application/json', data = JSON.stringify(json), cookie } = await answer({ method: request.method, path: url.pathname, query: url.searchParams, body, token, address })
  response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', ...(cookie && { 'set-cookie': cookie }) })
  response.end(data)
})
server.listen(8080)
process.on('SIGTERM', () => server.close())
