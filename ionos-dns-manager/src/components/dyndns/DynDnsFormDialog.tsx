import { useState, useRef } from 'react'
import type { ReactNode, KeyboardEvent } from 'react'
import { useForm, useController } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Copy, Check, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { dyndnsSchema, type DynDnsFormValues } from '@/utils/validation'
import { useCreateDynDns, useUpdateDynDns } from '@/hooks/useDynDns'
import type { DynDnsResponse } from '@/types/dns'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { IonosImportDialog, parseIonosCsv, parseIonosJson } from './IonosImportDialog'

interface DynDnsFormDialogProps {
  mode: 'create' | 'edit'
  entry?: DynDnsResponse
  trigger: ReactNode
}

export function DynDnsFormDialog({ mode, entry, trigger }: DynDnsFormDialogProps) {
  const [open, setOpen] = useState(false)
  const [createdUrl, setCreatedUrl] = useState<string | null>(null)
  const [urlCopied, setUrlCopied] = useState(false)

  const createMutation = useCreateDynDns()
  const updateMutation = useUpdateDynDns()
  const isLoading = createMutation.isPending || updateMutation.isPending

  const form = useForm<DynDnsFormValues>({
    resolver: zodResolver(dyndnsSchema),
    defaultValues: {
      domains: entry?.domains ?? [],
      description: entry?.description ?? '',
    },
  })

  const { handleSubmit, formState: { errors }, register } = form
  const { field: domainsField } = useController({ name: 'domains', control: form.control })
  const domains = domainsField.value

  const [domainInput, setDomainInput] = useState('')
  const csvInputRef = useRef<HTMLInputElement>(null)
  const [ionosRows, setIonosRows] = useState<ReturnType<typeof parseIonosCsv>>(null)

  const addDomain = () => {
    const trimmed = domainInput.trim()
    if (!trimmed) return
    if (domains.includes(trimmed)) {
      toast.error('Domain already added')
      return
    }
    domainsField.onChange([...domains, trimmed])
    setDomainInput('')
  }

  const removeDomain = (domain: string) => {
    domainsField.onChange(domains.filter((d) => d !== domain))
  }

  const importCsv = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large (max 5 MB)')
      if (csvInputRef.current) csvInputRef.current.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string

      // Detect IONOS domains export format (JSON or CSV)
      const ionosParsed = parseIonosJson(text) ?? parseIonosCsv(text)
      if (ionosParsed !== null) {
        setIonosRows(ionosParsed)
        if (csvInputRef.current) csvInputRef.current.value = ''
        return
      }

      // Standard CSV: comma- or newline-separated domain list
      const parsed = text
        .split(/[\r\n,]+/)
        .map((d) => d.trim().toLowerCase())
        .filter((d) => d.length > 0)
      const current = new Set(domains)
      const added = parsed.filter((d) => !current.has(d))
      const dupes = parsed.length - added.length
      if (added.length > 0) {
        domainsField.onChange([...domains, ...added])
        toast.success(`${added.length} domain${added.length > 1 ? 's' : ''} imported${dupes > 0 ? `, ${dupes} duplicate${dupes > 1 ? 's' : ''} skipped` : ''}`)
      } else {
        toast.error('No new domains found in CSV')
      }
      if (csvInputRef.current) csvInputRef.current.value = ''
    }
    reader.readAsText(file)
  }

  const handleIonosImport = (selectedDomains: string[]) => {
    const current = new Set(domains)
    const added = selectedDomains.filter((d) => !current.has(d))
    const dupes = selectedDomains.length - added.length
    if (added.length > 0) {
      domainsField.onChange([...domains, ...added])
      toast.success(`${added.length} Domain${added.length !== 1 ? 's' : ''} importiert${dupes > 0 ? `, ${dupes} Duplikat${dupes !== 1 ? 'e' : ''} übersprungen` : ''}`)
    } else {
      toast.error('Alle gewählten Domains sind bereits vorhanden')
    }
    setIonosRows(null)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addDomain()
    }
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Auto-add pending domain input before submitting
    const trimmed = domainInput.trim()
    if (trimmed && !domains.includes(trimmed)) {
      domainsField.onChange([...domains, trimmed])
      setDomainInput('')
    }
    // Use setTimeout to let React process the state update
    setTimeout(() => {
      void handleSubmit(async (values) => {
        if (mode === 'create') {
          const response = await createMutation.mutateAsync(values)
          setCreatedUrl(response.updateUrl)
        } else if (entry) {
          await updateMutation.mutateAsync({
            bulkId: entry.bulkId,
            payload: values,
          })
          setOpen(false)
        }
      })()
    }, 0)
  }

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      setCreatedUrl(null)
      setUrlCopied(false)
      form.reset({
        domains: entry?.domains ?? [],
        description: entry?.description ?? '',
      })
      setDomainInput('')
    }
    setOpen(isOpen)
  }

  const copyUrl = () => {
    if (createdUrl) {
      void navigator.clipboard.writeText(createdUrl)
      setUrlCopied(true)
      toast.success('Update URL copied')
      setTimeout(() => setUrlCopied(false), 2000)
    }
  }

  return (
    <>
      <span onClick={() => setOpen(true)}>{trigger}</span>
      {ionosRows !== null && (
        <IonosImportDialog
          open={true}
          rows={ionosRows}
          onImport={handleIonosImport}
          onCancel={() => setIonosRows(null)}
        />
      )}
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {createdUrl
                ? 'Dynamic DNS Activated'
                : mode === 'create'
                  ? 'Create Dynamic DNS'
                  : 'Edit Dynamic DNS'}
            </DialogTitle>
            {!createdUrl && (
              <DialogDescription>
                {mode === 'create'
                  ? 'Activate Dynamic DNS for one or more (sub)domains.'
                  : 'Update the domains and description for this DynDNS entry.'}
              </DialogDescription>
            )}
          </DialogHeader>

          {createdUrl ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Use this URL to update the IP address for your domains.
                Call it periodically (e.g. via cron job) from your network.
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs font-mono bg-muted px-3 py-2 rounded break-all">
                  {createdUrl}
                </code>
                <Button variant="outline" size="icon" className="shrink-0" onClick={copyUrl}>
                  {urlCopied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <div className="flex justify-end">
                <Button onClick={() => handleClose(false)}>Done</Button>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              {/* Domains */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Domains</Label>
                  <button
                    type="button"
                    className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                    onClick={() => csvInputRef.current?.click()}
                  >
                    <Upload className="h-3 w-3" />
                    Import
                  </button>
                  <input
                    ref={csvInputRef}
                    type="file"
                    accept=".csv,.txt,.json,application/json,text/plain,text/csv"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) importCsv(file)
                    }}
                  />
                </div>
                {domains.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
                    {domains.map((domain) => (
                      <Badge
                        key={domain}
                        variant="secondary"
                        className="font-mono text-xs gap-1 pr-1"
                      >
                        {domain}
                        <button
                          type="button"
                          className="ml-0.5 rounded-full hover:bg-muted-foreground/20 p-0.5"
                          onClick={() => removeDomain(domain)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <Input
                    placeholder="example.com"
                    value={domainInput}
                    onChange={(e) => setDomainInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="font-mono"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={addDomain}>
                    Add
                  </Button>
                </div>
                {errors.domains && (
                  <p className="text-xs text-destructive">{errors.domains.message}</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label htmlFor="dyndns-description">Description</Label>
                <Input
                  id="dyndns-description"
                  placeholder="My DynDNS"
                  {...register('description')}
                />
                {errors.description && (
                  <p className="text-xs text-destructive">{errors.description.message}</p>
                )}
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleClose(false)}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <LoadingSpinner size="sm" />
                      {mode === 'create' ? 'Activating…' : 'Updating…'}
                    </span>
                  ) : mode === 'create' ? (
                    'Activate DynDNS'
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
