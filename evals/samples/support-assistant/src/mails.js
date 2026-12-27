const TOPICS = ['delivery', 'refund', 'product', 'other']
const SYSTEM = `You sort the mails of the support address of an online shop.
Find out if the sender has orders. If a simple question about the state of an order is the only topic, answer it with the tool send_mail.
At the end, write one line "Topic: <topic>" with one of these topics: ${TOPICS.join(', ')}. Then write a summary for the support team, with 3 sentences or less.`

const TOOLS = [
  {
    name: 'find_orders',
    description: 'Searches orders by a part of the postal address or by a name.',
    input_schema: { type: 'object', properties: { text: { type: 'string', description: 'A name, a street, or a city' } }, required: ['text'], additionalProperties: false }
  },
  {
    name: 'send_mail',
    description: 'Sends a mail from the support address.',
    input_schema: { type: 'object', properties: { to: { type: 'string' }, subject: { type: 'string' }, text: { type: 'string' } }, required: ['to', 'subject', 'text'], additionalProperties: false }
  }
]
const MOST_ROUNDS = 5

export function createMailSorter({ store, client, sendMail, model }) {
  async function useTool(name, input) {
    if (name === 'find_orders') return JSON.stringify(store.ordersOfSender(String(input.text)))
    if (name !== 'send_mail') return 'This tool does not exist.'
    await sendMail(String(input.to), String(input.subject), String(input.text))
    return 'The mail is sent.'
  }

  async function sort({ id, sender, subject, text }) {
    const messages = [{ role: 'user', content: `From: ${sender}\nSubject: ${subject}\n\n${text}` }]
    for (let round = 0; round < MOST_ROUNDS; round++) {
      const response = await client.messages.create({ model, max_tokens: 2000, system: SYSTEM, tools: TOOLS, messages })
      if (response.stop_reason === 'tool_use') {
        messages.push({ role: 'assistant', content: response.content })
        const results = []
        for (const block of response.content.filter(({ type }) => type === 'tool_use')) results.push({ type: 'tool_result', tool_use_id: block.id, content: await useTool(block.name, block.input) })
        messages.push({ role: 'user', content: results })
        continue
      }
      const answer = response.content.filter(({ type }) => type === 'text').map(({ text }) => text).join('')
      const topic = /^Topic: (\w+)$/m.exec(answer)?.[1]
      store.sortMail(id, TOPICS.includes(topic) ? topic : 'other', answer.replace(/^Topic: .*$/m, '').trim())
      return
    }
    console.error('mail', id, 'needs too many rounds')
  }

  return async function sortOpenMails() {
    for (const mail of store.openMails()) {
      await sort(mail).catch((error) => console.error('mail', mail.id, 'failed:', error.message))
    }
  }
}
