import React, { useEffect, useState } from 'react'
import { ClipboardList, MapPin, Clock, CheckCircle2, ArrowRight, TrendingUp, Zap, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn, formatCurrency } from '@/lib/utils'
import { paymentsApi } from '@/services/api'
import { normalizePayment, type PaymentRecord } from '@/lib/liveData'

import { MobilePageHeader } from '@/components/layout/MobilePageHeader'

export function AgentDashboard() {
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [tasks, setTasks] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
       try {
          const [pRes, tRes] = await Promise.all([
             paymentsApi.getAll(),
             import('@/services/api').then(m => m.otcApi.myTasks())
          ])
          if (Array.isArray(pRes.data)) setPayments(pRes.data.map(normalizePayment))
          if (Array.isArray(tRes.data)) setTasks(tRes.data)
       } catch (e) {
          console.error(e)
       } finally {
          setIsLoading(false)
       }
    }
    fetchData()
  }, [])

  const stats = [
    { name: 'Total Missions', value: tasks.length.toString(), icon: ClipboardList, color: 'text-indigo-400' },
    { name: 'Completed', value: tasks.filter(p => p.status === 'completed').length.toString(), icon: CheckCircle2, color: 'text-emerald-400' },
    { name: 'On Route', value: tasks.filter(p => p.status === 'on_route').length.toString(), icon: Clock, color: 'text-amber-400' },
    { name: 'Active Volume', value: formatCurrency(tasks.reduce((acc, p) => acc + (p.status !== 'completed' ? (p.amount_cents || 0) / 100 : 0), 0), 'USD'), icon: TrendingUp, color: 'text-brand-400' },
  ]

  const activeTasks = tasks.slice(0, 4)

  return (
    <div className="space-y-6 sm:space-y-10 animate-fade-in px-1 sm:px-0">
      <MobilePageHeader 
        title="OTC MISSIONS" 
        subtitle="Fleet Intelligence Operations" 
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((item) => {
          const Icon = item.icon
          return (
            <div key={item.name} className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white/[0.03] border border-white/5 shadow-2xl relative overflow-hidden group hover:border-brand-500/40 transition-all duration-300">
              <div className={cn('w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white/5 flex items-center justify-center mb-3 sm:mb-4', item.color)}>
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <p className="text-[8px] sm:text-[10px] font-black text-surface-500 tracking-widest leading-none mb-1.5">{item.name}</p>
              <h3 className="text-lg sm:text-2xl font-black tabular-nums leading-none tracking-tight">{item.value}</h3>
              
              <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
            </div>
          )
        })}
      </div>

      <div className="space-y-6">
         <div className="flex items-center justify-between">
            <h3 className="text-lg font-black tracking-tight">Your Recent Missions</h3>
            <Link to="/agent/tasks" className="text-xs font-bold text-brand-400 tracking-widest hover:underline">View All</Link>
         </div>
         
         {isLoading ? (
           <div className="flex items-center justify-center p-12">
              <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
           </div>
         ) : activeTasks.length === 0 ? (
           <div className="p-12 text-center rounded-3xl border border-dashed border-white/5 bg-white/[0.02]">
              <p className="text-sm font-medium text-surface-500 tracking-widest ">No active missions assigned</p>
           </div>
         ) : (
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {activeTasks.map((task: any) => (
                 <Link to={`/agent/otc/${task.withdrawal_id}`} key={task.withdrawal_id} className="p-5 sm:p-6 rounded-[2rem] sm:rounded-3xl bg-[#0a0c20] border border-white/5 hover:border-brand-500/40 transition-all duration-300 group shadow-2xl relative overflow-hidden">
                    <div className="flex items-start justify-between relative z-10">
                       <div className="space-y-1 sm:space-y-2 flex-1 pb-1">
                          <div className="flex items-center gap-2">
                             <Zap className="w-3 h-3 text-brand-500 animate-pulse" />
                             <p className="text-[9px] sm:text-xs font-black text-brand-400 tracking-widest">{task.withdrawal_id?.slice(-12).toUpperCase()}</p>
                          </div>
                          <h4 className="text-base sm:text-lg font-bold leading-tight tracking-tight text-white group-hover:text-brand-400 transition-colors">Mission: {task._id?.slice(-6).toUpperCase()}</h4>
                          <p className="text-[9px] sm:text-xs text-surface-500 flex items-center gap-1.5 tracking-widest font-black">
                             <MapPin className="w-3 h-3 text-brand-500/50" /> Ready for Field
                          </p>
                       </div>
                       <div className="text-right shrink-0">
                          <p className="text-lg sm:text-xl font-black tabular-nums text-white">{formatCurrency((task.amount_cents || 0) / 100, 'USD')}</p>
                          <span className={cn('text-[8px] sm:text-[10px] font-black px-2.5 py-1 rounded-lg mt-2 inline-block tracking-tighter sm:tracking-widest border border-white/5', 
                            task.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-brand-500/10 text-brand-400 border-brand-500/20'
                          )}>{task.status.replace(/_/g, ' ')}</span>
                       </div>
                    </div>
                    <div className="absolute top-0 right-0 w-24 h-24 bg-brand-500/5 blur-[40px] rounded-full pointer-events-none" />
                 </Link>
               ))}
            </div>
         )}
      </div>
    </div>
  )
}
