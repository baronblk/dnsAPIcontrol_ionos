import { useQuery, useQueryClient } from '@tanstack/react-query'
import { zonesApi } from '@/api/zones'

export const zoneKeys = {
  all: ['zones'] as const,
  list: () => [...zoneKeys.all, 'list'] as const,
  detail: (id: string) => [...zoneKeys.all, 'detail', id] as const,
}

export function useZones() {
  return useQuery({
    queryKey: zoneKeys.list(),
    queryFn: zonesApi.listZones,
    staleTime: 5 * 60 * 1000,
  })
}

export function useZone(zoneId: string) {
  return useQuery({
    queryKey: zoneKeys.detail(zoneId),
    queryFn: () => zonesApi.getZone(zoneId),
    staleTime: 60 * 1000,
    enabled: !!zoneId,
  })
}

export function useRefreshZones() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: zoneKeys.list() })
}
