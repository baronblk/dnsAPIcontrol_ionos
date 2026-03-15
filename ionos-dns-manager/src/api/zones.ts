import { apiClient } from './client'
import type { Zone, ZoneDetails, DnsRecord } from '@/types/dns'

export const zonesApi = {
  listZones: async (): Promise<Zone[]> => {
    const { data } = await apiClient.get<Zone[]>('/zones')
    return data
  },

  getZone: async (zoneId: string): Promise<ZoneDetails> => {
    const { data } = await apiClient.get<ZoneDetails>(`/zones/${zoneId}`)
    return data
  },

  updateZone: async (zoneId: string, records: DnsRecord[]): Promise<void> => {
    await apiClient.put(`/zones/${zoneId}`, records)
  },
}
