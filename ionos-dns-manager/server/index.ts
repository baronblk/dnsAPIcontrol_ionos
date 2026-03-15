import { seedAdminIfNeeded } from './lib/seed.js'
import { createApp } from './app.js'

const PORT = parseInt(process.env.PORT ?? '3000', 10)

async function main(): Promise<void> {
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
