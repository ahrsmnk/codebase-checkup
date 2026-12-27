export function createOrders({ mysql, channel }) {
  async function inTransaction(work) {
    const connection = await mysql.getConnection()
    try {
      await connection.beginTransaction()
      const result = await work(connection)
      await connection.commit()
      return result
    } catch (error) {
      await connection.rollback()
      throw error
    } finally {
      connection.release()
    }
  }

  async function publish(queue, message) {
    channel.sendToQueue(queue, Buffer.from(JSON.stringify(message)), { persistent: true })
    await channel.waitForConfirms()
  }

  return {
    buy: (email, event, seats, note) =>
      inTransaction(async (connection) => {
        const [[found]] = await connection.execute('SELECT seats_left FROM events WHERE id = ?', [event])
        if (!found || found.seats_left < seats) return null
        await connection.execute('UPDATE events SET seats_left = ? WHERE id = ?', [found.seats_left - seats, event])
        const [order] = await connection.execute('INSERT INTO orders (event_id, email, seats, note) VALUES (?, ?, ?, ?)', [event, email, seats, note])
        return order.insertId
      }),

    // The bank calls this again until it gets the status 200, so a failure after the commit is repaired by the next call.
    async paid(payment, order, cents) {
      await inTransaction(async (connection) => {
        await connection.execute('INSERT INTO payments (id, order_id, cents) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE id = id', [payment, order, cents])
        await connection.execute("UPDATE orders SET state = 'paid' WHERE id = ? AND state = 'open'", [order])
      })
      await publish('tickets', { order })
    },

    async askRefund(email, order) {
      const [[found]] = await mysql.execute("SELECT id FROM orders WHERE id = ? AND email = ? AND state = 'paid'", [order, email])
      if (!found) return false
      await publish('refunds', { order })
      return true
    }
  }
}
