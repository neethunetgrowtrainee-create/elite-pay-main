import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { AdminSidebar } from './AdminSidebar'
import { MobileHeader } from './MobileHeader'
import { MobileDrawer } from './MobileDrawer'
import { MobileBottomNav } from './MobileBottomNav'
import { useMemo, useEffect, useState } from 'react'
import { ArrowDownToLine, Building, CreditCard, Database, Download, History, LineChart, Link2, Percent, ShieldCheck, Settings, UserCheck, Wallet, LayoutDashboard, X, FileText } from 'lucide-react'

export function AdminDashboardLayout() {
  const token = localStorage.getItem('elite_pay_token')
  const user = JSON.parse(localStorage.getItem('elite_pay_user') || 'null')
  const location = useLocation()

  const pageTitle = useMemo(() => {
     const pathSegments = location.pathname.split('/').filter(Boolean)
     const lastSegment = pathSegments[pathSegments.length - 1] || 'Admin'
     if (lastSegment.length > 20) return 'Details'
     return lastSegment.charAt(0).toUpperCase() + lastSegment.slice(1).replace(/-/g, ' ')
  }, [location])

  const isSuperAdmin = user?.role === 'super_admin'
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [showInstallBanner, setShowInstallBanner] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowInstallBanner(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setDeferredPrompt(null)
      setShowInstallBanner(false)
    }
  }

  if (!token) return <Navigate to="/login" replace />
  if (!isSuperAdmin) return <Navigate to="/dashboard" replace />

  const adminNavigation = [
    { name: 'Overview', href: '/admin', icon: LayoutDashboard },
    { name: 'Revenue', href: '/admin/revenue', icon: Wallet },
    { name: 'Analytics', href: '/admin/analytics', icon: LineChart },
    { name: 'Transactions', href: '/admin/transactions', icon: CreditCard },
    { name: 'Ledger', href: '/admin/ledger', icon: History },
    { name: 'Settlements', href: '/admin/settlements', icon: Database },
    { name: 'Organizations', href: '/admin/platforms', icon: Building },
    { name: 'Providers', href: '/admin/providers', icon: Database },
    { name: 'Mappings', href: '/admin/mappings', icon: Link2 },
    { name: 'Fees', href: '/admin/fees', icon: Percent },
    { name: 'Withdrawals', href: '/admin/withdrawals', icon: ArrowDownToLine },
    { name: 'Approvals', href: '/admin/approvals', icon: ShieldCheck },
    { name: 'Users', href: '/admin/agents', icon: UserCheck },
    { name: 'Settings', href: '/admin/settings', icon: Settings },
    { name: 'Documentation', href: '/docs', icon: FileText },
  ]

  return (
    <div className="min-h-screen bg-[#050614] text-white overflow-x-hidden">
      <MobileHeader title={pageTitle} onMenuClick={() => setDrawerOpen(true)} />
      <MobileDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} navigation={adminNavigation} user={user} />
      <AdminSidebar />
      <main className="lg:ml-[var(--sidebar-width)] min-h-screen relative pb-32 lg:pb-0">
         <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-brand-500/10 blur-[120px] rounded-full pointer-events-none -z-10" />
          <div className="p-4 sm:p-6 lg:p-10 max-w-[1600px] mx-auto">
             {/* PWA Install Notification */}
             {showInstallBanner && (
               <div className="mb-6 lg:hidden p-4 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-between animate-fade-in relative overflow-hidden group">
                  <div className="flex items-center gap-3 relative z-10">
                     <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/20">
                        <Download className="w-5 h-5" />
                     </div>
                     <div>
                        <p className="text-xs font-black tracking-widest text-white">Elite Pay App</p>
                        <p className="text-[10px] text-surface-400 font-medium">Add to home screen for pro access</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-2 relative z-10">
                     <button 
                       onClick={handleInstallClick}
                       className="px-4 py-2 bg-brand-500 hover:bg-brand-600 rounded-lg text-[10px] font-black tracking-widest transition-all active:scale-95"
                     >
                        Install
                     </button>
                     <button onClick={() => setShowInstallBanner(false)} className="p-2 text-surface-500 hover:text-white">
                        <X className="w-4 h-4" />
                     </button>
                  </div>
                  <div className="absolute top-0 right-0 w-32 h-full bg-gradient-to-l from-brand-500/5 to-transparent pointer-events-none" />
               </div>
             )}
             <Outlet />
          </div>
      </main>
      <MobileBottomNav isAdmin={true} />
    </div>
  )
}
