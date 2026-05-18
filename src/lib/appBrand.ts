export type AppBrand = 'nestapay' | 'elitepayx'

export function currentAppBrand(): AppBrand {
  const explicit = String(
    import.meta.env.VITE_APP_BRAND ||
      import.meta.env.VITE_BRAND ||
      '',
  ).toLowerCase()
  if (explicit === 'nestapay' || explicit === 'elitepayx') return explicit

  const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : ''
  const apiUrl = String(import.meta.env.VITE_API_URL || '').toLowerCase()
  if (host.includes('nestapay') || apiUrl.includes('nestapay')) return 'nestapay'
  return 'elitepayx'
}

export function isNestaPayBrand() {
  return currentAppBrand() === 'nestapay'
}

export function brandDisplayName() {
  return isNestaPayBrand() ? 'NestaPay' : 'ElitePayX'
}
