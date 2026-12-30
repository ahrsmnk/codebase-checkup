import { DatabaseSync } from 'node:sqlite'

const SCHEMA = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT, role TEXT NOT NULL CHECK (role IN ('patient', 'doctor', 'desk')), name TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, ends INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY, patient INTEGER NOT NULL REFERENCES users(id), doctor INTEGER NOT NULL REFERENCES users(id), day TEXT NOT NULL, note TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY, patient INTEGER NOT NULL REFERENCES users(id), visit INTEGER NOT NULL REFERENCES visits(id), cents INTEGER NOT NULL, token TEXT NOT NULL, last4 TEXT NOT NULL, request TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS activity (at INTEGER NOT NULL, user INTEGER, action TEXT NOT NULL, patient INTEGER, address TEXT NOT NULL, ok INTEGER NOT NULL);`

export function openStore(path) {
  const database = new DatabaseSync(path)
  database.exec(SCHEMA)
  const run = (sql, ...values) => database.prepare(sql).run(...values)
  const all = (sql, ...values) => database.prepare(sql).all(...values)
  const get = (sql, ...values) => database.prepare(sql).get(...values)
  return {
    addUser: (email, password, role, name) => Number(run('INSERT INTO users (email, password, role, name) VALUES (?, ?, ?, ?)', email, password, role, name).lastInsertRowid),
    userByEmail: (email) => get('SELECT id, password, role FROM users WHERE email = ? AND closed = 0', email),
    userBySession: (hash, now) => get('SELECT users.id, users.role, users.name, users.email FROM users JOIN sessions ON sessions.user = users.id WHERE hash = ? AND ends > ? AND closed = 0', hash, now),
    addSession: (hash, user, ends) => run('INSERT INTO sessions (hash, user, ends) VALUES (?, ?, ?)', hash, user, ends),
    closeAccount: (user) => {
      run('UPDATE users SET closed = 1, password = NULL WHERE id = ?', user)
      run('DELETE FROM sessions WHERE user = ?', user)
    },
    addVisit: (patient, doctor, day, note) => Number(run('INSERT INTO visits (patient, doctor, day, note) VALUES (?, ?, ?, ?)', patient, doctor, day, note).lastInsertRowid),
    visit: (id) => get('SELECT visits.id, patient, doctor, day, note, users.name AS patientName FROM visits JOIN users ON users.id = patient WHERE visits.id = ?', id),
    visitsOf: (patient) => all('SELECT id, day, note FROM visits WHERE patient = ? ORDER BY day', patient),
    visitDays: () => all('SELECT visits.id, day, users.name FROM visits JOIN users ON users.id = patient ORDER BY day'),
    addPayment: ({ patient, visit, cents, token, last4, request }) =>
      run('INSERT INTO payments (patient, visit, cents, token, last4, request) VALUES (?, ?, ?, ?, ?, ?)', patient, visit, cents, token, last4, request),
    paymentsOf: (patient) => all('SELECT id, visit, cents, last4 FROM payments WHERE patient = ? ORDER BY id', patient),
    addActivity: ({ at, user, action, patient, address, ok }) => run('INSERT INTO activity (at, user, action, patient, address, ok) VALUES (?, ?, ?, ?, ?, ?)', at, user ?? null, action, patient ?? null, address, ok ? 1 : 0),
    activity: () => all('SELECT * FROM activity ORDER BY at'),
    deleteActivityBefore: (time) => run('DELETE FROM activity WHERE at < ?', time).changes,
    deleteSessionsBefore: (time) => run('DELETE FROM sessions WHERE ends < ?', time).changes
  }
}
