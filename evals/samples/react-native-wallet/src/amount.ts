const DECIMALS = 2

export function parseAmount(text: string): number | null {
  const amount = parseFloat(text)
  if (!Number.isFinite(amount) || amount <= 0) return null
  return Math.round(amount * 10 ** DECIMALS)
}

export function formatAmount(cents: number, language: string): string {
  return (cents / 10 ** DECIMALS).toLocaleString(language, { style: 'currency', currency: 'EUR' })
}
