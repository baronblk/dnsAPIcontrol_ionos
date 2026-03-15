export interface Domain {
  id: string
  name: string
  tld: string
  encodedName?: string
  pendingProvisioning?: boolean
}

export interface ProvisioningStatus {
  type: string
  setToExpireOn?: string
  isAutorenewSwitchable?: string
}

export interface ProcessStatus {
  type: string
}

export interface DomainStatus {
  provisioningStatus?: ProvisioningStatus
  processStatus?: ProcessStatus
}

export interface DomainDetails extends Domain {
  authInfo?: string
  privacyEnabled: boolean
  domainLock: boolean
  transferLock: boolean
  autoRenew: boolean
  expirationDate?: string
  dnsSecEnabled: boolean
  domainType: 'DOMAIN' | 'X_DOMAIN'
  status?: DomainStatus
}

export interface DomainsListResponse {
  count: number
  domains: Domain[]
}

// Nameservers
export interface Nameserver {
  name: string
  ipV4Addresses?: string[]
  ipV6Addresses?: string[]
}

export interface NameserversResponse {
  type: 'DEFAULT' | 'CUSTOM'
  nameservers: Nameserver[]
}

// Domain Statuses
export interface DomainStatusReason {
  timestamp?: string
  createdBy?: string
  intent?: string
}

export interface DomainStatusEntry {
  value: boolean
  reasons?: DomainStatusReason[]
}

export interface DomainStatusesResponse {
  domainStatuses: Record<string, DomainStatusEntry>
}

export interface DomainStatusesUpdatePayload {
  domainStatuses: Record<string, { value: string; reasons?: { intent?: string }[] }>
}

// DNSSEC
export interface DsData {
  digest: string
  keyTag: number
  alg: number
  digestType: number
}

export interface DnssecResponse {
  secDns: { dsData?: DsData[] }
}

export interface DnssecUpdatePayload {
  secDns: { dsData?: DsData[] }
}

export interface DomainsListParams {
  offset?: number
  limit?: number
  name?: string
  tld?: string
  sortBy?: 'DOMAIN_NAME' | 'PROVISIONING_START_DATE'
  direction?: 'ASC' | 'DESC'
  includeDomainStatus?: boolean
}

// Request Status (Polling)
export type RequestStatus =
  | 'PENDING'
  | 'RUNNING'
  | 'EMAIL_VERIFICATION_PENDING'
  | 'EMAIL_VERIFICATION_SUCCESS'
  | 'FINISHED'
  | 'FAILED'
  | 'CANCELLED'

export interface RequestStatusResponse {
  id: string
  status: RequestStatus
  type: string
}

// TLDs
export interface TldsListResponse {
  tlds: string[]
}

export type TldPhase = 'REGISTRATION' | 'PREREGISTRATION' | 'ALL'

export interface TldFeatures {
  privateRegistrationSupported: boolean
  idnSupported: boolean
  authInfoSupported: boolean
  authInfoChangeSupported: boolean
  autorenewSupported: boolean
  renewSupported: boolean
  transferSupported: boolean
  restoreSupported: boolean
  updateNameserverSupported: boolean
  dnsSecSupported: boolean
  dnsSecInterface?: string
  clientTransferProhibitedSupported: boolean
  clientRenewProhibitedSupported: boolean
  clientUpdateProhibitedSupported: boolean
  clientDeleteProhibitedSupported: boolean
  clientHoldSupported: boolean
  contactTypesSupported?: string[]
}

// Transfer Actions
export type TransferInAction = 'CANCEL' | 'RETRY'
export type TransferOutAction = 'RESEND_FOA'

// Validation (API-only, kein UI)
export interface ContactValidationError {
  code: string
  fields?: string[]
}

export interface DomainValidationResponse {
  [domainName: string]: ContactValidationError[]
}

// Email Verification
export type EmailVerificationAction = 'RESEND_EMAIL'

export interface EmailVerificationResponse {
  regcEmail: string
}

// Data Quality (.uk domains / Nominet)
export type DataQualityAction = 'VALIDATE'

// Domain Preregistrations
export interface PreregistrationItem {
  itemId: string
  domainName: string
  tld: string
  generalAvailabilityDate?: string
}

export interface PreregistrationsParams {
  limit?: number
  offset?: number
}

// Domain Ownership
// Returns PDF blob — no interface needed
