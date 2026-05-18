/**
 * Checkout / payment-link titles: Elite Pay · {company} · {account name}
 */
export function elitePayCheckoutTitle(profile: { name?: string; company?: string } | null | undefined): string {
  const parts = ['Elite Pay']
  if (!profile) return parts.join(' · ')
  
  try {
    const company = (profile as any).company?.trim()
    const name = (profile as any).name?.trim()
    if (company) parts.push(company)
    if (name) parts.push(name)
  } catch (e) {
    console.error('[Branding] Error building title', e)
  }
  
  return parts.join(' · ')
}

/** Super-admin quick links: Elite Pay · {selected organization name} */
export function elitePayOrgQuickTitle(organizationName: string, suffix = 'Quick link'): string {
  const org = organizationName.trim() || 'Organization'
  return `Elite Pay · ${org} · ${suffix}`
}
