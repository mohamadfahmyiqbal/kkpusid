// Enhanced Service Worker for PWA Features
const STATIC_CACHE = 'koperasi-static-v2';
const DYNAMIC_CACHE = 'koperasi-dynamic-v2';
const LEGACY_CACHES = ['koperasi-v1.0.1', 'static-v1.0.1', 'dynamic-v1.0.1'];

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/assets/icons/PUSlogo.png',
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('Service Worker: Installing...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('Service Worker: Caching static assets');
        return cache.addAll(STATIC_ASSETS.map((asset) =>
          new Request(new URL(asset, self.location.origin), { cache: 'reload' })
        ));
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker: Activating...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            const owned = LEGACY_CACHES.includes(cacheName) ||
              cacheName.startsWith('koperasi-static-v') ||
              cacheName.startsWith('koperasi-dynamic-v');
            if (owned && cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log('Service Worker: Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests and non-http/https schemes (e.g. chrome-extension://, data:)
  if (request.method !== 'GET' || !url.protocol.startsWith('http')) {
    return;
  }

  // Bypass cache completely in development to prevent stale Vite dev server assets
  const isDevelopment = self.location.hostname === 'localhost' || 
                        self.location.hostname === '127.0.0.1' || 
                        self.location.port !== '';
  if (isDevelopment) {
    return;
  }
  
  // Jangan pernah intercept request API (mis. GET /api/files/* yang butuh header
  // Authorization / cookie auth_token). Biarkan browser menanganinya secara native
  // agar status asli (200/401/404) tidak tertutup fallback 503 "Offline" palsu.
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    return;
  }

  // Handle different request types
  if (url.origin === self.location.origin) {
    if (request.mode === 'navigate' || request.destination === 'document' ||
        url.pathname.endsWith('.html') || request.headers.get('accept')?.includes('text/html')) {
      event.respondWith(networkFirst(request));
    } else if (STATIC_ASSETS.includes(url.pathname)) {
      event.respondWith(cacheFirst(request));
    } else if (['script', 'style', 'font'].includes(request.destination)) {
      event.respondWith(networkFirstAsset(request));
    }
  }
  // Cross-origin requests (mis. API/file di origin berbeda) TIDAK di-intercept.
  // Biarkan browser menanganinya secara native. Meng-intercept request lintas
  // origin (mis. GET /api/files/* yang butuh header Authorization) sering gagal
  // di fetch() service worker lalu jatuh ke fallback 503 "Offline", sehingga
  // gambar/dokumen terproteksi gagal tampil walau server sehat.
});

// Cache First Strategy
async function cacheFirst(request) {
  let cache;
  try {
    cache = await caches.open(STATIC_CACHE);
    const cachedResponse = await cache.match(request);
    if (cachedResponse) return cachedResponse;
  } catch (error) {
    console.warn('Static cache unavailable:', error);
    cache = null;
  }
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok && cache) {
      try {
        await cache.put(request, networkResponse.clone());
      } catch (error) {
        console.warn('Static cache update failed:', error);
      }
    }
    
    return networkResponse;
  } catch (error) {
    console.error('Cache First failed:', error);
    return new Response('Offline', { 
      status: 503, 
      statusText: 'Service Unavailable' 
    });
  }
}

// Network First Strategy
async function networkFirst(request) {
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    const url = new URL(request.url);
    if (response.ok && (url.pathname === '/' || url.pathname === '/index.html') &&
        response.headers.get('content-type')?.includes('text/html')) {
      try {
        const cache = await caches.open(STATIC_CACHE);
        await cache.put('/index.html', response.clone());
      } catch (error) {
        console.warn('App shell cache update failed:', error);
      }
    }
    return response;
  } catch (error) {
    console.warn('Network First failed (falling back to app shell):', error);
    const cache = await caches.open(STATIC_CACHE);
    const cachedResponse = await cache.match('/index.html') || await cache.match('/');
    return cachedResponse || new Response('Offline', {
      status: 503,
      statusText: 'Service Unavailable'
    });
  }
}

// Fetch scripts, styles and fonts from the server first; use their own cache offline.
async function networkFirstAsset(request) {
  let cache;
  try {
    cache = await caches.open(DYNAMIC_CACHE);
  } catch (error) {
    console.warn('Asset cache unavailable:', error);
  }
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (response.ok && cache) {
      try {
        await cache.put(request, response.clone());
      } catch (error) {
        console.warn('Asset cache update failed:', error);
      }
    }
    return response;
  } catch (error) {
    console.warn('Asset fetch failed:', error);
    return (cache && await cache.match(request)) || new Response('Offline', {
      status: 503,
      statusText: 'Service Unavailable'
    });
  }
}

// Background Sync for offline actions
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

async function doBackgroundSync() {
  console.log('Service Worker: Background sync triggered');
  // Handle offline actions that need to be synced
}

// Enhanced Push Notifications
self.addEventListener("push", function (event) {
  if (!event.data) {
    return;
  }

  const rawText = event.data.text();

  let title = "Koperasi PUS";
  let options = {
    icon: "/assets/icons/PUSlogo.png",
    badge: "/assets/icons/PUSlogo.png",
    vibrate: [100, 50, 100],
    data: { url: "/" },
    actions: [
      {
        action: 'explore',
        title: 'Buka',
        icon: '/assets/icons/PUSlogo.png'
      },
      {
        action: 'close',
        title: 'Tutup',
        icon: '/assets/icons/PUSlogo.png'
      }
    ]
  };

  try {
    const data = JSON.parse(rawText);
    title = data.title || title;
    options.body = data.body || options.body;
    options.data = data.url ? { url: data.url } : options.data;
  } catch (error) {
    options.body = rawText;
  }

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Notification Click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = event.notification.data?.url || '/';

  if (event.action === 'close') {
    // Just close the notification
    return;
  }

  // Default action (no action or 'explore') - navigate to the target URL
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Try to focus an existing window with the same origin
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      // No matching window found, open a new one
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

// Message handling for communication with main app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
