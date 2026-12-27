// Løbende SHA-256 til store filer, som ikke kan ligge i hukommelsen på én gang. Små filer bruger Web Crypto.
const K = new Uint32Array(64);
{ let n = 0; const br = x => ((x - Math.floor(x)) * 2 ** 32) >>> 0; for (let p = 2; n < 64; p++) { let ok = true; for (let i = 2; i * i <= p; i++) if (p % i === 0) { ok = false; break; } if (ok) K[n++] = br(Math.cbrt(p)); } }
export class Sha256 {
  constructor() { this.h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]); this.rest = new Uint8Array(64); this.n = 0; this.laengde = 0; this.w = new Uint32Array(64); }
  blok(d, o) {
    const w = this.w, H = this.h;
    for (let i = 0; i < 16; i++, o += 4) w[i] = d[o] << 24 | d[o + 1] << 16 | d[o + 2] << 8 | d[o + 3];
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + w[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10) | 0; }
    let a = H[0] | 0, b = H[1] | 0, c = H[2] | 0, e4 = H[3] | 0, e = H[4] | 0, f = H[5] | 0, g = H[6] | 0, h = H[7] | 0;
    for (let i = 0; i < 64; i++) {
      const t1 = h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[i] + w[i] | 0;
      const t2 = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0;
      h = g; g = f; f = e; e = e4 + t1 | 0; e4 = c; c = b; b = a; a = t1 + t2 | 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += e4; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  tilfoej(d) {
    let o = 0; this.laengde += d.length;
    if (this.n) { const m = Math.min(64 - this.n, d.length); this.rest.set(d.subarray(0, m), this.n); this.n += m; o = m; if (this.n < 64) return this; this.blok(this.rest, 0); this.n = 0; }
    for (; o + 64 <= d.length; o += 64) this.blok(d, o);
    if (o < d.length) { this.rest.set(d.subarray(o)); this.n = d.length - o; } return this;
  }
  slut() {
    const bit = this.laengde * 8, p = new Uint8Array((this.n < 56 ? 64 : 128) - this.n), v = new DataView(p.buffer);
    p[0] = 0x80; v.setUint32(p.length - 8, Math.floor(bit / 2 ** 32)); v.setUint32(p.length - 4, bit >>> 0); this.tilfoej(p);
    return [...this.h].map(x => x.toString(16).padStart(8, '0')).join('');
  }
}
export const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
