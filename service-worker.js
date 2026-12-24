/* Avicenna Lab — offline cache for the static learning workspace. */
'use strict';

const CACHE_VERSION = 'avicenna-lab-v3';
const CORE_CACHE = CACHE_VERSION + '-core';
const RUNTIME_CACHE = CACHE_VERSION + '-runtime';
const CORE_ASSETS = [
  './',
  './index.html',
  './periodic-table.html',
  './general-plan.html',
  './leitner-glia.html',
  './offline.html',
  './dashboard.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/backup.js',
  './assets/app-shell.js',
  './assets/storage.js',
  './assets/animation-fallback.js',
  './assets/molecule-viewer-loader.js',
  './assets/review-scheduler.js',
  './assets/dashboard-data.js',
  './assets/safe-math.js',
  './assets/chemistry.js',
  './assets/periodic-data.js'
];
const CACHEABLE_EXTERNAL_HOSTS = new Set([
  'cdnjs.cloudflare.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'telegram.org'
]);

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then(function (cache) { return cache.addAll(CORE_ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys
          .filter(function (key) { return key.startsWith('avicenna-lab-') && key !== CORE_CACHE && key !== RUNTIME_CACHE; })
          .map(function (key) { return caches.delete(key); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

async function networkFirst(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch (_) {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') {
      return caches.match('./offline.html');
    }
    throw _;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && (response.ok || response.type === 'opaque')) {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Live data and analytics must never be served from the offline cache.
  if (!sameOrigin && !CACHEABLE_EXTERNAL_HOSTS.has(url.hostname)) return;
  if (sameOrigin && url.pathname.endsWith('/service-worker.js')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  if (sameOrigin || CACHEABLE_EXTERNAL_HOSTS.has(url.hostname)) {
    event.respondWith(cacheFirst(request));
  }
});
