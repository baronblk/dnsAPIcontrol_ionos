import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import fs from 'fs'
import path from 'path'

const DATA_DIR = process.env.DATA_DIR ?? '/data'

export const appDataRouter = Router()

function getUserDataDir(userId: number): string {
  return path.join(DATA_DIR, 'app-data', String(userId))
}

// Allow only safe JSON filenames — no path traversal
function sanitizeFilename(name: string): string | null {
  if (typeof name !== 'string') return null
  if (!/^[\w-]+\.json$/.test(name)) return null
  if (name.includes('..') || name.includes('/') || name.includes('\\')) return null
  return name
}

// GET /app-data/:filename
appDataRouter.get('/:filename', requireAuth, (req, res) => {
  const filename = sanitizeFilename(req.params.filename)
  if (!filename) {
    res.status(400).json({ error: 'Invalid filename' })
    return
  }
  const filePath = path.join(getUserDataDir(req.session.userId!), filename)
  if (!fs.existsSync(filePath)) {
    // Return 200+null instead of 404 so the browser does not log a console error.
    // Zustand persist treats a null-parsed response as "no stored state" and
    // initialises the store with its default values.
    res.status(200).json(null)
    return
  }
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-cache, no-store')
  res.sendFile(path.resolve(filePath))
})

// PUT /app-data/:filename
appDataRouter.put('/:filename', requireAuth, (req, res) => {
  const filename = sanitizeFilename(req.params.filename)
  if (!filename) {
    res.status(400).json({ error: 'Invalid filename' })
    return
  }

  // Re-serialize to validate and normalize JSON
  let body: string
  try {
    body = JSON.stringify(req.body)
  } catch {
    res.status(400).json({ error: 'Invalid JSON body' })
    return
  }

  const userDir = getUserDataDir(req.session.userId!)
  if (!fs.existsSync(userDir)) {
    fs.mkdirSync(userDir, { recursive: true })
  }

  fs.writeFileSync(path.join(userDir, filename), body, 'utf8')
  res.status(204).end()
})

// DELETE /app-data/:filename
appDataRouter.delete('/:filename', requireAuth, (req, res) => {
  const filename = sanitizeFilename(req.params.filename)
  if (!filename) {
    res.status(400).json({ error: 'Invalid filename' })
    return
  }
  const filePath = path.join(getUserDataDir(req.session.userId!), filename)
  if (!fs.existsSync(filePath)) {
    res.status(404).end()
    return
  }
  fs.unlinkSync(filePath)
  res.status(204).end()
})
