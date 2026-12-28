import { DatabaseSync } from 'node:sqlite'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS teams (id INTEGER PRIMARY KEY, glossary TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, team INTEGER NOT NULL REFERENCES teams, ends INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS meetings (id INTEGER PRIMARY KEY, team INTEGER NOT NULL REFERENCES teams, title TEXT NOT NULL, text TEXT NOT NULL, tags TEXT NOT NULL DEFAULT '[]', at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS meetings_by_team ON meetings (team, at);
CREATE TABLE IF NOT EXISTS decisions (meeting INTEGER PRIMARY KEY REFERENCES meetings, text TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS usage (team INTEGER NOT NULL REFERENCES teams, tokens INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS usage_by_team ON usage (team, at);`

export function openStore(path) {
  const database = new DatabaseSync(path, { timeout: 5000 })
  database.exec(`PRAGMA journal_mode = WAL;${SCHEMA}`)
  const run = (sql, ...values) => database.prepare(sql).run(...values)
  const all = (sql, ...values) => database.prepare(sql).all(...values)
  const get = (sql, ...values) => database.prepare(sql).get(...values)
  return {
    run,
    teamOf: (hash, now) => get('SELECT team FROM sessions WHERE hash = ? AND ends > ?', hash, now)?.team,
    teams: () => all('SELECT id FROM teams ORDER BY id').map(({ id }) => id),
    glossary: (team) => get('SELECT glossary FROM teams WHERE id = ?', team).glossary,
    addMeeting: (team, title, text, at) => Number(run('INSERT INTO meetings (team, title, text, at) VALUES (?, ?, ?, ?)', team, title, text, at).lastInsertRowid),
    setTags: (id, tags) => run('UPDATE meetings SET tags = ? WHERE id = ?', JSON.stringify(tags), id),
    meeting: (team, id) => get('SELECT id, title, text, tags, at FROM meetings WHERE team = ? AND id = ?', team, id),
    findMeetings: (team, words) => all('SELECT id, title, text, at FROM meetings WHERE team = ? AND instr(lower(title || text), lower(?)) > 0 ORDER BY at DESC LIMIT 5', team, words),
    withoutDecisions: (team, since) => all('SELECT id, title, text FROM meetings WHERE team = ? AND at > ? AND id NOT IN (SELECT meeting FROM decisions) ORDER BY id', team, since),
    addDecisions: (meeting, text) => run('INSERT INTO decisions (meeting, text) VALUES (?, ?)', meeting, text),
    decisions: (team, since) => all('SELECT meetings.id, title, decisions.text FROM decisions JOIN meetings ON meetings.id = meeting WHERE team = ? AND at > ? ORDER BY meetings.id', team, since),
    addUsage: (team, tokens, at) => run('INSERT INTO usage (team, tokens, at) VALUES (?, ?, ?)', team, tokens, at),
    usedTokens: (team, since) => get('SELECT coalesce(sum(tokens), 0) AS tokens FROM usage WHERE team = ? AND at >= ?', team, since).tokens
  }
}
