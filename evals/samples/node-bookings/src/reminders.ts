import type { Services } from './services.ts'
import type { Store } from './store.ts'

export async function sendReminders(store: Store, services: Services, day: string): Promise<void> {
  for (const booking of store.toRemind(day)) {
    store.markReminded(booking.id)
    await services.mail(booking.email, `We expect you on ${booking.arrival}.`)
  }
}
