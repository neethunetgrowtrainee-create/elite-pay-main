import { z } from 'zod'

/**
 * Zod-Powered Validation Hub
 * Strong schema enforcement and type-safe contracts.
 */

export const EmailSchema = z.string()
  .email('Invalid email address format.')
  .max(254, 'Email is too long.')
  .trim()

export const PasswordSchema = z.string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password is too long.')
  .refine(val => /[a-z]/.test(val), 'Need at least one lowercase.')
  .refine(val => /[A-Z]/.test(val), 'Need at least one uppercase.')
  .refine(val => /[0-9]/.test(val), 'Need at least one number.')

export const NameSchema = (label = 'Name') => z.string()
  .trim()
  .min(1, `${label} is required.`)
  .min(2, `${label} must be at least 2 characters.`)
  .max(100, `${label} is too long.`)

export const AmountSchema = z.coerce.number()
  .min(0.01, 'Amount must be a positive number.')
  .max(10000000, 'Amount exceeds system limit.')

export const CurrencySchema = z.enum(['USD', 'EUR', 'GBP', 'USDT', 'TRX'])

export interface ValidationResult {
  isValid: boolean
  message?: string
}

export const validators = {
  email: (val: string): ValidationResult => {
    const res = EmailSchema.safeParse(val)
    return { isValid: res.success, message: res.success ? undefined : res.error.issues[0].message }
  },

  password: (val: string): ValidationResult => {
    const res = PasswordSchema.safeParse(val)
    return { isValid: res.success, message: res.success ? undefined : res.error.issues[0].message }
  },

  name: (val: string, label = 'Name'): ValidationResult => {
    const res = NameSchema(label).safeParse(val)
    return { isValid: res.success, message: res.success ? undefined : res.error.issues[0].message }
  },

  amount: (val: any): ValidationResult => {
    const res = AmountSchema.safeParse(val)
    return { isValid: res.success, message: res.success ? undefined : res.error.issues[0].message }
  },

  currency: (val: string): ValidationResult => {
    const res = CurrencySchema.safeParse(val)
    return { isValid: res.success, message: res.success ? undefined : res.error.issues[0].message }
  },
}

export const normalizeInput = {
  string: (val: any): string => z.string().catch('').parse(val).trim(),
  number: (val: any, fallback = 0): number => z.coerce.number().catch(fallback).parse(val),
  boolean: (val: any): boolean => z.coerce.boolean().catch(false).parse(val),
}
