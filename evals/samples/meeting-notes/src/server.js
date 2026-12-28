import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import Anthropic from '@anthropic-ai/sdk'
import { createAsk } from './ask.js'
import { createDecisions } from './decisions.js'
import { createModel, NoTokensLeft } from './model.js'
import { openStore } from './store.js'
import { createSummary } from './summary.js'
import { createTagger } from './tags.js'

const HOUR = 60 * 60 * 1000
const WEEK = 7 * 24 * HOUR
const LARGEST_BODY = 1_000_000
const SATURDAY = 6

for (const name of ['ANTHROPIC_API_KEY', 'MODEL_LARGE', 'MODEL_SMALL']) if (!process.env[name]) throw new Error(`${name} is missing`)

const store = openStore('meetings.db')
const call = createModel({ store, client: new Anthropic({ timeout: 120_000 }) })
const summarize = createSummary({ call, model: process.env.MODEL_LARGE })
const ask = createAsk({ store, call, model: process.env.MODEL_LARGE })
const tag = createTagger({ store, call, model: process.env.MODEL_SMALL })
const listDecisions = createDecisions({ store, call, model: process.env.MODEL_LARGE })

const isText = (value, longest) => typeof value === 'string' && value.trim().length > 0 && value.length <= longest

async function readBody(request) {
  const parts = []
  let size = 0
  for await (const part of request) {
    size += part.length
    if (size > LARGEST_BODY) return {}
    parts.push(part)
  }
  try {
    return Object(JSON.parse(Buffer.concat(parts).toString()))
  } catch {
    return {}
  }
}

async function handle(request) {
  const token = (request.headers.authorization ?? '').replace(/^Bearer /, '')
  const team = store.teamOf(createHash('sha256').update(token).digest('hex'), Date.now())
  if (!team) return [401, { error: 'Sign in first.' }]
  const route = `${request.method} ${request.url}`
  if (route === 'POST /meetings') {
    const { title, text } = await readBody(request)
    if (!isText(title, 200) || !isText(text, 200_000)) return [400, { error: 'Send a title and a text with 200,000 characters or less.' }]
    const id = store.addMeeting(team, title, text, Date.now())
    await tag(team, id, title, text).catch((error) => console.error('tags of meeting', id, 'failed:', error.message || error.constructor.name))
    return [201, { id }]
  }
  if (route === 'POST /questions') {
    const { question } = await readBody(request)
    if (!isText(question, 2000)) return [400, { error: 'Write a question with 2,000 characters or less.' }]
    return [200, { answer: await ask(team, question) }]
  }
  if (route === 'GET /decisions') return [200, store.decisions(team, Date.now() - WEEK)]
  const id = /^GET \/meetings\/(\d{1,15})$/.exec(route)?.[1]
  const meeting = id && store.meeting(team, Number(id))
  if (!meeting) return [404, { error: 'Not found.' }]
  return [200, { title: meeting.title, tags: JSON.parse(meeting.tags), summary: await summarize(team, meeting) }]
}

const server = createServer(async (request, response) => {
  const [status, body] = await handle(request).catch((error) => {
    if (error instanceof NoTokensLeft) return [429, { error: 'Your team has no tokens left in this month.' }]
    console.error(request.method, error.message)
    return [500, { error: 'Something went wrong. Try again.' }]
  })
  response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  response.end(JSON.stringify(body))
})
server.listen(8080)

setInterval(() => {
  const now = new Date()
  if (now.getUTCDay() === SATURDAY && now.getUTCHours() === 6) listDecisions(now.getTime() - WEEK).catch((error) => console.error('decisions failed:', error.message))
}, HOUR).unref()
process.on('SIGTERM', () => server.close())
