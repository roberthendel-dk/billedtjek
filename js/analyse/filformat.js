// Genkender formatet ud fra filens indhold og læser tekniske oplysninger direkte i strukturen. Ingen gæt: Det, der ikke kan læses, udelades.
const asc = (b, o, n) => { let s = ''; for (let i = o; i < o + n && i < b.length; i++) s += String.fromCharCode(b[i]); return s; };
const FORMATER = {
  JPEG: ['image/jpeg', 'jpg jpeg jpe jfif'], PNG: ['image/png', 'png'], GIF: ['image/gif', 'gif'], WebP: ['image/webp', 'webp'], TIFF: ['image/tiff', 'tif tiff'],
  HEIC: ['image/heic', 'heic heif hif'], AVIF: ['image/avif', 'avif'], MP4: ['video/mp4', 'mp4 m4v'], MOV: ['video/quicktime', 'mov qt'], WebM: ['video/webm', 'webm'], AVI: ['video/x-msvideo', 'avi'],
};
const FREMMED = {
  RAW: 'En råfil fra et kamera. Eksportér den som TIFF eller JPEG i kameraets program, og behold råfilen som original.', Matroska: 'En MKV-video. Formatet er ikke blandt dem, appen undersøger.', '3GP': 'En ældre mobilvideo (3GP). Formatet er ikke blandt dem, appen undersøger.',
  PDF: 'Et PDF-dokument, ikke et billede eller en video.', ZIP: 'Et arkiv. Pak det ud, og vælg de enkelte filer.', BMP: 'Et BMP-billede. Formatet er ikke blandt dem, appen undersøger.', HTML: 'En webside, ikke et billede. Det sker, når et link gemmes i stedet for selve billedet.', SVG: 'En vektortegning. Formatet er ikke blandt dem, appen undersøger.', Lyd: 'En lydfil, ikke et billede eller en video.',
};
export const ENDELSER = Object.values(FORMATER).flatMap(f => f[1].split(' ')).map(e => '.' + e).join(',');

export function genkend(b, endelse = '') {
  const f = n => ({ format: n, mime: FORMATER[n][0], type: FORMATER[n][0].split('/')[0], endelser: FORMATER[n][1].split(' ') });
  const nej = n => ({ format: n, type: 'andet', forklaring: FREMMED[n] });
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return f('JPEG');
  if (asc(b, 0, 8) === '\x89PNG\r\n\x1a\n') return f('PNG');
  if (/^GIF8[79]a/.test(asc(b, 0, 6))) return f('GIF');
  if (asc(b, 0, 4) === 'RIFF') { const t = asc(b, 8, 4); if (t === 'WEBP') return f('WebP'); if (t === 'AVI ') return f('AVI'); if (t === 'WAVE') return nej('Lyd'); }
  if (['II*\0', 'MM\0*', 'II+\0', 'MM\0+'].includes(asc(b, 0, 4))) return /^(dng|cr2|nef|nrw|arw|sr2|pef|srw|3fr|iiq)$/.test(endelse) ? nej('RAW') : f('TIFF');
  if (/^(FUJIFILMCCD-RAW|IIU\0|IIRO)/.test(asc(b, 0, 16))) return nej('RAW');
  const boks = asc(b, 4, 4);
  if (boks === 'ftyp') {
    const n = Math.min((b[0] << 24 | b[1] << 16 | b[2] << 8 | b[3]) >>> 0, b.length), m = [asc(b, 8, 4)]; for (let o = 16; o + 4 <= n; o += 4) m.push(asc(b, o, 4));
    if (m.some(x => /^avi[fs]$/.test(x))) return f('AVIF'); if (m.some(x => /^(hei[cxmsv]|hevc)$/.test(x))) return f('HEIC');
    if (m[0] === 'crx ') return nej('RAW'); if (m[0] === 'qt  ') return f('MOV'); if (/^3g[p2]/.test(m[0])) return nej('3GP'); if (/^M4[AB] /.test(m[0])) return nej('Lyd'); return f('MP4');
  }
  if (['moov', 'mdat', 'wide', 'pnot'].includes(boks)) return f('MOV');
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return /webm/.test(asc(b, 0, 80)) ? f('WebM') : nej('Matroska');
  if (asc(b, 0, 4) === '%PDF') return nej('PDF'); if (asc(b, 0, 2) === 'PK') return nej('ZIP'); if (asc(b, 0, 2) === 'BM') return nej('BMP');
  if (asc(b, 0, 3) === 'ID3' || asc(b, 0, 4) === 'fLaC' || asc(b, 0, 4) === 'OggS') return nej('Lyd');
  const t = asc(b, 0, 512).trimStart().toLowerCase(); if (/^(<!doctype html|<html|<head)/.test(t)) return nej('HTML'); if (/^(<\?xml[^>]*>\s*)?(<!--.*?-->\s*)?(<!doctype svg[^>]*>\s*)?<svg/s.test(t)) return nej('SVG');
  return { format: 'Ukendt', type: 'andet', forklaring: 'Indholdet svarer ikke til noget format, appen kender. Filen kan være beskadiget, krypteret eller lavet i et specialprogram.' };
}

// Navn og farverum fra en ICC-profil.
export function laesIcc(b) {
  if (!b || b.length < 132) return null; const v = new DataView(b.buffer, b.byteOffset, b.length), rum = asc(b, 16, 4).trim(); let navn = null;
  for (let i = 0, n = Math.min(v.getUint32(128), 100); i < n && 144 + i * 12 <= b.length; i++) if (asc(b, 132 + i * 12, 4) === 'desc') {
    const o = v.getUint32(136 + i * 12); if (o + 12 > b.length) break;
    if (asc(b, o, 4) === 'desc') navn = asc(b, o + 12, v.getUint32(o + 8) - 1);
    else if (asc(b, o, 4) === 'mluc') { const l = v.getUint32(o + 20), p = o + v.getUint32(o + 24); if (p + l <= b.length) navn = new TextDecoder('utf-16be').decode(b.subarray(p, p + l)); }
  }
  return { rum, navn: navn?.replace(/\0+$/, '') || null };
}
const ZZ = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
const LUMA = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
export function jpegKvalitet(tabel) { // tabel i zigzag-orden, som den står i filen
  let bedst = null; for (let q = 1; q <= 100; q++) {
    const s = q < 50 ? 5000 / q : 200 - 2 * q; let fejl = 0; for (let i = 0; i < 64; i++) fejl += Math.abs(Math.min(255, Math.max(1, Math.floor((LUMA[ZZ[i]] * s + 50) / 100))) - tabel[i]);
    if (!bedst || fejl < bedst.fejl) bedst = { q, fejl };
  } return { kvalitet: bedst.q, standard: bedst.fejl === 0 };
}
function jpeg(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), r = {}, icc = []; let o = 2, adobe = null, sos = 0;
  while (o + 4 <= b.length) {
    if (b[o] !== 0xff) { r.beskadiget = true; break; } const m = b[o + 1]; if (m === 0xff) { o++; continue; }
    if (m === 0xda) { sos = o; break; } if (m === 0xd9) break; if (m === 1 || (m >= 0xd0 && m <= 0xd7)) { o += 2; continue; }
    const l = v.getUint16(o + 2), d = o + 4, slut = o + 2 + l; if (l < 2 || slut > b.length) { r.beskadiget = true; break; }
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
      r.hoejde = v.getUint16(d + 1); r.bredde = v.getUint16(d + 3); r.dybde = b[d]; r.kanaler = b[d + 5];
      r.metode = { 0xc0: 'baseline', 0xc1: 'udvidet sekventiel', 0xc2: 'progressiv', 0xc3: 'tabsfri' }[m] || 'JPEG-variant';
      if (r.kanaler === 3) { const s = [7, 10, 13].map(i => b[d + i]), k = s.map(x => (x >> 4) + '×' + (x & 15)).join(); r.delproeve = { '1×1,1×1,1×1': '4:4:4', '2×1,1×1,1×1': '4:2:2', '2×2,1×1,1×1': '4:2:0', '1×2,1×1,1×1': '4:4:0', '4×1,1×1,1×1': '4:1:1' }[k] || k; }
    } else if (m === 0xdb) for (let i = d; i < slut;) { const p = b[i] >> 4, id = b[i] & 15; i++; const n = p ? 128 : 64; if (i + n > slut) break; if (id === 0 && !r.luma) r.luma = Array.from({ length: 64 }, (_, j) => p ? v.getUint16(i + 2 * j) : b[i + j]); i += n; }
    else if (m === 0xe2 && asc(b, d, 11) === 'ICC_PROFILE') icc.push([b[d + 12], b.subarray(d + 14, slut)]);
    else if (m === 0xee && asc(b, d, 5) === 'Adobe') adobe = b[d + 11];
    o = slut;
  }
  if (sos) { let e = -1; for (let i = sos + 2; i < b.length - 1; i++) if (b[i] === 0xff && b[i + 1] === 0xd9) { e = i + 2; break; } if (e < 0) r.afkortet = true; else r.ekstra = b.length - e; } else r.afkortet = true;
  if (icc.length) { icc.sort((x, y) => x[0] - y[0]); const s = new Uint8Array(icc.reduce((a, x) => a + x[1].length, 0)); let i = 0; for (const [, x] of icc) { s.set(x, i); i += x.length; } r.icc = laesIcc(s); }
  r.farverum = r.kanaler === 1 ? 'Gråtoner' : r.kanaler === 4 ? 'CMYK' : adobe === 0 ? 'RGB' : 'YCbCr'; r.tabt = r.metode !== 'tabsfri';
  if (r.luma) r.kvalitet = jpegKvalitet(r.luma); return r;
}
function png(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), r = { tabt: false, metode: 'Deflate' }; let o = 8, slut = false;
  while (o + 12 <= b.length) {
    const l = v.getUint32(o), t = asc(b, o + 4, 4), d = o + 8; if (d + l + 4 > b.length) break;
    if (t === 'IHDR') { r.bredde = v.getUint32(d); r.hoejde = v.getUint32(d + 4); r.dybde = b[d + 8]; const c = b[d + 9]; r.farverum = { 0: 'Gråtoner', 2: 'RGB', 3: 'Farvepalet', 4: 'Gråtoner', 6: 'RGB' }[c]; r.alfa = c === 4 || c === 6; r.kanaler = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[c]; }
    else if (t === 'iCCP') r.icc = { rum: 'RGB', navn: asc(b, d, 79).split('\0')[0] }; else if (t === 'sRGB') r.srgb = true; else if (t === 'acTL') r.billeder = v.getUint32(d);
    o = d + l + 4; if (t === 'IEND') { slut = true; r.ekstra = b.length - o; break; }
  } if (!slut) r.afkortet = true; return r;
}
function gif(b) {
  const r = { bredde: b[6] | b[7] << 8, hoejde: b[8] | b[9] << 8, dybde: (b[10] >> 4 & 7) + 1, farverum: 'Farvepalet', kanaler: 1, metode: 'LZW', tabt: false, billeder: 0 }; let o = 13 + (b[10] & 128 ? 3 * 2 ** ((b[10] & 7) + 1) : 0);
  const spring = () => { while (o < b.length && b[o]) o += b[o] + 1; o++; };
  while (o < b.length) { if (b[o] === 0x3b) { r.ekstra = b.length - o - 1; return r; } if (b[o] === 0x21) { o += 2; spring(); } else if (b[o] === 0x2c) { r.billeder++; o += 10 + (b[o + 9] & 128 ? 3 * 2 ** ((b[o + 9] & 7) + 1) : 0) + 1; spring(); } else break; }
  r.afkortet = true; return r;
}
function webp(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), r = { dybde: 8, kanaler: 3, farverum: 'YCbCr' }; let o = 12;
  while (o + 8 <= b.length) {
    const t = asc(b, o, 4), l = v.getUint32(o + 4, true), d = o + 8;
    if (t === 'VP8X') { r.bredde = 1 + (b[d + 4] | b[d + 5] << 8 | b[d + 6] << 16); r.hoejde = 1 + (b[d + 7] | b[d + 8] << 8 | b[d + 9] << 16); r.alfa = !!(b[d] & 16); if (b[d] & 2) r.billeder = 0; }
    else if (t === 'VP8 ') { r.metode ||= 'VP8'; r.tabt ??= true; r.bredde ||= v.getUint16(d + 6, true) & 0x3fff; r.hoejde ||= v.getUint16(d + 8, true) & 0x3fff; r.delproeve = '4:2:0'; }
    else if (t === 'VP8L') { r.metode ||= 'VP8L'; r.tabt ??= false; r.farverum = 'RGB'; const x = v.getUint32(d + 1, true); r.bredde ||= (x & 0x3fff) + 1; r.hoejde ||= (x >>> 14 & 0x3fff) + 1; }
    else if (t === 'ANMF') { r.billeder = (r.billeder || 0) + 1; if (r.metode == null) { const u = asc(b, d + 16, 4); r.tabt = u !== 'VP8L'; r.metode = u === 'VP8L' ? 'VP8L' : 'VP8'; } } else if (t === 'ICCP') r.icc = laesIcc(b.subarray(d, d + l));
    o = d + l + (l & 1);
  } const m = v.getUint32(4, true) + 8; if (b.length < m) r.afkortet = true; else r.ekstra = Math.max(0, b.length - m - (m & 1)); return r;
}
function tiff(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), le = b[0] === 0x49; if (v.getUint16(2, le) !== 42) return {};
  const r = { billeder: 0 }, set = new Set(); let o = v.getUint32(4, le); const S = { 1: 1, 3: 2, 4: 4, 7: 1 };
  while (o && o + 2 <= b.length && !set.has(o) && r.billeder < 1000) {
    set.add(o); const n = v.getUint16(o, le), t = {}; if (o + 2 + n * 12 + 4 > b.length) break;
    for (let i = 0; i < n; i++) { const e = o + 2 + i * 12, ty = v.getUint16(e + 2, le), a = v.getUint32(e + 4, le), s = S[ty]; if (!s) continue; const p = s * a > 4 ? v.getUint32(e + 8, le) : e + 8; if (p + s > b.length) continue; t[v.getUint16(e, le)] = { v: s === 1 ? b[p] : s === 2 ? v.getUint16(p, le) : v.getUint32(p, le), p, a }; }
    if (!r.billeder++) {
      r.bredde = t[256]?.v; r.hoejde = t[257]?.v; r.dybde = t[258]?.v || 1; r.kanaler = t[277]?.v || 1; const k = t[259]?.v || 1;
      r.metode = { 1: 'Ukomprimeret', 5: 'LZW', 6: 'JPEG (gammel)', 7: 'JPEG', 8: 'Deflate', 32773: 'PackBits', 32946: 'Deflate' }[k] || 'Kode ' + k; r.tabt = k === 6 || k === 7;
      r.farverum = { 0: 'Gråtoner', 1: 'Gråtoner', 2: 'RGB', 3: 'Farvepalet', 5: 'CMYK', 6: 'YCbCr', 8: 'CIE Lab' }[t[262]?.v]; if (t[34675]) r.icc = laesIcc(b.subarray(t[34675].p, t[34675].p + t[34675].a));
    } o = v.getUint32(o + 2 + n * 12, le);
  } if (!r.billeder) r.beskadiget = true; return r;
}
function bmff(b, format) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), r = { farverum: 'YCbCr', metode: format === 'AVIF' ? 'AV1' : 'HEVC', tabt: null };
  const gaa = (o, slut, fn) => { while (o + 8 <= slut) { let l = v.getUint32(o), h = 8; const t = asc(b, o + 4, 4); if (l === 1 && o + 16 <= slut) { l = Number(v.getBigUint64(o + 8)); h = 16; } else if (l === 0) l = slut - o; if (l < h || o + l > slut) { r.afkortet = true; return; } fn(t, o + h, o + l); o += l; } };
  gaa(0, b.length, (t, d, s) => { if (t === 'meta') gaa(d + 4, s, (t, d, s) => { if (t === 'iprp') gaa(d, s, (t, d, s) => { if (t === 'ipco') gaa(d, s, (t, d, s) => {
    if (t === 'ispe') { const w = v.getUint32(d + 4), h = v.getUint32(d + 8); if (w * h > (r.bredde || 0) * (r.hoejde || 0)) { r.bredde = w; r.hoejde = h; } }
    else if (t === 'pixi') { r.dybde = Math.max(r.dybde || 0, b[d + 5]); r.kanaler = Math.max(r.kanaler || 0, b[d + 4]); }
    else if (t === 'colr' && !r.icc && /^(prof|rICC)$/.test(asc(b, d, 4))) r.icc = laesIcc(b.subarray(d + 4, s));
    else if (t === 'irot' && b[d] & 1) r.drejet = true;
    else if (t === 'hvcC') { r.dybde ||= 8 + (b[d + 17] & 7); r.delproeve ||= ['4:0:0', '4:2:0', '4:2:2', '4:4:4'][b[d + 16] & 3]; } else if (t === 'av1C') r.dybde ||= b[d + 2] & 0x40 ? 10 : 8;
  }); }); }); });
  if (!r.bredde) r.beskadiget = true; return r;
}
export function laesBillede(b, format) {
  try { return { JPEG: jpeg, PNG: png, GIF: gif, WebP: webp, TIFF: tiff, HEIC: x => bmff(x, 'HEIC'), AVIF: x => bmff(x, 'AVIF') }[format](b); } catch { return { beskadiget: true }; }
}
export function forhold(b, h) {
  const kendt = [[1, 1], [4, 3], [3, 2], [16, 9], [16, 10], [5, 4], [21, 9], [2, 1], [19.5, 9]], q = Math.max(b, h) / Math.min(b, h), k = kendt.find(([x, y]) => Math.abs(q - x / y) < .006), s = String(q.toFixed(2)).replace('.', ',');
  if (!k) return b >= h ? `${s}:1` : `1:${s}`; const t = k.map(x => String(x).replace('.', ',')); return (b >= h ? t : t.reverse()).join(':');
}
