// Cambia este número cada vez que subas una versión nueva
const V = 'transcriptor-v3.1.0';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'shared').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Audios compartidos desde otras apps (Grabadora, WhatsApp…): se guardan y se abre la app
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      try {
        const data = await e.request.formData();
        const f = data.getAll('audio').find(x => x && x.size);
        if (f) {
          const c = await caches.open('shared');
          await c.put('shared-audio', new Response(f, {headers: {'content-type': f.type || 'audio/mpeg', 'x-name': encodeURIComponent(f.name || 'Audio compartido')}}));
        }
      } catch (err) {}
      return Response.redirect('./?shared=1', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Primero internet (así siempre tienes la última versión); si no hay, la copia guardada
  e.respondWith(
    fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(ca => ca.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
