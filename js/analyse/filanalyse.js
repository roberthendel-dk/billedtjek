// Styrer filanalysen: kø, afbrydelse, resultater og journal.
import * as S from '../data/sager.js';
import { script } from '../kerne/dom.js';
import { koerMetadata } from './metadataanalyse.js';
import { koerAuto } from './automatik.js';
import { tidskode } from './video.js';
import { lavMiniature } from './miniature.js';
export const ANALYSEVERSION = 2;
export const igang = new Map(); // filens ID → { trin, andel, afbryd }
let koe = Promise.resolve();

function worker(fil, id) {
  return new Promise((ok, f) => {
    const w = new Worker(new URL('../../workers/filworker.js', import.meta.url), { type: 'module' }), t = igang.get(id); const slut = () => w.terminate();
    t.afbryd = () => { slut(); f(Object.assign(Error('Afbrudt'), { afbrudt: true })); };
    w.onmessage = ({ data: d }) => { if (d.fremdrift) { Object.assign(t, d.fremdrift); S.meld('fremdrift', id); } else { slut(); d.fejl ? f(Error(d.fejl)) : ok(d.resultat); } };
    w.onerror = e => { slut(); f(Error(e.message || 'Analysen stoppede uventet')); }; w.postMessage({ fil });
  });
}
async function metadataoversigt(fil) {
  await script('vendor/exifreader/exif-reader.js'); let t; try { t = window.ExifReader.load(await fil.arrayBuffer(), { expanded: true }); } catch { return { grupper: [] }; }
  const g = { exif: 'EXIF', iptc: 'IPTC', xmp: 'XMP', icc: 'ICC-farveprofil', photoshop: 'Photoshop', makerNotes: 'Producentens noter' };
  return { grupper: Object.keys(g).filter(k => t[k] && Object.keys(t[k]).length).map(k => g[k]), gps: t.gps?.Latitude != null, drejning: +t.exif?.Orientation?.value || 1 };
}
async function analyser(sag, post, fil) {
  let resultat;
  try {
    if (!igang.has(post.id)) return; const r = await worker(fil, post.id);
    const iSag = (await S.hentAlle('filer', sag.id)).find(f => f.id !== post.id && f.sha256 === r.sha256);
    if (iSag) { igang.delete(post.id); await S.fjernFil(sag, { ...post, sha256: r.sha256 }, 'fil-samme-sag'); S.meld('besked', `${fil.name} er identisk med ${iSag.navn} og blev ikke tilføjet igen.`); return; }
    Object.assign(igang.get(post.id), { trin: 'Laver miniature', andel: null, afbryd: null }); S.meld('fremdrift', post.id);
    const mini = await lavMiniature(fil, r), meta = r.type === 'image' && fil.size <= 256e6 ? await metadataoversigt(fil) : null, dub = await S.findDubletter(r.sha256, post.id);
    const nu = (await S.hentAlle('filer', sag.id)).find(f => f.id === post.id) || post; // kan være rettet imens
    resultat = { ...nu, format: r.format, type: r.type, mime: r.mime, endelser: r.endelser, forklaring: r.forklaring, sha256: r.sha256, teknik: r.teknik, c2pamaerke: r.c2pamaerke, metadata: meta, visning: { afkoder: mini.afkoder, grund: mini.grund }, status: 'faerdig', analyseret: Date.now(), analyseversion: ANALYSEVERSION }; delete resultat.fejl;
    const poster = [['fil-analyseret', { fil: post.id, vaerktoejer: ['VERIFIKATION filanalyse ' + ANALYSEVERSION, r.type === 'video' && 'mediainfo.js 0.3.9', meta && 'ExifReader 4.59.0'].filter(Boolean) }]];
    if (r.endelser && !r.endelser.includes(post.endelse)) poster.push(['fil-endelse', { fil: post.id, endelse: post.endelse, format: r.format }, { kategori: 'uoverensstemmelse' }]);
    if (r.teknik.afkortet) poster.push(['fil-afkortet', { fil: post.id }, { kategori: 'teknisk' }]);
    const andre = new Set(dub.map(d => d.sag)); andre.delete(sag.id); if (andre.size) poster.push(['fil-dublet', { fil: post.id, antal: andre.size }, { kategori: 'teknisk' }]);
    await S.skrivFil(await S.hentSag(sag.id), resultat, { miniature: mini.blob, original: fil, poster });
    Object.assign(igang.get(post.id), { trin: 'Læser metadata' }); S.meld('fremdrift', post.id); await metadata(sag, resultat, fil);
  } catch (e) {
    if (!(await S.hentSag(sag.id))) return;
    if (!resultat) try { await S.skrivFil(sag, { ...post, status: e.afbrudt ? 'afbrudt' : 'fejl', fejl: e.afbrudt ? null : e.message }, { poster: e.afbrudt ? [] : [['fil-fejl', { fil: post.id }]] }); } catch { /* vist i toppen */ }
    if (!e.afbrudt) S.meld('besked', { fejl: true, tekst: `${fil.name}: ${e.message}` });
  } finally { igang.delete(post.id); S.meld('data', sag.id); if (resultat) koerAuto(sag, post.id); }
}
// Metadata er et selvstændigt trin. Går det galt, er filanalysen stadig gyldig, og fejlen vises.
async function metadata(sag, post, fil) { try { await koerMetadata(sag, post, fil); } catch (e) { S.meld('besked', { fejl: true, tekst: `Metadata i ${post.navn} kunne ikke læses: ${e.message}` }); } }
// Læser metadata igen, for eksempel for filer analyseret med en ældre version af appen.
export function laesMetadata(sag, post) { const f = S.originaler.get(post.id); if (!f || igang.has(post.id)) return; if (post.c2pamaerke === undefined) return genstart(sag, post); igang.set(post.id, { trin: 'Læser metadata', andel: null, afbryd: null }); koe = koe.then(() => metadata(sag, post, f)).finally(() => { igang.delete(post.id); S.meld('data', sag.id); }); S.meld('data', sag.id); }
const start = (sag, post, fil) => { igang.set(post.id, { trin: 'Venter', andel: null, afbryd: null }); koe = koe.then(() => analyser(sag, post, fil)); };

// afledt bruges til enkeltbilleder fra en video: { fil, tid, nummer, omkodet }. Svarer med de nye filers ID.
export const ventPaaKoe = () => koe;
export async function tilfoejFiler(sag, filer, materiale = 'ukendt', { afledt } = {}) {
  const ider = [];
  for (const fil of filer) {
    if (!fil.size) { S.meld('besked', { fejl: true, tekst: `${fil.name} er tom (0 byte) og kan ikke undersøges.` }); continue; }
    const p = fil.name.lastIndexOf('.'), post = { id: S.nytId('fil'), sag: sag.id, navn: fil.name, endelse: p > 0 ? fil.name.slice(p + 1).toLowerCase() : '', browsermime: fil.type || '', stoerrelse: fil.size, filtid: fil.lastModified || null, materiale, tilfoejet: Date.now(), status: 'venter', ...(afledt ? { afledt } : {}) }; ider.push(post.id);
    S.originaler.set(post.id, fil); await S.skrivFil(sag, post, { poster: [afledt ? ['videobillede', { fil: post.id, video: afledt.fil, tid: afledt.tid, omkodet: afledt.omkodet }] : ['fil-indlaest', { fil: post.id }]] }); start(sag, post, fil);
  } S.meld('data', sag.id); return ider;
}
export const afbryd = id => { const t = igang.get(id); if (t?.afbryd) t.afbryd(); };
export function genstart(sag, post) { const f = S.originaler.get(post.id); if (f && !igang.has(post.id)) { start(sag, post, f); S.meld('data', sag.id); } }

// Brugeren vælger originalen igen efter en genindlæsning. En anden fil afvises.
export async function genvaelg(sag, post, fil) {
  igang.set(post.id, { trin: 'Kontrollerer filen', andel: null, afbryd: null }); S.meld('data', sag.id);
  try {
    if (!post.sha256) { if (fil.name !== post.navn || fil.size !== post.stoerrelse) { S.meld('besked', { fejl: true, tekst: 'Analysen blev aldrig færdig, så fingeraftrykket kendes ikke. Vælg en fil med samme navn og størrelse, eller fjern filen og tilføj den igen.' }); return false; } S.originaler.set(post.id, fil); igang.delete(post.id); genstart(sag, post); return true; }
    const r = fil.size === post.stoerrelse ? await worker(fil, post.id) : null;
    if (r?.sha256 !== post.sha256) { await S.journalfoer(sag, ['original-afvist', { fil: post.id }]); S.meld('besked', { fejl: true, tekst: `Det er ikke den samme fil. SHA-256 passer ikke med ${post.navn}, så filen er ikke brugt.` }); return false; }
    S.originaler.set(post.id, fil); await S.skrivFil(sag, post, { original: fil, poster: [['original-genvalgt', { fil: post.id }]] }); S.meld('besked', 'Originalfilen er fundet igen. SHA-256 passer.'); koerAuto(sag, post.id); return true;
  } catch (e) { if (!e.afbrudt) S.meld('besked', { fejl: true, tekst: e.message }); return false; } finally { if (igang.get(post.id)?.trin !== 'Venter') igang.delete(post.id); S.meld('data', sag.id); }
}
export function tekniskeOplysninger(f, F) {
  const t = f.teknik || {}, r = [['Filnavn', f.navn], ['Faktisk format', f.format], ['Filendelse', f.endelse ? '.' + f.endelse : 'Ingen'], ['MIME-type efter indhold', f.mime || 'Ukendt'], ['MIME-type oplyst af browseren', f.browsermime || 'Ingen'], ['Størrelse', `${F.stoerrelse(f.stoerrelse)} (${F.tal(f.stoerrelse)} byte)`]];
  if (f.afledt) r.push(['Hentet fra video ved', tidskode(f.afledt.tid) + (f.afledt.omkodet ? ', fra en omkodet kopi' : '')]);
  const kun = (n, v) => { if (v != null && v !== '' && v !== false) r.push([n, v]); };
  if (t.bredde) { r.push(['Dimensioner', `${F.tal(t.bredde)} × ${F.tal(t.hoejde)} pixels`]); r.push(['Billedforhold', F.forhold(t.bredde, t.hoejde)]); }
  if (f.metadata?.drejning >= 5 || [90, 270].includes(Math.abs(t.drejning)) || t.drejet) r.push(['Visning', 'Filen beder om at blive vist drejet 90 grader']);
  kun('Farverum', t.farverum && t.farverum + (t.icc?.navn ? `, profil: ${t.icc.navn}` : t.srgb ? ', sRGB' : '')); kun('Farvedybde', t.dybde && `${t.dybde} bit pr. ${t.farverum === 'Farvepalet' ? 'pixel' : 'kanal'}`); kun('Gennemsigtighed', t.alfa && 'Ja');
  kun('Komprimering', t.metode && t.metode[0].toUpperCase() + t.metode.slice(1) + (t.tabt === true ? ', med tab' : t.tabt === false ? ', uden tab' : '')); kun('Farveopløsning', t.delproeve);
  if (t.kvalitet) r.push(['JPEG-kvalitet, skøn', `Cirka ${t.kvalitet.kvalitet} af 100` + (t.kvalitet.standard ? ' (svarer præcis til standardtabellen)' : ' (egen tabel, usikkert skøn)')]);
  if (t.billeder > 1) r.push(['Antal billeder i filen', F.tal(t.billeder)]);
  if (f.type === 'video') { kun('Varighed', t.varighed && F.varighed(t.varighed)); kun('Billedfrekvens', t.fps && `${F.tal(t.fps, 3)} billeder pr. sekund` + (t.variabel ? ', variabel' : '')); kun('Samlet bitrate', t.bitrate && `${F.tal(t.bitrate / 1000)} kbit/s`); r.push(['Lyd', t.lyd?.length ? t.lyd.join('; ') : 'Intet lydspor']); }
  if (f.metadata) r.push(['Metadata i filen', (f.metadata.grupper.join(', ') || 'Ingen fundet') + (f.metadata.gps ? ', herunder GPS' : '')]);
  if (t.ekstra > 0) r.push(['Data efter billedets slutning', `${F.stoerrelse(t.ekstra)}`]);
  if (f.filtid) r.push(['Filens dato på computeren', F.tidspunkt(f.filtid)]); r.push(['SHA-256', f.sha256]); return r;
}
