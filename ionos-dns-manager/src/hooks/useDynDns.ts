import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { dyndnsApi } from '@/api/dyndns'
import { useDynDnsStore } from '@/store/dyndnsStore'
import type { DynDnsRequest, ApiError } from '@/types/dns'

export function useCreateDynDns() {
  const addEntry = useDynDnsStore((s) => s.addEntry)

  return useMutation({
    mutationFn: (payload: DynDnsRequest) => dyndnsApi.createDynDns(payload),

    onSuccess: (response) => {
      addEntry(response)
      toast.success('Dynamic DNS activated')
    },

    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to activate Dynamic DNS')
    },
  })
}

export function useUpdateDynDns() {
  const updateEntry = useDynDnsStore((s) => s.updateEntry)

  return useMutation({
    mutationFn: ({
      bulkId,
      payload,
    }: {
      bulkId: string
      payload: DynDnsRequest
    }) => dyndnsApi.updateDynDns(bulkId, payload),

    onSuccess: (_data, { bulkId, payload }) => {
      updateEntry(bulkId, {
        domains: payload.domains,
        description: payload.description,
      })
      toast.success('Dynamic DNS updated')
    },

    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to update Dynamic DNS')
    },
  })
}

export function useDeleteDynDns() {
  const removeEntry = useDynDnsStore((s) => s.removeEntry)

  return useMutation({
    mutationFn: (bulkId: string) => dyndnsApi.deleteDynDns(bulkId),

    onSuccess: (_data, bulkId) => {
      removeEntry(bulkId)
      toast.success('Dynamic DNS entry deleted')
    },

    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to delete Dynamic DNS entry')
    },
  })
}

export function useDisableAllDynDns() {
  const clearAll = useDynDnsStore((s) => s.clearAll)

  return useMutation({
    mutationFn: () => dyndnsApi.disableAll(),

    onSuccess: () => {
      clearAll()
      toast.success('All Dynamic DNS entries disabled')
    },

    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to disable Dynamic DNS')
    },
  })
}
