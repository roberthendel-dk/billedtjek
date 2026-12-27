import { h, knap, ikon, besked, rydBeskeder, script } from './kerne/dom.js';
import * as S from './data/sager.js';
import { klokken } from './kerne/format.js';
import { startServiceWorker, saetFortrolig, erFortrolig, ekstern, nulstilTilladelser } from './kerne/netvaerk.js';
import { igang, tilfoejFiler } from './analyse/filanalyse.js';
import { ryddMiniaturer, miniature } from './visning/faelles.js';
import { sagsform, lagerfejl } from './visning/sagsform.js';
import { start } from './visning/start.js';
import { autotrin } from './visning/overblik.js';
import { laesKoordinater } from './analyse/sammenhold.js';
import { SPOERGSMAAL, TITLER, STAND, svar, aendretrute } from './visning/spoergsmaal.js';
import { overblik } from './visning/overblik.js';
import { metadata } from './visning/metadata.js';
import { billedanalyse } from './visning/billedanalyse.js';
import { videoanalyse } from './visning/videoanalyse.js';
import { billedsoegning } from './visning/billedsoegning.js';
import { geolokation } from './visning/geolokation.js';
import { aidetektion } from './visning/aidetektion.js';
import { vurdering } from './visning/vurdering.js';
import { rapport } from './visning/rapport.js';
import { journal } from './visning/journal.js';
import { arkiv } from './visning/arkiv.js';
import { indstillinger } from './visning/indstillinger.js';
import { bekraeft } from './kerne/dom.js';
import { VERSION } from './konstanter.js';
const FILRUTER = { metadata: () => true, billedanalyse: f => ['image', 'video'].includes(f.type), videoanalyse: f => ['image', 'video'].includes(f.type), aidetektion: f => ['image', 'video'].includes(f.type), billedsoegning: f => f.type === 'image' && f.status === 'faerdig' };
const RUTER = { start: [start], overblik: [overblik, 1], ny: [(d, a) => sagsform(null, a)], ret: [sagsform, 1], mine: [arkiv], journal: [journal, 1], metadata: [metadata, 1], billedanalyse: [billedanalyse, 1], videoanalyse: [videoanalyse, 1], billedsoegning: [billedsoegning, 1], geolokation: [geolokation, 1], aidetektion: [aidetektion, 1], vurdering: [vurdering, 1], rapport: [rapport, 1], indstillinger: [indstillinger] };
const AKTIV = 'verifikation-aktiv'; let aktivId = localStorage.getItem(AKTIV), rute, visning, data = null, tegning = 0, venter = false, sidsteVisning = null;
const nav = h('nav', { id: 'nav', 'aria-label': 'Hovedmenu' }), hoved = h('main', { id: 'indhold', tabindex: '-1' }), sagsnavn = h('div', { class: 'sagn' }), tilstand = h('div', { class: 'til', role: 'status' }), gemt = h('span', { class: 'gemt', role: 'status' });
const saetTema = t => t === 'system' || !t ? delete document.documentElement.dataset.tema : document.documentElement.dataset.tema = t;

function toppen() {
  sagsnavn.replaceChildren(...(data ? [h('b', null, data.sag.titel || data.sag.paastand || data.filer[0]?.navn || 'Uden titel'), h('span', null, data.sag.sagsnummer || 'Midlertidig')] : [h('span', null, 'Ingen aktiv undersøgelse')]));
  const e = ekstern(), f = erFortrolig(), s = f ? 'Fortrolig tilstand' : e ? 'Ekstern tjeneste: ' + e : 'Lokal behandling'; if (tilstand.textContent !== s) tilstand.replaceChildren(f ? ikon('laas') : h('i'), s); tilstand.classList.toggle('fort', f); tilstand.classList.toggle('eks', !f && !!e);
  const sv = data && svar(data), noegle = JSON.stringify([rute, !!data, sv, data && aendretrute(data)]); if (nav.dataset.n === noegle) return; nav.dataset.n = noegle; // ellers mister menuen tastaturfokus
  const fokus = nav.contains(document.activeElement) ? document.activeElement.getAttribute('href') : null, punkt = (r, ik, navn, st, her = rute === r) => h('a', { href: '#/' + r, 'aria-current': her ? 'page' : null }, ikon(ik), navn, st && h('i', { class: 'stand ' + st, title: STAND[st] }), st && h('span', { class: 'kunlyd' }, STAND[st]));
  // Resten er til den, der vil dykke ned. Valget huskes.
  const mere = (...l) => { const inde = ['billedsoegning', 'metadata', 'geolokation', 'billedanalyse', 'videoanalyse', 'aidetektion', 'vurdering', 'journal'].includes(rute), e = h('details', { open: inde || localStorage.getItem('verifikation-menu') === '1' }, h('summary', null, 'Undersøg selv'), l); e.querySelector('summary').onclick = () => localStorage.setItem('verifikation-menu', e.open ? '0' : '1'); return e; };
  nav.replaceChildren(h('div', { class: 'logo' }, h('img', { src: 'ikoner/symbol.svg', alt: '' }), 'VERIFIKATION'), punkt('start', 'ny', 'Ny undersøgelse', null, ['start', 'ny'].includes(rute)), punkt('mine', 'mine', 'Mine undersøgelser'),
    ...(data ? [h('hr'), punkt('overblik', 'overblik', 'Overblik', null, ['overblik', 'ret'].includes(rute)), punkt('rapport', 'rapport', 'Rapport'), mere(...SPOERGSMAAL.map(([k, navn, , r]) => { const m = r(data); return punkt(m, m, navn, sv[k].stand, rute === m || (k === 'aendret' && ['billedanalyse', 'videoanalyse'].includes(rute))); }), punkt('vurdering', 'vurdering', 'Vurdering'), punkt('journal', 'journal', 'Journal'))] : []), h('hr'), punkt('indstillinger', 'indstillinger', 'Indstillinger'), h('small', null, `Udviklet af RH · version ${VERSION}`)); if (fokus) nav.querySelector(`[href="${fokus}"]`)?.focus();
}
async function hentData() {
  const sag = aktivId && await S.hentSag(aktivId); if (!sag) { if (aktivId) { aktivId = null; localStorage.removeItem(AKTIV); } data = null; saetFortrolig(false); return; }
  const [filer, personer, journal, analyser, udsnit, soegefund, steder, tjekliste, vurderinger] = await Promise.all(['filer', 'personer', 'journal', 'analyser', 'udsnit', 'soegefund', 'steder', 'tjekliste', 'vurderinger'].map(n => S.hentAlle(n, sag.id))); filer.sort((a, b) => a.tilfoejet - b.tilfoejet);
  const dubletter = {}, sager = new Map(); for (const f of filer) if (f.sha256) { const l = []; for (const id of new Set((await S.findDubletter(f.sha256, f.id)).map(x => x.sag))) if (id !== sag.id) { if (!sager.has(id)) sager.set(id, await S.hentSag(id)); if (sager.get(id)) l.push(sager.get(id)); } dubletter[f.id] = l; }
  const gl = data?.sag.id === sag.id ? data : null; if (!gl) { ryddMiniaturer(); nulstilTilladelser(); } if (!window.tzlookup && (analyser.some(a => a.resultat.norm?.gps) || steder.some(x => x.art === 'paastaaet') || laesKoordinater(sag.paastaaetSted))) await script('vendor/tz-lookup/tz.js').catch(() => {});
  data = { sag, filer, personer, journal, analyser, udsnit, soegefund, steder, tjekliste, vurderinger, ai: gl?.ai || {}, rapport: gl?.rapport, soeg: gl?.soeg, geo: gl?.geo || {}, video: gl?.video || {}, startmetode: gl?.startmetode, valgtFil: gl?.valgtFil, dubletter, aabne: gl?.aabne || new Set(), journalfilter: gl?.journalfilter, journalorden: gl?.journalorden }; saetFortrolig(sag.fortrolig);
}
// Én fælles filvælger øverst. Valget følger med fra side til side.
function filstribe() {
  const l = data && FILRUTER[rute] ? data.filer.filter(FILRUTER[rute]) : []; if (l.length < 2) return null; const nu = rute === 'billedsoegning' ? data.soeg?.fil : data.valgtFil;
  return h('div', { class: 'stribe', role: 'group', 'aria-label': 'Vælg fil' }, l.map(f => h('button', { type: 'button', 'aria-pressed': String(f.id === nu), title: f.navn, 'data-fil': f.navn, onclick: async () => { if (f.id === nu || (visning?.beskidt?.() && !await bekraeft('Skift fil uden at gemme?', 'Det, du har skrevet, er ikke gemt.', 'Skift fil', true))) return; visning = null; vaelgFilId(f.id); const m = ['billedanalyse', 'videoanalyse'].includes(rute) ? aendretrute(data) : rute; if (m !== rute) gaaTil(m); else { const y = scrollY; await tegn(true); scrollTo(0, y); hoved.querySelector('.stribe [aria-pressed=true]')?.focus({ preventScroll: true }); } } }, miniature(f), h('span', null, f.navn))));
}
function vaelgFilId(id) { data.valgtFil = id; if (data.filer.find(f => f.id === id)?.type === 'image') data.soeg = { ...data.soeg, fil: id, udsnit: null, art: data.soeg?.art === 'adresse' ? 'hel' : data.soeg?.art }; }
// Sørger for, at den valgte fil passer til siden.
function retFil() { const ok = FILRUTER[rute]; if (!data || !ok) return; const l = data.filer.filter(ok); if (rute === 'videoanalyse' || rute === 'billedanalyse') { const t = rute === 'videoanalyse' ? 'video' : 'image'; if (data.filer.find(f => f.id === data.valgtFil)?.type !== t) data.valgtFil = data.filer.find(f => f.type === t)?.id || data.valgtFil; } else if (rute === 'billedsoegning') { if (!data.soeg?.fil && l.some(f => f.id === data.valgtFil)) data.soeg = { ...data.soeg, fil: data.valgtFil }; } else if (!l.some(f => f.id === data.valgtFil)) data.valgtFil = l[0]?.id; }
function videre() {
  if (!TITLER[rute]) return null;
  return h('div', { class: 'videre' }, knap('Til overblikket', () => gaaTil('overblik')));
}
async function tegn(ny = false) {
  // Heller ikke et felt, brugeren netop har klikket i, må forsvinde under fingrene, når analysen bliver færdig.
  if (!ny && (visning?.beskidt?.() || (rute === 'overblik' && document.activeElement?.closest?.('.kildef input, .kildef textarea')))) { venter = true; await hentData(); toppen(); return; } const n = ++tegning; venter = false;
  try {
    // Sider med eget arbejdsområde opdateres på stedet, så zoom og resultater ikke går tabt.
    if (!ny && visning?.opdater && visning.rute === rute) { await hentData(); if (n !== tegning) return; toppen(); if (data && visning.opdater(data)) return; }
    await hentData(); if (n !== tegning) return; retFil(); const r = RUTER[rute]; let v;
    if (r[1] && !data) { const a = await arkiv(null, { gaaTil }); v = { titel: 'Vælg en undersøgelse', el: a.el }; } else v = await r[0](data, { gaaTil, saetTema });
    if (n !== tegning) { v.luk?.(); return; } sidsteVisning?.luk?.(); v.rute = rute; sidsteVisning = v; visning = v; const y = scrollY; toppen(); const titel = data && TITLER[rute] || v.titel; hoved.replaceChildren(...[h('h1', null, titel), data && r[1] && filstribe(), v.el, data && r[1] && videre()].filter(Boolean)); document.title = titel + ' – VERIFIKATION'; if (ny) { rydBeskeder(); scrollTo(0, 0); hoved.focus({ preventScroll: true }); } else scrollTo(0, y);
  } catch (e) { console.error(e); if (n !== tegning) return; visning = null; toppen(); hoved.replaceChildren(h('h1', null, 'Siden kunne ikke vises'), h('section', { class: 'k' }, h('p', null, 'Dine data er ikke ændret. ' + lagerfejl(e)), knap('Prøv igen', () => tegn(true), 'p'))); }
}
async function gaaTil(r, id) {
  if (id !== undefined) { aktivId = id; id && !S.erMidlertidig(id) ? localStorage.setItem(AKTIV, id) : localStorage.removeItem(AKTIV); visning = null; }
  if (location.hash === '#/' + r) { rute = r; await tegn(true); } else { visning = visning?.beskidt?.() ? visning : null; location.hash = '#/' + r; }
}
let sidste = '';
addEventListener('hashchange', async () => {
  if (location.hash === sidste) return;
  if (visning?.beskidt?.()) { const maal = location.hash; history.replaceState(null, '', sidste); if (!await bekraeft('Forlad siden uden at gemme?', 'Det, du har skrevet, er ikke gemt.', 'Forlad siden', true)) return; visning = null; location.hash = maal; return; }
  laesRute(); document.body.classList.remove('menuaaben'); tegn(true);
});
function laesRute() { sidste = location.hash; rute = location.hash.slice(2); if (!(rute in RUTER)) { rute = data || aktivId ? 'overblik' : 'start'; history.replaceState(null, '', '#/' + rute); sidste = location.hash; } }
const paa = (n, f) => S.hændelser.addEventListener(n, e => f(e.detail));
paa('data', id => { if (!id || id === aktivId || ['mine', 'indstillinger'].includes(rute)) tegn(); }); paa('andenfane', () => { if (rute !== 'ny') tegn(); });
paa('besked', b => typeof b === 'string' ? besked(b) : besked(b.tekst, b)); paa('tilstand', toppen);
paa('gem', g => { gemt.className = 'gemt' + (g.status === 'fejl' ? ' fejl' : ''); gemt.textContent = { gemmer: 'Gemmer', gemt: 'Gemt kl. ' + klokken(g.tid || 0), midlertidig: 'Gemmes ikke', fejl: 'Ikke gemt' }[g.status]; if (g.status === 'fejl' && g.fejl?.name === 'QuotaExceededError') besked(lagerfejl(g.fejl), { fejl: true }); });
hoved.addEventListener('focusout', () => setTimeout(() => { if (venter && rute === 'overblik' && !visning?.beskidt?.() && !document.activeElement?.closest?.('.kildef')) tegn(); }, 200)); paa('auto', id => { const e = document.querySelector('[data-auto]'); if (e && id === aktivId && data) e.textContent = autotrin(data.filer); }); paa('fremdrift', id => { const e = document.querySelector(`[data-fremdrift="${id}"]`), k = igang.get(id); if (e && k) { e.textContent = k.trin + (k.andel != null ? ` (${Math.round(k.andel * 100)} %)` : ''); const b = e.parentElement.querySelector('.kn button'); if (b) b.disabled = !k.afbryd; } });
addEventListener('beforeunload', e => { if (!window.__ryddet && (S.antalMidlertidige() || igang.size || visning?.beskidt?.())) e.preventDefault(); });
// En fil, der slippes ved siden af feltet, må ikke åbne sig i browseren og forlade appen.
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); if (rute === 'start' && visning?.modtag && e.dataTransfer.files.length) { visning.modtag([...e.dataTransfer.files]); return; } if (data && rute === 'overblik' && e.dataTransfer.files.length) tilfoejFiler(data.sag, [...e.dataTransfer.files]).catch(x => besked(lagerfejl(x), { fejl: true })); });

document.body.append(h('a', { class: 'spring', href: '#indhold', onclick: e => { e.preventDefault(); hoved.focus(); } }, 'Spring til indhold'), nav, h('div', { class: 'app' }, h('header', null, knap(ikon('menu'), () => document.body.classList.toggle('menuaaben'), 'menuk', { 'aria-label': 'Menu', 'aria-controls': 'nav' }), sagsnavn, tilstand, gemt), hoved), h('div', { id: 'beskeder' }));
S.indstilling('tema').then(saetTema, () => {}); laesRute(); tegn(true); startServiceWorker();
