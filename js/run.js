// The way through the tower in the story, without any graphics: 60 steps a second, lengths in metres. Every room has its own course of pieces, always the same.
// Every piece can be passed by all four fighters, but not in the same way. test/run.mjs proves it with a bot that looks ahead.
import { MOVES } from './data.js';
export const GRAV = { up: .0095, down: .016, max: .30 };
// v: speed, jump: how fast they leave the floor, half: half their width for floors and dangers, wide: the distance they keep from crates and walls, so that no arm goes into them, fist: how big a hand is, tall: their height, low: their height as a puddle or a ball
export const RUNNER = {
  quibbo: { v: .104, jump: .241, half: .26, fist: .15, wide: .50, tall: 1.5, low: 1.5, skill: ['Tongue', 'Swings from the rings and catches enemies.'], role: 'Jumps the highest' },
  glubbok: { v: .092, jump: .213, half: .27, fist: .22, wide: .46, tall: 1.5, low: .42, skill: ['Puddle', 'Slides through gaps, over spikes and under enemies.'], role: 'Fits through gaps' },
  rukko: { v: .083, jump: .195, half: .34, fist: .3, wide: .56, tall: 1.6, low: .95, skill: ['Boulder Roll', 'Breaks walls and enemies. Jump to stop.'], role: 'Slow, but breaks walls' },
  twizzy: { v: .097, jump: .222, half: .26, fist: .14, wide: .46, tall: 1.5, low: 1.5, skill: ['On Strings', 'Hold it in the air: he sinks slowly.'], role: 'Floats over gaps' },
};
export const RULES = { coyote: 6, buffer: 8, puddle: 50, puddleWait: 28, roll: 40, rollWait: 32, rollV: .150, snap: 22, snapReach: 2.7, hook: 5.4, rope: 2.75, back: 9, chase: 11, glide: 48, glideV: .042 };
// the rooms of the mission in their order: the pieces (| is a flag), how hard at the beginning and at the end (0 to 1), foe: somebody waits at the exit, chase: the guards run after you
export const COURSE = {
  street: { p: 'walkers pit stairs spikes | walkers chasm up islands flyers', d: [.02, .30], foe: 1 },
  sewer: { p: 'jets pit tunnel crumble | islands jets spikes chasm walkers', d: [.12, .38] },
  kitchen: { p: 'walkers jets bags stairs | mixed jets bags pit crumble', d: [.20, .45], foe: 1 },
  casino: { p: 'mixed wall flyers chasm | walkers bags tunnel up chasm', d: [.30, .55], foe: 1 },
  laser: { p: 'jets spikes crumble jets | flyers jets pit islands jets', d: [.35, .62] },
  vault: { p: 'wall jets tunnel chasm | mixed bags wall spikes jets', d: [.42, .68], foe: 1 },
  roof: { p: 'pit flyers up crumble islands | chasm spikes pit islands wall crumble', d: [.40, .70], foe: 1, chase: 1 },
};
export const ROOMS = Object.keys(COURSE);
// the six blows of the fight, standing and in the air, only quicker. far: how far they reach, n: how strong (1 to 3)
export const BLOWS = Object.fromEntries(Object.keys(RUNNER).map((w) => [w, Object.fromEntries(['lp', 'mp', 'hp', 'lk', 'mk', 'hk'].flatMap((id, i) => [id, 'j' + id].map((k) => { const b = MOVES[w][k].seq[0], air = k !== id; return [k, { act: b.act, s: Math.round(b.s * (air ? .5 : .55)) + 1, a: air ? Math.min(12, b.a) : b.a + 2, r: Math.round(b.r * (air ? 1 : .55)), far: Math.max(1.25, b.far) + .2, n: i % 3 + 1, kick: i > 2, air }]; })))]));
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), DEEP = -7;
// where moving things are at the time t
export const liftAt = (o, t) => [o.cx + o.ax * Math.sin(t * o.s + o.ph), o.cy + o.ay * Math.sin(t * o.s + o.ph)];
// whoever hits it pushes it away for a while (push: when, side: where to). Until it comes back it hurts nobody
const PUSH = 84; export const bagAt = (o, t) => { const a = o.amp * Math.sin(t * o.s + o.ph), u = (t - o.push) / PUSH; return u > 0 && u < 1 ? a + (o.side * 1.25 - a) * Math.sin(Math.PI * Math.sqrt(u)) : a; };
// the beam or the fire. 0: off, 1: about to begin, 2: on
export const jetAt = (o, t) => { const u = (t + o.ph) % o.per; return u < o.on ? 2 : u > o.per - 26 ? 1 : 0; };
export const flyAt = (o, t) => [o.x + Math.sin(t * o.s * .6 + o.ph) * o.ax, o.y + Math.sin(t * o.s + o.ph) * o.ay];
const BEAST = { walker: [.32, .66], spiky: [.32, .62], flyer: [.30, .5] };      // half their width, their height

// ---- the course ----
class Course {
  constructor(r) { this.r = r; }
  R(a = 0, b = 1) { const r = this.r; r.seed = (r.seed + 0x6D2B79F5) | 0; let t = Math.imul(r.seed ^ (r.seed >>> 15), 1 | r.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return a + ((t ^ (t >>> 14)) >>> 0) / 4294967296 * (b - a); }
  I(a, b) { return Math.floor(this.R(a, b + 1)); }
  add(o) { this.r.o.push(o); return o; }
  // the floor goes on for so many metres. to: another height
  floor(len, y = this.r.gy) { const r = this.r, l = r.lastG; if (l && l.x1 === r.gx && l.y === y) l.x1 += len; else r.lastG = this.add({ k: 'ground', x0: r.gx, x1: r.gx + len, y }); r.gy = y; const x = r.gx; r.gx += len; return x; }
  gap(len) { const x = this.r.gx; this.r.gx += len; this.r.lastG = null; return x; }
  coins(x, y, n, dx = .7, arc = 0) { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; this.add({ k: 'coin', x: x + (i - (n - 1) / 2) * dx, y: y + arc * (1 - u * u) }); } }
  crate(x, y, w = 1, h = 1) { return this.add({ k: 'crate', x0: x, x1: x + w, y0: y, y1: y + h }); }
  plat(x, y, w, k = 'plat') { return this.add({ k, x0: x, x1: x + w, y, n: 0 }); }
  walk(k, x, a, b, y = this.r.gy) { return this.add({ k, x, y, dir: -1, a, b, v: .018 + .014 * this.r.d + .012 * this.r.e }); }
  lift(cx, cy, w, ax, ay, s) { return this.add({ k: 'lift', cx, cy, w, ax, ay, s, ph: this.R(0, 6.28) }); }
}
// g: the course, d: how hard, 0 to 1
export const PIECES = {
  walkers(g, d) { const n = 1 + g.I(0, 1 + Math.round(d)), L = 6 + n * 3, x = g.floor(L); for (let i = 0; i < n; i++) g.walk('walker', x + 4 + i * 3, x + 2.6, x + L - 1); g.coins(x + L / 2, g.r.gy + 1.9, 4, .8, .5); },
  pit(g, d) { g.floor(3.5); const n = 1 + (g.R() < .35 + d * .4 ? 1 : 0); for (let i = 0; i < n; i++) { const w = g.R(1.7, 2.1 + d * .4), y = g.r.gy, x = g.gap(w); g.coins(x + w / 2, y + 1.5, 3, .6, .4); g.floor(i < n - 1 ? g.R(2.4, 3.2) : 3); } },
  stairs(g, d) { const y = g.r.gy, x = g.floor(12), h = 2 + (g.R() < .5 ? 1 : 0); for (let i = 0; i < h; i++) g.crate(x + 3 + i, y, 1, i + 1); const far = g.R() < .5; if (far) g.crate(x + 3 + h, y, 1, h); g.coins(x + 2.5 + h, y + h + 1, 3, .7); g.walk(d > .4 && g.R() < .5 ? 'spiky' : 'walker', x + 10, x + 5.2 + h, x + 11.6); },
  spikes(g, d) { const x = g.floor(9 + 3 * (d > .3 ? 1 : 0)), y = g.r.gy, w = d > .55 && g.R() < .5 ? 2 : 1; g.add({ k: 'spikes', x0: x + 4, x1: x + 4 + w, y }); g.coins(x + 4 + w / 2, y + 1.7, 3, .6, .3); if (d > .3) g.add({ k: 'spikes', x0: x + 8.2, x1: x + 9.2, y }); },
  // rings for the frog, lifts and planks for the others
  chasm(g, d) { g.floor(4.5); const y = g.r.gy, n = 2 + (d > .5 && g.R() < .6 ? 1 : 0), x = g.r.gx; let at = x + 1.3; for (let i = 0; i < n; i++) { const mv = g.R() < .35 + d * .4, w = 2 - d * .2; if (mv) g.lift(at + w / 2, y + .1, w, g.R() < .5 ? .45 : 0, g.R() < .5 ? .5 : .2, .022 + .006 * d); else g.plat(at, y + g.R(-.3, .3), w); at += w + 1.35 + d * .25; } const W = at - x - .1; g.gap(W); for (let i = 0, m = Math.max(1, Math.round((W - 1) / 5.4)); i < m; i++) { const hx = x + W * (i + .5) / m; g.add({ k: 'hook', x: hx, y: y + 4.35 }); g.coins(hx + .2, y + 2.5, 3, .8, -.4); } g.floor(4); },
  // over it, under it or straight through
  wall(g, d) { const L = 10, x = g.floor(L), y = g.r.gy, h = 2; g.add({ k: 'wall', x0: x + 5, x1: x + 5.9, y0: y + .5, y1: y + .5 + h }); if (d > .35) g.add({ k: 'wall', x0: x + 8, x1: x + 8.9, y0: y + .5, y1: y + .5 + h }); g.coins(x + 6.95, y + .35, d > .35 ? 3 : 5, .5); },
  // a crack at the floor for the slime, the way over the top for the others
  tunnel(g, d) { const n = 4 + g.I(0, 3), x = g.floor(n + 7), y = g.r.gy; g.crate(x + 3.5, y + .55, n, 1); g.coins(x + 3.5 + n / 2, y + .28, n * 2 - 1, .5); if (d > .15) g.walk(d > .6 && g.R() < .4 ? 'spiky' : 'walker', x + 2.6 + n, x + 4.6, x + 3.2 + n, y + 1.55); },
  crumble(g, d) { g.floor(4); const y = g.r.gy, n = 3 + g.I(0, Math.round(d * 2)), x = g.r.gx; let at = x + 1; for (let i = 0; i < n; i++) { g.plat(at, y + (i % 2) * .4 * g.R(), 1.6, 'crumble'); g.coins(at + .8, y + 1.3, 1); at += 1.6 + g.R(.5, 1 + d * .5); } g.gap(at - x + .1); g.floor(3.5); },
  bags(g, d) { const n = 1 + (d > .42 ? 1 : 0), x = g.floor(6 + n * 4), y = g.r.gy; for (let i = 0; i < n; i++) g.add({ k: 'bag', x: x + 5 + i * 4, y: y + 3.05, amp: 1.05, s: .030 + .012 * d + .006 * g.r.e, ph: g.R(0, 6.28) }); g.coins(x + 5, y + .7, 3, .7); },
  flyers(g, d) { const n = 1 + (d > .42 ? 1 : 0) + (d > .75 ? 1 : 0), x = g.floor(6 + n * 4), y = g.r.gy; for (let i = 0; i < n; i++) g.add({ k: 'flyer', x: x + 5 + i * 4, y: y + 1.5, ax: .4 + d * .3, ay: 1, s: .035 + .02 * d + .01 * g.r.e, ph: g.R(0, 6.28) }); },
  // back: this one is a shelf at the wall, so whoever walks under it passes in front of it
  mixed(g, d) { const x = g.floor(13), y = g.r.gy; g.walk('spiky', x + 6, x + 3.6, x + 7.4); g.plat(x + 3.6, y + 1.5, 2.2).back = 1; if (d > .3) g.walk('walker', x + 11, x + 8.4, x + 12.4); g.coins(x + 4.7, y + 2.3, 3, .6); g.plat(x + 7, y + 2.6, 2).back = 1; g.coins(x + 8, y + 3.4, 3, .6); },
  // they go on and off one after the other
  jets(g, d) { const n = 2 + (d > .5 ? 1 : 0), x = g.floor(5 + n * 3.4), y = g.r.gy, per = Math.round(132 - d * 24); for (let i = 0; i < n; i++) g.add({ k: 'jet', x: x + 4 + i * 3.4, y, h: g.r.room === 'laser' ? 2.55 : 1.85, per, on: Math.round(per * (.36 + d * .12)), ph: Math.round(per * (i % 2) * .5 + g.R(0, 12)) }); g.coins(x + 5.7, y + .8, 3, .6); },
  up(g) { const y = g.r.gy; g.floor(3); if (y < 1.5) { g.floor(5, y + 1); g.coins(g.r.gx - 2.5, y + 2.2, 4, .7); } else { g.floor(5, y - 1); g.coins(g.r.gx - 3, y + .5, 4, .7, .8); } },
  // little islands with a flyer between them
  islands(g, d) { g.floor(3.5); for (let i = 0; i < 2 + Math.round(d); i++) { const x = g.gap(g.R(1.6, 2 + d * .4)); if (d > .2 && i === 1) g.add({ k: 'flyer', x: x + 1, y: g.r.gy + 2.6, ax: .2, ay: .7, s: .04, ph: g.R(0, 6.28) }); const a = g.floor(g.R(2.2, 3), clamp(g.r.gy + g.I(-1, 1) * .8, 0, 2)); g.coins(a + 1.1, g.r.gy + .8, 2, .6); } g.gap(1.7); g.floor(3); },
};

// ---- the run ----
// at: the flag where they begin, coins: what they have already. only and d: other pieces, for the test
export function newRun(who, room = 'street', { at = 0, coins = 0, only, d, lives = 1 } = {}) {
  const W = RUNNER[who], C = COURSE[room], n = ROOMS.indexOf(room), r = { who, room, seed: 1234567 * (n + 3) | 0, t: 0, coins, d: 0, e: 0, o: [], gx: -8, gy: 0, lastG: null, gate: null, foe: null, flags: [], flag: at, top: 0, x0: 0, lives, max: lives, safe: 0, home: null, over: null, ev: [], chase: null,
    p: { x: 0, y: 0, vx: 0, vy: 0, face: 1, on: null, air: 0, buf: 0, low: false, act: null, wait: 0, hang: null, hit: null, hn: 0, hb: 0, hk: '', half: W.half, h: W.tall, land: 9, st: 0 } };
  const g = new Course(r), P = only || C.p.split(' '), [a, b] = d || C.d; g.floor(15); if (n === 0) g.coins(5, .8, 5);
  P.forEach((k, i) => { r.d = a + (b - a) * i / Math.max(1, P.length - 1); r.was = k; if (k === '|') { const x = g.floor(7) + 3; r.flags.push(g.add({ k: 'check', x, y: r.gy, n: r.flags.length + 1 })); } else PIECES[k](g, r.d); });
  const x = g.floor(24); r.gate = g.add({ k: 'gate', x: x + 9, y: r.gy }); if (C.foe) r.foe = { x: x + 8, y: r.gy }; r.len = r.gate.x;
  if (at) { const f = r.flags[at - 1]; r.p.x = r.top = r.x0 = f.x; r.p.y = f.y; f.on = 1; r.o = r.o.filter((q) => q.k !== 'coin' || q.x > f.x); } if (C.chase) r.chase = r.p.x - RULES.chase; r.p.on = r.o.find((q) => q.k === 'ground' && q.x0 < r.p.x && q.x1 > r.p.x); return r;
}
// how much of the room lies behind them, 0 to 1
export const part = (r) => clamp(r.top / r.len);
// a copy to look ahead with. What never changes is shared
const FIX = { ground: 1, crate: 1, plat: 1, lift: 1, spikes: 1, jet: 1, hook: 1, gate: 1 };
export function copy(r) { const m = new Map(), o = r.o.map((q) => { if (FIX[q.k]) return q; const c = { ...q }; m.set(q, c); return c; }), p = { ...r.p, act: r.p.act && { ...r.p.act }, hit: r.p.hit && { ...r.p.hit }, hang: r.p.hang && { ...r.p.hang } }; p.on = m.get(p.on) || p.on; return { ...r, o, p, ev: [], lastG: r.lastG && (o[o.indexOf(r.lastG)] || r.lastG) }; }

// a hit costs a life, and for a moment nothing can hurt them. After a fall they stand where the ground was safe last. No life left: over
const SAFE = 110; function lose(r, how, say) {
  const p = r.p; if (r.over || (r.safe && how !== 'pit')) return; if (r.lives <= 1) { r.lives = 0; r.over = how; say('die', { how }); return; }
  r.lives--; r.safe = SAFE; p.hang = null; say('hurt', { how });
  if (how === 'pit') { const h = r.home || { x: r.x0, y: 0 }; p.x = h.x; p.y = h.y; r.top = Math.min(r.top, h.x + RULES.back); p.vx = p.vy = 0; p.air = 99; p.buf = 0; p.act = p.hit = null; p.low = false; p.h = RUNNER[r.who].tall; }
  else if (how !== 'caught') { p.vy = .1; p.vx = -.05 * p.face; p.on = null; p.air = 99; p.held = false; }
  if (r.chase !== null) r.chase = Math.min(r.chase, p.x - 7);
}
// remembers the last good place to stand
function home(r) { const p = r.p, g = p.on; if (g?.k !== 'ground' || p.low || p.act || r.safe || p.x < g.x0 + .7 || p.x > g.x1 - .7 || r.o.some((o) => (o.k === 'spikes' && o.x0 < p.x + 1 && o.x1 > p.x - 1) || ((o.k === 'jet' || o.k === 'bag') && Math.abs(o.x - p.x) < (o.k === 'bag' ? 2.6 : 1)) || (o.k === 'walker' && !o.dead && Math.abs((o.X ?? o.x) - p.x) < 1.5))) return; r.home = { x: p.x, y: p.y }; }
const solid = (o) => o.k === 'crate' || o.k === 'ground' || (o.k === 'wall' && !o.gone), boxOf = (o) => (o.k === 'ground' ? [o.x0, o.x1, DEEP, o.y] : [o.x0, o.x1, o.y0, o.y1]);
const near = (o, x) => (o.x0 !== undefined ? o.x1 > x - 3 && o.x0 < x + 3 : o.k === 'lift' ? Math.abs(o.cx - x) < 4 : Math.abs(o.x - x) < 4);
const blocked = (r, x0, x1, y0, y1) => r.o.some((o) => { if (!solid(o)) return false; const b = boxOf(o); return b[0] < x1 && b[1] > x0 && b[2] < y1 && b[3] > y0; });
// the ring that the tongue can reach
export function ring(r) { const p = r.p; if (r.who !== 'quibbo' || p.hang) return null; let best = null, n = 9; for (const o of r.o) if (o.k === 'hook') { const dx = (o.x - p.x) * p.face, dy = o.y - p.y - 1.3, l = Math.hypot(dx, dy); if (dx > -.2 && dy > .8 && l < RULES.hook && l < n) { n = l; best = o; } } return best; }

// inp: { x: -1 0 1, jump, act: held down; pj, pa: just pressed; hit: one of the six blows, just pressed }
export function step(r, inp) {
  const p = r.p, W = RUNNER[r.who], ev = r.ev = [], say = (k, o = {}) => ev.push({ k, x: p.x, y: p.y, ...o }); if (r.over) return ev; r.t++; if (r.safe) r.safe--; if (r.lives > 1) home(r);
  if (p.wait > 0) p.wait--; p.land++; if (inp.pj) p.buf = RULES.buffer; else if (p.buf > 0) p.buf--; const was = p.on; let carry = 0;
  // the thing they stand on takes them along
  if (was?.k === 'lift') { const a = liftAt(was, r.t - 1), b = liftAt(was, r.t); carry = b[0] - a[0]; p.y = b[1]; }
  // ---- the blows ----
  if (inp.hit) { p.hb = 10; p.hk = inp.hit; } else if (p.hb > 0) p.hb--;
  { const h = p.hit; if (h) { h.t++; if (h.t >= h.s + h.a + h.r || (h.air && p.on) || p.hang) p.hit = null; }
    // a new one may begin as soon as the last one has done its work
    if (p.hb && !p.low && !p.hang && p.act?.k !== 'roll' && p.act?.k !== 'snap' && (!p.hit || p.hit.t >= p.hit.s + p.hit.a)) { if (inp.x) p.face = inp.x; const air = !p.on && p.air > 2; p.hit = { ...BLOWS[r.who][(air ? 'j' : '') + p.hk], t: 0 }; p.hn++; p.hb = 0; say('blow', { n: p.hit.n, kick: p.hit.kick }); }
    strike(r, say); }
  // ---- the skill ----
  const grounded = !!p.on; if (r.who === 'quibbo') {
    if (p.hang) return swing(r, inp, say); const q = p.act; if (q) { q.t++; if (q.t < 9) { const e = r.o.find((o) => beast(o) && (o.X ?? o.x) * p.face > p.x * p.face - .2 && ((o.X ?? o.x) - p.x) * p.face < RULES.snapReach * Math.min(1, q.t / 5) && Math.abs((o.Y ?? o.y) + .3 - p.y - .9) < 1.1); if (e && !q.got) { q.got = 1; q.far = Math.abs((e.X ?? e.x) - p.x); kill(r, e, say, 'snap'); } } if (q.t >= RULES.snap) p.act = null; }
    if (inp.pa && !p.hang) { p.hit = null; const h = ring(r); if (h) { const dx = p.x - h.x, dy = p.y + 1.3 - h.y; p.hang = { x: h.x, y: h.y, L: Math.hypot(dx, dy), a: Math.atan2(dx * p.face, -dy), t: 0 }; p.on = p.act = null; say('swing'); return swing(r, inp, say); } if (!p.act && !p.wait) { p.act = { k: 'snap', t: 0 }; p.wait = RULES.snap + 6; say('snap'); } }
  } else if (r.who === 'glubbok') {
    if (!p.low && inp.act && (grounded || p.air < 4) && !p.wait) { p.low = true; p.hit = null; p.lt = 0; p.h = W.low; say('puddle'); }
    if (p.low) { p.lt++; const free = !blocked(r, p.x - p.half, p.x + p.half, p.y + .02, p.y + W.tall); if (free && (!inp.act || p.lt > RULES.puddle || p.air > 10)) { p.low = false; p.h = W.tall; p.wait = RULES.puddleWait; p.act = { k: 'rise', t: 0 }; for (const e of r.o) if (beast(e) && Math.abs((e.X ?? e.x) - p.x) < .95 && Math.abs((e.Y ?? e.y) - p.y) < 1.6) kill(r, e, say, 'geyser'); say('rise'); } }
    if (p.act && ++p.act.t > 14) p.act = null;
  } else if (r.who === 'twizzy') {      // the strings hold him for a moment, once in every jump
    if (grounded) { p.act = null; p.hung = 0; } else if (inp.act && p.vy < 0 && (p.hung = p.hung || 0) < RULES.glide) { if (!p.act) { p.act = { k: 'glide', t: 0 }; p.hit = null; say('glide'); } p.act.t++; p.hung++; } else p.act = null;
  } else {
    if (inp.pa && !p.act && !p.wait) { p.act = { k: 'roll', t: 0 }; p.hit = null; p.h = W.low; if (inp.x) p.face = inp.x; say('roll'); }
    if (p.act) { p.act.t++; const free = !blocked(r, p.x - p.half, p.x + p.half, p.y + .02, p.y + W.tall); if ((p.act.t > RULES.roll || (p.act.t > 6 && inp.x === -p.face)) && free) { p.act = null; p.h = W.tall; p.wait = RULES.rollWait; } }
  }
  const roll = p.act?.k === 'roll';
  // ---- forward and back ----
  const top = roll ? RULES.rollV : W.v * (p.low ? .85 : p.hit && grounded ? (p.hit.kick ? .5 : .85) - p.hit.n * .08 : 1), want = roll ? p.face * top : inp.x * top, a = grounded ? .0105 : .0068; if (inp.x && !roll && !p.hit) p.face = inp.x; if (roll) p.vx = want; else if (Math.abs(p.vx) > top && Math.sign(p.vx) === inp.x) p.vx *= grounded ? .94 : .992; else p.vx += clamp(want - p.vx, -a * (want ? 1 : 1.25), a * (want ? 1 : 1.25));
  // ---- up ----
  if (p.buf && (p.on || p.air < RULES.coyote) && !(p.low && blocked(r, p.x - p.half, p.x + p.half, p.y + .02, p.y + W.tall))) { if (p.low) { p.low = false; p.h = W.tall; p.wait = RULES.puddleWait; } if (roll && !blocked(r, p.x - p.half, p.x + p.half, p.y + .02, p.y + W.tall)) { p.act = null; p.h = W.tall; p.wait = RULES.rollWait; } p.vy = W.jump; p.hit = null; p.on = null; p.air = 99; p.buf = 0; p.held = true; say('jump'); }
  if (!inp.jump) p.held = false; if (!p.on) { p.air++; p.vy = Math.max(-GRAV.max, p.vy - (p.vy > 0 && p.held ? GRAV.up : p.vy > 0 ? GRAV.down * 1.35 : GRAV.down)); if (p.act?.k === 'glide') p.vy = Math.max(p.vy, -RULES.glideV); } else p.vy = 0;
  move(r, p.vx + carry, p.vy, say); if (r.over) return ev; if (p.on) p.air = 0; danger(r, say); after(r, say); return ev;
}
// on the tongue: always forward, fast in the middle. Lets go by itself at the end, or with the jump
function swing(r, inp, say) {
  const p = r.p, h = p.hang; h.t++; h.L += (Math.min(h.L, RULES.rope) - h.L) * .12; const w = .024 + .026 * Math.max(0, Math.cos(h.a)), ox = p.x, oy = p.y; h.a += w; const x = h.x + Math.sin(h.a) * h.L * p.face, y = h.y - Math.cos(h.a) * h.L - 1.3; p.vx = x - ox; p.vy = y - oy;
  const hit = move(r, x - ox, y - oy, say, true); if (r.over || !p.hang) return r.ev; if (h.a > .92 || hit || (h.t > 8 && inp.pj) || p.on) { if (!p.on) { p.vx = clamp(Math.cos(h.a) * w * h.L * 1.25, .04, .15) * p.face; p.vy = clamp(Math.sin(h.a) * w * h.L + .075, .02, .19); if (hit) p.vx = 0; p.held = true; p.air = 99; } p.hang = null; p.buf = 0; p.wait = 6; say('letgo'); }
  danger(r, say); after(r, say); return r.ev;
}
const beast = (o) => (o.k === 'walker' || o.k === 'spiky' || o.k === 'flyer') && !o.dead;
function kill(r, e, say, how, n = 2) { e.dead = 1; e.how = how; e.dt = 0; say('kill', { x: e.X ?? e.x, y: (e.Y ?? e.y) + .3, how, n, who: e.k }); }
// what the fist or the foot reaches right now
function strike(r, say) {
  const p = r.p, h = p.hit; if (!h || h.t < h.s || h.t >= h.s + h.a) return; const a = p.face > 0 ? p.x - .2 : p.x - h.far, b = a + h.far + .2, y0 = p.y - (h.air ? .55 : .25), y1 = p.y + 2, at = (x0, x1, u, v) => x0 < b && x1 > a && u < y1 && v > y0;
  for (const o of r.o) {
    if (beast(o)) { const [hw, hh] = BEAST[o.k], x = o.X ?? o.x, y = o.Y ?? o.y; if (at(x - hw, x + hw, y, y + hh)) kill(r, o, say, 'blow', h.n); }
    else if (o.k === 'wall' && !o.gone && o.hn !== p.hn && at(o.x0, o.x1, o.y0, o.y1)) { o.hn = p.hn; o.hurt = (o.hurt || 0) + h.n * (r.who === 'rukko' ? 2 : 1); const q = { x: p.face > 0 ? o.x0 : o.x1, y: Math.min(o.y1 - .3, p.y + 1.1), n: h.n }; if (o.hurt >= 6) { o.gone = 1; say('smash', { x: (o.x0 + o.x1) / 2, y: (o.y0 + o.y1) / 2, o }); } else say('knock', q); }
    else if (o.k === 'bag' && o.hn !== p.hn) { const q = bagAt(o, r.t), x = o.x + Math.sin(q) * 1.95, y = o.y - Math.cos(q) * 1.95; if (at(x - .36, x + .36, y - .4, y + .4)) { o.hn = p.hn; o.push = r.t; o.side = p.face; say('knock', { x, y, n: h.n, bag: 1 }); } }
  }
}
// moves the body and stops it at everything solid. Gives back whether something was in the way
function move(r, dx, dy, say, hang) {
  const p = r.p, roll = p.act?.k === 'roll', S = r.o.filter((o) => near(o, p.x)); let hit = false; const lim = Math.max(-5, r.top - RULES.back); p.x += dx; if (p.x < lim) { p.x = lim; p.vx = Math.max(0, p.vx); }
  for (const o of S) { if (!solid(o)) continue; const b = boxOf(o); if (b[0] >= p.x + p.half || b[1] <= p.x - p.half || b[2] >= p.y + p.h || b[3] <= p.y + .001) continue;
    if (o.k === 'wall' && roll) { o.gone = 1; say('smash', { x: (o.x0 + o.x1) / 2, y: (o.y0 + o.y1) / 2, o }); continue; }
    if (b[3] - p.y < .22 && p.vy <= .02 && !hang && !blocked(r, p.x - p.half, p.x + p.half, b[3] + .001, b[3] + p.h)) { p.y = b[3]; continue; }
    // from which side did they come?
    if (dx > 0 && p.x - dx + p.half <= b[0] + .03) p.x = b[0] - p.half; else if (dx < 0 && p.x - dx - p.half >= b[1] - .03) p.x = b[1] + p.half; else continue; if (roll && !hit) { p.act = null; p.wait = RULES.rollWait; if (!blocked(r, p.x - p.half, p.x + p.half, p.y + .02, p.y + RUNNER.rukko.tall)) p.h = RUNNER.rukko.tall; else p.act = { k: 'roll', t: 99 }; say('bump'); } p.vx = 0; hit = true; }
  // and a little distance, so that arms and noses stay outside. Whoever is closer already is pushed out softly
  if (!p.low && !roll && !hang) for (const o of S) { if (!solid(o)) continue; const b = boxOf(o), w = RUNNER[r.who].wide; if (b[2] >= p.y + p.h || b[3] <= p.y + .22) continue; const left = p.x < (b[0] + b[1]) / 2, d = left ? b[0] - p.x : p.x - b[1]; if (d >= w || d < p.half - .01) continue; const was = left ? d + dx : d - dx, s = left ? -1 : 1, to = Math.max(d, Math.min(w, Math.max(was, d) + .025)), nx = p.x + s * (to - d); if (!blocked(r, nx - p.half, nx + p.half, p.y + .25, p.y + p.h)) p.x = nx; if (p.vx * s < 0 && was >= w - .03) { p.vx = 0; hit = true; } }
  const y0 = p.y, stood = p.on; p.y += dy; p.on = null;
  for (const o of S) { let b; if (solid(o)) b = boxOf(o); else if (o.k === 'plat' || (o.k === 'crumble' && !(o.n > 26))) b = [o.x0, o.x1, null, o.y]; else if (o.k === 'lift') { const [x, y] = liftAt(o, r.t); b = [x - o.w / 2, x + o.w / 2, null, y]; } else continue;
    if (b[0] >= p.x + p.half || b[1] <= p.x - p.half) continue;
    if (dy <= 0 && y0 >= b[3] - (b[2] === null ? (o.k === 'lift' ? .06 : .03) : .25) && p.y <= b[3] + (stood === o ? .02 : 0)) { p.y = b[3]; p.on = o; }
    else if (b[2] !== null && dy > 0 && y0 + p.h <= b[2] + .05 && p.y + p.h > b[2]) { p.y = b[2] - p.h; p.vy = 0; hit = true; } }
  if (p.on && !stood) { p.land = 0; say('land', { v: -dy }); } if (p.on) p.vy = 0; if (p.y < -3.2) lose(r, 'pit', say); return hit;
}
// what hurts
function danger(r, say) {
  const p = r.p, low = r.who === 'glubbok' && p.low, roll = p.act?.k === 'roll', m = .07, a = [p.x - p.half + m, p.x + p.half - m, p.y + .03, p.y + p.h - .1], over = (x0, x1, y0, y1) => x0 < a[1] && x1 > a[0] && y0 < a[3] && y1 > a[2], dead = (how) => lose(r, how, say);
  for (const o of r.o) {
    if (o.dt !== undefined) o.dt++;
    if (o.k === 'coin') { if (!o.got && Math.abs(o.x - p.x) < p.half + .28 && o.y > p.y - .25 && o.y < p.y + Math.max(p.h, .6) + .25) { o.got = 1; r.coins++; say('coin', { x: o.x, y: o.y }); } continue; }
    if (o.k === 'crumble') { if (p.on === o && !o.n) { o.n = 1; say('crack', { x: (o.x0 + o.x1) / 2, y: o.y }); } else if (o.n) { if (++o.n > 170) o.n = 0; } continue; }
    if (o.k === 'gate') { if (r.foe ? p.x > r.foe.x - 3.5 : p.x > o.x) if (!r.over) { r.over = 'gate'; say('gate'); } continue; }
    if (o.k === 'check') { if (!o.on && p.x > o.x) { o.on = 1; r.flag = o.n; r.lives = r.max; say('check', { x: o.x, y: o.y + 1.6 }); } continue; }
    if (o.k === 'jet') { if (jetAt(o, r.t) === 2 && over(o.x - .13, o.x + .13, o.y, o.y + o.h)) dead('jet'); continue; }
    if (o.k === 'spikes') { if (!low && over(o.x0 + .14, o.x1 - .14, o.y, o.y + .30)) dead('spikes'); continue; }
    if (o.k === 'bag') { if (Math.abs(o.x - p.x) > 4 || r.t - o.push < PUSH) continue; const q = bagAt(o, r.t), bx = o.x + Math.sin(q) * 1.95, by = o.y - Math.cos(q) * 1.95; if (!low && over(bx - .26, bx + .26, by - .36, by + .36)) dead('bag'); continue; }
    if (!BEAST[o.k]) continue; if (o.dead) continue; const [hw, hh] = BEAST[o.k];
    if (o.k === 'flyer') [o.X, o.Y] = flyAt(o, r.t); else if (Math.abs(o.x - p.x) < 15) { o.x += o.dir * o.v; if (o.x < o.a) { o.x = o.a; o.dir = 1; } if (o.x > o.b) { o.x = o.b; o.dir = -1; } }
    const x = o.X ?? o.x, y = o.Y ?? o.y; if (!over(x - hw, x + hw, y + .02, y + hh)) continue; if (low) continue; if (roll) { kill(r, o, say, 'roll'); continue; }
    if (o.k !== 'spiky' && !p.on && !p.hang && p.vy < 0 && p.y - p.vy > y + hh * .45) { kill(r, o, say, 'stomp'); p.vy = .135; p.held = true; p.air = 99; p.y = Math.max(p.y, y + hh); continue; } dead(o.k);
  }
}
function after(r, say) {
  if (r.p.x > r.top) r.top = r.p.x; if (r.chase === null || r.over) return;
  // the guards: never far away, and slower than whoever does not stop
  if (r.top > r.x0 + 1.5) r.chase = Math.max(r.chase + RUNNER[r.who].v * .74, r.top - RULES.chase); if (r.p.x - r.p.half < r.chase) lose(r, 'caught', say);
}
