import { Link } from 'react-router-dom'
import { ArrowLeft, SearchX } from 'lucide-react'

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0e27] flex flex-col items-center justify-center p-4">
      <div className="text-center max-w-md animate-fade-in">
        <div className="w-20 h-20 rounded-2xl bg-surface-100 dark:bg-white/5 flex items-center justify-center mx-auto mb-6 transform -rotate-12 inset-0">
          <SearchX className="w-10 h-10 text-surface-400" />
        </div>
        <h1 className="text-6xl font-extrabold text-surface-900 dark:text-white tracking-tight mb-4">
          404
        </h1>
        <h2 className="text-xl font-semibold text-surface-900 dark:text-white mb-2">
          Page not found
        </h2>
        <p className="text-surface-500 dark:text-surface-400 mb-8">
          Sorry, we couldn't find the page you're looking for. It might have been moved or removed.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-xl shadow-brand-500/25 transition-all group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to homeostasis
        </Link>
      </div>
    </div>
  )
}
