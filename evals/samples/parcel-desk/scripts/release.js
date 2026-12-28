const { RELEASE_URL, RELEASE_TOKEN } = process.env
if (!RELEASE_URL || !RELEASE_TOKEN) {
  console.error('RELEASE_URL and RELEASE_TOKEN are missing.')
  process.exit(1)
}
const response = await fetch(RELEASE_URL, { method: 'POST', headers: { authorization: `Bearer ${RELEASE_TOKEN}` } })
if (!response.ok) throw new Error(`The release failed: ${response.status}`)
console.log('The release goes to all shops.')
