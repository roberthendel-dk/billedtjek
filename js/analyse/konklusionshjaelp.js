// Hjælp til at konkludere. Rene funktioner. Udkastet bygger kun på hårde fund og på det, brugeren selv har vurderet.
// Pixelanalyser, tjekliste, detektorer og AI-svar vises som svage tegn og kan aldrig ændre udkastet. Der er med vilje ingen score.
import { KONKLUSIONER } from './vurdering.js';
const POSITIV = ['groen', 'blaa'];

// Står det påståede sted i den læste tekst? Kun ord på mindst fire bogstaver.
export const stedITekst = (sted, tekst) => { const t = (tekst || '').toLowerCase(); return (sted || '').split(/[^\p{L}]+/u).filter(o => o.length > 3).find(o => t.includes(o.toLowerCase())) || null; };
// Det, brugeren selv har noteret, der taler for eller imod stedet, tiden eller hændelsen.
export function egneFund(s) { const k = u => s.steder.filter(x => x.art === 'kendetegn' && x.udfald === u).map(x => ({ tekst: `Kendetegn ${u === 'passer' ? 'passer' : 'passer ikke'} med stedet: ${x.beskrivelse}.` })), p = c => s.poster.filter(x => !x.maskinel && x.kategori === c).map(x => ({ id: x.id, tekst: x.tekst })); return { for: [...k('passer'), ...p('bekraeftet')], imod: [...k('afviger'), ...p('uoverensstemmelse')] }; }

// s: { forslag: ikke afviste forslag, status: { dimension: brugerens status }, ... } fra samlSag().
export function udkast(s) {
  const st = s.status, haard = r => s.forslag.filter(x => x.noegle.startsWith(r + '|')), hvorfor = [], k = [], ai = haard('c2pa-ai'), aiSvag = [...haard('c2pa-ai-ukendt'), ...haard('meta-ai')], gammel = haard('soegefund'), afv = [...haard('meta-tid'), ...haard('meta-sted')], egen = (dim, t) => hvorfor.push(`Du har vurderet ${t}.`);
  // Brugerens egen vurdering går altid forud for appens forslag.
  if (st.ai ? st.ai === 'lilla' : ai.length) { k.push('ai'); st.ai ? egen('ai', 'brugen af generativ AI som dokumenteret') : hvorfor.push(ai[0].tekst); }
  else if (st.ai ? ['orange', 'gul', 'roed'].includes(st.ai) : aiSvag.length) { k.push('mistankeai'); st.ai ? egen('ai', 'at der er tegn på generativ AI') : hvorfor.push(`${aiSvag[0].tekst} Det er ikke dokumentation.`); }
  if (st.manipulation === 'roed') { k.push('manipuleret'); egen('manipulation', 'manipulation som dokumenteret'); } else if (st.manipulation === 'orange') { k.push('mistankemanipulation'); egen('manipulation', 'at der er stærke tegn på manipulation'); }
  const forkert = st.sammenhaeng ? st.sammenhaeng === 'roed' : gammel.length > 0;
  if (forkert) { if (!k.length) k.push('forkert'); hvorfor.push(gammel.length ? gammel[0].tekst : 'Du har vurderet, at materialet ikke passer med den påståede sammenhæng.'); if (k[0] !== 'forkert') hvorfor.push('“Autentisk materiale i forkert sammenhæng” er ikke med, fordi materialet i så fald skal være autentisk.'); }
  if (k.length) return { konklusioner: k, hvorfor, klar: true, filer: [...new Set([...(st.ai ? [] : ai.length ? ai : aiSvag), ...(st.sammenhaeng ? [] : gammel)].map(x => x.fil).filter(Boolean))] };
  const o = st.oprindelse || (haard('c2pa-optaget').length ? 'blaa' : null), eg = egneFund(s), sm = st.sammenhaeng || (afv.length || eg.imod.length ? 'gul' : eg.for.length ? 'blaa' : null), m = st.manipulation || (haard('c2pa-ugyldig').some(x => x.dimension === 'manipulation') ? 'gul' : null), uens = [['oprindelse', st.oprindelse || (s.forslag.some(x => x.dimension === 'oprindelse' && x.status === 'gul') ? 'gul' : null)], ['manipulation', m], ['sammenhaeng', sm]].filter(([, x]) => ['gul', 'orange', 'roed'].includes(x));
  if (uens.length) { const t = [...afv, ...haard('c2pa-ugyldig')].filter(x => !st[x.dimension]); return { konklusioner: ['kanikke'], hvorfor: [...t.map(x => x.tekst), ...(t.length ? [] : !st.sammenhaeng && eg.imod.length ? eg.imod.slice(0, 3).map(x => x.tekst) : ['Du har noteret uoverensstemmelser, som ikke er forklaret.']), 'Så længe uoverensstemmelsen ikke er forklaret, kan materialet ikke verificeres.'], klar: false }; }
  if (o === 'groen' && sm === 'groen' && POSITIV.includes(m) && POSITIV.includes(st.ai)) return { konklusioner: ['verificeret'], hvorfor: ['Du har bekræftet både oprindelsen og sammenhængen, og du har ikke fundet tegn på manipulation eller AI.'], klar: true };
  if (POSITIV.includes(o) || POSITIV.includes(sm)) return { konklusioner: ['delvist'], hvorfor: [...(st.sammenhaeng ? [] : eg.for.slice(0, 3).map(x => x.tekst)), st.oprindelse || st.sammenhaeng || eg.for.length ? 'Du har bekræftet en del af oprindelsen eller sammenhængen, men ikke det hele.' : haard('c2pa-optaget')[0].tekst + ' Det viser ikke, hvor eller hvornår.'], klar: true };
  return { konklusioner: ['kanikke'], hvorfor: ['Der er endnu ikke noget, der dokumenterer oprindelsen eller sammenhængen.'], klar: false };
}

// Fund delt i for, imod og svage tegn. Rækkefølgen siger ikke noget om styrken.
export function vaegt(s) {
  const ud = { for: [], imod: [], svag: [] }, ind = (k, tekst, rute, fil, note) => { if (!ud[k].some(x => x.tekst === tekst && x.fil === fil)) ud[k].push({ tekst, rute, fil: fil || null, note }); };
  for (const x of s.forslag) ind(x.status === 'blaa' ? 'for' : 'imod', x.tekst, x.noegle.startsWith('soegefund|') ? 'billedsoegning' : 'metadata', x.fil, x.begrundelse);
  for (const { fil, sammenhold } of s.filer) for (const x of sammenhold) { if (['tid', 'sted'].includes(x.id) && x.udfald === 'passer') ind('for', `${x.titel} i filens metadata passer med det oplyste.`, 'metadata', fil.id, 'Metadata kan ændres og er ikke bevis i sig selv.'); if (['modtaget', 'fremtid', 'gpstid'].includes(x.id) && x.udfald === 'afviger') ind('imod', x.tekst, 'metadata', fil.id, x.aarsager[0]); if (x.udfald === 'maaske') ind('svag', x.tekst, 'metadata', fil.id, x.aarsager[0]); }
  for (const x of s.steder) if (x.art === 'kendetegn' && ['passer', 'afviger'].includes(x.udfald)) ind(x.udfald === 'passer' ? 'for' : 'imod', `Kendetegn ${x.udfald === 'passer' ? 'passer' : 'passer ikke'} med stedet: ${x.beskrivelse}`, 'geolokation', x.fil, 'Noteret af dig');
  for (const x of s.gamle) if (!(x.datoOk && x.matchOk)) ind('svag', `Et fund hos ${x.medie} er ældre end det påståede tidspunkt, men dato og sammenfald er ikke bekræftet.`, 'billedsoegning', x.fil, 'Kontrollér begge dele, og sæt fluebenene.');
  // Det, der allerede står der fra filen, skal ikke gentages, når brugeren også har gemt det i journalen.
  const kendt = p => p.kategori === 'uoverensstemmelse' && s.filer.some(x => x.fil.id === p.fil && x.sammenhold.some(y => y.udfald !== 'ukendt' && p.tekst?.includes(y.fundet) && p.tekst.startsWith(y.titel)));
  for (const p of s.poster) { if (p.maskinel || p.kategori === 'ai') ind('svag', p.tekst, 'journal', p.fil, 'Maskinel vurdering'); else if (p.kategori === 'bekraeftet') ind('for', p.tekst, 'journal', p.fil, 'Noteret af dig'); else if (p.kategori === 'uoverensstemmelse' && !kendt(p)) ind('imod', p.tekst, 'journal', p.fil, 'Noteret af dig'); }
  for (const x of s.tjekliste) if (x.mulig + x.dokumenteret) ind('svag', `Tjeklisten har ${x.mulig + x.dokumenteret} ${x.mulig + x.dokumenteret === 1 ? 'mulig fejl' : 'mulige fejl'}.`, 'aidetektion', x.fil, 'Kan have naturlige forklaringer.');
  for (const x of s.autofund || []) { const o = stedITekst(s.sag.paastaaetSted, x.tekst); if (o) ind('for', `Teksten i filen nævner “${o}”, som kilden har oplyst som sted.`, 'geolokation', x.fil, 'Læst af appen. Kontrollér teksten.'); if (x.klip) ind('svag', `Videoen har ${x.klip === 1 ? 'et muligt klip' : `${x.klip} mulige klip`}.`, 'videoanalyse', x.fil, 'Spørg kilden, om videoen er klippet.'); }
  if (s.detektorer) ind('svag', `${s.detektorer === 1 ? 'Et resultat' : s.detektorer + ' resultater'} fra AI-detektorer er noteret.`, 'aidetektion', null, 'Detektorer tager ofte fejl.');
  return ud;
}

// Det, der mangler, i den rækkefølge det normalt giver mest. Tom liste betyder, at grundlaget er til stede, ikke at påstanden er sand.
export function mangler(s) {
  const st = s.status, ud = [], m = (id, tekst, hvorfor, rute, fil) => ud.push({ id, tekst, hvorfor, rute, fil: fil || null }), alle = (id, u) => s.filer.some(x => x.sammenhold.some(y => y.id === id && y.udfald === u)), t = s.sag.paastaaetTid;
  const p = [!s.sag.paastand && 'hvad det skal vise', (!t || t.praecision === 'ukendt') && 'hvornår', !s.sag.paastaaetSted && 'hvor']; if (p.some(Boolean)) m('paastand', `Skriv, ${p.filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' og $1')} ifølge kilden.`, 'Uden en påstand er der ikke noget at holde fundene op mod.', 'ret');
  if (!s.fortrolig && s.soegt.length < 2 && !s.antalFund) m('foer', s.soegt.length ? 'Søg også hos en anden tjeneste.' : 'Søg efter ældre udgaver hos mindst to tjenester.', 'Gamle billeder i en ny sammenhæng er en af de mest almindelige fejl.', 'billedsoegning');
  if (s.gamle.some(x => !(x.datoOk && x.matchOk))) m('gammelt', 'Kontrollér dato og sammenfald i det ældre fund.', 'Først derefter kan det bruges som dokumentation.', 'billedsoegning');
  if (s.usigneret.length) m('signatur', 'Undersøg filens digitale signatur.', 'Den kan være den stærkeste dokumentation for kamera eller AI.', 'metadata', s.usigneret[0]);
  if (!POSITIV.includes(st.oprindelse)) m('oprindelse', 'Få bekræftet, hvem der har optaget det.', 'Tal med fotografen, og bed om originalfilen.', null);
  if (st.sammenhaeng !== 'groen') {
    if (alle('tid', 'afviger')) m('tid', 'Find ud af, hvorfor filens tidspunkt afviger.', 'Spørg om kameraets ur, og om filen er redigeret.', 'metadata'); else if (!alle('tid', 'passer') && st.sammenhaeng !== 'blaa') m('tid', 'Find noget, der viser, hvornår det er taget.', 'Skygger, vejr, begivenheder eller vidner.', 'geolokation');
    if (!s.steder.some(x => x.art === 'kendetegn' && x.udfald === 'passer') && st.sammenhaeng !== 'blaa') m('sted', alle('sted', 'passer') ? 'Bekræft stedet ud fra det, man kan se.' : 'Find mindst ét kendetegn, der viser stedet.', alle('sted', 'passer') ? 'GPS i filen kan være ændret.' : 'Sammenlign skilte, bygninger og terræn med kort og gadebilleder.', 'geolokation');
  }
  const us = s.useteFiler; if (us.length && !st.manipulation) m('aendret', us[0].type === 'video' ? 'Se videoen igennem for klip.' : 'Se billedet igennem for ændringer.', s.filer.length > 1 ? `Gælder ${us.length} af ${s.filer.length} filer.` : 'Ser du ikke noget, er det heller ikke bevis for, at intet er ændret.', us[0].type === 'video' ? 'videoanalyse' : 'billedanalyse', us[0].id);
  if (!st.ai && !s.tjekliste.length && !s.forslag.some(x => x.dimension === 'ai')) m('ai', 'Se efter fejl, som er typiske for AI.', 'Brug tjeklisten.', 'aidetektion');
  if (s.uafklaret) m('uafklaret', `Afklar ${s.uafklaret === 1 ? 'det uafklarede spørgsmål' : `de ${s.uafklaret} uafklarede spørgsmål`} i journalen.`, '', 'journal');
  return ud;
}

// Åbne spørgsmål, så kilden ikke får svaret foræret.
export function kildespoergsmaal(s) {
  const t = s.sag.paastaaetTid, meta = s.filer.map(x => x.meta).filter(Boolean), afv = s.filer.some(x => x.sammenhold.some(y => ['tid', 'sted'].includes(y.id) && y.udfald === 'afviger')), it = s.video ? 'videoen' : 'billedet', q = [], ud = `${s.video ? 'Er videoen' : 'Er billedet'} klippet, beskåret eller ændret, eller er der brugt AI?`;
  q.push(s.fotograf ? `Hvor kender du fotografen fra, og hvordan har du fået ${it}?` : `Har du selv taget ${it}? Hvis ikke, hvem har så?`, !t || t.praecision !== 'praecis' || afv ? 'Hvornår er det taget? Hvordan ved du det?' : 'Hvordan ved du, hvornår det er taget?', 'Hvor præcis stod du, og hvilken vej vendte kameraet?', 'Hvad skete der lige før og lige efter?');
  if (!s.filer.some(x => x.fil.materiale === 'original') || !meta.some(m => m.norm?.kamera)) q.push('Kan du sende originalfilen direkte fra telefonen eller kameraet, for eksempel på mail som vedhæftet fil?');
  q.push(`Har du andre billeder eller videoer fra samme situation?`, s.video ? ud : ud.replace('klippet, ', '')); if (s.gamle.length || !s.antalFund) q.push(`Har ${it} været delt eller vist offentligt før?`); q.push(`Må vi bruge ${it}, og hvem skal krediteres?`); return q;
}

// Advarsler ved den konklusion, brugeren er ved at vælge. De spærrer ikke.
export function advarsler(valgt, s) {
  const st = s.status, ud = [], f = r => s.forslag.some(x => x.noegle.startsWith(r + '|')), imod = s.forslag.filter(x => x.status !== 'blaa' && !st[x.dimension]), id = new Set(mangler(s).map(x => x.id)), navn = k => `“${KONKLUSIONER[k]}”`;
  if (valgt.includes('verificeret')) { const l = [id.has('oprindelse') && 'hvem der har optaget det', (id.has('tid') || st.sammenhaeng !== 'groen') && 'tid og sted', id.has('foer') && 'om det er brugt før']; if (l.some(Boolean)) ud.push(`${navn('verificeret')} kræver, at alt er bekræftet. Det er endnu ikke afklaret, ${l.filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' og $1')}.`); }
  if (['verificeret', 'delvist'].some(k => valgt.includes(k)) && imod.length) ud.push(`${imod.length === 1 ? 'Et fund taler' : `${imod.length} fund taler`} imod. Tag stilling til ${imod.length === 1 ? 'det' : 'dem'} først: ${imod[0].tekst}`);
  if (valgt.includes('delvist') && !POSITIV.includes(st.oprindelse) && !POSITIV.includes(st.sammenhaeng) && !f('c2pa-optaget') && !egneFund(s).for.length) ud.push(`${navn('delvist')} kræver, at mindst én del er bekræftet. Hverken oprindelse eller sammenhæng er det endnu.`);
  if (valgt.includes('ai') && st.ai !== 'lilla' && !f('c2pa-ai')) ud.push(`Der er ikke noteret dokumentation for AI. Uden den er det ${navn('mistankeai')}.`);
  if (valgt.includes('manipuleret') && st.manipulation !== 'roed') ud.push(`Der er ikke noteret dokumentation for manipulation. Uden den er det ${navn('mistankemanipulation')}.`);
  if (valgt.includes('forkert')) { if (st.sammenhaeng !== 'roed' && !f('soegefund')) ud.push(`Der er ikke noteret dokumentation for, at sammenhængen er forkert.`); if (['ai', 'mistankeai', 'manipuleret', 'mistankemanipulation'].some(k => valgt.includes(k))) ud.push(`${navn('forkert')} siger, at materialet er autentisk. Det passer ikke sammen med manipulation eller AI.`); }
  return ud;
}

// Formuleringer til artiklen. Kantede parenteser skal brugeren udfylde.
export function formulering(k, video) {
  const B = video ? 'Videoen' : 'Billedet', b = video ? 'videoen' : 'billedet', T = {
    verificeret: [`Vi har kontrolleret ${b}. Det er optaget [sted] [tidspunkt] og viser [hændelse].`, 'Skriv, hvordan det er kontrolleret, hvis påstanden er omstridt.'], delvist: [`Vi har bekræftet [det, der er bekræftet], men ikke [det, der mangler].`, `Skriv ikke, at ${b} er ægte. Skriv, hvad der er bekræftet.`],
    kanikke: [`Det er ikke lykkedes os at bekræfte, hvor og hvornår ${b} er optaget.`, `Skriv ikke, at ${b} er falsk. Manglende bekræftelse er ikke bevis. Overvej, om ${b} skal bruges.`], forkert: [`${B} viser ikke [det, der hævdes]. ${B} blev offentliggjort allerede [dato] hos [medie].`, `Skriv ikke, at ${b} er manipuleret. Det er sammenhængen, der er forkert.`],
    mistankemanipulation: [`Der er tegn på, at ${b} kan være ændret. Det er ikke endeligt afklaret.`, `Skriv ikke, at ${b} er manipuleret.`], manipuleret: [`${B} er ændret. [Hvad er ændret?] Det fremgår af [dokumentation].`, 'Skriv ikke, hvem der har gjort det, eller hvorfor, uden selvstændig dokumentation.'],
    mistankeai: [`Der er tegn på, at ${b} kan være lavet med kunstig intelligens. Det er ikke endeligt afklaret.`, `Skriv ikke, at ${b} er AI-genereret, og angiv ikke en procent fra en detektor.`], ai: [`${B} er helt eller delvist lavet med kunstig intelligens. Det fremgår af [dokumentation].`, 'Skriv, om det gælder det hele eller kun en del.'] };
  return { skriv: T[k][0], undgaa: T[k][1] };
}
export const overskrift = u => u.klar ? u.konklusioner.map(k => KONKLUSIONER[k]).join(' og ') : 'Endnu kan materialet ikke verificeres';
