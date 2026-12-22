/* Pitwall installé : ouverture hors connexion et réception des rappels. */
const CACHE = 'pitwall-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));

async function versioned(req) { // fichiers ?v=… : une version ne change jamais, l'ancienne est retirée à l'arrivée de la nouvelle
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) {
    const path = new URL(req.url).pathname;
    const old = (await c.keys()).filter((k) => new URL(k.url).pathname === path);
    await Promise.all(old.map((k) => c.delete(k)));
    await c.put(req, r.clone()).catch(() => {});
  }
  return r;
}
async function fresh(req, key) { // réseau d'abord, dernière copie si l'appareil est hors connexion
  const c = await caches.open(CACHE);
  try {
    const r = await fetch(req);
    if (r.ok) await c.put(key, r.clone()).catch(() => {});
    return r;
  } catch (e) {
    const hit = await c.match(key);
    if (hit) return hit;
    throw e;
  }
}
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const root = new URL(self.registration.scope).pathname;
  if (req.mode === 'navigate') { if (url.pathname === root || url.pathname === root + 'index.html') e.respondWith(fresh(req, root)); return; }
  if (/\.(js|css)$/.test(url.pathname) && url.searchParams.has('v')) return e.respondWith(versioned(req));
  if (/\/data\/.*\.json$/.test(url.pathname)) return e.respondWith(fresh(req, url.pathname));
});

self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) { /* message vide */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Pitwall', { body: d.body || '', icon: 'assets/brand/icone-192.png', badge: 'assets/brand/badge-96.png', tag: d.tag || 'pitwall', data: { url: d.url || '#/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL(e.notification.data.url, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (w) => {
    const c = w.find((x) => x.url.startsWith(self.registration.scope));
    if (!c) return self.clients.openWindow(target);
    await c.focus(); return c.navigate(target).catch(() => self.clients.openWindow(target));
  }));
});
