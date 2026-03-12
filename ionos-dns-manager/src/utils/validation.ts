import { z } from 'zod'

const ipv4Regex =
  /^(25[0-5]|2[0-4]\d|[01]?\d\d?)\.(25[0-5]|2[0-4]\d|[01]?\d\d?)\.(25[0-5]|2[0-4]\d|[01]?\d\d?)\.(25[0-5]|2[0-4]\d|[01]?\d\d?)$/
const ipv6Regex =
  /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|::1|::|(([0-9a-fA-F]{1,4}:)*[0-9a-fA-F]{1,4})?::(([0-9a-fA-F]{1,4}:)*[0-9a-fA-F]{1,4})?)$/
const hostnameRegex =
  /^(\*\.)?([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}\.?$|^@$/

const ttlSchema = z
  .number()
  .int('TTL must be an integer')
  .min(60, 'TTL must be at least 60 seconds')
  .max(2147483647, 'TTL value too large')

const prioSchema = z
  .number()
  .int('Priority must be an integer')
  .min(0)
  .max(65535)

const baseRecord = z.object({
  name: z.string().min(1, 'Name is required'),
  ttl: ttlSchema,
  disabled: z.boolean(),
})

export const aRecordSchema = baseRecord.extend({
  type: z.literal('A'),
  content: z
    .string()
    .min(1, 'IP address is required')
    .regex(ipv4Regex, 'Must be a valid IPv4 address'),
})

export const aaaaRecordSchema = baseRecord.extend({
  type: z.literal('AAAA'),
  content: z
    .string()
    .min(1, 'IPv6 address is required')
    .regex(ipv6Regex, 'Must be a valid IPv6 address'),
})

export const cnameRecordSchema = baseRecord.extend({
  type: z.literal('CNAME'),
  content: z
    .string()
    .min(1, 'Target hostname is required')
    .regex(hostnameRegex, 'Must be a valid hostname (e.g. target.example.com.)'),
})

export const mxRecordSchema = baseRecord.extend({
  type: z.literal('MX'),
  content: z
    .string()
    .min(1, 'Mail server is required')
    .regex(hostnameRegex, 'Must be a valid mail server hostname'),
  prio: prioSchema,
})

export const txtRecordSchema = baseRecord.extend({
  type: z.literal('TXT'),
  content: z.string().min(1, 'Text content is required').max(32768),
})

export const nsRecordSchema = baseRecord.extend({
  type: z.literal('NS'),
  content: z
    .string()
    .min(1, 'Nameserver is required')
    .regex(hostnameRegex, 'Must be a valid nameserver hostname'),
})

export const soaRecordSchema = baseRecord.extend({
  type: z.literal('SOA'),
  content: z.string().min(1, 'SOA content is required'),
})

export const srvRecordSchema = baseRecord.extend({
  type: z.literal('SRV'),
  content: z
    .string()
    .min(1, 'SRV content is required')
    .regex(/^\d+ \d+ .+$/, 'Format: weight port target (e.g. 10 443 target.example.com.)'),
  prio: prioSchema,
})

export const caaRecordSchema = baseRecord.extend({
  type: z.literal('CAA'),
  content: z
    .string()
    .min(1, 'CAA content is required')
    .regex(/^\d+ \w+ ".+"$/, 'Format: flags tag "value" (e.g. 0 issue "letsencrypt.org")'),
})

export const tlsaRecordSchema = baseRecord.extend({
  type: z.literal('TLSA'),
  content: z.string().min(1, 'TLSA content is required'),
})

export const recordSchema = z.discriminatedUnion('type', [
  aRecordSchema,
  aaaaRecordSchema,
  cnameRecordSchema,
  mxRecordSchema,
  txtRecordSchema,
  nsRecordSchema,
  soaRecordSchema,
  srvRecordSchema,
  caaRecordSchema,
  tlsaRecordSchema,
])

export type RecordFormValues = z.infer<typeof recordSchema>

export const dyndnsSchema = z.object({
  domains: z
    .array(z.string().min(1))
    .min(1, 'At least one domain is required'),
  description: z.string().min(1, 'Description is required').max(255),
})

export type DynDnsFormValues = z.infer<typeof dyndnsSchema>

export const apiKeySchema = z.object({
  prefix: z.string().min(1, 'API key prefix is required'),
  secret: z.string().min(1, 'API secret is required'),
})

export type ApiKeyFormValues = z.infer<typeof apiKeySchema>

export const subdomainSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('A'),
    subdomain: z.string().min(1, 'Subdomain is required'),
    content: z
      .string()
      .min(1, 'IP address is required')
      .regex(ipv4Regex, 'Must be a valid IPv4 address'),
    ttl: ttlSchema,
  }),
  z.object({
    type: z.literal('AAAA'),
    subdomain: z.string().min(1, 'Subdomain is required'),
    content: z
      .string()
      .min(1, 'IPv6 address is required')
      .regex(ipv6Regex, 'Must be a valid IPv6 address'),
    ttl: ttlSchema,
  }),
  z.object({
    type: z.literal('CNAME'),
    subdomain: z.string().min(1, 'Subdomain is required'),
    content: z
      .string()
      .min(1, 'Target hostname is required')
      .regex(hostnameRegex, 'Must be a valid hostname (e.g. target.example.com.)'),
    ttl: ttlSchema,
  }),
])

export type SubdomainFormValues = z.infer<typeof subdomainSchema>
