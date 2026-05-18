import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { z } from 'zod'

/**
 * Zod Models for API Hardening
 */
export const UserSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  full_name: z.string().optional(),
  username: z.string().optional(),
  email: z.string().email().optional(),
  role: z.string().optional(),
  avatar_url: z.string().optional(),
  platform_name: z.string().optional(),
  platform_id: z.string().optional(),
})

export const PlatformSchema = z.object({
  platform_id: z.string(),
  name: z.string(),
  api_key: z.string().optional(),
  secret_key_raw: z.string().optional(),
  status: z.string().optional(),
})

export const TransactionSchema = z.object({
  payment_id: z.string(),
  amount: z.coerce.number(),
  currency: z.string(),
  status: z.string(),
  created_at: z.string(),
})

export type User = z.infer<typeof UserSchema>
export type Platform = z.infer<typeof PlatformSchema>
export type Transaction = z.infer<typeof TransactionSchema>

export interface EliteApiError {
  message: string
  status: number
  code?: string
  errors?: Record<string, string[]>
  timestamp: string
}

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean
}

const AUTH_STORAGE_KEYS = {
  TOKEN: 'elite_pay_token',
  REFRESH_TOKEN: 'elite_pay_refresh_token',
  DEVICE_ID: 'elite_pay_device_id',
  USER: 'elite_pay_user',
  PLATFORM_ID: 'elite_pay_platform_id',
  API_KEY: 'elite_pay_api_key',
  SECRET: 'elite_pay_platform_secret',
} as const

const toHex = (buffer: ArrayBuffer): string =>
  Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

const buildPayloadString = (data: unknown): string => {
  if (!data) return ''
  if (typeof data === 'string') return data
  try {
    return JSON.stringify(data)
  } catch {
    return ''
  }
}

const buildSignature = async (secret: string, payload: string): Promise<string> => {
  try {
    const key = await window.crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    )
    const signature = await window.crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
    return toHex(signature)
  } catch (error) {
    console.error('[API Security] Signature generation failed', error)
    return ''
  }
}

const getBaseURL = (): string => {
  const envUrl = import.meta.env.VITE_API_URL
  if (envUrl) return envUrl
  
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:3000/v1'
    }
  }
  return 'https://backend.fanzonchain.com/v1'
}

const getPublicBaseURL = (): string => {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:3000/v1'
    }
    return `${window.location.origin}/public-api`
  }
  const envUrl = import.meta.env.VITE_API_URL
  if (envUrl) return envUrl
  return 'https://backend.fanzonchain.com/v1'
}

const sanitizeApiMessage = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined
  const sanitized = value.replace(/[\r\n]+/g, ' ').trim()
  if (!sanitized) return undefined
  if (sanitized.length > 220) return undefined
  if (/<\/?[a-z][\s\S]*>/i.test(sanitized)) return undefined
  return sanitized
}

const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 20000, // Slightly more robust timeout
  headers: {
    'Content-Type': 'application/json',
  },
})

const refreshClient = axios.create({
  baseURL: getBaseURL(),
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
})

const publicApi = axios.create({
  baseURL: getPublicBaseURL(),
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const authSessionStorage = {
  keys: AUTH_STORAGE_KEYS,
  getAccessToken: () => localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN),
  getRefreshToken: () => localStorage.getItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN),
  getDeviceId: () => localStorage.getItem(AUTH_STORAGE_KEYS.DEVICE_ID),
  setSession: (data: {
    access_token?: string
    refresh_token?: string
    device_id?: string
    user?: unknown
    platform?: {
      platform_id?: string
      api_key?: string
      secret_key_raw?: string
    }
  }) => {
    if (data.access_token) localStorage.setItem(AUTH_STORAGE_KEYS.TOKEN, data.access_token)
    if (data.refresh_token) localStorage.setItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN, data.refresh_token)
    if (data.device_id) localStorage.setItem(AUTH_STORAGE_KEYS.DEVICE_ID, data.device_id)
    if (data.user) localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(data.user))
    if (data.platform?.platform_id) localStorage.setItem(AUTH_STORAGE_KEYS.PLATFORM_ID, data.platform.platform_id)
    if (data.platform?.api_key) localStorage.setItem(AUTH_STORAGE_KEYS.API_KEY, data.platform.api_key)
    if (data.platform?.secret_key_raw) localStorage.setItem(AUTH_STORAGE_KEYS.SECRET, data.platform.secret_key_raw)
  },
  updateAccessSession: (data: { access_token?: string; refresh_token?: string }) => {
    if (data.access_token) localStorage.setItem(AUTH_STORAGE_KEYS.TOKEN, data.access_token)
    if (data.refresh_token) localStorage.setItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN, data.refresh_token)
  },
  clearSession: () => {
    Object.values(AUTH_STORAGE_KEYS).forEach((key) => localStorage.removeItem(key))
  },
}

export const shouldAttemptRefresh = (config?: InternalAxiosRequestConfig): config is RetriableRequestConfig => {
  if (!config) return false
  const url = config.url || ''
  if (config.headers?.Authorization && String(config.headers.Authorization).includes('epk_')) {
    return false
  }
  if (
    url.includes('/auth/login') ||
    url.includes('/auth/refresh') ||
    url.includes('/auth/signup') ||
    url.includes('/auth/super-admin-signup')
  ) {
    return false
  }
  return true
}

const redirectToLogin = () => {
  if (typeof window === 'undefined') return
  if (window.location.pathname !== '/login') {
    window.location.assign('/login')
  }
}

let refreshPromise: Promise<string | null> | null = null

const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = authSessionStorage.getRefreshToken()
  const deviceId = authSessionStorage.getDeviceId()

  if (!refreshToken || !deviceId) {
    return null
  }

  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post('/auth/refresh', {
        refresh_token: refreshToken,
        device_id: deviceId,
      })
      .then((response) => {
        const nextAccessToken = response.data?.access_token
        const nextRefreshToken = response.data?.refresh_token

        if (!nextAccessToken) {
          throw new Error('Refresh endpoint returned no access token')
        }

        authSessionStorage.updateAccessSession({
          access_token: nextAccessToken,
          refresh_token: nextRefreshToken,
        })

        return nextAccessToken as string
      })
      .catch(() => {
        authSessionStorage.clearSession()
        redirectToLogin()
        return null
      })
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

// Request Interceptor: Hardens authentication and signing
api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = authSessionStorage.getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  const apiKey = localStorage.getItem(AUTH_STORAGE_KEYS.API_KEY)
  const platformSecret = localStorage.getItem(AUTH_STORAGE_KEYS.SECRET)

  if (!token && apiKey) {
    config.headers.Authorization = `Bearer ${apiKey}`
  }

  if (apiKey && platformSecret) {
    const timestamp = Math.floor(Date.now() / 1000).toString()
    const rawBody = buildPayloadString(config.data)
    const signature = await buildSignature(platformSecret, `${timestamp}.${rawBody}`)

    if (signature) {
      config.headers['X-REQUEST-TIMESTAMP'] = timestamp
      config.headers['X-ELITE-SIGNATURE'] = signature
    }
  }

  return config
})

// Response Interceptor: Hardens error shapes and prevents leakage
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<any>) => {
    const requestConfig = error.config

    if (
      error.response?.status === 401 &&
      shouldAttemptRefresh(requestConfig) &&
      !requestConfig._retry &&
      authSessionStorage.getAccessToken()
    ) {
      requestConfig._retry = true
      const refreshedToken = await refreshAccessToken()
      if (refreshedToken) {
        requestConfig.headers.Authorization = `Bearer ${refreshedToken}`
        return api(requestConfig)
      }

      authSessionStorage.clearSession()
      redirectToLogin()
    }

    const message =
      sanitizeApiMessage(error.response?.data?.error?.message) ||
      sanitizeApiMessage(error.response?.data?.message) ||
      sanitizeApiMessage(error.message) ||
      'An unexpected connection error occurred.'
    const apiError: EliteApiError = {
      message,
      status: error.response?.status || 500,
      code: error.response?.data?.error?.code || error.response?.data?.code,
      errors: error.response?.data?.errors,
      timestamp: new Date().toISOString(),
    }

    // Specialized logs for production security monitoring
    if (apiError.status === 401 || apiError.status === 403) {
      console.warn(`[API Security] Unauthorized access attempt: ${error.config?.url}`)
    }

    return Promise.reject(apiError)
  }
)

/** 
 * Modular Type-Safe API Contracts
 */

export const authApi = {
  login: (data: { username: string; password: string }) => api.post('/auth/login', data),
  signup: (data: { email: string; password: string; platform_name: string; full_name?: string }) =>
    api.post('/auth/signup', data),
  superAdminSignup: (
    data: { email: string; password: string; platform_name: string; full_name?: string },
    inviteToken?: string,
  ) =>
    api.post(
      `/auth/super-admin-signup${inviteToken ? `?invite_token=${encodeURIComponent(inviteToken)}` : ''}`,
      data,
    ),
  refresh: (data: { refresh_token: string; device_id: string }) => api.post('/auth/refresh', data),
  logout: (data: { device_id: string }) => api.post('/auth/logout', data),
}

export interface TransactionFilter {
  page?: number
  limit?: number
  status?: string
  platform_id?: string
  product_id?: string
  credential_mode?: 'live' | 'sandbox'
  from_date?: string
  to_date?: string
  search?: string
}

export const paymentsApi = {
  getAll: (params?: TransactionFilter) => api.get('/admin/transactions', { params }),
  getById: (id: string) => api.get(`/payments/${id}`),
  confirm: (id: string) => api.post(`/payments/${id}/confirm`),
  syncTransaction: (id: string) => api.post(`/admin/payments/${id}/sync`),
}

export interface PaymentLinkData {
  amount: number
  currency: string
  title?: string
  reusable?: boolean
  permanent?: boolean
  allow_custom_amount?: boolean
  expires_at?: string
  product_id?: string
}

export const paymentLinksApi = {
  create: (data: PaymentLinkData) => api.post('/payment-links', data),
  getAll: (params?: { page?: number; limit?: number }) => api.get('/payment-links', { params }),
  getPublic: (slug: string) => publicApi.get(`/payment-links/${slug}`),
  checkout: (slug: string, data: { amount?: number; email?: string; provider?: 'safepay' | 'authorizenet' | 'payfunnels' | string }) =>
    publicApi.post(`/payment-links/${slug}/checkout`, data),
  getPublicStatus: (paymentId: string) => publicApi.get(`/payment-links/payment-status/${paymentId}`),
  syncPublicStatus: (paymentId: string) => publicApi.post(`/payment-links/payment-sync/${paymentId}`),
  confirmPublicCheckout: (paymentId: string, body?: { email?: string }) =>
    publicApi.post(`/payment-links/confirm-checkout/${paymentId}`, body ?? {}),
  getMyPermanentLink: () => api.get('/payment-links/me/permanent-link'),
}

export const withdrawalLinksApi = {
  create: (data: any) => api.post('/withdrawal-links', data),
  getMe: () => api.get('/withdrawal-links/me'),
  getPublic: (slug: string) => api.get(`/withdrawal-links/public/${slug}`),
  submit: (slug: string, data: any) => api.post(`/withdrawal-links/public/${slug}/submit`, data),
}

export const balanceApi = {
  getMe: () => api.get('/balance/me'),
  sync: () => api.post('/balance/sync'),
}

export const ledgerApi = {
  getAll: (params?: Record<string, string | number>) => api.get('/ledger/entries', { params }),
}

export interface CreateWithdrawalRequest {
  creator_id?: string
  amount?: number
  amount_cents?: number
  currency: string
  method: string
  wallet_address?: string
}

export const withdrawalsApi = {
  getAll: (params?: Record<string, string | number>) => api.get('/withdrawals', { params }),
  getMine: (params?: Record<string, string | number>) => api.get('/me/withdrawals', { params }),
  getById: (id: string) => api.get(`/withdrawals/${id}`),
  create: (data: CreateWithdrawalRequest) => api.post('/withdrawals', data),
  createMine: (data: Omit<CreateWithdrawalRequest, 'creator_id'>) => api.post('/me/withdrawals', data),
  confirmReceipt: (id: string, note?: string) => api.patch(`/me/withdrawals/${id}/confirm-receipt`, { note }),
}

export const platformsApi = {
  getAll: (params?: Record<string, string | number | boolean | undefined>) => api.get('/platforms', { params }),
  getById: (id: string) => api.get(`/platforms/${id}`),
  getProviderCandidates: (id: string) => api.get(`/platforms/${id}/provider-candidates`),
  getAnalytics: () => api.get('/platforms/analytics'),
  update: (id: string, data: Partial<PaymentLinkData>) => api.put(`/platforms/${id}`, data),
  rotateKeys: (id: string, mode?: 'live' | 'sandbox') =>
    api.post(`/platforms/${id}/keys/rotate${mode ? `?mode=${mode}` : ''}`),
  updateWebhook: (id: string, url: string) => api.patch(`/platforms/${id}/webhook`, { url }),
  updatePaymentPolicies: (id: string, data: Record<string, unknown>) =>
    api.patch(`/platforms/${id}/payment-policies`, data),
}

export const providerApi = {
  list: (params?: Record<string, string | number | boolean | undefined>) => api.get('/admin/providers', { params }),
  getGateway: (slug: string) => api.get(`/admin/gateways/${slug}`),
  updateGateway: (slug: string, data: Record<string, unknown>) => api.patch(`/admin/gateways/${slug}`, data),
}

export const organizationApi = {
  list: (params?: Record<string, string | number | boolean | undefined>) =>
    api.get('/admin/organizations', { params }),
  listProducts: (organizationId: string) =>
    api.get(`/admin/organizations/${organizationId}/products`),
  createProduct: (organizationId: string, data: Record<string, unknown>) =>
    api.post(`/admin/organizations/${organizationId}/products`, data),
  updateProduct: (organizationId: string, productId: string, data: Record<string, unknown>) =>
    api.patch(`/admin/organizations/${organizationId}/products/${productId}`, data),
  createProductCredential: (organizationId: string, productId: string, data: Record<string, unknown>) =>
    api.post(`/admin/organizations/${organizationId}/products/${productId}/credentials`, data),
  rotateProductCredential: (organizationId: string, productId: string, credentialId: string) =>
    api.post(`/admin/organizations/${organizationId}/products/${productId}/credentials/${credentialId}/rotate`),
  updateProductFees: (organizationId: string, productId: string, data: Record<string, unknown>) =>
    api.patch(`/admin/organizations/${organizationId}/products/${productId}/fees`, data),
  assignProvider: (organizationId: string, data: Record<string, unknown>) =>
    api.post(`/admin/organizations/${organizationId}/providers`, data),
  listProviders: (organizationId: string, params?: Record<string, string | number | boolean | undefined>) =>
    api.get(`/admin/organizations/${organizationId}/providers`, { params }),
  updateProviderMapping: (organizationId: string, mappingId: string, data: Record<string, unknown>) =>
    api.patch(`/admin/organizations/${organizationId}/providers/${mappingId}`, data),
}

export const feeApi = {
  list: (params?: Record<string, string | number | boolean | undefined>) => api.get('/admin/fees', { params }),
  create: (data: Record<string, unknown>) => api.post('/admin/fees', data),
  update: (id: string, data: Record<string, unknown>) => api.patch(`/admin/fees/${id}`, data),
  listRequests: (params?: Record<string, string | number | boolean | undefined>) =>
    api.get('/admin/fees/requests', { params }),
  createRequest: (data: Record<string, unknown>) => api.post('/admin/fees/requests', data),
  reviewRequest: (id: string, data: Record<string, unknown>) =>
    api.patch(`/admin/fees/requests/${id}/review`, data),
}

export const userApi = {
  getMe: () => api.get('/users/me'),
  updateProfile: (data: { full_name?: string; email?: string; phone?: string }) =>
    api.patch('/users/me/profile', data),
  getSettings: () => api.get('/users/me/settings'),
  updateSettings: (data: Record<string, any>) => api.patch('/users/me/settings', data),
  create: (data: { full_name: string; email: string; password?: string; role: string; platform_id?: string }) =>
    api.post('/users', data),
  getAll: () => api.get('/users'),
}

export const notificationsApi = {
  getAll: () => api.get('/notifications'),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
  getWebhooks: () => api.get('/notifications/webhooks'),
  createWebhook: (data: { url: string; event_types?: string[]; secret?: string }) =>
    api.post('/notifications/webhooks', data),
  deleteWebhook: (id: string) => api.delete(`/notifications/webhooks/${id}`),
  testWebhook: (url: string) => api.post('/notifications/webhooks/test', { url }),
}

export const disputesApi = {
  getAll: (params?: { platformId?: string }) => api.get('/disputes', { params }),
  getById: (id: string) => api.get(`/disputes/${id}`),
  create: (data: { paymentId: string; reason: string; userId: string; platformId: string }) => api.post('/disputes', data),
  addEvidence: (id: string, urls: string[]) => api.patch(`/disputes/${id}/evidence`, { urls }),
  resolve: (id: string, resolution: 'RESOLVED' | 'REJECTED', note?: string) => api.patch(`/disputes/${id}/resolve`, { resolution, note }),
  review: (id: string, note: string) => api.patch(`/disputes/${id}/review`, { note }),
  listTickets: (platformId?: string) => api.get('/disputes/tickets/list', { params: { platformId } }),
  createTicket: (data: {
    platform_id: string
    subject: string
    message?: string
    payment_id?: string
    withdrawal_id?: string
    settlement_id?: string
    priority?: string
    attachments?: string[]
  }) => api.post('/disputes/tickets', data),
  addTicketMessage: (id: string, data: { content: string; attachments?: string[] }) =>
    api.post(`/disputes/tickets/${id}/messages`, data),
  uploadFile: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/storage/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

export const locationsApi = {
  getAll: (platformId: string) => api.get('/locations', { params: { platformId } }),
  getById: (id: string) => api.get(`/locations/${id}`),
  create: (platformId: string, clientId: string, data: Record<string, unknown>) =>
    api.post(`/locations?platformId=${platformId}&clientId=${clientId}`, data),
  update: (id: string, data: Record<string, unknown>) => api.patch(`/locations/${id}`, data),
  delete: (id: string) => api.delete(`/locations/${id}`),
  getConsolidated: (clientId: string) => api.get(`/locations/consolidated/${clientId}`),
}

// Backward compatibility for existing dashboard logic
export const analyticsApi = {
  getAnalytics: (params?: { location_id?: string }) => api.get('/admin/analytics', { params }),
}

export const refundsApi = {
  create: (paymentId: string, data: { amount_cents: number; reason: string }) =>
    api.post(`/payments/${paymentId}/refund`, data),
  adminRefund: (paymentId: string, data: { amount_cents: number; reason: string }) =>
    api.post(`/admin/payments/${paymentId}/refund`, data),
}

export const adminApi = {
  listWithdrawals: (params?: { status?: string; credential_mode?: 'live' | 'sandbox' }) =>
    api.get('/admin/withdrawals/pending', { params }),
  approveWithdrawal: (id: string) => api.post(`/admin/withdrawals/${id}/approve`),
  rejectWithdrawal: (id: string, reason: string) => api.post(`/admin/withdrawals/${id}/reject`, { reason }),
  completeWithdrawal: (
    id: string,
    details: {
      transactionHash: string
      notes?: string
      referenceUrl?: string
      attachmentUrls?: string[]
    },
  ) => api.post(`/admin/withdrawals/${id}/complete`, details),
  getAnalytics: (params?: { from?: string; to?: string; platform_id?: string; [key: string]: any }) => api.get('/admin/analytics', { params }),
  listTransactions: (params?: TransactionFilter) => api.get('/admin/transactions', { params }),
  listPendingUsers: () => api.get(`/admin/users/pending?t=${Date.now()}`),
  approveUser: (id: string) => api.post(`/admin/users/${id}/approve`),
  rejectUser: (id: string) => api.post(`/admin/users/${id}/reject`),
  listPlatforms: (params?: Record<string, string | number | boolean | undefined>) => api.get('/admin/platforms', { params }),
  listAllOtc: () => api.get('/otc/all'),
  assignAgentToOtc: (id: string, agentId: string, meet_point?: string) =>
    api.patch(`/otc/${id}/assign-agent`, { agentId, meet_point }),
  syncTransaction: (id: string) => api.post(`/admin/payments/${id}/sync`),
  updateTestPaymentState: (
    id: string,
    data: {
      status?: 'created' | 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'reversed'
      provider_settlement_status?: 'PENDING' | 'UNDER_PROCESSING' | 'SETTLED' | 'DELAYED' | 'FAILED'
      creator_settlement_status?: 'awaiting_settlement' | 'pre_settled' | 'settled' | 'debt'
      received_amount_cents?: number
      note?: string
      mark_provider_settled?: boolean
      mark_creator_withdrawable?: boolean
      release_reserve?: boolean
    },
  ) => api.post(`/admin/payments/${id}/test-state`, data),
  listSettlements: (params?: Record<string, any>) => api.get('/admin/settlements', { params }),
  markProviderSettlementReceived: (
    id: string,
    data: { amount_cents?: number; reference?: string; note?: string; proof_urls?: string[]; actual_settlement_date?: string },
  ) => api.post(`/admin/payments/${id}/provider-settlement/mark-received`, data),
  markProviderSettlementDelayed: (
    id: string,
    data: { reason?: string; note?: string; next_review_at?: string },
  ) => api.post(`/admin/payments/${id}/provider-settlement/mark-delayed`, data),
  releaseMerchantSettlement: (
    id: string,
    data: { amount_cents?: number; note?: string; proof_urls?: string[]; release_reserve?: boolean },
  ) => api.post(`/admin/payments/${id}/merchant-settlement/release`, data),
  listTickets: () => api.get('/admin/tickets'),
  addTicketMessage: (id: string, data: { content: string; attachments?: string[]; status?: string }) =>
    api.post(`/admin/tickets/${id}/messages`, data),
  getPlatformPermanentPaymentLink: (platformId: string) => 
    api.get(`/admin/platforms/${platformId}/permanent-link`),
  createPaymentLink: (data: any) => 
    api.post('/admin/payment-links', data),
  getPlatformKeys: (id: string) => api.get(`/admin/platforms/${id}/keys`),
  /** Rotates platform primary API + signing keys (invalidates old credentials). */
  rotatePlatformKeys: (id: string, mode?: 'live' | 'sandbox') =>
    api.post(`/admin/platforms/${id}/keys/rotate${mode ? `?mode=${mode}` : ''}`),
  cancelOtcWithdrawal: (id: string) => api.post(`/admin/withdrawals/${id}/cancel-otc`),
  listRiskyUsers: () => api.get('/admin/risk/entries'),
  listFraudLogs: () => api.get('/admin/risk/logs'),

  // Fee Management
  listFees: (params?: Record<string, string | number | boolean | undefined>) => api.get('/admin/fees', { params }),
  createFee: (data: any) => api.post('/admin/fees', data),

  // Provider Management
  listProviders: (params?: Record<string, string | number | boolean | undefined>) => api.get('/admin/providers', { params }),
  createProvider: (data: any) => api.post('/admin/providers', data),
  updateProvider: (id: string, data: any) => api.patch(`/admin/providers/${id}`, data),

  // Provider Mappings
  listMappings: (platformId: string) => api.get(`/admin/provider-management/mappings/${platformId}`),
  createMapping: (data: any) => api.post('/admin/provider-management/mappings', data),
  toggleMapping: (platformId: string, providerSlug: string, is_active: boolean) =>
    api.patch(`/admin/provider-management/mappings/${platformId}/${providerSlug}`, { is_active }),
}

export const exportApi = {
  transactions: (params?: Record<string, any>) => 
    api.get('/admin/transactions/export', { params, responseType: 'blob' }),
  ledger: (params?: Record<string, any>) =>
    api.get('/admin/ledger/export', { params, responseType: 'blob' }),
}

export const otcApi = {
  pendingConfirmation: () => api.get('/me/otc/pending-confirmation'),
  myTasks: () => api.get('/otc/my-tasks'),
  getById: (id: string) => api.get(`/otc/${id}`),
  getDetail: (id: string) => api.get(`/otc/${id}/detail`),
  getPublicPreview: (withdrawalId: string, token: string) =>
    api.get(`/otc/public/confirmation/${withdrawalId}`, { params: { token } }),
  updateStatus: (id: string, status: string) => api.patch(`/otc/${id}/update-status`, { status }),
  uploadProof: (id: string, proofUrl: string) => api.patch(`/otc/${id}/upload-proof`, { proofUrl }),
  confirm: (id: string) => api.patch(`/otc/${id}/confirm`),
  confirmPublic: (id: string, token: string) => api.patch(`/otc/${id}/confirm-public`, { token }),
}

export const fraudApi = {
  getAll: () => api.get('/admin/fraud/events'),
  getAnalytics: () => api.get('/admin/fraud/analytics'),
  getEvents: (params?: Record<string, any>) => api.get('/admin/fraud/events', { params }),
}

export const storageApi = {
  uploadFile: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/storage/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

export default api
