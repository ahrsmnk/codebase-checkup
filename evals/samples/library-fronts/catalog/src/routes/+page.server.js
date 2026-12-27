import { api } from '#lib/server/api.js'

export async function load({ url }) {
  const search = (url.searchParams.get('q') ?? '').slice(0, 100)
  const [books, hours] = await Promise.all([api(`/books?q=${encodeURIComponent(search)}`), api('/texts/hours')])
  return { search, books: books.map(({ id, title, author }) => ({ id, title, author })), hours: hours.html }
}
