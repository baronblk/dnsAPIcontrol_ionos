import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useDynDnsStore } from '@/store/dyndnsStore'

export interface AuthUser {
  id: number
  username: string
  role: 'admin' | 'user'
}

async function fetchMe(): Promise<AuthUser | null> {
  const res = await fetch('/auth/me')
  if (res.status === 401) return null
  if (!res.ok) throw new Error('Failed to fetch user')
  return res.json() as Promise<AuthUser>
}

async function postLogin(credentials: { username: string; password: string }): Promise<AuthUser> {
  const res = await fetch('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })
  if (!res.ok) {
    const body = await res.json() as { error?: string }
    throw new Error(body.error ?? 'Login failed')
  }
  return res.json() as Promise<AuthUser>
}

async function postLogout(): Promise<void> {
  await fetch('/auth/logout', { method: 'POST' })
}

export function useAuth() {
  const queryClient = useQueryClient()

  const { data: user, isLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: fetchMe,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  // Rehydrate the DynDNS store as soon as we know the user is authenticated
  // (covers both initial page load with a live session and post-login).
  useEffect(() => {
    if (user) void useDynDnsStore.persist.rehydrate()
  }, [user])

  const loginMutation = useMutation({
    mutationFn: postLogin,
    onSuccess: (data) => {
      queryClient.setQueryData(['auth', 'me'], data)
      // Load the DynDNS store from server now that we have an authenticated session.
      void useDynDnsStore.persist.rehydrate()
    },
  })

  const logoutMutation = useMutation({
    mutationFn: postLogout,
    onSuccess: () => {
      // Clear persisted DynDNS data from memory before wiping the query cache,
      // so no stale entries from the previous user session remain in the store.
      useDynDnsStore.getState().clearAll()
      queryClient.setQueryData(['auth', 'me'], null)
      queryClient.clear()
    },
  })

  return {
    user: user ?? null,
    isLoading,
    isAuthenticated: !!user,
    login: loginMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    loginError: loginMutation.error?.message ?? null,
    isLoggingIn: loginMutation.isPending,
  }
}
