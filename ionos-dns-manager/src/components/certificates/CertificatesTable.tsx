import { useState, useMemo } from 'react'
import { Search, ArrowUpDown, ChevronRight, RefreshCw } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { certKeys } from '@/hooks/useCertificates'
import type { Certificate } from '@/types/ssl'
import { CertificateDetailSheet } from './CertificateDetailSheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface CertificatesTableProps {
  certificates: Certificate[]
  totalCount: number
}

type SortDir = 'asc' | 'desc'

function statusBadge(status: string) {
  switch (status) {
    case 'ACTIVE':
      return (
        <Badge className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
          Active
        </Badge>
      )
    case 'PENDING':
      return (
        <Badge variant="secondary" className="text-xs bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
          Pending
        </Badge>
      )
    case 'EXPIRED':
      return (
        <Badge variant="destructive" className="text-xs">
          Expired
        </Badge>
      )
    case 'REVOKED':
      return (
        <Badge variant="outline" className="text-xs">
          Revoked
        </Badge>
      )
    case 'FAILED':
      return (
        <Badge variant="destructive" className="text-xs">
          Failed
        </Badge>
      )
    default:
      return (
        <Badge variant="secondary" className="text-xs">
          {status}
        </Badge>
      )
  }
}

function formatCertType(type: string) {
  return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    .replace('Ssl', 'SSL')
    .replace('Secure Site', 'Secure Site')
}

export function CertificatesTable({ certificates, totalCount }: CertificatesTableProps) {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [selectedCertId, setSelectedCertId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return certificates
      .filter((c) => c.commonName.toLowerCase().includes(q))
      .sort((a, b) =>
        sortDir === 'asc'
          ? a.commonName.localeCompare(b.commonName)
          : b.commonName.localeCompare(a.commonName)
      )
  }, [certificates, search, sortDir])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await queryClient.invalidateQueries({ queryKey: certKeys.all })
    setIsRefreshing(false)
  }

  return (
    <>
      <div className="space-y-3">
        {/* Toolbar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Filter certificates…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8"
            />
          </div>
          <span className="text-sm text-muted-foreground ml-auto">
            {filtered.length} / {totalCount} certificates
          </span>
          <Tooltip>
            <TooltipTrigger render={
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
                <span className="ml-1 hidden sm:inline">Refresh</span>
              </Button>
            } />
            <TooltipContent>Reload certificates list</TooltipContent>
          </Tooltip>
        </div>

        {/* Table */}
        <div className="rounded-md border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">
                  <button
                    className="inline-flex items-center gap-1 hover:text-foreground text-muted-foreground"
                    onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                  >
                    Common Name
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Type</th>
                <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
                <th className="text-left px-4 py-2.5 font-medium text-muted-foreground hidden md:table-cell">Valid Until</th>
                <th className="text-right px-4 py-2.5 font-medium text-muted-foreground"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-muted-foreground text-sm">
                    No certificates match your search
                  </td>
                </tr>
              ) : (
                filtered.map((cert) => (
                  <tr
                    key={cert.id}
                    className="border-t hover:bg-muted/30 cursor-pointer transition-colors"
                    onClick={() => setSelectedCertId(cert.id)}
                  >
                    <td className="px-4 py-3 font-medium">{cert.commonName}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="text-xs">
                        {formatCertType(cert.certificateType)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">{statusBadge(cert.status)}</td>
                    <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">
                      {cert.validUntil
                        ? new Date(cert.validUntil).toLocaleDateString('de-DE', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ChevronRight className="h-4 w-4 text-muted-foreground inline" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCertId && (
        <CertificateDetailSheet
          certificateId={selectedCertId}
          open={!!selectedCertId}
          onOpenChange={(open) => { if (!open) setSelectedCertId(null) }}
        />
      )}
    </>
  )
}
