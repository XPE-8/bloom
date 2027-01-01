/* ==========================================================================
   Bloom 2027 — Offline PWA Service Worker
   Caches app shell for instant offline launch while staying fresh on Vercel!
   ========================================================================== */
const CACHE_NAME = 'bloom-2027-v19';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/tokens.css',
  './css/base.css',
  './css/pages.css',
  './css/extras.css',
  './css/polish.css',
  './css/redesign.css',
  './js/icons.js',
  './js/storage.js',
  './js/audio.js',
  './js/effects.js',
  './js/data.js',
  './js/scene.js',
  './js/motion3d.js',
  './js/share.js',
  './js/cloud.js',
  './js/pet3d.js',
  './js/rewards.js',
  './js/features.js',
  './js/core.js',
  './js/pages/today.js',
  './js/pages/diary.js',
  './js/pages/pet.js',
  './js/pages/spotify.js',
  './js/pages/study.js',
  './js/pages/notes.js',
  './js/pages/focus.js',
  './js/pages/calendar.js',
  './js/pages/health.js',
  './js/pages/goals.js',
  './js/pages/finances.js',
  './js/pages/travel.js',
  './js/pages/people.js',
  './js/pages/content.js',
  './js/pages/vision.js',
  './js/pages/library.js',
  './js/pages/year.js',
  './js/pages/reset.js',
  './js/pages/settings.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Skip cross-origin API calls (e.g., Supabase sync)
  if (url.origin !== self.location.origin) return;

  // Network-first with offline cache fallback so Vercel updates arrive instantly!
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
