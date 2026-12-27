// Én worker pr. åbnet billede. Afbryd lukker den og åbner billedet igen.
export class Motor {
  constructor() { this.v = new Map(); this.n = 0; this.start(); }
  start() { this.w = new Worker(new URL('../../workers/forensikworker.js', import.meta.url), { type: 'module' }); this.w.onmessage = ({ data: d }) => { const x = this.v.get(d.id); if (!x) return; if ('andel' in d) { x.f?.(d.andel); return; } this.v.delete(d.id); d.fejl ? x.nej(Error(d.fejl)) : x.ok(d.r); }; this.w.onerror = e => { for (const x of this.v.values()) x.nej(Error(e.message || 'Analysen stoppede. Billedet kan være for stort til browserens hukommelse.')); this.v.clear(); }; }
  kald(type, m = {}, f) { return new Promise((ok, nej) => { const id = ++this.n; this.v.set(id, { ok, nej, f }); this.w.postMessage({ id, type, ...m }); }); }
  luk() { this.w.terminate(); for (const x of this.v.values()) x.nej(Object.assign(Error('Afbrudt'), { afbrudt: true })); this.v.clear(); }
}
const pixels = (fil, format) => new Promise((ok, f) => { const w = new Worker(new URL('../../workers/afkodworker.js', import.meta.url)); w.onmessage = e => { w.terminate(); e.data.pixels ? ok(e.data.pixels) : f(Error(e.data.fejl)); }; w.onerror = () => { w.terminate(); f(Error('Filen kunne ikke afkodes')); }; w.postMessage({ fil, format, raa: true }); });
export const aabnbesked = async (f, fil) => ({ fil, mime: f.mime, format: f.format, orientering: f.metadata?.drejning || 1, pixels: ['HEIC', 'TIFF'].includes(f.format) ? await pixels(fil, f.format) : null });
