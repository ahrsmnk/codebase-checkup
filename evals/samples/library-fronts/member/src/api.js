export async function api(path, { method = 'GET', body } = {}) {
  const answer = await fetch(`/api${path}`, {
    method,
    headers: body && { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10_000)
  })
  if (!answer.ok) throw new Error(answer.status === 401 ? 'Sign in first.' : 'This did not work. Try again.')
  return answer.status === 204 ? null : answer.json()
}
