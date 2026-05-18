import { useState, useEffect } from 'react'
import { platformsApi, notificationsApi } from '@/services/api'
import { 
  Key, 
  ShieldCheck, 
  Globe, 
  Copy, 
  Eye, 
  EyeOff, 
  RefreshCw, 
  Plus, 
  Trash2,
  ExternalLink,
  Lock,
  Zap,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'
import { LoadingButton } from '@/components/ui/LoadingButton'
import { toast } from 'react-hot-toast'
import { cn } from '@/lib/utils'

export function ApiKeysPage() {
  const [platform, setPlatform] = useState<any>(null)
  const [webhooks, setWebhooks] = useState<any[]>([])
  const [showSecret, setShowSecret] = useState(false)
  const [loading, setLoading] = useState(true)
  const [rotating, setRotating] = useState(false)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [addingWebhook, setAddingWebhook] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      // For now, we assume the user's platform is the first one or we get it from their settings
      const res = await platformsApi.getAll()
      if (res.data && res.data.length > 0) {
        setPlatform(res.data[0])
      }
      
      const wRes = await notificationsApi.getWebhooks()
      setWebhooks(wRes.data || [])
    } catch (err) {
      console.error(err)
      toast.error('Failed to load developer settings')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast.success(`${label} copied to clipboard`)
  }

  const handleRotateKeys = async () => {
    if (!platform?.platform_id) return
    if (!window.confirm('Are you sure? This will immediately invalidate your current API Key and Secret. Your existing integrations will break until updated.')) return

    setRotating(true)
    try {
      await platformsApi.rotateKeys(platform.platform_id)
      toast.success('API keys rotated successfully')
      fetchData()
    } catch (err) {
      toast.error('Failed to rotate keys')
    } finally {
      setRotating(false)
    }
  }

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!webhookUrl) return

    setAddingWebhook(true)
    try {
      await notificationsApi.createWebhook({ url: webhookUrl })
      toast.success('Webhook endpoint added')
      setWebhookUrl('')
      fetchData()
    } catch (err) {
      toast.error('Failed to add webhook')
    } finally {
      setAddingWebhook(false)
    }
  }

  const handleDeleteWebhook = async (id: string) => {
    if (!window.confirm('Remove this webhook endpoint?')) return
    try {
      await notificationsApi.deleteWebhook(id)
      toast.success('Webhook removed')
      fetchData()
    } catch (err) {
      toast.error('Failed to remove webhook')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
           <RefreshCw className="w-8 h-8 animate-spin text-brand-500" />
           <p className="text-xs font-black tracking-widest text-surface-500 uppercase">Securing Environment...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-5xl mx-auto pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            <Zap className="w-6 h-6 text-brand-500" />
            Developer API & Webhooks
          </h1>
          <p className="text-sm text-surface-500 font-medium mt-1 uppercase tracking-tight">Manage your technical integrations and automated notifications</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* API KEYS SECTION */}
        <div className="space-y-6">
          <div className="glass-card p-8 border-t-4 border-brand-500 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
               <Lock className="w-20 h-20" />
            </div>
            
            <div className="relative z-10 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white flex items-center gap-2 uppercase tracking-widest">
                  <Key className="w-4 h-4 text-brand-500" />
                  API Credentials
                </h3>
                <div className="px-2 py-1 rounded bg-brand-500/10 border border-brand-500/20 text-[8px] font-bold text-brand-500 uppercase tracking-widest">
                  Production v1.0
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest mb-1.5 block">Platform ID</label>
                  <div className="flex items-center gap-2 p-3 bg-white/5 border border-white/5 rounded-xl group/id">
                    <code className="flex-1 text-xs text-brand-400 font-mono truncate">{platform?.platform_id || 'NOT_FOUND'}</code>
                    <button 
                      onClick={() => handleCopy(platform?.platform_id, 'Platform ID')}
                      className="p-2 hover:text-brand-500 text-surface-500 transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest mb-1.5 block">API Key</label>
                  <div className="flex items-center gap-2 p-3 bg-white/5 border border-white/5 rounded-xl group/key">
                    <code className="flex-1 text-xs text-brand-400 font-mono truncate">{platform?.api_key || 'Generate a key to start'}</code>
                    <button 
                      onClick={() => handleCopy(platform?.api_key, 'API Key')}
                      className="p-2 hover:text-brand-500 text-surface-500 transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest mb-1.5 block">Secret Key</label>
                  <div className="flex items-center gap-2 p-3 bg-white/5 border border-white/5 rounded-xl group/secret">
                    <code className="flex-1 text-xs text-brand-400 font-mono truncate">
                      {showSecret ? (platform?.secret_key_raw || 'NOT_CONFIGURED') : '••••••••••••••••••••••••••••••••'}
                    </code>
                    <button 
                      onClick={() => setShowSecret(!showSecret)}
                      className="p-2 hover:text-brand-500 text-surface-500 transition-colors"
                    >
                      {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button 
                      onClick={() => handleCopy(platform?.secret_key_raw, 'Secret Key')}
                      className={cn("p-2 transition-all", showSecret ? "opacity-100 scale-100" : "opacity-0 scale-0 pointer-events-none")}
                    >
                      <Copy className="w-4 h-4 text-brand-500" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/5">
                <LoadingButton
                  loading={rotating}
                  loadingText="Rotating Keys..."
                  onClick={handleRotateKeys}
                  icon={<RefreshCw className={cn("w-3.5 h-3.5", rotating && "animate-spin")} />}
                  className="w-full py-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white text-[10px] font-black uppercase tracking-widest transition-all"
                >
                  Rotate API Keys
                </LoadingButton>
                <p className="text-[9px] text-surface-500 mt-3 text-center font-medium">
                  Rotating keys will immediately invalidate your active credentials.
                </p>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 bg-brand-500/[0.02] border-brand-500/20">
             <div className="flex items-start gap-4">
                <div className="p-2 bg-brand-500/10 rounded-lg">
                   <ShieldCheck className="w-5 h-5 text-brand-500" />
                </div>
                <div>
                   <h4 className="text-xs font-black text-white uppercase tracking-widest mb-1">Security Best Practices</h4>
                   <p className="text-[10px] text-surface-400 leading-relaxed font-bold">
                     Never share your Secret Key or commit it to client-side code. Use it server-side to sign requests and verify webhooks. If compromised, rotate your keys immediately.
                   </p>
                </div>
             </div>
          </div>
        </div>

        {/* WEBHOOKS SECTION */}
        <div className="space-y-6">
          <div className="glass-card p-8 border-t-4 border-purple-500">
             <div className="flex items-center justify-between mb-8">
                <h3 className="text-sm font-black text-white flex items-center gap-2 uppercase tracking-widest">
                  <Globe className="w-4 h-4 text-purple-500" />
                  Webhook Endpoints
                </h3>
             </div>

             <form onSubmit={handleAddWebhook} className="space-y-4 mb-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-surface-500 uppercase tracking-widest ml-1">Payload URL</label>
                  <div className="flex gap-2">
                    <input 
                      type="url" 
                      required
                      placeholder="https://your-server.com/webhooks/elitepay"
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      className="flex-1 bg-white dark:bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs text-white outline-none focus:ring-2 focus:ring-purple-500/50 transition-all font-medium"
                    />
                    <LoadingButton 
                      loading={addingWebhook}
                      loadingText="..."
                      type="submit"
                      className="px-6 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-black text-[10px] tracking-widest whitespace-nowrap transition-all uppercase"
                    >
                      <Plus className="w-4 h-4" />
                    </LoadingButton>
                  </div>
                </div>
             </form>

             <div className="space-y-3">
                <h4 className="text-[10px] font-black text-surface-500 uppercase tracking-widest ml-1 mb-2">Active Endpoints</h4>
                {webhooks.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-white/10 text-center">
                    <Globe className="w-8 h-8 text-surface-700 mx-auto mb-3 opacity-20" />
                    <p className="text-[10px] font-bold text-surface-600 uppercase tracking-widest">No active webhooks found</p>
                  </div>
                ) : (
                  webhooks.map((wh) => (
                    <div key={wh.id} className="flex items-center justify-between gap-4 p-4 rounded-xl bg-white/5 border border-white/5 group hover:border-purple-500/30 transition-all">
                       <div className="flex-1 min-w-0">
                          <p className="text-xs text-white font-bold truncate tracking-tight">{wh.url}</p>
                          <div className="flex items-center gap-3 mt-1.5">
                             <div className="flex items-center gap-1.5">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                <span className="text-[9px] font-black text-surface-500 uppercase">Active</span>
                             </div>
                             <span className="text-[9px] font-black text-surface-700 uppercase tracking-tighter">ID: {wh.id.slice(0, 8)}</span>
                          </div>
                       </div>
                       <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => handleDeleteWebhook(wh.id)}
                            className="p-2 hover:text-red-500 text-surface-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                       </div>
                    </div>
                  ))
                )}
             </div>
          </div>

          <div className="glass-card p-6 border border-white/5 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4">
                <ExternalLink className="w-5 h-5 text-surface-700" />
             </div>
             <h4 className="text-xs font-black text-white uppercase tracking-widest mb-2">Documentation</h4>
             <p className="text-[10px] text-surface-400 font-bold leading-relaxed">
               Read our <a href="/docs" className="text-brand-400 hover:underline">API Reference</a> to learn how to integrate with ElitePayX and handle webhook signatures.
             </p>
          </div>
        </div>
      </div>
    </div>
  )
}
