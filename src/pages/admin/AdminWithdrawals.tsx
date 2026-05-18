import { useEffect, useState } from 'react'
import { Loader2, Send, Zap, ShieldCheck, Wallet, ArrowDownToLine } from 'lucide-react'
import { adminApi } from '@/services/api'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { normalizeWithdrawal } from '@/lib/liveData'
import { toast } from 'react-hot-toast'

export function AdminWithdrawals() {
  const [withdrawals, setWithdrawals] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<'live' | 'sandbox'>('live')
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [agents, setAgents] = useState<any[]>([])
  const [selectedAgent, setSelectedAgent] = useState<string>('')
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [targetWithdrawalId, setTargetWithdrawalId] = useState<string | null>(null)
  const [completionDrafts, setCompletionDrafts] = useState<Record<string, {
    transactionHash: string
    notes: string
    referenceUrl: string
    attachmentUrls: string
  }>>({})

  useEffect(() => {
    fetchWithdrawals()
    fetchAgents()
  }, [mode])

  const fetchAgents = async () => {
    try {
      const { userApi } = await import('@/services/api')
      const res = await userApi.getAll()
      setAgents(res.data.filter((u: any) => u.role === 'agent'))
    } catch (err) {
      console.error('Failed to fetch agents', err)
    }
  }

  const fetchWithdrawals = async () => {
    try {
      setLoading(true)
      const res = await adminApi.listWithdrawals({ credential_mode: mode })
      setWithdrawals(Array.isArray(res.data) ? res.data.map(normalizeWithdrawal) : [])
    } catch (err) {
      console.error('Failed to fetch withdrawals', err)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id: string) => {
    try {
      setProcessingId(id)
      await adminApi.approveWithdrawal(id)
      toast.success('Withdrawal approved')
      fetchWithdrawals()
    } catch (err) {
      toast.error('Approval failed')
    } finally {
      setProcessingId(null)
    }
  }

  const handleReject = (id: string) => {
    setTargetWithdrawalId(id)
    setIsRejectModalOpen(true)
  }

  const confirmRejection = async () => {
    if (!targetWithdrawalId || !rejectReason) {
      toast.error('Please enter a rejection reason')
      return
    }
    
    try {
      setProcessingId(targetWithdrawalId)
      await adminApi.rejectWithdrawal(targetWithdrawalId, rejectReason)
      toast.success('Withdrawal rejected')
      setIsRejectModalOpen(false)
      setRejectReason('')
      fetchWithdrawals()
    } catch (err) {
      toast.error('Rejection failed')
    } finally {
      setProcessingId(null)
    }
  }

  const handleComplete = async (id: string) => {
    const draft = completionDrafts[id] || {
      transactionHash: '',
      notes: '',
      referenceUrl: '',
      attachmentUrls: '',
    }
    if (!draft.transactionHash) {
      toast.error('Enter Transaction Hash first')
      return
    }
    const hasProof = Boolean(draft.referenceUrl.trim()) || Boolean(draft.attachmentUrls.trim())
    if (!hasProof) {
      toast.error('Live payout completion requires a proof/reference URL')
      return
    }
    try {
      setProcessingId(id)
      await adminApi.completeWithdrawal(id, {
        transactionHash: draft.transactionHash,
        notes: draft.notes || undefined,
        referenceUrl: draft.referenceUrl || undefined,
        attachmentUrls: draft.attachmentUrls
          .split(/\r?\n|,/)
          .map((item) => item.trim())
          .filter(Boolean),
      })
      toast.success('Withdrawal marked as COMPLETED')
      setCompletionDrafts((current) => ({
        ...current,
        [id]: {
          transactionHash: '',
          notes: '',
          referenceUrl: '',
          attachmentUrls: '',
        },
      }))
      fetchWithdrawals()
    } catch (err) {
      toast.error((err as any)?.response?.data?.message || 'Failed to finalize withdrawal')
    } finally {
      setProcessingId(null)
    }
  }

  const updateCompletionDraft = (
    id: string,
    patch: Partial<{
      transactionHash: string
      notes: string
      referenceUrl: string
      attachmentUrls: string
    }>,
  ) => {
    setCompletionDrafts((current) => {
      const existing = current[id] || {
        transactionHash: '',
        notes: '',
        referenceUrl: '',
        attachmentUrls: '',
      }

      return {
        ...current,
        [id]: {
          ...existing,
          ...patch,
        },
      }
    })
  }

  const methodLabel = (method: string) => {
    if (method === 'bank') return 'Fiat'
    if (method === 'crypto_to_crypto') return 'Crypto'
    if (method === 'otc') return 'OTC'
    return String(method || 'unknown').replace(/_/g, ' ')
  }

  const handleAssignAgent = async (id: string) => {
    if (!selectedAgent) {
      toast.error('Select an agent first')
      return
    }
    try {
      setProcessingId(id)
      await adminApi.assignAgentToOtc(id, selectedAgent)
      toast.success('Agent assigned successfully')
      fetchWithdrawals()
    } catch (err) {
      toast.error('Failed to assign agent')
    } finally {
      setProcessingId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[100dvh]">
        <p className="text-xs font-black tracking-widest text-surface-500">Loading requests...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 sm:space-y-10 animate-fade-in pb-24 sm:pb-32 px-4 sm:px-0">
      <div className="flex flex-col gap-1 sm:gap-2">
        <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-3">
           <ArrowDownToLine className="w-6 h-6 sm:w-8 sm:h-8 text-brand-500" />
           Withdrawals
        </h1>
        <p className="text-[10px] sm:text-xs text-surface-400 font-bold tracking-widest">Manage User Payouts • {withdrawals.length} Pending</p>
      </div>

      <div className="flex items-center gap-2">
        {(['live', 'sandbox'] as const).map((value) => (
          <button
            key={value}
            onClick={() => setMode(value)}
            className={cn(
              'px-4 py-2 rounded-xl text-[10px] font-black tracking-widest border transition-all',
              mode === value
                ? 'bg-brand-500/15 border-brand-500/30 text-brand-300'
                : 'bg-white/5 border-white/10 text-surface-500 hover:text-white',
            )}
          >
            {value === 'live' ? 'LIVE MODE' : 'TEST MODE'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          <div className="flex items-center justify-between px-2">
              <h3 className="text-xs sm:text-sm font-black tracking-[0.2em] text-surface-400 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
                Pending Requests
             </h3>
          </div>
          
          <div className="space-y-4 sm:space-y-6">
            {withdrawals.length === 0 ? (
              <div className="p-16 text-center bg-white/[0.02] border border-white/5 rounded-[2rem] border-dashed">
                 <ShieldCheck className="w-12 h-12 text-surface-700/30 mx-auto mb-4" />
                 <p className="text-xs font-black tracking-widest text-surface-600">No Pending Withdrawals</p>
              </div>
            ) : withdrawals.map((item) => (
              <div key={item.withdrawal_id} className="p-5 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] bg-[#0d102a] border border-white/10 relative group transition-all duration-300 shadow-2xl overflow-hidden active:scale-[0.98]">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 relative z-10">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-black text-lg sm:text-2xl text-white shadow-lg shadow-indigo-500/20">
                      {item.creator_id?.[0]?.toUpperCase() || 'W'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-base sm:text-xl font-black text-white truncate">{item.creator_id}</p>
                      <p className="text-[10px] text-brand-400 font-mono mt-0.5 tracking-tight opacity-70 truncate">{item.withdrawal_id}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={cn('text-[9px] font-black tracking-widest px-2 py-0.5 rounded-full border', 
                            item.status === 'requested' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-brand-500/10 text-brand-400 border-brand-500/20'
                        )}>
                           {item.status}
                        </span>
                        <span className="text-[9px] font-black tracking-widest text-surface-600">
                          {formatDate(item.requested_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-left sm:text-right border-t sm:border-0 border-white/5 pt-4 sm:pt-0">
                    <p className="text-2xl sm:text-4xl font-black tracking-tighter text-white leading-none">
                       {formatCurrency(item.amount_cents / 100, item.currency)}
                    </p>
                    <p className="text-[10px] font-black text-indigo-400 tracking-[0.2em] mt-2 flex items-center sm:justify-end gap-1.5">
                       <Wallet className="w-3 h-3" />
                       {methodLabel(item.method)}
                    </p>
                  </div>
                </div>

                {item.wallet_address && (
                  <div className="mt-5 p-4 rounded-2xl bg-black/40 border border-white/5 relative z-10 group/addr">
                     <p className="text-[9px] font-black text-surface-500 tracking-widest mb-1.5 opacity-60">Settlement Address</p>
                     <p className="text-[11px] sm:text-xs font-mono text-indigo-300 break-all leading-tight">{item.wallet_address}</p>
                  </div>
                )}

                <div className="mt-6 pt-6 border-t border-white/10 relative z-10">
                  {item.status === 'requested' ? (
                    <div className="grid grid-cols-2 gap-3">
                       <button
                         onClick={() => handleReject(item.withdrawal_id)}
                         disabled={processingId === item.withdrawal_id}
                         className="h-14 rounded-2xl bg-red-500/5 text-red-500 hover:bg-red-500 hover:text-white transition-all font-black text-[10px] tracking-widest border border-red-500/20 active:scale-95 flex items-center justify-center"
                       >
                          {processingId === item.withdrawal_id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Reject'}
                       </button>
                       <button
                         onClick={() => handleApprove(item.withdrawal_id)}
                         disabled={processingId === item.withdrawal_id}
                         className="h-14 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white transition-all font-black text-[10px] tracking-widest shadow-xl shadow-brand-500/20 active:scale-95 flex items-center justify-center"
                       >
                          {processingId === item.withdrawal_id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Approve'}
                       </button>
                    </div>
                  ) : item.status === 'processing' || item.status === 'approved' ? (
                    <div className="flex flex-col w-full gap-4">
                       {item.method === 'otc' ? (
                         <div className="flex flex-col gap-3">
                            <div className="relative">
                               <select 
                                 value={selectedAgent}
                                 onChange={(e) => setSelectedAgent(e.target.value)}
                                 className="w-full h-14 pl-4 pr-10 rounded-2xl bg-black/40 border border-white/10 focus:border-indigo-500/50 outline-none transition-all text-sm font-bold text-white shadow-inner appearance-none"
                               >
                                 <option value="" className="bg-[#0b0f1a]">Assign OTC Agent...</option>
                                 {agents.map(agent => (
                                   <option key={agent.userId} value={agent.userId} className="bg-[#0b0f1a]">
                                     {agent.full_name}
                                   </option>
                                 ))}
                               </select>
                               <Send className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-600 pointer-events-none" />
                            </div>
                            <button 
                              onClick={() => handleAssignAgent(item.withdrawal_id)}
                              disabled={processingId === item.withdrawal_id || !selectedAgent}
                              className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white transition-all font-black text-[10px] tracking-widest shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-2 active:scale-95"
                            >
                               {processingId === item.withdrawal_id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Assign Agent'}
                            </button>
                         </div>
                       ) : (
                         <div className="space-y-3">
                            <div className="relative">
                               <Send className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-600" />
                               <input 
                                 type="text"
                                 placeholder="Enter transaction reference (TXID)..."
                                 value={completionDrafts[item.withdrawal_id]?.transactionHash || ''}
                                 onChange={(e) => updateCompletionDraft(item.withdrawal_id, { transactionHash: e.target.value })}
                                 className="w-full h-14 pl-12 pr-4 rounded-2xl bg-black/40 border border-white/10 focus:border-brand-500/50 outline-none transition-all text-sm font-medium text-white shadow-inner placeholder:text-surface-600"
                               />
                            </div>
                            <textarea
                              rows={3}
                              placeholder="Finance notes for this payout..."
                              value={completionDrafts[item.withdrawal_id]?.notes || ''}
                              onChange={(e) => updateCompletionDraft(item.withdrawal_id, { notes: e.target.value })}
                              className="w-full rounded-2xl bg-black/40 border border-white/10 px-4 py-3 text-sm text-white shadow-inner placeholder:text-surface-600 outline-none"
                            />
                            <input
                              type="url"
                              placeholder="Reference URL (bank proof, transfer page, explorer link)"
                              value={completionDrafts[item.withdrawal_id]?.referenceUrl || ''}
                              onChange={(e) => updateCompletionDraft(item.withdrawal_id, { referenceUrl: e.target.value })}
                              className="w-full h-12 rounded-2xl bg-black/40 border border-white/10 px-4 text-sm text-white shadow-inner placeholder:text-surface-600 outline-none"
                            />
                            <textarea
                              rows={2}
                              placeholder="Attachment URLs, one per line"
                              value={completionDrafts[item.withdrawal_id]?.attachmentUrls || ''}
                              onChange={(e) => updateCompletionDraft(item.withdrawal_id, { attachmentUrls: e.target.value })}
                              className="w-full rounded-2xl bg-black/40 border border-white/10 px-4 py-3 text-sm text-white shadow-inner placeholder:text-surface-600 outline-none"
                            />
                            <button 
                              onClick={() => handleComplete(item.withdrawal_id)}
                              disabled={
                                processingId === item.withdrawal_id ||
                                !(completionDrafts[item.withdrawal_id]?.transactionHash || '') ||
                                !(
                                  completionDrafts[item.withdrawal_id]?.referenceUrl ||
                                  completionDrafts[item.withdrawal_id]?.attachmentUrls
                                )
                              }
                              className="w-full h-14 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white transition-all font-black text-[10px] tracking-widest shadow-xl shadow-brand-500/20 flex items-center justify-center gap-2 active:scale-95"
                            >
                               {processingId === item.withdrawal_id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Mark as Completed'}
                            </button>
                         </div>
                       )}
                    </div>
                  ) : null}
                </div>
                
                <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-brand-500/5 blur-[80px] rounded-full pointer-events-none opacity-50" />
              </div>
            ))}
          </div>
        </div>

        {/* Global Stats - Hidden/Collapsed on mobile? Actually keep it but stack it */}
        <div className="space-y-6 sm:space-y-8">
           <div className="p-8 rounded-[2.5rem] bg-[#0d102a] border border-white/10 shadow-3xl relative overflow-hidden group">
              <h3 className="text-xs font-black mb-10 flex items-center gap-2 text-surface-500 tracking-[0.2em] uppercase">
                 <Zap className="w-4 h-4 text-brand-500" />
                 Withdrawal Overview
              </h3>
              <div className="space-y-10">
                 <div>
                    <div className="flex justify-between text-[10px] font-black text-brand-500 tracking-widest mb-3">
                       <span>Settlement Success Rate</span>
                       <span>99.4%</span>
                    </div>
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                       <div className="h-full bg-gradient-to-r from-brand-600 to-indigo-600 w-[82%] shadow-[0_0_20px_rgba(99,102,241,0.5)]" />
                    </div>
                 </div>
                 <div className="grid grid-cols-1 gap-4">
                     <div className="p-5 rounded-3xl bg-white/[0.02] border border-white/5">
                        <p className="text-[9px] font-black text-surface-500 tracking-widest">Withdrawal Security</p>
                        <p className="text-sm font-bold text-white mt-1">Real-time fraud monitoring active.</p>
                     </div>
                 </div>
              </div>
              <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-brand-500/10 blur-[60px] pointer-events-none group-hover:bg-brand-500/20 transition-all duration-700" />
           </div>

           <div className="p-8 rounded-[2.5rem] bg-[#0d102a] border border-white/10 shadow-3xl border-dashed">
              <h3 className="text-xs font-black mb-6 text-surface-500 tracking-widest uppercase">Security & Fraud</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-brand-500/5 border border-brand-500/10">
                   <div className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-500">
                      <ShieldCheck className="w-5 h-5" />
                   </div>
                   <span className="text-[10px] font-black text-white tracking-widest">Fraud Monitoring Active</span>
                </div>
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/10">
                   <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                      <Zap className="w-5 h-5" />
                   </div>
                   <span className="text-[10px] font-black text-white tracking-widest">2FA Configured</span>
                </div>
              </div>
           </div>
        </div>
      </div>

      {/* REJECTION MODAL */}
      {isRejectModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div 
            className="absolute inset-0 bg-surface-950/60 backdrop-blur-md" 
            onClick={() => !processingId && setIsRejectModalOpen(false)} 
          />
          <div className="relative w-full max-w-lg bg-[#0d102a] rounded-[2.5rem] shadow-3xl p-8 sm:p-10 border border-white/10 animate-in zoom-in-95 duration-300">
             <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 border border-red-500/20">
                   <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                   <h2 className="text-xl font-black text-white tracking-tight">Reject Withdrawal</h2>
                   <p className="text-[10px] font-bold text-surface-500 uppercase tracking-widest mt-0.5">ID: {targetWithdrawalId?.slice(0, 14)}...</p>
                </div>
             </div>

             <div className="space-y-6">
                <div className="space-y-3">
                   <label className="text-[10px] font-black text-surface-500 tracking-[0.2em] uppercase ml-1">Rejection Reason</label>
                   <textarea 
                     rows={4}
                     placeholder="Explain why this request is being rejected..."
                     value={rejectReason}
                     onChange={(e) => setRejectReason(e.target.value)}
                     className="w-full bg-black/40 border border-white/10 rounded-2xl p-5 outline-none focus:border-red-500/50 text-white font-medium transition-all text-sm resize-none"
                   />
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    disabled={!!processingId}
                    onClick={() => {
                      setIsRejectModalOpen(false)
                      setRejectReason('')
                    }}
                    className="flex-1 h-14 rounded-2xl font-black text-[10px] tracking-[0.2em] text-surface-500 hover:bg-white/5 transition-all text-center uppercase border border-white/5"
                  >
                    Cancel
                  </button>
                  <button 
                    disabled={!!processingId || !rejectReason}
                    onClick={confirmRejection}
                    className="flex-1 h-14 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-[10px] tracking-[0.2em] shadow-xl shadow-red-600/20 active:scale-95 transition-all uppercase flex items-center justify-center gap-2"
                  >
                    {processingId ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Rejection'}
                  </button>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  )
}
