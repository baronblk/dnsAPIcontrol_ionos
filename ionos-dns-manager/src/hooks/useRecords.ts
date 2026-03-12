import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { recordsApi } from '@/api/records'
import { zoneKeys } from './useZones'
import type { ZoneDetails, CreateRecordPayload, UpdateRecordPayload, DnsRecord, ApiError } from '@/types/dns'

export function useCreateRecord(zoneId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateRecordPayload) =>
      recordsApi.createRecord(zoneId, payload),

    onMutate: async (newRecord) => {
      await queryClient.cancelQueries({ queryKey: zoneKeys.detail(zoneId) })
      const previousZone = queryClient.getQueryData<ZoneDetails>(
        zoneKeys.detail(zoneId)
      )
      if (previousZone) {
        const optimisticRecord: DnsRecord = {
          id: `temp-${Date.now()}`,
          name: newRecord.name,
          rootName: newRecord.name,
          type: newRecord.type,
          content: newRecord.content,
          ttl: newRecord.ttl,
          disabled: newRecord.disabled ?? false,
          prio: newRecord.prio,
        }
        queryClient.setQueryData<ZoneDetails>(zoneKeys.detail(zoneId), {
          ...previousZone,
          records: [...previousZone.records, optimisticRecord],
        })
      }
      return { previousZone }
    },

    onError: (error: ApiError, _variables, context) => {
      if (context?.previousZone) {
        queryClient.setQueryData(zoneKeys.detail(zoneId), context.previousZone)
      }
      toast.error(error.message ?? 'Failed to create record')
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: zoneKeys.detail(zoneId) })
      toast.success('Record created successfully')
    },
  })
}

export function useUpdateRecord(zoneId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      recordId,
      payload,
    }: {
      recordId: string
      payload: UpdateRecordPayload
    }) => recordsApi.updateRecord(zoneId, recordId, payload),

    onMutate: async ({ recordId, payload }) => {
      await queryClient.cancelQueries({ queryKey: zoneKeys.detail(zoneId) })
      const previousZone = queryClient.getQueryData<ZoneDetails>(
        zoneKeys.detail(zoneId)
      )
      if (previousZone) {
        queryClient.setQueryData<ZoneDetails>(zoneKeys.detail(zoneId), {
          ...previousZone,
          records: previousZone.records.map((r) =>
            r.id === recordId ? { ...r, ...payload } : r
          ),
        })
      }
      return { previousZone }
    },

    onError: (error: ApiError, _variables, context) => {
      if (context?.previousZone) {
        queryClient.setQueryData(zoneKeys.detail(zoneId), context.previousZone)
      }
      toast.error(error.message ?? 'Failed to update record')
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: zoneKeys.detail(zoneId) })
      toast.success('Record updated successfully')
    },
  })
}

export function useDeleteRecord(zoneId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (recordId: string) =>
      recordsApi.deleteRecord(zoneId, recordId),

    onMutate: async (recordId) => {
      await queryClient.cancelQueries({ queryKey: zoneKeys.detail(zoneId) })
      const previousZone = queryClient.getQueryData<ZoneDetails>(
        zoneKeys.detail(zoneId)
      )
      if (previousZone) {
        queryClient.setQueryData<ZoneDetails>(zoneKeys.detail(zoneId), {
          ...previousZone,
          records: previousZone.records.filter((r) => r.id !== recordId),
        })
      }
      return { previousZone }
    },

    onError: (error: ApiError, _variables, context) => {
      if (context?.previousZone) {
        queryClient.setQueryData(zoneKeys.detail(zoneId), context.previousZone)
      }
      toast.error(error.message ?? 'Failed to delete record')
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: zoneKeys.detail(zoneId) })
      toast.success('Record deleted')
    },
  })
}

export function useBulkDeleteRecords(zoneId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (recordIds: string[]) =>
      recordsApi.bulkDeleteRecords(zoneId, recordIds),

    onMutate: async (recordIds) => {
      await queryClient.cancelQueries({ queryKey: zoneKeys.detail(zoneId) })
      const previousZone = queryClient.getQueryData<ZoneDetails>(
        zoneKeys.detail(zoneId)
      )
      if (previousZone) {
        const idSet = new Set(recordIds)
        queryClient.setQueryData<ZoneDetails>(zoneKeys.detail(zoneId), {
          ...previousZone,
          records: previousZone.records.filter((r) => !idSet.has(r.id)),
        })
      }
      return { previousZone }
    },

    onError: (error: ApiError, _variables, context) => {
      if (context?.previousZone) {
        queryClient.setQueryData(zoneKeys.detail(zoneId), context.previousZone)
      }
      toast.error(error.message ?? 'Failed to delete records')
    },

    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: zoneKeys.detail(zoneId) })
      if (result.failed.length > 0) {
        toast.warning(
          `${result.succeeded.length} deleted, ${result.failed.length} failed`
        )
      } else {
        toast.success(`${result.succeeded.length} record(s) deleted`)
      }
    },
  })
}
