import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

interface AnalyticsCardProps {
  title: string
  value: string
  change?: string
  changeType?: 'positive' | 'negative' | 'neutral'
  icon: ReactNode
  iconBg?: string
  className?: string
}

export function AnalyticsCard({
  title,
  value,
  change,
  changeType = 'neutral',
  icon,
  iconBg = 'bg-brand-50 dark:bg-brand-500/10',
  className,
}: AnalyticsCardProps) {
  return (
    <div className={cn('stat-card group', className)}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-surface-500 dark:text-surface-400">{title}</p>
          <p className="mt-2 text-2xl font-bold text-surface-900 dark:text-white tracking-tight">
            {value}
          </p>
          {change && (
            <div className="mt-2 flex items-center gap-1">
              <span
                className={cn(
                  'text-xs font-semibold',
                  changeType === 'positive' && 'text-emerald-600 dark:text-emerald-400',
                  changeType === 'negative' && 'text-red-600 dark:text-red-400',
                  changeType === 'neutral' && 'text-surface-500'
                )}
              >
                {changeType === 'positive' && '↑ '}
                {changeType === 'negative' && '↓ '}
                {change}
              </span>
              <span className="text-xs text-surface-400 dark:text-surface-500">vs last period</span>
            </div>
          )}
        </div>
        <div className={cn('p-3 rounded-xl transition-transform duration-300 group-hover:scale-110', iconBg)}>
          {icon}
        </div>
      </div>
    </div>
  )
}
