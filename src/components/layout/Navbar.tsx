import { Search, Bell, Menu, Globe, Search as SearchIcon, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'

interface NavbarProps {
  onMenuClick?: () => void
  pageTitle?: string
  /** Public pages: always show landing-style nav; logged-in users get “Go to dashboard” instead of login/signup */
  variant?: 'dashboard' | 'marketing'
}

import { useAuth } from '@/contexts/AuthContext'

function dashboardHomeForRole(role?: string) {
  if (role === 'super_admin') return '/admin'
  if (role === 'agent') return '/agent'
  return '/dashboard'
}

function dashboardLabelForRole(role?: string) {
  if (role === 'super_admin') return 'Admin'
  if (role === 'agent') return 'Agent hub'
  return 'Dashboard'
}

export function Navbar({ onMenuClick, pageTitle, variant = 'dashboard' }: NavbarProps) {
  const { isAuthenticated, user, logout } = useAuth()
  const isLoggedIn = isAuthenticated

  if (variant === 'marketing') {
    return (
      <header className="fixed top-0 left-0 right-0 z-[100] h-16 bg-[#060818]/90 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-6 lg:px-12">
        <div className="flex items-center gap-6 lg:gap-10 min-w-0">
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center shadow-lg shadow-brand-500/20 group-hover:scale-105 transition-transform">
              <Zap className="w-6 h-6 text-white fill-current" />
            </div>
            <span className="text-xl font-black text-white">
              ElitePay<span className="text-brand-500">X</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-8">
            <Link to="/#features" className="text-sm font-bold text-surface-400 hover:text-white transition-colors">
              Features
            </Link>
            <Link to="/#pricing" className="text-sm font-bold text-surface-400 hover:text-white transition-colors">
              Pricing
            </Link>
            <Link to="/#high-risk" className="text-sm font-bold text-surface-400 hover:text-white transition-colors">
              Risk Management
            </Link>
            <Link to="/docs" className="text-sm font-bold text-surface-400 hover:text-white transition-colors">
              Docs
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {!isLoggedIn ? (
            <>
              <Link
                to="/login"
                className="hidden sm:block text-sm font-bold text-white hover:text-brand-400 transition-colors px-2"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="px-5 sm:px-8 py-2.5 sm:py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm shadow-lg shadow-brand-500/20 transition-all hover:-translate-y-0.5 active:scale-95"
              >
                Sign Up
              </Link>
            </>
          ) : (
            <>
              <Link
                to={dashboardHomeForRole(user?.role)}
                className="px-5 sm:px-7 py-2.5 sm:py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm shadow-lg shadow-brand-500/20 transition-all hover:-translate-y-0.5 active:scale-95 whitespace-nowrap"
              >
                {dashboardLabelForRole(user?.role)}
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="hidden sm:block text-sm font-bold text-surface-400 hover:text-white transition-colors px-2"
              >
                Log out
              </button>
            </>
          )}
          <button
            type="button"
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-white active:scale-95 transition-transform"
            aria-label="Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>
    )
  }

  if (!isLoggedIn) {
     return (
       <header className="fixed top-0 left-0 right-0 z-[100] h-16 bg-[#060818]/90 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-6 lg:px-12">
          <div className="flex items-center gap-10">
             <Link to="/" className="flex items-center gap-2 group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center shadow-lg shadow-brand-500/20 group-hover:scale-105 transition-transform">
                   <Zap className="w-6 h-6 text-white fill-current" />
                </div>
                <span className="text-xl font-black text-white">ElitePay<span className="text-brand-500">X</span></span>
             </Link>

             <nav className="hidden lg:flex items-center gap-8">
                <Link to="/#features" className="text-sm font-bold text-surface-400 hover:text-white transition-colors">Features</Link>
                <Link to="/#pricing" className="text-sm font-bold text-surface-400 hover:text-white transition-colors">Pricing</Link>
                <Link to="/#high-risk" className="text-sm font-bold text-surface-400 hover:text-white transition-colors">Risk Management</Link>
                <Link to="/docs" className="text-sm font-bold text-surface-400 hover:text-white transition-colors">Docs</Link>
             </nav>
          </div>

          <div className="flex items-center gap-3 sm:gap-6">
             <Link to="/login" className="hidden sm:block text-sm font-bold text-white hover:text-brand-400 transition-colors px-2">
                Login
             </Link>
             <Link 
                to="/signup" 
                className="px-5 sm:px-8 py-2.5 sm:py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm shadow-lg shadow-brand-500/20 transition-all hover:-translate-y-0.5 active:scale-95"
             >
                Sign Up
             </Link>
             <button className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-white active:scale-95 transition-transform">
                <Menu className="w-5 h-5" />
             </button>
          </div>
       </header>
     )
  }

  return (
    <header className="sticky top-0 z-[80] w-full h-16 glass-header flex items-center justify-between px-4 lg:px-10">
       {/* Left Section: Mobile Menu & Desktop Title/Search */}
       <div className="flex items-center gap-4 lg:gap-8 flex-1">
          <button 
            onClick={onMenuClick}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-2xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 tap-active text-surface-600 dark:text-surface-400"
          >
             <Menu className="w-5 h-5" />
          </button>

          {/* Desktop Title & Search Bar */}
          <div className="hidden lg:flex items-center gap-8 flex-1">
             <h1 className="text-xl font-black text-surface-900 dark:text-white shrink-0">{pageTitle}</h1>
             <div className="h-6 w-[1px] bg-surface-200 dark:bg-white/10" />
             <div className="flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 w-full max-w-sm group focus-within:ring-2 focus-within:ring-brand-500/20 transition-all">
                <SearchIcon className="w-4 h-4 text-surface-400 group-focus-within:text-brand-500 transition-colors" />
                <input 
                   type="text" 
                   placeholder="Quick search..." 
                   className="bg-transparent border-none outline-none text-xs font-semibold text-surface-900 dark:text-white w-full placeholder:text-surface-500"
                />
                <div className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-md bg-white/10 border border-white/5 text-[9px] text-surface-500 font-bold shrink-0">
                   ⌘K
                </div>
             </div>
          </div>

          {/* Mobile Welcome/Title */}
          <div className="lg:hidden flex flex-col pt-1">
             <p className="text-[8px] font-black text-surface-500 mb-0.5 opacity-70 uppercase tracking-widest">Welcome back</p>
             <p className="text-xs font-black text-surface-900 dark:text-white leading-none truncate max-w-[120px]">
                {user?.name || user?.username || user?.email?.split('@')[0] || 'User'}
             </p>
          </div>
       </div>

       {/* Right Section: Actions & Profile */}
       <div className="flex items-center gap-2 lg:gap-4">
          <button className="hidden sm:flex w-9 h-9 items-center justify-center rounded-xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 tap-active group">
             <Globe className="w-4 h-4 text-surface-500 transition-colors group-hover:text-brand-500" />
          </button>
          
          <Link to="/dashboard/notifications" className="w-10 h-10 flex items-center justify-center rounded-xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 tap-active relative group">
             <Bell className="w-4 h-4 text-surface-500 transition-colors group-hover:text-brand-500" />
             <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-brand-500 border-2 border-white dark:border-[#050614] animate-pulse" />
          </Link>

          <div className="h-8 w-[1px] bg-surface-200 dark:bg-white/10 mx-2 hidden lg:block" />

          {/* User Profile Pill (Desktop) */}
          <Link to="/dashboard/profile" className="flex items-center gap-2 p-1 rounded-xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 tap-active group pr-3">
             <div className="w-8 h-8 rounded-lg bg-brand-500 shadow-lg shadow-brand-500/20 overflow-hidden flex items-center justify-center">
                {user?.avatar_url ? (
                   <img src={user.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                   <span className="text-white font-black text-[10px]">{(user?.name || user?.username || user?.email?.split('@')[0] || 'U').charAt(0)}</span>
                )}
             </div>
             <div className="hidden lg:flex flex-col text-left">
                <p className="text-xs font-black text-surface-900 dark:text-white leading-none mb-0.5">
                   {user?.name || user?.username || user?.email?.split('@')[0] || 'User'}
                </p>
                <p className="text-[9px] font-bold text-surface-500 leading-none">
                   {user?.role || 'Merchant'}
                </p>
             </div>
          </Link>
          
          {/* Add Logout for convenience in development/testing */}
          <button 
             onClick={logout}
             className="hidden lg:flex w-10 h-10 items-center justify-center rounded-xl hover:bg-red-500/10 text-surface-500 hover:text-red-500 transition-colors"
             title="Logout"
          >
             <Zap className="w-4 h-4 rotate-180" />
          </button>
       </div>
    </header>
  )
}
