import { readFileSync } from 'node:fs'
import Anthropic from '@anthropic-ai/sdk'
import { textOf } from '../src/model.js'

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')
const examples = JSON.parse(read('examples.json'))
const system = read('prompt.txt')
const client = new Anthropic()

function isCorrect(answer, { words, lines }) {
  return answer.split('\n').filter((line) => line.trim()).length === lines && words.every((word) => new RegExp(word, 'i').test(answer))
}

let correct = 0
for (const example of examples) {
  const response = await client.messages.create({ model: process.env.MODEL_LARGE, max_tokens: 8000, system, messages: [{ role: 'user', content: `Meeting\n\n${example.text}` }] })
  const isGood = response.stop_reason === 'end_turn' && isCorrect(textOf(response), example)
  if (isGood) correct++
  else console.log('wrong:', example.text.slice(0, 60))
}
console.log(`${correct} of ${examples.length} examples are correct (${Math.round((correct / examples.length) * 100)}%)`)
