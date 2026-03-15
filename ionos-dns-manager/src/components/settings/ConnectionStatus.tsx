import { cn } from '@/lib/utils'

type Status = 'connected' | 'disconnected' | 'untested' | 'loading'

const STATUS_CONFIG: Record<
  Status,
  { dot: string; label: string; text: string }
> = {
  connected: {
    dot: 'bg-green-500',
    label: 'Connected',
    text: 'text-green-700 dark:text-green-400',
  },
  disconnected: {
    dot: 'bg-red-500',
    label: 'Disconnected',
    text: 'text-red-700 dark:text-red-400',
  },
  untested: {
    dot: 'bg-yellow-500',
    label: 'Not tested',
    text: 'text-yellow-700 dark:text-yellow-400',
  },
  loading: {
    dot: 'bg-blue-500 animate-pulse',
    label: 'Testing…',
    text: 'text-blue-700 dark:text-blue-400',
  },
}

interface ConnectionStatusProps {
  status?: Status
  compact?: boolean
}

export function ConnectionStatus({
  status = 'untested',
  compact = false,
}: ConnectionStatusProps) {
  const config = STATUS_CONFIG[status]

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <span className={cn('h-2 w-2 rounded-full', config.dot)} />
        <span className={cn('text-xs font-medium', config.text)}>
          {config.label}
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 rounded-md border px-3 py-2">
      <span className={cn('h-3 w-3 rounded-full', config.dot)} />
      <div>
        <p className={cn('text-sm font-medium', config.text)}>{config.label}</p>
      </div>
    </div>
  )
}
