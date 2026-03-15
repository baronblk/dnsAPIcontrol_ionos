import type { RecordType } from '@/types/dns'

export const RECORD_TYPE_COLORS: Record<RecordType, string> = {
  A: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  AAAA: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  CNAME: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  MX: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  TXT: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
  NS: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  SOA: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  SRV: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
  CAA: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
  TLSA: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200',
}

export const ALL_RECORD_TYPES: RecordType[] = [
  'A',
  'AAAA',
  'CNAME',
  'MX',
  'TXT',
  'NS',
  'SOA',
  'SRV',
  'CAA',
  'TLSA',
]

export const RECORD_TYPE_DESCRIPTIONS: Record<RecordType, string> = {
  A: 'IPv4 address mapping',
  AAAA: 'IPv6 address mapping',
  CNAME: 'Canonical name alias',
  MX: 'Mail server',
  TXT: 'Text record (SPF, DKIM, etc.)',
  NS: 'Name server delegation',
  SOA: 'Start of authority',
  SRV: 'Service location',
  CAA: 'Certification authority authorization',
  TLSA: 'TLS authentication',
}

export function calculateFQDN(name: string, zoneName: string): string {
  if (!name) return zoneName
  if (name === '@') return zoneName
  if (name.endsWith('.')) return name
  return `${name}.${zoneName}`
}

export function formatTTL(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`
  return `${Math.floor(seconds / 86400)}d`
}

export function truncateContent(content: string, maxLen = 60): string {
  if (content.length <= maxLen) return content
  return `${content.slice(0, maxLen)}…`
}

export const TTL_PRESETS = [
  { label: '1m', value: 60 },
  { label: '5m', value: 300 },
  { label: '30m', value: 1800 },
  { label: '1h', value: 3600 },
  { label: '6h', value: 21600 },
  { label: '1d', value: 86400 },
] as const
