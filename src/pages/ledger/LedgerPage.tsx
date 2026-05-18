import { useEffect, useState } from 'react'
import { DataTable } from '@/components/tables/DataTable'
import { SearchFilter } from '@/components/forms/SearchFilter'
import { formatCurrency, formatDate } from '@/lib/utils'
import { ledgerApi, exportApi } from '@/services/api'
import { normalizeLedgerEntry, type LedgerRecord } from '@/lib/liveData'
import { Download, Loader2, Search } from 'lucide-react'
import { MobilePageHeader } from '@/components/layout/MobilePageHeader'

export function LedgerPage() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [entries, setEntries] = useState<LedgerRecord[]>([])
  const [isExporting, setIsExporting] = useState(false)

  const exportToCSV = async () => {
    setIsExporting(true)
    try {
      const response = await exportApi.ledger({ ...filters, format: 'csv' })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `ledger_export_${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      link.parentNode?.removeChild(link)
    } finally {
      setIsExporting(false)
    }
  }

  useEffect(() => {
    let isMounted = true
    ledgerApi.getAll(filters).then((res) => {
      if (!isMounted) return
      const data = Array.isArray(res.data) ? res.data.map(normalizeLedgerEntry) : []
      setEntries(data)
    }).catch(() => {
      if (isMounted) setEntries([])
    })

    return () => {
      isMounted = false
    }
  }, [filters])

  const columns = [
    {
      key: 'entry_id',
      label: 'Entry ID',
      render: (item: LedgerRecord) => (
        <span className="font-mono text-xs text-brand-600 dark:text-brand-400">{item.entry_id}</span>
      ),
    },
    {
      key: 'debit_account',
      label: 'Debit Account',
      render: (item: LedgerRecord) => (
        <span className="font-mono text-sm text-red-600 dark:text-red-400">{item.debit_account}</span>
      ),
    },
    {
      key: 'credit_account',
      label: 'Credit Account',
      render: (item: LedgerRecord) => (
        <span className="font-mono text-sm text-emerald-600 dark:text-emerald-400">{item.credit_account}</span>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (item: LedgerRecord) => (
        <span className="font-semibold text-surface-900 dark:text-white">{formatCurrency(item.amount, item.currency)}</span>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (item: LedgerRecord) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400">
          {item.type}
        </span>
      ),
    },
    {
      key: 'payment_id',
      label: 'Payment ID',
      render: (item: LedgerRecord) => (
        <span className="font-mono text-xs text-surface-500">{item.payment_id || item.withdrawal_id || '—'}</span>
      ),
    },
    {
      key: 'created_at',
      label: 'Date',
      sortable: true,
      render: (item: LedgerRecord) => (
        <span className="text-xs text-surface-500 dark:text-surface-400">{formatDate(item.created_at)}</span>
      ),
    },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <MobilePageHeader 
        title="Ledger Explorer"
        subtitle="Browse and audit all ledger entries"
        actions={[
          { 
            label: isExporting ? 'Exporting...' : 'Export CSV', 
            icon: isExporting ? Loader2 : Download, 
            onClick: exportToCSV,
            variant: 'primary' 
          },
          { label: 'Filter', icon: Search }
        ]}
      />

      <div className="hidden lg:flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-surface-900 dark:text-white">Ledger Explorer</h1>
            <button
              onClick={exportToCSV}
              disabled={isExporting || entries.length === 0}
              className="px-3 py-1.5 rounded-lg border border-surface-200 dark:border-white/10 bg-white dark:bg-surface-800 text-sm font-medium text-surface-600 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-white/5 transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isExporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
            Browse and audit all ledger entries
          </p>
        </div>
        <SearchFilter
          filters={[
            {
              key: 'payment_id',
              label: 'Payment ID',
              options: [],
            },
          ]}
          values={filters}
          onChange={(key, value) => setFilters((prev) => ({ ...prev, [key]: value }))}
        />
      </div>

      <DataTable
        columns={columns as any}
        data={entries as any}
        searchKey="entry_id"
        searchPlaceholder="Search by entry ID..."
        pageSize={10}
      />
    </div>
  )
}
