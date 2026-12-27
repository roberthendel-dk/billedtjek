# Analysemetoder

Teksterne er de samme som i appen og kommer fra `js/analyse/forklaringer.js`. Ingen af metoderne kan alene føre til en konklusion.

## Gråtoner

- **Undersøger:** Billedet vises uden farver, så kun lys og mørke er tilbage.
- **Kig efter:** Kanter, skygger og lysretning, som farverne ellers trækker opmærksomheden væk fra.
- **Kan snyde:** Intet særligt. Visningen lægger ikke noget til.
- **Beviser ikke:** Den kan ikke vise, om billedet er ændret.

## Negativ

- **Undersøger:** Alle farver vendes om, så mørkt bliver lyst.
- **Kig efter:** Detaljer i mørke områder, for eksempel svage kanter omkring et indsat element.
- **Kan snyde:** Almindelige skygger og støj ser usædvanlige ud, når de er vendt om.
- **Beviser ikke:** Den kan ikke vise, om billedet er ændret.

## RGB-kanaler

- **Undersøger:** Viser kun billedets røde, grønne eller blå del.
- **Kig efter:** Områder, der skiller sig ud i én farve, for eksempel en kant, der kun ses i den blå kanal.
- **Kan snyde:** Den blå kanal er næsten altid mest støjfyldt. Farvet lys giver store forskelle mellem kanalerne.
- **Beviser ikke:** En forskel mellem kanalerne er ikke i sig selv tegn på manipulation.

## Kontrast og gamma

- **Undersøger:** Ændrer lysstyrke, kontrast og gamma i visningen. Filen ændres ikke.
- **Kig efter:** Skjulte detaljer i meget mørke eller lyse områder, for eksempel skilte, ansigter eller spor efter penselstrøg.
- **Kan snyde:** Kraftig kontrast fremhæver komprimering og støj, som kan ligne spor efter redigering.
- **Beviser ikke:** Den kan ikke genskabe detaljer, der er brændt helt ud eller helt sorte.

## Error Level Analysis

- **Undersøger:** Billedet gemmes igen som JPEG. Visningen er forskellen mellem de to udgaver.
- **Kig efter:** Sammenlign ens flader med ens flader og kanter med kanter. Et område, der lyser anderledes end tilsvarende områder, bør undersøges nærmere.
- **Kan snyde:** Skarpe kanter, tekst og stærke farver lyser altid mere. Billeder, der er gemt mange gange eller nedskaleret, viser næsten ingenting.
- **Beviser ikke:** Den beviser hverken, at billedet er manipuleret, eller at det er ægte.

## Støj

- **Undersøger:** Fjerner motivet og viser den fine støj, som kameraets sensor og komprimeringen efterlader.
- **Kig efter:** Et område med tydeligt mere eller mindre støj end omgivelserne, især hvis grænsen følger et objekt.
- **Kan snyde:** Mørke områder har mere støj end lyse. Telefoner fjerner støj forskelligt i himmel, hud og detaljer. Uskarp baggrund har altid mindre.
- **Beviser ikke:** Forskelle i støj viser ikke, hvad der er ændret, eller om noget er ændret.

## Kanter

- **Undersøger:** Fremhæver steder, hvor lyset skifter brat.
- **Kig efter:** Unaturligt skarpe eller bløde omrids i forhold til andre ting i samme afstand.
- **Kan snyde:** Dybdeskarphed, bevægelse og kameraets egen skarphed giver store naturlige forskelle.
- **Beviser ikke:** En skarp kant dokumenterer ikke, at noget er indsat.

## Lokal komprimering

- **Undersøger:** Gemmer billedet ved mange kvaliteter og finder områder, der passer usædvanligt godt til en lavere kvalitet end resten.
- **Kig efter:** Et sammenhængende lyst område med form som en genstand. Det kan være hentet fra et billede, der tidligere er gemt i lavere kvalitet.
- **Kan snyde:** Ensartede flader, gentagne mønstre og forstørrede billeder kan give udslag. Et indsat element ses kun, hvis det ligger præcist i filens 8 × 8-gitter, hvilket sjældent sker.
- **Beviser ikke:** Et mørkt kort betyder ikke, at billedet er uændret.

## Kopierede områder

- **Undersøger:** Leder efter områder, der går igen et andet sted i samme billede.
- **Kig efter:** Par, hvor små tilfældige detaljer er ens, for eksempel de samme sten, blade eller skypletter.
- **Kan snyde:** Vinduer, mursten, hegn, tekst og andre mønstre er ens af natur og giver ofte fund.
- **Beviser ikke:** Den finder ikke kopier, der er drejet, spejlet, skaleret eller kraftigt ændret, og siger ikke, hvorfor noget er ens.

## Histogram

- **Undersøger:** Tæller, hvor mange pixels der har hver lysstyrke fra 0 til 255.
- **Kig efter:** Huller og takker som en kam tyder på, at lys eller kontrast er justeret. Høje søjler yderst betyder, at detaljer er gået tabt.
- **Kan snyde:** Kameraer og telefoner justerer selv billedet, før det gemmes, og kan give samme mønster.
- **Beviser ikke:** Det viser ikke, hvad der er justeret, eller om det ændrer motivets betydning.

## Pixelinspektion

- **Undersøger:** Viser de præcise farveværdier i et punkt og de nærmeste pixels.
- **Kig efter:** Helt ens pixels, hvor man ville vente variation, eller en kant, der skifter fra den ene pixel til den næste.
- **Kan snyde:** Komprimering gør naboer i 8 × 8-felter ens. Udbrændte områder er altid helt ens.
- **Beviser ikke:** Enkelte pixels kan ikke vise, om et billede er ægte.

## Sammenlign to billeder

- **Undersøger:** Lægger to billeder fra undersøgelsen oven på hinanden og måler, hvor meget de ligner.
- **Kig efter:** Træk i skillelinjen, og se efter ting, der mangler, er tilføjet eller beskåret.
- **Kan snyde:** Forskellig komprimering, farver og størrelse giver små forskelle. Kraftig beskæring kan få to udgaver af samme billede til at ligne forskellige billeder.
- **Beviser ikke:** Den viser ikke, hvilken udgave der er den oprindelige.

## Læs tekst

- **Undersøger:** Genkender trykt tekst på dansk og engelsk. Alt foregår i din browser.
- **Kig efter:** Markér ét skilt eller én linje ad gangen. Ret altid teksten mod billedet, før du bruger den.
- **Kan snyde:** Skrå, slørede og små skilte læses ofte forkert. 0 og O, 1 og I og 5 og S forveksles let.
- **Beviser ikke:** En læst tekst dokumenterer ikke, hvor billedet er taget. Skilte kan være ændret eller AI-genererede.

## Kontaktark (video)

- **Undersøger:** Henter billeder fra videoen med faste mellemrum og viser dem samlet med tidskoder.
- **Kig efter:** Steder, hvor lys, vejr, tøj eller omgivelser ikke hænger sammen, og billeder med skilte eller bygninger, der kan bruges til at finde stedet.
- **Kan snyde:** Korte klip kan ligge mellem to billeder og blive overset. Vælg et mindre interval, hvis du er i tvivl.
- **Beviser ikke:** Det viser ikke, om videoen er klippet, eller om alt er optaget samme sted.

## Sceneskift og gentagelser (video)

- **Undersøger:** Sammenligner hvert billede med det forrige og leder efter spring, stillestående billede og forløb, der kommer igen.
- **Kig efter:** Et spring midt i noget, der skulle være én optagelse, eller et forløb, der bruges to gange for at gøre en hændelse længere.
- **Kan snyde:** Blitz, eksplosioner og hurtige bevægelser kan ligne klip. Bløde overgange og klip mellem ens billeder overses. Faste kameraer giver mange ens billeder.
- **Beviser ikke:** Et klip betyder ikke, at videoen er manipuleret. Uden fund kan den stadig være klippet.

## Forskel til forrige billede (video)

- **Undersøger:** Viser, hvad der har ændret sig siden det forrige billede. Forskellen er forstærket seks gange.
- **Kig efter:** Bevægelse, der stopper ved en unaturlig kant, eller et område, der står helt stille, mens resten bevæger sig.
- **Kan snyde:** Komprimering får felter til at flimre, især lige efter et nøglebillede. Et rystende kamera får alt til at lyse.
- **Beviser ikke:** Den viser ikke, hvorfor noget har ændret sig.

## Lydbølge (video)

- **Undersøger:** Viser, hvor kraftig lyden er gennem hele videoen.
- **Kig efter:** Pludselig stilhed, spring i baggrundsstøjen eller lyd, der ikke passer med et tydeligt klip i billedet.
- **Kan snyde:** Telefoner skruer selv op og ned for lyden. Mange videoer på sociale medier har fået lyden udskiftet eller fjernet noget af den.
- **Beviser ikke:** Den viser ikke, om lyden er ægte, eller hvem der taler.

## Sol og vejr

- **Undersøger:** Beregner solens retning, højde og skyggeretning for et sted og et tidspunkt og henter vejret fra DMI eller Open-Meteo.
- **Kig efter:** Sammenlign skyggernes retning med vejens retning på kortet, og se efter våd vej, skyer og vindens retning i flag og træer.
- **Kan snyde:** Forkert tidszone, bakker, bygninger og lokale byger. Målestationen kan ligge langt væk, og modeldata dækker flere kilometer.
- **Beviser ikke:** Samme lys og vejr findes mange dage om året. Et match gør en påstand mulig, ikke sikker.

## AI-detektion og vurdering

- **Ingen lokal AI-detektor.** Begrundelsen står i `00-beslutninger.md`, B-06.
- **Manglende oplysninger om AI** i metadata, signatur eller vandmærke viser ikke, at materialet er ægte.
- **Detektorer** noteres med modellens rå resultat i dens egen skala. Et tal er ikke sandsynligheden for, at billedet er AI, og flere resultater regnes ikke sammen.
- **Tjeklisten** er iagttagelser. Hvert punkt har en almindelig, naturlig forklaring.
- **Svar fra AI-assistenter** er maskinelle vurderinger. En sprogmodel kan opfinde detaljer.
- **Forslag til vurderingen** kommer kun fra signaturer, metadata og søgefund, som brugeren selv har bekræftet.

## Teknisk grundlag

- **Sol:** SunCalc 2, kontrolleret mod NOAA's formler. Højden er korrigeret for lysets brydning.

- **ELA:** JPEG gemmes igen med MozJPEG, standardtabeller og samme farveopløsning som filen. Forskellen ganges med forstærkningen.
- **Støj:** lysstyrken minus medianen af 3 × 3 pixels. Kortet viser gennemsnittet i felter på 16 × 16.
- **Kanter:** Sobel-filter.
- **Lokal komprimering:** JPEG ghosts. H. Farid, *Exposing Digital Forgeries from JPEG Ghosts*, IEEE Transactions on Information Forensics and Security, 2009.
- **Kopierede områder:** blokparring på 16 × 16 pixels med efterprøvning af hver forskydning.
- **Perceptuel hash:** cosinustransformation af 32 × 32 gråtoner, 63 bit. Afstand 0 er ens.
- **Tekst:** Tesseract 7 med danske og engelske sprogdata.
