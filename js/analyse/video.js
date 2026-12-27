// Beregninger på en videos tidskoder og måleværdier. Bruges af både siden, workeren og prøverne.
export const indeks = (pts, t) => { let a = 0, b = pts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (pts[m] <= t + 5e-5) a = m; else b = m - 1; } return a; };
// Et sted midt i billedets visningstid, så en afrunding ikke rammer nabobilledet.
export const midt = (pts, i, slut) => pts[i] + Math.max(0, (i + 1 < pts.length ? pts[i + 1] : Math.max(slut, pts[i] + .001)) - pts[i]) / 2;
export function frekvens(pts) { const n = pts.length; if (n < 2) return { fps: null, variabel: false }; const d = []; for (let i = 1; i < n; i++) d.push(pts[i] - pts[i - 1]); const s = Float64Array.from(d).sort(), m = s[s.length >> 1]; return { fps: (n - 1) / (pts[n - 1] - pts[0]), variabel: d.filter(x => Math.abs(x - m) > Math.max(.002, m * .1)).length > d.length * .01, korteste: s[0], laengste: s[s.length - 1] }; }
// Et skift skal både være stort og skille sig ud fra billederne omkring, så rystelser og hurtig bevægelse ikke tæller med.
export function findSkift(maal, pts, taerskel = 12) { const r = []; for (let i = 1; i < maal.length; i++) { if (maal[i] < taerskel) continue; let s = 0, n = 0; for (let j = Math.max(1, i - 5); j <= Math.min(maal.length - 1, i + 5); j++) if (j !== i) { s += maal[j]; n++; } if (maal[i] >= 2.5 * (n ? s / n : 0) && !(r.length && i - r.at(-1).i < 3 && r.at(-1).v >= maal[i])) { if (r.length && i - r.at(-1).i < 3) r.pop(); r.push({ i, tid: pts[i], v: maal[i] }); } } return r; }
export function findStille(maal, pts, slut, mindst = 1) { const r = []; let a = 0; for (let i = 1; i <= maal.length; i++) if (i === maal.length || maal[i] > .15) { const til = i < maal.length ? pts[i] : slut; if (til - pts[a] >= mindst && i - a > 2) r.push({ fra: pts[a], til }); a = i; } return r; }
const bit = v => { v -= v >>> 1 & 0x55555555; v = (v & 0x33333333) + (v >>> 2 & 0x33333333); return Math.imul(v + (v >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; };
export const hashafstand = (h, i, j) => bit(h[2 * i] ^ h[2 * j]) + bit(h[2 * i + 1] ^ h[2 * j + 1]);
// proever: { tid, h0/h1 i hash, flad }. Leder efter forløb på mindst ét sekund, der kommer igen senere, efter at billedet imens har været et andet.
export function findGentagelser(tider, hash, flade, { graense = 4, mindst = 1, maks = 25, smaa } = {}) {
  const n = tider.length, fund = []; if (n < 4) return fund;
  // Fingeraftrykket er groft. Et lille gråtonebillede på 16 × 9 skal også passe.
  const naer = (i, j) => { if (!smaa) return true; let v = 0; for (let k = 0; k < 144; k++) v += Math.abs(smaa[i * 144 + k] - smaa[j * 144 + k]); return v / 144 <= 5; };
  for (let s = 1; s < n; s++) for (let i = 0, start = -1; i <= n - s; i++) {
    const ens = i < n - s && !flade[i] && !flade[i + s] && hashafstand(hash, i, i + s) <= graense && naer(i, i + s);
    if (ens && start < 0) start = i; if (!ens && start >= 0) { const l = tider[i - 1] - tider[start]; if (l >= mindst - 1e-6 && tider[start + s] > tider[i - 1]) { let v = 0; for (let k = start; k <= start + s; k++) v = Math.max(v, hashafstand(hash, start, k)); if (v > 12) fund.push({ a: start, b: i - 1, s, l }); } start = -1; }
  }
  fund.sort((x, y) => y.l - x.l); const ud = []; for (const f of fund) { if (ud.some(u => Math.abs(u.s - f.s) <= 4 && f.a <= u.b && f.b >= u.a) || ud.some(u => f.a >= u.a && f.b <= u.b && f.a + f.s >= u.a + u.s && f.b + f.s <= u.b + u.s)) continue; ud.push(f); if (ud.length >= maks) break; }
  return ud.map(f => ({ fra: tider[f.a], til: tider[f.b], igenFra: tider[f.a + f.s], igenTil: tider[f.b + f.s] })).sort((x, y) => x.fra - y.fra || x.igenFra - y.igenFra);
}
export const udtrktider = (slut, trin) => { const r = []; for (let k = 0; k * trin < slut - 1e-6; k++) r.push(k * trin); return r; };
export const tidskode = s => { const ms = Math.max(0, Math.round(s * 1000)), p = (v, n = 2) => String(v).padStart(n, '0'); return `${p(Math.floor(ms / 36e5))}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1000) % 60)}.${p(ms % 1000, 3)}`; };
export function laesTidskode(t) { const m = /^(?:(?:(\d{1,3}):)?(\d{1,3}):)?(\d{1,5})(?:[.,](\d{1,3}))?$/.exec(String(t).trim()); if (!m) return null; return (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + +m[3] + (m[4] ? +('0.' + m[4]) : 0); }
