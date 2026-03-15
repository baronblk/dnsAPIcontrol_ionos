import { useState } from 'react'
import { Link } from 'react-router-dom'
import { KeyRound, Radio, Trash2 } from 'lucide-react'
import { useApiKeyStore } from '@/store/apiKeyStore'
import { useDynDnsStore } from '@/store/dyndnsStore'
import { useDisableAllDynDns } from '@/hooks/useDynDns'
import { DynDnsTable } from '@/components/dyndns/DynDnsTable'
import { DynDnsFormDialog } from '@/components/dyndns/DynDnsFormDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'

export function DynDns() {
  const { isConfigured } = useApiKeyStore()
  const entries = useDynDnsStore((s) => s.entries)
  const disableAllMutation = useDisableAllDynDns()
  const [showDisableAll, setShowDisableAll] = useState(false)

  if (!isConfigured) {
    return (
      <div className="max-w-lg">
        <h1 className="text-2xl font-bold mb-6">Dynamic DNS</h1>
        <Alert>
          <KeyRound className="h-4 w-4" />
          <AlertTitle>API Key Required</AlertTitle>
          <AlertDescription className="mt-2">
            You need to configure your IONOS API credentials before managing Dynamic DNS.{' '}
            <Link to="/settings" className="text-primary underline">
              Go to Settings
            </Link>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dynamic DNS</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Activate DynDNS for your domains to automatically update their IP address.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {entries.length > 0 && (
            <Tooltip>
              <TooltipTrigger render={
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setShowDisableAll(true)}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Disable All
                </Button>
              } />
              <TooltipContent>Remove all DynDNS entries</TooltipContent>
            </Tooltip>
          )}
          <DynDnsFormDialog
            mode="create"
            trigger={
              <Tooltip>
                <TooltipTrigger render={
                  <Button size="sm">
                    <Radio className="h-4 w-4 mr-1" />
                    Create DynDNS
                  </Button>
                } />
                <TooltipContent>Create a new Dynamic DNS entry</TooltipContent>
              </Tooltip>
            }
          />
        </div>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={Radio}
          title="No Dynamic DNS entries"
          description="Activate Dynamic DNS for your domains to automatically update A records when your IP changes."
        />
      ) : (
        <DynDnsTable entries={entries} />
      )}

      <ConfirmDialog
        open={showDisableAll}
        onOpenChange={setShowDisableAll}
        title="Disable All Dynamic DNS"
        description="This will disable Dynamic DNS for all configured domains. All update URLs will stop working."
        confirmLabel="Disable All"
        onConfirm={() => {
          disableAllMutation.mutate(undefined, {
            onSuccess: () => setShowDisableAll(false),
          })
        }}
        isLoading={disableAllMutation.isPending}
      />
    </div>
  )
}
