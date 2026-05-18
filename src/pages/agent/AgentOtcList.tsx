import React, { useEffect, useState } from 'react'
import { MapPin, Clock, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { otcApi } from '@/services/api'
import toast from 'react-hot-toast'

export function AgentOtcList() {
  const [filter, setFilter] = useState('all')
  const [tasks, setTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let ok = true
    otcApi
      .myTasks()
      .then((res) => {
        if (!ok) return
        setTasks(Array.isArray(res.data) ? res.data : [])
      })
      .catch(() => {
        if (!ok) return
        toast.error('Failed to load OTC tasks')
        setTasks([])
      })
      .finally(() => {
        if (ok) setLoading(false)
      })
    return () => {
      ok = false
    }
  }, [])

  const normalized = (s: string) => s?.toLowerCase().replace(/_/g, '') || ''
  const filteredTasks = tasks.filter((t) => {
    if (filter === 'all') return true
    return normalized(t.status) === filter.replace(/_/g, '')
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20">
        <Loader2 className="h-10 w-10 animate-spin text-brand-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in px-1 sm:px-0">
      <div className="flex flex-col gap-1 sm:gap-2">
        <h1 className="text-xl sm:text-3xl font-black tracking-tighter leading-none">Operations Log</h1>
        <p className="text-[10px] sm:text-sm text-surface-500 font-black tracking-widest opacity-60">
          Active field missions & deliveries
        </p>
      </div>

      <div className="flex flex-wrap gap-2 overflow-x-auto pb-4 sticky top-0 bg-surface-50 dark:bg-[#060818] z-10 pt-4 border-b border-white/5">
        <FilterButton active={filter === 'all'} onClick={() => setFilter('all')} label="All" />
        <FilterButton active={filter === 'agentassigned'} onClick={() => setFilter('agent_assigned')} label="New" />
        <FilterButton active={filter === 'onroute'} onClick={() => setFilter('on_route')} label="On route" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:gap-6">
        {filteredTasks.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-12 text-center text-surface-500">
            No OTC tasks assigned to you yet.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <Link
              to={`/agent/otc/${task.withdrawal_id}`}
              key={task.withdrawal_id}
              className="p-4 sm:p-8 rounded-[1.5rem] sm:rounded-4xl bg-white/[0.03] border border-white/5 hover:border-brand-500/40 transition-all duration-300 relative group overflow-hidden shadow-2xl"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 relative z-10">
                <div className="flex items-start gap-3 sm:gap-5">
                  <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center font-black text-sm sm:text-xl shadow-lg shadow-brand-500/20">
                    OTC
                  </div>
                  <div>
                    <p className="text-[9px] font-black tracking-widest text-brand-400 uppercase">
                      {task.withdrawal_id?.slice(0, 12)}…
                    </p>
                    <h3 className="text-base sm:text-xl font-bold mt-0.5 sm:mt-1">Cash payout</h3>
                    <div className="flex items-center gap-3 mt-1 sm:mt-2">
                      <p className="text-[10px] sm:text-xs text-surface-500 flex items-center gap-1 font-bold tracking-wider">
                        <MapPin className="w-3 h-3 text-brand-500/50" /> OTC / meet merchant
                      </p>
                      <p className="text-[10px] sm:text-xs text-surface-500 flex items-center gap-1 font-bold tracking-wider">
                        <Clock className="w-3 h-3 text-brand-500/50" />
                        {formatDate(task.updated_at || task.created_at || new Date().toISOString())}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center pt-3 sm:pt-0 border-t sm:border-t-0 border-white/5 gap-3">
                  <p className="text-lg sm:text-2xl font-black tabular-nums">
                    {task.amount_cents != null
                      ? formatCurrency(task.amount_cents / 100, task.currency || 'USD')
                      : '—'}
                  </p>
                  <span
                    className={cn(
                      'text-[8px] sm:text-[10px] font-black px-2.5 py-1 rounded-lg tracking-widest border border-white/5',
                      task.status === 'COMPLETED'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-brand-500/10 text-brand-400 border-brand-500/20',
                    )}
                  >
                    {(task.status || '').replace(/_/g, ' ')}
                  </span>
                </div>
              </div>
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/5 blur-[50px] rounded-full pointer-events-none" />
            </Link>
          ))
        )}
      </div>
    </div>
  )
}

function FilterButton({
  active,
  label,
  onClick,
}: {
  active: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border shrink-0',
        active ? 'bg-brand-500 text-white border-brand-500' : 'bg-white/5 text-surface-400 border-white/5',
      )}
    >
      {label}
    </button>
  )
}
