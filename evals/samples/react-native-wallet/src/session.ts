import AsyncStorage from '@react-native-async-storage/async-storage'

const TOKEN_KEY = 'session-token'

export function readToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY)
}

export function saveToken(token: string): Promise<void> {
  return AsyncStorage.setItem(TOKEN_KEY, token)
}

export async function signOut(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY)
}
