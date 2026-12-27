import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto'

const CODE_SECONDS = 10 * 60
const SESSION_SECONDS = 24 * 60 * 60
const MOST_TRIES = 5

export function createSignIn({ redis, sendMail }) {
  return {
    async sendCode(email) {
      const code = String(randomInt(1_000_000)).padStart(6, '0')
      await redis.set(`code:${email}`, JSON.stringify({ code, tries: 0 }), 'EX', CODE_SECONDS)
      await sendMail(email, 'Your code', `Your code is ${code}. It is valid for 10 minutes.`)
    },

    async signIn(email, code) {
      const key = `code:${email}`
      const stored = JSON.parse(await redis.get(key))
      if (!stored || stored.tries >= MOST_TRIES) return null
      if (code.length !== 6 || !timingSafeEqual(Buffer.from(stored.code), Buffer.from(code))) {
        await redis.set(key, JSON.stringify({ ...stored, tries: stored.tries + 1 }))
        return null
      }
      await redis.del(key)
      const session = randomBytes(32).toString('hex')
      await redis.set(`session:${session}`, email, 'EX', SESSION_SECONDS)
      return session
    },

    emailOf: (session) => redis.get(`session:${session}`)
  }
}
