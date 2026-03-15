import { Router } from 'express'
import { hash } from '@node-rs/argon2'
import { rateLimit } from 'express-rate-limit'
import db from '../db/database.js'

const ARGON2_OPTIONS = {
  algorithm: 2 as const,  // argon2id
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
}

// Strict rate limit on setup: 5 attempts per 15 minutes per IP
const setupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many setup attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
})

export const setupRouter = Router()

// POST /setup
setupRouter.post('/', setupLimiter, async (req, res) => {
  const { username, password } = req.body as { username?: unknown; password?: unknown }

  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Username and password are required' })
    return
  }

  const trimmedUsername = username.trim()

  if (trimmedUsername.length < 3) {
    res.status(400).json({ error: 'Username must be at least 3 characters' })
    return
  }

  if (password.length < 12) {
    res.status(400).json({ error: 'Password must be at least 12 characters' })
    return
  }

  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
  if (count > 0) {
    res.status(409).json({ error: 'Setup already completed' })
    return
  }

  const passwordHash = await hash(password, ARGON2_OPTIONS)

  let userId: number
  try {
    const result = db
      .prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
      .run(trimmedUsername.toLowerCase(), passwordHash, 'admin')
    userId = result.lastInsertRowid as number
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('UNIQUE')) {
      res.status(409).json({ error: 'Username already exists' })
      return
    }
    throw err
  }

  // Log the new user in by regenerating the session
  req.session.regenerate((err) => {
    if (err) {
      res.status(500).json({ error: 'Session error' })
      return
    }
    req.session.userId = userId
    req.session.username = trimmedUsername.toLowerCase()
    req.session.role = 'admin'

    req.session.save((saveErr) => {
      if (saveErr) {
        res.status(500).json({ error: 'Session save error' })
        return
      }
      res.json({ id: userId, username: trimmedUsername.toLowerCase(), role: 'admin' })
    })
  })
})
