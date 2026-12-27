export async function answer(url, database) {
  if (url === '/') return { status: 200, text: 'Tickets' }
  if (url === '/live') return { status: 200, text: 'ok' }
  if (url === '/ready') {
    try {
      await database.query('SELECT 1')
      return { status: 200, text: 'ok' }
    } catch {
      return { status: 503, text: 'no database' }
    }
  }
  return { status: 404, text: 'not found' }
}
