import type { RecordType } from '@/types/dns'
import { RECORD_TYPE_COLORS } from '@/utils/recordHelpers'
import { cn } from '@/lib/utils'

interface RecordBadgeProps {
  type: RecordType
}

export function RecordBadge({ type }: RecordBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold w-14',
        RECORD_TYPE_COLORS[type]
      )}
    >
      {type}
    </span>
  )
}
