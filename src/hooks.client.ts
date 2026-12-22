import { dev } from '$app/environment'

// Keep registration independent of the current route. WebKit can interrupt a
// script fetch during rapid navigation, even while the old worker is active.
export function init() {
  if (dev || !('serviceWorker' in navigator)) return
  async function register(retry = true) {
    try {
      await navigator.serviceWorker.register('/service-worker.js')
    } catch {
      if (!retry) {
        console.warn('KatzenHerz service worker registration failed')
        return
      }
      const again = () => void register(false)
      if (!navigator.onLine) window.addEventListener('online', again, { once: true })
      else {
        const timer = window.setTimeout(again, 1000)
        window.addEventListener('pagehide', () => clearTimeout(timer), { once: true })
      }
    }
  }
  if (document.readyState === 'complete') void register()
  else window.addEventListener('load', () => void register(), { once: true })
}
