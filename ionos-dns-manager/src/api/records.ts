import { apiClient } from './client'
import type { DnsRecord, CreateRecordPayload, UpdateRecordPayload } from '@/types/dns'

export interface BulkDeleteResult {
  succeeded: string[]
  failed: string[]
}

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
    try {
      await apiClient.delete(`/zones/${zoneId}/records/${recordId}`)
    } catch (err: unknown) {
      // 404 means the record is already gone — treat as success (idempotent delete)
      if (typeof err === 'object' && err !== null && (err as { status?: number }).status === 404) return
      throw err
    }
  },

  // No bulk delete endpoint — parallel requests with partial failure handling
  bulkDeleteRecords: async (
    zoneId: string,
    recordIds: string[]
  ): Promise<BulkDeleteResult> => {
    const results = await Promise.allSettled(
      recordIds.map((id) =>
        apiClient.delete(`/zones/${zoneId}/records/${id}`)
          .then(() => id)
          .catch((err: unknown) => {
            // 404 means the record is already gone — treat as success (idempotent delete)
            if (typeof err === 'object' && err !== null && (err as { status?: number }).status === 404) return id
            throw err
          })
      )
    )

    const succeeded: string[] = []
    const failed: string[] = []

    for (const result of results) {
      if (result.status === 'fulfilled') {
        succeeded.push(result.value)
      } else {
        failed.push(result.reason?.message ?? 'Unknown error')
      }
    }

    if (failed.length > 0 && succeeded.length === 0) {
      throw new Error(`All ${failed.length} deletions failed`)
    }

    return { succeeded, failed }
  },
}
