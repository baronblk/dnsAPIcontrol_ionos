import { create } from 'zustand'

// API key is configured server-side via the IONOS_API_KEY environment variable
// and injected by nginx. No credentials are stored in the browser.

export type ConnectionStatus = 'untested' | 'connected' | 'disconnected'

interface ApiKeyState {
  isConfigured: true
  connectionStatus: ConnectionStatus
  setConnectionStatus: (status: ConnectionStatus) => void
}

export const useApiKeyStore = create<ApiKeyState>()((set) => ({
  isConfigured: true,
  connectionStatus: 'untested',
  setConnectionStatus: (status) => set({ connectionStatus: status }),
}))
