import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface AdminUser {
  id: number
  username: string
  role: 'admin' | 'user'
  ionos_api_prefix: string | null
  hasCredentials: boolean
  totpEnabled: boolean
  created_at: number
  updated_at: number
}

async function fetchUsers(): Promise<AdminUser[]> {
  const res = await fetch('/admin/users')
  if (!res.ok) throw new Error('Failed to load users')
  return res.json() as Promise<AdminUser[]>
}

export function useUsers() {
  return useQuery({ queryKey: ['admin', 'users'], queryFn: fetchUsers })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: { username: string; password: string; role: 'admin' | 'user' }) => {
      const res = await fetch('/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const body = await res.json() as { error?: string }
        throw new Error(body.error ?? 'Failed to create user')
      }
      return res.json() as Promise<AdminUser>
    },
    onSuccess: () => {
      toast.success('User created')
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateUserRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, role }: { id: number; role: 'admin' | 'user' }) => {
      const res = await fetch(`/admin/users/${id}/role`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      })
      if (!res.ok) {
        const body = await res.json() as { error?: string }
        throw new Error(body.error ?? 'Failed to update role')
      }
    },
    onSuccess: () => {
      toast.success('Role updated')
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/admin/users/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        const body = await res.json() as { error?: string }
        throw new Error(body.error ?? 'Failed to delete user')
      }
    },
    onSuccess: () => {
      toast.success('User deleted')
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDisableUserTotp() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/admin/users/${id}/totp`, { method: 'DELETE' })
      if (!res.ok) {
        const body = await res.json() as { error?: string }
        throw new Error(body.error ?? 'Failed to disable 2FA')
      }
    },
    onSuccess: () => {
      toast.success('2FA disabled for user')
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
