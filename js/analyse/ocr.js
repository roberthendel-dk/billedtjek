// Tekstgenkendelse med Tesseract. Kernen, sprogdata og worker ligger i appen, og workeren er spærret for netkald.
export const OCRVAERKTOEJ = 'Tesseract.js 7.0.0', OMRAADER = { vejskilt: 'Vejskilt', butik: 'Butiksnavn', nummerplade: 'Nummerplade', adresse: 'Adresse', reklame: 'Reklame', telefon: 'Telefonnummer', dokument: 'Dokument', vandmaerke: 'Vandmærke', andet: 'Andet' };
const V = new URL('../../vendor/tesseract/', import.meta.url).href;
export class Laeser {
  async laes(blob, sp, fremdrift = () => {}) {
    this.lyt = fremdrift; const T = (await import(V + 'tesseract.esm.min.js')).default;
    if (!this.w || this.sprog !== sp.join()) { await this.luk(); this.w = await T.createWorker(sp, 1, { workerPath: new URL('../../workers/tesseractworker.js', import.meta.url).href, corePath: V + 'kerne', langPath: V + 'sprog', workerBlobURL: false, cacheMethod: 'none', logger: m => this.lyt(m.status === 'recognizing text' ? m.progress : null) }); this.sprog = sp.join(); }
    const { data } = await this.w.recognize(blob); return { tekst: data.text.trim().replace(/\n{2,}/g, '\n'), sikkerhed: Math.round(data.confidence) };
  }
  async luk() { const x = this.w; this.w = null; if (x) await x.terminate(); }
}
const faelles = new Laeser(); export const laesTekst = (b, sp, f) => faelles.laes(b, sp, f), luk = () => faelles.luk();
