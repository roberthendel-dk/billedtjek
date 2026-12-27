// IPTC's faste ord for, hvordan et billede er blevet til. Bruges både i metadata og C2PA.
const K = {
  digitalCapture: ['Optaget med digitalt kamera'], computationalCapture: ['Optaget med kamera og beregnet af flere optagelser'], negativeFilm: ['Digitaliseret fra negativ'], positiveFilm: ['Digitaliseret fra dias'], print: ['Digitaliseret fra papir'],
  minorHumanEdits: ['Lettere redigeret af et menneske'], humanEdits: ['Redigeret af et menneske'], algorithmicallyEnhanced: ['Forbedret af en algoritme'], digitalArt: ['Digital kunst'], digitalCreation: ['Skabt digitalt af et menneske'], softwareImage: ['Skabt af et program'], screenCapture: ['Skærmoptagelse'], virtualRecording: ['Optagelse af virtuel begivenhed'], dataDrivenMedia: ['Skabt ud fra data'],
  composite: ['Sammensat af flere dele'], compositeCapture: ['Sammensat af flere optagelser'], compositeSynthetic: ['Sammensat, herunder syntetiske dele'], algorithmicMedia: ['Skabt af en algoritme, ikke nødvendigvis AI'],
  trainedAlgorithmicMedia: ['Skabt med generativ AI', 'helt'], compositeWithTrainedAlgorithmicMedia: ['Sammensat, herunder dele skabt med generativ AI', 'delvist'],
};
export function kildetype(u) { const n = String(u || '').trim().split('/').pop(), k = Object.hasOwn(K, n) && K[n]; return n ? { kode: n, navn: k ? k[0] : n, ai: k ? k[1] || null : null } : null; }
