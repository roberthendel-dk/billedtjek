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
  if (!await dialog(`Kontakt ${T.navn}?`, [h('dl', null, h('dt', null, 'Modtager'), h('dd', null, T.vaerter[0].replace('https://', '')), h('dt', null, 'Sendes'), h('dd', null, sendes || T.sender)), h('p', { class: 'dæmp', style: 'margin-top:12px' }, 'Tjenesten kan også se din IP-adresse. ' + (t === 'vision' ? 'Der sendes ingen noter eller navne fra undersøgelsen.' : 'Der sendes ingen filer, noter eller navne fra undersøgelsen.')), husk.el], [{ tekst: 'Annullér', vaerdi: null }, { tekst: t === 'kort' ? 'Vis kort' : 'Send opslag', vaerdi: true, klasse: 'p' }])) return null;
  await N.tillad(t); if (husk.i.checked) await S.huskTjeneste(sag.id, t); return { husket: husk.i.checked };
}
// Samme spørgsmål for flere tjenester på én gang. l: [[tjeneste, det, der sendes, kort navn]]. Hver kan slås fra. Svarer { ja, luk } med de godkendte og dem, der skal lukkes igen.
export async function spoergFlere(d, l, titel) {
  if (N.erFortrolig()) return null; if (N.kraeverGenindlaesning()) { await spoerg(d, l[0][0], l[0][1]); return null; }
  const sag = await S.hentSag(d.sag.id), fast = await S.indstilling('fastja') || [], nye = l.filter(([t]) => !sag.tjenester?.includes(t) && !fast.includes(t)), husk = flueben('Gør det uden at spørge fremover', false, 'Aldrig i fortrolige undersøgelser. Kan ændres i Indstillinger.'), til = new Map(nye.map(([t, , navn]) => [t, flueben(navn, true)]));
  if (nye.length && !await dialog(titel, [h('p', null, 'Appen kontakter:'), nye.map(([t, x]) => h('div', { class: 'modt' }, l.length > 1 && til.get(t).el, h('dl', null, h('dt', null, 'Modtager'), h('dd', null, `${N.TJENESTER[t].navn} (${N.TJENESTER[t].vaerter[0].replace('https://', '')})`), h('dt', null, 'Sendes'), h('dd', null, x)))), h('p', { class: 'dæmp' }, 'Modtagerne kan også se din IP-adresse. Der sendes ingen noter eller navne fra undersøgelsen.'), husk.el], [{ tekst: 'Annullér', vaerdi: null }, { tekst: 'Slå op', vaerdi: true, klasse: 'p' }])) return null;
  const ja = l.map(x => x[0]).filter(t => !til.has(t) || til.get(t).i.checked), nyeja = ja.filter(t => til.has(t)); for (const t of ja) await N.tillad(t); if (husk.i.checked) await S.indstilling('fastja', [...new Set([...fast, ...nyeja])]); return { ja, luk: ja.filter(t => !sag.tjenester?.includes(t)) };
}
// Kører ét opslag. Svarer undefined, hvis brugeren siger nej.
export async function opslag(d, t, sendes, fn) { const j = await spoerg(d, t, sendes); if (!j) return undefined; try { return await fn(u => N.hent(t, u)); } finally { if (!j.husket) N.luk(t); } }
