// Network first, cache as fallback, so review opens offline. /api/ and other sites are never cached.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const res = await fetch('/precache.json', { cache: 'no-store' });
    const { v, files } = await res.json(); // written by the build (vite.config.js)
    const cache = await caches.open('subbricks-' + v);
    await cache.addAll(['/', ...files]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keep = (await caches.keys()).sort().at(-1); // newest build's cache (names end in a timestamp)
    for (const k of await caches.keys()) if (k !== keep) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(e.request);
      if (res.ok) {
        const name = (await caches.keys()).sort().at(-1);
        if (name) (await caches.open(name)).put(e.request, res.clone());
      }
      return res;
    } catch {
      // a page path offline falls back to the app shell; ignoreVary: the server sends Vary: Origin and module scripts carry an Origin
      return (await caches.match(e.request, { ignoreSearch: true, ignoreVary: true })) ?? (await caches.match('/')) ?? Response.error();
    }
  })());
});
