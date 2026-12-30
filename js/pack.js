// Numbers of a figure, written so that gzip makes them small, and back again. Every number becomes the difference to the one before it (points: to the point before), first all the
// low bytes and then all the high ones. Triangles count down from the highest point so far. Used by js/figure.js and build/squeeze.mjs.
const BYTES = { u1: 1, u2: 2, i2: 2, f2: 2, u4: 4 }, ARRAY = { u1: Uint8Array, u2: Uint16Array, i2: Int16Array, f2: Uint16Array, u4: Uint32Array };
export function squeeze(x, size, kind) {
  const n = x.length, B = BYTES[kind], out = new Uint8Array(n * B); let top = -1;
  for (let i = 0; i < n; i++) { let d; if (kind === 'u4') { d = top + 1 - x[i]; top = Math.max(top, x[i]); } else { d = x[i] - (i < size ? 0 : x[i - size]); } const at = kind === 'u4' ? i : (i % size) * (n / size) + (i / size | 0); for (let b = 0; b < B; b++) out[at + b * n] = d >> b * 8 & 255; }
  return out;
}
export function unsqueeze(u, n, size, kind) {
  const B = BYTES[kind], x = new ARRAY[kind](n), m = n / size;
  if (kind === 'u4') { let top = -1; for (let i = 0; i < n; i++) { const v = top + 1 - (u[i] | u[i + n] << 8 | u[i + n * 2] << 16 | u[i + n * 3] << 24); x[i] = v; if (v > top) top = v; } return x; }
  for (let q = 0; q < size; q++) { let v = 0; for (let i = 0, a = q * m, o = q; i < m; i++, a++, o += size) x[o] = v += B === 1 ? u[a] : u[a] | u[a + n] << 8; } return x;
}
