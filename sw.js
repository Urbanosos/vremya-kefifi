// Change the release id whenever any shipped file changes. Publish sw.js last.
const prefix = 'kefifi:' + self.registration.scope + ':';
const release = prefix + '1.1.0';
const files = [
  'index.html', 'style.css', 'manifest.webmanifest', 'lib/three.min.js',
  'assets/start/kefifi.webp', 'assets/start/icon-48.png', 'assets/start/icon-180.png',
  'assets/start/icon-192.png', 'assets/start/icon-512.png',
  'assets/dialog/angry.webp', 'assets/dialog/happy.webp', 'assets/dialog/normal.webp',
  'assets/dialog/scream.jpg', 'assets/kefifi/images.js', 'assets/sound/sounds.js',
  'assets/interior/maps.js', 'model/kefifi.js', 'model/motion.js',
  'src/config.js', 'src/audio.js', 'src/interior.js', 'src/room.js', 'src/nav.js',
  'src/player.js', 'src/kefifi.js', 'src/dialog.js', 'src/cats.js', 'src/games.js', 'src/main.js'
].map(path => new URL(path, self.registration.scope).href);
const resources = new Set(files);

// addAll commits the whole set together. Let an existing session finish on its own version.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(release).then(cache =>
    cache.addAll(files.map(url => new Request(url, {cache: 'reload', redirect: 'error'})))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== release) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (url.href === self.registration.scope) url.pathname += 'index.html';
  if (!resources.has(url.href)) return;
  event.respondWith(caches.match(url.href, {cacheName: release})
    .then(hit => hit || fetch(request)));
});

self.addEventListener('message', event => {
  if (event.data === 'apply-update') {
    event.waitUntil(self.skipWaiting());
    return;
  }
  if (event.data !== 'offline-status') return;
  event.waitUntil((async () => {
    const cache = await caches.open(release);
    const saved = new Set((await cache.keys()).map(request => request.url));
    event.ports[0].postMessage(files.every(url => saved.has(url)));
  })());
});
