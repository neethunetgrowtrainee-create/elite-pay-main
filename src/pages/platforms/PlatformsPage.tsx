import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatCurrency, formatNumber, formatDate } from '@/lib/utils'
import { platformsApi, paymentsApi } from '@/services/api'
import { Globe, Key, Webhook, Copy, Check, Plus } from 'lucide-react'
import { AddPlatformModal } from '@/components/modals/AddPlatformModal'
import { normalizePayment, normalizePlatform, type PaymentRecord, type PlatformRecord } from '@/lib/liveData'

export function PlatformsPage() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [platforms, setPlatforms] = useState<PlatformRecord[]>([])

  useEffect(() => {
    let isMounted = true
    Promise.all([
      platformsApi.getAll().then((res) => (Array.isArray(res.data) ? res.data : [])),
      paymentsApi.getAll().then((res) => (Array.isArray(res.data) ? res.data.map(normalizePayment) : [])),
    ]).then(([platformRows, paymentRows]: [Record<string, unknown>[], PaymentRecord[]]) => {
      if (!isMounted) return

      const paymentSummary = paymentRows.reduce<Record<string, { count: number; volume: number }>>((acc, payment) => {
        if (!acc[payment.platform_id]) acc[payment.platform_id] = { count: 0, volume: 0 }
        acc[payment.platform_id].count += 1
        acc[payment.platform_id].volume += payment.amount
        return acc
      }, {})

      setPlatforms(
        platformRows.map((platform) => normalizePlatform(platform, paymentSummary[(platform as any).platform_id])),
      )
    }).catch(() => {
      if (isMounted) setPlatforms([])
    })

    return () => {
      isMounted = false
    }
  }, [])

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedKey(id)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-surface-900 dark:text-white">Platform Management</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
            Manage connected platforms and API configurations
          </p>
        </div>
        {JSON.parse(localStorage.getItem('elite_pay_user') || '{}')?.role === 'admin' && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 transition-all"
          >
            <Plus className="w-4 h-4" /> Add Platform
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <p className="text-sm text-surface-500 dark:text-surface-400">Total Platforms</p>
          <p className="text-2xl font-bold text-surface-900 dark:text-white mt-1">{platforms.length}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-surface-500 dark:text-surface-400">Active</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {platforms.filter((platform) => platform.status === 'active').length}
          </p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-surface-500 dark:text-surface-400">Total Transactions</p>
          <p className="text-2xl font-bold text-surface-900 dark:text-white mt-1">
            {formatNumber(platforms.reduce((sum, platform) => sum + platform.transactions, 0))}
          </p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-surface-500 dark:text-surface-400">Total Volume</p>
          <p className="text-2xl font-bold text-surface-900 dark:text-white mt-1">
            {formatCurrency(platforms.reduce((sum, platform) => sum + platform.volume, 0))}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {platforms.length === 0 ? (
          <div className="glass-card p-8 text-center text-surface-400">No platforms found yet</div>
        ) : platforms.map((platform) => (
          <div key={platform.platform_id} className="glass-card p-6 hover:shadow-lg transition-shadow duration-300">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center shrink-0">
                  <Globe className="w-6 h-6 text-brand-600 dark:text-brand-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <Link to={`/dashboard/platforms/${platform.platform_id}`} className="text-base font-semibold text-surface-900 dark:text-white hover:text-brand-500 transition-colors">
                      {platform.name}
                    </Link>
                    <StatusBadge status={platform.status} />
                  </div>
                  <p className="text-xs text-surface-400 font-mono mt-0.5">{platform.platform_id}</p>
                </div>
              </div>

              <div className="flex items-center gap-8 text-sm">
                <div>
                  <p className="text-surface-400 text-xs">Transactions</p>
                  <p className="font-semibold text-surface-900 dark:text-white">{formatNumber(platform.transactions)}</p>
                </div>
                <div>
                  <p className="text-surface-400 text-xs">Volume</p>
                  <p className="font-semibold text-surface-900 dark:text-white">{formatCurrency(platform.volume)}</p>
                </div>
                <div>
                  <p className="text-surface-400 text-xs">Since</p>
                  <p className="font-semibold text-surface-900 dark:text-white">{formatDate(platform.created_at).split(',')[0]}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <AddPlatformModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => setIsModalOpen(false)}
      />
    </div>
  )
}
