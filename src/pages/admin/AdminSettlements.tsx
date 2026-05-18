import React, { useEffect, useState } from 'react'
import { Clock, History, AlertTriangle, CheckCircle, Info, Loader2 } from 'lucide-react'
import { adminApi } from '@/services/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

export function AdminSettlements() {
  const [settlements, setSettlements] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<'live' | 'sandbox'>('live')
  const [mutatingId, setMutatingId] = useState<string | null>(null)
  const [selected, setSelected] = useState<any | null>(null)

  useEffect(() => {
    fetchSettlements()
  }, [mode])

  const fetchSettlements = async () => {
    try {
      setLoading(true)
      const res = await adminApi.listSettlements({ credential_mode: mode })
      setSettlements(res.data)
    } catch (err) {
      toast.error('Failed to load settlements')
    } finally {
      setLoading(false)
    }
  }

  const applySandboxMutation = async (
    paymentId: string,
    payload: {
      status?: 'created' | 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'reversed'
      provider_settlement_status?: 'PENDING' | 'UNDER_PROCESSING' | 'SETTLED' | 'DELAYED' | 'FAILED'
      creator_settlement_status?: 'awaiting_settlement' | 'pre_settled' | 'settled' | 'debt'
      mark_provider_settled?: boolean
      mark_creator_withdrawable?: boolean
      release_reserve?: boolean
      note?: string
    },
  ) => {
    try {
      setMutatingId(paymentId)
      await adminApi.updateTestPaymentState(paymentId, payload)
      toast.success('Sandbox settlement updated')
      fetchSettlements()
    } catch {
      toast.error('Sandbox settlement update failed')
    } finally {
      setMutatingId(null)
    }
  }

  const refreshAfterMutation = async (message: string) => {
    toast.success(message)
    await fetchSettlements()
  }

  const markDelayed = async (paymentId: string) => {
    const reason = window.prompt('Internal delay reason. Merchants will only see a neutral delayed status.')
    if (reason === null) return
    try {
      setMutatingId(paymentId)
      await adminApi.markProviderSettlementDelayed(paymentId, { reason, note: reason })
      await refreshAfterMutation('Provider settlement marked delayed')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not mark settlement delayed')
    } finally {
      setMutatingId(null)
    }
  }

  const markProviderReceived = async (paymentId: string) => {
    const reference = window.prompt('Provider settlement reference or batch ID')
    if (reference === null) return
    const proof = window.prompt('Proof/reference URL (optional, but recommended)')
    try {
      setMutatingId(paymentId)
      await adminApi.markProviderSettlementReceived(paymentId, {
        reference,
        proof_urls: proof ? [proof] : [],
        note: 'Provider settlement received by admin',
      })
      await refreshAfterMutation('Provider settlement received')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not mark provider received')
    } finally {
      setMutatingId(null)
    }
  }

  const releaseMerchant = async (paymentId: string, releaseReserve = false) => {
    const proof = window.prompt(
      releaseReserve
        ? 'Reserve release note/proof URL (optional)'
        : 'Merchant release proof/reference URL (optional)',
    )
    try {
      setMutatingId(paymentId)
      await adminApi.releaseMerchantSettlement(paymentId, {
        proof_urls: proof ? [proof] : [],
        note: releaseReserve ? 'Reserve released by admin' : 'Merchant settlement released by admin',
        release_reserve: releaseReserve,
      })
      await refreshAfterMutation(releaseReserve ? 'Reserve released' : 'Merchant funds released')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not release merchant settlement')
    } finally {
      setMutatingId(null)
    }
  }

  const metrics = {
     pending: settlements.filter(s => s.status === 'pending' || s.status === 'under_processing').reduce((acc, s) => acc + s.amount_cents, 0) / 100,
     delayed: settlements.filter(s => s.status === 'delayed').reduce((acc, s) => acc + s.amount_cents, 0) / 100,
     settledToday: settlements.filter(s => s.status === 'settled' && s.actual && formatDate(s.actual).includes(new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short' }))).reduce((acc, s) => acc + s.amount_cents, 0) / 100,
     delayedCount: settlements.filter(s => s.status === 'delayed').length
  }

  if (loading) {
     return (
        <div className="flex items-center justify-center h-96">
           <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
        </div>
     )
  }

  return (
    <div className="space-y-8 animate-fade-in text-white">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-black tracking-tight">Settlements</h1>
        <p className="text-sm text-surface-400">Monitor all incoming payments and distribution status across providers.</p>
      </div>

      <div className="flex items-center gap-2">
        {(['live', 'sandbox'] as const).map((value) => (
          <button
            key={value}
            onClick={() => setMode(value)}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-black tracking-widest border transition-all',
              mode === value
                ? 'bg-brand-500/15 border-brand-500/30 text-brand-300'
                : 'bg-white/5 border-white/10 text-surface-500 hover:text-white',
            )}
          >
            {value === 'live' ? 'LIVE MODE' : 'TEST MODE'}
          </button>
        ))}
      </div>

      {/* Overview Tracker */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
         <div className="glass-card p-6 relative overflow-hidden group hover:border-brand-500/40 transition-all duration-300">
            <div className="flex items-center gap-2 mb-4">
               <div className="p-2 bg-brand-500/10 rounded-lg text-brand-400">
                  <History className="w-4 h-4" />
               </div>
               <span className="text-xs font-bold text-surface-500">Pending Settlement</span>
            </div>
            <div className="flex items-baseline gap-2">
               <span className="text-xl font-bold tracking-tight">{formatCurrency(metrics.pending)}</span>
            </div>
         </div>
         <div className="glass-card p-6 relative overflow-hidden group hover:border-amber-500/40 transition-all duration-300">
            <div className="flex items-center gap-2 mb-4">
               <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
                  <AlertTriangle className="w-4 h-4" />
               </div>
               <span className="text-xs font-bold text-surface-500">Delayed / Blocked</span>
            </div>
            <div className="flex items-baseline gap-2 text-amber-500">
               <span className="text-xl font-bold tracking-tight">{formatCurrency(metrics.delayed)}</span>
               <span className="text-[10px] font-bold ml-1">({metrics.delayedCount} items)</span>
            </div>
         </div>
         <div className="glass-card p-6 relative overflow-hidden group hover:border-emerald-500/40 transition-all duration-300">
            <div className="flex items-center gap-2 mb-4">
               <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500">
                  <CheckCircle className="w-4 h-4" />
               </div>
               <span className="text-xs font-bold text-surface-500">Settled (Last 24h)</span>
            </div>
            <div className="flex items-baseline gap-2 text-emerald-500">
               <span className="text-xl font-bold tracking-tight">{formatCurrency(metrics.settledToday)}</span>
               <span className="text-[10px] font-bold ml-1 opacity-70">Real-time</span>
            </div>
         </div>
      </div>

      {/* Main Table */}
      <div className="glass-card p-6">
         <h3 className="text-lg font-bold mb-6">Provider Settlement Log</h3>
         <div className="overflow-x-auto">
            <table className="w-full text-left">
               <thead>
                  <tr className="border-b border-white/5">
                     <th className="px-6 py-4 text-[11px] font-bold text-surface-500">Settlement ID</th>
                     <th className="px-6 py-4 text-[11px] font-bold text-surface-500">Provider</th>
                     <th className="px-6 py-4 text-[11px] font-bold text-surface-500">Amount</th>
                     <th className="px-6 py-4 text-[11px] font-bold text-surface-500">Status</th>
                     <th className="px-6 py-4 text-[11px] font-bold text-surface-500">Expected</th>
                     <th className="px-6 py-4 text-[11px] font-bold text-surface-500">Actual</th>
                     <th className="px-6 py-4 text-[11px] font-bold text-surface-500">Merchant</th>
                     <th className="px-6 py-4 text-[11px] font-bold text-surface-500">Ledger</th>
                     <th className="px-6 py-4 text-[11px] font-bold text-surface-500">{mode === 'sandbox' ? 'Test Controls' : 'Actions'}</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-white/5">
                  {settlements.length === 0 ? (
                    <tr>
                       <td colSpan={9} className="px-6 py-12 text-center text-surface-500 text-sm">No settlement records found.</td>
                    </tr>
                  ) : settlements.map((s) => (
                    <tr key={s.id} className="hover:bg-white/[0.01] transition-colors">
                       <td className="px-6 py-4">
                         <button onClick={() => setSelected(s)} className="text-[10px] font-mono font-bold text-brand-400 hover:text-brand-200">
                           {s.id.split('-')[0]}...
                         </button>
                       </td>
                       <td className="px-6 py-4 text-xs font-bold">{s.provider}</td>
                       <td className="px-6 py-4 text-xs font-bold text-white">{formatCurrency(s.amount_cents / 100, s.currency)}</td>
                       <td className="px-6 py-4">
                          <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-lg border', 
                            s.status === 'settled' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/10' :
                            s.status === 'delayed' ? 'bg-red-500/10 text-red-400 border-red-500/10' :
                            'bg-surface-800 text-surface-400 border-white/5'
                          )}>
                             {s.status.replace('_', ' ')}
                          </span>
                       </td>
                       <td className="px-6 py-4 text-[11px] text-surface-400 font-medium font-mono">
                          {s.expected ? formatDate(s.expected) : '—'}
                       </td>
                       <td className="px-6 py-4 text-[11px] text-surface-500 font-mono">
                          {s.actual ? formatDate(s.actual) : '—'}
                       </td>
                       <td className="px-6 py-4 text-[11px] text-surface-300 font-semibold">
                          {s.client_status || String(s.merchant_settlement_status || 'awaiting_settlement').replace(/_/g, ' ')}
                       </td>
                       <td className="px-6 py-4">
                         <span className={cn(
                           'text-[10px] font-bold px-2 py-0.5 rounded-lg border',
                           s.ledger_audit?.status === 'balanced'
                             ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                             : 'bg-amber-500/10 text-amber-300 border-amber-500/20',
                         )}>
                           {s.ledger_audit?.status || 'unchecked'}
                         </span>
                       </td>
                       <td className="px-6 py-4">
                         {mode === 'sandbox' ? (
                           <div className="flex flex-wrap gap-2">
                             <button
                               onClick={() => applySandboxMutation(s.id, { status: 'completed', note: 'Marked paid in sandbox' })}
                               disabled={mutatingId === s.id}
                               className="px-2 py-1 rounded-lg text-[10px] font-black bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                             >
                               Paid
                             </button>
                             <button
                               onClick={() => applySandboxMutation(s.id, { mark_provider_settled: true, note: 'Provider settled in sandbox' })}
                               disabled={mutatingId === s.id}
                               className="px-2 py-1 rounded-lg text-[10px] font-black bg-brand-500/10 text-brand-300 border border-brand-500/20"
                             >
                               Provider Settled
                             </button>
                             <button
                               onClick={() => applySandboxMutation(s.id, { mark_creator_withdrawable: true, note: 'Merchant funds released in sandbox' })}
                               disabled={mutatingId === s.id}
                               className="px-2 py-1 rounded-lg text-[10px] font-black bg-amber-500/10 text-amber-300 border border-amber-500/20"
                             >
                               Merchant Available
                             </button>
                             <button
                               onClick={() => applySandboxMutation(s.id, { release_reserve: true, note: 'Reserve released in sandbox' })}
                               disabled={mutatingId === s.id}
                               className="px-2 py-1 rounded-lg text-[10px] font-black bg-purple-500/10 text-purple-300 border border-purple-500/20"
                             >
                               Release Reserve
                             </button>
                           </div>
                         ) : (
                           <div className="flex flex-wrap gap-2">
                             <button
                               onClick={() => markDelayed(s.id)}
                               disabled={mutatingId === s.id}
                               className="px-2 py-1 rounded-lg text-[10px] font-black bg-red-500/10 text-red-300 border border-red-500/20"
                             >
                               Delay
                             </button>
                             <button
                               onClick={() => markProviderReceived(s.id)}
                               disabled={mutatingId === s.id}
                               className="px-2 py-1 rounded-lg text-[10px] font-black bg-brand-500/10 text-brand-300 border border-brand-500/20"
                             >
                               Provider Received
                             </button>
                             <button
                               onClick={() => releaseMerchant(s.id)}
                               disabled={mutatingId === s.id}
                               className="px-2 py-1 rounded-lg text-[10px] font-black bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                             >
                               Release
                             </button>
                             {s.reserve_amount_cents > 0 ? (
                               <button
                                 onClick={() => releaseMerchant(s.id, true)}
                                 disabled={mutatingId === s.id}
                                 className="px-2 py-1 rounded-lg text-[10px] font-black bg-purple-500/10 text-purple-300 border border-purple-500/20"
                               >
                                 Reserve
                               </button>
                             ) : null}
                           </div>
                         )}
                       </td>
                    </tr>
                  ))}
               </tbody>
            </table>
         </div>
         <div className="mt-8 p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10 flex items-start gap-3">
            <Info className="w-5 h-5 text-indigo-400 shrink-0" />
            <div className="flex-1">
               <p className="text-[11px] font-bold text-indigo-300">Automatic Payout Protocol</p>
               <p className="text-xs text-surface-400 mt-1 font-medium">All settled funds are automatically moved to the withdrawable bucket for merchants unless specific risk flags are present.</p>
            </div>
         </div>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end" onClick={() => setSelected(null)}>
          <div className="w-full max-w-xl h-full bg-[#11111d] border-l border-white/10 p-6 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black tracking-[0.3em] text-brand-300">SETTLEMENT DETAIL</p>
                <h2 className="text-lg font-black mt-2">{selected.id}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="text-xs font-bold text-surface-400 hover:text-white">Close</button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] font-bold text-surface-500">Merchant Status</p>
                <p className="text-sm font-black mt-1">{selected.client_status || 'Processing'}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] font-bold text-surface-500">Internal Provider</p>
                <p className="text-sm font-black mt-1">{selected.provider}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] font-bold text-surface-500">Amount</p>
                <p className="text-sm font-black mt-1">{formatCurrency(selected.amount_cents / 100, selected.currency)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] font-bold text-surface-500">Ledger Audit</p>
                <p className="text-sm font-black mt-1">{selected.ledger_audit?.status || 'unchecked'}</p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <h3 className="text-sm font-black">Lifecycle Timeline</h3>
              {[
                ['Payment completed', selected.actual || selected.expected],
                ['Expected provider settlement', selected.expected],
                ['Merchant availability', selected.merchant_withdrawable_on],
              ].map(([label, date]) => (
                <div key={label} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <p className="text-xs font-bold text-white">{label}</p>
                  <p className="text-[11px] text-surface-400 mt-1">{date ? formatDate(date) : 'Not recorded yet'}</p>
                </div>
              ))}
              {(selected.settlement_actions || []).map((action: any) => (
                <div key={action.id || `${action.type}-${action.at}`} className="rounded-xl border border-brand-500/10 bg-brand-500/[0.04] p-3">
                  <p className="text-xs font-bold text-brand-200">{String(action.type || 'action').replace(/_/g, ' ')}</p>
                  <p className="text-[11px] text-surface-400 mt-1">{action.at ? formatDate(action.at) : 'Just now'}</p>
                  {action.note || action.internal_reason ? (
                    <p className="text-[11px] text-surface-300 mt-2">{action.note || action.internal_reason}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
