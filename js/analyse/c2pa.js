// Content Credentials. Alt foregår lokalt: Eksterne manifester og online spærrekontrol er altid slået fra.
import { kildetype } from './kildetype.js';
export const C2PAVERSION = 1, LISTEDATO = '2026-12-27', BIBLIOTEK = '@contentauth/c2pa-web 0.17.5';
const V = new URL('../../vendor/c2pa/', import.meta.url).href;
export const TILSTANDE = {
  betroet: ['Gyldig og betroet signatur', 'Signaturen er intakt, og udstederen står på tillidslisten. Filen er ikke ændret, siden den blev signeret. Det siger ikke, om motivet er sandt.'],
  gyldig: ['Gyldig signatur med ukendt tillidsstatus', 'Signaturen er intakt, men udstederen står ikke på tillidslisten. Alle kan lave et certifikat med et vilkårligt navn, så navnet kan ikke bruges som dokumentation.'],
  ugyldig: ['Ugyldig signatur', 'Signaturen kan ikke godkendes. Det er en grund til at undersøge sagen, men ikke bevis på manipulation.'],
  ingen: ['Ingen signatur fundet', 'Det er helt almindeligt og ikke mistænkeligt. De færreste kameraer og programmer signerer, og mange tjenester fjerner signaturen ved upload.'],
  ukendt: ['Kunne ikke undersøges', ''],
};
const FEJL = {
  'claimSignature.mismatch': 'Signaturen passer ikke til oplysningerne. De er ændret efter signeringen, eller signaturen er beskadiget.', 'claimSignature.missing': 'Signaturen mangler.', 'claimSignature.outsideValidity': 'Certifikatet var ikke gyldigt på signeringstidspunktet, eller der mangler et tidsstempel.',
  'assertion.dataHash.mismatch': 'Filens indhold er ændret efter signeringen.', 'assertion.bmffHash.mismatch': 'Filens indhold er ændret efter signeringen.', 'assertion.boxesHash.mismatch': 'Filens indhold er ændret efter signeringen.', 'assertion.hashedURI.mismatch': 'En af de signerede oplysninger er ændret.', 'assertion.missing': 'En signeret oplysning mangler.',
  'signingCredential.untrusted': 'Udstederen står ikke på tillidslisten.', 'signingCredential.expired': 'Certifikatet er udløbet, og der er intet betroet tidsstempel, som viser, at det var gyldigt ved signeringen.', 'signingCredential.revoked': 'Certifikatet er trukket tilbage.', 'signingCredential.invalid': 'Certifikatet opfylder ikke kravene.', 'timeStamp.untrusted': 'Tidsstemplet kommer fra en ukendt udsteder.', 'timeStamp.mismatch': 'Tidsstemplet passer ikke til signaturen.', 'timeStamp.outsideValidity': 'Tidsstemplets certifikat var ikke gyldigt.',
  'cawg.ica.did_unavailable': 'En identitet, der er knyttet til filen, kan ikke bekræftes uden et opslag på nettet. Opslaget er spærret.', 'ingredient.manifest.mismatch': 'Oplysninger om et tidligere led i historikken er ændret.', 'ingredient.manifest.missing': 'Oplysninger om et tidligere led i historikken mangler.', 'claim.malformed': 'Manifestet er ikke opbygget korrekt.', 'manifest.multipleParents': 'Manifestet angiver flere oprindelige filer.', 'general.error': 'Manifestet kunne ikke læses korrekt.',
};
const HANDLING = { created: 'Skabt', opened: 'Åbnet', edited: 'Redigeret', cropped: 'Beskåret', color_adjustments: 'Farver justeret', adjustedColor: 'Farver justeret', drawing: 'Tegnet på', filtered: 'Filter anvendt', placed: 'Element indsat', removed: 'Element fjernet', resized: 'Størrelse ændret', orientation: 'Drejet eller spejlet', converted: 'Konverteret', transcoded: 'Omkodet', repackaged: 'Pakket om uden omkodning', published: 'Publiceret', redacted: 'Oplysninger udeladt', enhanced: 'Forbedret', watermarked: 'Vandmærket', dubbed: 'Eftersynkroniseret', translated: 'Oversat', addedText: 'Tekst tilføjet', deleted: 'Slettet', trimmed: 'Klippet', unknown: 'Ukendt handling' };
const program = a => typeof a === 'string' ? a : a?.name ? [a.name, a.version].filter(Boolean).join(' ') : '';

// Oversætter bibliotekets svar. Ren funktion.
export function opsummer(store, liste = null) {
  const m = store.manifests || {}, aktiv = m[store.active_manifest]; if (!aktiv) return { tilstand: 'ukendt', grund: 'Manifestet kunne ikke læses.' };
  const res = store.validation_results?.activeManifest || {}, koder = [...new Set([...(res.failure || []), ...(store.validation_status || [])].map(x => x.code))], delta = [...new Set((store.validation_results?.ingredientDeltas || []).flatMap(d => d.validationDeltas?.failure || []).map(x => x.code))].filter(k => k !== 'signingCredential.untrusted');
  const ok = (res.success || []).map(x => x.code), IDENTITET = 'cawg.ica.did_unavailable'; let tilstand = { Trusted: 'betroet', Valid: 'gyldig', Invalid: 'ugyldig' }[store.validation_state] || 'ukendt';
  // Et identitetsopslag, vi selv har spærret, må ikke gøre en ellers gyldig signatur ugyldig.
  if (tilstand === 'ugyldig' && koder.includes(IDENTITET) && !delta.length && koder.every(k => k === IDENTITET || k === 'signingCredential.untrusted') && ok.includes('claimSignature.validated')) tilstand = ok.includes('signingCredential.trusted') ? 'betroet' : 'gyldig';
  const kunCertifikat = tilstand === 'ugyldig' && koder.includes('signingCredential.expired') && koder.every(k => k === IDENTITET || k.startsWith('signingCredential.')) && ok.some(k => /^assertion\.(dataHash|bmffHash|boxesHash)\.match$/.test(k)), led = [], set = new Set(), ai = [];
  const gaa = (id, rolle, rod) => {
    const x = m[id]; if (!x || set.has(id) || set.size > 50) return; set.add(id); const ing = x.ingredients || []; for (const i of ing) if (i.active_manifest) gaa(i.active_manifest, i.relationship === 'parentOf' ? 'Tidligere udgave' : 'Indsat element', rod && i.relationship === 'parentOf');
    const handlinger = (x.assertions || []).filter(a => /^c2pa\.actions/.test(a.label)).flatMap(a => a.data?.actions || []).map(a => { const k = kildetype(a.digitalSourceType), kort = String(a.action || '').replace(/^c2pa\./, ''), navn = Object.hasOwn(HANDLING, kort) ? HANDLING[kort] : kort; if (k?.ai) ai.push({ grad: k.ai === 'helt' && kort === 'created' && rod ? 'helt' : 'delvist', tekst: `${navn}: ${k.navn}`, program: program(a.softwareAgent) || program(x.claim_generator_info?.[0]) }); return { navn, tid: a.when || null, program: program(a.softwareAgent), oprindelse: k?.navn || null, beskrivelse: typeof a.description === 'string' ? a.description : null }; });
    led.push({ rolle, titel: x.title || '', program: program(x.claim_generator_info?.[0]) || x.claim_generator || '', signeret: x.signature_info?.time || null, udsteder: x.signature_info?.issuer || '', navn: x.signature_info?.common_name || '', handlinger, uden: ing.filter(i => !i.active_manifest).map(i => i.title || 'Uden navn') });
  };
  gaa(store.active_manifest, 'Denne fil', true); const s = aktiv.signature_info || {};
  return { tilstand, kunCertifikat, tidUbekraeftet: (res.informational || []).some(x => x.code === 'timeStamp.untrusted'), liste: tilstand === 'betroet' ? liste : null, udsteder: s.issuer || '', navn: s.common_name || '', serienummer: s.cert_serial_number || '', signeret: s.time || null, led, ai, aigrad: ai.some(a => a.grad === 'helt') ? 'helt' : ai.length ? 'delvist' : null,
    fejl: [...koder.map(k => ({ kode: k, tekst: FEJL[k] || 'Valideringen meldte en fejl.' })), ...delta.map(k => ({ kode: k, tekst: 'I et tidligere led: ' + (FEJL[k] || 'Valideringen meldte en fejl.') }))], raa: JSON.stringify(store, null, 1).slice(0, 300000) };
}
let klar, pem;
const hentTekst = async n => { const r = await fetch(V + n); if (!r.ok) throw Error('Kunne ikke hente ' + n); return r.text(); };
const start = () => klar ||= (async () => { const b = await import(V + 'c2pa-web.js'); return { b, c: await b.createC2pa({ wasmSrc: V + 'c2pa_bg.wasm', workerSrc: new URL('../../workers/c2paworker.js', import.meta.url) }) }; })().catch(e => { klar = null; throw e; });
const lister = () => pem ||= Promise.all(['C2PA-TRUST-LIST.pem', 'C2PA-TSA-TRUST-LIST.pem', 'ITL-anchors.pem', 'ITL-allowed.pem', 'ITL-store.cfg'].map(hentTekst)).catch(e => { pem = null; throw e; });
export async function undersoeg(fil, mime, { ekstraAnkre } = {}) {
  if (fil.size > 1e9) return { tilstand: 'ukendt', grund: 'Filen er over 1 GB, som er bibliotekets grænse.' };
  try {
    const [{ b, c }, [anker, tsa, ia, il, ic]] = await Promise.all([start(), lister()]), blob = new Blob([fil], { type: mime });
    const laes = async trust => { const r = await b.Reader.fromBlob(c, mime, blob, new b.Context({ verify: { remoteManifestFetch: false, ocspFetch: false, verifyTrust: true, verifyTimestampTrust: true }, trust, tsaTrust: { trustAnchors: tsa } })); if (!r) return null; try { return await r.manifestStore(); } finally { await r.free(); } };
    const s = await laes({ trustAnchors: ekstraAnkre ? anker + '\n' + ekstraAnkre : anker }); if (!s) return { tilstand: 'ingen' }; const r = opsummer(s, 'C2PA');
    if (r.tilstand === 'gyldig') { const g = await laes({ trustAnchors: ia, allowedList: il, trustConfig: ic }); const x = g && opsummer(g, 'aeldre'); if (x?.tilstand === 'betroet') return x; } return r;
  } catch (e) { const t = String(e?.message || e), u = t.match(/RemoteManifestUrl\("([^"]+)"\)/); return u ? { tilstand: 'ukendt', ekstern: u[1], grund: 'Signaturen ligger på en ekstern adresse og er ikke hentet.' } : { tilstand: 'ukendt', grund: 'Biblioteket kunne ikke læse filen: ' + t.slice(0, 300) }; }
}
