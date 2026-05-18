import { 
  ArrowUpRight, 
  MoreVertical,
  ArrowRight,
  Check,
  Copy,
  QrCode,
  X,
  Loader2,
  Zap,
  Download,
  Users,
  Search,
  Building2,
  Calendar,
  Filter,
  Plus
} from 'lucide-react'
import { useEffect, useState, useMemo } from 'react'
import { adminApi, exportApi } from '@/services/api'
import { elitePayOrgQuickTitle } from '@/lib/elitePayBranding'
import toast from 'react-hot-toast'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { MobilePageHeader } from '@/components/layout/MobilePageHeader'

export function AdminOverview() {
  const [stats, setStats] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [platforms, setPlatforms] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState<'successful' | 'pending_failed'>('successful')
  const [activeSection, setActiveSection] = useState<'dashboard' | 'organizations' | 'users'>('dashboard')
  const [quickLinkData, setQuickLinkData] = useState({ platform_id: '', amount: '', currency: 'USD', title: '' })
  const [creatingLink, setCreatingLink] = useState(false)
  const [generatedLink, setGeneratedLink] = useState<string | null>(null)
  const [showQrPopup, setShowQrPopup] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  const user = JSON.parse(localStorage.getItem('elite_pay_user') || '{}')

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      setLoading(true)
      const [statsRes, platformsRes] = await Promise.all([
        adminApi.getAnalytics(),
        adminApi.listPlatforms()
      ])
      setStats(statsRes.data)
        setPlatforms(Array.isArray(platformsRes.data) ? platformsRes.data : platformsRes.data?.items || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateLink = async () => {
    if (!quickLinkData.platform_id || !quickLinkData.amount) {
      toast.error('Please select platform and amount')
      return
    }

    try {
      setCreatingLink(true)
      const plat = platforms.find((p) => p.platform_id === quickLinkData.platform_id)
      const defaultTitle = plat
        ? elitePayOrgQuickTitle(plat.platform_name || plat.platform_id, 'Quick link')
        : elitePayOrgQuickTitle('Organization', 'Quick link')
      const res = await adminApi.createPaymentLink({
        ...quickLinkData,
        amount: parseFloat(quickLinkData.amount),
        title: quickLinkData.title?.trim() || defaultTitle,
      })
      setGeneratedLink(res.data.data?.url || res.data.url)
      setShowQrPopup(true)
      toast.success('Payment link is ready!')
    } catch (err) {
      toast.error('Failed to create link')
    } finally {
      setCreatingLink(false)
    }
  }

  // Derived stats
  const totalVolume = stats.reduce((acc, s) => acc + (s.revenue || 0), 0) / 100
  const feeRate = 0.1 // 10% Platform Fee as per request
  const platformFees = totalVolume * feeRate
  const netEarnings = totalVolume - platformFees

  const successfulCount = stats.reduce((acc, s) => acc + (s.successfulCount || 0), 0)
  const failedCount = stats.reduce((acc, s) => acc + (s.failedCount || 0), 0)

  const filteredPlatforms = platforms.filter(p => 
    (p.platform_name || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (loading) {
    return (
       <div className="flex items-center justify-center h-screen bg-[#050614]">
          <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
       </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-20">
      <MobilePageHeader 
        title="ELITEPAYX PLATFORM" 
        subtitle="Super Admin Intelligence Dashboard" 
      />

      {/* Navigation Chips */}
      <div className="flex gap-2 p-1 bg-white/5 rounded-2xl w-fit">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'organizations', label: 'Organizations', icon: Building2 },
          { id: 'users', label: 'Agents', icon: Users },
        ].map((item: any) => (
          <button
            key={item.id}
            onClick={() => setActiveSection(item.id)}
            className={cn(
              "flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all",
              activeSection === item.id 
                ? "bg-brand-600 text-white shadow-lg shadow-brand-600/20" 
                : "text-surface-400 hover:text-white hover:bg-white/5"
            )}
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </button>
        ))}
      </div>

      {activeSection === 'dashboard' && (
        <>
          {/* 2. Primary Section - Payment Link & QR */}
          <section className="grid md:grid-cols-12 gap-6">
            <div className="md:col-span-8 p-8 rounded-3xl bg-white/5 border border-white/10 relative overflow-hidden group">
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
                    <Check className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-bold text-white tracking-tight">Your payment link is ready</h2>
                </div>
                <p className="text-xs font-bold text-brand-400/90 mb-2">
                  {platforms[0]?.platform_name ? `Elite Pay · ${platforms[0].platform_name}` : 'Elite Pay'}
                </p>
                <p className="text-surface-400 text-sm mb-8">Just copy and share this link or QR code to receive payments.</p>
                
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <div className="flex-1 w-full bg-black/40 border border-white/5 rounded-2xl px-5 h-14 flex items-center justify-between group/input border-dash hover:border-brand-500/50 transition-all font-mono text-sm text-brand-400">
                    <span className="truncate">elitepay.com/pay/platform-master</span>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText('elitepay.com/pay/platform-master')
                        toast.success('Link copied!')
                      }}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-all ml-2"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <button 
                    onClick={() => setShowQrPopup(true)}
                    className="w-full sm:w-auto px-8 h-14 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold transition-all shadow-xl shadow-brand-600/20 flex items-center justify-center gap-2"
                  >
                    <QrCode className="w-5 h-5" />
                    Show QR Code
                  </button>
                </div>
              </div>
              <div className="absolute top-0 right-0 w-64 h-full bg-gradient-to-l from-brand-600/5 to-transparent pointer-events-none" />
            </div>

            {/* 3. Earnings Overview */}
            <div className="md:col-span-4 p-8 rounded-3xl bg-white/5 border border-white/10 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-surface-400 mb-6 tracking-wider">Earnings overview</h3>
                <div className="space-y-6">
                  <div>
                    <p className="text-xl font-bold text-white tracking-tight">{formatCurrency(totalVolume)}</p>
                    <p className="text-[10px] font-bold text-surface-500 mt-1">Total Received</p>
                  </div>
                  <div className="flex items-center justify-between py-4 border-y border-white/5">
                    <div>
                      <p className="text-xs font-bold text-surface-400">Platform Fee (10%)</p>
                      <p className="text-sm font-bold text-white mt-1">-{formatCurrency(platformFees)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-surface-400">Net Earnings</p>
                      <p className="text-xl font-bold text-emerald-400 mt-0.5">{formatCurrency(netEarnings)}</p>
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-surface-500 font-medium mt-4 italic">Settled every Monday to your linked wallet</p>
            </div>
          </section>

          {/* 4. Transactions Section */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex gap-4 border-b border-white/5 w-full">
                <button 
                  onClick={() => setActiveTab('successful')}
                  className={cn(
                    "pb-4 px-2 text-sm font-bold transition-all relative",
                    activeTab === 'successful' ? "text-white" : "text-surface-500 hover:text-white"
                  )}
                >
                  Successful
                  {activeTab === 'successful' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-500 rounded-full" />}
                </button>
                <button 
                  onClick={() => setActiveTab('pending_failed')}
                  className={cn(
                    "pb-4 px-2 text-sm font-bold transition-all relative",
                    activeTab === 'pending_failed' ? "text-white" : "text-surface-500 hover:text-white"
                  )}
                >
                  Pending / Failed
                  {activeTab === 'pending_failed' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-500 rounded-full" />}
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-white/5 bg-white/[0.02] overflow-hidden">
               <div className="p-12 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/5">
                    <History className="w-8 h-8 text-surface-600" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">No transactions yet</h3>
                  <p className="text-sm text-surface-500 max-w-xs mx-auto">Successful payments will appear here as soon as they are processed.</p>
               </div>
            </div>
          </section>

          {/* 7. Advanced Features */}
          <section className="pt-20 border-t border-white/5">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-lg font-bold text-white tracking-tight">Advanced options</h3>
                <p className="text-sm text-surface-500 font-normal mt-1">Extra tools for power users</p>
              </div>
            </div>
            
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors group">
                <div className="w-10 h-10 rounded-lg bg-brand-600/10 flex items-center justify-center mb-4 group-hover:bg-brand-600 group-hover:text-white transition-colors">
                  <ArrowUpRight className="w-5 h-5 text-brand-400 group-hover:text-white" />
                </div>
                <h4 className="font-bold text-white mb-2 text-sm">Custom Payment Link</h4>
                <p className="text-xs text-surface-500 leading-relaxed mb-4">Generate links with fixed amounts for specific invoices or products.</p>
                <button className="text-xs font-bold text-brand-400 hover:text-brand-300 flex items-center gap-1">
                  Generate now <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="p-6 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors group">
                <div className="w-10 h-10 rounded-lg bg-indigo-600/10 flex items-center justify-center mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  <Download className="w-5 h-5 text-indigo-400 group-hover:text-white" />
                </div>
                <h4 className="font-bold text-white mb-2 text-sm">Export Data (CSV)</h4>
                <p className="text-xs text-surface-500 leading-relaxed mb-4">Download all transactions and accounting data for external analysis.</p>
                <div className="flex gap-3">
                  <button className="text-[10px] font-bold text-indigo-400 hover:underline">Last 30 Days</button>
                  <button className="text-[10px] font-bold text-indigo-400 hover:underline">All Time</button>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {activeSection === 'organizations' && (
        <section className="space-y-6">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold text-white">All organizations</h2>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input 
                type="text" 
                placeholder="search organizations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 h-10 rounded-xl bg-white/5 border border-white/10 text-sm focus:border-brand-500 outline-none transition-all"
              />
            </div>
          </div>

          <div className="grid gap-4">
            {filteredPlatforms.map((p) => (
              <div key={p.platform_id} className="p-6 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-brand-500/30 transition-all flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center font-bold text-brand-500 group-hover:bg-brand-500 group-hover:text-white transition-all">
                    {p.platform_name?.[0] || 'O'}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base group-hover:text-brand-400 transition-colors">{p.platform_name}</h3>
                    <p className="text-xs text-surface-500 mt-1">ID: {p.platform_id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-8 text-right pr-4">
                  <div className="hidden sm:block">
                    <p className="text-xs font-bold text-white">Active Users</p>
                    <p className="text-[10px] text-surface-500 mt-1">12 Agents</p>
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-xs font-bold text-white">Total Volume</p>
                    <p className="text-[10px] text-emerald-400 font-bold mt-1">{formatCurrency(Math.random() * 10000)}</p>
                  </div>
                  <button className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-surface-400 hover:text-white transition-all ml-4">
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeSection === 'users' && (
        <section className="space-y-6">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-xl font-bold text-white">User management</h2>
              <p className="text-sm text-surface-500 mt-1">manage agents and admins across the platform</p>
            </div>
            <button className="px-6 h-12 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-xl shadow-brand-600/20 flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Add User
            </button>
          </div>

          <div className="rounded-3xl border border-white/5 bg-white/[0.02] divide-y divide-white/5 overflow-hidden">
            {[
              { name: 'John Doe', email: 'john@example.com', role: 'Admin', status: 'Active' },
              { name: 'Sarah Miller', email: 'sarah@ops.co', role: 'Agent', status: 'Active' },
              { name: 'Mike Ross', email: 'mike@finance.net', role: 'Agent', status: 'Away' },
            ].map((usr, i) => (
              <div key={i} className="p-5 flex items-center justify-between hover:bg-white/[0.02] transition-colors group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-surface-900 border border-white/5 flex items-center justify-center font-bold text-white text-xs">
                    {usr.name[0]}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">{usr.name}</h4>
                    <p className="text-[11px] text-surface-500">{usr.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-12 text-right">
                  <div className="hidden sm:block">
                    <span className={cn(
                      "px-2 py-0.5 rounded-lg text-[9px] font-black tracking-widest",
                      usr.role === 'Admin' ? "bg-brand-500/10 text-brand-400" : "bg-white/10 text-surface-400"
                    )}>
                      {usr.role}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={cn("w-1.5 h-1.5 rounded-full animate-pulse", usr.status === 'Active' ? 'bg-emerald-500' : 'bg-amber-500')} />
                    <span className="text-[10px] font-bold text-surface-400 tracking-widest">{usr.status}</span>
                  </div>
                  <button className="p-2 text-surface-600 hover:text-white transition-colors">
                    <MoreVertical className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Organization Popup (Simplified Mockup) */}
      {showQrPopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-black/80 backdrop-blur-xl animate-fade-in" onClick={() => setShowQrPopup(false)} />
           <div className="relative w-full max-w-sm bg-[#0a0c1f] border border-white/10 rounded-[2.5rem] shadow-[0_0_50px_rgba(124,58,237,0.3)] p-8 overflow-hidden">
              <div className="flex items-center justify-between mb-8">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center text-brand-500">
                       <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                       <h3 className="text-sm font-bold text-white tracking-tight">Payment link ready</h3>
                       <p className="text-xs text-brand-400 font-medium">Scan to open checkout</p>
                    </div>
                 </div>
                 <button onClick={() => setShowQrPopup(false)} className="p-2 hover:bg-white/5 rounded-full transition-all">
                    <X className="w-5 h-5 text-surface-500" />
                 </button>
              </div>

              <div className="bg-white p-6 rounded-3xl mb-8 border-4 border-brand-500/10">
                 <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=elitepay.com/pay/platform-master&bgcolor=ffffff&color=05071a&margin=1`} 
                    alt="Payment Link QR"
                    className="w-full h-auto"
                 />
              </div>

              <div className="space-y-4">
                 <button 
                    onClick={() => {
                        navigator.clipboard.writeText('elitepay.com/pay/platform-master')
                        toast.success('Link copied!')
                    }}
                    className="w-full h-14 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm shadow-xl shadow-brand-500/30 transition-all flex items-center justify-center gap-3 active:scale-95"
                 >
                    <Copy className="w-4 h-4" />
                    Copy Link
                 </button>
                 <button className="w-full h-14 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold text-sm transition-all flex items-center justify-center gap-3 border border-white/5">
                    <Download className="w-4 h-4 text-surface-400" />
                    Download QR
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  )
}

function LayoutDashboard(props: any) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      {...props}
    >
      <rect width="7" height="9" x="3" y="3" rx="1" />
      <rect width="7" height="5" x="14" y="3" rx="1" />
      <rect width="7" height="9" x="14" y="12" rx="1" />
      <rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  )
}

function History(props: any) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      {...props}
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="m12 7 v5l3 3" />
    </svg>
  )
}
