import { hash } from '@node-rs/argon2'
import db from '../db/database.js'

const ARGON2_OPTIONS = {
  algorithm: 2 as const,  // argon2id
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
}

export async function seedAdminIfNeeded(): Promise<void> {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
  if (count > 0) return

  const username = process.env.ADMIN_USERNAME?.trim()
  const password = process.env.ADMIN_PASSWORD

  if (!username || !password) {
    console.warn(
      '[seed] No users exist. Set ADMIN_USERNAME and ADMIN_PASSWORD to create the initial admin account.',
    )
    return
  }

  if (password.length < 12) {
    throw new Error('[seed] ADMIN_PASSWORD must be at least 12 characters')
  }

  const passwordHash = await hash(password, ARGON2_OPTIONS)
  db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run(
    username.toLowerCase(),
    passwordHash,
    'admin',
  )
  console.info(`[seed] Admin user '${username}' created.`)
}
