async function send(path, body) {
  const answer = await fetch(`https://services.internal.example${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.MAIL_TOKEN}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000)
  })
  if (!answer.ok) throw new Error(`${path} answered ${answer.status}`)
}

export const sendMail = (to, subject, text) => send('/mail', { to, subject, text })

export const payBack = (order, cents) => send('/refunds', { order, cents })
