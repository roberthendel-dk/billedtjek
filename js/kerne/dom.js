// Små byggeklodser til brugerfladen. Al tekst sættes som tekst, aldrig som HTML.
const NS = 'http://www.w3.org/2000/svg';
export const IKONER = {
  overblik: 'M4 5h7v6H4zM13 5h7v3h-7zM13 11h7v8h-7zM4 14h7v5H4z', ny: 'M12 5v14M5 12h14', mine: 'M4 7h6l2 2h8v10H4z', skrald: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  journal: 'M6 4h12v16H6zM9 8h6M9 12h6M9 16h3', indstillinger: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  metadata: 'M5 5h9l5 5v9H5zM8 13h8M8 16h5',
  billedanalyse: 'M4 6h16v12H4zM4 15l5-4 4 3 3-2 4 3',
  videoanalyse: 'M4 6h16v12H4zM10 9.5v5l4-2.5z',
  billedsoegning: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.2 15.2L20 20M8 10.5h5M10.5 8v5',
  aidetektion: 'M8 8h8v8H8zM10 4v4M14 4v4M10 16v4M14 16v4M4 10h4M4 14h4M16 10h4M16 14h4', vurdering: 'M12 4v16M8 20h8M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z',
  rapport: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  geolokation: 'M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11zM12 7.7a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z',
  menu: 'M4 7h16M4 12h16M4 17h16', laas: 'M7 11h10v9H7zM9 11V8a3 3 0 0 1 6 0v3', fil: 'M6 3h8l4 4v14H6zM14 3v4h4', video: 'M4 6h16v12H4zM10 9.5v5l4-2.5z',
};
export function ikon(navn) {
  const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', IKONER[navn]); s.append(p); return s;
}
export function h(tag, egenskaber, ...boern) {
  const e = document.createElement(tag);
  for (const [n, v] of Object.entries(egenskaber || {})) {
    if (v == null || v === false) continue;
    if (n.startsWith('on')) e.addEventListener(n.slice(2), v);
    else if (n === 'value') e.value = v;
    else if (n === 'checked') e.checked = true;
    else e.setAttribute(n, v === true ? '' : v);
  }
  e.append(...boern.flat(3).filter(b => b != null && b !== false)); return e;
}
export const fyld = (e, ...boern) => e.replaceChildren(...boern.flat(3).filter(b => b != null && b !== false));
export const knap = (tekst, onclick, klasse, ekstra) => h('button', { type: 'button', class: klasse, onclick, ...ekstra }, tekst);

export function besked(tekst, { fejl = false, handling } = {}) {
  const sted = document.getElementById('beskeder');
  const b = h('div', { class: 'besked' + (fejl ? ' fejl' : ''), role: fejl ? 'alert' : 'status' }, h('span', null, tekst));
  if (handling) b.append(knap(handling.tekst, () => { b.remove(); handling.goer(); }));
  b.append(knap('Luk', () => b.remove(), 't'));
  b.dataset.tid = Date.now(); sted.append(b); while (sted.children.length > 3) sted.firstChild.remove(); if (!fejl) setTimeout(() => b.remove(), 6000);
}

export const rydBeskeder = () => { for (const b of document.querySelectorAll('.besked')) if (Date.now() - b.dataset.tid > 1500) b.remove(); };

// Viser en dialog og svarer med den valgte knaps værdi, eller null hvis den lukkes.
export function dialog(titel, indhold, knapper) {
  return new Promise(svar => {
    const d = h('dialog', { 'aria-labelledby': 'dtitel' }, h('h2', { id: 'dtitel' }, titel), h('div', { class: 'dind' }, indhold));
    let valg = null;
    d.append(h('div', { class: 'kn' }, knapper.map(k => knap(k.tekst, () => { if (k.kontrol && !k.kontrol()) return; valg = k.vaerdi; d.close(); }, k.klasse, k.ekstra))));
    d.addEventListener('close', () => { d.remove(); svar(valg); });
    document.body.append(d); d.showModal();
  });
}
export const bekraeft = (titel, tekst, ja, farlig) => dialog(titel, h('p', null, tekst), [{ tekst: 'Annullér', vaerdi: null }, { tekst: ja, vaerdi: true, klasse: farlig ? 'farlig' : 'p' }]);

export function gemFil(blob, navn) {
  const u = URL.createObjectURL(blob), a = h('a', { href: u, download: navn }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
const hentede = new Map();
export function script(sti) {
  if (!hentede.has(sti)) hentede.set(sti, new Promise((ok, f) => { const s = h('script', { src: new URL('../../' + sti, import.meta.url).href }); s.onload = ok; s.onerror = () => { hentede.delete(sti); f(Error('Kunne ikke hente ' + sti)); }; document.head.append(s); }));
  return hentede.get(sti);
}
