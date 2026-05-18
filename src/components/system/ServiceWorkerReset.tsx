import { useEffect } from 'react'

const CLEANUP_KEY = 'elitepayx_sw_cleanup_v2'
const RELOAD_KEY = 'elitepayx_sw_cleanup_reload_v2'

/**
 * Removes legacy service workers and their caches so new frontend deploys
 * stop serving stale app shells to existing users.
 */
export function ServiceWorkerReset() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.localStorage.getItem(CLEANUP_KEY) === 'done') return

    const run = async () => {
      let changed = false

      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations()
        if (registrations.length > 0) {
          await Promise.all(
            registrations.map(async (registration) => {
              const ok = await registration.unregister()
              if (ok) changed = true
            }),
          )
        }
      }

      if ('caches' in window) {
        const cacheNames = await window.caches.keys()
        const targets = cacheNames.filter((name) =>
          /workbox|precache|runtime|googlefonts|gfonts|vite-pwa/i.test(name),
        )
        if (targets.length > 0) {
          await Promise.all(
            targets.map(async (name) => {
              const ok = await window.caches.delete(name)
              if (ok) changed = true
            }),
          )
        }
      }

      window.localStorage.setItem(CLEANUP_KEY, 'done')
      if (changed && !window.sessionStorage.getItem(RELOAD_KEY)) {
        window.sessionStorage.setItem(RELOAD_KEY, 'done')
        window.location.reload()
      }
    }

    void run()
  }, [])

  return null
}
