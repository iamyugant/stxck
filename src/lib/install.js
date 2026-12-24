// Installing to the home screen. Android and desktop Chrome offer a prompt that has to be kept
// from the moment it fires; iOS has no prompt, so there the person is told where the button is.
import { useSyncExternalStore } from 'react'

let deferred = null
const listeners = new Set()
const changed = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e
    changed()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    changed()
  })
}

const subscribe = (cb) => (listeners.add(cb), () => listeners.delete(cb))

export function useInstall() {
  const canPrompt = useSyncExternalStore(subscribe, () => Boolean(deferred))
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  return {
    standalone,
    ios,
    canPrompt,
    available: !standalone && (canPrompt || ios),
    install: async () => {
      if (!deferred) return
      deferred.prompt()
      await deferred.userChoice
      deferred = null
      changed()
    },
  }
}

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

/** Android only shows notifications through the service worker, so prefer it. */
export async function showSystemNotification(title, body, tag) {
  const options = { body, tag, icon: '/icon-192.png', badge: '/icon-192.png' }
  try {
    const worker = await navigator.serviceWorker?.getRegistration()
    if (worker) await worker.showNotification(title, options)
    else new Notification(title, options)
  } catch {
    /* the browser refused; the in-app notice already says it */
  }
}
