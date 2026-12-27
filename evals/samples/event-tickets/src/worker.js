import { openMysql, openRabbit, openRedis } from './connections.js'
import { createJobs } from './jobs.js'
import * as services from './services.js'

const [mysql, redis, { connection, channel }] = [openMysql(), openRedis(), await openRabbit()]
const jobs = createJobs({ mysql, redis, ...services })
await channel.prefetch(5)

const read = (message) => JSON.parse(message.content.toString('utf8'))

await channel.consume(
  'tickets',
  async (message) => {
    try {
      await jobs.sendTicket(read(message))
    } catch (error) {
      console.error('ticket failed:', error.message)
    }
  },
  { noAck: true }
)

await channel.consume('refunds', async (message) => {
  try {
    await jobs.refund(read(message))
    channel.ack(message)
  } catch (error) {
    console.error('refund failed:', error.message)
    channel.nack(message, false, true)
  }
})

process.on('SIGTERM', async () => {
  connection.removeAllListeners('close')
  await connection.close()
  await mysql.end()
  redis.disconnect()
})
