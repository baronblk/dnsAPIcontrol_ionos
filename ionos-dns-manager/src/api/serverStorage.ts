import type { StateStorage } from 'zustand/middleware'

/**
 * Async Zustand storage adapter backed by nginx WebDAV.
 * Data is stored as JSON files in the app_data Docker volume at /var/lib/app-data/.
 * This persists across container updates, restarts, and browser changes.
 */
export const serverStorage: StateStorage = {
  async getItem(name: string): Promise<string | null> {
    try {
      const res = await fetch(`/app-data/${name}.json`)
      if (!res.ok) return null
      return await res.text()
    } catch {
      return null
    }
  },

  async setItem(name: string, value: string): Promise<void> {
    try {
      await fetch(`/app-data/${name}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: value,
      })
    } catch {
      // Silently fail — data remains in memory for this session
    }
  },

  async removeItem(name: string): Promise<void> {
    try {
      await fetch(`/app-data/${name}.json`, { method: 'DELETE' })
    } catch {
      // Ignore
    }
  },
}
