/**
 * ============================================================================
 * BHUMI-GO SERVICE WORKER (BATCH 18)
 * - Instant 60fps Shell Caching + Network-First HTML/Data Strategy
 * - Keeps Bhumi-Go fast on fluctuating 4G/5G mobile connections
 * ============================================================================
 */

const CACHE_VERSION = 'bhumigo-pwa-v1.0.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/bhumigo-core.css',
  './css/bhumigo-after-auth.css',
  './css/bhumigo-features-hub.css',
  './css/bhumigo-property-detail.css',
  './css/bhumigo-post-wizard.css',
  './css/bhumigo-filter-search.css',
  './css/bhumigo-landlord-dashboard.css',
  './css/bhumigo-saved-compare.css',
  './css/bhumigo-messages-visits.css',
  './css/bhumigo-qr-poster.css',
  './css/bhumigo-land-rates.css',
  './css/bhumigo-legal-docs.css',
  './css/bhumigo-emi-vastu.css',
  './css/bhumigo-community-growth.css',
  './css/bhumigo-local-utility.css',
  './css/bhumigo-admin-panel.css',
  './css/bhumigo-ads-monetization.css',
  './js/security-seo.js',
  './js/app-batch1.js',
  './js/auth-batch2.js',
  './js/features-hub-batch3.js',
  './js/property-detail-batch4.js',
  './js/post-wizard-batch5.js',
  './js/filter-search-batch6.js',
  './js/landlord-dashboard-batch7.js',
  './js/saved-compare-batch8.js',
  './js/messages-visits-batch9.js',
  './js/qr-poster-batch10.js',
  './js/land-rates-batch11.js',
  './js/legal-docs-batch12.js',
  './js/emi-vastu-batch13.js',
  './js/community-growth-batch14.js',
  './js/local-utility-batch15.js',
  './js/admin-panel-batch16.js',
  './js/ads-monetization-batch17.js',
  './js/firebase-pwa-seo-batch18.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_VERSION) return caches.delete(key);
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
  // Bypass external Firebase/AdSense live streams from cache
  if (
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('googlesyndication.com')
  ) {
    return;
  }

  // Network-first for HTML navigations
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Stale-while-revalidate for CSS/JS/Images
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
