import { Globe2, KeyRound, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDomains } from '@/hooks/useDomains'
import { useApiKeyStore } from '@/store/apiKeyStore'
import { DomainsTable } from '@/components/domains/DomainsTable'
import { ZoneTableSkeleton } from '@/components/common/SkeletonLoader'
import { EmptyState } from '@/components/common/EmptyState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { ApiError } from '@/types/dns'

export function Domains() {
  const { isConfigured } = useApiKeyStore()
  const { data, isLoading, isError, error, refetch } = useDomains()

  if (!isConfigured) {
    return (
      <div className="max-w-lg">
        <h1 className="text-2xl font-bold mb-6">Domains</h1>
        <Alert>
          <KeyRound className="h-4 w-4" />
          <AlertTitle>API Key Required</AlertTitle>
          <AlertDescription className="mt-2">
            You need to configure your IONOS API credentials before viewing domains.{' '}
            <Link to="/settings" className="text-primary underline">
              Go to Settings
            </Link>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const apiError = error as ApiError | null

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Domains</h1>
        <p className="text-sm text-muted-foreground mt-1">
          View all registered domains in your IONOS account.
        </p>
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Failed to load domains</AlertTitle>
          <AlertDescription className="flex items-center justify-between gap-4">
            <span>
              {apiError?.message ?? 'Unknown error'}
              {apiError?.status === 401 && (
                <span>
                  {' '}&mdash;{' '}
                  <Link to="/settings" className="underline">
                    Check your API key
                  </Link>
                </span>
              )}
            </span>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isLoading && <ZoneTableSkeleton />}

      {!isLoading && !isError && data && data.domains.length === 0 && (
        <EmptyState
          icon={Globe2}
          title="No domains found"
          description="No domains were found in your IONOS account."
          action={{
            label: 'Refresh',
            onClick: () => void refetch(),
          }}
        />
      )}

      {!isLoading && !isError && data && data.domains.length > 0 && (
        <DomainsTable domains={data.domains} totalCount={data.count} />
      )}
    </div>
  )
}
