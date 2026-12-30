async function send(url, body, token) {
  const answer = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000)
  })
  if (!answer.ok) throw new Error(`${new URL(url).host} answered ${answer.status}`)
  return answer.json()
}

export const charge = (payment) => send('https://pay.example.com/charges', payment, process.env.PAY_TOKEN)

export const summarize = (text) => send('https://summaries.example.com/texts', { text }, process.env.SUMMARY_TOKEN)
