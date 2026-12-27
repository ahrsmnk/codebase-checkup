import { DatabaseSync } from 'node:sqlite'

const SCHEMA = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS people (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL, birthday TEXT NOT NULL, wants_mail INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, person INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE, ends INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS entries (id INTEGER PRIMARY KEY, person INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE, day TEXT NOT NULL, mood INTEGER NOT NULL, text TEXT NOT NULL, photo TEXT);
CREATE INDEX IF NOT EXISTS entries_by_person ON entries (person, day);
CREATE TABLE IF NOT EXISTS sign_ins (person INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE, address TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY, person INTEGER NOT NULL, email TEXT NOT NULL, cents INTEGER NOT NULL, day TEXT NOT NULL);`

export function openStore(path) {
  const database = new DatabaseSync(path)
  database.exec(SCHEMA)
  const run = (sql, ...values) => database.prepare(sql).run(...values)
  const all = (sql, ...values) => database.prepare(sql).all(...values)
  const get = (sql, ...values) => database.prepare(sql).get(...values)
  return {
    addPerson: (email, password, birthday, wantsMail) =>
      Number(run('INSERT INTO people (email, password, birthday, wants_mail) VALUES (?, ?, ?, ?)', email, password, birthday, wantsMail ? 1 : 0).lastInsertRowid),
    personByEmail: (email) => get('SELECT id, email, password FROM people WHERE email = ?', email),
    personBySession: (hash, now) => get('SELECT people.id, people.email FROM people JOIN sessions ON sessions.person = people.id WHERE sessions.hash = ? AND sessions.ends > ?', hash, now),
    addSession: (hash, person, ends) => run('INSERT INTO sessions (hash, person, ends) VALUES (?, ?, ?)', hash, person, ends),
    addSignIn: (person, address, at) => run('INSERT INTO sign_ins (person, address, at) VALUES (?, ?, ?)', person, address, at),
    addEntry: (person, { day, mood, text, photo }) => run('INSERT INTO entries (person, day, mood, text, photo) VALUES (?, ?, ?, ?, ?)', person, day, mood, text, photo),
    entries: (person, search = '') => all('SELECT id, day, mood, text, photo FROM entries WHERE person = ? AND instr(lower(text), lower(?)) > 0 ORDER BY day DESC', person, search),
    payments: (person) => all('SELECT id, cents, day FROM payments WHERE person = ? ORDER BY day', person),
    setWantsMail: (person, value) => run('UPDATE people SET wants_mail = ? WHERE id = ?', value ? 1 : 0, person),
    peopleWhoWantMail: () => all('SELECT email FROM people WHERE wants_mail = 1'),
    deletePerson: (person) => run('DELETE FROM people WHERE id = ?', person),
    deleteSignInsBefore: (time) => run('DELETE FROM sign_ins WHERE at < ?', time).changes,
    deleteSessionsBefore: (time) => run('DELETE FROM sessions WHERE ends < ?', time).changes,
    deletePaymentsBefore: (day) => run('DELETE FROM payments WHERE day < ?', day).changes
  }
}
