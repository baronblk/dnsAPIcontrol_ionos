import { useState } from 'react'
import type React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

interface IonosDomainRow {
  domainName: string
  domainType: string
  status: string
  destination: string
  target: string
}

interface IonosImportDialogProps {
  open: boolean
  rows: IonosDomainRow[]
  onImport: (domains: string[]) => void
  onCancel: () => void
}

function destinationLabel(destination: string, target: string): string {
  if (destination === 'DNS_TEMPLATE_EXTERNAL') return target || 'Extern'
  if (destination === 'NOT_USED') return 'Nicht genutzt'
  if (destination === 'WEBSPACE_ROOT') return 'Webspace'
  return destination
}

export function parseIonosJson(text: string): IonosDomainRow[] | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return null
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !Array.isArray((parsed as Record<string, unknown>).domainList)
  ) return null

  const DOMAIN_RE = /^[a-z0-9][a-z0-9.-]{0,252}[a-z0-9]$/i
  const list = (parsed as { domainList: unknown[] }).domainList
  return list.flatMap((entry) => {
    if (typeof entry !== 'object' || entry === null) return []
    const e = entry as Record<string, unknown>
    if (typeof e.name !== 'string') return []
    if (!DOMAIN_RE.test(e.name)) return []  // skip malformed / unsafe domain names
    return [{
      domainName: e.name,
      domainType: typeof e.type === 'string' ? e.type : '',
      status: typeof e.state === 'string' ? e.state : '',
      destination: typeof e.destination === 'string' ? e.destination : '',
      target: typeof e.target === 'string' ? e.target : '',
    }]
  })
}

export function parseIonosCsv(text: string): IonosDomainRow[] | null {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length < 2) return null

  // Detect IONOS format by header
  const header = lines[0]
  if (!header.includes('"DomainName"') && !header.includes('DomainName')) return null

  const parseRow = (line: string): string[] =>
    line.split(';').map((cell) => cell.replace(/^"|"$/g, '').trim())

  const headers = parseRow(lines[0])
  const idx = {
    domainName: headers.indexOf('DomainName'),
    domainType: headers.indexOf('DomainType'),
    status: headers.indexOf('Status'),
    destination: headers.indexOf('Destination'),
    target: headers.indexOf('Target'),
  }

  if (idx.domainName === -1) return null

  const DOMAIN_RE = /^[a-z0-9][a-z0-9.-]{0,252}[a-z0-9]$/i
  return lines.slice(1).flatMap((line) => {
    const cols = parseRow(line)
    if (cols.length <= idx.domainName) return []
    const domainName = cols[idx.domainName]
    if (!DOMAIN_RE.test(domainName)) return []  // skip malformed / unsafe domain names
    return [{
      domainName,
      domainType: idx.domainType >= 0 ? cols[idx.domainType] : '',
      status: idx.status >= 0 ? cols[idx.status] : '',
      destination: idx.destination >= 0 ? cols[idx.destination] : '',
      target: idx.target >= 0 ? cols[idx.target] : '',
    }]
  })
}

export function IonosImportDialog({ open, rows, onImport, onCancel }: IonosImportDialogProps) {
  // Pre-select only active SUB_DOMAINs
  const selectable = rows.filter(
    (r) => r.domainType === 'SUB_DOMAIN' && r.status === 'ACTIVE'
  )
  const nonSelectable = rows.filter(
    (r) => !(r.domainType === 'SUB_DOMAIN' && r.status === 'ACTIVE')
  )

  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(selectable.map((r) => r.domainName))
  )

  const toggleAll = () => {
    if (selected.size === selectable.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(selectable.map((r) => r.domainName)))
    }
  }

  const toggle = (domain: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(domain)) next.delete(domain)
      else next.add(domain)
      return next
    })
  }

  const handleImport = () => {
    onImport(Array.from(selected))
  }

  const allChecked = selectable.length > 0 && selected.size === selectable.length

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onCancel() }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>IONOS Domains importieren</DialogTitle>
          <DialogDescription>
            {selectable.length} aktive Subdomains gefunden. Wähle aus, welche als DynDNS importiert werden sollen.
            {nonSelectable.length > 0 && ` ${nonSelectable.length} Einträge werden nicht angezeigt (inaktiv oder Hauptdomain).`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* Select all */}
          <div className="flex items-center gap-2 pb-2 border-b">
            <Checkbox
              id="select-all"
              checked={allChecked}
              onCheckedChange={toggleAll}
            />
            <label htmlFor="select-all" className="text-sm font-medium cursor-pointer">
              Alle auswählen ({selectable.length})
            </label>
          </div>

          {/* Domain list */}
          <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
            {selectable.map((row) => (
              <div
                key={row.domainName}
                className="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-muted/50 cursor-pointer"
                onClick={() => toggle(row.domainName)}
              >
                <Checkbox
                  id={`domain-${row.domainName}`}
                  checked={selected.has(row.domainName)}
                  onCheckedChange={() => toggle(row.domainName)}
                  onClick={(e: React.MouseEvent) => e.stopPropagation()}
                />
                <span className="flex-1 font-mono text-xs truncate">{row.domainName}</span>
                {row.destination && (
                  <Badge variant="outline" className="text-xs shrink-0">
                    {destinationLabel(row.destination, row.target)}
                  </Badge>
                )}
              </div>
            ))}
            {selectable.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                Keine aktiven Subdomains gefunden.
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-between items-center pt-2 border-t">
            <span className="text-xs text-muted-foreground">
              {selected.size} von {selectable.length} ausgewählt
            </span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onCancel}>
                Abbrechen
              </Button>
              <Button onClick={handleImport} disabled={selected.size === 0}>
                {selected.size} Domain{selected.size !== 1 ? 's' : ''} importieren
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
