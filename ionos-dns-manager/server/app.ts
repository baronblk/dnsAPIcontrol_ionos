import express from 'express'
import helmet from 'helmet'
import compression from 'compression'
import session, { type SessionData } from 'express-session'
import { rateLimit } from 'express-rate-limit'
import path from 'path'
import { fileURLToPath } from 'url'
import db from './db/database.js'
import { setupRouter } from './routes/setup.js'
import { authRouter } from './routes/auth.js'
import { profileRouter } from './routes/profile.js'
import { adminRouter } from './routes/admin.js'
import { totpRouter } from './routes/totp.js'
import { appDataRouter } from './routes/appData.js'
import { requireAuth } from './middleware/requireAuth.js'
import { getUserApiKey } from './routes/profile.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// ---------------------------------------------------------------------------
// Custom SQLite-backed session store (no extra dependencies)
// ---------------------------------------------------------------------------
class SQLiteSessionStore extends session.Store {
  constructor() {
    super()
    // Prune expired sessions hourly
    const cleanup = setInterval(() => {
      db.prepare('DELETE FROM sessions WHERE expire < ?').run(Math.floor(Date.now() / 1000))
    }, 60 * 60 * 1000)
    cleanup.unref()
  }

  get(sid: string, cb: (err: unknown, session?: SessionData | null) => void): void {
    const row = db
      .prepare('SELECT sess, expire FROM sessions WHERE sid = ?')
      .get(sid) as { sess: string; expire: number } | undefined

    if (!row || row.expire < Math.floor(Date.now() / 1000)) {
      cb(null, null)
      return
    }
    try {
      cb(null, JSON.parse(row.sess) as SessionData)
    } catch (e) {
      cb(e)
    }
  }

  set(sid: string, sessionData: SessionData, cb?: (err?: unknown) => void): void {
    const expire = sessionData.cookie.expires
      ? Math.floor(new Date(sessionData.cookie.expires).getTime() / 1000)
      : Math.floor(Date.now() / 1000) + 24 * 60 * 60
    db.prepare(
      'INSERT OR REPLACE INTO sessions (sid, sess, expire) VALUES (?, ?, ?)',
    ).run(sid, JSON.stringify(sessionData), expire)
    cb?.()
  }

  destroy(sid: string, cb?: (err?: unknown) => void): void {
    db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid)
    cb?.()
  }

  touch(sid: string, sessionData: SessionData, cb?: () => void): void {
    this.set(sid, sessionData, cb)
  }
}

// ---------------------------------------------------------------------------
// IONOS API proxy factory
// ---------------------------------------------------------------------------
function createProxyHandler(pathPrefix: string, targetBase: string) {
  return async (req: express.Request, res: express.Response): Promise<void> => {
    const apiKey = getUserApiKey(req.session.userId!)
    if (!apiKey) {
      res.status(400).json({
        error: 'IONOS API credentials not configured. Please add them in your profile.',
      })
      return
    }

    // Strip the path prefix to get the IONOS resource path (preserve query string)
    const ionosPath = req.originalUrl.replace(new RegExp(`^${pathPrefix}`), '') || '/'
    const targetUrl = `${targetBase}${ionosPath}`

    const headers: Record<string, string> = {
      'X-API-Key': apiKey,
      Accept: 'application/json',
    }
    if (req.headers['content-type']) {
      headers['Content-Type'] = req.headers['content-type']
    }

    try {
      const hasBody = !['GET', 'HEAD', 'DELETE'].includes(req.method.toUpperCase())
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: hasBody ? JSON.stringify(req.body) : undefined,
      })

      res.status(upstream.status)
      const ct = upstream.headers.get('content-type')
      if (ct) res.setHeader('Content-Type', ct)
      res.send(await upstream.text())
    } catch {
      res.status(502).json({ error: 'Failed to reach IONOS API' })
    }
  }
}

// ---------------------------------------------------------------------------
// App factory
// ---------------------------------------------------------------------------
export function createApp(): express.Application {
  const app = express()
  const isProd = process.env.NODE_ENV === 'production'
  // Set TRUST_PROXY=true when the app sits behind an HTTPS-terminating reverse proxy.
  // This enables secure cookies and HSTS. Without it, the app works over plain HTTP.
  const trustProxy = process.env.TRUST_PROXY === 'true'

  if (trustProxy) app.set('trust proxy', 1)

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          fontSrc: ["'self'"],
          connectSrc: ["'self'"],
        },
      },
      // Only send HSTS when behind an HTTPS proxy — never for plain-HTTP deployments.
      hsts: trustProxy ? { maxAge: 31536000, includeSubDomains: true } : false,
    }),
  )

  app.use(compression())
  app.use(express.json({ limit: '1mb' }))

  // Session
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set and at least 32 characters. Generate with: openssl rand -hex 32')
  }

  app.use(
    session({
      name: 'sid',
      secret,
      store: new SQLiteSessionStore(),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'strict',
        // secure cookies require HTTPS — only enable when behind an HTTPS proxy
        secure: trustProxy,
        maxAge: 24 * 60 * 60 * 1000,
      },
    }),
  )

  // Global rate limit
  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
      // When not behind a trusted proxy, suppress the X-Forwarded-For validation
      // warning — we intentionally fall back to socket IP for rate limiting.
      validate: trustProxy ? true : { xForwardedForHeader: false },
    }),
  )

  // Request logging — use originalUrl so paths are never shortened by sub-router mounting
  app.use((req, res, next) => {
    const start = Date.now()
    res.on('finish', () => {
      const ms = Date.now() - start
      const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'
      console[level](`[req] ${req.method} ${req.originalUrl} → ${res.statusCode} (${ms}ms)`)
    })
    next()
  })

  // CORS: this app is a same-origin SPA — deny all cross-origin requests explicitly.
  // Browsers include an Origin header on all cross-origin requests; block them here.
  app.use((req, res, next) => {
    const origin = req.headers.origin
    const host = req.headers.host

    if (origin && host) {
      let originHost: string
      try {
        originHost = new URL(origin).host
      } catch {
        res.status(403).json({ error: 'Invalid Origin header' })
        return
      }
      // Case-insensitive comparison — browsers may send mixed-case hostnames
      if (originHost.toLowerCase() !== host.toLowerCase()) {
        // Cross-origin request — block regardless of method
        res.status(403).json({ error: 'Cross-origin requests are not allowed' })
        return
      }
    }
    // No Origin header (same-origin browser request, curl, server-to-server) — allow.
    next()
  })

  // Setup wizard — must be before auth routes
  app.use('/setup', setupRouter)

  // Auth + profile + admin routes
  app.use('/auth', authRouter)
  app.use('/profile', profileRouter)
  app.use('/admin', adminRouter)
  app.use('/totp', totpRouter)
  app.use('/app-data', appDataRouter)

  // IONOS API proxy — order matters: more-specific prefixes first
  const proxyDns = createProxyHandler('/api', 'https://api.hosting.ionos.com/dns/v1')
  const proxyDomains = createProxyHandler('/api-domains', 'https://api.hosting.ionos.com/domains/v1')
  const proxySsl = createProxyHandler('/api-ssl', 'https://api.hosting.ionos.com/ssl')

  app.all('/api-ssl/*', requireAuth, (req, res) => { void proxySsl(req, res) })
  app.all('/api-domains/*', requireAuth, (req, res) => { void proxyDomains(req, res) })
  app.all('/api/*', requireAuth, (req, res) => { void proxyDns(req, res) })

  // Health check
  app.get('/health', (_, res) => res.status(200).send('ok'))

  // Serve React SPA static files
  const distPath = path.join(__dirname, '..', 'dist')
  app.use(express.static(distPath, { maxAge: isProd ? '1y' : 0, index: false }))

  // SPA fallback — must be last
  app.get('*', (_, res) => res.sendFile(path.join(distPath, 'index.html')))

  return app
}
