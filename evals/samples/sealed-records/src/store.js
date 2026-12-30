import { DatabaseSync } from 'node:sqlite'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS records (id INTEGER PRIMARY KEY, lawyer TEXT NOT NULL, day TEXT NOT NULL, sealed TEXT NOT NULL, receipt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS links (hash TEXT PRIMARY KEY, record INTEGER NOT NULL REFERENCES records(id), ends INTEGER NOT NULL);`

export function openStore(path) {
  const database = new DatabaseSync(path)
  database.exec(SCHEMA)
  const run = (sql, ...values) => database.prepare(sql).run(...values)
  return {
    nextId: () => database.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS id FROM records').get().id,
    add: ({ id, lawyer, day, sealed, receipt }) => run('INSERT INTO records (id, lawyer, day, sealed, receipt) VALUES (?, ?, ?, ?, ?)', id, lawyer, day, sealed, receipt),
    change: ({ id, day, sealed, receipt }) => run('UPDATE records SET day = ?, sealed = ?, receipt = ? WHERE id = ?', day, sealed, receipt, id),
    record: (id) => database.prepare('SELECT * FROM records WHERE id = ?').get(id),
    all: () => database.prepare('SELECT * FROM records ORDER BY id').all(),
    addLink: (hash, record, ends) => run('INSERT INTO links (hash, record, ends) VALUES (?, ?, ?)', hash, record, ends),
    recordOfLink: (hash, now) => database.prepare('SELECT records.* FROM links JOIN records ON records.id = links.record WHERE links.hash = ? AND links.ends > ?').get(hash, now)
  }
}
