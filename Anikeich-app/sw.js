// Service Worker для PWA — кэш только при успешной загрузке
const CACHE_NAME = 'anikeich-v8';
const FETCH_TIMEOUT = 8000;

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(caches.open(CACHE_NAME).then(() => {}));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) return caches.delete(cacheName);
                })
            );
        }).then(() => self.clients.claim())
    );
});

function fetchWithTimeout(req, timeoutMs) {
    return Promise.race([
        fetch(req),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs))
    ]);
}

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    const isAppShell =
        url.pathname === '/' ||
        url.pathname.endsWith('/index.html') ||
        url.pathname.endsWith('/style.css') ||
        url.pathname.endsWith('/app.js') ||
        url.pathname.endsWith('/manifest.json');

    if (isAppShell) {
        event.respondWith(
            fetchWithTimeout(event.request, FETCH_TIMEOUT)
                .then((response) => {
                    if (response && response.ok && response.type === 'basic') {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((c) => c.put(event.request, copy)).catch(() => {});
                    }
                    return response;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    event.respondWith(
        caches.match(event.request).then((r) => r || fetch(event.request))
    );
});
