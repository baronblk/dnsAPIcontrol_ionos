import { create } from 'zustand'

// API key is now configured server-side via the IONOS_API_KEY environment variable
// and injected by nginx into proxy requests. No credentials are stored in the browser.
interface ApiKeyState {
  isConfigured: true
}

export const useApiKeyStore = create<ApiKeyState>()(() => ({
  isConfigured: true,
}))
