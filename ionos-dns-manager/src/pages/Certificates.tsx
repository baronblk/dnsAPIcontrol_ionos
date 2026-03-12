import { useState } from 'react'
import { ShieldCheck, KeyRound, AlertTriangle, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCertificates, useCertificateQuota } from '@/hooks/useCertificates'
import { useApiKeyStore } from '@/store/apiKeyStore'
import { CertificatesTable } from '@/components/certificates/CertificatesTable'
import { CreateCertificateDialog } from '@/components/certificates/CreateCertificateDialog'
import { ZoneTableSkeleton } from '@/components/common/SkeletonLoader'
import { EmptyState } from '@/components/common/EmptyState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import type { ApiError } from '@/types/dns'

export function Certificates() {
  const { isConfigured } = useApiKeyStore()
  const { data, isLoading, isError, error, refetch } = useCertificates()
  const { data: quota } = useCertificateQuota()
  const [showCreate, setShowCreate] = useState(false)

  if (!isConfigured) {
    return (
      <div className="max-w-lg">
        <h1 className="text-2xl font-bold mb-6">SSL Certificates</h1>
        <Alert>
          <KeyRound className="h-4 w-4" />
          <AlertTitle>API Key Required</AlertTitle>
          <AlertDescription className="mt-2">
            You need to configure your IONOS API credentials before viewing certificates.{' '}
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
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">SSL Certificates</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage SSL certificates in your IONOS account.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {quota && (
            <Badge variant="outline" className="text-xs">
              {quota.used} / {quota.total} used
            </Badge>
          )}
          <Tooltip>
            <TooltipTrigger render={
              <Button size="sm" onClick={() => setShowCreate(true)}>
                <Plus className="h-4 w-4 mr-1" />
                New Certificate
              </Button>
            } />
            <TooltipContent>Request a new SSL certificate</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Failed to load certificates</AlertTitle>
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

      {!isLoading && !isError && data && data.certificates.length === 0 && (
        <EmptyState
          icon={ShieldCheck}
          title="No certificates found"
          description="No SSL certificates were found in your IONOS account."
          action={{
            label: 'New Certificate',
            onClick: () => setShowCreate(true),
          }}
        />
      )}

      {!isLoading && !isError && data && data.certificates.length > 0 && (
        <CertificatesTable certificates={data.certificates} totalCount={data.total} />
      )}

      <CreateCertificateDialog open={showCreate} onOpenChange={setShowCreate} />
    </div>
  )
}
