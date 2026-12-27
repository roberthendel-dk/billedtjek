let fortrolig = false;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { fortrolig = e.data === 'fortrolig'; e.ports[0]?.postMessage('ok'); });
self.addEventListener('fetch', e => { if (fortrolig && new URL(e.request.url).origin !== self.location.origin) e.respondWith(Response.error()); });
