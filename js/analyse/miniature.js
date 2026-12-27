import { h } from '../kerne/dom.js';
const MAKS = 640, tid = (ms, t) => new Promise((_, f) => setTimeout(() => f(Error(t)), ms));
function tegn(kilde, b, hj) {
  const s = Math.min(1, MAKS / Math.max(b, hj)), c = h('canvas', { width: Math.max(1, Math.round(b * s)), height: Math.max(1, Math.round(hj * s)) }), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(kilde, 0, 0, c.width, c.height); return new Promise((ok, f) => c.toBlob(r => r ? ok(r) : f(Error('Kunne ikke lave miniature')), 'image/jpeg', .82));
}
async function egen(fil, mime) { const b = await createImageBitmap(new Blob([fil], { type: mime }), { imageOrientation: 'from-image' }); try { return await tegn(b, b.width, b.height); } finally { b.close(); } }
// Et billedelement er mere tolerant end createImageBitmap og kan vise begyndelsen af en afkortet fil.
async function element(fil, mime) { const u = URL.createObjectURL(new Blob([fil], { type: mime })), i = h('img'); try { await new Promise((ok, f) => { i.onload = ok; i.onerror = () => f(Error('afkodning')); i.src = u; }); return await tegn(i, i.naturalWidth, i.naturalHeight); } finally { URL.revokeObjectURL(u); } }
async function video(fil, mime) {
  const v = h('video', { muted: true, playsinline: true, preload: 'auto' }), u = URL.createObjectURL(new Blob([fil], { type: mime === 'video/quicktime' ? 'video/mp4' : mime })); v.muted = true;
  try {
    await Promise.race([new Promise((ok, f) => { v.onloadeddata = ok; v.onerror = () => f(Error('codec')); v.src = u; }), tid(15000, 'tid')]); if (!v.videoWidth) throw Error('codec');
    await Promise.race([new Promise(ok => { v.onseeked = ok; v.currentTime = Math.min(1, (v.duration || 0) / 10); }), tid(8000, 'tid')]); return await tegn(v, v.videoWidth, v.videoHeight);
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); }
}
const worker = (fil, format) => new Promise((ok, f) => { const w = new Worker(new URL('../../workers/afkodworker.js', import.meta.url)); const slut = fn => x => { w.terminate(); fn(x); }; w.onmessage = e => e.data.blob ? slut(ok)(e.data.blob) : slut(f)(Error(e.data.fejl)); w.onerror = slut(() => f(Error('Afkoderen stoppede'))); w.postMessage({ fil, format, maks: MAKS }); });
// Giver { blob, afkoder } eller { grund }.
export async function lavMiniature(fil, r) {
  if (r.type === 'video') { try { return { blob: await video(fil, r.mime), afkoder: 'Browseren' }; } catch { return { grund: `Browseren kan ikke afspille ${r.teknik.metode || 'videoens codec'} i ${r.format}. De tekniske oplysninger er læst alligevel.` }; } }
  if (r.type !== 'image') return { grund: 'Filtypen kan ikke vises.' };
  try { return { blob: await egen(fil, r.mime), afkoder: 'Browseren' }; } catch { /* prøv egen afkoder */ }
  try { return { blob: await element(fil, r.mime), afkoder: 'Browseren' }; } catch { /* ligeså */ }
  if (r.format === 'HEIC' || r.format === 'TIFF') try { return { blob: await worker(fil, r.format), afkoder: r.format === 'HEIC' ? 'libheif' : 'UTIF' }; } catch { /* nedenfor */ }
  return { grund: r.teknik.beskadiget || r.teknik.afkortet ? 'Billedet kan ikke vises. Filen er formentlig beskadiget.' : 'Billedet kan ikke vises. Enten er filen beskadiget, eller også understøtter browseren ikke varianten.' };
}
