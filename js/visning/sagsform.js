import { h, knap, F, felt, valgliste, flueben, tidsfelt, vaelgFil } from './faelles.js';
import * as S from '../data/sager.js';
import { KILDETYPER, MODTAGET_VIA, MATERIALE, ARBEJDSSTATUS } from '../konstanter.js';
import { ENDELSER } from '../analyse/filformat.js';
import { tilfoejFiler } from '../analyse/filanalyse.js';
import { sikkerUrl } from '../kerne/netvaerk.js';
import { besked, dialog } from '../kerne/dom.js';

export function dropzone(modtag, tekst = 'Træk billeder og videoer hertil') {
  const z = h('div', { class: 'drop' }, h('b', null, tekst), h('span', null, 'JPG, PNG, WebP, HEIC, TIFF, AVIF, GIF, MP4, MOV, WebM og AVI'), knap('Vælg filer', async () => { const f = await vaelgFil(ENDELSER + ',image/*,video/*', true); if (f.length) modtag(f); }));
  z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('over'); }); z.addEventListener('dragleave', () => z.classList.remove('over'));
  z.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); z.classList.remove('over'); const f = [...e.dataTransfer.files]; if (f.length) modtag(f); else besked('Der fulgte ingen fil med. Gem billedet på computeren først, og træk filen herind.', { fejl: true }); }); return z;
}
export function sagsform(data, { gaaTil }) {
  const s = data?.sag, ny = !s, rolle = r => data?.personer.find(p => p.rolle === r)?.navn || ''; let beskidt = false, filer = [];
  const t = (v, a = {}) => h('input', { type: 'text', value: v || '', autocomplete: 'off', ...a }), o = (v, r = 3) => h('textarea', { rows: r, value: v || '' });
  const f = { titel: t(s?.titel), paastand: o(s?.paastand, 2), paastaaetSted: t(s?.paastaaetSted), fotograf: t(rolle('fotograf')), kilde: t(rolle('kilde')), kildetype: valgliste(KILDETYPER, s?.kildetype, 'Vælg'), modtagetVia: valgliste(MODTAGET_VIA, s?.modtagetVia, 'Vælg'), url: t(s?.url, { inputmode: 'url', placeholder: 'https://' }), beskrivelse: o(s?.beskrivelse), noter: o(s?.noter, 4), tags: t(s?.tags?.join(', ')), arbejdsstatus: valgliste(ARBEJDSSTATUS, s?.arbejdsstatus || 'igang') };
  const tid = tidsfelt('Påstået optagelsestidspunkt', s?.paastaaetTid, ''), mod = tidsfelt('Modtaget', s?.modtaget, 'Europe/Copenhagen');
  const fort = flueben('Fortroligt materiale', s?.fortrolig, 'Spærrer for alle eksterne tjenester og links. Miniaturer gemmes ikke, medmindre du vælger det nedenfor.');
  const mini = flueben('Gem miniaturer i browseren', s ? s.gemMiniaturer !== false : true), org = flueben('Gem også originalfiler i browseren', s?.gemOriginaler, 'Ellers skal du vælge filen igen, når siden har været lukket. Browserens lager er ikke krypteret.');
  const midl = flueben('Midlertidig undersøgelse', false, 'Findes kun, til du lukker eller genindlæser siden. Intet gemmes i browseren.');
  let roert = false; mini.i.addEventListener('change', () => { roert = true; }); fort.i.addEventListener('change', () => { if (!roert) mini.i.checked = !fort.i.checked; });
  const mat = valgliste(MATERIALE, 'ukendt'), liste = h('ul', { class: 'valgte' });
  const visFiler = () => liste.replaceChildren(...filer.map(x => h('li', null, h('span', null, x.name), h('span', { class: 'dæmp' }, F.stoerrelse(x.size)), knap('Fjern', () => { filer = filer.filter(y => y !== x); visFiler(); }, 't', { 'aria-label': 'Fjern ' + x.name }))));
  const urlfejl = h('small', { class: 'fejltekst', role: 'alert' }), form = h('form', { novalidate: true });
  const gem = knap(ny ? 'Opret undersøgelse' : 'Gem ændringer', null, 'p', { type: 'submit' });
  const sektion = (titel, ...b) => h('section', { class: 'k' }, h('h2', null, titel), h('div', { class: 'felter' }, b));
  const uf = felt('Oprindelig URL', f.url, { bred: true }); uf.append(urlfejl);
  const beskyt = h('section', { class: 'k' }, h('h2', null, 'Beskyttelse og lagring'), fort.el, mini.el, org.el, ny && midl.el);
  form.append(...[
    ny && h('section', { class: 'k' }, h('h2', null, 'Materiale'), dropzone(x => { filer.push(...x); beskidt = true; visFiler(); }), liste, felt('Materialet er', mat, { hjaelp: 'Gælder de valgte filer og kan ændres for hver fil senere.' })),
    ny && beskyt, sektion('Påstanden', felt('Hvad hævdes materialet at vise?', f.paastand, { bred: true }), tid.el, felt('Påstået optagelsessted', f.paastaaetSted), felt('Påstået fotograf', f.fotograf)),
    sektion('Kilden', felt('Afsender eller kilde', f.kilde), felt('Kildetype', f.kildetype), mod.el, felt('Modtaget via', f.modtagetVia), uf),
    sektion('Undersøgelsen', felt('Arbejdstitel', f.titel), felt('Status', f.arbejdsstatus), felt('Beskrivelse', f.beskrivelse, { bred: true }), felt('Egne noter', f.noter, { bred: true }), felt('Tags', f.tags, { hjaelp: 'Adskil med komma.', bred: true })),
    !ny && beskyt,
    h('div', { class: 'kn bund' }, gem, knap('Annullér', () => gaaTil(ny ? 'start' : 'overblik')))].filter(Boolean));
  form.addEventListener('input', () => { beskidt = true; });
  form.addEventListener('submit', async e => {
    e.preventDefault(); const a = tid.laes(), b = mod.laes(); if (a.fejl || b.fejl) return; urlfejl.textContent = '';
    if (f.url.value.trim() && !sikkerUrl(f.url.value.trim())) { urlfejl.textContent = 'Adressen skal begynde med http:// eller https://.'; f.url.focus(); return; }
    if (ny && !filer.length && !f.titel.value.trim() && !f.paastand.value.trim()) { besked('Vælg mindst én fil, eller skriv en titel eller en påstand.', { fejl: true }); return; }
    const v = k => f[k].value.trim(), felter = { titel: v('titel'), paastand: v('paastand'), paastaaetTid: a.vaerdi, paastaaetSted: v('paastaaetSted'), kildetype: v('kildetype'), modtaget: b.vaerdi, modtagetVia: v('modtagetVia'), url: v('url'), beskrivelse: v('beskrivelse'), noter: v('noter'), tags: [...new Set(v('tags').split(',').map(x => x.trim()).filter(Boolean))], arbejdsstatus: v('arbejdsstatus'), fortrolig: fort.i.checked, gemMiniaturer: mini.i.checked, gemOriginaler: org.i.checked };
    const personer = [{ rolle: 'kilde', navn: v('kilde') }, { rolle: 'fotograf', navn: v('fotograf') }]; gem.disabled = true;
    try {
      if (ny) { const x = await S.opret(felter, personer.filter(p => p.navn), { midlertidig: midl.i.checked }); beskidt = false; await gaaTil('overblik', x.id); await tilfoejFiler(x, filer, mat.value); }
      else {
        try { await S.ret(s, felter, personer); } catch (e) {
          if (!(e instanceof S.Konflikt)) throw e; const valg = await dialog('Undersøgelsen er ændret i en anden fane', h('p', null, 'Dine rettelser er ikke gemt endnu. Du kan gemme dem oven i den nyeste udgave eller gå tilbage uden at gemme.'), [{ tekst: 'Fortsæt redigering', vaerdi: null }, { tekst: 'Gem mine rettelser', vaerdi: 'gem', klasse: 'p' }]);
          if (!valg) return; await S.ret(await S.hentSag(s.id), felter, personer);
        } beskidt = false; await gaaTil('overblik');
      }
    } catch (e) { besked('Ændringerne er ikke gemt. ' + lagerfejl(e), { fejl: true }); } finally { gem.disabled = false; }
  });
  return { titel: ny ? 'Udfyld oplysningerne først' : 'Oplysninger om sagen', el: form, beskidt: () => beskidt };
}
export const lagerfejl = e => e?.name === 'QuotaExceededError' ? 'Browserens lager er fuldt. Eksportér og slet ældre undersøgelser, eller slå lagring af originalfiler fra.' : e?.message || String(e);
