import { Globe, KeyRound, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useZones } from '@/hooks/useZones'
import { useApiKeyStore } from '@/store/apiKeyStore'
import { ZonesTable } from '@/components/zones/ZonesTable'
import { ZoneTableSkeleton } from '@/components/common/SkeletonLoader'
import { EmptyState } from '@/components/common/EmptyState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { ApiError } from '@/types/dns'

export function Dashboard() {
  const { isConfigured } = useApiKeyStore()
  const { data: zones, isLoading, isError, error, refetch } = useZones()

  if (!isConfigured) {
    return (
      <div className="max-w-lg">
        <h1 className="text-2xl font-bold mb-6">DNS Zones</h1>
        <Alert>
          <KeyRound className="h-4 w-4" />
          <AlertTitle>API Key Required</AlertTitle>
          <AlertDescription className="mt-2">
            You need to configure your IONOS API credentials before viewing zones.{' '}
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
      <h1 className="text-2xl font-bold">DNS Zones</h1>

      {isError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Failed to load zones</AlertTitle>
          <AlertDescription className="flex items-center justify-between gap-4">
            <span>
              {apiError?.message ?? 'Unknown error'}
              {apiError?.status === 401 && (
                <span>
                  {' '}—{' '}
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

      {!isLoading && !isError && zones?.length === 0 && (
        <EmptyState
          icon={Globe}
          title="No zones found"
          description="No DNS zones were found in your IONOS account."
          action={{
            label: 'Refresh',
            onClick: () => void refetch(),
          }}
        />
      )}

      {!isLoading && !isError && zones && zones.length > 0 && (
        <ZonesTable zones={zones} />
      )}
    </div>
  )
}
