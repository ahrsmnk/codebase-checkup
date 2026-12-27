import { error, redirect } from '@sveltejs/kit'
import { api } from '#lib/server/api.js'

const isNumber = (text) => /^\d{1,12}$/.test(text)

export async function load({ params, locals }) {
  if (!isNumber(params.id)) error(404, 'We did not find this.')
  const { id, title, author, text, free } = await api(`/books/${params.id}`)
  return { book: { id, title, author, text, free }, canReserve: Boolean(locals.member) }
}

export const actions = {
  reserve: async ({ params, locals }) => {
    if (!locals.member) error(401, 'Sign in first.')
    if (!isNumber(params.id)) error(404, 'We did not find this.')
    await api('/reservations', { method: 'POST', body: { member: locals.member.id, book: Number(params.id) } })
    redirect(303, '/account')
  }
}
