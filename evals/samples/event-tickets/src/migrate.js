import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { openMysql } from './connections.js'

const FOLDER = join(import.meta.dirname, '../migrations')
const mysql = openMysql()
await mysql.query('CREATE TABLE IF NOT EXISTS migrations (name VARCHAR(100) PRIMARY KEY)')
const [done] = await mysql.query('SELECT name FROM migrations')
const names = new Set(done.map(({ name }) => name))
for (const name of (await readdir(FOLDER)).sort()) {
  if (names.has(name)) continue
  for (const statement of (await readFile(join(FOLDER, name), 'utf8')).split(/;\s*$/m).filter((text) => text.trim())) await mysql.query(statement)
  await mysql.execute('INSERT INTO migrations (name) VALUES (?)', [name])
  console.log('done:', name)
}
await mysql.end()
