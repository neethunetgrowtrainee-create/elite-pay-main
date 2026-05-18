import { useState } from 'react'
import { X, Building2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AddPlatformModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function AddPlatformModal({ isOpen, onClose, onSuccess }: AddPlatformModalProps) {
  const [name, setName] = useState('')
  const [platformKey, setPlatformKey] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setTimeout(() => {
      setIsLoading(false)
      onSuccess()
    }, 1000)
  }

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity animate-fade-in"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md glass-card bg-white dark:bg-[#0d1137] shadow-2xl animate-scale-in">
          <div className="flex items-center justify-between px-6 py-4 border-b border-surface-200 dark:border-white/10">
            <h2 className="text-lg font-semibold text-surface-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-brand-500" />
              Add Platform
            </h2>
            <button 
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5 text-surface-500" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-surface-500 mb-1.5">Platform Type</label>
              <select
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-surface-200 dark:border-white/10 bg-surface-50 dark:bg-white/5 text-surface-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors cursor-pointer"
              >
                <option value="">Select Platform...</option>
                <option value="Custom">Custom Platform</option>
                <option value="Private">Private Node</option>
                <option value="Enterprise">Enterprise Gateway</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-surface-500 mb-1.5">Platform Secret Key</label>
              <input
                type="password"
                value={platformKey}
                onChange={(e) => setPlatformKey(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-surface-200 dark:border-white/10 bg-surface-50 dark:bg-white/5 text-surface-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors"
                placeholder="sk_..."
              />
            </div>

            <div className="pt-4 flex gap-3">
              <button 
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-surface-200 dark:border-white/10 rounded-lg text-sm font-semibold hover:bg-surface-50 dark:hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit"
                disabled={isLoading || !name || !platformKey}
                className="flex-1 px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-semibold hover:bg-brand-700 shadow-lg shadow-brand-500/25 transition-colors disabled:opacity-50 flex items-center justify-center"
              >
                {isLoading ? (
                  <span className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  'Connect'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
