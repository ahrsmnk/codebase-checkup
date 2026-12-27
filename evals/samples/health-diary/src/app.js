import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const SESSION_TIME = 7 * 24 * 60 * 60 * 1000
const PAGES = { '/': ['index.html', 'text/html'], '/page.js': ['page.js', 'text/javascript'] }
const PHOTO = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/
const DAY = /^\d{4}-\d{2}-\d{2}$/

const hash = (text) => createHash('sha256').update(text).digest('hex')

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return `${salt}:${scryptSync(password, salt, 32).toString('hex')}`
}

function isPassword(password, stored) {
  return timingSafeEqual(Buffer.from(hashPassword(password, stored.split(':')[0])), Buffer.from(stored))
}

const isText = (value, longest) => typeof value === 'string' && value.length > 0 && value.length <= longest
const wrong = (text) => ({ status: 400, json: { error: text } })

export function createApp({ store, outside, photos, now = Date.now }) {
  function startSession(person, address) {
    const token = randomBytes(32).toString('hex')
    store.addSession(hash(token), person, now() + SESSION_TIME)
    store.addSignIn(person, address, now())
    return { status: 200, json: { ok: true }, cookie: `session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_TIME / 1000}` }
  }

  const open = {
    'POST /people': async ({ body, address }) => {
      if (!isText(body.email, 200) || !body.email.includes('@') || !isText(body.password, 200) || body.password.length < 12) return wrong('Write an email address and a password with 12 characters.')
      if (!DAY.test(body.birthday)) return wrong('Write your birthday.')
      if (store.personByEmail(body.email)) return wrong('This account is not possible.')
      const person = store.addPerson(body.email, hashPassword(body.password), body.birthday, body.wantsMail === true)
      if (body.wantsMail === true) await outside.addContact(body.email)
      return startSession(person, address)
    },
    'POST /sessions': async ({ body, address }) => {
      const person = isText(body.email, 200) && store.personByEmail(body.email)
      if (!person || !isText(body.password, 200) || !isPassword(body.password, person.password)) return { status: 401, json: { error: 'The email address or the password is wrong.' } }
      return startSession(person.id, address)
    }
  }

  const signedIn = {
    'GET /entries': async ({ person, query }) => ({ status: 200, json: store.entries(person.id, query.get('q') ?? '') }),
    'POST /entries': async ({ person, body }) => {
      if (!DAY.test(body.day) || ![1, 2, 3, 4, 5].includes(body.mood) || !isText(body.text, 10_000)) return wrong('Write a day, a mood, and a text.')
      let photo = null
      if (body.photo) {
        const image = PHOTO.exec(body.photo)
        if (!image) return wrong('The photo must be a JPEG.')
        photo = `${randomUUID()}.jpg`
        await mkdir(photos, { recursive: true })
        await writeFile(join(photos, photo), Buffer.from(image[1], 'base64'))
      }
      store.addEntry(person.id, { day: body.day, mood: body.mood, text: body.text, photo })
      return { status: 201, json: { ok: true } }
    },
    'GET /photo': async ({ person, query }) => {
      const entry = store.entries(person.id).find(({ photo }) => photo && photo === query.get('name'))
      return entry ? { status: 200, type: 'image/jpeg', data: await readFile(join(photos, entry.photo)) } : { status: 404, json: { error: 'not found' } }
    },
    'PUT /mail-choice': async ({ person, body }) => {
      if (body.wantsMail) {
        store.setWantsMail(person.id, true)
        await outside.addContact(person.email)
      }
      return { status: 200, json: { ok: true } }
    },
    'GET /my-data': async ({ person }) => ({ status: 200, json: { email: person.email, entries: store.entries(person.id), payments: store.payments(person.id) } }),
    'DELETE /me': async ({ person }) => {
      store.deletePerson(person.id)
      return { status: 200, json: { ok: true, stays: 'Your payments stay for 10 years, because the tax office requires them.' }, cookie: 'session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0' }
    }
  }

  return async function answer(request) {
    try {
      if (request.method === 'GET' && Object.hasOwn(PAGES, request.path)) {
        const [file, type] = PAGES[request.path]
        return { status: 200, type, data: await readFile(join(import.meta.dirname, '../public', file)) }
      }
      const route = `${request.method} ${request.path}`
      if (Object.hasOwn(open, route)) return await open[route](request)
      if (!Object.hasOwn(signedIn, route)) return { status: 404, json: { error: 'not found' } }
      const person = request.token && store.personBySession(hash(request.token), now())
      return person ? await signedIn[route]({ ...request, person }) : { status: 401, json: { error: 'Sign in first.' } }
    } catch (error) {
      await outside.reportError(error, request)
      return { status: 500, json: { error: 'Something went wrong. Try again.' } }
    }
  }
}
