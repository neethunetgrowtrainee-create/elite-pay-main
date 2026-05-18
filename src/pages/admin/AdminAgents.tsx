import { useState, useMemo, useEffect } from 'react'
import { 
  Users, 
  MapPin, 
  Search, 
  UserPlus, 
  Star, 
  Clock,
  ChevronRight,
  TrendingUp,
  Award,
  BarChart3,
  X,
  Target,
  Copy,
  Check,
  Download,
  Eye,
  EyeOff,
  ShieldCheck,
  Loader2,
  Mail,
  Smartphone
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { userApi } from '@/services/api'
import { toast } from 'react-hot-toast'

interface Agent {
  id: string;
  name: string;
  email: string;
  phone: string;
  region: string;
  status: 'ONLINE' | 'OFFLINE' | 'SUSPENDED' | 'PENDING';
  role: string;
  lastActive: string;
}

export function AdminAgents() {
  const [staffList, setStaffList] = useState<Agent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [activeView, setActiveView] = useState<'agents' | 'users'>('users')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null)
  
  // Registration States
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    password: '',
    region: 'International',
    role: 'platform_admin'
  })
  const [isRegistering, setIsRegistering] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [copied, setCopied] = useState(false)

  const fetchStaff = async () => {
    setIsLoading(true)
    try {
      const { data } = await userApi.getAll()
      const normalized = data.map((u: any) => ({
        id: u.user_id,
        name: u.full_name,
        email: u.email,
        phone: u.phone || '—',
        region: u.platform_id ? 'Platform Staff' : 'System Staff',
        status: u.active ? 'ONLINE' : 'OFFLINE',
        role: u.role,
        lastActive: 'Now'
      }))
      setStaffList(normalized)
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchStaff()
  }, [])

  const handleRegister = async () => {
    // 1. INPUT VALIDATION (ELITE HARDENING)
    if (!newStaff.name.trim()) return toast.error("Full name is required");
    
    // Basic email regex to prevent obvious typos like 'user@elite'
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newStaff.email)) {
      return toast.error("Please enter a valid email address (e.g., name@domain.com)");
    }

    if (!newStaff.role) return toast.error("Please assign a role");

    setIsRegistering(true)
    
    // Auto-generate password if empty
    let finalPassword = newStaff.password
    if (!finalPassword) {
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*"
      finalPassword = Array.from({ length: 14 }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join('')
      setNewStaff(prev => ({ ...prev, password: finalPassword }))
    }

    try {
      await userApi.create({
        full_name: newStaff.name.trim(),
        email: newStaff.email.toLowerCase().trim(),
        password: finalPassword,
        role: newStaff.role
      })
      toast.success(`${newStaff.name} has been registered!`);
      setShowSuccess(true)
      fetchStaff() // Refresh list
    } catch (err: any) {
       console.error(err)
       const errMsg = err.response?.data?.message || err.message || 'Failed to register staff member';
       toast.error(typeof errMsg === 'object' ? JSON.stringify(errMsg) : errMsg);
    } finally {
      setIsRegistering(false)
    }
  }

  const copyToClipboard = () => {
    const text = `Elite Pay Staff Login\nEmail: ${newStaff.email}\nPassword: ${newStaff.password}\nRole: ${newStaff.role}`
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadCredentials = () => {
    const text = `Elite Pay Staff Login\nEmail: ${newStaff.email}\nPassword: ${newStaff.password}\nRole: ${newStaff.role}`
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `staff_credentials_${newStaff.email}.txt`
    a.click()
  }

  const tabbedStaff = useMemo(() => {
    if (activeView === 'agents') {
      return staffList.filter((a) => String(a.role || '') === 'agent')
    }
    // `users` view shows all staff/admins + agents returned by the API
    return staffList
  }, [staffList, activeView])

  const filteredAgents = useMemo(() => {
    return tabbedStaff.filter((a: Agent) => {
      const matchesSearch = a.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            a.email.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [searchTerm, statusFilter, tabbedStaff])

  return (
    <div className="space-y-8 animate-fade-in relative">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-white">Agent & User Management</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
            Manage platform agents and all staff
          </p>
          <div className="mt-3 flex items-center gap-2 bg-white/5 p-1 rounded-xl w-fit">
            <button
              onClick={() => setActiveView('agents')}
              className={[
                'px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all',
                activeView === 'agents'
                  ? 'bg-brand-600 text-white shadow-xl'
                  : 'text-surface-500 hover:text-white',
              ].join(' ')}
            >
              AGENTS
            </button>
            <button
              onClick={() => setActiveView('users')}
              className={[
                'px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all',
                activeView === 'users'
                  ? 'bg-brand-600 text-white shadow-xl'
                  : 'text-surface-500 hover:text-white',
              ].join(' ')}
            >
              ALL USERS
            </button>
          </div>
        </div>
        <button 
           onClick={() => setIsAddModalOpen(true)}
           className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-brand-600/20"
        >
          <UserPlus className="w-4 h-4" />
          Add New User
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* User List */}
        <div className="lg:col-span-2 space-y-6">
           <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
                <input 
                  type="text"
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-500/20 text-surface-900 dark:text-white"
                />
              </div>
           </div>

           <div className="grid grid-cols-1 gap-4">
              {isLoading ? (
                <div className="flex items-center justify-center p-20">
                    <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
                </div>
              ) : filteredAgents.length === 0 ? (
                <div className="p-20 text-center rounded-3xl border border-dashed border-surface-200 dark:border-white/10 bg-surface-50/10 dark:bg-white/5">
                   <Users className="w-12 h-12 text-surface-300 mx-auto mb-4 opacity-50" />
                   <p className="text-sm font-bold text-surface-500">
                      {activeView === 'agents' ? 'No agents found' : 'No users found'}
                   </p>
                   <p className="text-xs text-surface-400 mt-1">
                      {activeView === 'agents' ? 'Add agents to manage your links' : 'Add your team members to manage your platform'}
                   </p>
                </div>
              ) : filteredAgents.map((agent: Agent) => (
                <div 
                   key={agent.id}
                   onClick={() => setSelectedAgent(agent)}
                   className={cn(
                     'glass-card p-5 hover:border-brand-500/30 transition-all cursor-pointer group',
                     selectedAgent?.id === agent.id ? 'border-brand-500/50 bg-brand-500/5' : ''
                   )}
                >
                   <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                         <div className="w-10 h-10 rounded-xl bg-surface-100 dark:bg-white/5 flex items-center justify-center text-brand-600 dark:text-brand-400 relative">
                            <Users className="w-5 h-5" />
                            <div className={cn(
                               'absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white dark:border-[#0d102a]',
                               agent.status === 'ONLINE' ? 'bg-emerald-500' : 'bg-surface-400'
                            )} />
                         </div>
                         <div>
                            <h3 className="text-sm font-bold text-surface-900 dark:text-white">{agent.name}</h3>
                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-surface-500 font-medium">
                               <MapPin className="w-3 h-3" />
                      <span>{agent.region}</span> •{' '}
                      <span className="text-[10px] font-bold text-brand-400">
                        {agent.role === 'platform_admin' ? 'Admin' : agent.role === 'agent' ? 'Agent' : agent.role}
                      </span>
                            </div>
                         </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <Mail className="w-4 h-4 text-surface-400 group-hover:text-white transition-colors" />
                        <ChevronRight className="w-4 h-4 text-surface-400 group-hover:translate-x-1 transition-transform" />
                      </div>
                   </div>
                </div>
              ))}
           </div>
        </div>

        {/* User Details Sidebar */}
        <div className="lg:col-span-1">
           {selectedAgent ? (
             <div className="glass-card p-8 space-y-8 lg:sticky top-8 animate-in slide-in-from-right duration-300">
                <div className="flex items-center justify-between">
                   <h2 className="text-lg font-bold text-surface-900 dark:text-white">User Profile</h2>
                   <button onClick={() => setSelectedAgent(null)} className="p-1 hover:bg-surface-100 dark:hover:bg-white/10 rounded-lg text-surface-400">
                      <X className="w-5 h-5" />
                   </button>
                </div>

                <div className="space-y-6">
                   <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-50 dark:bg-white/5 border border-surface-100 dark:border-white/10">
                      <div className="w-12 h-12 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center">
                         <Award className="w-6 h-6" />
                      </div>
                      <div>
                         <p className="text-xs text-surface-500 font-bold whitespace-nowrap">Access Level</p>
                         <p className="text-lg font-bold text-surface-900 dark:text-white uppercase">
                           {selectedAgent.role === 'platform_admin' ? 'Admin' : selectedAgent.role === 'agent' ? 'Agent' : selectedAgent.role}
                         </p>
                      </div>
                   </div>

                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-surface-50 dark:bg-white/5 border border-surface-100 dark:border-white/10">
                         <TrendingUp className="w-4 h-4 text-emerald-500 mb-2" />
                         <p className="text-xs text-surface-500 font-bold whitespace-nowrap">Status</p>
                         <p className="text-base font-bold text-emerald-500">{selectedAgent.status}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-surface-50 dark:bg-white/5 border border-surface-100 dark:border-white/10">
                         <Clock className="w-4 h-4 text-brand-500 mb-2" />
                         <p className="text-xs text-surface-500 font-bold whitespace-nowrap">Last Pulse</p>
                         <p className="text-base font-bold text-surface-900 dark:text-white">{selectedAgent.lastActive}</p>
                      </div>
                   </div>

                   <div className="p-6 rounded-xl bg-gradient-to-br from-brand-600 to-indigo-700 text-white shadow-xl shadow-brand-600/20">
                      <div className="flex items-center justify-between mb-4">
                         <div className="p-2 bg-white/10 rounded-lg">
                            <BarChart3 className="w-5 h-5" />
                         </div>
                         <div className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded tracking-tight">Activity Tracking</div>
                      </div>
                      <p className="text-xs text-white/70 font-medium">Performance monitoring is enabled</p>
                      <h2 className="text-2xl font-bold mt-2">$0.00 Volume</h2>
                   </div>

                   <div className="space-y-4">
                      <h4 className="text-xs font-bold text-surface-500 tracking-wider">User Information</h4>
                      <div className="space-y-4">
                         <div className="flex gap-4 p-3 rounded-xl bg-white/5 border border-white/5">
                            <Mail className="w-5 h-5 text-brand-400" />
                            <div className="overflow-hidden">
                               <p className="text-xs text-surface-500 font-bold">Email Address</p>
                               <p className="text-xs font-bold truncate">{selectedAgent.email}</p>
                            </div>
                         </div>
                         <div className="flex gap-4 p-3 rounded-xl bg-white/5 border border-white/5">
                            <Smartphone className="w-5 h-5 text-brand-400" />
                            <div>
                               <p className="text-xs text-surface-500 font-bold">Contact Number</p>
                               <p className="text-xs font-bold">{selectedAgent.phone}</p>
                            </div>
                         </div>
                      </div>
                   </div>
                </div>

                <div className="flex gap-3">
                   <button className="flex-1 py-3 bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl text-xs font-bold hover:bg-surface-50 dark:hover:bg-white/10 transition-colors">
                      Logs
                   </button>
                   <button 
                    onClick={() => window.open(`mailto:${selectedAgent.email}`, '_self')}
                    className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-brand-600/10"
                   >
                      Email
                   </button>
                </div>
             </div>
           ) : (
             <div className="glass-card p-12 text-center space-y-4 border-dashed opacity-60">
                <BarChart3 className="w-12 h-12 text-surface-300 mx-auto" />
                <p className="text-sm font-bold text-surface-500">Select a user to view their profile details.</p>
             </div>
           )}
        </div>
      </div>

      {/* Add User Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-10 animate-in fade-in duration-300">
           <div className="absolute inset-0 bg-surface-950/60 backdrop-blur-md" onClick={() => {
              if (!isRegistering) {
                 setIsAddModalOpen(false)
                 setShowSuccess(false)
              }
           }} />
           
           <div className="relative w-full max-w-md bg-white dark:bg-[#0d102a] rounded-[2.5rem] shadow-3xl p-10 border border-white/5 animate-in zoom-in-95 duration-300">
              {!showSuccess ? (
                <>
                  <div className="mb-8">
                     <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center text-brand-500 mb-6">
                        <UserPlus className="w-7 h-7" />
                     </div>
                     <h2 className="text-2xl font-bold text-surface-900 dark:text-white tracking-tight">Add New User</h2>
                     <p className="text-xs text-surface-500 font-bold tracking-wider mt-1 ">Register a new platform member</p>
                  </div>
                  
                  <div className="space-y-5 mb-10">
                     <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-surface-500 tracking-wider ml-1">Full Name</label>
                        <input 
                           type="text" 
                           placeholder="John Doe" 
                           value={newStaff.name}
                           onChange={(e) => setNewStaff({...newStaff, name: e.target.value})}
                           className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-brand-500/50 text-surface-900 dark:text-white font-bold text-sm transition-all" 
                        />
                     </div>
                     
                     <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-surface-500 tracking-wider ml-1">Email Address</label>
                        <input 
                           type="email" 
                           placeholder="user@elitepay.io" 
                           value={newStaff.email}
                           onChange={(e) => setNewStaff({...newStaff, email: e.target.value})}
                           className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-brand-500/50 text-surface-900 dark:text-white font-bold text-sm transition-all" 
                        />
                     </div>

                     <div className="space-y-1.5">
                        <div className="flex items-center justify-between px-1">
                           <label className="text-[10px] font-bold text-surface-500 tracking-wider">Access Password</label>
                           <span className="text-[9px] font-bold text-brand-400">Optional / Auto-gen</span>
                        </div>
                        <div className="relative">
                           <input 
                              type={showPassword ? "text" : "password"} 
                              placeholder="Leave blank for auto-generation" 
                              value={newStaff.password}
                              onChange={(e) => setNewStaff({...newStaff, password: e.target.value})}
                              className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-2xl px-5 py-4 pr-12 outline-none focus:ring-2 focus:ring-brand-500/50 text-surface-900 dark:text-white font-bold text-sm transition-all" 
                           />
                           <button 
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-500 hover:text-white p-1"
                           >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                           </button>
                        </div>
                     </div>

                     <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-surface-500 tracking-wider ml-1">Assigned Role</label>
                        <select 
                           value={newStaff.role}
                           onChange={(e) => setNewStaff({...newStaff, role: e.target.value})}
                           className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-brand-500/50 text-surface-900 dark:text-white font-bold text-sm appearance-none cursor-pointer"
                        >
                           <option value="platform_admin" className="bg-surface-900">Admin</option>
                           <option value="agent" className="bg-surface-900">Agent</option>
                        </select>
                        {newStaff.role === 'agent' && (
                          <p className="text-[11px] text-surface-500 mt-2 font-medium">
                            Agents can generate and share payment links, but cannot withdraw funds.
                          </p>
                        )}
                     </div>
                  </div>

                  <div className="flex gap-4">
                     <button 
                        onClick={() => setIsAddModalOpen(false)} 
                        className="flex-1 py-4 border border-surface-200 dark:border-white/10 rounded-2xl text-[10px] font-bold text-surface-500 hover:bg-surface-50 dark:hover:bg-white/5 transition-all"
                     >
                        Cancel
                     </button>
                     <button 
                        onClick={handleRegister}
                        disabled={isRegistering || !newStaff.name || !newStaff.email}
                        className="flex-1 py-4 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-2xl text-[10px] font-bold shadow-xl shadow-brand-600/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                     >
                        {isRegistering && <Loader2 className="w-4 h-4 animate-spin" />}
                        {isRegistering ? 'Registering...' : 'Register User'}
                     </button>
                  </div>
                </>
              ) : (
                <div className="text-center">
                   <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 mx-auto mb-8 shadow-2xl shadow-emerald-500/20">
                      <ShieldCheck className="w-10 h-10 animate-pulse" />
                   </div>
                   <h2 className="text-2xl font-bold text-white tracking-tight">User Registered!</h2>
                   <p className="text-xs text-surface-500 font-bold mt-2">Credentials Generated Successfully</p>

                   <div className="mt-8 p-6 rounded-3xl bg-white/5 border border-white/5 space-y-4 text-left">
                      <div className="space-y-1">
                         <p className="text-[10px] font-bold text-brand-400">Login Email</p>
                         <div className="flex items-center justify-between font-mono text-sm text-white bg-black/20 p-3 rounded-xl border border-white/5">
                            {newStaff.email}
                         </div>
                      </div>
                      <div className="space-y-1">
                         <p className="text-[10px] font-bold text-brand-400">Access Password</p>
                         <div className="flex items-center justify-between font-mono text-sm text-white bg-black/20 p-3 rounded-xl border border-white/5">
                            {newStaff.password}
                         </div>
                      </div>
                   </div>

                   <div className="mt-8 grid grid-cols-1 gap-3">
                      <button 
                        onClick={copyToClipboard}
                        className="w-full py-4 bg-white text-brand-950 rounded-2xl text-[10px] font-bold transition-all active:scale-95 flex items-center justify-center gap-2"
                      >
                         {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                         {copied ? 'Copied' : 'Copy Credentials'}
                      </button>
                      <button 
                         onClick={() => {
                            setShowSuccess(false)
                            setIsAddModalOpen(false)
                            setNewStaff({ name: '', email: '', password: '', region: 'International', role: 'platform_admin' })
                         }}
                         className="w-full py-4 text-surface-500 font-bold text-[10px] tracking-widest hover:text-white transition-colors"
                      >
                         Done, close modal
                      </button>
                   </div>
                </div>
              )}
           </div>
        </div>
      )}
    </div>
  )
}
