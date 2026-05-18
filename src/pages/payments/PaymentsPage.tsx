import { useEffect, useState } from 'react'
import { DataTable } from '@/components/tables/DataTable'
import { SearchFilter } from '@/components/forms/SearchFilter'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SlideOver } from '@/components/ui/SlideOver'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import { paymentsApi, platformsApi, exportApi, refundsApi, adminApi, organizationApi } from '@/services/api'
import { normalizePayment, normalizePlatform, type PaymentRecord, type PlatformRecord } from '@/lib/liveData'
import { Download, AlertCircle, Loader2, RefreshCcw, Copy, Check, Share2, Search } from 'lucide-react'
import { MobilePageHeader } from '@/components/layout/MobilePageHeader'
import toast from 'react-hot-toast'

type TabType = 'completed' | 'pending' | 'cancelled'

type OrganizationProduct = {
  product_id: string
  name: string
  is_default?: boolean
}

const pickItems = <T,>(payload: any): T[] => {
  if (Array.isArray(payload)) return payload as T[]
  if (Array.isArray(payload?.items)) return payload.items as T[]
  if (Array.isArray(payload?.data)) return payload.data as T[]
  if (Array.isArray(payload?.data?.items)) return payload.data.items as T[]
  return []
}

const tabs: { value: TabType; label: string }[] = [
  { value: 'completed', label: 'Success' },
  { value: 'pending', label: 'Pending' },
  { value: 'cancelled', label: 'Cancelled' },
]

export function PaymentsPage() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [mode, setMode] = useState<'live' | 'sandbox'>('live')
  const [activeTab, setActiveTab] = useState<TabType>('completed')
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(null)
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [platforms, setPlatforms] = useState<PlatformRecord[]>([])
  const [products, setProducts] = useState<OrganizationProduct[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isRefunding, setIsRefunding] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [refundError, setRefundError] = useState('')
  const [refundSuccess, setRefundSuccess] = useState('')
  const [syncStatusMsg, setSyncStatusMsg] = useState('')
  const [copiedId, setCopiedId] = useState(false)

  useEffect(() => {
    let isMounted = true
    const syncInFlightPayments = async (rows: PaymentRecord[]) => {
      const inflight = rows
        .filter((payment) =>
          ['created', 'pending', 'processing'].includes(String(payment?.status || '').toLowerCase()),
        )
        .slice(0, 10)

      if (inflight.length === 0) return rows

      const synced = await Promise.all(
        inflight.map((payment) =>
          paymentsApi.syncTransaction(payment.payment_id)
            .then((res) => normalizePayment(res.data))
            .catch(() => payment),
        ),
      )
      const byId = new Map(synced.map((payment) => [payment.payment_id, payment]))
      return rows.map((payment) => byId.get(payment.payment_id) || payment)
    }

    const apiFilters = { ...filters }
    delete apiFilters.status

    Promise.all([
      paymentsApi.getAll({ ...apiFilters, credential_mode: mode }).then((res) => (Array.isArray(res.data) ? res.data.map(normalizePayment) : [])),
      platformsApi.getAll().then((res) =>
        Array.isArray(res.data) ? res.data.map((platform: Record<string, unknown>) => normalizePlatform(platform)) : [],
      ),
    ]).then(([paymentRows, platformRows]) => {
      if (!isMounted) return
      setPayments(paymentRows)
      void syncInFlightPayments(paymentRows).then((syncedRows) => {
        if (isMounted) setPayments(syncedRows)
      })
      setPlatforms(platformRows)
    })

    return () => {
      isMounted = false
    }
  }, [filters, mode])

  useEffect(() => {
    const platformId = String(filters.platform_id || '').trim()
    if (!platformId) {
      setProducts([])
      return
    }

    setProductsLoading(true)
    platformsApi
      .getProviderCandidates(platformId)
      .then((candidateRes) => {
        const organizationId = String(candidateRes?.data?.organization_id || '').trim()
        if (!organizationId) return Promise.resolve({ data: [] } as any)
        return organizationApi.listProducts(organizationId)
      })
      .then((res) => setProducts(pickItems<OrganizationProduct>(res.data)))
      .catch(() => setProducts([]))
      .finally(() => setProductsLoading(false))
  }, [filters.platform_id])

  const platformOptions = platforms.map((platform) => ({ value: platform.platform_id, label: platform.name }))
  const productOptions = products.map((product) => ({
    value: product.product_id,
    label: `${product.name}${product.is_default ? ' (primary)' : ''}`,
  }))
  const platformNameById = new Map(platforms.map((platform) => [platform.platform_id, platform.name]))

  const tabFilteredPayments = payments.filter((p) => {
    if (activeTab === 'completed') return p.status === 'completed'
    if (activeTab === 'pending') return p.status === 'pending' || p.status === 'processing'
    if (activeTab === 'cancelled') return p.status === 'failed' || p.status === 'cancelled'
    return true
  })

  const platformFilteredPayments = filters.platform_id
    ? tabFilteredPayments.filter((p) => p.platform_id === filters.platform_id)
    : tabFilteredPayments
  const filteredPayments = filters.product_id
    ? platformFilteredPayments.filter((p) => p.product_id === filters.product_id)
    : platformFilteredPayments

  useEffect(() => {
    const hasCompleted = payments.some((payment) => payment.status === 'completed')
    const hasCancelled = payments.some((payment) => ['failed', 'cancelled'].includes(payment.status))
    const hasPending = payments.some((payment) => ['pending', 'processing', 'created'].includes(payment.status))
    if (activeTab === 'completed' && !hasCompleted) {
      if (hasCancelled) setActiveTab('cancelled')
      else if (hasPending) setActiveTab('pending')
    }
  }, [activeTab, payments])

  const exportToCSV = async () => {
    setIsExporting(true)
    try {
      const statusFilter =
        activeTab === 'completed'
          ? 'completed'
          : activeTab === 'pending'
            ? 'created,pending,processing'
            : 'failed,cancelled'
      const response = await exportApi.transactions({ ...filters, status: statusFilter, format: 'csv', credential_mode: mode })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `transactions_export_${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      link.parentNode?.removeChild(link)
    } finally {
      setIsExporting(false)
    }
  }

  const updateFilter = (key: string, value: string) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'platform_id') {
        delete next.product_id
      }
      if (!value) {
        delete next[key]
      }
      return next
    })
  }

  const handleRefund = async () => {
    if (!selectedPayment) return
    setIsRefunding(true)
    setRefundError('')
    setRefundSuccess('')
    try {
      await refundsApi.adminRefund(selectedPayment.payment_id, {
        amount_cents: selectedPayment.amount_cents,
        reason: 'requested_by_customer'
      })
      setRefundSuccess('Payment refunded successfully')
      setTimeout(() => {
        setSelectedPayment(null)
        setRefundSuccess('')
      }, 2000)
    } catch (e: any) {
      setRefundError(e.response?.data?.message || 'Failed to process refund')
    } finally {
      setIsRefunding(false)
    }
  }

  const handleSyncStatus = async () => {
    if (!selectedPayment) return
    setIsSyncing(true)
    setSyncStatusMsg('')
    try {
      const res = await adminApi.syncTransaction(selectedPayment.payment_id)
      const updated = normalizePayment(res.data)
      setPayments(prev => prev.map(p => p.payment_id === updated.payment_id ? updated : p))
      setSelectedPayment(updated)
      setSyncStatusMsg(`Status synchronized: ${updated.status}`)
      setTimeout(() => setSyncStatusMsg(''), 3000)
    } catch (e: any) {
      setSyncStatusMsg(e.response?.data?.message || 'Sync failed')
    } finally {
      setIsSyncing(false)
    }
  }

  const copyPaymentId = (id: string) => {
    navigator.clipboard.writeText(id)
    setCopiedId(true)
    setTimeout(() => setCopiedId(false), 2000)
    toast.success('Payment ID copied', { style: { borderRadius: '12px', background: '#333', color: '#fff' } })
  }

  const sharePayment = (payment: PaymentRecord) => {
    const text = `Payment ID: ${payment.payment_id}\nAmount: ${formatCurrency(payment.amount, payment.currency)}\nStatus: ${payment.status}`
    if (navigator.share) {
      navigator.share({ title: 'Payment Details', text }).catch(() => undefined)
    } else {
      navigator.clipboard.writeText(text)
      toast.success('Payment details copied', { style: { borderRadius: '12px', background: '#333', color: '#fff' } })
    }
  }

  const columns = [
    {
      key: 'payment_id',
      label: 'Payment ID',
      render: (item: PaymentRecord) => (
        <span className="font-mono text-xs text-brand-600 dark:text-brand-400">{item.payment_id}</span>
      ),
    },
    {
      key: 'platform_id',
      label: 'Platform',
      sortable: true,
      render: (item: PaymentRecord) => (
        <span className="font-medium text-surface-900 dark:text-white">
          {platformNameById.get(item.platform_id) || item.platform_id}
        </span>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (item: PaymentRecord) => (
        <span className="font-semibold text-surface-900 dark:text-white">{formatCurrency(item.amount, item.currency)}</span>
      ),
    },
    {
      key: 'currency',
      label: 'Currency',
      render: (item: PaymentRecord) => (
        <span className="text-xs font-mono text-surface-500">{item.currency}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item: PaymentRecord) => <StatusBadge status={item.status} />,
    },
    {
      key: 'created_at',
      label: 'Date',
      sortable: true,
      render: (item: PaymentRecord) => (
        <span className="text-xs text-surface-500 dark:text-surface-400">{formatDate(item.created_at)}</span>
      ),
    },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <MobilePageHeader 
        title="Payments"
        subtitle="Manage and monitor all payment transactions"
        actions={[
          { 
            label: isExporting ? 'Exporting...' : 'Export CSV', 
            icon: isExporting ? Loader2 : Download, 
            onClick: exportToCSV,
            variant: 'primary' 
          },
          { label: 'Filter', icon: Search }
        ]}
        tabs={[
          { label: 'Success', isActive: activeTab === 'completed', onClick: () => setActiveTab('completed') },
          { label: 'Pending', isActive: activeTab === 'pending', onClick: () => setActiveTab('pending') },
          { label: 'Cancelled', isActive: activeTab === 'cancelled', onClick: () => setActiveTab('cancelled') }
        ]}
      />

      <div className="flex lg:hidden items-center gap-1 rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-black/20 p-1 w-fit">
        {(['live', 'sandbox'] as const).map((value) => (
          <button
            key={value}
            onClick={() => setMode(value)}
            className={cn(
              'px-4 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all',
              mode === value ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20' : 'text-surface-500 hover:text-surface-900 dark:hover:text-white',
            )}
          >
            {value === 'live' ? 'LIVE' : 'TEST'}
          </button>
        ))}
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-black text-surface-900 dark:text-white">Payments</h1>
            <div className="flex items-center gap-1 rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-black/20 p-1">
              {(['live', 'sandbox'] as const).map((value) => (
                <button
                  key={value}
                  onClick={() => setMode(value)}
                  className={cn(
                    'px-4 py-2 rounded-lg text-[10px] font-black tracking-widest transition-all',
                    mode === value ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20' : 'text-surface-500 hover:text-surface-900 dark:hover:text-white',
                  )}
                >
                  {value === 'live' ? 'LIVE' : 'TEST'}
                </button>
              ))}
            </div>
            <button
              onClick={exportToCSV}
              disabled={isExporting || payments.length === 0}
              className="px-3 py-1.5 rounded-lg border border-surface-200 dark:border-white/10 bg-white dark:bg-surface-800 text-sm font-medium text-surface-600 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-white/5 transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isExporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
            Manage and monitor all payment transactions
          </p>
        </div>
        <SearchFilter
          filters={[
            { key: 'platform_id', label: 'All Platforms', options: platformOptions },
            {
              key: 'product_id',
              label: filters.platform_id
                ? productsLoading
                  ? 'Loading domains...'
                  : 'All Domains / Products'
                : 'Select platform for domains',
              options: productOptions,
            },
          ]}
          values={filters}
          onChange={updateFilter}
        />
      </div>

      {/* Status Tabs (Desktop Only) */}
      <div className="hidden lg:flex items-center gap-1 p-1 bg-surface-100 dark:bg-black/40 rounded-xl border border-surface-200 dark:border-white/5 w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-black tracking-widest transition-all',
              activeTab === tab.value
                ? 'bg-white dark:bg-surface-800 text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-surface-500 hover:text-surface-900 dark:hover:text-white'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns as any}
        data={filteredPayments as any}
        searchKey="payment_id"
        searchPlaceholder="Search by payment ID..."
        pageSize={10}
        onRowClick={(item: any) => setSelectedPayment(item)}
      />

      <SlideOver
        isOpen={!!selectedPayment}
        onClose={() => {
          setSelectedPayment(null)
          setRefundError('')
          setRefundSuccess('')
        }}
        title="Payment Details"
      >
        {selectedPayment && (
          <div className="space-y-6">
            {/* Amount Overview */}
            <div className="rounded-2xl p-5 bg-surface-50 dark:bg-white/[0.03] border border-surface-200 dark:border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold tracking-widest text-surface-500">Total Amount</span>
                <StatusBadge status={selectedPayment.status} />
              </div>
              <p className="text-3xl font-bold text-surface-900 dark:text-white">
                {formatCurrency(selectedPayment.amount, selectedPayment.currency)}
              </p>
              <p className="text-sm text-surface-500 mt-1 capitalize">
                {selectedPayment.payment_type.replace(/_/g, ' ')}
              </p>
            </div>

            {/* Transaction Info */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-surface-900 dark:text-white tracking-wider">
                Transaction Info
              </h3>
              <div className="bg-surface-50 dark:bg-white/5 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-surface-500">Payment ID</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-surface-900 dark:text-white truncate max-w-[140px]">
                      {selectedPayment.payment_id}
                    </span>
                    <button
                      onClick={() => copyPaymentId(selectedPayment.payment_id)}
                      className="p-1.5 rounded-lg bg-surface-100 dark:bg-white/10 text-surface-500 dark:text-surface-400 hover:text-brand-500 dark:hover:text-brand-400 transition-colors shrink-0"
                      title="Copy ID"
                    >
                      {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-surface-500">Platform</span>
                  <span className="text-sm font-medium text-surface-900 dark:text-white">
                    {platformNameById.get(selectedPayment.platform_id) || selectedPayment.platform_id}
                  </span>
                </div>
                <div className="hidden justify-between">
                  <span className="text-sm text-surface-500 hidden">Provider</span>
                  <span className="text-sm text-surface-900 dark:text-white">
                    {selectedPayment.provider || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-surface-500">Created At</span>
                  <span className="text-sm text-surface-900 dark:text-white">
                    {formatDate(selectedPayment.created_at)}
                  </span>
                </div>
              </div>
            </div>

            {/* Copy & Share Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => copyPaymentId(selectedPayment.payment_id)}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 text-surface-700 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-white/10 text-xs font-bold tracking-wide transition-all active:scale-95"
              >
                <Copy className="w-4 h-4" /> Copy ID
              </button>
              <button
                onClick={() => sharePayment(selectedPayment)}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 text-surface-700 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-white/10 text-xs font-bold tracking-wide transition-all active:scale-95"
              >
                <Share2 className="w-4 h-4" /> Share
              </button>
            </div>

            {/* Action Buttons */}
            {selectedPayment.status !== 'completed' && (
              <div className="space-y-2">
                <button
                  onClick={handleSyncStatus}
                  disabled={isSyncing}
                  className="w-full h-11 rounded-xl bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 hover:bg-surface-200 dark:hover:bg-white/10 text-surface-700 dark:text-white text-xs font-black tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCcw className="w-4 h-4" />}
                  {isSyncing ? 'Refreshing...' : 'Refresh payment status'}
                </button>
                {syncStatusMsg && (
                  <p className="text-[10px] text-center font-bold text-brand-500 dark:text-brand-400 animate-pulse">
                    {syncStatusMsg}
                  </p>
                )}
              </div>
            )}

            {selectedPayment.status === 'completed' && (
              <div className="space-y-3 pt-2 border-t border-surface-100 dark:border-white/10">
                {refundError && (
                  <div className="p-3 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 text-sm flex items-start gap-2 border border-red-200 dark:border-red-500/20">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    {refundError}
                  </div>
                )}
                {refundSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm flex items-start gap-2 border border-emerald-200 dark:border-emerald-500/20">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    {refundSuccess}
                  </div>
                )}
                <button
                  onClick={handleRefund}
                  disabled={isRefunding}
                  className="w-full px-4 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  {isRefunding && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isRefunding ? 'Processing Refund...' : 'Process Full Refund'}
                </button>
              </div>
            )}

            {/* Metadata */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-surface-900 dark:text-white tracking-wider">
                Metadata
              </h3>
              <pre className="bg-surface-900 text-surface-50 p-4 rounded-xl text-xs font-mono overflow-auto border border-surface-200 dark:border-white/10">
                {JSON.stringify(selectedPayment.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  )
}
