// Enhanced Service Worker for PWA Features
const STATIC_CACHE = 'koperasi-static-v3';
const DYNAMIC_CACHE = 'koperasi-dynamic-v3';
// Explicit legacy cache names (previous naming schemes) plus current prefixes.
// Keep this list narrow — only names that belong to this app — to avoid
// deleting unrelated caches that happen to share a prefix.
const LEGACY_CACHES = [
  'koperasi-v1.0.1', 'static-v1.0.1', 'dynamic-v1.0.1',
  'koperasi-v1.0.3', 'static-v1.0.3', 'dynamic-v1.0.3',
];
const APP_CACHE_PREFIXES = ['koperasi-static-v', 'koperasi-dynamic-v'];

self.__WB_MANIFEST;

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
];

// Install — cache static assets; skip skipWaiting so a loaded tab is never
// involuntarily interrupted. Activation is triggered from the main thread
// (SKIP_WAITING message) only when the app is safe to reload.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      Promise.allSettled(
        STATIC_ASSETS.map((url) =>
          fetch(url, { cache: 'reload' }).then((response) => {
            if (response.ok) return cache.put(url, response);
            console.warn('SW: skip non-ok asset', url, response.status);
          })
        )
      )
    )
  );
});

// Activate — delete every stale versioned app cache, then claim clients so
// this worker handles fetches in the same page load after activation.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((name) => {
            const isLegacy = LEGACY_CACHES.includes(name);
            const isVersioned = APP_CACHE_PREFIXES.some((p) => name.startsWith(p));
            const isStale = (isLegacy || isVersioned) && name !== STATIC_CACHE && name !== DYNAMIC_CACHE;
            if (isStale) {
              console.log('SW: deleting stale cache:', name);
              return caches.delete(name);
            }
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

// Fetch — bypass development origins entirely to prevent stale Vite assets.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET and non-http schemes.
  if (request.method !== 'GET' || !url.protocol.startsWith('http')) return;

  // Bypass the cache layer completely in development (localhost / non-443 port).
  const isDevelopment =
    self.location.hostname === 'localhost' ||
    self.location.hostname === '127.0.0.1' ||
    self.location.hostname === '[::1]' ||
    (self.location.port !== '' && self.location.port !== '443');
  if (isDevelopment) return;

  // Keep authenticated API and push requests out of service-worker caches.
  if (
    url.pathname === '/api' || url.pathname.startsWith('/api/') ||
    url.pathname === '/push' || url.pathname.startsWith('/push/')
  ) return;

  // Handle only same-origin requests; leave cross-origin to the browser.
  if (url.origin !== self.location.origin) return;

  if (
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    url.pathname.endsWith('.html') ||
    request.headers.get('accept')?.includes('text/html')
  ) {
    event.respondWith(navigationFallback(request));
  } else if (STATIC_ASSETS.includes(url.pathname)) {
    event.respondWith(cacheFirst(request));
  } else if (['script', 'style', 'font'].includes(request.destination)) {
    event.respondWith(networkFirstAsset(request));
  }
});

// Cache-first strategy for static assets.
async function cacheFirst(request) {
  let cache;
  try {
    cache = await caches.open(STATIC_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
  } catch (err) {
    console.warn('SW: static cache unavailable:', err);
    cache = null;
  }
  try {
    const response = await fetch(request);
    if (response.ok && cache) {
      try { await cache.put(request, response.clone()); } catch (e) { console.warn('SW: cache put failed:', e); }
    }
    return response;
  } catch (err) {
    console.error('SW: cacheFirst fetch failed:', err);
    return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
  }
}

// Network-first for navigation — SPA shell fallback when offline.
async function navigationFallback(request) {
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    const url = new URL(request.url);
    if (
      response.ok &&
      (url.pathname === '/' || url.pathname === '/index.html') &&
      response.headers.get('content-type')?.includes('text/html')
    ) {
      try {
        const cache = await caches.open(STATIC_CACHE);
        await cache.put('/index.html', response.clone());
      } catch (e) { console.warn('SW: shell cache update failed:', e); }
    }
    return response;
  } catch (err) {
    console.warn('SW: navigation offline, serving shell:', err);
    try {
      const cache = await caches.open(STATIC_CACHE);
      const cached = await cache.match('/index.html') || await cache.match('/');
      if (cached) return cached;
    } catch (e) { console.warn('SW: shell cache unavailable:', e); }
    return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
  }
}

// Network-first for scripts, styles, and fonts; serve cache offline.
async function networkFirstAsset(request) {
  let cache;
  try {
    cache = await caches.open(DYNAMIC_CACHE);
  } catch (err) {
    console.warn('SW: asset cache unavailable:', err);
  }
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (response.ok && cache) {
      try { await cache.put(request, response.clone()); } catch (e) { console.warn('SW: asset cache put failed:', e); }
    }
    return response;
  } catch (err) {
    console.warn('SW: asset fetch failed:', err);
    if (cache) {
      const cached = await cache.match(request);
      if (cached) return cached;
    }
    return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
  }
}

// Background sync.
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') event.waitUntil(doBackgroundSync());
});
async function doBackgroundSync() { /* handle queued offline actions */ }

// Push notifications.
self.addEventListener('push', (event) => {
  if (!event.data) return;
  const rawText = event.data.text();
  let title = 'Koperasi PUS';
  let options = {
    icon: '/assets/icons/PUSlogo.png',
    badge: '/assets/icons/PUSlogo.png',
    vibrate: [100, 50, 100],
    data: { url: '/' },
    actions: [
      { action: 'explore', title: 'Buka', icon: '/assets/icons/PUSlogo.png' },
      { action: 'close', title: 'Tutup', icon: '/assets/icons/PUSlogo.png' },
    ],
  };
  try {
    const data = JSON.parse(rawText);
    title = data.title || title;
    options.body = data.body || options.body;
    options.data = { url: data.url || '/' };
  } catch (_) {
    options.body = rawText;
  }
  event.waitUntil(self.registration.showNotification(title, options));
});

// Notification click.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'close') return;
  const targetUrl = event.notification.data?.url || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});

// Message handler — receive SKIP_WAITING from the registration module.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
