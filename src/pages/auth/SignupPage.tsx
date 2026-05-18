import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Mail, Lock, User, Building2, Eye, EyeOff } from 'lucide-react'
import { authApi, type EliteApiError } from '@/services/api'
import { validators, normalizeInput } from '@/lib/validation'

import { useAuth } from '@/contexts/AuthContext'

type SignupMode = 'public' | 'super_admin_private'

export function SignupPage({ signupMode = 'public' }: { signupMode?: SignupMode }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { login: authLogin } = useAuth()
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    password: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const inviteToken = searchParams.get('token') || undefined
  const isPrivateSignup = signupMode === 'super_admin_private'

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')
    
    // Boundary Hardening: Validation
    const nameValid = validators.name(formData.name)
    if (!nameValid.isValid) return setError(nameValid.message!)
    
    const companyValid = validators.name(formData.company, 'Company')
    if (!companyValid.isValid) return setError(companyValid.message!)
    
    const emailValid = validators.email(formData.email)
    if (!emailValid.isValid) return setError(emailValid.message!)
    
    const passwordValid = validators.password(formData.password)
    if (!passwordValid.isValid) return setError(passwordValid.message!)

    setIsLoading(true)

    try {
      const payload = {
        email: normalizeInput.string(formData.email),
        password: formData.password,
        platform_name: normalizeInput.string(formData.company || formData.name || 'Elite Pay Platform'),
        full_name: normalizeInput.string(formData.name),
      }
      const { data } = isPrivateSignup
        ? await authApi.superAdminSignup(payload, inviteToken)
        : await authApi.signup(payload)

      if (!isPrivateSignup) {
        // Preserve the existing public signup behavior exactly as it already works today.
        authLogin({
          ...data,
          user: data.user || { 
            full_name: normalizeInput.string(formData.name), 
            email: normalizeInput.string(formData.email),
            platform_name: normalizeInput.string(formData.company)
          }
        })
      }

      setSuccessMessage(
        isPrivateSignup
          ? 'Organization request submitted. This onboarding lane is waiting for super admin approval.'
          : 'Account created! Our team will audit your request. Dashboard access enabled.',
      )
      setTimeout(() => navigate(isPrivateSignup ? '/login' : '/dashboard'), 3000)
    } catch (err: unknown) {
      const apiErr = err as EliteApiError
      setError(apiErr.message || 'Unable to create your account right now.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight mb-2">Create an account</h2>
      <p className="text-sm text-surface-500 dark:text-surface-400 mb-6">
        {isPrivateSignup
          ? 'Private onboarding for super-admin-managed organizations. Requests here stay outside the normal admin queue.'
          : 'Start accepting payments globally. Accounts require manual admin approval.'}
      </p>

      <div className="mb-6 p-4 rounded-xl bg-brand-500/5 border border-brand-500/10 flex items-start gap-3">
         <Mail className="w-5 h-5 text-brand-500 shrink-0 mt-0.5" />
         <div>
            <p className="text-xs font-bold text-brand-400">Activation Policy</p>
            <p className="text-[10px] text-surface-400 font-medium leading-relaxed mt-1">
               {isPrivateSignup
                 ? 'This organization will only appear in the super admin approval lane. API credentials will be shared after super admin review.'
                 : 'Your API Credentials will be manually sent to your registered email once the administrative audit is complete.'}
            </p>
         </div>
      </div>

      <form onSubmit={handleSignup} className="space-y-4">
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300 animate-in fade-in slide-in-from-top-1">
            {error}
          </div>
        ) : null}

        {successMessage ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            {successMessage}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-surface-500 mb-1.5">Full Name</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User className="h-4 w-4 text-surface-400" />
              </div>
              <input
                type="text"
                name="name"
                autoComplete="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="block w-full pl-10 pr-3 py-2 border border-surface-200 dark:border-white/10 rounded-lg bg-surface-50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 sm:text-sm text-surface-900 dark:text-white transition-colors"
                placeholder="Jane Doe"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-surface-500 mb-1.5">Company</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Building2 className="h-4 w-4 text-surface-400" />
              </div>
              <input
                type="text"
                name="company"
                autoComplete="organization"
                value={formData.company}
                onChange={handleChange}
                required
                className="block w-full pl-10 pr-3 py-2 border border-surface-200 dark:border-white/10 rounded-lg bg-surface-50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 sm:text-sm text-surface-900 dark:text-white transition-colors"
                placeholder="Acme Corp"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-surface-500 mb-1.5">Email address</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail className="h-4 w-4 text-surface-400" />
            </div>
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="block w-full pl-10 pr-3 py-2 border border-surface-200 dark:border-white/10 rounded-lg bg-surface-50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 sm:text-sm text-surface-900 dark:text-white transition-colors"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-surface-500 mb-1.5">Password</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-4 w-4 text-surface-400" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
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
          className="w-full flex justify-center items-center py-2.5 px-4 rounded-lg shadow-lg shadow-brand-500/25 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 transition-all group active:scale-[0.98]"
        >
          {isLoading ? (
            <span className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              Create account <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-surface-600 dark:text-surface-400">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-500">
          Sign in
        </Link>
      </p>
    </div>
  )
}
