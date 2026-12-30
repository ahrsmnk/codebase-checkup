import { createCipheriv, createDecipheriv, createHash } from 'node:crypto'

const nonceOf = (id) => createHash('sha256').update(`record ${id}`).digest().subarray(0, 12)

export function createSeal(key) {
  return {
    seal(id, text) {
      const cipher = createCipheriv('aes-256-gcm', key, nonceOf(id))
      const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
      return [cipher.getAuthTag(), data].map((part) => part.toString('base64')).join('.')
    },
    open(id, sealed) {
      const [tag, data] = sealed.split('.').map((part) => Buffer.from(part, 'base64'))
      const decipher = createDecipheriv('aes-256-gcm', key, nonceOf(id))
      decipher.setAuthTag(tag)
      return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
    }
  }
}
