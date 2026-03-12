import { useEffect, useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { recordSchema, type RecordFormValues } from '@/utils/validation'
import {
  ALL_RECORD_TYPES,
  TTL_PRESETS,
  calculateFQDN,
} from '@/utils/recordHelpers'
import type { DnsRecord, RecordType } from '@/types/dns'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { cn } from '@/lib/utils'

interface RecordFormProps {
  zoneName: string
  initialValues?: Partial<DnsRecord>
  onSubmit: (values: RecordFormValues) => Promise<void> | void
  onCancel: () => void
  isLoading?: boolean
}

// ContentField takes only the primitives it needs to avoid discriminated-union inference issues
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ContentField({ type, reg, err }: { type: RecordType; reg: any; err: any }) {
  switch (type) {
    case 'A':
      return (
        <div className="space-y-1.5">
          <Label>IPv4 Address</Label>
          <Input placeholder="93.184.216.34" {...reg('content')} />
          {err?.content && <p className="text-xs text-destructive">{err.content.message}</p>}
        </div>
      )
    case 'AAAA':
      return (
        <div className="space-y-1.5">
          <Label>IPv6 Address</Label>
          <Input placeholder="2001:db8::1" {...reg('content')} />
          {err?.content && <p className="text-xs text-destructive">{err.content.message}</p>}
        </div>
      )
    case 'CNAME':
      return (
        <div className="space-y-1.5">
          <Label>Target Hostname</Label>
          <Input placeholder="target.example.com." {...reg('content')} />
          {err?.content && <p className="text-xs text-destructive">{err.content.message}</p>}
        </div>
      )
    case 'MX':
      return (
        <>
          <div className="space-y-1.5">
            <Label>Mail Server</Label>
            <Input placeholder="mail.example.com." {...reg('content')} />
            {err?.content && <p className="text-xs text-destructive">{err.content.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Priority</Label>
            <Input type="number" placeholder="10" {...reg('prio', { valueAsNumber: true })} />
            {err?.prio && <p className="text-xs text-destructive">{err.prio.message}</p>}
          </div>
        </>
      )
    case 'TXT':
      return (
        <div className="space-y-1.5">
          <Label>Text Content</Label>
          <textarea
            rows={4}
            placeholder="v=spf1 include:example.com ~all"
            className={cn(
              'flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm',
              'ring-offset-background placeholder:text-muted-foreground font-mono',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              'disabled:cursor-not-allowed disabled:opacity-50'
            )}
            {...reg('content')}
          />
          {err?.content && <p className="text-xs text-destructive">{err.content.message}</p>}
        </div>
      )
    case 'SRV':
      return (
        <>
          <div className="space-y-1.5">
            <Label>Content</Label>
            <Input placeholder="10 443 target.example.com." {...reg('content')} />
            <p className="text-xs text-muted-foreground">
              Format: <code className="bg-muted px-1 rounded">weight port target</code>
            </p>
            {err?.content && <p className="text-xs text-destructive">{err.content.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Priority</Label>
            <Input type="number" placeholder="0" {...reg('prio', { valueAsNumber: true })} />
            {err?.prio && <p className="text-xs text-destructive">{err.prio.message}</p>}
          </div>
        </>
      )
    case 'CAA':
      return (
        <div className="space-y-1.5">
          <Label>Content</Label>
          <Input placeholder='0 issue "letsencrypt.org"' {...reg('content')} />
          <p className="text-xs text-muted-foreground">
            Format: <code className="bg-muted px-1 rounded">flags tag "value"</code>
          </p>
          {err?.content && <p className="text-xs text-destructive">{err.content.message}</p>}
        </div>
      )
    default:
      return (
        <div className="space-y-1.5">
          <Label>Content</Label>
          <Input placeholder="Record value" {...reg('content')} />
          {err?.content && <p className="text-xs text-destructive">{err.content.message}</p>}
        </div>
      )
  }
}

export function RecordForm({
  zoneName,
  initialValues,
  onSubmit,
  onCancel,
  isLoading = false,
}: RecordFormProps) {
  const form = useForm({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(recordSchema) as any,
    defaultValues: {
      type: (initialValues?.type as RecordType) ?? 'A',
      name: initialValues?.name ?? '',
      content: initialValues?.content ?? '',
      ttl: initialValues?.ttl ?? 3600,
      disabled: initialValues?.disabled ?? false,
      prio: initialValues?.prio ?? undefined,
    },
  })

  const { register, handleSubmit, setValue, watch, formState: { errors } } = form

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const selectedType = (useWatch({ control: form.control, name: 'type' as any }) as unknown) as RecordType
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const nameValue = (watch as any)('name') as string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ttlValue = (watch as any)('ttl') as number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const disabledValue = (watch as any)('disabled') as boolean
  const prevType = useRef<RecordType>(selectedType)

  // Reset content when type changes
  useEffect(() => {
    if (selectedType !== prevType.current) {
      setValue('content' as never, '' as never)
      if (!['MX', 'SRV'].includes(selectedType)) {
        setValue('prio' as never, undefined as never)
      }
      form.clearErrors()
      prevType.current = selectedType
    }
  }, [selectedType, setValue, form])

  const fqdn = calculateFQDN(nameValue ?? '', zoneName)

  const handleFormSubmit = handleSubmit(async (values) => {
    await onSubmit(values as RecordFormValues)
  })

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      {/* Type selector */}
      <div className="space-y-1.5">
        <Label>Record Type</Label>
        <Select
          value={selectedType}
          onValueChange={(v) => setValue('type' as never, v as never)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ALL_RECORD_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Name */}
      <div className="space-y-1.5">
        <Label htmlFor="record-name">Name</Label>
        <Input
          id="record-name"
          placeholder="@ or subdomain (e.g. www)"
          {...register('name' as never)}
        />
        {nameValue && (
          <p className="text-xs text-muted-foreground">
            FQDN: <code className="bg-muted px-1 rounded font-mono">{fqdn}</code>
          </p>
        )}
        {(errors as Record<string, { message?: string }>)?.name && (
          <p className="text-xs text-destructive">
            {(errors as Record<string, { message?: string }>).name?.message}
          </p>
        )}
      </div>

      {/* Dynamic content fields */}
      <ContentField type={selectedType} reg={register} err={errors} />

      {/* TTL */}
      <div className="space-y-1.5">
        <Label htmlFor="record-ttl">TTL (seconds)</Label>
        <div className="flex gap-1.5 flex-wrap mb-1.5">
          {TTL_PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              className={cn(
                'text-xs px-2 py-0.5 rounded border transition-colors',
                ttlValue === preset.value
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background border-border hover:bg-muted'
              )}
              onClick={() => setValue('ttl' as never, preset.value as never)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <Input
          id="record-ttl"
          type="number"
          {...register('ttl' as never, { valueAsNumber: true })}
        />
        {(errors as Record<string, { message?: string }>)?.ttl && (
          <p className="text-xs text-destructive">
            {(errors as Record<string, { message?: string }>).ttl?.message}
          </p>
        )}
      </div>

      {/* Disabled toggle */}
      <div className="flex items-center gap-3">
        <Switch
          id="record-disabled"
          checked={disabledValue}
          onCheckedChange={(checked) => setValue('disabled' as never, checked as never)}
        />
        <Label htmlFor="record-disabled">Disabled</Label>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <span className="flex items-center gap-2">
              <LoadingSpinner size="sm" />
              Saving…
            </span>
          ) : (
            'Save Record'
          )}
        </Button>
      </div>
    </form>
  )
}
