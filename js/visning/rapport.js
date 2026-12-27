import { h, knap, F, flueben, eksportdialog } from './faelles.js';
import * as S from '../data/sager.js';
import { AFSNIT, MEDTAG, STYRET, standard, bygRapport, kontroller } from '../analyse/rapport.js';
import { lavPdf, aabnPdf } from '../analyse/pdf.js';
import { tekniskeOplysninger } from '../analyse/filanalyse.js';
import { forhold } from '../analyse/filformat.js';
import { besked, fyld, gemFil } from '../kerne/dom.js';
import { analyse, sammenholdFil } from './metadata.js';
import { forslagTil } from './vurdering.js';
import { lagerfejl } from './sagsform.js';
export const rapportkilder = (d, undersoeger, nu = Date.now()) => ({ forslag: forslagTil(d), sammenhold: f => sammenholdFil(d, f), meta: f => analyse(d, f, 'metadata')?.resultat, c2pa: f => analyse(d, f, 'c2pa')?.resultat, teknik: f => tekniskeOplysninger(f, { ...F, forhold }), undersoeger, nu });
export async function rapport(d0) {
  let d = d0, faerdig = null, tur = 0, lukket = false, url; const v = d.rapport ||= { art: 'intern', intern: standard('intern'), anonym: standard('anonym') }, undersoeger = await S.indstilling('undersoeger') || '';
  const venstre = h('section', { class: 'k' }), hoejre = h('div', { class: 'rapv' }), valg = () => v[v.art], fejl = e => besked(lagerfejl(e), { fejl: true });
  const forkast = () => { tur++; if (!faerdig) return; faerdig.vis.luk(); faerdig = null; if (url) URL.revokeObjectURL(url); url = null; };
  const tom = t => fyld(hoejre, h('section', { class: 'k tom' }, h('p', null, t)));
  let ur; const aendret = () => { forkast(); tegnKnapper(); tom('Laver rapporten.'); clearTimeout(ur); ur = setTimeout(lav, 500); };
  const handling = h('div'), laest = flueben('Jeg har læst rapporten igennem', false); laest.i.onchange = () => tegnKnapper();
  function tegnValg() {
    const o = valg(), anonym = v.art === 'anonym', boks = (set, k, t, hj) => { const c = flueben(t, set.has(k), hj); c.i.onchange = () => { c.i.checked ? set.add(k) : set.delete(k); aendret(); }; return c.el; };
    fyld(venstre, h('h2', null, 'Type'), h('div', { class: 'seg', role: 'group', 'aria-label': 'Rapporttype' }, [['intern', 'Intern'], ['anonym', 'Anonymiseret']].map(([k, n]) => knap(n, () => { if (v.art === k) return; v.art = k; aendret(); tegnValg(); venstre.querySelector('[aria-pressed=true]').focus(); }, null, { 'aria-pressed': String(v.art === k) }))),
      h('p', { class: 'dæmp' }, anonym ? 'Kendte oplysninger om kilden og materialet er udeladt. Du kan tilføje det, du har brug for.' : 'Til redaktionens eget brug. Kildens navn, noter og filnavne er med.'),
      h('details', { open: !!v.aabenafsnit, ontoggle: e => { v.aabenafsnit = e.target.open; } }, h('summary', null, 'Vælg afsnit'), h('fieldset', { class: 'felt' }, h('legend', { class: 'kunlyd' }, 'Afsnit'), Object.entries(AFSNIT).filter(([k]) => !anonym || !STYRET[k]).map(([k, t]) => boks(o.afsnit, k, t)))), anonym && h('fieldset', { class: 'felt rapm' }, h('legend', null, 'Medtag alligevel'), Object.entries(MEDTAG).map(([k, [t, hj]]) => boks(o.med, k, t, hj))), handling); tegnKnapper();
  }
  function tegnKnapper() {
    const klar = !!faerdig, anonym = v.art === 'anonym', maa = klar && (!anonym || laest.i.checked);
    fyld(handling, klar && [anonym && kontrolvisning(), anonym && laest.el, h('div', { class: 'kn' }, knap('Hent PDF', () => aflever('hentet'), 'p', { disabled: !maa }), knap('Åbn til udskrift', () => aflever('udskrift'), null, { disabled: !maa })), h('p', { class: 'dæmp', style: 'margin:8px 0 0' }, 'Udskrift sker fra den nye fane og bruger samme PDF.')], h('div', { class: 'kn' }, knap('Eksportér hele undersøgelsen', () => eksportdialog(d.sag), 't')));
  }
  function kontrolvisning() {
    const l = faerdig.fund; return h('div', { class: 'adv rapk' }, h('b', null, l.length ? `Kontrollen fandt ${F.antal(l.length, 'kendt oplysning', 'kendte oplysninger')}` : 'Kontrollen fandt ingen kendte navne eller data'), l.length > 0 && h('ul', null, l.map(x => h('li', null, `${x.art}: ${x.vaerdi}`))), h('p', null, 'Kontrollen søger efter navne, filnavne, steder, numre og adresser fra undersøgelsen. Den kan ikke se, hvad billederne viser, og kender ikke omskrivninger. Læs altid rapporten igennem.')); }
  const hentBillede = async x => { if (x.art === 'soegefund') return S.hentBinaer(d.sag.id, 'skd:' + x.id); if (x.art === 'udsnit') return S.hentBinaer(d.sag.id, 'uds:' + x.id); return S.hentBinaer(d.sag.id, 'min:' + x.id); };
  async function lav() {
    forkast(); laest.i.checked = false; const t = ++tur, m = rapportkilder(d, undersoeger); tegnKnapper(); tom('Laver rapporten.');
    try {
      const r = await lavPdf(bygRapport(d, { ...valg(), art: v.art }, m), { billede: hentBillede, anonym: v.art === 'anonym', sagsnummer: d.sag.sagsnummer }); if (t !== tur || lukket) return; const vis = await aabnPdf(r.blob); if (t !== tur || lukket) { vis.luk(); return; }
      faerdig = { ...r, vis, fund: kontroller(vis.soegetekst, d, m) }; url = URL.createObjectURL(r.blob); tegnKnapper(); const b = Math.min(820, Math.max(280, hoejre.clientWidth || 700)), ark = h('div', { class: 'rapark' });
      fyld(hoejre, r.mangler > 0 && h('p', { class: 'adv' }, `${F.antal(r.mangler, 'tegn', 'tegn')} kan ikke vises i PDF'en og er erstattet af •. Det gælder for eksempel arabisk, kinesisk og emojis.`), r.udenBillede > 0 && h('p', { class: 'adv' }, `${F.antal(r.udenBillede, 'billede', 'billeder')} er ikke gemt i undersøgelsen og mangler i rapporten.`), h('p', { class: 'dæmp', role: 'status' }, `Rapporten er ${F.antal(vis.antal, 'side', 'sider')}, ${F.stoerrelse(r.blob.size)}. Du ser den færdige PDF.`), ark, h('details', { class: 'k' }, h('summary', null, 'Rapportens tekst'), h('pre', null, vis.sider.join('\n\n'))));
      for (let i = 1; i <= vis.antal; i++) { const k = await vis.tegn(i, b); if (t !== tur || lukket) return; k.setAttribute('role', 'img'); k.setAttribute('aria-label', `Side ${i} af ${vis.antal}`); ark.append(k); } ark.dataset.klar = '1';
    } catch (e) { if (t !== tur || lukket) return; forkast(); tegnKnapper(); console.error(e); fyld(hoejre, h('section', { class: 'k tom' }, h('p', null, 'Rapporten kunne ikke laves: ' + e.message), knap('Prøv igen', lav))); }
  }
  async function aflever(maade) {
    const anonym = v.art === 'anonym', navn = `verifikationsrapport${anonym ? '-anonymiseret' : ''}-${d.sag.sagsnummer || 'midlertidig'}.pdf`; if (maade === 'hentet') gemFil(faerdig.blob, navn); else if (!window.open(url, '_blank')) { besked('Browseren blokerede fanen. Hent PDF\'en, og udskriv den derfra.', { fejl: true }); return; }
    const o = valg(); try { await S.journalfoer(d.sag, ['rapport-lavet', { anonym, medtaget: anonym ? [...o.med] : [], udskrift: maade !== 'hentet' }]); S.meld('data', d.sag.id); } catch (e) { fejl(e); }
  }
  tegnValg(); tom('Laver rapporten.'); ur = setTimeout(lav, 0);
  return { titel: 'Rapport', el: h('div', { class: 'rap' }, venstre, hoejre), opdater(ny) { if (ny.sag.id !== d.sag.id) return false; d = ny; d.rapport = v; return true; }, luk() { lukket = true; clearTimeout(ur); forkast(); } };
}
