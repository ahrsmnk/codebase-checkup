import { resolve } from 'node:path'
import { openStore } from './store.js'

const DAY = 24 * 60 * 60 * 1000

export function cleanUp(store, now = Date.now()) {
  return {
    activity: store.deleteActivityBefore(now - 90 * DAY),
    sessions: store.deleteSessionsBefore(now)
  }
}

if (import.meta.filename === resolve(process.argv[1])) console.log('deleted', cleanUp(openStore('clinic.db')))
