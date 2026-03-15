import { sslClient } from './sslClient'
import type {
  CertificatesListResponse,
  CertificatesListParams,
  Certificate,
  CreateCertificatePayload,
  CertificateQuota,
} from '@/types/ssl'

export const sslApi = {
  listCertificates: async (
    params?: CertificatesListParams
  ): Promise<CertificatesListResponse> => {
    const { data } = await sslClient.get<CertificatesListResponse>(
      '/v1/certificates',
      {
        params: {
          page: params?.page ?? 1,
          size: params?.size ?? 100,
        },
      }
    )
    return data
  },

  getCertificate: async (id: string): Promise<Certificate> => {
    const { data } = await sslClient.get<Certificate>(
      `/v1/certificates/${id}`
    )
    return data
  },

  createCertificate: async (
    payload: CreateCertificatePayload
  ): Promise<Certificate> => {
    const { data } = await sslClient.post<Certificate>(
      '/v1/certificates',
      payload
    )
    return data
  },

  unassignCertificate: async (id: string): Promise<void> => {
    await sslClient.delete(`/v1/certificates/${id}`)
  },

  performDcvAction: async (
    certId: string,
    authenticationId: string
  ): Promise<void> => {
    await sslClient.post(
      `/v1/certificates/${certId}/authentications/${authenticationId}`,
      null,
      { params: { action: 'DCV_READY' } }
    )
  },

  getQuota: async (): Promise<CertificateQuota> => {
    const { data } = await sslClient.get<CertificateQuota>(
      '/v1/certificates/quota'
    )
    return data
  },
}
