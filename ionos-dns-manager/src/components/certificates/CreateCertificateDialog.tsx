import { useState } from 'react'
import { useCreateCertificate } from '@/hooks/useCertificates'
import type { CertificateType, AuthenticationMethod } from '@/types/ssl'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface CreateCertificateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const CERT_TYPES: { value: CertificateType; label: string }[] = [
  { value: 'SSL_STARTER', label: 'SSL Starter' },
  { value: 'SSL_STARTER_WILDCARD', label: 'SSL Starter Wildcard' },
  { value: 'SECURE_SITE_STARTER', label: 'Secure Site Starter' },
  { value: 'SECURE_SITE_STARTER_WILDCARD', label: 'Secure Site Starter Wildcard' },
]

const AUTH_METHODS: { value: AuthenticationMethod; label: string }[] = [
  { value: 'DNS', label: 'DNS (TXT Record)' },
  { value: 'FILE', label: 'FILE (.well-known)' },
  { value: 'EMAIL', label: 'EMAIL (hostmaster@)' },
]

export function CreateCertificateDialog({ open, onOpenChange }: CreateCertificateDialogProps) {
  const mutation = useCreateCertificate()
  const [certType, setCertType] = useState<CertificateType>('SSL_STARTER')
  const [commonName, setCommonName] = useState('')
  const [authMethod, setAuthMethod] = useState<AuthenticationMethod | ''>('')
  const [csr, setCsr] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!commonName.trim()) return

    mutation.mutate(
      {
        certificateType: certType,
        commonName: commonName.trim(),
        authenticationMethod: authMethod || undefined,
        csr: csr.trim() || undefined,
      },
      {
        onSuccess: () => {
          onOpenChange(false)
          setCommonName('')
          setCsr('')
          setAuthMethod('')
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>New Certificate</DialogTitle>
            <DialogDescription>
              Request a new SSL certificate. An unused certificate slot of the selected type is required.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="certType">Certificate Type</Label>
              <Select value={certType} onValueChange={(v) => setCertType(v as CertificateType)}>
                <SelectTrigger id="certType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CERT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="commonName">Common Name</Label>
              <Input
                id="commonName"
                placeholder="example.com"
                value={commonName}
                onChange={(e) => setCommonName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="authMethod">Authentication Method (optional)</Label>
              <Select value={authMethod} onValueChange={(v) => setAuthMethod(v as AuthenticationMethod)}>
                <SelectTrigger id="authMethod">
                  <SelectValue placeholder="Auto-detect" />
                </SelectTrigger>
                <SelectContent>
                  {AUTH_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="csr">CSR (optional)</Label>
              <Textarea
                id="csr"
                placeholder="-----BEGIN CERTIFICATE REQUEST-----&#10;...&#10;-----END CERTIFICATE REQUEST-----"
                value={csr}
                onChange={(e) => setCsr(e.target.value)}
                rows={4}
                className="font-mono text-xs"
              />
              <p className="text-[10px] text-muted-foreground">
                If no CSR is provided, the certificate is automatically installed on your IONOS website.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending || !commonName.trim()}>
              {mutation.isPending ? (
                <span className="flex items-center gap-2">
                  <LoadingSpinner size="sm" />
                  Creating…
                </span>
              ) : (
                'Create Certificate'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
