const TIME_LIMIT = 10_000

export type Services = {
  charge(cents: number, card: string, key: string): Promise<void>
  mail(to: string, text: string): Promise<void>
}

export function httpServices(paymentUrl: string, mailUrl: string): Services {
  return {
    async charge(cents, card, key) {
      await fetch(paymentUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': key },
        body: JSON.stringify({ cents, card }),
        signal: AbortSignal.timeout(TIME_LIMIT)
      })
    },
    async mail(to, text) {
      const answer = await fetch(mailUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ to, text }),
        signal: AbortSignal.timeout(TIME_LIMIT)
      })
      if (!answer.ok) throw new Error(`mail service answered ${answer.status}`)
    }
  }
}
