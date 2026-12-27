const CHOICE = 'visits-choice'

function countVisit() {
  if (localStorage.getItem(CHOICE) === 'no') return
  const visit = { page: location.href, language: navigator.language, width: innerWidth }
  navigator.sendBeacon('https://visits.example.com/count', JSON.stringify(visit))
}

for (const button of document.querySelectorAll('[data-choice]')) {
  button.addEventListener('click', () => localStorage.setItem(CHOICE, button.dataset.choice))
}

async function showEntries() {
  const search = new URLSearchParams(location.search).get('q') ?? ''
  document.querySelector('[name=q]').value = search
  const answer = await fetch(`/entries?q=${encodeURIComponent(search)}`)
  const list = document.querySelector('#entries')
  if (!answer.ok) {
    list.textContent = answer.status === 401 ? 'Sign in first.' : 'The diary could not be loaded. Try again.'
    return
  }
  const entries = await answer.json()
  if (entries.length === 0) list.textContent = 'No entries.'
  for (const { day, mood, text } of entries) {
    const item = document.createElement('li')
    item.textContent = `${day}, mood ${mood} of 5: ${text}`
    list.append(item)
  }
}

countVisit()
await showEntries()
