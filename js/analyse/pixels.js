// Private vinduer i Firefox og Safari lægger svag støj på billeddata, som en side læser fra et lærred. Det skal gøre sporing sværere, men ødelægger målinger.
// Her opdages støjen med et kendt mønster, og billedet læses om muligt ad en anden vej, som er prøvet med det samme mønster.
const N = 64, moenster = () => { const d = new Uint8ClampedArray(N * N * 4); let x = 1234567; for (let i = 0; i < d.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = i % 4 === 3 ? 255 : x & 255; } return d; };
const ens = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const laerred = b => { const x = new OffscreenCanvas(b.width, b.height).getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); return x.getImageData(0, 0, b.width, b.height).data; };
// Læser gennem WebCodecs uden om lærredet.
async function ramme(b) {
  const v = new VideoFrame(b, { timestamp: 0 }); try { const bgr = /^BGR/.test(v.format), uden = /X$/.test(v.format); if (!bgr && !/^RGB/.test(v.format)) throw Error('format'); const w = v.visibleRect.width, h = v.visibleRect.height; if (w !== b.width || h !== b.height) throw Error('mål'); const u = new Uint8ClampedArray(w * h * 4); await v.copyTo(u, { layout: [{ offset: 0, stride: w * 4 }] }); if (bgr) for (let i = 0; i < u.length; i += 4) { const r = u[i + 2]; u[i + 2] = u[i]; u[i] = r; } if (uden) for (let i = 3; i < u.length; i += 4) u[i] = 255; return u; } finally { v.close(); }
}
export const STOEJ = 'Browseren lægger svag støj på billeddata for at gøre sporing sværere. Det sker i private vinduer og ved streng beskyttelse mod sporing. Resultatet kan derfor være unøjagtigt. Brug et almindeligt vindue, eller slå beskyttelsen fra for denne side.';
let svar; // 'laerred' når læsningen er præcis, 'ramme' når kun omvejen er, 'stoej' når ingen af dem er
export const metode = () => svar ||= (async () => { const m = moenster(), b = await createImageBitmap(new ImageData(m, N, N), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); try { if (ens(laerred(b), m)) return 'laerred'; try { if (ens(await ramme(b), m)) return 'ramme'; } catch { /* omvejen findes ikke */ } return 'stoej'; } finally { b.close(); } })().catch(() => 'laerred');
export async function laesPixels(b) { const m = await metode(); if (m === 'ramme') try { return { data: await ramme(b), stoej: false }; } catch { return { data: laerred(b), stoej: true }; } return { data: laerred(b), stoej: m === 'stoej' }; }
// Bruges, hvor pixels kun kan læses fra et lærred, for eksempel i videoer.
export const laerredStoejer = async () => await metode() !== 'laerred';
