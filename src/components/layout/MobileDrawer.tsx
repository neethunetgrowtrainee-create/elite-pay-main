import React from 'react'
import { X, LogOut, Zap } from 'lucide-react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'

interface MobileDrawerProps {
  isOpen: boolean
  onClose: () => void
  navigation: { name: string, href: string, icon: any }[]
  user: any
}

export function MobileDrawer({ isOpen, onClose, navigation, user }: MobileDrawerProps) {
  const navigate = useNavigate()

  if (!isOpen) return null

  return (
    <div className="lg:hidden fixed inset-0 z-[110]">
       {/* Overlay */}
       <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-300"
        onClick={onClose}
       />

       {/* Panel */}
       <aside className="relative h-full w-[280px] bg-[#050614] border-r border-white/10 flex flex-col shadow-2xl animate-in slide-in-from-left duration-300 ease-out">
          {/* Logo Section */}
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
             <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/20">
                   <Zap className="w-5 h-5 text-white" />
                </div>
                <p className="text-lg font-black text-white">Elite Pay</p>
             </div>
             <button onClick={onClose} className="p-2 -mr-2 text-surface-500">
                <X className="w-5 h-5" />
             </button>
          </div>

          {/* Nav Links */}
          <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
             {navigation.map((item) => {
                const Icon = item.icon
                return (
                   <NavLink
                    key={item.href}
                    to={item.href}
                    onClick={onClose}
                    className={({ isActive }) => cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold text-sm",
                      isActive ? "bg-brand-500 text-white" : "text-surface-500 hover:text-white"
                    )}
                   >
                      <Icon className="w-5 h-5" />
                      {item.name}
                   </NavLink>
                )
             })}
          </nav>

          {/* User Section */}
          <div className="p-4 border-t border-white/5 bg-white/[0.02]">
             <div className="flex items-center gap-3 p-3 rounded-xl">
                <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center text-brand-500 font-black">
                   {(user?.name || user?.username || user?.email?.split('@')[0] || 'U').charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                   <p className="text-sm font-bold text-white truncate">{user?.name || user?.username || user?.email?.split('@')[0] || 'User'}</p>
                   <p className="text-[10px] text-surface-500 font-black leading-none">{user?.role || 'Merchant'}</p>
                </div>
             </div>
             <button 
                onClick={() => {
                  localStorage.removeItem('elite_pay_user')
                  localStorage.removeItem('elite_pay_token')
                  navigate('/login')
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-red-500 font-black text-xs hover:bg-red-500/5 rounded-xl transition-all mt-2"
             >
                <LogOut className="w-4 h-4" />
                Sign Out
             </button>
          </div>
       </aside>
    </div>
  )
}
