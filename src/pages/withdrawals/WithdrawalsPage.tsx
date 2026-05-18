import { useEffect, useState } from 'react'
import { DataTable } from '@/components/tables/DataTable'
import { SearchFilter } from '@/components/forms/SearchFilter'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { cn, formatCurrency, formatDate } from '../../lib/utils'
import { withdrawalsApi, userApi, balanceApi, otcApi, withdrawalLinksApi, paymentsApi } from '../../services/api'
import { normalizeWithdrawal, normalizePayment, type WithdrawalRecord } from '@/lib/liveData'
import { Wallet, Landmark, Loader2, Plus, AlertCircle, RefreshCcw, Link as LinkIcon, Copy, ExternalLink, Trash2 } from 'lucide-react'
import { LoadingButton } from '@/components/ui/LoadingButton'
import toast from 'react-hot-toast'

export function WithdrawalsPage() {
  const [activeTab, setActiveTab] = useState<'history' | 'links'>('history')
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>([])
  const [withdrawalLinks, setWithdrawalLinks] = useState<any[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('usdt_tron')
  const [settings, setSettings] = useState<any>(null)
  const [balance, setBalance] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [otcPending, setOtcPending] = useState<{ withdrawal_id: string; amount_cents: number; currency: string; meet_point?: string }[]>([])
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  useEffect(() => {
     fetchData()
  }, [filters])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [wRes, sRes, bRes, otcRes, lRes, pRes] = await Promise.all([
        withdrawalsApi.getMine(filters).catch(() => ({ data: [] })),
        userApi.getSettings().catch(() => ({ data: {} })),
        balanceApi.getMe().catch(() => ({ data: null })),
        otcApi.pendingConfirmation().catch(() => ({ data: [] })),
        withdrawalLinksApi.getMe().catch(() => ({ data: [] })),
        paymentsApi.getAll().catch(() => ({ data: [] })),
      ])
      
      const payments = Array.isArray(pRes.data) ? pRes.data.map(normalizePayment) : []
      const completed = payments.filter((p: any) => p.status === 'completed' || p.status === 'COMPLETED')
      
      console.log('[Withdrawals] Loaded payments:', payments.length, 'Completed:', completed.length)
      
      let balanceData = bRes.data
      
      // ABSOLUTE PARITY WITH DASHBOARD LOGIC
      if (!balanceData || (!balanceData.total_balance_cents && !balanceData.withdrawable_balance_cents)) {
        console.log('[Withdrawals] Using fallback balance calculation')
        const totalEarnings = completed.reduce((sum: number, p: any) => {
           const val = p.totalReceivedCents ?? p.amount_cents
           return sum + val
        }, 0)
        
        balanceData = {
          total_balance_cents: totalEarnings,
          withdrawable_balance_cents: Math.round(totalEarnings * 0.9),
          rolling_reserve_cents: Math.round(totalEarnings * 0.1),
          currency: 'USD'
        }
      }

      setWithdrawals(Array.isArray(wRes.data) ? wRes.data.map(normalizeWithdrawal) : [])
      setSettings(sRes.data)
      setBalance(balanceData)
      setOtcPending(Array.isArray(otcRes.data) ? otcRes.data : [])
      setWithdrawalLinks(Array.isArray(lRes.data) ? lRes.data : [])
    } catch (err) {
      console.error('[Withdrawals] Fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      // Mock data for now, ideally this would come from a better form
      const data = {
        title: (e.target as any).title.value,
        amount_cents: Math.round(Number((e.target as any).amount.value) * 100),
        currency: 'USD',
        custom_fields: [
          { key: 'customer_name', label: 'Customer Name', type: 'text', required: true },
          { key: 'location', label: 'Location/Store', type: 'text', required: false },
        ]
      }
      const res = await withdrawalLinksApi.create(data)
      toast.success('Withdrawal link created!')
      setIsLinkModalOpen(false)
      fetchData()
      
      // Open the new link in a new tab
      const newPath = `/withdraw/${res.data.slug}`
      window.open(newPath, '_blank')
    } catch (err: any) {
      toast.error(err.message || 'Failed to create link')
    } finally {
      setIsSubmitting(false)
    }
  }

  const confirmOtcReceipt = async (withdrawalId: string) => {
    try {
      setConfirmingId(withdrawalId)
      await otcApi.confirm(withdrawalId)
      toast.success('Cash receipt confirmed')
      setOtcPending((p) => p.filter((x) => x.withdrawal_id !== withdrawalId))
      fetchData()
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Confirm failed')
    } finally {
      setConfirmingId(null)
    }
  }

  const confirmPayoutReceipt = async (withdrawalId: string) => {
    try {
      setConfirmingId(withdrawalId)
      await withdrawalsApi.confirmReceipt(withdrawalId)
      toast.success('Payout acknowledgement recorded')
      fetchData()
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Acknowledgement failed')
    } finally {
      setConfirmingId(null)
    }
  }

  const handleRequestWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || isNaN(Number(amount))) return
    
    setIsSubmitting(true)
    try {
      const cents = Math.round(Number(amount) * 100)
      
      // PRE-SUBMIT VALIDATION
      if (balance && cents > balance.withdrawable_balance_cents) {
        toast.error('Insufficient withdrawable balance.')
        return
      }

      await withdrawalsApi.createMine({
        amount_cents: cents,
        currency: 'USD',
        method,
        wallet_address: method === 'usdt_tron' ? settings?.walletAddress : undefined,
      })
      toast.success('Withdrawal request submitted! Funds have been moved to processing.')
      setIsModalOpen(false)
      setAmount('')
      fetchData()
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit request')
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = [
    {
      key: 'withdrawal_id',
      label: 'Withdrawal ID',
      render: (item: WithdrawalRecord) => (
        <span className="font-mono text-xs text-brand-600 dark:text-brand-400">{item.withdrawal_id}</span>
      ),
    },
    {
      key: 'creator_id',
      label: 'Creator',
      render: (item: WithdrawalRecord) => (
        <span className="font-medium text-surface-900 dark:text-white">{item.creator_id}</span>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (item: WithdrawalRecord) => (
        <span className="font-semibold text-surface-900 dark:text-white">{formatCurrency(item.amount, item.currency)}</span>
      ),
    },
    {
      key: 'method',
      label: 'Method',
      render: (item: WithdrawalRecord) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize bg-surface-100 dark:bg-white/5 text-surface-700 dark:text-surface-300">
          {item.method.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item: WithdrawalRecord) => <StatusBadge status={item.status} />,
    },
    {
      key: 'subagent_id',
      label: 'Agent Assigned',
      render: (item: WithdrawalRecord) => (
        <div className="flex items-center gap-2">
           <div className={cn("w-2 h-2 rounded-full", item.subagent_id ? "bg-emerald-500" : "bg-surface-500")} />
           <span className={cn("text-xs font-bold", item.subagent_id ? "text-brand-400" : "text-surface-500")}>
             {item.subagent_id ? `Assigned (${item.subagent_id.split('-')[0]})` : 'Unassigned'}
           </span>
        </div>
      ),
    },
    {
      key: 'requested_at',
      label: 'Requested',
      sortable: true,
      render: (item: WithdrawalRecord) => (
        <span className="text-xs text-surface-500 dark:text-surface-400">{formatDate(item.requested_at)}</span>
      ),
    },
    {
      key: 'processed_at',
      label: 'Processed',
      render: (item: WithdrawalRecord) => (
        <span className="text-xs text-surface-500 dark:text-surface-400">
          {item.processed_at ? formatDate(item.processed_at) : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (item: WithdrawalRecord) => {
        const metadata = (item as any).metadata || {}
        if (String(item.status).toLowerCase() !== 'completed') {
          return <span className="text-xs text-surface-500">—</span>
        }
        if (metadata.merchant_confirmed_at) {
          return <span className="text-xs font-bold text-emerald-400">Acknowledged</span>
        }
        return (
          <button
            onClick={() => confirmPayoutReceipt(item.withdrawal_id)}
            disabled={confirmingId === item.withdrawal_id}
            className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-black uppercase tracking-widest"
          >
            Confirm Received
          </button>
        )
      },
    },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* BALANCE SUMMARY SECTION */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="glass-card p-6 border-l-4 border-brand-500 bg-brand-500/[0.02] group hover:bg-brand-500/[0.04] transition-all">
           <p className="text-[10px] font-black text-brand-500 uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
             <RefreshCcw className={cn("w-3 h-3", loading && "animate-spin")} />
             Total Earnings
           </p>
           {loading ? (
             <div className="h-8 w-32 skeleton rounded-lg mt-1" />
           ) : (
             <div className="flex items-end gap-2 group-hover:scale-105 transition-all origin-left">
               <h3 className="text-2xl font-black text-white leading-none tracking-tighter">
                 {balance ? formatCurrency(balance.total_balance_cents / 100, balance.currency) : '$0.00'}
               </h3>
               <span className="text-[10px] font-bold text-surface-500 mb-1">USD</span>
             </div>
           )}
        </div>
        
        <div className="glass-card p-6 border-l-4 border-emerald-500 bg-emerald-500/[0.02] group hover:bg-emerald-500/[0.04] transition-all">
           <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em] mb-2">Withdrawable</p>
           {loading ? (
             <div className="h-8 w-32 skeleton rounded-lg mt-1" />
           ) : (
             <div className="flex items-end gap-2 group-hover:scale-105 transition-all origin-left">
               <h3 className="text-2xl font-black text-white leading-none tracking-tighter">
                  {balance ? formatCurrency(balance.withdrawable_balance_cents / 100, balance.currency) : '$0.00'}
               </h3>
               <span className="text-[10px] font-bold text-surface-500 mb-1">USD</span>
             </div>
           )}
        </div>

        <div className="glass-card p-6 border-l-4 border-amber-500 bg-white/5 group hover:bg-white/[0.08] transition-all">
           <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em] mb-2">Rolling Reserve</p>
           {loading ? (
             <div className="h-8 w-32 skeleton rounded-lg mt-1" />
           ) : (
             <div className="flex items-end gap-2 group-hover:scale-105 transition-all origin-left">
               <h3 className="text-2xl font-black text-white leading-none tracking-tighter text-amber-500">
                  {balance ? formatCurrency(balance.rolling_reserve_cents / 100, balance.currency) : '$0.00'}
               </h3>
               <span className="text-[10px] font-bold text-surface-500 mb-1">SETTLED P30</span>
             </div>
           )}
        </div>
      </div>

      {otcPending.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 space-y-4 shadow-lg shadow-amber-500/10 animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-amber-500/20 rounded-lg">
                <AlertCircle className="w-5 h-5 text-amber-500" />
             </div>
             <div>
                <p className="text-sm font-bold text-amber-200 uppercase tracking-tighter">OTC Payment Confirmation Required</p>
                <p className="text-[10px] text-surface-400 font-medium">
                  Your agent marked these payouts as delivered. Confirm to finalize and release funds.
                </p>
             </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {otcPending.map((p) => (
              <div
                key={p.withdrawal_id}
                className="flex flex-col gap-4 rounded-xl bg-black/40 p-4 border border-white/5"
              >
                <div className="flex justify-between items-start">
                   <span className="font-mono text-[10px] text-surface-500">{p.withdrawal_id.slice(0, 14)}…</span>
                   <span className="text-sm font-black text-white">
                     {formatCurrency(p.amount_cents / 100, p.currency)}
                   </span>
                </div>
                <LoadingButton
                  loading={confirmingId === p.withdrawal_id}
                  loadingText="Confirming..."
                  onClick={() => confirmOtcReceipt(p.withdrawal_id)}
                  className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-black text-[10px] font-black uppercase tracking-widest transition-all"
                >
                  Confirm Cash Receipt
                </LoadingButton>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-white/5 rounded-2xl border border-white/5">
          <button
            onClick={() => setActiveTab('history')}
            className={cn(
              "px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
              activeTab === 'history' ? "bg-brand-600 text-white shadow-lg shadow-brand-600/20" : "text-surface-500 hover:text-white"
            )}
          >
            Internal Withdrawals
          </button>
          <button
            onClick={() => setActiveTab('links')}
            className={cn(
              "px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
              activeTab === 'links' ? "bg-brand-600 text-white shadow-lg shadow-brand-600/20" : "text-surface-500 hover:text-white"
            )}
          >
            Customer Payout Links
          </button>
        </div>
        <div className="flex items-center gap-3">
          {activeTab === 'history' ? (
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-brand-500/20 transition-all active:scale-95 tracking-widest text-[11px]"
            >
              <Plus className="w-5 h-5" />
              New Internal Request
            </button>
          ) : (
            <button
              onClick={() => setIsLinkModalOpen(true)}
              className="flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-brand-500/20 transition-all active:scale-95 tracking-widest text-[11px]"
            >
              <LinkIcon className="w-4 h-4" />
              Create Payout Link
            </button>
          )}
        </div>
      </div>

      {activeTab === 'history' ? (
        <>
          <div className="hidden lg:block">
            <SearchFilter
              filters={[
                {
                  key: 'status',
                  label: 'All Statuses',
                  options: [
                    { value: 'requested', label: 'Requested' },
                    { value: 'approved', label: 'Approved' },
                    { value: 'processing', label: 'Processing' },
                    { value: 'completed', label: 'Completed' },
                    { value: 'rejected', label: 'Rejected' },
                  ],
                },
                {
                  key: 'method',
                  label: 'All Methods',
                  options: [
                    { value: 'bank', label: 'Bank' },
                    { value: 'otc', label: 'OTC' },
                    { value: 'usdt_tron', label: 'USDT Tron' },
                  ],
                },
              ]}
              values={filters}
              onChange={(key, value) => setFilters((prev) => ({ ...prev, [key]: value }))}
            />
          </div>

          <DataTable
            columns={columns as any}
            data={withdrawals as any}
            searchKey="creator_id"
            searchPlaceholder="Search by ID or creator..."
            pageSize={10}
          />
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
           {withdrawalLinks.length === 0 ? (
             <div className="col-span-full py-20 flex flex-col items-center justify-center glass-card border-dashed">
                <div className="p-4 bg-brand-500/10 rounded-full mb-4">
                  <LinkIcon className="w-8 h-8 text-brand-500" />
                </div>
                <h3 className="text-lg font-bold text-white">No Payout Links Yet</h3>
                <p className="text-sm text-surface-500 mt-2">Generate a link for your customers to request withdrawals.</p>
                <button 
                  onClick={() => setIsLinkModalOpen(true)}
                  className="mt-6 px-6 py-3 bg-brand-600 rounded-xl text-xs font-bold uppercase tracking-widest text-white shadow-lg shadow-brand-500/20"
                >
                  Create Your First Link
                </button>
             </div>
           ) : withdrawalLinks.map((link) => (
             <div key={link._id} className="glass-card p-6 border border-white/5 hover:border-brand-500/30 transition-all group relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg transition-all">
                      <Trash2 className="w-4 h-4" />
                   </button>
                </div>

                <div className="flex items-center gap-4 mb-6">
                   <div className="w-12 h-12 rounded-2xl bg-brand-500/10 flex items-center justify-center border border-brand-500/20">
                      <ExternalLink className="w-6 h-6 text-brand-500" />
                   </div>
                   <div>
                      <h3 className="font-bold text-white">{link.title}</h3>
                      <p className="text-[10px] font-black text-brand-500 uppercase tracking-widest mt-0.5">
                         {link.amount_cents > 0 ? `${formatCurrency(link.amount_cents/100, link.currency)}` : 'Flexible Amount'}
                      </p>
                   </div>
                </div>

                <div className="space-y-4">
                   <div className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/5">
                      <span className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Public Link</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-brand-400">…/{link.slug}</span>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(`${window.location.origin}/withdraw/${link.slug}`)
                            toast.success('Link copied!')
                          }}
                          className="p-1.5 hover:bg-white/10 rounded-lg text-surface-400 hover:text-white transition-all"
                        >
                           <Copy className="w-3 h-3" />
                        </button>
                      </div>
                   </div>

                   <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest px-1">
                      <span className="text-surface-500">Custom Fields</span>
                      <span className="text-brand-400">{link.custom_fields?.length || 0} Fields</span>
                   </div>
                </div>
             </div>
           ))}
        </div>
      )}

      {/* Request Withdrawal Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-surface-950/60 backdrop-blur-md" onClick={() => !isSubmitting && setIsModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white dark:bg-[#0d102a] rounded-3xl shadow-3xl p-8 border border-white/5 animate-in zoom-in-95 duration-300">
             <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                   <Wallet className="w-5 h-5 text-brand-500" />
                   Request Withdrawal
                </h2>
             </div>

             <form onSubmit={handleRequestWithdrawal} className="space-y-6">
                <div className="p-4 rounded-2xl bg-brand-500/5 border border-brand-500/10 mb-6">
                   <div className="flex items-center gap-3">
                      <div className="p-2 bg-brand-500/10 rounded-lg">
                         <AlertCircle className="w-4 h-4 text-brand-500" />
                      </div>
                       <div>
                          <p className="text-[10px] font-black text-brand-500 tracking-wider">Withdrawable Balance</p>
                          <p className="text-lg font-bold text-white">
                             {balance ? formatCurrency(balance.withdrawable_balance_cents / 100, balance.currency) : '...'}
                          </p>
                       </div>
                   </div>
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-black text-surface-500 tracking-widest ml-1">Amount (USD)</label>
                   <input 
                     type="text" 
                     required
                     placeholder="0.00"
                     value={amount}
                     onChange={(e) => setAmount(e.target.value)}
                     className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-500/50 text-white font-medium"
                   />
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-black text-surface-500 tracking-widest ml-1">Payout Method</label>
                    <div className="grid grid-cols-3 gap-2">
                       {['usdt_tron', 'bank', 'otc'].map((m) => (
                        <button 
                          key={m}
                          type="button"
                          onClick={() => setMethod(m)}
                          className={cn(
                            'p-4 rounded-xl border flex flex-col items-center gap-2 transition-all',
                            method === m ? 'bg-brand-500/10 border-brand-500 text-white' : 'bg-white/5 border-white/5 text-surface-400 hover:border-white/10'
                          )}
                        >
                          {m === 'usdt_tron' ? <Wallet size={20} /> : <Landmark size={20} />}
                          <span className="text-[10px] font-bold tracking-widest">{m.replace('_', ' ')}</span>
                        </button>
                      ))}
                   </div>
                </div>

                {method === 'usdt_tron' && (
                  <div className="p-3 bg-surface-900 rounded-xl border border-white/5">
                    <p className="text-[10px] font-bold text-surface-500 uppercase">Payout Destination</p>
                    <p className="text-xs font-mono text-brand-400 mt-1 truncate">{settings?.walletAddress || 'No USDT wallet configured'}</p>
                  </div>
                )}

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-4 border border-surface-200 dark:border-white/10 rounded-2xl font-bold text-[10px] tracking-widest text-surface-500 hover:bg-surface-50 dark:hover:bg-white/5 transition-all text-center uppercase"
                  >
                    Cancel
                  </button>
                  <LoadingButton 
                    type="submit"
                    loading={isSubmitting}
                    loadingText="Processing..."
                    disabled={method === 'usdt_tron' && !settings?.walletAddress}
                    className="flex-1 py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold text-[10px] tracking-widest shadow-lg shadow-brand-500/20 active:scale-95 transition-all uppercase"
                  >
                    Submit Request
                  </LoadingButton>
                </div>
             </form>
          </div>
        </div>
      )}
      {/* Create Withdrawal Link Modal */}
      {isLinkModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-surface-950/60 backdrop-blur-md" onClick={() => !isSubmitting && setIsLinkModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white dark:bg-[#0d102a] rounded-3xl shadow-3xl p-8 border border-white/5 animate-in zoom-in-95 duration-300 text-left">
             <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                   <LinkIcon className="w-5 h-5 text-brand-500" />
                   Create Payout Link
                </h2>
             </div>

             <form onSubmit={handleCreateLink} className="space-y-6">
                <div className="space-y-2">
                   <label className="text-[10px] font-black text-surface-500 tracking-widest ml-1 uppercase">Link Title</label>
                   <input 
                     name="title"
                     type="text" 
                     required
                     placeholder="e.g. Creator Weekly Payout"
                     className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-500/50 text-white font-medium"
                   />
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-black text-surface-500 tracking-widest ml-1 uppercase">Fixed Amount (Optional)</label>
                   <input 
                     name="amount"
                     type="text" 
                     placeholder="0.00 (Leave 0 for customer to choose)"
                     className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-500/50 text-white font-medium"
                   />
                </div>

                <div className="p-4 rounded-2xl bg-brand-500/5 border border-brand-500/10 mb-6">
                   <p className="text-[10px] font-black text-brand-500 uppercase tracking-widest mb-3">Custom Fields (Auto-included)</p>
                   <div className="space-y-2">
                      <div className="flex items-center justify-between p-2 bg-black/20 rounded-lg">
                         <span className="text-xs text-white">Full Name</span>
                         <span className="text-[8px] font-black bg-brand-500/20 text-brand-400 px-2 py-1 rounded uppercase">Required</span>
                      </div>
                      <div className="flex items-center justify-between p-2 bg-black/20 rounded-lg">
                         <span className="text-xs text-white">Store Location</span>
                         <span className="text-[8px] font-black bg-white/10 text-surface-500 px-2 py-1 rounded uppercase">Optional</span>
                      </div>
                   </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setIsLinkModalOpen(false)}
                    className="flex-1 py-4 border border-surface-200 dark:border-white/10 rounded-2xl font-bold text-[10px] tracking-widest text-surface-500 hover:bg-surface-50 dark:hover:bg-white/5 transition-all text-center uppercase"
                  >
                    Cancel
                  </button>
                  <LoadingButton 
                    type="submit"
                    loading={isSubmitting}
                    loadingText="Generating..."
                    className="flex-1 py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold text-[10px] tracking-widest shadow-lg shadow-brand-500/20 active:scale-95 transition-all uppercase"
                  >
                    Generate Link
                  </LoadingButton>
                </div>
             </form>
          </div>
        </div>
      )}
    </div>
  )
}
