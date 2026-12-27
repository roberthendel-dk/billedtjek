# Datamodel

IndexedDB `verifikation-data`, skemaversion 1. ID'er er `crypto.randomUUID()` med præfiks. Tidspunkter for hændelser gemmes i UTC og vises i brugerens tidszone.

| Lager | Præfiks | Indhold | Indeks |
|---|---|---|---|
| `sager` | `sag_` | Sagsnummer, titel, beskrivelse, felterne i §3, tags, fortrolig, gem originaler, konklusioner, oprettet, ændret | sagsnummer (entydigt) |
| `personer` | `per_` | Kilde, afsender, påstået fotograf | sag |
| `filer` | `fil_` | Navn, format, endelse, MIME, størrelse, mål, SHA-256, filsystemets dato, status og tekniske oplysninger fra filanalysen. `afledt` (video, tid, nummer, omkodet) findes på enkeltbilleder fra en video | sag, sha256 |
| `binaere` | `min:` eller `org:` + filens ID, `uds:` + udsnittets ID | Miniature, original eller udsnit | sag |
| `analyser` | `ana_` | Fil, metode (`metadata`, `c2pa`, `detektor` eller `ai-svar`), version, værktøj, tillidslistens dato, resultat, sha256, tid. Højst én pr. fil og metode for `metadata` og `c2pa`; `detektor` og `ai-svar` kan der være flere af; en ny kørsel erstatter den gamle, og journalen bevarer sporet | sag |
| `udsnit` | `uds_` | Fil, art (`markering`, `ocr` eller `tid`), rektangel i det viste billedes pixels, note, metode og indstilling, læst tekst, områdets type, tid. `tid` er en markering i en video og har `fra` i sekunder i stedet for et rektangel. Billedet ligger i `binaere` som `uds:` + ID | sag |
| `soegefund` | `soe_` | Fil, URL, medie, publiceringsdato (dag, måned eller år), land, beskrivelse, sammenfald, forskelle, relevans, `datoOk` og `matchOk` (brugerens to bekræftelser), skærmbillede. Billedet ligger i `binaere` som `skd:` + ID | sag |
| `steder` | `ste_` | Art `paastaaet`, `manuel` eller `kendetegn`. Positioner har koordinater, præcision, kilde, note og den stedtekst, de blev sat ud fra. Kendetegn har type, beskrivelse, fil, position og udfald. GPS fra filer gemmes ikke her, men læses fra metadata | sag |
| `tjekliste` | `tje_` | Punkt, svar (`ikke`, `ingen`, `mulig`, `dokumenteret`, `irrelevant`), note, udsnit, tidskode. Højst én pr. fil og punkt | sag, fil |
| `vurderinger` | `vur_` | Art `dimension` (dimension, status, begrundelse, grundlag, nøgler på godkendte forslag), `konklusion` (en eller flere konklusioner, begrundelse) eller `afvist` (nøgle på et afvist forslag). Seneste gælder, og de tidligere bevares. Forslag gemmes ikke, men beregnes | sag |
| `journal` | `jou_` | Tid, automatisk eller manuel, kategori (§15), skabelon og henvisninger eller fri tekst, fil, URL, tidskode, tidligere udgaver, `maskinel` (model og dato) for poster fra detektorer og AI-assistenter, `styrke` (`bloed`) for fund fra billed- og videoanalyse og tjekliste. Et fund er en post med kategori | sag |
| `indstillinger` | nøgle | Tema, undersøgers navn, tilladte tjenester | – |

## Fælles typer

```js
Tid = { praecision: 'praecis' | 'omtrentlig' | 'interval' | 'ukendt', fra, til, zone /* IANA, forskydning eller null */, kilde }
Grundlag = { type: 'original' | 'nedskaleret' | 'konverteret', skala, vaerktoej }
Styrke = 'haard' | 'bloed' | 'oplysning' | 'maskinel'
```

## Regler

- **Anonymisering:** Automatiske journalposter gemmes som skabelon med henvisninger, for eksempel `{skabelon:'fil-indlaest', fil:'fil_…'}`. Navnet slås op ved visning. Rapporten kan derfor udelade det sikkert.
- **Fortrolig sag:** `binaere` skrives kun efter aktivt valg.
- **Midlertidig sag:** Samme struktur, men i hukommelsen. Intet skrives til IndexedDB.
- **Samtidige faner:** Sagens egne felter har et versionsnummer, som kontrolleres i samme transaktion som skrivningen. Er sagen ændret i en anden fane, bliver brugeren spurgt.
- **Sletning** af en sag fjerner alle poster med sagens ID i én transaktion.
- **Migrering** sker trinvis og sletter aldrig felter, som den ikke kender.

## JSON-eksport

`{ format:'verifikation', skema:1, eksporteret, sag, personer, filer, … }`. Binære data ligger som base64 i `binaere` og er fravalgt som standard. Import validerer hele filen, før noget skrives. Nøgler til tjenester og huskede tilladelser kommer aldrig med.
