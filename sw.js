// Service worker: offlinekopi af appens egne filer og spærring for eksterne kald.
// Spærringen er standard. Genstartes workeren, og glemmer den sin tilstand, er resultatet stadig spærret.
const CACHE = 'verifikation-app-8';
const KERNE = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/konstanter.js', 'js/kerne/dom.js', 'js/kerne/format.js', 'js/kerne/netvaerk.js', 'js/kerne/tjenester.js', 'js/data/db.js', 'js/data/sager.js', 'js/data/journaltekst.js', 'js/data/eksport.js', 'js/analyse/filanalyse.js', 'js/analyse/filformat.js', 'js/analyse/sha256.js', 'js/analyse/miniature.js', 'js/analyse/kildetype.js', 'js/analyse/metadata.js', 'js/analyse/sammenhold.js', 'js/analyse/c2pa.js', 'js/analyse/metadataanalyse.js', 'js/visning/metadata.js', 'vendor/tz-lookup/tz.js', 'js/analyse/forensik.js', 'js/analyse/forklaringer.js', 'js/analyse/ocr.js', 'js/visning/billedanalyse.js', 'js/visning/laerred.js', 'workers/forensikworker.js', 'workers/tesseractworker.js', 'vendor/mozjpeg/mozjpeg_enc.js', 'vendor/mozjpeg/mozjpeg_enc.wasm', 'vendor/mozjpeg/mozjpeg_dec.js', 'vendor/mozjpeg/mozjpeg_dec.wasm', 'js/analyse/motor.js', 'js/analyse/sol.js', 'js/analyse/vejr.js', 'js/visning/billedsoegning.js', 'js/visning/geolokation.js', 'js/visning/samtykke.js', 'js/visning/videoanalyse.js', 'js/analyse/video.js', 'js/analyse/videomotor.js', 'workers/videoworker.js', 'workers/ffmpegworker.js', 'vendor/mediabunny/mediabunny.min.mjs', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'vendor/suncalc/index.js', 'js/analyse/tjekliste.js', 'js/analyse/vurdering.js', 'js/analyse/aiprompt.js', 'js/visning/aidetektion.js', 'js/visning/vurdering.js', 'js/visning/faelles.js', 'js/visning/overblik.js', 'js/visning/sagsform.js', 'js/visning/arkiv.js', 'js/visning/journal.js', 'js/visning/indstillinger.js', 'workers/filworker.js', 'workers/afkodworker.js', 'workers/netlaas.js', 'workers/c2paworker.js', 'vendor/exifreader/exif-reader.js', 'vendor/mediainfo/mediainfo.js', 'vendor/mediainfo/MediaInfoModule.wasm', 'ikoner/symbol.svg', 'ikoner/favicon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(KERNE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('verifikation-app-') && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (!/^https?:$/.test(u.protocol)) return;
  if (u.origin !== self.location.origin) { e.respondWith(eksternt(e)); return; }
  if (e.request.method === 'GET') e.respondWith(egen(e.request));
});
// Siden melder, hvilke tjenester brugeren har sagt ja til. Listen gælder kun den fane og glemmes, hvis workeren genstartes.
const tilladt = new Map();
self.addEventListener('message', e => { if (e.data?.type !== 'tillad' || e.source?.type !== 'window') return; tilladt.set(e.source.id, new Set(e.data.vaerter)); e.ports[0]?.postMessage('ok'); });
// Kun selve prøvesiden, aldrig workers: Den har sin egen knap til vejrtjenester og er ikke en del af appen.
async function eksternt(e) { const k = e.clientId && await self.clients.get(e.clientId); if (k?.type === 'window' && tilladt.get(k.id)?.has(new URL(e.request.url).origin)) return fetch(e.request); return k?.type === 'window' && [new URL('proever/', self.registration.scope).pathname, new URL('proever/index.html', self.registration.scope).pathname].includes(new URL(k.url).pathname) ? fetch(e.request) : Response.error(); }
async function egen(r) {
  const c = await caches.open(CACHE);
  // GitHub Pages lader filer ligge ti minutter i browserens cache. Spørg altid, så gamle og nye moduler ikke blandes efter en udgivelse.
  try { const s = await (r.mode === 'navigate' ? fetch(r.url, { cache: 'no-cache' }) : fetch(r, { cache: 'no-cache' })); if (s.ok && s.status === 200 && !/\/(proever|test|mockups)\//.test(r.url)) c.put(r, s.clone()).catch(() => {}); return s; }
  catch { return await c.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await c.match('index.html')) || Response.error(); }
}
