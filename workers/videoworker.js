// Læser og afkoder video med Mediabunny og browserens WebCodecs. Filen læses i bidder og ændres aldrig.
import './netlaas.js';
import { laerredStoejer } from '../js/analyse/pixels.js';
import { Input, ALL_FORMATS, BlobSource, BufferTarget, EncodedPacketSink, EncodedAudioPacketSource, VideoSampleSink, AudioSampleSink, Output, Conversion, Mp4OutputFormat, OggOutputFormat, Mp3OutputFormat, FlacOutputFormat, WavOutputFormat } from '../vendor/mediabunny/mediabunny.min.mjs';
let ind, video, lyd, sink, bredde, hoejde;
const laerred = (b, h, o) => { const c = new OffscreenCanvas(b, h); return [c, c.getContext('2d', o)]; };
const passer = maks => { const s = Math.min(1, (maks || Infinity) / Math.max(bredde, hoejde)); return [Math.max(1, Math.round(bredde * s)), Math.max(1, Math.round(hoejde * s))]; };
async function aabn({ fil }) {
  ind = new Input({ formats: ALL_FORMATS, source: new BlobSource(fil) }); if (!await ind.canRead()) throw Error('Appen kan ikke læse filens opbygning.');
  video = await ind.getPrimaryVideoTrack(); lyd = await ind.getPrimaryAudioTrack(); if (video) { bredde = await video.getDisplayWidth(); hoejde = await video.getDisplayHeight(); sink = new VideoSampleSink(video); }
}
const hent = async tid => { const s = await sink.getSample(tid); if (!s) throw Error('Der er intet billede på det tidspunkt.'); return s; };
const OPG = {
  async info(m, frem) {
    if (!video) throw Error('Filen har ikke noget videospor.'); const pts = [], varighed = await ind.getDurationFromMetadata().catch(() => null) || 0; let slut = 0, noegler = 0, sidst = 0;
    for await (const p of new EncodedPacketSink(video).packets(undefined, undefined, { metadataOnly: true })) { if (p.timestamp + p.duration > 0) pts.push(p.timestamp); slut = Math.max(slut, p.timestamp + p.duration); if (p.type === 'key') noegler++; if (varighed && performance.now() - sidst > 150) { sidst = performance.now(); frem(Math.min(1, p.timestamp / varighed)); } }
    if (!pts.length) throw Error('Videosporet indeholder ingen billeder.'); const a = Float64Array.from(pts).sort();
    return { pts: a, slut, noegler, bredde, hoejde, codec: await video.getCodec(), kan: await video.canDecode(), lyd: lyd && { codec: await lyd.getCodec(), kanaler: await lyd.getNumberOfChannels(), hz: await lyd.getSampleRate(), kan: await lyd.canDecode() } };
  },
  async billede({ tid, maks, mime = 'image/png' }) { const s = await hent(tid); try { const [b, h] = passer(maks), [c, x] = laerred(b, h); s.draw(x, 0, 0, b, h); return { blob: await c.convertToBlob({ type: mime, quality: .9 }), tid: s.timestamp, bredde: b, hoejde: h, stoej: await laerredStoejer() }; } finally { s.close(); } },
  async forskel({ a, b, styrke }) {
    const [w, h] = passer(1280), data = []; for (const t of [a, b]) { const s = await hent(t), [, x] = laerred(w, h, { willReadFrequently: true }); s.draw(x, 0, 0, w, h); s.close(); data.push(x.getImageData(0, 0, w, h)); }
    const [p, q] = data.map(d => d.data); let sum = 0; for (let i = 0; i < q.length; i += 4) for (let k = 0; k < 3; k++) { const v = Math.abs(p[i + k] - q[i + k]); sum += v; q[i + k] = v * styrke; } const [c, x] = laerred(w, h); x.putImageData(data[1], 0, 0); return { bitmap: c.transferToImageBitmap(), maal: sum / (w * h * 3) / 2.55 };
  },
  async ark({ tider, maks }, frem) { const [b, h] = passer(maks); let i = 0; for await (const s of sink.samplesAtTimestamps(tider)) { if (s) { const [c, x] = laerred(b, h); s.draw(x, 0, 0, b, h); const tid = s.timestamp; s.close(); frem((i + 1) / tider.length, { i, tid, blob: await c.convertToBlob({ type: 'image/jpeg', quality: .82 }) }); } i++; } return i; },
  // Forskellen til det forrige billede måles på 64 × 36 pixels, i procent af det størst mulige udsving.
  async skift({ antal, slut }, frem) {
    const B = 64, H = 36, [, x] = laerred(B, H, { willReadFrequently: true }), pts = [], maal = [], tider = [], hash = [], flade = [], smaa = [], trin = Math.max(.25, slut / 3000); let foer = null, naeste = -1, sidst = 0; x.imageSmoothingQuality = 'medium';
    for await (const s of sink.samples()) {
      s.draw(x, 0, 0, B, H); const tid = s.timestamp; s.close(); const d = x.getImageData(0, 0, B, H).data; let sum = 0; if (foer) for (let i = 0; i < d.length; i += 4) sum += Math.abs(d[i] - foer[i]) + Math.abs(d[i + 1] - foer[i + 1]) + Math.abs(d[i + 2] - foer[i + 2]); pts.push(tid); maal.push(sum / (B * H * 3) / 2.55); foer = d;
      if (tid >= naeste - 1e-6) { naeste = (Math.floor(tid / trin + 1e-6) + 1) * trin; const g = new Float32Array(72), n = new Float32Array(72); const q = new Float32Array(144); let m = 0, v = 0; for (let y = 0; y < H; y++) for (let k = 0; k < B; k++) { const i = (y * B + k) * 4, l = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2], j = Math.floor(y * 8 / H) * 9 + Math.floor(k * 9 / B); g[j] += l; n[j]++; m += l; v += l * l; q[(y >> 2) * 16 + (k >> 2)] += l / 16; } m /= B * H; let a = 0, b = 0; for (let y = 0; y < 8; y++) for (let k = 0; k < 8; k++) { const j = y * 9 + k, o = y * 8 + k; if (g[j] / n[j] > g[j + 1] / n[j + 1] + .5) o < 32 ? a |= 1 << o : b |= 1 << o - 32; } for (const w of q) smaa.push(Math.round(w)); tider.push(tid); hash.push(a, b); flade.push(Math.sqrt(Math.max(0, v / (B * H) - m * m)) < 6 ? 1 : 0); }
      if (performance.now() - sidst > 200) { sidst = performance.now(); frem(Math.min(1, pts.length / antal)); }
    }
    return { pts: Float64Array.from(pts), maal: Float32Array.from(maal), tider, hash: Int32Array.from(hash), smaa: Uint8Array.from(smaa), flade, trin };
  },
  async lyd({ felter, slut }, frem) { if (!lyd) throw Error('Videoen har intet lydspor.'); const top = new Float32Array(felter); let buf, sidst = 0; for await (const s of new AudioSampleSink(lyd).samples()) { const n = s.numberOfFrames, hz = s.sampleRate; if (!buf || buf.length < n) buf = new Float32Array(n); for (let k = 0; k < s.numberOfChannels; k++) { s.copyTo(buf.subarray(0, n), { planeIndex: k, format: 'f32-planar' }); for (let i = 0; i < n; i++) { const j = Math.floor((s.timestamp + i / hz) / slut * felter), v = Math.abs(buf[i]); if (j >= 0 && j < felter && v > top[j]) top[j] = v; } } const t = s.timestamp; s.close(); if (performance.now() - sidst > 200) { sidst = performance.now(); frem(Math.min(1, t / slut)); } } return { top }; },
  // Lydpakkerne flyttes uændret over i en ny fil, når formatet tillader det. Ellers afkodes de til WAV.
  async lydfil(m, frem) {
    if (!lyd) throw Error('Videoen har intet lydspor.'); const c = await lyd.getCodec(), [F, endelse] = { aac: [Mp4OutputFormat, 'm4a'], opus: [OggOutputFormat, 'ogg'], vorbis: [OggOutputFormat, 'ogg'], mp3: [Mp3OutputFormat, 'mp3'], flac: [FlacOutputFormat, 'flac'] }[c] || [];
    if (F) { const maal = new BufferTarget(), ud = new Output({ format: new F(), target: maal }), kilde = new EncodedAudioPacketSource(c), config = await lyd.getDecoderConfig(); ud.addAudioTrack(kilde); await ud.start(); let foerste = true, start = null; for await (const p of new EncodedPacketSink(lyd).packets()) { start ??= Math.min(0, p.timestamp); await kilde.add(start < 0 ? p.clone({ timestamp: p.timestamp - start }) : p, foerste ? { decoderConfig: config } : undefined); foerste = false; } await ud.finalize(); return { blob: new Blob([maal.buffer], { type: { m4a: 'audio/mp4', ogg: 'audio/ogg', mp3: 'audio/mpeg', flac: 'audio/flac' }[endelse] }), endelse, omkodet: false, codec: c }; }
    if (!await lyd.canDecode()) throw Error('afkod'); const maal = new BufferTarget(), k = await Conversion.init({ input: ind, output: new Output({ format: new WavOutputFormat(), target: maal }), video: { discard: true } }); if (!k.isValid) throw Error('afkod'); k.onProgress = p => frem(p); await k.execute(); return { blob: new Blob([maal.buffer], { type: 'audio/wav' }), endelse: 'wav', omkodet: !/^(pcm|ulaw|alaw)/.test(c || ''), codec: c };
  },
};
let koe = Promise.resolve();
onmessage = ({ data: d }) => { koe = koe.then(async () => { try { if (d.fil) await aabn(d); if (!OPG[d.type]) return; if (['billede', 'forskel', 'ark', 'skift'].includes(d.type) && !await video.canDecode()) throw Error('Browseren kan ikke afkode videoens billeder.'); const r = await OPG[d.type](d, (andel, del) => postMessage({ id: d.id, andel, del })); postMessage({ id: d.id, r }, r?.bitmap ? [r.bitmap] : []); } catch (e) { postMessage({ id: d.id, fejl: e.message || String(e) }); } }); };
