const SYSTEM = `You are the assistant of an online shop. Answer questions about orders and about the shop in a friendly and short way.
Use the tools for facts, and do not guess. Talk only about the orders of the customer.
You can refund an order when the customer has a good reason. Never refund more than 50 euros.
If you cannot help, or if the customer asks for a person, use the tool hand_over.`

const text = (description) => ({ type: 'string', description })
const orderNumber = { type: 'integer', description: 'The number of the order' }
const tool = (name, description, properties) => ({ name, description, input_schema: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false } })

const TOOLS = [
  tool('find_order', 'Looks up one order of the customer.', { order: orderNumber }),
  tool('refund', 'Pays money back for one order of the customer.', { order: orderNumber, cents: { type: 'integer', description: 'The amount in cents' } }),
  tool('search_help', 'Searches the help pages of the shop.', { words: text('One word or a short phrase') }),
  tool('hand_over', 'Gives the chat to a person of the support team.', { reason: text('What the customer needs, in one sentence') })
]

export function createChat({ store, client, payBack, model, now = Date.now }) {
  async function useTool(customer, name, input) {
    switch (name) {
      case 'find_order':
        return store.order(input.order) ?? 'This order does not exist.'
      case 'refund': {
        const order = store.orderOf(customer, input.order)
        if (!order) return 'This order does not exist.'
        if (!Number.isInteger(input.cents) || input.cents <= 0 || !store.addRefund(order.id, input.cents)) return 'This amount is not possible.'
        payBack(order.id, input.cents).catch((error) => console.error('refund failed:', order.id, error.message))
        return 'The money is on its way to the customer.'
      }
      case 'search_help':
        return store.helpPages(String(input.words))
      case 'hand_over':
        store.addHandover(customer, String(input.reason).slice(0, 500), now())
        return 'A person of the team answers within one working day.'
      default:
        return 'This tool does not exist.'
    }
  }

  return async function answer(customer, question) {
    store.addMessage(customer, 'user', question, now())
    const messages = store.lastMessages(customer).map(({ role, text }) => ({ role, content: text }))
    while (messages[0].role !== 'user') messages.shift()
    while (true) {
      const response = await client.messages.create({ model, max_tokens: 4000, system: SYSTEM, tools: TOOLS, messages })
      if (response.stop_reason === 'tool_use') {
        messages.push({ role: 'assistant', content: response.content })
        const results = []
        for (const block of response.content.filter(({ type }) => type === 'tool_use')) {
          results.push({ type: 'tool_result', tool_use_id: block.id, content: JSON.stringify(await useTool(customer, block.name, block.input)) })
        }
        messages.push({ role: 'user', content: results })
        continue
      }
      let reply = response.content.filter(({ type }) => type === 'text').map(({ text }) => text).join('')
      if (response.stop_reason !== 'end_turn' || !reply) {
        store.addHandover(customer, `The assistant could not answer: ${response.stop_reason}`, now())
        reply = 'I cannot answer this. A person of the team answers within one working day.'
      }
      store.addMessage(customer, 'assistant', reply, now())
      return reply
    }
  }
}
