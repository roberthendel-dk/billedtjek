import { h, knap, F, miniature, valgliste, eksportdialog, vaelgFil } from './faelles.js';
import * as S from '../data/sager.js';
import { MATERIALE, KATEGORIER, ARBEJDSSTATUS } from '../konstanter.js';
import { igang, afbryd, genstart, genvaelg, tilfoejFiler, tekniskeOplysninger } from '../analyse/filanalyse.js';
import { forhold } from '../analyse/filformat.js';
import { tidskode } from '../analyse/video.js';
import { posttekst } from '../data/journaltekst.js';
import { erFortrolig, sikkerUrl } from '../kerne/netvaerk.js';
import { bekraeft, besked } from '../kerne/dom.js';
import { sammenholdFil, analyse, paastaaetSted } from './metadata.js';
import { DIMENSIONER, KONKLUSIONER, aktuel, konklusion, aabneForslag } from '../analyse/vurdering.js';
import { status, forslagTil } from './vurdering.js';
import { foerPaastaaet } from './billedsoegning.js';
import { dropzone, lagerfejl } from './sagsform.js';

function mangler(d, gaa) {
  const { sag, filer, personer, journal } = d, r = [], f = (t, b, k, fn) => r.push({ t, b, k, fn }), ret = () => gaa('ret');
  if (!filer.length) f('Tilføj materialet', 'Der er endnu ingen filer i undersøgelsen.');
  const nyeForslag = aabneForslag(forslagTil(d), d.vurderinger); if (nyeForslag.length) f('Tag stilling til forslag', F.antal(nyeForslag.length, 'forslag til vurderingen venter', 'forslag til vurderingen venter') + ' på dit svar.', 'Samlet vurdering', () => gaa('vurdering'));
  const vis = x => () => { d.valgtFil = x.id; gaa('metadata'); }, afv = filer.map(x => [x, sammenholdFil(d, x).filter(y => y.udfald === 'afviger').map(y => y.titel.toLowerCase())]).filter(x => x[1].length); for (const [x, l] of afv.slice(0, 3)) f('Afklar uoverensstemmelse', `${x.navn}: ${l.join(', ')}.`, 'Se metadata', vis(x)); if (afv.length > 3) f('Flere uoverensstemmelser', F.antal(afv.length - 3, 'fil mere har', 'filer mere har') + ' afvigelser.', 'Se metadata', vis(afv[3][0]));
  for (const x of filer) if (x.c2pamaerke && !analyse(d, x, 'c2pa')) f('Undersøg den digitale signatur', `${x.navn} har Content Credentials, som ikke er kontrolleret.`, 'Undersøg', vis(x));
  const gammelt = foerPaastaaet(d); if (gammelt) f('Afklar et ældre fund', `Et fund er publiceret ${F.visDato(gammelt.publiceret)}, før det påståede tidspunkt.`, 'Se fund', () => gaa('billedsoegning')); if (filer.some(x => x.type === 'image') && !d.soegefund.length && !journal.some(p => p.skabelon === 'ekstern-soegning' && p.data.art !== 'tekst') && !erFortrolig()) f('Søg efter ældre udgaver', 'Billedet er endnu ikke søgt på nettet.', 'Søg', () => gaa('billedsoegning'));
  for (const x of filer) if (x.type === 'video' && x.status === 'faerdig' && !journal.some(p => p.skabelon === 'analyse-brugt' && p.data.fil === x.id && ['sceneskift', 'kontaktark'].includes(p.data.metode))) f('Gennemgå videoen', `${x.navn} er ikke undersøgt for klip og gentagelser.`, 'Videoanalyse', () => { d.valgtFil = x.id; gaa('videoanalyse'); });
  const utjekket = filer.filter(x => x.type === 'image' && x.status === 'faerdig' && !d.tjekliste.some(t => t.fil === x.id)); if (utjekket.length) f('Gennemgå den visuelle tjekliste', utjekket.length === 1 ? `${utjekket[0].navn} er ikke gennemgået.` : F.antal(utjekket.length, 'billede', 'billeder') + ' er ikke gennemgået.', 'Tjekliste', () => { d.valgtFil = utjekket[0].id; d.ai.fane = 'tjekliste'; gaa('aidetektion'); });
  if (!sag.paastand) f('Beskriv påstanden', 'Uden den er der intet at kontrollere materialet imod.', 'Udfyld', ret);
  if (!personer.some(p => p.rolle === 'kilde')) f('Notér, hvor materialet kommer fra', 'Kilden er ikke registreret.', 'Udfyld', ret);
  if (filer.length && !filer.some(x => x.materiale === 'original') && filer.some(x => !x.afledt)) f('Bed kilden om originalfilen', 'Ingen af filerne er registreret som original. Kopier mister ofte metadata.');
  if ((sag.paastaaetTid?.praecision || 'ukendt') === 'ukendt') f('Find ud af, hvornår det skulle være optaget', 'Tidspunktet er ukendt.', 'Udfyld', ret);
  if (!sag.paastaaetSted) f('Find ud af, hvor det skulle være optaget', 'Stedet er ukendt.', 'Udfyld', ret); else if (!paastaaetSted(d)) f('Sæt det påståede sted på kortet', 'Så kan det måles op mod GPS, sol og vejr.', 'Geolokation', () => gaa('geolokation'));
  if (journal.some(p => p.kategori === 'uafklaret')) f('Følg op på uafklarede spørgsmål', F.antal(journal.filter(p => p.kategori === 'uafklaret').length, 'spørgsmål er noteret', 'spørgsmål er noteret') + ' i journalen.', 'Journal', () => gaa('journal'));
  if (filer.length && !konklusion(d.vurderinger)?.konklusioner.length) { const u = Object.keys(DIMENSIONER).filter(x => !aktuel(d.vurderinger, x)).length; f(u ? 'Vurdér materialet' : 'Vælg en konklusion', u ? `${u} af 4 sider af sagen er ikke vurderet.` : 'De fire vurderinger er på plads.', 'Samlet vurdering', () => gaa('vurdering')); }
  return r;
}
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
    if (d.analyser.some(a => a.fil === f.id)) kn.append(knap('Se metadata', () => { d.valgtFil = f.id; gaa('metadata'); }));
    if (f.type === 'image' && f.status === 'faerdig' && !f.teknik?.beskadiget) kn.append(knap('Analysér billedet', () => { d.valgtFil = f.id; gaa('billedanalyse'); }), knap('AI-detektion', () => { d.valgtFil = f.id; gaa('aidetektion'); }), knap('Søg efter billedet', () => { d.soeg = { fil: f.id }; gaa('billedsoegning'); }));
    if (f.type === 'video' && f.status === 'faerdig') kn.append(knap('Analysér videoen', () => { d.valgtFil = f.id; gaa('videoanalyse'); }));
    kn.append(knap('Fjern', async () => { if (await bekraeft('Fjern filen?', `${f.navn} fjernes fra undersøgelsen. Filen på din computer røres ikke. Journalen noterer, at en fil er fjernet.`, 'Fjern', true)) gennemfoer(S.fjernFil(sag, f).then(() => S.meld('data', sag.id))); }, 't'));
  }
  el.append(miniature(f, 'Miniature af ' + f.navn), h('div', { class: 'filind' }, h('div', { class: 'filh' }, h('div', null, h('h3', null, f.navn), h('p', { class: 'dæmp' }, linje)), mat), noter, teknik, kn)); return el;
}
export function overblik(d, { gaaTil }) {
  const { sag, filer, personer, journal } = d, navn = r => personer.find(p => p.rolle === r)?.navn, m = mangler(d, gaaTil), fund = journal.filter(p => p.kategori && p.kategori !== 'note').sort((a, b) => b.tid - a.tid), url = sag.url && sikkerUrl(sag.url), konk = konklusion(d.vurderinger);
  const rk = (a, b) => b && [h('dt', null, a), h('dd', null, b)], midl = S.erMidlertidig(sag.id);
  const el = h('div', null,
    midl && h('div', { class: 'adv linje' }, h('span', null, h('b', null, 'Midlertidig undersøgelse. '), 'Den forsvinder, når du lukker eller genindlæser siden.'), knap('Gem permanent', async () => { try { const s = await S.gemPermanent(sag); besked(`Gemt som ${s.sagsnummer}.`); gaaTil('overblik', s.id); } catch (e) { besked(lagerfejl(e), { fejl: true }); } })),
    h('div', { class: 'g2' },
      h('section', { class: 'k paa' + (filer.length ? '' : ' uden') }, filer.length > 0 && miniature(filer[0], ''), h('div', null, h('h2', null, 'Hvad hævdes der?'), h('p', { class: 'stor' + (sag.paastand ? '' : ' dæmp') }, sag.paastand || 'Påstanden er ikke beskrevet endnu.'),
        h('dl', null, rk('Påstået tid', F.visTid(sag.paastaaetTid)), rk('Påstået sted', sag.paastaaetSted || 'Ukendt'), rk('Påstået fotograf', navn('fotograf')), rk('Kilde', [navn('kilde'), sag.kildetype].filter(Boolean).join(', ') || 'Ukendt'), rk('Modtaget', [sag.modtaget?.praecision && sag.modtaget.praecision !== 'ukendt' && F.visTid(sag.modtaget), sag.modtagetVia].filter(Boolean).join(', ')), rk('Oprindelig URL', url && (erFortrolig() ? h('span', null, url, h('small', null, 'Linket er slået fra i fortrolig tilstand.')) : h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, url))), rk('Beskrivelse', sag.beskrivelse), rk('Egne noter', sag.noter), rk('Tags', sag.tags?.join(', ')), rk('Status', ARBEJDSSTATUS[sag.arbejdsstatus])), h('div', { class: 'kn' }, knap('Ret oplysninger', () => gaaTil('ret')), knap('Rapport', () => gaaTil('rapport')), knap('Eksportér', () => eksportdialog(sag)), knap('Slet', async () => { if (!await bekraeft('Slet hele undersøgelsen?', `${sag.sagsnummer || 'Den midlertidige undersøgelse'} slettes med filoplysninger, noter og journal. Det kan ikke fortrydes. Eksportér først, hvis du vil have en kopi.`, 'Slet undersøgelsen', true)) return; try { await S.sletSag(sag.id); besked('Undersøgelsen er slettet.'); gaaTil('mine', null); } catch (e) { besked(lagerfejl(e), { fejl: true }); } }, 't')))),
      h('section', { class: 'k' }, h('h2', null, 'Hvad mangler at blive undersøgt?'), m.length ? h('ul', { class: 'lav' }, m.map(x => h('li', null, h('div', null, h('b', null, x.t), x.b), x.k && knap(x.k, x.fn)))) : h('p', { class: 'dæmp' }, 'Grundoplysningerne er på plads. Notér dine næste skridt som uafklarede spørgsmål i journalen.'))),
    h('section', { class: 'k' }, h('div', { class: 'hr' }, h('h2', null, 'Hvad er vurderingen?'), knap('Samlet vurdering', () => gaaTil('vurdering'))), h('div', { class: 'vlin' }, Object.entries(DIMENSIONER).map(([k, [t]]) => h('div', null, h('small', null, t), status(aktuel(d.vurderinger, k)?.status)))), konk?.konklusioner.length > 0 && h('p', { style: 'margin:14px 0 0' }, h('b', null, 'Konklusion: '), konk.konklusioner.map(k => KONKLUSIONER[k]).join('; '))),
    h('section', { class: 'k' }, h('h2', null, 'Materiale'), filer.map(f => filkort(d, f, gaaTil)), dropzone(x => tilfoejFiler(sag, x).catch(e => besked(lagerfejl(e), { fejl: true })), filer.length ? 'Træk flere filer hertil' : undefined)),
    h('section', { class: 'k' }, h('div', { class: 'hr' }, h('h2', null, 'Hvad ved vi, og hvorfra?'), knap('Skriv i journalen', () => gaaTil('journal'))), fund.length ? h('div', { class: 'rul' }, h('table', null, h('thead', null, h('tr', null, ['Fund', 'Type', 'Kilde', 'Tidspunkt'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', null, fund.map(p => h('tr', null, h('td', { class: 'fri' }, posttekst(p, filer)), h('td', null, KATEGORIER[p.kategori]), h('td', null, p.auto ? 'Automatisk filanalyse' : p.maskinel ? `Maskinel vurdering, ${p.maskinel.model}` : 'Egen registrering'), h('td', null, F.tidspunkt(p.tid))))))) : h('p', { class: 'dæmp' }, 'Der er ingen fund endnu. Automatiske observationer og dine egne fund fra journalen vises her.')));
  return { titel: 'Overblik', el };
}
