import { error } from '@sveltejs/kit'

export async function api(path, { method = 'GET', body } = {}) {
  const answer = await fetch(process.env.API_URL + path, {
    method,
    headers: { authorization: `Bearer ${process.env.API_TOKEN}`, ...(body && { 'content-type': 'application/json' }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(5000)
  })
  if (answer.status === 404) error(404, 'We did not find this.')
  if (!answer.ok) throw new Error(`${method} ${path} answered ${answer.status}`)
  return answer.status === 204 ? null : answer.json()
}
