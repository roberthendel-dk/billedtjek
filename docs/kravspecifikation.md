# Kravspecifikation

Bilagets krav om ikke at stoppe ved en plan er opfyldt af faseopdelingen: Fra fase 1 leveres kørende kode i hver fase, og fase 7 afslutter hele appen.

## §1 Tekniske krav

Webappen skal:

- Kunne hostes direkte på GitHub Pages.
- Fungere uden en traditionel backend.
- Udvikles i HTML5, CSS og JavaScript.
- Kunne anvende WebAssembly og Web Workers.
- Kunne installeres som PWA, hvor browseren understøtter det.
- Have dansk brugerflade.
- Understøtte danske dato- og tidsformater.
- Fungere i moderne versioner af Chrome, Edge, Firefox og Safari med tydelig information om eventuelle begrænsninger.
- Være optimeret til desktop og tablet.
- Understøtte mørk og lys visning.
- Anvende relative filstier, så den fungerer i en undermappe på GitHub Pages.
- Gemme undersøgelser lokalt i IndexedDB.
- Kunne eksportere og importere undersøgelser som JSON.
- Kunne generere en samlet PDF-rapport.
- Kunne fungere uden eksterne AI-tjenester.

Anvend relevante open source-biblioteker, eksempelvis:

- Exifr eller ExifReader til metadata.
- FFmpeg.wasm til videoanalyse.
- OpenCV.js til billedanalyse.
- Tesseract.js til tekstgenkendelse.
- Et aktuelt browserkompatibelt C2PA-bibliotek.
- Leaflet til kortvisning.
- SunCalc til beregning af solposition.
- Web Crypto API til SHA-256.
- IndexedDB til lokal lagring.

Undersøg kompatibiliteten med GitHub Pages, inden bibliotekerne implementeres.

Brug single-threaded WebAssembly, hvor hostingmiljøets sikkerhedsheadere forhindrer multithreading.

Selvhost biblioteker og modeller, hvor det er praktisk muligt.

## §2 Design og brugerflade

Designet skal ligne et professionelt journalistisk analyseværktøj.

Visuel identitet:

- Moderne skandinavisk design.
- Mørk marineblå navigation.
- Hvid eller meget lys grå arbejdsflade.
- Diskrete blå detaljer.
- Tydelig typografi.
- Afrundede kort med diskrete kanter.
- Begrænset brug af skygger.
- Enkle SVG-ikoner.
- Ingen dekorative illustrationer.
- Ingen emojis i brugerfladen.
- Ingen unødvendige animationer.
- Høj informationstæthed uden visuelt rod.

Placér en fast navigation i venstre side med følgende punkter:

- Overblik
- Ny undersøgelse
- Mine undersøgelser
- Metadata
- Billedanalyse
- Videoanalyse
- AI-detektion
- Omvendt billedsøgning
- Geolokation
- Verifikationsjournal
- Rapport
- Indstillinger

Vis altid den aktive undersøgelses navn i toppen.

Vis en tydelig status for, om materialet behandles lokalt, eller om brugeren er ved at anvende en ekstern tjeneste.

## §3 Ny undersøgelse

Brugeren skal kunne oprette en undersøgelse ved at trække en fil ind i browseren eller vælge den fra computeren.

Understøt så vidt muligt:

JPG, JPEG, PNG, WEBP, HEIC, TIFF, AVIF, GIF, MP4, MOV, WEBM og AVI.

Hvis et format ikke kan analyseres, skal brugeren have en præcis forklaring.

Det skal være muligt at tilknytte flere billeder og videoer til samme undersøgelse.

Opret følgende felter:

- Automatisk sagsnummer
- Arbejdstitel
- Beskrivelse
- Afsender eller kilde
- Kildetype
- Modtaget dato og tidspunkt
- Modtaget via
- Oprindelig URL
- Påstået optagelsesdato
- Påstået tidspunkt
- Påstået optagelsessted
- Påstået fotograf
- Hvad hævdes materialet at vise?
- Originalfil, kopi, skærmbillede eller ukendt
- Fortroligt materiale, ja eller nej
- Egne noter

Datoer og tidspunkter skal kunne angives som præcise, omtrentlige, intervaller eller ukendte.

## §4 Automatisk filanalyse

Når en fil indlæses, skal appen automatisk undersøge:

- Filnavn
- Faktisk filformat
- Filendelse
- MIME-type
- Filstørrelse
- Dimensioner
- Billedforhold
- Farverum
- Farvedybde
- Komprimering, hvor det kan bestemmes
- SHA-256-fingeraftryk
- Tilgængelige metadata
- Eventuelle uoverensstemmelser mellem filformat og filendelse
- Eventuelle identiske filer i tidligere undersøgelser

Originalfilen må aldrig ændres.

Generér en overskuelig teknisk oversigt med mulighed for at kopiere oplysningerne.

## §5 Metadata

Udtræk og vis alle tilgængelige EXIF-, IPTC- og XMP-oplysninger samt relevante videometadata.

Prioritér:

- Kameraproducent
- Kameramodel
- Objektiv
- Serienummer
- Optagelsesdato
- Digitaliseringsdato
- Ændringsdato
- Tidszone
- GPS-koordinater
- Højde
- Kameraretning
- ISO
- Blænde
- Lukkertid
- Brændvidde
- Fotograf
- Copyright
- Redigeringssoftware
- Eksportsoftware
- Beskrivelse
- AI-relaterede metadata

Vis både en letforståelig oversigt og samtlige rå metadata.

Sammenhold automatisk metadata med afsenderens oplysninger.

Markér konkrete uoverensstemmelser, men forklar også mulige naturlige årsager.

Manglende metadata må aldrig automatisk fortolkes som tegn på manipulation.

Skeln mellem optagelsestidspunkt, eksporttidspunkt og filsystemets ændringstidspunkt.

## §6 Digitale signaturer og C2PA

Undersøg, om filen indeholder Content Credentials.

Vis, hvor det er muligt:

- Om der findes et C2PA-manifest.
- Om signaturen er teknisk gyldig.
- Om udstederen er betroet.
- Hvem der har signeret materialet.
- Registreret oprindelse.
- Registreret redigeringshistorik.
- Eventuel anvendelse af generativ AI.
- Eventuelle fejl i valideringen.

Skeln tydeligt mellem følgende tilstande:

- Gyldig og betroet signatur.
- Gyldig signatur med ukendt tillidsstatus.
- Ugyldig signatur.
- Ingen signatur fundet.
- Kunne ikke undersøges.

Fravær af Content Credentials må aldrig i sig selv opfattes som mistænkeligt.

## §7 Billedforensik

Lav et interaktivt analyseområde, hvor originalbilledet kan sammenlignes med forskellige analysevisninger.

Brugeren skal kunne:

- Zoome ind og ud.
- Panorere.
- Se billedet i naturlig størrelse.
- Sammenligne to billeder.
- Sammenligne original og analyse med en slider.
- Markere interessante områder.
- Tilføje noter til markeringer.
- Gemme markerede udsnit.
- Nulstille alle visninger.

Implementér så vidt teknisk muligt:

- Error Level Analysis (ELA) til relevante JPEG-filer.
- Støjanalyse.
- Kantdetektion.
- Analyse af lokale komprimeringsforskelle.
- RGB-kanaler.
- Gråtonevisning.
- Negativvisning.
- Histogram.
- Kontrastjustering.
- Gammajustering.
- Detektion af mulige kopierede og flyttede billedområder.
- Perceptuel hashing til sammenligning af billeder.
- Pixelinspektion.

Hver analysefunktion skal have en kort dansk forklaring:

1. Hvad undersøger funktionen?
2. Hvad skal journalisten kigge efter?
3. Hvad kan give falske indikationer?
4. Hvad kan funktionen ikke dokumentere?

Ingen af disse analyser må alene føre til en konklusion om manipulation eller AI-generering.

## §8 Videoanalyse

Lav en integreret videoafspiller med:

- Afspilning og pause.
- Variabel afspilningshastighed.
- Mulighed for at bevæge sig mellem enkeltbilleder, hvor teknisk muligt.
- Tidslinje.
- Præcise tidskoder.
- Markeringer og noter.
- Eksport af enkeltbilleder.

Brugeren skal kunne udtrække billeder:

- Hvert sekund.
- Hvert andet sekund.
- Hvert femte sekund.
- Hvert tiende sekund.
- Efter et selvvalgt interval.
- Ved registrerede sceneskift.

Vis de udtrukne billeder i et kontaktark med tidskoder.

Hvert enkeltbillede skal kunne åbnes direkte i billedanalyse, OCR og omvendt billedsøgning.

Udtræk relevante videooplysninger:

- Varighed.
- Opløsning.
- Billedfrekvens.
- Codec.
- Bitrate.
- Lydspor.
- Lydformat.
- Optagelsesdato.
- Eksportsoftware.
- Eventuelle GPS-oplysninger.

Implementér desuden:

- Visning af lydbølge.
- Identifikation af mulige sceneskift.
- Identifikation af gentagne billeder.
- Sammenligning af efterfølgende billeder.
- Mulighed for at eksportere lydsporet.

Markér fund med tidskoder og forklar deres begrænsninger.

## §9 AI-detektion

Opret et særskilt modul til undersøgelse af AI-genereret materiale.

Modulet skal samle fem typer undersøgelser:

A. Metadata og softwareoplysninger.
B. C2PA og dokumenteret AI-oprindelse.
C. Tilgængelige digitale vandmærker.
D. Eventuelle lokale eller eksterne AI-detektorer.
E. Manuel visuel gennemgang.

Undersøg mulighederne for at anvende en dokumenteret open source-model gennem ONNX Runtime Web eller tilsvarende browserteknologi.

Hvis en brugbar model ikke kan implementeres, skal funktionen tydeligt fremstå som utilgængelig.

Der må aldrig vises en kunstigt beregnet AI-sandsynlighed baseret på almindelige metadata, ELA, opløsning eller komprimering.

For hver anvendt AI-detektor skal følgende fremgå:

- Modellens navn.
- Version.
- Analysemetode.
- Modellens originale resultat.
- Kendte begrænsninger.
- Dato for analysen.
- Om analysen er lokal eller ekstern.
- Link til dokumentation.

Der må ikke beregnes en samlet procent for autenticitet ved at kombinere forskellige detektorers resultater.

## §10 Visuel AI-tjekliste

Lav en interaktiv tjekliste til manuel gennemgang af mulige AI-artefakter.

Inddel den i kategorier:

Mennesker:
- Hænder og fingre.
- Tænder.
- Øjne og pupiller.
- Ører.
- Hudstruktur.
- Anatomiske proportioner.
- Gentagne ansigter.

Omgivelser:
- Perspektiv.
- Arkitektur.
- Vinduer og døre.
- Vejmarkeringer.
- Køretøjer.
- Gentagne objekter.
- Ulogiske konstruktioner.

Lys og fysik:
- Skygger.
- Refleksioner.
- Spejlbilleder.
- Lyskilder.
- Tyngdekraft.
- Røg, ild og vand.

Tekst:
- Stavning.
- Vejskilte.
- Logoer.
- Nummerplader.
- Bogstaver og symboler.

Video:
- Læbesynkronisering.
- Ansigter, der ændrer form.
- Genstande, der forsvinder.
- Urealistiske bevægelser.
- Skiftende baggrunde.
- Uoverensstemmelser mellem lyd og billede.

Hvert punkt skal kunne markeres som:

- Ikke undersøgt.
- Ingen bemærkninger.
- Mulig uregelmæssighed.
- Dokumenteret uoverensstemmelse.
- Ikke relevant.

Der skal kunne tilføjes noter, billedudsnit og tidskoder.

## §11 Omvendt billedsøgning

Integrér en arbejdsgang til:

- Google Lens.
- Bing Visual Search.
- TinEye.
- Yandex Images.

Brugeren skal kunne vælge mellem:

- Hele billedet.
- Et beskåret område.
- Et enkeltbillede fra en video.
- En eksisterende billed-URL.

Anvend kun dokumenterede integrationsmuligheder.

Hvis automatisk søgning ikke er mulig, skal appen forberede billedet til download eller kopiering og åbne den valgte søgetjeneste.

Materiale må aldrig automatisk uploades til eksterne tjenester.

Gør det muligt at registrere søgeresultater med:

- URL.
- Medie eller hjemmeside.
- Publiceringsdato.
- Land.
- Beskrivelse.
- Sammenfald.
- Forskelle.
- Skærmbillede.
- Vurdering af relevans.

Vis de registrerede fund kronologisk med det ældste kendte fund øverst.

## §12 Geolokation og tidskontrol

Implementér et kortmodul med Leaflet.

Brugeren skal kunne:

- Se GPS-koordinater fra filen.
- Indtaste et påstået optagelsessted.
- Placere en manuel markør.
- Sammenligne to positioner.
- Beregne afstanden mellem positioner.
- Registrere geografiske kendetegn.
- Åbne positioner i relevante korttjenester.

Integrér desuden:

- Solopgang og solnedgang.
- Solens retning og højde på et angivet tidspunkt.
- Historiske vejrdata gennem eksempelvis Open-Meteo.
- Temperatur.
- Nedbør.
- Skydække.
- Vindretning.
- Vindhastighed.

Vis datakilde, tidspunkt, tidszone og geografisk præcision.

Forklar, at historiske vejrdata kan være modeldata og ikke nødvendigvis lokale observationer.

Gør det muligt at sammenligne oplysningerne med det, der kan ses på billedet eller videoen.

## §13 OCR og tekstgenkendelse

Brug Tesseract.js til lokal tekstgenkendelse.

Understøt som minimum dansk og engelsk.

Lad brugeren markere områder med:

- Vejskilte.
- Butiksnavne.
- Nummerplader.
- Adresser.
- Reklamer.
- Telefonnumre.
- Dokumenter.
- Vandmærker.

Vis den genkendte tekst, så den kan redigeres, kopieres og anvendes i en søgning efter brugerens aktive valg.

## §14 AI-assistent og analyseprompt

Lav en knap med teksten "Generér analyseprompt".

Knappen skal samle relevante oplysninger fra undersøgelsen i en struktureret prompt, som brugeren kan kopiere til eksempelvis ChatGPT, Claude eller Gemini.

Prompten skal kunne tilpasses, så fortrolige oplysninger udelades.

Den genererede prompt skal bede AI-modellen om at:

- Beskrive, hvad der faktisk kan observeres.
- Undersøge mulige tegn på manipulation.
- Identificere geografiske kendetegn.
- Undersøge lys, skygger og refleksioner.
- Undersøge tidsmæssige uoverensstemmelser.
- Identificere mulige AI-artefakter.
- Opstille alternative naturlige forklaringer.
- Foreslå konkrete journalistiske undersøgelser.
- Skelne mellem observationer, hypoteser og dokumentation.
- Undlade at opfinde oplysninger.
- Angive, hvad der ikke kan afgøres.

Lav en funktion til at indsætte AI-modellens svar i verifikationsjournalen.

Forbered en struktureret JSON-skabelon til import af AI-resultater.

AI-resultater skal altid markeres som maskinelle vurderinger.

## §15 Verifikationsjournal

Hver undersøgelse skal have en kronologisk journal.

Journalen skal automatisk registrere:

- Oprettelse af undersøgelsen.
- Indlæsning af filer.
- Gennemførte analyser.
- Anvendte værktøjer.
- Tekniske fund.
- Eksterne søgninger, som brugeren har registreret.
- Ændringer i vurderingen.
- Egne noter.
- Dato og klokkeslæt.

Brugeren skal kunne oprette manuelle journalposter.

Inddel fund i:

- Teknisk observation.
- Bekræftet oplysning.
- Uoverensstemmelse.
- Hypotese.
- Uafklaret spørgsmål.
- Ekstern dokumentation.
- Kildeoplysning.
- AI-vurdering.

Hvert fund skal kunne tilknyttes en fil, en URL, et billedudsnit eller en tidskode.

## §16 Samlet vurdering

Vurder følgende fire dimensioner hver for sig:

1. Materialets dokumenterede oprindelse.
2. Tegn på digital manipulation.
3. Tegn på generativ AI.
4. Overensstemmelse med den påståede sammenhæng.

Undgå en samlet pointscore.

Brug tydelige statusmarkeringer:

Grøn: Bekræftet.
Blå: Delvist bekræftet.
Grå: Uafklaret.
Gul: Uoverensstemmelser.
Orange: Stærke indikationer.
Rød: Dokumenteret modstrid eller manipulation.
Lilla: Dokumenteret anvendelse af generativ AI.

Vis altid det konkrete grundlag for en status.

Den journalistiske konklusion skal vælges og godkendes manuelt af brugeren.

Følgende konklusioner skal være tilgængelige:

- Verificeret i den angivne sammenhæng.
- Delvist verificeret.
- Kan ikke verificeres.
- Autentisk materiale i forkert sammenhæng.
- Mistanke om manipulation.
- Dokumenteret manipulation.
- Mistanke om AI-generering.
- Dokumenteret helt eller delvist AI-genereret.

Flere konklusioner skal kunne være relevante samtidig.

## §17 Rapport og eksport

Generér en professionel rapport i A4-format med:

- Sagsnummer.
- Titel.
- Dato.
- Undersøger.
- Miniature af materialet.
- Den oprindelige påstand.
- Samlet journalistisk vurdering.
- Væsentlige fund.
- Tekniske oplysninger.
- Metadata.
- SHA-256-fingeraftryk.
- Analysebilleder.
- Relevante videobilleder.
- Geografiske oplysninger.
- Eksterne kilder og links.
- Uafklarede spørgsmål.
- Metodiske begrænsninger.
- Kronologisk verifikationsjournal.

Brugeren skal selv kunne vælge, hvilke dele rapporten indeholder.

Tilbyd:

- Intern rapport.
- Anonymiseret rapport.
- PDF-eksport.
- JSON-eksport.
- Udskrift.

Ved anonymiseret eksport skal brugeren kunne udelade kildenavne, GPS, serienumre, filnavne, metadata, billeder og personhenførbare noter.

Vis altid en forhåndsvisning inden eksport.

## §18 Arkiv og søgning

Opret en oversigt over tidligere undersøgelser.

Vis:

- Miniature.
- Sagsnummer.
- Titel.
- Dato.
- Filtype.
- Kildekategori.
- Status.
- Konklusion.
- Seneste ændring.

Gør det muligt at søge og filtrere efter:

- Dato.
- Filtype.
- Status.
- Kilde.
- Geografisk område.
- AI-indikationer.
- Manipulation.
- Konklusion.
- Egne tags.

Tilbyd både listevisning og kortvisning.

## §19 Kildebeskyttelse og privatliv

Dette er et journalistisk værktøj, der kan behandle fortroligt materiale.

Derfor gælder følgende:

- Ingen automatisk upload af filer.
- Ingen tracking.
- Ingen Google Analytics.
- Ingen skjult kommunikation med tredjepart.
- Ingen API-nøgler i kildekoden.
- Ingen API-nøgler i et offentligt GitHub-repository.
- Ingen eksterne opslag uden aktivt brugerinput.
- Ingen automatisk lagring af originalfiler uden brugerens valg.
- Tydelig information om lokal lagring og browserens lagerbegrænsninger.
- Mulighed for at slette hele undersøgelser.
- Mulighed for at rydde alle lokale data.
- Mulighed for en midlertidig undersøgelse uden permanent lagring.

Opret en særlig fortrolig tilstand, hvor alle eksterne tjenester, kortfliser, geokodning, vejropslag, AI-tjenester og eksterne billedsøgninger er deaktiveret.

Forklar tydeligt, at lokal browserlagring ikke i sig selv er krypteret eller en sikker backup.

## §20 Leverance og kvalitetssikring

Lever en komplet webapp med alle nødvendige filer.

Projektet skal blandt andet indeholde:

- index.html
- CSS-filer
- Modulopdelte JavaScript-filer
- Nødvendige lokale biblioteker eller build-konfiguration
- Web Workers
- Manifest
- Service Worker
- Ikoner
- README.md
- Dokumentation af analysemetoder
- Installationsvejledning til GitHub Pages
- Oversigt over tredjepartsbiblioteker og licenser

Projektet skal kunne leveres som en samlet ZIP-fil.

Test alle implementerede funktioner.

Test med almindelige kamerabilleder, redigerede billeder, skærmbilleder, billeder uden metadata, syntetiske billeder, videoer og beskadigede filer.

Kontrollér, at der ikke opstår JavaScript-fejl, og at brugerens data bevares ved genindlæsning, når lokal lagring er valgt.

Hvis alle funktioner ikke kan realiseres i en statisk webapp, skal du prioritere en stabil og brugbar løsning.

Dokumentér præcist, hvilke funktioner der er:

- Fuldt implementeret.
- Delvist implementeret.
- Afhængige af eksterne tjenester.
- Afhængige af en fremtidig backend.
- Endnu ikke tilgængelige.

Du må ikke skjule tekniske begrænsninger bag simulerede resultater.

Udvikl den faktiske webapp og lever den færdige kode. Stop ikke ved en mockup, en kravspecifikation eller en udviklingsplan.
