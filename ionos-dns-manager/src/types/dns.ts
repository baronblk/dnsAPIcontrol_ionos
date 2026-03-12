export type RecordType =
  | 'A'
  | 'AAAA'
  | 'CNAME'
  | 'MX'
  | 'TXT'
  | 'NS'
  | 'SOA'
  | 'SRV'
  | 'CAA'
  | 'TLSA'

export interface Zone {
  id: string
  name: string
  type: 'NATIVE' | 'SLAVE'
  changeDate?: string
}

export interface DnsRecord {
  id: string
  name: string
  rootName: string
  type: RecordType
  content: string
  changeDate?: string
  ttl: number
  disabled: boolean
  prio?: number
}

export interface ZoneDetails extends Zone {
  records: DnsRecord[]
}

export interface CreateRecordPayload {
  name: string
  type: RecordType
  content: string
  ttl: number
  disabled?: boolean
  prio?: number
}

export type UpdateRecordPayload = CreateRecordPayload

export interface ApiError {
  status: number
  message: string
  code?: string
}

export interface DynDnsRequest {
  domains: string[]
  description: string
}

export interface DynDnsResponse {
  updateUrl: string
  bulkId: string
  domains: string[]
  description: string
}
