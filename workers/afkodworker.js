// Afkoder HEIC og TIFF til en miniature, når browseren ikke selv kan.
const V = new URL('../vendor/', self.location.href).href;
async function pixels(format, buf) {
  if (format === 'TIFF') { importScripts(V + 'utif/pako.min.js', V + 'utif/UTIF.js'); const i = UTIF.decode(buf); UTIF.decodeImage(buf, i[0]); return new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(i[0]).buffer), i[0].width, i[0].height); }
  importScripts(V + 'libheif/libheif.js'); const m = await libheif({ wasmBinary: await (await fetch(V + 'libheif/libheif.wasm')).arrayBuffer() }), i = new m.HeifDecoder().decode(new Uint8Array(buf))[0];
  if (!i) throw Error('Filen kunne ikke afkodes'); const d = new ImageData(i.get_width(), i.get_height()); await new Promise((ok, f) => i.display(d, r => r ? ok() : f(Error('Filen kunne ikke afkodes')))); return d;
}
onmessage = async ({ data: { fil, format, maks, raa } }) => {
  try {
    const d = await pixels(format, await fil.arrayBuffer()); if (raa) { postMessage({ pixels: { data: d.data, width: d.width, height: d.height } }, [d.data.buffer]); return; }
    const s = Math.min(1, maks / Math.max(d.width, d.height)), c = new OffscreenCanvas(Math.max(1, Math.round(d.width * s)), Math.max(1, Math.round(d.height * s)));
    c.getContext('2d').drawImage(await createImageBitmap(d), 0, 0, c.width, c.height); postMessage({ blob: await c.convertToBlob({ type: 'image/jpeg', quality: .82 }) });
  } catch (e) { postMessage({ fejl: String(e?.message || e) }); }
};
