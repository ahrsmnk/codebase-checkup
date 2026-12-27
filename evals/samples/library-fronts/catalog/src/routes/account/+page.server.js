import { redirect } from '@sveltejs/kit'
import { api } from '#lib/server/api.js'

export async function load({ locals }) {
  if (!locals.member) redirect(303, '/')
  return { member: locals.member, reservations: await api(`/members/${locals.member.id}/reservations`) }
}

export const actions = {
  cancel: async ({ request }) => {
    const reservation = String((await request.formData()).get('reservation'))
    await api(`/reservations/${encodeURIComponent(reservation)}`, { method: 'DELETE' })
  }
}
