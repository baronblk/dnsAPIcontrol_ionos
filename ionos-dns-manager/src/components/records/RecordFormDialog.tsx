import { useState } from 'react'
import type { ReactNode } from 'react'
import { RecordForm } from './RecordForm'
import type { DnsRecord } from '@/types/dns'
import type { RecordFormValues } from '@/utils/validation'
import { useCreateRecord, useUpdateRecord } from '@/hooks/useRecords'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'

interface RecordFormDialogProps {
  mode: 'create' | 'edit'
  zoneId: string
  zoneName: string
  record?: DnsRecord
  trigger: ReactNode
}

export function RecordFormDialog({
  mode,
  zoneId,
  zoneName,
  record,
  trigger,
}: RecordFormDialogProps) {
  const [open, setOpen] = useState(false)

  const createMutation = useCreateRecord(zoneId)
  const updateMutation = useUpdateRecord(zoneId)

  const isLoading =
    createMutation.isPending || updateMutation.isPending

  const handleSubmit = async (values: RecordFormValues) => {
    const payload = {
      name: values.name,
      type: values.type,
      content: values.content,
      ttl: values.ttl,
      disabled: values.disabled,
      prio: 'prio' in values ? values.prio : undefined,
    }

    if (mode === 'create') {
      await createMutation.mutateAsync(payload)
    } else if (record) {
      await updateMutation.mutateAsync({
        recordId: record.id,
        payload,
      })
    }
    setOpen(false)
  }

  return (
    <>
      <span onClick={() => setOpen(true)}>{trigger}</span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {mode === 'create' ? 'Add DNS Record' : 'Edit DNS Record'}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh] pr-4">
            <RecordForm
              zoneName={zoneName}
              initialValues={record}
              onSubmit={handleSubmit}
              onCancel={() => setOpen(false)}
              isLoading={isLoading}
            />
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  )
}
