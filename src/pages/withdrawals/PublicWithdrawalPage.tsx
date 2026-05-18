import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { withdrawalLinksApi } from '@/services/api'
import { formatCurrency } from '@/lib/utils'
import { Wallet, Landmark, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { LoadingButton } from '@/components/ui/LoadingButton'
import toast from 'react-hot-toast'

export default function PublicWithdrawalPage() {
  const { slug } = useParams()
  const [link, setLink] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [formData, setFormData] = useState<Record<string, string>>({})

  useEffect(() => {
    if (slug) fetchLink()
  }, [slug])

  const fetchLink = async () => {
    try {
      const res = await withdrawalLinksApi.getPublic(slug!)
      setLink(res.data)
    } catch (err) {
      toast.error('Withdrawal link not found or inactive')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        ...formData,
        amount_cents: link.amount_cents > 0 ? link.amount_cents : Math.round(Number(formData.amount) * 100),
      }
      await withdrawalLinksApi.submit(slug!, payload)
      setSuccess(true)
      toast.success('Withdrawal request submitted!')
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit request')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d102a] flex items-center justify-center">
         <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    )
  }

  if (!link && !loading) {
    return (
      <div className="min-h-screen bg-[#0d102a] flex flex-col items-center justify-center p-6 text-center">
         <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
         <h1 className="text-2xl font-bold text-white">Link Invalid</h1>
         <p className="text-surface-500 mt-2">This withdrawal link is no longer active or does not exist.</p>
      </div>
    )
  }

  if (success) {
     return (
        <div className="min-h-screen bg-[#0d102a] flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in-95 duration-500">
           <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6 border border-emerald-500/20 shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="w-10 h-10 text-emerald-500" />
           </div>
           <h1 className="text-2xl font-bold text-white uppercase tracking-tighter">Request Submitted!</h1>
           <p className="text-surface-500 mt-4 max-w-sm font-medium">
             Your withdrawal request for <b>{formatCurrency((link.amount_cents || Math.round(Number(formData.amount)*100))/100, link.currency)}</b> has been sent to the merchant for approval.
           </p>
           <div className="mt-10 p-6 glass-card border-white/5 max-w-sm w-full">
              <p className="text-[10px] font-black text-brand-500 uppercase tracking-widest mb-2">What's Next?</p>
              <p className="text-xs text-surface-400">The merchant will review your request and process the payout via your chosen method.</p>
           </div>
        </div>
     )
  }

  return (
    <div className="min-h-screen bg-[#0d102a] flex items-center justify-center p-6 font-['Inter']">
       <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="text-center mb-10">
             <div className="inline-flex p-3 bg-brand-500/10 rounded-2xl border border-brand-500/20 mb-4">
                <Wallet className="w-8 h-8 text-brand-500" />
             </div>
             <h1 className="text-2xl font-bold text-white tracking-tight">{link.title}</h1>
             <p className="text-sm text-surface-500 mt-2">Elite Pay Payout Portal</p>
          </div>

          <div className="glass-card p-8 border-white/5 shadow-2xl relative overflow-hidden group">
             <div className="absolute top-0 left-0 w-1 h-full bg-brand-500" />
             
             <div className="mb-8 p-4 rounded-2xl bg-brand-500/5 border border-brand-500/10 text-center">
                <p className="text-[10px] font-black text-brand-500 uppercase tracking-widest mb-1">Status</p>
                <div className="flex items-center justify-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                   <span className="text-lg font-bold text-white uppercase tracking-tighter">Ready for Request</span>
                </div>
             </div>

             <form onSubmit={handleSubmit} className="space-y-6">
                {link.amount_cents === 0 && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-surface-500 tracking-widest ml-1 uppercase">Withdrawal Amount (USD)</label>
                    <input 
                      type="number"
                      required
                      placeholder="0.00"
                      onChange={(e) => setFormData({...formData, amount: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-500/50 text-white font-medium"
                    />
                  </div>
                )}

                {link.custom_fields?.map((field: any) => (
                  <div key={field.key} className="space-y-2">
                    <label className="text-[10px] font-black text-surface-500 tracking-widest ml-1 uppercase">
                       {field.label} {field.required && <span className="text-brand-500">*</span>}
                    </label>
                    <input 
                      type={field.type === 'email' ? 'email' : field.type === 'number' ? 'number' : 'text'}
                      required={field.required}
                      placeholder={`Enter ${field.label.toLowerCase()}`}
                      onChange={(e) => setFormData({...formData, [field.key]: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-500/50 text-white font-medium transition-all hover:bg-white/10"
                    />
                  </div>
                ))}

                <LoadingButton 
                  type="submit"
                  loading={submitting}
                  loadingText="Submitting..."
                  className="w-full py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-bold text-xs tracking-widest shadow-xl shadow-brand-500/20 active:scale-95 transition-all mt-4 uppercase"
                >
                  Request Payout {link.amount_cents > 0 ? formatCurrency(link.amount_cents/100, link.currency) : ''}
                </LoadingButton>

                <p className="text-[9px] text-center text-surface-600 font-medium uppercase tracking-widest mt-6">
                   Secured by Elite Pay Infrastructure
                </p>
             </form>
          </div>
       </div>
    </div>
  )
}
