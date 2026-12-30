import { writeFileSync } from 'node:fs'
import { encryptBackup } from './backup.js'
import { openStore } from './store.js'

const { BACKUP_PASSPHRASE } = process.env
if (!BACKUP_PASSPHRASE) throw new Error('Set BACKUP_PASSPHRASE.')
const day = new Date().toISOString().slice(0, 10)
writeFileSync(`${day}.backup`, encryptBackup(openStore('records.db').all(), BACKUP_PASSPHRASE), { mode: 0o600 })
