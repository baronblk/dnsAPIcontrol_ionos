import { useState } from 'react'
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react'
import { toast } from 'sonner'
import {
  useCertificate,
  useUnassignCertificate,
  useDcvAction,
} from '@/hooks/useCertificates'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'

interface CertificateDetailSheetProps {
  certificateId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

function statusBadge(status: string) {
  switch (status) {
    case 'ACTIVE':
      return (
        <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
          Active
        </Badge>
      )
    case 'PENDING':
      return (
        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
          Pending
        </Badge>
      )
    case 'EXPIRED':
      return <Badge variant="destructive">Expired</Badge>
    case 'REVOKED':
      return <Badge variant="outline">Revoked</Badge>
    case 'FAILED':
      return <Badge variant="destructive">Failed</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    void navigator.clipboard.writeText(text)
    setCopied(true)
    toast.success('Copied to clipboard')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Tooltip>
      <TooltipTrigger render={
        <Button variant="outline" size="icon" className="h-7 w-7 shrink-0" onClick={handleCopy}>
          {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
        </Button>
      } />
      <TooltipContent>Copy to clipboard</TooltipContent>
    </Tooltip>
  )
}

function CollapsiblePem({ label, pem }: { label: string; pem: string }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="space-y-1">
      <button
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        {label}
      </button>
      {expanded && (
        <div className="relative">
          <pre className="text-[10px] font-mono bg-muted px-3 py-2 rounded overflow-x-auto max-h-32 whitespace-pre-wrap break-all">
            {pem}
          </pre>
          <div className="absolute top-1 right-1">
            <CopyButton text={pem} />
          </div>
        </div>
      )}
    </div>
  )
}

export function CertificateDetailSheet({ certificateId, open, onOpenChange }: CertificateDetailSheetProps) {
  const { data: cert, isLoading, isError } = useCertificate(certificateId)
  const unassignMutation = useUnassignCertificate()
  const dcvMutation = useDcvAction(certificateId)
  const [showUnassignConfirm, setShowUnassignConfirm] = useState(false)
  const [showDcvConfirm, setShowDcvConfirm] = useState(false)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{cert?.commonName ?? 'Certificate Details'}</SheetTitle>
          {cert && (
            <SheetDescription>
              <Badge variant="outline" className="text-xs">
                {cert.certificateType.replace(/_/g, ' ')}
              </Badge>
            </SheetDescription>
          )}
        </SheetHeader>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner />
          </div>
        )}

        {isError && (
          <div className="text-center py-12 text-sm text-muted-foreground">
            Failed to load certificate details.
          </div>
        )}

        {cert && !isLoading && !isError && (
          <div className="space-y-6 px-4 pb-4">
            {/* Status */}
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Status</span>
              <div className="flex items-center gap-2">
                {statusBadge(cert.status)}
                {cert.deploymentStatus && (
                  <Badge variant="outline" className="text-xs">
                    {cert.deploymentStatus}
                  </Badge>
                )}
              </div>
            </div>

            {/* Authentication (only for PENDING) */}
            {cert.status === 'PENDING' && cert.authenticationSummary && (
              <div className="space-y-2">
                <span className="text-sm font-medium">Domain Validation</span>
                <div className="space-y-1.5 text-xs bg-muted/50 rounded-md p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Method</span>
                    <Badge variant="outline" className="text-[10px]">
                      {cert.authenticationSummary.method}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Status</span>
                    <Badge
                      variant={cert.authenticationSummary.status === 'COMPLETED' ? 'default' : 'secondary'}
                      className="text-[10px]"
                    >
                      {cert.authenticationSummary.status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  {cert.authenticationSummary.name && (
                    <div>
                      <span className="text-muted-foreground">Name</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <code className="flex-1 font-mono bg-muted px-2 py-1 rounded text-[10px] break-all">
                          {cert.authenticationSummary.name}
                        </code>
                        <CopyButton text={cert.authenticationSummary.name} />
                      </div>
                    </div>
                  )}
                  {cert.authenticationSummary.content && (
                    <div>
                      <span className="text-muted-foreground">Content</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <code className="flex-1 font-mono bg-muted px-2 py-1 rounded text-[10px] break-all">
                          {cert.authenticationSummary.content}
                        </code>
                        <CopyButton text={cert.authenticationSummary.content} />
                      </div>
                    </div>
                  )}
                  {cert.authenticationSummary.status === 'WAITING_FOR_CUSTOMER' && (
                    <Tooltip>
                      <TooltipTrigger render={
                        <Button
                          size="sm"
                          className="w-full mt-2"
                          onClick={() => setShowDcvConfirm(true)}
                          disabled={dcvMutation.isPending}
                        >
                          {dcvMutation.isPending ? (
                            <span className="flex items-center gap-1">
                              <LoadingSpinner size="sm" />
                              Submitting…
                            </span>
                          ) : (
                            'Complete DCV'
                          )}
                        </Button>
                      } />
                      <TooltipContent>Confirm that domain validation is set up</TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </div>
            )}

            {/* Validity */}
            {(cert.validFrom || cert.validUntil) && (
              <div className="space-y-1.5">
                <span className="text-sm font-medium">Validity</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {cert.validFrom && (
                    <div>
                      <span className="text-muted-foreground">From</span>
                      <p>
                        {new Date(cert.validFrom).toLocaleDateString('de-DE', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  )}
                  {cert.validUntil && (
                    <div>
                      <span className="text-muted-foreground">Until</span>
                      <p>
                        {new Date(cert.validUntil).toLocaleDateString('de-DE', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Certificate Details */}
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Details</span>
              <div className="space-y-1 text-xs">
                {cert.serialNumber && (
                  <div className="flex items-center justify-between py-1">
                    <span className="text-muted-foreground">Serial Number</span>
                    <code className="font-mono text-[10px] truncate max-w-[200px]" title={cert.serialNumber}>
                      {cert.serialNumber}
                    </code>
                  </div>
                )}
                {cert.authenticationMethod && (
                  <div className="flex items-center justify-between py-1">
                    <span className="text-muted-foreground">Auth Method</span>
                    <Badge variant="outline" className="text-[10px]">{cert.authenticationMethod}</Badge>
                  </div>
                )}
                {cert.caOrderId && (
                  <div className="flex items-center justify-between py-1">
                    <span className="text-muted-foreground">CA Order ID</span>
                    <code className="font-mono text-[10px]">{cert.caOrderId}</code>
                  </div>
                )}
              </div>
            </div>

            {/* Alternative Names */}
            {cert.alternativeNames && cert.alternativeNames.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-sm font-medium">
                  Alternative Names ({cert.alternativeNames.length})
                </span>
                <div className="flex flex-wrap gap-1">
                  {cert.alternativeNames.map((name) => (
                    <Badge key={name} variant="outline" className="text-xs font-mono">
                      {name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Certificate PEM */}
            {cert.certificate && (
              <div className="space-y-1.5">
                <span className="text-sm font-medium">Certificate</span>
                <CollapsiblePem label="Show PEM" pem={cert.certificate} />
              </div>
            )}

            {/* CA Certificates */}
            {cert.caCertificates && cert.caCertificates.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-sm font-medium">CA Certificates</span>
                {cert.caCertificates.map((ca, i) => (
                  <CollapsiblePem
                    key={i}
                    label={`${ca.type} Certificate`}
                    pem={ca.certificate}
                  />
                ))}
              </div>
            )}

            {/* Replaced Certificates */}
            {cert.replacedCertificates && cert.replacedCertificates.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-sm font-medium">Replaced Certificates</span>
                <div className="space-y-1">
                  {cert.replacedCertificates.map((rc) => (
                    <div key={rc.id} className="text-xs font-mono bg-muted px-3 py-1.5 rounded">
                      {rc.serialNumber ?? rc.id}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Unassign Action */}
            <div className="pt-2 border-t">
              <Tooltip>
                <TooltipTrigger render={
                  <Button
                    variant="destructive"
                    size="sm"
                    className="w-full"
                    onClick={() => setShowUnassignConfirm(true)}
                    disabled={unassignMutation.isPending}
                  >
                    Unassign Certificate
                  </Button>
                } />
                <TooltipContent>Remove this certificate and free the slot</TooltipContent>
              </Tooltip>
            </div>
          </div>
        )}

        {/* DCV Confirm Dialog */}
        <ConfirmDialog
          open={showDcvConfirm}
          onOpenChange={setShowDcvConfirm}
          title="Complete Domain Validation"
          description="Confirm that you have set up the required DNS record or file for domain validation. The CA will verify your domain ownership."
          confirmLabel="Complete DCV"
          loadingLabel="Submitting…"
          variant="default"
          isLoading={dcvMutation.isPending}
          onConfirm={() => {
            if (cert?.authenticationSummary?.id) {
              dcvMutation.mutate(cert.authenticationSummary.id, {
                onSuccess: () => setShowDcvConfirm(false),
              })
            }
          }}
        />

        {/* Unassign Confirm Dialog */}
        <ConfirmDialog
          open={showUnassignConfirm}
          onOpenChange={setShowUnassignConfirm}
          title="Unassign Certificate"
          description="This will unassign the certificate and free the slot for a new one. The certificate will no longer be active."
          confirmLabel="Unassign"
          loadingLabel="Unassigning…"
          variant="destructive"
          isLoading={unassignMutation.isPending}
          onConfirm={() => {
            unassignMutation.mutate(certificateId, {
              onSuccess: () => {
                setShowUnassignConfirm(false)
                onOpenChange(false)
              },
            })
          }}
        />
      </SheetContent>
    </Sheet>
  )
}
