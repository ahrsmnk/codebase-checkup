import { createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

export type Guest = { id: number; email: string; password_hash: string; role: 'guest' | 'staff' }
export type Room = { id: number; name: string; price_cents: number }
export type Booking = {
  id: number
  room_id: number
  guest_id: number
  arrival: string
  departure: string
  people: number
  note: string
  total_cents: number
  status: 'confirmed' | 'cancelled'
  reminded: number
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS guests (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, guest_id INTEGER NOT NULL REFERENCES guests(id), expires_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS rooms (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price_cents INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS bookings (id INTEGER PRIMARY KEY, room_id INTEGER NOT NULL REFERENCES rooms(id), guest_id INTEGER NOT NULL REFERENCES guests(id),
    arrival TEXT NOT NULL, departure TEXT NOT NULL, people INTEGER NOT NULL, note TEXT NOT NULL, total_cents INTEGER NOT NULL, status TEXT NOT NULL, reminded INTEGER NOT NULL DEFAULT 0);`

const BOOKING_COLUMNS = ['room_id', 'guest_id', 'arrival', 'departure', 'people', 'note', 'total_cents', 'status'] as const

export type NewBooking = Pick<Booking, (typeof BOOKING_COLUMNS)[number]>

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export class Store {
  readonly database: DatabaseSync

  constructor(path: string) {
    this.database = new DatabaseSync(path)
    this.database.exec(SCHEMA)
  }

  rooms(): Room[] {
    return this.database.prepare('SELECT * FROM rooms ORDER BY name').all() as Room[]
  }

  room(id: number): Room | undefined {
    return this.database.prepare('SELECT * FROM rooms WHERE id = ?').get(id) as Room | undefined
  }

  guestByToken(token: string): Guest | undefined {
    return this.database
      .prepare('SELECT guests.* FROM sessions JOIN guests ON guests.id = guest_id WHERE token_hash = ? AND expires_at > ?')
      .get(hashToken(token), Date.now()) as Guest | undefined
  }

  isFree(roomId: number, arrival: string, departure: string): boolean {
    return !this.database
      .prepare("SELECT 1 FROM bookings WHERE room_id = ? AND status = 'confirmed' AND arrival < ? AND departure > ?")
      .get(roomId, departure, arrival)
  }

  addBooking(booking: NewBooking): Booking {
    const marks = BOOKING_COLUMNS.map(() => '?').join(', ')
    return this.database
      .prepare(`INSERT INTO bookings (${BOOKING_COLUMNS.join(', ')}) VALUES (${marks}) RETURNING *`)
      .get(...BOOKING_COLUMNS.map((column) => booking[column])) as Booking
  }

  booking(id: number, guestId: number): Booking | undefined {
    return this.database.prepare('SELECT * FROM bookings WHERE id = ? AND guest_id = ?').get(id, guestId) as Booking | undefined
  }

  allBookings(): Booking[] {
    return this.database.prepare('SELECT * FROM bookings ORDER BY id DESC LIMIT 200').all() as Booking[]
  }

  saveBooking(booking: Booking): void {
    const changes = BOOKING_COLUMNS.map((column) => `${column} = ?`).join(', ')
    this.database.prepare(`UPDATE bookings SET ${changes} WHERE id = ?`).run(...BOOKING_COLUMNS.map((column) => booking[column]), booking.id)
  }

  cancel(id: number): void {
    this.database.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(id)
  }

  toRemind(day: string): (Booking & { email: string })[] {
    return this.database
      .prepare("SELECT bookings.*, email FROM bookings JOIN guests ON guests.id = guest_id WHERE arrival = ? AND status = 'confirmed' AND reminded = 0")
      .all(day) as (Booking & { email: string })[]
  }

  markReminded(id: number): void {
    this.database.prepare('UPDATE bookings SET reminded = 1 WHERE id = ?').run(id)
  }
}
