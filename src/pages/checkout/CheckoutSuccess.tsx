import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { CheckCircle2, ArrowRight, Loader2, PartyPopper, AlertCircle } from 'lucide-react'
import { paymentLinksApi } from '@/services/api'
import { formatCurrency } from '@/lib/utils'

const shouldTrySync = (status?: string) =>
  status === 'pending' || status === 'created' || status === 'processing'

const FAILURE_STATUSES = new Set([
  'failed',
  'cancelled',
  'canceled',
  'declined',
  'expired',
  'reversed',
])

const buildMerchantReturnUrl = (payment: any, failed: boolean) => {
  const metadata = payment?.metadata?.payment_link_metadata || {}
  const baseUrl = String(
    failed ? metadata?.cancel_redirect_url || '' : metadata?.success_redirect_url || '',
  ).trim()
  if (!baseUrl) return ''

  try {
    const url = new URL(baseUrl)
    const orderId =
      payment?.metadata?.order_id ||
      payment?.metadata?.payment_link_metadata?.order_id ||
      payment?.metadata?.payment_link_metadata?.order_number

    url.searchParams.set('elitepay_payment_id', String(payment?.payment_id || ''))
    url.searchParams.set('elitepay_status', String(payment?.status || '').toLowerCase())
    if (payment?.provider_payment_id) {
      url.searchParams.set('elitepay_provider_payment_id', String(payment.provider_payment_id))
    }
    if (orderId) {
      url.searchParams.set('order_id', String(orderId))
    }
    return url.toString()
  } catch {
    return baseUrl
  }
}

export function CheckoutSuccess() {
  const [searchParams] = useSearchParams()
  const redirectStatus = String(searchParams.get('status') || '').toLowerCase()
  const redirectMessage = String(searchParams.get('message') || '').trim()

  const refCandidates = useMemo(() => {
    const raw = [
      searchParams.get('id'),
      searchParams.get('payment_id'),
      searchParams.get('transaction_id'),
    ].filter((v): v is string => Boolean(v && v.trim()))
    return [...new Set(raw.map((s) => s.trim()))]
  }, [searchParams])

  const [payment, setPayment] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (refCandidates.length === 0) {
      setLoading(false)
      return
    }

    let cancelled = false

    const run = async () => {
      setLoading(true)
      let lastErr: unknown = null
      for (const ref of refCandidates) {
        try {
          const res = await paymentLinksApi.getPublicStatus(ref)
          if (cancelled) return
          setPayment(res.data)
          const canonicalId = res.data?.payment_id as string | undefined
          if (shouldTrySync(res.data?.status) && canonicalId) {
            paymentLinksApi
              .syncPublicStatus(canonicalId)
              .then((syncRes) => {
                if (cancelled) return
                setPayment(syncRes.data)
              })
              .catch((err) => console.error('Public sync failed:', err))
          }
          setLoading(false)
          return
        } catch (e) {
          lastErr = e
        }
      }
      if (!cancelled) {
        console.error('Failed to fetch public payment status (tried all URL refs):', lastErr)
        setLoading(false)
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [refCandidates.join('|')])

  const isCompleted = String(payment?.status || '').toLowerCase() === 'completed'
  const isFailed =
    FAILURE_STATUSES.has(redirectStatus) ||
    FAILURE_STATUSES.has(String(payment?.status || '').toLowerCase())
  const couldNotLoad = !loading && !payment && refCandidates.length > 0
  const merchantReturnUrl = payment ? buildMerchantReturnUrl(payment, isFailed) : ''

  useEffect(() => {
    if (!merchantReturnUrl || !payment) return
    const timer = window.setTimeout(() => {
      window.location.assign(merchantReturnUrl)
    }, 1800)
    return () => window.clearTimeout(timer)
  }, [merchantReturnUrl, payment])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060818] flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
      </div>
    )
  }

  if (refCandidates.length === 0) {
    return (
      <div className="min-h-screen bg-[#060818] flex items-center justify-center p-4">
        <div className="max-w-md w-full glass-card p-10 text-center space-y-4">
          <p className="text-white font-bold">Missing payment reference</p>
          <p className="text-surface-400 text-sm">
            URL should include <span className="text-white">?id=</span> (Elite Pay payment id) or{' '}
            <span className="text-white">?transaction_id=</span> (provider invoice id).
          </p>
          <Link to="/" className="inline-block text-brand-400 font-semibold">
            Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#060818] flex items-center justify-center p-4">
      <div className="max-w-md w-full glass-card p-10 text-center space-y-8 relative overflow-hidden">
        <div className="relative z-10 space-y-6">
          <div
            className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto shadow-2xl ${
              isFailed
                ? 'bg-red-500/20 shadow-red-500/20'
                : 'bg-emerald-500/20 shadow-emerald-500/20'
            }`}
          >
            {isFailed ? (
              <AlertCircle className="w-12 h-12 text-red-400" />
            ) : (
              <CheckCircle2 className="w-12 h-12 text-emerald-500" />
            )}
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-black text-white tracking-tight">
              {couldNotLoad
                ? 'Payment not found'
                : isFailed
                  ? 'Payment Failed'
                  : isCompleted
                    ? 'Payment Successful!'
                    : 'Thanks - finishing confirmation'}
            </h1>
            <p className="text-surface-400 font-medium">
              {couldNotLoad
                ? 'This reference is not in the server database. Confirm checkout used the same API URL as this backend.'
                : isFailed
                  ? redirectMessage || 'This transaction was not approved by the payment provider.'
                  : isCompleted
                    ? 'Your transaction has been processed and confirmed.'
                    : 'We are still waiting for the provider to confirm this payment.'}
            </p>
          </div>

          {payment && (
            <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-surface-500 font-bold tracking-widest text-[10px]">Amount</span>
                <span
                  className={`text-xl font-black truncate max-w-[150px] ${
                    isFailed ? 'text-red-300' : 'text-emerald-400'
                  }`}
                >
                  {formatCurrency(payment.amount_cents / 100, payment.currency)}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm border-t border-white/5 pt-4">
                <span className="text-surface-500 font-bold tracking-widest text-[10px]">Status</span>
                <span className="text-xs font-mono text-brand-400 uppercase">
                  {payment.status ?? '-'}
                </span>
              </div>
              {payment.payment_id && (
                <div className="flex justify-between items-center text-sm border-t border-white/5 pt-4">
                  <span className="text-surface-500 font-bold tracking-widest text-[10px]">Payment ID</span>
                  <span className="text-xs font-mono text-brand-400">
                    {payment.payment_id.slice(0, 8)}...{payment.payment_id.slice(-8)}
                  </span>
                </div>
              )}
            </div>
          )}

          {!isCompleted && !isFailed && payment && (
            <p className="text-xs text-surface-400">
              Waiting for confirmation. This payment will update automatically once ElitePay marks it
              settled.
            </p>
          )}

          {merchantReturnUrl ? (
            <p className="text-xs text-surface-400">
              Redirecting you back to the merchant site...
            </p>
          ) : null}

          <div className="pt-6">
            {merchantReturnUrl ? (
              <a
                href={merchantReturnUrl}
                className="w-full h-14 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-black flex items-center justify-center gap-3 transition-all shadow-xl shadow-brand-500/20 active:scale-95"
              >
                Return to Merchant <ArrowRight className="w-5 h-5" />
              </a>
            ) : (
              <Link
                to="/"
                className="w-full h-14 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-black flex items-center justify-center gap-3 transition-all shadow-xl shadow-brand-500/20 active:scale-95"
              >
                Return to Dashboard <ArrowRight className="w-5 h-5" />
              </Link>
            )}
          </div>
        </div>

        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 blur-[100px] rounded-full -mr-32 -mt-32 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 blur-[100px] rounded-full -ml-32 -mb-32 pointer-events-none" />
        {!isFailed ? (
          <PartyPopper className="absolute top-8 right-8 w-12 h-12 text-brand-500/20 rotate-12 pointer-events-none" />
        ) : null}
      </div>
    </div>
  )
}
