// Keeps the planner working offline (on the trip, in the metro, abroad without data).
// The page comes from the network when online; the map engine and every map tile already seen come from the cache.
const CACHE = 'trip-v55';
const CORE = ['./', 'index.html', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css', 'fonts/inter.woff2', 'fonts/names-ja.woff2', 'fonts/names-zh.woff2', 'manifest.json', 'favicon-32.png', 'icon-192.png', 'data/ap.json', 'data/rail.json', 'data/explore.json', 'data/guide.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'tiles' && k !== 'shared').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // shared to the app from another one (manifest.json, share_target): files wait in a cache for the page to take them
  // (src/app/wallet.js), a link or a text goes on in the address as it always did (src/app/inbox.js)
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/share')) {
    e.respondWith(e.request.formData().then(async d => {
      const files = d.getAll('files').filter(f => f && f.size), q = new URLSearchParams();
      if (files.length) {
        const c = await caches.open('shared');
        await Promise.all(files.map((f, k) => c.put('shared-' + Date.now() + '-' + k, new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Name': encodeURIComponent(f.name || '') } }))));
        q.set('shared', '1');
      } else for (const k of ['title', 'text', 'url']) if (d.get(k)) q.set(k, d.get(k));
      return Response.redirect('./?' + q, 303);
    }).catch(() => Response.redirect('./', 303)));
    return;
  }
  if (e.request.method !== 'GET') return;
  // the map: tiles and fonts never change for a given address, so keep every one seen and the city maps open offline;
  // the tile index (/planet) points at the current build, so it is fetched fresh and kept only for offline use
  if (u.hostname === 'tiles.openfreemap.org') {
    const fresh = !/\.pbf$/.test(u.pathname);
    e.respondWith(caches.open('tiles').then(c => c.match(e.request).then(r => {
      if (r && !fresh) return r;
      return fetch(e.request).then(n => { if (n.ok) c.put(e.request, n.clone()); return n; }).catch(() => r);
    })));
    return;
  }
  if (u.origin !== location.origin || u.pathname.endsWith('version.json')) return;
  // the page itself: always the newest when online, the saved copy only when offline
  if (e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('.html')) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(n => { if (n.ok) { const k = n.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return n; })
      .catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }))));
    return;
  }
  // the data files carry their version in ?v=: only that exact version is served from the cache; a newer one comes from the network
  if (u.searchParams.has('v')) {
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) c.put(e.request, n.clone()); return n; })
      .catch(() => c.match(e.request, { ignoreSearch: true })))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => {
    const net = fetch(e.request).then(n => { if (n.ok) c.put(e.request, n.clone()); return n; }).catch(() => r);
    return r || net;
  })));
});
