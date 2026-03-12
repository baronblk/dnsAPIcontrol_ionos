import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { apiKeySchema, type ApiKeyFormValues } from '@/utils/validation'
import { useApiKeyStore } from '@/store/apiKeyStore'
import { zonesApi } from '@/api/zones'
import { ConnectionStatus } from './ConnectionStatus'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ApiError } from '@/types/dns'

type TestStatus = 'connected' | 'disconnected' | 'untested' | 'loading'

export function ApiKeyForm() {
  const { prefix, secret, setApiKey, clearApiKey, isConfigured } = useApiKeyStore()
  const [showSecret, setShowSecret] = useState(false)
  const [testStatus, setTestStatus] = useState<TestStatus>(
    isConfigured ? 'untested' : 'untested'
  )
  const [testError, setTestError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ApiKeyFormValues>({
    resolver: zodResolver(apiKeySchema),
    defaultValues: { prefix, secret },
  })

  const onSave = (values: ApiKeyFormValues) => {
    setApiKey(values.prefix, values.secret)
    setTestStatus('untested')
    setTestError(null)
  }

  const onTest = handleSubmit(async (values) => {
    setApiKey(values.prefix, values.secret)
    setTestStatus('loading')
    setTestError(null)
    try {
      await zonesApi.listZones()
      setTestStatus('connected')
    } catch (err) {
      const e = err as ApiError
      setTestStatus('disconnected')
      setTestError(e.message ?? 'Connection test failed')
    }
  })

  const onClear = () => {
    clearApiKey()
    setTestStatus('untested')
    setTestError(null)
  }

  return (
    <form onSubmit={handleSubmit(onSave)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="prefix">API Key Prefix</Label>
        <Input
          id="prefix"
          placeholder="e.g. abc123def456"
          {...register('prefix')}
        />
        {errors.prefix && (
          <p className="text-xs text-destructive">{errors.prefix.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="secret">API Secret</Label>
        <div className="relative">
          <Input
            id="secret"
            type={showSecret ? 'text' : 'password'}
            placeholder="Your secret key"
            className="pr-10"
            {...register('secret')}
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => setShowSecret((v) => !v)}
            tabIndex={-1}
          >
            {showSecret ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        {errors.secret && (
          <p className="text-xs text-destructive">{errors.secret.message}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <Button type="submit" disabled={isSubmitting}>
          Save Credentials
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onTest}
          disabled={testStatus === 'loading'}
        >
          {testStatus === 'loading' ? 'Testing…' : 'Test Connection'}
        </Button>
        {isConfigured && (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={onClear}
          >
            Clear Credentials
          </Button>
        )}
      </div>

      {testStatus !== 'untested' && (
        <div className="pt-1">
          <ConnectionStatus status={testStatus} />
          {testError && (
            <p className="text-xs text-destructive mt-1">{testError}</p>
          )}
        </div>
      )}
    </form>
  )
}
