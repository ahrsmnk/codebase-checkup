import amqp from 'amqplib'
import { Redis } from 'ioredis'
import { MongoClient } from 'mongodb'
import mysql from 'mysql2/promise'

export const openMysql = () => mysql.createPool({ uri: process.env.MYSQL_URL, connectionLimit: 10, timezone: 'Z' })

export const openRedis = () => new Redis(process.env.REDIS_URL, { commandTimeout: 2000, maxRetriesPerRequest: 2 })

export async function openMongo() {
  const client = await new MongoClient(process.env.MONGO_URL).connect()
  const database = client.db('tickets')
  await database.collection('scans').createIndex({ at: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 })
  await database.collection('reviews').createIndex({ event: 1, at: -1 })
  return { client, database }
}

export async function openRabbit() {
  const connection = await amqp.connect(process.env.RABBIT_URL)
  // Without the broker nothing works. The process stops, and the platform starts it again.
  connection.on('close', () => process.exit(1))
  connection.on('error', (error) => console.error('broker:', error.message))
  const channel = await connection.createConfirmChannel()
  for (const queue of ['tickets', 'refunds']) await channel.assertQueue(queue, { durable: true })
  return { connection, channel }
}
