// Indlæses før biblioteker, der selv kan foretage netkald. Låsen gælder i workeren, også når service workeren ikke er aktiv.
const egen = self.fetch.bind(self), tilladt = u => { try { const x = new URL(u, self.location.href); return x.origin === self.location.origin || x.protocol === 'blob:' || x.protocol === 'data:'; } catch { return false; } };
const laas = (navn, value) => Object.defineProperty(self, navn, { value, writable: false, configurable: false });
laas('fetch', (r, o) => tilladt(typeof r === 'object' && 'url' in r ? r.url : r) ? egen(r, o) : Promise.reject(new TypeError('Eksternt kald spærret af VERIFIKATION')));
for (const n of ['XMLHttpRequest', 'WebSocket', 'EventSource', 'WebTransport']) if (n in self) laas(n, undefined);
