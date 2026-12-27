// Den visuelle tjekliste (§10). Hvert punkt har en kort vejledning og en almindelig, naturlig forklaring.
export const SVAR = { ikke: 'Ikke undersøgt', ingen: 'Ingen bemærkninger', mulig: 'Mulig uregelmæssighed', dokumenteret: 'Dokumenteret uoverensstemmelse', irrelevant: 'Ikke relevant' };
export const TJEKLISTE = [
  { id: 'mennesker', navn: 'Mennesker', punkter: [
    ['haender', 'Hænder og fingre', 'Tæl fingre, og følg hver finger til leddet.', 'Bevægelse og overlap kan skjule fingre.'],
    ['taender', 'Tænder', 'Se efter tænder, der flyder sammen eller har skiftende størrelse.', 'Komprimering og lav opløsning udvisker tænder.'],
    ['oejne', 'Øjne og pupiller', 'Sammenlign pupillernes form og spejlingerne i begge øjne.', 'Øjne kan spejle hver sin lyskilde.'],
    ['oerer', 'Ører', 'Sammenlign form, smykker og høreapparater på begge sider.', 'Mange har forskellige ører eller én ørering.'],
    ['hud', 'Hudstruktur', 'Se efter hud, der er glat ét sted og detaljeret et andet.', 'Telefoner udglatter ofte hud automatisk.'],
    ['proportioner', 'Anatomiske proportioner', 'Følg arme, ben og hals hele vejen fra led til led.', 'Vidvinkel strækker kroppe ved billedets kant.'],
    ['ansigter', 'Gentagne ansigter', 'Sammenlign ansigter i baggrunden med hinanden.', 'Familie og tvillinger findes, og små ansigter ligner hinanden.'] ] },
  { id: 'omgivelser', navn: 'Omgivelser', punkter: [
    ['perspektiv', 'Perspektiv', 'Forlæng kanter på gulv, vej og tag, og se, om de mødes samme sted.', 'Objektivet kan krumme linjer, og panoramaer gør det altid.'],
    ['arkitektur', 'Arkitektur', 'Følg søjler, gesimser og trapper fra ende til anden.', 'Ombygninger giver skæve og umage bygninger.'],
    ['vinduer', 'Vinduer og døre', 'Se efter vinduer uden karm, døre uden greb og skiftende rækker.', 'Blændede vinduer og nødudgange kan se forkerte ud.'],
    ['vejmarkeringer', 'Vejmarkeringer', 'Sammenlign striber og pile med landets regler.', 'Slid, vejarbejde og gamle striber kan forvirre.'],
    ['koeretoejer', 'Køretøjer', 'Kontrollér hjul, lygter, spejle og mærke mod en kendt model.', 'Ombyggede biler og sjældne modeller findes.'],
    ['gentagelser', 'Gentagne objekter', 'Se efter ens skyer, træer, sten eller personer.', 'Hegn, facader og ens varer gentager sig naturligt.'],
    ['konstruktioner', 'Ulogiske konstruktioner', 'Følg gelændere, kabler og stole til det sted, de er fastgjort.', 'Noget foran kan skjule forbindelsen.'] ] },
  { id: 'lys', navn: 'Lys og fysik', punkter: [
    ['skygger', 'Skygger', 'Træk linjer fra skyggens spids gennem genstandens top. De bør pege mod samme lyskilde.', 'Ujævnt underlag og flere lamper giver skygger i flere retninger.'],
    ['refleksioner', 'Refleksioner', 'Se, om vand, ruder og blanke flader viser det, der er foran dem.', 'Bølger og buede flader forvrænger.'],
    ['spejle', 'Spejlbilleder', 'Sammenlign spejlbilledet med personen: hår, tøj og stilling.', 'Vinklen kan vise noget, som ikke ses direkte.'],
    ['lyskilder', 'Lyskilder', 'Sammenlign lysets retning og farve på flere personer og ting.', 'Blitz, neonlys og sol kan blandes.'],
    ['tyngdekraft', 'Tyngdekraft', 'Se, om hår, tøj, vand og røg falder og driver samme vej.', 'Vind og bevægelse kan løfte tøj og hår.'],
    ['roeg', 'Røg, ild og vand', 'Se efter ensartede mønstre og flammer, der ikke lyser omgivelserne op.', 'Lang lukkertid gør vand og ild glat.'] ] },
  { id: 'tekst', navn: 'Tekst', punkter: [
    ['stavning', 'Stavning', 'Læs al tekst, også den lille i baggrunden.', 'Rigtige skilte har også stavefejl.'],
    ['vejskilte', 'Vejskilte', 'Sammenlign form, farve og skrifttype med landets skilte.', 'Ældre og midlertidige skilte kan afvige.'],
    ['logoer', 'Logoer', 'Sammenlign med virksomhedens eget logo fra samme periode.', 'Logoer ændres, og kopivarer findes.'],
    ['nummerplader', 'Nummerplader', 'Kontrollér antal tegn, farve og landets opbygning.', 'Prøveplader, gamle plader og ønskeplader ser anderledes ud.'],
    ['bogstaver', 'Bogstaver og symboler', 'Se efter bogstaver, der skifter form eller smelter sammen.', 'Komprimering udvisker små bogstaver.'] ] },
  { id: 'video', navn: 'Video', kunVideo: true, punkter: [
    ['laeber', 'Læbesynkronisering', 'Se på p, b og m. Læberne skal lukke, når lyden høres.', 'Lyd og billede kan være forskudt efter omkodning.'],
    ['ansigtsform', 'Ansigter, der ændrer form', 'Gå billede for billede, når ansigtet drejer eller dækkes.', 'Filtre og kraftig komprimering kan forvrænge.'],
    ['forsvinder', 'Genstande, der forsvinder', 'Følg en genstand, der passerer bag noget andet.', 'Et klip eller tabte billeder kan give samme indtryk.'],
    ['bevaegelser', 'Urealistiske bevægelser', 'Følg fødder mod jorden og hænder mod ting, de rører.', 'Ændret hastighed og stabilisering påvirker bevægelser.'],
    ['baggrunde', 'Skiftende baggrunde', 'Sammenlign baggrunden før og efter en kamerabevægelse.', 'Autofokus og eksponering ændrer sig undervejs.'],
    ['lydbillede', 'Uoverensstemmelser mellem lyd og billede', 'Sammenlign rumklang, trin og råb med det, du ser.', 'Støjreduktion fjerner ofte baggrundslyd.'] ] },
];
export const PUNKTER = Object.fromEntries(TJEKLISTE.flatMap(g => g.punkter.map(p => [p[0], p[1]])));
export const grupper = type => TJEKLISTE.filter(g => !g.kunVideo || type === 'video');
export function optael(poster, type) { const p = grupper(type).flatMap(g => g.punkter.map(x => x[0])), s = Object.fromEntries(Object.keys(SVAR).map(k => [k, 0])); for (const k of p) s[poster.find(x => x.punkt === k)?.svar || 'ikke']++; return { ialt: p.length, besvaret: p.length - s.ikke, ...s }; }
