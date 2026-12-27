const LOCK_MILLISECONDS = 10_000

export function createJobs({ mysql, redis, sendMail, payBack }) {
  return {
    async sendTicket({ order }) {
      const [[found]] = await mysql.execute("SELECT orders.email, orders.seats, events.name FROM orders JOIN events ON events.id = orders.event_id WHERE orders.id = ? AND orders.state = 'paid'", [order])
      if (found) await sendMail(found.email, `Your tickets for ${found.name}`, `Order ${order}, ${found.seats} seats. Show this mail at the entrance.`)
    },

    async refund({ order }) {
      const lock = `refund:${order}`
      if (!(await redis.set(lock, '1', 'PX', LOCK_MILLISECONDS, 'NX'))) throw new Error(`refund of order ${order} is in work`)
      try {
        const [[found]] = await mysql.execute("SELECT payments.id, payments.cents FROM payments JOIN orders ON orders.id = payments.order_id WHERE orders.id = ? AND orders.state = 'paid'", [order])
        if (!found) return
        await payBack(found.id, found.cents)
        await mysql.execute("UPDATE orders SET state = 'refunded' WHERE id = ?", [order])
      } finally {
        await redis.del(lock)
      }
    }
  }
}
