import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { adminApi, feeApi, organizationApi } from '@/services/api'
import toast from 'react-hot-toast'
import { normalizeApiError } from '@/utils/normalizeApiError'
import { isNestaPayBrand } from '@/lib/appBrand'

type OrganizationRecord = {
  organization_id: string
  name: string
  platform_id?: string
}

type ProviderRecord = {
  provider_id: string
  name: string
  router_name?: string
}

type MappingRecord = {
  mapping_id: string
  provider_id: string
  router_name: string
  enabled: boolean
  priority: number
  createdAt?: string
}

type TieredFlatFeeRule = {
  min_amount_cents?: number
  max_amount_cents?: number
  fee_cents: number
  label?: string
}

type FeeRecord = {
  fee_id: string
  organization_id?: string
  provider_id?: string
  product_id?: string
  is_enabled: boolean
  notes?: string
  tiered_flat_fees?: TieredFlatFeeRule[]
}

type ProductCredential = {
  _id?: string
  id?: string
  name?: string
  key_prefix?: string
  credential_mode?: 'live' | 'sandbox'
}

type OrganizationProduct = {
  product_id: string
  name: string
  domains?: string[]
  status?: string
  is_default?: boolean
  high_volatility?: boolean
  credentials?: ProductCredential[]
}

const pickItems = <T,>(payload: any): T[] => {
  if (Array.isArray(payload)) return payload as T[]
  if (Array.isArray(payload?.platforms)) return payload.platforms as T[]
  if (Array.isArray(payload?.organizations)) return payload.organizations as T[]
  if (Array.isArray(payload?.items)) return payload.items as T[]
  if (Array.isArray(payload?.data)) return payload.data as T[]
  if (Array.isArray(payload?.data?.items)) return payload.data.items as T[]
  if (Array.isArray(payload?.data?.platforms)) return payload.data.platforms as T[]
  if (Array.isArray(payload?.data?.organizations)) return payload.data.organizations as T[]
  return []
}

const sanitizeNumber = (value: string) => {
  if (!value.trim()) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

const dollarsToCents = (value: string) => {
  const parsed = sanitizeNumber(value)
  return parsed === undefined ? undefined : Math.max(0, Math.round(parsed * 100))
}

const centsToDollars = (value?: number) => {
  if (value === undefined || value === null) return ''
  return (Number(value) / 100).toFixed(2)
}

const formatTieredFlatFees = (tiers?: TieredFlatFeeRule[]) => {
  if (!Array.isArray(tiers) || tiers.length === 0) return 'No fixed fee tiers configured'
  return tiers
    .map((tier) => {
      const fee = `$${centsToDollars(tier.fee_cents)}`
      if (tier.label) return `${tier.label}: ${fee}`
      if (tier.min_amount_cents != null && tier.max_amount_cents != null) {
        return `$${centsToDollars(tier.min_amount_cents)}-$${centsToDollars(tier.max_amount_cents)}: ${fee}`
      }
      if (tier.min_amount_cents != null) return `$${centsToDollars(tier.min_amount_cents)}+: ${fee}`
      return fee
    })
    .join(' | ')
}

export default function AdminMappings() {
  const [organizations, setOrganizations] = useState<OrganizationRecord[]>([])
  const [providers, setProviders] = useState<ProviderRecord[]>([])
  const [selectedOrganization, setSelectedOrganization] = useState('')
  const [mappings, setMappings] = useState<MappingRecord[]>([])
  const [fees, setFees] = useState<FeeRecord[]>([])
  const [products, setProducts] = useState<OrganizationProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [mappingLoading, setMappingLoading] = useState(false)
  const [feeLoading, setFeeLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feeSaving, setFeeSaving] = useState(false)
  const [productSaving, setProductSaving] = useState(false)
  const [revealedCredential, setRevealedCredential] = useState<{ key?: string; secret_raw?: string } | null>(null)
  const [form, setForm] = useState({
    provider_id: '',
    priority: '0',
    enabled: true,
  })
  const [feeForm, setFeeForm] = useState({
    provider_id: '',
    fixed_under_threshold: '',
    fixed_threshold: '500',
    fixed_at_or_above_threshold: '',
  })
  const [productForm, setProductForm] = useState({
    name: '',
    domains: '',
    high_volatility: false,
  })
  const [productFeeForm, setProductFeeForm] = useState<Record<string, { customer: string; merchant: string }>>({})

  const liveAssignableProviders = useMemo(
    () => {
      const allowed = ['SafePay', 'TripleA', 'AuthorizeNet', 'PayFunnels', 'TelecomStripe']
      if (isNestaPayBrand()) allowed.push('WixPayLinks')
      return providers.filter((provider) => allowed.includes(String(provider.router_name || '')))
    },
    [providers],
  )

  const selectedOrganizationRecord = organizations.find(
    (organization) => organization.organization_id === selectedOrganization,
  )

  const selectedFee = fees.find((fee) => fee.provider_id === feeForm.provider_id)
  const enabledMappings = useMemo(() => mappings.filter((mapping) => mapping.enabled), [mappings])
  const disabledMappings = useMemo(() => mappings.filter((mapping) => !mapping.enabled), [mappings])

  const loadProducts = async (organizationId: string) => {
    if (!organizationId) return
    try {
      const res = await organizationApi.listProducts(organizationId)
      const rows = pickItems<OrganizationProduct>(res.data)
      setProducts(rows)
      setProductFeeForm((current) => {
        const next = { ...current }
        rows.forEach((product) => {
          if (!next[product.product_id]) next[product.product_id] = { customer: '', merchant: '' }
        })
        return next
      })
    } catch (err) {
      setProducts([])
      toast.error(normalizeApiError(err).message || 'Unable to load sub-products')
    }
  }

  const loadInitialData = async () => {
    setLoading(true)
    try {
      let orgRows: OrganizationRecord[] = []
      try {
        const orgRes = await organizationApi.list({ limit: 100 })
        orgRows = pickItems<any>(orgRes.data)
          .map((row) => ({
            organization_id: String(row.organization_id || row.id || ''),
            name: String(row.name || row.organization_name || row.platform_name || row.organization_id),
            platform_id: row.platform_id ? String(row.platform_id) : undefined,
          }))
          .filter((row) => row.organization_id)
      } catch {
        const platformRes = await adminApi.listPlatforms({ limit: 100 })
        orgRows = pickItems<any>(platformRes.data)
          .map((row) => ({
            organization_id: String(row.organization_id || row.platform_id || ''),
            name: String(row.organization_name || row.platform_name || row.name || row.platform_id),
            platform_id: row.platform_id ? String(row.platform_id) : undefined,
          }))
          .filter((row) => row.organization_id)
      }

      setOrganizations(orgRows)
      if (orgRows[0]?.organization_id) setSelectedOrganization(orgRows[0].organization_id)

      try {
        const providerRes = await adminApi.listProviders({ limit: 100 })
        const providerRows = pickItems<any>(providerRes.data)
          .map((row) => ({
            provider_id: String(row.provider_id),
            name: String(row.name || row.router_name || row.slug || row.provider_id),
            router_name: row.router_name ? String(row.router_name) : undefined,
          }))
          .filter((row) => row.provider_id)
        setProviders(providerRows)
      } catch (err) {
        setProviders([])
        toast.error(normalizeApiError(err).message || 'Unable to load provider options')
      }
    } catch (err) {
      setOrganizations([])
      toast.error(normalizeApiError(err).message || 'Unable to load organizations')
    } finally {
      setLoading(false)
    }
  }

  const loadMappings = async (organizationId: string) => {
    if (!organizationId) return
    setMappingLoading(true)
    try {
      const res = await organizationApi.listProviders(organizationId, { limit: 100 })
      setMappings(pickItems<MappingRecord>(res.data))
    } catch (err) {
      setMappings([])
      toast.error(normalizeApiError(err).message || 'Unable to load provider mappings')
    } finally {
      setMappingLoading(false)
    }
  }

  const loadFees = async (organizationId: string) => {
    if (!organizationId) return
    setFeeLoading(true)
    try {
      const res = await feeApi.list({ organization_id: organizationId, limit: 100 })
      setFees(pickItems<FeeRecord>(res.data))
    } catch (err) {
      setFees([])
      toast.error(normalizeApiError(err).message || 'Unable to load fixed fee settings')
    } finally {
      setFeeLoading(false)
    }
  }

  useEffect(() => {
    void loadInitialData()
  }, [])

  useEffect(() => {
    if (selectedOrganization) {
      void loadMappings(selectedOrganization)
      void loadFees(selectedOrganization)
      void loadProducts(selectedOrganization)
    }
  }, [selectedOrganization])

  const handleCreateProduct = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedOrganization || !productForm.name.trim()) return
    setProductSaving(true)
    try {
      await organizationApi.createProduct(selectedOrganization, {
        name: productForm.name.trim(),
        domains: productForm.domains
          .split(',')
          .map((domain) => domain.trim())
          .filter(Boolean),
        high_volatility: productForm.high_volatility,
      })
      setProductForm({ name: '', domains: '', high_volatility: false })
      await loadProducts(selectedOrganization)
      toast.success('Sub-product created')
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Unable to create sub-product')
    } finally {
      setProductSaving(false)
    }
  }

  const toggleHighVolatility = async (product: OrganizationProduct) => {
    if (!selectedOrganization) return
    try {
      await organizationApi.updateProduct(selectedOrganization, product.product_id, {
        high_volatility: !product.high_volatility,
      })
      await loadProducts(selectedOrganization)
      toast.success('Sub-product privacy updated')
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Unable to update sub-product')
    }
  }

  const createCredential = async (product: OrganizationProduct, mode: 'live' | 'sandbox') => {
    if (!selectedOrganization) return
    try {
      const res = await organizationApi.createProductCredential(selectedOrganization, product.product_id, {
        mode,
        name: `${product.name} ${mode} key`,
      })
      setRevealedCredential({
        key: res.data?.data?.key,
        secret_raw: res.data?.data?.secret_raw,
      })
      await loadProducts(selectedOrganization)
      toast.success(`${mode === 'live' ? 'Live' : 'Sandbox'} credential created`)
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Unable to create credential')
    }
  }

  const saveProductFees = async (product: OrganizationProduct) => {
    if (!selectedOrganization) return
    const form = productFeeForm[product.product_id] || { customer: '', merchant: '' }
    const customer = sanitizeNumber(form.customer)
    const merchant = sanitizeNumber(form.merchant)
    if (customer === undefined && merchant === undefined) {
      toast.error('Enter at least one product commission value')
      return
    }
    try {
      await organizationApi.updateProductFees(selectedOrganization, product.product_id, {
        ...(customer !== undefined ? { customer_bears_percent: customer } : {}),
        ...(merchant !== undefined ? { merchant_platform_fee_percent: merchant } : {}),
      })
      toast.success('Product commission saved')
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Unable to save product fees')
    }
  }

  useEffect(() => {
    if (feeForm.provider_id) return

    const preferredMapping =
      (isNestaPayBrand()
        ? mappings.find((mapping) => mapping.enabled && mapping.router_name === 'WixPayLinks')
        : undefined) ||
      mappings.find((mapping) => mapping.enabled && mapping.router_name === 'PayFunnels') ||
      mappings.find((mapping) => mapping.enabled && mapping.router_name === 'AuthorizeNet')
    const firstMappedProvider = mappings.find((mapping) => mapping.enabled)?.provider_id
    const firstAssignableProvider = liveAssignableProviders[0]?.provider_id
    const defaultProvider = preferredMapping?.provider_id || firstMappedProvider || firstAssignableProvider || ''

    if (defaultProvider) {
      setFeeForm((current) => ({ ...current, provider_id: defaultProvider }))
    }
  }, [feeForm.provider_id, liveAssignableProviders, mappings])

  useEffect(() => {
    const fee = fees.find((item) => item.provider_id === feeForm.provider_id)
    if (!fee) {
      setFeeForm((current) => ({
        ...current,
        fixed_under_threshold: '',
        fixed_threshold: current.fixed_threshold || '500',
        fixed_at_or_above_threshold: '',
      }))
      return
    }

    const tiers = Array.isArray(fee.tiered_flat_fees) ? fee.tiered_flat_fees : []
    const underTier = tiers.find((tier) => tier.min_amount_cents === 0 && tier.max_amount_cents != null)
    const aboveTier = tiers.find((tier) => tier.min_amount_cents != null && tier.max_amount_cents == null)
    const threshold = aboveTier?.min_amount_cents ?? (underTier?.max_amount_cents != null ? underTier.max_amount_cents + 1 : 50000)

    setFeeForm((current) => ({
      ...current,
      fixed_under_threshold: underTier ? centsToDollars(underTier.fee_cents) : '',
      fixed_threshold: centsToDollars(threshold),
      fixed_at_or_above_threshold: aboveTier ? centsToDollars(aboveTier.fee_cents) : '',
    }))
  }, [feeForm.provider_id, fees])

  const buildTieredFlatFees = () => {
    const underFee = dollarsToCents(feeForm.fixed_under_threshold)
    const threshold = dollarsToCents(feeForm.fixed_threshold)
    const atOrAboveFee = dollarsToCents(feeForm.fixed_at_or_above_threshold)
    if (underFee === undefined && atOrAboveFee === undefined) return undefined

    const safeThreshold = threshold && threshold > 0 ? threshold : 50000
    const tiers: TieredFlatFeeRule[] = []
    if (underFee !== undefined) {
      tiers.push({
        min_amount_cents: 0,
        max_amount_cents: safeThreshold - 1,
        fee_cents: underFee,
        label: `Under $${centsToDollars(safeThreshold)}`,
      })
    }
    if (atOrAboveFee !== undefined) {
      tiers.push({
        min_amount_cents: safeThreshold,
        fee_cents: atOrAboveFee,
        label: `$${centsToDollars(safeThreshold)} and above`,
      })
    }
    return tiers
  }

  const handleAddMapping = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOrganization || !form.provider_id) {
      toast.error('Choose an organization and provider')
      return
    }
    try {
      setSaving(true)
      await organizationApi.assignProvider(selectedOrganization, {
        provider_id: form.provider_id,
        priority: Number(form.priority) || 0,
        enabled: form.enabled,
      })
      toast.success('Provider assigned to organization')
      setForm({ provider_id: '', priority: '0', enabled: true })
      await loadMappings(selectedOrganization)
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Failed to assign provider')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveFixedFees = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOrganization || !feeForm.provider_id) {
      toast.error('Choose an organization and provider')
      return
    }

    const tieredFlatFees = buildTieredFlatFees()
    if (!tieredFlatFees) {
      toast.error('Provide at least one fixed fee amount')
      return
    }

    try {
      setFeeSaving(true)
      const payload = {
        organization_id: selectedOrganization,
        provider_id: feeForm.provider_id,
        tiered_flat_fees: tieredFlatFees,
        notes: 'Organization provider fixed fee tiers',
        currency: 'USD',
      }

      if (selectedFee?.fee_id) {
        await feeApi.update(selectedFee.fee_id, payload)
        toast.success('Fixed fee tiers updated')
      } else {
        await feeApi.create(payload)
        toast.success('Fixed fee tiers saved')
      }

      await loadFees(selectedOrganization)
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Failed to save fixed fee tiers')
    } finally {
      setFeeSaving(false)
    }
  }

  const toggleMapping = async (mapping: MappingRecord) => {
    if (!selectedOrganization) return
    try {
      await organizationApi.updateProviderMapping(selectedOrganization, mapping.mapping_id, {
        enabled: !mapping.enabled,
      })
      toast.success('Mapping updated')
      await loadMappings(selectedOrganization)
    } catch (err) {
      toast.error(normalizeApiError(err).message || 'Failed to update mapping')
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Organization Mapping</h1>
        <p className="text-sm text-surface-500">
          Assign live providers per merchant organization and configure provider-specific fixed fee tiers.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-card p-6 border border-white/5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Organization</h2>
              <p className="text-xs text-surface-500">Select the merchant org you want to route.</p>
            </div>

            {loading ? (
              <p className="text-sm text-surface-500">Loading organizations...</p>
            ) : organizations.length === 0 ? (
              <div className="rounded-xl border border-white/5 bg-black/20 px-4 py-4 text-sm text-surface-500">
                No organizations are available yet. Approve or create a merchant first, then return here to assign routing.
              </div>
            ) : (
              <div className="space-y-3">
                <select
                  value={selectedOrganization}
                  onChange={(e) => {
                    setSelectedOrganization(e.target.value)
                    setFeeForm({
                      provider_id: '',
                      fixed_under_threshold: '',
                      fixed_threshold: '500',
                      fixed_at_or_above_threshold: '',
                    })
                  }}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
                >
                  <option value="">Select organization...</option>
                  {organizations.map((organization) => (
                    <option key={organization.organization_id} value={organization.organization_id} className="text-black">
                      {organization.name}
                    </option>
                  ))}
                </select>

                {selectedOrganization ? (
                  <div className="rounded-xl border border-brand-500/20 bg-brand-500/5 px-4 py-3">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-surface-500">Selected</div>
                    <div className="mt-1 text-sm font-bold text-white">
                      {selectedOrganizationRecord?.name || 'Organization'}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-surface-500">{selectedOrganization}</div>
                    {selectedOrganizationRecord?.platform_id ? (
                      <div className="mt-1 text-[11px] font-mono text-surface-600">
                        Platform {selectedOrganizationRecord.platform_id}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className="glass-card p-6 border border-white/5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Sub-products</h2>
              <p className="text-xs text-surface-500">
                Create domain/product credentials without splitting the organization.
              </p>
            </div>

            {revealedCredential ? (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-100 space-y-2">
                <div className="font-bold uppercase tracking-widest text-emerald-300">Copy now</div>
                <div className="break-all font-mono">Key: {revealedCredential.key}</div>
                <div className="break-all font-mono">Secret: {revealedCredential.secret_raw}</div>
              </div>
            ) : null}

            <form onSubmit={handleCreateProduct} className="space-y-3">
              <input
                value={productForm.name}
                onChange={(event) => setProductForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Product name, e.g. XME Checkout"
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
              />
              <input
                value={productForm.domains}
                onChange={(event) => setProductForm((current) => ({ ...current, domains: event.target.value }))}
                placeholder="domains, comma-separated"
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
              />
              <label className="flex items-center justify-between rounded-xl border border-white/5 px-3 py-3 text-xs text-white">
                <span>High-Volatility privacy</span>
                <input
                  type="checkbox"
                  checked={productForm.high_volatility}
                  onChange={(event) =>
                    setProductForm((current) => ({ ...current, high_volatility: event.target.checked }))
                  }
                />
              </label>
              <button
                type="submit"
                disabled={!selectedOrganization || !productForm.name.trim() || productSaving}
                className="w-full py-3 bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all"
              >
                {productSaving ? 'Creating...' : 'Create Sub-product'}
              </button>
            </form>
          </div>

          <div className="glass-card p-6 border border-white/5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Assign Provider</h2>
              <p className="text-xs text-surface-500">
                Keep only the providers this organization should actually use for live checkout.
              </p>
            </div>

            <form onSubmit={handleAddMapping} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                  Provider
                </label>
                <select
                  value={form.provider_id}
                  onChange={(e) => setForm((current) => ({ ...current, provider_id: e.target.value }))}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
                >
                  <option value="">Select provider...</option>
                  {liveAssignableProviders.map((provider) => (
                    <option key={provider.provider_id} value={provider.provider_id} className="text-black">
                      {provider.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                  Priority
                </label>
                <input
                  type="number"
                  value={form.priority}
                  onChange={(e) => setForm((current) => ({ ...current, priority: e.target.value }))}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
                />
                <p className="mt-2 text-[11px] text-surface-500">Lower values win.</p>
              </div>

              <label className="flex items-center justify-between rounded-xl border border-white/5 px-3 py-3 text-xs text-white">
                <span>Enable mapping</span>
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm((current) => ({ ...current, enabled: e.target.checked }))}
                />
              </label>

              <button
                type="submit"
                disabled={!selectedOrganization || !form.provider_id || saving}
                className="w-full py-4 bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all"
              >
                {saving ? 'Assigning...' : 'Assign Provider'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="glass-card border border-white/5 overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Product Credentials</h3>
                <p className="text-xs text-surface-500 mt-1">
                  Each sub-product can have its own live/sandbox key pair and commission override.
                </p>
              </div>
              <span className="rounded-full bg-white/5 px-3 py-1 text-[10px] font-bold text-surface-300">
                {products.length} Products
              </span>
            </div>
            <div className="divide-y divide-white/5">
              {products.length === 0 ? (
                <div className="p-10 text-center text-surface-500">No sub-products yet.</div>
              ) : (
                products.map((product) => {
                  const productFees = productFeeForm[product.product_id] || { customer: '', merchant: '' }
                  return (
                    <div key={product.product_id} className="p-6 space-y-5">
                      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-white">{product.name}</p>
                            {product.is_default ? (
                              <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold text-blue-200">
                                Default
                              </span>
                            ) : null}
                            {product.high_volatility ? (
                              <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                                High-Volatility
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-[11px] font-mono text-surface-500">{product.product_id}</p>
                          {product.domains?.length ? (
                            <p className="mt-2 text-xs text-surface-400">{product.domains.join(', ')}</p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleHighVolatility(product)}
                          className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/5"
                        >
                          {product.high_volatility ? 'Disable Privacy' : 'Enable Privacy'}
                        </button>
                      </div>

                      <div className="grid md:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => createCredential(product, 'live')}
                          className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-xs font-bold text-emerald-100"
                        >
                          Create Live Key
                        </button>
                        <button
                          type="button"
                          onClick={() => createCredential(product, 'sandbox')}
                          className="rounded-xl bg-sky-500/10 border border-sky-500/20 px-4 py-3 text-xs font-bold text-sky-100"
                        >
                          Create Sandbox Key
                        </button>
                      </div>

                      {product.credentials?.length ? (
                        <div className="grid md:grid-cols-2 gap-2">
                          {product.credentials.map((credential) => (
                            <div
                              key={String(credential._id || credential.id || credential.key_prefix)}
                              className="rounded-xl border border-white/5 bg-black/20 px-3 py-2 text-xs"
                            >
                              <div className="font-bold text-white">{credential.name || 'Product key'}</div>
                              <div className="mt-1 font-mono text-surface-500">
                                {credential.credential_mode || 'live'} · {credential.key_prefix || 'epk_...'}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      <div className="grid md:grid-cols-3 gap-3 items-end">
                        <div>
                          <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                            Customer Fee %
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={productFees.customer}
                            onChange={(event) =>
                              setProductFeeForm((current) => ({
                                ...current,
                                [product.product_id]: { ...productFees, customer: event.target.value },
                              }))
                            }
                            placeholder="7.5"
                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                            Merchant Fee %
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={productFees.merchant}
                            onChange={(event) =>
                              setProductFeeForm((current) => ({
                                ...current,
                                [product.product_id]: { ...productFees, merchant: event.target.value },
                              }))
                            }
                            placeholder="7.5"
                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => saveProductFees(product)}
                          className="rounded-xl bg-brand-500 hover:bg-brand-600 px-4 py-3 text-xs font-black uppercase tracking-widest text-white"
                        >
                          Save Commission
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          <div className="glass-card border border-white/5 overflow-hidden">
            <div className="p-6 border-b border-white/5">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Active Mappings</h3>
            </div>
            <div className="divide-y divide-white/5">
              {mappingLoading ? (
                <div className="p-12 text-center text-surface-500">Loading mappings...</div>
              ) : enabledMappings.length === 0 ? (
                <div className="p-12 text-center text-surface-500">No providers mapped yet.</div>
              ) : (
                enabledMappings.map((mapping) => (
                  <div key={mapping.mapping_id} className="p-6 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-white">{mapping.router_name}</p>
                      <p className="text-[11px] text-surface-500">Priority {mapping.priority}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMapping(mapping)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold ${
                        mapping.enabled
                          ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                          : 'bg-white/5 text-surface-400 border border-white/10'
                      }`}
                    >
                      {mapping.enabled ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {disabledMappings.length > 0 ? (
            <div className="glass-card border border-white/5 overflow-hidden">
              <div className="p-6 border-b border-white/5">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Disabled Mappings</h3>
              </div>
              <div className="divide-y divide-white/5">
                {disabledMappings.map((mapping) => (
                  <div key={mapping.mapping_id} className="p-6 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-white">{mapping.router_name}</p>
                      <p className="text-[11px] text-surface-500">Priority {mapping.priority}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMapping(mapping)}
                      className="px-3 py-2 rounded-xl text-xs font-bold bg-white/5 text-surface-400 border border-white/10"
                    >
                      Disabled
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="glass-card p-6 border border-white/5 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Additional Fixed Fees</h3>
                <p className="text-xs text-surface-500">
                  Add a small platform fixed fee on top of the existing percentage rules for one provider.
                </p>
              </div>
              <div className="rounded-full border border-brand-500/20 bg-brand-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-brand-200">
                Org Level
              </div>
            </div>

            {feeLoading ? (
              <div className="rounded-xl border border-white/5 bg-black/20 px-4 py-4 text-sm text-surface-500">
                Loading fixed fee settings...
              </div>
            ) : (
              <form onSubmit={handleSaveFixedFees} className="space-y-5">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                      Provider
                    </label>
                    <select
                      value={feeForm.provider_id}
                      onChange={(e) => setFeeForm((current) => ({ ...current, provider_id: e.target.value }))}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
                    >
                      <option value="">Select provider...</option>
                      {liveAssignableProviders.map((provider) => (
                        <option key={provider.provider_id} value={provider.provider_id} className="text-black">
                          {provider.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-xl border border-white/5 bg-black/20 px-4 py-3">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-surface-500">Current tiers</div>
                    <div className="mt-2 text-xs text-white">{formatTieredFlatFees(selectedFee?.tiered_flat_fees)}</div>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                      Fee Below Threshold ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={feeForm.fixed_under_threshold}
                      onChange={(e) =>
                        setFeeForm((current) => ({ ...current, fixed_under_threshold: e.target.value }))
                      }
                      placeholder="0.27"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                      Threshold Amount ($)
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={feeForm.fixed_threshold}
                      onChange={(e) => setFeeForm((current) => ({ ...current, fixed_threshold: e.target.value }))}
                      placeholder="500"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest block mb-2">
                      Fee At/Above Threshold ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={feeForm.fixed_at_or_above_threshold}
                      onChange={(e) =>
                        setFeeForm((current) => ({ ...current, fixed_at_or_above_threshold: e.target.value }))
                      }
                      placeholder="0.97"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-amber-500/15 bg-amber-500/5 px-4 py-3 text-xs text-amber-100">
                  These fixed fees are additive. Existing provider/platform percentage fees remain untouched unless changed on the main fee controls.
                </div>

                <button
                  type="submit"
                  disabled={!selectedOrganization || !feeForm.provider_id || feeSaving}
                  className="w-full md:w-auto px-6 py-4 bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all"
                >
                  {feeSaving ? 'Saving...' : selectedFee ? 'Update Fixed Fees' : 'Save Fixed Fees'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
