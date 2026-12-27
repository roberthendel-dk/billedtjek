// Samlet vurdering (§16). Rene funktioner. Forslag må kun udspringe af hårde fund; der findes med vilje ingen samlet karakter.
export const DIMENSIONER = { oprindelse: ['Dokumenteret oprindelse', 'Hvor kommer materialet fra, og kan det dokumenteres?'], manipulation: ['Tegn på digital manipulation', 'Er materialet ændret efter optagelsen på en måde, der har betydning?'], ai: ['Tegn på generativ AI', 'Er hele materialet eller en del af det skabt med generativ AI?'], sammenhaeng: ['Overensstemmelse med den påståede sammenhæng', 'Viser materialet det sted, den tid og den hændelse, der hævdes?'] };
export const STATUSSER = { groen: 'Bekræftet', blaa: 'Delvist bekræftet', graa: 'Uafklaret', gul: 'Uoverensstemmelser', orange: 'Stærke indikationer', roed: 'Dokumenteret modstrid eller manipulation', lilla: 'Dokumenteret anvendelse af generativ AI' };
export const KONKLUSIONER = { verificeret: 'Verificeret i den angivne sammenhæng', delvist: 'Delvist verificeret', kanikke: 'Kan ikke verificeres', forkert: 'Autentisk materiale i forkert sammenhæng', mistankemanipulation: 'Mistanke om manipulation', manipuleret: 'Dokumenteret manipulation', mistankeai: 'Mistanke om AI-generering', ai: 'Dokumenteret helt eller delvist AI-genereret' };
// "Bekræftet" skal kunne læses rigtigt i alle fire dimensioner. Ordene er kravets, forklaringen er appens.
export const BETYDNING = {
  oprindelse: { groen: 'Oprindelsen er dokumenteret.', blaa: 'En del af oprindelsen er dokumenteret.' },
  manipulation: { groen: 'Det er bekræftet, at materialet ikke er ændret på en måde, der har betydning.', blaa: 'En del er kontrolleret uden tegn på ændringer.' },
  ai: { groen: 'Det er bekræftet, at materialet ikke er skabt med generativ AI.', blaa: 'En del er kontrolleret uden tegn på generativ AI.' },
  sammenhaeng: { groen: 'Tid, sted og hændelse er bekræftet.', blaa: 'En del af sammenhængen er bekræftet.' },
};
// Lilla handler om generativ AI og hører kun til dér.
export const statusserFor = dim => Object.fromEntries(Object.entries(STATUSSER).filter(([k]) => k !== 'lilla' || dim === 'ai'));
const seneste = (l, f) => l.filter(f).reduce((a, b) => !a || b.tid > a.tid ? b : a, null);
export const aktuel = (vurderinger, dim) => seneste(vurderinger, v => v.art === 'dimension' && v.dimension === dim);
export const konklusion = vurderinger => seneste(vurderinger, v => v.art === 'konklusion');
export const MODSTRID = [['verificeret', 'delvist'], ['verificeret', 'kanikke'], ['verificeret', 'forkert'], ['verificeret', 'manipuleret'], ['verificeret', 'mistankemanipulation'], ['delvist', 'kanikke'], ['mistankemanipulation', 'manipuleret'], ['mistankeai', 'ai']];
export const modstrid = l => MODSTRID.filter(([a, b]) => l.includes(a) && l.includes(b));
const OPTAGET = ['Optaget med digitalt kamera', 'Optaget med kamera og beregnet af flere optagelser'];

// filer: [{ fil, meta, c2pa, sammenhold }]. soegefund: kun dem, der ligger før det påståede tidspunkt.
export function forslag({ filer, soegefund = [] }) {
  const ud = [], f = (regel, dimension, status, fil, tekst, begrundelse, kerne = '') => ud.push({ noegle: [regel, fil || '', kerne].join('|').slice(0, 300), dimension, status, fil: fil || null, tekst, begrundelse });
  for (const { fil, meta, c2pa, sammenhold = [] } of filer) {
    if (c2pa) {
      const t = c2pa.tilstand, hvem = [c2pa.udsteder, c2pa.navn].filter(Boolean).join(', ') || 'en ikke oplyst udsteder', ai = c2pa.aigrad;
      if (t === 'betroet' && ai) f('c2pa-ai', 'ai', 'lilla', fil.id, ai === 'helt' ? 'En gyldig og betroet signatur angiver, at hele materialet er skabt med generativ AI.' : 'En gyldig og betroet signatur angiver, at generativ AI er brugt på en del af materialet.', `Udsteder: ${hvem}.`, ai);
      if (t === 'betroet' && c2pa.led?.some(l => l.rolle !== 'Indsat element' && l.handlinger.some(h => OPTAGET.includes(h.oprindelse)))) f('c2pa-optaget', 'oprindelse', 'blaa', fil.id, 'En gyldig og betroet signatur angiver, at materialet er optaget med et kamera.', `Udsteder: ${hvem}. Signaturen dokumenterer kameraet, ikke at motivet viser det, der hævdes.`);
      if (t === 'gyldig' && ai) f('c2pa-ai-ukendt', 'ai', 'orange', fil.id, 'En signatur fra en udsteder uden for tillidslisten angiver, at generativ AI er brugt.', 'Alle kan lave et certifikat, så oplysningen kan være tilføjet af enhver.', ai);
      if (t === 'ugyldig') f('c2pa-ugyldig', c2pa.kunCertifikat ? 'oprindelse' : 'manipulation', 'gul', fil.id, c2pa.kunCertifikat ? 'Signaturens certifikat kan ikke godkendes, men filens indhold passer til signaturen.' : 'Filens digitale signatur er ugyldig.', 'Undersøg årsagen. En ugyldig signatur er ikke bevis på manipulation og opstår også, når en fil gemmes igen eller komprimeres.');
    }
    if (meta?.ai?.length) f('meta-ai', 'ai', 'orange', fil.id, 'Filens metadata indeholder oplysninger om generativ AI: ' + [...new Set(meta.ai.map(x => x.betyder))].join('. ') + '.', 'Oplysningen er ikke signeret og kan være tilføjet eller ændret af enhver.', meta.ai.map(x => x.felt).join());
    for (const s of sammenhold) if (s.udfald === 'afviger' && ['tid', 'sted'].includes(s.id)) f('meta-' + s.id, 'sammenhaeng', 'gul', fil.id, `${s.titel} i filens metadata afviger fra det oplyste. Oplyst: ${s.oplyst}. I filen: ${s.fundet}.`, s.aarsager?.length ? 'Kan have en naturlig årsag: ' + s.aarsager[0] : 'Metadata kan ændres og skal bekræftes på anden vis.', s.oplyst + s.fundet);
  }
  for (const x of soegefund) if (x.datoOk === true && x.matchOk === true) f('soegefund', 'sammenhaeng', 'roed', x.fil, `Samme materiale er fundet hos ${x.medie}, publiceret før det påståede tidspunkt.`, 'Du har selv bekræftet både publiceringsdatoen og sammenfaldet.', x.id + x.publiceret);
  const orden = ['lilla', 'roed', 'orange', 'gul', 'blaa']; return ud.sort((a, b) => orden.indexOf(a.status) - orden.indexOf(b.status));
}
export const aabneForslag = (alle, vurderinger) => alle.filter(x => !vurderinger.some(v => v.forslag?.includes(x.noegle)));
