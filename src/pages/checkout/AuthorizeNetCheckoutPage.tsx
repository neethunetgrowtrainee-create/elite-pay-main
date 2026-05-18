import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, Loader2 } from 'lucide-react'

const resolveHostedUrl = (mode: string) =>
  mode === 'sandbox'
    ? 'https://test.authorize.net/payment/payment'
    : 'https://accept.authorize.net/payment/payment'

export function AuthorizeNetCheckoutPage() {
  const [searchParams] = useSearchParams()
  const formRef = useRef<HTMLFormElement | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const token = useMemo(() => String(searchParams.get('token') || '').trim(), [searchParams])
  const mode = useMemo(() => {
    const raw = String(searchParams.get('mode') || '').trim().toLowerCase()
    return raw === 'sandbox' ? 'sandbox' : 'live'
  }, [searchParams])
  const paymentId = useMemo(() => String(searchParams.get('payment_id') || '').trim(), [searchParams])

  useEffect(() => {
    if (!token || submitted) return
    const timer = window.setTimeout(() => {
      formRef.current?.submit()
      setSubmitted(true)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [submitted, token])

  if (!token) {
    return (
      <div className="min-h-screen bg-[#060818] flex items-center justify-center p-4">
        <div className="max-w-md w-full glass-card p-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
          <h1 className="text-xl font-bold text-white">Checkout token missing</h1>
          <p className="text-sm text-surface-400">
            Elite Pay could not start the Authorize.Net hosted checkout for this payment.
          </p>
          {paymentId ? (
            <a
              href={`/checkout/success?id=${encodeURIComponent(paymentId)}`}
              className="inline-flex text-brand-400 font-semibold"
            >
              Open payment status
            </a>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#060818] flex items-center justify-center p-4">
      <div className="max-w-md w-full glass-card p-8 text-center space-y-5">
        <Loader2 className="w-10 h-10 animate-spin text-brand-500 mx-auto" />
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-white">Redirecting to secure checkout</h1>
          <p className="text-sm text-surface-400">
            We&apos;re opening the Authorize.Net hosted payment page now.
          </p>
        </div>

        <form ref={formRef} method="post" action={resolveHostedUrl(mode)} className="hidden">
          <input type="hidden" name="token" value={token} />
        </form>

        {!submitted ? (
          <p className="text-xs text-surface-500">If nothing happens, the redirect will start automatically.</p>
        ) : null}

        <button
          type="button"
          onClick={() => formRef.current?.submit()}
          className="w-full h-12 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold transition-all"
        >
          Continue to Payment
        </button>
      </div>
    </div>
  )
}
