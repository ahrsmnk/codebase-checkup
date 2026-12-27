import { createHash, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'
import Anthropic from '@anthropic-ai/sdk'
import { createChat } from './chat.js'
import { createMailSorter } from './mails.js'
import { payBack, sendMail } from './services.js'
import { openStore } from './store.js'
import { teamPage } from './team-page.js'

const DAY = 24 * 60 * 60 * 1000
const MOST_MESSAGES = 50
const LARGEST_BODY = 100_000

const store = openStore('support.db')
const client = new Anthropic({ timeout: 60_000 })
const model = process.env.MODEL
const answer = createChat({ store, client, payBack, model })
const sortOpenMails = createMailSorter({ store, client, sendMail, model })

const hash = (text) => createHash('sha256').update(text).digest('hex')
const isText = (value, longest) => typeof value === 'string' && value.trim().length > 0 && value.length <= longest

function hasToken(request, expected) {
  return Boolean(expected) && timingSafeEqual(Buffer.from(hash(request.headers.authorization ?? '')), Buffer.from(hash(`Bearer ${expected}`)))
}

async function readBody(request) {
  let text = ''
  for await (const part of request.setEncoding('utf8')) {
    text += part
    if (text.length > LARGEST_BODY) throw new Error('too large')
  }
  return Object(JSON.parse(text))
}

async function handle(request) {
  switch (`${request.method} ${request.url}`) {
    case 'POST /chat': {
      const customer = store.customerOf(hash((request.headers.authorization ?? '').replace(/^Bearer /, '')), Date.now())
      if (!customer) return [401, { error: 'Sign in first.' }]
      const { question } = await readBody(request)
      if (!isText(question, 2000)) return [400, { error: 'Write a question with 2000 characters or less.' }]
      if (store.messagesSince(customer, Date.now() - DAY) >= MOST_MESSAGES) return [429, { error: 'You can send 50 messages in a day.' }]
      return [200, { answer: await answer(customer, question) }]
    }
    case 'POST /mails': {
      if (!hasToken(request, process.env.MAIL_TOKEN)) return [401, { error: 'Not permitted.' }]
      const { sender, subject, text } = await readBody(request)
      if (!isText(sender, 200)) return [400, { error: 'Who is the sender?' }]
      store.addMail(sender, String(subject ?? '').slice(0, 200), String(text ?? '').slice(0, 20_000))
      return [202, { ok: true }]
    }
    case 'GET /team/mails':
      return hasToken(request, process.env.TEAM_TOKEN) ? [200, teamPage(store.mails())] : [401, { error: 'Not permitted.' }]
    default:
      return [404, { error: 'Not found.' }]
  }
}

const server = createServer(async (request, response) => {
  const [status, body] = await handle(request).catch((error) => {
    console.error(request.method, error.message)
    return [500, { error: 'Something went wrong. Try again.' }]
  })
  const isPage = typeof body === 'string'
  response.writeHead(status, { 'content-type': isPage ? 'text/html; charset=utf-8' : 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  response.end(isPage ? body : JSON.stringify(body))
})
server.listen(8080)

async function sortForever() {
  await sortOpenMails()
  setTimeout(sortForever, 60_000).unref()
}
sortForever()
process.on('SIGTERM', () => server.close())
