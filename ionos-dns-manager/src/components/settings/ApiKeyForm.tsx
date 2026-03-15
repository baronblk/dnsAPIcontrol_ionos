import { useState } from 'react'
import { zonesApi } from '@/api/zones'
import { ConnectionStatus } from './ConnectionStatus'
import { useApiKeyStore } from '@/store/apiKeyStore'
import { Button } from '@/components/ui/button'
import type { ApiError } from '@/types/dns'

type TestStatus = 'connected' | 'disconnected' | 'untested' | 'loading'

export function ConnectionTest() {
  const { connectionStatus, setConnectionStatus } = useApiKeyStore()
  const [testStatus, setTestStatus] = useState<TestStatus>(
    connectionStatus === 'untested' ? 'untested' : connectionStatus
  )
  const [testError, setTestError] = useState<string | null>(null)

  const onTest = async () => {
    setTestStatus('loading')
    setTestError(null)
    try {
      await zonesApi.listZones()
      setTestStatus('connected')
      setConnectionStatus('connected')
    } catch (err) {
      const e = err as ApiError
      setTestStatus('disconnected')
      setConnectionStatus('disconnected')
      setTestError(e.message ?? 'Connection test failed')
    }
  }

  return (
    <div className="space-y-4">
      <Button
        type="button"
        variant="outline"
        onClick={() => void onTest()}
        disabled={testStatus === 'loading'}
      >
        {testStatus === 'loading' ? 'Testing…' : 'Test Connection'}
      </Button>

      {testStatus !== 'untested' && (
        <div>
          <ConnectionStatus status={testStatus} />
          {testError && (
            <p className="text-xs text-destructive mt-1">{testError}</p>
          )}
        </div>
      )}
    </div>
  )
}
