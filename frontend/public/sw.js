// Cache only the public notice. No account, API, invitation, photo or game HTML belongs here.
const namespace = 'petals-offline-notice-'
const version = namespace + '1'
const assets = new Map([
  ['/offline.html', 'text/html'],
  ['/offline.css', 'text/css'],
  ['/plum-app.svg', 'image/svg+xml'],
])
const pages = new Set(['/', '/chat', '/games', '/quests', '/story', '/wardrobe', '/diary',
  '/shop', '/outing', '/garden', '/kitchen', '/work', '/album', '/collection'])

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const files = await Promise.all([...assets].map(async ([path, mime]) => {
      const response = await fetch(path, { cache: 'no-store', credentials: 'omit', redirect: 'error' })
      if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== mime) {
        throw new Error('Invalid offline asset')
      }
      return [path, response]
    }))
    const cache = await caches.open(version)
    await Promise.all(files.map(([key, response]) => cache.put(key, response)))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(namespace) && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.search) return
  const path = url.pathname
  if (assets.has(path)) {
    event.respondWith(caches.match(path, { cacheName: version }).then(cached => cached || fetch(request)))
  } else if (request.mode === 'navigate' && pages.has(path)) {
    event.respondWith(fetch(request).catch(async error => {
      const page = await caches.match('/offline.html', { cacheName: version })
      if (page) return page
      throw error
    }))
  }
})
