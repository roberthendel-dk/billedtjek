import { h, knap, ikon, dialog, besked, gemFil } from '../kerne/dom.js';
import * as F from '../kerne/format.js';
import * as S from '../data/sager.js';
import { MAKS, eksporter, laes, optagetAf, importer } from '../data/eksport.js';
import { PRAECISION, ZONER } from '../konstanter.js';
const urler = new Map();
export function ryddMiniaturer() { for (const u of urler.values()) URL.revokeObjectURL(u); urler.clear(); }
export function miniature(fil, alt = '') {
  const d = h('div', { class: 'mini' }); if (!fil) { d.append(ikon('fil')); return d; }
  const vis = u => d.replaceChildren(h('img', { src: u, alt })), tom = () => d.replaceChildren(ikon(fil.type === 'video' ? 'video' : 'fil'));
  if (urler.has(fil.id)) vis(urler.get(fil.id)); else { tom(); S.hentBinaer(fil.sag, 'min:' + fil.id).then(b => { if (b) { if (!urler.has(fil.id)) urler.set(fil.id, URL.createObjectURL(b)); vis(urler.get(fil.id)); } }).catch(() => {}); }
  return d;
}
let nr = 0;
export function felt(navn, input, { hjaelp, bred } = {}) {
  const id = 'f' + ++nr; input.id = id; const b = [h('label', { for: id }, navn), input];
  if (hjaelp) { input.setAttribute('aria-describedby', id + 'h'); b.push(h('small', { id: id + 'h' }, hjaelp)); } return h('div', { class: 'felt' + (bred ? ' bred' : '') }, b);
}
export const valgliste = (muligheder, v, tom) => h('select', null, tom && h('option', { value: '' }, tom), (Array.isArray(muligheder) ? muligheder.map(m => [m, m]) : Object.entries(muligheder)).map(([k, t]) => { const o = h('option', { value: k }, t); o.selected = k === v; return o; }));
export const flueben = (tekst, til, hjaelp) => { const i = h('input', { type: 'checkbox', checked: til }); return { el: h('label', { class: 'c' }, i, h('span', null, tekst, hjaelp && h('small', null, hjaelp))), i }; };

// Felt til usikre tidspunkter. laes() giver { vaerdi } eller { fejl }.
export function tidsfelt(titel, v, standardzone) {
  v ||= { praecision: 'ukendt' };
  const p = valgliste(PRAECISION, v.praecision), z = valgliste(ZONER, v.zone || (v.praecision === 'ukendt' ? standardzone : ''), 'Tidszone ukendt'), i = (x, ph, n) => h('input', { type: 'text', value: x, placeholder: ph, 'aria-label': `${titel}, ${n}`, autocomplete: 'off', class: 'kort' });
  if (v.zone && !ZONER.includes(v.zone)) { const o = h('option', { value: v.zone }, v.zone); z.append(o); o.selected = true; }
  p.setAttribute('aria-label', `${titel}, præcision`); z.setAttribute('aria-label', `${titel}, tidszone`);
  const fd = i(F.visDato(v.fra?.dato), 'dd.mm.åååå', 'dato'), ft = i(F.visKlokken(v.fra?.tid), 'tt.mm', 'klokkeslæt'), td = i(F.visDato(v.til?.dato), 'dd.mm.åååå', 'slutdato'), tt = i(F.visKlokken(v.til?.tid), 'tt.mm', 'slutklokkeslæt');
  const til = h('span', { class: 'tidr' }, 'til', td, tt), resten = h('span', { class: 'tidr' }, fd, ft, til, z), fejl = h('small', { class: 'fejltekst', role: 'alert' });
  const vis = () => { resten.hidden = p.value === 'ukendt'; til.hidden = p.value !== 'interval'; }; p.onchange = vis; vis();
  const el = h('fieldset', { class: 'felt bred' }, h('legend', null, titel), h('span', { class: 'tidr' }, p, resten), fejl);
  return { el, laes() {
    fejl.textContent = ''; const e = (t, x) => { fejl.textContent = t; x.focus(); return { fejl: true }; };
    if (p.value === 'ukendt') return { vaerdi: { praecision: 'ukendt' } };
    const r = {}; for (const [k, d, t] of [['fra', fd, ft], ...(p.value === 'interval' ? [['til', td, tt]] : [])]) {
      const dato = F.laesDato(d.value), tid = F.laesKlokken(t.value); if (dato === undefined) return e('Skriv datoen som 21.12.2026. Kender du kun måned eller år, så skriv 12.2026 eller 2026.', d); if (tid === undefined) return e('Skriv klokkeslættet som 14.30.', t);
      if (p.value === 'praecis' && dato.length < 10) return e('En præcis angivelse kræver dag, måned og år. Vælg ellers Omtrentlig.', d); r[k] = { dato, tid };
    }
    if (!r.fra.dato && !r.fra.tid && !r.til?.dato && !r.til?.tid) return e('Skriv en dato, eller vælg Ukendt.', fd);
    const a = r.fra, b = r.til; if (b && a.dato && b.dato && (b.dato < a.dato && !a.dato.startsWith(b.dato) || a.dato === b.dato && a.tid && b.tid && b.tid < a.tid)) return e('Sluttidspunktet ligger før starten.', td);
    return { vaerdi: { praecision: p.value, ...r, zone: z.value || null } };
  } };
}
export async function eksportdialog(sag) {
  const filer = await S.hentAlle('filer', sag.id), org = []; for (const f of filer) if (S.originaler.has(f.id) || S.gemmerOriginal(sag, f)) org.push(f);
  const bytes = org.reduce((a, f) => a + f.stoerrelse, 0), m = flueben('Medtag miniaturer og skærmbilleder', sag.gemMiniaturer !== false), o = flueben(`Medtag originalfiler (${F.stoerrelse(bytes * 4 / 3)})`, false, !org.length ? 'Ingen originalfiler er til rådighed.' : bytes > MAKS ? 'For store til at blive eksporteret fra browseren. Opbevar dem særskilt.' : null); o.i.disabled = !org.length || bytes > MAKS;
  if (!await dialog('Eksportér undersøgelsen', [h('p', null, 'Filen er ikke krypteret og indeholder alle sagens oplysninger, også kildens navn og dine noter.'), m.el, o.el], [{ tekst: 'Annullér', vaerdi: null }, { tekst: 'Gem JSON-fil', vaerdi: true, klasse: 'p' }])) return;
  try { const b = await eksporter(await S.hentSag(sag.id), { miniaturer: m.i.checked, originaler: o.i.checked }); gemFil(b, `${sag.sagsnummer || 'VER-midlertidig'}.json`); await S.journalfoer(sag, ['eksporteret', { originaler: o.i.checked }]); S.meld('data', sag.id); } catch (e) { besked('Eksporten mislykkedes: ' + e.message, { fejl: true }); }
}
export async function importdialog(fil) {
  try {
    const d = await laes(fil), o = await optagetAf(d); let kopi = false;
    if (o) {
      const v = await dialog('Undersøgelsen findes allerede', h('p', null, `${o.sagsnummer} "${o.titel || 'Uden titel'}" ligger allerede i browseren og er senest ændret ${F.tidspunkt(o.aendret)}. Filen er eksporteret ${F.tidspunkt(d.eksporteret)}.`), [{ tekst: 'Annullér', vaerdi: null }, { tekst: 'Erstat den eksisterende', vaerdi: 'erstat', klasse: 'farlig' }, { tekst: 'Importér som kopi', vaerdi: 'kopi', klasse: 'p' }]);
      if (!v) return null; kopi = v === 'kopi';
      if (!kopi) { const nr = d.sag.sagsnummer; /* skriv kopien først, så intet går tabt ved fejl */ const k = await importer(d, { kopi: true }); await S.sletSag(o.id); try { const s = await importer({ ...d, sag: { ...d.sag, sagsnummer: nr } }); await S.sletSag(k.id); return s; } catch (e) { besked('Den eksisterende blev erstattet, men fik et nyt sagsnummer: ' + e.message, { fejl: true }); return k; } }
    } return await importer(d, { kopi });
  } catch (e) { besked('Importen blev afbrudt, og intet er ændret. ' + e.message, { fejl: true }); return null; }
}
export const vaelgFil = (accept, flere = false) => new Promise(ok => { const i = h('input', { type: 'file', accept, multiple: flere, hidden: true }); i.onchange = () => { ok([...i.files]); i.remove(); }; i.oncancel = () => { ok([]); i.remove(); }; document.body.append(i); i.click(); });
export { h, knap, ikon, F };
