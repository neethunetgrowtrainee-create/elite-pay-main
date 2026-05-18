import React, { useState } from 'react'
import { useTheme } from '@/contexts/ThemeContext'
import { 
  Sun, Moon, Monitor, Bell, Shield, Globe, Save, 
  Wallet, Zap, Settings, CreditCard, Landmark, 
  ArrowRightCircle, CheckCircle, Info, Terminal
} from 'lucide-react'
import { readStoredProfile } from '@/lib/liveData'
import { cn } from '@/lib/utils'
import { readStoredAccountSettings, writeStoredAccountSettings } from '@/lib/localState'
import { userApi } from '@/services/api'

export function SettingsPage() {
  const { theme, toggleTheme } = useTheme()
  const storedProfile = readStoredProfile()
  const storedSettings = readStoredAccountSettings()
  
  // Basic Info States
  const [businessName, setBusinessName] = useState(storedSettings.businessName || storedProfile.company || '')
  const [email, setEmail] = useState(storedSettings.email || storedProfile.email || '')

  // Payout Configuration (New - CORE Requirement)
  const [autoPayoutEnabled, setAutoPayoutEnabled] = useState(storedSettings.autoPayoutEnabled)
  const [payoutThreshold, setPayoutThreshold] = useState(storedSettings.payoutThreshold)
  const [payoutMethod, setPayoutMethod] = useState(storedSettings.payoutMethod)
  const [walletAddress, setWalletAddress] = useState(storedSettings.walletAddress)
  const [payoutSchedule, setPayoutSchedule] = useState(storedSettings.payoutSchedule)

  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)

  React.useEffect(() => {
    userApi
      .getSettings()
      .then(({ data }) => {
        setBusinessName(data.businessName || storedSettings.businessName)
        setEmail(data.email || storedSettings.email)
        setAutoPayoutEnabled(data.autoPayoutEnabled ?? storedSettings.autoPayoutEnabled)
        setPayoutThreshold(data.payoutThreshold || storedSettings.payoutThreshold)
        setPayoutMethod((data.payoutMethod || storedSettings.payoutMethod) as 'crypto' | 'otc')
        setWalletAddress(data.walletAddress || storedSettings.walletAddress)
        setPayoutSchedule((data.payoutSchedule || storedSettings.payoutSchedule) as 'instant' | 'daily')
      })
      .catch(() => undefined)
  }, [])

  const handleSave = () => {
    setIsSaving(true)
    setTimeout(async () => {
      const payload = {
        businessName,
        email,
        autoPayoutEnabled,
        payoutThreshold,
        payoutMethod: payoutMethod as 'crypto' | 'otc',
        walletAddress,
        payoutSchedule: payoutSchedule as 'instant' | 'daily',
      }
      try {
        const { data } = await userApi.updateSettings(payload)
        writeStoredAccountSettings({
          businessName: data.businessName || businessName,
          email: data.email || email,
          autoPayoutEnabled: data.autoPayoutEnabled ?? autoPayoutEnabled,
          payoutThreshold: data.payoutThreshold || payoutThreshold,
          payoutMethod: (data.payoutMethod || payoutMethod) as 'crypto' | 'otc',
          walletAddress: data.walletAddress || walletAddress,
          payoutSchedule: (data.payoutSchedule || payoutSchedule) as 'instant' | 'daily',
        })
      } catch {
        writeStoredAccountSettings(payload)
      }
      setIsSaving(false)
      setIsSaved(true)
      setTimeout(() => setIsSaved(false), 2000)
    }, 1000)
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl pb-10">
      <div>
        <h1 className="text-2xl font-bold text-surface-900 dark:text-white">Account Settings</h1>
        <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
          Manage your account preferences and payout configurations
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-2 space-y-6">
            
            {/* 🏦 Payout Configuration Section */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-surface-900 dark:text-white">Payout Automation</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoPayoutEnabled(!autoPayoutEnabled)}
                  className={cn(
                    'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2',
                    autoPayoutEnabled ? 'bg-brand-500' : 'bg-surface-200 dark:bg-white/10'
                  )}
                >
                  <span
                    className={cn(
                      'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                      autoPayoutEnabled ? 'translate-x-5' : 'translate-x-0'
                    )}
                  />
                </button>
              </div>

                  <div className={cn('space-y-8 transition-all duration-500', !autoPayoutEnabled && 'opacity-30 pointer-events-none')}>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                           <label className="block text-[10px] font-semibold text-surface-400 tracking-widest mb-2 px-1">Trigger Threshold (USD)</label>
                           <div className="relative group">
                              <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                              <input 
                                 type="number"
                                 value={payoutThreshold}
                                 onChange={(e) => setPayoutThreshold(e.target.value)}
                                 className="w-full h-14 pl-12 pr-4 rounded-2xl bg-white/[0.03] border border-white/5 focus:border-indigo-500/50 outline-none transition-all font-bold text-lg"
                                 placeholder="500"
                              />
                           </div>
                           <p className="text-[10px] text-surface-500 mt-2 px-1 leading-relaxed ">System will trigger payout when withdrawable balance reaches this amount.</p>
                        </div>

                        <div>
                           <label className="block text-[10px] font-semibold text-surface-400 tracking-widest mb-2 px-1">Payout Method</label>
                           <select 
                              value={payoutMethod}
                              onChange={(e) => setPayoutMethod(e.target.value as 'crypto' | 'otc')}
                              className="w-full h-14 px-4 rounded-2xl bg-white/[0.03] border border-white/5 focus:border-indigo-500/50 outline-none transition-all font-bold text-sm appearance-none cursor-pointer"
                           >
                              <option value="crypto" className="bg-surface-900">Crypto (USDT TRC-20)</option>
                              <option value="otc" className="bg-surface-900">OTC (Cash Delivery)</option>
                           </select>
                        </div>
                     </div>

                     {payoutMethod === 'crypto' && (
                        <div className="animate-in slide-in-from-top-2">
                           <label className="block text-[10px] font-semibold text-surface-400 tracking-widest mb-2 px-1">USDT Wallet Address (TRON/TRC-20)</label>
                           <input 
                              type="text"
                              value={walletAddress}
                              onChange={(e) => setWalletAddress(e.target.value)}
                              className="w-full h-14 px-4 rounded-2xl bg-white/[0.03] border border-white/5 focus:border-indigo-500/50 outline-none transition-all font-mono text-xs text-brand-400"
                              placeholder="TR7NH..."
                           />
                           <div className="mt-3 p-3 rounded-xl bg-amber-500/5 border border-amber-500/10 flex items-start gap-3">
                              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                              <p className="text-[10px] text-surface-500 font-medium leading-relaxed uppercase">Double-check address. Crypto transfers are irreversible. Only TRC-20 network is supported.</p>
                           </div>
                        </div>
                     )}

                     <div>
                        <label className="block text-[10px] font-semibold text-surface-400 tracking-widest mb-2 px-1">Payout Schedule</label>
                        <div className="grid grid-cols-2 gap-3">
                           {['instant', 'daily'].map((s) => (
                              <button
                                 key={s}
                                 onClick={() => setPayoutSchedule(s as 'instant' | 'daily')}
                                 className={cn('h-12 rounded-xl border flex items-center justify-center gap-2 transition-all font-bold text-xs tracking-widest', 
                                   payoutSchedule === s ? 'bg-indigo-500 border-indigo-400 text-white shadow-lg' : 'bg-white/5 border-white/5 text-surface-500 hover:bg-white/10'
                                 )}
                              >
                                 <Zap className={cn('w-3.5 h-3.5', payoutSchedule === s ? 'text-white' : 'text-surface-500')} />
                                 {s === 'instant' ? '72h' : s.charAt(0).toUpperCase() + s.slice(1)}
                              </button>
                           ))}
                        </div>
                     </div>
                  </div>
            </div>

            {/* Profile Section */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-6 flex items-center gap-2">
                <Globe className="w-5 h-5 text-indigo-500" />
                Business Profile
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-surface-500 mb-2">Legal Company Name</label>
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-white/5 outline-none focus:ring-2 focus:ring-brand-500/20 text-surface-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-surface-500 mb-2">Notification Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-white/5 outline-none focus:ring-2 focus:ring-brand-500/20 text-surface-900 dark:text-white"
                    />
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-brand-50 dark:bg-brand-500/5 border border-brand-100 dark:border-brand-500/10">
                  <h4 className="text-xs font-bold text-brand-600 dark:text-brand-400 tracking-wider mb-4">Platform Identity</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-surface-500">Merchant Tier</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">PLATINUM</span>
                    </div>
                    {/* <div className="flex items-center justify-between text-sm">
                      <span className="text-surface-500">Processing Fee</span>
                      <span className="font-semibold text-surface-900 dark:text-white">10.0% Flat</span>
                    </div> */}
                  </div>
                </div>
              </div>
            </div>

            {/* 🛠️ Developer Tools Section */}
            <div className="glass-card p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                    <Terminal className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-surface-900 dark:text-white">Developer Webhooks</h3>
                    <p className="text-sm text-surface-500">Test your integration endpoints</p>
                  </div>
                </div>
                <button
                  onClick={async () => {
                    const url = prompt('Enter your webhook endpoint URL:', 'https://example.com/webhook')
                    if (url) {
                      try {
                        const { notificationsApi } = await import('@/services/api')
                        await notificationsApi.testWebhook(url)
                        alert('Test webhook queued for delivery!')
                      } catch (e) {
                        alert('Failed to queue test webhook')
                      }
                    }
                  }}
                  className="px-6 py-2.5 rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm font-semibold text-surface-900 dark:text-white hover:bg-surface-50 dark:hover:bg-white/10 transition-all flex items-center gap-2 whitespace-nowrap"
                >
                  <Zap className="w-4 h-4 text-brand-500" /> Test Endpoint
                </button>
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={isSaving}
              className={cn(
                'w-full h-12 rounded-xl flex items-center justify-center gap-2 font-semibold text-base transition-all active:scale-[0.98] shadow-sm',
                isSaving
                  ? 'bg-surface-100 dark:bg-white/5 text-surface-400 cursor-not-allowed'
                  : isSaved
                  ? 'bg-emerald-500 text-white'
                  : 'bg-brand-600 hover:bg-brand-700 text-white'
              )}
            >
              {isSaving ? (
                <>
                  <Zap className="w-5 h-5 animate-spin" /> Saving Changes...
                </>
              ) : isSaved ? (
                <>
                  <CheckCircle className="w-5 h-5" /> Changes Saved
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" /> Save Configuration
                </>
              )}
            </button>
         </div>

         <div className="space-y-8 lg:col-span-1">
            <div className="glass-card p-6">
              <h3 className="text-sm font-semibold text-surface-900 dark:text-white tracking-wider mb-6">
                Security & Appearance
              </h3>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-surface-500">2FA Security</span>
                  <span className="text-xs font-bold px-2 py-1 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    ACTIVE
                  </span>
                </div>
              </div>
            </div>

            <div className="glass-card p-6 bg-brand-500/5 border-brand-500/20">
              <h3 className="text-base font-semibold text-surface-900 dark:text-white mb-3">Elite Support</h3>
              <p className="text-sm text-surface-500 leading-relaxed mb-6">
                Need to change your fee structure or add locations? Contact your private account manager.
              </p>
              <button
                onClick={() => window.open('mailto:support@elitepay.io?subject=Elite%20Support%20Request', '_self')}
                className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-sm"
              >
                Contact Manager
              </button>
            </div>
         </div>
      </div>
    </div>
  )
}

function DollarSign(props: any) {
  return (
    <svg 
      {...props}
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="3" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  )
}
