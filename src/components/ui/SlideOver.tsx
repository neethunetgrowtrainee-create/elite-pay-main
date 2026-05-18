import React, { useEffect } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SlideOverProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

export function SlideOver({ isOpen, onClose, title, children }: SlideOverProps) {
  // Use a ref to track if we've already handled the overflow to avoid redundant calls
  const isOpenRef = React.useRef(isOpen)

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex justify-end overflow-hidden">
      {/* Overlay with blur */}
      <div 
        className="fixed inset-0 bg-surface-950/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-300"
        onClick={onClose}
      />
      
      {/* Dynamic Slide-in Panel */}
      <div 
        className={cn(
          "relative w-full max-w-lg bg-white dark:bg-[#0d102a] shadow-[0_0_50px_rgba(0,0,0,0.3)] border-l border-white/10 flex flex-col h-full animate-in slide-in-from-right duration-300 ease-out z-[110]"
        )}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-surface-200 dark:border-white/10">
          <h2 className="text-xl font-bold text-surface-900 dark:text-white tracking-tight">{title}</h2>
          <button 
            onClick={onClose}
            className="p-2.5 rounded-2xl hover:bg-surface-100 dark:hover:bg-white/5 text-surface-500 hover:text-white transition-all active:scale-90"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
           {children}
        </div>
      </div>
    </div>
  )
}
