import { textOf } from './model.js'

const TAGS = ['planning', 'customer', 'hiring', 'budget', 'incident', 'design']
const SYSTEM = `Choose up to 3 tags for a meeting from its title and its first lines. Permitted tags: ${TAGS.join(', ')}.
Answer only with the tags, with a comma between them. If none fits, answer "none".`

export function createTagger({ store, call, model }) {
  return async function tag(team, id, title, text) {
    const response = await call(team, { model, max_tokens: 16_000, system: SYSTEM, messages: [{ role: 'user', content: `${title}\n\n${text.slice(0, 2000)}` }] })
    if (response.stop_reason !== 'end_turn') return
    const tags = textOf(response).toLowerCase().split(',').map((word) => word.trim())
    store.setTags(id, TAGS.filter((name) => tags.includes(name)).slice(0, 3))
  }
}
