// Automatiske journalposter gemmes som skabelon og henvisning. Navne slås op her, så de kan udelades i en anonym rapport.
import { antal } from '../kerne/format.js';
import { TJENESTER, SOEGETJENESTER } from '../kerne/tjenester.js';
import { tidskode } from '../analyse/video.js';
import { PUNKTER, SVAR } from '../analyse/tjekliste.js';
import { DIMENSIONER, STATUSSER, KONKLUSIONER } from '../analyse/vurdering.js';
import { MEDTAG } from '../analyse/rapport.js';
import { FELTER } from '../analyse/aiprompt.js';
import { METODER, VIDEOMETODER } from '../analyse/forklaringer.js';
export const FELTNAVNE = { titel: 'arbejdstitel', beskrivelse: 'beskrivelse', paastand: 'påstand', paastaaetTid: 'påstået tidspunkt', paastaaetSted: 'påstået sted', fotograf: 'påstået fotograf', kilde: 'kilde', kildetype: 'kildetype', modtaget: 'modtaget', modtagetVia: 'modtaget via', url: 'oprindelig URL', noter: 'egne noter', tags: 'tags', arbejdsstatus: 'status', gemOriginaler: 'lagring af originalfiler', gemMiniaturer: 'lagring af miniaturer' };
const lille = s => /^[A-ZÆØÅ]{2}/.test(s) ? s : s[0].toLowerCase() + s.slice(1); // lader AI, GPS og SHA stå med stort
const T = {
  'sag-oprettet': d => d.midlertidig ? 'Midlertidig undersøgelse oprettet' : 'Undersøgelse oprettet',
  'sag-aendret': d => 'Sagsoplysninger ændret: ' + d.felter.map(f => FELTNAVNE[f] || f).join(', '),
  'fortrolig-til': () => 'Markeret som fortrolig', 'fortrolig-fra': () => 'Fortrolig markering fjernet',
  'fil-indlaest': (d, f) => `Fil indlæst: ${f(d.fil)}`,
  'videobillede': (d, f) => `Enkeltbillede hentet fra ${f(d.video)} ved ${tidskode(d.tid)}${d.omkodet ? ' (omkodet kopi)' : ''}: ${f(d.fil)}`, 'video-kopi': (d, f) => `Midlertidig afspilningskopi lavet af ${f(d.fil)} med FFmpeg. Originalen er ikke ændret`, 'lyd-eksporteret': (d, f) => `Lydspor hentet fra ${f(d.fil)} som ${String(d.format).toUpperCase()}${d.omkodet ? ', omkodet' : ', uden omkodning'}`,
  'fil-analyseret': (d, f) => `Filanalyse gennemført for ${f(d.fil)}. SHA-256 beregnet. Værktøjer: ${d.vaerktoejer.join(', ')}`,
  'fil-fejl': (d, f) => `Filanalyse mislykkedes for ${f(d.fil)}`,
  'fil-endelse': (d, f) => `${f(d.fil)} har endelsen .${d.endelse}, men indholdet er ${d.format}`,
  'fil-dublet': (d, f) => `${f(d.fil)} findes også i ${antal(d.antal, 'anden undersøgelse', 'andre undersøgelser')}`,
  'fil-afkortet': (d, f) => `${f(d.fil)} mangler sin slutmarkering og er formentlig afkortet`,
  'fil-fjernet': d => 'En fil blev fjernet fra undersøgelsen' + (d.sha ? ` (SHA-256 begynder med ${d.sha})` : ''),
  'fil-samme-sag': d => `Samme fil blev tilføjet igen og derfor afvist (SHA-256 begynder med ${d.sha})`,
  'original-genvalgt': (d, f) => `Originalfilen til ${f(d.fil)} blev valgt igen. SHA-256 passer`,
  'original-afvist': (d, f) => `En anden fil blev forsøgt brugt som ${f(d.fil)} og afvist. SHA-256 passer ikke`,
  'materiale': (d, f) => `${f(d.fil)} registreret som ${d.til}`,
  'metadata-laest': (d, f) => d.antal ? `Metadata læst i ${f(d.fil)}` : `Metadata undersøgt i ${f(d.fil)}. Ingen af de prioriterede oplysninger findes`,
  'metadata-ai': (d, f) => `Metadata i ${f(d.fil)} indeholder oplysninger om AI (${d.felter.join(', ')}). Oplysningen er ikke signeret og kan være tilføjet eller ændret af enhver`,
  'c2pa': (d, f) => `Digital signatur undersøgt i ${f(d.fil)}: ${{ betroet: 'gyldig og betroet', gyldig: 'gyldig, ukendt tillidsstatus', ugyldig: 'ugyldig', ingen: 'ingen signatur fundet', ukendt: 'kunne ikke undersøges' }[d.tilstand] || 'ukendt'}`,
  'analyse-brugt': (d, f) => `${(METODER[d.metode] || VIDEOMETODER[d.metode])?.navn || 'Analyse'} brugt på ${f(d.fil)}${d.stoej ? '. Browseren tilføjede støj til billeddata, så resultatet kan være unøjagtigt' : ''}`,
  'auto-gennemgang': (d, f) => `Automatisk gennemgang af ${f(d.fil)}: ${[d.kopi != null && (d.kopi ? `${antal(d.kopi, 'par', 'par')} områder ligner hinanden${d.moenster ? ', formentlig et naturligt mønster' : ''}` : 'ingen kopierede områder fundet'), d.klip != null && (d.klip ? antal(d.klip, 'muligt klip', 'mulige klip') : 'ingen klip fundet'), d.gentag && antal(d.gentag, 'forløb går igen', 'forløb går igen'), d.tekst ? 'tekst fundet' : 'ingen læsbar tekst fundet', d.fejl && antal(d.fejl, 'trin mislykkedes', 'trin mislykkedes')].filter(Boolean).join(', ')}`,
  'ocr': (d, f) => `Tekst læst i ${f(d.fil)} med Tesseract.js 7.0.0`,
  'udsnit-gemt': (d, f) => `Markering gemt i ${f(d.fil)}`, 'udsnit-slettet': (d, f) => `Markering slettet i ${f(d.fil)}`,
  'ekstern-soegning': d => d.sendt ? `${antal(d.sendt, 'billede', 'billeder')} sendt til ${d.tjeneste} for at søge på nettet. ${antal(d.fundet, 'side', 'sider')} fundet` : `Ekstern søgning efter ${{ tekst: 'læst tekst', adresse: 'billedadresse' }[d.art] || 'billede'} åbnet hos ${d.tjeneste}`,
  'ekstern-opslag': d => `${{ sted: 'Sted søgt', vejr: 'Vejr hentet', kort: 'Kort vist' }[d.art] || 'Opslag foretaget'} hos ${d.tjeneste}`, 'position-aabnet': d => `Position åbnet hos ${d.tjeneste}`,
  'tjeneste-husket': d => `Tilladelse husket for denne undersøgelse: ${(TJENESTER[d.tjeneste] || SOEGETJENESTER[d.tjeneste])?.navn || d.tjeneste}`, 'tjenester-glemt': () => 'Tilladelser til eksterne tjenester tilbagekaldt',
  'soegefund-registreret': () => 'Fund fra billedsøgning registreret', 'soegefund-rettet': () => 'Fund fra billedsøgning rettet', 'soegefund-slettet': () => 'Et fund fra billedsøgning blev slettet',
  'sted-gemt': d => (d.art === 'kendetegn' ? 'Geografisk kendetegn' : d.art === 'paastaaet' ? 'Påstået position' : 'Position') + (d.nyt ? ' registreret' : ' rettet'), 'sted-slettet': d => (d.art === 'kendetegn' ? 'Et geografisk kendetegn' : 'En position') + ' blev slettet',
  'tjekliste-brugt': (d, f) => `Visuel tjekliste brugt på ${f(d.fil)}`, 'tjekpunkt': (d, f) => `Tjekliste for ${f(d.fil)}, ${(PUNKTER[d.punkt] || 'ukendt punkt').toLowerCase()}: ${(SVAR[d.svar] || 'ukendt').toLowerCase()}`,
  'detektor-registreret': (d, f) => `Resultat fra ${d.sted === 'lokal' ? 'lokal' : 'ekstern'} AI-detektor registreret for ${f(d.fil)}: ${d.model}`, 'detektor-slettet': (d, f) => `Resultat fra en AI-detektor slettet for ${f(d.fil)}`, 'vandmaerke-aabnet': d => `Kontrol af vandmærke åbnet hos ${d.tjeneste}`,
  'prompt-kopieret': (d, f) => `Analyseprompt om ${f(d.fil)} kopieret. Oplysninger valgt til: ${d.felter.map(x => FELTER.find(y => y.id === x)?.navn.toLowerCase() || x).join(', ') || 'ingen'}${d.redigeret ? '. Teksten er rettet før kopiering' : ''}`,
  'ai-svar-importeret': (d, f) => `Svar fra ekstern AI-assistent importeret for ${f(d.fil)}: ${d.model}. Maskinel vurdering`, 'ai-svar-slettet': (d, f) => `Svar fra ekstern AI-assistent slettet for ${f(d.fil)}`,
  'vurdering-aendret': d => `Vurdering af ${lille(DIMENSIONER[d.dimension]?.[0] || 'ukendt')} ${d.fra ? `ændret fra ${STATUSSER[d.fra]} til` : 'sat til'} ${STATUSSER[d.til] || 'ukendt'}${d.forslag ? '. Appens forslag er godkendt' : ''}`,
  'forslag-afvist': d => `Appens forslag om ${lille(DIMENSIONER[d.dimension]?.[0] || 'ukendt')} afvist: ${STATUSSER[d.status] || 'ukendt'}`, 'afvisning-fortrudt': d => `Et afvist forslag om ${lille(DIMENSIONER[d.dimension]?.[0] || 'ukendt')} vises igen`,
  'konklusion-aendret': d => d.konklusioner.length ? `Journalistisk konklusion godkendt: ${d.konklusioner.map(k => KONKLUSIONER[k] || k).join('; ')}` : 'Journalistisk konklusion fjernet',
  'eksporteret': d => 'Undersøgelsen eksporteret som JSON' + (d.originaler ? ' med originalfiler' : ' uden originalfiler'),
  'rapport-lavet': d => `${d.anonym ? 'Anonymiseret' : 'Intern'} rapport ${d.udskrift ? 'åbnet til udskrift' : 'hentet som PDF'}${d.anonym && d.medtaget?.length ? '. Medtaget efter aktivt valg: ' + d.medtaget.map(k => lille(MEDTAG[k]?.[0] || 'ukendt')).join('; ') : ''}`,
  'importeret': () => 'Undersøgelsen importeret fra JSON', 'gemt-permanent': () => 'Midlertidig undersøgelse gemt permanent',
  'post-slettet': () => 'En manuel journalpost blev slettet',
};
export function posttekst(p, filer) {
  if (!p.auto) return p.tekst; const f = id => filer.find(x => x.id === id)?.navn || 'en fjernet fil';
  return kendtSkabelon(p.skabelon) ? T[p.skabelon](p.data, f) : 'Ukendt hændelse';
}
export const kendtSkabelon = s => Object.hasOwn(T, s);
