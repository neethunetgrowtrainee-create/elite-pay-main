import { Link, Navigate, useSearchParams } from 'react-router-dom'

export function CheckoutCompatPage() {
  const [searchParams] = useSearchParams()
  const slug = String(searchParams.get('slug') || '').trim()
  const hasPaymentRef = ['id', 'payment_id', 'transaction_id'].some((key) =>
    Boolean(String(searchParams.get(key) || '').trim()),
  )

  if (slug) {
    const next = new URLSearchParams(searchParams)
    next.delete('slug')
    const suffix = next.toString()
    return <Navigate to={`/pay-link/${encodeURIComponent(slug)}${suffix ? `?${suffix}` : ''}`} replace />
  }

  if (hasPaymentRef) {
    return <Navigate to={`/checkout/success?${searchParams.toString()}`} replace />
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0e27] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-[28px] border border-surface-200 dark:border-white/10 bg-white dark:bg-white/5 p-8 text-center space-y-4 shadow-xl">
        <h1 className="text-2xl font-black text-surface-900 dark:text-white">Checkout link needs updating</h1>
        <p className="text-sm text-surface-500 dark:text-surface-400 leading-relaxed">
          This merchant integration is pointing customers to a legacy ElitePay checkout path. Please
          use the pay-link URL or the API returned <code className="font-mono">checkout_url</code>.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-2xl bg-brand-600 px-6 py-3 text-sm font-bold text-white hover:bg-brand-700 transition-all"
        >
          Return Home
        </Link>
      </div>
    </div>
  )
}
