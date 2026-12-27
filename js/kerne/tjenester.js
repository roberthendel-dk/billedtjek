// Billedsøgning sker altid i en ny fane, hvor brugeren selv afleverer billedet. Appen sender intet.
// maade: 'fil' hentes som billede.jpg, fordi indsæt ikke virker hos Google og Bing (prøvet 27.12.2026 i Chrome på Mac). Ellers udklipsholderen.
export const SOEGETJENESTER = {
  google: { navn: 'Google Billeder', url: 'https://images.google.com/', maade: 'fil', billede: 'Klik på kameraet i søgefeltet, og vælg eller træk billede.jpg ind.', adresse: 'Klik på kameraet, og indsæt adressen i linkfeltet.', styrke: 'God til steder, bygninger og genstande.' },
  bing: { navn: 'Bing Billeder', url: 'https://www.bing.com/images', maade: 'fil', billede: 'Klik på kameraet i søgefeltet, og vælg eller træk billede.jpg ind.', adresse: 'Klik på kameraet, og indsæt adressen.', styrke: 'Finder ofte lignende motiver.' },
  tineye: { navn: 'TinEye', url: 'https://tineye.com/', billede: 'Indsæt med Cmd+V eller Ctrl+V på forsiden. Sortér derefter efter ældste.', adresse: 'Indsæt adressen i feltet. Sortér derefter efter ældste.', styrke: 'Finder samme billede, ikke lignende motiver.' },
  yandex: { navn: 'Yandex Images', url: 'https://yandex.com/images/', billede: 'Klik på kameraet i søgefeltet, og indsæt med Cmd+V eller Ctrl+V.', adresse: 'Klik på kameraet, og indsæt adressen.', styrke: 'Dækker russisksprogede sider bedre end de andre. Tjenesten er russisk.' },
};
// De eksterne tjenester, appen kan kontakte, og hvad de får at vide.
export const TJENESTER = {
  kort: { navn: 'OpenStreetMap, kort', vaerter: ['https://tile.openstreetmap.org'], sender: 'Hvilket udsnit af kortet du ser på. Det kan afsløre det sted, du undersøger.' },
  sted: { navn: 'OpenStreetMap, stedssøgning', vaerter: ['https://nominatim.openstreetmap.org'], sender: 'Den tekst, du søger efter.' },
  dmi: { navn: 'DMI', vaerter: ['https://opendataapi.dmi.dk'], sender: 'Stedet, afrundet til ca. 1 km, som midten af et søgeområde samt dato og tidspunkt.' },
  vision: { navn: 'Google Cloud Vision', vaerter: ['https://vision.googleapis.com'], sender: 'Billedet, formindsket og uden metadata, samt din egen nøgle. Bruges til at finde sider med samme billede.' },
  openmeteo: { navn: 'Open-Meteo', vaerter: ['https://archive-api.open-meteo.com', 'https://customer-archive-api.open-meteo.com'], sender: 'Stedets koordinater med to decimaler (ca. 1 km) samt datoen.' },
};
// Leverandørernes egne kontroller af usynlige vandmærker, kontrolleret 27.12.2026. Appen åbner kun siden; brugeren afleverer selv filen.
export const VANDMAERKETJENESTER = {
  synthid: { navn: 'SynthID Detector', ejer: 'Google', url: 'https://synthid.com/', om: 'Finder SynthID i billeder, video og lyd fra blandt andre Google, OpenAI, NVIDIA og Kakao. Kræver login.' },
  openai: { navn: 'OpenAI Verify', ejer: 'OpenAI', url: 'https://openai.com/research/verify', om: 'Finder SynthID og Content Credentials i billeder og lyd fra OpenAI. Undersøger ikke video.' },
};
