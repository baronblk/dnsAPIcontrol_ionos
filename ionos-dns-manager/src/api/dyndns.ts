import { apiClient } from './client'
import type { DynDnsRequest, DynDnsResponse } from '@/types/dns'

export const dyndnsApi = {
  createDynDns: async (payload: DynDnsRequest): Promise<DynDnsResponse> => {
    const { data } = await apiClient.post<DynDnsResponse>('/dyndns', payload)
    return data
  },

  updateDynDns: async (
    bulkId: string,
    payload: DynDnsRequest
  ): Promise<void> => {
    await apiClient.put(`/dyndns/${bulkId}`, payload)
  },

  deleteDynDns: async (bulkId: string): Promise<void> => {
    await apiClient.delete(`/dyndns/${bulkId}`)
  },

  disableAll: async (): Promise<void> => {
    await apiClient.delete('/dyndns')
  },
}
