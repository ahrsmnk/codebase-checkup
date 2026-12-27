async function send(url, body, headers = {}) {
  const answer = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000)
  })
  if (!answer.ok) throw new Error(`${new URL(url).host} answered ${answer.status}`)
}

const mailHeaders = () => ({ authorization: `Bearer ${process.env.MAIL_TOKEN}` })

export const addContact = (email) => send('https://mail.example.com/contacts', { email }, mailHeaders())

export const sendMail = (email, subject, text) => send('https://mail.example.com/messages', { email, subject, text }, mailHeaders())

export async function reportError(error, request) {
  const report = { message: error.message, stack: error.stack, method: request.method, path: request.path, body: request.body }
  await send('https://errors.example.com/reports', report).catch((problem) => console.error('no error report:', problem.message))
}
