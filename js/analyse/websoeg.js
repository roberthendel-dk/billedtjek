// Læser svaret fra Google Cloud Vision (WEB_DETECTION). Rene funktioner. Alt udefra behandles som tekst.
const TEGN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const rens = s => String(s ?? '').replace(/<[^>]*>/g, '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, k) => { if (k[0] !== '#') return TEGN[k.toLowerCase()] ?? m; const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1); return n > 31 && n < 0x110000 ? String.fromCodePoint(n) : ''; }).replace(/\s+/g, ' ').trim().slice(0, 200);
const web = u => { try { const x = new URL(u); return ['http:', 'https:'].includes(x.protocol) && u.length < 2000 ? x : null; } catch { return null; } };
// Mange medier har datoen i adressen. Det er et spor, ikke en dokumenteret dato.
export function datoIAdresse(url, nu = Date.now()) {
  const x = web(url); if (!x) return null; const s = x.pathname, ok = d => { const t = Date.parse(d.length === 7 ? d + '-01' : d); return Number.isFinite(t) && t <= nu + 864e5 && +d.slice(0, 4) >= 1995 && new Date(t).toISOString().slice(0, d.length) === d ? d : null; };
  let m = /(?<!\d)((?:19|20)\d\d)[/_-](\d\d?)[/_-](\d\d?)(?!\d)/.exec(s); if (m) { const d = ok(`${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`); if (d) return d; }
  m = /(?<!\d)((?:19|20)\d\d)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?!\d)/.exec(s); if (m) { const d = ok(`${m[1]}-${m[2]}-${m[3]}`); if (d) return d; }
  m = /\/((?:19|20)\d\d)\/(0[1-9]|1[0-2])(?=\/)/.exec(s); return m ? ok(`${m[1]}-${m[2]}`) : null;
}
export function laesWebsvar(json) {
  const r = json?.responses?.[0]; if (!r) throw Error('Google svarede i et format, appen ikke kender.'); if (r.error) throw Error('Google kunne ikke behandle billedet: ' + rens(r.error.message)); const w = r.webDetection || {}, l = k => Array.isArray(w[k]) ? w[k] : [];
  const sider = [], set = new Set(); for (const p of l('pagesWithMatchingImages')) { const x = web(p?.url); if (!x || set.has(x.href)) continue; set.add(x.href); sider.push({ url: x.href, vaert: x.hostname.replace(/^www\./, ''), titel: rens(p.pageTitle), art: p.fullMatchingImages?.length ? 'hel' : 'del', dato: datoIAdresse(x.href) || '' }); }
  return { sider: orden(sider).slice(0, 60), hele: l('fullMatchingImages').length, dele: l('partialMatchingImages').length, gaet: rens(l('bestGuessLabels')[0]?.label), emner: l('webEntities').map(e => rens(e?.description)).filter(Boolean).slice(0, 6) };
}
// Først sider med en dato, ældste øverst. Derefter hele billeder før udsnit.
export const orden = l => [...l].sort((a, b) => !a.dato - !b.dato || a.dato.localeCompare(b.dato) || (a.art === 'hel' ? 0 : 1) - (b.art === 'hel' ? 0 : 1));
// Flere billeder fra samme video samles til ét resultat.
export function saml(l) { const m = new Map(); for (const r of l) for (const s of r.sider) if (!m.has(s.url) || s.art === 'hel') m.set(s.url, s); return { sider: orden([...m.values()]).slice(0, 60), hele: Math.max(0, ...l.map(r => r.hele)), dele: Math.max(0, ...l.map(r => r.dele)), gaet: l.map(r => r.gaet).find(Boolean) || '', emner: [...new Set(l.flatMap(r => r.emner))].slice(0, 6) }; }
const GRUND = { API_KEY_INVALID: 'Nøglen er ikke gyldig. Kontrollér, at hele nøglen er sat ind.', SERVICE_DISABLED: 'Cloud Vision API er ikke slået til i dit Google-projekt.', BILLING_DISABLED: 'Der er ikke knyttet et betalingskort til dit Google-projekt. Det kræver Google, også når forbruget er gratis.', API_KEY_HTTP_REFERRER_BLOCKED: 'Nøglen må ikke bruges fra denne side. Ret nøglens tilladte websteder hos Google.', API_KEY_SERVICE_BLOCKED: 'Nøglen må ikke bruges til Cloud Vision API. Ret nøglens API-begrænsning hos Google.', RATE_LIMIT_EXCEEDED: 'Grænsen for antal opslag er nået. Prøv igen senere.' };
export function googlefejl(json, status) { const e = json?.error, g = e?.details?.map(x => x?.reason).find(x => Object.hasOwn(GRUND, x)); return g ? GRUND[g] : /billing/i.test(e?.message || '') ? GRUND.BILLING_DISABLED : `Google afviste opslaget (${status})${e?.message ? ': ' + rens(e.message) : '.'}`; }
