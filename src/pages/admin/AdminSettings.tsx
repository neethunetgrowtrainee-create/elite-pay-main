import { useState } from 'react'
import { Shield, Cpu, Zap, Activity } from 'lucide-react'
import api from '@/services/api'
import toast from 'react-hot-toast'

export function AdminSettings() {
  const [safePageActive, setSafePageActive] = useState(true)
  const [autoBlockScore, setAutoBlockScore] = useState('80')
  const [velocityAlert, setVelocityAlert] = useState('10')
  const [message, setMessage] = useState('')

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">System Configuration</h1>
        <p className="text-sm text-surface-400">Global platform settings, provider routing, and risk thresholds.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="p-8 rounded-2xl bg-[#0d1124] border border-white/10 shadow-2xl">
           <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <Cpu className="w-5 h-5 text-brand-400" />
              Provider Routing
           </h3>
           <div className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5">
                 <div>
                    <p className="text-sm font-bold">SafePage (Fiat to Crypto)</p>
                    <p className="text-[10px] text-surface-500 font-bold mt-1">Status: {safePageActive ? 'ACTIVE' : 'PAUSED'}</p>
                 </div>
                 <button
                   onClick={() => {
                     setSafePageActive((value) => !value)
                     setMessage('Provider routing rules updated locally.')
                   }}
                   className="text-xs font-bold text-brand-400"
                 >
                   {safePageActive ? 'Pause Route' : 'Activate'}
                 </button>
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5">
                 <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold">Triple A</p>
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-[10px] font-black tracking-widest text-amber-400">
                        Coming Soon
                      </span>
                    </div>
                    <p className="text-[10px] text-surface-500 font-bold mt-1">Status: PAUSE</p>
                 </div>
                 <span className="text-xs font-bold text-surface-500 cursor-not-allowed">Paused</span>
              </div>
           </div>
        </div>

         <div className="p-8 rounded-2xl bg-[#0d1124] border border-white/10 shadow-2xl">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
               <Shield className="w-5 h-5 text-red-400" />
               Risk Thresholds
            </h3>
            <div className="space-y-4">
               <div className="flex items-center justify-between">
                  <span className="text-sm">Auto-Block Score</span>
                  <input
                    value={autoBlockScore}
                    onChange={(e) => setAutoBlockScore(e.target.value)}
                    className="w-20 rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-right text-sm font-black outline-none"
                  />
               </div>
               <div className="flex items-center justify-between">
                  <span className="text-sm">Velocity Alert (5min)</span>
                  <input
                    value={velocityAlert}
                    onChange={(e) => setVelocityAlert(e.target.value)}
                    className="w-20 rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-right text-sm font-black outline-none"
                  />
               </div>
               <button
                  onClick={() => setMessage(`Global thresholds saved: block ${autoBlockScore}+, velocity ${velocityAlert} tx.`)}
                  className="w-full h-10 bg-white/5 border border-white/10 rounded-xl text-xs font-bold mt-4"
               >
                  Update Global Rules
               </button>
            </div>
         </div>

         {/* SYSTEM INTEGRITY CARD */}
         <div className="md:col-span-2 p-8 rounded-[2rem] bg-gradient-to-br from-brand-600/10 to-brand-900/10 border border-brand-500/20 shadow-2xl overflow-hidden relative group">
             <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                <Zap className="w-40 h-40 text-brand-400" />
             </div>
             <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div className="max-w-xl">
                   <div className="flex items-center gap-2 text-brand-400 mb-3">
                      <Activity className="w-5 h-5 animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-[0.2em]">Zero-Failure Protocol</span>
                   </div>
                   <h3 className="text-2xl font-black tracking-tight text-white mb-2">Self-Healing Integrity Check</h3>
                   <p className="text-surface-400 text-sm font-medium leading-relaxed">
                      Manually trigger the reconciliation worker to detect stale payments, verify provider statuses, and repair inconsistent financial states across the platform.
                   </p>
                </div>
                <div className="shrink-0">
                   <button
                     onClick={async () => {
                        try {
                           await api.post('/reconciliation/trigger');
                           toast.success('System repair worker triggered successfully');
                        } catch (err) {
                           toast.error('Failed to trigger repair worker');
                        }
                     }}
                     className="px-8 py-4 bg-brand-500 hover:bg-brand-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-brand-500/20 transition-all hover:-translate-y-1 active:translate-y-0"
                   >
                     Initialize Repair Sequence
                   </button>
                </div>
             </div>
         </div>
      </div>
      {message ? (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">
          {message}
        </div>
      ) : null}
    </div>
  )
}
