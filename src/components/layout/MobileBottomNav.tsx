import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  CreditCard,
  ArrowDownToLine,
  Building2,
  Settings,
  ShieldCheck,
  Link2,
  Wallet,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export function MobileBottomNav({ isAdmin = false }) {
  const merchantLinks = [
    { name: 'Home', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Pay', href: '/dashboard/payments', icon: CreditCard },
  { name: "Links", href: "/dashboard/payment-links", icon: Link2 },
  
    { name: 'Withdraw', href: '/dashboard/withdrawals', icon: ArrowDownToLine },
    { name: 'More', href: '/dashboard/settings', icon: Settings },
  ]

  const adminLinks = [
    { name: 'Overview', href: '/admin', icon: ShieldCheck },
    { name: 'Revenue', href: '/admin/revenue', icon: Wallet },
    { name: 'Withdraw', href: '/admin/withdrawals', icon: ArrowDownToLine },
    { name: 'TXs', href: '/admin/transactions', icon: CreditCard },
    { name: 'Orgs', href: '/admin/platforms', icon: Building2 },
  ]

  const links = isAdmin ? adminLinks : merchantLinks

  return (
     <div
      className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] flex justify-center px-6"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
       <div className="w-full max-w-xl bg-[#0b0f2a]/92 backdrop-blur-3xl border border-white/10 rounded-[2rem] p-1.5 shadow-2xl shadow-black/60 flex items-center justify-between gap-1.5 overflow-hidden">
          {links.map((link) => {
            const Icon = link.icon
            return (
              <NavLink
                key={link.name}
                to={link.href}
                end={link.href === '/dashboard' || link.href === '/admin'}
                className={({ isActive }) => cn(
                  'flex-1 flex flex-col items-center justify-center py-2.5 rounded-[1.2rem] transition-all duration-300 relative group',
                  isActive 
                    ? 'bg-brand-500 text-white shadow-xl shadow-brand-500/20 active:scale-95' 
                    : 'text-surface-500 hover:text-surface-300 active:bg-white/5'
                )}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn('w-4.5 h-4.5 mb-1 transition-all group-active:scale-90', isActive && "scale-110")} />
                    <span className={cn(
                      "text-[10px] font-black tracking-[0.05em] transition-all",
                      isActive ? "opacity-100" : "opacity-70"
                    )}>
                      {link.name}
                    </span>
                    {isActive && (
                      <span className="absolute -bottom-1 w-1 h-1 bg-white rounded-full blur-[1px]" />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
       </div>
    
    </div>
  )
}
