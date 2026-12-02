/**
 * ============================================================================
 * BHUMI-GO SERVICE WORKER v2.0 (ALL 12 BATCHES SYNCED)
 * - Network-First HTML navigation (never serves stale white screen)
 * - Stale-While-Revalidate for v2.0 CSS & JS assets
 * - Bypasses Cloudflare /api/* endpoints and Firebase / Google Auth streams
 * ============================================================================
 */

const CACHE_NAME = 'bhumigo-v2-complete';

const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/bhumigo-design-system.css',
  './css/bhumigo-home-feed.css',
  './css/bhumigo-property-detail.css',
  './css/bhumigo-post-wizard.css',
  './css/bhumigo-landlord-saved.css',
  './css/bhumigo-messages-visits.css',
  './css/bhumigo-tools-qr.css',
  './css/bhumigo-land-rates.css',
  './css/bhumigo-legal-emi-vastu.css',
  './css/bhumigo-community-local.css',
  './css/bhumigo-admin-agent.css',
  './js/security-core.js',
  './js/router-60fps.js',
  './js/cloud-auth-engine.js',
  './js/home-feed-batch3.js',
  './js/property-detail-batch4.js',
  './js/post-wizard-batch5.js',
  './js/landlord-saved-batch6.js',
  './js/messages-visits-batch7.js',
  './js/tools-qr-batch8.js',
  './js/land-rates-batch9.js',
  './js/legal-emi-vastu-batch10.js',
  './js/community-local-batch11.js',
  './js/admin-agent-batch12.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (
    url.pathname.startsWith('/api/') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('googlesyndication.com')
  ) {
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const freshFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || freshFetch;
    })
  );
});
