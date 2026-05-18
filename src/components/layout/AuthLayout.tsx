import { Outlet, Link } from 'react-router-dom'
import { Zap } from 'lucide-react'

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0e27] flex relative overflow-hidden text-surface-900 dark:text-white">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="absolute top-1/2 -right-40 w-96 h-96 rounded-full bg-purple-500/10 blur-3xl transform -translate-y-1/2" />
        <div className="absolute bottom-0 left-1/2 w-full h-px bg-gradient-to-r from-transparent via-brand-500/20 to-transparent transform -translate-x-1/2" />
      </div>

      <div className="relative w-full max-w-sm mx-auto flex flex-col justify-center min-h-screen px-4 py-12 animate-fade-in">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-8 hover:opacity-80 transition-opacity">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-lg shadow-brand-500/20 bg-surface-950">
              <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" />
            </div>
            <span className="text-xl font-bold tracking-tight">ElitePayX</span>
          </div>
        </Link>

        <div className="glass-card p-8 shadow-xl shadow-brand-500/5 backdrop-blur-2xl">
          <Outlet />
        </div>

        <p className="mt-8 text-center text-xs text-surface-500 dark:text-surface-400">
          © 2026 ElitePayX Inc. All rights reserved.
        </p>
      </div>
    </div>
  )
}
