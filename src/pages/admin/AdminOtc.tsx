import React, { useEffect, useState } from 'react'
import { UserPlus, MapPin, Loader2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { adminApi, userApi } from '@/services/api'
import toast from 'react-hot-toast'

function statusLabel(raw: string) {
  return (raw || '').replace(/_/g, ' ')
}

export function AdminOtc() {
  const [otcRequests, setOtcRequests] = useState<any[]>([])
  const [agents, setAgents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [assignWithdrawalId, setAssignWithdrawalId] = useState<string | null>(null)
  const [pickAgentId, setPickAgentId] = useState('')
  const [meetPoint, setMeetPoint] = useState('')
  const [assigning, setAssigning] = useState(false)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      const [resRequests, resUsers] = await Promise.all([adminApi.listAllOtc(), userApi.getAll()])
      setOtcRequests(Array.isArray(resRequests.data) ? resRequests.data : [])
      setAgents((resUsers.data || []).filter((u: any) => u.role === 'agent'))
    } catch (err) {
      toast.error('Failed to load OTC data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const openAssign = (withdrawalId: string) => {
    setAssignWithdrawalId(withdrawalId)
    setPickAgentId(agents[0]?.user_id || '')
    setMeetPoint('')
  }

  const submitAssign = async () => {
    if (!assignWithdrawalId || !pickAgentId) {
      toast.error('Select an agent')
      return
    }
    try {
      setAssigning(true)
      await adminApi.assignAgentToOtc(assignWithdrawalId, pickAgentId, meetPoint.trim() || undefined)
      toast.success('Agent assigned')
      setAssignWithdrawalId(null)
      fetchData()
    } catch {
      toast.error('Assign failed — approve OTC withdrawal first')
    } finally {
      setAssigning(false)
    }
  }

  const cancelOtc = async (withdrawalId: string) => {
    if (!window.confirm('Cancel this OTC withdrawal? Funds return to the merchant’s withdrawable balance.')) return
    try {
      setCancellingId(withdrawalId)
      await adminApi.cancelOtcWithdrawal(withdrawalId)
      toast.success('OTC cancelled')
      fetchData()
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Cancel failed')
    } finally {
      setCancellingId(null)
    }
  }

  const canCancelOtc = (otc: any) => {
    const st = String(otc.status || '')
    if (st === 'DELIVERED' || st === 'COMPLETED') return false
    if (String(otc.withdrawal_status || '') === 'COMPLETED') return false
    return true
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
      </div>
    )
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">OTC distribution</h1>
        <p className="text-sm text-surface-400">
          Approve OTC withdrawals first, then assign a field agent. Merchant confirms receipt after delivery.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 space-y-8">
          <h3 className="text-lg font-bold">Active OTC flows</h3>

          <div className="space-y-6">
            {otcRequests.length === 0 ? (
              <div className="p-20 text-center glass-card opacity-60 text-surface-500">
                No OTC rows yet. Assign an agent from a pending OTC withdrawal (after admin approval).
              </div>
            ) : (
              otcRequests.map((otc) => (
                <div
                  key={otc.withdrawal_id}
                  className="p-8 rounded-2xl bg-[#0d1124] border border-white/10 hover:border-brand-500/40 transition-all duration-300 relative group overflow-hidden shadow-2xl"
                >
                  <div className="flex flex-wrap items-start justify-between gap-6 relative z-10">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-brand-500/20">
                          <MapPin className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <p className="text-lg font-bold">Merchant {otc.user_id?.slice(0, 8) || '—'}</p>
                          <p className="text-xs text-brand-400 font-mono tracking-tighter">
                            Withdrawal: {otc.withdrawal_id}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-surface-500 font-bold tracking-widest">
                            Amount
                          </span>
                          <span className="text-xl font-black text-white">
                            {otc.amount_cents != null
                              ? formatCurrency(otc.amount_cents / 100, otc.currency || 'USD')
                              : '—'}
                          </span>
                        </div>
                        <div className="flex flex-col border-l border-white/10 pl-6">
                          <span className="text-[10px] text-surface-500 font-bold tracking-widest">
                            OTC status
                          </span>
                          <span className="text-sm font-semibold mt-0.5 text-brand-300">
                            {statusLabel(otc.status)}
                          </span>
                        </div>
                        <div className="flex flex-col border-l border-white/10 pl-6">
                          <span className="text-[10px] text-surface-500 font-bold tracking-widest">
                            Withdrawal
                          </span>
                          <span className="text-sm font-semibold mt-0.5 text-surface-300">
                            {otc.withdrawal_status || '—'}
                          </span>
                        </div>
                      </div>
                      {otc.meet_point ? (
                        <p className="text-xs text-surface-400 mt-2">
                          <span className="font-bold text-brand-400">Meet point:</span> {otc.meet_point}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-col items-end gap-4">
                      <span className="text-[10px] text-surface-500">{formatDate(otc.updated_at)}</span>
                      <div className="flex flex-wrap items-center gap-2 justify-end">
                        {!otc.agent_id ? (
                          <button
                            type="button"
                            onClick={() => openAssign(otc.withdrawal_id)}
                            className="flex items-center justify-center gap-2 px-6 h-12 rounded-xl bg-brand-500 hover:bg-brand-600 transition-all font-bold text-sm shadow-lg shadow-brand-500/25"
                          >
                            <UserPlus className="w-4 h-4" /> Assign agent
                          </button>
                        ) : (
                          <span className="text-sm text-surface-300">
                            Agent: <span className="text-white font-mono text-xs">{otc.agent_id?.slice(0, 8)}…</span>
                          </span>
                        )}
                        {canCancelOtc(otc) && (
                          <button
                            type="button"
                            disabled={cancellingId === otc.withdrawal_id}
                            onClick={() => cancelOtc(otc.withdrawal_id)}
                            className="px-4 h-12 rounded-xl border border-red-500/40 text-red-400 text-xs font-bold hover:bg-red-500/10 disabled:opacity-50"
                          >
                            {cancellingId === otc.withdrawal_id ? '…' : 'Cancel OTC'}
                          </button>
                        )}
                        <Link
                          to={`/admin/withdrawals`}
                          className="px-4 h-12 rounded-xl border border-white/10 flex items-center text-xs font-bold text-surface-400 hover:text-white"
                        >
                          Withdrawals
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-8 lg:col-span-1">
          <div className="p-8 rounded-2xl bg-[#0d1124] border border-white/10 shadow-2xl">
            <h3 className="text-lg font-bold mb-6">Agents</h3>
            <div className="space-y-4">
              {agents.length === 0 ? (
                <p className="text-xs text-surface-500">No agents — create users with role agent.</p>
              ) : (
                agents.map((agent: any) => (
                  <div key={agent.user_id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-xs uppercase">
                        {agent.full_name?.slice(0, 2) || 'A'}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{agent.full_name || agent.email}</p>
                        <p className="text-[10px] text-emerald-400 font-bold uppercase">{agent.role}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {assignWithdrawalId && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0d1124] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-bold text-lg">Assign agent</h4>
              <button
                type="button"
                onClick={() => setAssignWithdrawalId(null)}
                className="p-2 rounded-lg hover:bg-white/5"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-surface-500 mb-4 font-mono break-all">{assignWithdrawalId}</p>
            <select
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm mb-4"
              value={pickAgentId}
              onChange={(e) => setPickAgentId(e.target.value)}
            >
              <option value="">Select agent…</option>
              {agents.map((a: any) => (
                <option key={a.user_id} value={a.user_id}>
                  {a.full_name || a.email} ({a.user_id?.slice(0, 8)}…)
                </option>
              ))}
            </select>
            <label className="block text-[10px] font-bold text-surface-500 mb-2">Meet point / instructions</label>
            <textarea
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm mb-4 min-h-[80px] placeholder:text-surface-600"
              placeholder="e.g. Front desk, 123 Main St, 2pm Tuesday"
              value={meetPoint}
              onChange={(e) => setMeetPoint(e.target.value)}
            />
            <button
              type="button"
              disabled={assigning}
              onClick={submitAssign}
              className="w-full py-3 rounded-xl bg-brand-600 font-bold text-white disabled:opacity-50"
            >
              {assigning ? 'Saving…' : 'Confirm assign'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
