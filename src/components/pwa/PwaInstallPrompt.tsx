import { useCallback, useEffect, useState } from 'react'
import { Download, Share, X } from 'lucide-react'

const DISMISS_KEY = 'elite_pay_pwa_install_dismissed'

function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/**
 * Chrome/Edge: native install prompt. Safari: hint for “Add to Home Screen”.
 */
export function PwaInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(DISMISS_KEY) === '1')
  const [showIosHint, setShowIosHint] = useState(false)

  const alreadyInstalled = isStandaloneDisplay()

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  }, [])

  const dismiss = useCallback(() => {
    sessionStorage.setItem(DISMISS_KEY, '1')
    setDismissed(true)
    setDeferred(null)
    setShowIosHint(false)
  }, [])

  const install = useCallback(async () => {
    if (!deferred) return
    await deferred.prompt()
    await deferred.userChoice
    setDeferred(null)
  }, [deferred])

  if (dismissed || alreadyInstalled) return null

  // Chromium install banner
  if (deferred) {
    return (
      <div
        className="fixed bottom-4 left-4 right-4 z-[300] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-[#0d102a]/95 p-4 shadow-2xl backdrop-blur-md md:left-auto md:right-6 md:mx-0"
        role="dialog"
        aria-label="Install app"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/20 text-brand-400">
          <Download className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-white">Install Elite Pay</p>
          <p className="text-xs text-surface-400">Open faster from your home screen</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={install}
            className="rounded-lg bg-brand-600 px-3 py-2 text-xs font-bold tracking-wide text-white hover:bg-brand-500"
          >
            Install
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="rounded-lg p-2 text-surface-400 hover:bg-white/5 hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    )
  }

  // iOS Safari — no beforeinstallprompt
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
  if (isIos && !showIosHint) {
    return (
      <div className="fixed bottom-4 left-4 right-4 z-[300] mx-auto flex max-w-md justify-center md:left-auto md:right-6 md:mx-0">
        <button
          type="button"
          onClick={() => setShowIosHint(true)}
          className="rounded-full border border-white/10 bg-[#0d102a]/90 px-4 py-2 text-xs font-bold tracking-wide text-brand-300 backdrop-blur-md hover:bg-white/5"
        >
          Add to Home Screen
        </button>
      </div>
    )
  }

  if (isIos && showIosHint) {
    return (
      <div className="fixed bottom-4 left-4 right-4 z-[300] mx-auto max-w-md rounded-2xl border border-white/10 bg-[#0d102a]/95 p-4 shadow-2xl backdrop-blur-md md:left-auto md:right-6 md:mx-0">
        <div className="mb-2 flex items-start justify-between gap-2">
          <p className="text-sm font-bold text-white">Install on iPhone</p>
          <button type="button" onClick={dismiss} className="text-surface-400 hover:text-white" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="flex items-start gap-2 text-xs text-surface-300">
          <Share className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden />
          Tap <strong className="text-white">Share</strong>, then <strong className="text-white">Add to Home Screen</strong>.
        </p>
      </div>
    )
  }

  return null
}
