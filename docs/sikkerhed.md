# Sikkerhed og kildebeskyttelse

## Hvor data ligger

- Alt ligger i browserens IndexedDB på din egen computer. Der er ingen server og ingen konto.
- Lageret er **ikke krypteret** og er ikke en sikkerhedskopi. Brug en krypteret disk, og eksportér vigtige undersøgelser.
- Originalfiler gemmes kun, hvis du vælger det. Fortrolige undersøgelser gemmer heller ikke miniaturer og udsnit, medmindre du vælger det.
- En midlertidig undersøgelse ligger kun i hukommelsen og forsvinder, når siden lukkes.
- Sletning fjerner data fra appen, men overskriver dem ikke sikkert på disken.

## Hvem kan se hvad

| Hvem | Kan se |
|---|---|
| GitHub, som leverer siden | At appen er åbnet, tidspunkt og IP-adresse. Ikke hvad du arbejder med |
| En ekstern tjeneste, du siger ja til | Det, der står i dialogen, og din IP-adresse |
| En billedsøgetjeneste | Billedet, når du selv afleverer det |
| Browserudvidelser | Kan læse alt på siden. Brug en ren browserprofil til fortroligt materiale |
| Andre projekter på samme `github.io`-adresse | Kan teknisk læse appens lager. Brug et eget subdomæne, se README |

## Spærring af netkald

1. Al netadgang går gennem `js/kerne/netvaerk.js` med en fast liste over tjenester. En test fanger direkte kald andre steder.
2. Sidens indholdsregler (CSP) tillader kun de samme adresser. I en fortrolig undersøgelse strammes de til kun appens egne filer.
3. Service workeren afviser alle eksterne kald, som du ikke har sagt ja til i den pågældende fane.
4. Biblioteker, der selv kan foretage netkald, kører i workers bag `workers/netlaas.js`.

Kan browseren ikke køre en service worker, for eksempel i et privat vindue, mangler lag 3. Det vises under Indstillinger.

## Rapporter

Den anonymiserede rapport bygges ud fra en liste over det, der må komme med (`js/analyse/rapport.js`). Nye felter i appen er derfor udeladt, til de aktivt skrives ind. Før du kan hente rapporten, søges den færdige PDF igennem for undersøgelsens navne, filnavne, steder, koordinater, serienumre, mailadresser og telefonnumre.

**Kontrollen kan ikke** se, hvad billeder viser, genkende omskrivninger eller vurdere, om flere uskyldige oplysninger tilsammen peger på kilden. Det gælder for eksempel tidspunkter i journalen. Et menneske skal læse rapporten igennem.

JSON-eksporten er beregnet til flytning og sikkerhedskopi. Den er **ikke** anonymiseret eller krypteret.

## Mennesker før teknik

Appen beskytter ikke mod overvågning af computeren, telefonen eller nettet. Aftal med kilden, hvordan materialet afleveres, og involvér redaktionens sikkerhedsansvarlige i følsomme sager.

## Fejl i sikkerheden

Skriv en fejl i repoet uden at nævne en konkret sag. Læg aldrig rigtigt sagsmateriale i repoet, som er offentligt.
