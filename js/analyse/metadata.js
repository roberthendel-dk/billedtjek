// Oversætter rå metadata til en fælles form. Tager imod bibliotekernes resultat og gør ikke selv noget med filen.
import { kildetype } from './kildetype.js';
export const METADATAVERSION = 1;
const tekst = x => { const v = x && typeof x === 'object' && !Array.isArray(x) && ('description' in x || 'value' in x) ? x.description ?? x.value : x; return v == null ? '' : Array.isArray(v) ? v.map(tekst).filter(Boolean).join(', ') : typeof v === 'object' ? Object.entries(v).map(([a, b]) => `${a}: ${tekst(b)}`).join('; ') : String(v).replace(/\0/g, '').trim(); };
const REDIGERING = /photoshop|lightroom|gimp|affinity|capture one|snapseed|pixelmator|luminar|dxo|picsart|canva|photo mechanic|photoscape|paint\.net|facetune|vsco|premiere|final cut|imovie|davinci|resolve|capcut|inshot|after effects|kinemaster|acdsee|darktable|rawtherapee|photodirector|corel/i;
const OMKODNING = /lavf|ffmpeg|handbrake|imagemagick|graphicsmagick|libvips|\bgd-jpeg\b|pillow/i;
const GENERATOR = /midjourney|dall[·\-\s]?e\b|stable[ -]?diffusion|adobe firefly|comfyui|automatic1111|novelai|ideogram|leonardo\.ai|invokeai|dreamstudio|bing image creator|runway|\bsora\b|\bveo\b|\bflux\b|\bimagen\b/i;

// "2023:11:03 09:12:44" + "+01:00" og XMP's ISO-form. Zone er null, når filen ikke oplyser den.
export function laesTidspunkt(s, zone) {
  const m = String(s || '').trim().match(/^(\d{4})[:\-](\d\d)[:\-](\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?(?:\.\d+)?)?\s*(Z|UTC|[+\-]\d\d:?\d\d)?$/); if (!m || +m[1] < 1800 || +m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > 31 || +(m[4] || 0) > 23) return null;
  const z = m[7] || (/^[+\-]\d\d:?\d\d$|^Z$/.test(String(zone || '').trim()) ? zone.trim() : null); return { dato: `${m[1]}-${m[2]}-${m[3]}`, tid: m[4] ? `${m[4]}:${m[5]}${m[6] ? ':' + m[6] : ''}` : '', zone: !z ? null : /^(Z|UTC)$/.test(z) ? '+00:00' : z.replace(/^([+\-]\d\d):?(\d\d)$/, '$1:$2') };
}
export const visKameratid = t => t ? `${t.dato.split('-').reverse().join('.')}${t.tid ? ' kl. ' + t.tid.replaceAll(':', '.') : ''} (${t.zone ? 'UTC' + (t.zone === '+00:00' ? '' : t.zone) : 'tidszone ukendt'})` : '';

function byg() {
  const felter = [], norm = { tider: {}, gps: null, fotografer: [], software: [], kamera: '' }, ai = [];
  return { felter, norm, ai,
    // Samme værdi fra flere kilder vises én gang. Forskellige værdier vises hver for sig.
    felt(navn, ...par) { const m = new Map(); for (const [v, k] of par) { const t = tekst(v); if (t) m.set(t, [...(m.get(t) || []), k]); } for (const [v, k] of m) felter.push({ navn, vaerdi: v, kilde: [...new Set(k)].join(', ') }); return [...m.keys()]; },
    tid(art, v, zone, kilde) { const t = laesTidspunkt(v, zone); if (t) (norm.tider[art] ||= []).push({ ...t, kilde }); },
    program(v, kilde) { const t = tekst(v); if (!t || norm.software.some(s => s.navn === t)) return; norm.software.push({ navn: t, kilde, art: GENERATOR.test(t) ? 'generator' : REDIGERING.test(t) ? 'redigering' : OMKODNING.test(t) ? 'omkodning' : null }); if (GENERATOR.test(t)) ai.push({ felt: kilde, vaerdi: t, betyder: 'Programmet kan lave billeder med generativ AI' }); },
    faerdig(raa) { norm.kamera = [...new Set(felter.filter(f => ['Kameraproducent', 'Kameramodel'].includes(f.navn)).map(f => f.vaerdi))].join(' '); return { felter, norm, ai, raa }; } };
}
export function raaGrupper(t) {
  const ud = {}; let plads = 400000; const NAVN = { exif: 'EXIF', iptc: 'IPTC', xmp: 'XMP', icc: 'ICC-farveprofil', jfif: 'JFIF', png: 'PNG', pngText: 'PNG-tekst', photoshop: 'Photoshop', makerNotes: 'Producentens noter', mpf: 'Flere billeder (MPF)', gif: 'GIF', riff: 'RIFF', composite: 'Beregnet af ExifReader' };
  for (const [g, tags] of Object.entries(t)) { if (['file', 'Thumbnail', 'gps', 'pngFile'].includes(g) || !tags || typeof tags !== 'object') continue; const l = []; for (const [n, v] of Object.entries(tags)) { if (n === '_raw' || n === 'base64' || n === 'image') continue; let s = tekst(v); if (!s) continue; if (s.length > 4000) s = s.slice(0, 4000) + ` … (forkortet, ${s.length} tegn)`; if ((plads -= s.length + n.length) < 0) { l.push(['Forkortet', 'Resten af metadata er udeladt, fordi mængden er for stor']); break; } l.push([n, s]); } if (l.length) ud[NAVN[g] || g] = l; }
  return ud;
}
export function fraBillede(t) {
  const b = byg(), e = t.exif || {}, i = t.iptc || {}, x = t.xmp || {}, g = t.gps || {}, p = { ...t.png, ...t.pngText }, med = (v, s) => { const y = tekst(v); return y ? y + s : ''; };
  b.felt('Kameraproducent', [e.Make, 'EXIF'], [x.Make, 'XMP']); b.felt('Kameramodel', [e.Model, 'EXIF'], [x.Model, 'XMP']); b.felt('Objektiv', [e.LensModel, 'EXIF'], [x.Lens || x.LensModel, 'XMP']); b.felt('Serienummer, kamera', [e.BodySerialNumber || e.CameraSerialNumber, 'EXIF'], [x.SerialNumber, 'XMP']); b.felt('Serienummer, objektiv', [e.LensSerialNumber, 'EXIF']);
  b.felt('ISO', [e.ISOSpeedRatings || e.PhotographicSensitivity, 'EXIF']); b.felt('Blænde', [tekst(e.FNumber).replace('.', ','), 'EXIF']); b.felt('Lukkertid', [med(e.ExposureTime, ' sek.'), 'EXIF']); b.felt('Brændvidde', [tekst(e.FocalLength).replace('.', ','), 'EXIF']);
  if (Number.isFinite(g.Latitude) && Number.isFinite(g.Longitude) && Math.abs(g.Latitude) <= 90 && Math.abs(g.Longitude) <= 180 && !(g.Latitude === 0 && g.Longitude === 0)) {
    const r = parseFloat(tekst(e.GPSImgDirection)); b.norm.gps = { lat: g.Latitude, lng: g.Longitude, hoejde: Number.isFinite(g.Altitude) ? g.Altitude : null, retning: Number.isFinite(r) ? r : null, usikkerhed: parseFloat(tekst(e.GPSHPositioningError)) || null, kilde: 'EXIF' }; gpsFelter(b);
  } else if (g.Latitude === 0 && g.Longitude === 0) b.felt('GPS-koordinater', ['0, 0. Det er næsten altid et tomt felt og bruges ikke', 'EXIF']);
  b.norm.fotografer = b.felt('Fotograf', [e.Artist, 'EXIF'], [i['By-line'], 'IPTC'], [x.creator, 'XMP']); b.felt('Kreditering', [i.Credit, 'IPTC'], [x.Credit, 'XMP']); b.felt('Copyright', [e.Copyright, 'EXIF'], [i['Copyright Notice'], 'IPTC'], [x.rights, 'XMP']); b.felt('Beskrivelse', [e.ImageDescription, 'EXIF'], [i['Caption/Abstract'], 'IPTC'], [x.description, 'XMP']); b.felt('Overskrift', [i.Headline, 'IPTC'], [x.Headline, 'XMP']); b.felt('Nøgleord', [i.Keywords, 'IPTC'], [x.subject, 'XMP']);
  b.felt('Sted i tekst', [[i['Sub-location'], i.City, i['Province/State'], i['Country/Primary Location Name']].map(tekst).filter(Boolean).join(', '), 'IPTC'], [[x.Location, x.City, x.State, x.Country].map(tekst).filter(Boolean).join(', '), 'XMP']);
  b.felt('Software', [e.Software, 'EXIF'], [x.CreatorTool, 'XMP'], [i['Originating Program'], 'IPTC'], [p.Software, 'PNG']); for (const [v, k] of [[e.Software, 'EXIF Software'], [x.CreatorTool, 'XMP CreatorTool'], [i['Originating Program'], 'IPTC'], [p.Software, 'PNG Software'], [e.ProcessingSoftware, 'EXIF ProcessingSoftware']]) b.program(v, k); if (tekst(x.History)) b.felt('Redigeringshistorik', ['Findes i XMP. Se rå metadata', 'XMP']);
  b.tid('optaget', tekst(e.DateTimeOriginal), tekst(e.OffsetTimeOriginal), 'EXIF DateTimeOriginal'); b.tid('optaget', tekst(x.DateCreated), null, 'XMP DateCreated'); const id = tekst(i['Date Created']).replace(/^(\d{4})-?(\d\d)-?(\d\d)$/, '$1-$2-$3'), it = tekst(i['Time Created']).replace(/^(\d\d):?(\d\d):?(\d\d)([+\-]\d\d):?(\d\d)$/, '$1:$2:$3$4:$5'); b.tid('optaget', id && it ? id + ' ' + it : id, null, 'IPTC Date Created');
  b.tid('digitaliseret', tekst(e.DateTimeDigitized), tekst(e.OffsetTimeDigitized), 'EXIF DateTimeDigitized'); b.tid('aendret', tekst(e.DateTime), tekst(e.OffsetTime), 'EXIF DateTime'); b.tid('aendret', tekst(x.ModifyDate), null, 'XMP ModifyDate'); b.tid('eksport', tekst(x.MetadataDate), null, 'XMP MetadataDate');
  if (tekst(e.GPSDateStamp) && /^\d{1,2}:\d{1,2}:\d/.test(tekst(e.GPSTimeStamp))) b.tid('gps', tekst(e.GPSDateStamp) + ' ' + tekst(e.GPSTimeStamp).split(':').map(v => String(Math.floor(+v)).padStart(2, '0')).join(':'), 'Z', 'EXIF GPS');
  const k = kildetype(tekst(x.DigitalSourceType)); if (k) { b.felt('Registreret oprindelse', [k.navn, 'XMP DigitalSourceType']); if (k.ai) b.ai.push({ felt: 'XMP DigitalSourceType', vaerdi: k.kode, betyder: k.navn }); }
  for (const [v, f] of [[x.Credit, 'XMP Credit'], [i.Credit, 'IPTC Credit']]) if (/(made|edited) with google ai/i.test(tekst(v))) b.ai.push({ felt: f, vaerdi: tekst(v), betyder: /edited/i.test(tekst(v)) ? 'Google angiver, at billedet er redigeret med AI' : 'Google angiver, at billedet er lavet med AI' });
  for (const [v, f] of [[p.parameters, 'PNG parameters'], [e.UserComment, 'EXIF UserComment']]) if (/Steps: \d+[\s\S]*(Sampler|CFG scale|Seed):/.test(tekst(v))) b.ai.push({ felt: f, vaerdi: tekst(v).slice(0, 1500), betyder: 'Indstillinger fra en billedgenerator af typen Stable Diffusion' });
  for (const f of ['prompt', 'workflow']) if (/"class_type"|"nodes"\s*:/.test(tekst(p[f]))) b.ai.push({ felt: 'PNG ' + f, vaerdi: tekst(p[f]).slice(0, 1500), betyder: 'Arbejdsgang fra billedgeneratoren ComfyUI' });
  const r = b.faerdig(raaGrupper(t)); r.provenance = tekst(x.provenance) || null; r.skaermbillede = /screenshot/i.test(tekst(e.UserComment)) || k?.kode === 'screenCapture'; return r;
}
const kompas = g => ['nord', 'nordøst', 'øst', 'sydøst', 'syd', 'sydvest', 'vest', 'nordvest'][Math.round(((g % 360) + 360) % 360 / 45) % 8];
function gpsFelter(b) { const g = b.norm.gps, d = (n, k) => String(n.toFixed(k)).replace('.', ','); b.felt('GPS-koordinater', [`${g.lat.toFixed(6)}, ${g.lng.toFixed(6)}` + (g.usikkerhed ? `, oplyst usikkerhed ${d(g.usikkerhed, 0)} m` : ''), g.kilde]); if (g.hoejde != null) b.felt('Højde', [d(g.hoejde, 0) + ' m', g.kilde]); if (g.retning != null) b.felt('Kameraretning', [`${d(g.retning, 0)}° (${kompas(g.retning)})`, g.kilde]); }
export function fraVideo(spor) {
  const b = byg(), g = spor.find(s => s['@type'] === 'General') || {}, x = g.extra || {}, v = spor.find(s => s['@type'] === 'Video') || {};
  b.felt('Kameraproducent', [g.Encoded_Hardware_CompanyName || x.com_apple_quicktime_make || x.make, 'Video']); b.felt('Kameramodel', [g.Encoded_Hardware_Name || g.Encoded_Hardware_Model || x.com_apple_quicktime_model || x.model || x.com_android_model, 'Video']); b.felt('Styresystem', [[g.Encoded_OperatingSystem_Name, g.Encoded_OperatingSystem_Version || x.com_android_version].filter(Boolean).join(' '), 'Video']); b.felt('Objektiv', [x.com_apple_quicktime_camera_lens_model, 'Video']);
  const m = String(g.Recorded_Location || '').match(/^([\d.]+)°([NS])\s+([\d.]+)°([EW])(?:\s+(-?[\d.]+)m)?/), iso = String(x.com_apple_quicktime_location_ISO6709 || x.xyz || '').match(/^([+\-][\d.]+)([+\-][\d.]+)([+\-][\d.]+)?/);
  if (m || iso) { const lat = m ? +m[1] * (m[2] === 'S' ? -1 : 1) : +iso[1], lng = m ? +m[3] * (m[4] === 'W' ? -1 : 1) : +iso[2]; if ((lat || lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) { b.norm.gps = { lat, lng, hoejde: m ? (m[5] != null ? +m[5] : null) : iso[3] ? +iso[3] : null, retning: null, usikkerhed: parseFloat(x.com_apple_quicktime_location_accuracy_horizontal) || null, kilde: 'Video' }; gpsFelter(b); } }
  b.norm.fotografer = b.felt('Fotograf', [g.Performer || g.Director || x.artist, 'Video']); b.felt('Copyright', [g.Copyright, 'Video']); b.felt('Titel', [g.Title, 'Video']); b.felt('Beskrivelse', [g.Description || g.Comment, 'Video']);
  b.felt('Software', [g.Encoded_Application, 'Video'], [g.Encoded_Library, 'Video'], [v.Encoded_Library, 'Videospor'], [x.encoder, 'Video']); for (const n of new Set([g.Encoded_Application, g.Encoded_Library, x.encoder])) b.program(n, 'Videoens software');
  b.tid('optaget', g.Recorded_Date, null, 'Optagelsestidspunkt'); b.tid('fil', g.Encoded_Date, null, 'Videofilen dannet'); b.tid('aendret', g.Tagged_Date, null, 'Videofilen mærket');
  const raa = {}, navn = { General: 'Generelt', Video: 'Video', Audio: 'Lyd', Text: 'Undertekster', Other: 'Andet', Menu: 'Kapitler' }; let n = 0; for (const s of spor) { const l = []; for (const [k, y] of Object.entries(s)) if (k === 'extra') for (const [a, z] of Object.entries(y || {})) l.push([a, tekst(z).slice(0, 4000)]); else if (k !== '@type') l.push([k, tekst(y).slice(0, 4000)]); raa[`${navn[s['@type']] || s['@type']}${raa[navn[s['@type']]] ? ' ' + ++n : ''}`] = l; }
  const r = b.faerdig(raa); r.provenance = null; return r;
}
// Tidspunktet, der sammenholdes med kildens oplysning. Videofilens dannelse bruges kun, når intet bedre findes.
export const bedsteTid = n => n?.tider?.optaget?.[0] || n?.tider?.fil?.[0] || null;
