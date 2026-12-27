import { h, knap, F, miniature, valgliste, felt, eksportdialog, vaelgFil } from './faelles.js';
import * as S from '../data/sager.js';
import { MATERIALE, KATEGORIER, ARBEJDSSTATUS } from '../konstanter.js';
import { igang, afbryd, genstart, genvaelg, tilfoejFiler, tekniskeOplysninger } from '../analyse/filanalyse.js';
import { forhold } from '../analyse/filformat.js';
import { tidskode } from '../analyse/video.js';
import { posttekst } from '../data/journaltekst.js';
import { erFortrolig, sikkerUrl } from '../kerne/netvaerk.js';
import { bekraeft, besked } from '../kerne/dom.js';
import { udkast, overskrift } from '../analyse/konklusionshjaelp.js';
import { SPOERGSMAAL, STAND, svar } from './spoergsmaal.js';
import { DIMENSIONER, KONKLUSIONER, aktuel, konklusion, aabneForslag } from '../analyse/vurdering.js';
import { status, forslagTil, samlSag } from './vurdering.js';
import { dropzone, lagerfejl } from './sagsform.js';

function filkort(d, f, gaa) {
  const { sag } = d, k = igang.get(f.id), har = S.originaler.has(f.id) || S.gemmerOriginal(sag, f), el = h('article', { class: 'fil' }), t = f.teknik || {}, gennemfoer = p => p.catch(e => besked(lagerfejl(e), { fejl: true }));
  const mat = valgliste(MATERIALE, f.materiale); mat.setAttribute('aria-label', 'Materialet ' + f.navn + ' er');
  mat.onchange = () => gennemfoer(S.skrivFil(sag, { ...f, materiale: mat.value }, { poster: [['materiale', { fil: f.id, til: MATERIALE[mat.value].toLowerCase() }]] }).then(() => S.meld('data', sag.id)));
  const linje = [f.format, t.bredde && `${F.tal(t.bredde)} × ${F.tal(t.hoejde)}`, t.varighed && F.varighed(t.varighed), F.stoerrelse(f.stoerrelse)].filter(Boolean).join(' · ');
  const noter = [], n = (tekst, adv) => noter.push(h('p', { class: adv ? 'adv' : 'dæmp' }, tekst));
  if (f.afledt) n(`Billede fra ${d.filer.find(x => x.id === f.afledt.fil)?.navn || 'en fjernet video'} ved ${tidskode(f.afledt.tid)}${f.afledt.omkodet ? ', hentet fra en omkodet kopi' : ''}.`);
  if (k) noter.push(h('p', { class: 'dæmp', 'data-fremdrift': f.id }, k.trin));
  else if (f.status === 'fejl') n('Analysen mislykkedes: ' + f.fejl, true); else if (f.status !== 'faerdig') n(har ? 'Analysen blev ikke færdig.' : 'Analysen blev afbrudt, da siden blev lukket. Vælg filen igen for at køre den.', true);
  if (f.status === 'faerdig') {
    if (f.forklaring) n(f.forklaring, true);
    if (f.endelser && !f.endelser.includes(f.endelse)) n(`Endelsen er ${f.endelse ? '.' + f.endelse : 'udeladt'}, men indholdet er ${f.format}. Det kan skyldes, at filen er omdøbt eller gemt af et program, der ikke retter endelsen.`, true);
    if (t.afkortet) n('Filens slutning mangler. Den er formentlig ikke hentet eller overført helt.', true); else if (t.beskadiget) n('Filens struktur kan ikke læses fuldt ud. Den kan være beskadiget.', true); if (t.forStor) n('Billedet er over 256 MB, så kun format og fingeraftryk er undersøgt.', true);
    if (t.ekstra > 1024) n('Der ligger data efter billedets slutning. Det er almindeligt for "levende" fotos og billeder med dybdekort, men kan også være noget, der er føjet til.');
    if (f.visning?.grund && !f.forklaring) n(f.visning.grund); if (!har && !k) n('Originalfilen er ikke gemt. Vælg den igen for at fortsætte analysen.');
    if (d.dubletter?.[f.id]?.length) noter.push(h('p', { class: 'adv' }, 'Samme fil findes i: ', d.dubletter[f.id].map((s, i) => [i ? ', ' : '', knap(`${s.sagsnummer || 'Midlertidig'} ${s.titel || ''}`.trim(), () => gaa('overblik', s.id), 'link')])));
  }
  const teknik = f.status === 'faerdig' && h('details', null, h('summary', null, 'Tekniske oplysninger'), h('table', { class: 'tek' }, h('tbody', null, tekniskeOplysninger(f, { ...F, forhold }).map(([a, b]) => h('tr', null, h('th', { scope: 'row' }, a), h('td', { class: a === 'SHA-256' ? 'mono' : null }, b))))), knap('Kopiér oplysninger', async () => { try { await navigator.clipboard.writeText(tekniskeOplysninger(f, { ...F, forhold }).map(r => r.join(': ')).join('\n')); besked('Oplysningerne er kopieret.'); } catch { besked('Browseren gav ikke adgang til udklipsholderen.', { fejl: true }); } }));
  if (teknik) { teknik.open = d.aabne.has(f.id); teknik.ontoggle = () => teknik.open ? d.aabne.add(f.id) : d.aabne.delete(f.id); }
  const kn = h('div', { class: 'kn' });
  if (k) kn.append(knap('Afbryd', () => afbryd(f.id))); else {
    if (f.status !== 'faerdig' && S.originaler.has(f.id)) kn.append(knap('Kør analysen igen', () => genstart(sag, f)));
    if (!har) kn.append(knap('Vælg filen igen', async () => { const [x] = await vaelgFil('image/*,video/*,.' + f.endelse); if (x) gennemfoer(genvaelg(sag, f, x)); }));
    kn.append(knap('Fjern', async () => { if (await bekraeft('Fjern filen?', `${f.navn} fjernes fra undersøgelsen. Filen på din computer røres ikke. Journalen noterer, at en fil er fjernet.`, 'Fjern', true)) gennemfoer(S.fjernFil(sag, f).then(() => S.meld('data', sag.id))); }, 't'));
  }
  el.append(miniature(f, 'Miniature af ' + f.navn), h('div', { class: 'filind' }, h('div', { class: 'filh' }, h('div', null, h('h3', null, f.navn), h('p', { class: 'dæmp' }, linje)), mat), noter, teknik, kn)); return el;
}
// Kort formular på selve overblikket. Den vises, til der står noget, og resten kan udfyldes senere.
function kildeform(d, flere) {
  const { sag } = d, vis = h('textarea', { rows: 2, value: sag.paastand || '' }), dato = h('input', { type: 'text', placeholder: 'dd.mm.åååå', autocomplete: 'off' }), kl = h('input', { type: 'text', placeholder: 'tt.mm', autocomplete: 'off', 'aria-label': 'Klokkeslæt' }), sted = h('input', { type: 'text', value: sag.paastaaetSted || '', autocomplete: 'off' }), hvem = h('input', { type: 'text', value: d.personer.find(p => p.rolle === 'kilde')?.navn || '', autocomplete: 'off' }), fejl = h('small', { class: 'fejltekst', role: 'alert' }), start = [vis, dato, kl, sted, hvem].map(x => x.value).join('|');
  const df = felt('Hvornår er det taget?', dato, { hjaelp: 'Måned eller år er også nok.' }); dato.replaceWith(h('span', { class: 'tidr to' })); df.querySelector('.to').append(dato, kl);
  const el = h('form', { class: 'kildef', novalidate: true }, h('h2', null, 'Hvad siger kilden?'), h('p', { class: 'dæmp' }, 'Skriv det, du ved. Så kan appen sammenligne det med filen.'), h('div', { class: 'felter' }, felt('Hvad skal det vise?', vis, { bred: true }), df, felt('Hvor er det taget?', sted), felt('Hvem har du det fra?', hvem, { bred: true })), fejl, h('div', { class: 'kn' }, knap('Gem', null, 'p', { type: 'submit' }), flere));
  el.addEventListener('submit', async e => { e.preventDefault(); fejl.textContent = ''; const dag = F.laesDato(dato.value), tid = F.laesKlokken(kl.value), nej = (t, x) => { fejl.textContent = t; x.focus(); }; if (dag === undefined) return nej('Skriv datoen som 21.12.2026. Kender du kun måned eller år, så skriv 12.2026 eller 2026.', dato); if (tid === undefined) return nej('Skriv klokkeslættet som 14.30.', kl); if (tid && !dag) return nej('Skriv også datoen.', dato); if (![vis, dato, sted, hvem].some(x => x.value.trim())) return nej('Skriv mindst én oplysning.', vis);
    try { await S.ret(await S.hentSag(sag.id), { paastand: vis.value.trim(), paastaaetSted: sted.value.trim(), paastaaetTid: dag ? { praecision: dag.length === 10 && tid ? 'praecis' : 'omtrentlig', fra: { dato: dag, tid: tid || '' }, zone: null } : { praecision: 'ukendt' } }, [{ rolle: 'kilde', navn: hvem.value.trim() }]); start_ = null; S.meld('data', sag.id); } catch (x) { fejl.textContent = 'Oplysningerne er ikke gemt. ' + lagerfejl(x); } });
  let start_ = start; return { el, beskidt: () => start_ !== null && [vis, dato, kl, sted, hvem].map(x => x.value).join('|') !== start_ };
}
export function overblik(d, { gaaTil }) {
  const u = udkast(samlSag(d));
  const { sag, filer, personer, journal } = d, navn = r => personer.find(p => p.rolle === r)?.navn, fund = journal.filter(p => p.kategori && p.kategori !== 'note').sort((a, b) => b.tid - a.tid), url = sag.url && sikkerUrl(sag.url), konk = konklusion(d.vurderinger), sv = svar(d), foerste = SPOERGSMAAL.find(([k]) => sv[k].stand === 'mangler' && !(k === 'foer' && erFortrolig()))?.[0], nye = aabneForslag(forslagTil(d), d.vurderinger).length, vurderet = Object.keys(DIMENSIONER).filter(k => aktuel(d.vurderinger, k)).length, uafklaret = journal.filter(p => p.kategori === 'uafklaret').length;
  const rk = (a, b) => b && [h('dt', null, a), h('dd', null, b)], midl = S.erMidlertidig(sag.id), tomt = !sag.paastand && !sag.paastaaetSted && !sag.beskrivelse && (sag.paastaaetTid?.praecision || 'ukendt') === 'ukendt' && !navn('kilde'), form = tomt ? kildeform(d, knap('Flere oplysninger', () => gaaTil('ret'), 't')) : null, stort = filer.find(f => f.id === d.valgtFil) || filer[0];
  const oplysninger = h('div', null, h('h2', null, 'Hvad siger kilden?'), h('p', { class: 'stor' + (sag.paastand ? '' : ' dæmp') }, sag.paastand || 'Det er ikke beskrevet, hvad materialet skal vise.'),
    h('dl', null, rk('Hvornår', F.visTid(sag.paastaaetTid)), rk('Hvor', sag.paastaaetSted || 'Ukendt'), rk('Fotograf', navn('fotograf')), rk('Kilde', [navn('kilde'), sag.kildetype].filter(Boolean).join(', ') || 'Ukendt'), rk('Modtaget', [sag.modtaget?.praecision && sag.modtaget.praecision !== 'ukendt' && F.visTid(sag.modtaget), sag.modtagetVia].filter(Boolean).join(', ')), rk('Oprindelig URL', url && (erFortrolig() ? h('span', null, url, h('small', null, 'Linket er slået fra i fortrolig tilstand.')) : h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, url))), rk('Beskrivelse', sag.beskrivelse), rk('Egne noter', sag.noter), rk('Tags', sag.tags?.join(', ')), sag.arbejdsstatus !== 'igang' && rk('Status', ARBEJDSSTATUS[sag.arbejdsstatus])));
  const slet = async () => { if (!await bekraeft('Slet hele undersøgelsen?', `${sag.sagsnummer || 'Den midlertidige undersøgelse'} slettes med filoplysninger, noter og journal. Det kan ikke fortrydes. Eksportér først, hvis du vil have en kopi.`, 'Slet undersøgelsen', true)) return; try { await S.sletSag(sag.id); besked('Undersøgelsen er slettet.'); gaaTil('mine', null); } catch (e) { besked(lagerfejl(e), { fejl: true }); } };
  const el = h('div', null,
    midl && h('div', { class: 'adv linje' }, h('span', null, h('b', null, 'Undersøgelsen gemmes ikke. '), 'Den forsvinder, når du lukker eller genindlæser siden.'), knap('Gem permanent', async () => { try { const s = await S.gemPermanent(sag); besked(`Gemt som ${s.sagsnummer}.`); gaaTil('overblik', s.id); } catch (e) { besked(lagerfejl(e), { fejl: true }); } })),
    h('section', { class: 'k paa' + (filer.length ? '' : ' uden') }, filer.length > 0 && miniature(stort, 'Miniature af ' + stort.navn), h('div', null, form ? form.el : [oplysninger, h('div', { class: 'kn' }, knap('Ret oplysninger', () => gaaTil('ret')))])),
    h('section', { class: 'k' }, h('h2', null, 'Undersøg'), h('ol', { class: 'spm' }, SPOERGSMAAL.map(([k, , t, r]) => h('li', null, h('i', { class: 'stand ' + sv[k].stand }), h('div', null, h('h3', null, t), h('p', null, sv[k].tekst)), h('span', { class: 'spms' }, STAND[sv[k].stand]), knap(sv[k].stand === 'mangler' ? 'Undersøg' : 'Åbn', () => { if (sv[k].fil) d.valgtFil = sv[k].fil; gaaTil(r(d)); }, k === foerste ? 'p' : null, { 'aria-label': `${sv[k].stand === 'mangler' ? 'Undersøg' : 'Åbn'}: ${t}` }))))),
    h('section', { class: 'k' }, h('div', { class: 'hr' }, h('h2', null, 'Din vurdering'), h('div', { class: 'kn' }, knap('Lav rapport', () => gaaTil('rapport')), knap(nye ? 'Tag stilling' : vurderet ? 'Åbn vurderingen' : 'Vurdér', () => gaaTil('vurdering'), foerste ? null : 'p'))), konk?.konklusioner.length > 0 && h('p', { class: 'stor' }, h('span', { class: 'kunlyd' }, 'Konklusion: '), konk.konklusioner.map(k => KONKLUSIONER[k]).join('; ')), !konk?.konklusioner.length && filer.length > 0 && u.klar && h('p', null, 'Fundene peger på: ', h('b', null, overskrift(u)), '. Det er et udkast, som du skal tage stilling til.'), nye > 0 && h('p', null, F.antal(nye, 'forslag venter', 'forslag venter') + ' på dit svar.'), uafklaret > 0 && h('p', null, F.antal(uafklaret, 'uafklaret spørgsmål er', 'uafklarede spørgsmål er') + ' noteret i journalen.'), vurderet ? h('div', { class: 'vlin' }, Object.entries(DIMENSIONER).map(([k, [t]]) => h('div', null, h('small', null, t), status(aktuel(d.vurderinger, k)?.status)))) : !konk?.konklusioner.length && !nye && h('p', { class: 'dæmp' }, 'Under Vurdering kan du se, hvad fundene peger på, og hvad der mangler. Appen afgør aldrig, om materialet er ægte.')),
    fund.length > 0 && h('section', { class: 'k' }, h('div', { class: 'hr' }, h('h2', null, 'Det er noteret'), knap('Åbn journalen', () => gaaTil('journal'), 't')), h('ul', { class: 'fundl' }, fund.slice(0, 6).map(p => h('li', null, h('span', { class: 'fri' }, posttekst(p, filer)), h('small', null, [KATEGORIER[p.kategori], p.auto ? 'fra filanalysen' : p.maskinel ? `maskinel vurdering, ${p.maskinel.model}` : 'noteret af dig', F.tidspunkt(p.tid)].join(' · '))))), fund.length > 6 && h('p', { class: 'dæmp' }, `${fund.length - 6} mere i journalen.`)),
    h('section', { class: 'k' }, h('h2', null, filer.length > 1 ? `Filer (${filer.length})` : 'Filen'), filer.map(f => filkort(d, f, gaaTil)), dropzone(x => tilfoejFiler(sag, x).catch(e => besked(lagerfejl(e), { fejl: true })), filer.length ? 'Tilføj flere filer' : undefined)),
    h('div', { class: 'kn bundl' }, knap('Eksportér', () => eksportdialog(sag), 't'), knap('Slet', slet, 't')));
  return { titel: sag.titel || (filer.length === 1 ? filer[0].navn : 'Overblik'), el, beskidt: () => !!form?.beskidt() };
}
