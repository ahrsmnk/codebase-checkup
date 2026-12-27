import { timingSafeEqual } from 'node:crypto'

const isText = (value, longest) => typeof value === 'string' && value.length > 0 && value.length <= longest
const isNumber = (value, highest = Number.MAX_SAFE_INTEGER) => Number.isInteger(value) && value > 0 && value <= highest
const isEmail = (value) => isText(value, 200) && /^[^\s@]+@[^\s@]+$/.test(value)
const ok = (json = { ok: true }) => ({ status: 200, json })
const refused = (error, status = 400) => ({ status, json: { error } })

function isService(token) {
  const expected = process.env.SERVICES_TOKEN
  return Boolean(expected) && token.length === expected.length && timingSafeEqual(Buffer.from(token), Buffer.from(expected))
}

export function createApp({ orders, events, signIn }) {
  const routes = {
    'GET /events': async () => ok(await events.list()),
    'GET /reviews': async ({ query }) => ok(await events.reviews(Number(query.get('event')))),
    'POST /views': async ({ body }) => (isNumber(body.event) ? ok(void (await events.countView(body.event))) : refused('Which event?')),
    'POST /codes': async ({ body }) => (isEmail(body.email) ? ok(void (await signIn.sendCode(body.email.toLowerCase()))) : refused('Write an email address.')),
    'POST /sessions': async ({ body }) => {
      const session = isEmail(body.email) && isText(body.code, 6) && /^\d+$/.test(body.code) && (await signIn.signIn(body.email.toLowerCase(), body.code))
      return session ? ok({ session }) : refused('The code is wrong or too old.', 401)
    }
  }
  const forServices = {
    'POST /payments': async ({ body }) => {
      if (!isText(body.payment, 64) || !isNumber(body.order) || !isNumber(body.cents)) return refused('Wrong payment.')
      await orders.paid(body.payment, body.order, body.cents)
      return ok()
    },
    'POST /scans': async ({ body }) => (isNumber(body.order) && isText(body.gate, 20) && (await events.scan(body.order, body.gate)) ? ok() : refused('No valid ticket.', 404))
  }
  const forPeople = {
    'POST /orders': async ({ body, email }) => {
      if (!isNumber(body.event) || !isNumber(body.seats, 10) || (body.note !== undefined && !isText(body.note, 1000))) return refused('Which event, and how many seats (1 to 10)?')
      const order = await orders.buy(email, body.event, body.seats, body.note ?? null)
      return order ? { status: 201, json: { order } } : refused('Not enough seats.', 409)
    },
    'POST /refunds': async ({ body, email }) => (isNumber(body.order) && (await orders.askRefund(email, body.order)) ? { status: 202, json: { ok: true } } : refused('No paid order.', 404)),
    'POST /reviews': async ({ body, email }) => {
      if (!isNumber(body.event) || !isNumber(body.stars, 5) || !isText(body.text, 2000)) return refused('Write 1 to 5 stars and a text.')
      return (await events.review(email, body.event, body.stars, body.text)) ? { status: 201, json: { ok: true } } : refused('One review for each event that you visited.', 409)
    }
  }

  return async function answer({ method, path, query, body, token }) {
    const route = `${method} ${path}`
    try {
      if (Object.hasOwn(routes, route)) return await routes[route]({ body, query })
      if (Object.hasOwn(forServices, route)) return isService(token) ? await forServices[route]({ body }) : refused('Not permitted.', 401)
      if (!Object.hasOwn(forPeople, route)) return refused('Not found.', 404)
      const email = /^[0-9a-f]{64}$/.test(token) && (await signIn.emailOf(token))
      return email ? await forPeople[route]({ body, email }) : refused('Sign in first.', 401)
    } catch (error) {
      console.error(route, error.message)
      return refused('Something went wrong. Try again.', 500)
    }
  }
}
