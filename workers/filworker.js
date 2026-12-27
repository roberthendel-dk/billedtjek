// Læser filen, beregner SHA-256 og tekniske oplysninger. Filen ændres aldrig og forlader ikke browseren.
import { genkend, laesBillede } from '../js/analyse/filformat.js';
import { Sha256, hex } from '../js/analyse/sha256.js';
const fremdrift = (trin, andel) => postMessage({ fremdrift: { trin, andel } });

async function video(fil) {
  const { default: mi } = await import('../vendor/mediainfo/mediainfo.js');
  const m = await mi({ format: 'object', locateFile: () => new URL('../vendor/mediainfo/MediaInfoModule.wasm', import.meta.url).href });
  try {
    const r = await m.analyzeData(fil.size, async (l, o) => new Uint8Array(await fil.slice(o, o + l).arrayBuffer())), spor = r.media?.track || [];
    const g = spor.find(t => t['@type'] === 'General') || {}, v = spor.find(t => t['@type'] === 'Video'), a = spor.filter(t => t['@type'] === 'Audio'), n = x => x == null || x === '' ? undefined : +x;
    if (!v) return { beskadiget: true };
    return { bredde: n(v.Width), hoejde: n(v.Height), dybde: n(v.BitDepth), farverum: v.ColorSpace === 'YUV' ? 'YCbCr' : v.ColorSpace, delproeve: v.ChromaSubsampling, metode: v.Format, tabt: v.Compression_Mode === 'Lossless' ? false : true, varighed: n(g.Duration), fps: n(v.FrameRate), variabel: v.FrameRate_Mode === 'VFR', bitrate: n(g.OverallBitRate), drejning: n(v.Rotation) || 0, lyd: a.map(x => [x.Format, n(x.SamplingRate) && x.SamplingRate / 1000 + ' kHz', n(x.Channels) && (+x.Channels === 1 ? 'mono' : +x.Channels === 2 ? 'stereo' : x.Channels + ' kanaler')].filter(Boolean).join(', ')) };
  } finally { m.close(); }
}
onmessage = async ({ data: { fil } }) => {
  try {
    const hoved = new Uint8Array(await fil.slice(0, 4096).arrayBuffer()), g = genkend(hoved, fil.name.split('.').pop().toLowerCase()); let teknik = {}, sha, alt = null;
    if (fil.size <= 256e6) {
      fremdrift('Læser filen', null); alt = await fil.arrayBuffer(); fremdrift('Beregner fingeraftryk', null); sha = hex(await crypto.subtle.digest('SHA-256', alt));
    } else {
      const s = new Sha256(), D = 8 * 2 ** 20; for (let o = 0; o < fil.size; o += D) { s.tilfoej(new Uint8Array(await fil.slice(o, o + D).arrayBuffer())); fremdrift('Beregner fingeraftryk', Math.min(1, (o + D) / fil.size)); } sha = s.slut();
    }
    fremdrift('Læser tekniske oplysninger', null);
    if (g.type === 'image') teknik = alt ? laesBillede(new Uint8Array(alt), g.format) : { forStor: true }; else if (g.type === 'video') teknik = await video(fil);
    delete teknik.luma; postMessage({ resultat: { ...g, sha256: sha, teknik } });
  } catch (e) { postMessage({ fejl: String(e?.message || e) }); }
};
