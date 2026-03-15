import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { subdomainSchema, type SubdomainFormValues } from '@/utils/validation'
import { useCreateRecord } from '@/hooks/useRecords'
import { TTL_PRESETS } from '@/utils/recordHelpers'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'

interface SubdomainDialogProps {
  zoneId: string
  zoneName: string
}

const SUBDOMAIN_TYPES = [
  { value: 'A' as const, label: 'A', desc: 'IPv4' },
  { value: 'AAAA' as const, label: 'AAAA', desc: 'IPv6' },
  { value: 'CNAME' as const, label: 'CNAME', desc: 'Alias' },
]

const CONTENT_CONFIG = {
  A: { label: 'IPv4 Address', placeholder: '93.184.216.34' },
  AAAA: { label: 'IPv6 Address', placeholder: '2001:db8::1' },
  CNAME: { label: 'Target Hostname', placeholder: 'example.com.' },
}

export function SubdomainDialog({ zoneId, zoneName }: SubdomainDialogProps) {
  const [open, setOpen] = useState(false)
  const createMutation = useCreateRecord(zoneId)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<SubdomainFormValues>({
    resolver: zodResolver(subdomainSchema),
    defaultValues: { type: 'A', subdomain: '', content: '', ttl: 3600 },
  })

  const recordType = watch('type')
  const subdomain = watch('subdomain')
  const content = watch('content')
  const ttl = watch('ttl')
  const config = CONTENT_CONFIG[recordType]

  const preview = subdomain
    ? `${subdomain}.${zoneName} → ${content || '?'}`
    : null

  const handleTypeChange = (newType: 'A' | 'AAAA' | 'CNAME') => {
    setValue('type', newType)
    setValue('content', '', { shouldValidate: false })
  }

  const onSubmit = handleSubmit(async (values) => {
    await createMutation.mutateAsync({
      name: values.subdomain,
      type: values.type,
      content: values.content,
      ttl: values.ttl,
      disabled: false,
    })
    reset({ type: 'A', subdomain: '', content: '', ttl: 3600 })
    setOpen(false)
  })

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      reset({ type: 'A', subdomain: '', content: '', ttl: 3600 })
    }
    setOpen(isOpen)
  }

  return (
    <>
      <Tooltip>
        <TooltipTrigger render={
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Add Subdomain
          </Button>
        } />
        <TooltipContent>Create a subdomain with A record</TooltipContent>
      </Tooltip>

      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Subdomain</DialogTitle>
            <DialogDescription>
              Create a DNS record to set up a subdomain for {zoneName}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} className="space-y-4">
            {/* Record Type */}
            <div className="space-y-1.5">
              <Label>Record Type</Label>
              <div className="flex gap-1.5">
                {SUBDOMAIN_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded border transition-colors ${
                      recordType === t.value
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background border-border hover:bg-muted'
                    }`}
                    onClick={() => handleTypeChange(t.value)}
                  >
                    <span className="font-semibold">{t.label}</span>
                    <span className="opacity-70">{t.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Subdomain Name */}
            <div className="space-y-1.5">
              <Label htmlFor="sd-name">Subdomain</Label>
              <div className="flex items-center gap-1.5">
                <Input
                  id="sd-name"
                  placeholder="e.g. www, app, blog"
                  className="flex-1"
                  {...register('subdomain')}
                />
                <Badge variant="outline" className="font-mono text-xs shrink-0 whitespace-nowrap">
                  .{zoneName}
                </Badge>
              </div>
              {errors.subdomain && (
                <p className="text-xs text-destructive">{errors.subdomain.message}</p>
              )}
            </div>

            {/* Content (dynamic) */}
            <div className="space-y-1.5">
              <Label htmlFor="sd-content">{config.label}</Label>
              <Input
                id="sd-content"
                placeholder={config.placeholder}
                className={recordType !== 'CNAME' ? 'font-mono' : ''}
                {...register('content')}
              />
              {errors.content && (
                <p className="text-xs text-destructive">{errors.content.message}</p>
              )}
            </div>

            {/* TTL */}
            <div className="space-y-1.5">
              <Label>TTL</Label>
              <div className="flex gap-1.5 flex-wrap">
                {TTL_PRESETS.slice(0, 4).map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    className={`text-xs px-2 py-0.5 rounded border transition-colors ${
                      ttl === preset.value
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background border-border hover:bg-muted'
                    }`}
                    onClick={() => setValue('ttl', preset.value)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Preview */}
            {preview && (
              <div className="rounded-md bg-muted px-3 py-2 text-sm font-mono">
                {preview}
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleClose(false)}
                disabled={createMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? (
                  <span className="flex items-center gap-2">
                    <LoadingSpinner size="sm" />
                    Creating…
                  </span>
                ) : (
                  `Create ${recordType} Record`
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
