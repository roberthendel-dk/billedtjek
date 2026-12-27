# Beslutningslog

Går forud for prompten og kravspecifikationen. Fase 0, 27.12.2026.

## 1. Resultat af den tekniske prøve

Kørt i Chromium 159 på Linux fra undermappen `/billedtjek/` over HTTPS, uden særlige headere og med streng Content-Security-Policy. `crossOriginIsolated` var `false` som på GitHub Pages. **Firefox, Safari og selve GitHub Pages er ikke prøvet.** Browserne kunne ikke hentes i udviklingsmiljøet. De prøves manuelt med `proever/`.

| Bibliotek | Version | Licens | Størrelse | Resultat | Valg |
|---|---|---|---|---|---|
| ExifReader | 4.59.0 | MPL-2.0 | 0,2 MB | Bestået. Dato, tidszone, GPS og æ/ø/å læses korrekt | Bruges |
| exifr | 7.1.3 | MIT | – | Ikke prøvet | Fravalgt. ExifReader klarede facit |
| @contentauth/c2pa-web | 0.17.5 | MIT | 9,4 MB | Bestået på gyldig, ugyldig og manglende signatur | Bruges |
| mediainfo.js | 0.3.9 | BSD-2 | 2,7 MB | Bestået på WebM, MP4 og AVI | Bruges |
| @ffmpeg/ffmpeg + core | 0.13.0 | MIT + GPL-2.0-or-later | 34,8 MB | Bestået. 6 sekunder lille video konverteret på ca. 2 sekunder | Bruges, hentes kun ved behov. Se B-05 |
| Tesseract.js (dansk, engelsk) | 7.0.0 | Apache-2.0 | 16,5 MB i alt, ca. 9 MB hentes | Bestået. Tydelig dansk tekst læst fejlfrit | Bruges |
| libheif-js | 1.23.7 | LGPL-3.0 | 1,5 MB | Bestået | Bruges, når browseren ikke selv kan |
| UTIF2 + pako | 4.1.0 / 3.0.3 | MIT | 0,1 MB | Bestået med LZW-TIFF | Bruges |
| MozJPEG (@jsquash/jpeg) | 1.6.0 | Apache-2.0 | 0,3 MB | Bestået | Bruges til ELA, så koderen er den samme i alle browsere |
| Leaflet | 1.9.4 | BSD-2 | 0,2 MB | Bestået uden fliser | Bruges |
| SunCalc | 2.1.4 | BSD-2 | 25 kB | Bestået mod beregnet solhøjde | Bruges |
| tz-lookup | 6.1.25 | CC0 | 73 kB | Bestået | Bruges |
| pdfmake | 0.3.16 | MIT | 1,7 MB | Bestået. Tre sider, æ/ø/å kan læses maskinelt | Bruges |
| OpenCV.js | 5.0.0 | Apache-2.0 | 13,3 MB | Ikke prøvet | Fravalgt. Filtre, kanter og kopierede områder skrives selv |
| ONNX Runtime Web | 1.31.1 | MIT | fra 14,8 MB | Ikke prøvet | Fravalgt sammen med AI-modellen, se B-06 |

## 2. Beslutninger

**B-01 Navn.** Appen hedder VERIFIKATION på skærmen. Repoet hedder `billedtjek`.

**B-02 Lagring.** Originalfiler gemmes ikke som standard. Det kan slås til pr. sag.

**B-03 Fortrolig tilstand håndhæves af både CSP og service worker.** Prøvet med et kald til en anden server:

| Spærring | Side | Worker fra fil | Worker fra blob |
|---|---|---|---|
| Ingen | slap igennem | slap igennem | slap igennem |
| CSP sat, mens siden er åben | spærret | **slap igennem** | spærret |
| Service worker alene | spærret | spærret | spærret |
| Begge | spærret | spærret | spærret |

En service worker kan blive genstartet af browseren og glemmer så sin tilstand. Derfor **spærrer den som udgangspunkt alt eksternt** og åbner kun for navngivne tjenester, efter at siden har givet besked. Glemmer den tilstanden, er resultatet spærret, ikke åbent. Er service workeren ikke aktiv i en fortrolig sag, startes C2PA, FFmpeg og Tesseract ikke.

**B-04 C2PA.** `remoteManifestFetch` er slået **til** som standard i biblioteket og sættes altid til `false`. `ocspFetch` sættes også til `false`. En testfil med eksternt manifest gav adressen, men intet kald. Den vises som "Kunne ikke undersøges: signaturen ligger på en ekstern adresse", og brugeren kan vælge at hente den. Biblioteket kræver HTTPS, når dets worker ligger i en fil, så lokal udvikling skal også ske over HTTPS. Tillidslisterne er hentet 27.12.2026 fra `c2pa-org/conformance-public`. Tilstanden "gyldig og betroet" blev prøvet i fase 2, se B-20 og B-21.

**B-05 Licens.** Projektet udgives under GPL-3.0-or-later, fordi FFmpegs kerne er GPL-2.0-or-later. Godkendt 27.12.2026.

**B-06 Ingen lokal AI-detektor i version 1.0.** Kravene i promptens afsnit 7 er ikke opfyldt:

- `onnx-community/CommunityForensics-DeepfakeDet-ViT-ONNX` oplyser 97,2 % træfsikkerhed og 2,1 % falske positive, men kalder selv tallene ubekræftede.
- `angelhd25/ull-ai-image-detector` fejlmarkerer ca. 10 % af ægte billeder i en blandet webtest og er delvist trænet på data med ikke-kommerciel licens.
- Hugging Face kunne ikke nås fra udviklingsmiljøet, så kravet om samme resultat i browseren som i modellens oprindelige miljø kunne ikke kontrolleres.

Modulet viser "Ingen lokal detektor er tilgængelig". Metadata, C2PA, tjekliste og manuel registrering af eksterne detektorer bygges som planlagt.

**B-07 Kortfliser og referrer.** OpenStreetMap kræver, at siden sender en `Referer`. Prompten kræver `no-referrer`. Løsning: `no-referrer` gælder hele appen, og kun kortfliserne får `strict-origin-when-cross-origin`. OpenStreetMap kan så se appens domæne og det kortudsnit, der vises, men ikke sagen. Fliser må ikke hentes til offlinebrug.

**B-08 Vejr.** Open-Meteo er gratis til ikke-kommerciel brug og er modeldata. DMI's frie data kræver siden 2.12.2025 ingen nøgle og giver rigtige observationer. DMI bliver derfor førstevalg i Danmark, og Open-Meteo bruges uden for Danmark og længere fra en målestation. Begge kan kaldes direkte fra browseren, se B-37.

**B-09 Omvendt billedsøgning.** Google og TinEye dokumenterer, at man selv kan indsætte et billede eller en billedadresse på deres side. Jeg fandt ingen dokumentation for et direkte søgelink, som andre sider må bruge. Alle fire tjenester får derfor samme arbejdsgang: kopiér billede eller adresse, åbn tjenesten, indsæt selv. Bings og Yandex' vejledninger kontrolleres i fase 4.

**B-10 Ikon.** Objektiv som glas i et forstørrelsesglas. Flueben er fravalgt, fordi det kan læses som "godkendt".

### Fase 1

**B-11 Fund er journalposter.** Et fund er en journalpost med en kategori fra §15. Derfor er der ikke et særskilt lager til fund, og et fund kan aldrig mangle i journalen.

**B-12 Undtagelse i spærringen.** Service workeren lader kun selve prøvesiden kalde vejrtjenester. En første udgave gjaldt alt under `proever/`, også workers. Det fangede testen, og hullet er lukket.

**B-13 Status.** Hver undersøgelse har en arbejdsstatus (Under arbejde, Afventer svar, Afsluttet). Vurderinger og konklusioner fra §16 kommer i fase 6. Indtil da findes filtrene for konklusion, AI og manipulation ikke.

**B-14 Kortvisning** i §18 er forstået som kort med miniature, ikke et landkort.

**B-15 Original eller kopi** registreres for hver fil, fordi en undersøgelse kan indeholde begge dele.

**B-16 Sletning af journalposter.** Manuelle poster kan slettes helt, så et navn, der er skrevet ved en fejl, kan fjernes. Journalen noterer, at en post er slettet. Automatiske poster kan hverken rettes eller slettes.

**B-17 Store filer.** Billeder over 256 MB får kun undersøgt format og fingeraftryk. Videoer læses i bidder. Eksport af originalfiler i JSON er begrænset til 300 MB.

**B-18 Midlertidige sager** får først sagsnummer, når de gemmes permanent.

### Fase 2

**B-19 C2PA-biblioteket kan kontakte en Adobe-server.** Filer med en tilknyttet identitet (CAWG) udløser et opslag hos `connected-identities.identity.adobe.com`, selv om `remoteManifestFetch` og `ocspFetch` er slået fra. Det viste sig først med en rigtig fil. Biblioteket kører derfor bag en lås i sin egen worker (`workers/netlaas.js`), som kun tillader appens egne filer. Service workeren er et ekstra lag. **Samme lås skal bruges til Tesseract og FFmpeg.** Et spærret identitetsopslag gør ikke i sig selv en gyldig signatur ugyldig i appen.

**B-20 To tillidslister, holdt adskilt.** Først kontrolleres mod C2PA's nuværende liste. Er signaturen gyldig, men ukendt, kontrolleres mod den ældre liste, som blev frosset 1. januar 2026. Resultatet viser, hvilken liste der gav udslaget. Den ældre liste er hentet fra `contentauth/verify-site` 27.12.2026.

**B-21 Betroet er prøvet på to måder:** med Adobes rigtige Firefly-billede mod den ældre liste og med C2PA-projektets testcertifikat som ekstra anker i testen. Der er **ikke** fundet en frit tilgængelig fil fra en udsteder på den nuværende liste.

**B-22 Udløbet certifikat.** Er certifikatet det eneste problem, og passer filens indhold med manifestet, siger appen det særskilt. Tilstanden er stadig "ugyldig", som C2PA foreskriver. Det gælder for eksempel projektets eget eksempelbillede fra ChatGPT.

**B-23 Biblioteket hentes først ved behov.** Alle C2PA-manifester begynder med en fast byterække. Findes den ikke, og henviser XMP ikke til et eksternt manifest, vises "Ingen signatur fundet" uden at hente 9 MB.

**B-24 Sammenholdelse af tid.** Er kun den ene tidszone kendt, sammenlignes tiderne, som de står, og en forskel på op til 14 timer vises som "Kan have en forklaring". Margen: 5 minutter ved præcist klokkeslæt, 2 timer ved omtrentligt klokkeslæt og 1 dag ved omtrentlig dato.

**B-25 Sammenholdelse af sted** kræver koordinater. Tekst som "Havnegade, Næstved" måles først, når stedssøgning kommer i fase 4. Under 1 km regnes som match.

**B-26 AI i metadata** vises kun ud fra konkrete felter, der navngives. Generatornavne søges kun i softwarefelter, så en fotograf ved navn Sora ikke giver udslag.

**B-27 Indlejret miniature** gemmes ikke. Kun den målte lighed gemmes, og selve miniaturen vises, mens originalen er åben.

### Fase 3

**B-28 Fast afkoder og koder til JPEG.** JPEG-filer afkodes og gemmes igen med MozJPEG i appen, ikke af browseren. Det giver samme resultat i alle browsere og undgår, at privatlivsindstillinger lægger støj på pixels. Billedet analyseres uden farveprofil, så farver kan se lidt anderledes ud end i andre programmer. Det står under billedet.

**B-29 Filens egen retning.** ELA, støj og komprimering beregnes, før billedet drejes efter EXIF, så JPEG-gitteret passer. Markeringer gemmes i det viste, oprejste billedes pixels.

**B-30 Kopierede områder** er egen kode: blokke på 16 × 16 pixels parres, og hver forskydning efterprøves pixel for pixel. Det lokale gennemsnit trækkes fra, og lige kanter kasseres. En første udgave gav mange falske fund i skyer; den nuværende giver ingen på de tre rigtige testfotos. Billeder over 1.600 pixels nedskaleres. Drejede, spejlede og skalerede kopier findes ikke.

**B-31 Lokal komprimering** bygger på JPEG ghosts (H. Farid, *Exposing Digital Forgeries from JPEG Ghosts*, 2009). Metoden prøver ikke alle 64 forskydninger af gitteret, så indsatte elementer ses kun, når de ligger i samme gitter. Det står i forklaringen.

**B-32 OpenCV.js er fortsat fravalgt.** Alle metoder er skrevet selv på ca. 150 linjer.

**B-33 Tesseract** kører bag samme netlås som C2PA. Netlåsen omfatter nu også `importScripts`.

**B-34 Søgning på nettet** med læst tekst kræver et klik, viser præcis, hvad der sendes, og er slået fra i fortrolig tilstand. Nummerplader, telefonnumre, adresser og dokumenter kræver desuden, at brugeren sætter et flueben. Journalen noterer tjenesten, ikke teksten.

**B-35 Store billeder.** Op til 50 megapixel analyseres i fuld størrelse. 48 megapixel blev målt til ca. 4 sekunder for ELA og 40 sekunder for lokal komprimering.

**B-36 Journalen** noterer hver metode én gang pr. fil, så den ikke fyldes, når man prøver sig frem.

**B-37 Vejr direkte fra browseren er bekræftet.** Prøvesiden på GitHub Pages bestod 27.12.2026 for både Open-Meteo og DMI i Chrome 154 på Mac. Prøvesiden meldte samtidig fejl i "Ingen eksterne kald fra siden". Det var en fejl i prøven, som talte de to vejrkald med, brugeren selv havde startet. Den er rettet.

**B-38 Samtykke.** Før det første opslag i en undersøgelse viser appen modtageren og præcis, hvad der sendes. Valget kan huskes for undersøgelsen, men følger ikke med i eksport og fjernes, når sagen bliver fortrolig. Siger man ja uden at lade det huske, lukkes adgangen igen efter opslaget.

**B-39 Spærringen er stadig standard.** Siden melder kun de godkendte tjenester til service workeren, og kun for sin egen fane. Glemmer workeren det, er alt spærret. Workers til billeder, signaturer og tekst får aldrig adgang.

**B-40 Mindst mulig position.** Vejrtjenesterne får stedet afrundet til to decimaler, ca. 1 km.

**B-41 DMI.** Appen henter målinger 90 minutter før og efter tidspunktet og vælger den bedste kombination af nær og samtidig måling for hvert felt. Nedbør og vindstød dækker timen op til målingen, så der bruges den periode, som indeholder tidspunktet. DMI's `cloud_cover` 112 betyder, at himlen er skjult, og nedbør på -0,1 er spor.

**B-42 Omvendt billedsøgning.** Bing dokumenterer indsættelse via kameraikonet. For Yandex fandt jeg ingen tydelig vejledning til indsættelse på siden, så teksten er ikke kontrolleret mod en officiel kilde. Søgebilledet er højst 2.000 pixels, hedder `billede.jpg` og har ingen metadata.

**B-43 Fund ældre end påstanden.** Et fund giver kun en advarsel, når hele den angivne dato, måned eller hele året ligger før det påståede tidspunkt, og fundet ikke er vurderet til lav relevans.

**B-44 Påstået position.** Kildens stedtekst får koordinater under Geolokation. Ændres teksten senere, bruges positionen ikke længere i sammenligningen, før den er gemt igen.

**B-45 Tidszone vælges aldrig stiltiende.** Er den ukendt, foreslår appen stedets zone, men brugeren skal vælge.

**B-46 Opdatering.** Service workeren spørger altid serveren, om en fil er ændret, så gamle og nye moduler ikke blandes efter en udgivelse.

**B-47 Google og Bing får en fil.** Brugeren prøvede 27.12.2026: Indsæt virker hos TinEye og Yandex, men ikke hos Google og Bing. Appen henter derfor `billede.jpg` til de to, og brugeren vælger eller trækker filen ind.

**B-48 Mediabunny til video.** Biblioteket (MPL-2.0) læser filen i bidder, giver hvert billedes egen tidskode og afkoder med browserens WebCodecs. Det er hurtigere og mere præcist end at spole i et `<video>`-element, og det kan flytte lydsporet uændret over i en ny fil. FFmpeg er reserve til formater, browseren ikke kan vise, og til lyd, der ikke kan afkodes.

**B-49 Tidskoder.** De kommer fra hvert billedes præsentationstid i filen. Siden kontrollerer, at afspilleren viser det valgte billede. Afviger den, hedder knapperne "Cirka ét billede". Gemte billeder hentes altid direkte fra filen.

**B-50 Afspilningskopi.** AVI og andre formater, browseren ikke kan vise, omkodes til en midlertidig MP4 på højst 1280 pixels i bredden. Billeder derfra er mærket som omkodede. Målt i udviklingsmiljøet: 20 sekunders HEVC i 1080p tog 22 sekunder.

**B-51 Sceneskift.** Forskellen til det forrige billede måles på 64 × 36 pixels. Et skift skal overstige tærsklen (standard 12 %) og være mindst 2,5 gange større end gennemsnittet af de fem billeder på hver side. Målt: 60 sekunder i 1080p med 30 billeder i sekundet tog 17 sekunder.

**B-52 Gentagelser.** Et forløb skal vare mindst ét sekund, have indeholdt noget andet imellem og ligne både på et 64-bit fingeraftryk og på et 16 × 9 gråtonebillede. Uden det sidste krav gav langsomme bevægelser falske fund i prøven.

**B-53 Enkeltbilleder.** Et billede, der sendes videre, bliver en selvstændig PNG-fil i undersøgelsen med henvisning til video og tidskode. Det gemmes sammen med miniaturerne, fordi det ikke findes andre steder. Er lagring af miniaturer slået fra, findes det kun, til siden lukkes.

**B-54 Loft.** Et kontaktark har højst 300 billeder, og antallet vises før start.

**B-55 Vandmærker.** SynthID kan ikke aflæses i appen. Googles SynthID Detector (synthid.com) har siden 7.10.2026 været åben for alle og finder også mærker fra blandt andre OpenAI, NVIDIA og Kakao. OpenAI har sin egen kontrol. Google-siden viste kun metadata ved opslaget 27.12.2026, så oplysningerne om adgang og login bygger på omtale fra tredjepart. Appen åbner siderne efter et ja og sender intet.

**B-56 Fund med ældre dato kræver to bekræftelser.** Et søgefund fører kun til et rødt forslag, når brugeren både har kontrolleret publiceringsdatoen og sammenfaldet, og datoen ligger før det påståede tidspunkt.

**B-57 To præciseringer af hårde fund.** En gyldig signatur fra en *ukendt* udsteder, der angiver AI, giver Orange ligesom usignerede metadata, fordi alle kan lave et certifikat. En signatur, der kun er ugyldig på grund af et udløbet certifikat, giver Gul for oprindelse i stedet for manipulation, fordi filens indhold stadig passer.

**B-58 Vurderinger overskrives ikke.** Hver ændring er en ny post, og den seneste gælder. En vurdering kræver mindst ét fund eller en begrundelse, undtagen Uafklaret. Lilla kan kun vælges under generativ AI. Konklusioner, der modsiger hinanden, giver en advarsel, men spærres ikke.

**B-59 Maskinelle poster er låst.** Journalposter fra detektorer og AI-assistenter har feltet `maskinel` og kan kun have kategorien AI-vurdering. Det håndhæves ved visning, lagring og import.

**B-60 Analyseprompt.** Ud over kravets felter er fotograf og oprindelig URL slået fra som standard, fordi de også kan afsløre kilden. Prompten beder udtrykkeligt om ikke at give procenter eller identificere privatpersoner. Ukendte felter i svaret udelades ved import, så en procent fra modellen aldrig vises.

**B-61 Tjekliste.** Hvert svar gemmes straks. Journalen noterer hver mulig eller dokumenteret uregelmæssighed, men ikke hvert "Ingen bemærkninger". Vejledning og naturlige forklaringer er appens egne.

**B-62 Forhåndsvisning med PDF.js.** Browsernes egne PDF-visere opfører sig forskelligt, og Safari på iPad viser kun første side i en ramme. PDF.js viser derfor den færdige fil og læser samtidig dens tekst, så kontrollen sker på det, der faktisk bliver udleveret. Det koster ca. 1,9 MB ved første rapport.

**B-63 Anonymiseret rapport er en liste over det tilladte.** Titel, påstand, påstået tid, sted, navne, undersøger, filnavne, metadata, serienumre, SHA-256, billeder, links og egne tekster er alle udeladt fra start. Den kan først hentes, når brugeren har bekræftet at have læst den.

**B-64 Udskrift** åbner samme PDF i en ny fane, hvor browserens egen udskrivning bruges.

**B-65 Skrifttype.** Rapporten bruger Roboto fra pdfmake. Tegn, den ikke dækker, for eksempel arabisk, kinesisk og emojis, erstattes, og brugeren får besked om antallet.

**B-66 Brug uden net.** Appens kerne hentes ved første besøg. De store biblioteker på ca. 63 MB hentes enten ved første brug eller samlet i Indstillinger. De ligger i deres egen cache, så de ikke hentes igen ved en opdatering af appen.

**B-67 Mærkning af bløde indikationer.** Fund, der gemmes fra billedanalyse, videoanalyse og tjekliste, får mærket `styrke: 'bloed'`, så rapporten kan holde dem adskilt fra hårde fund. Fund gemt før version 1.0 står under Øvrige registrerede fund.

**B-68 Støj i billeddata.** Private vinduer i Safari 17 og nyere og i Firefox fra version 120 lægger svag støj på pixels, der læses fra et lærred. Det samme sker i Firefox med streng beskyttelse. Fejlen viste sig, da brugeren kørte `test.html` i et privat vindue i Safari 27.12.2026. JPEG, HEIC og TIFF er ikke ramt, fordi appen selv afkoder dem. For andre billeder opdager `js/analyse/pixels.js` støjen med et kendt mønster og læser i stedet gennem WebCodecs, hvis den vej er prøvet uden støj. Ellers vises en advarsel, og det noteres i journal og rapport. Billeder og målinger fra video læses fortsat fra et lærred og får kun advarslen. Prøven af ELA målte tidligere på en gemt billedfil og måler nu på selve beregningen.

**B-69 Brugerflade efter spørgsmål.** Brugeren fandt brugerfladen bøvlet 27.12.2026. En undersøgelse begyndte med en formular på 32 felter og knapper, menuen havde 13 punkter med navne efter værktøjer, og filen skulle vælges igen på hver side. Nu oprettes undersøgelsen, når filen trækkes ind, og menuen følger fem spørgsmål: Er det brugt før? Hvornår er det taget? Hvor er det taget? Er det ændret? Er det lavet med AI? Sagens punkter vises kun, når en undersøgelse er åben. Den fulde formular findes stadig. Alle funktioner er bevaret. Navnene Metadata, Omvendt billedsøgning, Geolokation, Billedanalyse, Videoanalyse og AI-detektion i kravspecifikationen svarer til siderne under spørgsmålene, og adresserne (`#/metadata` og så videre) er uændrede.

**B-70 Markering af det undersøgte.** Hvert spørgsmål er enten Mangler, Undersøgt eller Se nærmere. Undersøgt betyder, at der er læst, søgt eller noteret noget, ikke at materialet er i orden, og derfor bruges hverken grønt, rødt eller en samlet optælling. Se nærmere vises kun, når noget registreret peger på det: tid eller sted afviger, et fund er ældre end påstanden, signaturen er ugyldig, AI er nævnt i filen, eller brugeren har noteret en mulig fejl i tjeklisten. Teksterne laves i `js/visning/spoergsmaal.js`.

**B-71 Fortrolighed vælges før filen.** Felterne Fortroligt og Gem intet står ved siden af feltet til filen, fordi analysen starter, så snart filen er lagt ind. Et billede kan også indsættes fra udklipsholderen, og så oplyses det, at originalfilens metadata mangler.

**B-72 Hjælp til at konkludere.** Brugeren savnede hjælp til at konkludere 27.12.2026. Siden Vurdering viser nu et udkast til konklusion med begrundelse, fund for og imod, det, der mangler, spørgsmål til kilden og formuleringer til artiklen. Reglerne ligger i `js/analyse/konklusionshjaelp.js`. Udkastet er mærket "ikke godkendt", gemmes ikke, står ikke i rapporten og bliver først til en konklusion, når brugeren godkender den. Det bygger kun på hårde fund og på brugerens egne vurderinger, som altid går forud. Pixelanalyser, tjekliste, detektorer og AI-svar vises som svage tegn og kan ikke ændre det, hvilket en test kontrollerer. Der er stadig ingen score. "Autentisk materiale i forkert sammenhæng" foreslås ikke sammen med tegn på AI eller manipulation, fordi konklusionen siger, at materialet er autentisk.

**B-73 Advarsler spærrer ikke.** Vælges en konklusion uden noteret grundlag, for eksempel dokumenteret AI uden dokumentation, siger dialogen til. Brugeren kan have viden, som appen ikke kender, og bestemmer selv.

**B-74 Appen klarer det meste selv.** Brugeren præciserede 27.12.2026, at værktøjet skal klare det meste af arbejdet. Når en fil er lagt ind, kører `js/analyse/automatik.js` alt det, der kan køre på computeren: digital signatur, kopierede områder, lokal komprimering (JPEG op til 15 megapixel), lysmåling og tekst, og for video op til ti minutter klip, gentagelser, stilstand og tekst i op til fire billeder. Der hentes ca. 18 MB fra appens egen adresse første gang. Der kontaktes aldrig en ekstern tjeneste, heller ikke uden for fortrolig tilstand. Gennemgangen kan stoppes og slås fra under Indstillinger. Et stoppet forløb gemmer ikke et halvt resultat. Læst tekst med lav sikkerhed kasseres.

**B-75 Spørgsmål til det, kun et menneske kan se.** Overblikket stiller korte spørgsmål med faste svar, for eksempel om skygger passer med solens beregnede placering. Svaret gemmes som en almindelig journalpost, et kendetegn eller en vurdering med feltet `kontrol`, så det kan ses, rettes og slettes som alt andet. Ændres påstået tid eller sted, stilles spørgsmålet igen. Maskinelle fund bliver aldrig til et svar af sig selv.

**B-76 Brugerens svar tæller med i udkastet.** Et svar, der støtter stedet, tiden eller hændelsen, kan give "Delvist verificeret", og et svar, der taler imod, giver "Kan ikke verificeres". Svarene kan ikke alene give "Verificeret". Når udkastet godkendes, kan de sider af sagen, der er grundlag for, sættes samtidig. Sider uden grundlag røres ikke, så et senere hårdt fund ikke bliver overtrumfet.

**B-77 Ét samlet opslag.** Sted og vejr slås op med ét samtykke, der viser begge modtagere og det, der sendes. Brugeren bekræfter det fundne sted, som gemmes som det påståede sted.

**B-78 Automatisk billedsøgning med Google Cloud Vision.** Godkendt af brugeren 27.12.2026. Kræver brugerens egen nøgle, som ligger i browserens lager, sendes i en header og aldrig kommer med i eksport, journal eller adresse. Billedet formindskes til højst 1600 pixels og får ingen metadata eller filnavn med. For video sendes op til tre enkeltbilleder. Google oplyser, at billedet kun behandles i hukommelsen (docs.cloud.google.com/vision/docs/data-usage, læst 27.12.2026). Svaret har ingen publiceringsdato. Appen læser en mulig dato i sidens adresse, men den er kun et spor, og først brugerens svar gør den til et hårdt fund. Appen stopper ved 1.000 søgninger om måneden, talt i denne browser. Sidens oprindelse sendes med, så nøglen kan begrænses til webstedet.

**B-79 Ét resultat og ét spørgsmål.** Brugeren skrev 27.12.2026, at der var for mange ting at forholde sig til. Overblikket viser nu kildens oplysninger, ét resultat og højst ét spørgsmål. Der stilles højst tre spørgsmål i alt, og ingen, når konklusionen allerede er dokumenteret. Læst tekst sammenholdes selv med det påståede sted, og klip i videoer nævnes under Vurdering i stedet for at blive et spørgsmål. Alt andet ligger under "Se detaljerne" og "Undersøg selv", og valget huskes. "Godkend" gemmer udkastet med ét klik. Det ændrer B-75.

**B-80 Fast ja til opslag.** Opslag begynder, når brugeren trykker Undersøg. Brugeren kan vælge "Gør det uden at spørge fremover". Det fraviger kravet om at blive spurgt i hver sag, men kun efter brugerens eget valg, og det kan tages tilbage i Indstillinger. Det gælder aldrig fortrolige undersøgelser. Ligger alle steder med samme navn inden for 30 km, bruges det første uden at spørge, og stedet vises.

**B-81 Sletning på oversigten.** Hver undersøgelse har en skraldespand, og flere kan vælges og slettes samlet. Begge dele kræver en bekræftelse, fordi sletning ikke kan fortrydes.

## 3. Kendte risici

- Nøglen til Google Cloud Vision ligger ukrypteret i browseren. Andre med adgang til computeren kan læse den. Derfor skal den begrænses til webstedet og til Cloud Vision API.

- Den anonyme rapport viser tidspunkter for arbejdet i journalen. De kan i sjældne tilfælde pege på, hvornår materialet blev modtaget. Journalen kan fravælges.

- Leverandørernes kontroller af vandmærker kan flytte adresse eller ændre vilkår. Adresserne står samlet i `js/kerne/tjenester.js`.
- Analyseprompten er ikke prøvet hos en rigtig AI-assistent. En model kan svare med en opbygning, som importen afviser.

- Lange videoer er ikke prøvet. Gennemgangen kan afbrydes, men resultatet går tabt, når man forlader siden undervejs. FFmpeg er langsom og kan løbe tør for hukommelse ved store filer.
- OCR er kun prøvet på tydelig, trykt tekst. Skilte i fotos vil give flere fejl.
- MozJPEG skal give fingeraftrykket `48edeec5a4ff` i alle browsere. Det er bekræftet i Chromium på Linux og Chrome 154 på Mac.
- Alle projekter på `roberthendel-dk.github.io` deler browserlager. Eget subdomæne anbefales før fortroligt materiale.
- GitHub Pages har en blød grænse på 100 GB trafik om måneden. Med ca. 65 MB ved første brug af alle moduler er der god plads.
