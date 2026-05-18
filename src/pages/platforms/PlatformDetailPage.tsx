import { useEffect, useState, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { platformsApi, paymentsApi, analyticsApi, adminApi, organizationApi } from '@/services/api'
import { 
  ArrowLeft, 
  Globe, 
  Key, 
  Webhook, 
  RefreshCcw, 
  ShieldCheck, 
  BarChart3, 
  CreditCard, 
  Users, 
  Settings,
  ExternalLink,
  Loader2,
  Copy,
  Check,
  Zap,
  Eye,
  EyeOff,
  MoreVertical,
  Mail,
  Server,
  XCircle,
  Clock,
  ArrowUpRight
} from 'lucide-react'
import { cn, formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { DataTable } from '@/components/tables/DataTable'
import { Line } from 'react-chartjs-2'
import toast from 'react-hot-toast'
import { isNestaPayBrand } from '@/lib/appBrand'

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
  webhook_url?: string
  status?: string
  is_default?: boolean
  high_volatility?: boolean
  credentials?: ProductCredential[]
  fee_overrides?: Array<{
    provider_id?: string
    customer_bears_percent?: number
    merchant_platform_fee_percent?: number
  }>
}

const pickItems = <T,>(payload: any): T[] => {
  if (Array.isArray(payload)) return payload as T[]
  if (Array.isArray(payload?.items)) return payload.items as T[]
  if (Array.isArray(payload?.data)) return payload.data as T[]
  if (Array.isArray(payload?.data?.items)) return payload.data.items as T[]
  return []
}

export function PlatformDetailPage() {
  const { id } = useParams()
  const [platform, setPlatform] = useState<any>(null)
  const [providers, setProviders] = useState<any[]>([])
  const [transactions, setTransactions] = useState<any[]>([])
  const [analytics, setAnalytics] = useState<any[]>([])
  const [providerCandidates, setProviderCandidates] = useState<any>(null)
  const [organizationId, setOrganizationId] = useState<string | null>(null)
  const [products, setProducts] = useState<OrganizationProduct[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [productsError, setProductsError] = useState('')
  const [productWebhookInputs, setProductWebhookInputs] = useState<Record<string, string>>({})
  const [productWebhookSaving, setProductWebhookSaving] = useState<string | null>(null)
  const [productFeeInputs, setProductFeeInputs] = useState<Record<string, { customer: string; merchant: string }>>({})
  const [productFeeSaving, setProductFeeSaving] = useState<string | null>(null)
  const [credentialMode, setCredentialMode] = useState<'live' | 'sandbox'>('live')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState<string | null>(null)
  const [rotating, setRotating] = useState(false)
  const [activeTxTab, setActiveTxTab] = useState<'successful' | 'pending_failed'>('successful')
  const [hasManualTxTabChoice, setHasManualTxTabChoice] = useState(false)
  const [signingSecret, setSigningSecret] = useState<string | null>(null)
  const [sandboxSigningSecret, setSandboxSigningSecret] = useState<string | null>(null)
  const [credentialsLoading, setCredentialsLoading] = useState(false)
  const [showSecret, setShowSecret] = useState(false)
  const [showSandboxSecret, setShowSandboxSecret] = useState(false)
  const [webhookInput, setWebhookInput] = useState('')
  const [webhookSaving, setWebhookSaving] = useState(false)
  const [sandboxRotating, setSandboxRotating] = useState(false)
  const [policySaving, setPolicySaving] = useState(false)
  const [policyForm, setPolicyForm] = useState({
    pausedProviders: [] as string[],
    selectedGatewayByMethod: {
      fiat_to_crypto: '',
      crypto_to_crypto: '',
      crypto_to_fiat: '',
    },
    providerSettlementDays: 2,
    merchantSettlementDays: 3,
    delayedAfterDays: 5,
    rollingReserveBps: 1000,
    reserveReleaseDays: 120,
    testModeEnabled: true,
    payoutMethods: {
      crypto: true,
      fiat: true,
      otc: true,
    },
  })

  useEffect(() => {
    if (id) {
      fetchPlatformData()
    }
  }, [id, credentialMode])

  const syncInFlightTransactions = async (rows: any[]) => {
    const inflight = rows
      .filter((tx) => ['created', 'pending', 'processing'].includes(String(tx?.status || '').toLowerCase()))
      .slice(0, 10)

    if (inflight.length === 0) return rows

    const synced = await Promise.all(
      inflight.map((tx) => adminApi.syncTransaction(tx.payment_id).then((res) => res.data).catch(() => tx)),
    )

    const byId = new Map(synced.map((tx) => [tx.payment_id, tx]))
    return rows.map((tx) => byId.get(tx.payment_id) || tx)
  }

  const buildAnalyticsRows = (rows: any[]) => {
    const buckets = new Map<string, { _id: string; revenue: number; totalCount: number }>()

    for (let index = 6; index >= 0; index -= 1) {
      const date = new Date()
      date.setHours(0, 0, 0, 0)
      date.setDate(date.getDate() - index)
      const key = date.toISOString().split('T')[0]
      buckets.set(key, { _id: key, revenue: 0, totalCount: 0 })
    }

    rows.forEach((tx) => {
      const createdAt = new Date(tx.createdAt || tx.created_at || Date.now())
      createdAt.setHours(0, 0, 0, 0)
      const key = createdAt.toISOString().split('T')[0]
      if (!buckets.has(key)) return
      const bucket = buckets.get(key)!
      if (['completed', 'success'].includes(String(tx.status || '').toLowerCase())) {
        bucket.revenue += Number(tx.amount_cents || 0)
      }
      bucket.totalCount += 1
    })

    return Array.from(buckets.values())
  }

  const loadOrganizationProducts = async (nextOrganizationId: string) => {
    const cleanId = String(nextOrganizationId || '').trim()
    if (!cleanId) {
      setProducts([])
      setProductsError('')
      return
    }

    try {
      setProductsLoading(true)
      setProductsError('')
      const res = await organizationApi.listProducts(cleanId)
      const rows = pickItems<OrganizationProduct>(res.data)
      setProducts(rows)
      setProductWebhookInputs(
        Object.fromEntries(rows.map((product) => [product.product_id, product.webhook_url || ''])),
      )
      setProductFeeInputs(
        Object.fromEntries(
          rows.map((product) => {
            const defaultOverride = product.fee_overrides?.find((override) => !override.provider_id)
            return [
              product.product_id,
              {
                customer:
                  defaultOverride?.customer_bears_percent != null
                    ? String(defaultOverride.customer_bears_percent)
                    : '',
                merchant:
                  defaultOverride?.merchant_platform_fee_percent != null
                    ? String(defaultOverride.merchant_platform_fee_percent)
                    : '',
              },
            ]
          }),
        ),
      )
    } catch {
      setProducts([])
      setProductsError('Unable to load sub-domain products for this merchant.')
    } finally {
      setProductsLoading(false)
    }
  }

  const saveProductWebhook = async (product: OrganizationProduct) => {
    if (!organizationId) return
    const nextUrl = String(productWebhookInputs[product.product_id] || '').trim()
    try {
      setProductWebhookSaving(product.product_id)
      await organizationApi.updateProduct(organizationId, product.product_id, { webhook_url: nextUrl })
      toast.success('Product webhook saved')
      await loadOrganizationProducts(organizationId)
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Unable to save product webhook')
    } finally {
      setProductWebhookSaving(null)
    }
  }

  const saveProductCommission = async (product: OrganizationProduct) => {
    if (!organizationId) return
    const form = productFeeInputs[product.product_id] || { customer: '', merchant: '' }
    try {
      setProductFeeSaving(product.product_id)
      await organizationApi.updateProductFees(organizationId, product.product_id, {
        customer_bears_percent:
          form.customer.trim().length > 0 ? Number(form.customer) : undefined,
        merchant_platform_fee_percent:
          form.merchant.trim().length > 0 ? Number(form.merchant) : undefined,
      })
      toast.success('Product commission saved')
      await loadOrganizationProducts(organizationId)
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Unable to save product commission')
    } finally {
      setProductFeeSaving(null)
    }
  }

  const fetchPlatformData = async () => {
    try {
      setLoading(true)
      const [pRes, tRes, providerRes, candidateRes] = await Promise.all([
        platformsApi.getById(id!),
        adminApi.listTransactions({ platform_id: id, limit: 100, credential_mode: credentialMode }),
        adminApi.listProviders(),
        platformsApi.getProviderCandidates(id!).catch(() => ({ data: null })),
      ])

      const currentPlatform = pRes.data
      if (!currentPlatform) {
        toast.error('Platform not found')
        return
      }

      setPlatform(currentPlatform)
      setProviders(Array.isArray(providerRes.data) ? providerRes.data : providerRes.data?.items || [])
      setProviderCandidates(candidateRes?.data || null)
      const resolvedOrganizationId = String(
        candidateRes?.data?.organization_id || currentPlatform.organization_id || '',
      ).trim()
      setOrganizationId(resolvedOrganizationId || null)
      void loadOrganizationProducts(resolvedOrganizationId)
      setWebhookInput((currentPlatform.webhook_url as string) || '')
      const preferredGatewayByMethod =
        currentPlatform.operations_profile?.gateway_controls?.preferred_provider_by_payment_type || {}
      const allowedProviders = Array.isArray(currentPlatform.allowed_providers)
        ? currentPlatform.allowed_providers
        : []
      setPolicyForm({
        pausedProviders:
          currentPlatform.operations_profile?.gateway_controls?.paused_provider_slugs || [],
        selectedGatewayByMethod: {
          fiat_to_crypto: String(preferredGatewayByMethod.fiat_to_crypto || allowedProviders[0] || ''),
          crypto_to_crypto: String(preferredGatewayByMethod.crypto_to_crypto || ''),
          crypto_to_fiat: String(preferredGatewayByMethod.crypto_to_fiat || ''),
        },
        providerSettlementDays:
          Number(currentPlatform.operations_profile?.settlement_terms?.provider_settlement_days) || 2,
        merchantSettlementDays:
          Number(currentPlatform.operations_profile?.settlement_terms?.merchant_settlement_days) || 3,
        delayedAfterDays:
          Number(currentPlatform.operations_profile?.settlement_terms?.delayed_after_days) || 5,
        rollingReserveBps:
          Number(currentPlatform.operations_profile?.reserve_policy?.rolling_reserve_bps) || 1000,
        reserveReleaseDays:
          Number(currentPlatform.operations_profile?.reserve_policy?.rolling_reserve_days) || 120,
        testModeEnabled: currentPlatform.operations_profile?.test_mode?.enabled !== false,
        payoutMethods: {
          crypto: currentPlatform.operations_profile?.payout_methods?.crypto !== false,
          fiat: currentPlatform.operations_profile?.payout_methods?.fiat !== false,
          otc: currentPlatform.operations_profile?.payout_methods?.otc !== false,
        },
      })
      setSigningSecret(null)
      setSandboxSigningSecret(null)
      setShowSecret(false)
      setShowSandboxSecret(false)
      const sortedT = (Array.isArray(tRes.data) ? tRes.data : []).sort((a: any, b: any) => 
        new Date(b.createdAt || b.created_at || 0).getTime() - new Date(a.createdAt || a.created_at || 0).getTime()
      )
      setTransactions(sortedT)
      void syncInFlightTransactions(sortedT).then((syncedRows) => {
        setTransactions(syncedRows)
        setAnalytics(buildAnalyticsRows(syncedRows))
      })
      setAnalytics(buildAnalyticsRows(sortedT))

    } catch (err) {
      toast.error('Failed to load platform details')
    } finally {
      setLoading(false)
    }
  }

  // Calculate stats from transactions
  const stats = useMemo(() => {
    const completed = transactions.filter(t => t.status === 'completed' || t.status === 'success')
    const failed = transactions.filter(t => t.status === 'failed' || t.status === 'cancelled')
    const pending = transactions.filter(t => t.status === 'pending' || t.status === 'processing')

    const totalVolume = completed.reduce((sum, t) => sum + (t.amount_cents || 0), 0) / 100

    return {
      completedCount: completed.length,
      failedCount: failed.length,
      pendingCount: pending.length,
      totalVolume,
      successRate: transactions.length > 0 
        ? ((completed.length / (completed.length + failed.length || 1)) * 100).toFixed(1) 
        : '0.0'
    }
  }, [transactions])

  const tabbedTransactions = useMemo(() => {
    const isSuccessful = (tx: any) => {
      const s = String(tx?.status || '').toLowerCase()
      return s === 'completed' || s === 'success'
    }
    if (activeTxTab === 'successful') return transactions.filter(isSuccessful)
    return transactions.filter((tx) => !isSuccessful(tx))
  }, [transactions, activeTxTab])

  useEffect(() => {
    const hasSuccessful = transactions.some((tx) => {
      const status = String(tx?.status || '').toLowerCase()
      return status === 'completed' || status === 'success'
    })
    const hasPendingFailed = transactions.some((tx) => {
      const status = String(tx?.status || '').toLowerCase()
      return status !== 'completed' && status !== 'success'
    })
    if (!hasManualTxTabChoice && activeTxTab === 'successful' && !hasSuccessful && hasPendingFailed) {
      setActiveTxTab('pending_failed')
    }
  }, [activeTxTab, hasManualTxTabChoice, transactions])

  const selectedProviders = useMemo(
    () =>
      Object.values(policyForm.selectedGatewayByMethod).filter(
        (value): value is string => Boolean(String(value || '').trim()),
      ),
    [policyForm.selectedGatewayByMethod],
  )

  const liveRoutingProviders = useMemo(
    () =>
      providers.filter((provider) => {
        const providerId = String(provider.router_name || provider.slug || '')
        const allowed = ['SafePay', 'TripleA', 'AuthorizeNet', 'PayFunnels', 'TelecomStripe']
        if (isNestaPayBrand()) allowed.push('WixPayLinks')
        return allowed.includes(providerId) && provider.enabled !== false
      }),
    [providers],
  )

  const supportsPaymentMethod = (providerId: string, paymentType: keyof typeof paymentMethodLabels) => {
    if (providerId === 'TripleA') return paymentType !== 'fiat_to_crypto'
    if (
      providerId === 'PayFunnels' ||
      providerId === 'AuthorizeNet' ||
      providerId === 'SafePay' ||
      providerId === 'WixPayLinks' ||
      providerId === 'TelecomStripe'
    ) {
      return paymentType === 'fiat_to_crypto'
    }
    return true
  }

  const pauseableProviders = useMemo(
    () =>
      liveRoutingProviders.filter((provider) => {
        const providerId = String(provider.router_name || provider.slug || '')
        return providerId && !selectedProviders.includes(providerId)
      }),
    [liveRoutingProviders, selectedProviders],
  )

  const paymentMethodLabels: Record<'fiat_to_crypto' | 'crypto_to_crypto' | 'crypto_to_fiat', string> = {
    fiat_to_crypto: 'Fiat to Crypto',
    crypto_to_crypto: 'Crypto to Crypto',
    crypto_to_fiat: 'Crypto to Fiat',
  }

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    setCopied(label)
    setTimeout(() => setCopied(null), 2000)
    toast.success(`${label} copied`)
  }

  const loadSigningSecret = async () => {
    if (!id) return
    try {
      setCredentialsLoading(true)
      const { data } = await adminApi.getPlatformKeys(id)
      const raw = data?.secret_raw as string | undefined
      const sandboxRaw = data?.sandbox_secret_raw as string | undefined
      if (raw) {
        setSigningSecret(raw)
        setSandboxSigningSecret(sandboxRaw || null)
        setShowSecret(true)
        toast.success('Signing secret loaded — copy only over secure channels.')
      } else {
        toast.error('No signing secret in response')
      }
    } catch {
      toast.error('Could not load credentials (admin session required).')
    } finally {
      setCredentialsLoading(false)
    }
  }

  const handleRotateKeys = async () => {
    if (!confirm('Rotate primary API key and signing secret? Old credentials stop working immediately.')) return
    try {
      setRotating(true)
      const { data } = await adminApi.rotatePlatformKeys(id!)
      toast.success('Keys rotated — copy the new values now.')
      if (data?.secret_raw) {
        setSigningSecret(data.secret_raw)
        setShowSecret(true)
      }
      fetchPlatformData()
    } catch (err) {
      toast.error('Rotation failed')
    } finally {
      setRotating(false)
    }
  }

  const handleRotateSandboxKeys = async () => {
    if (!confirm('Rotate sandbox API key and signing secret? Existing test credentials will stop working immediately.')) return
    try {
      setSandboxRotating(true)
      const { data } = await adminApi.rotatePlatformKeys(id!, 'sandbox')
      toast.success('Sandbox keys rotated. Copy the new test values now.')
      if (data?.sandbox_secret_raw) {
        setSandboxSigningSecret(data.sandbox_secret_raw)
        setShowSandboxSecret(true)
      }
      fetchPlatformData()
    } catch {
      toast.error('Sandbox rotation failed')
    } finally {
      setSandboxRotating(false)
    }
  }

  const saveWebhook = async () => {
    if (!id) return
    const url = webhookInput.trim()
    if (!url) {
      toast.error('Enter a webhook URL')
      return
    }
    try {
      setWebhookSaving(true)
      await platformsApi.updateWebhook(id, url)
      toast.success('Platform webhook_url saved')
      fetchPlatformData()
    } catch {
      toast.error('Failed to save webhook (check admin JWT and platform id).')
    } finally {
      setWebhookSaving(false)
    }
  }

  const savePolicies = async () => {
    if (!id || !platform) return
    try {
      setPolicySaving(true)
      const selectedProviders = Object.values(policyForm.selectedGatewayByMethod).filter(
        (value): value is string => Boolean(String(value || '').trim()),
      )
      const allowedProviders = Array.from(new Set(selectedProviders))
      const pausedProviders = policyForm.pausedProviders.filter(
        (providerId) => !allowedProviders.includes(providerId),
      )
      await platformsApi.updatePaymentPolicies(id, {
        allowed_providers: allowedProviders,
        operations_profile: {
          ...(platform.operations_profile || {}),
          payout_methods: policyForm.payoutMethods,
          settlement_terms: {
            ...(platform.operations_profile?.settlement_terms || {}),
            provider_settlement_days: policyForm.providerSettlementDays,
            merchant_settlement_days: policyForm.merchantSettlementDays,
            delayed_after_days: policyForm.delayedAfterDays,
            reserve_release_days: policyForm.reserveReleaseDays,
          },
          reserve_policy: {
            ...(platform.operations_profile?.reserve_policy || {}),
            rolling_reserve_enabled: true,
            rolling_reserve_bps: policyForm.rollingReserveBps,
            rolling_reserve_days: policyForm.reserveReleaseDays,
          },
          gateway_controls: {
            ...(platform.operations_profile?.gateway_controls || {}),
            paused_provider_slugs: pausedProviders,
            preferred_provider_by_payment_type: policyForm.selectedGatewayByMethod,
          },
          test_mode: {
            ...(platform.operations_profile?.test_mode || {}),
            enabled: policyForm.testModeEnabled,
            admin_transaction_mutation_enabled: policyForm.testModeEnabled,
            simulate_settlements: policyForm.testModeEnabled,
            simulate_withdrawals: policyForm.testModeEnabled,
          },
        },
      })
      toast.success('Merchant operating controls updated')
      fetchPlatformData()
    } catch {
      toast.error('Could not update merchant operating controls')
    } finally {
      setPolicySaving(false)
    }
  }

  const platformTitle = platform?.platform_name || platform?.name || 'Platform'

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
         <Loader2 className="w-12 h-12 animate-spin text-brand-500 mb-4" />
         <p className="text-sm font-bold tracking-widest text-surface-500">Retrieving Platform Nexus...</p>
      </div>
    )
  }

  const chartData = {
    labels: analytics.map(d => d._id),
    datasets: [
      {
        label: 'Daily Volume ($)',
        data: analytics.map(d => d.revenue / 100),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        fill: true,
        tension: 0.4,
      }
    ]
  }

  const columns = [
    {
      key: 'payment_id',
      label: 'Transaction',
      render: (item: any) => (
        <div className="flex flex-col">
           <span className="font-mono text-[10px] text-brand-500 tracking-tighter">{item.payment_id.split('-')[0]}</span>
           <span className="text-[10px] text-surface-500 mt-1 flex items-center gap-1">
              <Mail className="w-2.5 h-2.5" />
              {item.metadata?.email || 'Guest'}
           </span>
        </div>
      )
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (item: any) => (
        <div className="flex flex-col">
           <span className="font-bold text-white leading-none">{formatCurrency(item.amount_cents / 100, item.currency)}</span>
           <span className="text-[9px] text-surface-500 mt-1 font-bold tracking-widest">
             {String(item.payment_type || 'payment').replace(/_/g, ' ').toUpperCase()}
           </span>
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (item: any) => <StatusBadge status={item.status} />
    },
    {
      key: 'createdAt',
      label: 'Execution Date',
      render: (item: any) => (
        <div className="flex flex-col">
           {(() => {
             const d = formatDate(item.createdAt)
             const parts = String(d).split(',')
             return (
               <>
                 <span className="text-[11px] text-surface-300">{parts[0]}</span>
                 <span className="text-[9px] text-surface-500 font-black">
                   {parts[1] ? parts[1] : '—'}
                 </span>
               </>
             )
           })()}
        </div>
      )
    }
  ]

  return (
    <div className="space-y-6 sm:space-y-10 animate-fade-in pb-20 px-4 sm:px-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 py-4">
        <div className="flex items-center gap-4">
           <Link to="/admin/platforms" className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all active:scale-90">
              <ArrowLeft className="w-5 h-5 text-surface-400" />
           </Link>
           <div>
              <div className="flex items-center gap-3">
                 <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">{platformTitle}</h1>
                 <StatusBadge status={platform.status} />
              </div>
              <p className="text-[10px] text-surface-500 font-mono mt-1 opacity-70 tracking-tight truncate max-w-[200px] sm:max-w-none">UUID: {platform.platform_id}</p>
           </div>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-3">
           <div className="flex items-center gap-1 rounded-2xl bg-white/5 p-1 border border-white/5">
              {(['live', 'sandbox'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCredentialMode(value)}
                  className={[
                    'px-3 py-2 rounded-xl text-[10px] sm:text-xs font-black tracking-widest transition-all',
                    credentialMode === value ? 'bg-white/10 text-white shadow-xl' : 'text-surface-500 hover:text-white',
                  ].join(' ')}
                >
                  {value === 'live' ? 'LIVE' : 'TEST'}
                </button>
              ))}
           </div>
           <button onClick={handleRotateKeys} disabled={rotating} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-2xl bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-black transition-all font-bold text-[10px] sm:text-xs tracking-widest border border-amber-500/20 active:scale-95">
              {rotating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCcw className="w-4 h-4" />}
              Rotate
           </button>
           <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white transition-all font-bold text-[10px] sm:text-xs tracking-widest shadow-xl shadow-brand-500/20 active:scale-95 text-center">
              <Settings className="w-4 h-4" />
              Settings
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
         {/* Left Side: Stats & Details */}
         <div className="lg:col-span-2 space-y-6 sm:space-y-8">
            
            {/* Status Breakdown Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
               <div className="p-6 rounded-[2rem] bg-emerald-500/5 border border-emerald-500/10 relative overflow-hidden">
                  <div className="flex items-center justify-between mb-2">
                     <ShieldCheck className="w-5 h-5 text-emerald-500" />
                     <span className="text-[10px] font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full tracking-widest">
                       Successful {credentialMode === 'sandbox' ? '(TEST)' : '(LIVE)'}
                     </span>
                  </div>
                  <p className="text-3xl font-black text-white mb-1">{stats.completedCount}</p>
                  <p className="text-[10px] text-surface-500 font-bold tracking-widest flex items-center gap-1">
                     Volume: <span className="text-emerald-400">{formatCurrency(stats.totalVolume)}</span>
                  </p>
               </div>

               <div className="p-6 rounded-[2rem] bg-red-500/5 border border-red-500/10 relative overflow-hidden">
                  <div className="flex items-center justify-between mb-2">
                     <XCircle className="w-5 h-5 text-red-500" />
                     <span className="text-[10px] font-black text-red-500 bg-red-500/10 px-2 py-0.5 rounded-full tracking-widest">Failed</span>
                  </div>
                  <p className="text-3xl font-black text-white mb-1">{stats.failedCount}</p>
                  <p className="text-[10px] text-surface-500 font-bold tracking-widest">Invalid or Cancelled</p>
               </div>

               <div className="p-6 rounded-[2rem] bg-brand-500/5 border border-brand-500/10 relative overflow-hidden">
                  <div className="flex items-center justify-between mb-2">
                     <Clock className="w-5 h-5 text-brand-500" />
                     <span className="text-[10px] font-black text-brand-500 bg-brand-500/10 px-2 py-0.5 rounded-full tracking-widest">Pending</span>
                  </div>
                  <p className="text-3xl font-black text-white mb-1">{stats.pendingCount}</p>
                  <p className="text-[10px] text-surface-500 font-bold tracking-widest">Awaiting Confirmation</p>
               </div>
            </div>

            {/* Performance Chart */}
            <div className="p-6 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] bg-[#0d102a] border border-white/10 shadow-3xl overflow-hidden">
               <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xs font-black tracking-[0.2em] text-surface-400 flex items-center gap-2">
                     <BarChart3 className="w-4 h-4 text-brand-500" />
                     Platform Performance ({stats.successRate}%)
                  </h3>
                  <div className="flex items-center gap-2 text-emerald-400 text-[10px] font-black tracking-widest">
                     <ArrowUpRight className="w-3.5 h-3.5" />
                     Trending Up
                  </div>
               </div>
               <div className="h-48 sm:h-64">
                  <Line 
                    data={chartData} 
                    options={{ 
                      responsive: true, 
                      maintainAspectRatio: false,
                      scales: { 
                        y: { display: false }, 
                        x: { 
                          grid: { display: false }, 
                          ticks: { 
                            font: { size: 9 }, 
                            color: '#475569',
                            maxRotation: 0,
                            autoSkip: true,
                            maxTicksLimit: 5
                          } 
                        } 
                      },
                      plugins: { legend: { display: false } }
                    }} 
                  />
               </div>
            </div>

            {/* List */}
            <div className="space-y-4">
               <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                 <h3 className="text-[10px] font-black tracking-[0.3em] text-surface-400 px-2 flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
                   Live Transaction Feed
                 </h3>
                 <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl w-fit">
                   <button
                     onClick={() => {
                       setHasManualTxTabChoice(true)
                       setActiveTxTab('successful')
                     }}
                     className={cn(
                       'px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all',
                       activeTxTab === 'successful' ? 'bg-brand-500/20 text-white shadow-xl' : 'text-surface-500 hover:text-white',
                     )}
                   >
                     SUCCESSFUL
                   </button>
                   <button
                     onClick={() => {
                       setHasManualTxTabChoice(true)
                       setActiveTxTab('pending_failed')
                     }}
                     className={cn(
                       'px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all',
                       activeTxTab === 'pending_failed' ? 'bg-brand-500/20 text-white shadow-xl' : 'text-surface-500 hover:text-white',
                     )}
                   >
                     PENDING / FAILED
                   </button>
                 </div>
               </div>
               <DataTable 
                 columns={columns as any} 
                 data={tabbedTransactions.slice(0, 10)} 
                 pageSize={5}
                 className="bg-[#0d102a] border-white/10 shadow-3xl rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden" 
                 mobileCardRender={(item) => (
                   <div className="flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                         <div className="flex items-center gap-2">
                            <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                               <CreditCard className="w-5 h-5 text-brand-500" />
                            </div>
                            <div>
                               <p className="text-[10px] font-black text-brand-500 tracking-tighter">TX-{item.payment_id.split('-')[0]}</p>
                               <p className="text-[9px] text-surface-500 font-bold uppercase">{formatDate(item.createdAt).split(',')[0]}</p>
                            </div>
                         </div>
                         <StatusBadge status={item.status} />
                      </div>
                      <div className="flex items-end justify-between border-t border-white/5 pt-4 mt-2">
                         <div className="flex flex-col gap-1">
                            <span className="text-[10px] text-white font-medium flex items-center gap-1.5">
                               <Mail className="w-3 h-3 text-surface-500" />
                               {item.metadata?.email || 'N/A'}
                            </span>
                         </div>
                         <div className="text-right">
                            <p className="text-2xl font-black text-white leading-none">{formatCurrency(item.amount_cents / 100, item.currency)}</p>
                            <p className="text-[9px] text-surface-500 font-bold mt-1">
                              {String(item.payment_type || 'payment').replace(/_/g, ' ')}
                            </p>
                         </div>
                      </div>
                   </div>
                 )}
               />
            </div>
         </div>

         {/* Configuration Side panel */}
         <div className="space-y-6 sm:space-y-8">
            <div className="p-6 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] bg-[#0d102a] border border-white/10 shadow-3xl relative overflow-hidden">
              <div className="relative z-10 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[10px] font-black tracking-widest text-cyan-300 flex items-center gap-2">
                      <Globe className="w-4 h-4" />
                      Sub-domain Products
                    </h3>
                    <p className="mt-2 text-[10px] text-surface-500 leading-relaxed">
                      Domain-scoped products keep alternate stores separate while the primary platform keys continue to work for the default domain.
                    </p>
                  </div>
                  <span className="rounded-full bg-cyan-500/10 px-2.5 py-1 text-[9px] font-black tracking-widest text-cyan-300 border border-cyan-500/20">
                    {products.length || 0} PRODUCTS
                  </span>
                </div>

                {organizationId ? (
                  <div className="rounded-2xl border border-cyan-500/10 bg-cyan-500/5 p-3">
                    <p className="text-[9px] font-black tracking-widest text-cyan-200">Organization ID</p>
                    <code className="mt-1 block break-all text-[10px] text-cyan-100/80">{organizationId}</code>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3 text-[10px] text-amber-200">
                    This platform is not linked to an organization record yet, so product settings cannot be displayed here.
                  </div>
                )}

                {productsLoading ? (
                  <div className="flex items-center justify-center rounded-2xl border border-white/5 bg-black/30 py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-cyan-300" />
                  </div>
                ) : null}

                {!productsLoading && productsError ? (
                  <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-3 text-[10px] text-red-200">
                    {productsError}
                  </div>
                ) : null}

                {!productsLoading && !productsError ? (
                  <div className="space-y-3">
                    {products.map((product) => {
                      const liveCredential = product.credentials?.find((credential) => credential.credential_mode === 'live')
                      const sandboxCredential = product.credentials?.find((credential) => credential.credential_mode === 'sandbox')
                      const domains = Array.isArray(product.domains) && product.domains.length > 0 ? product.domains : ['No domain set']
                      const productFees = productFeeInputs[product.product_id] || { customer: '', merchant: '' }
                      return (
                        <div key={product.product_id} className="rounded-2xl border border-white/5 bg-black/40 p-4 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate text-sm font-black text-white">{product.name}</p>
                                {product.is_default ? (
                                  <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[8px] font-black tracking-widest text-emerald-300">
                                    DEFAULT
                                  </span>
                                ) : null}
                                {product.high_volatility ? (
                                  <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[8px] font-black tracking-widest text-amber-300">
                                    PRIVATE
                                  </span>
                                ) : null}
                              </div>
                              <code className="mt-1 block truncate text-[9px] text-surface-500">{product.product_id}</code>
                            </div>
                            <span className="rounded-full bg-white/5 px-2 py-1 text-[8px] font-black uppercase tracking-widest text-surface-400">
                              {product.status || 'active'}
                            </span>
                          </div>

                          <div className="space-y-2">
                            {domains.map((domain) => (
                              <div key={`${product.product_id}-${domain}`} className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
                                <Server className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                                <span className="truncate text-[10px] font-bold text-surface-200">{domain}</span>
                              </div>
                            ))}
                          </div>

                          <div className="rounded-xl border border-cyan-500/10 bg-cyan-500/[0.04] p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[8px] font-black tracking-widest text-cyan-300">PRODUCT WEBHOOK</p>
                              <span className="text-[8px] font-bold text-surface-500">
                                {product.webhook_url ? 'Overrides platform webhook' : 'Inherits platform webhook'}
                              </span>
                            </div>
                            <input
                              value={productWebhookInputs[product.product_id] || ''}
                              onChange={(event) =>
                                setProductWebhookInputs((current) => ({
                                  ...current,
                                  [product.product_id]: event.target.value,
                                }))
                              }
                              placeholder={
                                product.is_default
                                  ? platform?.webhook_url || 'Leave blank to inherit platform webhook'
                                  : domains[0] && domains[0] !== 'No domain set'
                                    ? `https://${domains[0]}/wp-json/elitepay/v1/webhook`
                                    : 'https://store.example.com/wp-json/elitepay/v1/webhook'
                              }
                              className="w-full rounded-xl border border-white/5 bg-black/40 px-3 py-2 text-[10px] font-mono text-white outline-none focus:border-cyan-400/40"
                            />
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-[9px] text-surface-500">
                                Leave blank to inherit the primary merchant webhook.
                              </p>
                              <button
                                type="button"
                                onClick={() => saveProductWebhook(product)}
                                disabled={productWebhookSaving === product.product_id}
                                className="shrink-0 rounded-xl bg-cyan-500/15 px-3 py-2 text-[9px] font-black tracking-widest text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
                              >
                                {productWebhookSaving === product.product_id ? 'SAVING' : 'SAVE'}
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
                              <p className="text-[8px] font-black tracking-widest text-surface-500">LIVE KEY</p>
                              <p className="mt-1 font-mono text-[10px] text-brand-300">
                                {product.is_default ? 'Primary platform key' : liveCredential?.key_prefix || 'Not created'}
                              </p>
                            </div>
                            <div className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
                              <p className="text-[8px] font-black tracking-widest text-surface-500">TEST KEY</p>
                              <p className="mt-1 font-mono text-[10px] text-cyan-300">
                                {product.is_default ? 'Primary sandbox key' : sandboxCredential?.key_prefix || 'Not created'}
                              </p>
                            </div>
                          </div>

                          <div className="rounded-xl border border-brand-500/10 bg-brand-500/[0.04] p-3 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[8px] font-black tracking-widest text-brand-300">SUB-DOMAIN COMMISSION</p>
                              <span className="text-[8px] font-bold text-surface-500">Default product override</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <label className="mb-2 block text-[8px] font-black tracking-widest text-surface-500">
                                  CUSTOMER FEE %
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.01"
                                  value={productFees.customer}
                                  onChange={(event) =>
                                    setProductFeeInputs((current) => ({
                                      ...current,
                                      [product.product_id]: {
                                        ...productFees,
                                        customer: event.target.value,
                                      },
                                    }))
                                  }
                                  placeholder="inherit"
                                  className="w-full rounded-xl border border-white/5 bg-black/40 px-3 py-2 text-[10px] text-white outline-none focus:border-brand-400/40"
                                />
                              </div>
                              <div>
                                <label className="mb-2 block text-[8px] font-black tracking-widest text-surface-500">
                                  MERCHANT FEE %
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.01"
                                  value={productFees.merchant}
                                  onChange={(event) =>
                                    setProductFeeInputs((current) => ({
                                      ...current,
                                      [product.product_id]: {
                                        ...productFees,
                                        merchant: event.target.value,
                                      },
                                    }))
                                  }
                                  placeholder="inherit"
                                  className="w-full rounded-xl border border-white/5 bg-black/40 px-3 py-2 text-[10px] text-white outline-none focus:border-brand-400/40"
                                />
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-[9px] text-surface-500">
                                Blank values inherit the organization-level commission.
                              </p>
                              <button
                                type="button"
                                onClick={() => saveProductCommission(product)}
                                disabled={productFeeSaving === product.product_id}
                                className="shrink-0 rounded-xl bg-brand-500/15 px-3 py-2 text-[9px] font-black tracking-widest text-brand-200 hover:bg-brand-500/25 disabled:opacity-50"
                              >
                                {productFeeSaving === product.product_id ? 'SAVING' : 'SAVE COMMISSION'}
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                    {products.length === 0 ? (
                      <div className="rounded-2xl border border-white/5 bg-black/30 p-4 text-[10px] text-surface-500">
                        No sub-domain products are configured for this merchant yet.
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="p-6 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] bg-[#0d102a] border border-white/10 shadow-3xl relative overflow-hidden">
              <div className="relative z-10 space-y-6">
                <h3 className="text-[10px] font-black tracking-widest text-emerald-400 flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  Merchant Operating Controls
                </h3>
                <p className="text-[10px] text-surface-500 leading-relaxed">
                  Control which gateways this merchant can use, which payout methods are enabled, and the default merchant settlement window.
                </p>

                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
                    <p className="text-[9px] font-black text-surface-500 tracking-widest">Gateway routing by payment method</p>
                    <p className="text-[10px] text-surface-500">
                      SafePay, TripleA, Authorize.Net, PayFunnels, and Telecom Stripe can be enabled here.
                      {isNestaPayBrand() ? ' Wix Checkout is available only on NestaPay-mapped merchants.' : ''}
                      {' '}Merchant-facing checkout still keeps the underlying gateway hidden.
                    </p>
                    <div className="grid grid-cols-1 gap-4">
                      {(Object.keys(policyForm.selectedGatewayByMethod) as Array<keyof typeof policyForm.selectedGatewayByMethod>).map((paymentType) => (
                        <div key={paymentType} className="rounded-xl border border-white/5 px-3 py-3 space-y-2">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-xs font-bold text-white">{paymentMethodLabels[paymentType]}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setPolicyForm((current) => ({
                                  ...current,
                                  selectedGatewayByMethod: {
                                    ...current.selectedGatewayByMethod,
                                    [paymentType]: '',
                                  },
                                }))
                              }
                              className="text-[10px] font-black tracking-widest text-surface-500 hover:text-white"
                            >
                              Clear
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            {liveRoutingProviders.filter((provider) => supportsPaymentMethod(String(provider.router_name || provider.slug || ''), paymentType)).map((provider) => {
                              const providerId = String(provider.router_name || provider.slug || '')
                              const checked = policyForm.selectedGatewayByMethod[paymentType] === providerId
                              return (
                                <label
                                  key={`${paymentType}-${provider.provider_id || provider.slug}`}
                                  className="flex items-center justify-between gap-3 rounded-xl border border-white/5 px-3 py-2 text-xs text-white"
                                >
                                  <span>
                                    {provider.name}{' '}
                                    <span className="text-surface-500">({providerId})</span>
                                  </span>
                                  <input
                                    type="radio"
                                    name={`routing-${paymentType}`}
                                    checked={checked}
                                    onChange={() =>
                                      setPolicyForm((current) => ({
                                        ...current,
                                        selectedGatewayByMethod: {
                                          ...current.selectedGatewayByMethod,
                                          [paymentType]: providerId,
                                        },
                                      }))
                                    }
                                  />
                                </label>
                              )
                            })}
                            {liveRoutingProviders.length === 0 ? (
                              <p className="text-[10px] text-surface-500">
                                No supported live routing providers are provisioned yet for this environment.
                              </p>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {providerCandidates?.candidates_by_payment_type ? (
                    <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
                      <p className="text-[9px] font-black text-surface-500 tracking-widest">Effective provider candidates</p>
                      <div className="grid grid-cols-1 gap-2">
                        {(Object.keys(paymentMethodLabels) as Array<keyof typeof paymentMethodLabels>).map((paymentType) => (
                          <div key={`candidate-${paymentType}`} className="rounded-xl border border-white/5 px-3 py-3">
                            <div className="text-[10px] font-bold text-white">{paymentMethodLabels[paymentType]}</div>
                            <div className="mt-1 text-[10px] text-surface-500">
                              {(providerCandidates.candidates_by_payment_type?.[paymentType] || []).join(' -> ') || 'No candidates resolved'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
                    <p className="text-[9px] font-black text-surface-500 tracking-widest">Paused for this merchant</p>
                    <div className="grid grid-cols-1 gap-2">
                      {pauseableProviders.map((provider) => {
                        const providerId = provider.router_name || provider.slug
                        const checked = policyForm.pausedProviders.includes(providerId)
                        return (
                          <label key={`paused-${provider.provider_id || provider.slug}`} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 px-3 py-2 text-xs text-white">
                            <span>{provider.name}</span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setPolicyForm((current) => ({
                                  ...current,
                                  pausedProviders: e.target.checked
                                    ? [...current.pausedProviders, providerId]
                                    : current.pausedProviders.filter((item) => item !== providerId),
                                }))
                              }
                            />
                          </label>
                        )
                      })}
                      {pauseableProviders.length === 0 ? (
                        <p className="text-[10px] text-surface-500">
                          No additional live gateways are eligible for pausing once the selected route is active.
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-4">
                    <label className="flex items-center justify-between rounded-xl border border-white/5 px-3 py-3 text-xs text-white">
                      <div>
                        <span className="font-black tracking-widest text-surface-300">Test mode controls</span>
                        <p className="mt-1 text-[10px] text-surface-500">Allow sandbox transaction mutation, simulated settlements, and test withdrawals.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={policyForm.testModeEnabled}
                        onChange={(e) =>
                          setPolicyForm((current) => ({
                            ...current,
                            testModeEnabled: e.target.checked,
                          }))
                        }
                      />
                    </label>

                    <p className="text-[9px] font-black text-surface-500 tracking-widest">Payout methods</p>
                    <div className="grid grid-cols-3 gap-3">
                      {(['crypto', 'fiat', 'otc'] as const).map((method) => (
                        <label key={method} className="flex items-center justify-between rounded-xl border border-white/5 px-3 py-2 text-xs text-white capitalize">
                          <span>{method}</span>
                          <input
                            type="checkbox"
                            checked={policyForm.payoutMethods[method]}
                            onChange={(e) =>
                              setPolicyForm((current) => ({
                                ...current,
                                payoutMethods: {
                                  ...current.payoutMethods,
                                  [method]: e.target.checked,
                                },
                              }))
                            }
                          />
                        </label>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[9px] font-black text-surface-500 tracking-widest block mb-2">Provider T+ days</label>
                        <input
                          type="number"
                          min={0}
                          value={policyForm.providerSettlementDays}
                          onChange={(e) =>
                            setPolicyForm((current) => ({
                              ...current,
                              providerSettlementDays: Number(e.target.value) || 0,
                            }))
                          }
                          className="w-full rounded-xl bg-[#050614] border border-white/10 px-3 py-3 text-sm text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-surface-500 tracking-widest block mb-2">Merchant T+ days</label>
                        <input
                          type="number"
                          min={1}
                          value={policyForm.merchantSettlementDays}
                          onChange={(e) =>
                            setPolicyForm((current) => ({
                              ...current,
                              merchantSettlementDays: Number(e.target.value) || 1,
                            }))
                          }
                          className="w-full rounded-xl bg-[#050614] border border-white/10 px-3 py-3 text-sm text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-surface-500 tracking-widest block mb-2">Delayed after</label>
                        <input
                          type="number"
                          min={policyForm.merchantSettlementDays}
                          value={policyForm.delayedAfterDays}
                          onChange={(e) =>
                            setPolicyForm((current) => ({
                              ...current,
                              delayedAfterDays: Number(e.target.value) || current.merchantSettlementDays,
                            }))
                          }
                          className="w-full rounded-xl bg-[#050614] border border-white/10 px-3 py-3 text-sm text-white outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[9px] font-black text-surface-500 tracking-widest block mb-2">Rolling reserve (bps)</label>
                        <input
                          type="number"
                          min={0}
                          value={policyForm.rollingReserveBps}
                          onChange={(e) =>
                            setPolicyForm((current) => ({
                              ...current,
                              rollingReserveBps: Number(e.target.value) || 0,
                            }))
                          }
                          className="w-full rounded-xl bg-[#050614] border border-white/10 px-3 py-3 text-sm text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-surface-500 tracking-widest block mb-2">Reserve release days</label>
                        <input
                          type="number"
                          min={1}
                          value={policyForm.reserveReleaseDays}
                          onChange={(e) =>
                            setPolicyForm((current) => ({
                              ...current,
                              reserveReleaseDays: Number(e.target.value) || 1,
                            }))
                          }
                          className="w-full rounded-xl bg-[#050614] border border-white/10 px-3 py-3 text-sm text-white outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={savePolicies}
                    disabled={policySaving}
                    className="w-full h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-black text-[10px] tracking-widest hover:bg-emerald-500 hover:text-white transition-all disabled:opacity-50"
                  >
                    {policySaving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Save merchant controls'}
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] bg-[#0d102a] border border-white/10 shadow-3xl relative overflow-hidden">
               <div className="relative z-10 space-y-6">
                  <h3 className="text-[10px] font-black tracking-widest text-brand-500 flex items-center gap-2">
                     <Key className="w-4 h-4" />
                     Merchant API &amp; HMAC
                  </h3>
                  <p className="text-[10px] text-surface-500 leading-relaxed">
                    Server-to-server: <code className="text-brand-400">Authorization: Bearer {'<api_key>'}</code>, then{' '}
                    <code className="text-brand-400">X-REQUEST-TIMESTAMP</code> and{' '}
                    <code className="text-brand-400">X-ELITE-SIGNATURE</code> = HMAC-SHA256(
                    <code className="text-surface-400">signing_secret</code>,{' '}
                    <code className="text-surface-400">timestamp + &quot;.&quot; + rawJsonBody</code>
                    ). Empty body (GET) uses empty string after the dot.
                  </p>

                  <div className="space-y-4">
                     <div className="p-4 rounded-2xl bg-black/40 border border-white/5 relative group">
                        <label className="text-[9px] font-black text-surface-500 tracking-widest mb-2 block">API key (epk_…)</label>
                        <div className="flex items-center justify-between gap-2">
                           <code className="text-xs text-brand-400 font-mono truncate">{platform.api_key || '—'}</code>
                           <button type="button" onClick={() => platform.api_key && handleCopy(platform.api_key, 'API key')} className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl transition-all active:scale-90 shrink-0">
                              {copied === 'API key' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-surface-500" />}
                           </button>
                        </div>
                     </div>

                     <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                        <div className="flex items-center justify-between gap-2 mb-2">
                           <label className="text-[9px] font-black text-surface-500 tracking-widest">Signing secret (eps_…)</label>
                           <button
                             type="button"
                             onClick={() => setShowSecret((s) => !s)}
                             className="p-1.5 rounded-lg text-surface-500 hover:text-white hover:bg-white/10"
                             disabled={!signingSecret}
                             title="Toggle visibility"
                           >
                             {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                           </button>
                        </div>
                        {signingSecret ? (
                          <div className="flex items-center justify-between gap-2">
                            <code className="text-xs text-amber-400/90 font-mono break-all flex-1">
                              {showSecret ? signingSecret : '•'.repeat(28)}
                            </code>
                            <button type="button" onClick={() => handleCopy(signingSecret, 'Secret')} className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl shrink-0">
                              {copied === 'Secret' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-surface-500" />}
                            </button>
                          </div>
                        ) : (
                          <p className="text-[10px] text-surface-500 mb-3">Not loaded. Reveal only when helping the merchant — never log or email in plain text.</p>
                        )}
                        <button
                          type="button"
                          onClick={loadSigningSecret}
                          disabled={credentialsLoading}
                          className="mt-3 w-full py-2.5 rounded-xl bg-brand-600/80 hover:bg-brand-600 text-white text-[10px] font-black tracking-widest disabled:opacity-50"
                        >
                          {credentialsLoading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Reveal signing secret'}
                        </button>
                        <div className="mt-4 rounded-2xl border border-cyan-500/10 bg-cyan-500/5 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-[9px] font-black tracking-widest text-cyan-300">Sandbox credentials</p>
                            <button
                              type="button"
                              onClick={handleRotateSandboxKeys}
                              disabled={sandboxRotating}
                              className="px-2.5 py-1 rounded-lg bg-cyan-500/10 text-cyan-300 text-[9px] font-black tracking-widest hover:bg-cyan-500/20 disabled:opacity-50"
                            >
                              {sandboxRotating ? 'ROTATING' : 'ROTATE TEST'}
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <code className="text-[11px] text-cyan-300 font-mono truncate flex-1">
                              {(platform as any)?.sandbox_api_key || 'Reveal credentials to provision sandbox keys'}
                            </code>
                            {(platform as any)?.sandbox_api_key ? (
                              <button
                                type="button"
                                onClick={() => handleCopy((platform as any).sandbox_api_key, 'Sandbox API key')}
                                className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl shrink-0"
                              >
                                {copied === 'Sandbox API key' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-surface-500" />}
                              </button>
                            ) : null}
                          </div>
                          {sandboxSigningSecret ? (
                            <div className="flex items-center justify-between gap-2">
                              <code className="text-[11px] text-cyan-300 font-mono break-all flex-1">
                                {showSandboxSecret ? sandboxSigningSecret : '•'.repeat(28)}
                              </code>
                              <button
                                type="button"
                                onClick={() => setShowSandboxSecret((s) => !s)}
                                className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl shrink-0"
                              >
                                {showSandboxSecret ? <EyeOff className="w-4 h-4 text-cyan-300" /> : <Eye className="w-4 h-4 text-surface-500" />}
                              </button>
                            </div>
                          ) : (
                            <p className="text-[10px] text-surface-500">Reveal credentials to load the sandbox signing secret for test-store onboarding.</p>
                          )}
                        </div>
                     </div>
                  </div>
                  
                  <div className="p-4 rounded-2xl bg-brand-500/5 border border-brand-500/10 flex gap-4">
                     <Zap className="w-10 h-10 text-brand-400 shrink-0 mt-0.5 opacity-30" />
                     <p className="text-[9px] text-surface-400 font-bold leading-relaxed">
                       Outbound webhooks to the merchant use the same signing secret for <code className="text-brand-400">X-ELITE-SIGNATURE</code> verification.
                     </p>
                  </div>
               </div>
            </div>

            <div className="p-8 rounded-[2.5rem] bg-[#0d102a] border border-white/10 shadow-3xl">
               <h3 className="text-[10px] font-black tracking-widest text-pink-500 mb-4 flex items-center gap-2">
                  <Webhook className="w-4 h-4" />
                  Outbound webhook (platform)
               </h3>
               <p className="text-[10px] text-surface-500 mb-4 leading-relaxed">
                 This is <code className="text-pink-400/90">webhook_url</code> in Mongo — payment/withdrawal events POST here. Use HTTPS in production.
               </p>
               <div className="space-y-3">
                  <label className="text-[9px] font-black text-surface-500 tracking-widest">Listener URL</label>
                  <input
                    type="url"
                    value={webhookInput}
                    onChange={(e) => setWebhookInput(e.target.value)}
                    placeholder="https://merchant.example.com/webhooks/elitepay"
                    className="w-full rounded-xl bg-black/40 border border-white/10 px-3 py-3 text-xs font-mono text-brand-300 placeholder:text-surface-600 focus:ring-2 focus:ring-pink-500/40 outline-none"
                  />
                  <button
                    type="button"
                    onClick={saveWebhook}
                    disabled={webhookSaving}
                    className="w-full h-12 rounded-2xl bg-pink-500/15 border border-pink-500/30 text-pink-400 font-black text-[10px] tracking-widest hover:bg-pink-500 hover:text-white transition-all disabled:opacity-50 shadow-lg shadow-pink-500/10"
                  >
                    {webhookSaving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Save webhook URL'}
                  </button>
               </div>
            </div>
         </div>
      </div>
    </div>
  )
}
