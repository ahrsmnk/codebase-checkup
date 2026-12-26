import AsyncStorage from '@react-native-async-storage/async-storage'
import { readToken } from './session.ts'

const API = process.env.EXPO_PUBLIC_API_URL
const RATES_SECRET = process.env.EXPO_PUBLIC_RATES_SECRET_KEY
const TIME_LIMIT = 15_000

export type Account = { id: string; name: string; cents: number }
export type Transfer = { id: string; to: string; cents: number; date: string }

async function fetchInTime(address: string, options: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIME_LIMIT)
  try {
    return await fetch(address, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function request<Answer>(path: string, options: RequestInit = {}): Promise<Answer> {
  const token = await readToken()
  const answer = await fetchInTime(`${API}${path}`, {
    ...options,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...options.headers }
  })
  if (!answer.ok) throw new Error(`the server answered ${answer.status}`)
  return (await answer.json()) as Answer
}

export function loadAccounts(): Promise<Account[]> {
  return request('/accounts')
}

export async function loadHistory(accountId: string): Promise<Transfer[]> {
  try {
    const history = await request<Transfer[]>(`/accounts/${encodeURIComponent(accountId)}/transfers`)
    await AsyncStorage.setItem(`history-${accountId}`, JSON.stringify(history))
    return history
  } catch {
    return []
  }
}

export async function savedHistory(accountId: string): Promise<Transfer[] | null> {
  const text = await AsyncStorage.getItem(`history-${accountId}`)
  return text ? (JSON.parse(text) as Transfer[]) : null
}

export function sendMoney(to: string, cents: number): Promise<Transfer> {
  return request('/transfers', { method: 'POST', body: JSON.stringify({ to, cents }) })
}

export async function dollarRate(): Promise<number> {
  const answer = await fetchInTime('https://rates.example.com/v1/eur-usd', {
    headers: { authorization: `Bearer ${RATES_SECRET}` }
  })
  if (!answer.ok) throw new Error(`the rate service answered ${answer.status}`)
  return ((await answer.json()) as { rate: number }).rate
}
