import { useEffect, useMemo, useState } from 'react'
import { Copy, Check, Eye, EyeOff, RefreshCcw, Bell, Shield, Server, ArrowRight, ExternalLink } from 'lucide-react'
import { readStoredWebhooks, rotateStoredApiCredentials, writeStoredWebhooks } from '@/lib/localState'
import { notificationsApi, platformsApi } from '@/services/api'

function readElitePlatformId(): string {
  const fromStorage = localStorage.getItem('elite_pay_platform_id')
  if (fromStorage) return fromStorage
  try {
    const u = JSON.parse(localStorage.getItem('elite_pay_user') || '{}')
    if (u?.platform_id) return String(u.platform_id)
  } catch {
    /* ignore */
  }
  return ''
}

export function ApiKeysPage() {
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(new Set())
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [isRotating, setIsRotating] = useState(false)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [isSavingWebhook, setIsSavingWebhook] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [credentialsVersion, setCredentialsVersion] = useState(0)
  const [webhooks, setWebhooks] = useState(readStoredWebhooks())
  const platformId = readElitePlatformId() || '—'

  useEffect(() => {
    notificationsApi
      .getWebhooks()
      .then(({ data }) => {
        if (Array.isArray(data)) {
          setWebhooks(data)
          writeStoredWebhooks(data)
        }
      })
      .catch(() => undefined)
  }, [])

  /** Load platform webhook_url from backend and leave blank when onboarding has not set a real merchant endpoint yet. */
  useEffect(() => {
    const pid = readElitePlatformId()
    if (!pid || !localStorage.getItem('elite_pay_token')) return
    platformsApi
      .getAll()
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : []
        const p = list.find((x: { platform_id?: string }) => x.platform_id === pid)
        const url = (p as { webhook_url?: string } | undefined)?.webhook_url?.trim()
        if (url) setWebhookUrl(url)
        else setWebhookUrl('')
      })
      .catch(() => setWebhookUrl(''))
  }, [])

  const apiKeys = useMemo(() => {
    const platformId = readElitePlatformId() || '—'
    const apiKey = localStorage.getItem('elite_pay_api_key') || 'epk_live_51Mv9B0L8fR6zZ2'
    const secret = localStorage.getItem('elite_pay_platform_secret') || 'eps_live_a9b8c7d6e5f4g3h2'
    return [
      { id: 'platform_id', name: 'Platform ID', key: platformId, description: 'Public identifier for your merchant account.' },
      { id: 'api_key', name: 'API Key', key: apiKey, description: 'Used to authenticate requests to our API.' },
      { id: 'platform_secret', name: 'Signing Secret', key: secret, description: 'Crucial for verifying webhook signatures and secure operations.' },
    ]
  }, [credentialsVersion])

  const toggleReveal = (id: string) => {
    setRevealedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleCopy = (key: string, id: string) => {
    navigator.clipboard.writeText(key)
    setCopiedKey(id)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const handleRotate = () => {
    const pid = readElitePlatformId()
    if (!pid) {
      setStatusMessage('Platform ID not found. Log in again to rotate keys.')
      return
    }
    if (confirm('Are you sure? Rotating keys will immediately invalidate your old credentials. Ensure you update your system immediately.')) {
      setIsRotating(true)
      setTimeout(() => {
        platformsApi
          .rotateKeys(pid)
          .then(({ data }) => {
            if (data.api_key) localStorage.setItem('elite_pay_api_key', data.api_key)
            if (data.secret_raw) localStorage.setItem('elite_pay_platform_secret', data.secret_raw)
            setCredentialsVersion((value) => value + 1)
            setStatusMessage('Credentials rotated successfully.')
          })
          .catch(() => {
            rotateStoredApiCredentials()
            setCredentialsVersion((value) => value + 1)
            setStatusMessage('Credentials rotated locally because API rotation failed.')
          })
        setIsRotating(false)
      }, 800)
    }
  }

  const saveWebhook = async () => {
    const url = webhookUrl.trim()
    if (!url) {
      setStatusMessage('Enter a webhook URL before saving.')
      return
    }
    const pid = readElitePlatformId()
    if (!pid) {
      setStatusMessage('Platform ID not found. Log in again, then save the webhook.')
      return
    }
    if (!localStorage.getItem('elite_pay_token')) {
      setStatusMessage('You must be logged in to save the platform webhook on the server.')
      return
    }

    setIsSavingWebhook(true)
    setStatusMessage('')
    try {
      await platformsApi.updateWebhook(pid, url)
      let extra = ''
      try {
        const { data } = await notificationsApi.createWebhook({
          url,
          event_types: ['payment.completed', 'withdrawal.completed', 'settlement.delayed'],
        })
        const next = Array.isArray(data) ? data : readStoredWebhooks()
        setWebhooks(next)
        writeStoredWebhooks(next)
        extra = ' Notification subscription updated.'
      } catch {
        const next = writeStoredWebhooks([
          {
            id: `wh_${Date.now()}`,
            url,
            status: 'active',
            events: ['payment.completed', 'withdrawal.completed', 'settlement.delayed'],
          },
          ...webhooks.filter((hook) => hook.url !== url),
        ])
        setWebhooks(next)
        extra = ' (Saved to platform; notification subscription list updated locally.)'
      }
      setStatusMessage(`Platform webhook URL saved on the server. Elite Pay will POST events to this URL.${extra}`)
    } catch (e: unknown) {
      const msg = e && typeof e === 'object' && 'message' in e ? String((e as { message: string }).message) : 'Save failed.'
      setStatusMessage(`${msg} If you are not an admin, ask an admin to set webhook_url for your platform.`)
    } finally {
      setIsSavingWebhook(false)
    }
  }

  const maskKey = (key: string) => {
    if (key.length <= 12) return key
    return key.substring(0, 8) + '•'.repeat(16) + key.substring(key.length - 4)
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-primary-600 dark:text-primary-400 mb-1">
            <Shield className="w-5 h-5" />
            <span className="text-xs font-bold tracking-widest">Developer Settings</span>
          </div>
          <h1 className="text-xl font-black tracking-tight text-white">API & Webhooks</h1>
          <p className="text-surface-500 dark:text-surface-400 mt-1">
            Manage your credentials and automated notification endpoints.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: API Keys */}
        <div className="lg:col-span-2 space-y-6">
          <section className="space-y-4">
            {statusMessage ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                {statusMessage}
              </div>
            ) : null}
            <div className="flex items-center gap-2 mb-2">
              <Server className="w-5 h-5 text-surface-400" />
              <h2 className="text-lg font-semibold dark:text-white">API Credentials</h2>
            </div>
            
            <div className="glass-card p-8 bg-brand-500/5 border border-brand-500/10 flex flex-col items-center text-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-brand-500/10 flex items-center justify-center text-brand-500">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold dark:text-white">Secure API Infrastructure</h3>
                <p className="text-sm text-surface-500 dark:text-surface-400 mt-2 max-w-md mx-auto leading-relaxed">
                  As a high-risk payment entity, your API credentials are <span className="text-brand-400 font-bold underline">End-to-End Encrypted</span> and managed solely by the System Administrator.
                </p>
                <div className="mt-6 p-4 rounded-xl bg-black/20 border border-white/5 flex flex-col items-center gap-2">
                   <p className="text-[10px] font-black text-surface-500 tracking-[0.2em]">Your Platform ID</p>
                   <code className="text-brand-400 font-mono text-sm">{platformId}</code>
                </div>
              </div>
              <div className="pt-4 border-t border-white/5 w-full mt-4">
                 <p className="text-xs text-surface-500 ">To retrieve or rotate your keys, please contact your account manager via Secure Mail or Telegram.</p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Bell className="w-5 h-5 text-surface-400" />
              <h2 className="text-lg font-semibold dark:text-white">Webhook Subscriptions</h2>
            </div>

            <div className="glass-card p-6 space-y-6">
              <div className="space-y-4">
                <label className="block text-sm font-medium dark:text-surface-200">Webhook URL</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://yourdomain.com/wp-json/elitepay/v1/webhook"
                    className="flex-1 bg-surface-50 dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none transition-all dark:text-white"
                  />
                  <button 
                    onClick={saveWebhook}
                    disabled={isSavingWebhook}
                    className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-bold shadow-lg shadow-primary-500/20 transition-all disabled:opacity-50"
                  >
                    {isSavingWebhook ? 'Saving...' : 'Save'}
                  </button>
                </div>
                <p className="text-xs text-surface-500 dark:text-surface-400">
                  This updates your platform <strong className="font-semibold text-surface-600 dark:text-surface-300">webhook_url</strong> on the backend (payment / withdrawal events). Use the merchant-controlled HTTPS endpoint, for example <code>https://your-store.example/wp-json/elitepay/v1/webhook</code>.
                </p>
              </div>

              <div className="pt-6 border-t border-surface-100 dark:border-white/5">
                <h4 className="text-sm font-bold mb-4 dark:text-white">Active Webhooks</h4>
                <div className="space-y-3">
                  {webhooks.map(wh => (
                    <div key={wh.id} className="flex items-center justify-between p-3 rounded-lg bg-surface-50 dark:bg-white/5 border border-surface-100 dark:border-white/5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <code className="text-xs text-primary-600 dark:text-primary-400 font-medium">{wh.url}</code>
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 text-[9px] font-bold uppercase">Active</span>
                        </div>
                        <div className="flex gap-2">
                          {wh.events.map(ev => (
                            <span key={ev} className="text-[10px] text-surface-500 dark:text-surface-400">#{ev}</span>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          notificationsApi
                            .deleteWebhook(wh.id)
                            .then(() => {
                              const next = writeStoredWebhooks(webhooks.filter((hook) => hook.id !== wh.id))
                              setWebhooks(next)
                              setStatusMessage('Webhook removed.')
                            })
                            .catch(() => {
                              const next = writeStoredWebhooks(webhooks.filter((hook) => hook.id !== wh.id))
                              setWebhooks(next)
                              setStatusMessage('Webhook removed locally because API delete failed.')
                            })
                        }}
                        className="p-2 text-surface-400 hover:text-red-500 transition-colors"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Docs & Utility */}
        <div className="space-y-6">
          <div className="glass-card p-6 bg-primary-500/5 dark:bg-primary-500/10 border-primary-100 dark:border-primary-500/20">
            <h3 className="text-sm font-bold text-primary-700 dark:text-primary-300 mb-2">Integration Guide</h3>
            <p className="text-xs text-primary-600 dark:text-primary-400 leading-relaxed mb-4">
              Use your API Key for Server-to-Server communication. Ensure your Webhook signing secret is used to verify incoming events.
            </p>
            <a href="/docs" className="inline-flex items-center gap-2 text-xs font-bold text-primary-600 dark:text-primary-400 hover:underline">
              View API Documentation <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="glass-card p-6">
            <h3 className="text-sm font-bold dark:text-white mb-4">Security Checklist</h3>
            <div className="space-y-3">
              {[
                'Never share your Signing Secret.',
                'Use HTTPS and the merchant-controlled server endpoint for webhook URLs.',
                'Rotate keys every 90 days.',
                'IP Whitelist for sensitive APIs.'
              ].map(text => (
                <div key={text} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5" />
                  <span className="text-xs text-surface-600 dark:text-surface-400">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
