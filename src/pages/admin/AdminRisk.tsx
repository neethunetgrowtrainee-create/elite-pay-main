import React, { useEffect, useState } from 'react'
import { ShieldAlert, AlertTriangle, ShieldCheck, UserX, BarChart, History, Clock, Loader2 } from 'lucide-react'
import { adminApi } from '@/services/api'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

export function AdminRisk() {
  const [riskyUsers, setRiskyUsers] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRiskData()
  }, [])

  const fetchRiskData = async () => {
    try {
      setLoading(true)
      const [usersRes, logsRes] = await Promise.all([
        adminApi.listRiskyUsers(),
        adminApi.listFraudLogs()
      ])
      setRiskyUsers(usersRes.data)
      setLogs(logsRes.data)
    } catch (err) {
      toast.error('Failed to load risk intelligence')
    } finally {
      setLoading(false)
    }
  }

  const distribution = {
     low: 100 - (riskyUsers.length > 0 ? (riskyUsers.filter(u => u.risk_score > 30).length / Math.max(1, riskyUsers.length)) * 100 : 0),
     medium: riskyUsers.filter(u => u.risk_score > 30 && u.risk_score <= 60).length,
     high: riskyUsers.filter(u => u.risk_score > 60).length
  }

  if (loading) {
     return (
        <div className="flex items-center justify-center h-96">
           <Loader2 className="w-10 h-10 animate-spin text-red-500" />
        </div>
     )
  }

  return (
    <div className="space-y-10 animate-fade-in">
       <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Risk & Fraud Intel</h1>
        <p className="text-sm text-surface-400">Monitoring real-time Merchant behavioral anomalies and suspicious transaction patterns.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-2 space-y-8">
            <div className="flex items-center justify-between">
               <h3 className="text-lg font-bold">Flagged Entities (High Priority)</h3>
               <span className="text-xs text-brand-400 font-medium animate-pulse">Scanning Neural Patterns...</span>
            </div>

            <div className="space-y-4">
               {riskyUsers.length === 0 ? (
                 <div className="p-12 rounded-2xl bg-[#0d1124] border border-white/5 border-dashed text-center">
                    <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-4 opacity-20" />
                    <p className="text-sm text-surface-500 italic font-medium">No high-risk entities detected in current cycle.</p>
                 </div>
               ) : riskyUsers.map((user) => (
                 <div key={user.user_id} className="p-8 rounded-2xl bg-[#0d1124] border border-white/10 hover:border-red-500/40 transition-all duration-300 relative group overflow-hidden shadow-2xl">
                    <div className="flex items-start justify-between relative z-10">
                       <div className="flex items-start gap-4">
                          <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg', 
                            user.risk_level === 'BLOCKED' ? 'bg-red-500/20 text-red-500' : 'bg-amber-500/20 text-amber-500'
                          )}>
                             <ShieldAlert className="w-6 h-6" />
                          </div>
                          <div>
                             <p className="text-lg font-bold">{user.full_name || 'Anonymous Merchant'}</p>
                             <p className="text-xs text-brand-400 font-mono ">{user.user_id}</p>
                          </div>
                       </div>
                       <div className="text-right">
                          <div className="flex items-center gap-2 justify-end">
                             <span className="text-[10px] text-surface-500 font-black tracking-widest">Global Score</span>
                             <span className={cn('text-2xl font-black tabular-nums', 
                               user.risk_score > 80 ? 'text-red-500' : 'text-amber-500'
                             )}>{user.risk_score}/100</span>
                          </div>
                          <span className={cn('text-[10px] font-black px-2.5 py-1 rounded-lg mt-1 inline-block tracking-widest', 
                            user.risk_level === 'BLOCKED' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                          )}>
                             {user.risk_level}
                          </span>
                       </div>
                    </div>

                    <div className="mt-8 p-4 rounded-xl bg-white/5 border border-white/5 flex flex-col sm:flex-row sm:items-center gap-3">
                       <AlertTriangle className="w-4 h-4 text-brand-400" />
                       <p className="text-xs font-semibold text-surface-300 tracking-wide">
                         Last Evaluation: <span className="text-white">{new Date(user.last_risk_evaluation || user.createdAt).toLocaleString()}</span>
                       </p>
                    </div>

                    <div className="mt-6 pt-6 border-t border-white/5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                       <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                          <button className="h-10 px-6 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black tracking-widest hover:bg-white/10 transition-all">
                             View Behavior Log
                          </button>
                          <button className="h-10 px-6 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black tracking-widest hover:bg-white/10 transition-all">
                             Deep Audit
                          </button>
                       </div>
                       <button className={cn('h-10 px-8 rounded-xl font-black text-[10px] tracking-widest shadow-xl transition-all active:scale-95', 
                         user.risk_level === 'BLOCKED' ? 'bg-white text-black' : 'bg-red-500 text-white shadow-red-500/20'
                       )}>
                          {user.risk_level === 'BLOCKED' ? 'Release Freeze' : 'Deactivate Vault'}
                       </button>
                    </div>

                    {/* Gradient Overlay */}
                    <div className={cn('absolute inset-0 bg-gradient-to-br transition-all duration-300 opacity-0 group-hover:opacity-10 pointer-events-none', 
                      user.risk_level === 'BLOCKED' ? 'from-red-500 to-transparent' : 'from-amber-500 to-transparent'
                    )} />
                 </div>
               ))}
            </div>
         </div>

         {/* Distribution Summary */}
         <div className="space-y-8">
            <div className="p-8 rounded-3xl bg-[#0d1124] border border-white/10 shadow-2xl relative overflow-hidden group">
               <h3 className="text-lg font-bold mb-8">Risk Landscape</h3>
               <div className="space-y-6">
                  <div className="flex items-center justify-between">
                     <span className="text-xs font-black text-emerald-400 flex items-center gap-2 tracking-widest">
                        <ShieldCheck className="w-4 h-4" /> SECURE BASE
                     </span>
                     <span className="font-bold text-sm">Active</span>
                  </div>
                  <div className="flex items-center justify-between">
                     <span className="text-xs font-black text-amber-500 flex items-center gap-2 tracking-widest">
                        <AlertTriangle className="w-4 h-4" /> ELEVATED
                     </span>
                     <span className="font-bold text-sm">{distribution.medium} users</span>
                  </div>
                  <div className="flex items-center justify-between">
                     <span className="text-xs font-black text-red-500 flex items-center gap-2 tracking-widest">
                        <UserX className="w-4 h-4" /> CRITICAL
                     </span>
                     <span className="font-bold text-sm">{distribution.high} users</span>
                  </div>
               </div>

               <div className="h-2 w-full bg-white/5 rounded-full mt-10 flex overflow-hidden p-0.5">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: '70%' }} />
                  <div className="h-full bg-amber-500 rounded-full mx-0.5" style={{ width: '20%' }} />
                  <div className="h-full bg-red-500 rounded-full" style={{ width: '10%' }} />
               </div>
               
               <div className="absolute -top-20 -right-20 w-40 h-40 bg-brand-500/5 blur-[80px] group-hover:bg-brand-500/10 transition-all duration-700" />
            </div>

            <div className="p-8 rounded-3xl bg-[#0d1124] border border-white/10 shadow-2xl relative overflow-hidden group">
               <h3 className="text-lg font-bold mb-8">Risk Intel Stream</h3>
               <div className="space-y-5">
                  {logs.length === 0 ? (
                    <p className="text-xs text-surface-600 italic">No historical threats detected in memory.</p>
                  ) : logs.map(log => (
                    <div key={log._id} className="flex items-start gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all">
                       <Clock className="w-4 h-4 text-surface-500 mt-0.5" />
                       <div className="flex-1">
                          <p className="text-[11px] font-black tracking-wider text-surface-200">{log.rule_triggered?.replace('_', ' ') || 'Anomaly detected'}</p>
                          <p className="text-[10px] text-surface-500 mt-1 font-medium">{log.user_id?.full_name || 'System Entity'}</p>
                          <div className={cn('text-[10px] font-black mt-2 inline-block px-2 py-0.5 rounded-md bg-red-500/10 text-red-400')}>
                            +{log.risk_score_added} Impact
                          </div>
                       </div>
                    </div>
                  ))}
               </div>
            </div>
         </div>
      </div>
    </div>
  )
}
