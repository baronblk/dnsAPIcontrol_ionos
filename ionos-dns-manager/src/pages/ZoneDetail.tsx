import { useParams, Link } from 'react-router-dom'
import { Copy, AlertTriangle, Database } from 'lucide-react'
import { toast } from 'sonner'
import { useZone } from '@/hooks/useZones'
import { RecordsTable } from '@/components/records/RecordsTable'
import { SubdomainDialog } from '@/components/records/SubdomainDialog'
import { RecordTableSkeleton } from '@/components/common/SkeletonLoader'
import { EmptyState } from '@/components/common/EmptyState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import type { ApiError } from '@/types/dns'

export function ZoneDetail() {
  const { zoneId } = useParams<{ zoneId: string }>()
  const { data: zone, isLoading, isError, error, refetch } = useZone(zoneId!)
  const apiError = error as ApiError | null

  const copyId = () => {
    void navigator.clipboard.writeText(zoneId ?? '')
    toast.success('Zone ID copied')
  }

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>
              Dashboard
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>
              {zone?.name ?? zoneId}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Zone header */}
      {zone && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{zone.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className="font-mono text-xs">
                {zone.type}
              </Badge>
              <Tooltip>
                <TooltipTrigger render={
                  <button
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors font-mono"
                    onClick={copyId}
                  >
                    {zone.id.slice(0, 8)}…
                    <Copy className="h-3 w-3" />
                  </button>
                } />
                <TooltipContent>Copy zone ID</TooltipContent>
              </Tooltip>
            </div>
          </div>
          <SubdomainDialog zoneId={zoneId!} zoneName={zone.name} />
        </div>
      )}

      {/* Error */}
      {isError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Failed to load zone</AlertTitle>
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

      {/* Loading */}
      {isLoading && (
        <div className="space-y-4">
          <div className="h-8 bg-muted rounded w-48 animate-pulse" />
          <RecordTableSkeleton />
        </div>
      )}

      {/* Records */}
      {!isLoading && !isError && zone && (
        <>
          {zone.records.length === 0 ? (
            <EmptyState
              icon={Database}
              title="No records"
              description="This zone has no DNS records yet. Add one to get started."
            />
          ) : (
            <RecordsTable
              records={zone.records}
              zoneId={zoneId!}
              zoneName={zone.name}
            />
          )}
        </>
      )}
    </div>
  )
}
