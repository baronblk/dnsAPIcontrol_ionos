import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Globe } from 'lucide-react'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'

export function Setup() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [clientError, setClientError] = useState<string | null>(null)
  const { user, setupRequired, isLoading, setup, isSettingUp, setupError } = useAuth()
  const navigate = useNavigate()

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <LoadingSpinner />
      </div>
    )
  }

  if (user) {
    navigate('/', { replace: true })
    return null
  }

  if (!setupRequired && !isLoading && !user) {
    navigate('/login', { replace: true })
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setClientError(null)

    if (password.length < 12) {
      setClientError('Password must be at least 12 characters')
      return
    }

    if (password !== confirmPassword) {
      setClientError('Passwords do not match')
      return
    }

    try {
      await setup({ username, password })
      navigate('/', { replace: true })
    } catch {
      // error displayed via setupError
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Globe className="h-6 w-6 text-primary" />
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create Admin Account</CardTitle>
            <CardDescription>Set up your administrator credentials for first access.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => { void handleSubmit(e) }} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="setup-username">Username</Label>
                <Input
                  id="setup-username"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isSettingUp}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="setup-password">Password</Label>
                <Input
                  id="setup-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSettingUp}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="setup-password-confirm">Confirm Password</Label>
                <Input
                  id="setup-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isSettingUp}
                  required
                />
              </div>
              {(clientError ?? setupError) && (
                <p className="text-sm text-destructive" role="alert">
                  {clientError ?? setupError}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={isSettingUp}>
                {isSettingUp ? 'Creating account…' : 'Create admin account'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
