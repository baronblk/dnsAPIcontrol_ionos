import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ApiKeyState {
  prefix: string
  secret: string
  isConfigured: boolean
  setApiKey: (prefix: string, secret: string) => void
  clearApiKey: () => void
  getAuthHeader: () => string | null
}

export const useApiKeyStore = create<ApiKeyState>()(
  persist(
    (set, get) => ({
      prefix: '',
      secret: '',
      isConfigured: false,
      setApiKey: (prefix, secret) =>
        set({ prefix, secret, isConfigured: !!(prefix && secret) }),
      clearApiKey: () => set({ prefix: '', secret: '', isConfigured: false }),
      getAuthHeader: () => {
        const { prefix, secret } = get()
        if (!prefix || !secret) return null
        return `${prefix}.${secret}`
      },
    }),
    {
      name: 'ionos-api-key',
      partialize: (state) => ({ prefix: state.prefix, secret: state.secret }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.isConfigured = !!(state.prefix && state.secret)
        }
      },
    }
  )
)
