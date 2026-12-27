// Automatisk billedsøgning hos Google Cloud Vision med brugerens egen nøgle. Billedet sendes kun efter et ja.
import * as S from '../data/sager.js';
import * as N from '../kerne/netvaerk.js';
import { laesWebsvar, saml } from '../analyse/websoeg.js';
import { Motor, aabnbesked } from '../analyse/motor.js';
import { opgave } from '../analyse/videomotor.js';
import { resultat } from '../analyse/automatik.js';
import { slaaetTil } from './samtykke.js';
export const LOFT = 1000, WEBVERSION = 1, noegle = async () => (await S.indstilling('vision-noegle')) || '';
const maaned = () => new Date().toISOString().slice(0, 7);
export const forbrug = async () => { const f = await S.indstilling('vision-brug'); return f?.maaned === maaned() ? f.antal : 0; };
export const webklar = async () => !N.erFortrolig() && !!await noegle() && await slaaetTil('vision');
export const webresultat = (d, f) => d.analyser.find(a => a.fil === f.id && a.metode === 'websoegning' && a.sha256 === f.sha256)?.resultat;
export const usoegte = d => d.filer.filter(f => ['image', 'video'].includes(f.type) && f.status === 'faerdig' && !f.afledt && !webresultat(d, f) && (S.originaler.has(f.id) || S.gemmerOriginal(d.sag, f))).slice(0, 5);
export const sendes = l => { const v = l.filter(f => f.type === 'video').length, b = l.length - v; return [b && (b === 1 ? 'Billedet' : `${b} billeder`), v && (v === 1 ? 'Op til tre enkeltbilleder fra videoen' : `Op til tre enkeltbilleder fra hver af ${v} videoer`)].filter(Boolean).join(' og ') + ', formindsket og uden metadata og filnavn. Google oplyser, at billedet kun behandles i hukommelsen og ikke gemmes.'; };
const base64 = b => new Promise((ok, f) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => f(r.error); r.readAsDataURL(b); });
async function soegebilleder(d, f) {
  const fil = await S.hentOriginal(f); if (!fil) throw Error('Originalfilen er ikke åben. Vælg den igen under Overblik.');
  if (f.type === 'image') { const m = new Motor(); try { (await m.kald('aabn', await aabnbesked(f, fil))).bitmap?.close(); return [(await m.kald('udsnit', { maks: 1600, som: 'image/jpeg' })).blob]; } finally { m.luk(); } }
  const T = f.teknik?.varighed || 1, g = [0, ...(resultat(d, f)?.skift || []), T], dele = g.slice(1).map((t, i) => [g[i], t]).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])).slice(0, 3), ud = []; for (const [a, b] of dele) ud.push((await opgave(fil, 'billede', { tid: (a + b) / 2, maks: 1600, mime: 'image/jpeg' }, () => {}).loefte).blob); return ud;
}
async function spoerg(blob) {
  const n = await noegle(); if (!n) throw Error('Der er ikke gemt en nøgle til Google Cloud Vision.'); const brugt = await forbrug(); if (brugt >= LOFT) throw Error(`Appen har søgt ${LOFT} gange i denne måned og stopper her, så du ikke kommer til at betale. Brug de manuelle tjenester resten af måneden.`);
  await S.indstilling('vision-brug', { maaned: maaned(), antal: brugt + 1 }); // tælles før kaldet, så et afbrudt svar også tæller med
  return laesWebsvar(await N.hent('vision', 'https://vision.googleapis.com/v1/images:annotate', { noegle: n, json: { requests: [{ image: { content: await base64(blob) }, features: [{ type: 'WEB_DETECTION', maxResults: 50 }] }] } }));
}
// Kalderen skal have fået brugerens ja og åbnet for tjenesten.
export async function soegWeb(d, f, egne) {
  const l = []; for (const b of egne || await soegebilleder(d, f)) l.push(await spoerg(b)); const gl = (await S.hentAlle('analyser', d.sag.id)).find(a => a.fil === f.id && a.metode === 'websoegning' && a.sha256 === f.sha256)?.resultat, fundet = saml(l).sider.length, r = { ...saml(gl ? [...l, gl] : l), version: WEBVERSION, billeder: l.length + (gl?.billeder || 0), afvist: gl?.afvist || [] };
  await S.skrivAnalyse(d.sag, f, { metode: 'websoegning', version: WEBVERSION, vaerktoej: 'Google Cloud Vision, Web Detection', resultat: r }, [['ekstern-soegning', { tjeneste: N.TJENESTER.vision.navn, art: 'billede', sendt: l.length, fundet }]]); return { ...r, fundet };
}
export async function afvisSide(d, f, url) { const a = d.analyser.find(x => x.fil === f.id && x.metode === 'websoegning'); if (a) await S.skrivAnalyse(d.sag, f, { ...a, resultat: { ...a.resultat, afvist: [...a.resultat.afvist, url] } }, []); }
// De sider, brugeren hverken har registreret eller afvist.
export const nyeSider = (d, f) => { const r = webresultat(d, f); return r ? r.sider.filter(s => !r.afvist.includes(s.url) && !d.soegefund.some(x => x.url === s.url)) : []; };
export const arkivlink = url => 'https://web.archive.org/web/1996/' + url;
