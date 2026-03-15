import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import type { DomainStatusEntry, DomainStatusesUpdatePayload } from '@/types/domains'
import { useUpdateDomainStatuses } from '@/hooks/useDomains'

const PLATFORM_INTENTS = [
  'EMAIL_VERIFICATION_EXPIRED',
  'OWNER_CHANGE_LOCK',
  'DOMAINS_GUARD_LOCK',
]

const STATUS_LABELS: Record<string, string> = {
  clientDeleteProhibited: 'Delete Protection',
  clientHold: 'Client Hold',
  clientRenewProhibited: 'Renew Protection',
  clientTransferProhibited: 'Transfer Protection',
  clientUpdateProhibited: 'Update Protection',
}

const STATUS_DESCRIPTIONS: Record<string, string> = {
  clientDeleteProhibited: 'Prevent accidental domain deletion',
  clientHold: 'Suspend domain name resolution',
  clientRenewProhibited: 'Prevent domain renewal',
  clientTransferProhibited: 'Prevent transfer to another registrar',
  clientUpdateProhibited: 'Prevent changes to domain settings',
}

interface StatusToggleProps {
  domainId: string
  statusKey: string
  entry: DomainStatusEntry
}

export function StatusToggle({ domainId, statusKey, entry }: StatusToggleProps) {
  const mutation = useUpdateDomainStatuses(domainId)

  const hasPlatformIntent = entry.reasons?.some((r) =>
    r.intent && PLATFORM_INTENTS.includes(r.intent)
  )

  const handleToggle = (checked: boolean) => {
    const payload: DomainStatusesUpdatePayload = {
      domainStatuses: {
        [statusKey]: {
          value: String(checked),
          reasons: [{ intent: 'client_request' }],
        },
      },
    }
    mutation.mutate(payload)
  }

  const label = STATUS_LABELS[statusKey] ?? statusKey

  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2">
        <span className="text-sm">{label}</span>
        {hasPlatformIntent && (
          <Badge variant="outline" className="text-[10px]">
            Managed
          </Badge>
        )}
      </div>
      <Tooltip>
        <TooltipTrigger render={
          <Switch
            size="sm"
            checked={entry.value}
            onCheckedChange={handleToggle}
            disabled={hasPlatformIntent || mutation.isPending}
          />
        } />
        <TooltipContent>
          {STATUS_DESCRIPTIONS[statusKey] ?? `Toggle ${label}`}
          {hasPlatformIntent ? ' (managed by platform)' : ''}
        </TooltipContent>
      </Tooltip>
    </div>
  )
}

export { STATUS_LABELS }
