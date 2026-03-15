import { useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { domainsApi } from '@/api/domains'
import type {
  DomainsListParams,
  DomainStatusesUpdatePayload,
  DnssecUpdatePayload,
  RequestStatus,
  TldPhase,
  TransferInAction,
  TransferOutAction,
  PreregistrationsParams,
} from '@/types/domains'
import type { ApiError } from '@/types/dns'

const TERMINAL_STATUSES: RequestStatus[] = [
  'FINISHED',
  'FAILED',
  'CANCELLED',
  'EMAIL_VERIFICATION_SUCCESS',
]

export const domainKeys = {
  all: ['domains'] as const,
  list: (params?: DomainsListParams) =>
    [...domainKeys.all, 'list', params] as const,
  detail: (id: string) => [...domainKeys.all, 'detail', id] as const,
  nameservers: (id: string) => [...domainKeys.all, 'nameservers', id] as const,
  statuses: (id: string) => [...domainKeys.all, 'statuses', id] as const,
  dnssec: (id: string) => [...domainKeys.all, 'dnssec', id] as const,
  request: (requestId: string) => [...domainKeys.all, 'request', requestId] as const,
  tlds: (phase?: TldPhase) => [...domainKeys.all, 'tlds', phase] as const,
  tldFeatures: (tld: string) => [...domainKeys.all, 'tldFeatures', tld] as const,
}

export function useDomains(params?: DomainsListParams) {
  return useQuery({
    queryKey: domainKeys.list(params),
    queryFn: () => domainsApi.listDomains(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useDomain(domainId: string) {
  return useQuery({
    queryKey: domainKeys.detail(domainId),
    queryFn: () => domainsApi.getDomain(domainId),
    staleTime: 60 * 1000,
    enabled: !!domainId,
  })
}

export function useNameservers(domainId: string) {
  return useQuery({
    queryKey: domainKeys.nameservers(domainId),
    queryFn: () => domainsApi.getNameservers(domainId),
    staleTime: 60 * 1000,
    enabled: !!domainId,
  })
}

export function useDomainStatuses(domainId: string) {
  return useQuery({
    queryKey: domainKeys.statuses(domainId),
    queryFn: () => domainsApi.getStatuses(domainId),
    staleTime: 60 * 1000,
    enabled: !!domainId,
  })
}

export function useDnssec(domainId: string) {
  return useQuery({
    queryKey: domainKeys.dnssec(domainId),
    queryFn: () => domainsApi.getDnssec(domainId),
    staleTime: 60 * 1000,
    enabled: !!domainId,
  })
}

export function useUpdateDomainStatuses(domainId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: DomainStatusesUpdatePayload) =>
      domainsApi.updateStatuses(domainId, payload),

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: domainKeys.statuses(domainId) })
      void queryClient.invalidateQueries({ queryKey: domainKeys.detail(domainId) })
      toast.success('Domain status updated')
    },

    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to update domain status')
    },
  })
}

export function useUpdateDnssec(domainId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: DnssecUpdatePayload) =>
      domainsApi.updateDnssec(domainId, payload),

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: domainKeys.dnssec(domainId) })
      toast.success('DNSSEC updated')
    },

    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to update DNSSEC')
    },
  })
}

// --- Request Status Polling ---

export function useRequestStatus(requestId: string | null) {
  return useQuery({
    queryKey: domainKeys.request(requestId!),
    queryFn: () => domainsApi.getRequestStatus(requestId!),
    enabled: !!requestId,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status && TERMINAL_STATUSES.includes(status)) return false
      return 3000
    },
    staleTime: 0,
  })
}

export function useRequestStatusWithToast(requestId: string | null, domainId: string) {
  const queryClient = useQueryClient()
  const query = useRequestStatus(requestId)
  const handledRef = useRef<string | null>(null)

  useEffect(() => {
    if (!query.data || !requestId) return
    if (handledRef.current === requestId) return

    const { status } = query.data
    if (status === 'FINISHED') {
      handledRef.current = requestId
      toast.success('Request completed successfully')
      void queryClient.invalidateQueries({ queryKey: domainKeys.detail(domainId) })
    } else if (status === 'FAILED') {
      handledRef.current = requestId
      toast.error('Request failed. Please try again.')
    } else if (status === 'CANCELLED') {
      handledRef.current = requestId
      toast.info('Request was cancelled')
    }
  }, [query.data, requestId, domainId, queryClient])

  return query
}

// --- Privacy ---

export function useDisablePrivacy(domainId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => domainsApi.disablePrivacy(domainId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: domainKeys.detail(domainId) })
      toast.success('Privacy disable requested')
    },
    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to disable privacy')
    },
  })
}

// --- AuthCode ---

export function useRegenerateAuthCode(domainId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => domainsApi.regenerateAuthCode(domainId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: domainKeys.detail(domainId) })
      toast.success('Auth code regeneration requested')
    },
    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to regenerate auth code')
    },
  })
}

// --- TLDs ---

export function useTlds(phase?: TldPhase) {
  return useQuery({
    queryKey: domainKeys.tlds(phase),
    queryFn: () => domainsApi.listTlds(phase),
    staleTime: 30 * 60 * 1000,
  })
}

export function useTldFeatures(tld: string) {
  return useQuery({
    queryKey: domainKeys.tldFeatures(tld),
    queryFn: () => domainsApi.getTldFeatures(tld),
    staleTime: 30 * 60 * 1000,
    enabled: !!tld,
  })
}

// --- Transfer Actions ---

export function useTransferIn(domainId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (action: TransferInAction) =>
      domainsApi.signalTransferIn(domainId, action),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: domainKeys.detail(domainId) })
      toast.success('Transfer action submitted')
    },
    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Transfer action failed')
    },
  })
}

export function useTransferOut(domainId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (action: TransferOutAction) =>
      domainsApi.signalTransferOut(domainId, action),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: domainKeys.detail(domainId) })
      toast.success('Transfer action submitted')
    },
    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Transfer action failed')
    },
  })
}

// --- Email Verification ---

export function useResendEmailVerification(domainId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => domainsApi.resendEmailVerification(domainId),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: domainKeys.detail(domainId) })
      toast.success(`Verification email resent to ${data.regcEmail}`)
    },
    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to resend verification email')
    },
  })
}

// --- Data Quality ---

export function useDataQuality(domainId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => domainsApi.triggerDataQuality(domainId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: domainKeys.detail(domainId) })
      toast.success('Data quality validation triggered')
    },
    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to trigger data quality validation')
    },
  })
}

// --- Preregistrations ---

export function usePreregistrations(itemIds: string[], params?: PreregistrationsParams) {
  return useQuery({
    queryKey: [...domainKeys.all, 'preregistrations', itemIds, params] as const,
    queryFn: () => domainsApi.getPreregistrations(itemIds, params),
    staleTime: 5 * 60 * 1000,
    enabled: itemIds.length > 0,
  })
}

// --- Ownership Certificate ---

export function useDownloadOwnership(domainId: string) {
  return useMutation({
    mutationFn: () => domainsApi.downloadOwnershipCertificate(domainId),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `ownership-${domainId}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Ownership certificate downloaded')
    },
    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to download ownership certificate')
    },
  })
}
