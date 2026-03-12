import { apiClient } from './client'
import type { DnsRecord, CreateRecordPayload, UpdateRecordPayload } from '@/types/dns'

export const recordsApi = {
  // IONOS POST /records expects an array
  createRecord: async (
    zoneId: string,
    payload: CreateRecordPayload
  ): Promise<DnsRecord[]> => {
    const { data } = await apiClient.post<DnsRecord[]>(
      `/zones/${zoneId}/records`,
      [payload]
    )
    return data
  },

  updateRecord: async (
    zoneId: string,
    recordId: string,
    payload: UpdateRecordPayload
  ): Promise<DnsRecord> => {
    const { data } = await apiClient.put<DnsRecord>(
      `/zones/${zoneId}/records/${recordId}`,
      payload
    )
    return data
  },

  deleteRecord: async (zoneId: string, recordId: string): Promise<void> => {
    await apiClient.delete(`/zones/${zoneId}/records/${recordId}`)
  },

  // No bulk delete endpoint — parallel requests
  bulkDeleteRecords: async (
    zoneId: string,
    recordIds: string[]
  ): Promise<void> => {
    await Promise.all(
      recordIds.map((id) =>
        apiClient.delete(`/zones/${zoneId}/records/${id}`)
      )
    )
  },
}
