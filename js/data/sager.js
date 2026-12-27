// Sager, filer og journal. Al skrivning går gennem gem(), så status i toppen altid er sand.
import { idb, hukommelse, LAGRE, Konflikt } from './db.js';
export { Konflikt };
export const hændelser = new EventTarget();
export const meld = (navn, detail) => hændelser.dispatchEvent(new CustomEvent(navn, { detail }));
const kanal = 'BroadcastChannel' in window ? new BroadcastChannel('verifikation') : null;
if (kanal) kanal.onmessage = e => meld('andenfane', e.data);

export const originaler = new Map(); // filens ID → File. Findes kun, mens siden er åben.
export const nytId = p => `${p}_${crypto.randomUUID()}`;
const lager = sag => hukommelse.har(typeof sag === 'string' ? sag : sag.id) ? hukommelse : idb;
export const erMidlertidig = id => hukommelse.har(id);
export const antalMidlertidige = () => hukommelse.antal();

async function gem(l, ops, valg) {
  meld('gem', { status: 'gemmer' });
  try {
    await l.skriv(ops, valg); meld('gem', { status: l === idb ? 'gemt' : 'midlertidig', tid: Date.now() });
    if (l === idb) kanal?.postMessage({ sag: valg.sag?.id || valg.roer });
  } catch (e) { meld('gem', { status: 'fejl', fejl: e }); throw e; }
}
const post = (sag, skabelon, data = {}, ekstra = {}) => ({ lager: 'journal', post: { id: nytId('jou'), sag, tid: Date.now(), auto: true, skabelon, data, ...ekstra } });

export async function opret(felter, personer, { midlertidig = false } = {}) {
  const nu = Date.now();
  const sag = { id: nytId('sag'), sagsnummer: null, version: 1, oprettet: nu, aendret: nu, arbejdsstatus: 'igang', tags: [], ...felter };
  const l = midlertidig ? hukommelse : idb, ops = [post(sag.id, 'sag-oprettet', { midlertidig })];
  if (sag.fortrolig) ops.push(post(sag.id, 'fortrolig-til'));
  for (const p of personer) ops.push({ lager: 'personer', post: { id: nytId('per'), sag: sag.id, ...p } });
  if (midlertidig) delete sag.sagsnummer;
  await gem(l, ops, { sag, nyt: true }); return sag;
}
export const hentSag = id => lager(id).hent('sager', id);
export const alleSager = async () => [...await hukommelse.alle('sager'), ...await idb.alle('sager')];
export const hentAlle = (navn, sag) => lager(sag).alle(navn, sag);
export const hentBinaer = async (sag, id) => (await lager(sag).hent('binaere', id))?.blob;
export const alleFiler = async () => [...await hukommelse.alle('filer'), ...await idb.alle('filer')];
export const allePersoner = async () => [...await hukommelse.alle('personer'), ...await idb.alle('personer')];

// Ændrer sagen. personer: [{rolle, navn}] erstatter de eksisterende med samme rolle.
export async function ret(sag, felter, personer = []) {
  const ny = { ...sag, ...felter, aendret: Date.now() }, ops = [], navne = [];
  for (const k of Object.keys(felter)) if (JSON.stringify(felter[k] ?? null) !== JSON.stringify(sag[k] ?? null)) navne.push(k);
  const gamle = await hentAlle('personer', sag.id);
  for (const p of personer) {
    const g = gamle.find(x => x.rolle === p.rolle); if ((g?.navn || '') === p.navn) continue; navne.push(p.rolle);
    if (!p.navn) ops.push({ lager: 'personer', slet: g.id }); else ops.push({ lager: 'personer', post: { ...(g || { id: nytId('per'), sag: sag.id }), ...p } });
  }
  if (!navne.length) return sag;
  if (ny.fortrolig) delete ny.tjenester;
  if (!!ny.fortrolig !== !!sag.fortrolig) {
    ops.push(post(sag.id, ny.fortrolig ? 'fortrolig-til' : 'fortrolig-fra'));
  }
  if (sag.gemOriginaler && !ny.gemOriginaler) for (const f of await hentAlle('filer', sag.id)) if (!f.afledt) ops.push({ lager: 'binaere', slet: 'org:' + f.id });
  if (ny.gemMiniaturer === false && sag.gemMiniaturer !== false) { for (const f of await hentAlle('filer', sag.id)) { ops.push({ lager: 'binaere', slet: 'min:' + f.id }); if (f.afledt && !ny.gemOriginaler) ops.push({ lager: 'binaere', slet: 'org:' + f.id }); } for (const u of await hentAlle('udsnit', sag.id)) ops.push({ lager: 'binaere', slet: 'uds:' + u.id }); }
  if (!sag.gemOriginaler && ny.gemOriginaler) for (const f of await hentAlle('filer', sag.id)) if (originaler.has(f.id)) ops.push(binaer('org', f, originaler.get(f.id)));
  const andre = navne.filter(n => n !== 'fortrolig'); if (andre.length) ops.push(post(sag.id, 'sag-aendret', { felter: andre }));
  await gem(lager(sag), ops, { sag: ny }); return ny;
}
// Billeder, som appen selv har hentet ud af en video, findes ikke andre steder. De gemmes derfor sammen med miniaturerne.
export const gemmerOriginal = (sag, fil) => !!(sag.gemOriginaler || (fil.afledt && sag.gemMiniaturer !== false));
const binaer = (art, fil, blob) => ({ lager: 'binaere', post: { id: `${art}:${fil.id}`, sag: fil.sag, art, blob } });

export async function skrivFil(sag, fil, { miniature, original, poster = [] } = {}) {
  const ops = [{ lager: 'filer', post: fil }, ...poster.map(p => post(sag.id, ...p))];
  if (miniature && sag.gemMiniaturer !== false) ops.push(binaer('min', fil, miniature));
  if (original && gemmerOriginal(sag, fil)) ops.push(binaer('org', fil, original));
  await gem(lager(sag), ops, { roer: sag.id });
}
// Gemmer resultatet af en analyse. En ny kørsel af samme metode på samme fil erstatter den gamle; journalen bevarer sporet.
export async function skrivAnalyse(sag, fil, a, poster) {
  const g = (await hentAlle('analyser', sag.id)).find(x => x.fil === fil.id && x.metode === a.metode);
  await gem(lager(sag), [{ lager: 'analyser', post: { id: g?.id || nytId('ana'), sag: sag.id, fil: fil.id, sha256: fil.sha256, tid: Date.now(), ...a } }, ...poster.map(p => post(sag.id, ...p))], { roer: sag.id });
}
// Resultater, der kan være flere af pr. fil: registrerede detektorer og svar fra AI-assistenter.
export async function tilfoejAnalyse(sag, fil, a, ...poster) { const x = { id: nytId('ana'), sag: sag.id, fil: fil.id, sha256: fil.sha256, tid: Date.now(), ...a }; await gem(lager(sag), [{ lager: 'analyser', post: x }, ...poster.map(p => post(sag.id, ...p))], { roer: sag.id }); return x; }
export async function sletAnalyse(sag, a, skabelon) { await gem(lager(sag), [{ lager: 'analyser', slet: a.id }, post(sag.id, skabelon, { fil: a.fil })], { roer: sag.id }); }
// Tjeklisten har højst én post pr. fil og punkt.
export async function skrivTjek(sag, poster, journal = []) { const ud = poster.map(p => ({ note: '', udsnit: null, tidskode: null, ...p, id: p.id || nytId('tje'), sag: sag.id, tid: Date.now() })); await gem(lager(sag), [...ud.map(x => ({ lager: 'tjekliste', post: x })), ...journal.map(p => post(sag.id, ...p))], { roer: sag.id }); return ud; }
// Vurderinger overskrives aldrig. En ny lægges til, og de tidligere kan altid ses.
export async function skrivVurdering(sag, v, journal) { await gem(lager(sag), [{ lager: 'vurderinger', post: { ...v, id: nytId('vur'), sag: sag.id, tid: Date.now() } }, post(sag.id, ...journal)], { roer: sag.id }); }
export async function fortrydAfvisning(sag, v) { await gem(lager(sag), [{ lager: 'vurderinger', slet: v.id }, post(sag.id, 'afvisning-fortrudt', { dimension: v.dimension })], { roer: sag.id }); }
export const alleVurderinger = async () => [...await hukommelse.alle('vurderinger'), ...await idb.alle('vurderinger')];
export async function skrivUdsnit(sag, u, blob, ny) { const nyt = ny || !!blob, ops = [{ lager: 'udsnit', post: { ...u, sag: sag.id } }]; if (blob && sag.gemMiniaturer !== false) ops.push({ lager: 'binaere', post: { id: 'uds:' + u.id, sag: sag.id, art: 'uds', blob } }); if (nyt) ops.push(post(sag.id, 'udsnit-gemt', { fil: u.fil })); await gem(lager(sag), ops, { roer: sag.id }); }
export async function sletUdsnit(sag, u) { const tje = (await hentAlle('tjekliste', sag.id)).filter(x => x.udsnit === u.id).map(x => ({ lager: 'tjekliste', post: { ...x, udsnit: null } })); await gem(lager(sag), [...tje, { lager: 'udsnit', slet: u.id }, { lager: 'binaere', slet: 'uds:' + u.id }, post(sag.id, 'udsnit-slettet', { fil: u.fil })], { roer: sag.id }); }
// Søgefund og steder. blob er et skærmbillede: en ny Blob, null for at slette, undefined for uændret.
export async function skrivSoegefund(sag, x, blob) { const nyt = !x.id, id = x.id || nytId('soe'), ops = [{ lager: 'soegefund', post: { tid: Date.now(), ...x, id, sag: sag.id, skaermbillede: blob === undefined ? !!x.skaermbillede : !!blob } }]; if (blob) ops.push({ lager: 'binaere', post: { id: 'skd:' + id, sag: sag.id, art: 'skd', blob } }); if (blob === null) ops.push({ lager: 'binaere', slet: 'skd:' + id }); ops.push(post(sag.id, nyt ? 'soegefund-registreret' : 'soegefund-rettet')); await gem(lager(sag), ops, { roer: sag.id }); }
export async function sletSoegefund(sag, x) { await gem(lager(sag), [{ lager: 'soegefund', slet: x.id }, { lager: 'binaere', slet: 'skd:' + x.id }, post(sag.id, 'soegefund-slettet')], { roer: sag.id }); }
export async function skrivSted(sag, x) { const nyt = !x.id; await gem(lager(sag), [{ lager: 'steder', post: { tid: Date.now(), ...x, id: x.id || nytId('ste'), sag: sag.id } }, post(sag.id, 'sted-gemt', { art: x.art, nyt })], { roer: sag.id }); }
export async function sletSted(sag, x) { const ops = [{ lager: 'steder', slet: x.id }, post(sag.id, 'sted-slettet', { art: x.art })]; for (const k of await hentAlle('steder', sag.id)) if (k.sted === x.id) ops.push({ lager: 'steder', post: { ...k, sted: null } }); await gem(lager(sag), ops, { roer: sag.id }); }
// Husker, at brugeren har sagt ja til en tjeneste i denne sag. Følger ikke med i eksport.
export async function huskTjeneste(id, tjeneste) { const s = await hentSag(id); if (s.tjenester?.includes(tjeneste)) return; await gem(lager(s), [post(id, 'tjeneste-husket', { tjeneste })], { sag: { ...s, tjenester: [...s.tjenester || [], tjeneste] } }); }
export async function glemTjenester(id) { const s = await hentSag(id); if (!s.tjenester?.length) return; await gem(lager(s), [post(id, 'tjenester-glemt')], { sag: { ...s, tjenester: [] } }); }
export async function fjernFil(sag, fil, skabelon = 'fil-fjernet') {
  const afledt = (await hentAlle('analyser', sag.id)).filter(a => a.fil === fil.id).map(a => ({ lager: 'analyser', slet: a.id }));
  for (const u of await hentAlle('udsnit', sag.id)) if (u.fil === fil.id) afledt.push({ lager: 'udsnit', slet: u.id }, { lager: 'binaere', slet: 'uds:' + u.id });
  for (const t of await hentAlle('tjekliste', sag.id)) if (t.fil === fil.id) afledt.push({ lager: 'tjekliste', slet: t.id });
  for (const l of ['soegefund', 'steder']) for (const x of await hentAlle(l, sag.id)) if (x.fil === fil.id) afledt.push({ lager: l, post: { ...x, fil: null } });
  await gem(lager(sag), [{ lager: 'filer', slet: fil.id }, { lager: 'binaere', slet: 'min:' + fil.id }, { lager: 'binaere', slet: 'org:' + fil.id }, ...afledt, post(sag.id, skabelon, { sha: fil.sha256?.slice(0, 12) || null })], { roer: sag.id });
  originaler.delete(fil.id);
}
export async function hentOriginal(fil) {
  if (originaler.has(fil.id)) return originaler.get(fil.id);
  const b = await hentBinaer(fil.sag, 'org:' + fil.id); if (!b) return null;
  const f = new File([b], fil.navn, { type: b.type, lastModified: fil.filtid || undefined }); originaler.set(fil.id, f); return f;
}
export async function findDubletter(sha, udenFil) {
  const alle = [...await idb.medSha(sha), ...(await hukommelse.alle('filer')).filter(f => f.sha256 === sha)]; return alle.filter(f => f.id !== udenFil);
}
export async function journalfoer(sag, ...poster) {
  await gem(lager(sag), poster.map(p => post(sag.id, ...p)), { roer: sag.id });
}
export async function skrivPost(sag, indhold, gammel) {
  const nu = Date.now(); if (indhold.maskinel || gammel?.maskinel) indhold = { ...indhold, kategori: 'ai' }; // en maskinel vurdering kan aldrig blive en bekræftet oplysning
  const p = gammel ? { ...gammel, ...indhold, rettet: nu, tidligere: [...(gammel.tidligere || []), { tekst: gammel.tekst, kategori: gammel.kategori, tid: gammel.rettet || gammel.tid }] }
    : { id: nytId('jou'), sag: sag.id, tid: nu, auto: false, ...indhold };
  await gem(lager(sag), [{ lager: 'journal', post: p }], { roer: sag.id });
}
export async function sletPost(sag, p) {
  await gem(lager(sag), [{ lager: 'journal', slet: p.id }, post(sag.id, 'post-slettet')], { roer: sag.id });
}
export async function sletSag(id) {
  const l = lager(id); for (const f of await hentAlle('filer', id)) originaler.delete(f.id);
  await l.sletSag(id); if (l === idb) kanal?.postMessage({ sag: id });
}
export async function gemPermanent(sag) {
  const ops = [post(sag.id, 'gemt-permanent')], afledte = new Set((await hukommelse.alle('filer', sag.id)).filter(f => f.afledt).map(f => 'org:' + f.id));
  for (const n of LAGRE) for (const p of await hukommelse.alle(n, sag.id)) if (n !== 'binaere' || (p.art === 'org' ? sag.gemOriginaler || afledte.has(p.id) && sag.gemMiniaturer !== false : p.art === 'skd' || sag.gemMiniaturer !== false)) ops.push({ lager: n, post: p });
  const ny = { ...sag, sagsnummer: null, aendret: Date.now() };
  await gem(idb, ops, { sag: ny, nyt: true }); await hukommelse.sletSag(sag.id); return ny;
}
// Bruges af import: alle poster skrives samlet.
export const skrivSamlet = (ops, sag) => gem(idb, ops, { sag, nyt: true });
export const autopost = post;
export const nummerFindes = nr => idb.medNummer(nr);
export const permanentSag = id => idb.hent('sager', id);
export const indstilling = (n, v) => idb.indstilling(n, v);
