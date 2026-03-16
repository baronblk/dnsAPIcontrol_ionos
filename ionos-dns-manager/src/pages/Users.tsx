import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Plus, Trash2, ShieldCheck, KeyRound, ShieldOff } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useUsers, useCreateUser, useUpdateUserRole, useDeleteUser, useDisableUserTotp } from '@/hooks/useUsers'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'

// ── Create-User-Dialog ───────────────────────────────────────────────────────

interface CreateUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function CreateUserDialog({ open, onOpenChange }: CreateUserDialogProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<'admin' | 'user'>('user')
  const [clientError, setClientError] = useState<string | null>(null)

  const createMutation = useCreateUser()

  const reset = () => {
    setUsername('')
    setPassword('')
    setConfirmPassword('')
    setRole('user')
    setClientError(null)
  }

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) reset()
    onOpenChange(isOpen)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setClientError(null)

    if (username.trim().length < 3) {
      setClientError('Username must be at least 3 characters')
      return
    }
    if (password.length < 12) {
      setClientError('Password must be at least 12 characters')
      return
    }
    if (password !== confirmPassword) {
      setClientError('Passwords do not match')
      return
    }

    try {
      await createMutation.mutateAsync({ username: username.trim(), password, role })
      handleClose(false)
    } catch {
      // error shown via toast in mutation
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>New User</DialogTitle>
          <DialogDescription>
            Create a new user account. The user can set their IONOS API credentials after login.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => { void handleSubmit(e) }} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="new-user-username">Username</Label>
            <Input
              id="new-user-username"
              autoComplete="off"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={createMutation.isPending}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-user-password">
              Password
              <span className="ml-1 font-normal text-muted-foreground text-xs">(min. 12 characters)</span>
            </Label>
            <Input
              id="new-user-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={createMutation.isPending}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-user-confirm">Confirm Password</Label>
            <Input
              id="new-user-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={createMutation.isPending}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-user-role">Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as 'admin' | 'user')}>
              <SelectTrigger id="new-user-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {clientError && (
            <p className="text-sm text-destructive" role="alert">{clientError}</p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleClose(false)}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <LoadingSpinner size="sm" />
                  Creating…
                </span>
              ) : (
                'Create User'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Delete-Confirmation-Dialog ───────────────────────────────────────────────

interface DeleteConfirmDialogProps {
  username: string | null
  onConfirm: () => void
  onCancel: () => void
  isPending: boolean
}

function DeleteConfirmDialog({ username, onConfirm, onCancel, isPending }: DeleteConfirmDialogProps) {
  return (
    <Dialog open={username !== null} onOpenChange={(open) => { if (!open) onCancel() }}>
      <DialogContent className="sm:max-w-sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Delete user?</DialogTitle>
          <DialogDescription>
            User <strong className="text-foreground">{username}</strong> will be permanently
            deleted. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isPending}>
            {isPending ? (
              <span className="flex items-center gap-2">
                <LoadingSpinner size="sm" />
                Deleting…
              </span>
            ) : (
              'Delete'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Disable-2FA-Confirmation-Dialog ─────────────────────────────────────────

interface DisableTotpDialogProps {
  username: string | null
  onConfirm: () => void
  onCancel: () => void
  isPending: boolean
}

function DisableTotpDialog({ username, onConfirm, onCancel, isPending }: DisableTotpDialogProps) {
  return (
    <Dialog open={username !== null} onOpenChange={(open) => { if (!open) onCancel() }}>
      <DialogContent className="sm:max-w-sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Disable 2FA?</DialogTitle>
          <DialogDescription>
            This will disable two-factor authentication for{' '}
            <strong className="text-foreground">{username}</strong>.
            The user will be able to log in with password only.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isPending}>
            {isPending ? (
              <span className="flex items-center gap-2">
                <LoadingSpinner size="sm" />
                Disabling…
              </span>
            ) : (
              'Disable 2FA'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Main Page ────────────────────────────────────────────────────────────────

export function Users() {
  const { user } = useAuth()
  const { data: users, isLoading } = useUsers()
  const updateRoleMutation = useUpdateUserRole()
  const deleteMutation = useDeleteUser()
  const disableTotpMutation = useDisableUserTotp()

  const [createOpen, setCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; username: string } | null>(null)
  const [disableTotpTarget, setDisableTotpTarget] = useState<{ id: number; username: string } | null>(null)

  // Redirect non-admins
  if (!isLoading && user?.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  const handleRoleChange = (id: number, newRole: 'admin' | 'user') => {
    void updateRoleMutation.mutateAsync({ id, role: newRole })
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
    } finally {
      setDeleteTarget(null)
    }
  }

  const handleDisableTotpConfirm = async () => {
    if (!disableTotpTarget) return
    try {
      await disableTotpMutation.mutateAsync(disableTotpTarget.id)
    } finally {
      setDisableTotpTarget(null)
    }
  }

  const formatDate = (ts: number) =>
    new Date(ts * 1000).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage user accounts and roles
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New User
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>
            {isLoading ? 'Loading…' : `${users?.length ?? 0} user${users?.length !== 1 ? 's' : ''}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Username</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>API Key</TableHead>
                  <TableHead>2FA</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.map((u) => {
                  const isSelf = u.id === user?.id
                  const isUpdatingRole = updateRoleMutation.isPending && updateRoleMutation.variables?.id === u.id

                  return (
                    <TableRow key={u.id}>
                      {/* Username */}
                      <TableCell className="pl-6">
                        <span className="font-mono text-sm">{u.username}</span>
                        {isSelf && (
                          <Badge variant="outline" className="ml-2 text-xs">you</Badge>
                        )}
                      </TableCell>

                      {/* Role */}
                      <TableCell>
                        {isSelf ? (
                          // Cannot change own role
                          <Badge variant={u.role === 'admin' ? 'default' : 'secondary'}>
                            {u.role}
                          </Badge>
                        ) : (
                          <Select
                            value={u.role}
                            onValueChange={(v) => handleRoleChange(u.id, v as 'admin' | 'user')}
                            disabled={isUpdatingRole}
                          >
                            <SelectTrigger className="h-7 w-24 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">user</SelectItem>
                              <SelectItem value="admin">admin</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </TableCell>

                      {/* API Key status */}
                      <TableCell>
                        {u.hasCredentials ? (
                          <span className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {u.ionos_api_prefix ?? 'set'}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <KeyRound className="h-3.5 w-3.5" />
                            not set
                          </span>
                        )}
                      </TableCell>

                      {/* 2FA status */}
                      <TableCell>
                        {u.totpEnabled ? (
                          <button
                            className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 hover:text-destructive transition-colors"
                            title="2FA enabled — click to disable"
                            onClick={() => setDisableTotpTarget({ id: u.id, username: u.username })}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            on
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      {/* Created date */}
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDate(u.created_at)}
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="pr-4">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          disabled={isSelf || deleteMutation.isPending}
                          title={isSelf ? 'Cannot delete your own account' : `Delete ${u.username}`}
                          onClick={() => {
                            if (!isSelf) setDeleteTarget({ id: u.id, username: u.username })
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}

                {users?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground text-sm">
                      No users found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CreateUserDialog open={createOpen} onOpenChange={setCreateOpen} />

      <DeleteConfirmDialog
        username={deleteTarget?.username ?? null}
        onConfirm={() => { void handleDeleteConfirm() }}
        onCancel={() => setDeleteTarget(null)}
        isPending={deleteMutation.isPending}
      />

      <DisableTotpDialog
        username={disableTotpTarget?.username ?? null}
        onConfirm={() => { void handleDisableTotpConfirm() }}
        onCancel={() => setDisableTotpTarget(null)}
        isPending={disableTotpMutation.isPending}
      />
    </div>
  )
}
