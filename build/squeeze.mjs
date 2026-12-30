// node build/squeeze.mjs : makes models/quibbo.pack and twizzy.pack out of the .bin files (from build/quibbo.py and build/twizzy.mjs): the same numbers in a quarter of the size. The game loads the pack, old browsers
// that cannot open it the big one. The triangles get the good order of js/order.js here, so the game has not to do it, and the points are numbered as the triangles need them.
import fs from 'node:fs'; import zlib from 'node:zlib'; import { order } from '../js/order.js'; import { squeeze } from '../js/pack.js';
for (const name of ['quibbo', 'twizzy']) {
const at = new URL(`../models/${name}.bin`, import.meta.url), f = fs.readFileSync(at), b = f.buffer.slice(f.byteOffset, f.byteOffset + f.length), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
const KIND = { u1: Uint8Array, u2: Uint16Array, i2: Int16Array, f2: Uint16Array, u4: Uint32Array }, D = {}; for (const [k, [o, count, size, kind]] of Object.entries(head.data)) D[k] = { x: new KIND[kind](b, 4 + n + o, count), size, kind };
const N = D.position.x.length / 3, ix = order(D.index.x, N), to = new Int32Array(N).fill(-1), from = []; for (let i = 0; i < ix.length; i++) { const v = ix[i]; if (to[v] < 0) { to[v] = from.length; from.push(v); } ix[i] = to[v]; }
for (let v = 0; v < N; v++) if (to[v] < 0) from.push(v); D.index.x = ix; for (const k in D) if (k !== 'index') { const { x, size } = D[k], y = new x.constructor(x.length); from.forEach((v, i) => { for (let q = 0; q < size; q++) y[i * size + q] = x[v * size + q]; }); D[k].x = y; }
const parts = []; let o = 0; for (const k in D) { const p = squeeze(D[k].x, D[k].size, D[k].kind); head.data[k] = [o, D[k].x.length, D[k].size, D[k].kind]; parts.push(p); o += p.length; } head.squeezed = 1; let h = JSON.stringify(head); while ((h.length + 4) % 4) h += ' '; const l = Buffer.alloc(4); l.writeUInt32LE(h.length);
const all = Buffer.concat([l, Buffer.from(h), ...parts]), z = zlib.gzipSync(all, { level: 9, memLevel: 9 }); fs.writeFileSync(new URL(`../models/${name}.pack`, import.meta.url), z); console.log(f.length, '->', all.length, 'and', z.length);
}
