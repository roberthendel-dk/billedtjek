// JSON-eksport og -import. En fil kontrolleres helt, før noget gemmes.
import { LAGRE } from './db.js';
import * as S from './sager.js';
import { kendtSkabelon } from './journaltekst.js';
import { PUNKTER, SVAR } from '../analyse/tjekliste.js';
import { DIMENSIONER, KONKLUSIONER, statusserFor } from '../analyse/vurdering.js';
import { SKEMA as AISKEMA, laesSvar } from '../analyse/aiprompt.js';
import { hex } from '../analyse/sha256.js';
export const SKEMA = 1, MAKS = 300e6;
const base64 = b => new Promise((ok, f) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => f(r.error); r.readAsDataURL(b); });
const tilBlob = (s, type) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new Blob([u], { type }); };

export async function eksporter(sag, { miniaturer, originaler }) {
  const ud = { format: 'verifikation', skema: SKEMA, eksporteret: new Date().toISOString(), sag: { ...sag, tjenester: undefined } };
  for (const n of LAGRE) if (n !== 'binaere') ud[n] = await S.hentAlle(n, sag.id);
  const dele = [JSON.stringify(ud).slice(0, -1), ',"binaere":['], filer = ud.filer; let foerste = true;
  const med = async (art, f, blob) => { if (!blob) return; dele.push((foerste ? '' : ',') + JSON.stringify({ id: `${art}:${f.id}`, sag: sag.id, art, mime: blob.type, data: await base64(blob) })); foerste = false; };
  for (const f of filer) { if (miniaturer) await med('min', f, await S.hentBinaer(sag.id, 'min:' + f.id)); if (originaler || miniaturer && f.afledt) await med('org', f, await S.hentOriginal(f)); }
  if (miniaturer) for (const u of ud.udsnit) await med('uds', u, await S.hentBinaer(sag.id, 'uds:' + u.id));
  if (miniaturer) for (const x of ud.soegefund) await med('skd', x, await S.hentBinaer(sag.id, 'skd:' + x.id));
  dele.push(']}'); return new Blob(dele, { type: 'application/json' });
}
const ID = /^[a-z]{3}_[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, obj = x => x && typeof x === 'object' && !Array.isArray(x);
class Ugyldig extends Error {}
const krav = (b, t) => { if (!b) throw new Ugyldig(t); };
export function valider(d) {
  krav(obj(d) && d.format === 'verifikation', 'Filen er ikke eksporteret fra VERIFIKATION.');
  krav(Number.isInteger(d.skema) && d.skema >= 1, 'Filens version mangler.'); krav(d.skema <= SKEMA, 'Filen er lavet med en nyere version af VERIFIKATION. Opdater appen, og prøv igen.');
  const s = d.sag; krav(obj(s) && ID.test(s.id) && s.id.startsWith('sag_'), 'Sagsoplysningerne mangler eller er beskadigede.');
  krav(Number.isFinite(s.oprettet) && Number.isFinite(s.aendret), 'Sagens datoer mangler.'); krav(s.sagsnummer == null || /^VER-\d{4}-\d{4,}$/.test(s.sagsnummer), 'Sagsnummeret er ugyldigt.');
  for (const k of ['titel', 'beskrivelse', 'paastand', 'paastaaetSted', 'kildetype', 'modtagetVia', 'url', 'noter', 'arbejdsstatus']) krav(s[k] == null || typeof s[k] === 'string', `Feltet "${k}" er ugyldigt.`);
  for (const k of ['paastaaetTid', 'modtaget']) krav(s[k] == null || (obj(s[k]) && ['fra', 'til'].every(x => s[k][x] == null || (obj(s[k][x]) && ['dato', 'tid'].every(y => s[k][x][y] == null || typeof s[k][x][y] === 'string')))), `Feltet "${k}" er ugyldigt.`);
  krav(s.tags == null || (Array.isArray(s.tags) && s.tags.every(t => typeof t === 'string')), 'Tags er ugyldige.');
  const set = new Set([s.id]);
  for (const n of LAGRE) for (const p of d[n] ??= []) { krav(obj(p) && typeof p.id === 'string' && ID.test(p.id.replace(/^(min|org|uds|skd):/, '')) && p.sag === s.id && !set.has(p.id), `Der er en ugyldig post i "${n}".`); set.add(p.id); }
  for (const f of d.filer) { krav(typeof f.navn === 'string' && Number.isFinite(f.stoerrelse) && (f.sha256 == null || /^[0-9a-f]{64}$/.test(f.sha256)), 'Der er en ugyldig filpost.'); krav(f.afledt == null || (obj(f.afledt) && ID.test(f.afledt.fil) && Number.isFinite(f.afledt.tid)), 'Der er en ugyldig filpost.'); krav((f.teknik == null || obj(f.teknik)) && (f.metadata == null || (obj(f.metadata) && Array.isArray(f.metadata.grupper))) && (f.teknik?.lyd == null || Array.isArray(f.teknik.lyd)), 'En fils tekniske oplysninger er ugyldige.'); }
  for (const p of d.journal) { krav(Number.isFinite(p.tid), 'Der er en journalpost uden tidspunkt.'); krav(p.auto ? kendtSkabelon(p.skabelon) && obj(p.data) && (p.skabelon !== 'sag-aendret' || Array.isArray(p.data.felter)) && (!['metadata-ai', 'prompt-kopieret'].includes(p.skabelon) || Array.isArray(p.data.felter)) && (p.skabelon !== 'rapport-lavet' || p.data.medtaget == null || Array.isArray(p.data.medtaget)) && (p.skabelon !== 'konklusion-aendret' || Array.isArray(p.data.konklusioner)) && (p.skabelon !== 'fil-analyseret' || Array.isArray(p.data.vaerktoejer)) : typeof p.tekst === 'string', 'Der er en ugyldig journalpost.'); krav((p.tidligere == null || Array.isArray(p.tidligere)) && (p.maskinel == null || (obj(p.maskinel) && typeof p.maskinel.model === 'string' && p.kategori === 'ai')), 'Der er en ugyldig journalpost.'); }
  const liste = (l, ...k) => Array.isArray(l) && l.every(x => obj(x) && k.every(n => typeof x[n] === 'string'));
  for (const u of d.udsnit) krav(set.has(u.fil) && Number.isFinite(u.tid) && (u.art === 'tid' ? Number.isFinite(u.fra) && u.fra >= 0 : obj(u.rekt) && ['x', 'y', 'w', 'h'].every(k => Number.isFinite(u.rekt[k]) && u.rekt[k] >= 0)) && ['note', 'art'].every(k => typeof u[k] === 'string') && ['tekst', 'metode', 'omraade', 'indstilling'].every(k => u[k] == null || typeof u[k] === 'string'), 'Der er en ugyldig markering.');
  for (const a of d.analyser) { const r = a.resultat, t = 'Der er et ugyldigt analyseresultat.'; krav(set.has(a.fil) && Number.isFinite(a.tid) && obj(r), t);
    if (a.metode === 'metadata') { const n = r.norm, tid = x => obj(x) && /^\d{4}-\d\d-\d\d$/.test(x.dato) && typeof x.tid === 'string' && typeof x.kilde === 'string' && (x.zone === null || /^[+\-]\d\d:\d\d$/.test(x.zone)); krav(liste(r.felter, 'navn', 'vaerdi', 'kilde') && liste(r.ai, 'felt', 'vaerdi', 'betyder') && obj(r.raa) && Object.values(r.raa).every(g => Array.isArray(g) && g.every(x => Array.isArray(x) && x.every(y => typeof y === 'string'))) && obj(n) && obj(n.tider) && Object.values(n.tider).every(l => Array.isArray(l) && l.every(tid)) && liste(n.software, 'navn') && Array.isArray(n.fotografer) && n.fotografer.every(x => typeof x === 'string') && (n.gps === null || (obj(n.gps) && Number.isFinite(n.gps.lat) && Number.isFinite(n.gps.lng))), t); }
    else if (a.metode === 'c2pa') krav(['betroet', 'gyldig', 'ugyldig', 'ingen', 'ukendt'].includes(r.tilstand) && (r.led == null || (liste(r.led, 'rolle') && r.led.every(l => liste(l.handlinger, 'navn') && Array.isArray(l.uden)))) && (r.fejl == null || liste(r.fejl, 'kode', 'tekst')) && (r.ai == null || liste(r.ai, 'tekst')), t); else if (a.metode === 'detektor') krav(['model', 'version', 'analysemetode', 'raa', 'begraensninger', 'dato', 'sted', 'dokumentation'].every(k => typeof r[k] === 'string') && ['lokal', 'ekstern'].includes(r.sted) && /^\d{4}-\d\d-\d\d$/.test(r.dato), t);
    else if (a.metode === 'websoegning') krav(liste(r.sider, 'url', 'vaert', 'titel', 'art', 'dato') && r.sider.every(s => /^https?:/.test(s.url) && /^(\d{4}-\d\d(-\d\d)?)?$/.test(s.dato)) && Array.isArray(r.afvist) && r.afvist.every(x => typeof x === 'string') && Array.isArray(r.emner) && r.emner.every(x => typeof x === 'string') && typeof r.gaet === 'string' && [r.hele, r.dele].every(Number.isFinite), t);
    else if (a.metode === 'auto') { const tal = x => x == null || Number.isFinite(x), par = l => l == null || (Array.isArray(l) && l.every(x => obj(x) && Object.values(x).every(Number.isFinite))); krav(typeof r.tekst === 'string' && tal(r.lys) && [r.kopi, r.komprimering].every(x => x == null || (obj(x) && Number.isFinite(x.antal))) && (r.skift == null || (Array.isArray(r.skift) && r.skift.every(Number.isFinite))) && par(r.gentag) && par(r.stille) && Array.isArray(r.fejl) && r.fejl.every(x => typeof x === 'string'), t); }
    else if (a.metode === 'ai-svar') { krav(typeof r.model === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.dato) && obj(r.svar), t); try { r.svar = laesSvar(JSON.stringify({ ...r.svar, skema: AISKEMA })).svar; } catch { krav(false, t); } } else krav(false, t); }
  const punkter = new Set(); for (const x of d.tjekliste) { krav(set.has(x.fil) && Object.hasOwn(PUNKTER, x.punkt) && Object.hasOwn(SVAR, x.svar) && Number.isFinite(x.tid) && typeof x.note === 'string' && (x.tidskode == null || typeof x.tidskode === 'string') && (x.udsnit == null || set.has(x.udsnit)) && !punkter.has(x.fil + x.punkt), 'Der er et ugyldigt punkt i tjeklisten.'); punkter.add(x.fil + x.punkt); }
  for (const v of d.vurderinger) krav(Number.isFinite(v.tid) && (v.begrundelse == null || typeof v.begrundelse === 'string') && (v.forslag == null || (Array.isArray(v.forslag) && v.forslag.every(x => typeof x === 'string'))) && (v.art === 'konklusion' ? Array.isArray(v.konklusioner) && v.konklusioner.every(k => Object.hasOwn(KONKLUSIONER, k)) : ['dimension', 'afvist'].includes(v.art) && Object.hasOwn(DIMENSIONER, v.dimension) && (v.art === 'afvist' || (Object.hasOwn(statusserFor(v.dimension), v.status) && Array.isArray(v.grundlag) && v.grundlag.every(g => obj(g) && (g.type === 'post' ? ID.test(g.journal) : g.type === 'forslag' && typeof g.tekst === 'string'))))), 'Der er en ugyldig vurdering.');
  const tekster = (x, ...k) => k.every(n => x[n] == null || typeof x[n] === 'string'), fil = x => x.fil == null || set.has(x.fil);
  for (const x of d.soegefund) krav(Number.isFinite(x.tid) && fil(x) && typeof x.medie === 'string' && tekster(x, 'url', 'land', 'beskrivelse', 'sammenfald', 'forskelle', 'relevans') && ['datoOk', 'matchOk'].every(k => x[k] == null || typeof x[k] === 'boolean') && (!x.publiceret || /^\d{4}(-\d\d){0,2}$/.test(x.publiceret)), 'Der er et ugyldigt søgefund.');
  for (const x of d.steder) krav(Number.isFinite(x.tid) && fil(x) && ['paastaaet', 'manuel', 'kendetegn'].includes(x.art) && tekster(x, 'navn', 'praecision', 'kilde', 'note', 'type', 'udfald', 'tekst') && (x.sted == null || set.has(x.sted)) && (x.art === 'kendetegn' ? typeof x.beskrivelse === 'string' : Number.isFinite(x.lat) && Math.abs(x.lat) <= 90 && Number.isFinite(x.lng) && Math.abs(x.lng) <= 180), 'Der er en ugyldig position.');
  for (const p of d.personer) krav(typeof p.navn === 'string' && typeof p.rolle === 'string', 'Der er en ugyldig personpost.');
  for (const b of d.binaere) { krav(typeof b.data === 'string' && ['min', 'org', 'uds', 'skd'].includes(b.art) && set.has(b.id.slice(4)), 'En billedpost er ugyldig.'); if (b.art !== 'org') krav(/^image\/(jpeg|png|webp)$/.test(b.mime), 'En miniature har en ugyldig type.'); }
  return d;
}
export async function laes(fil) {
  if (fil.size > MAKS * 1.5) throw new Ugyldig('Filen er for stor til at blive importeret i browseren.');
  let d; try { d = JSON.parse(await fil.text()); } catch { throw new Ugyldig('Filen er ikke gyldig JSON. Den kan være afkortet eller beskadiget.'); }
  valider(d);
  for (const b of d.binaere) { try { b.blob = tilBlob(b.data, b.mime); } catch { throw new Ugyldig('Et billede i filen er beskadiget.'); } delete b.data; delete b.mime;
    if (b.art === 'org') { const f = d.filer.find(x => x.id === b.id.slice(4)); if (hex(await crypto.subtle.digest('SHA-256', await b.blob.arrayBuffer())) !== f?.sha256) throw new Ugyldig(`Originalfilen ${f?.navn || ''} passer ikke med sit fingeraftryk. Filen er ikke importeret.`); } }
  return d;
}
export async function optagetAf(d) { return await S.permanentSag(d.sag.id) || (d.sag.sagsnummer && await S.nummerFindes(d.sag.sagsnummer)) || null; }
export async function importer(d, { kopi = false } = {}) {
  const bin = d.binaere; let r = { ...d, binaere: bin.map(({ id, sag, art }) => ({ id, sag, art })) };
  if (kopi) { const m = new Map(); r = JSON.parse(JSON.stringify(r).replace(/\b([a-z]{3})_[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/g, (x, p) => m.get(x) || (m.set(x, S.nytId(p)), m.get(x)))); r.sag.sagsnummer = null; }
  r.sag.version = 1; delete r.sag.tjenester; r.sag.aendret = Date.now(); if (bin.some(b => b.art === 'org' && !d.filer.find(f => f.id === b.id.slice(4))?.afledt)) r.sag.gemOriginaler = true;
  const ops = [S.autopost(r.sag.id, 'importeret')]; for (const n of LAGRE) r[n].forEach((p, i) => ops.push({ lager: n, post: n === 'binaere' ? { ...p, blob: bin[i].blob } : p }));
  await S.skrivSamlet(ops, r.sag); return r.sag;
}
