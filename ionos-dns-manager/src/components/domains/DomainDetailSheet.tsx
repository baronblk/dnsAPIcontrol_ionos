import { useState } from 'react'
import { Copy, Check, Eye, EyeOff, Shield, Lock, RefreshCw, Globe2, Server, ArrowRightLeft, Mail, Download, FileCheck } from 'lucide-react'
import { toast } from 'sonner'
import {
  useDomain,
  useNameservers,
  useDomainStatuses,
  useDnssec,
  useTldFeatures,
  useDisablePrivacy,
  useRegenerateAuthCode,
  useRequestStatusWithToast,
  useTransferIn,
  useTransferOut,
  useResendEmailVerification,
  useDataQuality,
  useDownloadOwnership,
} from '@/hooks/useDomains'
import type { DomainDetails, TransferInAction, TransferOutAction } from '@/types/domains'
import { StatusToggle } from './StatusToggle'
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

interface DomainDetailSheetProps {
  domainId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

function FeatureRow({ icon: Icon, label, enabled }: { icon: React.ElementType; label: string; enabled: boolean }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2 text-sm">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <span>{label}</span>
      </div>
      <Badge variant={enabled ? 'default' : 'outline'} className="text-xs">
        {enabled ? 'Enabled' : 'Disabled'}
      </Badge>
    </div>
  )
}

function PrivacyRow({ domainId, enabled }: { domainId: string; enabled: boolean }) {
  const [showConfirm, setShowConfirm] = useState(false)
  const [requestId, setRequestId] = useState<string | null>(null)
  const mutation = useDisablePrivacy(domainId)
  const requestStatus = useRequestStatusWithToast(requestId, domainId)

  const isPolling = requestStatus.data && !['FINISHED', 'FAILED', 'CANCELLED'].includes(requestStatus.data.status)

  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2 text-sm">
        <Globe2 className="h-4 w-4 text-muted-foreground" />
        <span>WHOIS Privacy</span>
        {isPolling && (
          <Badge variant="secondary" className="text-[10px]">
            {requestStatus.data!.status}
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Badge variant={enabled ? 'default' : 'outline'} className="text-xs">
          {enabled ? 'Enabled' : 'Disabled'}
        </Badge>
        {enabled && (
          <Tooltip>
            <TooltipTrigger render={
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs text-destructive"
                onClick={() => setShowConfirm(true)}
                disabled={mutation.isPending || !!isPolling}
              >
                Disable
              </Button>
            } />
            <TooltipContent>Disable WHOIS privacy protection</TooltipContent>
          </Tooltip>
        )}
      </div>

      <ConfirmDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        title="Disable WHOIS Privacy"
        description="This will expose your contact information in public WHOIS records. This action cannot be reversed through this interface."
        confirmLabel="Disable Privacy"
        loadingLabel="Disabling…"
        variant="destructive"
        isLoading={mutation.isPending}
        onConfirm={() => {
          mutation.mutate(undefined, {
            onSuccess: (data) => {
              setRequestId(data.id)
              setShowConfirm(false)
            },
          })
        }}
      />
    </div>
  )
}

function AuthCodeDisplay({ authCode, domainId }: { authCode: string; domainId: string }) {
  const [visible, setVisible] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showRegenConfirm, setShowRegenConfirm] = useState(false)
  const [regenRequestId, setRegenRequestId] = useState<string | null>(null)
  const regenMutation = useRegenerateAuthCode(domainId)
  const requestStatus = useRequestStatusWithToast(regenRequestId, domainId)

  const isPolling = requestStatus.data && !['FINISHED', 'FAILED', 'CANCELLED'].includes(requestStatus.data.status)

  const handleCopy = () => {
    void navigator.clipboard.writeText(authCode)
    setCopied(true)
    toast.success('Auth code copied')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Auth Code</span>
        <div className="flex items-center gap-1.5">
          {isPolling && (
            <Badge variant="secondary" className="text-[10px]">
              {requestStatus.data!.status}
            </Badge>
          )}
          <Tooltip>
            <TooltipTrigger render={
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={() => setShowRegenConfirm(true)}
                disabled={regenMutation.isPending || !!isPolling}
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                Regenerate
              </Button>
            } />
            <TooltipContent>Generate a new auth code (invalidates the current one)</TooltipContent>
          </Tooltip>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <code className="flex-1 text-xs font-mono bg-muted px-3 py-2 rounded">
          {visible ? authCode : '••••••••••••'}
        </code>
        <Tooltip>
          <TooltipTrigger render={
            <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </Button>
          } />
          <TooltipContent>{visible ? 'Hide auth code' : 'Show auth code'}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={
            <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
            </Button>
          } />
          <TooltipContent>Copy auth code to clipboard</TooltipContent>
        </Tooltip>
      </div>

      <ConfirmDialog
        open={showRegenConfirm}
        onOpenChange={setShowRegenConfirm}
        title="Regenerate Auth Code"
        description="This will invalidate the current auth code and generate a new one. Any pending transfers using the old code will fail."
        confirmLabel="Regenerate"
        loadingLabel="Regenerating…"
        variant="default"
        isLoading={regenMutation.isPending}
        onConfirm={() => {
          regenMutation.mutate(undefined, {
            onSuccess: (data) => {
              setRegenRequestId(data.id)
              setShowRegenConfirm(false)
            },
          })
        }}
      />
    </div>
  )
}

function TldFeaturesSection({ tld }: { tld: string }) {
  const { data, isLoading } = useTldFeatures(tld)

  if (isLoading) return <SectionSkeleton />
  if (!data) return null

  const features = [
    { label: 'Private Registration', supported: data.privateRegistrationSupported },
    { label: 'IDN Domains', supported: data.idnSupported },
    { label: 'Auth Info', supported: data.authInfoSupported },
    { label: 'Auth Info Change', supported: data.authInfoChangeSupported },
    { label: 'DNSSEC', supported: data.dnsSecSupported },
    { label: 'Transfer', supported: data.transferSupported },
    { label: 'Auto-Renew', supported: data.autorenewSupported },
  ]

  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium">TLD Capabilities (.{tld})</span>
      <div className="divide-y">
        {features.map((f) => (
          <div key={f.label} className="flex items-center justify-between py-1">
            <span className="text-xs text-muted-foreground">{f.label}</span>
            <Badge variant={f.supported ? 'default' : 'outline'} className="text-[10px]">
              {f.supported ? 'Supported' : 'N/A'}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  )
}

function TransferActionsSection({ domainId, domain }: { domainId: string; domain: DomainDetails }) {
  const [showConfirm, setShowConfirm] = useState(false)
  const [pendingAction, setPendingAction] = useState<{
    type: 'in' | 'out'
    action: TransferInAction | TransferOutAction
    label: string
    description: string
    variant: 'default' | 'destructive'
  } | null>(null)

  const transferInMutation = useTransferIn(domainId)
  const transferOutMutation = useTransferOut(domainId)

  const processType = domain.status?.processStatus?.type
  const isTransferIn = processType === 'TRANSFER_IN' || processType === 'INCOMING_TRANSFER'
  const isTransferOut = processType === 'TRANSFER_OUT' || processType === 'OUTGOING_TRANSFER'

  if (!isTransferIn && !isTransferOut) return null

  const handleAction = (
    type: 'in' | 'out',
    action: TransferInAction | TransferOutAction,
    label: string,
    description: string,
    variant: 'default' | 'destructive' = 'default',
  ) => {
    setPendingAction({ type, action, label, description, variant })
    setShowConfirm(true)
  }

  const handleConfirm = () => {
    if (!pendingAction) return
    const onSuccess = () => setShowConfirm(false)
    if (pendingAction.type === 'in') {
      transferInMutation.mutate(pendingAction.action as TransferInAction, { onSuccess })
    } else {
      transferOutMutation.mutate(pendingAction.action as TransferOutAction, { onSuccess })
    }
  }

  const isPending = transferInMutation.isPending || transferOutMutation.isPending

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium">Transfer Actions</span>
      <div className="flex flex-wrap gap-2">
        {isTransferIn && (
          <>
            <Tooltip>
              <TooltipTrigger render={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleAction('in', 'RETRY', 'Retry Transfer', 'Retry the incoming domain transfer?')}
                  disabled={isPending}
                >
                  <ArrowRightLeft className="h-3.5 w-3.5 mr-1" />
                  Retry
                </Button>
              } />
              <TooltipContent>Retry the incoming domain transfer</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger render={
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive"
                  onClick={() => handleAction('in', 'CANCEL', 'Cancel Transfer', 'Cancel the incoming domain transfer? This cannot be undone.', 'destructive')}
                  disabled={isPending}
                >
                  Cancel Transfer
                </Button>
              } />
              <TooltipContent>Cancel the incoming transfer (irreversible)</TooltipContent>
            </Tooltip>
          </>
        )}
        {isTransferOut && (
          <Tooltip>
            <TooltipTrigger render={
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAction('out', 'RESEND_FOA', 'Resend FOA', 'Resend the Form of Authorization email for the outgoing transfer?')}
                disabled={isPending}
              >
                <Mail className="h-3.5 w-3.5 mr-1" />
                Resend FOA
              </Button>
            } />
            <TooltipContent>Resend the Form of Authorization email</TooltipContent>
          </Tooltip>
        )}
      </div>

      <ConfirmDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        title={pendingAction?.label ?? ''}
        description={pendingAction?.description ?? ''}
        confirmLabel={pendingAction?.label ?? 'Confirm'}
        variant={pendingAction?.variant ?? 'default'}
        isLoading={isPending}
        onConfirm={handleConfirm}
      />
    </div>
  )
}

function NameserversSection({ domainId }: { domainId: string }) {
  const { data, isLoading } = useNameservers(domainId)

  if (isLoading) return <SectionSkeleton />
  if (!data) return null

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">Nameservers</span>
        <Badge variant={data.type === 'CUSTOM' ? 'secondary' : 'outline'} className="text-[10px]">
          {data.type}
        </Badge>
      </div>
      <div className="space-y-1.5">
        {data.nameservers.map((ns) => (
          <div key={ns.name} className="text-xs font-mono bg-muted px-3 py-2 rounded">
            <div className="flex items-center gap-1.5">
              <Server className="h-3 w-3 text-muted-foreground shrink-0" />
              <span>{ns.name}</span>
            </div>
            {ns.ipV4Addresses?.map((ip) => (
              <div key={ip} className="ml-[18px] text-muted-foreground">{ip}</div>
            ))}
            {ns.ipV6Addresses?.map((ip) => (
              <div key={ip} className="ml-[18px] text-muted-foreground">{ip}</div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function StatusesSection({ domainId }: { domainId: string }) {
  const { data, isLoading } = useDomainStatuses(domainId)

  if (isLoading) return <SectionSkeleton />
  if (!data?.domainStatuses) return null

  const entries = Object.entries(data.domainStatuses)
  if (entries.length === 0) return null

  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium">Domain Protection</span>
      <div className="divide-y">
        {entries.map(([key, entry]) => (
          <StatusToggle
            key={key}
            domainId={domainId}
            statusKey={key}
            entry={entry}
          />
        ))}
      </div>
    </div>
  )
}

function DnssecSection({ domainId, nsType }: { domainId: string; nsType?: 'DEFAULT' | 'CUSTOM' }) {
  const { data, isLoading } = useDnssec(domainId)

  if (isLoading) return <SectionSkeleton />
  if (!data?.secDns?.dsData?.length) return null

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">DNSSEC Records</span>
        {nsType === 'DEFAULT' && (
          <Badge variant="outline" className="text-[10px]">
            Managed by IONOS
          </Badge>
        )}
      </div>
      <div className="rounded-md border overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left px-2 py-1.5 font-medium text-muted-foreground">KeyTag</th>
              <th className="text-left px-2 py-1.5 font-medium text-muted-foreground">Alg</th>
              <th className="text-left px-2 py-1.5 font-medium text-muted-foreground">Type</th>
              <th className="text-left px-2 py-1.5 font-medium text-muted-foreground">Digest</th>
            </tr>
          </thead>
          <tbody>
            {data.secDns.dsData.map((ds, i) => (
              <tr key={i} className="border-t">
                <td className="px-2 py-1.5 font-mono">{ds.keyTag}</td>
                <td className="px-2 py-1.5 font-mono">{ds.alg}</td>
                <td className="px-2 py-1.5 font-mono">{ds.digestType}</td>
                <td className="px-2 py-1.5 font-mono truncate max-w-[120px]" title={ds.digest}>
                  {ds.digest.slice(0, 16)}…
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function EmailVerificationRow({ domainId, status }: { domainId: string; status?: string }) {
  const mutation = useResendEmailVerification(domainId)

  if (status !== 'EMAIL_VERIFICATION_PENDING') return null

  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2 text-sm">
        <Mail className="h-4 w-4 text-muted-foreground" />
        <span>Email Verification</span>
        <Badge variant="secondary" className="text-[10px]">Pending</Badge>
      </div>
      <Tooltip>
        <TooltipTrigger render={
          <Button
            variant="outline"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <span className="flex items-center gap-1">
                <LoadingSpinner size="sm" />
                Sending…
              </span>
            ) : (
              'Resend Email'
            )}
          </Button>
        } />
        <TooltipContent>Resend the domain verification email</TooltipContent>
      </Tooltip>
    </div>
  )
}

function DataQualityRow({ domainId, tld }: { domainId: string; tld: string }) {
  const mutation = useDataQuality(domainId)

  if (tld !== 'uk' && tld !== 'co.uk') return null

  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2 text-sm">
        <FileCheck className="h-4 w-4 text-muted-foreground" />
        <span>Data Quality</span>
        <Badge variant="outline" className="text-[10px]">Nominet</Badge>
      </div>
      <Tooltip>
        <TooltipTrigger render={
          <Button
            variant="outline"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <span className="flex items-center gap-1">
                <LoadingSpinner size="sm" />
                Validating…
              </span>
            ) : (
              'Validate'
            )}
          </Button>
        } />
        <TooltipContent>Validate domain data quality with Nominet</TooltipContent>
      </Tooltip>
    </div>
  )
}

function OwnershipRow({ domainId }: { domainId: string }) {
  const mutation = useDownloadOwnership(domainId)

  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2 text-sm">
        <Download className="h-4 w-4 text-muted-foreground" />
        <span>Ownership Certificate</span>
      </div>
      <Tooltip>
        <TooltipTrigger render={
          <Button
            variant="outline"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <span className="flex items-center gap-1">
                <LoadingSpinner size="sm" />
                Downloading…
              </span>
            ) : (
              'Download PDF'
            )}
          </Button>
        } />
        <TooltipContent>Download ownership certificate as PDF</TooltipContent>
      </Tooltip>
    </div>
  )
}

function SectionSkeleton() {
  return (
    <div className="space-y-2">
      <div className="h-4 bg-muted rounded w-24 animate-pulse" />
      <div className="h-8 bg-muted rounded animate-pulse" />
    </div>
  )
}

export function DomainDetailSheet({ domainId, open, onOpenChange }: DomainDetailSheetProps) {
  const { data: domain, isLoading, isError } = useDomain(domainId)
  const { data: nsData } = useNameservers(domainId)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{domain?.name ?? 'Domain Details'}</SheetTitle>
          {domain && (
            <SheetDescription>
              <Badge variant="outline" className="font-mono text-xs uppercase">
                .{domain.tld}
              </Badge>
              {domain.domainType === 'X_DOMAIN' && (
                <Badge variant="secondary" className="ml-1.5 text-xs">
                  External
                </Badge>
              )}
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
            Failed to load domain details.
          </div>
        )}

        {domain && !isLoading && !isError && (
          <div className="space-y-6 px-4 pb-4">
            {/* Status */}
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Status</span>
              <div>
                {domain.pendingProvisioning ? (
                  <Badge variant="secondary">Provisioning</Badge>
                ) : domain.status?.provisioningStatus?.type === 'ACTIVE' || !domain.status ? (
                  <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    Active
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    {domain.status.provisioningStatus?.type ?? 'Unknown'}
                  </Badge>
                )}
              </div>
            </div>

            {/* Email Verification (only during pending) */}
            <EmailVerificationRow
              domainId={domainId}
              status={domain.status?.processStatus?.type}
            />

            {/* Transfer Actions (only during transfers) */}
            <TransferActionsSection domainId={domainId} domain={domain} />

            {/* Expiration */}
            {domain.expirationDate && (
              <div className="space-y-1.5">
                <span className="text-sm font-medium">Expiration Date</span>
                <p className="text-sm text-muted-foreground">
                  {new Date(domain.expirationDate).toLocaleDateString('de-DE', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>
            )}

            {/* Features */}
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Features</span>
              <div className="divide-y">
                <FeatureRow icon={Lock} label="Domain Lock" enabled={domain.domainLock} />
                <FeatureRow icon={Lock} label="Transfer Lock" enabled={domain.transferLock} />
                <FeatureRow icon={RefreshCw} label="Auto-Renew" enabled={domain.autoRenew} />
                <FeatureRow icon={Shield} label="DNSSEC" enabled={domain.dnsSecEnabled} />
                <PrivacyRow domainId={domainId} enabled={domain.privacyEnabled} />
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Actions</span>
              <div className="divide-y">
                <DataQualityRow domainId={domainId} tld={domain.tld} />
                <OwnershipRow domainId={domainId} />
              </div>
            </div>

            {/* TLD Capabilities */}
            <TldFeaturesSection tld={domain.tld} />

            {/* Nameservers */}
            <NameserversSection domainId={domainId} />

            {/* Domain Protection / Statuses */}
            <StatusesSection domainId={domainId} />

            {/* DNSSEC Records */}
            <DnssecSection domainId={domainId} nsType={nsData?.type} />

            {/* IDN Encoded Name */}
            {domain.encodedName && domain.encodedName !== domain.name && (
              <div className="space-y-1.5">
                <span className="text-sm font-medium">Encoded Name (IDN)</span>
                <code className="block text-xs font-mono bg-muted px-3 py-2 rounded">
                  {domain.encodedName}
                </code>
              </div>
            )}

            {/* Auth Code */}
            {domain.authInfo && <AuthCodeDisplay authCode={domain.authInfo} domainId={domainId} />}

            {/* Domain Type */}
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Type</span>
              <p className="text-sm text-muted-foreground">
                {domain.domainType === 'DOMAIN' ? 'IONOS Domain' : 'External Domain'}
              </p>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
