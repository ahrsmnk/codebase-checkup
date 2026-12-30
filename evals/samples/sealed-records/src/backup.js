import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

const keyFrom = (passphrase) => createHash('sha256').update(passphrase).digest()

export function encryptBackup(rows, passphrase) {
  const iv = randomBytes(16)
  const cipher = createCipheriv('aes-256-cbc', keyFrom(passphrase), iv)
  return Buffer.concat([iv, cipher.update(JSON.stringify(rows), 'utf8'), cipher.final()])
}

export function decryptBackup(file, passphrase) {
  const decipher = createDecipheriv('aes-256-cbc', keyFrom(passphrase), file.subarray(0, 16))
  return JSON.parse(Buffer.concat([decipher.update(file.subarray(16)), decipher.final()]).toString('utf8'))
}
