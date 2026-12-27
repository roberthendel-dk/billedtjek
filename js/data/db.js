// To lagre med samme grænseflade: IndexedDB og hukommelsen (midlertidige sager).
export const LAGRE = ['personer', 'filer', 'binaere', 'analyser', 'udsnit', 'soegefund', 'steder', 'tjekliste', 'vurderinger', 'journal'];
export const DBNAVN = 'verifikation-data';
export class Konflikt extends Error { constructor() { super('Sagen er ændret i en anden fane.'); this.name = 'Konflikt'; } }
let aaben;
const loefte = r => new Promise((ok, f) => { r.onsuccess = () => ok(r.result); r.onerror = () => f(r.error); });
export function aabn() {
  return aaben ||= new Promise((ok, f) => {
    const r = indexedDB.open(DBNAVN, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      const s = d.createObjectStore('sager', { keyPath: 'id' }); s.createIndex('sagsnummer', 'sagsnummer', { unique: true });
      for (const n of LAGRE) { const l = d.createObjectStore(n, { keyPath: 'id' }); l.createIndex('sag', 'sag'); if (n === 'filer') l.createIndex('sha256', 'sha256'); }
      d.createObjectStore('indstillinger');
    };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); aaben = null; }; ok(r.result); };
    r.onerror = () => { aaben = null; f(r.error); };
    r.onblocked = () => f(Error('Databasen er åben i en anden fane. Luk den, og prøv igen.'));
  });
}
const faerdig = t => new Promise((ok, f) => { t.oncomplete = () => ok(); t.onabort = () => f(t.error || Error('Skrivningen blev afbrudt.')); });
const nummer = (aar, n) => `VER-${aar}-${String(n).padStart(4, '0')}`;

export const idb = {
  async alle(lager, sag) { const t = (await aabn()).transaction(lager).objectStore(lager); return loefte(sag ? t.index('sag').getAll(sag) : t.getAll()); },
  async hent(lager, id) { return loefte((await aabn()).transaction(lager).objectStore(lager).get(id)); },
  async medSha(sha) { return loefte((await aabn()).transaction('filer').objectStore('filer').index('sha256').getAll(sha)); },
  async medNummer(nr) { return loefte((await aabn()).transaction('sager').objectStore('sager').index('sagsnummer').get(nr)); },
  // Alt i ét kald gemmes samlet eller slet ikke. Rettes sagens egne felter (sag), kontrolleres versionen i samme transaktion.
  // Tilføjes kun filer eller journalposter (roer), opdateres blot tidspunktet for seneste ændring.
  async skriv(ops, { sag, nyt = false, roer } = {}) {
    const d = await aabn(), t = d.transaction(['sager', ...new Set(ops.map(o => o.lager))], 'readwrite', { durability: 'strict' }), slut = faerdig(t); slut.catch(() => {});
    let fejl;
    try {
      if (sag) {
        const s = t.objectStore('sager');
        if (nyt) {
          if (!sag.sagsnummer) {
            const aar = new Date(sag.oprettet).getFullYear(), pre = `VER-${aar}-`;
            const k = await loefte(s.index('sagsnummer').getAllKeys(IDBKeyRange.bound(pre, pre + '\uffff')));
            const poster = await Promise.all(k.map(x => loefte(s.get(x))));
            sag.sagsnummer = nummer(aar, Math.max(0, ...poster.map(p => +p.sagsnummer.slice(pre.length) || 0)) + 1);
          }
        } else {
          const nu = await loefte(s.get(sag.id));
          if (!nu || nu.version !== sag.version) { fejl = new Konflikt(); throw fejl; }
          sag.version++;
        }
        s.put(sag);
      }
      if (roer) {
        const s = t.objectStore('sager'), nu = await loefte(s.get(roer));
        if (!nu) { fejl = Error('Undersøgelsen findes ikke længere.'); throw fejl; }
        nu.aendret = Date.now(); s.put(nu);
      }
      for (const o of ops) o.slet ? t.objectStore(o.lager).delete(o.slet) : t.objectStore(o.lager).put(o.post);
    } catch (e) { fejl = e; try { t.abort(); } catch { /* allerede afbrudt */ } }
    try { await slut; } catch (e) { if (sag && !nyt && !(fejl instanceof Konflikt)) sag.version--; throw fejl || e; }
  },
  async sletSag(id) {
    const d = await aabn(), t = d.transaction(['sager', ...LAGRE], 'readwrite'), slut = faerdig(t);
    t.objectStore('sager').delete(id);
    for (const n of LAGRE) t.objectStore(n).index('sag').openKeyCursor(id).onsuccess = e => { const c = e.target.result; if (c) { t.objectStore(n).delete(c.primaryKey); c.continue(); } };
    await slut;
  },
  async indstilling(n, v) {
    const d = await aabn(); if (v === undefined) return loefte(d.transaction('indstillinger').objectStore('indstillinger').get(n));
    const t = d.transaction('indstillinger', 'readwrite'), s = faerdig(t); t.objectStore('indstillinger').put(v, n); await s;
  },
};
const nyHukommelse = () => Object.fromEntries(['sager', ...LAGRE].map(n => [n, new Map()]));
let huk = nyHukommelse();
export const hukommelse = {
  async alle(l, sag) { return [...huk[l].values()].filter(p => !sag || p.sag === sag).map(p => structuredClone(p)); },
  async hent(l, id) { const p = huk[l].get(id); return p && structuredClone(p); },
  async skriv(ops, { sag, nyt, roer } = {}) {
    if (roer) huk.sager.get(roer).aendret = Date.now();
    if (sag) { if (!nyt) sag.version++; huk.sager.set(sag.id, structuredClone(sag)); }
    for (const o of ops) o.slet ? huk[o.lager].delete(o.slet) : huk[o.lager].set(o.post.id, structuredClone(o.post));
  },
  async sletSag(id) { huk.sager.delete(id); for (const n of LAGRE) for (const [k, p] of huk[n]) if (p.sag === id) huk[n].delete(k); },
  har: id => huk.sager.has(id), antal: () => huk.sager.size, toem() { huk = nyHukommelse(); },
};
export async function rydAlt() {
  if (aaben) { (await aaben).close(); aaben = null; }
  await new Promise((ok, f) => { const r = indexedDB.deleteDatabase(DBNAVN); r.onsuccess = ok; r.onerror = () => f(r.error); r.onblocked = () => f(Error('Appen er åben i en anden fane. Luk den, og prøv igen.')); });
  hukommelse.toem();
  for (const k of Object.keys(localStorage)) if (k.startsWith('verifikation-')) localStorage.removeItem(k);
  for (const k of await caches.keys()) if (k.startsWith('verifikation-')) await caches.delete(k);
}
