# Datamodel

IndexedDB `verifikation-data`, skemaversion 1. ID'er er `crypto.randomUUID()` med præfiks. Tidspunkter for hændelser gemmes i UTC og vises i brugerens tidszone.

| Lager | Præfiks | Indhold | Indeks |
|---|---|---|---|
| `sager` | `sag_` | Sagsnummer, titel, beskrivelse, felterne i §3, tags, fortrolig, gem originaler, konklusioner, oprettet, ændret | sagsnummer, ændret |
| `personer` | `per_` | Kilde, afsender, påstået fotograf | sag |
| `filer` | `fil_` | Navn, format, endelse, MIME, størrelse, mål, SHA-256, perceptuel hash, filsystemets dato, evt. `afledtAf` | sag, sha256 |
| `binaere` | filens eller udsnittets ID | Miniature og evt. original | – |
| `analyser` | `ana_` | Metode, version, parametre, resultat, sha256, grundlag, tid | sag, fil |
| `fund` | `fun_` | Kategori (§15), styrke, tekst, henvisning til fil, URL, udsnit eller tidskode | sag |
| `udsnit` | `uds_` | Fil, rektangel i billedets egne koordinater, note, evt. tidskode | sag, fil |
| `soegefund` | `soe_` | Felterne i §11 | sag, publiceret |
| `steder` | `ste_` | Type (fil, påstået, manuel), koordinater, præcision, kilde, kendetegn | sag |
| `tjekliste` | `tje_` | Punkt, svar, note, henvisninger | sag, fil |
| `vurderinger` | `vur_` | Dimension, status, grundlag (fund-ID'er), forslag eller godkendt. Tidligere vurderinger bevares | sag |
| `journal` | `jou_` | Type, tid, automatisk eller manuel, skabelon og henvisninger, tidligere udgaver | sag, tid |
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
- **Sletning** af en sag fjerner alle poster med sagens ID i én transaktion.
- **Migrering** sker trinvis og sletter aldrig felter, som den ikke kender.

## JSON-eksport

`{ format:'verifikation', skema:1, eksporteret, sag, personer, filer, … }`. Binære data ligger som base64 i `binaere` og er fravalgt som standard. Import validerer hele filen, før noget skrives. Nøgler til tjenester kommer aldrig med.
