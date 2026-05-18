import React, { useEffect, useState } from 'react'
import { 
  Phone, 
  MapPin, 
  ArrowLeft, 
  Camera, 
  CheckCircle2, 
  Truck, 
  UserCheck, 
  Zap,
  ChevronRight,
  Loader2,
  AlertCircle
} from 'lucide-react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { cn, formatCurrency } from '@/lib/utils'
import { otcApi, storageApi } from '@/services/api'
import { toast } from 'react-hot-toast'

const STEPS = [
  { id: 'OTC_REQUESTED', label: 'Requested', icon: Clock },
  { id: 'AGENT_ASSIGNED', label: 'Assigned', icon: UserCheck },
  { id: 'USER_CONFIRMED', label: 'Confirmed by User', icon: Zap },
  { id: 'PICKED_UP', label: 'Cash Picked Up', icon: Truck },
  { id: 'ON_ROUTE', label: 'Out for Delivery', icon: Zap },
  { id: 'DELIVERED', label: 'Handed Over', icon: CheckCircle2 },
  { id: 'COMPLETED', label: 'Mission Completed', icon: CheckCircle2 },
]

function Clock(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}

export function AgentOtcDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [withdrawal, setWithdrawal] = useState<any>(null)
  const [otc, setOtc] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [proofUrl, setProofUrl] = useState('')

  useEffect(() => {
    if (id) fetchDetails()
  }, [id])

  const fetchDetails = async () => {
    try {
      setLoading(true)
      const res = await otcApi.getDetail(id!)
      setWithdrawal(res.data.withdrawal)
      setOtc(res.data.otc)
      if (res.data.otc?.proof_url) setProofUrl(res.data.otc.proof_url)
    } catch (e) {
      console.error(e)
      toast.error('Failed to load transaction details')
    } finally {
      setLoading(false)
    }
  }

  const handleNextStep = async () => {
    const currentIndex = STEPS.findIndex(s => s.id === otc.status)
    const nextStep = STEPS[currentIndex + 1]
    
    if (!nextStep) return

    const hasProof = proofUrl || otc?.proof_url
    if (nextStep.id === 'DELIVERED' && !hasProof) {
      toast.error('Take a photo proof before delivery!')
      return
    }

    try {
      setActionLoading(true)
      await otcApi.updateStatus(id!, nextStep.id)
      toast.success(`Moved to ${nextStep.label}`)
      fetchDetails()
    } catch (e) {
      toast.error('Failed to update status')
    } finally {
      setActionLoading(false)
    }
  }

  const handleUploadProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setActionLoading(true)
      const res = await storageApi.uploadFile(file)
      const realUrl = res.data.url
      
      await otcApi.uploadProof(id!, realUrl)
      setProofUrl(realUrl)
      toast.success('Proof uploaded successfully')
    } catch (err: any) {
      console.error('Upload failed', err)
      toast.error('Failed to upload proof. Please try again.')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
       <div className="flex items-center justify-center p-20">
          <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
       </div>
    )
  }

  const currentStepIndex = STEPS.findIndex(s => s.id === otc?.status) || 0
  const currentStep = STEPS[currentStepIndex]
  const isLast = currentStepIndex === STEPS.length - 1
  const isDelivered = otc?.status === 'DELIVERED'

  return (
    <div className="space-y-8 pb-32">
      <div className="flex items-center gap-3 sm:gap-4 px-1">
        <button onClick={() => navigate(-1)} className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-white/5 hover:bg-white/10 transition-all border border-white/5 active:scale-90">
           <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <div>
           <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-none uppercase">{id?.slice(0, 12)}</h1>
           <p className="text-[9px] sm:text-[10px] text-brand-400 font-bold tracking-widest mt-0.5 sm:mt-1">Operational Flow</p>
        </div>
      </div>

      <div className="p-5 sm:p-8 rounded-[2rem] sm:rounded-4xl bg-gradient-to-br from-[#0a0c20] to-[#0d1637] border border-white/5 shadow-2xl relative overflow-hidden">
         <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-4 sm:space-y-4">
               <div className="flex items-center gap-3 sm:gap-4">
                  <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-2xl sm:rounded-3xl bg-brand-500 flex items-center justify-center rotate-[-5deg] shadow-lg shadow-brand-500/20">
                     <Zap className="w-5 h-5 sm:w-8 sm:h-8 text-white" />
                  </div>
                  <div>
                     <h2 className="text-base sm:text-2xl font-black tracking-tight leading-none text-white/90 truncate max-w-[200px] sm:max-w-none">Merchant: {withdrawal?.user_id?.slice(0, 8)}</h2>
                     <p className="text-[10px] sm:text-xs text-surface-500 mt-1 font-black flex items-center gap-1.5 tracking-widest">
                        <MapPin className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-brand-500/50" />{' '}
                        {otc?.meet_point || 'Meet point — confirm with merchant / admin'}
                     </p>
                  </div>
               </div>
               <div className="flex items-center gap-6 sm:gap-10 pt-1 sm:pt-2">
                  <div className="flex flex-col">
                     <span className="text-[8px] sm:text-[10px] text-surface-500 font-black tracking-widest mb-0.5">Payout</span>
                     <span className="text-xl sm:text-3xl font-black tracking-tighter tabular-nums text-emerald-400">
                        {formatCurrency((withdrawal?.amount_cents || 0) / 100, withdrawal?.currency || 'USD')}
                     </span>
                  </div>
                  <div className="flex flex-col border-l border-white/10 pl-6 sm:pl-10">
                     <span className="text-[8px] sm:text-[10px] text-surface-500 font-black tracking-widest mb-0.5">Mode</span>
                     <span className="text-sm sm:text-lg font-black text-brand-400 tracking-tighter sm:tracking-normal">OTC Cash</span>
                  </div>
               </div>
            </div>
         </div>
         <div className="absolute top-0 right-0 w-48 sm:w-64 h-48 sm:h-64 bg-brand-500/5 blur-[80px] rounded-full pointer-events-none" />
      </div>

      <div className="relative space-y-6 sm:space-y-8 pl-10 sm:pl-12 before:absolute before:left-5 sm:left-6 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/5 before:opacity-30 px-1">
        {STEPS.map((step, index) => {
           const Icon = step.icon
           const completed = index < currentStepIndex
           const active = index === currentStepIndex
           return (
              <div key={step.id} className={cn('relative transition-all duration-500', active ? 'scale-105' : 'opacity-30 filter grayscale-[0.8]')}>
                 <div className={cn('absolute -left-10 sm:-left-12 top-0 w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center border-2', 
                    active ? 'bg-brand-500 border-brand-400 shadow-xl shadow-brand-500/20' : completed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-white/5 border-white/10 text-surface-600'
                 )}>
                    {completed ? <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" /> : <Icon className="w-5 h-5 sm:w-6 sm:h-6" />}
                 </div>
                 <div className="flex flex-col pt-1 sm:pt-1">
                    <p className={cn('text-base sm:text-lg font-black tracking-tight leading-none', active ? 'text-white' : completed ? 'text-emerald-400/80' : 'text-surface-600')}>{step.label}</p>
                    {active && <p className="text-[8px] sm:text-[10px] text-brand-500 font-black tracking-[0.2em] mt-1">Live Status</p>}
                 </div>
              </div>
           )
        })}
      </div>

      <div className="fixed bottom-0 inset-x-0 p-6 bg-gradient-to-t from-surface-50 dark:from-[#060818] to-transparent z-50 lg:pl-[240px] pointer-events-none">
         <div className="max-w-md mx-auto pointer-events-auto space-y-4">
            {(otc?.status === 'ON_ROUTE' || otc?.status === 'PICKED_UP') && !proofUrl && (
              <div className="w-full">
                <input
                  type="file"
                  id="proof-upload"
                  className="hidden"
                  accept="image/*"
                  capture="environment"
                  onChange={handleUploadProof}
                  disabled={actionLoading}
                />
                <label 
                  htmlFor="proof-upload"
                  className="w-full h-14 rounded-2xl bg-indigo-500 text-white font-black flex items-center justify-center gap-3 shadow-xl cursor-pointer hover:bg-indigo-600 transition-all"
                >
                   {actionLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Camera className="w-6 h-6" /> Take Proof Photo</>}
                </label>
              </div>
            )}
            {!isLast && !isDelivered && (
              <button disabled={actionLoading} onClick={handleNextStep} className={cn('w-full h-18 rounded-3xl flex items-center justify-center gap-4 font-black tracking-widest shadow-2xl transition-all active:scale-95', actionLoading ? 'bg-white/10 text-surface-500' : 'bg-brand-500 text-white')}>
                 {actionLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <>Mark {STEPS[currentStepIndex + 1].label} <ChevronRight className="w-6 h-6" /></>}
              </button>
            )}
            {isDelivered && (
               <div className="p-8 rounded-4xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-center font-black tracking-widest animate-pulse">
                  Waiting for Customer Confirmation...
               </div>
            )}
            {otc?.status === 'COMPLETED' && (
               <div className="p-8 rounded-4xl bg-emerald-500 text-white text-center font-black tracking-widest">
                  Mission Accomplished
               </div>
            )}
         </div>
      </div>
    </div>
  )
}

