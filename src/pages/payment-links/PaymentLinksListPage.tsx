import { useEffect, useState } from 'react'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SlideOver } from '@/components/ui/SlideOver'
import { formatCurrency} from '@/lib/utils'
import { paymentLinksApi } from '@/services/api'
import { Plus, Copy, Check, ExternalLink, Calendar, RefreshCcw, Lock, Share2,  X, CreditCard } from 'lucide-react'
import {
  buildLocalPaymentLink,
  readStoredPaymentLinks,
  replaceStoredPaymentLinks,
  upsertStoredPaymentLink,
  type StoredPaymentLink,
} from '@/lib/localState'

const SAFEPAY_MINIMUM_USD = 5

export function PaymentLinksListPage() {
  const [links, setLinks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [showShareModal, setShowShareModal] = useState(false)
  const [activeShareLink, setActiveShareLink] = useState<string>('')
  const [showCopySuccess, setShowCopySuccess] = useState(false)
  
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    currency: 'USD',
    reusable: false,
    permanent: false,
    allow_custom_amount: false,
  })

  useEffect(() => {
    loadLinks()
  }, [])

  const normalizeLink = (item: Record<string, any>): StoredPaymentLink => ({
    link_id: item.link_id || item._id || item.id || `${item.slug || 'plink'}-${Date.now()}`,
    slug: item.slug,
    title: item.title || item.name || 'Payment link',
    amount:
      typeof item.amount === 'number'
        ? item.amount
        : typeof item.amount_cents === 'number'
          ? item.amount_cents / 100
          : 0,
    currency: item.currency || 'USD',
    reusable: Boolean(item.reusable),
    permanent: Boolean(item.permanent),
    allow_custom_amount: Boolean(item.allow_custom_amount),
    status: item.status || 'active',
    usage_count: item.usage_count || item.uses || 0,
    public_url: item.public_url || `${window.location.origin}/pay-link/${item.slug}`,
    created_at: item.created_at || item.createdAt || new Date().toISOString(),
  })

  const loadLinks = async () => {
    try {
      const { data } = await paymentLinksApi.getAll()
      const rows = Array.isArray(data) ? data.map(normalizeLink) : Array.isArray(data?.items) ? data.items.map(normalizeLink) : []
      if (rows.length > 0) {
        replaceStoredPaymentLinks(rows)
        setLinks(rows)
      } else {
        setLinks(readStoredPaymentLinks())
      }
      setErrorMessage('')
    } catch (err) {
      console.error('Failed to load links', err)
      setLinks(readStoredPaymentLinks())
      setErrorMessage('Live payment link list is unavailable right now. Showing locally saved links.')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const amountValue = Number(formData.amount)
    if (!formData.allow_custom_amount && amountValue < SAFEPAY_MINIMUM_USD) {
      setErrorMessage(`SafePay fixed links must be at least $${SAFEPAY_MINIMUM_USD.toFixed(2)}.`)
      return
    }
    const payload = {
      ...formData,
      amount: amountValue,
    }
    try {
      const { data } = await paymentLinksApi.create(payload)
      const created = normalizeLink(data.data || data)
      const next = upsertStoredPaymentLink(created)
      setLinks(next)
      setErrorMessage('')
      setIsCreateOpen(false)
      setFormData({
        title: '',
        amount: '',
        currency: 'USD',
        reusable: false,
        permanent: false,
        allow_custom_amount: false,
      })
    } catch (err) {
      console.error('Create failed', err)
      const next = upsertStoredPaymentLink(buildLocalPaymentLink(payload))
      setLinks(next)
      setErrorMessage('API create endpoint is unavailable. Link was saved locally so the page remains usable.')
      setIsCreateOpen(false)
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const columns = [
    {
      key: 'title',
      label: 'Title',
      render: (item: any) => (
        <div className="flex flex-col">
          <span className="font-semibold text-surface-900 dark:text-white">{item.title}</span>
          <span className="text-xs text-surface-400 font-mono">/{item.slug}</span>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (item: any) => (
        <div className="flex flex-col">
          <span className="font-medium text-surface-900 dark:text-white">
            {formatCurrency(item.amount, item.currency)}
          </span>
          {item.allow_custom_amount && (
            <span className="text-[10px] text-brand-500 font-bold uppercase">Custom allowed</span>
          )}
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (item: any) => (
        <div className="flex gap-2">
          {item.reusable ? (
            <span className="p-1 rounded bg-blue-100 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400" title="Reusable Link">
              <RefreshCcw className="w-4 h-4" />
            </span>
          ) : (
            <span className="p-1 rounded bg-surface-100 dark:bg-white/5 text-surface-400" title="One-time Link">
              <Lock className="w-4 h-4" />
            </span>
          )}
          {item.permanent && (
            <span className="p-1 rounded bg-purple-100 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400" title="Permanent (No Expiry)">
              <Calendar className="w-4 h-4" />
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item: any) => <StatusBadge status={item.status} />,
    },
    {
      key: 'usage',
      label: 'Usage',
      render: (item: any) => (
        <span className="text-sm text-surface-500">{item.usage_count || 0} payments</span>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (item: any) => (
        <div className="flex items-center gap-2">
          <button 
            onClick={() => {
              setActiveShareLink(item.public_url)
              setShowShareModal(true)
            }}
            className="p-2 hover:bg-surface-100 dark:hover:bg-white/5 rounded-lg transition-colors text-surface-400 hover:text-brand-500"
            title="Scan QR Code"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button 
            onClick={() => copyToClipboard(item.public_url, item.link_id)}
            className="p-2 hover:bg-surface-100 dark:hover:bg-white/5 rounded-lg transition-colors text-surface-400 hover:text-brand-500"
            title="Copy Link"
          >
            {copiedId === item.link_id ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
          </button>
          <a 
            href={item.public_url} 
            target="_blank" 
            rel="noreferrer"
            className="p-2 hover:bg-surface-100 dark:hover:bg-white/5 rounded-lg transition-colors text-surface-400 hover:text-brand-500"
            title="Open in Browser"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="hidden lg:flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-white">Payment Links</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
            Create reusable or one-time payment URLs for your customers
          </p>
        </div>
        <button 
          onClick={() => setIsCreateOpen(true)}
          className="btn-primary flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-lg shadow-brand-500/20 transition-all font-semibold"
        >
          <Plus className="w-5 h-5" /> Create Link
        </button>
      </div>

      {/* Desktop/Tablet Action Bar (Hidden on Mobile) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
         <div className="lg:hidden">
            <button 
              onClick={() => setIsCreateOpen(true)}
              className="w-full btn-primary flex items-center justify-center gap-2 px-4 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl shadow-lg shadow-brand-500/20 transition-all font-bold tracking-widest text-xs"
            >
              <Plus className="w-5 h-5" /> Create New Link
            </button>
         </div>
         <div />
         <div className="w-full sm:w-auto">
           {/* Search will be handled in DataTable or similar */}
         </div>
      </div>

      {errorMessage ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
          {errorMessage}
        </div>
      ) : null}

      <DataTable
        columns={columns as any}
        data={links}
        searchKey="title"
        searchPlaceholder="Search by title..."
      />

      <SlideOver
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Payment Link"
      >
        <form onSubmit={handleCreate} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-surface-700 dark:text-surface-300">Link Title</label>
            <input 
              type="text"
              required
              className="w-full rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-2.5 outline-none focus:ring-2 focus:ring-brand-500/20"
              placeholder="e.g. VIP Subscription"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-surface-700 dark:text-surface-300">Amount</label>
              <input 
                type="number"
                required
                className="w-full rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-2.5 outline-none focus:ring-2 focus:ring-brand-500/20"
                placeholder="50.00"
                value={formData.amount}
                onChange={(e) => setFormData({...formData, amount: e.target.value})}
              />
              <p className="text-[11px] text-surface-500">SafePay live minimum: ${SAFEPAY_MINIMUM_USD.toFixed(2)}</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-surface-700 dark:text-surface-300">Currency</label>
              <select 
                className="w-full rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-2.5 outline-none focus:ring-2 focus:ring-brand-500/20"
                value={formData.currency}
                onChange={(e) => setFormData({...formData, currency: e.target.value})}
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-surface-100 dark:border-white/5">
            <h3 className="text-xs font-bold text-surface-400 tracking-widest">Options</h3>
            
            <label className="flex items-center justify-between p-4 rounded-xl border border-surface-100 dark:border-white/5 hover:bg-surface-50 dark:hover:bg-white/5 cursor-pointer transition-colors">
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-surface-900 dark:text-white">Reusable Link</span>
                <span className="text-xs text-surface-500">Allow multiple payments with this link</span>
              </div>
              <input 
                type="checkbox"
                className="w-5 h-5 rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                checked={formData.reusable}
                onChange={(e) => setFormData({...formData, reusable: e.target.checked})}
              />
            </label>

            <label className="flex items-center justify-between p-4 rounded-xl border border-surface-100 dark:border-white/5 hover:bg-surface-50 dark:hover:bg-white/5 cursor-pointer transition-colors">
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-surface-900 dark:text-white">Permanent Link</span>
                <span className="text-xs text-surface-500">This link will never expire</span>
              </div>
              <input 
                type="checkbox"
                className="w-5 h-5 rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                checked={formData.permanent}
                onChange={(e) => setFormData({...formData, permanent: e.target.checked})}
              />
            </label>

            <label className="flex items-center justify-between p-4 rounded-xl border border-surface-100 dark:border-white/5 hover:bg-surface-50 dark:hover:bg-white/5 cursor-pointer transition-colors">
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-surface-900 dark:text-white">Allow Custom Amount</span>
                <span className="text-xs text-surface-500">Customer can change the price</span>
              </div>
              <input 
                type="checkbox"
                className="w-5 h-5 rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                checked={formData.allow_custom_amount}
                onChange={(e) => setFormData({...formData, allow_custom_amount: e.target.checked})}
              />
            </label>
          </div>

          <button 
            type="submit"
            className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-brand-500/20 transition-all active:scale-[0.98]"
          >
            Generate Link
          </button>
        </form>
      </SlideOver>

      {/* Share Modal */}
      {showShareModal && activeShareLink && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-surface-950/40 backdrop-blur-sm" onClick={() => setShowShareModal(false)} />
          <div className="relative w-full max-w-sm glass-card border-white/20 shadow-2xl p-6 text-center animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setShowShareModal(false)}
              className="absolute right-4 top-4 p-2 text-surface-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6 mt-2">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-purple-600 mx-auto flex items-center justify-center shadow-lg shadow-brand-500/20 mb-4">
                <Share2 className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold">Share Link</h3>
              <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">Ready to receive payments</p>
            </div>

            <div className="bg-white p-4 rounded-3xl inline-block shadow-inner mb-6">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(activeShareLink)}`} 
                alt="Payment QR"
                className="w-48 h-48"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 p-3 rounded-xl bg-surface-50 dark:bg-white/5 border border-surface-200 dark:border-white/10">
                <span className="flex-1 text-xs font-mono text-left truncate text-surface-600 dark:text-surface-300">
                  {activeShareLink}
                </span>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(activeShareLink)
                    setShowCopySuccess(true)
                    setTimeout(() => setShowCopySuccess(false), 2000)
                  }}
                  className="shrink-0 p-2 text-brand-600 hover:bg-brand-500/10 rounded-lg transition-colors"
                >
                  {showCopySuccess ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => window.open(activeShareLink, '_blank')}
                  className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs tracking-widest transition-colors shadow-lg shadow-brand-500/10"
                >
                  Preview
                </button>
                <button
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({
                        title: 'Elite Pay Payment Link',
                        url: activeShareLink
                      }).catch(() => undefined)
                    } else {
                        navigator.clipboard.writeText(activeShareLink)
                    }
                  }}
                  className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-white/5 border border-white/10 font-bold text-xs tracking-widest transition-colors shadow-lg"
                >
                  Share link
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
