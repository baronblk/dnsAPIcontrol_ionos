export type CertificateType =
  | 'SSL_STARTER'
  | 'SSL_STARTER_WILDCARD'
  | 'SECURE_SITE_STARTER'
  | 'SECURE_SITE_STARTER_WILDCARD'

export type CertificateStatus =
  | 'ACTIVE'
  | 'PENDING'
  | 'EXPIRED'
  | 'REVOKED'
  | 'FAILED'

export type AuthenticationMethod = 'DNS' | 'FILE' | 'EMAIL'
export type AuthenticationStatus = 'WAITING_FOR_CUSTOMER' | 'COMPLETED' | 'FAILED'

export interface AuthenticationSummary {
  id: string
  method: AuthenticationMethod
  name: string
  content: string
  status: AuthenticationStatus
}

export interface ReplacedCertificate {
  id: string
  serialNumber: string
}

export interface CaCertificate {
  type: 'ROOT' | 'INTERMEDIATE'
  certificate: string
}

export interface CertificateLink {
  rel: string
  href: string
}

export interface Certificate {
  id: string
  certificateType: CertificateType
  authenticationMethod?: AuthenticationMethod
  authenticationSummary?: AuthenticationSummary
  status: CertificateStatus
  commonName: string
  alternativeNames?: string[]
  validFrom?: string
  validUntil?: string
  serialNumber?: string
  caOrderId?: string
  replacedCertificates?: ReplacedCertificate[]
  certificate?: string
  caCertificates?: CaCertificate[]
  deploymentStatus?: string
  links?: CertificateLink[]
}

export interface CertificatesListResponse {
  total: number
  certificates: Certificate[]
}

export interface CertificatesListParams {
  page?: number
  size?: number
}

export interface CreateCertificatePayload {
  certificateType: CertificateType
  commonName: string
  csr?: string
  authenticationMethod?: AuthenticationMethod
}

export interface QuotaDetail {
  total: number
  used: number
  type: CertificateType
}

export interface QuotaFlatrate {
  used: number
  present: boolean
}

export interface CertificateQuota {
  total: number
  used: number
  quotaDetails: QuotaDetail[]
  flatrate?: QuotaFlatrate
}
