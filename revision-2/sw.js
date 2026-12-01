// Relative to this installation, whether served at / or under a project path.
const root = self.registration.scope;
const prefix = 'scoundrel-saltwake:' + root + ':';
const cacheName = prefix + '2';
const cards = ['eel', 'oar', 'patch', 'diver', 'anchor', 'tonic', 'wraith', 'bell', 'leviathan'];
const scenery = [
  'coast',
  'sound',
  'harbour',
  'skiff',
  'skipper',
  'rise-eel',
  'rise-diver',
  'rise-wraith',
  'rise-leviathan'
];
const assets = [
  'index.html',
  'table.css',
  'stage.css',
  'table.mjs',
  'engine.mjs',
  'stage.mjs',
  'sound.mjs',
  'assets/compass.svg',
  ...cards.map((id) => 'assets/cards/' + id + '.webp'),
  ...scenery.map((id) => 'assets/' + id + '.webp')
].map((path) => new URL(path, root).href);
const allowed = new Set(assets);
const index = new URL('index.html', root).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(assets.map((url) => new Request(url, { cache: 'reload' })));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(prefix) && name !== cacheName)
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const path = url.origin + url.pathname;
  const key = path === root ? index : path;
  if (!allowed.has(key)) return;
  event.respondWith(
    (async () => {
      try {
        // Always revalidate the live files during development. A changed module
        // takes effect on normal refresh, even when the manifest has not changed.
        const response = await fetch(event.request, { cache: 'no-cache' });
        if (response.ok && response.status === 200) {
          const copy = response.clone();
          event.waitUntil(
            caches
              .open(cacheName)
              .then((cache) => cache.put(key, copy))
              .catch(() => {})
          );
        }
        return response;
      } catch {
        return (await caches.match(key, { cacheName })) || Response.error();
      }
    })()
  );
});
