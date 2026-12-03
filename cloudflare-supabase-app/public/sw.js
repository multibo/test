/* Offline support: caches the app shell and static files only. Personal data (server functions, /api) is never cached.
   Also shows push notifications (rent reminders, receipts, repair updates) and opens the right screen when tapped. */
const CACHE = 'pos-v2'
const SHELL = ['/welcome', '/manifest.webmanifest', '/theme-boot.js', '/icons/icon.svg', '/icons/icon-192.png', '/img/welcome-hero.svg']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/_serverFn')) return

  // Hashed build assets, fonts and icons: cache first.
  if (/^\/(assets|icons|img)\//.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()))
            return res
          }),
      ),
    )
    return
  }

  // Pages: always go to the network (they contain personal data); offline, show the cached sign-in shell.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('/welcome').then((r) => r || Response.error())))
  }
})

self.addEventListener('push', (e) => {
  let data = {}
  try {
    data = e.data ? e.data.json() : {}
  } catch {
    data = { title: 'pOS', body: e.data ? e.data.text() : '' }
  }
  e.waitUntil(
    self.registration.showNotification(data.title || 'pOS', {
      body: data.body || '',
      icon: '/icons/icon-192.png',
      badge: '/icons/monochrome-512.png',
      tag: data.tag || undefined,
      data: { link: data.link || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const link = new URL((e.notification.data && e.notification.data.link) || '/', location.origin).href
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      const open = wins.find((w) => w.url.startsWith(location.origin))
      if (open) return open.navigate(link).then((w) => (w || open).focus())
      return self.clients.openWindow(link)
    }),
  )
})
