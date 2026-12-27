import pg from 'pg'

const database = new pg.Client()
await database.connect()
const { rows } = await database.query("SELECT id, card, cents FROM orders WHERE state = 'open' ORDER BY id")
for (const { id, card, cents } of rows) {
  const answer = await fetch(process.env.PAYMENT_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ card, cents }),
    signal: AbortSignal.timeout(10_000)
  })
  if (answer.ok) await database.query("UPDATE orders SET state = 'paid' WHERE id = $1", [id])
  else console.error('charge failed', id, answer.status)
}
await database.end()
