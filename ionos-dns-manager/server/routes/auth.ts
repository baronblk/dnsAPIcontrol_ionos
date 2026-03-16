import { Router } from 'express'
import { hash, verify } from '@node-rs/argon2'
import { rateLimit } from 'express-rate-limit'
import db from '../db/database.js'
import { verifyTotpCode, currentTotpWindow } from '../lib/totp.js'
import type { User } from '../types.js'

const ARGON2_OPTIONS = {
  algorithm: 2 as const,  // argon2id
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
}

// Strict rate limit on login: 10 attempts per 15 minutes per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
})

// Rate limit TOTP verification (applies to both login step 2 and setup)
const totpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many TOTP attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
})

export const authRouter = Router()

// POST /auth/login
authRouter.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body as { username?: unknown; password?: unknown }

  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
    res.status(400).json({ error: 'Username and password are required' })
    return
  }

  const user = db
    .prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE')
    .get(username.trim()) as User | undefined

  if (!user) {
    // Constant-time response to prevent user enumeration
    await hash('timing_dummy_to_prevent_enumeration', ARGON2_OPTIONS)
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const valid = await verify(user.password_hash, password)
  if (!valid) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  // Regenerate session ID to prevent session fixation attacks
  req.session.regenerate((err) => {
    if (err) {
      res.status(500).json({ error: 'Session error' })
      return
    }

    // If TOTP is enabled, enter a pending state — do not grant full session yet
    if (user.totp_enabled === 1) {
      req.session.totpPending = true
      req.session.pendingUserId = user.id
      req.session.save((saveErr) => {
        if (saveErr) {
          res.status(500).json({ error: 'Session save error' })
          return
        }
        res.json({ totpRequired: true })
      })
      return
    }

    req.session.userId = user.id
    req.session.username = user.username
    req.session.role = user.role

    req.session.save((saveErr) => {
      if (saveErr) {
        res.status(500).json({ error: 'Session save error' })
        return
      }
      res.json({ id: user.id, username: user.username, role: user.role })
    })
  })
})

// POST /auth/totp-verify — second login step: verify TOTP code
authRouter.post('/totp-verify', totpVerifyLimiter, (req, res) => {
  const { code } = req.body as { code?: unknown }
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    res.status(400).json({ error: 'A 6-digit code is required' })
    return
  }

  if (!req.session.totpPending || !req.session.pendingUserId) {
    res.status(401).json({ error: 'No pending TOTP challenge' })
    return
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.pendingUserId) as User | undefined
  if (!user || user.totp_enabled !== 1 || !user.totp_secret_enc || !user.totp_secret_iv || !user.totp_secret_tag) {
    res.status(401).json({ error: 'Invalid session state' })
    return
  }

  const delta = verifyTotpCode(
    { enc: user.totp_secret_enc, iv: user.totp_secret_iv, tag: user.totp_secret_tag },
    code,
  )
  if (delta === null) {
    res.status(401).json({ error: 'Invalid code. Please try again.' })
    return
  }

  // Replay protection: INSERT fails on duplicate (user_id, token, window)
  try {
    db.prepare('INSERT INTO totp_used_tokens (user_id, token, window) VALUES (?, ?, ?)')
      .run(user.id, code, currentTotpWindow() + delta)
  } catch {
    res.status(401).json({ error: 'Code already used. Please wait for the next code.' })
    return
  }

  // Promote the session to fully authenticated
  req.session.regenerate((err) => {
    if (err) {
      res.status(500).json({ error: 'Session error' })
      return
    }
    req.session.userId = user.id
    req.session.username = user.username
    req.session.role = user.role

    req.session.save((saveErr) => {
      if (saveErr) {
        res.status(500).json({ error: 'Session save error' })
        return
      }
      res.json({ id: user.id, username: user.username, role: user.role })
    })
  })
})

// POST /auth/logout
authRouter.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      res.status(500).json({ error: 'Logout failed' })
      return
    }
    res.clearCookie('sid')
    res.json({ ok: true })
  })
})

// GET /auth/me
authRouter.get('/me', (req, res) => {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
  if (count === 0) {
    res.json({ setupRequired: true })
    return
  }

  if (!req.session.userId) {
    res.status(401).json({ error: 'Not authenticated' })
    return
  }
  res.json({
    id: req.session.userId,
    username: req.session.username,
    role: req.session.role,
  })
})
