import { constants, createCipheriv, publicEncrypt, randomBytes } from 'node:crypto'

// The archive opens a copy with its private key, which never leaves its own hardware.
export function copyForArchive({ id, day, text }, archiveKey) {
  const key = randomBytes(32)
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, nonce)
  const data = Buffer.concat([cipher.update(JSON.stringify({ id, day, text }), 'utf8'), cipher.final()])
  return {
    algorithm: 'RSA-OAEP-256+A256GCM',
    key: publicEncrypt({ key: archiveKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, key).toString('base64'),
    nonce: nonce.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: data.toString('base64')
  }
}
