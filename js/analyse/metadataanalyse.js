// Kører metadata- og signaturanalysen og gemmer resultatet på undersøgelsen.
import * as S from '../data/sager.js';
import { script } from '../kerne/dom.js';
import { erFortrolig, spaerring } from '../kerne/netvaerk.js';
import { fraBillede, fraVideo, METADATAVERSION } from './metadata.js';
import { undersoeg, C2PAVERSION, BIBLIOTEK, LISTEDATO } from './c2pa.js';
export const miniaturer = new Map(); // indlejrede miniaturer. Findes kun, mens originalen er åben.
const videospor = fil => new Promise((ok, f) => { const w = new Worker(new URL('../../workers/filworker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: d }) => { if (d.fremdrift) return; w.terminate(); d.fejl ? f(Error(d.fejl)) : ok(d.spor); }; w.onerror = e => { w.terminate(); f(Error(e.message || 'Analysen stoppede uventet')); }; w.postMessage({ fil, opgave: 'spor' }); });
async function exif(fil) { await script('vendor/exifreader/exif-reader.js'); return window.ExifReader.load(await fil.arrayBuffer(), { expanded: true, includeUnknown: true }); }
const graa = async (blob, trim) => {
  const b = await createImageBitmap(blob, { imageOrientation: 'none' }).catch(() => createImageBitmap(blob)), c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); let y0 = 0, y1 = b.height, x0 = 0, x1 = b.width;
  if (trim) { const d = x.getImageData(0, 0, b.width, b.height).data, ly = (px, py) => { const i = (py * b.width + px) * 4; return d[i] + d[i + 1] + d[i + 2]; }, sort = (n, f) => { let s = 0; for (let i = 0; i < n; i++) s += f(i); return s / n < 24; }; while (y0 < b.height / 4 && sort(b.width, i => ly(i, y0))) y0++; while (y1 > b.height * .75 && sort(b.width, i => ly(i, y1 - 1))) y1--; while (x0 < b.width / 4 && sort(b.height, i => ly(x0, i))) x0++; while (x1 > b.width * .75 && sort(b.height, i => ly(x1 - 1, i))) x1--; }
  const l = new OffscreenCanvas(32, 32).getContext('2d', { willReadFrequently: true }); l.imageSmoothingQuality = 'high'; l.drawImage(c, x0, y0, x1 - x0, y1 - y0, 0, 0, 32, 32); const p = l.getImageData(0, 0, 32, 32).data, v = Float64Array.from({ length: 1024 }, (_, i) => .299 * p[4 * i] + .587 * p[4 * i + 1] + .114 * p[4 * i + 2]); return { v, forhold: (x1 - x0) / (y1 - y0) };
};
// Lighed mellem den indlejrede miniature og billedet: korrelation 1 er ens.
export async function sammenlignMiniature(mini, fil) {
  const [a, b] = await Promise.all([graa(mini, true), graa(fil, false)]), m = v => v.reduce((s, x) => s + x, 0) / v.length, ma = m(a.v), mb = m(b.v); let ab = 0, aa = 0, bb = 0; for (let i = 0; i < 1024; i++) { const x = a.v[i] - ma, y = b.v[i] - mb; ab += x * y; aa += x * x; bb += y * y; }
  const k = aa && bb ? ab / Math.sqrt(aa * bb) : 0, f = a.forhold / b.forhold; return { korrelation: Math.round(k * 1000) / 1000, forholdAfviger: Math.abs(Math.log(f)) > .06, ens: k > .93 && Math.abs(Math.log(f)) <= .06 };
}
export async function koerMetadata(sag, post, fil) {
  let r; if (post.type === 'video') r = fraVideo(await videospor(fil)); else if (post.type === 'image' && fil.size <= 256e6) { let t; try { t = await exif(fil); } catch (e) { if (!/No Exif data|Invalid image format/i.test(e.message)) throw e; t = {}; } r = fraBillede(t); if (t.Thumbnail?.image?.byteLength) { const b = new Blob([t.Thumbnail.image], { type: 'image/jpeg' }); miniaturer.set(post.id, b); try { r.miniature = await sammenlignMiniature(b, new Blob([fil], { type: post.mime })); } catch { /* browseren kan ikke vise billedet */ } } } else return;
  const poster = [['metadata-laest', { fil: post.id, antal: r.felter.length }]]; if (r.ai.length) poster.push(['metadata-ai', { fil: post.id, felter: r.ai.map(a => a.felt) }, { kategori: 'teknisk' }]);
  await S.skrivAnalyse(sag, post, { metode: 'metadata', version: METADATAVERSION, vaerktoej: post.type === 'video' ? 'mediainfo.js 0.3.9' : 'ExifReader 4.59.0', resultat: r }, poster);
  // Findes der intet mærke, er svaret givet uden at hente det store bibliotek.
  if (post.c2pamaerke === false && !r.provenance) await S.skrivAnalyse(sag, post, { metode: 'c2pa', version: C2PAVERSION, vaerktoej: 'Søgning efter manifest', resultat: { tilstand: 'ingen' } }, [['c2pa', { fil: post.id, tilstand: 'ingen' }]]);
}
export async function koerC2pa(sag, post, fil) {
  if (erFortrolig() && !spaerring().serviceworker) throw Error('Signaturen kan ikke undersøges i fortrolig tilstand, før browserens spærring er aktiv. Genindlæs siden, og prøv igen.');
  const r = await undersoeg(fil, post.mime); await S.skrivAnalyse(sag, post, { metode: 'c2pa', version: C2PAVERSION, vaerktoej: BIBLIOTEK, listedato: LISTEDATO, resultat: r }, [['c2pa', { fil: post.id, tilstand: r.tilstand }, r.tilstand === 'ingen' || r.tilstand === 'ukendt' ? {} : { kategori: r.tilstand === 'ugyldig' ? 'uoverensstemmelse' : 'teknisk' }]]); return r;
}
