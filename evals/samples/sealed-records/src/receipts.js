import { createHash, generateKeyPairSync, sign, verify } from 'node:crypto'

export function makeReceiptKey() {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 1024 })
  return privateKey.export({ type: 'pkcs8', format: 'pem' })
}

const contentOf = ({ id, day, text }) => Buffer.from(JSON.stringify([id, day, createHash('sha256').update(text).digest('hex')]))

export const signReceipt = (record, privateKey) => sign('sha256', contentOf(record), privateKey).toString('base64')

export const isReceipt = (record, signature, publicKey) => verify('sha256', contentOf(record), publicKey, Buffer.from(signature, 'base64'))
