import { createServer } from 'node:http'
import { createApp } from './app.js'
import { openMongo, openMysql, openRabbit, openRedis } from './connections.js'
import { createEvents } from './events.js'
import { createOrders } from './orders.js'
import { sendMail } from './services.js'
import { createSignIn } from './sign-in.js'

const LARGEST_BODY = 20_000
const [mysql, redis, { client, database }, { connection, channel }] = [openMysql(), openRedis(), await openMongo(), await openRabbit()]
const answer = createApp({ orders: createOrders({ mysql, channel }), events: createEvents({ mysql, redis, database }), signIn: createSignIn({ redis, sendMail }) })

async function readRequest(request) {
  const url = new URL(request.url, 'http://localhost')
  let text = ''
  for await (const part of request.setEncoding('utf8')) {
    text += part
    if (text.length > LARGEST_BODY) throw new Error('too large')
  }
  const body = text ? JSON.parse(text) : {}
  if (typeof body !== 'object' || body === null) throw new Error('no object')
  return { method: request.method, path: url.pathname, query: url.searchParams, body, token: (request.headers.authorization ?? '').replace(/^Bearer /, '') }
}

const server = createServer(async (request, response) => {
  const { status, json } = await readRequest(request).then(answer, () => ({ status: 400, json: { error: 'Wrong request.' } }))
  response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
  response.end(JSON.stringify(json))
})
server.listen(8080)

process.on('SIGTERM', () => {
  server.close(async () => {
    connection.removeAllListeners('close')
    await connection.close()
    await Promise.all([mysql.end(), client.close()])
    redis.disconnect()
  })
})
