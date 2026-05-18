import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Sidebar, navigation } from './Sidebar'
import { Navbar } from './Navbar'
import { MobileBottomNav } from './MobileBottomNav'
import { MobileDrawer } from './MobileDrawer'
import toast from 'react-hot-toast'
import { useEffect, useState, useRef, useMemo } from 'react'
import { paymentsApi } from '@/services/api'
import { formatCurrency } from '@/lib/utils'
import { Bell } from 'lucide-react'

function LiveNotifications() {
  const lastPaymentId = useRef<string | null>(null)
  
  useEffect(() => {
    const pollPayments = async () => {
      try {
        const res = await paymentsApi.getAll({ status: 'completed' })
        const payments = res.data
        if (Array.isArray(payments) && payments.length > 0) {
          const latest = payments[0]
          if (lastPaymentId.current && lastPaymentId.current !== latest.payment_id) {
             toast.success((t) => (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <Bell className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">New Payment Received!</p>
                    <p className="text-[10px] text-surface-500 font-medium">
                      {formatCurrency(latest.amount_cents / 100, latest.currency)} from {latest.client_id}
                    </p>
                  </div>
                </div>
             ), { position: 'top-right', duration: 5000 })
          }
          lastPaymentId.current = latest.payment_id
        }
      } catch (err) {
        // Silent
      }
    }

    const timer = setInterval(pollPayments, 10000) // Poll every 10 seconds
    pollPayments() // Initial check
    return () => clearInterval(timer)
  }, [])

  return null
}

export function DashboardLayout() {
  const token = localStorage.getItem('elite_pay_token')
  const userString = localStorage.getItem('elite_pay_user')
  const user = useMemo(() => {
    try {
      return JSON.parse(userString || '{}')
    } catch {
      return {}
    }
  }, [userString])

  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  
  const pageTitle = useMemo(() => {
     const pathSegments = location.pathname.split('/').filter(Boolean)
     const lastSegment = pathSegments[pathSegments.length - 1] || 'Dashboard'
     if (lastSegment.length > 20) return 'Details'
     return lastSegment.charAt(0).toUpperCase() + lastSegment.slice(1).replace(/-/g, ' ')
  }, [location])

  if (!token) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-[#050614]">
      <LiveNotifications />
      
      <MobileDrawer 
        isOpen={drawerOpen} 
        onClose={() => setDrawerOpen(false)} 
        navigation={navigation}
        user={user}
      />
      
      <Sidebar />

      <main className="lg:ml-[var(--sidebar-width)] min-h-screen pb-32 lg:pb-0">
        <Navbar pageTitle={pageTitle} onMenuClick={() => setDrawerOpen(true)} />
        <div className="p-4 sm:p-6 lg:p-10 max-w-[1500px] mx-auto overflow-hidden">
          <Outlet />
        </div>
      </main>

      <MobileBottomNav />
    </div>
  )
}
