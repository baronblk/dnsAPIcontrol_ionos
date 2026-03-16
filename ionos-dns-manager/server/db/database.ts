import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const DATA_DIR = process.env.DATA_DIR ?? '/data'

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
}

const db = new Database(path.join(DATA_DIR, 'app.db'))

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    username              TEXT UNIQUE NOT NULL COLLATE NOCASE,
    password_hash         TEXT NOT NULL,
    role                  TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin', 'user')),
    ionos_api_prefix      TEXT,
    ionos_api_secret_enc  TEXT,
    ionos_api_secret_iv   TEXT,
    ionos_api_secret_tag  TEXT,
    created_at            INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at            INTEGER NOT NULL DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS sessions (
    sid     TEXT PRIMARY KEY,
    sess    TEXT NOT NULL,
    expire  INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_expire ON sessions(expire);
`)

// Additive TOTP migration — safe to run on every startup
for (const sql of [
  `ALTER TABLE users ADD COLUMN totp_secret_enc  TEXT`,
  `ALTER TABLE users ADD COLUMN totp_secret_iv   TEXT`,
  `ALTER TABLE users ADD COLUMN totp_secret_tag  TEXT`,
  `ALTER TABLE users ADD COLUMN totp_enabled     INTEGER NOT NULL DEFAULT 0`,
]) {
  try { db.exec(sql) } catch { /* column already exists */ }
}

db.exec(`
  CREATE TABLE IF NOT EXISTS totp_used_tokens (
    user_id  INTEGER NOT NULL,
    token    TEXT NOT NULL,
    window   INTEGER NOT NULL,
    used_at  INTEGER NOT NULL DEFAULT (unixepoch()),
    PRIMARY KEY (user_id, token, window)
  );
  CREATE INDEX IF NOT EXISTS idx_totp_used_tokens_cleanup ON totp_used_tokens(used_at);
`)

// Prune used TOTP tokens older than 120 seconds every 5 minutes
const totpCleanup = setInterval(() => {
  db.prepare('DELETE FROM totp_used_tokens WHERE used_at < ?').run(Math.floor(Date.now() / 1000) - 120)
}, 5 * 60 * 1000)
totpCleanup.unref()

export default db
