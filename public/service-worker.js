const VERSION = 'pickem-v2'
const SHELL = [ '/', '/offline', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png' ]
self.addEventListener('install', event => event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting())))
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== VERSION).map(key => caches.delete(key)))).then(() => self.clients.claim())))
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) {
    if (/images\.(unsplash|pandascore)\.com/.test(url.hostname)) event.respondWith(caches.open(VERSION).then(async cache => (await cache.match(request)) || fetch(request).then(response => { if (response.ok || response.type === 'opaque') cache.put(request, response.clone()); return response })))
    return
  }
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) void caches.open(VERSION).then(cache => cache.put(request, response.clone()))
      return response
    }).catch(async () => (await caches.match(request)) || Response.json({ error: 'You are offline. Reconnect to refresh match data.' }, { status: 503 })))
    return
  }
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      const copy = response.clone()
      void caches.open(VERSION).then(cache => Promise.all([cache.put(request, copy), cache.put('/', copy)]))
      return response
    }).catch(async () => {
      const cached = await caches.match(request)
      if (cached) return cached
      if (url.pathname === '/offline') return (await caches.match('/')) || Response.error()
      return Response.redirect(new URL('/offline', self.location.origin), 302)
    }))
    return
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => { if (response.ok) void caches.open(VERSION).then(cache => cache.put(request, response.clone())); return response })))
})
