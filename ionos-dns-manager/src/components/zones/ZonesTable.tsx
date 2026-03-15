import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, ArrowUpDown, ChevronRight, Search } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { zoneKeys } from '@/hooks/useZones'
import type { Zone } from '@/types/dns'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface ZonesTableProps {
  zones: Zone[]
}

type SortDir = 'asc' | 'desc'

export function ZonesTable({ zones }: ZonesTableProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [isRefreshing, setIsRefreshing] = useState(false)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return zones
      .filter((z) => z.name.toLowerCase().includes(q))
      .sort((a, b) =>
        sortDir === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name)
      )
  }, [zones, search, sortDir])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await queryClient.invalidateQueries({ queryKey: zoneKeys.list() })
    setIsRefreshing(false)
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter zones…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8"
          />
        </div>
        <span className="text-sm text-muted-foreground ml-auto">
          {filtered.length} / {zones.length} zones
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
          <TooltipContent>Reload DNS zones</TooltipContent>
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
                  Zone Name
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Type</th>
              <th className="text-right px-4 py-2.5 font-medium text-muted-foreground"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={3} className="text-center py-8 text-muted-foreground text-sm">
                  No zones match your search
                </td>
              </tr>
            ) : (
              filtered.map((zone) => (
                <tr
                  key={zone.id}
                  className="border-t hover:bg-muted/30 cursor-pointer transition-colors"
                  onClick={() => navigate(`/zones/${zone.id}`)}
                >
                  <td className="px-4 py-3 font-medium">{zone.name}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-xs font-mono">
                      {zone.type}
                    </Badge>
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
  )
}
