import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createAsk } from '../src/ask.js'
import { createDecisions } from '../src/decisions.js'
import { createModel, NoTokensLeft } from '../src/model.js'
import { openStore } from '../src/store.js'
import { createTagger } from '../src/tags.js'

const usage = { input_tokens: 100, output_tokens: 20 }
const says = (text) => ({ stop_reason: 'end_turn', usage, content: [{ type: 'text', text }] })
const uses = (name, input) => ({ stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 't1', name, input }] })

function setUp(...answers) {
  const store = openStore(':memory:')
  store.run("INSERT INTO teams (id, glossary) VALUES (1, 'Sun: the new shop'), (2, '')")
  const requests = []
  const client = { messages: { create: async (request) => (requests.push(structuredClone(request)), answers.shift()) } }
  return { store, requests, call: createModel({ store, client }) }
}

test('a question finds only meetings of the own team', async () => {
  const { store, requests, call } = setUp(uses('find_meetings', { words: 'release' }), says('The release is in May.'))
  store.addMeeting(1, 'Plan', 'The release is in May.', 1)
  store.addMeeting(2, 'Secret', 'The release is late.', 1)
  assert.equal(await createAsk({ store, call })(1, 'When is the release?'), 'The release is in May.')
  const { content } = requests[1].messages.at(-1).content[0]
  assert.match(content, /Plan/)
  assert.doesNotMatch(content, /Secret/)
})

test('a meeting gets only permitted tags', async () => {
  const { store, call } = setUp(says('planning, party'))
  const id = store.addMeeting(1, 'Plan', 'text', 1)
  await createTagger({ store, call })(1, id, 'Plan', 'text')
  assert.equal(store.meeting(1, id).tags, '["planning"]')
})

test('an incomplete list of decisions is not stored', async () => {
  const { store, call } = setUp({ ...says('Ann moves'), stop_reason: 'max_tokens' })
  store.addMeeting(1, 'Plan', 'text', 1)
  await createDecisions({ store, call })(0)
  assert.deepEqual(store.decisions(1, 0), [])
})

test('a team without tokens gets no answer', async () => {
  const { store, call } = setUp()
  store.addUsage(1, 20_000_000, Date.now())
  await assert.rejects(call(1, {}), NoTokensLeft)
})
