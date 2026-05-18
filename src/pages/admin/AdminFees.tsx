import { useEffect, useState } from 'react'
import { adminApi, feeApi, providerApi } from '@/services/api'
import toast from 'react-hot-toast'
import { normalizeApiError } from '@/utils/normalizeApiError'

type PlatformOption = {
  platform_id: string
  platform_name: string
}

type ProviderOption = {
  provider_id: string
  name: string
}

type FeeRecord = {
  fee_id: string
  fee_type?: 'percentage' | 'flat'
  value?: number
  is_enabled: boolean
  organization_id?: string
  provider_id?: string
  notes?: string
  customer_bears_percent?: number
  merchant_platform_fee_percent?: number
}

type FeeRequestRecord = {
  request_id: string
  organization_id: string
  provider_id?: string
  requested_fee_type?: 'percentage' | 'flat'
  requested_value?: number
  currency?: string
  status: 'pending' | 'approved' | 'rejected'
  requested_by?: string
  reviewed_by?: string
  customer_bears_percent?: number
  merchant_platform_fee_percent?: number
}

const pickItems = <T,>(payload: any): T[] => {
  if (Array.isArray(payload)) return payload as T[]
  if (Array.isArray(payload?.items)) return payload.items as T[]
  if (Array.isArray(payload?.data)) return payload.data as T[]
  if (Array.isArray(payload?.data?.items)) return payload.data.items as T[]
  return []
}

export default function AdminFees() {
  const [platforms, setPlatforms] = useState<PlatformOption[]>([])
  const [providers, setProviders] = useState<ProviderOption[]>([])
  const [fees, setFees] = useState<FeeRecord[]>([])
  const [requests, setRequests] = useState<FeeRequestRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    organization_id: '',
    provider_id: '',
    customer_bears_percent: '',
    merchant_platform_fee_percent: '',
    fee_type: 'percentage',
    value: '',
    currency: 'USD',
    notes: '',
  })

  const userRole = String(JSON.parse(localStorage.getItem('elite_pay_user') || '{}')?.role || '')
  const isSuperAdmin = userRole === 'super_admin'

  const loadData = async () => {
    setLoading(true)
    try {
      const [platformRes, providerRes, feeRes, requestRes] = await Promise.all([
        adminApi.listPlatforms(),
        providerApi.list({ limit: 100 }),
        feeApi.list({ limit: 100 }),
        feeApi.listRequests({ limit: 100 }),
      ])

      setPlatforms(
        pickItems<any>(platformRes.data).map((platform) => ({
          platform_id: String(platform.platform_id),
          platform_name: String(platform.platform_name || platform.name || platform.platform_id),
        })),
      )
      setProviders(
        pickItems<any>(providerRes.data).map((provider) => ({
          provider_id: String(provider.provider_id),
          name: String(provider.name || provider.router_name || provider.slug || provider.provider_id),
        })),
      )
      setFees(pickItems<FeeRecord>(feeRes.data))
      setRequests(pickItems<FeeRequestRecord>(requestRes.data))
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Unable to load fee controls')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const sanitizeNumber = (value: string) => {
    if (!value.trim()) return undefined
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.organization_id && !form.provider_id) {
      toast.error('Choose at least an organization or provider')
      return
    }

    const payload = {
      organization_id: form.organization_id || undefined,
      provider_id: form.provider_id || undefined,
      fee_type: form.fee_type || undefined,
      value: sanitizeNumber(form.value),
      currency: form.currency || undefined,
      notes: form.notes || undefined,
      customer_bears_percent: sanitizeNumber(form.customer_bears_percent),
      merchant_platform_fee_percent: sanitizeNumber(form.merchant_platform_fee_percent),
    }

    if (
      payload.value === undefined &&
      payload.customer_bears_percent === undefined &&
      payload.merchant_platform_fee_percent === undefined
    ) {
      toast.error('Provide at least one fee setting')
      return
    }

    try {
      setSaving(true)
      if (isSuperAdmin) {
        await feeApi.create(payload)
        toast.success('Fee override saved')
      } else {
        await feeApi.createRequest({
          ...payload,
          organization_id: form.organization_id,
        })
        toast.success('Fee change request submitted')
      }
      setForm({
        organization_id: '',
        provider_id: '',
        customer_bears_percent: '',
        merchant_platform_fee_percent: '',
        fee_type: 'percentage',
        value: '',
        currency: 'USD',
        notes: '',
      })
      void loadData()
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Failed to save fee override')
    } finally {
      setSaving(false)
    }
  }

  const toggleFee = async (fee: FeeRecord) => {
    try {
      await feeApi.update(fee.fee_id, { is_enabled: !fee.is_enabled })
      toast.success('Fee override updated')
      void loadData()
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Could not update fee override')
    }
  }

  const reviewRequest = async (requestId: string, decision: 'approved' | 'rejected') => {
    try {
      await feeApi.reviewRequest(requestId, { decision })
      toast.success(`Request ${decision}`)
      void loadData()
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Unable to review request')
    }
  }

  return (
    <div className="space-y-6 max-w-6xl animate-fade-in">
      <div className="glass-card px-6 py-6 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Fee Configuration</h1>
          <p className="text-sm text-surface-500">
            Configure customer uplift and merchant platform fee per organization and provider.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-surface-500 mb-1.5 block">Organization</label>
            <select
              className="w-full h-12 px-4 rounded-2xl bg-black/40 border border-white/10 outline-none transition-all text-sm font-medium text-white"
              value={form.organization_id}
              onChange={(e) => setForm((current) => ({ ...current, organization_id: e.target.value }))}
            >
              <option value="" className="bg-[#0b0f1a]">Any organization</option>
              {platforms.map((platform) => (
                <option key={platform.platform_id} value={platform.platform_id} className="bg-[#0b0f1a]">
                  {platform.platform_name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-surface-500 mb-1.5 block">Provider</label>
            <select
              className="w-full h-12 px-4 rounded-2xl bg-black/40 border border-white/10 outline-none transition-all text-sm font-medium text-white"
              value={form.provider_id}
              onChange={(e) => setForm((current) => ({ ...current, provider_id: e.target.value }))}
            >
              <option value="" className="bg-[#0b0f1a]">Any provider</option>
              {providers.map((provider) => (
                <option key={provider.provider_id} value={provider.provider_id} className="bg-[#0b0f1a]">
                  {provider.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-surface-500 mb-1.5 block">Customer Bears (%)</label>
            <input
              type="number"
              step="0.01"
              value={form.customer_bears_percent}
              onChange={(e) => setForm((current) => ({ ...current, customer_bears_percent: e.target.value }))}
              className="w-full h-12 px-4 rounded-2xl bg-black/40 border border-white/10 outline-none transition-all text-sm font-medium text-white"
              placeholder="20"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-surface-500 mb-1.5 block">Merchant Platform Fee (%)</label>
            <input
              type="number"
              step="0.01"
              value={form.merchant_platform_fee_percent}
              onChange={(e) => setForm((current) => ({ ...current, merchant_platform_fee_percent: e.target.value }))}
              className="w-full h-12 px-4 rounded-2xl bg-black/40 border border-white/10 outline-none transition-all text-sm font-medium text-white"
              placeholder="50"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-surface-500 mb-1.5 block">Legacy Fee Type</label>
            <select
              className="w-full h-12 px-4 rounded-2xl bg-black/40 border border-white/10 outline-none transition-all text-sm font-medium text-white"
              value={form.fee_type}
              onChange={(e) => setForm((current) => ({ ...current, fee_type: e.target.value }))}
            >
              <option value="percentage" className="bg-[#0b0f1a]">Percentage (%)</option>
              <option value="flat" className="bg-[#0b0f1a]">Flat amount ($)</option>
            </select>
          </div>

          <div className="space-y-1 md:col-span-2">
            <label className="text-xs font-bold text-surface-500 mb-1.5 block">Legacy Value</label>
            <input
              type="number"
              step="0.01"
              value={form.value}
              onChange={(e) => setForm((current) => ({ ...current, value: e.target.value }))}
              className="w-full h-12 px-4 rounded-2xl bg-black/40 border border-white/10 outline-none transition-all text-sm font-medium text-white"
              placeholder="Rate or flat amount"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-surface-500 mb-1.5 block">Currency</label>
            <input
              value={form.currency}
              onChange={(e) => setForm((current) => ({ ...current, currency: e.target.value }))}
              className="w-full h-12 px-4 rounded-2xl bg-black/40 border border-white/10 outline-none transition-all text-sm font-medium text-white"
              placeholder="USD"
            />
          </div>

          <div className="space-y-1 md:col-span-3">
            <label className="text-xs font-bold text-surface-500 mb-1.5 block">Notes</label>
            <input
              value={form.notes}
              onChange={(e) => setForm((current) => ({ ...current, notes: e.target.value }))}
              className="w-full h-12 px-4 rounded-2xl bg-black/40 border border-white/10 outline-none transition-all text-sm font-medium text-white"
              placeholder="Optional reason"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              className="w-full h-14 rounded-2xl bg-gradient-to-r from-brand-500 to-cyan-600 text-sm font-bold uppercase tracking-widest text-white shadow-lg shadow-brand-500/20 active:scale-95 transition-all"
              disabled={saving}
            >
              {saving ? 'Saving...' : isSuperAdmin ? 'Save Override' : 'Submit Fee Request'}
            </button>
          </div>
        </form>
      </div>

      <div className="glass-card p-6 space-y-3">
        <h2 className="text-xl font-bold text-white">Existing Overrides</h2>
        {loading ? (
          <p className="text-sm text-surface-500">Loading overrides...</p>
        ) : fees.length === 0 ? (
          <p className="text-sm text-surface-500">No overrides configured yet.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {fees.map((fee) => (
              <div key={fee.fee_id} className="py-3 flex items-center justify-between text-sm gap-4">
                <div>
                  <p className="font-semibold text-white">
                    {Number.isFinite(Number(fee.customer_bears_percent))
                      ? `Customer bears ${fee.customer_bears_percent}%`
                      : null}
                    {Number.isFinite(Number(fee.customer_bears_percent)) &&
                    Number.isFinite(Number(fee.merchant_platform_fee_percent))
                      ? ' • '
                      : null}
                    {Number.isFinite(Number(fee.merchant_platform_fee_percent))
                      ? `Merchant fee ${fee.merchant_platform_fee_percent}%`
                      : null}
                    {!Number.isFinite(Number(fee.customer_bears_percent)) &&
                    !Number.isFinite(Number(fee.merchant_platform_fee_percent))
                      ? fee.fee_type === 'percentage'
                        ? `${fee.value}%`
                        : `$${fee.value}`
                      : null}
                  </p>
                  <p className="text-[11px] text-surface-500">
                    {fee.organization_id ? `Org ${fee.organization_id}` : ''}
                    {fee.provider_id ? ` | Provider ${fee.provider_id}` : ''}
                    {fee.notes ? ` • ${fee.notes}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleFee(fee)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold ${
                    fee.is_enabled
                      ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                      : 'bg-white/5 text-surface-400 border border-white/10'
                  }`}
                >
                  {fee.is_enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass-card p-6 space-y-3">
        <h2 className="text-xl font-bold text-white">Fee Change Requests</h2>
        {requests.length === 0 ? (
          <p className="text-sm text-surface-500">No fee change requests yet.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {requests.map((request) => (
              <div key={request.request_id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-white">
                    {Number.isFinite(Number(request.customer_bears_percent))
                      ? `Customer bears ${request.customer_bears_percent}%`
                      : null}
                    {Number.isFinite(Number(request.customer_bears_percent)) &&
                    Number.isFinite(Number(request.merchant_platform_fee_percent))
                      ? ' • '
                      : null}
                    {Number.isFinite(Number(request.merchant_platform_fee_percent))
                      ? `Merchant fee ${request.merchant_platform_fee_percent}%`
                      : null}
                    {!Number.isFinite(Number(request.customer_bears_percent)) &&
                    !Number.isFinite(Number(request.merchant_platform_fee_percent))
                      ? request.requested_fee_type === 'percentage'
                        ? `${request.requested_value}%`
                        : `$${request.requested_value}`
                      : null}
                  </p>
                  <p className="text-[11px] text-surface-500">
                    Org: {request.organization_id}
                    {request.provider_id ? ` | Provider: ${request.provider_id}` : ''}
                    {request.requested_by ? ` | By: ${request.requested_by}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-2 rounded-xl border border-white/10 bg-white/5 text-xs font-bold uppercase text-white">
                    {request.status}
                  </span>
                  {isSuperAdmin && request.status === 'pending' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => reviewRequest(request.request_id, 'approved')}
                        className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-emerald-300"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewRequest(request.request_id, 'rejected')}
                        className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-300"
                      >
                        Reject
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
