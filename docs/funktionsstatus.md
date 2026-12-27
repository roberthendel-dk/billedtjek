# Funktionsstatus

Samme oversigt findes i appen under Indstillinger. Ret den i `js/funktionsstatus.js`, og kør `node test/lav-funktionsstatus.mjs`.

- **Fuldt implementeret:** 29
- **Delvist implementeret:** 6
- **Afhængig af eksterne tjenester:** 7
- **Kræver en fremtidig backend:** 3
- **Endnu ikke tilgængelig:** 5

## §1 Teknik

| Funktion | Status | Bemærkning |
|---|---|---|
| Statisk webapp på GitHub Pages i en undermappe, uden backend | Fuldt implementeret | Ingen byggetrin og ingen CDN. |
| Installation som app og brug uden net | Fuldt implementeret | Installation afhænger af browseren. Store biblioteker kan hentes samlet i Indstillinger. |
| Dansk brugerflade, danske datoer, lys og mørk visning | Fuldt implementeret |  |
| Lagring i IndexedDB, eksport og import som JSON | Fuldt implementeret |  |
| Chrome, Edge, Firefox og Safari | Delvist implementeret | Afprøvet i Chromium. I Firefox og Safari er kun programlogikken kørt, ikke hele appen. |
| OpenCV.js | Endnu ikke tilgængelig | Fravalgt. Egen kode løser opgaverne med langt mindre data. |

## §3 Ny undersøgelse

| Funktion | Status | Bemærkning |
|---|---|---|
| Alle felter, flere filer pr. undersøgelse, usikre tidspunkter | Fuldt implementeret |  |
| JPG, PNG, WebP, HEIC, TIFF, AVIF, GIF, MP4, MOV og WebM | Fuldt implementeret | HEIC og TIFF vises med indbygget afkoder. HEVC-video afhænger af browseren. |
| AVI | Delvist implementeret | Vises og analyseres gennem en midlertidig kopi, som kan være langsom at lave. |

## §4 Filanalyse

| Funktion | Status | Bemærkning |
|---|---|---|
| Format, endelse, mål, farver, komprimering, SHA-256 og ens filer | Fuldt implementeret | Billeder over 256 MB får kun format og fingeraftryk. |

## §5 Metadata

| Funktion | Status | Bemærkning |
|---|---|---|
| EXIF, IPTC, XMP og videometadata, oversigt og alle rå felter | Fuldt implementeret | Afprøvet mod ExifTool på testfiler og et rigtigt iPhone-billede. Andre kameramærker er ikke afprøvet med rigtige filer. |
| Sammenholdelse med kildens oplysninger | Fuldt implementeret | Et sted skrevet som tekst skal først sættes på kortet. |

## §6 Digitale signaturer

| Funktion | Status | Bemærkning |
|---|---|---|
| Fem tilstande, udsteder, historik og AI-oplysninger | Fuldt implementeret |  |
| Kontrol af, om et certifikat er trukket tilbage | Endnu ikke tilgængelig | Kræver et opslag hos udstederen og er slået fra for at beskytte kilden. |
| Manifester på en ekstern adresse | Endnu ikke tilgængelig | Adressen vises, men hentes ikke. |

## §7 Billedforensik

| Funktion | Status | Bemærkning |
|---|---|---|
| Zoom, slider, sammenligning, markeringer, noter og udsnit | Fuldt implementeret |  |
| ELA, støj, kanter, kanaler, gråtoner, negativ, histogram, kontrast, gamma, perceptuel hash og pixels | Fuldt implementeret | Private vinduer i Firefox og Safari kan tilføje støj. Appen omgår den eller advarer. |
| Lokale komprimeringsforskelle | Delvist implementeret | Ser kun elementer, der ligger i filens eget 8 × 8-gitter. |
| Kopierede områder | Delvist implementeret | Finder ikke kopier, der er drejet, spejlet eller skaleret. |

## §8 Video

| Funktion | Status | Bemærkning |
|---|---|---|
| Afspiller, hastighed, trin på ét billede, tidskoder og markeringer | Fuldt implementeret | Kræver WebCodecs i browseren for præcise trin. |
| Kontaktark, sceneskift, gentagelser, forskel og lydbølge | Fuldt implementeret | Bløde overgange overses. Højst 300 billeder i et kontaktark. |
| Eksport af enkeltbilleder og lydspor | Fuldt implementeret |  |
| Meget lange og store videoer | Delvist implementeret | Ikke afprøvet over ti minutter eller 1 GB. |

## §9 AI-detektion

| Funktion | Status | Bemærkning |
|---|---|---|
| Metadata, signatur og manuel gennemgang | Fuldt implementeret |  |
| Lokal AI-detektor | Endnu ikke tilgængelig | Ingen af de undersøgte modeller opfyldte kravene. Se B-06 i docs/00-beslutninger.md. |
| Eksterne AI-detektorer | Afhængig af eksterne tjenester | Resultatet noteres i hånden. Appen kalder ingen detektor. |
| SynthID og andre lukkede vandmærker | Afhængig af eksterne tjenester | Kan kun aflæses af leverandørerne. Appen henviser til deres egne sider. |
| Automatiske kald til AI-tjenester | Kræver en fremtidig backend | En nøgle kan ikke gemmes sikkert i en offentlig statisk app. |

## §10 Visuel tjekliste

| Funktion | Status | Bemærkning |
|---|---|---|
| Alle 31 punkter med svar, noter, udsnit og tidskoder | Fuldt implementeret |  |

## §11 Omvendt billedsøgning

| Funktion | Status | Bemærkning |
|---|---|---|
| Google, Bing, TinEye og Yandex | Afhængig af eksterne tjenester | Appen klargør billedet og åbner tjenesten. Du afleverer det selv. |
| Automatisk søgning og hentning af resultater | Kræver en fremtidig backend | Tjenesterne har ingen dokumenteret adgang fra en statisk side. |
| Registrering af fund med det ældste øverst | Fuldt implementeret |  |

## §12 Geolokation

| Funktion | Status | Bemærkning |
|---|---|---|
| GPS, positioner, afstande og kendetegn | Fuldt implementeret |  |
| Sol: op, ned, retning og højde | Fuldt implementeret | Beregnes lokalt. Kontrolleret mod NOAA. |
| Kortfliser og stedssøgning | Afhængig af eksterne tjenester | OpenStreetMap. Stedssøgningen er ikke afprøvet mod den rigtige tjeneste fra en almindelig browser. |
| Historisk vejr | Afhængig af eksterne tjenester | DMI i Danmark. Open-Meteo ellers, slået fra, til vilkårene er læst. |

## §13 Tekstgenkendelse

| Funktion | Status | Bemærkning |
|---|---|---|
| Dansk og engelsk, områder, retning og kopiering | Fuldt implementeret | Skæve og slørede skilte læses ofte forkert. |
| Søgning med den læste tekst | Afhængig af eksterne tjenester | Kræver et klik og viser, hvad der sendes. |

## §14 Analyseprompt

| Funktion | Status | Bemærkning |
|---|---|---|
| Prompt med valgbare oplysninger, JSON-skabelon og import af svar | Fuldt implementeret | Ikke afprøvet med svar fra en rigtig AI-assistent. |
| Selve AI-svaret | Afhængig af eksterne tjenester | Du indsætter selv prompten hos assistenten. |

## §15 Journal

| Funktion | Status | Bemærkning |
|---|---|---|
| Automatiske og manuelle poster, alle otte typer og tilknytninger | Fuldt implementeret | Billedudsnit tilknyttes med "Gem som fund". |

## §16 Samlet vurdering

| Funktion | Status | Bemærkning |
|---|---|---|
| Fire dimensioner, syv statusser, otte konklusioner og historik | Fuldt implementeret | Ingen samlet karakter. |
| Automatisk gennemgang af nye filer | Fuldt implementeret | Video over ti minutter gennemgås efter et klik. Omvendt billedsøgning kan ikke ske automatisk, fordi tjenesterne ikke tillader det uden betalt adgang. |
| Udkast til konklusion, fund for og imod, næste skridt og spørgsmål til kilden | Fuldt implementeret | Faste regler. Brugeren godkender selv. |

## §17 Rapport

| Funktion | Status | Bemærkning |
|---|---|---|
| Intern og anonymiseret rapport som PDF, forhåndsvisning og udskrift | Fuldt implementeret | Skrifttypen dækker latinske, græske og kyrilliske tegn, ikke for eksempel arabisk. |
| Kontrol af den anonymiserede rapport | Delvist implementeret | Finder sagens kendte oplysninger, men ikke omskrivninger eller indhold i billeder. |

## §18 Arkiv

| Funktion | Status | Bemærkning |
|---|---|---|
| Søgning, filtre, liste og kortvisning med miniaturer | Fuldt implementeret |  |

## §19 Kildebeskyttelse

| Funktion | Status | Bemærkning |
|---|---|---|
| Ingen tracking, ingen automatisk upload, fortrolig tilstand og midlertidig undersøgelse | Fuldt implementeret | Kræver, at browseren tillader en service worker. |
| Krypteret lager og sikker overskrivning | Endnu ikke tilgængelig | Browseren giver ikke mulighed for det. Brug en krypteret disk. |
| Samarbejde og synkronisering mellem computere | Kræver en fremtidig backend | Flyt undersøgelser med JSON-eksport. |
