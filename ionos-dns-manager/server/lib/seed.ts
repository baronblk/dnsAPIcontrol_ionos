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

  // If at least one user exists, nothing to do
  if (count > 0) return

  const username = process.env.ADMIN_USERNAME?.trim()
  const password = process.env.ADMIN_PASSWORD

  // Remove credentials from the environment immediately — prevents exposure via
  // in-process info-leak vulnerabilities or accidental logging after this point.
  delete process.env.ADMIN_USERNAME
  delete process.env.ADMIN_PASSWORD

  // No users and no credentials provided — hard stop.
  // The app cannot run without at least one admin account.
  if (!username || !password) {
    throw new Error(
      '[seed] No users exist and no initial admin credentials are configured.\n' +
      '  Set ADMIN_USERNAME and ADMIN_PASSWORD in your .env file to create the first admin account.\n' +
      '  Example: ADMIN_USERNAME=yourname  ADMIN_PASSWORD=<strong-password-min-12-chars>',
    )
  }

  if (username.length < 3) {
    throw new Error('[seed] ADMIN_USERNAME must be at least 3 characters')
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
  console.info(`[seed] Initial admin user '${username.toLowerCase()}' created.`)
  console.info('[seed] You can now remove ADMIN_USERNAME and ADMIN_PASSWORD from your environment.')
}
