# VERIFIKATION

Webapp, der hjælper journalister med at undersøge billeder og videoer. Alt arbejde foregår i browseren. Udviklet af RH.

**Version 0.6.0 (fase 6 af 7).** Du kan oprette undersøgelser, få filer analyseret automatisk, holde metadata op mod kildens oplysninger, kontrollere digitale signaturer, analysere billeder, læse tekst i billeder, gennemgå video billede for billede, finde sceneskift og gentagelser, hente enkeltbilleder og lyd, søge omvendt på billeder, sammenligne positioner på kort, beregne solens placering, hente historisk vejr, undersøge oplysninger om AI, gennemgå en visuel tjekliste, lave en analyseprompt til en ekstern AI-assistent, samle en vurdering, føre journal, søge i arkivet samt eksportere og importere. Rapporten er endnu ikke bygget og vises ikke.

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

## Opdatering af tillidslister til digitale signaturer

1. Hent `C2PA-TRUST-LIST.pem` og `C2PA-TSA-TRUST-LIST.pem` fra mappen `trust-list` i `github.com/c2pa-org/conformance-public`.
2. Læg dem i `vendor/c2pa/`, og ret `LISTEDATO` i `js/analyse/c2pa.js`.
3. Hæv tallet i `CACHE` i `sw.js`.

Gør det gerne hver tredje måned. Filerne med `ITL-` er den ældre liste og opdateres ikke længere.

## Når appen ændres

Hæv tallet i `CACHE` øverst i `sw.js`, og tilføj nye filer til listen `KERNE`, så offlineudgaven følger med.

## Test

Åbn `test.html` for at teste programlogikken i din egen browser. `test/browser.mjs` gennemløber hele appen med Playwright. `proever/` afprøver de tunge biblioteker.

## Indhold

`js/` programmet · `workers/` analyse i baggrunden · `vendor/` biblioteker · `docs/` beslutninger, datamodel, testplan, tredjepart og kravspecifikation · `mockups/` skitser fra fase 0 · `ikoner/`

Repoet er offentligt. Læg aldrig rigtigt sagsmateriale her.

## Licens

GPL-3.0-or-later, se `LICENSE`. Tredjepartsbiblioteker har egne licenser, se `docs/tredjepart.md`.
