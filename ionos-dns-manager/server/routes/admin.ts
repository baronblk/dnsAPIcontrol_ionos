import { Router } from 'express'
import { hash } from '@node-rs/argon2'
import { requireAdmin } from '../middleware/requireAdmin.js'
import db from '../db/database.js'
import type { User } from '../types.js'

const ARGON2_OPTIONS = {
  algorithm: 2 as const,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
}

export const adminRouter = Router()

// GET /admin/users
adminRouter.get('/users', requireAdmin, (req, res) => {
  // Compute hasCredentials in SQL — never load the encrypted secret into JS memory
  type UserRow = Pick<User, 'id' | 'username' | 'role' | 'ionos_api_prefix' | 'totp_enabled' | 'created_at' | 'updated_at'> & { has_credentials: 0 | 1 }
  const users = db
    .prepare(`
      SELECT id, username, role, ionos_api_prefix,
             CASE WHEN ionos_api_secret_enc IS NOT NULL THEN 1 ELSE 0 END AS has_credentials,
             totp_enabled,
             created_at, updated_at
      FROM users ORDER BY id
    `)
    .all() as UserRow[]

  res.json(users.map((u) => ({
    id: u.id,
    username: u.username,
    role: u.role,
    ionos_api_prefix: u.ionos_api_prefix ?? null,
    hasCredentials: u.has_credentials === 1,
    totpEnabled: u.totp_enabled === 1,
    created_at: u.created_at,
    updated_at: u.updated_at,
  })))
})

// POST /admin/users
adminRouter.post('/users', requireAdmin, async (req, res) => {
  const { username, password, role = 'user' } = req.body as { username?: unknown; password?: unknown; role?: unknown }

  if (typeof username !== 'string' || !username.trim()) {
    res.status(400).json({ error: 'Username is required' })
    return
  }
  if (typeof password !== 'string' || password.length < 12) {
    res.status(400).json({ error: 'Password must be at least 12 characters' })
    return
  }
  if (role !== 'admin' && role !== 'user') {
    res.status(400).json({ error: 'Role must be admin or user' })
    return
  }

  const passwordHash = await hash(password, ARGON2_OPTIONS)
  const normalizedUsername = username.trim().toLowerCase()

  try {
    const result = db
      .prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
      .run(normalizedUsername, passwordHash, role)
    res.status(201).json({ id: result.lastInsertRowid, username: normalizedUsername, role })
  } catch (e) {
    if (e instanceof Error && e.message.includes('UNIQUE')) {
      res.status(409).json({ error: 'Username already exists' })
    } else {
      res.status(500).json({ error: 'Failed to create user' })
    }
  }
})

// PUT /admin/users/:id/role
adminRouter.put('/users/:id/role', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10)
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid user ID' })
    return
  }
  const { role } = req.body as { role?: unknown }

  if (role !== 'admin' && role !== 'user') {
    res.status(400).json({ error: 'Role must be admin or user' })
    return
  }
  const result = db
    .prepare('UPDATE users SET role = ?, updated_at = unixepoch() WHERE id = ?')
    .run(role, id)
  if (result.changes === 0) {
    res.status(404).json({ error: 'User not found' })
    return
  }
  res.json({ ok: true })
})

// DELETE /admin/users/:id
adminRouter.delete('/users/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10)
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid user ID' })
    return
  }

  if (id === req.session.userId) {
    res.status(400).json({ error: 'Cannot delete your own account' })
    return
  }

  const result = db.prepare('DELETE FROM users WHERE id = ?').run(id)
  if (result.changes === 0) {
    res.status(404).json({ error: 'User not found' })
    return
  }
  res.json({ ok: true })
})

// DELETE /admin/users/:id/totp — admin force-disable TOTP for any user
adminRouter.delete('/users/:id/totp', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10)
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid user ID' })
    return
  }

  const result = db.prepare(`
    UPDATE users
    SET totp_secret_enc = NULL, totp_secret_iv = NULL, totp_secret_tag = NULL,
        totp_enabled = 0, updated_at = unixepoch()
    WHERE id = ?
  `).run(id)

  if (result.changes === 0) {
    res.status(404).json({ error: 'User not found' })
    return
  }

  db.prepare('DELETE FROM totp_used_tokens WHERE user_id = ?').run(id)
  res.json({ ok: true })
})
