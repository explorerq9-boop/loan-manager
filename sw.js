// LoanManager Service Worker
//
// Strategy:
// - App files (HTML / JS / CSS / manifest): network first, cache as fallback.
//   A new deploy is picked up on the next visit without bumping any version.
// - Everything else on this origin (icons, vendor libraries): cache first.
// - Requests to other origins are not handled (e.g. the GitHub Gist sync API).
const CACHE_NAME = 'loan-manager-v25';
const PRECACHE = [
  './',
  './index.html',
  './style.css',
  './js/utils.js',
  './js/store.js',
  './js/schedule.js',
  './js/ui.js',
  './js/dashboard.js',
  './js/records.js',
  './js/report.js',
  './js/sync.js',
  './js/main.js',
  './manifest.json',
  './icon-512.png',
  './icon-192.png',
  './vendor/chart.umd.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isAppShell(url) {
  return url.pathname.endsWith("/") || (/\.(html|js|css|json)$/.test(url.pathname) && !url.pathname.includes("/vendor/"));
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    // Revalidate with the server, so a deploy never mixes new files with old ones from the HTTP cache
    const response = await fetch(request, { cache: 'no-cache' });
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') return cache.match('./index.html');
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    request.mode === 'navigate' || isAppShell(url) ? networkFirst(request) : cacheFirst(request)
  );
});
