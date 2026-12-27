# Testplan og testrapport

Status er **bestået**, **ikke bestået** eller **ikke gennemført** med årsag.

## Udført i fase 0

| Test | Status |
|---|---|
| 16 lokale prøver i Chromium 159 med kendt facit | Bestået |
| Ingen eksterne kald under de lokale prøver | Bestået |
| Spærring for netkald fra side, worker og blob-worker | Bestået, når CSP og service worker bruges sammen |
| Dansk tekst i PDF kan læses maskinelt | Bestået |
| Skitser i lys og mørk visning ved 1440 px og lys ved 1024 px | Bestået, intet vandret overløb |
| Firefox | Ikke gennemført, browseren kunne ikke hentes |
| Safari på Mac og iPad | Ikke gennemført, kræver rigtig enhed |
| Udgivet GitHub Pages | Bestået af brugeren 27.12.2026 i Chrome 154 på Mac, se B-37 |
| Open-Meteo og DMI fra browser | Bestået af brugeren 27.12.2026 i Chrome 154 på Mac |
| Gyldig og betroet C2PA-signatur | Ikke gennemført, testfil mangler |
| Rigtige kamerabilleder | Ikke gennemført, testfilerne er syntetiske |

## Udført i fase 1

Kørt i Chromium 159 med `test/browser.mjs`: **37 af 37 bestået**, heraf 15 test af programlogikken i `test.html`.

| Område | Status |
|---|---|
| 13 filer i 11 formater, herunder afkortet fil og webside gemt som JPG | Bestået |
| Data findes efter genindlæsning, original gemmes ikke uden valg | Bestået |
| Forkert original afvises på SHA-256 | Bestået |
| Datoer, usikre tidspunkter, ugyldige links og HTML i tekstfelter | Bestået |
| Journal med rettelser. Ingen kildenavne eller filnavne i automatiske poster | Bestået |
| Samme undersøgelse åben i to faner | Bestået |
| Eksport, import som kopi, erstat og tre slags ødelagte filer | Bestået |
| Midlertidig undersøgelse skriver intet til disken | Bestået |
| Fortrolig tilstand spærrer kald fra side og worker | Bestået |
| Sletning og Ryd alle data rører ikke andre apps | Bestået |
| Offline efter første besøg | Bestået |
| Intet vandret overløb ved 1024, 820 og 390 px | Bestået |
| Fuldt browserlager | Ikke gennemført, kan ikke fremkaldes pålideligt her |
| Video på 734 MB: fingeraftryk svarer til `sha256sum`, ca. 7 sekunder | Bestået, engangsprøve uden for testscriptet |
| Afbrydelse midt i en analyse og ny kørsel | Bestået, engangsprøve uden for testscriptet |
| Skærmlæser | Ikke gennemført, kræver manuel prøve |
| Firefox, Safari og GitHub Pages | Ikke gennemført, se nedenfor |

## Udført i fase 2

Kørt i Chromium 159: **58 af 58 bestået**, heraf 33 test af programlogikken.

| Område | Status |
|---|---|
| Metadata skrevet med ExifTool 13.71 læses ens (kamera, objektiv, tid, GPS, IPTC, XMP) | Bestået |
| Rigtigt iPhone 13-billede svarer til ExifTool | Bestået |
| Video med Apple-metadata: tid med zone, GPS og model | Bestået på fil lavet med FFmpeg |
| Tidszoner, sommertid, marginer, afstand, fotograf, modtagelse, kameraets ur mod GPS | Bestået |
| Indlejret miniature med sorte kanter og miniature af et andet udsnit | Bestået |
| Alle fem C2PA-tilstande samt AI helt og delvist | Bestået |
| Rigtige signerede filer fra Adobe, uden eksterne kald | Bestået |
| Eksport og import med analyser, afvisning af ugyldige analyser | Bestået |
| Signatur fra en udsteder på C2PA's nuværende liste | Ikke gennemført, testfil mangler |
| Metadata fra rigtige Canon-, Nikon-, Sony- og Android-filer | Ikke gennemført, testfiler mangler |
| Rigtige iPhone-videoer | Ikke gennemført, testfil mangler |

## Udført i fase 3

Kørt i Chromium 159: **71 af 71 bestået**, heraf 40 test af programlogikken.

| Område | Status |
|---|---|
| Kopieret område findes inden for 16 pixels. Ingen fund i tre rigtige, uændrede fotos | Bestået |
| Område gemt i kvalitet 56 findes i en fil gemt i kvalitet 90 | Bestået |
| EXIF-drejning i alle otte retninger | Bestået |
| Perceptuel hash: skaleret, spejlvendt og andet motiv | Bestået |
| ELA giver et fast fingeraftryk | Bestået i Chromium. Afprøves i andre browsere med `test.html` |
| Zoom, panorering, skillelinje, markering, note, udsnit i fuld størrelse | Bestået |
| Afbryd og ny kørsel | Bestået |
| Tekstgenkendelse på dansk, samtykke før søgning, spærring i fortrolig tilstand | Bestået |
| 48 megapixel | Bestået, engangsprøve |
| Tekst på rigtige skilte i fotos | Ikke gennemført, testbilleder mangler |
| Rigtige manipulerede pressefotos | Ikke gennemført, kun egne testbilleder med kendt facit |
| Berøring med to fingre på iPad | Ikke gennemført, kræver rigtig enhed |

## Udført i fase 4

Alle 88 automatiske prøver bestod i Chromium 159. De fire tjenester er efterlignet af en lokal server i testen.

| Prøve | Resultat |
|---|---|
| Intet kald før klik og ja, og afvisning sender intet | Bestået |
| Kun de godkendte tjenester kan nås, workers aldrig | Bestået |
| Søgebilledet har ingen metadata og neutralt navn | Bestået |
| Fund sorteres, og et fund før påstået tid opdages | Bestået |
| Sol på fire steder og tidspunkter mod NOAA's formler | Bestået, højst 0,15° forskel |
| Sommer- og vintertid, polarnat og midnatssol | Bestået |
| Valg af DMI-måling og Open-Meteo-time | Bestået |
| Kort, stedssøgning, positioner og kendetegn | Bestået |
| Eksport uden nøgle og tilladelser, import og sletning | Bestået |
| Fortrolig tilstand spærrer alt nyt, men solen beregnes | Bestået |
| Rigtige kortfliser på den udgivne side | Bestået 27.12.2026 i en cloudbrowser |
| Rigtige DMI-målinger gennem appen på den udgivne side | Bestået 27.12.2026: Næstved 21.06.2024 kl. 13.15, station Brandelev, 6,8 km væk |
| Stedssøgning mod den rigtige Nominatim | Ikke bestået i cloudbrowseren. Tjenesten afviste den, også uden om appen (fejl 629). Skal prøves fra en almindelig browser |
| Open-Meteo gennem appen | Ikke gennemført mod den rigtige tjeneste. Prøvesiden er bestået |
| Tab mellem dato, klokkeslæt og tidszone | Bestået, efter at en fejl fundet på den udgivne side blev rettet |
| Indsættelse af billede hos TinEye og Yandex | Bestået af brugeren 27.12.2026 |
| Indsættelse af billede hos Google og Bing | Ikke bestået. Ændret til en fil i fase 5, se B-47 |
| Open-Meteo med betalt nøgle | Ikke gennemført, kun adressen er kontrolleret |

## Udført i fase 5

Alle 99 automatiske prøver bestod i Chromium 159.

| Prøve | Resultat |
|---|---|
| Trin på ét billede, tidskoder og kontrol af det viste billede | Bestået for MP4 og WebM |
| Variabel billedfrekvens: næste billede efter 1,0 er 1,2 sekunder | Bestået |
| Sceneskift ved 2,0 og 4,0 sekunder | Bestået |
| Forløb på 3 sekunder, der går igen efter 6 sekunder | Bestået |
| Kontaktark, eget interval, loft og hentning som billede | Bestået |
| Enkeltbillede svarer til FFmpegs billede nr. 52 og ikke til naboerne | Bestået |
| Lydspor hentet uden omkodning: samme kontrolsum som i videoen | Bestået for AAC |
| AVI via afspilningskopi, sceneskift og lydbølge | Bestået |
| Markeringer, fund med tidskode, eksport, import og sletning | Bestået |
| 60 sekunder i 1080p, 111 MB: sceneskift på 17 sekunder | Bestået, engangsprøve |
| Rigtige videoer fra telefoner og sociale medier | Ikke gennemført, testfiler mangler |
| Videoer over ti minutter eller 1 GB | Ikke gennemført |
| Safari og Firefox | Ikke gennemført |
| Ny aflevering af fil hos Google og Bing | Ikke gennemført hos tjenesterne |

## Udført i fase 6

Alle 120 automatiske prøver bestod i Chromium 159.

| Prøve | Resultat |
|---|---|
| Hvert hårdt fund giver den fastsatte status, også med en rigtig, betroet Firefly-fil | Bestået |
| Tjekliste, detektorer, AI-svar og billedanalyse udløser aldrig et forslag | Bestået |
| Et ældre søgefund giver først et forslag efter begge bekræftelser | Bestået |
| Ingen status sættes, før brugeren godkender | Bestået |
| Følsomme felter er slået fra i analyseprompten | Bestået |
| Kopiering fra en fortrolig undersøgelse kræver et ekstra ja | Bestået |
| Fejl i AI-svar forklares på dansk, og HTML vises som tekst | Bestået |
| Maskinelle poster kan ikke blive "Bekræftet oplysning", heller ikke ved import | Bestået |
| Skemafil, prompt og kontrol stemmer overens | Bestået |
| Historik, arkivfiltre, eksport, import og sletning | Bestået |

Ikke prøvet: svar fra en rigtig AI-assistent, SynthID Detector og OpenAI Verify med en fil, Safari, Firefox og skærmlæser.

## Udført i fase 7

Alle 165 automatiske prøver bestod i Chromium 159.

| Prøve | Resultat |
|---|---|
| Unikke testord i alle felter findes ikke i den anonymiserede PDF, hverken i tekst, links eller filens indre | Bestået, også kontrolleret med `pdftotext` og `qpdf` |
| Hvert valg under Medtag alligevel tilføjer kun sit eget | Bestået |
| Kontrollen finder navne, filnavne, koordinater, serienumre, SHA-256, mail og telefon | Bestået |
| Billeder i rapporten er uden EXIF, XMP og IPTC | Bestået |
| Intern rapport med alle dele, hentning, udskrift og journal | Bestået |
| Rapport i en fortrolig undersøgelse uden eksterne kald | Bestået |
| Signatur og rapport uden net, når alt er hentet | Bestået |
| Funktionsstatus i app og dokument er ens | Bestået |
| `test.html` kørt af brugeren 27.12.2026, formentlig i Safari | 69 af 70 bestået. En testfil kunne ikke hentes ("Load failed"), så genkendelse af formater er ikke kontrolleret dér. Årsagen er ikke fundet. Version 1.0.1 prøver én gang til og nævner filen |
| `test.html` kørt af brugeren 27.12.2026 i Google Chrome og Firefox | Bestået, ingen fejl |
| `test.html` i et privat vindue i Safari 18.5, version 1.0.1 | 69 af 70 bestået. ELA afveg, fordi browseren tilføjede støj. Rettet i 1.0.2, se B-68 |
| Støj i billeddata: opdaget, omgået for PNG med præcis samme pixels, og meldt, når den ikke kan omgås | Bestået med efterlignet støj i Chromium. Ikke gennemført i rigtige private vinduer |
| Hele gennemløbet i Firefox og WebKit | Ikke gennemført, browserne kunne ikke hentes i udviklingsmiljøet |
| Installation som app | Ikke gennemført, kræver en rigtig browser |
| Fuldt browserlager | Ikke gennemført |
| Skærmlæser og iPad | Ikke gennemført |

## Manuel prøve

Prøv i Safari på Mac, Safari på iPad og Firefox. Notér browserens version.

| Trin | Forventet |
|---|---|
| Åbn `test.html` | "Alle test er bestået" |
| Træk et foto fra telefonen ind på forsiden | Miniature, mål og metadata vises |
| Undersøg signaturen | Et af de fem resultater, ingen fejl |
| Er det ændret?: ELA, zoom med to fingre på iPad | Billedet følger fingrene |
| Er det ændret? med en video: gå ét billede frem | Tidskoden ændres med ét billede |
| Rapport: åbn siden, hent og udskriv | Alle sider vises, og udskriften svarer til PDF'en |
| Indstillinger: Hent alt til brug uden net, slå nettet fra, og genindlæs | Undersøgelsen kan åbnes, og signaturen kan undersøges |
| Installér appen | Den åbner i sit eget vindue |
| Gennemfør en fortrolig undersøgelse med browserens netværksvisning åben | Kun kald til appens egen adresse |

### Prøvesiden

1. Slå GitHub Pages til: Settings → Pages → Deploy from a branch → `main` og `/ (root)`.
2. Åbn `https://roberthendel-dk.github.io/billedtjek/proever/` i Safari, Firefox og Chrome.
3. Tryk **Kør alle lokale prøver**, vent, og tryk **Kopiér resultat**.
4. Åbn `test.html` samme sted. Den skal ende med "Alle test er bestået".
5. Tryk **Prøv de eksterne tjenester**, og notér resultatet.

Testfiler laves med `python3 test/lav-testfiler.py`. Facit ligger i `test/filer/facit.json`. Filerne `c2pa-*.jpg` er officielle testfiler fra `contentauth/c2pa-rs` (MIT eller Apache-2.0). Filerne `rigtig-*` kommer fra `contentauth/example-assets` (MIT). Filerne `signeret-*` er lavet med C2PA-projektets offentlige testcertifikat.
