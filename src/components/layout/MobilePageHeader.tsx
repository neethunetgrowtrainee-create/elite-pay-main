import React from 'react'
import { Plus, Link2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Action {
  label: string
  icon: any
  onClick?: () => void
  variant?: 'primary' | 'outline'
}

interface Tab {
  label: string
  isActive?: boolean
  onClick?: () => void
}

interface MobilePageHeaderProps {
  title: string
  subtitle?: string
  actions?: Action[]
  tabs?: Tab[]
  className?: string
}

export function MobilePageHeader({ title, subtitle, actions, tabs, className }: MobilePageHeaderProps) {
  return (
    <div className={cn(
      "lg:hidden sticky top-16 z-40 w-full px-4 py-4 space-y-6 glass-header -mx-4 mb-6", 
      className
    )}>
       <div className="space-y-1">
          <h2 className="text-xl font-black text-surface-900 dark:text-white tracking-tight">{title}</h2>
          {subtitle && (
            <p className="text-xs text-surface-500 font-medium">{subtitle}</p>
          )}
       </div>

       {actions && actions.length > 0 && (
          <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-hide no-scrollbar">
             {actions.map((action, i) => {
                const Icon = action.icon
                return (
                   <button
                    key={i}
                    onClick={action.onClick}
                    className={cn(
                      "flex-1 min-w-[140px] h-12 rounded-2xl font-black text-[11px] tracking-widest flex items-center justify-center gap-2 tap-active border",
                      action.variant === 'primary' 
                        ? "bg-brand-500 text-white border-transparent shadow-lg shadow-brand-500/20" 
                        : "bg-surface-100 dark:bg-white/5 text-surface-600 dark:text-surface-400 border-surface-200 dark:border-white/10"
                    )}
                   >
                      <Icon className="w-4 h-4" /> {action.label}
                   </button>
                )
             })}
          </div>
       )}

       {tabs && tabs.length > 0 && (
          <div className="flex items-center gap-6 border-b border-surface-200 dark:border-white/5 pb-2 overflow-x-auto scrollbar-hide no-scrollbar">
             {tabs.map((tab, i) => (
                <button
                  key={i}
                  onClick={tab.onClick}
                  className={cn(
                    "px-1 pb-2 border-b-2 text-[11px] tracking-widest transition-all whitespace-nowrap font-black",
                    tab.isActive 
                      ? "border-brand-500 text-brand-500" 
                      : "border-transparent text-surface-500 hover:text-surface-900 dark:hover:text-white"
                  )}
                >
                   {tab.label}
                </button>
             ))}
          </div>
       )}
    </div>
  )
}
