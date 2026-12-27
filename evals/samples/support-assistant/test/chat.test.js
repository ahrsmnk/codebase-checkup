import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createChat } from '../src/chat.js'
import { createMailSorter } from '../src/mails.js'
import { openStore } from '../src/store.js'

const says = (text) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text }] })
const uses = (name, input) => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name, input }] })
const fakeClient = (...answers) => ({ messages: { create: async () => answers.shift() } })

function storeWithOrder() {
  const store = openStore(':memory:')
  store.run("INSERT INTO orders (id, customer, state, day, articles, cents, address, phone, card_last4) VALUES (1, 7, 'sent', '2030-01-01', 'Lamp', 3000, 'Main Street 1', '555', '4242')")
  return store
}

test('the assistant refunds an order of the customer, but not more than its price', async () => {
  const store = storeWithOrder()
  const paid = []
  const payBack = async (order, cents) => paid.push([order, cents])
  const chat = createChat({ store, payBack, client: fakeClient(uses('refund', { order: 1, cents: 1000 }), says('Done.'), uses('refund', { order: 1, cents: 2500 }), says('Not possible.')) })
  assert.equal(await chat(7, 'My lamp is broken.'), 'Done.')
  await chat(7, 'More, please.')
  assert.deepEqual(paid, [[1, 1000]])
})

test('a mail gets a topic and a summary', async () => {
  const store = storeWithOrder()
  store.addMail('ann@example.com', 'Lamp', 'Where is my lamp?')
  await createMailSorter({ store, client: fakeClient(says('Topic: delivery\nAnn asks where the lamp is.')) })()
  assert.deepEqual({ ...store.mails()[0] }, { id: 1, sender: 'ann@example.com', subject: 'Lamp', state: 'sorted', topic: 'delivery', summary: 'Ann asks where the lamp is.' })
})
