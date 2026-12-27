// Tekstgenkendelse med Tesseract. Kernen, sprogdata og worker ligger i appen, og workeren er spærret for netkald.
export const OCRVAERKTOEJ = 'Tesseract.js 7.0.0', OMRAADER = { vejskilt: 'Vejskilt', butik: 'Butiksnavn', nummerplade: 'Nummerplade', adresse: 'Adresse', reklame: 'Reklame', telefon: 'Telefonnummer', dokument: 'Dokument', vandmaerke: 'Vandmærke', andet: 'Andet' };
const V = new URL('../../vendor/tesseract/', import.meta.url).href; let w, sprog, lyt = () => {};
export async function laesTekst(blob, sp, fremdrift) {
  lyt = fremdrift; const T = (await import(V + 'tesseract.esm.min.js')).default;
  if (!w || sprog !== sp.join()) { await luk(); w = await T.createWorker(sp, 1, { workerPath: new URL('../../workers/tesseractworker.js', import.meta.url).href, corePath: V + 'kerne', langPath: V + 'sprog', workerBlobURL: false, cacheMethod: 'none', logger: m => lyt(m.status === 'recognizing text' ? m.progress : null) }); sprog = sp.join(); }
  const { data } = await w.recognize(blob); return { tekst: data.text.trim().replace(/\n{2,}/g, '\n'), sikkerhed: Math.round(data.confidence) };
}
export async function luk() { const x = w; w = null; if (x) await x.terminate(); }
