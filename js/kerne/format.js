// Danske formater for tal, datoer og usikre tidspunkter.
const to = n => String(n).padStart(2, '0');
export const tal = (n, dec = 0) => Number(n).toLocaleString('da-DK', { maximumFractionDigits: dec });
export const antal = (n, en, flere) => `${tal(n)} ${n === 1 ? en : flere}`;
export function stoerrelse(b) {
  const e = ['byte', 'kB', 'MB', 'GB']; let i = 0, n = b; while (n >= 1000 && i < 3) { n /= 1000; i++; }
  return `${tal(n, i > 1 ? 1 : 0)} ${e[i]}`;
}
export const dag = t => { const d = new Date(t); return `${to(d.getDate())}.${to(d.getMonth() + 1)}.${d.getFullYear()}`; };
export const klokken = t => { const d = new Date(t); return `${to(d.getHours())}.${to(d.getMinutes())}`; };
export const tidspunkt = t => `${dag(t)} kl. ${klokken(t)}`;
export const varighed = s => { const t = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60; return (t ? t + ' t. ' : '') + (t || m ? m + ' min. ' : '') + tal(r, 1) + ' sek.'; };

// "21.12.2026", "12.2026" og "2026" bliver til ISO-tekst. Ugyldigt giver undefined, tomt giver ''.
export function laesDato(s) {
  s = s.trim(); if (!s) return '';
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (m) m = [0, m[3], m[2], m[1]];
  m ||= s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/);
  if (m) { const [d, mm, a] = [+m[1], +m[2], +m[3]], x = new Date(Date.UTC(a, mm - 1, d)); return x.getUTCMonth() === mm - 1 && x.getUTCDate() === d && a > 1800 ? `${a}-${to(mm)}-${to(d)}` : undefined; }
  m = s.match(/^(\d{1,2})[.\/-](\d{4})$/); if (m) return +m[1] >= 1 && +m[1] <= 12 ? `${m[2]}-${to(m[1])}` : undefined;
  return /^(18|19|20|21)\d\d$/.test(s) ? s : undefined;
}
export function laesKlokken(s) {
  s = s.trim(); if (!s) return ''; const m = s.match(/^(\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?$/);
  return m && +m[1] < 24 && +m[2] < 60 && +(m[3] || 0) < 60 ? `${to(m[1])}:${m[2]}${m[3] ? ':' + m[3] : ''}` : undefined;
}
export const visDato = iso => iso ? iso.split('-').reverse().join('.') : '';
export const visKlokken = t => t ? t.replaceAll(':', '.') : '';
const led = p => [visDato(p?.dato), p?.tid && 'kl. ' + visKlokken(p.tid)].filter(Boolean).join(' ');
export function visTid(t) {
  if (!t || t.praecision === 'ukendt') return 'Ukendt';
  const fra = led(t.fra), til = led(t.til);
  const tekst = t.praecision === 'interval' ? `${fra || 'ukendt'} til ${til || 'ukendt'}` : (t.praecision === 'omtrentlig' ? 'cirka ' : '') + fra;
  return !fra && !til ? 'Ukendt' : tekst + (t.fra?.tid || t.til?.tid ? ` (${t.zone || 'tidszone ukendt'})` : '');
}
