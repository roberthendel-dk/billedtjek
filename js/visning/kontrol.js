// Det, kun et menneske kan afgøre, stillet som korte spørgsmål. Svaret gemmes som et fund, og feltet kontrol husker, at der er svaret.
import { h, knap, F } from './faelles.js';
import * as S from '../data/sager.js';
import * as N from '../kerne/netvaerk.js';
import { lokalTilUtc, retning, sol } from '../analyse/sol.js';
import { hentDmi, iDanmark } from '../analyse/vejr.js';
import { afstand } from '../analyse/sammenhold.js';
import { resultat } from '../analyse/automatik.js';
import { tidskode } from '../analyse/video.js';
import { aktuel } from '../analyse/vurdering.js';
import { besked, dialog, script } from '../kerne/dom.js';
import { analyse, paastaaetSted } from './metadata.js';
import { slaaetTil, spoergFlere } from './samtykke.js';
import { lagerfejl } from './sagsform.js';
const koord = p => `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`, kort = s => { const t = s.replace(/\n/g, ' · '); return t.length > 160 ? t.slice(0, 160).trimEnd() + ' …' : t; };

// Solen på det påståede sted og tidspunkt. Kræver både sted, dato og klokkeslæt.
export function paastaaetSol(d) {
  const p = paastaaetSted(d), t = d.sag.paastaaetTid; if (!p || !t || !['praecis', 'omtrentlig'].includes(t.praecision) || t.fra?.dato?.length !== 10 || !t.fra.tid) return null; let zone = t.zone; if (!zone) try { zone = window.tzlookup?.(p.lat, p.lng); } catch { /* ukendt */ } if (!zone) return null;
  const utc = lokalTilUtc(t.fra.dato, t.fra.tid, zone); return { ...sol(utc, p.lat, p.lng, zone), utc, zone, noegle: `${koord(p)}|${utc}`, sted: p };
}
export function kontrolliste(d) {
  const ud = [], filer = d.filer.filter(f => ['image', 'video'].includes(f.type) && f.status === 'faerdig'), f0 = filer.find(f => !f.afledt) || filer[0]; if (!f0) return ud; const it = f0.type === 'video' ? 'videoen' : 'billedet', paa = f0.type === 'video' ? 'i videoen' : 'på billedet', s = paastaaetSol(d), n = f => filer.length > 1 ? ` (${f.navn})` : '';
  const q = (id, fil, spoerg, grundlag, svar, se) => ud.push({ id, fil: fil?.id || null, spoerg, grundlag, svar, se }), ja = (t, tekst) => ({ t, kategori: 'bekraeftet', tekst }), nej = (t, tekst) => ({ t, kategori: 'uoverensstemmelse', tekst }), ved = (t, tekst) => ({ t, kategori: 'note', tekst });
  if (s) {
    const kl = `den ${F.visDato(d.sag.paastaaetTid.fra.dato)} kl. ${F.visKlokken(d.sag.paastaaetTid.fra.tid.slice(0, 5))}`, lys = resultat(d, f0)?.lys;
    if (s.hoejde < -6) q('sol|' + s.noegle, f0, `Er det mørkt ${paa}?`, `Solen var ${F.tal(-s.hoejde)}° under horisonten ${kl}. Uden kunstigt lys skal der være mørkt.${lys > 110 ? ' Appen måler billedet til at være lyst.' : ''}`, [ja('Ja, det er mørkt', `Det er mørkt ${paa}. Det passer med, at solen var ${F.tal(-s.hoejde)}° under horisonten på det påståede sted og tidspunkt.`), nej('Nej, det er lyst', `Det er lyst ${paa}, men solen var ${F.tal(-s.hoejde)}° under horisonten på det påståede sted og tidspunkt.`), ved('Kan ikke afgøres', 'Lyset kan ikke bruges til at vurdere tidspunktet.')], 'geolokation');
    else if (s.hoejde > 2) q('sol|' + s.noegle, f0, `Passer lys og skygger ${paa}?`, `Solen stod mod ${retning(s.azimut)}, ${F.tal(s.hoejde)}° over horisonten ${kl}. Skygger skal pege mod ${retning(s.skygge)}${s.skyggelaengde ? ` og være ca. ${F.tal(s.skyggelaengde, 1)} gange så lange, som tingene er høje` : ''}. I overskyet vejr er der ingen skygger.`, [ja('Ja, det passer', `Lys og skygger ${paa} passer med solens beregnede placering på det påståede sted og tidspunkt.`), nej('Nej, det passer ikke', `Lys og skygger ${paa} passer ikke med solens beregnede placering på det påståede sted og tidspunkt.`), ved('Kan ikke afgøres', 'Lys og skygger kan ikke bruges til at vurdere tidspunktet.')], 'geolokation');
  }
  const v = d.geo.vejr; if (v && s && v.noegle === s.noegle) { const r = v.raekker.filter(x => ['temperatur', 'nedboer', 'skydaekke', 'vindretning', 'vindhastighed', 'sigt'].includes(x.punkt)).map(x => `${x.navn}: ${x.vaerdi}`).join('. ') + '.'; q('vejr|' + s.noegle, f0, `Passer vejret ${paa}?`, `${r} Kilde: ${v.kilde}, ${v.raekker[0].station}, ${F.tal(v.raekker[0].km, 1)} km væk.`, [ja('Ja, det passer', `Vejret ${paa} passer med målingerne. ${r} Kilde: ${v.kilde}.`), nej('Nej, det passer ikke', `Vejret ${paa} passer ikke med målingerne. ${r} Kilde: ${v.kilde}.`), ved('Kan ikke afgøres', `Vejret kan ikke afgøres ud fra ${it}. ${r}`)], 'geolokation'); }
  for (const f of filer) {
    const r = resultat(d, f); if (!r) continue;
    if (r.tekst && (d.sag.paastaaetSted || d.sag.paastand)) q('tekst|' + f.id, f, 'Passer teksten med stedet og hændelsen?', `Der står${n(f)}: “${kort(r.tekst)}”. Læst af appen, så kontrollér den mod billedet.`, [{ t: 'Ja, det passer', kendetegn: 'passer', tekst: kort(r.tekst) }, { t: 'Nej, det passer ikke', kendetegn: 'afviger', tekst: kort(r.tekst) }, ved('Siger ikke noget', 'Teksten i filen siger ikke noget om stedet eller hændelsen.')], f.type === 'video' ? 'videoanalyse' : 'billedanalyse');
    if (r.kopi?.antal && !r.kopi.moenster) q('kopi|' + f.id, f, 'Er de ens områder et naturligt mønster?', `Appen fandt ${F.antal(r.kopi.antal, 'par', 'par')} områder, der ligner hinanden${n(f)}. Vinduer, mursten og hegn gør det af sig selv.`, [ved('Ja, det er naturligt', 'De ens områder er set igennem og vurderet som et naturligt mønster.'), nej('Nej, det ser kopieret ud', 'Områder i filen ser ud til at være kopieret fra et andet sted i billedet.'), { t: 'Ved ikke', kategori: 'uafklaret', tekst: 'Der er ens områder i filen. Det er ikke afklaret, om de er kopieret.' }], 'kopi');
    if (r.gentag?.length) q('gentag|' + f.id, f, 'Er samme optagelse brugt to gange?', `Forløbet fra ${tidskode(r.gentag[0].fra)} ligner det fra ${tidskode(r.gentag[0].igenFra)}${n(f)}.${r.gentag.length > 1 ? ` Appen fandt ${r.gentag.length} forløb, der går igen.` : ''}`, [nej('Ja', `Samme optagelse er brugt flere gange i videoen, første gang ved ${tidskode(r.gentag[0].fra)}.`), ved('Nej', 'Forløb, der ligner hinanden, er set igennem og er ikke samme optagelse.')], 'videoanalyse');
    else if (r.skift?.length) q('klip|' + f.id, f, 'Har kilden sagt, at videoen er klippet?', `Appen fandt ${F.antal(r.skift.length, 'muligt klip', 'mulige klip')}${n(f)}, første gang ved ${tidskode(r.skift[0])}.`, [ved('Ja', 'Kilden har oplyst, at videoen er klippet.'), nej('Nej, kilden siger, den er hel', 'Videoen er klippet, men kilden har oplyst, at den er hel.'), { t: 'Jeg skal spørge', kategori: 'uafklaret', tekst: 'Videoen er klippet. Kilden er endnu ikke spurgt om det.' }], 'videoanalyse');
  }
  if (!aktuel(d.vurderinger, 'oprindelse')) q('ophav', null, `Har du talt med den, der har optaget ${it}?`, 'Det er den stærkeste kontrol, der findes, og den kan appen ikke gøre for dig.', [{ t: 'Ja, og jeg har originalfilen', vurdering: 'groen', tekst: 'Undersøgeren har talt med fotografen og har originalfilen.' }, { t: 'Ja', vurdering: 'blaa', tekst: 'Undersøgeren har talt med fotografen.' }, { t: 'Nej, ikke endnu', kategori: 'note', tekst: 'Fotografen er endnu ikke kontaktet.' }], 'vurdering');
  return ud;
}
const svaret = (d, id) => d.journal.find(p => p.kontrol === id) || d.steder.find(p => p.kontrol === id);
export const ubesvarede = d => kontrolliste(d).filter(q => !svaret(d, q.id));
async function gemSvar(d, q, s) {
  try {
    if (s.kendetegn) await S.skrivSted(d.sag, { art: 'kendetegn', type: 'skilt', beskrivelse: s.tekst, fil: q.fil, udfald: s.kendetegn, sted: null, kontrol: q.id }); else if (s.vurdering) await S.skrivVurdering(d.sag, { art: 'dimension', dimension: 'oprindelse', status: s.vurdering, begrundelse: s.tekst, grundlag: [], forslag: [] }, ['vurdering-aendret', { dimension: 'oprindelse', fra: null, til: s.vurdering, forslag: false }]);
    else await S.skrivPost(d.sag, { tekst: s.tekst, kategori: s.kategori, fil: q.fil, url: null, tidskode: null, kontrol: q.id }); S.meld('data', d.sag.id);
  } catch (e) { besked(lagerfejl(e), { fejl: true }); }
}
const fortryd = async (d, id) => { try { const p = d.journal.find(x => x.kontrol === id), k = d.steder.find(x => x.kontrol === id); if (p) await S.sletPost(d.sag, p); if (k) await S.sletSted(d.sag, k); S.meld('data', d.sag.id); } catch (e) { besked(lagerfejl(e), { fejl: true }); } };
export function kontrolkort(d, gaaTil) {
  const alle = kontrolliste(d), l = alle.filter(q => !svaret(d, q.id)), gjort = alle.filter(q => svaret(d, q.id)); if (!alle.length) return null;
  const se = q => q.se && q.se !== 'vurdering' && knap('Se efter', () => { if (q.fil) d.valgtFil = q.fil; if (q.se === 'kopi') d.startmetode = 'kopi'; if (q.id.startsWith('tekst|') && q.se === 'billedanalyse') d.startmetode = null; gaaTil(q.se === 'kopi' ? 'billedanalyse' : q.se); }, 't', { 'aria-label': 'Se efter: ' + q.spoerg });
  return h('section', { class: 'k kontrol' }, h('h2', null, 'Kun du kan svare på det her'), l.length ? h('ol', { class: 'ktl' }, l.map(q => h('li', { 'data-kontrol': q.id.split('|')[0] }, h('h3', null, q.spoerg), h('p', null, q.grundlag), h('div', { class: 'kn' }, q.svar.map(s => knap(s.t, () => gemSvar(d, q, s), null, { 'aria-label': `${q.spoerg} ${s.t}` })), se(q))))) : h('p', null, 'Du har svaret på det hele.'),
    gjort.length > 0 && h('details', null, h('summary', null, F.antal(gjort.length, 'svar', 'svar') + ' givet'), h('ul', { class: 'vaegt' }, gjort.map(q => { const p = svaret(d, q.id); return h('li', null, h('div', null, h('b', null, q.spoerg), h('small', { class: 'fri' }, p.tekst || `${p.udfald === 'passer' ? 'Passer' : 'Passer ikke'}: ${p.beskrivelse}`)), knap('Svar igen', () => fortryd(d, q.id), 't', { 'aria-label': 'Svar igen: ' + q.spoerg })); }))));
}

// Ét samlet opslag: først stedet hos OpenStreetMap, derefter vejret hos DMI. Modtagere og indhold vises, før noget sendes.
export async function opslagsbehov(d) {
  if (N.erFortrolig() || !d.filer.length) return null; const p = paastaaetSted(d), t = d.sag.paastaaetTid, sted = !p && !!d.sag.paastaaetSted && await slaaetTil('sted'), tid = ['praecis', 'omtrentlig'].includes(t?.praecision) && t.fra?.dato?.length === 10 && t.fra.tid, s = paastaaetSol(d);
  const vejr = !!tid && (sted || (p && iDanmark(p.lat, p.lng))) && await slaaetTil('dmi') && !(s && d.geo.vejr?.noegle === s.noegle) && !d.journal.some(x => s && x.kontrol === 'vejr|' + s.noegle); return sted || vejr ? { sted, vejr } : null;
}
export async function slaaOp(d) {
  const b = await opslagsbehov(d); if (!b) return; const q = d.sag.paastaaetSted.trim(), t = d.sag.paastaaetTid; let p = paastaaetSted(d);
  const l = []; if (b.sted) l.push(['sted', `Teksten “${q}”.`]); if (b.vejr) l.push(['dmi', `Stedet, afrundet til ca. 1 km, og tidsrummet halvanden time før og efter ${F.visTid(t)}.`]);
  const j = await spoergFlere(d, l, 'Slå sted og vejr op?'); if (!j) return;
  try {
    if (b.sted) {
      const r = await N.hent('sted', `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=da&q=${encodeURIComponent(q)}`); await S.journalfoer(d.sag, ['ekstern-opslag', { art: 'sted', tjeneste: N.TJENESTER.sted.navn }]);
      if (!r.length) { besked(`OpenStreetMap kender ikke “${q}”. Ret stedet, eller sæt det på kortet under “Hvor?”.`, { fejl: true }); S.meld('data', d.sag.id); return; }
      let valg = 0; const ind = h('fieldset', { class: 'felt vgr' }, h('legend', null, `Hvilket sted er “${q}”?`), r.map((x, i) => h('label', { class: 'c' }, h('input', { type: 'radio', name: 'stedvalg', checked: i === 0, onchange: () => { valg = i; } }), h('span', null, x.display_name))));
      if (!await dialog('Er det det rigtige sted?', [ind, h('p', { class: 'dæmp' }, 'Data: © OpenStreetMap-bidragydere')], [{ tekst: 'Ingen af dem', vaerdi: null }, { tekst: 'Brug stedet', vaerdi: true, klasse: 'p' }])) { S.meld('data', d.sag.id); return; }
      const x = r[valg], k = (x.boundingbox || []).map(Number), km = k.length === 4 ? afstand({ lat: k[0], lng: k[2] }, { lat: k[1], lng: k[3] }) / 2 : null, gl = d.steder.find(y => y.art === 'paastaaet'); p = { lat: +(+x.lat).toFixed(5), lng: +(+x.lon).toFixed(5) };
      await S.skrivSted(d.sag, { ...(gl ? { id: gl.id } : {}), art: 'paastaaet', ...p, navn: x.name || q, praecision: km == null ? 'Ukendt' : km < .02 ? 'Præcist punkt' : km <= .1 ? 'Inden for 100 meter' : km <= 1 ? 'Inden for 1 km' : 'By eller område', kilde: 'Stedssøgning hos OpenStreetMap', note: '', tekst: d.sag.paastaaetSted });
    }
    if (b.vejr) { if (!iDanmark(p.lat, p.lng)) besked('DMI dækker kun Danmark. Vejr i udlandet hentes under “Hvor?”.'); else {
      await script('vendor/tz-lookup/tz.js').catch(() => {}); const zone = t.zone || window.tzlookup?.(p.lat, p.lng) || 'Europe/Copenhagen', utc = lokalTilUtc(t.fra.dato, t.fra.tid, zone), r = await hentDmi(u => N.hent('dmi', u), { ...p, utc });
      Object.assign(d.geo, { dato: t.fra.dato, tid: t.fra.tid, zone, fra: 'Kildens tidspunkt', valgt: undefined, vejr: { ...r, noegle: `${koord(p)}|${utc}`, hentet: Date.now() }, svar: {} }); await S.journalfoer(d.sag, ['ekstern-opslag', { art: 'vejr', tjeneste: N.TJENESTER.dmi.navn }]);
    } }
  } catch (e) { besked(lagerfejl(e), { fejl: true }); } finally { for (const t_ of j.luk) N.luk(t_); S.meld('data', d.sag.id); }
}
