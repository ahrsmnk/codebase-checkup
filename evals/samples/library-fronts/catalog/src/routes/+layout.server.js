import { visitor } from '#lib/visitor.svelte.js'

export function load({ locals }) {
  if (locals.member) visitor.name = locals.member.name
}
