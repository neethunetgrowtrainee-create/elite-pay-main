import { Search, Filter, Download, MoreVertical, ExternalLink, Loader2, RefreshCcw, AlertCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { adminApi, exportApi, organizationApi, platformsApi } from '@/services/api'
import { formatDate, formatCurrency } from '@/lib/utils'
import { SlideOver } from '@/components/ui/SlideOver'
import { StatusBadge } from '@/components/ui/StatusBadge'
import toast from 'react-hot-toast'

type OrganizationProduct = {
  product_id: string
  name: string
  domains?: string[]
  is_default?: boolean
}

const pickItems = <T,>(payload: any): T[] => {
  if (Array.isArray(payload)) return payload as T[]
  if (Array.isArray(payload?.items)) return payload.items as T[]
  if (Array.isArray(payload?.data)) return payload.data as T[]
  if (Array.isArray(payload?.data?.items)) return payload.data.items as T[]
  return []
}

export function AdminTransactions() {
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any[]>([])
  const [mode, setMode] = useState<'live' | 'sandbox'>('live')
  const [platforms, setPlatforms] = useState<any[]>([])
  const [products, setProducts] = useState<OrganizationProduct[]>([])
  const [selectedPlatformId, setSelectedPlatformId] = useState('all')
  const [selectedProductId, setSelectedProductId] = useState('all')
  const [productsLoading, setProductsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'successful' | 'pending_failed'>('successful')
  const [exporting, setExporting] = useState(false)
  const [selectedTx, setSelectedTx] = useState<any | null>(null)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncStatusMsg, setSyncStatusMsg] = useState('')
  const [isMutatingTestTx, setIsMutatingTestTx] = useState(false)

  const tabbedData = useMemo(() => {
    const isSuccessful = (tx: any) => {
      const s = String(tx?.status || '').toLowerCase()
      return s === 'completed' || s === 'success'
    }

    if (activeTab === 'successful') return data.filter(isSuccessful)
    return data.filter((tx) => !isSuccessful(tx))
  }, [data, activeTab])

  const visibleData = useMemo(() => {
    const q = search.trim().toLowerCase()
    const base = tabbedData
    if (!q) return base
    return base.filter((tx) => {
      const paymentId = String(tx.payment_id || '')
      const providerPaymentId = String(tx.provider_payment_id || tx.metadata?.provider_payment_id || '')
      const locationName = String(tx.metadata?.location_name || '')
      const email = String(tx.metadata?.email || tx.metadata?.customer_email || '')
      const amount = String(tx.amount_cents ?? '')
      const provider = String(tx.provider || '')
      const status = String(tx.status || '')
      const platformId = String(tx.platform_id || '')
      const productId = String(tx.product_id || tx.metadata?.product_id || tx.metadata?.payment_link_metadata?.product_id || '')
      return (
        paymentId.toLowerCase().includes(q) ||
        providerPaymentId.toLowerCase().includes(q) ||
        locationName.toLowerCase().includes(q) ||
        email.toLowerCase().includes(q) ||
        provider.toLowerCase().includes(q) ||
        status.toLowerCase().includes(q) ||
        platformId.toLowerCase().includes(q) ||
        productId.toLowerCase().includes(q) ||
        amount.includes(q)
      )
    })
  }, [tabbedData, search])

  useEffect(() => {
    fetchTransactions()
  }, [mode, selectedPlatformId, selectedProductId])

  useEffect(() => {
    adminApi
      .listPlatforms({ limit: 250 })
      .then((res) => setPlatforms(pickItems<any>(res.data)))
      .catch(() => setPlatforms([]))
  }, [])

  useEffect(() => {
    if (!selectedPlatformId || selectedPlatformId === 'all') {
      setProducts([])
      setSelectedProductId('all')
      return
    }

    setProductsLoading(true)
    platformsApi
      .getProviderCandidates(selectedPlatformId)
      .then((candidateRes) => {
        const organizationId = String(candidateRes?.data?.organization_id || '').trim()
        if (!organizationId) return Promise.resolve({ data: [] } as any)
        return organizationApi.listProducts(organizationId)
      })
      .then((res) => setProducts(pickItems<OrganizationProduct>(res.data)))
      .catch(() => {
        setProducts([])
        toast.error('Unable to load domain products for this merchant')
      })
      .finally(() => setProductsLoading(false))
  }, [selectedPlatformId])

  useEffect(() => {
    const hasSuccessful = data.some((tx) => {
      const status = String(tx?.status || '').toLowerCase()
      return status === 'completed' || status === 'success'
    })
    const hasPendingFailed = data.some((tx) => {
      const status = String(tx?.status || '').toLowerCase()
      return status !== 'completed' && status !== 'success'
    })
    if (activeTab === 'successful' && !hasSuccessful && hasPendingFailed) {
      setActiveTab('pending_failed')
    }
  }, [activeTab, data])

  const fetchTransactions = async () => {
    try {
      setLoading(true)
      const params: Record<string, any> = { credential_mode: mode }
      if (selectedPlatformId !== 'all') params.platform_id = selectedPlatformId
      if (selectedProductId !== 'all') params.product_id = selectedProductId
      const res = await adminApi.listTransactions(params)
      const rows = Array.isArray(res.data) ? res.data : []
      setData(rows)
      const inflight = rows
        .filter((tx) =>
          ['created', 'pending', 'processing'].includes(String(tx?.status || '').toLowerCase()),
        )
        .slice(0, 10)
      if (inflight.length > 0) {
        void Promise.all(
          inflight.map((tx) =>
            adminApi.syncTransaction(tx.payment_id).then((syncRes) => syncRes.data).catch(() => tx),
          ),
        ).then((syncedRows) => {
          const byId = new Map(syncedRows.map((tx) => [tx.payment_id, tx]))
          setData((current) => current.map((tx) => byId.get(tx.payment_id) || tx))
        })
      }
    } catch (err) {
      toast.error('Failed to load transactions')
    } finally {
      setLoading(false)
    }
  }

  const handleTestStateUpdate = async (payload: Record<string, unknown>) => {
    if (!selectedTx) return
    try {
      setIsMutatingTestTx(true)
      const res = await adminApi.updateTestPaymentState(selectedTx.payment_id, payload as any)
      const updated = res.data
      setData((prev) => prev.map((item) => (item.payment_id === updated.payment_id ? updated : item)))
      setSelectedTx(updated)
      toast.success('Sandbox transaction updated')
    } catch {
      toast.error('Sandbox transaction update failed')
    } finally {
      setIsMutatingTestTx(false)
    }
  }

  const handleSyncStatus = async () => {
    if (!selectedTx) return
    setIsSyncing(true)
    setSyncStatusMsg('')
    try {
      const res = await adminApi.syncTransaction(selectedTx.payment_id)
      const updated = res.data
      setData(prev => prev.map(p => p.payment_id === updated.payment_id ? updated : p))
      setSelectedTx(updated)
      toast.success(`Status synchronized: ${updated.status}`)
      setSyncStatusMsg(`Success: ${updated.status.toUpperCase()}`)
      setTimeout(() => setSyncStatusMsg(''), 3000)
    } catch (e: any) {
      const msg = e.response?.data?.message || 'Sync failed'
      toast.error(msg)
      setSyncStatusMsg(msg)
    } finally {
      setIsSyncing(false)
    }
  }

  const handleExport = async () => {
    try {
      setExporting(true)
      const statusFilter =
        activeTab === 'successful' ? 'completed,success' : 'created,pending,processing,failed,cancelled'
      const params: Record<string, any> = { format: 'csv', credential_mode: mode, status: statusFilter }
      if (selectedPlatformId !== 'all') params.platform_id = selectedPlatformId
      if (selectedProductId !== 'all') params.product_id = selectedProductId
      const res = await exportApi.transactions(params)
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `transactions_${new Date().toISOString().slice(0, 10)}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      toast.success('CSV Exported successfully')
    } catch (err) {
      toast.error('Export failed')
    } finally {
      setExporting(false)
    }
  }

  const handlePlatformFilterChange = (value: string) => {
    setSelectedPlatformId(value)
    setSelectedProductId('all')
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
           <h1 className="text-xl font-black tracking-tight text-white">System Transactions</h1>
           <p className="text-sm text-surface-400 mt-1">Review all payments across the platform.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap justify-end">
           <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
              {(['live', 'sandbox'] as const).map((value) => (
                <button
                  key={value}
                  onClick={() => setMode(value)}
                  className={[
                    'px-3 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all',
                    mode === value ? 'bg-white/10 text-white shadow-xl' : 'text-surface-500 hover:text-surface-300',
                  ].join(' ')}
                >
                  {value === 'live' ? 'LIVE' : 'TEST'}
                </button>
              ))}
           </div>
           <button 
             onClick={handleExport}
             disabled={exporting}
             className="flex items-center gap-2 px-5 py-2.5 text-sm font-bold bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all disabled:opacity-50"
           >
              {exporting ? <Loader2 className="w-4 h-4 animate-spin text-brand-400" /> : <Download className="w-4 h-4 text-brand-400" />}
              Export CSV
           </button>
           <button 
             onClick={fetchTransactions}
             className="flex items-center gap-2 px-5 py-2.5 text-sm font-bold bg-brand-500 hover:bg-brand-600 rounded-2xl transition-all shadow-lg shadow-brand-500/20 active:scale-95"
           >
              <RefreshCcw className="w-4 h-4" />
              Refresh
           </button>
        </div>
      </div>

      {/* Filters Bar (kept simple to reduce confusion) */}
      <div className="flex flex-wrap items-center gap-4 p-4 rounded-3xl bg-[#0b0f1a] border border-white/5 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('successful')}
              className={[
                'px-4 py-2 rounded-lg text-xs font-bold transition-all',
                activeTab === 'successful' ? 'bg-white/10 text-white shadow-xl' : 'text-surface-500 hover:text-surface-300',
              ].join(' ')}
            >
              SUCCESSFUL
            </button>
            <button
              onClick={() => setActiveTab('pending_failed')}
              className={[
                'px-4 py-2 rounded-lg text-xs font-bold transition-all',
                activeTab === 'pending_failed'
                  ? 'bg-white/10 text-white shadow-xl'
                  : 'text-surface-500 hover:text-surface-300',
              ].join(' ')}
            >
              PENDING / FAILED
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedPlatformId}
            onChange={(event) => handlePlatformFilterChange(event.target.value)}
            className="h-11 min-w-[220px] rounded-2xl border border-white/5 bg-black/40 px-4 text-xs font-bold text-white outline-none focus:border-brand-500/50"
          >
            <option value="all">All merchants</option>
            {platforms.map((platform) => (
              <option key={platform.platform_id || platform.id} value={platform.platform_id}>
                {platform.name || platform.platform_name || platform.platform_id}
              </option>
            ))}
          </select>
          <select
            value={selectedProductId}
            onChange={(event) => setSelectedProductId(event.target.value)}
            disabled={selectedPlatformId === 'all' || productsLoading}
            className="h-11 min-w-[240px] rounded-2xl border border-white/5 bg-black/40 px-4 text-xs font-bold text-white outline-none focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="all">
              {selectedPlatformId === 'all'
                ? 'Select merchant for domains'
                : productsLoading
                  ? 'Loading domains...'
                  : 'All domains / products'}
            </option>
            {products.map((product) => (
              <option key={product.product_id} value={product.product_id}>
                {product.name}{product.is_default ? ' (primary)' : ''}
              </option>
            ))}
          </select>
        </div>
         <div className="flex-1 min-w-[300px] relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-surface-500" />
            <input 
              type="text" 
              placeholder="Search by Payment ID or Client..."
              className="w-full bg-black/40 border border-white/5 rounded-2xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500/50 transition-all text-white placeholder:text-surface-600"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
         </div>
      </div>

      {/* Table Section */}
      <div className="rounded-3xl bg-[#0b0f1a] border border-white/5 overflow-hidden shadow-2xl relative">
         {loading && (
           <div className="absolute inset-0 bg-[#0b0f1a]/50 backdrop-blur-sm z-20 flex items-center justify-center">
              <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
           </div>
         )}
         
         <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
               <thead>
                  <tr className="bg-white/[0.02] border-b border-white/5">
                     <th className="px-6 py-5 text-xs font-bold text-surface-500">Payment ID</th>
                     <th className="px-6 py-5 text-xs font-bold text-surface-500">Source / Location</th>
                     <th className="px-6 py-5 text-xs font-bold text-surface-500">Amount</th>
                     <th className="px-6 py-5 text-xs font-bold text-surface-500">Provider</th>
                     <th className="px-6 py-5 text-xs font-bold text-surface-500">Status</th>
                     <th className="px-6 py-5 text-xs font-bold text-surface-500">Date</th>
                     <th className="px-6 py-5"></th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-white/5">
                  {visibleData.length === 0 && !loading && (
                    <tr>
                      <td colSpan={7} className="px-6 py-20 text-center text-surface-500 font-medium">No transactions found.</td>
                    </tr>
                  )}
                  {visibleData.map((tx) => (
                    <tr 
                      key={tx.payment_id} 
                      onClick={() => setSelectedTx(tx)}
                      className="hover:bg-white/[0.01] transition-all group cursor-pointer"
                    >
                       <td className="px-6 py-5">
                          <div className="flex items-center gap-2">
                             <div className="w-1.5 h-6 rounded-full bg-brand-500/20" />
                             <span className="text-sm font-mono text-brand-400 font-medium tracking-tight truncate max-w-[140px]">
                                {tx.payment_id}
                             </span>
                             <button className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/5 rounded transition-all">
                                <ExternalLink className="w-3.5 h-3.5 text-surface-500" />
                             </button>
                          </div>
                       </td>
                       <td className="px-6 py-5">
                          <div className="flex flex-col gap-0.5">
                             <span className="text-sm font-bold text-white tracking-tight">{tx.metadata?.location_name || 'Direct Link'}</span>
                  <span className="text-[10px] text-surface-600 font-mono tracking-tighter">
                    {tx.platform_id} • {tx.product_id || tx.metadata?.product_id || 'default'} • {tx.metadata?.credential_mode || 'live'}
                  </span>
                          </div>
                       </td>
                       <td className="px-6 py-5">
                          <div className="flex flex-col">
                             <span className="text-sm font-bold text-white">${(tx.amount_cents / 100).toLocaleString()}</span>
                             <span className="text-[9px] text-surface-600 font-bold">{tx.currency}</span>
                          </div>
                       </td>
                       <td className="px-6 py-5">
                          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-surface-900 border border-white/5 text-surface-400 group-hover:border-brand-500/20 transition-all">
                             {tx.provider || 'Processing'}
                          </span>
                       </td>
                       <td className="px-6 py-5">
                          <StatusBadge status={tx.status} />
                       </td>
                       <td className="px-6 py-5">
                          <span className="text-[11px] text-surface-500 font-mono font-medium">{formatDate(tx.createdAt)}</span>
                       </td>
                       <td className="px-6 py-5 text-right">
                          <button className="text-surface-600 hover:text-white p-2 hover:bg-white/5 rounded-xl transition-all">
                             <MoreVertical className="w-4.5 h-4.5" />
                          </button>
                       </td>
                    </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>

      <SlideOver
        isOpen={!!selectedTx}
        onClose={() => {
          setSelectedTx(null)
          setSyncStatusMsg('')
        }}
        title="Transaction Details"
      >
        {selectedTx && (
          <div className="space-y-6">
            <div className="glass-card p-4 relative overflow-hidden">
               <div className="flex items-center justify-between mb-4 relative z-10">
                  <span className="text-sm text-surface-500 dark:text-surface-400">Total Amount</span>
                  <StatusBadge status={selectedTx.status} />
               </div>
               <p className="text-3xl font-bold text-white relative z-10">
                  {formatCurrency(selectedTx.amount_cents / 100, selectedTx.currency)}
               </p>
               
               {selectedTx.status !== 'completed' && (
                  <button 
                    onClick={handleSyncStatus}
                    disabled={isSyncing}
                    className="mt-6 w-full h-12 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl shadow-brand-600/20 relative z-10"
                  >
                     {isSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCcw className="w-4 h-4" />}
                     {isSyncing ? 'Updating...' : 'Check Status'}
                  </button>
               )}
               
               {syncStatusMsg && (
                  <p className="mt-2 text-xs text-center font-bold text-brand-400 animate-pulse relative z-10">
                     {syncStatusMsg}
                  </p>
               )}
            </div>

            <div className="space-y-4">
               <h3 className="text-sm font-bold text-surface-500 tracking-wider">Payment Details</h3>
               <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-4">
                  <div className="flex justify-between items-center">
                     <span className="text-xs text-surface-500 font-bold">Transaction ID</span>
                     <span className="text-xs font-mono text-brand-400 font-bold">{selectedTx.payment_id}</span>
                  </div>
                  <div className="flex justify-between items-center">
                     <span className="text-xs text-surface-500 font-bold">Organization</span>
                     <span className="text-xs text-white font-bold">{selectedTx.platform_id}</span>
                  </div>
                  <div className="flex justify-between items-center">
                     <span className="text-xs text-surface-500 font-bold">Product</span>
                     <span className="text-xs text-white font-bold">{selectedTx.product_id || selectedTx.metadata?.product_id || 'default'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                     <span className="text-xs text-surface-500 font-bold">Gateway</span>
                     <span className="text-xs text-white font-bold">{selectedTx.provider || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                     <span className="text-xs text-surface-500 font-bold">Credential mode</span>
                     <span className="text-xs text-white font-bold uppercase">{selectedTx.metadata?.credential_mode || 'live'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                     <span className="text-xs text-surface-500 font-bold">Date</span>
                     <span className="text-xs text-surface-400">{formatDate(selectedTx.createdAt)}</span>
                  </div>
               </div>
            </div>

            {mode === 'sandbox' && selectedTx?.metadata?.credential_mode === 'sandbox' ? (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-surface-500 tracking-wider">Sandbox Controls</h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => handleTestStateUpdate({ status: 'pending', note: 'Moved to pending in sandbox' })}
                    disabled={isMutatingTestTx}
                    className="h-11 rounded-2xl bg-white/5 border border-white/10 text-xs font-black text-white"
                  >
                    Pending
                  </button>
                  <button
                    onClick={() => handleTestStateUpdate({ status: 'completed', note: 'Marked paid in sandbox' })}
                    disabled={isMutatingTestTx}
                    className="h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/20 text-xs font-black text-emerald-300"
                  >
                    Completed
                  </button>
                  <button
                    onClick={() => handleTestStateUpdate({ status: 'failed', note: 'Marked failed in sandbox' })}
                    disabled={isMutatingTestTx}
                    className="h-11 rounded-2xl bg-red-500/15 border border-red-500/20 text-xs font-black text-red-300"
                  >
                    Failed
                  </button>
                  <button
                    onClick={() => handleTestStateUpdate({ mark_provider_settled: true, note: 'Provider settled in sandbox' })}
                    disabled={isMutatingTestTx}
                    className="h-11 rounded-2xl bg-brand-500/15 border border-brand-500/20 text-xs font-black text-brand-300"
                  >
                    Provider Settled
                  </button>
                  <button
                    onClick={() => handleTestStateUpdate({ mark_creator_withdrawable: true, note: 'Merchant settlement released in sandbox' })}
                    disabled={isMutatingTestTx}
                    className="h-11 rounded-2xl bg-amber-500/15 border border-amber-500/20 text-xs font-black text-amber-300"
                  >
                    Merchant Available
                  </button>
                  <button
                    onClick={() => handleTestStateUpdate({ release_reserve: true, note: 'Reserve released in sandbox' })}
                    disabled={isMutatingTestTx}
                    className="h-11 rounded-2xl bg-purple-500/15 border border-purple-500/20 text-xs font-black text-purple-300"
                  >
                    Release Reserve
                  </button>
                </div>
              </div>
            ) : null}

            <div className="space-y-4">
               <h3 className="text-sm font-bold text-surface-500 tracking-wider">Payment Data</h3>
               <pre className="bg-black/50 text-surface-400 p-4 rounded-2xl text-[11px] font-mono overflow-auto border border-white/5">
                 {JSON.stringify(selectedTx.metadata || {}, null, 2)}
               </pre>
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  )
}
