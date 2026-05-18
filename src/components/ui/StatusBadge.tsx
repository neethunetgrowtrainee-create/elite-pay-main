import { cn, getStatusColor } from '@/lib/utils'

interface StatusBadgeProps {
  status: string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize',
        getStatusColor(status),
        className
      )}
    >
      <span className={cn(
        'w-1.5 h-1.5 rounded-full mr-1.5',
        status === 'completed' || status === 'active' || status === 'processed' || status === 'success'
          ? 'bg-emerald-500'
          : status === 'pending' || status === 'processing' || status === 'reviewing' || status === 'requested' || status === 'approved'
            ? 'bg-amber-500'
            : status === 'failed' || status === 'rejected' || status === 'flagged' || status === 'blocked'
              ? 'bg-red-500'
              : 'bg-surface-400'
      )} />
      {status}
    </span>
  )
}
