// Læser filen, beregner SHA-256 og tekniske oplysninger. Filen ændres aldrig og forlader ikke browseren.
import { genkend, laesBillede } from '../js/analyse/filformat.js';
import { Sha256, hex } from '../js/analyse/sha256.js';
const fremdrift = (trin, andel) => postMessage({ fremdrift: { trin, andel } });

// Alle C2PA-manifester begynder med denne boks. Søges i hele filen, også på tværs af bidder.
const MAERKE = [...'jumdc2pa'].map(c => c.charCodeAt(0));
function harMaerke(b) { for (let i = b.indexOf(0x6a); i >= 0; i = b.indexOf(0x6a, i + 1)) { let j = 1; while (j < 8 && b[i + j] === MAERKE[j]) j++; if (j === 8) return true; } return false; }

async function spor(fil) {
  const { default: mi } = await import('../vendor/mediainfo/mediainfo.js');
  const m = await mi({ format: 'object', locateFile: () => new URL('../vendor/mediainfo/MediaInfoModule.wasm', import.meta.url).href });
  try {
    const r = await m.analyzeData(fil.size, async (l, o) => new Uint8Array(await fil.slice(o, o + l).arrayBuffer())), spor = r.media?.track || []; return spor;
  } finally { m.close(); }
}
function video(spor) {
    const g = spor.find(t => t['@type'] === 'General') || {}, v = spor.find(t => t['@type'] === 'Video'), a = spor.filter(t => t['@type'] === 'Audio'), n = x => x == null || x === '' ? undefined : +x;
    if (!v) return { beskadiget: true };
    return { bredde: n(v.Width), hoejde: n(v.Height), dybde: n(v.BitDepth), farverum: v.ColorSpace === 'YUV' ? 'YCbCr' : v.ColorSpace, delproeve: v.ChromaSubsampling, metode: v.Format, tabt: v.Compression_Mode === 'Lossless' ? false : true, varighed: n(g.Duration), fps: n(v.FrameRate), variabel: v.FrameRate_Mode === 'VFR', bitrate: n(g.OverallBitRate), drejning: n(v.Rotation) || 0, lyd: a.map(x => [x.Format, n(x.SamplingRate) && x.SamplingRate / 1000 + ' kHz', n(x.Channels) && (+x.Channels === 1 ? 'mono' : +x.Channels === 2 ? 'stereo' : x.Channels + ' kanaler')].filter(Boolean).join(', ')) };
}
onmessage = async ({ data: { fil, opgave } }) => {
  try {
    if (opgave === 'spor') { postMessage({ spor: await spor(fil) }); return; }
    const hoved = new Uint8Array(await fil.slice(0, 4096).arrayBuffer()), g = genkend(hoved, fil.name.split('.').pop().toLowerCase()); let teknik = {}, sha, alt = null, c2pamaerke = false;
    if (fil.size <= 256e6) {
      fremdrift('Læser filen', null); alt = await fil.arrayBuffer(); fremdrift('Beregner fingeraftryk', null); sha = hex(await crypto.subtle.digest('SHA-256', alt)); c2pamaerke = harMaerke(new Uint8Array(alt));
    } else {
      const s = new Sha256(), D = 8 * 2 ** 20; for (let o = 0; o < fil.size; o += D) { const b = new Uint8Array(await fil.slice(o, o + D + 7).arrayBuffer()); s.tilfoej(b.subarray(0, D)); c2pamaerke ||= harMaerke(b); fremdrift('Beregner fingeraftryk', Math.min(1, (o + D) / fil.size)); } sha = s.slut();
    }
    fremdrift('Læser tekniske oplysninger', null);
    if (g.type === 'image') teknik = alt ? laesBillede(new Uint8Array(alt), g.format) : { forStor: true }; else if (g.type === 'video') teknik = video(await spor(fil));
    delete teknik.luma; postMessage({ resultat: { ...g, sha256: sha, teknik, c2pamaerke } });
  } catch (e) { postMessage({ fejl: String(e?.message || e) }); }
};
