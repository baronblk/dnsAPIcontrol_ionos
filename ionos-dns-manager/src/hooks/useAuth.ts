import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useDynDnsStore } from '@/store/dyndnsStore'

export interface AuthUser {
  id: number
  username: string
  role: 'admin' | 'user'
}

export type SetupState = { setupRequired: true }
export type TotpRequired = { totpRequired: true }

async function fetchMe(): Promise<AuthUser | SetupState | null> {
  const res = await fetch('/auth/me')
  if (res.status === 401) return null
  if (!res.ok) throw new Error('Failed to fetch user')
  const result = await res.json() as AuthUser | SetupState
  return result
}

async function postLogin(credentials: { username: string; password: string }): Promise<AuthUser | TotpRequired> {
  const res = await fetch('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })
  if (!res.ok) {
    const body = await res.json() as { error?: string }
    throw new Error(body.error ?? 'Login failed')
  }
  return res.json() as Promise<AuthUser | TotpRequired>
}

async function postTotpVerify(code: string): Promise<AuthUser> {
  const res = await fetch('/auth/totp-verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })
  if (!res.ok) {
    const body = await res.json() as { error?: string }
    throw new Error(body.error ?? 'Invalid code')
  }
  return res.json() as Promise<AuthUser>
}

async function postLogout(): Promise<void> {
  await fetch('/auth/logout', { method: 'POST' })
}

async function postSetup(credentials: { username: string; password: string }): Promise<AuthUser> {
  const res = await fetch('/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })
  if (!res.ok) {
    const body = await res.json() as { error?: string }
    throw new Error(body.error ?? 'Setup failed')
  }
  return res.json() as Promise<AuthUser>
}

export function useAuth() {
  const queryClient = useQueryClient()
  const [totpRequired, setTotpRequired] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: fetchMe,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  const setupRequired =
    data !== null &&
    typeof data === 'object' &&
    'setupRequired' in data &&
    (data as SetupState).setupRequired === true

  const user =
    data !== null && !('setupRequired' in (data ?? {})) ? data as AuthUser : null

  // Rehydrate the DynDNS store once the user is confirmed authenticated.
  // Covers both initial page load with a live session and post-login navigation.
  // The useEffect is the single source of truth — loginMutation.onSuccess does
  // NOT call rehydrate() separately to avoid a double-fetch.
  useEffect(() => {
    if (user) void useDynDnsStore.persist.rehydrate()
  }, [user])

  // Reset totpRequired when auth state is cleared (logout)
  useEffect(() => {
    if (data === null) setTotpRequired(false)
  }, [data])

  const loginMutation = useMutation({
    mutationFn: postLogin,
    onSuccess: (result) => {
      if ('totpRequired' in result && result.totpRequired) {
        setTotpRequired(true)
        return
      }
      // Setting query data triggers the useEffect above → rehydrate() fires once.
      queryClient.setQueryData(['auth', 'me'], result)
    },
  })

  const totpVerifyMutation = useMutation({
    mutationFn: postTotpVerify,
    onSuccess: (result) => {
      setTotpRequired(false)
      queryClient.setQueryData(['auth', 'me'], result)
    },
  })

  const logoutMutation = useMutation({
    mutationFn: postLogout,
    onSuccess: () => {
      // Do NOT call clearAll() here — Zustand persist would fire a PUT to
      // /app-data/... after the server session is already destroyed → 401.
      // Any stale in-memory DynDNS entries are harmless: the next login
      // triggers rehydrate() which overwrites the store with user-scoped data.
      setTotpRequired(false)
      queryClient.setQueryData(['auth', 'me'], null)
      queryClient.clear()
    },
  })

  const setupMutation = useMutation({
    mutationFn: postSetup,
    onSuccess: (data) => {
      queryClient.setQueryData(['auth', 'me'], data)
    },
  })

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    setupRequired,
    login: loginMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    loginError: loginMutation.error?.message ?? null,
    isLoggingIn: loginMutation.isPending,
    totpRequired,
    verifyTotp: totpVerifyMutation.mutateAsync,
    isTotpVerifying: totpVerifyMutation.isPending,
    totpError: totpVerifyMutation.error?.message ?? null,
    setup: setupMutation.mutateAsync,
    isSettingUp: setupMutation.isPending,
    setupError: setupMutation.error?.message ?? null,
  }
}
