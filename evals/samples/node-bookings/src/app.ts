import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify'
import { z } from 'zod'
import { nightsBetween } from './price.ts'
import type { Services } from './services.ts'
import type { Booking, Guest, Store } from './store.ts'

declare module 'fastify' {
  interface FastifyRequest {
    guest: Guest | null
  }
}

const NewBookingBody = z.object({
  key: z.uuid(),
  roomId: z.int().positive(),
  arrival: z.iso.date(),
  departure: z.iso.date(),
  people: z.int().min(1).max(6),
  note: z.string().max(500).default(''),
  card: z.string().min(1).max(200)
})
const BookingChange = z.looseObject({ people: z.int().min(1).max(6).optional(), note: z.string().max(500).optional() })
const Identifier = z.object({ id: z.coerce.number().int().positive() })
const PaymentEvent = z.object({ type: z.literal('refunded'), bookingId: z.int().positive() })

function guestOf(request: FastifyRequest): Guest {
  if (!request.guest) throw Object.assign(new Error('sign in'), { statusCode: 401 })
  return request.guest
}

function guestRoutes(store: Store, services: Services) {
  return async (app: FastifyInstance) => {
    app.addHook('onRequest', async (request, reply) => {
      const token = request.headers.authorization?.replace(/^Bearer /, '')
      request.guest = (token && store.guestByToken(token)) || null
      if (!request.guest) return reply.code(401).send({ error: 'sign in' })
    })

    app.get('/me', async (request) => guestOf(request))

    app.post('/bookings', async (request, reply) => {
      const body = NewBookingBody.parse(request.body)
      const room = store.room(body.roomId)
      if (!room) return reply.code(404).send({ error: 'no such room' })
      const nights = nightsBetween(body.arrival, body.departure)
      if (nights < 1) return reply.code(400).send({ error: 'the departure must be after the arrival' })
      if (!store.isFree(room.id, body.arrival, body.departure)) return reply.code(409).send({ error: 'the room is not free' })
      const total = nights * room.price_cents
      await services.charge(total, body.card, body.key)
      return store.addBooking({
        room_id: room.id,
        guest_id: guestOf(request).id,
        arrival: body.arrival,
        departure: body.departure,
        people: body.people,
        note: body.note,
        total_cents: total,
        status: 'confirmed'
      })
    })

    app.patch('/bookings/:id', async (request, reply) => {
      const booking = store.booking(Identifier.parse(request.params).id, guestOf(request).id)
      if (!booking) return reply.code(404).send({ error: 'no such booking' })
      const changed = { ...booking, ...BookingChange.parse(request.body), id: booking.id } as Booking
      store.saveBooking(changed)
      return changed
    })
  }
}

function adminRoutes(store: Store) {
  return async (app: FastifyInstance) => {
    app.get('/admin/bookings', async () => store.allBookings())
  }
}

function webhookRoutes(store: Store) {
  return async (app: FastifyInstance) => {
    app.post('/webhooks/payment', async (request, reply) => {
      const event = PaymentEvent.parse(request.body)
      store.cancel(event.bookingId)
      return reply.code(204).send()
    })
  }
}

export function buildApp(store: Store, services: Services): FastifyInstance {
  const app = Fastify({ logger: { level: 'warn' }, bodyLimit: 65_536 })
  app.decorateRequest('guest', null)
  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    if (error instanceof z.ZodError) return reply.code(400).send({ error: 'wrong input' })
    if (error.statusCode && error.statusCode < 500) return reply.code(error.statusCode).send({ error: error.message })
    request.log.error(error)
    return reply.code(500).send({ error: 'internal error' })
  })
  app.get('/rooms', async () => store.rooms())
  app.register(guestRoutes(store, services))
  app.register(adminRoutes(store))
  app.register(webhookRoutes(store))
  return app
}
