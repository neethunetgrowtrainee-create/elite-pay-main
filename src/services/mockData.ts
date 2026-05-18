// Mock data for Elite Pay dashboard
// This data simulates API responses for development

export const mockPayments = Array.from({ length: 50 }, (_, i) => ({
  payment_id: `pay_${(1000 + i).toString(36)}${Math.random().toString(36).substring(2, 8)}`,
  platform: ['Stripe Connect', 'PayPal Pro', 'Square', 'Adyen', 'Shopify Pay'][i % 5],
  amount: parseFloat((Math.random() * 5000 + 10).toFixed(2)),
  currency: ['USD', 'EUR', 'GBP', 'INR', 'AUD'][i % 5],
  status: ['completed', 'completed', 'completed', 'pending', 'failed'][i % 5],
  created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
  customer_email: `user${i + 1}@example.com`,
  fee: parseFloat((Math.random() * 50 + 1).toFixed(2)),
}))

export const mockLedger = Array.from({ length: 40 }, (_, i) => ({
  entry_id: `led_${(2000 + i).toString(36)}${Math.random().toString(36).substring(2, 8)}`,
  debit_account: [`AC-${1001 + (i % 8)}`, `AC-${2001 + (i % 6)}`][i % 2],
  credit_account: [`AC-${3001 + (i % 5)}`, `AC-${4001 + (i % 4)}`][i % 2],
  amount: parseFloat((Math.random() * 10000 + 100).toFixed(2)),
  payment_id: mockPayments[i % mockPayments.length].payment_id,
  type: ['credit', 'debit', 'transfer', 'refund'][i % 4],
  created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
}))

export const mockWithdrawals = Array.from({ length: 25 }, (_, i) => ({
  withdrawal_id: `wd_${(3000 + i).toString(36)}${Math.random().toString(36).substring(2, 8)}`,
  creator_id: `creator_${(100 + i).toString()}`,
  amount: parseFloat((Math.random() * 3000 + 50).toFixed(2)),
  method: ['bank_transfer', 'paypal', 'crypto', 'wire'][i % 4],
  status: ['processed', 'processed', 'pending', 'pending', 'rejected'][i % 5],
  requested_at: new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000).toISOString(),
  processed_at: i % 5 < 2 ? new Date(Date.now() - Math.random() * 5 * 24 * 60 * 60 * 1000).toISOString() : null,
  currency: 'USD',
}))

export const mockPlatforms = [
  {
    platform_id: 'plt_stripe_connect',
    name: 'Stripe Connect',
    api_key: 'sk_live_****************************7a3f',
    webhook_url: 'https://api.elitepay.com/webhooks/stripe',
    status: 'active',
    transactions: 12450,
    volume: 2340000,
    created_at: '2025-01-15T10:00:00Z',
  },
  {
    platform_id: 'plt_paypal_pro',
    name: 'PayPal Pro',
    api_key: 'pp_live_****************************9b2c',
    webhook_url: 'https://api.elitepay.com/webhooks/paypal',
    status: 'active',
    transactions: 8920,
    volume: 1560000,
    created_at: '2025-02-20T14:00:00Z',
  },
  {
    platform_id: 'plt_square',
    name: 'Square',
    api_key: 'sq_live_****************************4d1e',
    webhook_url: 'https://api.elitepay.com/webhooks/square',
    status: 'active',
    transactions: 5340,
    volume: 890000,
    created_at: '2025-03-10T09:00:00Z',
  },
  {
    platform_id: 'plt_adyen',
    name: 'Adyen',
    api_key: 'ad_live_****************************6f8a',
    webhook_url: 'https://api.elitepay.com/webhooks/adyen',
    status: 'inactive',
    transactions: 2100,
    volume: 430000,
    created_at: '2025-04-05T16:00:00Z',
  },
  {
    platform_id: 'plt_shopify',
    name: 'Shopify Pay',
    api_key: 'sp_live_****************************2c5d',
    webhook_url: 'https://api.elitepay.com/webhooks/shopify',
    status: 'active',
    transactions: 15800,
    volume: 3200000,
    created_at: '2025-05-12T11:00:00Z',
  },
]

export const mockFraudEvents = Array.from({ length: 20 }, (_, i) => ({
  event_id: `fraud_${(4000 + i).toString(36)}${Math.random().toString(36).substring(2, 8)}`,
  payment_id: mockPayments[i % mockPayments.length].payment_id,
  risk_score: parseFloat((Math.random() * 60 + 40).toFixed(0)),
  type: ['velocity_check', 'geo_mismatch', 'card_testing', 'unusual_amount', 'device_fingerprint'][i % 5],
  description: [
    'Multiple transactions from same IP within 60 seconds',
    'Transaction origin country differs from card issuing country',
    'Small test transactions followed by large purchase',
    'Transaction amount significantly exceeds average',
    'New device fingerprint with high-value transaction',
  ][i % 5],
  status: ['flagged', 'flagged', 'reviewing', 'resolved', 'blocked'][i % 5],
  amount: parseFloat((Math.random() * 5000 + 100).toFixed(2)),
  created_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
  customer_email: `suspect${i + 1}@example.com`,
  ip_address: `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
  country: ['US', 'NG', 'RU', 'CN', 'BR'][i % 5],
}))

export const mockDashboardStats = {
  totalRevenue: 8_450_230,
  totalPayments: 42_580,
  pendingSettlements: 1_240_500,
  fraudAlerts: 23,
  failedPayments: 312,
  successRate: 97.3,
  revenueGrowth: 12.5,
  paymentGrowth: 8.2,
}

export const mockPaymentVolumeData = {
  labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  datasets: [{
    label: 'Payment Volume',
    data: [4200, 5100, 4800, 6200, 5800, 3200, 2800],
    borderColor: '#7c3aed',
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    fill: true,
    tension: 0.4,
    pointRadius: 4,
    pointHoverRadius: 6,
    pointBackgroundColor: '#7c3aed',
    pointBorderColor: '#ffffff',
    pointBorderWidth: 2,
  }],
}

export const mockRevenueGrowthData = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  datasets: [{
    label: 'Revenue',
    data: [420000, 510000, 480000, 620000, 580000, 720000, 690000, 810000, 760000, 890000, 940000, 1020000],
    borderColor: '#7c3aed',
    backgroundColor: (context: { chart: { ctx: CanvasRenderingContext2D; chartArea: { top: number; bottom: number } } }) => {
      const ctx = context.chart.ctx
      const area = context.chart.chartArea
      if (!area) return 'rgba(124, 58, 237, 0.1)'
      const gradient = ctx.createLinearGradient(0, area.top, 0, area.bottom)
      gradient.addColorStop(0, 'rgba(124, 58, 237, 0.3)')
      gradient.addColorStop(1, 'rgba(124, 58, 237, 0.0)')
      return gradient
    },
    fill: true,
    tension: 0.4,
    pointRadius: 0,
    pointHoverRadius: 6,
    pointHoverBackgroundColor: '#7c3aed',
    pointHoverBorderColor: '#ffffff',
    pointHoverBorderWidth: 2,
  }],
}

export const mockSuccessFailureData = {
  labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  datasets: [
    {
      label: 'Successful',
      data: [4100, 4980, 4650, 6050, 5620, 3100, 2700],
      backgroundColor: '#10b981',
      borderRadius: 6,
      borderSkipped: false,
    },
    {
      label: 'Failed',
      data: [100, 120, 150, 150, 180, 100, 100],
      backgroundColor: '#ef4444',
      borderRadius: 6,
      borderSkipped: false,
    },
  ],
}

export const mockRecentTransactions = mockPayments.slice(0, 8)
