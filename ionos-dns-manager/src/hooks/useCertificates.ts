import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { sslApi } from '@/api/ssl'
import type {
  CertificatesListParams,
  CreateCertificatePayload,
} from '@/types/ssl'
import type { ApiError } from '@/types/dns'

export const certKeys = {
  all: ['certificates'] as const,
  list: (params?: CertificatesListParams) =>
    [...certKeys.all, 'list', params] as const,
  detail: (id: string) => [...certKeys.all, 'detail', id] as const,
  quota: () => [...certKeys.all, 'quota'] as const,
}

export function useCertificates(params?: CertificatesListParams) {
  return useQuery({
    queryKey: certKeys.list(params),
    queryFn: () => sslApi.listCertificates(params),
    staleTime: 60 * 1000,
  })
}

export function useCertificate(id: string) {
  return useQuery({
    queryKey: certKeys.detail(id),
    queryFn: () => sslApi.getCertificate(id),
    staleTime: 30 * 1000,
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === 'PENDING') return 5000
      return false
    },
  })
}

export function useCreateCertificate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateCertificatePayload) =>
      sslApi.createCertificate(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: certKeys.all })
      toast.success('Certificate creation requested')
    },
    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to create certificate')
    },
  })
}

export function useUnassignCertificate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => sslApi.unassignCertificate(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: certKeys.all })
      toast.success('Certificate unassigned')
    },
    onError: (error: ApiError) => {
      toast.error(error.message ?? 'Failed to unassign certificate')
    },
  })
}

export function useDcvAction(certId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (authenticationId: string) =>
      sslApi.performDcvAction(certId, authenticationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: certKeys.detail(certId) })
      toast.success('DCV action submitted')
    },
    onError: (error: ApiError) => {
      toast.error(error.message ?? 'DCV action failed')
    },
  })
}

export function useCertificateQuota() {
  return useQuery({
    queryKey: certKeys.quota(),
    queryFn: () => sslApi.getQuota(),
    staleTime: 5 * 60 * 1000,
  })
}
