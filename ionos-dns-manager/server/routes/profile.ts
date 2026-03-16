import { Router } from 'express'
import { hash, verify } from '@node-rs/argon2'
import { rateLimit } from 'express-rate-limit'
import { requireAuth } from '../middleware/requireAuth.js'
import db from '../db/database.js'
import { encrypt, decrypt } from '../lib/crypto.js'
import type { User } from '../types.js'

const ARGON2_OPTIONS = {
  algorithm: 2 as const,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
}

// Rate-limit credential and password changes per authenticated user
const profileWriteLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1-minute window
  max: 3,  // credential/password changes should happen rarely
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.session.userId ?? req.ip ?? 'unknown'),
  message: { error: 'Too many requests. Please try again later.' },
})

export const profileRouter = Router()

// GET /profile
profileRouter.get('/', requireAuth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId) as User | undefined
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }
  res.json({
    id: user.id,
    username: user.username,
    role: user.role,
    ionos_api_prefix: user.ionos_api_prefix ?? null,
    hasSecret: !!user.ionos_api_secret_enc,
    totpEnabled: user.totp_enabled === 1,
    created_at: user.created_at,
    updated_at: user.updated_at,
  })
})

// PUT /profile/credentials
profileRouter.put('/credentials', profileWriteLimiter, requireAuth, (req, res) => {
  const { prefix, secret } = req.body as { prefix?: unknown; secret?: unknown }

  if (typeof prefix !== 'string' || !prefix.trim()) {
    res.status(400).json({ error: 'API key prefix is required' })
    return
  }

  const trimmedPrefix = prefix.trim()

  if (secret !== undefined && secret !== '') {
    if (typeof secret !== 'string' || secret.trim().length < 16) {
      res.status(400).json({ error: 'API key secret must be at least 16 characters' })
      return
    }
    const encrypted = encrypt(secret.trim())
    db.prepare(`
      UPDATE users
      SET ionos_api_prefix = ?, ionos_api_secret_enc = ?, ionos_api_secret_iv = ?,
          ionos_api_secret_tag = ?, updated_at = unixepoch()
      WHERE id = ?
    `).run(trimmedPrefix, encrypted.enc, encrypted.iv, encrypted.tag, req.session.userId)
  } else {
    // Prefix-only update — keep existing secret
    const existing = db.prepare('SELECT ionos_api_secret_enc FROM users WHERE id = ?').get(req.session.userId) as Pick<User, 'ionos_api_secret_enc'> | undefined
    if (!existing?.ionos_api_secret_enc) {
      res.status(400).json({ error: 'A secret is required when no existing secret is stored' })
      return
    }
    db.prepare('UPDATE users SET ionos_api_prefix = ?, updated_at = unixepoch() WHERE id = ?')
      .run(trimmedPrefix, req.session.userId)
  }

  res.json({ ok: true })
})

// PUT /profile/password
profileRouter.put('/password', profileWriteLimiter, requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body as { currentPassword?: unknown; newPassword?: unknown }

  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    res.status(400).json({ error: 'Current password and new password are required' })
    return
  }
  if (newPassword.length < 12) {
    res.status(400).json({ error: 'New password must be at least 12 characters' })
    return
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId) as User | undefined
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }

  const valid = await verify(user.password_hash, currentPassword)
  if (!valid) {
    res.status(401).json({ error: 'Current password is incorrect' })
    return
  }

  const newHash = await hash(newPassword, ARGON2_OPTIONS)
  db.prepare('UPDATE users SET password_hash = ?, updated_at = unixepoch() WHERE id = ?')
    .run(newHash, req.session.userId)
  res.json({ ok: true })
})

// Internal helper — returns the full IONOS API key for a user (never logged)
export function getUserApiKey(userId: number): string | null {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as User | undefined
  if (
    !user?.ionos_api_prefix ||
    !user.ionos_api_secret_enc ||
    !user.ionos_api_secret_iv ||
    !user.ionos_api_secret_tag
  ) {
    return null
  }
  try {
    const secret = decrypt({
      enc: user.ionos_api_secret_enc,
      iv: user.ionos_api_secret_iv,
      tag: user.ionos_api_secret_tag,
    })
    return `${user.ionos_api_prefix}.${secret}`
  } catch {
    return null
  }
}
