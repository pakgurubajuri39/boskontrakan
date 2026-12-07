/* Service worker DJuragan Kontrakan: game bisa dimainkan offline.
   Daftar file dan versi diisi otomatis oleh workflow GitHub saat build. */
const VERSION = 'djk-1796585932';
const FILES = ["./", "index.144x144.png", "index.180x180.png", "index.512x512.png", "index.apple-touch-icon.png", "index.audio.worklet.js", "index.html", "index.icon.png", "index.js", "index.manifest.json", "index.pck", "index.png", "index.wasm.gz"];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION)
      .then(function (c) { return c.addAll(FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
      .then(function () { return self.clients.matchAll(); })
      .then(function (cs) { cs.forEach(function (c) { c.postMessage('offline-ready'); }); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Halaman utama: coba jaringan dulu (agar update cepat), jika offline pakai cache.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        const copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put('./', copy); });
        return res;
      }).catch(function () {
        return caches.match('./', { ignoreSearch: true }).then(function (hit) { return hit || caches.match('index.html', { ignoreSearch: true }); });
      })
    );
    return;
  }
  // File lain: cache dulu (wasm, pck, js besar), jaringan sebagai cadangan.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
