import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

interface ChartWidgetProps {
  title: string
  subtitle?: string
  children: ReactNode
  action?: ReactNode
  className?: string
}

export function ChartWidget({ title, subtitle, children, action, className }: ChartWidgetProps) {
  return (
    <div className={cn('glass-card p-6', className)}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-semibold text-surface-900 dark:text-white">{title}</h3>
          {subtitle && (
            <p className="text-sm text-surface-500 dark:text-surface-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>
      <div className="relative">{children}</div>
    </div>
  )
}
