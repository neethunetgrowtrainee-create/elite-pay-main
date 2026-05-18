export interface PaymentRecord {
  payment_id: string
  platform_id: string
  product_id?: string
  location_id?: string
  amount: number
  amount_cents: number
  totalReceivedCents?: number
  netEarningsCents?: number
  platformFeeCents?: number
  currency: string
  status: string
  payment_type: string
  provider?: string
  provider_payment_id?: string
  creator_id?: string
  fee_breakdown?: Record<string, any>
  metadata?: Record<string, unknown>
  created_at: string
  reserve_amount_cents?: number
  reserve_settled_amount_cents?: number
  reserve_release_date?: string
  is_reserve_released?: boolean
}

export interface LedgerRecord {
  entry_id: string
  debit_account: string
  credit_account: string
  amount: number
  amount_cents: number
  currency: string
  type: string
  payment_id?: string
  withdrawal_id?: string
  created_at: string
  metadata?: Record<string, unknown>
}

export interface WithdrawalRecord {
  withdrawal_id: string
  platform_id: string
  creator_id: string
  amount: number
  amount_cents: number
  currency: string
  method: string
  status: string
  requested_at: string
  processed_at?: string
  subagent_id?: string
  metadata?: Record<string, unknown>
}

export interface PlatformRecord {
  platform_id: string
  name: string
  api_key: string
  webhook_url: string
  status: string
  created_at: string
  transactions: number
  volume: number
}

export interface FraudRecord {
  event_id: string
  payment_id: string
  platform_id: string
  risk_score: number
  type: string
  status: string
  amount: number
  country: string
  description: string
  created_at: string
  signals: Record<string, boolean>
}

export const readStoredProfile = () => {
  try {
    const user = JSON.parse(localStorage.getItem('elite_pay_user') || 'null')
    const profile = JSON.parse(localStorage.getItem('elite_pay_user_profile') || 'null')
    return {
      email: user?.email || profile?.email || '',
      name: profile?.name || user?.email?.split('@')[0] || 'Admin',
      company: profile?.company || '',
    }
  } catch {
    return { email: '', name: 'Admin', company: '' }
  }
}

export const normalizePayment = (payment: Record<string, any>): PaymentRecord => ({
  payment_id: payment.payment_id,
  platform_id: payment.platform_id,
  product_id: payment.product_id || payment.metadata?.product_id,
  location_id: payment.location_id,
  amount_cents: payment.amount_cents ?? 0,
  amount: (payment.amount_cents ?? 0) / 100,
  totalReceivedCents: payment.totalReceivedCents ?? payment.total_received_cents,
  netEarningsCents: payment.netEarningsCents ?? payment.net_earnings_cents,
  platformFeeCents: payment.platformFeeCents ?? payment.platform_fee_cents,
  currency: payment.currency || 'USD',
  status: payment.status || 'pending',
  payment_type: payment.payment_type || 'unknown',
  provider: payment.provider || payment.metadata?.provider,
  provider_payment_id: payment.provider_payment_id || payment.metadata?.provider_payment_id,
  creator_id: payment.creator_id || payment.metadata?.creator_id,
  created_at: payment.createdAt || payment.created_at || new Date().toISOString(),
  metadata: payment.metadata || {},
  fee_breakdown: payment.fee_breakdown || {},
  reserve_amount_cents: payment.reserve_amount_cents ?? 0,
  reserve_settled_amount_cents: payment.reserve_settled_amount_cents ?? 0,
  reserve_release_date: payment.reserve_release_date,
  is_reserve_released: payment.is_reserve_released ?? false,
})

export const normalizeLedgerEntry = (entry: Record<string, any>): LedgerRecord => ({
  entry_id: entry.entry_id,
  debit_account: entry.debit_account,
  credit_account: entry.credit_account,
  amount_cents: entry.amount_cents ?? 0,
  amount: (entry.amount_cents ?? 0) / 100,
  currency: entry.currency || 'USD',
  type: entry.type || 'Unknown',
  payment_id: entry.payment_id,
  withdrawal_id: entry.withdrawal_id,
  created_at: entry.createdAt || entry.created_at || new Date().toISOString(),
  metadata: entry.metadata || {},
})

export const normalizeWithdrawal = (withdrawal: Record<string, any>): WithdrawalRecord => {
  const rawStatus = (withdrawal.status || 'REQUESTED').toString()
  const statusLower = rawStatus.toLowerCase()
  const methodRaw = withdrawal.method || 'bank'
  const methodLabel =
    methodRaw === 'crypto_to_crypto' ? 'usdt_tron' : String(methodRaw).replace(/_/g, ' ')
  return {
    withdrawal_id: withdrawal.withdrawal_id,
    platform_id: withdrawal.platform_id,
    creator_id: withdrawal.user_id || withdrawal.creator_id || '',
    amount_cents: withdrawal.amount_cents ?? 0,
    amount: (withdrawal.amount_cents ?? 0) / 100,
    currency: withdrawal.currency || 'USD',
    method: methodLabel,
    status: statusLower,
    requested_at: withdrawal.createdAt || withdrawal.created_at || withdrawal.requested_at || new Date().toISOString(),
    processed_at:
      withdrawal.processed_at ||
      (statusLower === 'completed' ? withdrawal.updatedAt || withdrawal.updated_at || undefined : undefined),
    subagent_id: withdrawal.subagent_id,
    metadata: withdrawal.metadata || {},
  }
}

export const normalizePlatform = (
  platform: Record<string, any>,
  paymentSummary?: { count: number; volume: number },
): PlatformRecord => ({
  platform_id: platform.platform_id,
  name: platform.platform_name || platform.name || platform.platform_id,
  api_key: platform.api_key || '',
  webhook_url: platform.webhook_url || '',
  status: platform.status || 'active',
  created_at: platform.created_at || platform.createdAt || new Date().toISOString(),
  transactions: paymentSummary?.count || 0,
  volume: paymentSummary?.volume || 0,
})

const deriveFraudType = (signals: Record<string, boolean>) => {
  const active = Object.entries(signals || {}).find(([, value]) => value)
  return active?.[0] || 'risk_alert'
}

export const normalizeFraudEvent = (event: Record<string, any>): FraudRecord => {
  const signals = (event.signals || {}) as Record<string, boolean>
  const riskScore = event.score || event.risk_score || 0
  return {
    event_id: event._id || `${event.platform_id}-${event.payment_id}-${event.createdAt || Date.now()}`,
    payment_id: event.payment_id || '',
    platform_id: event.platform_id || '',
    risk_score: riskScore,
    type: deriveFraudType(signals),
    status: riskScore >= 70 ? 'blocked' : riskScore >= 40 ? 'flagged' : 'resolved',
    amount: 0,
    country: signals.countryMismatch ? 'Mismatch' : 'Unknown',
    description: Object.entries(signals)
      .filter(([, value]) => value)
      .map(([key]) => key)
      .join(', ') || 'No active signals',
    created_at: event.createdAt || event.created_at || new Date().toISOString(),
    signals,
  }
}

export const groupPaymentsByWeekday = (payments: PaymentRecord[]) => {
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const data = labels.map(() => 0)
  payments.forEach((payment) => {
    const day = new Date(payment.created_at).getDay()
    const index = day === 0 ? 6 : day - 1
    data[index] += payment.amount
  })
  return { labels, data }
}

export const groupPaymentsByMonth = (payments: PaymentRecord[]) => {
  const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const data = labels.map(() => 0)
  payments.forEach((payment) => {
    const month = new Date(payment.created_at).getMonth()
    data[month] += payment.amount
  })
  return { labels, data }
}

export const buildPaymentStatusBreakdown = (payments: PaymentRecord[]) => {
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const successful = labels.map(() => 0)
  const failed = labels.map(() => 0)

  payments.forEach((payment) => {
    const day = new Date(payment.created_at).getDay()
    const index = day === 0 ? 6 : day - 1
    if (['failed', 'cancelled'].includes(payment.status)) failed[index] += 1
    else successful[index] += 1
  })

  return { labels, successful, failed }
}
