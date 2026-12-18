// build.cjs fills the cache version and file list for the published game only.
const VERSION = '0b08bc089ea118c1';
const FILES = ["./","index.html","game.css","audio.js","players.js","coach.js","court.js","gym.js","arena.js","tactics.js","playbook.js","possession.js","livepad.css","livepad.js","stepPad.js","stepGame.js","stepPad.css","courtArrows.js","rulebook.js","live.js","matches.js","game.js","game.webmanifest","sources.md","assets/bangers-LICENSE.txt","assets/bangers.woff2","assets/icon.png","assets/icon.svg","assets/lilita-one-LICENSE.txt","assets/lilita-one.woff2","assets/nunito-LICENSE.txt","assets/nunito.woff2","assets/park.webp","assets/poster.webp","assets/title.svg"];
const scope = self.registration.scope;
const prefix = 'hoop-squad:' + scope + ':';
const cacheName = prefix + VERSION;
const urls = new Set(FILES.map(file => new URL(file, scope).href));

if (VERSION) {
  self.addEventListener('install', event => {
    event.waitUntil((async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll([...urls].map(url => new Request(url, { cache: 'reload' })));
      // A Home Screen app may stay open for days. Make the completed cache
      // available on its next navigation without interrupting an active game.
      await self.skipWaiting();
    })());
  });

  self.addEventListener('activate', event => {
    event.waitUntil((async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== cacheName)
        .map(k => caches.delete(k)));
      await self.clients.claim();
    })());
  });

  self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    url.search = url.hash = '';
    if (!urls.has(url.href)) return;
    event.respondWith((async () => {
      const cached = await caches.match(url.href, { cacheName });
      return cached || fetch(request);
    })());
  });
}
