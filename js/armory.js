// How the weapons of the weapon fight look (arms.js has their numbers), and how a fighter holds and swings them. All made here, no files.
import * as THREE from 'three';
import { figureMats, INK } from './ink.js';
import { AIM, ARMS } from './arms.js';
import { AT } from './pose.js';
import { blowOf } from './sim.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// every weapon stands on its handle: 0 is where the hand is, up is away from the hand. x: its broad side, z: how thick it is
class Shape {
  constructor() { this.p = []; this.c = []; this.ix = []; }
  // a grid of points: f(u, v) with u from 0 to 1 along it and v around it
  skin(col, nu, nv, f) { const o = this.p.length / 3, q = V(); for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) { f(i / nu, j / nv * PI * 2, q); this.p.push(q.x, q.y, q.z); this.c.push(col); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * nv + j, b = o + i * nv + (j + 1) % nv; this.ix.push(a, b, a + nv, b, b + nv, a + nv); } return this; }
  // turned like on a potter's wheel. pts: [how thick, how high]. o: at, r (degrees), sx and sz (flat), hard (corners stay), bend(point)
  turn(col, pts, o = {}) {
    const c = o.hard ? null : new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))), e = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]).map((x) => x * PI / 180))), at = V(...(o.at || [0, 0, 0])), g = new THREE.Vector2(), n = o.nu || (o.hard ? pts.length * 2 - 3 : 22);
    // with corners: every place of the outline twice, close together, so that the edges stay sharp
    const line = o.hard ? pts.flatMap((p, i) => { const out = []; for (const [k, w] of [[i - 1, .06], [i + 1, .06]]) if (pts[k]) { const d = Math.hypot(pts[k][0] - p[0], pts[k][1] - p[1]) || 1, m = Math.min(w, .006 / d); out.push([p[0] + (pts[k][0] - p[0]) * m, p[1] + (pts[k][1] - p[1]) * m]); } return out; }) : null, N = line ? line.length - 1 : n;
    return this.skin(col, N, o.n || 22, (u, v, q) => { if (line) g.set(...line[Math.round(u * N)]); else c.getPoint(u, g); const r = Math.max(.0005, g.x); q.set(Math.sin(v) * r * (o.sx || 1), g.y, Math.cos(v) * r * (o.sz || 1)); o.bend?.(q); q.applyQuaternion(e).add(at); });
  }
  ball(col, r, at, o = {}) { const [a, b, c] = Array.isArray(r) ? r : [r, r, r]; return this.turn(col, Array.from({ length: 11 }, (_, i) => [Math.sin(i / 10 * PI), -Math.cos(i / 10 * PI) * b]), { at, sx: a, sz: c, nu: 14, n: 18, ...o }); }
  // a tube along points. r: how thick, or a function of 0 to 1
  tube(col, pts, r, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n = o.nu || 40, F = c.computeFrenetFrames(n), a = V(); return this.skin(col, n, o.n || 12, (u, v, q) => { const i = Math.round(u * n), k = (typeof r === 'function' ? r(u) : r) * (u === 0 || u === 1 ? .02 : 1); c.getPoint(u, a); q.copy(a).addScaledVector(F.normals[i], Math.cos(v) * k).addScaledVector(F.binormals[i], Math.sin(v) * k); }); }
  mesh(pal, line = .0135) {
    const g = new THREE.BufferGeometry(), n = this.c.length, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([0, 1, 1, this.c[i]], i * 4); const p = new THREE.Float32BufferAttribute(this.p, 3); g.setAttribute('position', p); g.setAttribute('rest', p); g.setAttribute('a', new THREE.BufferAttribute(a, 4)); g.setIndex(this.ix); g.computeVertexNormals();
    // both ends of a turned shape close to a point there: the way they look is not known, so it is guessed from the middle
    return (own) => { const m = figureMats({ pal: { value: colours(pal) }, line: { value: line }, ...own }, 0, FRAG), o = new THREE.Group(); for (const k of [m.fill, m.hull]) { const x = new THREE.Mesh(g, k); x.frustumCulled = false; o.add(x); } o.u = m.u; return o; };
  }
}
// eight colours for one weapon, each with its shadow and its highlight
const colours = (pal) => Array.from({ length: 24 }, (_, i) => { const c = pal[Math.floor(i / 3)] || ['#000000', '#000000', '#000000']; return new THREE.Color(c[i % 3]); });
const FRAG = `uniform vec3 pal[24];
  void main(){ vec3 n = normalize(vN); int q = int(vA.w + .5) * 3; float t = dot(n, normalize(light + vec3(-.05, .1, .1))) * .5 + .5, k = ns(vR * 22.); vec3 c = mix(pal[q], pal[q + 1], band(t + (k - .5) * .05, .47)); c = mix(c, pal[q + 2], band(t + (k - .5) * .06, .93)); gl_FragColor = vec4(finish(c, t), 1.); }`;
const WOOD = ['#8a5a33', '#c98d4e', '#edbf7d'], INKY = ['#1a1613', '#2b2622', '#4a433d'], RED = ['#8c2b2b', '#d1453a', '#f0826a'], CREAM = ['#b7a88c', '#f1e4c6', '#fffaf0'], STEEL = ['#5d6670', '#9aa6ae', '#dbe3e6'];
const MAKE = {
  pencil() {
    const s = new Shape(), six = (q) => { const a = Math.atan2(q.x, q.z), r = Math.hypot(q.x, q.z), k = .90 / Math.cos(((a + PI * 7) % (PI / 3)) - PI / 6); q.x *= k; q.z *= k; return r; };
    s.turn(3, [[.001, -.31], [.062, -.31], [.076, -.28], [.076, -.21], [.001, -.21]], { hard: 1 }).turn(4, [[.001, -.22], [.084, -.22], [.084, -.12], [.001, -.12]], { hard: 1 }).turn(0, [[.001, -.13], [.088, -.13], [.088, .70], [.001, .70]], { hard: 1, n: 36, bend: six }).turn(1, [[.001, .69], [.086, .69], [.030, .90], [.001, .90]], { hard: 1 }).turn(2, [[.001, .885], [.033, .885], [.004, .985], [.001, .985]], { hard: 1 });
    return { all: s.mesh([['#c07a1e', '#f5bf33', '#ffe48c'], ['#b98a5a', '#eccb98', '#fbe8c8'], INKY, ['#b0566a', '#ef93a0', '#ffc9cf'], STEEL]) };
  },
  pan() {
    const s = new Shape(), r = [90, 0, 0], y = .35;
    s.turn(1, [[.001, -.17], [.034, -.16], [.040, -.06], [.030, .10], [.026, .17], [.001, .17]]).turn(0, [[.001, -.045], [.200, -.045], [.245, .040], [.225, .046], [.186, -.020], [.001, -.022]], { hard: 1, r, at: [0, y, 0], n: 40 });
    s.turn(2, [[.001, -.016], [.150, -.012], [.12, .004], [.001, .002]], { r, at: [.02, y + .01, 0], n: 34, bend: (q) => { const a = Math.atan2(q.x, q.z), k = 1 + .16 * Math.sin(a * 3 + 1) + .08 * Math.sin(a * 5); q.x *= k; q.z *= k; } }).ball(3, [.055, .034, .055], [.035, y - .005, .004], { r });
    return { all: s.mesh([['#24272d', '#4a5059', '#8a939c'], WOOD, ['#cfc6b4', '#fffaf0', '#ffffff'], ['#d9772a', '#f8b62f', '#ffe07a']]) };
  },
  fish() {
    const s = new Shape(); s.turn(0, [[.001, -.10], [.042, -.08], [.046, .02], [.095, .18], [.130, .34], [.110, .50], [.050, .60], [.001, .615]], { sz: .62, n: 28, nu: 34 });
    s.turn(1, [[.001, .12], [.050, .16], [.092, .32], [.080, .46], [.001, .54]], { sz: .92, at: [.036, 0, 0], n: 24 });
    for (const k of [-1, 1]) s.ball(2, [.052, .125, .018], [k * .062, -.155, 0], { r: [0, 0, k * 34] }); s.ball(2, [.050, .12, .016], [-.118, .30, 0], { r: [0, 0, 20] }).ball(2, [.030, .075, .016], [.050, .27, .078], { r: [18, 0, -30] }).ball(2, [.030, .075, .016], [.050, .27, -.078], { r: [-18, 0, -30] });
    for (const k of [-1, 1]) s.ball(3, .036, [-.022, .492, k * .055]).ball(4, .017, [-.022, .502, k * .083]); s.ball(5, [.030, .017, .040], [.022, .605, 0]);
    return { all: s.mesh([['#2f6480', '#5aa3bd', '#a9dbe4'], ['#9fb6b4', '#dfeee4', '#ffffff'], ['#a8481f', '#ee8a3a', '#ffc27a'], CREAM, INKY, ['#a85563', '#ea96a0', '#ffc9cf']]) };
  },
  umbrella() {
    const base = () => new Shape().tube(1, [[0, .74, 0], [0, .30, 0], [0, -.14, 0], [.012, -.22, 0], [.062, -.262, 0], [.112, -.225, 0], [.118, -.165, 0]], .021), folds = (q) => { const a = Math.atan2(q.x, q.z), k = 1 + .17 * Math.cos(a * 8); q.x *= k; q.z *= k; };
    const shut = base().turn(0, [[.001, .10], [.040, .10], [.088, .17], [.086, .24], [.045, .62], [.022, .70], [.001, .70]], { n: 48, bend: folds }).turn(2, [[.001, .28], [.094, .28], [.088, .335], [.001, .335]], { hard: 1, n: 48, bend: folds }).turn(3, [[.001, .69], [.018, .69], [.007, .80], [.001, .80]], { hard: 1 });
    // open: eight pieces of cloth in two colours, hanging a little between the ribs
    const open = base().turn(3, [[.001, .69], [.018, .69], [.007, .80], [.001, .80]], { hard: 1 }), R = .56; for (let i = 0; i < 8; i++) { const a0 = i / 8 * PI * 2 + PI / 8, o = open.p.length / 3, nu = 10, nv = 6; for (const side of [0, 1]) for (let u = 0; u <= nu; u++) for (let v = 0; v <= nv; v++) { const t = u / nu * 1.22, w = v / nv, a = a0 + w * PI / 4, sag = Math.sin(w * PI) * .075 * (u / nu) ** 2, r = Math.sin(t) / Math.sin(1.22) * R * (1 - sag * .9) - side * .012, y = .715 - (1 - Math.cos(t)) * .46 + sag * .35 - side * .014; open.p.push(Math.sin(a) * r, y, Math.cos(a) * r); open.c.push(side ? 4 : i % 2 ? 2 : 0); }
      const m = (nu + 1) * (nv + 1), id = (s, u, v) => o + s * m + u * (nv + 1) + v; for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) { const [a, b, c, d] = [id(0, u, v), id(0, u + 1, v), id(0, u, v + 1), id(0, u + 1, v + 1)]; open.ix.push(a, b, c, c, b, d, a + m, c + m, b + m, c + m, d + m, b + m); } for (let v = 0; v < nv; v++) { const a = id(0, nu, v), b = id(0, nu, v + 1); open.ix.push(a, a + m, b, b, a + m, b + m); } }
    const pal = [RED, WOOD, CREAM, STEEL, ['#5e1f24', '#8c2f30', '#a84038']]; return { shut: shut.mesh(pal), open: open.mesh(pal) };
  },
  spring() {
    const s = new Shape().turn(1, [[.001, -.13], [.052, -.13], [.060, -.10], [.060, .09], [.075, .10], [.075, .135], [.001, .135]], { hard: 1 }), coil = new Shape(), T = 6, pts = Array.from({ length: 91 }, (_, i) => { const u = i / 90, a = u * T * PI * 2; return [Math.cos(a) * .058, u, Math.sin(a) * .058]; });
    // the coil is one metre long here and is pushed together or pulled out
    coil.pts = pts; const g = new Shape(); g.turn(2, [[.001, -.02], [.078, -.02], [.086, .0], [.082, .07], [.001, .07]], { hard: 1 }).ball(0, [.135, .160, .120], [0, .20, 0]).ball(0, [.060, .090, .062], [-.112, .150, .02], { r: [0, 0, 24] }).turn(3, [[.001, .058], [.088, .058], [.088, .076], [.001, .076]], { hard: 1 });
    const pal = [RED, WOOD, CREAM, INKY]; return { all: s.mesh(pal), glove: g.mesh(pal), coil: 1 };
  },
  chicken() {
    const s = new Shape(), y = (q) => { q.x += Math.sin(q.y * 7) * .012; };
    for (const k of [-1, 1]) { s.tube(1, [[k * .025, .06, 0], [k * .032, -.06, 0], [k * .050, -.17, 0]], .018); for (const d of [-1, 0, 1]) s.tube(1, [[k * .050, -.165, 0], [k * .050 + d * .035, -.225, .012]], .012, { nu: 6 }); }
    s.turn(0, [[.001, .02], [.060, .04], [.118, .14], [.112, .25], [.058, .36], [.044, .44], [.058, .50], [.066, .55], [.045, .605], [.001, .62]], { sz: .86, n: 28, nu: 40, bend: y });
    for (const k of [-1, 1]) s.ball(4, [.044, .098, .026], [.012, .175, k * .094], { r: [k * -8, 0, 16] }).ball(5, .025, [.022, .562, k * .046]).ball(6, .012, [.030, .567, k * .067]);
    for (const [x, h, r] of [[-.050, .555, .026], [-.034, .602, .030], [.004, .628, .028]]) s.ball(2, [r, r * 1.2, r * .6], [x, h, 0]); s.turn(3, [[.001, -.012], [.030, -.01], [.014, .05], [.001, .075]], { r: [0, 0, -78], at: [.048, .555, 0] }).turn(3, [[.001, -.012], [.024, -.01], [.010, .035], [.001, .050]], { r: [0, 0, -118], at: [.046, .528, 0] }).ball(2, [.017, .032, .014], [.052, .487, 0]);
    return { all: s.mesh([['#c78a22', '#f7cf52', '#fff0a6'], ['#b5651d', '#f0953a', '#ffc27a'], RED, ['#b5651d', '#f0953a', '#ffc27a'], ['#b87c1e', '#eebd3c', '#ffe48c'], CREAM, INKY]) };
  },
  plunger() {
    const s = new Shape().turn(1, [[.001, -.22], [.026, -.21], [.030, -.18], [.026, .46], [.001, .47]]).turn(0, [[.001, .43], [.044, .43], [.052, .485], [.105, .525], [.150, .610], [.166, .690], [.158, .722], [.136, .705], [.128, .62], [.080, .56], [.001, .55]], { n: 34, nu: 40 }).turn(2, [[.001, .40], [.041, .40], [.041, .435], [.001, .435]], { hard: 1 });
    return { all: s.mesh([['#74291f', '#c4523a', '#f0957a'], WOOD, STEEL]) };
  },
  bread() {
    const s = new Shape(), arc = (q) => { q.x += (q.y - .22) ** 2 * .22; }; s.turn(0, [[.001, -.22], [.050, -.20], [.076, -.10], [.084, .10], [.086, .40], [.074, .58], [.046, .675], [.001, .695]], { sz: .88, n: 26, nu: 36, bend: arc });
    for (let i = 0; i < 6; i++) { const y = -.10 + i * .125; for (const k of [-1, 1]) s.ball(1, [.020, .066, .012], [-.012 + (y - .22) ** 2 * .22, y, k * .070], { r: [0, 0, 50] }); }
    return { all: s.mesh([['#9a5a26', '#d99548', '#f5c67e'], ['#c9995a', '#f7e0ae', '#fff6dc']]) };
  },
};
const made = {}, kit = (id) => (made[id] ||= MAKE[id]());
// a coil that can be pulled: tubes are made anew for every length, so the wire always stays equally thick
class Coil {
  constructor(parent) { this.n = 110; this.m = 7; const s = new Shape(); s.skin(0, this.n, this.m, (u, v, q) => { q.set(0, u, 0); }); this.o = s.mesh([STEEL], .010)({}); parent.add(this.o); this.g = this.o.children[0].geometry = this.o.children[1].geometry = this.o.children[0].geometry.clone(); this.g.setAttribute('rest', this.g.attributes.position); this.len = -1; }
  set(from, len) {
    if (Math.abs(len - this.len) < .002) return; this.len = len; const p = this.g.attributes.position.array, T = 7, R = .056, w = .0135, k = Math.hypot(R * T * PI * 2, len), up = len / k, a = V(), e = V(), n = V(); let i = 0;
    for (let u = 0; u <= this.n; u++) { const t = u / this.n * T * PI * 2, c = Math.cos(t), s = Math.sin(t), r = u && u < this.n ? w : .0002; a.set(c * R, from + len * u / this.n, s * R); n.set(c, 0, s); e.set(s * up, Math.sqrt(1 - up * up), -c * up); for (let j = 0; j < this.m; j++) { const v = j / this.m * PI * 2, x = Math.cos(v) * r, y = Math.sin(v) * r; p[i++] = a.x + n.x * x + e.x * y; p[i++] = a.y + e.y * y; p[i++] = a.z + n.z * x + e.z * y; } }
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
}
// one weapon as a thing in a scene. open(k): the umbrella, long(m): the glove flies so far
export class Weapon {
  constructor(id, parent) { const K = kit(id); this.id = id; this.o = new THREE.Group(); this.parts = {}; for (const k in K) if (K[k].call) this.o.add(this.parts[k] = K[k]({})); if (K.coil) this.coil = new Coil(this.o); this.open(0); this.long(0); parent.add(this.o); }
  open(k) { const { shut, open } = this.parts; if (!open) return; const on = k > .12; shut.visible = !on; open.visible = on; if (on) open.scale.set(.25 + .75 * k, 1, .25 + .75 * k); }
  long(m) { if (!this.coil) return; this.coil.set(.13, .10 + m); this.parts.glove.position.y = .245 + m; }
  get tip() { return ARMS[this.id].len + (this.coil ? this.parts.glove.position.y - .245 : 0); }
}
// how far from the wrist the middle of the fist is, in front of the hand bone, and how big the figure is drawn
const FIST = { quibbo: .085, glubbok: .13, rukko: .17, twizzy: .10 }, BIG = { quibbo: 1, glubbok: 1.26, rukko: 1.14, twizzy: 1.02 }, TWIST = { pan: 34, fish: 8, chicken: 14, spring: 20 };
const d = V(), n = V(), x = V(), bas = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = V(0, 1, 0);
// the weapon in the right hand of a fighter
export class Held {
  constructor(F, id) { this.F = F; this.id = id; this.A = ARMS[id]; this.w = new Weapon(id, F.fig.o); this.a0 = this.a1 = 62; this.l0 = this.l1 = 0; this.u0 = this.u1 = 0; this.up = 0; this.at = V(); this.tip = V(); this.big = BIG[F.who]; this.w.o.scale.setScalar(this.big / F.fig.o.scale.y); this.key = ''; this.sunk = false; }
  // one step of the fight: which way it points now
  step(p, f) {
    const A = this.A, st = p.st, b = blowOf(p), t0 = this.F.t; this.a0 = this.a1; this.l0 = this.l1; this.u0 = this.u1; let want = 62 + Math.sin(t0 * 2.2) * 3, k = .24, long = 0, open = 0, hand = 0; this.sunk = ['lie', 'ko', 'rise', 'fly'].includes(st) || !!b && !b.arm;        // the slime swallows it while he is a puddle, not while he only crouches
    if (b?.arm && (st === 'attack' || st === 'airhit')) {
      const t = p.t < b.s ? p.t / b.s - 1 : p.t < b.s + b.a ? (p.t - b.s) / b.a : 1 + (p.t - b.s - b.a) / Math.max(1, b.r), hit = AIM[b.id], up = b.id === 'chp', back = A.poke ? hit + (up ? -24 : 14) : up ? hit - 140 : hit + 128, key = b.id + '|' + p.n; if (key !== this.key) { this.key = key; this.from = this.a1; }
      want = t < -.45 ? this.from + (back - this.from) * sm(-1, -.45, t) : t < 0 ? back + (hit - back) * ((t + .45) / .45) ** 1.7 : t < 1 ? hit + (A.poke ? 0 : up ? 30 : -22) * t : hit + (A.poke ? 0 : up ? 30 : -22) + (62 - hit) * sm(1, 2, t); k = 1; const m = A.more?.[b.id] || 0; if (m) long = m * (t < -.12 ? 0 : t < 0 ? (t + .12) / .12 : t < .8 ? 1 : 1 - sm(.8, 1.7, t));
    } else {
      this.key = ''; const air = st === 'air' || st === 'land';
      if (A.shield && (p.guard || st === 'blocked')) { want = p.low ? 24 : 8; open = 1; k = .45; } else if (A.fall && st === 'air' && p.vy < .03) { want = 88; open = 1; hand = 1; k = .3; } else if (p.guard || st === 'blocked') want = 84; else if (b) want = b.grab ? 118 : 96; else if (st === 'throw') want = 110; else if (st === 'hit') { want = 104; k = .4; } else if (st === 'fly') want = 128; else if (st === 'lie' || st === 'ko' || st === 'rise') { want = st === 'rise' ? 40 : 4; k = .16; } else if (f.phase === 'over' && f.win === p.i) want = 86 + Math.sin(t0 * 7) * 14; else if (p.low) want = 48; else if (st === 'dash') want = p.walk > 0 ? 30 : 84; else if (air) want = 74;
    }
    this.a1 += (want - this.a1) * k; this.l1 = long; this.u1 += (open - this.u1) * (open ? .5 : .3); if (this.u1 < .03 && !open) this.u1 = 0; this.up += (hand - this.up) * .2;
  }
  // al: between the last two steps
  draw(al) {
    const F = this.F, r = F.fig.rig, o = this.w.o, P = F.show, gone = P[AT.goo + 1] > .45 && this.sunk; o.visible = !this.off && !gone; if (!o.visible) return; const z = F.fig.o.scale.y;
    d.copy(r.L.R.hd).applyQuaternion(r.w.handR); this.at.copy(r.p.handR).addScaledVector(d, FIST[F.who] * (r.s.handR || 1)); o.position.copy(this.at); let a = this.a0 + (this.a1 - this.a0) * al; const len = this.w.tip * this.big / z, floor = (.07 - F.fig.o.position.y) / z, low = Math.asin(clamp((floor - this.at.y) / len, -1, 1)) * 180 / PI; if (a < 90 && a < low) a = low; else if (a > 90 && 180 - a < low) a = 180 - low;
    const lift = P[AT.goo + 1] > .45 ? .3 / z : 0; if (o.position.y < floor + lift) o.position.y = floor + lift; const w = a * PI / 180; d.set(0, Math.sin(w), Math.cos(w)); n.set(-1, 0, 0); x.crossVectors(d, n); o.quaternion.setFromRotationMatrix(bas.makeBasis(x, d, n)); o.quaternion.multiply(q.setFromAxisAngle(UP, (TWIST[this.id] || 0) * PI / 180)); this.w.long(this.l0 + (this.l1 - this.l0) * al); this.w.open(this.u0 + (this.u1 - this.u0) * al);
  }
  // where the end of it is in the world
  end(out) { const o = this.w.o; o.updateWorldMatrix(true, false); return out.set(0, this.w.tip * .92, 0).applyMatrix4(o.matrixWorld); }
  drop() { this.w.o.removeFromParent(); this.w.o.traverse((m) => { if (m.isMesh) m.material.dispose(); }); if (this.w.coil) this.w.coil.g.dispose(); }
}
// gives a fighter a weapon, or takes it away
export function hand(F, id) { if (F.arm?.id === id) { F.arm.off = false; return; } F.arm?.drop(); F.arm = ARMS[id] ? new Held(F, id) : null; }
