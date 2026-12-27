// Den automatiske gennemgang. Kører alt, der kan køre på brugerens egen computer, når en fil er lagt ind. Kontakter aldrig en ekstern tjeneste.
import * as S from '../data/sager.js';
import { koerC2pa } from './metadataanalyse.js';
import { Motor, aabnbesked } from './motor.js';
import { opgave } from './videomotor.js';
import { Laeser } from './ocr.js';
import { findSkift, findStille, findGentagelser, indeks, midt } from './video.js';
export const AUTOVERSION = 1, MAKSVIDEO = 600; // sekunder
export const auto = new Map(); // filens ID → { trin, stop }
export const videoskift = new Map(); // målingerne, så siden om videoen ikke skal lave dem igen
let koe = Promise.resolve();
export const ventPaaAuto = () => koe;
export const automatikTil = async () => (await S.indstilling('automatik').catch(() => null)) !== false;
export const resultat = (d, f) => d.analyser.find(a => a.fil === f.id && a.metode === 'auto' && a.sha256 === f.sha256)?.resultat;

// Tekstgenkendelse finder "ord" i græs og mursten. Kun linjer med rigtige ord eller tal beholdes.
export function rensTekst(tekst, sikkerhed) {
  if (!(sikkerhed >= 55)) return ''; return String(tekst).split('\n').map(l => l.trim().replace(/\s+/g, ' ')).filter(l => { const t = l.replace(/\s/g, ''), ok = (t.match(/[\p{L}\p{N}]/gu) || []).length; return t.length >= 3 && ok / t.length >= .7 && /\p{L}{3}|\p{N}{2}/u.test(l); }).join('\n').slice(0, 600);
}
const medtid = (p, ms) => { let u; return Promise.race([p, new Promise((_, nej) => { u = setTimeout(() => nej(Error('Tog for lang tid')), ms); })]).finally(() => clearTimeout(u)); };

async function billede(sag, f, fil, r, trin, ryd, brugt) {
  const m = new Motor(); ryd.push(() => m.luk()); const i = await m.kald('aabn', await aabnbesked(f, fil)); i.bitmap?.close(); r.stoej = !!(i.stoej || f.afledt?.stoej); const px = i.bredde * i.hoejde;
  await trin('lys', 'Måler lys', async () => { const h = await m.kald('analyse', { metode: 'histogram', p: {} }); let s = 0, n = 0; h.l.forEach((v, k) => { s += v * k; n += v; }); r.lys = Math.round(s / n); });
  await trin('kopi', 'Leder efter kopierede områder', async () => { const x = await m.kald('analyse', { metode: 'kopi', p: { foelsomhed: 5 } }); if (x.grund) return; r.kopi = { antal: x.par.length, moenster: !!x.moenster }; brugt('kopi'); });
  if (f.format === 'JPEG' && i.afkoder === 'MozJPEG' && !f.afledt && px <= 15e6) await trin('komprimering', 'Sammenligner komprimering', async () => { const x = await m.kald('analyse', { metode: 'komprimering', p: { dele: f.teknik?.delproeve === '4:4:4' ? 1 : 2, filkvalitet: f.teknik?.kvalitet?.kvalitet || 90 } }); x.bitmap?.close(); if (x.grund) return; r.komprimering = { antal: x.omraader.length }; brugt('komprimering'); });
  await trin('tekst', 'Læser tekst', async () => { const { blob } = await m.kald('udsnit', { rekt: { x: 0, y: 0, w: i.bredde, h: i.hoejde }, lag: 'original', gang: Math.max(1, Math.min(4, 900 / Math.max(i.bredde, i.hoejde))), maks: 3000 }); await tekst([blob], r, ryd); }); m.luk();
}
async function tekst(blobs, r, ryd) { const l = new Laeser(); ryd.push(() => l.luk().catch(() => {})); const ud = new Set(); for (const b of blobs) { const x = await medtid(l.laes(b, ['dan', 'eng']), 180000); for (const q of rensTekst(x.tekst, x.sikkerhed).split('\n')) if (q) ud.add(q); } r.tekst = [...ud].join('\n').slice(0, 600); r.tekstlaest = true; await l.luk(); }
async function video(sag, f, fil, r, trin, ryd, brugt) {
  const kald = async (type, m) => { const o = opgave(fil, type, m, () => {}); ryd.push(() => o.afbryd()); return o.loefte; }; let info; await trin('video', 'Læser videoen', async () => { info = await kald('info', {}); }); if (!info?.kan) { if (info) r.fejl.push('video'); return; }
  if (info.slut > MAKSVIDEO) { r.forlang = true; return; }
  let klip = []; await trin('klip', 'Leder efter klip og gentagelser', async () => { const x = await kald('skift', { antal: info.pts.length, slut: info.slut }); x.gentag = findGentagelser(x.tider, x.hash, x.flade, { smaa: x.smaa }); x.stille = findStille(x.maal, x.pts, info.slut); videoskift.set(f.id, x); klip = findSkift(x.maal, x.pts).map(k => k.tid); r.skift = klip.slice(0, 200); r.gentag = x.gentag.slice(0, 25); r.stille = x.stille.slice(0, 50); brugt('sceneskift'); });
  await trin('tekst', 'Læser tekst', async () => { const g = [0, ...klip, info.slut], dele = g.slice(1).map((t, i) => [g[i], t]).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])).slice(0, 4), blobs = []; for (const [a, b] of dele) blobs.push((await kald('billede', { tid: midt(info.pts, indeks(info.pts, (a + b) / 2), info.slut), maks: 1600, mime: 'image/jpeg' })).blob); await tekst(blobs, r, ryd); });
}
async function gennemgaa(sagid, id) {
  const t = auto.get(id); if (t.stoppet || !await automatikTil()) return; const sag = await S.hentSag(sagid); if (!sag) return; const f = (await S.hentAlle('filer', sagid)).find(x => x.id === id); if (!f || f.status !== 'faerdig' || !['image', 'video'].includes(f.type)) return;
  const analyser = (await S.hentAlle('analyser', sagid)).filter(a => a.fil === id && a.sha256 === f.sha256), gl = analyser.find(a => a.metode === 'auto'); if (gl?.resultat.version === AUTOVERSION) return; const fil = await S.hentOriginal(f); if (!fil) return;
  const r = { version: AUTOVERSION, kopi: null, komprimering: null, lys: null, tekst: '', tekstlaest: false, skift: null, gentag: null, stille: null, fejl: [] }, ryd = [], poster = [], logget = new Set((await S.hentAlle('journal', sagid)).filter(p => p.skabelon === 'analyse-brugt' && p.data.fil === id).map(p => p.data.metode));
  t.stop = () => { t.stoppet = true; for (const x of ryd) x(); }; const trin = async (navn, vis, fn) => { if (t.stoppet) return; t.trin = vis; S.meld('auto', sagid); try { await fn(); } catch { if (!t.stoppet) r.fejl.push(navn); } }, brugt = m => { if (!logget.has(m)) poster.push(['analyse-brugt', { fil: id, metode: m, auto: true, ...(r.stoej ? { stoej: true } : {}) }]); };
  try {
    if (!analyser.some(a => a.metode === 'c2pa')) await trin('signatur', 'Kontrollerer digital signatur', () => koerC2pa(sag, f, fil));
    try { await (f.type === 'video' ? video : billede)(sag, f, fil, r, trin, ryd, brugt); } catch { if (!t.stoppet) r.fejl.push('billede'); }
    if (t.stoppet || !await S.hentSag(sagid) || !(await S.hentAlle('filer', sagid)).some(x => x.id === id)) return; if (r.tekstlaest) poster.push(['ocr', { fil: id }]); const klip = r.skift?.length || 0, sagt = (r.kopi?.antal && !r.kopi.moenster) || r.gentag?.length || klip;
    poster.push(['auto-gennemgang', { fil: id, type: f.type, kopi: r.kopi?.antal ?? null, moenster: !!r.kopi?.moenster, klip: r.skift ? klip : null, gentag: r.gentag?.length || 0, tekst: !!r.tekst, fejl: r.fejl.length }, sagt ? { kategori: 'teknisk' } : {}]);
    await S.skrivAnalyse(sag, f, { metode: 'auto', version: AUTOVERSION, vaerktoej: 'VERIFIKATION automatisk gennemgang ' + AUTOVERSION, resultat: r }, poster);
  } finally { for (const x of ryd) try { x(); } catch { /* er allerede lukket */ } }
}
export function koerAuto(sag, id) { if (auto.has(id)) return; auto.set(id, { trin: 'Venter' }); koe = koe.then(() => gennemgaa(sag.id, id)).catch(() => {}).finally(() => { auto.delete(id); S.meld('data', sag.id); }); }
export const stopAuto = id => { const t = auto.get(id); if (t) { t.stoppet = true; t.stop?.(); } };
