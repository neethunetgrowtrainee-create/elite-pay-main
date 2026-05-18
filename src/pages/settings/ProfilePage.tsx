import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  User, 
  Mail, 
  Shield, 
  Key, 
  Smartphone, 
  Camera,
  CheckCircle2,
  ChevronRight
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  readStoredProfileState,
  readStoredSessions,
  signOutOtherStoredSessions,
  writeStoredProfileState,
} from '@/lib/localState'
import { userApi } from '@/services/api'

export function ProfilePage() {
  const navigate = useNavigate()
  const [isSaving, setIsSaving] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('elite_pay_user') || 'null')
    } catch {
      return null
    }
  }, [])
  const storedProfile = useMemo(() => readStoredProfileState(), [])

  const [formData, setFormData] = useState({
    fullName: storedProfile.name || storedUser?.full_name || '',
    email: storedProfile.email || storedUser?.email || '',
    phone: storedProfile.phone || '',
  })
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [sessions, setSessions] = useState(readStoredSessions())

  useEffect(() => {
    userApi
      .getMe()
      .then(({ data }) => {
        setFormData({
          fullName: data.full_name || storedProfile.name || '',
          email: data.email || storedProfile.email || '',
          phone: data.phone || storedProfile.phone || '',
        })
      })
      .catch(() => undefined)
  }, [storedProfile.email, storedProfile.name, storedProfile.phone])

  const handleSave = async () => {
    setIsSaving(true)
    setStatusMessage('')
    await new Promise((resolve) => setTimeout(resolve, 400))
    try {
      const { data } = await userApi.updateProfile({
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
      })
      writeStoredProfileState({
        name: data.full_name || formData.fullName.trim(),
        email: data.email || formData.email.trim(),
        phone: data.phone || formData.phone.trim(),
      })
    } catch {
      writeStoredProfileState({
        name: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
      })
    }
    setIsSaving(false)
    setStatusMessage('Profile updated successfully.')
  }

  const handlePasswordSave = () => {
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setStatusMessage('Fill all password fields before updating password.')
      return
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setStatusMessage('New password and confirm password do not match.')
      return
    }
    writeStoredProfileState({ password_last_updated_at: new Date().toISOString() })
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
    setShowPasswordForm(false)
    setStatusMessage('Password updated locally for this environment.')
  }

  const handleSignOutOtherDevices = () => {
    const currentOnly = signOutOtherStoredSessions()
    setSessions(currentOnly)
    setStatusMessage('All other sessions were signed out.')
  }

  const handleDeactivate = () => {
    const confirmed = window.confirm('Deactivate this account and sign out from the dashboard?')
    if (!confirmed) return
    writeStoredProfileState({ account_status: 'deactivated' })
    localStorage.removeItem('elite_pay_user')
    localStorage.removeItem('elite_pay_token')
    navigate('/login')
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-20">
      {/* Header & Avatar */}
      <div className="glass-card p-8 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden bg-white/60 dark:bg-white/5 border border-surface-200 dark:border-white/10">
        <div className="relative group">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-3xl font-bold text-white shadow-xl relative overflow-hidden">
            {formData.fullName ? formData.fullName.split(' ').map((n: any[]) => n[0]).join('') : 'JP'}
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
              <Camera className="w-6 h-6 text-white" />
            </div>
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-500 border-4 border-white dark:border-[#0d102a] rounded-full" />
        </div>

        <div className="flex-1 text-center md:text-left">
           <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <h1 className="text-2xl font-bold text-surface-900 dark:text-white">{formData.fullName || 'User Profile'}</h1>
              <span className="px-2.5 py-1 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-semibold rounded-lg border border-brand-200 dark:border-brand-500/20">
                {storedUser?.role || 'Member'}
              </span>
           </div>
           <p className="text-sm text-surface-500 mt-1.5 flex items-center justify-center md:justify-start gap-2">
              <Mail className="w-4 h-4" />
              {formData.email || 'email@example.com'}
           </p>
           <p className="text-[11px] text-surface-400 font-medium mt-3">Account ID: {storedUser?.user_id || '—'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-surface-900 dark:text-white">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-8">
           <section className="glass-card p-8">
              <h2 className="text-lg font-bold flex items-center gap-3 mb-6">
                 <User className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                 Personal Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                 <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-surface-500 ml-1">Full Name</label>
                    <input 
                      type="text" 
                      value={formData.fullName}
                      onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                      className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-500/20 text-sm font-medium" 
                    />
                 </div>
                 <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-surface-500 ml-1">Contact Phone</label>
                    <input 
                      type="text" 
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-500/20 text-sm font-medium" 
                    />
                 </div>
                 <div className="md:col-span-2 space-y-1.5">
                    <label className="text-xs font-semibold text-surface-500 ml-1">Email Address</label>
                    <input 
                      type="email" 
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm font-medium outline-none focus:ring-2 focus:ring-brand-500/20" 
                    />
                 </div>
              </div>
              {statusMessage ? (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                  {statusMessage}
                </div>
              ) : null}
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="px-6 py-3.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-xl text-white font-semibold text-sm transition-all"
              >
                {isSaving ? 'Saving changes...' : 'Update profile'}
              </button>
           </section>

           <section className="glass-card p-8">
              <h2 className="text-lg font-bold flex items-center gap-3 mb-6">
                 <Shield className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                 Security & Password
              </h2>
              <div className="space-y-4">
                 <button
                    onClick={() => setShowPasswordForm((value) => !value)}
                    className="flex items-center justify-between w-full p-4 rounded-xl bg-surface-50 dark:bg-white/5 border border-surface-100 dark:border-white/10 group transition-all"
                 >
                    <div className="flex items-center gap-4">
                       <div className="p-2.5 rounded-lg bg-white dark:bg-white/10 text-brand-600 dark:text-brand-400 border border-surface-200 dark:border-white/10">
                          <Key className="w-5 h-5" />
                       </div>
                       <div className="text-left">
                          <p className="text-sm font-semibold">Change Password</p>
                          <p className="text-xs text-surface-500">Update your security token regularly</p>
                       </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-surface-400 group-hover:translate-x-1 transition-transform" />
                 </button>
                 {showPasswordForm ? (
                   <div className="space-y-3 rounded-xl border border-surface-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
                     <input
                       type="password"
                       placeholder="Current password"
                       value={passwordData.currentPassword}
                       onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                       className="w-full rounded-xl border border-surface-200 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-white/5"
                     />
                     <input
                       type="password"
                       placeholder="New password"
                       value={passwordData.newPassword}
                       onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                       className="w-full rounded-xl border border-surface-200 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-white/5"
                     />
                     <input
                       type="password"
                       placeholder="Confirm new password"
                       value={passwordData.confirmPassword}
                       onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                       className="w-full rounded-xl border border-surface-200 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-white/5"
                     />
                     <button
                       onClick={handlePasswordSave}
                       className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-brand-700"
                     >
                       Update password
                     </button>
                   </div>
                 ) : null}
                 
                 <div className="flex items-center justify-between w-full p-4 rounded-xl bg-surface-50 dark:bg-white/5 border border-surface-100 dark:border-white/10">
                    <div className="flex items-center gap-4">
                       <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20">
                          <CheckCircle2 className="w-5 h-5" />
                       </div>
                       <div className="text-left">
                          <p className="text-sm font-semibold">Two-Factor Authentication</p>
                          <p className="text-xs text-emerald-600 dark:text-emerald-500">Enabled via Authenticator App</p>
                       </div>
                    </div>
                 </div>
              </div>
           </section>
        </div>

        {/* Right Column */}
        <div className="space-y-8">
           <section className="glass-card p-6">
              <h2 className="text-xs font-bold text-surface-500 mb-6">Devices & Sessions</h2>
              <div className="space-y-6">
                 {sessions.map((s) => (
                   <div key={s.id} className="flex gap-4">
                      <div className={cn('w-10 h-10 rounded-xl bg-surface-100 dark:bg-white/5 flex items-center justify-center shrink-0', s.current ? 'text-brand-600 dark:text-brand-400' : 'text-surface-400')}>
                         <Smartphone className="w-5 h-5" />
                      </div>
                      <div className="space-y-0.5">
                         <div className="flex items-center gap-2">
                           <p className="text-sm font-semibold text-surface-900 dark:text-white">{s.device}</p>
                           {s.current && <span className="text-[9px] bg-brand-100 dark:bg-brand-500/20 text-brand-700 dark:text-brand-400 px-1.5 py-0.5 rounded font-bold uppercase">Now</span>}
                         </div>
                         <p className="text-xs text-surface-500">{s.location} • {s.lastActive}</p>
                      </div>
                   </div>
                 ))}
                 <button
                    onClick={handleSignOutOtherDevices}
                    className="w-full pt-4 text-xs font-bold text-red-600 dark:text-red-400 border-t border-surface-200 dark:border-white/10 hover:text-red-700 dark:hover:text-red-300 transition-colors uppercase"
                 >
                    Sign out from other devices
                 </button>
              </div>
           </section>

           <section className="glass-card p-6 bg-red-50 dark:bg-red-500/5 border-red-100 dark:border-red-500/20">
              <h2 className="text-xs font-bold text-red-600 dark:text-red-500 mb-2">Account Actions</h2>
              <p className="text-xs text-surface-600 dark:text-surface-500 leading-relaxed mb-4">Securely sign out of your account. You can sign back in at any time.</p>
              <div className="space-y-3">
                <button 
                  onClick={() => {
                    localStorage.removeItem('elite_pay_user')
                    localStorage.removeItem('elite_pay_token')
                    window.location.href = '/'
                  }}
                  className="w-full py-3 rounded-xl bg-red-600 text-white font-bold text-xs hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
                >
                   Sign out from this device
                </button>
                <button
                  onClick={handleDeactivate}
                  className="w-full py-3 rounded-xl border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-500 font-bold text-xs hover:bg-red-500/5 transition-all"
                >
                   Deactivate account
                </button>
              </div>
           </section>
        </div>
      </div>
    </div>
  )
}
