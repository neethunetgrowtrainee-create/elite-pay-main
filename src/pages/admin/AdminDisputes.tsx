import React, { useState, useEffect } from 'react'
import { 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Eye, 
  FileText, 
  Gavel, 
  ShieldAlert, 
  TrendingDown, 
  Search,
  ChevronRight,
  ChevronDown,
  Info,
  Loader2
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { disputesApi } from '@/services/api'

export function AdminDisputes() {
  const [disputes, setDisputes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDispute, setSelectedDispute] = useState<any>(null)
  const [filter, setFilter] = useState('ALL')
  const [adminNote, setAdminNote] = useState('')
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    fetchDisputes()
  }, [])

  const fetchDisputes = async () => {
    try {
      setLoading(true)
      const res = await disputesApi.getAll()
      setDisputes(res.data)
    } catch (err) {
      console.error('Failed to fetch disputes', err)
    } finally {
      setLoading(false)
    }
  }

  const handleReview = async () => {
    if (!selectedDispute || !adminNote) return
    try {
      setProcessing(true)
      await disputesApi.review(selectedDispute.dispute_id, adminNote)
      await fetchDisputes()
      const updated = disputes.find(d => d.dispute_id === selectedDispute.dispute_id)
      setSelectedDispute(updated)
    } catch (err) {
      console.error('Review failed', err)
    } finally {
      setProcessing(false)
    }
  }

  const handleResolve = async (resolution: 'RESOLVED' | 'REJECTED') => {
    if (!selectedDispute) return
    try {
      setProcessing(true)
      await disputesApi.resolve(selectedDispute.dispute_id, resolution, adminNote)
      await fetchDisputes()
      setSelectedDispute(null)
      setAdminNote('')
    } catch (err) {
      console.error('Resolution failed', err)
    } finally {
      setProcessing(false)
    }
  }

  const filteredDisputes = disputes.filter(d => filter === 'ALL' || d.status === filter)

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    )
  }

  return (
    <div className="space-y-10 animate-fade-in max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black tracking-tight text-white">Dispute Management</h1>
          <p className="text-sm text-surface-400 font-bold tracking-widest mt-1 ">Arbitration & Chargeback Console</p>
        </div>
        <div className="flex items-center gap-3">
          {disputes.filter(d => d.status === 'OPEN').length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 animate-pulse" />
              <span className="text-xs font-black tracking-widest">
                {disputes.filter(d => d.status === 'OPEN').length} Critical Disputes Awaiting Action
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 space-y-6">
           <div className="p-2 rounded-2xl bg-white/5 border border-white/5 flex items-center gap-2 mb-4 overflow-x-auto no-scrollbar pt-2 px-2">
              {['ALL', 'OPEN', 'UNDER_REVIEW', 'RESOLVED', 'REJECTED'].map((f) => (
                <button 
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn('px-6 py-2.5 rounded-xl text-[10px] font-black tracking-widest transition-all', 
                    filter === f ? 'bg-brand-500 text-white shadow-lg' : 'hover:bg-white/5 text-surface-400'
                  )}
                >
                  {f.replace(/_/g, ' ')}
                </button>
              ))}
           </div>

           <div className="space-y-4">
              {filteredDisputes.length === 0 ? (
                <div className="p-20 text-center rounded-3xl border border-dashed border-white/10">
                  <p className="text-surface-500 font-bold tracking-widest ">No disputes found</p>
                </div>
              ) : filteredDisputes.map((dispute) => (
                <div 
                  key={dispute.dispute_id} 
                  onClick={() => setSelectedDispute(dispute)}
                  className={cn('p-6 rounded-3xl border transition-all cursor-pointer relative group overflow-hidden', 
                    selectedDispute?.dispute_id === dispute.dispute_id ? 'bg-[#0d102a] border-brand-500/50 shadow-2xl' : 'bg-white/[0.02] border-white/5 hover:border-brand-500/30'
                  )}
                >
                   <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                      <div className="flex items-start gap-4">
                         <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center', 
                           dispute.status === 'OPEN' ? 'bg-red-500/10 text-red-500' : 
                           dispute.status === 'UNDER_REVIEW' ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'
                         )}>
                            <ShieldAlert className="w-6 h-6" />
                         </div>
                         <div>
                            <p className="text-xs font-black text-brand-400 tracking-widest">{dispute.dispute_id}</p>
                            <h3 className="text-lg font-bold text-white">{dispute.platform_id}</h3>
                            <p className="text-xs text-surface-400 font-bold mt-1 ">{dispute.reason}</p>
                         </div>
                      </div>

                      <div className="flex flex-col items-end gap-3 text-right">
                         <div className="flex flex-col items-end">
                            <span className="text-[10px] font-black text-surface-500 tracking-widest leading-none mb-1">Disputed Amount</span>
                            <span className="text-2xl font-black tabular-nums text-white">{formatCurrency(dispute.amount_cents)}</span>
                         </div>
                         <div className="flex items-center gap-3">
                            <span className="text-xs text-surface-500 font-semibold ">{new Date(dispute.created_at || Date.now()).toLocaleDateString()}</span>
                            <ChevronRight className={cn('w-5 h-5 transition-transform duration-300', selectedDispute?.dispute_id === dispute.dispute_id ? 'rotate-90 text-brand-500' : 'text-surface-700')} />
                         </div>
                      </div>
                   </div>
                </div>
              ))}
           </div>
        </div>

        <div className="lg:col-span-1">
           {selectedDispute ? (
              <div className="p-8 rounded-[2.5rem] bg-[#0d102a] border border-white/10 shadow-3xl lg:sticky top-8 animate-in slide-in-from-right-4 duration-500 overflow-y-auto max-h-[calc(100vh-100px)] custom-scrollbar">
                 <h2 className="text-xl font-black mb-8 flex items-center gap-3 text-white">
                    <Gavel className="w-6 h-6 text-brand-400" />
                    Review Case
                 </h2>

                 <div className="space-y-8">
                    <div className="p-5 rounded-2xl bg-white/5 border border-white/5 space-y-3">
                       <p className="text-[10px] font-black text-indigo-400 tracking-widest">Transaction Metadata</p>
                       <div className="flex items-center justify-between text-xs">
                          <span className="text-surface-500 font-black">Tx ID</span>
                          <span className="font-mono text-brand-400">{selectedDispute.transaction_id}</span>
                       </div>
                       <div className="flex items-center justify-between text-xs">
                          <span className="text-surface-500 font-black">Status</span>
                          <span className="font-bold text-white">{selectedDispute.status}</span>
                       </div>
                    </div>

                    <div className="space-y-4">
                       <p className="text-[10px] font-black text-indigo-400 tracking-widest">Client Evidence</p>
                       {selectedDispute.evidence_urls && selectedDispute.evidence_urls.length > 0 ? (
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {selectedDispute.evidence_urls.map((url: string, i: number) => (
                               <div key={i} className="aspect-square rounded-xl bg-white/5 border border-white/10 overflow-hidden group relative cursor-zoom-in">
                                  <img
                                    src={url}
                                    alt="Proof"
                                    className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none'
                                    }}
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all bg-black/40">
                                     <Eye className="w-6 h-6 text-white" />
                                  </div>
                               </div>
                            ))}
                         </div>
                       ) : (
                         <div className="p-6 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center">
                            <Info className="w-6 h-6 text-surface-700 mx-auto mb-2" />
                            <p className="text-[10px] text-surface-500 font-bold tracking-widest">No Evidence Uploaded Yet</p>
                         </div>
                       )}
                    </div>

                    <div className="space-y-4">
                       <p className="text-[10px] font-black text-indigo-400 tracking-widest">Admin Adjudication</p>
                       <textarea 
                         value={adminNote}
                         onChange={(e) => setAdminNote(e.target.value)}
                         placeholder="Enter internal resolution notes..."
                         className="w-full h-32 p-4 rounded-2xl bg-white/[0.03] border border-white/5 focus:border-brand-500/50 outline-none transition-all text-xs font-bold leading-relaxed resize-none text-white"
                       />
                       <div className="grid grid-cols-1 gap-3">
                          <button 
                            disabled={processing || !adminNote}
                            onClick={handleReview}
                            className="h-14 rounded-2xl bg-indigo-500 text-white font-black text-xs tracking-widest shadow-xl shadow-indigo-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100"
                          >
                             {processing ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Move to Review'}
                          </button>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                             <button 
                               disabled={processing}
                               onClick={() => handleResolve('RESOLVED')}
                               className="h-auto py-3 px-2 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 font-black text-[10px] tracking-widest hover:bg-red-500 hover:text-white active:scale-95 transition-all disabled:opacity-50 flex flex-col items-center justify-center text-center gap-1"
                             >
                                <span>Apply Chargeback</span>
                                <span className="text-[9px] opacity-70 ">(Debit Merchant)</span>
                             </button>
                             <button 
                               disabled={processing}
                               onClick={() => handleResolve('REJECTED')}
                               className="h-auto py-3 px-2 rounded-2xl border-2 border-emerald-500/50 text-emerald-500 font-black text-[10px] tracking-widest hover:bg-emerald-500 hover:text-white active:scale-95 transition-all disabled:opacity-50 flex flex-col items-center justify-center text-center gap-1"
                             >
                                <span>Release Reserve</span>
                                <span className="text-[9px] opacity-70 ">(Merchant Wins)</span>
                             </button>
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
           ) : (
              <div className="h-[400px] flex flex-col items-center justify-center p-12 rounded-[2.5rem] bg-white/[0.01] border border-dashed border-white/5 text-center">
                 <div className="w-16 h-16 rounded-full bg-indigo-500/5 flex items-center justify-center mb-6">
                    <Gavel className="w-8 h-8 text-surface-700" />
                 </div>
                 <h4 className="text-lg font-black text-surface-400">Select a Dispute</h4>
                 <p className="text-xs text-surface-600 font-bold tracking-widest mt-2 max-w-[200px] mx-auto leading-relaxed ">Click on any case from the list on the left to start review process.</p>
              </div>
           )}
        </div>
      </div>
    </div>
  )
}
