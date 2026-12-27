// Adgang til videoworkeren og til FFmpeg som reserveløsning.
import { erFortrolig, spaerring } from '../kerne/netvaerk.js';
const afbrudt = () => Object.assign(Error('Afbrudt'), { afbrudt: true });
export class Videomotor {
  constructor(fil) { this.v = new Map(); this.n = 0; this.w = new Worker(new URL('../../workers/videoworker.js', import.meta.url), { type: 'module' }); this.fil = fil; this.w.onmessage = ({ data: d }) => { const x = this.v.get(d.id); if (!x) return; if ('andel' in d) { x.f?.(d.andel, d.del); return; } this.v.delete(d.id); d.fejl ? x.nej(Error(d.fejl)) : x.ok(d.r); }; this.w.onerror = e => { for (const x of this.v.values()) x.nej(Error(e.message || 'Analysen stoppede uventet.')); this.v.clear(); }; }
  kald(type, m = {}, f) { return new Promise((ok, nej) => { const id = ++this.n; this.v.set(id, { ok, nej, f }); this.w.postMessage({ id, type, ...m, ...(this.fil ? { fil: this.fil } : {}) }); this.fil = null; }); }
  luk() { this.w.terminate(); for (const x of this.v.values()) x.nej(afbrudt()); this.v.clear(); }
}
// En lang opgave i sin egen worker, så afspilleren stadig svarer. afbryd() lukker workeren.
export function opgave(fil, type, m, f) { const v = new Videomotor(fil), l = v.kald(type, m, f).finally(() => v.luk()); return { loefte: l, afbryd: () => v.luk() }; }
export function ffmpeg(fil, argumenter, ud, f) {
  let x, stoppet = false; const loefte = (async () => {
    if (erFortrolig() && !spaerring().serviceworker) throw Error('Omkodning er ikke mulig i fortrolig tilstand, før browserens spærring er aktiv. Genindlæs siden, og prøv igen.');
    const V = new URL('../../', import.meta.url), { FFmpeg } = await import('../../vendor/ffmpeg/index.js'); if (stoppet) throw afbrudt(); x = new FFmpeg(); let varighed = 0, sidst = ''; x.on('log', ({ message: m }) => { sidst = m || sidst; const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(m); if (d) varighed = d[1] * 3600 + d[2] * 60 + +d[3]; const t = /time=(\d+):(\d+):([\d.]+)/.exec(m); if (t && varighed) f?.(Math.min(1, (t[1] * 3600 + t[2] * 60 + +t[3]) / varighed)); });
    try { await x.load({ coreURL: V + 'vendor/ffmpeg/kerne/ffmpeg-core.js', wasmURL: V + 'vendor/ffmpeg/kerne/ffmpeg-core.wasm', classWorkerURL: V + 'workers/ffmpegworker.js' }); await x.createDir('/ind'); await x.mount('WORKERFS', { files: [new File([fil], 'kilde')] }, '/ind'); const k = await x.exec(['-hide_banner', '-i', '/ind/kilde', ...argumenter, ud]); if (k !== 0) throw Error('FFmpeg kunne ikke behandle filen. ' + sidst); return await x.readFile(ud); }
    catch (e) { throw stoppet ? afbrudt() : e instanceof Error ? e : Error(String(e)); } finally { x.terminate(); }
  })(); return { loefte, afbryd() { stoppet = true; x?.terminate(); } };
}
export const afspilningskopi = (fil, f) => { const o = ffmpeg(fil, ['-map', '0:v:0', '-map', '0:a:0?', '-vf', "scale='min(1280,iw)':-2,format=yuv420p", '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '18', '-c:a', 'aac', '-movflags', '+faststart'], 'ud.mp4', f); return { ...o, loefte: o.loefte.then(b => new File([b], 'kopi.mp4', { type: 'video/mp4' })) }; };
