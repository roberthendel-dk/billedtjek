// De fem spørgsmål, som appen er bygget op om, og det, der er svar på indtil nu. Bruges i menuen og på overblikket.
import * as F from '../kerne/format.js';
import { erFortrolig } from '../kerne/netvaerk.js';
import { igang } from '../analyse/filanalyse.js';
import { METODER, VIDEOMETODER } from '../analyse/forklaringer.js';
import { visKameratid } from '../analyse/metadata.js';
import { optael } from '../analyse/tjekliste.js';
import { analyse, sammenholdFil } from './metadata.js';
import { alleFoer, sorter } from './billedsoegning.js';
export const aendretrute = d => d.filer.find(f => f.id === d.valgtFil)?.type === 'video' || (d.filer.length && d.filer.every(f => f.type === 'video')) ? 'videoanalyse' : 'billedanalyse';
export const SPOERGSMAAL = [['foer', 'Brugt før?', 'Er det brugt før?', () => 'billedsoegning'], ['hvornaar', 'Hvornår?', 'Hvornår er det taget?', () => 'metadata'], ['hvor', 'Hvor?', 'Hvor er det taget?', () => 'geolokation'], ['aendret', 'Ændret?', 'Er det ændret?', aendretrute], ['ai', 'Lavet med AI?', 'Er det lavet med AI?', () => 'aidetektion']];
export const TITLER = { billedsoegning: 'Er det brugt før?', metadata: 'Hvornår er det taget?', geolokation: 'Hvor er det taget?', billedanalyse: 'Er det ændret?', videoanalyse: 'Er det ændret?', aidetektion: 'Er det lavet med AI?' };
export const STAND = { obs: 'Se nærmere', gjort: 'Undersøgt', mangler: 'Mangler' };
const flere = (n, ialt) => ialt > 1 ? ` Gælder ${n} af ${ialt} filer.` : '';

// Svarene gengiver kun det, der er registreret. "Undersøgt" betyder ikke, at materialet er i orden.
export function svar(d) {
  const ud = {}, s = (k, stand, tekst, fil) => { ud[k] = { stand, tekst, fil: fil?.id }; }, filer = d.filer.filter(f => ['image', 'video'].includes(f.type)), n = filer.length, brugt = f => d.journal.filter(p => p.skabelon === 'analyse-brugt' && p.data.fil === f.id).map(p => p.data.metode);
  const meta = f => analyse(d, f, 'metadata')?.resultat, c2 = f => analyse(d, f, 'c2pa')?.resultat, valgt = filer.find(f => f.id === d.valgtFil) || filer[0]; if (!n) { for (const [k] of SPOERGSMAAL) s(k, 'mangler', 'Tilføj et billede eller en video først.'); return ud; }
  const gamle = alleFoer(d), fund = d.soegefund.length, soegt = [...new Set(d.journal.filter(p => p.skabelon === 'ekstern-soegning' && p.data.art !== 'tekst').map(p => p.data.tjeneste))], aeldst = sorter(d.soegefund).find(x => x.publiceret);
  if (gamle.length) s('foer', 'obs', `Fundet hos ${sorter(gamle)[0].medie}, publiceret ${F.visDato(sorter(gamle)[0].publiceret)}. Det er før det påståede tidspunkt.`); else if (fund) s('foer', 'gjort', `${F.antal(fund, 'fund er', 'fund er')} noteret.${aeldst ? ` Det ældste er fra ${F.visDato(aeldst.publiceret)}.` : ''}`); else if (soegt.length) s('foer', 'gjort', `Søgt hos ${soegt.join(', ')}. Ingen fund er noteret.`); else s('foer', 'mangler', erFortrolig() ? 'Søgning på nettet er slået fra, fordi undersøgelsen er fortrolig.' : 'Søg på nettet efter ældre udgaver af billedet.');
  const venter = filer.some(f => igang.has(f.id)), par = filer.map(f => [f, meta(f), sammenholdFil(d, f)]), tid = u => par.filter(x => x[2].some(y => y.id === 'tid' && y.udfald === u)), sted = u => par.filter(x => x[2].some(y => y.id === 'sted' && y.udfald === u)), [, vm, vs] = par.find(x => x[0] === valgt), vt = vm?.norm.tider.optaget?.[0] || vm?.norm.tider.fil?.[0], kam = vm?.felter.find(x => x.navn === 'Kameramodel')?.vaerdi, usigneret = filer.filter(f => f.c2pamaerke && !c2(f));
  if (tid('afviger').length) { const y = tid('afviger')[0][2].find(y => y.id === 'tid'); s('hvornaar', 'obs', `Filen siger ${y.fundet}. Kilden siger ${y.oplyst}.${flere(tid('afviger').length, n)}`, tid('afviger')[0][0]); }
  else if (usigneret.length) s('hvornaar', 'mangler', `Filen har en digital signatur, som ikke er kontrolleret.${flere(usigneret.length, n)}`, usigneret[0]);
  else if (vt) s('hvornaar', 'gjort', `Filen siger ${visKameratid(vt)}${kam ? `, taget med ${kam}` : ''}.${vs.some(y => y.id === 'tid' && y.udfald === 'passer') ? ' Det passer med kilden.' : ''}`);
  else if (vm) s('hvornaar', 'gjort', kam ? `Taget med ${kam}, men filen har ikke noget tidspunkt.` : 'Filen siger ikke, hvornår den er taget. Det er normalt for billeder, der er delt på nettet.'); else s('hvornaar', 'mangler', venter ? 'Filen bliver læst.' : 'Filens oplysninger er ikke læst.');
  const gps = par.filter(x => x[1]?.norm.gps).length, ken = d.steder.filter(x => x.art === 'kendetegn').length;
  if (sted('afviger').length) { const y = sted('afviger')[0][2].find(y => y.id === 'sted'); s('hvor', 'obs', `Filens position passer ikke med ${y.oplyst}.${flere(sted('afviger').length, n)}`); } else if (sted('passer').length) s('hvor', 'gjort', `Filens position passer med det påståede sted.${flere(sted('passer').length, n)}`); else if (ken) s('hvor', 'gjort', `${F.antal(ken, 'kendetegn er', 'kendetegn er')} noteret.`); else s('hvor', 'mangler', gps ? `Filen har en GPS-position. ${d.sag.paastaaetSted ? 'Sæt det påståede sted på kortet, så de kan sammenlignes.' : 'Skriv, hvor det skulle være taget, så de kan sammenlignes.'}` : 'Filen har ingen position. Brug skilte, bygninger, sol og vejr.');
  const ug = filer.filter(f => c2(f)?.tilstand === 'ugyldig'), us = filer.filter(f => brugt(f).length), met = [...new Set(us.flatMap(brugt))].map(m => (METODER[m] || VIDEOMETODER[m])?.navn).filter(Boolean), mk = d.udsnit.length;
  if (ug.length) s('aendret', 'obs', `Den digitale signatur kan ikke godkendes. Undersøg årsagen.${flere(ug.length, n)}`, ug[0]); else if (us.length) s('aendret', 'gjort', `Set med ${met.slice(0, 3).join(', ')}${met.length > 3 ? ` og ${met.length - 3} mere` : ''}.${mk ? ` ${F.antal(mk, 'markering', 'markeringer')}.` : ''}${flere(us.length, n)}`); else s('aendret', 'mangler', filer.every(f => f.type === 'video') ? 'Se videoen igennem for klip og gentagelser.' : 'Se billedet igennem for rettelser og kopierede områder.');
  const aiC = filer.filter(f => c2(f)?.ai?.length), aiM = filer.filter(f => meta(f)?.ai.length), tj = filer.map(f => optael(d.tjekliste.filter(x => x.fil === f.id), f.type)), beg = tj.filter(x => x.besvaret), v = tj.reduce((a, x) => a + x.mulig + x.dokumenteret, 0);
  if (aiC.length) s('ai', 'obs', `Den digitale signatur nævner generativ AI.${flere(aiC.length, n)}`, aiC[0]); else if (aiM.length) s('ai', 'obs', `Filens oplysninger nævner generativ AI, men de er ikke signeret.${flere(aiM.length, n)}`, aiM[0]); else if (beg.length) s('ai', v ? 'obs' : 'gjort', `Tjeklisten er begyndt: ${beg[0].besvaret} af ${beg[0].ialt} punkter${v ? `, ${F.antal(v, 'mulig fejl', 'mulige fejl')}` : ''}.${flere(beg.length, n)}`); else s('ai', 'mangler', 'Filen nævner ikke AI. Se selv efter fejl med tjeklisten.');
  return ud;
}
