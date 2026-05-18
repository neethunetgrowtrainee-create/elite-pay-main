import axios, { AxiosError } from 'axios'

export type ApiErrorCategory = 'validation' | 'auth' | 'provider' | 'network' | 'unknown'

export interface ApiErrorDescriptor {
  message: string
  category: ApiErrorCategory
  retryable: boolean
}

const MAX_MESSAGE_LENGTH = 200

const trimMessage = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined
  const sanitized = value.replace(/[\r\n]+/g, ' ').trim()
  if (!sanitized) return undefined
  if (/<\/?[a-z][\s\S]*>/i.test(sanitized)) return undefined
  return sanitized.slice(0, MAX_MESSAGE_LENGTH)
}

const pickMessage = (data: any): string | undefined =>
  trimMessage(data?.error?.message) ||
  trimMessage(data?.message) ||
  trimMessage(data?.error) ||
  trimMessage(data?.detail)

export function normalizeApiError(error: unknown): ApiErrorDescriptor {
  const fallback: ApiErrorDescriptor = {
    message: 'We could not reach the server. Please try again in a moment.',
    category: 'network',
    retryable: true,
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError
    const response = axiosError.response
    const status = response?.status
    const payloadMessage = pickMessage(response?.data)

    if (status === 401 || status === 403) {
      return {
        message: payloadMessage ?? 'Your session expired. Please sign in again.',
        category: 'auth',
        retryable: false,
      }
    }

    if (axiosError.code === 'ECONNABORTED' || /(timeout|network)/i.test(axiosError.message || '')) {
      return {
        message: 'The request timed out. Please try again in a moment.',
        category: 'network',
        retryable: true,
      }
    }

    if (
      axiosError.code === 'ERR_NETWORK' ||
      /ECONNREFUSED|ERR_CONNECTION_REFUSED/i.test(axiosError.message || '')
    ) {
      return {
        message: 'We could not connect to the server. Please verify the backend and try again.',
        category: 'network',
        retryable: true,
      }
    }

    if (status && status >= 500) {
      return {
        message: payloadMessage ?? 'The server is having trouble right now. Please try again shortly.',
        category: 'provider',
        retryable: true,
      }
    }

    if (status && status >= 400) {
      return {
        message: payloadMessage ?? 'We could not process your request. Please review the fields and try again.',
        category: 'validation',
        retryable: true,
      }
    }

    return {
      message: payloadMessage ?? fallback.message,
      category: 'network',
      retryable: true,
    }
  }

  if (error instanceof Error) {
    return {
      message: trimMessage(error.message) ?? fallback.message,
      category: 'unknown',
      retryable: true,
    }
  }

  return fallback
}
