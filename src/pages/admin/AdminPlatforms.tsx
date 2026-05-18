import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminApi } from '@/services/api'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Building, Globe, Copy, Check, Loader2, ArrowRight, ShieldCheck, Activity, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'

export default function AdminPlatforms() {
  const PAGE_SIZE = 8
  const navigate = useNavigate()
  const [platforms, setPlatforms] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'suspended' | 'disabled'>('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchPlatforms()
  }, [page, search, status])

  const fetchPlatforms = async () => {
    try {
      setLoading(true)
      const res = await adminApi.listPlatforms({
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
        search: search.trim() || undefined,
        status: status === 'all' ? undefined : status,
      })
      const rows = Array.isArray(res.data) ? res.data : res.data?.items || []
      setPlatforms(rows)
      setTotal(Array.isArray(res.data) ? rows.length : Number(res.data?.total || rows.length))
    } catch (err) {
      toast.error('Failed to load platforms')
    } finally {
      setLoading(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation()
    navigator.clipboard.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
    toast.success('Copied to clipboard')
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10 animate-fade-in pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-xl font-black text-white tracking-tight">
              Organizations
            </h1>
            <div className="px-2 py-1 rounded-md bg-brand-500/10 border border-brand-500/20 text-[10px] font-bold text-brand-500 uppercase">
              {total} PLATFORMS
            </div>
          </div>
          <p className="text-surface-400 font-medium text-sm">Manage all merchant configurations, accounts, and infrastructure.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative min-w-[260px]">
            <Search className="w-4 h-4 text-surface-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setPage(1)
                setSearch(e.target.value)
              }}
              placeholder="Search org, webhook, API key..."
              className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-4 py-3 text-sm text-white outline-none focus:border-brand-500/40"
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setPage(1)
              setStatus(e.target.value as typeof status)
            }}
            className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-brand-500/40"
          >
            <option value="all" className="text-black">All statuses</option>
            <option value="active" className="text-black">Active</option>
            <option value="suspended" className="text-black">Suspended</option>
            <option value="disabled" className="text-black">Disabled</option>
          </select>
        </div>
      </div>

      {loading ? (
         <div className="flex items-center justify-center h-64">
            <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
         </div>
      ) : platforms.length === 0 ? (
         <div className="glass-card text-center p-16">
            <Building className="w-12 h-12 text-surface-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">No Organizations Found</h3>
            <p className="text-sm text-surface-500">There are no approved organizations on the platform yet.</p>
         </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          {platforms.map(platform => (
            <div 
              key={platform.platform_id}
              onClick={() => navigate(`/admin/platforms/${platform.platform_id}`)}
              className="glass-card p-6 border border-white/5 hover:border-brand-500/30 transition-all cursor-pointer group hover:bg-white/[0.04] relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
                <Building className="w-32 h-32" />
              </div>
              
                <div className="flex items-start justify-between mb-6 relative z-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-brand-500/10 flex items-center justify-center border border-brand-500/20 text-brand-400 group-hover:bg-brand-500 group-hover:text-white transition-colors">
                    <Building className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white tracking-tight">{platform.platform_name || 'Unnamed Platform'}</h3>
                    <p className="text-xs text-surface-500 font-mono tracking-tight mt-0.5">ID: {platform.platform_id.slice(0, 12)}...</p>
                  </div>
                </div>
                <StatusBadge status={platform.status || 'active'} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 relative z-10">
                <div className="p-3 bg-black/40 rounded-xl border border-white/5">
                  <p className="text-[10px] font-bold text-surface-500 tracking-widest mb-1 flex items-center gap-1.5"><Globe className="w-3 h-3"/> Webhook</p>
                  <p className="text-xs text-white font-mono truncate">{platform.webhook_url || 'Not configured'}</p>
                </div>
                <div className="p-3 bg-black/40 rounded-xl border border-white/5 relative group/key">
                    <p className="text-[10px] font-bold text-surface-500 tracking-widest mb-1 flex items-center gap-1.5"><ShieldCheck className="w-3 h-3"/> API Key</p>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-brand-400 font-mono truncate tracking-tight">{String(platform.api_key || '').substring(0, 14)}***</p>
                    <button 
                      onClick={(e) => handleCopy(e, platform.api_key, platform.api_key)}
                      className="opacity-0 group-hover/key:opacity-100 p-1 bg-white/10 rounded transition-all hover:bg-white/20"
                    >
                      {copied === platform.api_key ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-white" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/5 pt-4 relative z-10">
                <p className="text-[11px] font-mono text-surface-500 font-medium flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5" />
                  Created {formatDate(platform.createdAt)}
                </p>
                <div className="text-xs font-bold text-brand-400 group-hover:text-brand-300 flex items-center gap-1 transition-colors">
                  Open Dashboard <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-white/5 pt-6">
          <p className="text-xs text-surface-500 font-medium">
            Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1}
              className="h-10 px-3 rounded-xl bg-white/5 border border-white/10 text-white disabled:opacity-40 flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <div className="px-4 py-2 rounded-xl bg-black/40 border border-white/10 text-sm font-bold text-white">
              Page {page} / {totalPages}
            </div>
            <button
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages}
              className="h-10 px-3 rounded-xl bg-white/5 border border-white/10 text-white disabled:opacity-40 flex items-center gap-2"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
