import { useEffect, useMemo, useState } from 'react'
import {
  Copy,
  Download,
  Loader2,
  RefreshCcw,
  Search,
  Plus,
  X,
  Share2,
  Wallet,
  ArrowUpRight,
  TrendingUp,
  CreditCard,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import { adminApi, exportApi } from '@/services/api'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import { elitePayOrgQuickTitle } from '@/lib/elitePayBranding'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SlideOver } from '@/components/ui/SlideOver'

type PlatformRow = {
  platform_id: string
  platform_name: string
}

type AnalyticsPoint = {
  _id?: string
  grossReceivedCents?: number
  platformFeeCents?: number
  netEarningsCents?: number
  successfulCount?: number
  failedCount?: number
  pendingCount?: number
  totalCount?: number
}

type PermanentPaymentLink =
  | {
      status: 'ready'
      platform_id: string
      link_id: string
      slug: string
      title?: string
      url: string
      public_url: string
      permanent: true
    }
  | {
      status: 'not_ready'
      platform_id: string
    }

export function SuperAdminOverview() {
  const [user, setUser] = useState<any>(null)

  const [platforms, setPlatforms] = useState<PlatformRow[]>([])
  const [orgSearch, setOrgSearch] = useState('')
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>('')
  const [selectedPlatformName, setSelectedPlatformName] = useState<string>('')

  const [overviewLoading, setOverviewLoading] = useState(true)
  const [permanentLink, setPermanentLink] = useState<PermanentPaymentLink | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsPoint[]>([])
  const [transactions, setTransactions] = useState<any[]>([])

  const [activeTab, setActiveTab] = useState<'successful' | 'pending_failed'>('successful')
  const [txSearch, setTxSearch] = useState('')

  const [txDrawerOpen, setTxDrawerOpen] = useState(false)
  const [selectedTx, setSelectedTx] = useState<any | null>(null)

  const [downloadingQr, setDownloadingQr] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [customModalOpen, setCustomModalOpen] = useState(false)
  const [customAmount, setCustomAmount] = useState('')
  const [customTitle, setCustomTitle] = useState('Custom payment link')
  const [generatingCustomLink, setGeneratingCustomLink] = useState(false)
  const [generatedCustomLink, setGeneratedCustomLink] = useState<any | null>(null)
  const [exportingCsv, setExportingCsv] = useState(false)

  const filteredPlatforms = useMemo(() => {
    const q = orgSearch.trim().toLowerCase()
    if (!q) return platforms
    return platforms.filter((p) => (p.platform_name || '').toLowerCase().includes(q) || p.platform_id.toLowerCase().includes(q))
  }, [orgSearch, platforms])

  const qrDataUrl = permanentLink && permanentLink.status === 'ready' ? permanentLink.public_url : ''
  const elitePayPermanentLabel = useMemo(
    () => (selectedPlatformName ? `Elite Pay · ${selectedPlatformName}` : 'Elite Pay'),
    [selectedPlatformName],
  )
  const qrServerUrl = useMemo(() => {
    if (!qrDataUrl) return ''
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrDataUrl)}`
  }, [qrDataUrl])

  const totals = useMemo(() => {
    return analytics.reduce<{ totalReceivedCents: number; platformFeeCents: number; netEarningsCents: number }>(
      (acc, d) => {
        acc.totalReceivedCents += Number(d.grossReceivedCents || 0)
        acc.platformFeeCents += Number(d.platformFeeCents || 0)
        acc.netEarningsCents += Number(d.netEarningsCents || 0)
        return acc
      },
      { totalReceivedCents: 0, platformFeeCents: 0, netEarningsCents: 0 },
    )
  }, [analytics])

  const currency = useMemo(() => {
    const c = transactions.find((t) => t?.currency)?.currency
    return c || 'USD'
  }, [transactions])

  const successfulTx = useMemo(() => {
    const q = txSearch.trim().toLowerCase()
    return transactions
      .filter((t) => t.status === 'completed')
      .filter((t) => {
        if (!q) return true
        const ref = String(t.payment_id || '')
        const loc = String(t.metadata?.location_name || '')
        return ref.toLowerCase().includes(q) || loc.toLowerCase().includes(q)
      })
      .slice(0, 10)
  }, [transactions, txSearch])

  const pendingFailedTx = useMemo(() => {
    const q = txSearch.trim().toLowerCase()
    return transactions
      .filter((t) => t.status !== 'completed')
      .filter((t) => {
        if (!q) return true
        const ref = String(t.payment_id || '')
        const loc = String(t.metadata?.location_name || '')
        return ref.toLowerCase().includes(q) || loc.toLowerCase().includes(q)
      })
      .slice(0, 10)
  }, [transactions, txSearch])

  const activeTxList = activeTab === 'successful' ? successfulTx : pendingFailedTx

  const loadOverview = async (platformId: string) => {
    if (!platformId) return
    setOverviewLoading(true)
    setPermanentLink(null)
    setAnalytics([])
    setTransactions([])

    try {
      const [linkRes, analyticsRes, txRes] = await Promise.allSettled([
        adminApi.getPlatformPermanentPaymentLink(platformId),
        adminApi.getAnalytics({ platform_id: platformId }),
        adminApi.listTransactions({ platform_id: platformId, limit: 100 }),
      ])

      if (linkRes.status === 'fulfilled') {
        setPermanentLink(linkRes.value.data)
      } else {
        console.warn('[SuperAdmin] Permanent link not available for this platform')
        setPermanentLink({ status: 'not_ready', platform_id: platformId })
      }

      if (analyticsRes.status === 'fulfilled') {
        setAnalytics(Array.isArray(analyticsRes.value.data) ? analyticsRes.value.data : [])
      }

      if (txRes.status === 'fulfilled') {
        setTransactions(Array.isArray(txRes.value.data) ? txRes.value.data : [])
      }
    } catch (e) {
      console.error(e)
      toast.error('Could not load organization overview')
    } finally {
      setOverviewLoading(false)
    }
  }

  const refresh = async () => {
    if (!selectedPlatformId) return
    setRefreshing(true)
    try {
      await loadOverview(selectedPlatformId)
      toast.success('Refresh complete')
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    const u = JSON.parse(localStorage.getItem('elite_pay_user') || 'null')
    setUser(u)

    const run = async () => {
      try {
        const res = await adminApi.listPlatforms()
        const rows = Array.isArray(res.data) ? res.data : res.data?.items || []
        setPlatforms(rows)
        const first = rows[0]
        if (first?.platform_id) {
          setSelectedPlatformId(first.platform_id)
          setSelectedPlatformName(first.platform_name || first.platform_id)
          await loadOverview(first.platform_id)
        } else {
          setOverviewLoading(false)
        }
      } catch (e) {
        console.error(e)
        toast.error('Could not load organizations')
        setOverviewLoading(false)
      }
    }
    run()
  }, [])

  useEffect(() => {
    if (!selectedPlatformId) return
    const match = platforms.find((p) => p.platform_id === selectedPlatformId)
    if (match) setSelectedPlatformName(match.platform_name || match.platform_id)
  }, [selectedPlatformId, platforms])

  useEffect(() => {
    if (!selectedPlatformId) return
    loadOverview(selectedPlatformId)
  }, [selectedPlatformId])

  const copyLink = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Link copied to clipboard')
    } catch {
      toast.error('Could not copy link')
    }
  }

  const downloadQrFor = async (publicUrl: string, filenameBase: string) => {
    if (!publicUrl) return
    setDownloadingQr(true)
    try {
      const serverUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(publicUrl)}`
      const res = await fetch(serverUrl)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)

      const a = document.createElement('a')
      a.href = url
      a.download = `elitepayx_qr_${filenameBase.replace(/\s+/g, '_')}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success('QR downloaded')
    } catch (e) {
      window.open(`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(publicUrl)}`, '_blank')
    } finally {
      setDownloadingQr(false)
    }
  }

  const handleExportCsv = async () => {
    if (!selectedPlatformId) return
    setExportingCsv(true)
    try {
      const res = await exportApi.transactions({ format: 'csv', platformId: selectedPlatformId })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `transactions_${selectedPlatformId.slice(0, 8)}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      toast.success('CSV exported')
    } catch (e) {
      toast.error('Export failed')
    } finally {
      setExportingCsv(false)
    }
  }

  const generateCustomPaymentLink = async () => {
    const amount = Number(customAmount)
    if (!selectedPlatformId || !amount || amount <= 0) return
    setGeneratingCustomLink(true)
    try {
      const res = await adminApi.createPaymentLink({
        platform_id: selectedPlatformId,
        amount,
        currency,
        title: (customTitle && customTitle.trim()) || elitePayOrgQuickTitle(selectedPlatformName),
        reusable: true,
        permanent: false,
        allow_custom_amount: false,
      })
      setGeneratedCustomLink(res.data.data || res.data)
      toast.success('Custom link ready')
    } finally {
      setGeneratingCustomLink(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-20">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-xl font-black text-white tracking-tight">
              {selectedPlatformName}
            </h1>
            <div className="px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-500 uppercase">
              ACTIVE
            </div>
          </div>
          <p className="text-surface-400 font-medium text-sm">You are receiving payments in this account</p>
        </div>

        <div className="flex items-center gap-3">
          {platforms.length > 1 && (
            <div className="relative group w-full min-w-0 sm:min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input
                value={orgSearch}
                onChange={(e) => setOrgSearch(e.target.value)}
                placeholder="Find Organization..."
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white focus:ring-1 focus:ring-brand-500/50 outline-none transition-all"
              />
              {orgSearch.trim() && filteredPlatforms.length > 0 && (
                <div className="absolute z-50 mt-2 w-full bg-[#0b0f1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2">
                  {filteredPlatforms.slice(0, 5).map(p => (
                    <button
                      key={p.platform_id}
                      onClick={() => { setSelectedPlatformId(p.platform_id); setOrgSearch(''); }}
                      className="w-full px-4 py-3 text-left text-sm text-surface-300 hover:bg-white/5 hover:text-white transition-colors flex items-center justify-between"
                    >
                      <span className="font-bold">{p.platform_name}</span>
                      <span className="text-[10px] opacity-50 font-mono italic">{p.platform_id.slice(0, 6)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <button
            onClick={refresh}
            disabled={refreshing || overviewLoading}
            className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all disabled:opacity-50"
            title="Refresh dashboard"
          >
            <RefreshCcw className={cn("w-4.5 h-4.5", refreshing && "animate-spin text-brand-400")} />
          </button>
        </div>
      </div>

      {/* Main Grid: Payment Action + Summary */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Action Card (Link + QR) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="glass-card p-6 sm:p-10 relative group overflow-hidden">
            <div className="relative z-10">
              <div className="flex flex-col md:flex-row gap-6 sm:gap-10">
                {/* QR Section */}
                <div className="basis-1/3 flex flex-col items-center gap-4">
                  {overviewLoading ? (
                    <div className="w-32 h-32 sm:w-44 sm:h-44 rounded-2xl bg-white/5 animate-pulse flex items-center justify-center">
                      <Loader2 className="w-8 h-8 animate-spin text-brand-500/50" />
                    </div>
                  ) : permanentLink && permanentLink.status === 'ready' ? (
                    <>
                      <div className="p-3 bg-white rounded-2xl shadow-2xl shadow-brand-500/20">
                        <img
                          src={qrServerUrl}
                          alt="QR"
                          className="w-32 h-32 sm:w-44 sm:h-44"
                        />
                      </div>
                      <button
                        onClick={() => downloadQrFor(permanentLink.public_url, elitePayPermanentLabel)}
                        disabled={downloadingQr}
                        className="flex items-center gap-2 text-[11px] font-bold text-surface-500 hover:text-white transition-colors px-2 text-center"
                      >
                        {downloadingQr ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                        DOWNLOAD QR IMAGE
                      </button>
                    </>
                  ) : (
                    <div className="w-32 h-32 sm:w-44 sm:h-44 rounded-2xl border border-dashed border-white/10 flex items-center justify-center text-center p-6">
                      <p className="text-[10px] text-surface-500 font-bold tracking-widest leading-loose">Generating Infrastructure...</p>
                    </div>
                  )}
                </div>

                {/* Link Section */}
                <div className="flex-1 flex flex-col justify-center gap-6">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">My payment link is ready</h3>
                    <p className="text-xs font-bold text-brand-400/90 mb-1">{elitePayPermanentLabel}</p>
                    <p className="text-sm text-surface-400 font-medium">Accept payments via permanent URL.</p>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-black/40 border border-white/5 rounded-2xl p-5 flex items-center justify-between group/link">
                      {overviewLoading ? (
                        <div className="h-5 w-48 bg-white/5 animate-pulse rounded" />
                      ) : (
                        <code className="flex-1 min-w-0 text-brand-400 font-mono font-bold text-sm break-all md:truncate mr-4">
                          {permanentLink?.status === 'ready' ? permanentLink.public_url : 'https://elitepayx.com/pay/...'}
                        </code>
                      )}
                      <button
                        onClick={() => permanentLink?.status === 'ready' && copyLink(permanentLink.public_url)}
                        className="shrink-0 p-2.5 rounded-xl bg-brand-500 text-white hover:bg-brand-600 shadow-lg shadow-brand-500/20 transition-all active:scale-95"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:gap-4">
                       <button
                          onClick={() => permanentLink?.status === 'ready' && copyLink(permanentLink.public_url)}
                          disabled={permanentLink?.status !== 'ready'}
                          className="flex-1 min-w-[120px] h-12 rounded-xl bg-white/5 border border-white/10 text-white text-left font-bold text-[10px] hover:bg-white/10 transition-all flex items-center gap-3 px-3 disabled:cursor-not-allowed disabled:opacity-40"
                       >
                          <Share2 className="w-4 h-4" />
                          <div className="flex flex-col leading-tight">
                             <span className="text-[11px] font-black tracking-widest">Copy URL</span>
                             <span className="text-[9px] font-medium text-surface-400 tracking-wide">Share with customers</span>
                          </div>
                       </button>
                       <button
                          onClick={() => permanentLink?.status === 'ready' && window.open(permanentLink.public_url, '_blank')}
                          disabled={permanentLink?.status !== 'ready'}
                          className="flex-1 min-w-[120px] h-12 rounded-xl bg-white/5 border border-white/10 text-white text-left font-bold text-[10px] hover:bg-white/10 transition-all flex items-center gap-3 px-3 disabled:cursor-not-allowed disabled:opacity-40"
                       >
                          <ArrowUpRight className="w-4 h-4" />
                          <div className="flex flex-col leading-tight">
                             <span className="text-[11px] font-black tracking-widest">Check Link</span>
                             <span className="text-[9px] font-medium text-surface-400 tracking-wide">Open payment page</span>
                          </div>
                       </button>
                    </div>
                    <button
                       onClick={() => {
                         setGeneratedCustomLink(null)
                         setCustomAmount('')
                         setCustomTitle(elitePayOrgQuickTitle(selectedPlatformName))
                         setCustomModalOpen(true)
                       }}
                       className="w-full h-12 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-400 hover:text-white font-bold text-xs hover:bg-brand-500/20 transition-all flex items-center justify-center gap-2 mt-2"
                    >
                       <Plus className="w-3.5 h-3.5" />
                       GENERATE CUSTOM LINK
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Background Glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/5 blur-[100px] pointer-events-none rounded-full" />
          </div>

          {/* Guided Steps (Visual) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: 'Copy Link', icon: Copy, color: 'text-blue-400' },
              { label: 'Share Link', icon: Share2, color: 'text-indigo-400' },
              { label: 'Get Paid', icon: Wallet, color: 'text-emerald-400' },
            ].map((step, i) => (
              <div key={i} className="glass-card p-4 flex items-center gap-4 group">
                <div className={cn("p-2.5 rounded-xl bg-white/5 group-hover:bg-brand-500/10 transition-colors", step.color)}>
                  <step.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-surface-500 uppercase">Step {i + 1}</p>
                  <p className="text-xs font-bold text-white">{step.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Summary Card */}
        <div className="lg:col-span-4 flex flex-col gap-6 h-full">
           <div className="glass-card p-8 flex flex-col h-full">
              <div className="flex items-center justify-between mb-8">
                 <h3 className="text-sm font-bold text-surface-400 tracking-widest flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Earnings
                 </h3>
                 <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                 </div>
              </div>

              {overviewLoading ? (
                 <div className="space-y-8 py-4">
                    <div className="h-10 bg-white/5 animate-pulse rounded-lg" />
                    <div className="h-20 bg-white/5 animate-pulse rounded-lg" />
                    <div className="h-10 bg-white/5 animate-pulse rounded-lg" />
                 </div>
              ) : (
                <div className="space-y-10 flex-1">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-surface-500">Total Collected</p>
                    <p className="text-2xl font-black text-white">{formatCurrency(totals.totalReceivedCents / 100, currency)}</p>
                  </div>

                  <div className="p-5 rounded-2xl bg-black/40 border border-white/5 space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold">
                       <span className="text-surface-500">ElitePay Revenue (Fee)</span>
                       <span className="text-white">-{formatCurrency(totals.platformFeeCents / 100, currency)}</span>
                    </div>
                    <div className="h-px bg-white/5" />
                    <div className="flex items-center justify-between">
                       <span className="text-xs font-bold text-surface-500">Merchant Receives</span>
                       <span className="text-2xl font-black text-emerald-400 drop-shadow-[0_0_10px_rgba(16,185,129,0.3)]">
                          {formatCurrency(totals.netEarningsCents / 100, currency)}
                       </span>
                    </div>
                  </div>

                  <Link
                    to="/admin/revenue"
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-xs font-black tracking-widest bg-brand-500/15 border border-brand-500/25 text-brand-300 hover:bg-brand-500/25 transition-colors"
                  >
                    All-platform revenue &amp; charts
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>

                  {/* <div className="bg-indigo-500/5 border border-indigo-500/10 p-4 rounded-xl flex gap-3 items-start">
                     <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                     <p className="text-[11px] text-surface-400 leading-relaxed font-medium">Automatic payouts are processed daily at 00:00 UTC for balances over $100.</p>
                  </div> */}
                </div>
              )}
           </div>
        </div>
      </div>

      {/* Transactions Table Section */}
      <section className="space-y-6 pt-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <h3 className="text-2xl font-black text-white tracking-tight leading-none">Recent Activity</h3>
            <p className="text-sm text-surface-500 font-bold tracking-tight">Track your incoming payments in real-time.</p>
          </div>

          <div className="flex items-center gap-2 p-1.5 bg-white/[0.03] backdrop-blur-md rounded-2xl border border-white/5">
             <button
                onClick={() => setActiveTab('successful')}
                className={cn(
                   "px-6 py-2.5 rounded-xl text-[10px] font-black tracking-[0.12em] transition-all duration-300",
                   activeTab === 'successful' ? "bg-brand-500 text-white shadow-xl shadow-brand-500/20" : "text-surface-500 hover:text-surface-300"
                )}
             >
                SUCCESSFUL
             </button>
             <button
                onClick={() => setActiveTab('pending_failed')}
                className={cn(
                   "px-6 py-2.5 rounded-xl text-[10px] font-black tracking-[0.12em] transition-all duration-300",
                   activeTab === 'pending_failed' ? "bg-brand-500 text-white shadow-xl shadow-brand-500/20" : "text-surface-500 hover:text-surface-300"
                )}
             >
                PENDING / FAILED
             </button>
          </div>
        </div>

        <div className="glass-card overflow-hidden">
          {overviewLoading ? (
             <div className="py-24 flex items-center justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
             </div>
          ) : activeTxList.length === 0 ? (
             <div className="py-24 text-center">
                <div className="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center mx-auto mb-6">
                   <CreditCard className="w-8 h-8 text-surface-700" />
                </div>
                <h4 className="text-sm font-bold text-surface-400 tracking-widest">No activity found</h4>
                <p className="text-xs text-surface-600 mt-2 font-medium">Transactions will appear here as soon as they are initiated.</p>
             </div>
          ) : (
            <div className="overflow-x-auto">
               <table className="w-full text-left">
                  <thead>
                     <tr className="border-b border-white/5 bg-white/[0.02]">
                        <th className="px-8 py-5 text-[9px] font-black text-surface-500 uppercase tracking-[0.2em] leading-none">Ref ID</th>
                        <th className="px-8 py-5 text-[9px] font-black text-surface-500 uppercase tracking-[0.2em] leading-none">Amount</th>
                        <th className="px-8 py-5 text-[9px] font-black text-surface-500 uppercase tracking-[0.2em] leading-none">Asset</th>
                        <th className="px-8 py-5 text-[9px] font-black text-surface-500 uppercase tracking-[0.2em] leading-none">Status</th>
                        <th className="px-8 py-5 text-[9px] font-black text-surface-500 uppercase tracking-[0.2em] leading-none text-right">Date</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                     {activeTxList.map((tx) => (
                        <tr
                           key={tx.payment_id}
                           onClick={() => { setSelectedTx(tx); setTxDrawerOpen(true); }}
                           className="group hover:bg-white/[0.03] cursor-pointer transition-all duration-200 border-b border-white/[0.02] last:border-0"
                        >
                           <td className="px-8 py-6">
                              <span className="text-xs font-mono font-black text-brand-400 group-hover:text-brand-300 transition-colors tracking-tight">
                                 {tx.payment_id.slice(0, 8)} - {tx.payment_id.slice(-4)}
                              </span>
                           </td>
                           <td className="px-8 py-6">
                              <p className="text-base font-black text-white tracking-tighter leading-none mb-1.5">{formatCurrency((tx.amount_cents || 0) / 100, tx.currency)}</p>
                              <p className="text-[10px] text-surface-500 font-black tracking-widest uppercase">{tx.metadata?.location_name || 'Direct Link'}</p>
                           </td>
                           <td className="px-8 py-6">
                              <span className="text-[10px] font-black text-surface-400 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10 uppercase tracking-widest">
                                 {tx.currency || 'USD'}
                              </span>
                           </td>
                           <td className="px-8 py-6">
                              <StatusBadge status={tx.status} />
                           </td>
                           <td className="px-8 py-6 text-right">
                              <span className="text-[10px] font-black text-surface-500 tracking-widest uppercase">
                                 {formatDate(tx.createdAt)}
                              </span>
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
          )}
        </div>
      </section>

      {/* Advanced Options Section */}
      <section className="pt-12 border-t border-white/5 space-y-6">
        <div className="flex items-center justify-between">
           <h3 className="text-sm font-bold text-surface-500 tracking-widest">Advanced Options</h3>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">


           <div className="glass-card p-6 flex flex-col justify-between group">
              <div>
                 <h4 className="text-sm font-bold text-white mb-2 group-hover:text-brand-400 transition-colors">Export Ledger</h4>
                 <p className="text-xs text-surface-500 font-medium leading-relaxed">Download a complete CSV of all transactions for your accounting software.</p>
              </div>
              <button
                 onClick={handleExportCsv}
                 className="mt-6 flex items-center justify-center gap-2 h-11 w-full bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-white hover:bg-white/10 transition-all"
              >
                 {exportingCsv ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                 EXPORT CSV
              </button>
           </div>
        </div>
      </section>

      {/* Modals & SlideOvers */}
      {customModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
           <div className="glass-card w-full max-w-lg p-10 relative overflow-hidden">
              <div className="flex items-center justify-between mb-8">
                 <h2 className="text-xl font-bold text-white tracking-tight">Custom Payment</h2>
                 <button onClick={() => setCustomModalOpen(false)} className="p-2 hover:bg-white/5 rounded-full transition-colors text-surface-500">
                    <X className="w-6 h-6" />
                 </button>
              </div>

              {!generatedCustomLink ? (
                 <div className="space-y-6">
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold text-surface-500 tracking-wider ml-1">Fixed Amount ({currency})</label>
                       <input
                          type="number"
                          value={customAmount}
                          onChange={(e) => setCustomAmount(e.target.value)}
                          placeholder="0.00"
                          className="w-full h-14 bg-black/40 border border-white/10 rounded-2xl px-5 text-xl font-bold text-white focus:ring-1 focus:ring-brand-500 outline-none"
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold text-surface-500 tracking-wider ml-1">Title / Reference</label>
                       <input
                          type="text"
                          value={customTitle}
                          onChange={(e) => setCustomTitle(e.target.value)}
                          placeholder="e.g. Service Fee"
                          className="w-full h-14 bg-black/40 border border-white/10 rounded-2xl px-5 text-sm font-bold text-white focus:ring-1 focus:ring-brand-500 outline-none"
                       />
                    </div>
                    <button
                       onClick={generateCustomPaymentLink}
                       disabled={generatingCustomLink || !customAmount}
                       className="w-full h-14 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-2xl shadow-brand-600/20 transition-all disabled:opacity-50"
                    >
                       {generatingCustomLink ? 'GENERATING...' : 'GENERATE LINK'}
                    </button>
                 </div>
              ) : (
                <div className="space-y-8 flex flex-col items-center">
                   <div className="p-4 bg-white rounded-3xl shadow-2xl shadow-brand-500/20">
                      <img src={`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(generatedCustomLink.public_url)}`} alt="QR" className="w-56 h-56" />
                   </div>
                   <div className="w-full p-6 rounded-2xl bg-black/40 border border-white/5 flex items-center justify-between">
                      <code className="text-brand-400 font-mono text-sm truncate mr-4">{generatedCustomLink.public_url}</code>
                      <button onClick={() => copyLink(generatedCustomLink.public_url)} className="p-3 bg-brand-500 rounded-xl text-white">
                         <Copy className="w-4 h-4" />
                      </button>
                   </div>
                   <button onClick={() => setCustomModalOpen(false)} className="w-full h-14 rounded-2xl bg-white/5 border border-white/10 text-white font-bold">DONE</button>
                </div>
              )}
           </div>
        </div>
      )}

      <SlideOver
        isOpen={txDrawerOpen}
        onClose={() => { setTxDrawerOpen(false); setSelectedTx(null); }}
        title="Transaction Details"
      >
        {selectedTx && (
          <div className="space-y-8">
            <div className="glass-card p-6 bg-gradient-to-br from-white/[0.05] to-transparent">
              <div className="flex items-center justify-between mb-4">
                 <StatusBadge status={selectedTx.status} />
                 <span className="text-[10px] font-bold text-surface-500 tracking-widest">{formatDate(selectedTx.createdAt)}</span>
              </div>
              <p className="text-4xl font-black text-white">{formatCurrency((selectedTx.amount_cents || 0) / 100, selectedTx.currency || currency)}</p>
              <div className="flex items-center gap-2 mt-4">
                 <div className="w-6 h-6 rounded-full bg-brand-500/20 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-400" />
                 </div>
                 <p className="text-xs font-bold text-surface-400 tracking-wider">{selectedTx.provider || 'ELITE NETWORK'}</p>
              </div>
            </div>

            <div className="space-y-4">
               <div>
                  <h4 className="text-[10px] font-bold text-surface-500 tracking-widest mb-2">Payment ID</h4>
                  <div className="p-4 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between">
                     <code className="text-[11px] font-mono text-brand-400 break-all">{selectedTx.payment_id}</code>
                     <button onClick={() => copyLink(selectedTx.payment_id)} className="text-surface-500 hover:text-white transition-colors">
                        <Copy className="w-3.5 h-3.5" />
                     </button>
                  </div>
               </div>

               <div>
                  <h4 className="text-[10px] font-bold text-surface-500 tracking-widest mb-2">Metadata</h4>
                  <pre className="p-4 rounded-xl bg-black/40 border border-white/5 text-[10px] font-mono text-surface-400 overflow-auto max-h-64">
                     {JSON.stringify(selectedTx.metadata, null, 2)}
                  </pre>
               </div>
            </div>

            <div className="pt-4 flex gap-4">
               <button className="flex-1 h-12 rounded-xl bg-white/5 border border-white/10 text-white font-bold text-xs hover:bg-white/10 transition-all">GENERATE RECEIPT</button>
               <button className="flex-1 h-12 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-lg shadow-brand-500/20 transition-all">SUPPORT TICKET</button>
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  )
}
