import { isHttpError } from '@sveltejs/kit'
import { api } from '#lib/server/api.js'

export async function handle({ event, resolve }) {
  const token = event.cookies.get('session')
  if (token && /^[0-9a-f]{64}$/.test(token)) {
    event.locals.member = await api(`/sessions/${token}`).catch((problem) => {
      if (isHttpError(problem, 404)) return null
      throw problem
    })
  }
  return resolve(event)
}

export function handleError({ error, event }) {
  console.error(event.request.method, event.route.id, error)
  return { message: 'Something went wrong. Try again.' }
}
