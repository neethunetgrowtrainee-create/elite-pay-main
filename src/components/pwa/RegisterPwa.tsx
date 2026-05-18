import { useEffect } from 'react'
import { registerSW } from 'virtual:pwa-register'
import toast from 'react-hot-toast'

/**
 * Registers the Vite PWA service worker (production + dev when devOptions.enabled).
 */
export function RegisterPwa() {
  useEffect(() => {
    const updateSW = registerSW({
      onNeedRefresh() {
        toast(
          (t) => (
            <div className="flex flex-col gap-2 text-sm">
              <p className="font-semibold text-surface-900 dark:text-white">New version available</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white"
                  onClick={() => {
                    updateSW(true)
                    toast.dismiss(t.id)
                  }}
                >
                  Reload
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-surface-200 px-3 py-1.5 text-xs font-medium dark:border-white/10"
                  onClick={() => toast.dismiss(t.id)}
                >
                  Later
                </button>
              </div>
            </div>
          ),
          { duration: Infinity },
        )
      },
      onOfflineReady() {
        toast.success('App ready for offline use', { duration: 3500 })
      },
    })
    return () => {
      /* registerSW has no teardown */
    }
  }, [])

  return null
}
