async function send(path, body, wait) {
  const answer = await fetch(`https://services.internal.example${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.SERVICES_TOKEN}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(wait)
  })
  if (!answer.ok) throw new Error(`${path} answered ${answer.status}`)
}

export const sendMail = (email, subject, text) => send('/mail', { email, subject, text }, 5000)

export const payBack = (payment, cents) => send('/bank/refunds', { payment, cents }, 40_000)
