import { Router } from 'express'
import { verify } from '@node-rs/argon2'
import { rateLimit } from 'express-rate-limit'
import db from '../db/database.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { generateTotpSetup, verifyTotpCode, currentTotpWindow } from '../lib/totp.js'
import type { User } from '../types.js'

const ARGON2_OPTIONS = {
  algorithm: 2 as const,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
}

// Rate-limit TOTP code submission to prevent brute force
const totpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
})

// Rate-limit sensitive profile write operations
const profileWriteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.session.userId ?? req.ip ?? 'unknown'),
  message: { error: 'Too many requests. Please try again later.' },
})

export const totpRouter = Router()

// POST /totp/setup/begin — generate new TOTP secret + QR code (not yet active)
totpRouter.post('/setup/begin', requireAuth, async (req, res) => {
  const user = db.prepare('SELECT username FROM users WHERE id = ?').get(req.session.userId) as Pick<User, 'username'> | undefined
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }

  try {
    const { secret, qrDataUrl, encryptedSecret } = await generateTotpSetup(user.username)
    // Store the pending secret in the session temporarily until confirmed
    req.session.totpSetupSecret = encryptedSecret.enc
    req.session.totpSetupIv = encryptedSecret.iv
    req.session.totpSetupTag = encryptedSecret.tag

    req.session.save((err) => {
      if (err) {
        res.status(500).json({ error: 'Session save error' })
        return
      }
      res.json({ secret, qrDataUrl })
    })
  } catch {
    res.status(500).json({ error: 'Failed to generate TOTP secret' })
  }
})

// POST /totp/setup/confirm — verify code and activate TOTP
totpRouter.post('/setup/confirm', totpLimiter, requireAuth, (req, res) => {
  const { code } = req.body as { code?: unknown }
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    res.status(400).json({ error: 'A 6-digit code is required' })
    return
  }

  const enc = req.session.totpSetupSecret
  const iv = req.session.totpSetupIv
  const tag = req.session.totpSetupTag

  if (!enc || !iv || !tag) {
    res.status(400).json({ error: 'No TOTP setup in progress. Start setup first.' })
    return
  }

  const delta = verifyTotpCode({ enc, iv, tag }, code)
  if (delta === null) {
    res.status(401).json({ error: 'Invalid code. Please try again.' })
    return
  }

  // Replay protection: INSERT will fail if this token+window was already used
  try {
    db.prepare('INSERT INTO totp_used_tokens (user_id, token, window) VALUES (?, ?, ?)')
      .run(req.session.userId, code, currentTotpWindow() + delta)
  } catch {
    res.status(401).json({ error: 'Code already used. Please wait for the next code.' })
    return
  }

  // Persist the verified secret and enable TOTP
  db.prepare(`
    UPDATE users
    SET totp_secret_enc = ?, totp_secret_iv = ?, totp_secret_tag = ?,
        totp_enabled = 1, updated_at = unixepoch()
    WHERE id = ?
  `).run(enc, iv, tag, req.session.userId)

  // Clear the temporary setup fields from the session
  delete (req.session as Partial<typeof req.session>).totpSetupSecret
  delete (req.session as Partial<typeof req.session>).totpSetupIv
  delete (req.session as Partial<typeof req.session>).totpSetupTag

  req.session.save((err) => {
    if (err) {
      res.status(500).json({ error: 'Session save error' })
      return
    }
    res.json({ ok: true })
  })
})

// DELETE /totp — disable TOTP (requires current password)
totpRouter.delete('/', profileWriteLimiter, requireAuth, async (req, res) => {
  const { currentPassword } = req.body as { currentPassword?: unknown }
  if (typeof currentPassword !== 'string' || !currentPassword) {
    res.status(400).json({ error: 'Current password is required' })
    return
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId) as User | undefined
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }

  const valid = await verify(user.password_hash, currentPassword, ARGON2_OPTIONS)
  if (!valid) {
    res.status(401).json({ error: 'Current password is incorrect' })
    return
  }

  db.prepare(`
    UPDATE users
    SET totp_secret_enc = NULL, totp_secret_iv = NULL, totp_secret_tag = NULL,
        totp_enabled = 0, updated_at = unixepoch()
    WHERE id = ?
  `).run(req.session.userId)

  db.prepare('DELETE FROM totp_used_tokens WHERE user_id = ?').run(req.session.userId)

  res.json({ ok: true })
})
