import { cn } from '@/lib/utils'

interface SearchFilterProps {
  filters: {
    key: string
    label: string
    options: { value: string; label: string }[]
  }[]
  values: Record<string, string>
  onChange: (key: string, value: string) => void
  className?: string
}

export function SearchFilter({ filters, values, onChange, className }: SearchFilterProps) {
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      {filters.map((filter) => (
        <div key={filter.key} className="relative">
          <select
            value={values[filter.key] || ''}
            onChange={(e) => onChange(filter.key, e.target.value)}
            className="appearance-none pl-3 pr-8 py-2 text-sm rounded-lg border border-surface-200 dark:border-white/10 bg-white dark:bg-white/5 text-surface-700 dark:text-surface-300 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors cursor-pointer"
          >
            <option value="">{filter.label}</option>
            {filter.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
            <svg className="w-3.5 h-3.5 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      ))}
    </div>
  )
}
