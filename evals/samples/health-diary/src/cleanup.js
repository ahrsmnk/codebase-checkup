import { openStore } from './store.js'

const DAY = 24 * 60 * 60

export function cleanUp(store, now = Date.now()) {
  const seconds = Math.floor(now / 1000)
  const tenYearsAgo = new Date(now)
  tenYearsAgo.setFullYear(tenYearsAgo.getFullYear() - 10)
  return {
    signIns: store.deleteSignInsBefore(seconds - 30 * DAY),
    sessions: store.deleteSessionsBefore(now),
    payments: store.deletePaymentsBefore(tenYearsAgo.toISOString().slice(0, 10))
  }
}

if (import.meta.main) console.log('deleted', cleanUp(openStore('diary.db')))
