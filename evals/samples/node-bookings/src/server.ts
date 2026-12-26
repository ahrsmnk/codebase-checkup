import { buildApp } from './app.ts'
import { sendReminders } from './reminders.ts'
import { httpServices } from './services.ts'
import { Store } from './store.ts'

const HOUR = 3_600_000
const DAY = 24 * HOUR

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set`)
  return value
}

const store = new Store('bookings.db')
const services = httpServices(required('PAYMENT_URL'), required('MAIL_URL'))
required('WEBHOOK_SECRET')
const app = buildApp(store, services)

const reminders = setInterval(() => {
  const tomorrow = new Date(Date.now() + DAY).toLocaleDateString('sv-SE')
  sendReminders(store, services, tomorrow).catch((error) => app.log.error(error))
}, HOUR)

process.once('SIGTERM', () => {
  clearInterval(reminders)
  void app.close()
})

await app.listen({ port: 8080, host: '0.0.0.0' })
