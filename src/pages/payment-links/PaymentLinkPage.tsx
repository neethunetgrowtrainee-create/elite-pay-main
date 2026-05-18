import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { paymentLinksApi } from '@/services/api'
import { normalizeApiError } from '@/utils/normalizeApiError'
import {
  CheckCircle2,
  AlertCircle,
  QrCode,
  Mail,
  Wallet,
  ArrowRight,
  ShieldCheck,
  Globe,
  Loader2,
} from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { isNestaPayBrand } from '@/lib/appBrand'

const PAY_LINK_RELOAD_KEY = 'elitepayx_paylink_reload_once_v1'
const PUBLIC_LINK_TIMEOUT_MS = 30000

const publicApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:3000/v1'
    }
    return `${window.location.origin}/public-api`
  }
  if (import.meta.env.VITE_API_URL) return String(import.meta.env.VITE_API_URL).replace(/\/+$/, '')
  return 'https://backend.fanzonchain.com/v1'
}

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

interface PublicPaymentLink {
  link_id: string
  slug: string
  title?: string
  amount: number
  currency: string
  status: string
  public_url: string
  allow_custom_amount: boolean
  reusable: boolean
  permanent: boolean
  processing_fee_percent?: number
  metadata?: {
    customer_email?: string
    email?: string
  }
}

async function fetchPublicPaymentLink(slug: string): Promise<PublicPaymentLink> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), PUBLIC_LINK_TIMEOUT_MS)

  try {
    const response = await fetch(
      `${publicApiBaseUrl()}/payment-links/${encodeURIComponent(slug)}?t=${Date.now()}`,
      {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
        signal: controller.signal,
      },
    )

    const payload = await response.json().catch(() => ({}))
    if (!response.ok) {
      const message =
        typeof payload?.message === 'string' && payload.message.trim()
          ? payload.message.trim()
          : 'Payment link not found or inactive.'
      throw new Error(message)
    }

    return payload as PublicPaymentLink
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('The request timed out. Please try again in a moment.')
    }
    throw error
  } finally {
    window.clearTimeout(timeout)
  }
}

export function PaymentLinkPage() {
  const { slug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const [link, setLink] = useState<PublicPaymentLink | null>(null)
  const [amount, setAmount] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [pendingCheckUrl, setPendingCheckUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showQR, setShowQR] = useState(false)
  const [retryNonce, setRetryNonce] = useState(0)

  const emailFromQuery = (searchParams.get('email') || '').trim().toLowerCase()
  const emailFromLink = String(link?.metadata?.customer_email || link?.metadata?.email || '')
    .trim()
    .toLowerCase()
  const resolvedEmail = emailFromQuery || emailFromLink
  const emailLocked = Boolean(resolvedEmail)

  useEffect(() => {
    let mounted = true

    const loadLink = async () => {
      setLoading(true)
      setError('')
      const attempts = [0, 1500, 4000]

      for (let index = 0; index < attempts.length; index += 1) {
        try {
          if (attempts[index] > 0) {
            await new Promise((resolve) => setTimeout(resolve, attempts[index]))
          }
          const data = await fetchPublicPaymentLink(slug)
          if (!mounted) return
          setLink(data)
          setAmount(String(data.amount || ''))
          if (!emailFromQuery) {
            const metadataEmail = String(data?.metadata?.customer_email || data?.metadata?.email || '')
              .trim()
              .toLowerCase()
            if (metadataEmail) setEmail(metadataEmail)
          } else {
            setEmail(emailFromQuery)
          }
          setLoading(false)
          return
        } catch (err) {
          if (!mounted) return
          if (index === attempts.length - 1) {
            const normalized = normalizeApiError(err)
            const canForceReload =
              typeof window !== 'undefined' && !window.sessionStorage.getItem(PAY_LINK_RELOAD_KEY)

            if (canForceReload) {
              window.sessionStorage.setItem(PAY_LINK_RELOAD_KEY, 'done')
              window.location.reload()
              return
            }

            setError(normalized.message || 'Payment link not found or inactive.')
            setLoading(false)
          }
        }
      }
    }

    void loadLink()

    return () => {
      mounted = false
    }
  }, [emailFromQuery, retryNonce, slug])

  useEffect(() => {
    if (resolvedEmail && email !== resolvedEmail) {
      setEmail(resolvedEmail)
    }
  }, [email, resolvedEmail])

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setPendingCheckUrl('')
    setSubmitting(true)
    try {
      const providerParam = (searchParams.get('provider') || '').toLowerCase()
      const supportedProviders = ['safepay', 'authorizenet', 'payfunnels', 'telecom-stripe', 'telecomstripe']
      if (isNestaPayBrand()) supportedProviders.push('wix')
      const provider = supportedProviders.includes(providerParam)
        ? providerParam
        : undefined
      const { data } = await paymentLinksApi.checkout(slug, {
        amount: Number(amount),
        email,
        provider,
      })
      if (data.checkout_url) {
        window.location.href = data.checkout_url
        return
      }
      if (data?.pending_check_url) {
        const opened = window.open(data.pending_check_url, '_blank', 'noopener,noreferrer')
        setPendingCheckUrl(data.pending_check_url)
        setError(
          opened
            ? data?.message ||
                'Checkout is already in progress. We opened the pending payment status in a new tab.'
            : data?.message ||
                'Checkout is already in progress. Please open the pending payment link below.',
        )
        return
      }
      if (data?.message) {
        setError(data.message)
      } else if (
        data?.is_duplicate &&
        ['created', 'pending', 'processing'].includes(String(data?.status || '').toLowerCase())
      ) {
        setError('This payment is already in progress for the same email and amount.')
      } else {
        setError('Checkout is not available right now.')
      }
    } catch (err) {
      setError(normalizeApiError(err).message || 'Unable to process payment.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-50 dark:bg-[#0a0e27] flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4 animate-pulse">
          <div className="h-64 bg-surface-200 dark:bg-white/5 rounded-[32px]" />
          <div className="h-12 bg-surface-200 dark:bg-white/5 rounded-2xl" />
        </div>
      </div>
    )
  }

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(window.location.href)}`

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-[#0a0e27] flex flex-col items-center justify-center p-4 sm:p-6 transition-colors duration-500">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand-500/10 rounded-full blur-[120px] animate-pulse-slow" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-500/10 rounded-full blur-[120px] animate-pulse-slow" />
      </div>

      <div className="w-full max-w-xl relative z-10 animate-slide-up">
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-2 px-4 py-2 bg-white/80 dark:bg-white/5 backdrop-blur-md rounded-full border border-surface-200 dark:border-white/10 shadow-sm">
            <div className="w-6 h-6 bg-brand-600 rounded-lg flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold tracking-tight text-surface-900 dark:text-white uppercase">Elite Pay</span>
          </div>
        </div>

        <div className="glass-card overflow-hidden shadow-2xl shadow-brand-500/5 rounded-[32px] border-surface-200/50 dark:border-white/10">
          <div className="p-6 sm:p-10">
            <div className="flex items-start justify-between gap-4 mb-8">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white leading-tight">
                  {link?.title || 'Payment Request'}
                </h1>
                <p className="mt-2 text-surface-500 dark:text-surface-400 flex items-center gap-1.5 text-sm tracking-wider font-semibold">
                  <Globe className="w-3.5 h-3.5 text-brand-500" /> Secure Checkout
                </p>
              </div>
              <button
                onClick={() => setShowQR(!showQR)}
                className="p-3 rounded-2xl bg-surface-100 dark:bg-white/5 text-surface-600 dark:text-surface-400 hover:text-brand-600 dark:hover:text-brand-400 transition-all hover:scale-105 active:scale-95 border border-transparent hover:border-brand-500/20"
              >
                <QrCode className="w-6 h-6" />
              </button>
            </div>

            {showQR ? (
              <div className="mb-8 flex flex-col items-center animate-scale-in">
                <div className="p-4 bg-white rounded-3xl shadow-xl shadow-brand-500/10 border-4 border-brand-500/5">
                  <img src={qrUrl} alt="QR Code" className="w-48 h-48 sm:w-64 sm:h-64 rounded-xl" />
                </div>
                <p className="mt-4 text-sm text-surface-500 dark:text-surface-400">Scan this code to pay on mobile</p>
                <button
                  onClick={() => setShowQR(false)}
                  className="mt-6 text-brand-600 dark:text-brand-400 font-semibold hover:underline"
                >
                  Back to payment
                </button>
              </div>
            ) : !link ? (
              <div className="space-y-6">
                {error ? (
                  <div className="flex items-center gap-3 p-4 rounded-2xl border border-red-500/20 bg-red-500/5 text-red-600 dark:text-red-400 text-sm animate-shake">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <div className="space-y-2">
                      <p>{error}</p>
                      <button
                        type="button"
                        onClick={() => setRetryNonce((value) => value + 1)}
                        className="inline-flex text-xs font-semibold text-brand-600 dark:text-brand-300 underline"
                      >
                        Retry loading link
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="rounded-3xl border border-surface-200 dark:border-white/10 bg-surface-50 dark:bg-white/[0.03] p-6 text-center">
                  <p className="text-base font-bold text-surface-900 dark:text-white">
                    We&rsquo;re reconnecting to the payment link
                  </p>
                  <p className="mt-2 text-sm text-surface-500 dark:text-surface-400">
                    Once the secure link details load, the payment form will appear here.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContinue} className="space-y-6">
                {error ? (
                  <div className="flex items-center gap-3 p-4 rounded-2xl border border-red-500/20 bg-red-500/5 text-red-600 dark:text-red-400 text-sm animate-shake">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <div className="space-y-2">
                      <p>{error}</p>
                      {pendingCheckUrl ? (
                        <a
                          href={pendingCheckUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex text-xs font-semibold text-brand-600 dark:text-brand-300 underline"
                        >
                          Open pending checkout status
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <label className="text-sm font-bold text-surface-600 dark:text-surface-400 flex items-center gap-2">
                    <Wallet className="w-4 h-4" /> Amount ({link?.currency?.toUpperCase()})
                  </label>
                  <div className="relative group">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      readOnly={!link?.allow_custom_amount}
                      className={cn(
                        'w-full rounded-2xl border bg-white dark:bg-white/5 px-6 py-5 text-3xl font-bold text-surface-900 dark:text-white transition-all focus:outline-none focus:ring-4 focus:ring-brand-500/10',
                        !link?.allow_custom_amount
                          ? 'border-transparent cursor-not-allowed opacity-80'
                          : 'border-surface-200 dark:border-white/10 group-hover:border-brand-500/30',
                      )}
                      placeholder="0.00"
                      required
                    />
                    {!link?.allow_custom_amount && (
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 px-3 py-1 bg-surface-100 dark:bg-white/10 rounded-lg text-xs font-bold text-surface-500 dark:text-surface-400">
                        Fixed
                      </div>
                    )}
                  </div>
                </div>

                {!emailLocked ? (
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-surface-600 dark:text-surface-400 flex items-center gap-2">
                      <Mail className="w-4 h-4" /> Your Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.preventDefault()
                      }}
                      className="w-full rounded-2xl border border-surface-200 dark:border-white/10 bg-white dark:bg-white/5 px-6 py-4 text-lg text-surface-900 dark:text-white transition-all focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-brand-500/30"
                      placeholder="you@email.com"
                      required
                    />
                  </div>
                ) : null}

                {amount && Number(amount) > 0 && (
                  <div className="p-4 rounded-2xl bg-surface-50 dark:bg-white/[0.03] border border-surface-200/60 dark:border-white/5 space-y-3 animate-fade-in">
                    {(() => {
                      const feePercent =
                        typeof link?.processing_fee_percent === 'number' &&
                        Number.isFinite(link.processing_fee_percent)
                          ? link.processing_fee_percent
                          : 0
                      const feeAmount = (Number(amount) * feePercent) / 100
                      const totalPayable = Number(amount) + feeAmount
                      return (
                        <>
                          <div className="flex justify-between text-sm text-surface-600 dark:text-surface-400">
                            <span>Base amount</span>
                            <span className="font-medium text-surface-800 dark:text-surface-200">
                              {link?.currency?.toUpperCase()} {Number(amount).toFixed(2)}
                            </span>
                          </div>
                          {feePercent > 0 ? (
                            <div className="flex justify-between text-sm text-surface-600 dark:text-surface-400">
                              <span>Card Processing Surcharge</span>
                              <span className="font-medium text-surface-800 dark:text-surface-200">
                                {link?.currency?.toUpperCase()} {feeAmount.toFixed(2)}
                              </span>
                            </div>
                          ) : null}
                          <div className="border-t border-surface-200 dark:border-white/10 pt-3 flex justify-between text-base font-bold text-surface-900 dark:text-white">
                            <span>Total payable</span>
                            <span className="text-brand-600 dark:text-brand-400">
                              {link?.currency?.toUpperCase()} {totalPayable.toFixed(2)}
                            </span>
                          </div>
                          {feePercent > 0 ? (
                            <p className="text-[11px] text-surface-500 dark:text-surface-400">
                              Card Processing Surcharge: {feePercent.toFixed(feePercent % 1 === 0 ? 0 : 2)}%
                            </p>
                          ) : null}
                        </>
                      )
                    })()}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !link}
                  className={cn(
                    'w-full h-16 rounded-2xl text-white text-xl font-bold transition-all flex items-center justify-center gap-3 group relative overflow-hidden',
                    !link
                      ? 'bg-surface-300 dark:bg-white/10 shadow-none cursor-not-allowed'
                      : submitting
                        ? 'bg-brand-600/80 cursor-wait shadow-brand-500/20'
                        : 'bg-brand-600 hover:bg-brand-700 shadow-xl shadow-brand-500/20 active:scale-[0.98]',
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  {submitting ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin text-white" />
                      Processing...
                    </>
                  ) : (
                    <>
                      Pay Now <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>
            )}

            <div className="mt-10 pt-6 border-t border-surface-100 dark:border-white/5 flex flex-wrap items-center justify-center gap-6">
              <div className="flex items-center gap-2 text-[10px] font-bold text-surface-400 dark:text-surface-500 tracking-widest">
                <CheckCircle2 className="w-4 h-4 text-green-500" /> 256-Bit SSL Secured
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold text-surface-400 dark:text-surface-500 tracking-widest">
                <CheckCircle2 className="w-4 h-4 text-green-500" /> Immediate Settle
              </div>
            </div>
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-surface-400 dark:text-surface-600 flex items-center justify-center gap-2">
          Powered by <span className="font-bold">Elite Pay</span> • Safe &amp; Efficient
        </p>
      </div>
    </div>
  )
}
