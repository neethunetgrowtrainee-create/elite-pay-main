export interface StoredProfileState {
  name: string
  company: string
  email: string
  phone: string
  password_last_updated_at?: string
  account_status?: 'active' | 'deactivated'
}

export interface StoredAccountSettings {
  businessName: string
  email: string
  autoPayoutEnabled: boolean
  payoutThreshold: string
  payoutMethod: 'crypto' | 'otc'
  walletAddress: string
  payoutSchedule: 'instant' | 'daily'
}

export interface StoredSession {
  id: string
  device: string
  location: string
  status: string
  lastActive: string
  current: boolean
}

export interface StoredNotification {
  id: string
  type: 'PAYMENT' | 'FRAUD' | 'SYSTEM' | 'WITHDRAWAL' | 'OTC'
  title: string
  message: string
  createdAt: string
  unread: boolean
}

export interface StoredPaymentLink {
  link_id: string
  slug: string
  title: string
  amount: number
  currency: string
  reusable: boolean
  permanent: boolean
  allow_custom_amount: boolean
  status: string
  usage_count: number
  public_url: string
  created_at: string
}

export interface StoredWebhook {
  id: string
  url: string
  status: 'active' | 'inactive'
  events: string[]
}

/**
 * Local Storage Hardening Layer
 * Ensures cryptographically secure generation and safe reads.
 */

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    // Basic structural check: if fallback is array, parsed must be array
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback
    if (typeof fallback === 'object' && fallback !== null && typeof parsed !== 'object') return fallback
    return (parsed as T) || fallback
  } catch (error) {
    console.error(`[LocalState] Corruption detected in ${key}`, error)
    return fallback
  }
}

const writeJson = <T,>(key: string, value: T) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.error(`[LocalState] Write failure for ${key}`, error)
  }
}

const makeId = (prefix: string) => {
  const array = new Uint32Array(1)
  window.crypto.getRandomValues(array)
  return `${prefix}_${array[0].toString(36)}${Date.now().toString(36)}`
}

export const slugify = (value: string) => {
  if (typeof value !== 'string') return makeId('link').toLowerCase()
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || makeId('link').toLowerCase()
}

export const readStoredProfileState = (): StoredProfileState => {
  const authUser = readJson<Record<string, any> | null>('elite_pay_user', null)
  const profile = readJson<Partial<StoredProfileState>>('elite_pay_user_profile', {})

  return {
    name: profile.name || authUser?.full_name || authUser?.name || '—',
    company: profile.company || authUser?.platform_name || '—',
    email: profile.email || authUser?.email || '—',
    phone: profile.phone || '—',
    password_last_updated_at: profile.password_last_updated_at || undefined,
    account_status: profile.account_status || 'active',
  }
}

export const writeStoredProfileState = (next: Partial<StoredProfileState>) => {
  const current = readStoredProfileState()
  const merged = { ...current, ...next }
  writeJson('elite_pay_user_profile', merged)

  const authUser = readJson<Record<string, any> | null>('elite_pay_user', null)
  if (authUser) {
    writeJson('elite_pay_user', {
      ...authUser,
      email: merged.email,
      full_name: merged.name,
    })
  }

  return merged
}

export const readStoredAccountSettings = (): StoredAccountSettings => {
  const profile = readStoredProfileState()
  return readJson<StoredAccountSettings>('elite_pay_account_settings', {
    businessName: profile.company || '',
    email: profile.email || '',
    autoPayoutEnabled: false,
    payoutThreshold: '0',
    payoutMethod: 'crypto',
    walletAddress: '',
    payoutSchedule: 'daily',
  })
}

export const writeStoredAccountSettings = (next: StoredAccountSettings) => {
  writeJson('elite_pay_account_settings', next)
  writeStoredProfileState({ company: next.businessName, email: next.email })
  return next
}

export const readStoredSessions = (): StoredSession[] =>
  readJson<StoredSession[]>('elite_pay_sessions', [
    {
      id: 'sess_current',
      device: 'Current Browser Session',
      location: 'Unknown',
      status: 'Current Session',
      lastActive: 'Now',
      current: true,
    },
  ])

export const signOutOtherStoredSessions = () => {
  const currentOnly = readStoredSessions().filter((session) => session.current)
  writeJson('elite_pay_sessions', currentOnly)
  return currentOnly
}

export const readStoredNotifications = (): StoredNotification[] =>
  readJson<StoredNotification[]>('elite_pay_notifications', [])

export const writeStoredNotifications = (notifications: StoredNotification[]) => {
  writeJson('elite_pay_notifications', notifications)
  return notifications
}

export const readStoredPaymentLinks = (): StoredPaymentLink[] =>
  readJson<StoredPaymentLink[]>('elite_pay_payment_links', [])

export const replaceStoredPaymentLinks = (links: StoredPaymentLink[]) => {
  writeJson('elite_pay_payment_links', links)
  return links
}

export const upsertStoredPaymentLink = (link: StoredPaymentLink) => {
  const current = readStoredPaymentLinks()
  const next = [link, ...current.filter((item) => item.link_id !== link.link_id)]
  writeJson('elite_pay_payment_links', next)
  return next
}

export const buildLocalPaymentLink = (input: {
  title: string
  amount: number
  currency: string
  reusable: boolean
  permanent: boolean
  allow_custom_amount: boolean
}): StoredPaymentLink => {
  const slug = `${slugify(input.title)}-${Math.random().toString(36).slice(2, 6)}`
  return {
    link_id: makeId('plink'),
    slug,
    title: input.title,
    amount: input.amount,
    currency: input.currency,
    reusable: input.reusable,
    permanent: input.permanent,
    allow_custom_amount: input.allow_custom_amount,
    status: 'active',
    usage_count: 0,
    public_url: `${window.location.origin}/pay-link/${slug}`,
    created_at: new Date().toISOString(),
  }
}

export const readStoredWebhooks = (): StoredWebhook[] =>
  readJson<StoredWebhook[]>('elite_pay_webhooks', [])

export const writeStoredWebhooks = (webhooks: StoredWebhook[]) => {
  writeJson('elite_pay_webhooks', webhooks)
  return webhooks
}

/**
 * Secure Key Generation (Hardened Pass)
 * Uses window.crypto for cryptographically strong random values.
 */
export const rotateStoredApiCredentials = () => {
  const array = new Uint8Array(32)
  window.crypto.getRandomValues(array)
  
  const apiKey = `epk_live_${Array.from(array.slice(0, 16)).map(b => b.toString(16).padStart(2,'0')).join('')}`
  const secret = `eps_live_${Array.from(array.slice(16, 32)).map(b => b.toString(16).padStart(2,'0')).join('')}`
  
  localStorage.setItem('elite_pay_api_key', apiKey)
  localStorage.setItem('elite_pay_platform_secret', secret)
  
  return { apiKey, secret }
}
