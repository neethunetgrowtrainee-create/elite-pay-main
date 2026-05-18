import React, { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { CheckCircle2, ShieldCheck, Wallet, MapPin, Zap, Loader2 } from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { otcApi } from '@/services/api'
import toast from 'react-hot-toast'

export function ConfirmPayout() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  const [loading, setLoading] = useState(true)
  const [confirming, setConfirming] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [preview, setPreview] = useState<{
    withdrawal_id: string
    amount_cents: number
    currency: string
    agent_id_masked: string | null
  } | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (!id || !token) {
      setLoadError('Missing payout link. Open the link from your notification or email.')
      setLoading(false)
      return
    }
    let ok = true
    otcApi
      .getPublicPreview(id, token)
      .then((res) => {
        if (!ok) return
        setPreview(res.data)
      })
      .catch((err: any) => {
        if (!ok) return
        setLoadError(err.response?.data?.message || 'Invalid or expired link')
      })
      .finally(() => {
        if (ok) setLoading(false)
      })
    return () => {
      ok = false
    }
  }, [id, token])

  const handleConfirm = async () => {
    if (!id || !token) return
    try {
      setConfirming(true)
      await otcApi.confirmPublic(id, token)
      setConfirmed(true)
      toast.success('Receipt confirmed')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Confirmation failed')
    } finally {
      setConfirming(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#050614] flex items-center justify-center p-6 text-white">
        <Loader2 className="w-12 h-12 animate-spin text-brand-500" />
      </div>
    )
  }

  if (loadError || !preview) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#050614] flex items-center justify-center p-6 text-white">
        <div className="max-w-md rounded-3xl border border-red-500/30 bg-red-500/10 p-8 text-center">
          <p className="font-bold text-red-300">{loadError || 'Unable to load payout'}</p>
        </div>
      </div>
    )
  }

  if (confirmed) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#050614] flex items-center justify-center p-6 text-white">
        <div className="w-full max-w-md p-10 rounded-[3rem] bg-emerald-600 shadow-2xl flex flex-col items-center text-center animate-in zoom-in-95 duration-500">
          <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-emerald-600 mb-6 shadow-xl">
            <CheckCircle2 className="w-12 h-12" />
          </div>
          <h1 className="text-3xl font-black leading-tight">Payout confirmed</h1>
          <p className="text-emerald-100 font-bold mt-4 text-sm tracking-widest px-4 leading-relaxed">
            You confirmed receipt of{' '}
            {formatCurrency(preview.amount_cents / 100, preview.currency)}. The withdrawal is finalized.
          </p>
          <div className="mt-8 pt-8 border-t border-emerald-500/30 w-full">
            <p className="text-[10px] text-emerald-200 font-black tracking-[0.2em]">Reference</p>
            <p className="text-sm font-mono mt-1 opacity-80">{preview.withdrawal_id}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#050614] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8 relative">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-brand-500/10 border border-brand-500/20 mb-4">
            <Zap className="w-5 h-5 text-brand-500" />
            <span className="text-sm font-black text-white tracking-widest">Elite Pay</span>
          </div>
          <h1 className="text-4xl font-black text-white tracking-tighter leading-none">Confirm receipt</h1>
          <p className="text-surface-400 text-sm font-medium">Verify the cash received before confirming.</p>
        </div>

        <div className="p-8 rounded-[2.5rem] bg-[#0d102a] border border-white/5 shadow-2xl relative overflow-hidden group">
          <div className="relative z-10 space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-brand-400 tracking-widest">OTC cash payout</p>
                <h2 className="text-xl font-bold text-white mt-1">Your withdrawal</h2>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
                <Wallet className="w-6 h-6 text-surface-400" />
              </div>
            </div>

            <div className="flex flex-col items-center justify-center py-6 border-y border-white/5">
              <p className="text-[10px] font-black text-surface-500 tracking-widest mb-2">Amount</p>
              <span className="text-5xl font-black text-white tracking-tighter tabular-nums">
                {formatCurrency(preview.amount_cents / 100, preview.currency)}
              </span>
              <p className="text-xs font-bold text-brand-500 mt-2 tracking-widest">OTC / cash</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-4 text-sm">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-surface-500 text-[10px] font-bold tracking-widest">Field agent</p>
                  <p className="text-white font-bold">{preview.agent_id_masked || 'Assigned'}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-surface-500 text-[10px] font-bold tracking-widest">Reference</p>
                  <p className="text-white font-mono text-xs">{preview.withdrawal_id}</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={confirming}
              onClick={handleConfirm}
              className={cn(
                'w-full h-16 rounded-3xl flex items-center justify-center gap-4 font-black text-lg transition-all transform active:scale-95 shadow-xl relative overflow-hidden tracking-widest',
                confirming ? 'bg-white/10 text-surface-500' : 'bg-brand-500 text-white shadow-brand-500/25',
              )}
            >
              {confirming ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Confirm receipt of cash'}
            </button>
          </div>
        </div>

        <div className="p-6 rounded-[2rem] bg-indigo-500/5 border border-indigo-500/10 flex items-start gap-4">
          <ShieldCheck className="w-6 h-6 text-brand-500 shrink-0 mt-1" />
          <p className="text-xs text-surface-400 leading-relaxed font-medium">
            By confirming, you acknowledge you physically received and counted this amount. This cannot be undone.
          </p>
        </div>
      </div>
    </div>
  )
}
