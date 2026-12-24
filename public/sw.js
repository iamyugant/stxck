// Keeps the app opening without a connection. Market data and anything under /api is never cached.
const CACHE = 'stxck-v1'
const SHELL = ['/', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(SHELL)
      // The built files the page points at, so the first offline launch has them too.
      const html = await (await cache.match('/')).text()
      await cache.addAll([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]))
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})

async function fromNetwork(request, key = request) {
  const response = await fetch(request)
  if (response.ok) (await caches.open(CACHE)).put(key, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api')) return
  if (request.mode === 'navigate') {
    // Every address is the same page. Take the newest, and fall back to the saved one offline.
    event.respondWith(fromNetwork(request, '/').catch(() => caches.match('/')))
    return
  }
  // Built files carry a hash in their name, so a saved copy is never stale.
  event.respondWith(caches.match(request).then((hit) => (hit && url.pathname.startsWith('/assets/') ? hit : fromNetwork(request).catch(() => hit || Response.error()))))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: 'window' })
      if (open) return open.focus()
      return self.clients.openWindow('/app/portfolio')
    })(),
  )
})
