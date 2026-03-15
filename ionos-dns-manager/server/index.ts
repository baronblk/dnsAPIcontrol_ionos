import { seedAdminIfNeeded } from './lib/seed.js'
import { createApp } from './app.js'

const PORT = parseInt(process.env.PORT ?? '3000', 10)

async function main(): Promise<void> {
  // Warn if deployed in production without TRUST_PROXY — secure cookies will be disabled
  if (process.env.NODE_ENV === 'production' && process.env.TRUST_PROXY !== 'true') {
    console.warn(
      '[startup] WARNING: TRUST_PROXY is not set. ' +
      'Session cookies will not be marked Secure. ' +
      'If you are behind an HTTPS-terminating reverse proxy, set TRUST_PROXY=true.',
    )
  }

  await seedAdminIfNeeded()
  const app = createApp()
  app.listen(PORT, '0.0.0.0', () => {
    console.info(`[server] IONOS DNS Manager running on port ${PORT}`)
  })
}

main().catch((err: unknown) => {
  console.error('[server] Fatal startup error:', err)
  process.exit(1)
})
