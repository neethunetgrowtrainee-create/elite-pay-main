// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { InternalAxiosRequestConfig } from 'axios'
import { shouldAttemptRefresh } from './api'

const buildConfig = (
  url: string,
  authorization?: string,
): InternalAxiosRequestConfig =>
  ({
    url,
    headers: authorization ? { Authorization: authorization } : {},
  }) as InternalAxiosRequestConfig

describe('shouldAttemptRefresh', () => {
  it('allows JWT-backed admin requests to attempt refresh', () => {
    expect(shouldAttemptRefresh(buildConfig('/admin/platforms', 'Bearer jwt-token'))).toBe(true)
  })

  it('skips refresh for merchant API-key requests', () => {
    expect(shouldAttemptRefresh(buildConfig('/payment-links', 'Bearer epk_live_123'))).toBe(false)
  })

  it('skips refresh on auth endpoints', () => {
    expect(shouldAttemptRefresh(buildConfig('/auth/login'))).toBe(false)
    expect(shouldAttemptRefresh(buildConfig('/auth/refresh'))).toBe(false)
  })
})
