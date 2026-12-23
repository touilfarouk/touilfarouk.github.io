const version = 27;
const staticCache = `pwa-static-${version}`;
const dynamicCache = `pwa-dynamic-${version}`;

const cacheList = [
  '/',
  '/index.html',
  '/contact.html',
  '/404.html',
  '/manifest.json',
  '/css/style.css',
  '/css/plugins.css',
  '/css/color.css',
  '/js/app.js',
  '/js/jquery.min.js',
  '/js/plugins.js',
  '/js/scripts.js',
  '/images/logo.png',
  '/images/favicon.ico',
  '/img/android-chrome-192x192.png',
  '/img/android-chrome-512x512.png',
  '/img/apple-touch-icon.png',
  '/img/favicon-16x16.png',
  '/img/favicon-32x32.png',
  '/img/mstile-150x150.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(staticCache).then((cache) =>
      Promise.allSettled(cacheList.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== staticCache && key !== dynamicCache)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;

      return fetch(req)
        .then((res) => {
          if (!res || res.status !== 200 || res.type !== 'basic') {
            return res;
          }
          const copy = res.clone();
          caches.open(dynamicCache).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(async () => {
          if (req.mode === 'navigate') {
            const fallback =
              (await caches.match('/index.html')) ||
              (await caches.match('/404.html'));
            if (fallback) return fallback;
          }
          return new Response('Offline', {
            status: 503,
            statusText: 'Offline',
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        });
    })
  );
});
