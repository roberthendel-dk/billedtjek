# VERIFIKATION

Webapp, der hjælper journalister med at undersøge billeder og videoer. Alt arbejde foregår i browseren. Udviklet af RH.

**Version 1.4.0.** Du kan oprette undersøgelser, få filer analyseret automatisk, holde metadata op mod kildens oplysninger, kontrollere digitale signaturer, analysere billeder og video, læse tekst, søge omvendt på billeder, sammenligne steder, sol og vejr, undersøge oplysninger om AI, føre journal, samle en vurdering og lave en intern eller anonymiseret rapport.

Begynd med [brugervejledningen](https://roberthendel-dk.github.io/billedtjek/vejledning.html). Se [funktionsstatus](docs/funktionsstatus.md) for, hvad appen kan og ikke kan, og [sikkerhed](docs/sikkerhed.md), før du arbejder med fortroligt materiale.

## Eksterne tjenester

Ingen kontaktes, før du selv har trykket og sagt ja. Alt er spærret i fortrolig tilstand.

| Tjeneste | Bruges til | Får |
|---|---|---|
| OpenStreetMap, kort | Kortfliser | Det kortudsnit, du ser på, og appens domæne |
| OpenStreetMap, stedssøgning (Nominatim) | Koordinater ud fra et stednavn | Søgeteksten og appens domæne |
| DMI, frie data | Målinger i Danmark | Stedet afrundet til ca. 1 km, dato og tidspunkt |
| Open-Meteo | Modeldata i resten af verden. Slået fra, til vilkårene er læst | Stedet afrundet til ca. 1 km og dato |

Gratis adgang til Open-Meteo gælder kun ikke-kommerciel brug. Egen nøgle kan indsættes i Indstillinger og bliver i browseren. Google, Bing, TinEye og Yandex åbnes i en ny fane. Hos Google og Bing vælger du den hentede fil, hos TinEye og Yandex indsætter du billedet. SynthID Detector og OpenAI Verify åbnes også i en ny fane, hvor du selv afleverer filen.

## Udgivelse på GitHub Pages

1. Gå til **Settings → Pages**.
2. Vælg **Deploy from a branch**, `main` og `/ (root)`, og tryk **Save**.
3. Efter et par minutter ligger appen på `https://roberthendel-dk.github.io/billedtjek/`.

Der er intet byggetrin.

## Brug et eget subdomæne til fortroligt materiale

Alle projekter på `roberthendel-dk.github.io` deler browserlager og kan teknisk læse hinandens data. Med et eget subdomæne får VERIFIKATION sit eget lager.

1. Opret en CNAME-post hos din domæneudbyder, for eksempel `verifikation`, der peger på `roberthendel-dk.github.io`.
2. Skriv domænet under **Settings → Pages → Custom domain**, og slå **Enforce HTTPS** til.
3. Eksportér dine undersøgelser først. Data følger ikke med til den nye adresse, men kan importeres der.

## Sikkerhedskopi

Undersøgelser ligger kun i den browser, du bruger. Lageret er ikke krypteret, og browseren kan slette det. Tryk **Eksportér** på undersøgelsens overblik, og gem filen et sikkert sted. JSON-filen er heller ikke krypteret.

## Installation på computeren

Appen kan installeres i Chrome og Edge fra adresselinjen, i Safari på Mac med **Arkiv → Føj til Dock** og på iPad med **Del → Føj til hjemmeskærm**. Under **Indstillinger** kan alle biblioteker hentes på én gang, så analyserne virker uden net.

Vil du lægge appen et andet sted end GitHub Pages, så pak `verifikation-1.4.0.zip` ud på et webhotel med HTTPS. Den virker ikke ved at dobbeltklikke på `index.html`.

## Kendte begrænsninger

- Ingen metode i appen kan alene vise, om et materiale er ægte.
- Appen er afprøvet i Chromium. I Firefox og Safari er kun programlogikken i `test.html` kørt. iPad er ikke afprøvet.
- Brug et almindeligt vindue. Private vinduer i Firefox og Safari tilføjer støj til videobilleder og sletter undersøgelserne, når de lukkes.
- Der er ingen AI-detektor i appen, og SynthID kan ikke aflæses.
- Kopierede områder findes ikke, hvis de er drejet, spejlet eller skaleret.
- Videoer over ti minutter eller 1 GB er ikke afprøvet.
- Rapporten kan ikke vise arabisk, kinesisk og andre tegn uden for latinsk, græsk og kyrillisk.

## Opdatering af tillidslister til digitale signaturer

1. Hent `C2PA-TRUST-LIST.pem` og `C2PA-TSA-TRUST-LIST.pem` fra mappen `trust-list` i `github.com/c2pa-org/conformance-public`.
2. Læg dem i `vendor/c2pa/`, og ret `LISTEDATO` i `js/analyse/c2pa.js`.
3. Hæv tallet i `CACHE` i `sw.js`.

Gør det gerne hver tredje måned. Filerne med `ITL-` er den ældre liste og opdateres ikke længere.

## Opdatering af biblioteker

1. Hent den nye version fra npm eller projektets side, og erstat filerne i mappen under `vendor/`.
2. Ret version og SHA-256 i `docs/tredjepart.md`. `c2pa-web.js` og `pako.min.js` skal samles med esbuild, se samme fil.
3. Er der kommet nye filer til, skal de stå i `KERNE` i `sw.js` eller `STORE` i `js/kerne/offline.js`.
4. Hæv tallet i `BIBLIOTEK` og `CACHE` i `sw.js`, og kør `test.html`.

## Når appen ændres

Hæv tallet i `CACHE` øverst i `sw.js`, og tilføj nye filer til listen `KERNE`, så offlineudgaven følger med.

## Test

Åbn `test.html` for at teste programlogikken i din egen browser. `test/browser.mjs` gennemløber hele appen med Playwright. `proever/` afprøver de tunge biblioteker.

## Indhold

`js/` programmet · `workers/` analyse i baggrunden · `vendor/` biblioteker · `docs/` beslutninger, datamodel, analysemetoder, sikkerhed, funktionsstatus, testrapport, tredjepart og kravspecifikation · `mockups/` skitser fra fase 0 · `ikoner/`

Repoet er offentligt. Læg aldrig rigtigt sagsmateriale her.

## Versionshistorik

| Version | Indhold |
|---|---|
| 1.4.0 | Ét resultat og højst ét spørgsmål ad gangen, automatisk billedsøgning med Google Cloud Vision og egen nøgle, lettere sletning på oversigten |
| 1.3.0 | Automatisk gennemgang af filer, korte spørgsmål til det, kun et menneske kan afgøre, og ét samlet opslag af sted og vejr |
| 1.2.0 | Hjælp til at konkludere: udkast, fund for og imod, næste skridt, spørgsmål til kilden og formuleringer |
| 1.1.0 | Ny brugerflade: start med en fil, og følg fem spørgsmål |
| 1.0.2 | Opdager og omgår den støj, som private vinduer lægger på billeddata |
| 1.0.1 | Nyt forsøg, når hentningen af en af appens filer bliver afbrudt |
| 1.0.0 | Rapport, kontrol af anonymisering, brug uden net, brugervejledning og funktionsstatus |
| 0.6.0 | AI-detektion, visuel tjekliste, analyseprompt og samlet vurdering |
| 0.5.0 | Videoanalyse |
| 0.4.0 | Omvendt billedsøgning, geolokation, sol og vejr |
| 0.3.0 | Billedanalyse og tekstgenkendelse |
| 0.2.0 | Metadata og digitale signaturer |
| 0.1.0 | Undersøgelser, filanalyse, journal, arkiv og fortrolig tilstand |

## Licens

GPL-3.0-or-later, se `LICENSE`. Tredjepartsbiblioteker har egne licenser, se `docs/tredjepart.md`.
