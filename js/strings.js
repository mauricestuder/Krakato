// What Twizzy does with strings: the loop on the floor that snaps shut, and the wooden cross that comes down from above and makes the other one dance.
import * as THREE from 'three';
import { Thread, THREAD } from './twizzy.js';
import { figureMats, hex, Streaks, world } from './ink.js';
import { blowOf } from './sim.js';
import { SNARE, HUNG } from './data.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const WOOD = `void main(){ vec3 r = vR; float t = dot(normalize(vN), light) * .5 + .5, n1 = ns(r * 9.); vec3 c;
  if (vA.w > .5) { c = mix(${hex('#8a5626')}, ${hex('#d99f2f')}, band(t + (n1 - .5) * .1, .52)); c = mix(c, ${hex('#4a2c24')}, 1. - smoothstep(.02, .12, abs(fract(r.x * 26. + r.y * 9.) - .5))); }
  else { c = mix(${hex('#5a3a2f')}, ${hex('#a26c40')}, band(t + (n1 - .5) * .09, .52)); c = mix(c, ${hex('#cf9c5f')}, band(t + (n1 - .5) * .14, .93)); float k = abs(fract(ns(vec3(r.x * 2.2, r.y * 21., r.z * 21.)) * 3.) - .5); c = mix(mix(c, ${hex('#4a2c24')}, .72), c, smoothstep(.0, .06 + fwidth(k), k)); }
  if (vA.w > 1.5) { c = mix(${hex('#1f2a55')}, ${hex('#3a5196')}, band(t + (n1 - .5) * .09, .50)); float k = abs(fract(r.y * 5.5 + .5) - .5); c = mix(c * .62, c, smoothstep(.02, .06, k)); c = mix(c, ${hex('#6b4433')}, band(ns(r * vec3(9., 13., 9.) + 4.), .80));
    if (vA.w > 2.5) { vec2 q = vec2(r.x - .5, r.y + .02); float a = atan(q.x, q.y), m = .172 * (.72 + .28 * cos(a * 5.)), l = length(q) + (n1 - .5) * .012; c = mix(mix(${hex('#8a5626')}, ${hex('#e8b23c')}, band(t, .45)), mix(${hex('#1a1613')}, c, band(l, m + .014)), band(l, m)); } }
  gl_FragColor = vec4(finish(c, t), 1.); }`;
// a beam with soft edges and notches. All in one: [half length, half height, half depth, place, turned, part]
const beams = (list) => {
  const pos = [], nor = [], rest = [], a = [], ix = []; for (const [l, h, d, p, yaw, part] of list) {
    const g = new THREE.BoxGeometry(2, 2, 2, 14, 4, 4), q = g.attributes.position, o = pos.length / 3; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), m = Math.max(Math.abs(x) ** 9, 0), s = (Math.abs(y) ** 5 + Math.abs(z) ** 5 + m) ** -.2, w = 1 + Math.sin(x * 7 + y * 3 + l * 9) * .05 - (part ? 0 : .16 * Math.exp(-(((Math.abs(x) - .86) / .05) ** 2))) + (part ? 0 : .10 * sm(.5, 1, Math.abs(x))); q.setXYZ(i, x * l * (Math.max(Math.abs(y), Math.abs(z)) > .9 && Math.abs(x) > .99 ? .985 : 1), y * h * s * w, z * d * s * w); }
    g.computeVertexNormals(); const n = g.attributes.normal, sum = new Map(), key = (i) => [q.getX(i), q.getY(i), q.getZ(i)].map((v) => v.toFixed(4)).join(); for (let i = 0; i < q.count; i++) { const k = key(i), v = sum.get(k) || V(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); sum.set(k, v); }
    const c = Math.cos(yaw), e = Math.sin(yaw); for (let i = 0; i < q.count; i++) { const v = sum.get(key(i)).clone().normalize(), x = q.getX(i), y = q.getY(i), z = q.getZ(i); pos.push(p[0] + x * c + z * e, p[1] + y, p[2] - x * e + z * c); nor.push(v.x * c + v.z * e, v.y, -v.x * e + v.z * c); rest.push(x + l, y, z + l * 3); a.push(1, 1, 1, part); } for (const i of g.index.array) ix.push(i + o);
  }
  const g = new THREE.BufferGeometry(); for (const [k, x, w] of [['position', pos, 3], ['normal', nor, 3], ['rest', rest, 3], ['a', a, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(x, w)); g.setIndex(ix); return g;
};
// where the five strings hang on the cross: both hands, the head, both feet
const HOOK = [[.98, -.05, 0], [-.98, -.05, 0], [0, -.08, 0], [.42, .06, .62], [-.42, .06, -.62]], TO = ['handL', 'handR', 'head', 'footL', 'footR']; let geo;
export class Cross {
  constructor(parent) {
    geo ||= beams([[1.06, .085, .10, [0, 0, 0], 0, 0], [.80, .070, .085, [.02, .13, 0], 1.02, 0], [.14, .125, .135, [0, .06, 0], .3, 1]]); const m = this.m = figureMats({ line: { value: .017 } }, 0, WOOD); this.o = new THREE.Group(); parent.add(this.o); this.w = new THREE.Group(); this.o.add(this.w); for (const q of [m.fill, m.hull]) { const o = new THREE.Mesh(geo, q); o.frustumCulled = false; this.w.add(o); }
    this.th = HOOK.map(() => new Thread(this.o, m.u, 14, .0075, undefined, .0075)); this.sh = new Streaks(this.o, 2); this.o.visible = false; this.a = V(); this.b = V();
  }
  // x, y: where it is. tilt: how it leans. ends: where the strings end, slack: 0 tight to 1 loose
  set(x, y, tilt, ends, slack = 0, shade = 0, yaw = .5) {
    this.o.visible = true; this.w.position.set(x, y, 0); this.w.rotation.set(.34, yaw, tilt); this.w.updateMatrixWorld(); const t = world.time.value;
    this.th.forEach((s, i) => { const A = this.a.set(...HOOK[i]).applyMatrix4(this.w.matrix), B = this.b.copy(ends[i]), c = s.c, N = s.N; for (let k = 0; k <= N; k++) { const u = k / N, b = Math.sin(u * Math.PI); c[k].copy(A).lerp(B, u); c[k].x += Math.sin(u * 7 + t * 9 + i * 2) * b * (.008 + slack * .12); c[k].z += Math.sin(u * 6 + t * 7 + i) * b * slack * .12; c[k].y -= b * slack * .16; } s.draw(0); }); this.sh.set(shade ? [[this.a.set(x - .25, 0, 0), shade], [this.b.set(x + .25, 0, .05), shade * .9]] : [], 0);
  }
  hide() { this.o.visible = false; }
}
// the toy box of the big finish: open at the top, with a lid that hangs on its left side, and a strong spring at the bottom. 1 wide, .84 high
export const BOX = { w: .52, h: .84 };
const steel = `void main(){ float t = dot(normalize(vN), light) * .5 + .5; gl_FragColor = vec4(finish(mix(${hex('#6a7488')}, ${hex('#dfe6ee')}, band(t, .52)), t), 1.); }`;
export class ToyBox {
  constructor(parent) {
    const H = BOX.h / 2, W = BOX.w, D = .44, P = Math.PI / 2, m = this.m = figureMats({ line: { value: .016 } }, 0, WOOD), add = (o, list) => { const g = beams(list); for (const q of [m.fill, m.hull]) { const x = new THREE.Mesh(g, q); x.frustumCulled = false; o.add(x); } return g; }, y = H; this.o = new THREE.Group(); parent.add(this.o); this.lid = new THREE.Group(); this.lid.position.set(-W, BOX.h, 0); this.o.add(this.lid);
    this.g = [add(this.o, [[.5, .36, .03, [0, y, D], 0, 3], [.5, .36, .03, [0, y, -D], 0, 2], [D, .36, .03, [W - .01, y, 0], P, 2], [D, .36, .03, [.01 - W, y, 0], P, 2], [.5, .03, .42, [0, .05, 0], 0, 0], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [.075, H + .02, .075, [a * (W - .01), y, b * (D - .01)], 0, 0]), ...[.06, BOX.h - .06].flatMap((q) => [[W - .02, .055, .055, [0, q, D + .012], 0, 0], [W - .02, .055, .055, [0, q, -D - .012], 0, 0], [D - .02, .055, .055, [W + .012, q, 0], P, 0], [D - .02, .055, .055, [-W - .012, q, 0], P, 0]])]),
      add(this.lid, [[W + .05, .05, D + .07, [W, .05, 0], 0, 2], [W + .06, .062, .065, [W, .05, D + .04], 0, 0], [W + .06, .062, .065, [W, .05, -D - .04], 0, 0], [D + .06, .062, .065, [.0, .05, 0], P, 0], [D + .06, .062, .065, [W * 2, .05, 0], P, 0], [.09, .05, .09, [W, .13, 0], 0, 1]])]; this.spring = new Thread(this.o, m.u, 110, .032, steel, .012); this.spring.show(false); this.sh = new Streaks(parent, 2); this.a = V();
  }
  // open: degrees of the lid. long: how far the spring looks out over the floor of the box, lean: to the side
  set(x, y, turn, open, long = 0, lean = 0) { const o = this.o; o.visible = true; o.position.set(x, y, 0); o.rotation.z = turn; this.lid.rotation.z = open / 57.3; this.spring.show(long > .1); if (long > .1) { const c = this.spring.c, N = this.spring.N; for (let i = 0; i <= N; i++) { const u = i / N, a = u * 7 * Math.PI * 2, r = .25 - .05 * u; c[i].set(Math.cos(a) * r + lean * u * u, .08 + u * long, Math.sin(a) * r); } this.spring.draw(0); } this.sh.set([[this.a.set(x, 0, .1), 1.5]], Math.max(0, y)); }
  hide() { this.o.visible = false; this.sh.set([], 0); }
  dispose() { for (const g of this.g) g.dispose(); this.spring.g.dispose(); this.m.fill.dispose(); this.m.hull.dispose(); }
}
const E = Array.from({ length: 5 }, () => V()), h = V();
const ROPE = THREAD.replace(hex('#efe4c8'), hex('#f0b83c'));        // mustard like his scarf: a trap must be seen on every floor
export class Strings {
  constructor(parent) { this.o = new THREE.Group(); parent.add(this.o); this.ring = new Thread(this.o, null, 36, .027, ROPE, .021); this.up = new Thread(this.o, null, 14, .011, ROPE, .010); this.cross = new Cross(this.o); this.hide(); }
  hide() { this.ring.show(false); this.up.show(false); this.cross.hide(); this.last = null; this.tug = 0; }
  loop(x, wide, y, turn = 0, z = 0) { const c = this.ring.c, N = this.ring.N, t = world.time.value; for (let i = 0; i <= N; i++) { const A = i / N * Math.PI * 2; c[i].set(x + Math.cos(A) * wide * (1 + .06 * Math.sin(A * 3 + 1)), y + Math.sin(A * 2 + t * 3) * .006 + turn * Math.sin(A) * .06, Math.sin(A) * wide * (z ? .95 : .62) + z); } this.ring.draw(0); this.ring.show(true); }
  // F: the picture of Twizzy, p: what the fight says about him, V: the picture of the other one
  draw(F, p, O) {
    const now = world.time.value, dt = Math.min(.05, now - (this.now ?? now)); this.now = now; const s = p.snare, hip = O?.o.visible;
    if (this.last && !s && hip && this.last.t < SNARE.life && O.at('hips', h) && Math.abs(h.x - this.last.x) < 1.2 && !['hit', 'fly', 'thrown', 'ko'].includes(p.st)) this.tug = 1; this.last = s ? { x: s.x, t: s.t } : null; this.tug = Math.max(0, this.tug - dt * 2.6);
    if (s) {      // lies in wait. Until it is awake it still slides into its place
      const k = sm(0, SNARE.wake, s.t), out = 1 - sm(SNARE.life - 14, SNARE.life, s.t); this.loop(s.x - s.face * (1 - k) * .7, .34 * k * out + .02, .034 + (1 - k) * .25, 0, .34); const c = this.up.c, N = this.up.N; for (let i = 0; i <= N; i++) { const u = i / N; c[i].set(s.x - s.face * .34 * k * out + Math.sin(u * 5 + now * 2) * .03 * u, .03 + u * 1.7 * out, Math.sin(u * 4 + now * 1.7) * .03 * u + .34); } this.up.draw(.5); this.up.show(true);
    } else if (this.tug > 0 && hip) {      // snapped: tight around the ankles, and pulled to his hand
      O.at('footL', E[0]); O.at('footR', E[1]); const x = (E[0].x + E[1].x) / 2, y = Math.max(.09, Math.min(E[0].y, E[1].y) + .10), w = Math.min(.34, Math.abs(E[0].x - E[1].x) / 2 + .12); this.loop(x, w, y, 1); F.at('handR', h); const c = this.up.c, N = this.up.N, a = x + Math.sign(h.x - x) * w; for (let i = 0; i <= N; i++) { const u = i / N; c[i].set(a + (h.x - a) * u, y + (h.y - y) * u + Math.sin(u * Math.PI) * Math.sin(now * 60) * .02, h.z * u); } this.up.draw(0); this.up.show(true);
    } else { this.ring.show(false); this.up.show(false); }
    const b = p.st === 'attack' ? blowOf(p) : null, C = this.cross;
    if (b?.hung) {
      const t = p.t, u = clamp(t / b.s), x = p.mark, miss = t - b.s - b.a; if (t < 6) return C.hide(); const y = t < b.s ? 7.6 - 4.7 * u ** 3 : 2.9 + Math.sin((t - b.s) * .7) * .10 * Math.exp((b.s - t) * .12) + Math.max(0, miss - 16) ** 1.7 * .03;
      for (let i = 0; i < 5; i++) { C.a.set(...HOOK[i]); const sway = Math.sin(now * 5 + i * 1.9); E[i].set(x + C.a.x * .52 + sway * .07 * (miss > 0 ? 2.4 : 1), Math.max(.06, y - 2.86 + Math.abs(sway) * (miss > 0 ? .25 : .05)), C.a.z * .4); } C.set(x, y, Math.sin(now * 6) * .05, E, t < b.s ? .35 : miss > 0 ? .8 : .1, t < b.s ? .5 + u * 1.3 : 0); if (y > 6.6 && miss > 0) C.hide();
    } else if (p.st === 'throw' && p.hung && O) {
      const t = p.t, up = sm(2, 20, t), dance = up * (1 - sm(80, 90, t)), beat = Math.sin((t - 22) / 15 * Math.PI), slam = clamp((t - 94) / 10) ** 2, off = Math.max(0, t - HUNG.at - 6), y = 2.9 + .42 * up + .22 * sm(82, 93, t) - .95 * slam + off ** 1.6 * .05; TO.forEach((n, i) => O.at(n, E[i])); E[2].y += O.kind === 0 ? .16 : .22; C.set(O.x, y, beat * .30 * dance, E, t > HUNG.at ? .9 : .06, 0, .5 + beat * .22 * dance); if (y > 6) C.hide();
    } else C.hide();
  }
}
