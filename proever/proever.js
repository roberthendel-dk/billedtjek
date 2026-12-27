// Teknisk prøve, fase 0. Hver prøve sammenligner med kendt facit og kaster en fejl, hvis det ikke passer.
const V = new URL('../vendor/', import.meta.url).href;
const F = new URL('../test/filer/', import.meta.url).href;
const hent = async n => { const r = await fetch(F + n); if (!r.ok) throw Error(`${n}: HTTP ${r.status}`); return r.blob(); };
const bytes = async n => new Uint8Array(await (await hent(n)).arrayBuffer());
const script = src => new Promise((ok, fejl) => { const s = document.createElement('script'); s.src = V + src; s.onload = ok; s.onerror = () => fejl(Error('Kunne ikke hente ' + src)); document.head.append(s); });
const krav = (b, t) => { if (!b) throw Error('Afviger fra facit: ' + t); };
const naer = (a, b, d) => Math.abs(a - b) <= d;

const proever = {
  'SHA-256 (Web Crypto)': async () => {
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('abc')))].map(x => x.toString(16).padStart(2, '0')).join('');
    krav(h === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', h);
    return 'Kendt testværdi for "abc" passer';
  },
  'Metadata (ExifReader)': async () => {
    await script('exifreader/exif-reader.js');
    const t = ExifReader.load((await bytes('exif.jpg')).buffer, { expanded: true });
    krav(t.exif.Model.description === 'Model A-1', 'model: ' + t.exif.Model.description);
    krav(t.exif.Artist.description === 'Søren Ågård (fiktiv)', 'fotograf: ' + t.exif.Artist.description);
    krav(naer(t.gps.Latitude, 55.2299, 1e-4) && naer(t.gps.Longitude, 11.7609, 1e-4), 'gps');
    const h = ExifReader.load((await bytes('c2pa-no_manifest.jpg')).buffer, { expanded: true });
    return `${t.exif.Model.description}, ${t.exif.Artist.description}, ${t.exif.DateTimeOriginal.description} ${t.exif.OffsetTimeOriginal.description}, ${t.gps.Latitude.toFixed(4)} ${t.gps.Longitude.toFixed(4)}. Grupper i anden fil: ${Object.keys(h).join(', ')}`;
  },
  'Content Credentials (c2pa-web)': async () => {
    const { createC2pa, Reader, Context } = await import(V + 'c2pa/c2pa-web.js');
    const pem = async n => (await fetch(V + 'c2pa/' + n)).text();
    const c = await createC2pa({ wasmSrc: V + 'c2pa/c2pa_bg.wasm', workerSrc: new URL(V + 'c2pa/c2pa_worker.js') });
    const ctx = new Context({ verify: { remoteManifestFetch: false, ocspFetch: false }, trust: { trustAnchors: await pem('C2PA-TRUST-LIST.pem') }, tsaTrust: { trustAnchors: await pem('C2PA-TSA-TRUST-LIST.pem') } });
    const ud = {};
    for (const n of ['C', 'CA', 'E-sig-CA', 'XCA', 'cloud', 'no_manifest']) {
      try {
        const b = await hent(`c2pa-${n}.jpg`);
        const r = await Reader.fromBlob(c, 'image/jpeg', b, ctx);
        if (!r) { ud[n] = 'intet manifest'; continue; }
        const m = await r.manifestStore();
        const fejl = (m.validation_status || []).map(s => s.code).join(' + ');
        ud[n] = (m.validation_state || '?') + (fejl ? ` (${fejl})` : '');
        await r.free();
      } catch (e) { ud[n] = 'fejl: ' + (e.message || e); }
    }
    c.dispose();
    krav(/^Valid/.test(ud.C) && /Invalid/.test(ud['E-sig-CA']) && /Invalid/.test(ud.XCA), JSON.stringify(ud));
    krav(/intet manifest/.test(ud.no_manifest), 'no_manifest: ' + ud.no_manifest);
    return Object.entries(ud).map(([a, b]) => a + ': ' + b).join('; ');
  },
  'Videodata (mediainfo.js)': async () => {
    const { default: mi } = await import(V + 'mediainfo/mediainfo.js');
    const m = await mi({ format: 'object', locateFile: () => V + 'mediainfo/MediaInfoModule.wasm' });
    const ud = [];
    for (const n of ['scener.webm', 'scener.mp4', 'scener.avi']) {
      const b = await hent(n);
      const r = await m.analyzeData(b.size, async (l, o) => new Uint8Array(await b.slice(o, o + l).arrayBuffer()));
      const [g, v, a] = ['General', 'Video', 'Audio'].map(t => r.media.track.find(x => x['@type'] === t));
      krav(naer(+g.Duration, 6, .1) && +v.Width === 640 && naer(+v.FrameRate, 25, .1), n + ' ' + JSON.stringify([g.Duration, v.Width, v.FrameRate]));
      ud.push(`${n}: ${g.Duration} s, ${v.Format} ${v.Width}×${v.Height}, ${v.FrameRate} b/s, ${a.Format}`);
    }
    m.close();
    return ud.join('; ');
  },
  'Enkeltbilleder fra video (browseren)': async () => {
    const v = document.createElement('video'); v.muted = true; v.preload = 'auto';
    const u = URL.createObjectURL(await hent('scener.webm')); v.src = u;
    await new Promise((ok, f) => { v.onloadeddata = ok; v.onerror = () => f(Error('Browseren kan ikke afspille WebM/VP9')); });
    const c = new OffscreenCanvas(64, 36).getContext('2d', { willReadFrequently: true }); const ud = [];
    for (const [t, navn] of [[1, 'blå'], [5, 'rød']]) {
      await new Promise(ok => { v.onseeked = ok; v.currentTime = t; });
      c.drawImage(v, 0, 0, 64, 36); const [r, , b] = c.getImageData(5, 5, 1, 1).data;
      krav(navn === 'blå' ? b > r : r > b, `${t} s er ikke ${navn}`); ud.push(`${t} s: ${navn}`);
    }
    URL.revokeObjectURL(u);
    return `${ud.join(', ')}. requestVideoFrameCallback: ${'requestVideoFrameCallback' in v ? 'ja' : 'nej'}. WebCodecs: ${'VideoDecoder' in window ? 'ja' : 'nej'}. H.264: ${v.canPlayType('video/mp4; codecs="avc1.42E01E"') || 'nej'}. HEVC: ${v.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"') || 'nej'}`;
  },
  'Konvertering af AVI (FFmpeg, én tråd)': async () => {
    const { FFmpeg } = await import(V + 'ffmpeg/index.js');
    const f = new FFmpeg();
    await f.load({ coreURL: V + 'ffmpeg/kerne/ffmpeg-core.js', wasmURL: V + 'ffmpeg/kerne/ffmpeg-core.wasm' });
    await f.createDir('/ind');
    await f.mount('WORKERFS', { files: [new File([await hent('scener.avi')], 'ind.avi')] }, '/ind');
    const t = performance.now();
    krav(await f.exec(['-i', '/ind/ind.avi', '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '1M', '-c:a', 'libvorbis', 'ud.webm']) === 0, 'konvertering');
    const ms = Math.round(performance.now() - t), ud = await f.readFile('ud.webm');
    krav(await f.exec(['-i', '/ind/ind.avi', '-vn', '-c:a', 'copy', 'lyd.mp3']) === 0, 'lydkopi');
    const lyd = await f.readFile('lyd.mp3'); f.terminate();
    krav(ud.length > 5000 && lyd.length > 5000, 'filstørrelse');
    return `6 s video konverteret på ${ms} ms (${Math.round(ud.length / 1024)} kB). Lydspor kopieret uden omkodning (${Math.round(lyd.length / 1024)} kB)`;
  },
  'Tekstgenkendelse (Tesseract, dansk)': async () => {
    const T = (await import(V + 'tesseract/tesseract.esm.min.js')).default;
    const w = await T.createWorker(['dan', 'eng'], 1, { workerPath: V + 'tesseract/worker.min.js', corePath: V + 'tesseract/kerne', langPath: V + 'tesseract/sprog', workerBlobURL: false, cacheMethod: 'none' });
    const { data } = await w.recognize(await hent('tekst.png')); await w.terminate();
    const l = data.text.trim().split(/\n+/);
    krav(l.join('|') === 'Rådhuspladsen 12|Købmandsgården åben|Kør forsigtigt i byen', l.join('|'));
    return l.join(' / ') + `. Sikkerhed ${Math.round(data.confidence)}`;
  },
  'HEIC (libheif)': async () => {
    await script('libheif/libheif.js');
    const m = await libheif({ wasmBinary: await (await fetch(V + 'libheif/libheif.wasm')).arrayBuffer() });
    const i = new m.HeifDecoder().decode(await bytes('test.heic'))[0], b = i.get_width(), h = i.get_height();
    const d = { data: new Uint8ClampedArray(b * h * 4), width: b, height: h };
    await new Promise((ok, f) => i.display(d, r => r ? ok() : f(Error('Afkodning mislykkedes'))));
    krav(b === 1200 && h === 800 && d.data.some(x => x > 0), `${b}×${h}`);
    let egen = 'nej'; try { await createImageBitmap(await hent('test.heic')); egen = 'ja'; } catch { /* forventet uden for Safari */ }
    return `${b}×${h}. Browserens egen afkoder: ${egen}`;
  },
  'TIFF (UTIF)': async () => {
    await script('utif/pako.min.js'); await script('utif/UTIF.js');
    const b = (await bytes('test.tiff')).buffer, i = UTIF.decode(b); UTIF.decodeImage(b, i[0]);
    const p = UTIF.toRGBA8(i[0]); krav(i[0].width === 1200 && p.length === 1200 * 800 * 4, 'størrelse');
    return `${i[0].width}×${i[0].height}`;
  },
  'Fast JPEG-koder til ELA (MozJPEG)': async () => {
    const { default: lav } = await import(V + 'mozjpeg/mozjpeg_enc.js');
    const m = await lav({ locateFile: () => V + 'mozjpeg/mozjpeg_enc.wasm' });
    const p = new Uint8Array(256 * 256 * 4).map((_, i) => i % 4 === 3 ? 255 : (i * 7 + (i >> 9) * 13) % 256);
    const o = { quality: 90, baseline: true, arithmetic: false, progressive: false, optimize_coding: true, smoothing: 0, color_space: 3, quant_table: 0, trellis_multipass: false, trellis_opt_zero: false, trellis_opt_table: false, trellis_loops: 1, auto_subsample: false, chroma_subsample: 1, separate_chroma_quality: false, chroma_quality: 90 };
    const j = m.encode(p, 256, 256, o); krav(j[0] === 0xff && j[1] === 0xd8, 'ikke JPEG');
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(j)))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');
    return `${j.length} byte, fingeraftryk ${h}. Skal være ens i alle browsere`;
  },
  'Solposition (SunCalc)': async () => {
    const S = await import(V + 'suncalc/index.js');
    // Uafhængigt facit: ved sand middag på sommersolhverv er højden 90 − breddegrad + 23,44.
    const t = S.getTimes(new Date('2024-06-21T12:00:00Z'), 55.2299, 11.7609), p = S.getPosition(t.solarNoon, 55.2299, 11.7609);
    krav(naer(p.altitude, 90 - 55.2299 + 23.44, .1) && naer(p.azimuth, 180, .5), JSON.stringify(p));
    const k = d => d.toLocaleTimeString('da-DK', { timeZone: 'Europe/Copenhagen', hour: '2-digit', minute: '2-digit' });
    return `Næstved 21.06.2024: op ${k(t.sunrise)}, ned ${k(t.sunset)}, højest ${p.altitude.toFixed(1)}° i retning ${p.azimuth.toFixed(0)}°`;
  },
  'Tidszone uden netopslag (tz-lookup)': async () => {
    await script('tz-lookup/tz.js'); const z = [tzlookup(55.23, 11.76), tzlookup(40.71, -74), tzlookup(35.68, 139.69)];
    krav(z.join() === 'Europe/Copenhagen,America/New_York,Asia/Tokyo', z.join()); return z.join(', ');
  },
  'Kort uden fliser (Leaflet)': async () => {
    await script('leaflet/leaflet.js'); const d = document.createElement('div'); d.style.cssText = 'width:300px;height:200px;position:absolute;left:-999px'; document.body.append(d);
    const m = L.map(d).setView([55.2299, 11.7609], 12); const a = m.distance([55.2299, 11.7609], [55.6761, 12.5683]) / 1000; m.remove(); d.remove();
    krav(naer(a, 71, 1.5), 'afstand ' + a); return `Kort oprettet. Næstved–København ${a.toFixed(1).replace('.', ',')} km i luftlinje`;
  },
  'PDF (pdfmake)': async () => {
    await script('pdfmake/pdfmake.min.js'); await script('pdfmake/vfs_fonts.js');
    const p = pdfMake.createPdf({ info: { title: 'Prøve', producer: 'VERIFIKATION', creator: 'VERIFIKATION' }, content: ['Æ, ø og å: Rådhuspladsen, Købmandsgården', 'a'.repeat(300), { table: { headerRows: 1, body: [['Felt', 'Værdi'], ...Array.from({ length: 80 }, (_, i) => ['Række ' + i, 'Blåbærgrød'])] } }] });
    const b = await p.getBlob(); window.__pdf = b; krav(b.size > 5000, 'størrelse'); return `${Math.round(b.size / 1024)} kB, flere sider, dansk tekst`;
  },
  'Lokal lagring (IndexedDB)': async () => {
    const n = 'verifikation-proeve', aabn = () => new Promise((ok, f) => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => r.result.createObjectStore('a'); r.onsuccess = () => ok(r.result); r.onerror = () => f(r.error); });
    let d = await aabn(); await new Promise((ok, f) => { const t = d.transaction('a', 'readwrite'); t.objectStore('a').put(new Blob(['æøå']), 1); t.oncomplete = ok; t.onerror = () => f(t.error); }); d.close();
    d = await aabn(); const b = await new Promise(ok => { d.transaction('a').objectStore('a').get(1).onsuccess = e => ok(e.target.result); });
    krav(await b.text() === 'æøå', 'indhold'); d.close(); indexedDB.deleteDatabase(n);
    const q = await navigator.storage?.estimate?.(); return `Fil gemt og læst igen. Oplyst plads: ${q ? (q.quota / 1e9).toFixed(1).replace('.', ',') + ' GB' : 'ukendt'}`;
  },
};

const log = [], egneKald = new Set(); // kald, brugeren selv har startet med vejrknappen
function raekke(sted, navn) { const r = document.createElement('tr'); for (const t of [navn, 'Kører', '', '']) { const d = document.createElement('td'); d.textContent = t; r.append(d); } sted.append(r); return r.children; }
async function koer(sted, navn, fn) {
  const c = raekke(sted, navn), t = performance.now(); let ok = true, tekst;
  try { tekst = await Promise.race([fn(), new Promise((_, f) => setTimeout(() => f(Error('Ikke færdig efter 3 minutter')), 180000))]); } catch (e) { ok = false; tekst = String(e?.message || e); }
  const ms = Math.round(performance.now() - t); c[1].textContent = ok ? 'Bestået' : 'Ikke bestået'; c[1].className = ok ? 'ok' : 'fejl'; c[2].textContent = ms.toLocaleString('da-DK') + ' ms'; c[3].textContent = tekst;
  log.push({ navn, ok, ms, tekst });
}
const id = i => document.getElementById(i);
id('alle').onclick = async () => {
  id('alle').disabled = true; id('ud').replaceChildren(); log.length = 0;
  for (const [n, f] of Object.entries(proever)) await koer(id('ud'), n, f);
  await koer(id('ud'), 'Ingen eksterne kald fra siden', async () => { const x = performance.getEntriesByType('resource').map(r => r.name).filter(u => !egneKald.has(u)).filter(u => /^https?:/.test(u) && !u.startsWith(location.origin)); krav(!x.length, x.join(', ')); return `crossOriginIsolated: ${window.crossOriginIsolated}`; });
  window.__log = log; id('alle').disabled = false; id('kopi').disabled = false;
};
id('kopi').onclick = async () => { await navigator.clipboard.writeText(navigator.userAgent + '\n' + log.map(l => `${l.ok ? 'OK' : 'FEJL'}\t${l.navn}\t${l.ms} ms\t${l.tekst}`).join('\n')); id('kopi').textContent = 'Kopieret'; };
id('net').onclick = async () => {
  id('net').disabled = true; id('netud').replaceChildren();
  const j = async u => { egneKald.add(u); const r = await fetch(u); if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); };
  await koer(id('netud'), 'Open-Meteo', async () => { const d = await j('https://archive-api.open-meteo.com/v1/archive?latitude=55.23&longitude=11.76&start_date=2024-06-21&end_date=2024-06-21&hourly=temperature_2m,cloud_cover&timezone=Europe%2FCopenhagen'); return `Kl. 13: ${d.hourly.temperature_2m[13]} °C, skydække ${d.hourly.cloud_cover[13]} %, gitterpunkt ${d.latitude} ${d.longitude}`; });
  await koer(id('netud'), 'DMI', async () => { const d = await j('https://opendataapi.dmi.dk/v2/metObs/collections/observation/items?bbox=11.2,55.0,12.2,55.5&datetime=2024-06-21T11:00:00Z/2024-06-21T11:10:00Z&parameterId=temp_dry&limit=20'); return `${d.numberReturned} observationer: ` + d.features.map(f => `station ${f.properties.stationId} ${f.properties.value} °C`).join(', '); });
  // Sendes med en ugyldig nøgle og uden billede. Kan svaret læses, må browseren kontakte tjenesten direkte.
  await koer(id('netud'), 'Google Cloud Vision, adgang fra browseren', async () => { const u = 'https://vision.googleapis.com/v1/images:annotate'; egneKald.add(u); const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': 'proeve' }, body: '{"requests":[]}', credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' }), d = await r.json(); if (r.status !== 400 && r.status !== 403) throw Error('HTTP ' + r.status); return `Svar ${r.status} kan læses: ${d.error?.details?.map(x => x.reason).filter(Boolean).join() || d.error?.status}`; });
  id('net').disabled = false;
};
