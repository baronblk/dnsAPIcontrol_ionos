import { useState } from 'react'
import { Copy, Pencil, Trash2, Check } from 'lucide-react'
import { toast } from 'sonner'
import type { DynDnsResponse } from '@/types/dns'
import { useDeleteDynDns } from '@/hooks/useDynDns'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DynDnsFormDialog } from './DynDnsFormDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'

interface DynDnsTableProps {
  entries: DynDnsResponse[]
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
        <button
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
          onClick={handleCopy}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-green-500" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      } />
      <TooltipContent>Copy update URL</TooltipContent>
    </Tooltip>
  )
}

export function DynDnsTable({ entries }: DynDnsTableProps) {
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const deleteMutation = useDeleteDynDns()

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget, {
      onSuccess: () => setDeleteTarget(null),
    })
  }

  return (
    <>
      <div className="rounded-md border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">
                Domains
              </th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">
                Description
              </th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">
                Update URL
              </th>
              <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr
                key={entry.bulkId}
                className="border-t hover:bg-muted/30 transition-colors"
              >
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {entry.domains.map((domain) => (
                      <Badge key={domain} variant="secondary" className="font-mono text-xs">
                        {domain}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {entry.description}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <code className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded truncate max-w-[300px] block">
                      {entry.updateUrl}
                    </code>
                    <CopyButton text={entry.updateUrl} />
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <DynDnsFormDialog
                      mode="edit"
                      entry={entry}
                      trigger={
                        <Tooltip>
                          <TooltipTrigger render={
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          } />
                          <TooltipContent>Edit DynDNS entry</TooltipContent>
                        </Tooltip>
                      }
                    />
                    <Tooltip>
                      <TooltipTrigger render={
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(entry.bulkId)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      } />
                      <TooltipContent>Delete DynDNS entry</TooltipContent>
                    </Tooltip>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        title="Delete Dynamic DNS"
        description="This will disable Dynamic DNS for this configuration. The update URL will stop working."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
      />
    </>
  )
}
