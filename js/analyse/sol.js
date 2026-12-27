// Solens placering og omregning mellem lokal tid og UTC. Azimut er grader med uret fra nord.
import * as SunCalc from '../../vendor/suncalc/index.js';
import { zoneForskydning, forskydning } from './sammenhold.js';
const ud = (zone, utc) => forskydning(zone) ?? zoneForskydning(zone, utc);
export const lokalTilUtc = (dato, tid, zone) => { const [a, m, d] = dato.split('-').map(Number), [h = 12, mi = 0, s = 0] = (tid || '12:00').split(':').map(Number), v = Date.UTC(a, m - 1, d, h, mi, s), f = forskydning(zone); if (f != null) return v - f; const u = v - zoneForskydning(zone, v); return v - zoneForskydning(zone, u); };
export const utcTilLokal = (utc, zone) => { const x = new Date(utc + ud(zone, utc) + 30000).toISOString(); return { dato: x.slice(0, 10), tid: x.slice(11, 16) }; };
export const retning = g => ['nord', 'nordøst', 'øst', 'sydøst', 'syd', 'sydvest', 'vest', 'nordvest'][Math.round(((g % 360) + 360) % 360 / 45) % 8];
export function sol(utc, lat, lng, zone) {
  const p = SunCalc.getPosition(new Date(utc), lat, lng), l = utcTilLokal(utc, zone), middag = lokalTilUtc(l.dato, '12:00', zone), t = SunCalc.getTimes(new Date(middag), lat, lng), k = d => d && Number.isFinite(+d) ? utcTilLokal(+d, zone).tid : null;
  return { azimut: p.azimuth, hoejde: p.altitude, op: k(t.sunrise), ned: k(t.sunset), hoejest: k(t.solarNoon), tusmoerke: [k(t.dawn), k(t.dusk)], altidOppe: !!t.alwaysUp, altidNede: !!t.alwaysDown, skygge: (p.azimuth + 180) % 360, skyggelaengde: p.altitude > .5 ? 1 / Math.tan(p.altitude * Math.PI / 180) : null,
    dag: Array.from({ length: 24 }, (_, h) => { const u = lokalTilUtc(l.dato, `${h}:00`, zone), q = SunCalc.getPosition(new Date(u), lat, lng); return { tid: `${String(h).padStart(2, '0')}.00`, azimut: q.azimuth, hoejde: q.altitude }; }).filter(x => x.hoejde > -1) };
}
