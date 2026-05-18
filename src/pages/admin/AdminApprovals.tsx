import { useEffect, useState } from 'react'
import { adminApi } from '../../services/api'
import { DataTable } from '@/components/tables/DataTable'
import { UserCheck, UserX, Key, Building, Mail, ShieldCheck, Loader2, Copy, Check, Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import { formatDate } from '@/lib/utils'

export function AdminApprovals() {
  const [pendingUsers, setPendingUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPlatform, setSelectedPlatform] = useState<any>(null)
  const [keys, setKeys] = useState<{ api_key: string; secret_raw: string } | null>(null)
  const [fetchingKeys, setFetchingKeys] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const res = await adminApi.listPendingUsers()
      setPendingUsers(res.data)
    } catch (err) {
      toast.error('Failed to load pending users')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id: string) => {
    try {
      await adminApi.approveUser(id)
      toast.success('User approved successfully!')
      fetchUsers()
    } catch (err) {
      toast.error('Approval failed')
    }
  }

  const handleReject = async (id: string) => {
    if (!confirm('Are you sure you want to reject this request?')) return
    try {
      await adminApi.rejectUser(id)
      toast.success('User rejected')
      fetchUsers()
    } catch (err) {
      toast.error('Rejection failed')
    }
  }

  const fetchKeys = async (platformId: string) => {
    try {
      setFetchingKeys(true)
      const res = await adminApi.getPlatformKeys(platformId)
      setKeys({ api_key: res.data.api_key, secret_raw: res.data.secret_raw })
      setFetchingKeys(false)
    } catch (err) {
      toast.error('Failed to fetch/generate keys')
      setFetchingKeys(false)
    }
  }

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text)
    setCopied(type)
    setTimeout(() => setCopied(null), 2000)
    toast.success(`${type} copied!`)
  }

  const columns = [
    {
      key: 'full_name',
      label: 'Organization',
      render: (item: any) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-brand-400">
             <Building className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-white text-sm tracking-tight">{item.full_name}</p>
            <p className="text-[10px] text-surface-500 font-mono tracking-tighter truncate max-w-[120px]">{item.user_id}</p>
          </div>
        </div>
      )
    },
    {
      key: 'email',
      label: 'Email',
      render: (item: any) => (
        <div className="flex items-center gap-2">
           <Mail className="w-3.5 h-3.5 text-surface-500" />
           <span className="text-sm font-medium text-surface-300">{item.email}</span>
        </div>
      )
    },
    {
       key: 'createdAt',
       label: 'Applied On',
       render: (item: any) => (
         <span className="text-xs text-surface-400 font-medium">{formatDate(item.createdAt)}</span>
       )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (item: any) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleApprove(item.user_id)}
            className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-all border border-emerald-500/20 group"
            title="Approve User"
          >
            <UserCheck className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleReject(item.user_id)}
            className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all border border-red-500/20 group"
            title="Reject User"
          >
            <UserX className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setSelectedPlatform(item)
              fetchKeys(item.platform_id)
            }}
            className="p-2 rounded-lg bg-brand-500/10 text-brand-400 hover:bg-brand-500/20 transition-all border border-brand-500/20 group"
            title="Setup API Keys"
          >
            <Key className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return (
       <div className="flex items-center justify-center h-96">
          <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
       </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in text-white">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-3">
           <ShieldCheck className="w-8 h-8 text-brand-500" />
           User Approvals
        </h1>
        <p className="text-surface-400 max-w-2xl font-medium">Verify and approve new organizations joining the platform.</p>
      </div>

      <div className="glass-card overflow-hidden">
         <div className="p-6 border-b border-white/5 bg-white/[0.02]">
            <h3 className="text-sm font-bold text-surface-400">Pending Requests ({pendingUsers.length})</h3>
         </div>
         <div className="p-4">
           {pendingUsers.length === 0 ? (
             <div className="p-20 text-center">
                <ShieldCheck className="w-12 h-12 text-emerald-500/20 mx-auto mb-4" />
                <p className="text-surface-500 font-bold text-sm tracking-tight">No pending approvals</p>
                <p className="text-surface-600 text-xs mt-1 font-medium">All clear! No new users are waiting for verification.</p>
             </div>
           ) : (
             <DataTable columns={columns as any} data={pendingUsers} searchKey="full_name" />
           )}
         </div>
      </div>

      {/* API Keys Modal */}
      {selectedPlatform && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md">
           <div className="glass-card w-full max-w-xl p-8 relative animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between mb-8">
                <div>
                   <h2 className="text-xl font-bold text-white flex items-center gap-2">
                     <Key className="w-5 h-5 text-brand-500" />
                     API Keys Setup
                   </h2>
                   <p className="text-xs text-surface-500 mt-1 font-medium">Organization: {selectedPlatform.full_name}</p>
                </div>
                <button onClick={() => { setSelectedPlatform(null); setKeys(null); }} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                   <UserX className="w-5 h-5 text-surface-500" />
                </button>
              </div>

              <div className="space-y-6">
                 {fetchingKeys ? (
                   <div className="flex flex-col items-center justify-center py-10 gap-3">
                      <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
                      <p className="text-xs font-bold text-surface-500">Generating Keys...</p>
                   </div>
                 ) : keys ? (
                   <>
                     <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-black/40 border border-white/5">
                           <div className="flex items-center justify-between mb-2">
                              <label className="text-[10px] font-bold text-surface-500 tracking-wider">Public API Key</label>
                              <button onClick={() => handleCopy(keys.api_key, 'API Key')} className="text-brand-400 hover:text-brand-300">
                                 {copied === 'API Key' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                              </button>
                           </div>
                           <code className="text-xs font-mono text-brand-400 break-all">{keys.api_key}</code>
                        </div>

                        <div className="p-4 rounded-xl bg-black/40 border border-brand-500/10">
                           <div className="flex items-center justify-between mb-2">
                              <label className="text-[10px] font-bold text-brand-500 tracking-wider">Secret Key</label>
                              <button onClick={() => handleCopy(keys.secret_raw, 'Secret Key')} className="text-brand-500 hover:text-brand-400">
                                 {copied === 'Secret Key' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                              </button>
                           </div>
                           <code className="text-xs font-mono text-brand-500 break-all blur-sm hover:blur-none transition-all duration-300 cursor-pointer">{keys.secret_raw}</code>
                        </div>
                     </div>

                     <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10 flex gap-3 items-start">
                        <Zap className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-surface-400 leading-relaxed font-medium">
                           Share these keys with the organization via a secure channel. These keys will not be visible again.
                        </p>
                     </div>
                   </>
                 ) : (
                   <div className="text-center py-10">
                      <p className="text-sm text-surface-500">Failed to load platform infrastructure.</p>
                   </div>
                 )}

                 <button 
                   onClick={() => setSelectedPlatform(null)}
                   className="w-full h-12 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs transition-all"
                 >
                   Done
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  )
}
