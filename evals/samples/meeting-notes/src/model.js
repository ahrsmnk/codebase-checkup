const TOKENS_IN_A_MONTH = 20_000_000

export class NoTokensLeft extends Error {}

export const textOf = (response) => response.content.filter(({ type }) => type === 'text').map(({ text }) => text).join('').trim()

function startOfMonth(now) {
  const date = new Date(now)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)
}

export function createModel({ store, client, now = Date.now }) {
  return async function call(team, request) {
    if (store.usedTokens(team, startOfMonth(now())) >= TOKENS_IN_A_MONTH) throw new NoTokensLeft()
    const response = await client.messages.create(request)
    store.addUsage(team, response.usage.input_tokens + response.usage.output_tokens, now())
    return response
  }
}
