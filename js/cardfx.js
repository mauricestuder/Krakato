// What a card changes in the picture: ice on the floor, wind, falling ink, the lamp, the eraser. Everything here only shows what sim.js has worked out.
import * as THREE from 'three';
import { INK, brush, curve, rnd } from './pen.js';
import { DUO, mat } from './stage.js';
import { pic, shader } from './fx.js';
import { DROP } from './sim.js';
import { CARDS } from './cards.js';
const TAU = Math.PI * 2, geo = new THREE.PlaneGeometry(1, 1), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), CREAM = '#fff6df';
const made = {}, once = (k, f) => (made[k] ||= f());
const leaf = (c, s) => (P) => { P.shape([[10, 64, 1], [44, 36], [86, 40], [118, 64, 1], [84, 88], [44, 92]], { c, s, sd: [-6, -9], w: 9 }); P.line([[2, 66], [60, 64], [104, 64]], 6); };
const heart = (P) => P.shape([[64, 114, 1], [24, 78], [10, 48], [22, 20], [46, 16], [64, 36, 1], [82, 16], [106, 20], [118, 48], [104, 78]], { c: '#f0769b', s: '#a93763', sd: [-9, -8], w: 9 });
const drop = (P) => { P.shape([[128, 8, 1], [176, 108], [204, 172], [176, 232], [128, 246], [80, 232], [52, 172], [80, 108]], { c: '#3d4f7c', s: '#1a2140', sd: [-16, -12], w: 13 }); P.line([[88, 190], [86, 160], [106, 116]], 14, '#a9b9e0', { a: 0, b: 0, end: .5 }); };
const splat = (n) => (P) => { const p = []; for (let i = 0; i < 22; i++) { const t = i / 22 * TAU, r = i % 2 ? 104 : 104 + P.R() * 120; p.push([256 + Math.cos(t) * r, 256 + Math.sin(t) * r]); } P.fill(curve(p, true, 6), '#1e2745'); for (let i = 0; i < 7; i++) { const t = P.R() * TAU, r = 190 + P.R() * 46; P.oval(256 + Math.cos(t) * r, 256 + Math.sin(t) * r, 9 + P.R() * 9, 9 + P.R() * 9, { c: '#1e2745', w: 0 }); } P.line([[180, 230], [206, 196], [246, 186]], 13, '#5b70a8', { a: 0, b: 0, end: .5, seed: n }); };
const bolt = (P) => P.shape([[78, 6, 1], [28, 70, 1], [60, 72, 1], [44, 122, 1], [104, 54, 1], [70, 54, 1], [98, 12, 1]], { c: '#ffe07a', s: '#f2a33c', sd: [-6, -5], w: 9 });
// long thin lines of wind or speed
const gust = (P) => { for (let i = 0; i < 4; i++) { const y = 26 + i * 25, a = P.r(0, 130), b = P.r(330, 505); P.line([[a, y], [(a + b) / 2, y + P.r(-7, 7)], [b, y + P.r(-3, 3)]], P.r(9, 14), INK, { a: 0, b: 0, end: .5, seed: i + 3 }); P.line([[a + 14, y], [(a + b) / 2, y + P.r(-2, 2)], [b - 14, y]], P.r(3, 5), CREAM, { a: 0, b: 0, end: .5, seed: i + 3 }); } };
// the floor of ice: a pale sheet with a rough edge, long shining lines and a few cracks
const ice = (P) => {
  const X = P.x, w = P.w, h = P.h; X.globalAlpha = .93; P.shape([[26, 30], [500, 14], [1100, 26], [1560, 14], [2020, 34], [2034, 400], [2010, 790], [1500, 806], [1000, 792], [480, 808], [22, 788], [12, 400]], { c: '#a9d3e0', s: '#7eb3ca', sd: [0, -70], w: 13 }); X.globalAlpha = 1;
  for (let i = 0; i < 46; i++) { const x = P.r(60, w - 460), y = 60 + i / 46 * (h - 130), l = P.r(80, 420); P.line([[x, y], [x + l * .5, y - 5], [x + l, y - 2]], P.r(6, 17), i % 4 ? '#d9f0f4' : '#8fc0d2', { a: 0, b: 0, end: .5 }); }
  for (const [x, y, k] of [[360, 560, 1], [1450, 300, -1], [1680, 640, .8], [820, 210, .7]]) { P.line([[x, y], [x + 60 * k, y + 22], [x + 150 * k, y + 10], [x + 230 * k, y + 50]], 7, '#4d86a0', { a: .2, b: 0 }); P.line([[x + 60 * k, y + 22], [x + 84 * k, y + 60], [x + 130 * k, y + 80]], 6, '#4d86a0', { a: .4, b: 0 }); P.line([[x + 150 * k, y + 10], [x + 190 * k, y - 26], [x + 250 * k, y - 30]], 5, '#4d86a0', { a: .4, b: 0 }); }
};
// what is left when something has been rubbed out: paper, with a rough edge on its left side and pencil lines that stayed
const gone = (P) => { const X = P.x; X.fillStyle = '#f7f0e2'; X.fillRect(150, 0, P.w, P.h); for (let i = 0; i < 26; i++) X.fill(new Path2D(brush([[P.r(16, 90), i * 41], [300, i * 41 + P.r(-26, 26)], [480, i * 41 + P.r(-26, 26)]], 48, { seed: i + 2, dry: .9, n: 6 }))); X.globalAlpha = .4; for (let i = 0; i < 40; i++) { const x = P.r(190, P.w - 160), y = P.r(0, P.h); P.line([[x, y], [x + P.r(20, 70), y - P.r(30, 80)], [x + P.r(80, 130), y - P.r(80, 150)]], P.r(3, 6), '#b9ab95', { a: 0, b: 0, end: .5 }); } };
const eraser = (P) => { P.box(26, 60, 138, 112, { c: '#ef9aa4', s: '#b8606e', sd: [-6, -32], w: 11 }); P.box(164, 57, 126, 118, { c: '#6fa9bd', s: '#417a92', sd: [-6, -32], w: 11 }); P.line([[46, 80], [90, 76], [140, 79]], 9, '#ffd9dc', { a: 0, b: 0, end: .5 }); P.line([[184, 78], [220, 75], [268, 78]], 9, '#c4e2ea', { a: 0, b: 0, end: .5 }); };
const VS = 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }';

export class CardFx {
  constructor(scene, fx) { this.o = new THREE.Group(); this.o.visible = false; scene.add(this.o); this.fx = fx; this.id = ''; this.t = 0; this.sets = {}; this.R = rnd(9); this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }
  // a flat picture. order: what is drawn later lies on top
  flat(map, order, z) { const m = new THREE.Mesh(geo, shader(map, { depth: 1 })); m.renderOrder = order; m.position.z = z; m.visible = false; this.g.add(m); return m; }
  // everything a card needs is made the first time it is drawn
  make(id) {
    const g = this.g = new THREE.Group(), s = { g }, many = (n, maps, order, z) => Array.from({ length: n }, (_, i) => ({ m: this.flat(maps[i % maps.length], order, z), a: this.R(), b: this.R(), c: this.R(), x: 0 })); this.o.add(g);
    if (id === 'moon' || id === 'fast') { const moon = id === 'moon', m = s.sky = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, ...DUO }, transparent: true, depthWrite: false, vertexShader: VS, fragmentShader: `varying vec2 p; uniform float t, duo; float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ if (duo > .5) discard; ${moon ? 'float a = .56 * smoothstep(-.6, 1.3, p.y); gl_FragColor = vec4(.13, .15, .33, a + .10); vec2 q = p * 1.5, i = floor(q), f = fract(q) - .5; vec2 o = vec2(h(i), h(i + 7.)) * .6 - .3; float r = h(i + 3.), k = r > .62 ? (.055 + .05 * r) * (.8 + .2 * sin(t * 2. + r * 40.)) : 0.; vec2 e = abs(f - o); if (k > 0. && p.y > 1.9 && pow(e.x, .62) + pow(e.y, .62) < pow(k, .62) * 1.25) gl_FragColor = vec4(.98, .87, .55, 1.);' : 'gl_FragColor = vec4(.86, .36, .16, .20);'} }` })); m.position.z = -1.6; m.renderOrder = -3; m.frustumCulled = false; g.add(m); }
    if (id === 'moon') s.dust = many(16, [once('mote', () => pic(64, 64, 3, (P) => P.oval(32, 32, 17, 15, { c: '#efe3c2', s: '#c4b08c', sd: [-4, -4], w: 7 })))], 41, .9);
    if (id === 'ice') { const m = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 5.5), mat(once('ice', () => pic(2048, 820, 4, ice)))); m.rotation.x = -Math.PI / 2; m.position.set(0, .001, .4); m.renderOrder = -290; g.add(m); }
    if (id === 'wind') { s.gust = many(7, [once('gust', () => pic(512, 128, 6, gust))], 42, .8); s.leaf = many(20, [['#d9602f', '#9c3f24'], ['#f2bf4b', '#b9762a'], ['#8bb23a', '#547842']].map(([a, b], i) => once('leaf' + i, () => pic(128, 128, 3 + i, leaf(a, b)))), 43, .9); }
    if (id === 'fast') s.gust = many(9, [once('gust', () => pic(512, 128, 6, gust))], -2, -1.4);
    if (id === 'power') s.bolt = many(12, [once('bolt', () => pic(128, 128, 3, bolt))], 44, .7);
    if (id === 'life') s.heart = many(26, [once('heart', () => pic(128, 128, 3, heart))], 61, 1);
    if (id === 'rain') { const S = once('drop', () => pic(256, 256, 3, drop)), dark = once('shade', () => pic(256, 128, 3, (P) => { P.oval(128, 64, 116, 50, { c: '#1e2745', w: 0 }); })), ring = once('ring', () => pic(256, 128, 3, (P) => P.line(Array.from({ length: 21 }, (_, i) => [128 + Math.cos(i / 20 * TAU) * 114, 64 + Math.sin(i / 20 * TAU) * 48]), 11, '#b8401f', { a: 1, b: 1, v: .15 }))); s.drop = many(3, [S], 45, .3); s.shade = many(3, [dark], -8, -.35); s.ring = many(3, [ring], -7, -.35); s.splat = many(5, [1, 2].map((n) => once('splat' + n, () => pic(512, 512, n + 4, splat(n)))), -9, -.36); s.n = 0; }
    if (id === 'eraser') { const T = once('gone', () => pic(1024, 1024, 5, gone)); s.side = [-1, 1].map((d) => { const m = this.flat(T, -20, -.6); m.scale.set(d * 12, 12, 1); m.visible = true; return m; }); s.rub = many(2, [once('eraser', () => pic(320, 240, 5, eraser))], -19, -.55); }
    if (id === 'dark') { const m = s.night = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), new THREE.ShaderMaterial({ uniforms: { x: { value: 0 }, top: { value: 0 }, a: { value: new THREE.Vector2() }, b: { value: new THREE.Vector2() }, k: { value: 0 }, ...DUO }, transparent: true, depthWrite: false, depthTest: false, vertexShader: VS, fragmentShader: `varying vec2 p; uniform float x, top, k, duo; uniform vec2 a, b;
      void main(){ if (duo > .5) discard; float h = 6.4 - p.y, cx = mix(top, x, h / 6.4), w = .25 + h * .30, e = abs(p.x - cx) / w + .02 * sin(p.y * 9.) + .015 * sin(p.y * 23.), f = length((p - vec2(x, -.05)) * vec2(.5, 1.7)), l = max(1. - smoothstep(.98, 1.0, e), 1. - smoothstep(1.02, 1.05, f)), l2 = max(1. - smoothstep(.70, .72, e), 1. - smoothstep(.74, .77, f)), n = min(length((p - a) * vec2(1.25, .8)), length((p - b) * vec2(1.25, .8)));
        float s = mix(.90, .70, 1. - smoothstep(.80, .84, n)); s = mix(s, .22, l); s = mix(s, 0., l2); vec3 c = mix(vec3(.075, .065, .11), vec3(1., .85, .45), l * .55); gl_FragColor = vec4(c, max(s, l * .10) * k); }` })); m.position.z = 1.4; m.renderOrder = 55; m.frustumCulled = false; g.add(m); }
    return s;
  }
  start(id) { this.end(); this.id = id || ''; if (!CARDS[id]) { this.id = ''; return; } this.s = this.sets[id] ||= this.make(id); this.s.g.visible = true; this.o.visible = true; this.round(); }
  end() { this.o.visible = false; if (this.s) this.s.g.visible = false; this.s = null; this.id = ''; }
  // a new round: nothing of the last one is left
  round() { const s = this.s; if (!s) return; this.wall = 0; for (const k of ['heart', 'splat', 'drop', 'shade', 'ring']) for (const q of s[k] || []) { q.m.visible = false; q.t = 9; } }
  // a hit gives health back: hearts fly from one to the other. to: the figure they fly to
  hearts(x, y, to) { const s = this.s; if (!s?.heart) return; for (let i = 0; i < 3; i++) { const q = s.heart[this.n = ((this.n || 0) + 1) % s.heart.length]; Object.assign(q, { t: -i * .06, x0: x + (this.R() - .5) * .4, y0: y + (this.R() - .5) * .5, to, up: .5 + this.R() * .7 }); } }
  splash(x) { const s = this.s; if (!s?.splat) return; const q = s.splat[s.n = (s.n + 1) % s.splat.length]; q.t = 0; q.x = x; const F = this.fx; for (let i = 0; i < 9; i++) { const a = .5 + this.R() * 2.1, v = 1.6 + this.R() * 2.6; F.add(once('drop', () => pic(256, 256, 3, drop)), x, .15, { size: .13 + this.R() * .14, life: .45 + this.R() * .2, grow: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 9, along: 1 }); } }
  update(dt, f, A, B) {
    const s = this.s; if (!s) return; this.t += dt; const t = this.t, id = this.id, slow = this.calm ? .3 : 1, u = (m, k) => { m.material.uniforms.k.value = k; };
    if (s.sky) s.sky.material.uniforms.t.value = t;
    if (s.dust) for (const q of s.dust) { const y = (q.a * 5 + t * .22 * (.5 + q.b)) % 5, x = q.c * 11 - 5.5 + Math.sin(t * .5 + q.a * 9) * .4, r = .05 + q.b * .08; q.m.visible = true; q.m.position.set(x, y, q.a > .7 ? .9 : -1.1); q.m.renderOrder = q.a > .7 ? 41 : -2; q.m.scale.set(r, r, 1); q.m.rotation.z = t * (q.c - .5); u(q.m, clamp(Math.min(y * 2, (5 - y) * 2))); }
    if (id === 'wind') {
      const w = this.w = (this.w || 0) + ((f.wind || 0) - (this.w || 0)) * Math.min(1, dt * 5); for (const q of s.leaf) { q.x += dt * w * (5 + q.b * 4) * slow; const x = (((q.a * 14 + q.x) % 14) + 14) % 14 - 7, y = .25 + q.c * 3.6 + Math.sin(t * 2.3 + q.a * 20) * .3, r = .20 + q.b * .14; q.m.visible = true; q.m.position.set(x, y, q.b > .35 ? -1.2 : .9); q.m.renderOrder = q.b > .35 ? -2 : 43; q.m.scale.set(r, r * (.55 + .45 * Math.abs(Math.sin(t * 3 + q.c * 9))), 1); q.m.rotation.z = t * (2 + q.a * 3) * (w < 0 ? 1 : -1) + q.c * 6; }
      for (const q of s.gust) { q.x += dt * w * (11 + q.b * 5) * slow; const x = (((q.a * 16 + q.x) % 16) + 16) % 16 - 8; q.m.visible = Math.abs(w) > .15; q.m.position.set(x, .5 + q.c * 3.3, q.b > .4 ? -1.3 : .8); q.m.renderOrder = q.b > .4 ? -3 : 42; q.m.scale.set((w < 0 ? -1 : 1) * 2.1, .5, 1); u(q.m, Math.min(1, Math.abs(w)) * .85); }
    }
    if (id === 'fast') for (const q of s.gust) { q.x += dt * (12 + q.b * 8) * slow; const x = 9 - ((q.a * 18 + q.x) % 18); q.m.visible = true; q.m.position.set(x, .4 + q.c * 3.8, -1.4); q.m.scale.set(-2.6, .42, 1); u(q.m, .8); }
    if (s.bolt) s.bolt.forEach((q, i) => { const F = i % 2 ? B : A, p = f.p[i % 2], full = p.power >= 1, v = (t * (1.3 + q.b * .5) + q.a) % 1; if (v < (q.v ?? 1)) { q.x = this.R() - .5; q.y = this.R(); } q.v = v; q.m.visible = full || i < 4; if (!q.m.visible) return; const r = (full ? .30 : .20) * Math.sin(v * Math.PI); q.m.position.set(F.x + q.x * 1.5, F.y + .3 + q.y * 1.5 + v * .5, i % 3 ? .7 : -.6); q.m.scale.set(r, r, 1); q.m.rotation.z = q.x * .9; });
    if (s.heart) for (const q of s.heart) { if (q.t === undefined || q.t > .62) { q.m.visible = false; continue; } q.t += dt; const v = clamp(q.t / .6), e = v * v * (3 - 2 * v); q.m.visible = q.t > 0; q.m.position.set(q.x0 + (q.to.x - q.x0) * e, q.y0 + (q.to.y + 1.25 - q.y0) * e + Math.sin(v * Math.PI) * q.up, 1); const r = .30 * Math.min(1, v * 6, (1 - v) * 5 + .2); q.m.scale.set(r, r, 1); q.m.rotation.z = Math.sin(q.t * 9 + q.a * 9) * .25; }
    if (s.drop) {
      s.drop.forEach((q, i) => { const d = f.drops[i], sh = s.shade[i].m, ri = s.ring[i].m; q.m.visible = sh.visible = ri.visible = !!d; if (!d) return; const v = d.t / DROP.fall, y = 6.4 * (1 - v * v), w = DROP.wide * 2 * (.35 + .75 * v); q.m.position.set(d.x, y + .42, .3); q.m.scale.set(.92, .92 * (1 + v * .15), 1); sh.position.set(d.x, .015, -.35); sh.scale.set(w, w * .3, 1); u(sh, .35 + .45 * v); ri.position.set(d.x, .015, -.35); const r = DROP.wide * 2.5; ri.scale.set(r, r * .3, 1); u(ri, .5 + .5 * Math.sin(d.t * .5)); });
      for (const q of s.splat) { if (q.t === undefined || q.t > 3) { q.m.visible = false; continue; } q.t += dt; q.m.visible = true; const r = 1.5 * Math.min(1, .5 + q.t * 7); q.m.position.set(q.x, .01, -.36); q.m.scale.set(r, r * .26, 1); u(q.m, clamp((3 - q.t) * 1.5) * .9); }
    }
    if (s.side) { const was = this.wall || f.wall, w = this.wall = was + (f.wall - was) * Math.min(1, dt * 8), on = f.wall < was - 1e-4 && f.phase === 'fight'; s.side.forEach((m, i) => { const d = i ? 1 : -1; m.position.set(d * (w + .55 + 6 - 1.2), 2.6, -.6); const q = s.rub[i], v = t * 9 * slow; q.m.visible = f.ct > 150 && f.phase === 'fight'; q.m.position.set(d * (w + .75 + Math.sin(v) * .16), 1.9 + Math.sin(t * 1.4 + i * 2) * 1.5, -.55); q.m.scale.set(d * -1.05, .79, 1); q.m.rotation.z = d * .5 + Math.sin(v) * .08; u(q.m, on || f.wall > CARDS.eraser.shrink + .01 ? 1 : 0); }); }
    if (s.night) { const n = s.night.material.uniforms, sw = t * .85 * (this.calm ? .5 : 1); n.x.value = Math.sin(sw) * 2.7; n.top.value = Math.sin(sw) * .3; n.a.value.set(A.x, A.y + 1); n.b.value.set(B.x, B.y + 1); n.k.value += ((f.phase === 'over' && f.pt > 60 ? .25 : 1) - n.k.value) * Math.min(1, dt * 3); }
  }
  // the figures: big fists, big heads, not coloured in. on: false puts everything back
  static dress(F, id) {
    const r = F.fig.rig, b = F.fig.big0 ||= [...r.big]; r.big[0] = b[0] * (id === 'fists' ? [1.62, 1.6, 1.42][F.kind] : 1); r.big[2] = b[2] * (id === 'heads' ? [1.55, 1, 1.5][F.kind] : 1); F.fig.swell = id === 'heads' ? 1.55 : 1; F.fig.m.u.paint.value = id === 'sketch' ? 0 : 1; if (id === 'sketch') F.fig.m.u.sweep.value.set(-99, 2.7);
  }
}
