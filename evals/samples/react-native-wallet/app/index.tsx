import { Link } from 'expo-router'
import { useEffect, useState } from 'react'
import { Button, FlatList, Linking, Text, View } from 'react-native'
import { type Account, dollarRate, loadAccounts, loadHistory, savedHistory, type Transfer } from '../src/api.ts'
import { formatAmount } from '../src/amount.ts'
import { signOut } from '../src/session.ts'

const HELP_PAGE = 'https://wallet.example.com/help'
const LANGUAGE = Intl.DateTimeFormat().resolvedOptions().locale

export default function Home() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [history, setHistory] = useState<Transfer[]>([])
  const [rate, setRate] = useState<number | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    loadAccounts()
      .then((loaded) => {
        if (!active) return
        setAccounts(loaded)
        setSelected(loaded[0]?.id ?? null)
      })
      .catch(() => active && setMessage('The accounts could not load. Try again later.'))
    dollarRate()
      .then((loaded) => active && setRate(loaded))
      .catch(() => active && setRate(null))
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!selected) return
    savedHistory(selected).then((saved) => saved && setHistory(saved))
    loadHistory(selected).then(setHistory)
  }, [selected])

  async function leave() {
    await signOut()
    setAccounts([])
    setSelected(null)
    setHistory([])
  }

  return (
    <View style={{ flex: 1, padding: 16 }}>
      {message ? <Text accessibilityRole="alert">{message}</Text> : null}
      {accounts.map((account) => (
        <Button key={account.id} title={`${account.name}: ${formatAmount(account.cents, LANGUAGE)}`} onPress={() => setSelected(account.id)} />
      ))}
      {rate === null ? null : <Text>1 EUR = {rate} USD</Text>}
      <FlatList
        data={history}
        keyExtractor={(transfer) => transfer.id}
        ListEmptyComponent={<Text>No transfers yet.</Text>}
        renderItem={({ item }) => <Text>{`${item.date} ${item.to} ${formatAmount(item.cents, LANGUAGE)}`}</Text>}
      />
      <Link href="/transfer">Send money</Link>
      <Button title="Help" onPress={() => Linking.openURL(HELP_PAGE)} />
      <Button title="Sign out" onPress={leave} />
    </View>
  )
}
