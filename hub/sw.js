// Offline support. At the root of warodom-md.github.io this also covers the apps in the other repositories.
// Medical content must be current, so the network always comes first; the saved copy is used only when
// the network fails or takes longer than WAIT.
const CACHE = 'med-library-v1'; // same name as in hub.js
const WAIT = 5000;
const SHELL = ['./', 'hub.css', 'hub.js', 'apps.js', 'manifest.webmanifest', 'assets/logo.png', 'assets/photo.jpg', 'icons/icon-192.png', 'icons/favicon-48.png'];
const LIBS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'unpkg.com', 'cdnjs.cloudflare.com', 'cdn.tailwindcss.com']; // fonts and libraries the apps load

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('med-library-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || req.headers.has('range')) return;
  if (url.origin === location.origin) e.respondWith(fresh(e, req));
  else if (LIBS.includes(url.hostname)) e.respondWith(saved(req));
});

async function fresh(e, req) {
  const cache = await caches.open(CACHE);
  const net = fetch(req).then(async (r) => {
    if (r.ok && !r.redirected) await cache.put(req, r.clone()).catch(() => {});
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const copy = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
  if (copy) {
    const slow = new Promise((ok) => setTimeout(ok, WAIT, copy));
    return Promise.race([net.then((r) => (r.status >= 500 ? copy : r), () => copy), slow]);
  }
  return net.catch(() => (req.mode === 'navigate' ? offline() : Response.error()));
}

// Versioned files that do not change: use the saved copy if there is one
async function saved(req) {
  const cache = await caches.open(CACHE);
  const copy = await cache.match(req);
  // A copy saved without CORS cannot answer a CORS request
  if (copy && !(copy.type === 'opaque' && req.mode === 'cors')) return copy;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') await cache.put(req, r.clone()).catch(() => {});
  return r;
}

function offline() {
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><title>Offline</title>' +
    '<body style="font:17px/1.5 system-ui,sans-serif;padding:32px;text-align:center"><p>You are offline and this app is not saved on this device yet.</p>' +
    '<p>Connect to the internet and open it once, or use “Save all apps for offline use” on the MED Library home page.</p>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
