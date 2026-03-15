import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { KeyRound, User, ShieldCheck, Eye, EyeOff, ExternalLink } from 'lucide-react'

interface ProfileData {
  id: number
  username: string
  role: 'admin' | 'user'
  ionos_api_prefix: string | null
  hasSecret: boolean
}

async function fetchProfile(): Promise<ProfileData> {
  const res = await fetch('/profile')
  if (!res.ok) throw new Error('Failed to load profile')
  return res.json() as Promise<ProfileData>
}

export function Profile() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { data: profile, isLoading } = useQuery({ queryKey: ['profile'], queryFn: fetchProfile })

  const [prefix, setPrefix] = useState('')
  const [secret, setSecret] = useState('')
  const [showSecret, setShowSecret] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const credentialsMutation = useMutation({
    mutationFn: async (payload: { prefix: string; secret?: string }) => {
      const res = await fetch('/profile/credentials', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const body = await res.json() as { error?: string }
        throw new Error(body.error ?? 'Failed to save credentials')
      }
    },
    onSuccess: () => {
      toast.success('API credentials saved')
      setPrefix('')
      setSecret('')
      void queryClient.invalidateQueries({ queryKey: ['profile'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const passwordMutation = useMutation({
    mutationFn: async (payload: { currentPassword: string; newPassword: string }) => {
      const res = await fetch('/profile/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const body = await res.json() as { error?: string }
        throw new Error(body.error ?? 'Failed to update password')
      }
    },
    onSuccess: () => {
      toast.success('Password updated')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  if (isLoading) return null

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your account and IONOS API credentials
        </p>
      </div>

      {/* Account info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground w-24">Username</span>
            <span className="text-sm font-mono">{profile?.username ?? user?.username}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground w-24">Role</span>
            <Badge variant={profile?.role === 'admin' ? 'default' : 'secondary'}>
              {profile?.role ?? user?.role}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* IONOS API credentials */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            IONOS API Credentials
          </CardTitle>
          <CardDescription>
            Your credentials are stored encrypted on the server and never exposed to the browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {profile?.ionos_api_prefix && (
            <div className="flex items-center gap-2 p-3 rounded-md bg-muted text-sm">
              <ShieldCheck className="h-4 w-4 text-green-500 shrink-0" />
              <span className="text-muted-foreground">Current prefix:</span>
              <code className="font-mono">{profile.ionos_api_prefix}</code>
              {profile.hasSecret && (
                <>
                  <span className="text-muted-foreground">· secret:</span>
                  <code className="font-mono">••••••••</code>
                </>
              )}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              credentialsMutation.mutate({
                prefix,
                secret: secret || undefined,
              })
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="ionos-prefix">
                API Key Prefix
                <span className="ml-1 font-normal text-muted-foreground text-xs">(part before the dot)</span>
              </Label>
              <Input
                id="ionos-prefix"
                placeholder={profile?.ionos_api_prefix ?? 'abc123def'}
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                className="font-mono"
                autoComplete="off"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ionos-secret">
                API Key Secret
                <span className="ml-1 font-normal text-muted-foreground text-xs">
                  (part after the dot{profile?.hasSecret ? ' — leave blank to keep current' : ''})
                </span>
              </Label>
              <div className="relative">
                <Input
                  id="ionos-secret"
                  type={showSecret ? 'text' : 'password'}
                  placeholder={profile?.hasSecret ? '••••••••' : 'your-secret-key'}
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  className="font-mono pr-10"
                  autoComplete="off"
                  required={!profile?.hasSecret}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowSecret((s) => !s)}
                  tabIndex={-1}
                  aria-label={showSecret ? 'Hide secret' : 'Show secret'}
                >
                  {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Button type="submit" disabled={credentialsMutation.isPending}>
                {credentialsMutation.isPending ? 'Saving…' : 'Save Credentials'}
              </Button>
              <a
                href="https://developer.hosting.ionos.de/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                Get API key
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Change password */}
      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Minimum 12 characters required.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (newPassword !== confirmPassword) {
                toast.error('New passwords do not match')
                return
              }
              passwordMutation.mutate({ currentPassword, newPassword })
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="current-pw">Current Password</Label>
              <Input
                id="current-pw"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            <Separator />
            <div className="space-y-1.5">
              <Label htmlFor="new-pw">New Password</Label>
              <Input
                id="new-pw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                minLength={12}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-pw">Confirm New Password</Label>
              <Input
                id="confirm-pw"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <Button type="submit" disabled={passwordMutation.isPending}>
              {passwordMutation.isPending ? 'Updating…' : 'Update Password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
