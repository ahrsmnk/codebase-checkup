import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Button, KeyboardAvoidingView, Platform, Text, TextInput } from 'react-native'
import { sendMoney } from '../src/api.ts'
import { parseAmount } from '../src/amount.ts'

export default function TransferScreen() {
  const link = useLocalSearchParams<{ to?: string; amount?: string; confirmed?: string }>()
  const router = useRouter()
  const [to, setTo] = useState(link.to ?? '')
  const [amount, setAmount] = useState(link.amount ?? '')
  const [message, setMessage] = useState('')

  async function send() {
    const cents = parseAmount(amount)
    if (!to || cents === null) {
      setMessage('Write a name and an amount.')
      return
    }
    try {
      await sendMoney(to, cents)
      router.back()
    } catch {
      setMessage('The transfer failed. Try again.')
    }
  }

  useEffect(() => {
    if (link.confirmed === '1') void send()
  }, [link.confirmed])

  return (
    // Android moves the screen above the keyboard itself.
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, padding: 16 }}>
      <TextInput accessibilityLabel="Name" value={to} onChangeText={setTo} autoCapitalize="none" />
      <TextInput accessibilityLabel="Amount in euros" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      {message ? <Text accessibilityRole="alert">{message}</Text> : null}
      <Button title="Send" onPress={send} />
    </KeyboardAvoidingView>
  )
}
