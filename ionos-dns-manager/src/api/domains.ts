import { domainsClient } from './domainsClient'
import type {
  DomainsListResponse,
  DomainsListParams,
  DomainDetails,
  NameserversResponse,
  DomainStatusesResponse,
  DomainStatusesUpdatePayload,
  DnssecResponse,
  DnssecUpdatePayload,
  RequestStatusResponse,
  TldPhase,
  TldsListResponse,
  TldFeatures,
  TransferInAction,
  TransferOutAction,
  DomainValidationResponse,
  EmailVerificationAction,
  EmailVerificationResponse,
  DataQualityAction,
  PreregistrationItem,
  PreregistrationsParams,
} from '@/types/domains'

export const domainsApi = {
  listDomains: async (
    params?: DomainsListParams
  ): Promise<DomainsListResponse> => {
    const { data } = await domainsClient.get<DomainsListResponse>(
      '/domainitems',
      {
        params: {
          limit: params?.limit ?? 100,
          offset: params?.offset ?? 0,
          name: params?.name || undefined,
          tld: params?.tld || undefined,
          sortBy: params?.sortBy ?? 'DOMAIN_NAME',
          direction: params?.direction ?? 'ASC',
          includeDomainStatus: params?.includeDomainStatus ?? true,
        },
      }
    )
    return data
  },

  getDomain: async (domainId: string): Promise<DomainDetails> => {
    const { data } = await domainsClient.get<DomainDetails>(
      `/domainitems/${domainId}`,
      { params: { includeDomainStatus: true } }
    )
    return data
  },

  getNameservers: async (domainId: string): Promise<NameserversResponse> => {
    const { data } = await domainsClient.get<NameserversResponse>(
      `/domainitems/${domainId}/nameservers`
    )
    return data
  },

  getStatuses: async (domainId: string): Promise<DomainStatusesResponse> => {
    const { data } = await domainsClient.get<DomainStatusesResponse>(
      `/domainitems/${domainId}/statuses`
    )
    return data
  },

  updateStatuses: async (
    domainId: string,
    payload: DomainStatusesUpdatePayload
  ): Promise<{ id: string }> => {
    const { data } = await domainsClient.put<{ id: string }>(
      `/domainitems/${domainId}/statuses`,
      payload
    )
    return data
  },

  getDnssec: async (domainId: string): Promise<DnssecResponse> => {
    const { data } = await domainsClient.get<DnssecResponse>(
      `/domainitems/${domainId}/dnssec`
    )
    return data
  },

  updateDnssec: async (
    domainId: string,
    payload: DnssecUpdatePayload
  ): Promise<{ id: string }> => {
    const { data } = await domainsClient.put<{ id: string }>(
      `/domainitems/${domainId}/dnssec`,
      payload
    )
    return data
  },

  // Privacy
  disablePrivacy: async (domainId: string): Promise<{ id: string }> => {
    const { data } = await domainsClient.put<{ id: string }>(
      `/domainitems/${domainId}/privacy`,
      { enabled: false }
    )
    return data
  },

  // AuthCode
  regenerateAuthCode: async (domainId: string): Promise<{ id: string }> => {
    const { data } = await domainsClient.put<{ id: string }>(
      `/domainitems/${domainId}/authcode`,
      {}
    )
    return data
  },

  // Request Status
  getRequestStatus: async (requestId: string): Promise<RequestStatusResponse> => {
    const { data } = await domainsClient.get<RequestStatusResponse>(
      `/requests/${requestId}`
    )
    return data
  },

  // TLDs
  listTlds: async (phase?: TldPhase): Promise<TldsListResponse> => {
    const { data } = await domainsClient.get<TldsListResponse>(
      '/domainitems/tlds',
      { params: phase ? { phase } : undefined }
    )
    return data
  },

  getTldFeatures: async (tld: string): Promise<TldFeatures> => {
    const { data } = await domainsClient.get<TldFeatures>(`/tlds/${tld}`)
    return data
  },

  // Transfer Actions
  signalTransferIn: async (
    domainId: string,
    action: TransferInAction
  ): Promise<void> => {
    await domainsClient.put(`/domainitems/${domainId}/transfer_in`, { action })
  },

  signalTransferOut: async (
    domainId: string,
    action: TransferOutAction
  ): Promise<void> => {
    await domainsClient.put(`/domainitems/${domainId}/transfer_out`, { action })
  },

  // Validation
  validateContacts: async (
    tld: string,
    payload: Record<string, unknown>
  ): Promise<unknown[]> => {
    const { data } = await domainsClient.post<unknown[]>(
      `/validation/${tld}/contacts`,
      payload
    )
    return data
  },

  validateDomains: async (domains: string[]): Promise<DomainValidationResponse> => {
    const { data } = await domainsClient.post<DomainValidationResponse>(
      '/validation/domains',
      domains
    )
    return data
  },

  // Email Verification
  resendEmailVerification: async (
    domainId: string,
    action: EmailVerificationAction = 'RESEND_EMAIL'
  ): Promise<EmailVerificationResponse> => {
    const { data } = await domainsClient.put<EmailVerificationResponse>(
      `/domainitems/${domainId}/email_verification`,
      { action }
    )
    return data
  },

  // Data Quality (.uk / Nominet)
  triggerDataQuality: async (
    domainId: string,
    action: DataQualityAction = 'VALIDATE'
  ): Promise<void> => {
    await domainsClient.put(`/domainitems/${domainId}/data_quality`, { action })
  },

  // Preregistrations
  getPreregistrations: async (
    itemIds: string[],
    params?: PreregistrationsParams
  ): Promise<PreregistrationItem[]> => {
    const { data } = await domainsClient.post<PreregistrationItem[]>(
      '/domainitems/preregistrations',
      { itemIds },
      {
        params: {
          limit: params?.limit ?? 100,
          offset: params?.offset ?? 0,
        },
      }
    )
    return data
  },

  // Domain Ownership (PDF)
  downloadOwnershipCertificate: async (domainId: string): Promise<Blob> => {
    const { data } = await domainsClient.get<Blob>(
      `/domainitems/${domainId}/ownership`,
      { responseType: 'blob' }
    )
    return data
  },
}
