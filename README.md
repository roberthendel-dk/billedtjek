# VERIFIKATION

Webapp, der hjælper journalister med at undersøge billeder og videoer. Alt arbejde foregår i browseren. Udviklet af RH.

**Version 0.1.0 (fase 1 af 7).** Du kan oprette undersøgelser, få filer analyseret automatisk, føre journal, søge i arkivet samt eksportere og importere. Metadata, billedforensik, video, billedsøgning, kort, AI-modul og rapport er ikke bygget endnu og vises derfor ikke i appen.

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

## Når appen ændres

Hæv tallet i `CACHE` øverst i `sw.js`, og tilføj nye filer til listen `KERNE`, så offlineudgaven følger med.

## Test

Åbn `test.html` for at teste programlogikken i din egen browser. `test/browser.mjs` gennemløber hele appen med Playwright. `proever/` afprøver de tunge biblioteker.

## Indhold

`js/` programmet · `workers/` analyse i baggrunden · `vendor/` biblioteker · `docs/` beslutninger, datamodel, testplan, tredjepart og kravspecifikation · `mockups/` skitser fra fase 0 · `ikoner/`

Repoet er offentligt. Læg aldrig rigtigt sagsmateriale her.

## Licens

GPL-3.0-or-later, se `LICENSE`. Tredjepartsbiblioteker har egne licenser, se `docs/tredjepart.md`.
