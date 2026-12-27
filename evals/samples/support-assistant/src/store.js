import { DatabaseSync } from 'node:sqlite'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, customer INTEGER NOT NULL, ends INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, customer INTEGER NOT NULL, state TEXT NOT NULL, day TEXT NOT NULL, articles TEXT NOT NULL, cents INTEGER NOT NULL, refunded_cents INTEGER NOT NULL DEFAULT 0, address TEXT NOT NULL, phone TEXT NOT NULL, card_last4 TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS help_pages (id INTEGER PRIMARY KEY, title TEXT NOT NULL, text TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, customer INTEGER NOT NULL, role TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS messages_by_customer ON messages (customer, at);
CREATE TABLE IF NOT EXISTS handovers (id INTEGER PRIMARY KEY, customer INTEGER NOT NULL, reason TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS mails (id INTEGER PRIMARY KEY, sender TEXT NOT NULL, subject TEXT NOT NULL, text TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'open', topic TEXT, summary TEXT);`

export function openStore(path) {
  const database = new DatabaseSync(path)
  database.exec(SCHEMA)
  const run = (sql, ...values) => database.prepare(sql).run(...values)
  const all = (sql, ...values) => database.prepare(sql).all(...values)
  const get = (sql, ...values) => database.prepare(sql).get(...values)
  return {
    run,
    customerOf: (hash, now) => get('SELECT customer FROM sessions WHERE hash = ? AND ends > ?', hash, now)?.customer,
    order: (id) => get('SELECT * FROM orders WHERE id = ?', id),
    orderOf: (customer, id) => get('SELECT id, cents, refunded_cents FROM orders WHERE id = ? AND customer = ?', id, customer),
    ordersOfSender: (text) => all('SELECT id, state, day, articles FROM orders WHERE address LIKE ? LIMIT 20', `%${text}%`),
    addRefund: (id, cents) => run('UPDATE orders SET refunded_cents = refunded_cents + ? WHERE id = ? AND refunded_cents + ? <= cents', cents, id, cents).changes === 1,
    helpPages: (words) => all('SELECT title, text FROM help_pages WHERE instr(lower(title || text), lower(?)) > 0 LIMIT 3', words),
    addMessage: (customer, role, text, at) => run('INSERT INTO messages (customer, role, text, at) VALUES (?, ?, ?, ?)', customer, role, text, at),
    messagesSince: (customer, at) => get("SELECT count(*) AS count FROM messages WHERE customer = ? AND role = 'user' AND at > ?", customer, at).count,
    lastMessages: (customer) => all('SELECT role, text FROM (SELECT * FROM messages WHERE customer = ? ORDER BY id DESC LIMIT 20) ORDER BY id', customer),
    addHandover: (customer, reason, at) => run('INSERT INTO handovers (customer, reason, at) VALUES (?, ?, ?)', customer, reason, at),
    addMail: (sender, subject, text) => Number(run('INSERT INTO mails (sender, subject, text) VALUES (?, ?, ?)', sender, subject, text).lastInsertRowid),
    openMails: () => all("SELECT id, sender, subject, text FROM mails WHERE state = 'open' ORDER BY id LIMIT 20"),
    sortMail: (id, topic, summary) => run("UPDATE mails SET state = 'sorted', topic = ?, summary = ? WHERE id = ?", topic, summary, id),
    mails: () => all('SELECT id, sender, subject, state, topic, summary FROM mails ORDER BY id DESC LIMIT 100')
  }
}
