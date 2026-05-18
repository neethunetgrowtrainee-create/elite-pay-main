import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardList,
  CheckCircle2,
  LogOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const agentNavigation = [
  { name: 'Dashboard', href: '/agent', icon: LayoutDashboard },
  { name: 'My Tasks', href: '/agent/tasks', icon: ClipboardList },
  { name: 'Completed', href: '/agent/completed', icon: CheckCircle2 },
]

export function AgentSidebar() {
  const location = useLocation()

  const isActive = (href: string) => {
    if (href === '/agent') return location.pathname === '/agent'
    return location.pathname.startsWith(href)
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 w-[240px] bg-white dark:bg-[#0d1137] text-surface-900 dark:text-white border-r border-surface-200 dark:border-white/10 flex-col hidden lg:flex shadow-2xl">
      <div className="flex items-center gap-2.5 px-4 py-5 border-b border-surface-200 dark:border-white/10">
        <div className="w-10 h-10 rounded-xl overflow-hidden shadow-lg shadow-brand-500/20 bg-surface-950">
          <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" />
        </div>
        <div>
          <h1 className="text-lg font-black text-surface-900 dark:text-white tracking-tight leading-none">Elite Agent</h1>
          <p className="text-[10px] font-bold text-brand-500 tracking-widest mt-0.5">OTC Ops Portal</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {agentNavigation.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <NavLink
              key={item.name}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all font-semibold text-sm',
                active
                  ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400'
                  : 'text-surface-500 dark:text-surface-400 hover:bg-surface-50 dark:hover:bg-white/5 hover:text-surface-900 dark:hover:text-white'
              )}
            >
              <Icon className={cn('w-[18px] h-[18px]', active ? 'text-brand-600 dark:text-brand-400' : 'text-surface-400')} />
              <span>{item.name}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="px-3 py-4 border-t border-surface-200 dark:border-white/10">
        <button className="flex items-center gap-3 px-3 py-2.5 w-full text-red-500 hover:bg-red-500/5 rounded-xl transition-all text-xs font-bold tracking-tight">
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
