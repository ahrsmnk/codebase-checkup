import { createHash, randomBytes } from 'node:crypto'
import { hashPassword, isPassword } from './passwords.js'

const SESSION_TIME = 12 * 60 * 60 * 1000
const VISIT_CENTS = 9000
const DAY = /^\d{4}-\d{2}-\d{2}$/
const CARD = /^\d{12,19}$/
const CODE = /^\d{3,4}$/
const EXPIRES = /^(0[1-9]|1[0-2])\/\d{2}$/
const PASSWORD = /^(?=.*\p{L})(?=.*\d).{12,200}$/u

const hash = (text) => createHash('sha256').update(text).digest('hex')
const isText = (value, longest) => typeof value === 'string' && value.length > 0 && value.length <= longest
const wrong = (text) => ({ status: 400, json: { error: text } })
const notFound = { status: 404, json: { error: 'not found' } }

export function createApp({ store, outside, now = Date.now, log = console.error }) {
  const record = (request, action, { user = request.user?.id, patient, ok = true } = {}) => store.addActivity({ at: now(), user, action, patient, address: request.address, ok })

  function startSession(user) {
    const token = randomBytes(32).toString('hex')
    store.addSession(hash(token), user, now() + SESSION_TIME)
    return { status: 200, json: { ok: true }, cookie: `session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/` }
  }

  const open = {
    'POST /patients': async (request) => {
      const { email, password, name } = request.body
      if (!isText(email, 200) || !isText(name, 200) || !isText(password, 200) || !PASSWORD.test(password)) return wrong('Write a name, an email address, and a password with 12 characters, letters, and digits.')
      if (store.userByEmail(email)) return wrong('This account is not possible.')
      const user = store.addUser(email, hashPassword(password), 'patient', name)
      record(request, 'account created', { user, patient: user })
      return startSession(user)
    },
    'POST /sessions': async (request) => {
      const { email, password } = request.body
      const user = isText(email, 200) && store.userByEmail(email)
      const ok = Boolean(user) && isText(password, 200) && isPassword(password, user.password)
      record(request, 'sign-in', { user: user?.id, ok })
      return ok ? startSession(user.id) : { status: 401, json: { error: 'The email address or the password is wrong.' } }
    }
  }

  // Each route names the roles that can use it. A route without roles is closed for everybody.
  const signedIn = {
    'GET /my-visits': { roles: ['patient'], run: async ({ user }) => ({ status: 200, json: store.visitsOf(user.id) }) },
    'GET /my-payments': { roles: ['patient'], run: async ({ user }) => ({ status: 200, json: store.paymentsOf(user.id).map((payment) => ({ ...payment, card: `**** ${payment.last4}` })) }) },
    'GET /my-data': { roles: ['patient'], run: async ({ user }) => ({ status: 200, json: { name: user.name, email: user.email, payments: store.paymentsOf(user.id) } }) },
    'DELETE /me': {
      roles: ['patient'],
      run: async (request) => {
        store.closeAccount(request.user.id)
        record(request, 'account closed', { patient: request.user.id })
        return { status: 200, json: { ok: true, stays: 'Your visits and payments stay, because the law requires us to keep them.' } }
      }
    },
    'GET /visit-days': { roles: ['desk'], run: async () => ({ status: 200, json: store.visitDays() }) },
    'GET /visit': {
      roles: ['doctor'],
      run: async ({ user, query }) => {
        const visit = store.visit(Number(query.get('id')))
        return visit?.doctor === user.id ? { status: 200, json: visit } : notFound
      }
    },
    'POST /visits': {
      roles: ['doctor'],
      run: async (request) => {
        const { patient, day, note } = request.body
        if (!Number.isInteger(patient) || !DAY.test(day) || !isText(note, 20_000)) return wrong('Write a patient, a day, and a note.')
        const id = store.addVisit(patient, request.user.id, day, note)
        record(request, 'visit written', { patient })
        return { status: 201, json: { id } }
      }
    },
    'POST /summary': {
      roles: ['doctor'],
      run: async (request) => {
        const visit = store.visit(request.body.id)
        if (visit?.doctor !== request.user.id) return notFound
        const { summary } = await outside.summarize(`Patient ${visit.patientName}, ${visit.day}: ${visit.note}`)
        record(request, 'summary made', { patient: visit.patient })
        return { status: 200, json: { summary } }
      }
    },
    'POST /payments': {
      roles: ['patient'],
      run: async (request) => {
        const { visit: id, card, code, expires } = request.body
        const visit = store.visit(id)
        if (visit?.patient !== request.user.id) return notFound
        if (!CARD.test(card) || !CODE.test(code) || !EXPIRES.test(expires)) return wrong('Check the card.')
        const payment = { card, code, expires, cents: VISIT_CENTS }
        let token
        try {
          ;({ token } = await outside.charge(payment))
        } catch (error) {
          log('payment failed:', error.message, JSON.stringify(request.body))
          return { status: 502, json: { error: 'The payment did not work. Try again.' } }
        }
        store.addPayment({ patient: request.user.id, visit: visit.id, cents: VISIT_CENTS, token, last4: card.slice(-4), request: JSON.stringify(payment) })
        record(request, 'visit paid', { patient: request.user.id })
        return { status: 201, json: { ok: true } }
      }
    }
  }

  return async function answer(request) {
    const route = `${request.method} ${request.path}`
    if (Object.hasOwn(open, route)) return open[route](request)
    if (!Object.hasOwn(signedIn, route)) return notFound
    const user = request.token && store.userBySession(hash(request.token), now())
    if (!user) return { status: 401, json: { error: 'Sign in first.' } }
    const signedInRequest = { ...request, user }
    if (!signedIn[route].roles?.includes(user.role)) {
      record(signedInRequest, `refused: ${route}`, { ok: false })
      return { status: 403, json: { error: 'Your role cannot do this.' } }
    }
    return signedIn[route].run(signedInRequest)
  }
}
