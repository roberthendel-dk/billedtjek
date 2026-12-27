// Eneste modul, der må kontakte eksterne tjenester. Alt andet er spærret i to lag: sidens CSP og service workeren.
import { meld } from '../data/sager.js';
import { TJENESTER } from './tjenester.js';
import { googlefejl } from '../analyse/websoeg.js';
export { TJENESTER };
let fortrolig = false, swAktiv = false, aabne = new Set(), kortVist = false, igang = 0, senest = '';
const STRENG = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self'; connect-src 'self' blob: data:; manifest-src 'self'";
export async function startServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const opdater = () => { swAktiv = !!navigator.serviceWorker.controller; meld('tilstand'); };
  navigator.serviceWorker.addEventListener('controllerchange', opdater);
  try { await navigator.serviceWorker.register(new URL('../../sw.js', import.meta.url), { scope: new URL('../../', import.meta.url).pathname }); await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 3000))]); } catch { /* vises i Indstillinger */ }
  opdater();
}
// Fortæller service workeren, hvad der må slippe igennem. Kaldes før hvert opslag, fordi den kan have glemt det.
export async function meldTilladte() {
  const c = navigator.serviceWorker?.controller; if (!c) return; const vaerter = fortrolig ? [] : [...aabne].flatMap(t => TJENESTER[t].vaerter), k = new MessageChannel();
  await Promise.race([new Promise(ok => { k.port1.onmessage = ok; c.postMessage({ type: 'tillad', vaerter }, [k.port2]); }), new Promise(ok => setTimeout(ok, 1500))]);
}
export function saetFortrolig(v) {
  if (v && !document.querySelector('meta[data-fortrolig]')) { const m = document.createElement('meta'); m.httpEquiv = 'Content-Security-Policy'; m.content = STRENG; m.dataset.fortrolig = ''; document.head.append(m); }
  if (fortrolig !== !!v) { fortrolig = !!v; if (fortrolig) { aabne.clear(); kortVist = false; } meldTilladte(); meld('tilstand'); }
}
export const erFortrolig = () => fortrolig;
// Efter en fortrolig sag gælder den strenge politik, til siden genindlæses.
export const kraeverGenindlaesning = () => !fortrolig && !!document.querySelector('meta[data-fortrolig]');
export const spaerring = () => ({ csp: true, serviceworker: swAktiv });
export const sikkerUrl = u => { try { const x = new URL(u); return ['http:', 'https:'].includes(x.protocol) ? x.href : null; } catch { return null; } };
export function nulstilTilladelser() { aabne.clear(); kortVist = false; meldTilladte(); meld('tilstand'); }
export async function tillad(t) { if (fortrolig) throw Error('Eksterne tjenester er slået fra i fortrolig tilstand.'); aabne.add(t); await meldTilladte(); }
export async function luk(t) { if (aabne.delete(t)) await meldTilladte(); }
export const erTilladt = t => !fortrolig && aabne.has(t);
export function visKort(v) { kortVist = v; meld('tilstand'); }
export const ekstern = () => igang ? senest : kortVist ? TJENESTER.kort.navn : '';
let sidsteSted = 0;
// ekstra: { noegle, json } sender et POST-kald. Nøglen står i en header og aldrig i adressen, så den ikke ender i logfiler og historik.
export async function hent(t, url, ekstra) {
  if (fortrolig || !aabne.has(t)) throw Error('Tjenesten er ikke tilladt.'); if (!TJENESTER[t].vaerter.includes(new URL(url).origin)) throw Error('Adressen hører ikke til tjenesten.');
  if (t === 'sted') { const v = sidsteSted + 1100 - Date.now(); if (v > 0) await new Promise(r => setTimeout(r, v)); sidsteSted = Date.now(); } // højst ét opslag i sekundet
  await meldTilladte(); igang++; senest = TJENESTER[t].navn; meld('tilstand');
  try {
    let r; try { r = await fetch(url, { ...(ekstra ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': ekstra.noegle }, body: JSON.stringify(ekstra.json) } : {}), signal: AbortSignal.timeout(ekstra ? 60000 : 25000), credentials: 'omit', referrerPolicy: ['sted', 'vision'].includes(t) ? 'strict-origin-when-cross-origin' : 'no-referrer' }); } catch (e) { throw Error(e.name === 'TimeoutError' ? `${TJENESTER[t].navn} svarede ikke inden for ${ekstra ? 60 : 25} sekunder.` : `${TJENESTER[t].navn} kunne ikke nås. Kontrollér netforbindelsen, og prøv igen.${t === 'sted' ? ' Tjenesten kan også have afvist opslaget. Du kan altid skrive koordinaterne selv.' : ''}`); }
    if (!r.ok && t === 'vision') { let x; try { x = await r.json(); } catch { /* uden forklaring */ } throw Error(googlefejl(x, r.status)); }
    if (!r.ok) { let g = ''; try { g = (await r.json()).reason || ''; } catch { /* uden forklaring */ } throw Error(`${TJENESTER[t].navn} afviste opslaget (${r.status})${g ? ': ' + g : '.'}`); } return await r.json();
  } finally { setTimeout(() => { igang--; meld('tilstand'); }, 1200); }
}
