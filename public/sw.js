// Enhanced Service Worker for PWA Features
const CACHE_VERSION = 'v1.0.3';
const CACHE_NAME = `koperasi-${CACHE_VERSION}`;
const STATIC_CACHE = `static-${CACHE_VERSION}`;
const DYNAMIC_CACHE = `dynamic-${CACHE_VERSION}`;

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
];

// Install event - cache static assets (toleran: aset yang gagal tidak menggagalkan instalasi)
self.addEventListener('install', (event) => {
  console.log('Service Worker: Installing...');

  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('Service Worker: Caching static assets');
        // Cache satu per satu; jika satu aset gagal, SW tetap terinstal
        return Promise.allSettled(
          STATIC_ASSETS.map((url) =>
            fetch(url, { cache: 'reload' })
              .then((res) => {
                if (res.ok) return cache.put(url, res);
                console.warn('SW: skip non-ok asset', url, res.status);
                return null;
              })
              .catch((err) => {
                console.warn('SW: skip failed asset', url, err.message);
                return null;
              })
          )
        );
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
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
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
                        self.location.port !== '' ||
                        self.location.hostname === '[::1]';
  if (isDevelopment) {
    return;
  }

  // API GET requests: Network First dengan fallback ke cache (agar data
  // finansial tetap bisa dilihat saat offline). Non-GET dan /push/* tetap
  // dilewatkan native (butuh header Authorization/cookie).
  if (url.pathname.startsWith('/push/')) {
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    if (request.method !== 'GET') return;
    event.respondWith(networkFirst(request));
    return;
  }

  // Handle different request types
  if (url.origin === self.location.origin) {
    if (STATIC_ASSETS.includes(url.pathname)) {
      // Static assets - Cache First
      event.respondWith(cacheFirst(request));
    } else if (url.pathname.startsWith('/assets/')) {
      // Build assets (JS/CSS) - Cache First (content-hashed, aman di-cache lama)
      event.respondWith(cacheFirst(request));
    } else if (request.mode === 'navigate') {
      // Navigasi halaman - Network First dengan fallback ke index.html
      // agar SPA tetap bisa dibuka saat offline (bukan 503 teks kosong).
      event.respondWith(navigationFallback(request));
    } else {
      // Other same-origin requests - Stale While Revalidate
      event.respondWith(staleWhileRevalidate(request));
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
  const cachedResponse = await caches.match(request);

  if (cachedResponse) {
    return cachedResponse;
  }

  try {
    const networkResponse = await fetch(request);

    if (networkResponse.ok) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, networkResponse.clone());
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

// Navigation fallback — coba jaringan dulu, lalu fallback ke index.html yang di-cache
// agar SPA tetap dapat dibuka saat offline (bukan 503 teks kosong).
async function navigationFallback(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    const cachedIndex = await caches.match('/index.html') || await caches.match('/');
    if (cachedIndex) {
      return cachedIndex;
    }
    return new Response('Offline', {
      status: 503,
      statusText: 'Service Unavailable'
    });
  }
}

// Network First Strategy — coba network dulu, simpan cache; fallback ke cache saat offline.
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    return new Response(JSON.stringify({ offline: true, message: 'Offline' }), {
      status: 503,
      statusText: 'Service Unavailable',
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// Stale While Revalidate Strategy
async function staleWhileRevalidate(request) {
  const cachedResponse = await caches.match(request);
  
  const fetchPromise = fetch(request).then(async (networkResponse) => {
    if (networkResponse.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  }).catch((error) => {
    console.warn('Fetch failed in staleWhileRevalidate:', error);
    return new Response('Offline', { 
      status: 503, 
      statusText: 'Service Unavailable' 
    });
  });
  
  return cachedResponse || fetchPromise;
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
    options.data = { url: data.url || "/" };
  } catch (error) {
    options.body = rawText;
    options.data = { url: "/" };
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