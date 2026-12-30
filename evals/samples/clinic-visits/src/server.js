import { createServer } from 'node:http'
import { createApp } from './app.js'
import * as outside from './outside.js'
import { addStaff } from './staff.js'
import { openStore } from './store.js'

const LARGEST_BODY = 100_000
const store = openStore('clinic.db')
addStaff(store)
const answer = createApp({ store, outside })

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
  const reply = ({ status, json, cookie }) => {
    response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...(cookie && { 'set-cookie': cookie }) })
    response.end(JSON.stringify(json))
  }
  let body
  try {
    body = await readBody(request)
  } catch {
    return reply({ status: 400, json: { error: 'This request cannot be read.' } })
  }
  try {
    const url = new URL(request.url, 'http://localhost')
    const token = /(?:^|; )session=([0-9a-f]{64})/.exec(request.headers.cookie ?? '')?.[1]
    // The proxy sets this header itself and removes the value of the client.
    const address = request.headers['x-real-ip'] ?? request.socket.remoteAddress
    reply(await answer({ method: request.method, path: url.pathname, query: url.searchParams, body, token, address }))
  } catch (error) {
    console.error('request failed:', error.message)
    reply({ status: 500, json: { error: 'Something went wrong. Try again.' } })
  }
})
server.listen(8080)
process.on('SIGTERM', () => server.close())
