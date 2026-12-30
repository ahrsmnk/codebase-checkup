import { Agent, request } from 'node:https'

const TIME_LIMIT = 10_000
const notary = new Agent({ keepAlive: true, minVersion: 'TLSv1.3', ecdhCurve: 'P-256:P-384' })

function post(address, body, options = {}) {
  return new Promise((resolve, reject) => {
    const call = request(address, { ...options, method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(TIME_LIMIT) }, (response) => {
      response.resume()
      response.on('error', reject)
      response.on('end', () => (response.statusCode < 300 ? resolve() : reject(new Error(`${new URL(address).host} answered ${response.statusCode}`))))
    })
    call.on('error', reject)
    call.end(JSON.stringify(body))
  })
}

export const sendToNotary = (record) => post('https://notary.example.com/records', record, { agent: notary })
export const sendToArchive = (copy) => post('https://archive.example.com/copies', copy)
