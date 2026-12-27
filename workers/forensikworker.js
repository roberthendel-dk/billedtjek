// Holder billedets pixels og kører analyserne. Billedet afkodes til filens egne værdier uden farveprofil.
import * as A from '../js/analyse/forensik.js';
import { laesPixels } from '../js/analyse/pixels.js';
const V = new URL('../vendor/mozjpeg/', import.meta.url).href, moz = {}; let raa, op, o = 1, info, andet, sidste;
const modul = n => moz[n] ||= import(`${V}mozjpeg_${n}.js`).then(m => m.default({ locateFile: () => `${V}mozjpeg_${n}.wasm` }));
const MAKS = 50e6;
async function browser(blob, maal) { const b = await createImageBitmap(blob, { imageOrientation: 'from-image', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), s = Math.min(1, Math.sqrt((maal || MAKS) / (b.width * b.height))), w = Math.max(1, Math.floor(b.width * s)), h = Math.max(1, Math.floor(b.height * s)), m = s < 1 ? await createImageBitmap(b, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) : b; try { const d = await laesPixels(m); return { i: { data: d.data, width: w, height: h }, skala: s, stoej: d.stoej }; } finally { m.close(); b.close(); } }
const vend = i => o === 1 ? i : A.drej(i, o), bitmap = i => createImageBitmap(new ImageData(i.data, i.width, i.height));
async function afkod({ fil, mime, format, orientering, pixels }) {
  if (pixels) return { i: pixels, o: 1, skala: 1, afkoder: format === 'HEIC' ? 'libheif' : 'UTIF' };
  if (format === 'JPEG') try { const d = (await modul('dec')).decode(new Uint8Array(await fil.arrayBuffer()), false); if (d?.width) { const i = { data: new Uint8ClampedArray(d.data), width: d.width, height: d.height }; if (i.width * i.height <= MAKS) return { i, o: orientering || 1, skala: 1, afkoder: 'MozJPEG' }; } } catch { /* CMYK og beskadigede filer: prøv browseren */ }
  const r = await browser(new Blob([fil], { type: mime })); return { ...r, o: 1, afkoder: 'Browseren' };
}
async function gem(q, dele) { const [e, d] = await Promise.all([modul('enc'), modul('dec')]), j = e.encode(raa.data, raa.width, raa.height, A.mozvalg(q, dele)), r = d.decode(new Uint8Array(j), true); return { data: r.data, width: r.width, height: r.height }; }
const T = {
  async aabn(m) { const r = await afkod(m); raa = r.i; o = r.o; op = vend(raa); info = { bredde: op.width, hoejde: op.height, skala: r.skala, afkoder: r.afkoder, orientering: o, stoej: !!r.stoej }; sidste = null; andet = null; return { ...info, bitmap: await bitmap(op) }; },
  async analyse({ metode, p }, f) {
    let u, ekstra = {}; if (['graa', 'negativ', 'kanal', 'kontrast', 'kanter', 'stoej'].includes(metode)) u = A[metode](raa, p);
    else if (metode === 'ela') u = A.forskel(raa, await gem(p.kvalitet, p.dele), p.styrke);
    else if (metode === 'komprimering') { const [e, d] = await Promise.all([modul('enc'), modul('dec')]), r = A.komprimering(raa, p.filkvalitet, q => { const j = e.encode(raa.data, raa.width, raa.height, A.mozvalg(q, p.dele)); return d.decode(new Uint8Array(j), true); }, f); if (r.grund) return { grund: r.grund }; u = r.billede; ekstra = { kvaliteter: r.kvaliteter, omraader: r.omraader.map(x => ({ ...A.drejRekt(x, raa.width, raa.height, o), kvalitet: x.kvalitet })) }; }
    else if (metode === 'kopi') { sidste = null; return A.kopierede(op, p, f); } else if (metode === 'histogram') return A.histogram(raa); sidste = vend(u); return { ...ekstra, bitmap: await bitmap(sidste) };
  },
  async sammenlign(m) { const r = await afkod(m); andet = A.drej(r.i, r.o); const h = A.phash(op), h2 = A.phash(andet); sidste = andet; const ens = andet.width === op.width && andet.height === op.height; let forskelle = null; if (ens) { let n = 0; for (let k = 0; k < op.data.length; k += 4) if (Math.max(Math.abs(op.data[k] - andet.data[k]), Math.abs(op.data[k + 1] - andet.data[k + 1]), Math.abs(op.data[k + 2] - andet.data[k + 2])) > 24) n++; forskelle = n / (op.width * op.height); } return { bredde: andet.width, hoejde: andet.height, stoej: !!r.stoej, hash: A.hashtekst(h), hash2: A.hashtekst(h2), afstand: A.hashafstand(h, h2), spejlet: A.hashafstand(h, A.phash(andet, true)), forskelle, bitmap: await bitmap(andet) }; },
  // De beregnede pixels direkte, uden om lærred og billedfil. Bruges af test.html.
  raa({ rekt, lag }) { return A.udsnit(lag === 'analyse' && sidste ? sidste : op, rekt); },
  pixel({ x, y }) { const R = 5, g = []; for (let q = y - R; q <= y + R; q++) for (let p = x - R; p <= x + R; p++) { const k = (q * op.width + p) * 4; g.push(p < 0 || q < 0 || p >= op.width || q >= op.height ? null : [op.data[k], op.data[k + 1], op.data[k + 2]]); } return { x, y, gitter: g, midt: g[60] }; },
  async udsnit({ rekt, lag, maks, som, gang = 1 }) { const k = lag === 'analyse' && sidste ? sidste : op, u = A.udsnit(k, rekt || { x: 0, y: 0, w: k.width, h: k.height }), s = Math.min(gang, (maks || 1e9) / Math.max(u.width, u.height)), c = new OffscreenCanvas(Math.max(1, Math.round(u.width * s)), Math.max(1, Math.round(u.height * s))), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(await bitmap(u), 0, 0, c.width, c.height); return { blob: await c.convertToBlob({ type: som || 'image/png', quality: .9 }) }; },
};
let koe = Promise.resolve();
onmessage = ({ data: { id, type, ...m } }) => { koe = koe.then(async () => { try { const r = await T[type](m, andel => postMessage({ id, andel })), t = r.bitmap ? [r.bitmap] : []; postMessage({ id, r }, t); } catch (e) { postMessage({ id, fejl: String(e?.message || e) }); } }); };
