import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { authApi, type EliteApiError } from '@/services/api'
import { validators, normalizeInput } from '@/lib/validation'

import { useAuth } from '@/contexts/AuthContext'

export function LoginPage() {
  const navigate = useNavigate()
  const { login: authLogin } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    // Boundary Validation
    const emailValid = validators.email(email)
    if (!emailValid.isValid) return setError(emailValid.message!)
    
    if (!password) return setError('Password is required.')

    setIsLoading(true)

    try {
      const { data } = await authApi.login({
        username: normalizeInput.string(email),
        password,
      })

      // Centralized session update via Context
      authLogin(data)

      // Role-based redirection
      if (data.user?.role === 'super_admin') {
        navigate('/admin')
      } else {
        navigate('/dashboard')
      }
    } catch (err: unknown) {
      const apiErr = err as EliteApiError
      setError(apiErr.message || 'Unable to sign in. Please check your credentials.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight mb-2">Welcome back</h2>
      <p className="text-sm text-surface-500 dark:text-surface-400 mb-6">
        Log in to your Elite Pay dashboard
      </p>

      <form onSubmit={handleLogin} className="space-y-4">
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300 animate-in fade-in slide-in-from-top-1">
            {error}
          </div>
        ) : null}

        <div>
          <label className="block text-xs font-medium text-surface-500 mb-1.5">Email address</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail className="h-4 w-4 text-surface-400" />
            </div>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="block w-full pl-10 pr-3 py-2 border border-surface-200 dark:border-white/10 rounded-lg bg-surface-50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 sm:text-sm text-surface-900 dark:text-white transition-colors"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-surface-500">Password</label>
            <Link to="/forgot-password" className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:text-brand-500">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-4 w-4 text-surface-400" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="block w-full pl-10 pr-10 py-2 border border-surface-200 dark:border-white/10 rounded-lg bg-surface-50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 sm:text-sm text-surface-900 dark:text-white transition-colors"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-surface-400 hover:text-surface-600 dark:hover:text-surface-200 transition-colors"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex justify-center items-center py-2.5 px-4 rounded-lg shadow-lg shadow-brand-500/25 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 transition-all active:scale-[0.98] group"
        >
          {isLoading ? (
            <span className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              Sign in <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-surface-600 dark:text-surface-400">
        Don't have an account?{' '}
        <Link to="/signup" className="font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-500">
          Sign up
        </Link>
      </p>
    </div>
  )
}
