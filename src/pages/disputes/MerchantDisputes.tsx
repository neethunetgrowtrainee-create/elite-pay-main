import { useState, useMemo, useEffect, useRef } from 'react'
import { 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ShieldAlert, 
  FileText, 
  Search, 
  Filter, 
  ArrowUpRight,
  ChevronRight,
  Upload,
  MessageSquare,
  Loader2,
  Gavel,
  Eye
} from 'lucide-react'
import { cn, formatCurrency, formatDate, getStatusColor } from '@/lib/utils'
import { disputesApi } from '@/services/api'

export function MerchantDisputes() {
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedDispute, setSelectedDispute] = useState<any | null>(null)
  const [disputes, setDisputes] = useState<any[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [adminNote, setAdminNote] = useState('')
  const [processing, setProcessing] = useState(false)

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('elite_pay_user') || '{}')
    } catch {
      return {}
    }
  }, [])

  const canResolve = ['super_admin', 'agent'].includes(user.role)

  const handleReview = async () => {
    if (!selectedDispute || !adminNote) return
    try {
      setProcessing(true)
      await disputesApi.review(selectedDispute.dispute_id, adminNote)
      await fetchDisputes()
      const updated = disputes.find(d => d.dispute_id === selectedDispute.dispute_id)
      setSelectedDispute(updated)
    } catch (err) {
      console.error('Review failed', err)
    } finally {
      setProcessing(false)
    }
  }

  const handleResolve = async (resolution: 'RESOLVED' | 'REJECTED') => {
    if (!selectedDispute) return
    try {
      setProcessing(true)
      await disputesApi.resolve(selectedDispute.dispute_id, resolution, adminNote)
      await fetchDisputes()
      setSelectedDispute(null)
      setAdminNote('')
    } catch (err) {
      console.error('Resolution failed', err)
    } finally {
      setProcessing(false)
    }
  }

  useEffect(() => {
    fetchDisputes()
  }, [])

  const [errorMessage, setErrorMessage] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [newDispute, setNewDispute] = useState({ paymentId: '', reason: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleCreateDispute = async (e: React.FormEvent) => {
    e.preventDefault()
    const user = JSON.parse(localStorage.getItem('elite_pay_user') || '{}')
    const platformId = localStorage.getItem('elite_pay_platform_id') || user.platform_id
    
    if (!newDispute.paymentId || !newDispute.reason) return

    try {
      setIsSubmitting(true)
      await disputesApi.create({
        paymentId: newDispute.paymentId,
        reason: newDispute.reason,
        userId: user.user_id || user.id,
        platformId: platformId
      })
      setIsCreateModalOpen(false)
      setNewDispute({ paymentId: '', reason: '' })
      await fetchDisputes()
    } catch (err: any) {
      console.error('Failed to create dispute', err)
      alert(err.response?.data?.message || 'Failed to raise dispute. Ensure Transaction ID is valid.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const fetchDisputes = async () => {
    try {
      setLoading(true)
      const res = await disputesApi.getAll()
      setDisputes(res.data)
    } catch (err) {
      console.error('Failed to fetch disputes', err)
    } finally {
      setLoading(false)
    }
  }

  const handleUploadEvidence = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!selectedDispute || !file) return
    
    try {
      setUploading(true)
      const res = await disputesApi.uploadFile(file)
      const fileUrl = res.data.url
      
      await disputesApi.addEvidence(selectedDispute.dispute_id, [fileUrl])
      await fetchDisputes()
      
      // Update local state for immediate feedback
      const updated = { ...selectedDispute, evidence_urls: [...(selectedDispute.evidence_urls || []), fileUrl] }
      setSelectedDispute(updated)
    } catch (err: any) {
      console.error('Upload failed', err)
      alert(err.response?.data?.message || 'Failed to upload file')
    } finally {
      setUploading(false)
    }
  }

  const stats = useMemo(() => {
    const active = disputes.filter(d => ['OPEN', 'UNDER_REVIEW'].includes(d.status)).length
    const payoutHeld = disputes.reduce((sum, d) => ['OPEN', 'UNDER_REVIEW'].includes(d.status) ? sum + d.amount_cents : sum, 0)
    const finalized = disputes.filter(d => ['RESOLVED', 'REJECTED'].includes(d.status))
    const resolved = finalized.filter(d => d.status === 'RESOLVED').length
    const winRate = finalized.length > 0 ? `${Math.round((resolved / finalized.length) * 100)}%` : '—'
    return {
      active,
      payoutHeld: payoutHeld / 100,
      winRate,
    }
  }, [disputes])

  const filteredDisputes = disputes.filter((d: any) => {
    const matchesSearch = d.dispute_id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          d.transaction_id.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter
    return matchesSearch && matchesStatus
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-red-500" />
            Disputes & Chargebacks
          </h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
            Manage customer disputes and provide evidence to protect your revenue.
          </p>
        </div>
        <div className="flex gap-2">
          <button 
             onClick={() => setIsCreateModalOpen(true)}
             className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold shadow-lg shadow-brand-500/20 transition-all active:scale-95"
          >
            <AlertCircle className="w-4 h-4" />
            Raise New Dispute
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-surface-100 dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-lg text-sm font-medium hover:bg-surface-200 dark:hover:bg-white/10 transition-colors">
            <FileText className="w-4 h-4" />
            Export Report
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Active Disputes', value: stats.active, icon: AlertCircle, color: 'text-amber-500' },
          { label: 'Funds Held (USD)', value: formatCurrency(stats.payoutHeld), icon: ShieldAlert, color: 'text-red-500' },
          { label: 'Merchant Win Rate', value: stats.winRate, icon: CheckCircle2, color: 'text-emerald-500' },
        ].map((stat, i) => (
          <div key={i} className="glass-card p-6 flex items-center gap-4 border border-white/5 bg-white/[0.02] rounded-2xl">
            <div className={`p-3 rounded-xl bg-surface-50 dark:bg-white/5 ${stat.color}`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-surface-500 dark:text-surface-400 tracking-wider">{stat.label}</p>
              <h3 className="text-xl font-bold text-white mt-0.5">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Card */}
      <div className="glass-card overflow-hidden bg-white/[0.02] border border-white/5 rounded-2xl">
        {/* Table Controls */}
        <div className="p-4 border-b border-surface-100 dark:border-white/5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input 
              type="text"
              placeholder="Search by ID or Transaction..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-surface-50 dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500/50 transition-all text-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-surface-400" />
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-surface-50 dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-lg px-3 py-2 text-sm outline-none cursor-pointer text-white"
            >
              <option value="ALL">All Status</option>
              <option value="OPEN">Open</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {/* Disputes Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-50/50 dark:bg-white/5 text-white">
                <th className="px-6 py-4 text-xs font-bold text-surface-500 dark:text-surface-400 tracking-widest border-b border-surface-100 dark:border-white/5">Dispute ID</th>
                <th className="px-6 py-4 text-xs font-bold text-surface-500 dark:text-surface-400 tracking-widest border-b border-surface-100 dark:border-white/5">Transaction</th>
                <th className="px-6 py-4 text-xs font-bold text-surface-500 dark:text-surface-400 tracking-widest border-b border-surface-100 dark:border-white/5">Amount</th>
                <th className="px-6 py-4 text-xs font-bold text-surface-500 dark:text-surface-400 tracking-widest border-b border-surface-100 dark:border-white/5">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-surface-500 dark:text-surface-400 tracking-widest border-b border-surface-100 dark:border-white/5">Date</th>
                <th className="px-6 py-4 text-xs font-bold text-surface-500 dark:text-surface-400 tracking-widest border-b border-surface-100 dark:border-white/5 text-right whitespace-nowrap">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100 dark:divide-white/5">
              {filteredDisputes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-surface-400 ">No disputes found representing your criteria.</td>
                </tr>
              ) : filteredDisputes.map((dispute) => (
                <tr 
                  key={dispute.dispute_id}
                  onClick={() => setSelectedDispute(dispute)}
                  className="group hover:bg-surface-50 dark:hover:bg-white/5 cursor-pointer transition-colors"
                >
                  <td className="px-6 py-4 text-sm font-bold text-surface-900 dark:text-white">
                    <div className="flex items-center gap-2">
                       {dispute.dispute_id}
                      <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-primary-500" />
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <code className="text-[11px] font-mono text-surface-500 dark:text-surface-400 bg-surface-100 dark:bg-white/10 px-1.5 py-0.5 rounded">
                       {dispute.transaction_id}
                    </code>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold dark:text-white">
                    {formatCurrency(dispute.amount_cents / 100)} <span className="text-[10px] text-surface-400">USD</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className={cn(
                      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black tracking-widest',
                      getStatusColor(dispute.status)
                    )}>
                      {dispute.status === 'OPEN' && <AlertCircle className="w-2.5 h-2.5" />}
                      {dispute.status === 'RESOLVED' && <CheckCircle2 className="w-2.5 h-2.5" />}
                      {dispute.status === 'UNDER_REVIEW' && <Clock className="w-2.5 h-2.5" />}
                      {dispute.status}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-surface-500 dark:text-surface-400">
                    {formatDate(dispute.created_at)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 text-xs font-bold text-surface-400 group-hover:text-primary-500 transition-colors">
                      {dispute.evidence_urls?.length || 0} files 
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sidebar/Drawer for Dispute Detail */}
      {selectedDispute && (
        <div 
          className="fixed inset-0 z-[60] flex justify-end animate-in fade-in duration-300"
          onClick={() => setSelectedDispute(null)}
        >
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div 
            className="relative w-full max-w-xl bg-white dark:bg-[#080a1a] shadow-2xl h-full animate-in slide-in-from-right duration-300 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-6 border-b border-surface-100 dark:border-white/5 space-y-4">
               <div className="flex items-center justify-between">
                  <div className={cn(
                    'px-2.5 py-1 rounded-full text-[10px] font-black tracking-widest',
                    getStatusColor(selectedDispute.status)
                  )}>
                    {selectedDispute.status}
                  </div>
                  <button onClick={() => setSelectedDispute(null)} className="p-2 hover:bg-surface-50 dark:hover:bg-white/10 rounded-full transition-colors text-white">
                    <FileText className="w-5 h-5 text-surface-400" />
                  </button>
               </div>
               <div>
                  <h2 className="text-2xl font-bold dark:text-white">{selectedDispute.dispute_id}</h2>
                  <p className="text-sm text-surface-500 flex items-center gap-1.5 mt-1">
                    Created on {formatDate(selectedDispute.created_at)} • Ref: {selectedDispute.transaction_id}
                  </p>
               </div>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
               <section className="space-y-4">
                  <h3 className="text-sm font-bold tracking-widest text-surface-400 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Dispute Reason
                  </h3>
                  <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/10 text-red-500 text-sm font-medium">
                    "{selectedDispute.reason}"
                  </div>
               </section>

               <section className="space-y-4">
                  <h3 className="text-sm font-bold tracking-widest text-surface-400 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Evidence Timeline
                  </h3>
                  <div className="space-y-6">
                     <div className="relative pl-6 before:absolute before:left-0 before:top-1 before:bottom-0 before:w-0.5 before:bg-surface-100 dark:before:bg-white/5">
                        <div className="absolute left-[-4px] top-1 w-2.5 h-2.5 rounded-full bg-primary-500 border-2 border-white dark:border-black" />
                        <p className="text-xs font-bold dark:text-white tracking-wider">Dispute Created</p>
                        <p className="text-[11px] text-surface-500 mt-0.5">{formatDate(selectedDispute.created_at)}</p>
                        <p className="text-xs text-surface-600 dark:text-surface-400 mt-2">Customer raised a dispute claiming product was never received.</p>
                     </div>
                     
                     <div className="relative pl-6">
                        <div className="absolute left-[-4px] top-1 w-2.5 h-2.5 rounded-full bg-surface-300 dark:bg-white/20 border-2 border-white dark:border-black" />
                        <p className="text-xs font-bold text-surface-400 tracking-wider">Awaiting Evidence</p>
                        <p className="text-xs text-surface-500 mt-2 ">Please upload proof of delivery or fulfillment to challenge this dispute.</p>
                     </div>
                  </div>
               </section>

               <section className="space-y-4">
                  <h3 className="text-sm font-bold tracking-widest text-surface-400 flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Evidence Vault ({selectedDispute.evidence_urls?.length || 0})
                  </h3>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {selectedDispute.evidence_urls?.map((url: string, i: number) => (
                      <div key={i} className="aspect-video rounded-xl bg-white/5 border border-white/10 overflow-hidden relative group">
                        <img
                          src={url}
                          alt="Evidence"
                          className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  
                  <input 
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={handleUploadEvidence}
                    accept="image/*,.pdf"
                  />
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={cn(
                      'border-2 border-dashed border-surface-200 dark:border-white/10 rounded-2xl p-10 text-center hover:border-primary-500/50 hover:bg-primary-500/5 transition-all cursor-pointer group',
                      uploading && 'opacity-50 pointer-events-none'
                    )}
                  >
                     <div className="w-12 h-12 bg-surface-50 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                        {uploading ? <Loader2 className="w-6 h-6 animate-spin text-primary-500" /> : <Upload className="w-6 h-6 text-surface-400 group-hover:text-primary-500" />}
                     </div>
                     <p className="text-sm font-bold dark:text-white">Click to Upload Evidence</p>
                     <p className="text-[11px] text-surface-400 mt-1">Submit proof of delivery to win this case.</p>
                  </div>
               </section>

               {canResolve && (
                  <section className="space-y-4 pt-8 border-t border-white/5 animate-in slide-in-from-bottom-4 duration-500">
                     <h3 className="text-sm font-bold tracking-widest text-indigo-400 flex items-center gap-2">
                       <Gavel className="w-4 h-4" />
                       Adjudication Console
                     </h3>
                     <p className="text-[10px] text-surface-500 font-bold tracking-tighter ">Administrative Decision Tools</p>
                     
                     <div className="space-y-4 mt-4">
                        <textarea 
                          value={adminNote}
                          onChange={(e) => setAdminNote(e.target.value)}
                          placeholder="Enter internal resolution notes..."
                          className="w-full h-24 p-4 rounded-xl bg-white/[0.03] border border-white/5 focus:border-brand-500/50 outline-none transition-all text-xs font-bold leading-relaxed resize-none text-white shadow-inner"
                        />
                        <div className="grid grid-cols-1 gap-2">
                           <button 
                             disabled={processing || !adminNote}
                             onClick={handleReview}
                             className="h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold text-[10px] tracking-widest hover:bg-indigo-500 hover:text-white active:scale-95 transition-all disabled:opacity-50"
                           >
                              {processing ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Move to Review'}
                           </button>
                           <div className="grid grid-cols-2 gap-2">
                              <button 
                                disabled={processing}
                                onClick={() => handleResolve('RESOLVED')}
                                className="h-12 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 font-bold text-[10px] tracking-widest hover:bg-red-500 hover:text-white active:scale-95 transition-all disabled:opacity-50"
                              >
                                 Approve (Debit Merchant)
                              </button>
                              <button 
                                disabled={processing}
                                onClick={() => handleResolve('REJECTED')}
                                className="h-12 rounded-xl border border-emerald-500/20 text-emerald-500 font-bold text-[10px] tracking-widest hover:bg-emerald-500 hover:text-white active:scale-95 transition-all disabled:opacity-50"
                              >
                                 Reject (Win)
                              </button>
                           </div>
                        </div>
                     </div>
                  </section>
               )}
            </div>

            {/* Drawer Footer */}
            <div className="p-6 border-t border-surface-100 dark:border-white/5 bg-surface-50/50 dark:bg-white/5 flex gap-3">
               <button onClick={() => setSelectedDispute(null)} className="flex-1 px-4 py-2.5 rounded-xl border border-surface-200 dark:border-white/10 text-sm font-bold dark:text-white hover:bg-surface-50 dark:hover:bg-white/5 transition-colors">
                  Close Detail
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Dispute Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-surface-950/60 backdrop-blur-md" onClick={() => !isSubmitting && setIsCreateModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white dark:bg-[#0d102a] rounded-3xl shadow-3xl p-8 border border-white/5 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-8">
               <h2 className="text-xl font-bold text-white flex items-center gap-2">
                 <ShieldAlert className="w-5 h-5 text-red-500" />
                 Raise New Dispute
               </h2>
               <button onClick={() => setIsCreateModalOpen(false)} className="text-surface-400 hover:text-white">
                 <Search className="w-5 h-5" /> {/* Using search icon as placeholder for X if needed or just a button */}
               </button>
            </div>

            <form onSubmit={handleCreateDispute} className="space-y-6">
               <div className="space-y-2">
                  <label className="text-[10px] font-black text-surface-500 tracking-widest ml-1">Transaction ID</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                    value={newDispute.paymentId}
                    onChange={(e) => setNewDispute({...newDispute, paymentId: e.target.value})}
                    className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-500/50 text-white font-medium"
                  />
               </div>

               <div className="space-y-2">
                  <label className="text-[10px] font-black text-surface-500 tracking-widest ml-1">Reason for Dispute</label>
                  <select 
                    required
                    value={newDispute.reason}
                    onChange={(e) => setNewDispute({...newDispute, reason: e.target.value})}
                    className="w-full bg-white dark:bg-white/5 border border-surface-200 dark:border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-500/50 text-white font-medium appearance-none"
                  >
                    <option value="" className="bg-surface-900">Select a reason...</option>
                    <option value="FRAUDULENT" className="bg-surface-900">Fraudulent - Transaction not authorized</option>
                    <option value="NOT_RECEIVED" className="bg-surface-900">Product/Service not received</option>
                    <option value="NOT_AS_DESCRIBED" className="bg-surface-900">Not as described or defective</option>
                    <option value="DUPLICATE" className="bg-surface-900">Duplicate charge</option>
                    <option value="REFUND_NOT_PROCESSED" className="bg-surface-900">Refund not processed</option>
                    <option value="OTHER" className="bg-surface-900">Other / Manual Investigation</option>
                  </select>
               </div>

               <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="flex-1 py-3 border border-surface-200 dark:border-white/10 rounded-xl font-bold text-[10px] tracking-widest text-surface-500 hover:bg-surface-50 dark:hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl font-bold text-[10px] tracking-widest shadow-lg shadow-brand-500/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Raise Dispute'}
                  </button>
               </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
