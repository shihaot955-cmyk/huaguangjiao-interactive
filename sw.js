/* HUAGUANGJIAO / SERVICE WORKER
 * v8: resilient install, project-subpath safe, navigation network-first.
 * Three.js is CDN-hosted; first launch still requires network access.
 */
const CACHE = 'huaguangjiao-webgl-v8';
const REQUIRED = ['./index.html'];
const OPTIONAL = ['./', './README.md', './README_DEPLOY_CN.md', './qr-generator.html'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(REQUIRED);
    await Promise.allSettled(OPTIONAL.map(path => cache.add(path)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('huaguangjiao-') && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        return (await caches.match(request)) ||
               (await caches.match('./index.html')) ||
               new Response('当前离线，且尚无可用的本地游戏缓存。请联网后重新打开。', {
                 status: 503,
                 headers: {'Content-Type': 'text/plain; charset=utf-8'}
               });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return (await caches.match(request)) ||
             new Response('', {status: 504, statusText: 'Offline'});
    }
  })());
});
