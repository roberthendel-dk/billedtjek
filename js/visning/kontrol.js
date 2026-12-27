// Det, kun et menneske kan afgøre, stillet som korte spørgsmål. Svaret gemmes som et fund, og feltet kontrol husker, at der er svaret.
import { h, knap, F } from './faelles.js';
import * as S from '../data/sager.js';
import * as N from '../kerne/netvaerk.js';
import { lokalTilUtc, retning, sol } from '../analyse/sol.js';
import { hentDmi, iDanmark } from '../analyse/vejr.js';
import { afstand, paastaaetSpand } from '../analyse/sammenhold.js';
import { resultat } from '../analyse/automatik.js';
import { tidskode } from '../analyse/video.js';
import { aktuel } from '../analyse/vurdering.js';
import { besked, dialog, script } from '../kerne/dom.js';
import { analyse, paastaaetSted } from './metadata.js';
import { slaaetTil, spoergFlere } from './samtykke.js';
import { lagerfejl } from './sagsform.js';
import { arkivlink, nyeSider, sendes, soegWeb, usoegte, webklar, webresultat } from './websoeg.js';
const koord = p => `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`, kort = s => { const t = s.replace(/\n/g, ' · '); return t.length > 160 ? t.slice(0, 160).trimEnd() + ' …' : t; };

// Solen på det påståede sted og tidspunkt. Kræver både sted, dato og klokkeslæt.
export function paastaaetSol(d) {
  const p = paastaaetSted(d), t = d.sag.paastaaetTid; if (!p || !t || !['praecis', 'omtrentlig'].includes(t.praecision) || t.fra?.dato?.length !== 10 || !t.fra.tid) return null; let zone = t.zone; if (!zone) try { zone = window.tzlookup?.(p.lat, p.lng); } catch { /* ukendt */ } if (!zone) return null;
  const utc = lokalTilUtc(t.fra.dato, t.fra.tid, zone); return { ...sol(utc, p.lat, p.lng, zone), utc, zone, noegle: `${koord(p)}|${utc}`, sted: p };
}
// En side, der efter sin adresse er nyere end det påståede tidspunkt, kan ikke afsløre genbrug og er ikke et spørgsmål værd.
const kanVaereFoer = (d, dato) => { const p = paastaaetSpand(d.sag.paastaaetTid); return !dato || !p || !Number.isFinite(p.a) || Date.parse(dato.length === 7 ? dato + '-01' : dato) < p.a; };
export function kontrolliste(d) {
  const ud = [], filer = d.filer.filter(f => ['image', 'video'].includes(f.type) && f.status === 'faerdig'), f0 = filer.find(f => !f.afledt) || filer[0]; if (!f0) return ud; const it = f0.type === 'video' ? 'videoen' : 'billedet', paa = f0.type === 'video' ? 'i videoen' : 'på billedet', s = paastaaetSol(d), n = f => filer.length > 1 ? ` (${f.navn})` : '';
  const q = (id, fil, spoerg, grundlag, svar, se) => ud.push({ id, fil: fil?.id || null, spoerg, grundlag, svar, se }), ja = (t, tekst) => ({ t, kategori: 'bekraeftet', tekst }), nej = (t, tekst) => ({ t, kategori: 'uoverensstemmelse', tekst }), ved = (t, tekst) => ({ t, kategori: 'note', tekst });
  for (const f of filer) for (const x of (webresultat(d, f)?.sider || []).filter(x => !webresultat(d, f).afvist.includes(x.url) && kanVaereFoer(d, x.dato)).slice(0, 2)) {
    const fund = m => ({ url: x.url, medie: x.vaert, publiceret: x.dato || null, land: '', beskrivelse: x.titel, sammenfald: '', forskelle: '', relevans: 'hoej', fil: f.id, matchOk: true, datoOk: m });
    q(`web|${f.id}|${x.url}`, f, 'Er det den samme optagelse?', `Google fandt ${x.art === 'hel' ? 'billedet' : 'en del af billedet'}${n(f)} hos ${x.vaert}${x.titel ? `: “${x.titel}”` : ''}.${x.dato ? ` Adressen tyder på ${F.visDato(x.dato)}. Kontrollér datoen på siden.` : ' Se efter datoen på siden.'}`, [x.dato && { t: `Ja, og ${F.visDato(x.dato)} er rigtig`, fund: fund(true) }, { t: x.dato ? 'Ja, men datoen er usikker' : 'Ja', fund: { ...fund(false), publiceret: null } }, ved('Nej', `Billedet hos ${x.vaert} er ikke den samme optagelse.`)].filter(Boolean), 'billedsoegning'); ud.at(-1).link = x.url;
  }
  for (const f of filer) {
    const r = resultat(d, f); if (!r) continue;
    if (r.kopi?.antal && !r.kopi.moenster) q('kopi|' + f.id, f, 'Er de ens områder et naturligt mønster?', `Appen fandt ${F.antal(r.kopi.antal, 'par', 'par')} områder, der ligner hinanden${n(f)}. Vinduer, mursten og hegn gør det af sig selv.`, [ved('Ja, det er naturligt', 'De ens områder er set igennem og vurderet som et naturligt mønster.'), nej('Nej, det ser kopieret ud', 'Områder i filen ser ud til at være kopieret fra et andet sted i billedet.'), { t: 'Ved ikke', kategori: 'uafklaret', tekst: 'Der er ens områder i filen. Det er ikke afklaret, om de er kopieret.' }], 'kopi');
    if (r.gentag?.length) q('gentag|' + f.id, f, 'Er samme optagelse brugt to gange?', `Forløbet fra ${tidskode(r.gentag[0].fra)} ligner det fra ${tidskode(r.gentag[0].igenFra)}${n(f)}.${r.gentag.length > 1 ? ` Appen fandt ${r.gentag.length} forløb, der går igen.` : ''}`, [nej('Ja', `Samme optagelse er brugt flere gange i videoen, første gang ved ${tidskode(r.gentag[0].fra)}.`), ved('Nej', 'Forløb, der ligner hinanden, er set igennem og er ikke samme optagelse.')], 'videoanalyse');
  }
  if (s) {
    const kl = `den ${F.visDato(d.sag.paastaaetTid.fra.dato)} kl. ${F.visKlokken(d.sag.paastaaetTid.fra.tid.slice(0, 5))}`, lys = resultat(d, f0)?.lys, v = d.geo.vejr?.noegle === s.noegle ? d.geo.vejr : null, vejr = v ? ` Vejret: ${v.raekker.filter(x => ['temperatur', 'nedboer', 'skydaekke', 'vindhastighed'].includes(x.punkt)).map(x => `${x.navn.toLowerCase()} ${x.vaerdi}`).join(', ')} (${v.kilde}, ${v.raekker[0].station}).` : '';
    if (s.hoejde < -6) { if (lys == null || lys > 70) q('sol|' + s.noegle, f0, `Er det mørkt ${paa}?`, `Solen var ${F.tal(-s.hoejde)}° under horisonten ${kl}. Uden kunstigt lys skal der være mørkt.${vejr}${lys > 110 ? ' Appen måler billedet til at være lyst.' : ''}`, [ja('Ja, det er mørkt', `Det er mørkt ${paa}. Det passer med, at solen var ${F.tal(-s.hoejde)}° under horisonten på det påståede sted og tidspunkt.`), nej('Nej, det er lyst', `Det er lyst ${paa}, men solen var ${F.tal(-s.hoejde)}° under horisonten på det påståede sted og tidspunkt.`), ved('Kan ikke afgøres', 'Lyset kan ikke bruges til at vurdere tidspunktet.')], 'geolokation'); }
    else if (s.hoejde > 2) q('sol|' + s.noegle, f0, `Passer ${v ? 'lys og vejr' : 'lys og skygger'} ${paa}?`, `Solen stod mod ${retning(s.azimut)}, ${F.tal(s.hoejde)}° over horisonten ${kl}. Skygger skal pege mod ${retning(s.skygge)}${s.skyggelaengde ? ` og være ca. ${F.tal(s.skyggelaengde, 1)} gange så lange, som tingene er høje` : ''}. I overskyet vejr er der ingen skygger.${vejr}`, [ja('Ja, det passer', `Lys og skygger ${paa} passer med solens beregnede placering på det påståede sted og tidspunkt.${vejr}`), nej('Nej, det passer ikke', `Lys, skygger eller vejr ${paa} passer ikke med det påståede sted og tidspunkt.${vejr}`), ved('Kan ikke afgøres', 'Lys og skygger kan ikke bruges til at vurdere tidspunktet.')], 'geolokation');
  }
  if (!aktuel(d.vurderinger, 'oprindelse')) q('ophav', null, `Har du talt med den, der har optaget ${it}?`, 'Det er den stærkeste kontrol, der findes, og den kan appen ikke gøre for dig.', [{ t: 'Ja, og jeg har originalfilen', vurdering: 'groen', tekst: 'Undersøgeren har talt med fotografen og har originalfilen.' }, { t: 'Ja', vurdering: 'blaa', tekst: 'Undersøgeren har talt med fotografen.' }, { t: 'Nej, ikke endnu', kategori: 'note', tekst: 'Fotografen er endnu ikke kontaktet.' }], 'vurdering');
  return ud;
}
const svaret = (d, id) => d.journal.find(p => p.kontrol === id) || d.soegefund?.find(p => p.kontrol === id);
export const ubesvarede = d => kontrolliste(d).filter(q => !svaret(d, q.id));
// Højst tre spørgsmål i alt, ét ad gangen, og ingen, når konklusionen allerede er dokumenteret. Samtalen med ophavet kommer altid sidst.
export function naesteSpoergsmaal(d, u) {
  if (u.konklusioner.some(k => ['ai', 'forkert', 'manipuleret'].includes(k))) return null; const l = kontrolliste(d), fri = q => !svaret(d, q.id), foerst = l.filter(q => q.id !== 'ophav');
  return (foerst.length - foerst.filter(fri).length < 2 && foerst.find(fri)) || l.find(q => q.id === 'ophav' && fri(q)) || null;
}
async function gemSvar(d, q, s) {
  try {
    if (s.fund) await S.skrivSoegefund(d.sag, { ...s.fund, kontrol: q.id }); else if (s.vurdering) await S.skrivVurdering(d.sag, { art: 'dimension', dimension: 'oprindelse', status: s.vurdering, begrundelse: s.tekst, grundlag: [], forslag: [] }, ['vurdering-aendret', { dimension: 'oprindelse', fra: null, til: s.vurdering, forslag: false }]);
    else await S.skrivPost(d.sag, { tekst: s.tekst, kategori: s.kategori, fil: q.fil, url: null, tidskode: null, kontrol: q.id }); S.meld('data', d.sag.id);
  } catch (e) { besked(lagerfejl(e), { fejl: true }); }
}
const fortryd = async (d, id) => { try { const p = d.journal.find(x => x.kontrol === id), x_ = d.soegefund.find(x => x.kontrol === id); if (x_) await S.sletSoegefund(d.sag, x_); if (p) await S.sletPost(d.sag, p); S.meld('data', d.sag.id); } catch (e) { besked(lagerfejl(e), { fejl: true }); } };
export function kontrolkort(d, gaaTil, u) {
  const q = naesteSpoergsmaal(d, u); if (!q) return null; const spring = { kategori: 'note', tekst: `Spørgsmålet “${q.spoerg}” er sprunget over.` };
  const se = q.se && q.se !== 'vurdering' && knap('Se efter', () => { if (q.fil) d.valgtFil = q.fil; if (q.se === 'kopi') d.startmetode = 'kopi'; gaaTil(q.se === 'kopi' ? 'billedanalyse' : q.se); }, 't', { 'aria-label': 'Se efter: ' + q.spoerg });
  return h('section', { class: 'k kontrol', 'data-kontrol': q.id.split('|')[0] }, h('small', null, 'Et spørgsmål, som kun du kan svare på'), h('h2', null, q.spoerg), h('p', null, q.grundlag), h('div', { class: 'kn' }, q.svar.map(s => knap(s.t, () => gemSvar(d, q, s), null, { 'aria-label': `${q.spoerg} ${s.t}` })), !q.svar.some(s => s.kategori === 'note') && knap('Spring over', () => gemSvar(d, q, spring), 't'), q.link && !N.erFortrolig() ? [h('a', { href: q.link, target: '_blank', rel: 'noopener noreferrer' }, 'Åbn siden'), h('a', { href: arkivlink(q.link), target: '_blank', rel: 'noopener noreferrer' }, 'Ældste kopi')] : se));
}
export function givneSvar(d) {
  const l = kontrolliste(d).filter(q => svaret(d, q.id)); return l.length > 0 && h('section', { class: 'k' }, h('h2', null, 'Dine svar'), h('ul', { class: 'vaegt' }, l.map(q => { const p = svaret(d, q.id); return h('li', null, h('div', null, h('b', null, q.spoerg), h('small', { class: 'fri' }, p.tekst || `Samme optagelse hos ${p.medie}${p.publiceret ? ', ' + F.visDato(p.publiceret) : ''}`)), knap('Svar igen', () => fortryd(d, q.id), 't', { 'aria-label': 'Svar igen: ' + q.spoerg })); })));
}

// Ét samlet opslag: først stedet hos OpenStreetMap, derefter vejret hos DMI. Modtagere og indhold vises, før noget sendes.
export async function opslagsbehov(d) {
  if (N.erFortrolig() || !d.filer.length) return null; const p = paastaaetSted(d), t = d.sag.paastaaetTid, sted = !p && !!d.sag.paastaaetSted && await slaaetTil('sted'), tid = ['praecis', 'omtrentlig'].includes(t?.praecision) && t.fra?.dato?.length === 10 && t.fra.tid, s = paastaaetSol(d);
  const web = await webklar() ? usoegte(d) : [], vejr = !!tid && (sted || (p && iDanmark(p.lat, p.lng))) && await slaaetTil('dmi') && !(s && d.geo.vejr?.noegle === s.noegle) && !d.journal.some(x => s && x.kontrol === 'sol|' + s.noegle); return sted || vejr || web.length ? { sted, vejr, web } : null;
}
export async function slaaOp(d) {
  const b = await opslagsbehov(d); if (!b) return; const q = (d.sag.paastaaetSted || '').trim(), t = d.sag.paastaaetTid; let p = paastaaetSted(d);
  const l = []; if (b.sted) l.push(['sted', `Teksten “${q}”.`, 'Find stedet']); if (b.vejr) l.push(['dmi', `Stedet, afrundet til ca. 1 km, og tidsrummet halvanden time før og efter ${F.visTid(t)}.`, 'Hent vejret']); if (b.web.length) l.unshift(['vision', sendes(b.web), 'Søg efter billedet på nettet']);
  const j = await spoergFlere(d, l, 'Hvad må appen slå op?'); if (!j) return; const ja = t => j.ja.includes(t);
  try {
    if (b.web.length && ja('vision')) for (const f of b.web) { try { const r = await soegWeb(d, f); besked(r.fundet ? `Google fandt ${F.antal(r.fundet, 'side', 'sider')} med billedet.` : 'Google fandt ingen sider med billedet. Det betyder ikke, at det er nyt.'); } catch (e) { besked(lagerfejl(e), { fejl: true }); break; } }
    if (b.sted && ja('sted')) {
      const r = await N.hent('sted', `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=da&q=${encodeURIComponent(q)}`); await S.journalfoer(d.sag, ['ekstern-opslag', { art: 'sted', tjeneste: N.TJENESTER.sted.navn }]);
      if (!r.length) { besked(`OpenStreetMap kender ikke “${q}”. Ret stedet, eller sæt det på kortet under “Hvor?”.`, { fejl: true }); S.meld('data', d.sag.id); return; }
      let valg = 0; const ind = h('fieldset', { class: 'felt vgr' }, h('legend', null, `Hvilket sted er “${q}”?`), r.map((x, i) => h('label', { class: 'c' }, h('input', { type: 'radio', name: 'stedvalg', checked: i === 0, onchange: () => { valg = i; } }), h('span', null, x.display_name))));
      if (r.some(x => afstand({ lat: +x.lat, lng: +x.lon }, { lat: +r[0].lat, lng: +r[0].lon }) > 30) && !await dialog('Er det det rigtige sted?', [ind, h('p', { class: 'dæmp' }, 'Data: © OpenStreetMap-bidragydere')], [{ tekst: 'Ingen af dem', vaerdi: null }, { tekst: 'Brug stedet', vaerdi: true, klasse: 'p' }])) { S.meld('data', d.sag.id); return; }
      const x = r[valg], k = (x.boundingbox || []).map(Number), km = k.length === 4 ? afstand({ lat: k[0], lng: k[2] }, { lat: k[1], lng: k[3] }) / 2 : null, gl = d.steder.find(y => y.art === 'paastaaet'); p = { lat: +(+x.lat).toFixed(5), lng: +(+x.lon).toFixed(5) };
      await S.skrivSted(d.sag, { ...(gl ? { id: gl.id } : {}), art: 'paastaaet', ...p, navn: x.name || q, praecision: km == null ? 'Ukendt' : km < .02 ? 'Præcist punkt' : km <= .1 ? 'Inden for 100 meter' : km <= 1 ? 'Inden for 1 km' : 'By eller område', kilde: 'Stedssøgning hos OpenStreetMap', note: '', tekst: d.sag.paastaaetSted }); besked(`Sted: ${x.display_name}. Ret det under “Hvor?”, hvis det er forkert.`);
    }
    if (b.vejr && p && ja('dmi')) { if (!iDanmark(p.lat, p.lng)) besked('DMI dækker kun Danmark. Vejr i udlandet hentes under “Hvor?”.'); else {
      await script('vendor/tz-lookup/tz.js').catch(() => {}); const zone = t.zone || window.tzlookup?.(p.lat, p.lng) || 'Europe/Copenhagen', utc = lokalTilUtc(t.fra.dato, t.fra.tid, zone), r = await hentDmi(u => N.hent('dmi', u), { ...p, utc });
      Object.assign(d.geo, { dato: t.fra.dato, tid: t.fra.tid, zone, fra: 'Kildens tidspunkt', valgt: undefined, vejr: { ...r, noegle: `${koord(p)}|${utc}`, hentet: Date.now() }, svar: {} }); await S.journalfoer(d.sag, ['ekstern-opslag', { art: 'vejr', tjeneste: N.TJENESTER.dmi.navn }]);
    } }
  } catch (e) { besked(lagerfejl(e), { fejl: true }); } finally { for (const t_ of j.luk) N.luk(t_); S.meld('data', d.sag.id); }
}
