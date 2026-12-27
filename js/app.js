import { h, knap, ikon, besked, rydBeskeder, script } from './kerne/dom.js';
import * as S from './data/sager.js';
import { klokken } from './kerne/format.js';
import { startServiceWorker, saetFortrolig, erFortrolig, ekstern, nulstilTilladelser } from './kerne/netvaerk.js';
import { igang, tilfoejFiler } from './analyse/filanalyse.js';
import { ryddMiniaturer } from './visning/faelles.js';
import { sagsform, lagerfejl } from './visning/sagsform.js';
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
const MENU = [['overblik', 'Overblik'], ['ny', 'Ny undersøgelse'], ['mine', 'Mine undersøgelser'], null, ['metadata', 'Metadata'], ['billedanalyse', 'Billedanalyse'], ['videoanalyse', 'Videoanalyse'], ['aidetektion', 'AI-detektion'], ['billedsoegning', 'Omvendt billedsøgning'], ['geolokation', 'Geolokation'], ['journal', 'Verifikationsjournal'], ['vurdering', 'Samlet vurdering'], ['rapport', 'Rapport'], null, ['indstillinger', 'Indstillinger']];
const RUTER = { overblik: [overblik, 1], ny: [(d, a) => sagsform(null, a)], ret: [sagsform, 1], mine: [arkiv], journal: [journal, 1], metadata: [metadata, 1], billedanalyse: [billedanalyse, 1], videoanalyse: [videoanalyse, 1], billedsoegning: [billedsoegning, 1], geolokation: [geolokation, 1], aidetektion: [aidetektion, 1], vurdering: [vurdering, 1], rapport: [rapport, 1], indstillinger: [indstillinger] };
const AKTIV = 'verifikation-aktiv'; let aktivId = localStorage.getItem(AKTIV), rute, visning, data = null, tegning = 0, venter = false, sidsteVisning = null;
const nav = h('nav', { id: 'nav', 'aria-label': 'Hovedmenu' }), hoved = h('main', { id: 'indhold', tabindex: '-1' }), sagsnavn = h('div', { class: 'sagn' }), tilstand = h('div', { class: 'til', role: 'status' }), gemt = h('span', { class: 'gemt', role: 'status' });
const saetTema = t => t === 'system' || !t ? delete document.documentElement.dataset.tema : document.documentElement.dataset.tema = t;

function toppen() {
  sagsnavn.replaceChildren(...(data ? [h('b', null, data.sag.titel || data.sag.paastand || data.filer[0]?.navn || 'Uden titel'), h('span', null, data.sag.sagsnummer || 'Midlertidig')] : [h('span', null, 'Ingen aktiv undersøgelse')]));
  const e = ekstern(), f = erFortrolig(), s = f ? 'Fortrolig tilstand' : e ? 'Ekstern tjeneste: ' + e : 'Lokal behandling'; if (tilstand.textContent !== s) tilstand.replaceChildren(f ? ikon('laas') : h('i'), s); tilstand.classList.toggle('fort', f); tilstand.classList.toggle('eks', !f && !!e);
  if (nav.dataset.rute === rute && nav.children.length) return; nav.dataset.rute = rute; // ellers mister menuen tastaturfokus
  nav.replaceChildren(h('div', { class: 'logo' }, h('img', { src: 'ikoner/symbol.svg', alt: '' }), 'VERIFIKATION'), ...MENU.map(m => m ? h('a', { href: '#/' + m[0], 'aria-current': rute === m[0] || (m[0] === 'overblik' && rute === 'ret') ? 'page' : null }, ikon(m[0]), m[1]) : h('hr')), h('small', null, `Udviklet af RH · version ${VERSION}`));
}
async function hentData() {
  const sag = aktivId && await S.hentSag(aktivId); if (!sag) { if (aktivId) { aktivId = null; localStorage.removeItem(AKTIV); } data = null; saetFortrolig(false); return; }
  const [filer, personer, journal, analyser, udsnit, soegefund, steder, tjekliste, vurderinger] = await Promise.all(['filer', 'personer', 'journal', 'analyser', 'udsnit', 'soegefund', 'steder', 'tjekliste', 'vurderinger'].map(n => S.hentAlle(n, sag.id))); filer.sort((a, b) => a.tilfoejet - b.tilfoejet);
  const dubletter = {}, sager = new Map(); for (const f of filer) if (f.sha256) { const l = []; for (const id of new Set((await S.findDubletter(f.sha256, f.id)).map(x => x.sag))) if (id !== sag.id) { if (!sager.has(id)) sager.set(id, await S.hentSag(id)); if (sager.get(id)) l.push(sager.get(id)); } dubletter[f.id] = l; }
  const gl = data?.sag.id === sag.id ? data : null; if (!gl) { ryddMiniaturer(); nulstilTilladelser(); } if (!window.tzlookup && analyser.some(a => a.resultat.norm?.gps)) await script('vendor/tz-lookup/tz.js').catch(() => {});
  data = { sag, filer, personer, journal, analyser, udsnit, soegefund, steder, tjekliste, vurderinger, ai: gl?.ai || {}, rapport: gl?.rapport, soeg: gl?.soeg, geo: gl?.geo || {}, video: gl?.video || {}, startmetode: gl?.startmetode, valgtFil: gl?.valgtFil, dubletter, aabne: gl?.aabne || new Set(), journalfilter: gl?.journalfilter, journalorden: gl?.journalorden }; saetFortrolig(sag.fortrolig);
}
async function tegn(ny = false) {
  if (!ny && visning?.beskidt?.()) { venter = true; await hentData(); toppen(); return; } const n = ++tegning; venter = false;
  try {
    // Sider med eget arbejdsområde opdateres på stedet, så zoom og resultater ikke går tabt.
    if (!ny && visning?.opdater && visning.rute === rute) { await hentData(); if (n !== tegning) return; toppen(); if (data && visning.opdater(data)) return; }
    await hentData(); if (n !== tegning) return; const r = RUTER[rute]; let v;
    if (r[1] && !data) { const a = await arkiv(null, { gaaTil }); v = { titel: 'Vælg en undersøgelse', el: a.el }; } else v = await r[0](data, { gaaTil, saetTema });
    if (n !== tegning) { v.luk?.(); return; } sidsteVisning?.luk?.(); v.rute = rute; sidsteVisning = v; visning = v; const y = scrollY; toppen(); hoved.replaceChildren(h('h1', null, v.titel), v.el); document.title = v.titel + ' – VERIFIKATION'; if (ny) { rydBeskeder(); scrollTo(0, 0); hoved.focus({ preventScroll: true }); } else scrollTo(0, y);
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
function laesRute() { sidste = location.hash; rute = location.hash.slice(2); if (!(rute in RUTER)) { rute = data || aktivId ? 'overblik' : 'mine'; history.replaceState(null, '', '#/' + rute); sidste = location.hash; } }
const paa = (n, f) => S.hændelser.addEventListener(n, e => f(e.detail));
paa('data', id => { if (!id || id === aktivId || ['mine', 'indstillinger'].includes(rute)) tegn(); }); paa('andenfane', () => { if (rute !== 'ny') tegn(); });
paa('besked', b => typeof b === 'string' ? besked(b) : besked(b.tekst, b)); paa('tilstand', toppen);
paa('gem', g => { gemt.className = 'gemt' + (g.status === 'fejl' ? ' fejl' : ''); gemt.textContent = { gemmer: 'Gemmer', gemt: 'Gemt kl. ' + klokken(g.tid || 0), midlertidig: 'Gemmes ikke', fejl: 'Ikke gemt' }[g.status]; if (g.status === 'fejl' && g.fejl?.name === 'QuotaExceededError') besked(lagerfejl(g.fejl), { fejl: true }); });
paa('fremdrift', id => { const e = document.querySelector(`[data-fremdrift="${id}"]`), k = igang.get(id); if (e && k) { e.textContent = k.trin + (k.andel != null ? ` (${Math.round(k.andel * 100)} %)` : ''); const b = e.parentElement.querySelector('.kn button'); if (b) b.disabled = !k.afbryd; } });
addEventListener('beforeunload', e => { if (!window.__ryddet && (S.antalMidlertidige() || igang.size || visning?.beskidt?.())) e.preventDefault(); });
// En fil, der slippes ved siden af feltet, må ikke åbne sig i browseren og forlade appen.
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); if (data && rute === 'overblik' && e.dataTransfer.files.length) tilfoejFiler(data.sag, [...e.dataTransfer.files]).catch(x => besked(lagerfejl(x), { fejl: true })); });

document.body.append(h('a', { class: 'spring', href: '#indhold', onclick: e => { e.preventDefault(); hoved.focus(); } }, 'Spring til indhold'), nav, h('div', { class: 'app' }, h('header', null, knap(ikon('menu'), () => document.body.classList.toggle('menuaaben'), 'menuk', { 'aria-label': 'Menu', 'aria-controls': 'nav' }), sagsnavn, tilstand, gemt), hoved), h('div', { id: 'beskeder' }));
S.indstilling('tema').then(saetTema, () => {}); laesRute(); tegn(true); startServiceWorker();
