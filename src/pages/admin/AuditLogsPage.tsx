import { useEffect, useState } from 'react';
import { History, Search, Filter, ShieldCheck, AlertCircle, User, Zap, Terminal, Globe, Cpu } from 'lucide-react';
import api from '@/services/api';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface AuditLog {
  _id: string;
  action: string;
  userId: string;
  platformId?: string;
  resourceId?: string;
  metadata: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  status: 'SUCCESS' | 'FAILURE';
  createdAt: string;
}

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      // We need an endpoint for this. I'll assume /audit/logs for now or similar.
      // I'll create a controller in NestJS for this next.
      const { data } = await api.get('/audit/logs');
      setLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => 
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.userId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getActionColor = (action: string) => {
    if (action.includes('CREATED') || action.includes('REGISTERED')) return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
    if (action.includes('DELETED') || action.includes('REMOVED')) return 'text-rose-400 bg-rose-400/10 border-rose-400/20';
    if (action.includes('ROTATE') || action.includes('UPDATE')) return 'text-brand-400 bg-brand-400/10 border-brand-500/20';
    return 'text-surface-400 bg-surface-400/10 border-surface-400/20';
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-brand-500 mb-1">
            <History className="w-5 h-5" />
            <span className="text-[10px] font-black tracking-widest uppercase">System Integrity Logs</span>
          </div>
          <h1 className="text-3xl font-black tracking-tighter text-white">Event Audit Trail</h1>
          <p className="text-surface-500 dark:text-surface-400 mt-1 max-w-xl font-medium">
            Immutable tracking of all administrative actions and security-critical state changes.
          </p>
        </div>

        <div className="flex items-center gap-3">
           <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input 
                type="text" 
                placeholder="Search actions or users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white outline-none focus:ring-2 focus:ring-brand-500/40 w-64"
              />
           </div>
           <button onClick={fetchLogs} className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-surface-400 hover:text-white transition-colors">
              <Zap className={cn("w-4 h-4", loading && "animate-pulse")} />
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-white/5 animate-pulse border border-white/5" />
          ))
        ) : filteredLogs.length === 0 ? (
          <div className="p-20 text-center rounded-[2.5rem] bg-white/[0.02] border border-dashed border-white/10">
             <Terminal className="w-12 h-12 text-surface-800 mx-auto mb-4" />
             <p className="text-xs font-black text-surface-600 uppercase tracking-widest">No audit events recorded yet</p>
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div key={log._id} className="glass-card group hover:bg-white/[0.04] transition-all border-l-4 border-l-brand-600 overflow-hidden">
               <div className="p-6 flex items-center justify-between gap-6">
                  <div className="flex items-center gap-5 flex-1 min-w-0">
                     <div className="w-12 h-12 rounded-2xl bg-black/40 flex items-center justify-center text-brand-500 border border-white/5 group-hover:scale-105 transition-transform shrink-0">
                        <ShieldCheck className="w-6 h-6" />
                     </div>
                     <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                           <span className={cn("text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border", getActionColor(log.action))}>
                              {log.action}
                           </span>
                           <span className="text-[10px] text-surface-500 font-bold tracking-tight">
                              {format(new Date(log.createdAt), 'MMM d, yyyy • HH:mm:ss')}
                           </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                           <span className="font-black text-white">{log.userId}</span>
                           <span className="text-surface-600 font-bold uppercase text-[10px] tracking-tight">performed action on</span>
                           <span className="font-mono text-brand-400 text-xs">{(log.resourceId || 'System').slice(0, 12)}</span>
                        </div>
                     </div>
                  </div>

                  <div className="hidden lg:flex items-center gap-8 pr-4">
                     <div className="text-right">
                        <div className="flex items-center justify-end gap-1.5 text-surface-500 mb-1">
                           <Globe className="w-3 h-3" />
                           <span className="text-[9px] font-black uppercase tracking-widest">IP ORIGIN</span>
                        </div>
                        <p className="text-[10px] font-mono text-white font-bold">{log.ipAddress || 'Unknown'}</p>
                     </div>
                     <div className="w-px h-10 bg-white/5" />
                     <div className="max-w-[200px]">
                        <div className="flex items-center gap-1.5 text-surface-500 mb-1">
                           <Cpu className="w-3 h-3" />
                           <span className="text-[9px] font-black uppercase tracking-widest">METADATA</span>
                        </div>
                        <p className="text-[10px] font-bold text-surface-400 truncate tracking-tight italic">
                           {JSON.stringify(log.metadata)}
                        </p>
                     </div>
                  </div>
               </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
