import { textOf } from './model.js'

const MOST_TRIES = 4
const SYSTEM = `Write a summary of a meeting for people who were not there: the topics, the results, and the open points.
Use the language of the meeting. Do not add facts that are not in the text.`

export function createSummary({ call, model }) {
  return async function summarize(team, { title, text }) {
    for (let number = 0; number < MOST_TRIES; number++) {
      const response = await call(team, { model, max_tokens: 3000, system: SYSTEM, messages: [{ role: 'user', content: `${title}\n\n${text}` }] })
      if (response.stop_reason === 'end_turn') return textOf(response)
      if (response.stop_reason !== 'max_tokens') break
    }
    return null
  }
}
