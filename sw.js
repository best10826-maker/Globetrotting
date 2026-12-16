const CACHE = 'egypt-trip-shell-v11';
const PHOTOS = 'egypt-trip-guide-photos-v1';
const files = ['index.html', 'quiet.css', 'planner.js', 'itinerary.js', 'trip-tools.js', 'expenses.js', 'pwa.js', 'manifest.webmanifest',
  'icons/trip-192.png', 'icons/trip-512.png', 'guide/sites.js', 'guide/photos.js', 'guide/explorer.js', 'guide/editorial.css',
  'experience.css', 'experience.js', 'journey.css', 'guide/photos/giza.webp', 'guide/photos/hatshepsut.webp',
  'guide/photos/deir-el-bahari-wide.webp', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css'];
const shell = files.map(file => new URL(file, self.registration.scope).href);
const photoPath = new URL('guide/photos/', self.registration.scope).pathname;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('message', event => {
  if (event.data === 'ACTIVATE_TRIP_UPDATE') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('egypt-trip-shell-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && url.href.startsWith(self.registration.scope)) {
    event.respondWith(fetch(request, { cache: 'no-cache' }).catch(() => caches.match(shell[0])));
  } else if (url.pathname.startsWith(photoPath) && url.pathname.endsWith('.webp')) {
    event.respondWith((async () => {
      const cache = await caches.open(PHOTOS);
      const saved = await cache.match(request) || await caches.match(request, { cacheName: CACHE });
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone()).catch(() => {});
      return response;
    })());
  } else if (shell.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        return await fetch(request, { cache: 'no-cache' });
      } catch (error) {
        const saved = await cache.match(request);
        if (saved) return saved;
        throw error;
      }
    })());
  }
});
