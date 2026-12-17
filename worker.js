// build.js prepends release and files. Do not replace a working set with a partial download.
const prefix = 'divinity-games-v1-'
const cacheName = prefix + release
const paths = new Set(files)
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    const requests = files.map(path => new Request(path, {cache:'no-cache',redirect:'error'}))
    await cache.addAll(requests)
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const obsolete = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName)
    await Promise.all(obsolete.map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})
// Updates normally wait for all windows to close. Only the title screen can opt in early.
self.addEventListener('message', event => {
  if (event.data === 'APPLY_UPDATE') event.waitUntil(self.skipWaiting())
  if (event.data === 'CHECK_OFFLINE') {
    event.waitUntil((async () => {
      const keys = await (await caches.open(cacheName)).keys()
      const stored = new Set(keys.map(request => new URL(request.url).pathname))
      event.ports[0].postMessage(files.every(path => stored.has(path)))
    })())
  }
})
self.addEventListener('fetch', event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range')) return
  const path = url.pathname === '/' ? '/index.html' : url.pathname
  if (!paths.has(path) || (url.search && path !== "/index.html")) return
  event.respondWith((async () => {
    // Ignore launch parameters for the shell only. The page reads them from location.
    const cached = await caches.match(path, {cacheName})
    return cached || fetch(req)
  })())
})
