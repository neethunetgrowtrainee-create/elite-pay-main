import { useEffect, useMemo, useState } from 'react'
import { adminApi } from '@/services/api'
import { Database, Loader2, Settings, Save, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { normalizeApiError } from '@/utils/normalizeApiError'
import { isNestaPayBrand } from '@/lib/appBrand'

type ProviderRow = {
  provider_id: string
  slug: string
  name: string
  router_name: string
  enabled: boolean
  description?: string
  metadata?: Record<string, any>
}

const pickItems = <T,>(payload: any): T[] => {
  if (Array.isArray(payload)) return payload as T[]
  if (Array.isArray(payload?.items)) return payload.items as T[]
  if (Array.isArray(payload?.data)) return payload.data as T[]
  if (Array.isArray(payload?.data?.items)) return payload.data.items as T[]
  return []
}

export default function AdminProviders() {
  const [providers, setProviders] = useState<ProviderRow[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formState, setFormState] = useState<Record<string, { enabled: boolean; minimum_amount: string; base_fee_bps: string; creator_markup_bps: string }>>({})

  const visibleProviders = useMemo(
    () => {
      const allowed = ['SafePay', 'TripleA', 'AuthorizeNet', 'PayFunnels', 'TelecomStripe']
      if (isNestaPayBrand()) allowed.push('WixPayLinks')
      return providers.filter((provider) => allowed.includes(String(provider.router_name || '')))
    },
    [providers],
  )

  const loadProviders = async () => {
    setLoading(true)
    try {
      const res = await adminApi.listProviders({ limit: 100 })
      const rows = pickItems<ProviderRow>(res.data)
      setProviders(rows)
      setFormState(
        Object.fromEntries(
          rows.map((provider) => [
            provider.provider_id,
            {
              enabled: provider.enabled !== false,
              minimum_amount: String(
                provider.metadata?.minimum_amount ??
                  (provider.router_name === 'AuthorizeNet' ||
                  provider.router_name === 'PayFunnels' ||
                  provider.router_name === 'WixPayLinks' ||
                  provider.router_name === 'TelecomStripe'
                    ? 1
                    : 5),
              ),
              base_fee_bps: String(provider.metadata?.base_fee_bps ?? 0),
              creator_markup_bps: String(provider.metadata?.creator_markup_bps ?? 0),
            },
          ]),
        ),
      )
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Unable to load providers')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadProviders()
  }, [])

  const saveProvider = async (provider: ProviderRow) => {
    const state = formState[provider.provider_id]
    if (!state) return
    try {
      await adminApi.updateProvider(provider.provider_id, {
        enabled: state.enabled,
        metadata: {
          ...(provider.metadata || {}),
          minimum_amount: Number(state.minimum_amount) || 0,
          minimum_amount_currency: 'USD',
          base_fee_bps: Number(state.base_fee_bps) || 0,
          creator_markup_bps: Number(state.creator_markup_bps) || 0,
        },
      })
      toast.success(`${provider.name} updated`)
      setEditingId(null)
      await loadProviders()
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Failed to update provider')
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Gateway Controls</h1>
        <p className="text-sm text-surface-500">
          SafePay, TripleA, Authorize.Net, PayFunnels, and Telecom Stripe can be exposed in live routing based on merchant routing policy.
          {isNestaPayBrand() ? ' Wix Checkout is available on NestaPay only.' : ''}
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
          <p className="text-surface-500 text-xs font-bold uppercase tracking-widest">Loading gateways...</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {visibleProviders.map((provider) => {
            const state = formState[provider.provider_id]
            const isEditing = editingId === provider.provider_id
            const isTripleA = provider.router_name === 'TripleA'
            const isAuthorizeNet = provider.router_name === 'AuthorizeNet'
            const isPayFunnels = provider.router_name === 'PayFunnels'
            const isWix = provider.router_name === 'WixPayLinks'
            const isTelecomStripe = provider.router_name === 'TelecomStripe'
            return (
              <div key={provider.provider_id} className="glass-card p-6 border border-white/5 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-brand-400">
                      <Database className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">{provider.name}</h2>
                      <p className="text-xs text-surface-500 font-mono">{provider.slug}</p>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-xl text-[10px] font-black tracking-widest border ${
                    isTripleA
                      ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-300'
                      : isAuthorizeNet
                        ? 'bg-sky-500/10 border-sky-500/20 text-sky-300'
                      : isPayFunnels
                        ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                      : isTelecomStripe
                        ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300'
                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                  }`}>
                    {isTripleA ? 'CRYPTO LIVE' : 'LIVE'}
                  </div>
                </div>

                <div className="rounded-2xl bg-black/20 border border-white/5 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-surface-500">Router</span>
                    <span className="text-white font-bold">{provider.router_name}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-surface-500">Status</span>
                    <span className={provider.enabled ? 'text-emerald-300 font-bold' : 'text-surface-400 font-bold'}>
                      {provider.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="flex items-center justify-between rounded-xl border border-white/5 px-4 py-3 text-sm text-white">
                    <span className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-brand-400" />
                      Enabled
                    </span>
                    <input
                      type="checkbox"
                      checked={state?.enabled || false}
                      onChange={(e) =>
                        setFormState((current) => ({
                          ...current,
                          [provider.provider_id]: {
                            ...current[provider.provider_id],
                            enabled: e.target.checked,
                          },
                        }))
                      }
                    />
                  </label>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                        Minimum ($)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={state?.minimum_amount || ''}
                        onChange={(e) =>
                          setFormState((current) => ({
                            ...current,
                            [provider.provider_id]: {
                              ...current[provider.provider_id],
                              minimum_amount: e.target.value,
                            },
                          }))
                        }
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-3 text-sm text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                        Base Fee BPS
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={state?.base_fee_bps || ''}
                        onChange={(e) =>
                          setFormState((current) => ({
                            ...current,
                            [provider.provider_id]: {
                              ...current[provider.provider_id],
                              base_fee_bps: e.target.value,
                            },
                          }))
                        }
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-3 text-sm text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                        Markup BPS
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={state?.creator_markup_bps || ''}
                        onChange={(e) =>
                          setFormState((current) => ({
                            ...current,
                            [provider.provider_id]: {
                              ...current[provider.provider_id],
                              creator_markup_bps: e.target.value,
                            },
                          }))
                        }
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-3 text-sm text-white outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setEditingId(isEditing ? null : provider.provider_id)}
                      className="px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-xs font-bold text-white flex items-center gap-2"
                    >
                      <Settings className="w-4 h-4" />
                      {isEditing ? 'Close Editor' : 'Edit Gateway'}
                    </button>
                    <button
                      type="button"
                      onClick={() => saveProvider(provider)}
                      className="px-4 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-xs font-bold text-white flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      Save Changes
                    </button>
                  </div>

                  {isTripleA ? (
                    <p className="text-[11px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 rounded-xl px-3 py-3">
                      TripleA is intended for crypto-to-crypto and crypto-to-fiat routing. Assign it only where the merchant flow actually uses crypto rails.
                    </p>
                  ) : isAuthorizeNet ? (
                    <p className="text-[11px] text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded-xl px-3 py-3">
                      Authorize.Net uses Accept Hosted. Elite Pay hands the customer into the hosted form and finalizes payment from verified webhooks.
                    </p>
                  ) : isPayFunnels ? (
                    <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-3">
                      PayFunnels is one-time only in this rollout. Live checkout stays behind provider health checks, and webhook confirmation is API-verified before payment completion.
                    </p>
                  ) : isWix ? (
                    <p className="text-[11px] text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded-xl px-3 py-3">
                      Wix Checkout creates hosted Wix payment links. Use it only for merchants mapped to the configured Wix app/site instance.
                    </p>
                  ) : isTelecomStripe ? (
                    <p className="text-[11px] text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded-xl px-3 py-3">
                      Telecom Stripe uses Stripe-hosted Checkout Sessions with idempotent session creation and webhook confirmation before payment completion.
                    </p>
                  ) : (
                    <p className="text-[11px] text-surface-500 bg-white/5 border border-white/10 rounded-xl px-3 py-3">
                      SafePay minimum defaults to $5.00. Merchant-facing link creation and checkout now enforce this threshold.
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
