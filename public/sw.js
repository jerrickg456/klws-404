// KLWS offline receiver. Network first, always: real responses (including
// real 404 statuses) pass straight through. Only when the network is gone do
// we answer from cache, so a lost visitor still gets the 404 page and a way home.
const CACHE = 'klws-v1';
const FALLBACK = '/404.html';

const cacheAssetsOf = async (cache, html) => {
  const urls = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => m[1]);
  await Promise.all(urls.map(u => cache.add(u).catch(() => {})));
};

const refreshFallback = async () => {
  const cache = await caches.open(CACHE);
  const res = await fetch(FALLBACK, { cache: 'no-store' });
  if (res.status === 200 || res.status === 404) {
    await cache.put(FALLBACK, res.clone());
    await cacheAssetsOf(cache, await res.text());
  }
};

self.addEventListener('install', event => {
  event.waitUntil(
    Promise.all([
      refreshFallback(),
      caches.open(CACHE).then(c => Promise.all(['/', '/favicon.svg'].map(u => c.add(u).catch(() => {}))))
    ]).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(async c => {
            if (res.status === 200) await c.put(req, copy);
            else if (res.status === 404) {
              // keep the freshest receiver as the offline fallback
              await c.put(FALLBACK, copy.clone());
              await cacheAssetsOf(c, await copy.text());
            }
          });
          return res;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match(FALLBACK)) || Response.error())
    );
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    // hashed, immutable files: cache first
    event.respondWith(
      caches.match(req).then(
        hit =>
          hit ||
          fetch(req).then(res => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then(c => c.put(req, copy));
            }
            return res;
          })
      )
    );
  }
});
