import { useEffect, useState, useMemo } from 'react'
import { 
  Bell, 
  Search, 
  CheckCircle2, 
  ShieldAlert, 
  Info, 
  AlertCircle,
  Clock,
  BellRing,
  MoreVertical
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { readStoredNotifications, writeStoredNotifications, type StoredNotification } from '@/lib/localState'
import { notificationsApi } from '@/services/api'

const mapNotificationType = (eventType: string): StoredNotification['type'] => {
  if (eventType.includes('fraud')) return 'FRAUD'
  if (eventType.includes('withdrawal')) return 'WITHDRAWAL'
  if (eventType.includes('otc')) return 'OTC'
  if (eventType.includes('payment')) return 'PAYMENT'
  return 'SYSTEM'
}

export function NotificationsPage() {
  const [filter, setFilter] = useState('ALL')
  const [searchTerm, setSearchTerm] = useState('')
  const [notifications, setNotifications] = useState<StoredNotification[]>(readStoredNotifications())

  useEffect(() => {
    notificationsApi
      .getAll()
      .then(({ data }) => {
        if (Array.isArray(data)) {
          const mapped = data.map((item: any) => ({
            id: item.notification_id,
            type: mapNotificationType(String(item.event_type || 'system')),
            title: item.title,
            message: item.message,
            createdAt: item.created_at || item.updated_at || 'Recently',
            unread: !item.is_read,
          }))
          persistNotifications(mapped)
        }
      })
      .catch(() => undefined)
  }, [])

  const filteredNotifications = useMemo(() => {
    return notifications.filter(n => {
      const matchesSearch = n.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            n.message.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesFilter = filter === 'ALL' || n.type === filter
      return matchesSearch && matchesFilter
    })
  }, [searchTerm, filter, notifications])

  const stats = useMemo(() => ({
    unread: notifications.filter(n => n.unread).length,
  }), [notifications])

  const persistNotifications = (next: StoredNotification[]) => {
    setNotifications(writeStoredNotifications(next))
  }

  const markAllRead = () => {
    persistNotifications(notifications.map((notification) => ({ ...notification, unread: false })))
    notificationsApi.markAllRead().catch(() => undefined)
  }

  const markOneRead = (id: string) => {
    persistNotifications(
      notifications.map((notification) =>
        notification.id === id ? { ...notification, unread: false } : notification,
      ),
    )
    notificationsApi.markRead(id).catch(() => undefined)
  }

  const getTypeStyle = (type: string) => {
    switch(type) {
      case 'FRAUD': return 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-100 dark:border-red-500/20'
      case 'PAYMENT': return 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20'
      case 'SYSTEM': return 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-500/20'
      case 'OTC': return 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-200 dark:border-brand-500/20'
      default: return 'bg-surface-50 dark:bg-white/5 text-surface-600 dark:text-surface-400 border-surface-200 dark:border-white/10'
    }
  }

  const getTypeIcon = (type: string) => {
    switch(type) {
      case 'FRAUD': return ShieldAlert
      case 'PAYMENT': return CheckCircle2
      case 'SYSTEM': return AlertCircle
      case 'OTC': return BellRing
      default: return Info
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-20 text-surface-900 dark:text-white">
      {/* Header - Hidden on mobile to avoid duplication */}
      <div className="hidden lg:flex flex-row items-center justify-between gap-6 pb-6 border-b border-white/5">
        <div>
           <div className="flex items-center gap-3">
              <h1 className="text-xl font-black tracking-tight leading-none">Notifications</h1>
              {stats.unread > 0 && (
                <span className="h-6 w-6 rounded-full bg-brand-600 text-white flex items-center justify-center text-[11px] font-black shadow-lg shadow-brand-500/30">
                  {stats.unread}
                </span>
              )}
           </div>
           <p className="text-sm text-surface-500 mt-2 font-medium tracking-tight">Stay informed with real-time operational alerts</p>
        </div>
        <button
          onClick={markAllRead}
          className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl text-sm font-black tracking-widest transition-all shadow-lg shadow-brand-500/20 active:scale-95"
        >
          Mark all read
        </button>
      </div>

      {/* Mobile Mark all Read - Only visible on small screens */}
      <div className="lg:hidden flex items-center justify-between gap-4 p-4 rounded-3xl bg-brand-500/5 border border-brand-500/10">
         <p className="text-xs font-bold text-brand-500 tracking-widest">
            {stats.unread} Unread Alerts
         </p>
         <button
            onClick={markAllRead}
            className="px-4 py-2 bg-brand-500 text-white rounded-xl text-[10px] font-black tracking-widest transition-all active:scale-95"
          >
            Mark all read
          </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Filters */}
        <div className="lg:col-span-1 space-y-6">
           <section className="glass-card overflow-hidden">
              <div className="p-4 border-b border-surface-100 dark:border-white/10 bg-surface-50 dark:bg-white/5">
                 <p className="text-xs font-bold text-surface-500 tracking-widest">Filter by category</p>
              </div>
              <div className="p-2 space-y-1">
                {['ALL', 'PAYMENT', 'FRAUD', 'SYSTEM', 'WITHDRAWAL', 'OTC'].map(f => (
                  <button 
                    key={f}
                    onClick={() => setFilter(f)}
                    className={cn('w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-xs font-semibold tracking-tight transition-all text-left', 
                      filter === f ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-500/10' : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-white/5 hover:text-surface-900 dark:hover:text-white'
                    )}
                  >
                    {f}
                    {f === 'ALL' && <span className="text-[10px] text-surface-400">{notifications.length}</span>}
                  </button>
                ))}
              </div>
           </section>
        </div>

        {/* Notif List Column */}
        <div className="lg:col-span-3 space-y-6">
           <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input 
                type="text" 
                placeholder="Search alerts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand-500/20 font-medium" 
              />
           </div>

           <div className="space-y-3">
              {filteredNotifications.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center p-10 glass-card text-center opacity-60">
                   <BellRing className="w-10 h-10 text-surface-300 mb-4" />
                   <p className="text-sm font-medium text-surface-500 ">No notifications found.</p>
                </div>
              ) : filteredNotifications.map(notif => {
                const Icon = getTypeIcon(notif.type)
                return (
                  <div 
                    key={notif.id}
                    onClick={() => markOneRead(notif.id)}
                    className={cn('p-5 rounded-2xl border transition-all cursor-pointer group relative', 
                      notif.unread ? 'bg-brand-50/10 dark:bg-brand-500/5 border-brand-500/20' : 'bg-white/40 dark:bg-white/[0.02] border-surface-100 dark:border-white/5 hover:border-brand-500/10'
                    )}
                  >
                    <div className="flex items-start gap-4">
                       <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-current transition-transform group-hover:scale-105', getTypeStyle(notif.type))}>
                          <Icon className="w-5 h-5" />
                       </div>
                       <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-4">
                             <div className="flex items-center gap-2">
                                <h3 className={cn('text-sm font-bold', notif.unread ? 'text-surface-900 dark:text-white' : 'text-surface-600 dark:text-surface-400')}>{notif.title}</h3>
                                {notif.unread && <div className="w-2 h-2 bg-brand-500 rounded-full" />}
                             </div>
                             <span className="text-[11px] font-medium text-surface-400 flex items-center gap-1.5 shrink-0 tracking-tight">
                                <Clock className="w-3 h-3" />
                                {notif.createdAt}
                             </span>
                          </div>
                          <p className="text-xs text-surface-500 leading-relaxed font-medium line-clamp-2">{notif.message}</p>
                       </div>
                       <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <button className="p-1.5 hover:bg-surface-100 dark:hover:bg-white/10 rounded-lg transition-colors text-surface-400">
                             <MoreVertical className="w-4 h-4" />
                          </button>
                       </div>
                    </div>
                  </div>
                )
              })}
           </div>
        </div>
      </div>
    </div>
  )
}
