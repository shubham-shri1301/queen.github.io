const CACHE = 'queen-v3';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || /\/(auth|checkout|account|orders?|order-confirmation|payment|payments|admin)(\/|$)/i.test(url.pathname)) return;

  // Page navigations and Next bundles always use the network to avoid stale UI.
  if (request.mode === 'navigate' || url.pathname.startsWith('/_next/')) {
    event.respondWith(fetch(request));
  }
});
