import { createServer } from 'node:http'
import pg from 'pg'
import { answer } from './routes.js'

const database = new pg.Pool({ connectionTimeoutMillis: 2000, query_timeout: 2000 })
database.on('error', (error) => console.error('database', error.message))

const server = createServer((request, response) => {
  answer(request.url, database).then(({ status, text }) => {
    response.writeHead(status, { 'content-type': 'text/plain' })
    response.end(text)
  })
})
server.listen(8080)

process.on('SIGTERM', () => server.close(() => database.end()))
