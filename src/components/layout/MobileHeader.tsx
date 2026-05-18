import { Bell, Search, Menu, Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useMemo } from 'react'

export function MobileHeader({ title = 'ElitePayX', onMenuClick }: { title?: string, onMenuClick?: () => void }) {
  const userString = localStorage.getItem('elite_pay_user')
  const user = useMemo(() => {
    try {
      return JSON.parse(userString || '{}')
    } catch {
      return {}
    }
  }, [userString])

  return (
    <header className="lg:hidden sticky top-0 z-[90] w-full px-4 h-16 glass-header flex items-center justify-between">
       <div className="flex items-center gap-3">
          <button 
            onClick={onMenuClick}
            className="w-11 h-11 flex items-center justify-center rounded-2xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 tap-active text-surface-600 dark:text-surface-400"
          >
             <Menu className="w-6 h-6" />
          </button>
          
          <div className="flex flex-col">
             <p className="text-[10px] font-black tracking-[0.2em] text-surface-500 mb-0.5">Welcome back</p>
             <p className="text-base font-black text-surface-900 dark:text-white tracking-tight leading-none">
                {user.name || user.username || 'User'}
             </p>
          </div>
       </div>

       <div className="flex items-center gap-2">
          <button className="w-11 h-11 flex items-center justify-center rounded-2xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 tap-active">
             <Search className="w-5 h-5 text-surface-500" />
          </button>
          <Link to="/dashboard/notifications" className="w-11 h-11 flex items-center justify-center rounded-2xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 tap-active relative">
             <Bell className="w-5 h-5 text-surface-500" />
             <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-brand-500 border-2 border-white dark:border-[#050614]" />
          </Link>
          <Link to="/dashboard/profile" className="w-11 h-11 flex items-center justify-center rounded-2xl bg-brand-500 shadow-lg shadow-brand-500/20 tap-active overflow-hidden">
             {user.avatar ? (
                <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
             ) : (
                <span className="text-white font-black text-xs uppercase">{(user.name || 'U').charAt(0)}</span>
             )}
          </Link>
       </div>
    </header>
  )
}
