import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(date: string): string {
  if (!date) return '—'

  const d = new Date(date)
  // Some admin APIs sometimes send `undefined`/invalid timestamps.
  // Intl.DateTimeFormat throws on invalid dates, so guard it.
  if (Number.isNaN(d.getTime())) return '—'

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function formatNumber(num?: number): string {
  const value = num ?? 0
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return value.toString()
}

export function generateId(): string {
  return `pay_${Math.random().toString(36).substring(2, 15)}`
}

export function getStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'completed':
    case 'active':
    case 'processed':
    case 'success':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
    case 'pending':
    case 'processing':
    case 'requested':
    case 'approved':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
    case 'failed':
    case 'rejected':
    case 'flagged':
      return 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
    case 'inactive':
    case 'suspended':
      return 'bg-surface-100 text-surface-600 dark:bg-surface-500/20 dark:text-surface-400'
    default:
      return 'bg-surface-100 text-surface-600 dark:bg-surface-500/20 dark:text-surface-400'
  }
}
