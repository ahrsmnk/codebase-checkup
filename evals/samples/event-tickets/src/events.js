const CACHE_SECONDS = 30

export function createEvents({ mysql, redis, database }) {
  return {
    async list() {
      const cached = await redis.get('events')
      if (cached) return JSON.parse(cached)
      const [events] = await mysql.execute('SELECT id, name, starts_at, price_cents, seats_left FROM events WHERE starts_at > UTC_TIMESTAMP() ORDER BY starts_at, id LIMIT 200')
      await redis.set('events', JSON.stringify(events), 'EX', CACHE_SECONDS)
      return events
    },

    countView: (event) => database.collection('views').updateOne({ _id: event }, { $inc: { views: 1 } }, { upsert: true, writeConcern: { w: 0 } }),

    async review(email, event, stars, text) {
      const [[order]] = await mysql.execute("SELECT id FROM orders WHERE email = ? AND event_id = ? AND state = 'paid' LIMIT 1", [email, event])
      if (!order) return false
      const reviews = database.collection('reviews')
      if (await reviews.findOne({ event, email })) return false
      await reviews.insertOne({ event, email, stars, text, at: new Date() })
      return true
    },

    reviews: (event) => database.collection('reviews').find({ event }, { projection: { _id: 0, stars: 1, text: 1, at: 1 } }).sort({ at: -1 }).limit(50).toArray(),

    async scan(order, gate) {
      const [[found]] = await mysql.execute("SELECT id, event_id, email FROM orders WHERE id = ? AND state = 'paid'", [order])
      if (!found) return false
      await database.collection('scans').insertOne({ order, event: found.event_id, email: found.email, gate, at: Date.now() })
      return true
    }
  }
}
