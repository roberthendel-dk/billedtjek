import { h, knap, F, felt, valgliste } from './faelles.js';
import * as S from '../data/sager.js';
import { KATEGORIER } from '../konstanter.js';
import { posttekst } from '../data/journaltekst.js';
import { sikkerUrl, erFortrolig } from '../kerne/netvaerk.js';
import { bekraeft, besked } from '../kerne/dom.js';
import { lagerfejl } from './sagsform.js';
function postform(d, p, faerdig) {
  const tekst = h('textarea', { rows: 3, value: p?.tekst || '' }), kat = valgliste(p?.maskinel ? { ai: KATEGORIER.ai } : KATEGORIER, p?.kategori || 'note'), fil = valgliste(Object.fromEntries(d.filer.map(f => [f.id, f.navn])), p?.fil, 'Ingen fil'), url = h('input', { type: 'text', value: p?.url || '', placeholder: 'https://', autocomplete: 'off' }), kode = h('input', { type: 'text', value: p?.tidskode || '', placeholder: '0:12,5', autocomplete: 'off' }), fejl = h('small', { class: 'fejltekst', role: 'alert' });
  const el = h('form', { novalidate: true }, h('div', { class: 'felter' }, felt(p ? 'Ret posten' : 'Ny post', tekst, { bred: true }), felt('Type', kat)), h('details', { open: !!(p?.fil || p?.url || p?.tidskode) }, h('summary', null, 'Tilknyt fil, link eller tidskode'), h('div', { class: 'felter' }, felt('Fil', fil), felt('URL', url), felt('Tidskode i video', kode))), fejl, h('div', { class: 'kn' }, knap(p ? 'Gem rettelse' : 'Tilføj til journalen', null, 'p', { type: 'submit' }), p && knap('Annullér', () => faerdig(false))));
  el.addEventListener('submit', async e => {
    e.preventDefault(); fejl.textContent = ''; if (!tekst.value.trim()) { fejl.textContent = 'Skriv en tekst.'; tekst.focus(); return; }
    if (url.value.trim() && !sikkerUrl(url.value.trim())) { fejl.textContent = 'Adressen skal begynde med http:// eller https://.'; url.focus(); return; } if (kode.value.trim() && !/^(\d+:)?\d{1,2}:\d{2}([.,]\d+)?$/.test(kode.value.trim())) { fejl.textContent = 'Skriv tidskoden som 0:12 eller 1:02:12,5.'; kode.focus(); return; }
    try { await S.skrivPost(d.sag, { tekst: tekst.value.trim(), kategori: kat.value, fil: fil.value || null, url: url.value.trim() || null, tidskode: kode.value.trim() || null }, p); faerdig(true); } catch (e) { fejl.textContent = 'Posten er ikke gemt. ' + lagerfejl(e); }
  }); return { el, beskidt: () => tekst.value !== (p?.tekst || '') || url.value !== (p?.url || '') || kode.value !== (p?.tidskode || '') };
}
function udsnitbillede(d, id) { const b = h('div', { class: 'judsnit' }); S.hentBinaer(d.sag.id, 'uds:' + id).then(x => { if (!x) return; const i = h('img', { src: URL.createObjectURL(x), alt: 'Tilknyttet billedudsnit' }); i.onload = () => URL.revokeObjectURL(i.src); b.append(i); }).catch(() => {}); return b; }
export function journal(d) {
  const former = new Set(), ny = postform(d, null, () => { former.clear(); S.meld('data', d.sag.id); }); former.add(ny);
  const vis = valgliste({ alle: 'Alle poster', egne: 'Egne poster', fund: 'Kun fund' }, d.journalfilter || 'alle'), raekke = valgliste({ aeldst: 'Ældste først', nyest: 'Nyeste først' }, d.journalorden || 'nyest'), liste = h('ol', { class: 'jour' });
  const tegn = () => {
    d.journalfilter = vis.value; d.journalorden = raekke.value;
    const p = d.journal.filter(x => vis.value === 'alle' || (vis.value === 'egne' ? !x.auto : x.kategori && x.kategori !== 'note')).sort((a, b) => (a.tid - b.tid) * (raekke.value === 'aeldst' ? 1 : -1));
    liste.replaceChildren(...(p.length ? p.map(post) : [h('li', { class: 'dæmp' }, 'Ingen poster passer til valget.')]));
  };
  const post = p => {
    const fil = d.filer.find(f => f.id === p.fil), u = p.url && sikkerUrl(p.url), li = h('li', null, h('time', { datetime: new Date(p.tid).toISOString() }, F.tidspunkt(p.tid)));
    const ind = h('div', null, h('div', { class: 'jt' }, p.kategori ? h('b', null, KATEGORIER[p.kategori] || 'Post') : h('span', { class: 'dæmp' }, 'Automatisk'), p.maskinel && h('span', { class: 'dæmp' }, `Maskinel vurdering · ${p.maskinel.model} · ${F.visDato(p.maskinel.dato)}`), p.auto && p.kategori && h('span', { class: 'dæmp' }, 'Automatisk')), h('p', { class: 'fri' }, posttekst(p, d.filer)), (p.fil || u || p.tidskode) && h('p', { class: 'dæmp' }, [p.fil && 'Fil: ' + (fil?.navn || 'fjernet'), p.tidskode && 'Tidskode: ' + p.tidskode].filter(Boolean).join(' · '), u && [' ', erFortrolig() ? u : h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, u)]),
      p.udsnit && udsnitbillede(d, p.udsnit), p.tidligere?.length > 0 && h('details', null, h('summary', null, `Rettet ${F.tidspunkt(p.rettet)}. Vis tidligere udgaver`), p.tidligere.map(t => h('p', { class: 'fri dæmp' }, `${F.tidspunkt(t.tid)}, ${KATEGORIER[t.kategori] || ''}: ${t.tekst}`))));
    if (!p.auto) ind.append(h('div', { class: 'kn' }, knap('Ret', () => { const f = postform(d, p, () => { former.delete(f); S.meld('data', d.sag.id); tegn(); }); former.add(f); ind.replaceChildren(f.el); f.el.querySelector('textarea').focus(); }, 't'), knap('Slet', async () => { if (await bekraeft('Slet posten?', 'Posten og dens tidligere udgaver slettes helt. Journalen noterer, at en post er slettet, men ikke hvad der stod.', 'Slet', true)) try { await S.sletPost(d.sag, p); S.meld('data', d.sag.id); } catch (e) { besked(lagerfejl(e), { fejl: true }); } }, 't')));
    li.append(ind); return li;
  };
  vis.onchange = raekke.onchange = tegn; vis.setAttribute('aria-label', 'Vis'); raekke.setAttribute('aria-label', 'Rækkefølge'); tegn();
  return { titel: 'Journal', el: h('div', null, h('section', { class: 'k' }, ny.el), h('section', { class: 'k' }, h('div', { class: 'hr' }, h('h2', null, F.antal(d.journal.length, 'post', 'poster')), h('div', { class: 'tidr' }, vis, raekke)), liste)), beskidt: () => [...former].some(f => f.beskidt()) };
}
