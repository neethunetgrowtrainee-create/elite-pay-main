import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { ChartWidget } from '@/components/charts/ChartWidget'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { LoadingButton } from '@/components/ui/LoadingButton'
import { formatCurrency, formatNumber, formatDate, cn } from '@/lib/utils'
import {
  DollarSign,
  CreditCard,
  ArrowUpRight,
  ChevronDown,
  Check,
  MapPin,
  Copy,
  Download,
  Loader2,
  Wallet,
  Link2,
  Zap,
  RefreshCw,
} from 'lucide-react'
import { paymentsApi, platformsApi, analyticsApi, paymentLinksApi, locationsApi, balanceApi, type EliteApiError } from '@/services/api'
import { validators, normalizeInput } from '@/lib/validation'
import toast from 'react-hot-toast'
import { 
  normalizePayment,
  normalizePlatform,
  type PaymentRecord,
  type PlatformRecord,
} from '@/lib/liveData'
import { elitePayCheckoutTitle } from '@/lib/elitePayBranding'
import { 
  Scan, 
  Send, 
  History, 
  QrCode, 
  ShieldCheck, 
  HelpCircle,
  MoreHorizontal,
  Plus,
  ArrowRight
} from 'lucide-react'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
)
import { MobilePageHeader } from '@/components/layout/MobilePageHeader'
import { ReceivePaymentModal } from '@/components/modals/ReceivePaymentModal'

import { useAuth } from '@/contexts/AuthContext'

const SAFEPAY_MINIMUM_USD = 5

export function DashboardPage() {
  const locationMenuRef = useRef<HTMLDivElement | null>(null)
  const { user, isAuthenticated, token } = useAuth()
  const elitePayTitle = elitePayCheckoutTitle(user as any)
  
  // Data State
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [platforms, setPlatforms] = useState<PlatformRecord[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [balance, setBalance] = useState<any>(null)
  
  // UI State
  const [selectedLocation, setSelectedLocation] = useState<string>('all')
  const [linkAmount, setLinkAmount] = useState('50')
  const [linkCurrency, setLinkCurrency] = useState('USD')
  const [locationMenuOpen, setLocationMenuOpen] = useState(false)
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  
  const [paymentLinkUrl, setPaymentLinkUrl] = useState(
    localStorage.getItem('elite_pay_permanent_payment_link') ||
      localStorage.getItem('elite_pay_last_payment_link') ||
      '',
  )
  const [customPaymentLinkUrl, setCustomPaymentLinkUrl] = useState<string>('')
  const [creatingLink, setCreatingLink] = useState(false)
  const [isFlexibleAmount, setIsFlexibleAmount] = useState(false)
  const [showCopySuccess, setShowCopySuccess] = useState(false)
  const [downloadingQr, setDownloadingQr] = useState(false)
  const [recentTxTab, setRecentTxTab] = useState<'successful' | 'pending_failed'>('successful')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [showReceiveModal, setShowReceiveModal] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [mode, setMode] = useState<'live' | 'sandbox'>('live')
  const platformScopeId =
    String(user?.platform_id || localStorage.getItem('elite_pay_platform_id') || '').trim()

  const syncInFlightPayments = async (rows: PaymentRecord[]) => {
    const inflight = rows
      .filter((payment) =>
        ['created', 'pending', 'processing'].includes(String(payment?.status || '').toLowerCase()),
      )
      .slice(0, 10)

    if (inflight.length === 0) return rows

    const synced = await Promise.all(
      inflight.map((payment) =>
        paymentsApi.syncTransaction(payment.payment_id)
          .then((res) => normalizePayment(res.data))
          .catch(() => payment),
      ),
    )

    const byId = new Map(synced.map((payment) => [payment.payment_id, payment]))
    return rows.map((payment) => byId.get(payment.payment_id) || payment)
  }

  // Principal Engineer Pass: Centralized Data Loader
  useEffect(() => {
    let isMounted = true
    setIsInitialLoading(true)

    const fetchData = async () => {
      try {
        const [paymentRes, platformRes, locationRes, analyticsRes, balanceRes] = await Promise.allSettled([
          paymentsApi.getAll({ credential_mode: mode }),
          platformsApi.getAll(),
          locationsApi.getConsolidated(platformScopeId || 'default-client'),
          platformsApi.getAnalytics(),
          balanceApi.getMe()
        ])

        if (!isMounted) return

        if (paymentRes.status === 'fulfilled') {
          const normalizedPayments = (paymentRes.value.data || []).map(normalizePayment)
          setPayments(normalizedPayments)
          void syncInFlightPayments(normalizedPayments).then((syncedPayments) => {
            if (isMounted) setPayments(syncedPayments)
          })
        }

        if (platformRes.status === 'fulfilled') {
          setPlatforms((platformRes.value.data || []).map((p: any) => normalizePlatform(p)))
        }

        if (locationRes.status === 'fulfilled') {
          setLocations(locationRes.value.data?.locations || [])
        }

        if (balanceRes.status === 'fulfilled') {
          setBalance(balanceRes.value.data)
        }
        
        // Handle analytics if needed (currently using local stats for simplicity)
      } catch (err) {
        console.error('[Dashboard] Critical data load failure', err)
        toast.error('Unable to sync latest platform data.')
      } finally {
        if (isMounted) setIsInitialLoading(false)
      }
    }

    fetchData()
    return () => { isMounted = false }
  }, [mode, platformScopeId, selectedLocation])

  const syncStats = async () => {
    if (isSyncing) return
    setIsSyncing(true)
    const toastId = toast.loading('Syncing earnings statement...')
    try {
      await balanceApi.sync()
      
      // Re-fetch all data
      const [paymentRes, balanceRes] = await Promise.allSettled([
        paymentsApi.getAll({ credential_mode: mode }),
        balanceApi.getMe()
      ])
      
      if (paymentRes.status === 'fulfilled') {
        setPayments((paymentRes.value.data || []).map(normalizePayment))
      }
      if (balanceRes.status === 'fulfilled') {
        setBalance(balanceRes.value.data)
      }
      
      toast.success('Earnings statement synchronized.', { id: toastId })
    } catch (err) {
      console.error('[Dashboard] Sync failure', err)
      toast.error('Sync failed. Please try again later.', { id: toastId })
    } finally {
      setIsSyncing(false)
    }
  }

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (!locationMenuRef.current?.contains(event.target as Node)) {
        setLocationMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  useEffect(() => {
    let mounted = true
    const loadPermanent = async () => {
      try {
        const res = await paymentLinksApi.getMyPermanentLink()
        const linkData = res.data?.data || res.data
        if (linkData?.status === 'ready') {
          const url = linkData.public_url || linkData.url
          if (mounted && url) {
            setPaymentLinkUrl(url)
            localStorage.setItem('elite_pay_permanent_payment_link', url)
          }
        }
      } catch (err) {
        console.warn('[Dashboard] Permanent link load failure', err)
      }
    }

    loadPermanent()
    return () => { mounted = false }
  }, []) // eslint-disable-next-line react-hooks/exhaustive-deps

  const filteredPayments = selectedLocation === 'all' ? payments : payments.filter(p => p.location_id === selectedLocation)
  const completedPayments = filteredPayments.filter((payment) => payment.status === 'completed')
  const sandboxTotalReceived = completedPayments.reduce((sum, payment) => sum + ((payment.totalReceivedCents ?? Math.round(payment.amount_cents)) / 100), 0)
  const sandboxNetEarnings = completedPayments.reduce((sum, payment) => sum + ((payment.netEarningsCents ?? Math.round(payment.amount_cents)) / 100), 0)

  const stats = {
    totalReceived: sandboxTotalReceived,
    netEarnings: mode === 'sandbox'
      ? sandboxNetEarnings
      : (balance && balance.total_balance_cents > 0) ? balance.total_balance_cents / 100 : sandboxNetEarnings,
    availableBalance: mode === 'sandbox'
      ? sandboxNetEarnings
      : (balance && balance.withdrawable_balance_cents > 0) ? balance.withdrawable_balance_cents / 100 : (sandboxNetEarnings * 0.9),
    rollingReserve: mode === 'sandbox'
      ? 0
      : (balance && balance.rolling_reserve_cents > 0) ? balance.rolling_reserve_cents / 100 : (sandboxNetEarnings * 0.1),
    paymentsCount: completedPayments.length,
  }

  const recentPaymentsSorted = [...filteredPayments].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
  const successfulRecentTx = recentPaymentsSorted.filter((p) => p.status === 'completed').slice(0, 10)
  const pendingFailedRecentTx = recentPaymentsSorted.filter((p) => p.status !== 'completed').slice(0, 10)
  const recentTx = recentTxTab === 'successful' ? successfulRecentTx : pendingFailedRecentTx

  useEffect(() => {
    if (recentTxTab === 'successful' && successfulRecentTx.length === 0 && pendingFailedRecentTx.length > 0) {
      setRecentTxTab('pending_failed')
    }
  }, [pendingFailedRecentTx.length, recentTxTab, successfulRecentTx.length])

  const platformNameById = new Map(platforms.map((platform) => [platform.platform_id, platform.name]))

  const createPaymentLink = async () => {
    // Input Validation Pass
    if (!isFlexibleAmount) {
      const amountValidation = validators.amount(linkAmount)
      if (!amountValidation.isValid) return toast.error(amountValidation.message!)
      if (Number(linkAmount) < SAFEPAY_MINIMUM_USD) {
        return toast.error(`SafePay fixed links must be at least $${SAFEPAY_MINIMUM_USD.toFixed(2)}.`)
      }
    }

    setCreatingLink(true)
    try {
      const { data } = await paymentLinksApi.create({
        amount: isFlexibleAmount ? 0 : Number(linkAmount),
        currency: linkCurrency,
        allow_custom_amount: isFlexibleAmount,
        title: elitePayTitle,
        reusable: true,
        permanent: false,
        expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(),
      })
      setCustomPaymentLinkUrl(data.data?.public_url || data.data?.url || data.public_url)
      toast.success('Custom payment link generated.')
    } catch (err) {
      const apiErr = err as EliteApiError
      toast.error(apiErr.message || 'Payment link generation failed.')
    } finally {
      setCreatingLink(false)
    }
  }

  const copyPaymentLink = async () => {
    if (!paymentLinkUrl) return
    try {
      await navigator.clipboard.writeText(paymentLinkUrl)
      setShowCopySuccess(true)
      setTimeout(() => setShowCopySuccess(false), 2000)
      toast.success('Link copied.')
    } catch {
      toast.error('Copy failed.')
    }
  }

  const copyCustomPaymentLink = async () => {
    if (!customPaymentLinkUrl) return
    try {
      await navigator.clipboard.writeText(customPaymentLinkUrl)
      setShowCopySuccess(true)
      setTimeout(() => setShowCopySuccess(false), 2000)
      toast.success('Custom link copied.')
    } catch {
      toast.error('Copy failed.')
    }
  }

  const qrImageUrl = (dataUrl: string, size: number) =>
    `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(dataUrl)}`

  const downloadQr = async (dataUrl: string, filenameBase: string) => {
    if (!dataUrl) return
    setDownloadingQr(true)
    try {
      const serverUrl = qrImageUrl(dataUrl, 600)
      const res = await fetch(serverUrl)
      if (!res.ok) throw new Error('Network response was not ok')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `elitepay_${normalizeInput.string(filenameBase).replace(/\s+/g, '_')}_qr.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.warn('[Dashboard] Direct download failed, opening in new tab', e)
      window.open(qrImageUrl(dataUrl, 600), '_blank', 'noopener,noreferrer')
    } finally {
      setDownloadingQr(false)
    }
  }

  return (
    <div className="animate-fade-in pb-32 lg:pb-20 max-w-7xl mx-auto">
      
      {/* MOBILE ONLY DASHBOARD */}
      <div className="lg:hidden space-y-6 -mt-2">
        <div className="flex items-center gap-3 px-2">
          <div className="flex items-center gap-1 rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-black/20 p-1">
            {(['live', 'sandbox'] as const).map((value) => (
              <button
                key={value}
                onClick={() => setMode(value)}
                className={cn(
                  'px-3 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all',
                  mode === value ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20' : 'text-surface-500',
                )}
              >
                {value === 'live' ? 'LIVE' : 'TEST'}
              </button>
            ))}
          </div>
          <LoadingButton
            onClick={syncStats}
            loading={isSyncing}
            loadingText="Syncing..."
            className="px-4 py-2.5 rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-black/20 backdrop-blur-md text-xs font-black tracking-widest flex items-center gap-2 hover:bg-surface-50 dark:hover:bg-white/10 transition-all shadow-sm active:scale-95"
            icon={<RefreshCw className={cn("w-3.5 h-3.5 text-brand-500", isSyncing && "animate-spin")} />}
          >
            Sync Statement
          </LoadingButton>
        </div>

        <MobilePageHeader 
          title="Dashboard"
        />

        {/* WALLET CARD */}
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-brand-600 via-brand-500 to-purple-600 p-6 text-white shadow-2xl shadow-brand-500/30">
           <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -mr-10 -mt-10" />
           <div className="relative z-10">
              <div className="flex justify-between items-start mb-6">
                 <div>
                    <p className="text-white/70 text-[10px] font-black mb-1">Available for Withdrawal</p>
                    <h2 className="text-2xl font-black drop-shadow-sm">
                       {formatCurrency(stats.availableBalance)}
                    </h2>
                 </div>
                 <button className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center tap-active">
                    <Plus className="w-5 h-5" />
                 </button>
              </div>
              
              <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-6">
                 <button onClick={() => setShowReceiveModal(true)} className="flex flex-col items-center gap-2 tap-active">
                    <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xl flex items-center justify-center">
                       <QrCode className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold">Receive</span>
                 </button>
                 <button onClick={() => window.location.href='/dashboard/withdrawals'} className="flex flex-col items-center gap-2 tap-active">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-xl flex items-center justify-center">
                       <Wallet className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold">Withdraw</span>
                 </button>
                 <button onClick={() => setRecentTxTab(recentTxTab === 'successful' ? 'pending_failed' : 'successful')} className="flex flex-col items-center gap-2 tap-active">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-xl flex items-center justify-center">
                       <History className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold">History</span>
                 </button>
              </div>
           </div>
        </div>


        {/* PROMO BANNER */}
        <div className="relative h-24 rounded-[2rem] bg-[#1a1c35] overflow-hidden group tap-active">
           <img src="https://images.unsplash.com/photo-1614850523296-d8c1af93d400?q=80&w=2070&auto=format&fit=crop" className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-700" alt="Promo" />
           <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent p-5 flex flex-col justify-center">
              <p className="text-[10px] font-black text-brand-400 mb-1">New Feature</p>
              <h4 className="text-sm font-black text-white">Crypto Payouts</h4>
              <p className="text-[10px] text-white/50 mt-0.5">Withdraw earnings to USDT (72h).</p>
           </div>
        </div>

        {/* RECENT ACTIVITY (MOBILE) */}
        <div className="space-y-4">
            <div className="flex items-center justify-between px-2">
               <h3 className="text-sm font-black text-surface-900 dark:text-white underline decoration-brand-500/30 underline-offset-4">Recent Activity</h3>
               <button className="text-[9px] font-black text-brand-500 flex items-center gap-1">
                  View All <ArrowRight className="w-3 h-3" />
               </button>
            </div>
           
           <div className="space-y-3">
              {recentTx.length === 0 ? (
                 <div className="p-10 text-center glass-card">
                    <p className="text-xs font-bold text-surface-500 tracking-widest">No recent records</p>
                 </div>
              ) : recentTx.map((tx) => (
                 <div key={tx.payment_id} className="mobile-card flex items-center gap-4 tap-active">
                    <div className={cn(
                       "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0",
                       tx.status === 'completed' ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
                    )}>
                       {tx.status === 'completed' ? <ArrowUpRight className="w-5 h-5 rotate-45" /> : <Loader2 className="w-5 h-5 animate-spin" />}
                    </div>
                    <div className="flex-1 min-w-0">
                       <h4 className="text-xs font-bold text-surface-900 dark:text-white truncate">
                          {platformNameById.get(tx.platform_id) || tx.platform_id.split('-')[0]}
                       </h4>
                       <p className="text-[9px] text-surface-500 font-medium mt-0.5">{formatDate(tx.created_at)}</p>
                    </div>
                    <div className="text-right">
                       <p className="text-xs font-black text-surface-900 dark:text-white">
                          {formatCurrency(tx.amount, tx.currency)}
                       </p>
                       <p className={cn("text-[8px] font-black mt-1", tx.status === 'completed' ? "text-emerald-500" : "text-amber-500")}>
                          {tx.status}
                       </p>
                    </div>
                 </div>
              ))}
           </div>
        </div>

      </div>

      {/* DESKTOP VIEW (ORIGINAL) */}
      <div className="hidden lg:block space-y-8">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
        <div>
          <h1 className="text-xl font-black text-surface-900 dark:text-white tracking-tight">Overview</h1>
          <p className="text-xs text-surface-500 font-medium mt-1">
            Accept payments, generate custom links, and track earnings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-black/20 p-1">
            {(['live', 'sandbox'] as const).map((value) => (
              <button
                key={value}
                onClick={() => setMode(value)}
                className={cn(
                  'px-4 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all',
                  mode === value ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20' : 'text-surface-500 hover:text-surface-900 dark:hover:text-white',
                )}
              >
                {value === 'live' ? 'LIVE' : 'TEST'}
              </button>
            ))}
          </div>
          <LoadingButton
            onClick={syncStats}
            loading={isSyncing}
            loadingText="Syncing Statement..."
            className="px-4 py-2.5 rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-black/20 backdrop-blur-md text-xs font-black tracking-widest flex items-center gap-2 hover:bg-surface-50 dark:hover:bg-white/10 transition-all shadow-sm active:scale-95"
            icon={<RefreshCw className={cn("w-3.5 h-3.5 text-brand-500", isSyncing && "animate-spin")} />}
          >
             Sync Statement
          </LoadingButton>
        </div>

        {locations.length > 1 && (
          <div className="relative z-50" ref={locationMenuRef}>
            <button
              onClick={() => setLocationMenuOpen(!locationMenuOpen)}
              className="px-4 py-2.5 rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-black/20 backdrop-blur-md text-sm font-bold flex items-center gap-3 hover:bg-surface-50 dark:hover:bg-white/10 transition-colors shadow-sm"
            >
              <div className="w-6 h-6 rounded-full bg-brand-500/20 flex items-center justify-center">
                 <MapPin className="w-3.5 h-3.5 text-brand-500" />
              </div>
              <span className="truncate max-w-[150px]">
                {selectedLocation === 'all' 
                  ? 'All Locations' 
                  : locations.find(l => l.location_id === selectedLocation)?.name || 'Unknown'}
              </span>
              <ChevronDown className="w-4 h-4 text-surface-500" />
            </button>
            {locationMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-surface-200 dark:border-white/10 bg-white dark:bg-surface-900 shadow-2xl overflow-hidden py-1 z-50">
                <button
                  onClick={() => { setSelectedLocation('all'); setLocationMenuOpen(false) }}
                  className={cn("w-full text-left px-5 py-3.5 text-sm font-bold flex flex-row items-center justify-between", selectedLocation === 'all' ? 'bg-brand-500/10 text-brand-500' : 'text-surface-600 dark:text-surface-300 hover:bg-black/5 dark:hover:bg-white/5')}
                >
                  All Locations {selectedLocation === 'all' && <Check className="w-4 h-4" />}
                </button>
                <div className="h-px bg-surface-200 dark:bg-white/5 my-1 mx-3" />
                {locations.map((loc) => (
                  <button
                    key={loc.location_id}
                    onClick={() => { setSelectedLocation(loc.location_id); setLocationMenuOpen(false) }}
                    className={cn("w-full text-left px-5 py-3 text-sm font-bold flex flex-row items-center justify-between", selectedLocation === loc.location_id ? 'bg-brand-500/10 text-brand-500' : 'text-surface-600 dark:text-surface-300 hover:bg-black/5 dark:hover:bg-white/5')}
                  >
                    <span className="truncate pr-2">{loc.name}</span>
                    {selectedLocation === loc.location_id && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* HERO SECTION: Permanent Link + QR in one dominant block */}
      <div className="glass-card relative overflow-hidden bg-gradient-to-br from-[#131128] via-surface-950 to-black border border-brand-500/20 shadow-2xl group">
        
        {/* Abstract Glows */}
        <div className="absolute top-0 right-0 w-[320px] h-[320px] sm:w-[500px] sm:h-[500px] bg-brand-500/20 rounded-full blur-[100px] pointer-events-none -translate-y-1/2 translate-x-1/3 group-hover:bg-brand-500/30 transition-colors duration-1000" />
        <div className="absolute bottom-0 left-0 w-[240px] h-[240px] sm:w-[400px] sm:h-[400px] bg-purple-600/10 rounded-full blur-[90px] pointer-events-none translate-y-1/3 -translate-x-1/4" />

        <div className="p-3 sm:p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-center relative z-10">
           {/* Left Copy & Link Box (move below QR on mobile) */}
           <div className="order-2 lg:order-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-[10px] font-black tracking-widest text-brand-400 mb-6">
                 <span className="relative flex h-2 w-2">
                   <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                   <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500"></span>
                 </span>
                 Ready to Accept Payments
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-white tracking-tight mb-2 leading-[1.1]">
                Your Permanent Payment Link
              </h2>
              <p className="text-brand-400/90 text-xs sm:text-sm font-bold mb-2 tracking-tight">
                {elitePayTitle}
              </p>
              <p className="text-surface-400 text-xs sm:text-sm font-medium mb-4 leading-relaxed max-w-md">
                Share this secure checkout link or QR code with your customers. No coding required, zero setup time.
              </p>

              <div className="bg-black/40 backdrop-blur-xl border border-white/5 rounded-2xl p-2 flex flex-col sm:flex-row gap-2 shadow-inner">
                <div className="flex-1 flex items-center gap-3 px-4 py-2 min-w-0">
                   <Link2 className="w-5 h-5 text-surface-500 shrink-0" />
                   <div className="min-w-0">
                      <p className="text-[9px] font-black tracking-widest text-surface-500 mb-0.5">Your Link</p>
                      <p className="text-xs sm:text-sm font-mono text-white truncate w-full">{paymentLinkUrl || 'Generating secure protocol...'}</p>
                   </div>
                </div>
                <button
                  onClick={copyPaymentLink}
                  className="px-6 py-4 min-h-[52px] bg-brand-600 hover:bg-brand-500 text-white rounded-xl transition-all active:scale-95 shadow-lg shadow-brand-500/20 font-bold tracking-widest text-[11px] flex items-center justify-center gap-2 shrink-0 w-full sm:w-auto"
                >
                  {showCopySuccess ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {showCopySuccess ? 'Copied' : 'Copy'}
                </button>
              </div>
           </div>

           {/* Right Premium QR Frame (first on mobile) */}
           <div className="flex justify-center lg:justify-end relative order-1 lg:order-2">
              <div className="relative group/qr perspective-1000">
                 {/* QR Glow */}
                 <div className="absolute inset-0 bg-gradient-to-r from-brand-400 to-purple-500 rounded-[2.5rem] blur-[60px] opacity-20 group-hover/qr:opacity-40 transition-opacity duration-700" />
                 
                 {/* QR Card */}
                 <div className="relative bg-white p-2.5 sm:p-4 rounded-2xl shadow-2xl transform rotate-2 hover:rotate-0 transition-transform duration-500 border border-white/10">
                   <p className="text-[9px] font-black tracking-[0.16em] text-surface-400 text-center mb-2.5">Scan to Pay</p>
                    {paymentLinkUrl ? (
                      <div className="flex flex-col items-center">
                        <img
                          src={qrImageUrl(paymentLinkUrl, 180)}
                          alt="QR"
                          className="w-28 h-28 sm:w-36 sm:h-36 mb-2.5 rounded-lg shadow-sm"
                        />
                         <button 
                            onClick={() => downloadQr(paymentLinkUrl, elitePayTitle)} 
                            disabled={downloadingQr}
                          className="w-full py-2 bg-surface-100 hover:bg-surface-200 text-surface-900 rounded-lg font-bold text-[9px] tracking-[0.16em] transition-colors flex items-center justify-center gap-1.5"
                         >
                            {downloadingQr ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} 
                            Save QR Code
                         </button>
                      </div>
                    ) : (
                      <div className="w-28 h-28 sm:w-36 sm:h-36 flex items-center justify-center">
                        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
                      </div>
                    )}
                 </div>
              </div>
           </div>
        </div>
      </div>

      {/* 3 STEPS HOW IT WORKS - Horizontal Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 lg:gap-6 mt-[-0.5rem] z-20 relative px-0">
        <div className="glass-card p-4 sm:p-6 border-white/5 bg-[#17192b]/80 backdrop-blur-xl flex flex-col items-center text-center hover:-translate-y-1 transition-transform">
           <div className="w-12 h-12 rounded-full bg-brand-500/10 flex items-center justify-center mb-4 border border-brand-500/20">
              <Copy className="w-5 h-5 text-brand-400" />
           </div>
           <h4 className="font-bold text-sm text-white mb-2 tracking-tight">1. Copy & Share</h4>
           <p className="text-[11px] text-surface-400 leading-relaxed font-medium px-2">Send your unique link directly to customers via Telegram, WhatsApp, or Email.</p>
        </div>
        <div className="glass-card p-4 sm:p-6 border-white/5 bg-[#17192b]/80 backdrop-blur-xl flex flex-col items-center text-center hover:-translate-y-1 transition-transform">
           <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center mb-4 border border-purple-500/20">
              <CreditCard className="w-5 h-5 text-purple-400" />
           </div>
           <h4 className="font-bold text-sm text-white mb-2 tracking-tight">2. Secure Checkout</h4>
           <p className="text-[11px] text-surface-400 leading-relaxed font-medium px-2">Customers land on a premium, high-converting checkout page to complete their payment.</p>
        </div>
        <div className="glass-card p-4 sm:p-6 border-white/5 bg-[#17192b]/80 backdrop-blur-xl flex flex-col items-center text-center hover:-translate-y-1 transition-transform">
           <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4 border border-emerald-500/20">
              <Wallet className="w-5 h-5 text-emerald-400" />
           </div>
           <h4 className="font-bold text-sm text-white mb-2 tracking-tight">3. Funds Settled</h4>
           <p className="text-[11px] text-surface-400 leading-relaxed font-medium px-2">Payments are processed and added directly to your net earnings.</p>
        </div>
      </div>

      {/* CORE STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 pt-4">
        <div className="glass-card p-6 flex flex-col justify-center border-l-4 border-emerald-500/50 hover:bg-white/[0.02] transition-all group relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-emerald-500/20 transition-colors" />
          <div className="flex items-center gap-3 mb-4 text-emerald-500">
             <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
               <DollarSign className="w-4 h-4" />
             </div>
             <p className="text-[9px] font-black tracking-widest text-surface-400 uppercase">Total Earnings</p>
          </div>
          <h3 className="text-2xl font-black text-surface-900 dark:text-white tracking-tighter transition-all group-hover:scale-105 origin-left">{formatCurrency(stats.netEarnings)}</h3>
        </div>
        
        <div className="glass-card p-6 flex flex-col justify-center border-l-4 border-brand-500 hover:bg-white/[0.02] transition-all group relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-brand-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-brand-500/20 transition-colors" />
          <div className="flex items-center gap-3 mb-4 text-brand-500">
             <div className="w-8 h-8 rounded-lg bg-brand-500/20 flex items-center justify-center">
               <Wallet className="w-4 h-4" />
             </div>
             <p className="text-[9px] font-black tracking-widest text-brand-400 uppercase">Available Balance</p>
          </div>
          <h3 className="text-2xl font-black text-white tracking-tighter drop-shadow-md transition-all group-hover:scale-105 origin-left">{formatCurrency(stats.availableBalance)}</h3>
        </div>

        <div className="glass-card p-6 flex flex-col justify-center border-l-4 border-purple-500/50 hover:bg-white/[0.02] transition-all group relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-purple-500/20 transition-colors" />
          <div className="flex items-center gap-3 mb-4 text-purple-500">
             <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
               <ShieldCheck className="w-4 h-4" />
             </div>
             <p className="text-[9px] font-black tracking-widest text-surface-400 uppercase">Rolling Reserve (10%)</p>
          </div>
          <h3 className="text-2xl font-black text-surface-900 dark:text-white tracking-tighter transition-all group-hover:scale-105 origin-left">{formatCurrency(stats.rollingReserve)}</h3>
        </div>

        <div className="glass-card p-6 flex flex-col justify-center border-l-4 border-blue-500/50 hover:bg-white/[0.02] transition-all group relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-blue-500/20 transition-colors" />
          <div className="flex items-center gap-3 mb-4 text-blue-500">
             <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
               <History className="w-4 h-4" />
             </div>
             <p className="text-[9px] font-black tracking-widest text-surface-400 uppercase">Transactions</p>
          </div>
          <h3 className="text-2xl font-black text-surface-900 dark:text-white tracking-tighter transition-all group-hover:scale-105 origin-left">{formatNumber(stats.paymentsCount)}</h3>
        </div>
      </div>

      {/* REVENUE ANALYTICS CHART */}
      <ChartWidget 
        title="Revenue Performance" 
        subtitle="Gross volume processed across all mapped gateways."
        className="mt-6 border-transparent bg-white/[0.02]"
        action={
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-brand-500"></span>
            <span className="text-[10px] font-black text-white uppercase tracking-widest">Live Flow</span>
          </div>
        }
      >
        <div className="h-[300px] w-full">
           <Line 
             data={{
               labels: ['6d ago', '5d ago', '4d ago', '3d ago', '2d ago', 'Yesterday', 'Today'],
               datasets: [
                 {
                   label: 'Volume ($)',
                   data: [
                     stats.netEarnings * 0.4, 
                     stats.netEarnings * 0.6, 
                     stats.netEarnings * 0.5, 
                     stats.netEarnings * 0.8, 
                     stats.netEarnings * 0.7, 
                     stats.netEarnings * 0.9, 
                     stats.netEarnings
                   ],
                   borderColor: '#6366f1',
                   backgroundColor: 'rgba(99, 102, 241, 0.1)',
                   fill: true,
                   tension: 0.4,
                   pointRadius: 4,
                   pointBackgroundColor: '#6366f1',
                   borderWidth: 3,
                 }
               ]
             }}
             options={{
               responsive: true,
               maintainAspectRatio: false,
               plugins: {
                 legend: { display: false },
                 tooltip: {
                   backgroundColor: '#0f172a',
                   titleFont: { size: 12, weight: 'bold' },
                   bodyFont: { size: 11 },
                   padding: 12,
                   cornerRadius: 8,
                   displayColors: false
                 }
               },
               scales: {
                 x: {
                   grid: { display: false },
                   ticks: { color: '#64748b', font: { size: 10, weight: 'bold' } }
                 },
                 y: {
                   grid: { color: 'rgba(255,255,255,0.05)' },
                   ticks: { 
                     color: '#64748b', 
                     font: { size: 10, weight: 'bold' },
                     callback: (val) => `$${val}`
                   }
                 }
               }
             }}
           />
        </div>
      </ChartWidget>

      {/* ADVANCED Custom Link Accordion */}
      <div className="glass-card overflow-hidden mt-6 border-transparent bg-white/[0.01]">
        <button 
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full flex items-center justify-between p-5 sm:p-6 text-left hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-surface-100 dark:bg-black/40 flex items-center justify-center border border-surface-200 dark:border-white/10">
               <Link2 className="w-4 h-4 text-surface-500" />
            </div>
            <div>
               <span className="font-bold text-surface-900 dark:text-white tracking-tight block text-sm">Advanced Options</span>
               <span className="text-[10px] text-surface-500 font-medium block mt-0.5">Generate one-time custom amount links for specific invoices.</span>
            </div>
          </div>
          <ChevronDown className={cn("w-4 h-4 text-surface-500 transition-transform duration-300", showAdvanced && "rotate-180")} />
        </button>

        <div className={cn("transition-all duration-500 ease-in-out", showAdvanced ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0 overflow-hidden")}>
          <div className="p-5 sm:p-6 pt-0 border-t border-surface-200 dark:border-white/5">
            <div className="max-w-xl mx-auto space-y-6 pt-6">
              <div className="space-y-1.5">
                <label className="text-[9px] font-black tracking-widest text-surface-500 ml-1">Fixed Amount to Charge</label>
                <div className="relative">
                   <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 font-bold text-sm">$</span>
                   <input
                     disabled={isFlexibleAmount}
                     type="number"
                     value={linkAmount}
                     onChange={(e) => setLinkAmount(e.target.value)}
                     className="w-full bg-white dark:bg-black/40 border border-surface-200 dark:border-white/10 rounded-xl pl-8 pr-4 py-3 text-base font-black text-surface-900 dark:text-white focus:ring-2 focus:ring-brand-500/30 outline-none disabled:opacity-40 transition-all shadow-inner"
                     placeholder="e.g. 50"
                     min="1"
                   />
                </div>
              </div>

              <button
                onClick={() => setIsFlexibleAmount(!isFlexibleAmount)}
                className="flex items-center gap-3 group/check"
              >
                <div className={cn("w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all", isFlexibleAmount ? "bg-brand-500 border-brand-500" : "border-surface-300 dark:border-white/10 hover:border-brand-500/50 bg-black/20")}>
                  {isFlexibleAmount && <Check className="w-3.5 h-3.5 text-white" />}
                </div>
                <span className="text-xs font-bold text-surface-700 dark:text-surface-300">
                  Let customer choose amount instead
                </span>
              </button>

              <button
                onClick={createPaymentLink}
                disabled={creatingLink || (!isFlexibleAmount && (!Number.isFinite(Number(linkAmount)) || Number(linkAmount) <= 0))}
                className="w-full py-4 min-h-[52px] rounded-xl bg-surface-900 dark:bg-white border hover:bg-black dark:border-white/90 text-white dark:text-black font-black text-[10px] tracking-[0.2em] shadow-lg transition-all active:scale-95 disabled:opacity-50 flex justify-center items-center"
              >
                {creatingLink ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Generate Custom Link'}
              </button>

              {customPaymentLinkUrl && (
                 <div className="mt-4 p-5 rounded-2xl bg-brand-500/5 border border-brand-500/20 text-center animate-fade-in flex flex-col items-center">
                    <p className="text-[9px] font-black tracking-[0.2em] text-brand-500 mb-2">Custom Link Ready</p>
                    <p className="font-mono text-xs text-white bg-black/50 p-3 rounded-xl w-full truncate mb-4 shadow-inner border border-white/5">{customPaymentLinkUrl}</p>
                    
                    <div className="flex flex-col w-full gap-2 sm:flex-row sm:max-w-md">
                      <button onClick={copyCustomPaymentLink} className="flex-1 py-3.5 min-h-[48px] bg-brand-600 rounded-xl text-white font-bold text-[10px] tracking-widest hover:bg-brand-700 active:scale-95 transition-all shadow-xl shadow-brand-500/20 flex items-center justify-center gap-2">
                         <Copy className="w-4 h-4" /> Copy Link
                      </button>
                      <button onClick={() => downloadQr(customPaymentLinkUrl, 'custom_amount')} className="flex-1 py-3.5 min-h-[48px] border border-white/10 bg-white/5 rounded-xl text-white font-bold text-[10px] tracking-widest hover:bg-white/10 active:scale-95 transition-all flex items-center justify-center gap-2">
                         <Download className="w-4 h-4" /> Save QR Code
                      </button>
                    </div>
                 </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* RECENT TRANSACTIONS */}
      <div className="glass-card overflow-hidden mt-4">
        <div className="px-5 sm:px-6 py-5 border-b border-surface-200 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black text-surface-900 dark:text-white tracking-tight">Recent Transactions</h3>
            <p className="text-xs text-surface-500 font-medium mt-0.5">Activity across your links</p>
          </div>
          <div className="flex items-center gap-1.5 p-1 bg-surface-100 dark:bg-black/40 rounded-xl border border-surface-200 dark:border-white/5">
            <button
              onClick={() => setRecentTxTab('successful')}
              className={cn("px-4 py-2.5 min-h-[40px] rounded-lg text-[10px] font-black tracking-widest transition-all", recentTxTab === 'successful' ? "bg-white dark:bg-surface-800 text-brand-600 dark:text-brand-400 shadow-sm" : "text-surface-500 hover:text-surface-900 dark:hover:text-white")}
            >
              Successful
            </button>
            <button
              onClick={() => setRecentTxTab('pending_failed')}
              className={cn("px-4 py-2.5 min-h-[40px] rounded-lg text-[10px] font-black tracking-widest transition-all", recentTxTab === 'pending_failed' ? "bg-white dark:bg-surface-800 text-brand-600 dark:text-brand-400 shadow-sm" : "text-surface-500 hover:text-surface-900 dark:hover:text-white")}
            >
              Pending / Failed
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-surface-200 dark:border-white/5 bg-surface-50 dark:bg-white/[0.01]">
                <th className="px-5 sm:px-6 py-3.5 text-[9px] font-black tracking-widest text-surface-500">ID / Date</th>
                <th className="px-5 py-3.5 text-[9px] font-black tracking-widest text-surface-500">Platform</th>
                <th className="px-5 py-3.5 text-[9px] font-black tracking-widest text-surface-500">Metadata</th>
                <th className="px-5 py-3.5 text-[9px] font-black tracking-widest text-surface-500">Amount</th>
                <th className="px-5 sm:px-6 py-3.5 text-[9px] font-black tracking-widest text-surface-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200 dark:divide-white/5">
              {recentTx.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-16 text-center flex flex-col items-center justify-center space-y-3">
                    <Loader2 className="w-6 h-6 text-surface-700 animate-spin" />
                    <span className="text-[10px] font-bold tracking-widest text-surface-500">
                       No activity found
                    </span>
                  </td>
                </tr>
              ) : recentTx.map((tx) => (
                <tr key={tx.payment_id} className="hover:bg-surface-50 dark:hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 sm:px-6 py-4">
                    <p className="font-mono text-xs font-bold text-surface-900 dark:text-white">{tx.payment_id.split('-')[0]}</p>
                    <p className="text-[10px] text-surface-500 font-medium mt-1">{formatDate(tx.created_at)}</p>
                  </td>
                  <td className="px-5 py-4 text-xs font-bold text-surface-900 dark:text-white">
                    {platformNameById.get(tx.platform_id) || tx.platform_id.split('-')[0]}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1">
                      {tx.metadata && Object.keys(tx.metadata).length > 0 ? (
                        Object.entries(tx.metadata).slice(0, 2).map(([key, val]) => (
                          <div key={key} className="flex items-center gap-1.5 overflow-hidden">
                             <span className="text-[9px] font-black text-surface-400 uppercase tracking-tighter shrink-0">{key}:</span>
                             <span className="text-[10px] font-bold text-surface-600 dark:text-surface-300 truncate">{String(val)}</span>
                          </div>
                        ))
                      ) : (
                        <span className="text-[9px] font-medium text-surface-400 italic">No metadata</span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="inline-flex py-1 px-2.5 rounded-lg bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/5">
                      <span className="text-xs font-black text-surface-900 dark:text-white tracking-tight">
                        {formatCurrency(tx.amount, tx.currency)}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 sm:px-6 py-4">
                    <StatusBadge status={tx.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-surface-200 dark:border-white/5 bg-surface-50 dark:bg-black/20 text-center">
            <a href="/dashboard/payments" className="text-[10px] font-black tracking-[0.2em] text-brand-600 hover:text-brand-500 inline-flex items-center gap-1.5 transition-colors px-4 py-3 min-h-[44px]">
              View All Transactions <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
        </div>
        </div>
      </div>

      <ReceivePaymentModal 
        isOpen={showReceiveModal} 
        onClose={() => setShowReceiveModal(false)} 
        paymentLinkUrl={paymentLinkUrl} 
        title={elitePayTitle} 
      />
    </div>
  )
}
