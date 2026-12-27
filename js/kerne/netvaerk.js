// Eneste modul, der må kende til eksterne tjenester. I fase 1 findes der ingen, så alt eksternt er spærret.
// Spærringen har to lag: sidens CSP (sider og blob-workers) og service workeren (workers fra filer).
import { meld } from '../data/sager.js';
let fortrolig = false, swAktiv = false;
const STRENG = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self'; connect-src 'self' blob: data:; manifest-src 'self'";
export async function startServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const opdater = () => { swAktiv = !!navigator.serviceWorker.controller; meld('tilstand'); };
  navigator.serviceWorker.addEventListener('controllerchange', opdater);
  try { await navigator.serviceWorker.register(new URL('../../sw.js', import.meta.url), { scope: new URL('../../', import.meta.url).pathname }); await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 3000))]); } catch { /* vises i Indstillinger */ }
  opdater();
}
// Slås tilstanden først til, gælder den strenge politik, indtil siden genindlæses.
export function saetFortrolig(v) {
  if (v && !document.querySelector('meta[data-fortrolig]')) { const m = document.createElement('meta'); m.httpEquiv = 'Content-Security-Policy'; m.content = STRENG; m.dataset.fortrolig = ''; document.head.append(m); }
  if (fortrolig !== !!v) { fortrolig = !!v; meld('tilstand'); }
}
export const erFortrolig = () => fortrolig;
export const spaerring = () => ({ csp: true, serviceworker: swAktiv });
export const sikkerUrl = u => { try { const x = new URL(u); return ['http:', 'https:'].includes(x.protocol) ? x.href : null; } catch { return null; } };
