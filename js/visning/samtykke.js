// Spørger, før en ekstern tjeneste kontaktes. Viser modtageren og præcis, hvad der sendes.
import { h, flueben } from './faelles.js';
import * as S from '../data/sager.js';
import * as N from '../kerne/netvaerk.js';
import { dialog, besked } from '../kerne/dom.js';
export const slaaetTil = async t => ((await S.indstilling('tjenester')) || {})[t] ?? t !== 'openmeteo';
// Svarer { husket } ved ja, ellers null. Når valget ikke huskes, skal kalderen lukke tjenesten igen med N.luk.
export async function spoerg(d, t, sendes) {
  const T = N.TJENESTER[t]; if (N.erFortrolig()) { besked('Eksterne tjenester er slået fra i fortrolig tilstand.', { fejl: true }); return null; }
  if (!await slaaetTil(t)) { if (await dialog(`${T.navn} er slået fra`, h('p', null, t === 'openmeteo' ? 'Gratis adgang gælder kun ikke-kommerciel brug. Læs vilkårene, og slå tjenesten til i Indstillinger.' : 'Tjenesten kan slås til i Indstillinger.'), [{ tekst: 'Annullér', vaerdi: null }, { tekst: 'Gå til Indstillinger', vaerdi: true, klasse: 'p' }])) location.hash = '#/indstillinger'; return null; }
  if (N.kraeverGenindlaesning()) { if (await dialog('Siden skal genindlæses', h('p', null, 'Du har haft en fortrolig undersøgelse åben, så siden er låst for eksterne kald, til den genindlæses. Originalfiler, der ikke er gemt, skal vælges igen, og midlertidige undersøgelser forsvinder.'), [{ tekst: 'Annullér', vaerdi: null }, { tekst: 'Genindlæs', vaerdi: true, klasse: 'p' }])) location.reload(); return null; }
  const sag = await S.hentSag(d.sag.id); if (sag.tjenester?.includes(t)) { await N.tillad(t); return { husket: true }; }
  const husk = flueben('Spørg ikke igen om denne tjeneste i denne undersøgelse', false);
  if (!await dialog(`Kontakt ${T.navn}?`, [h('dl', null, h('dt', null, 'Modtager'), h('dd', null, T.vaerter[0].replace('https://', '')), h('dt', null, 'Sendes'), h('dd', null, sendes || T.sender)), h('p', { class: 'dæmp', style: 'margin-top:12px' }, 'Tjenesten kan også se din IP-adresse. Der sendes ingen filer, noter eller navne fra undersøgelsen.'), husk.el], [{ tekst: 'Annullér', vaerdi: null }, { tekst: t === 'kort' ? 'Vis kort' : 'Send opslag', vaerdi: true, klasse: 'p' }])) return null;
  await N.tillad(t); if (husk.i.checked) await S.huskTjeneste(sag.id, t); return { husket: husk.i.checked };
}
// Samme spørgsmål for flere tjenester på én gang. l: [[tjeneste, det, der sendes]]. Svarer { luk } med dem, der skal lukkes igen.
export async function spoergFlere(d, l, titel) {
  if (N.erFortrolig()) return null; if (N.kraeverGenindlaesning()) return await spoerg(d, l[0][0], l[0][1]) && { luk: [] };
  const sag = await S.hentSag(d.sag.id), nye = l.filter(([t]) => !sag.tjenester?.includes(t)), husk = flueben('Spørg ikke igen i denne undersøgelse', false);
  if (nye.length && !await dialog(titel, [h('p', null, 'Appen kontakter:'), nye.map(([t, x]) => h('dl', { class: 'modt' }, h('dt', null, 'Modtager'), h('dd', null, `${N.TJENESTER[t].navn} (${N.TJENESTER[t].vaerter[0].replace('https://', '')})`), h('dt', null, 'Sendes'), h('dd', null, x))), h('p', { class: 'dæmp' }, 'Tjenesterne kan også se din IP-adresse. Der sendes ingen filer, noter eller navne fra undersøgelsen.'), husk.el], [{ tekst: 'Annullér', vaerdi: null }, { tekst: 'Slå op', vaerdi: true, klasse: 'p' }])) return null;
  for (const [t] of l) await N.tillad(t); if (husk.i.checked) for (const [t] of nye) await S.huskTjeneste(sag.id, t); return { luk: husk.i.checked ? [] : nye.map(x => x[0]) };
}
// Kører ét opslag. Svarer undefined, hvis brugeren siger nej.
export async function opslag(d, t, sendes, fn) { const j = await spoerg(d, t, sendes); if (!j) return undefined; try { return await fn(u => N.hent(t, u)); } finally { if (!j.husket) N.luk(t); } }
