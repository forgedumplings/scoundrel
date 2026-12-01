const manifestUrl = './precache.js?build=ce07483fc6926b37';
importScripts(manifestUrl);
const {version, files, integrity} = self.LastBrazierCache;
if (manifestUrl !== './precache.js?build=' + version) throw new Error('Wrong offline manifest');
const root = self.registration.scope;
const prefix = 'scoundrel-brazier:' + root + ':';
const name = prefix + version;
const index = new URL('index.html', root).href;
const urls = new Set(files.map(file => new URL(file, root).href));

async function installFile(cache, file) {
  const key = new URL(file, root).href;
  const expected = integrity[file];
  if (!expected) throw new Error('Missing offline digest for ' + file);
  const isText = /\.(js|css|html|svg)$/.test(file);
  const response = await fetch(key + '?build=' + version, {cache:'reload', integrity:isText ? '' : expected});
  if (!response.ok) throw new Error('Offline asset unavailable: ' + file);
  if (isText) {
    // Local Windows files and GitHub Pages can use different line endings.
    const contents = new TextDecoder('utf-8', {ignoreBOM:true}).decode(await response.clone().arrayBuffer());
    const text = contents.replace(/\r\n/g, '\n');
    const bytes = new TextEncoder().encode(text);
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    if ('sha256-' + btoa(String.fromCharCode(...hash)) !== expected) throw new Error('Wrong offline asset: ' + file);
  }
  await cache.put(key, response);
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(name);
    try {
      await Promise.all(files.map(file => installFile(cache, file)));
    } catch (error) {
      await caches.delete(name);
      throw error;
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== name).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Safari can ask for byte ranges even when a whole music track is cached.
async function mediaRange(response, header) {
  const bytes = await response.arrayBuffer();
  const range = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!range || (!range[1] && !range[2])) return new Response(bytes, {headers:response.headers});
  const start = range[1] ? Number(range[1]) : Math.max(0, bytes.byteLength - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]),bytes.byteLength-1) : bytes.byteLength-1;
  if (start > end || start >= bytes.byteLength) return new Response(null, {status:416, headers:{'Content-Range':'bytes */' + bytes.byteLength}});
  return new Response(bytes.slice(start,end+1), {status:206, headers:{
    'Content-Type':response.headers.get('Content-Type') || 'audio/mpeg',
    'Content-Range':'bytes ' + start + '-' + end + '/' + bytes.byteLength,
    'Content-Length':String(end-start+1), 'Accept-Ranges':'bytes'
  }});
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const file = url.origin + url.pathname;
  const key = file === root ? index : file;
  if (!urls.has(key)) return;
  event.respondWith((async () => {
    const cached = await caches.match(key, {cacheName:name});
    if (!cached) return fetch(event.request);
    const range = event.request.headers.get('Range');
    if (range && key.endsWith('.mp3')) return mediaRange(cached,range);
    return cached;
  })());
});
