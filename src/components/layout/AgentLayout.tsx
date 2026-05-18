import React from 'react'
import { Navigate, Outlet, NavLink } from 'react-router-dom'
import { AgentSidebar } from './AgentSidebar'
import { LayoutDashboard, ClipboardList, CheckCircle2, User } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * AgentLayout provides the role-guarded container for field agents.
 * Includes a mobile-first bottom navigation for ease of use in the field.
 */
import { MobileHeader } from './MobileHeader'
import { useState } from 'react'

export const AgentLayout: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const token = localStorage.getItem('elite_pay_token')
  const userString = localStorage.getItem('elite_pay_user')
  const user = userString ? JSON.parse(userString) : null

  const isAgent = user?.role === 'agent' || user?.role === 'admin'

  if (!token) return <Navigate to="/login" replace />
  if (!isAgent) return <Navigate to="/dashboard" replace />

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-[#060818] text-surface-900 dark:text-white">
      <MobileHeader 
        title="Agent Portal" 
        onMenuClick={() => setDrawerOpen(true)} 
      />
      <AgentSidebar />
      <main className="lg:ml-[240px] min-h-screen pb-20 lg:pb-0 relative">
         <div className="p-4 sm:p-6 lg:p-10 max-w-[1200px] mx-auto">
            <Outlet />
         </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-50 lg:hidden bg-white/10 backdrop-blur-3xl border-t border-white/5 py-3 px-6 shadow-2xl safe-area-inset-bottom">
         <div className="flex items-center justify-between gap-4 max-w-sm mx-auto">
            <BottomNavLink to="/agent" icon={LayoutDashboard} label="Home" />
            <BottomNavLink to="/agent/tasks" icon={ClipboardList} label="Tasks" />
            <BottomNavLink to="/agent/completed" icon={CheckCircle2} label="Done" />
            <BottomNavLink to="/dashboard/settings" icon={User} label="Profile" />
         </div>
      </nav>
      
      {/* Visual background elements */}
      <div className="fixed top-0 right-0 w-[300px] h-[300px] bg-brand-500/5 blur-[80px] pointer-events-none -z-10 rounded-full" />
    </div>
  )
}

interface BottomNavLinkProps {
  to: string;
  icon: React.ElementType;
  label: string;
}

const BottomNavLink: React.FC<BottomNavLinkProps> = ({ to, icon: Icon, label }) => {
  return (
    <NavLink 
      to={to} 
      end
      className={({ isActive }: { isActive: boolean }) => cn(
        'flex flex-col items-center gap-1.5 transition-all duration-300 transform active:scale-95',
        isActive ? 'text-brand-500 font-black' : 'text-surface-400 font-bold'
      )}
    >
      {({ isActive }: { isActive: boolean }) => (
        <React.Fragment>
          <div className={cn('p-1.5 rounded-xl transition-all', isActive ? 'bg-brand-500/10' : '')}>
             <Icon className="w-5.5 h-5.5" />
          </div>
          <span className="text-[10px] tracking-widest leading-none">{label}</span>
        </React.Fragment>
      )}
    </NavLink>
  )
}
