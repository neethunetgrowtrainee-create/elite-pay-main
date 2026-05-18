import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { paymentLinksApi } from '@/services/api'
import { CheckCircle2, ShieldCheck, Wallet, ArrowRight, Loader2, Copy, Zap, Info } from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { toast } from 'react-hot-toast'

export function TronCheckout() {
  const { paymentId } = useParams()
  const navigate = useNavigate()
  const [payment, setPayment] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(false)
  const [timeLeft, setTimeLeft] = useState(3600) // 1 hour
  const [lastCheck, setLastCheck] = useState<Date>(new Date())

  useEffect(() => {
    if (paymentId) {
      fetchPayment()
      // Start polling
      const poll = setInterval(async () => {
        try {
          const res = await paymentLinksApi.getPublicStatus(paymentId!)
          const p = res.data
          setPayment(p)
          setLastCheck(new Date())
          
          if (p.status === 'completed' || p.status === 'success') {
            clearInterval(poll)
            toast.success('Funds detected! Redirecting...')
            handleRedirect(p)
          }
        } catch (e) {
          // Ignore polling errors
        }
      }, 5000)

      return () => clearInterval(poll)
    }
  }, [paymentId])

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const handleRedirect = (p: any) => {
    const redirect = p?.metadata?.redirect_url
    const successQs = `?id=${encodeURIComponent(paymentId!)}`
    if (redirect) {
      try {
        const u = new URL(redirect, window.location.origin)
        u.searchParams.set('id', paymentId!)
        window.location.href = u.toString()
      } catch {
        window.location.href = `${redirect}${redirect.includes('?') ? '&' : '?'}id=${encodeURIComponent(paymentId!)}`
      }
    } else {
      navigate(`/checkout/success${successQs}`)
    }
  }

  const fetchPayment = async () => {
    try {
      setLoading(true)
      const res = await paymentLinksApi.getPublicStatus(paymentId!)
      setPayment(res.data)
    } catch (err) {
      toast.error('Payment not found')
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard')
  }

  const handleConfirmPayment = async () => {
    if (!paymentId) return
    setVerifying(true)
    try {
      const email = payment?.metadata?.email as string | undefined
      const res = await paymentLinksApi.confirmPublicCheckout(paymentId, email ? { email } : undefined)
      toast.success('Funds found on-chain!')
      handleRedirect(res.data)
    } catch (err: any) {
      toast.error(err.message || 'Payment not detected yet. Please ensure you sent the correct amount.')
    } finally {
      setVerifying(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050614] flex items-center justify-center p-6 text-white text-center">
        <div className="space-y-4">
           <Loader2 className="w-12 h-12 animate-spin text-brand-500 mx-auto" />
           <p className="text-sm font-bold tracking-widest text-surface-500">Initializing Secure Gateway...</p>
        </div>
      </div>
    )
  }

  if (!payment) return null

  const tronAddress =
    payment?.metadata?.tron_address ||
    payment?.metadata?.deposit_address ||
    payment?.metadata?.address ||
    ''

  const amountToPay = (payment.fee_breakdown?.final_payment_amount_cents || payment.amount_cents) / 100

  return (
    <div className="min-h-[100dvh] bg-[#050614] flex flex-col items-center justify-center p-4 sm:p-6 text-white overflow-x-hidden">
      <div className="w-full max-w-lg relative animate-fade-in py-8">
         {/* Branding */}
         <div className="flex justify-center mb-6 sm:mb-8">
            <div className="flex items-center gap-2 px-4 py-2 bg-white/5 backdrop-blur-md rounded-full border border-white/10 shadow-lg shadow-black/20">
              <ShieldCheck className="w-4 h-4 text-brand-500" />
              <span className="text-[10px] font-black tracking-widest uppercase">Elite Secure Checkout</span>
            </div>
         </div>

         <div className="p-6 sm:p-10 rounded-[2.5rem] bg-[#0d102a] border border-white/10 shadow-3xl relative overflow-hidden group">
            <div className="relative z-10 space-y-6 sm:space-y-8">
               <div className="flex items-center justify-between">
                  <div>
                     <p className="text-[10px] font-black text-surface-500 tracking-widest">Amount to Pay</p>
                     <h2 className="text-2xl sm:text-3xl font-black mt-1 tracking-tighter">
                        {formatCurrency(amountToPay, payment.currency)}
                     </h2>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-brand-500/10 flex items-center justify-center text-brand-500 border border-brand-500/20">
                     <Wallet className="w-6 h-6" />
                  </div>
               </div>

               {/* Mobile Optimized QR Section */}
               <div className="p-4 sm:p-6 rounded-3xl bg-white/[0.03] border border-white/5 flex flex-col items-center gap-6">
                  <div className="bg-white p-3 rounded-2xl shadow-2xl relative">
                     {tronAddress ? (
                       <img
                         src={`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=tron:${tronAddress}?amount=${amountToPay}`}
                         alt="QR Code"
                         className="w-32 h-32 sm:w-40 sm:h-40"
                       />
                     ) : (
                       <div className="w-32 h-32 sm:w-40 sm:h-40 flex items-center justify-center text-[10px] text-surface-500 font-bold text-center px-4 leading-tight">
                         TRON address unavailable
                       </div>
                     )}
                     <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center border-4 border-[#0d102a] shadow-lg">
                        <Zap className="w-3 h-3 text-white" />
                     </div>
                  </div>
                  <div className="text-center">
                     <p className="text-[10px] font-black text-brand-500 tracking-[0.2em] mb-1">Transfer USDT (TRC-20)</p>
                     <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-surface-500 uppercase">
                        <span className="w-1.5 h-1.5 rounded-full bg-surface-500" />
                        Expires in: <span className="text-white font-mono">{formatTime(timeLeft)}</span>
                     </div>
                  </div>
               </div>

               <div className="space-y-4">
                  <div>
                     <label className="text-[10px] font-black text-surface-500 tracking-widest ml-1 mb-2 block">Deposit Address</label>
                     <div className="flex items-center gap-2 p-3 sm:p-4 rounded-2xl bg-black/40 border border-white/5 group/addr active:bg-black/60 transition-colors">
                      <code className="flex-1 text-[11px] sm:text-xs text-brand-400 font-mono break-all leading-tight">
                         {tronAddress || 'WAITING_FOR_ROUTING...'}
                      </code>
                        <button 
                          onClick={() => handleCopy(tronAddress)}
                          className="p-3 sm:p-2 transition-all hover:text-brand-500 text-surface-500 active:scale-90 bg-white/5 sm:bg-transparent rounded-lg"
                        disabled={!tronAddress}
                        >
                           <Copy className="w-4 h-4" />
                        </button>
                     </div>
                  </div>
               </div>

                <div className="flex flex-col items-center gap-2">
                   <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span className="text-[9px] font-black tracking-widest text-emerald-500 uppercase">Live Detection Active</span>
                   </div>
                   <p className="text-[8px] text-surface-600 font-bold uppercase tracking-tight">Last sync: {lastCheck.toLocaleTimeString()}</p>
                </div>

                <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex items-start gap-4">
                   <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                   <p className="text-[9px] sm:text-[10px] text-surface-400 font-medium leading-relaxed uppercase">
                      ONLY send USDT via TRON (TRC-20). Any other network or token will result in **PERMANENT LOSS**.
                   </p>
                </div>

               {/* Large Mobile Friendly CTA */}
               <button 
                 disabled={verifying || !tronAddress}
                 onClick={handleConfirmPayment}
                 className={cn('w-full h-16 sm:h-18 rounded-[1.5rem] sm:rounded-3xl flex items-center justify-center gap-4 font-black transition-all transform active:scale-95 shadow-2xl tracking-widest text-sm', 
                   verifying || !tronAddress ? 'bg-white/10 text-surface-500' : 'bg-brand-500 text-white shadow-brand-500/30'
                 )}
               >
                  {verifying ? (
                    <>Processing <Loader2 className="w-5 h-5 animate-spin" /></>
                  ) : (
                    <>I have paid <ArrowRight className="w-5 h-5" /></>
                  )}
               </button>
            </div>

            {/* Decoration */}
            <div className="absolute top-0 right-0 w-[200px] sm:w-[300px] h-[200px] sm:h-[300px] bg-brand-500/5 blur-[80px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-[150px] sm:w-[200px] h-[150px] sm:h-[200px] bg-indigo-500/5 blur-[60px] pointer-events-none" />
         </div>

         <div className="mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-8 px-4">
            <div className="flex items-center gap-2 text-[9px] font-black text-surface-500 tracking-widest">
               <Zap className="w-3.5 h-3.5 text-brand-500" /> Auto-Confirm v3.0
            </div>
            <div className="flex items-center gap-2 text-[9px] font-black text-surface-500 tracking-widest">
                Multi-Sig Encrypted
            </div>
         </div>
      </div>
    </div>
  )
}
