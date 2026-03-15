import { useState, useMemo } from 'react'
import { Search, ArrowUpDown, ChevronRight, RefreshCw } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { domainKeys } from '@/hooks/useDomains'
import type { Domain } from '@/types/domains'
import { DomainDetailSheet } from './DomainDetailSheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface DomainsTableProps {
  domains: Domain[]
  totalCount: number
}

type SortDir = 'asc' | 'desc'

function getStatusLabel(domain: Domain): string | null {
  if (domain.pendingProvisioning) return 'Provisioning'
  return null
}

export function DomainsTable({ domains, totalCount }: DomainsTableProps) {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [selectedDomainId, setSelectedDomainId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return domains
      .filter((d) => d.name.toLowerCase().includes(q))
      .sort((a, b) =>
        sortDir === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name)
      )
  }, [domains, search, sortDir])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await queryClient.invalidateQueries({ queryKey: domainKeys.all })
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
              placeholder="Filter domains…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8"
            />
          </div>
          <span className="text-sm text-muted-foreground ml-auto">
            {filtered.length} / {totalCount} domains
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
            <TooltipContent>Reload domains list</TooltipContent>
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
                    Domain Name
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">TLD</th>
                <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
                <th className="text-right px-4 py-2.5 font-medium text-muted-foreground"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-muted-foreground text-sm">
                    No domains match your search
                  </td>
                </tr>
              ) : (
                filtered.map((domain) => {
                  const status = getStatusLabel(domain)
                  return (
                    <tr
                      key={domain.id}
                      className="border-t hover:bg-muted/30 cursor-pointer transition-colors"
                      onClick={() => setSelectedDomainId(domain.id)}
                    >
                      <td className="px-4 py-3 font-medium">
                        {domain.name}
                        {domain.encodedName && domain.encodedName !== domain.name && (
                          <span className="block text-xs text-muted-foreground font-mono">
                            {domain.encodedName}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="text-xs font-mono uppercase">
                          .{domain.tld}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {status ? (
                          <Badge variant="secondary" className="text-xs">
                            {status}
                          </Badge>
                        ) : (
                          <Badge className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            Active
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ChevronRight className="h-4 w-4 text-muted-foreground inline" />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedDomainId && (
        <DomainDetailSheet
          domainId={selectedDomainId}
          open={!!selectedDomainId}
          onOpenChange={(open) => { if (!open) setSelectedDomainId(null) }}
        />
      )}
    </>
  )
}
