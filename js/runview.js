// The picture of the way through the tower: the rooms, everything on the course, the running figure, the camera and the display at the top. What happens is in run.js.
import * as THREE from 'three';
import { AT, pose, sample, mix } from './pose.js';
import { act, state, stance } from './moves.js';
import { PPM, SPRITES, look, sheet } from './runart.js';
import { ROOMS, RUNNER, bagAt, flyAt, jetAt, liftAt, part, ring } from './run.js';
import { AIR, DUO, Room, WALL, empty, fetchPlace, mat, soft } from './stage.js';
import { shader } from './fx.js';
import { INK, Pen } from './pen.js';

import { frame } from './art.js'; import { cap, caps } from './keys.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, PLANE = new THREE.PlaneGeometry(1, 1);
const HIP = AT.hip, HR = AT.hr, CH = AT.ch, HD = AT.hd, LH = AT.lh, RH = AT.rh, LF = AT.lf, RF = AT.rf, ALL = AT.all, FACE = AT.face, TO = AT.tongue;

// ---- pictures ----
const TEX = {}; const texOf = (name, theme) => (TEX[name + theme] ||= sheet(name, theme).map((c) => soft(new THREE.CanvasTexture(c)))), seam = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// draws everything once before the run begins, a few at a time, so nothing stutters later
export async function prepare(theme, r) { for (const n in SPRITES) { const was = TEX[n + theme]; for (const t of texOf(n, theme)) { if (/^ground(Top|Fill)$/.test(n)) seam(t); r.initTexture(t); } if (!was) await new Promise((k) => setTimeout(k)); } }
// things with a depth: FRONT is the side we look at, and how far back crates and platforms go. What lies on top is lighter, the sides are darker
const FRONT = .5, SHELF = -.95, DEEP = { crate: .9, wall: .9, plat: .8, lift: .8, crumble: .8 };
const SIDE = {}, shade = (name, theme, how) => (SIDE[name + theme + how] ||= (() => { const a = sheet(name, theme)[0], s = SPRITES[name], c = document.createElement('canvas'), X = c.getContext('2d'), x = Math.round(s.ax * PPM), W = Math.round(name === 'wall' ? .9 * PPM : Math.min(s.w - s.ax, s.w - 2 * s.ax || 9) * PPM); c.width = name === 'groundFill' ? a.width : W; c.height = name === 'groundFill' ? a.height : PPM; if (name === 'groundFill') X.drawImage(a, 0, 0); else X.drawImage(a, x, a.height - s.ay * PPM - PPM, W, PPM, 0, 0, c.width, c.height); X.globalCompositeOperation = 'source-atop'; X.fillStyle = how === 'top' ? 'rgba(255,244,214,.34)' : 'rgba(22,16,34,.48)'; X.fillRect(0, 0, c.width, c.height); const t = soft(new THREE.CanvasTexture(c)); if (name === 'groundFill') seam(t); return t; })());
// the upper side of a thin platform
const LID = {}, lid = (kind, theme) => (LID[kind + theme] ||= (() => { const P = new Pen(64, 96, 3), c = { plat: look(theme).a, lift: '#ffe38a', crumble: '#f3c48c' }[kind], d = { plat: look(theme).b, lift: '#b5742a', crumble: '#94583a' }[kind]; P.x.fillStyle = c; P.x.fillRect(0, 0, 64, 96); P.x.fillStyle = d; P.x.fillRect(0, 0, 64, 14); P.line([[-9, 3], [32, 3], [73, 3]], 6); P.line([[12, 42], [44, 41]], 4, d); P.line([[30, 68], [58, 69]], 4, d); return seam(soft(new THREE.CanvasTexture(P.c))); })());
// a flat piece that lies (top) or stands sideways (side: -1 looks to the left, 1 to the right). Only its outer face can be seen
function face(tex, order, w, h, rx, ry, u = 1, v = 1, v0 = 0) { const g = new THREE.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < 4; i++) { a.setX(i, a.getX(i) * u); a.setY(i, v0 + a.getY(i) * v); } const m = new THREE.Mesh(g, shader(tex, { depth: 1 })); m.material.side = THREE.FrontSide; m.rotation.set(rx, ry, 0); m.renderOrder = order; return m; }
class Solid { constructor(parent, m) { this.m = m; parent.add(m); } drop() { this.m.geometry.dispose(); this.m.material.dispose(); this.m.removeFromParent(); } }
class Sprite {
  constructor(parent, name, theme, { z = -.3, order = 0, flip, frame = 0 } = {}) { this.s = SPRITES[name]; this.t = texOf(name, theme); this.m = new THREE.Mesh(PLANE, shader(this.t[0], { depth: 1 })); this.m.renderOrder = order; this.z = z; this.flip = flip; this.i = -1; this.turn = 0; this.k = [1, 1]; parent.add(this.m); this.frame(frame); }
  frame(i) { if (i === this.i) return; this.i = i; this.m.material.uniforms.map.value = this.t[i % this.t.length]; }
  // x, y: where the anchor is
  at(x, y) { const s = this.s, f = this.flip ? -1 : 1, dx = (s.w / 2 - s.ax) * f * this.k[0], dy = (s.h / 2 - s.ay) * this.k[1], c = Math.cos(this.turn), q = Math.sin(this.turn); this.m.position.set(x + dx * c - dy * q, y + dx * q + dy * c, this.z); this.m.rotation.z = this.turn; this.m.scale.set(s.w * f * this.k[0], s.h * this.k[1], 1); return this; }
  drop() { this.m.material.dispose(); this.m.removeFromParent(); }
}
// a piece of floor out of a repeating strip
function strip(name, theme, x0, x1, y0, h, order) { const s = SPRITES[name], g = new THREE.PlaneGeometry(x1 - x0, h), u = g.attributes.uv, top = name === 'groundTop' ? 1 : 0; for (let i = 0; i < 4; i++) { u.setX(i, (i % 2 ? x1 : x0) / s.w); if (!top) u.setY(i, (i < 2 ? y0 + h : y0) / s.h); } const m = new THREE.Mesh(g, shader(texOf(name, theme)[0], { depth: 1 })); m.position.set((x0 + x1) / 2, y0 + h / 2, FRONT); m.renderOrder = order; return m; }

// ---- everything on the course ----
const EDGE = .3, gone = (L) => { L.forEach((s) => s.drop()); L.lid?.drop(); };
class Things {
  constructor(scene, theme, I) { this.o = new THREE.Group(); scene.add(this.o); this.theme = theme; this.map = new Map(); this.tile = I.tile ||= seam(soft(new THREE.Texture(I.floor))); }
  make(o, r) {
    const T = this.theme, S = (n, q) => { const s = new Sprite(this.o, n, T, q); L.push(s); return s; }, L = [], x = o.x0, w = o.x1 - o.x0;
    if (o.k === 'ground') return this.ground(o, L, r); if (o.k === 'coin') S('coin', { order: 6, z: .25 }).at(o.x, o.y); if (o.k === 'hook') S('hook', { order: 5, z: -.6 }).at(o.x, o.y); if (o.k === 'gate') S('gate', { order: -4, z: -.9 }).at(o.x, o.y); if (o.k === 'check') S('check', { order: -3, z: -.6 }).at(o.x, o.y); if (o.k === 'jet') S('jet', { order: 7.5, z: .3 }).at(o.x, o.y);
    // crates and walls are real boxes: a front, an upper side, and the two sides where nothing stands next to them
    const box = (k, n, i, j, W) => { const d = DEEP[k], z = d / 2, X = x + i, Y = o.y0 + j, add = (m, px, py, pz) => { m.position.set(px, py, pz); L.push(new Solid(this.o, m)); }, full = (px, py) => r.o.some((q) => (q.k === 'crate' || q.k === 'ground') && q.x0 < px && q.x1 > px && (q.k === 'ground' ? q.y > py : q.y0 < py && q.y1 > py)) || (k === 'wall' && px > x && px < x + w && py > o.y0 && py < o.y1);
      S(k, { order: 3 + j * .01, z, frame: n }).at(X, Y); if (!full(X + W / 2, Y + 1.5)) add(face(shade(k, T, 'top'), 2.5, W, d, -Math.PI / 2, 0), X + W / 2, Y + 1, 0); for (const q of [-1, 1]) if (!full(X + W / 2 + q * W, Y + .5)) add(face(shade(k, T, 'side'), 2.6, d, 1, 0, q * Math.PI / 2), q < 0 ? X : X + W, Y + .5, 0); };
    if (o.k === 'crate') for (let i = 0; i < w - .01; i++) for (let j = 0; j < o.y1 - o.y0 - .01; j++) box('crate', 0, i, j, 1);
    if (o.k === 'wall') for (let j = 0; j < o.y1 - o.y0 - .01; j++) box('wall', 0, 0, j, w);
    if (o.k === 'spikes') { for (let i = 0; i < w - .01; i++) { S('spikes', { order: 2.4, z: -.34, frame: 1 }).at(x + i, o.y); S('spikes', { order: 8.5, z: .36 }).at(x + i, o.y); } const m = face(shade('groundFill', T, 'side'), 2.3, w, .78, -Math.PI / 2, 0, w / 4, .3); m.position.set(x + w / 2, o.y + .015, .01); L.push(new Solid(this.o, m)); S('sign', { order: 2.2, z: -.75 }).at(x - 1.25, o.y); }
    if (o.k === 'bag') S('bag', { order: 7, z: .3 });
    if (o.k === 'plat' || o.k === 'crumble' || o.k === 'lift') { const W = o.w || w, n = Math.max(2, Math.round(W / .5)), d = DEEP[o.k], zc = o.back ? SHELF : 0; for (let i = 0; i < n; i++) { const s = S(o.k, { order: o.back ? 2.1 : 4, z: zc + d / 2, frame: i === 0 ? 0 : i === n - 1 ? 2 : 1 }); s.dx = i * W / n; s.k[0] = W / n / .5; if (o.k !== 'lift') s.at(x + s.dx, o.y); }
      const m = face(lid(o.k, T), o.back ? 2 : 2.5, W - .06, d, -Math.PI / 2, 0, W / .5); L.lid = new Solid(this.o, m); m.position.set(x + W / 2, o.y - .01, zc); }
    if (['walker', 'spiky', 'flyer'].includes(o.k)) S(o.k, { order: 8, z: .35 }); return L;
  }
  ground(o, L, r) {
    const T = this.theme, g = new THREE.Group(), s = SPRITES.groundTop, up = s.h - (s.h - s.ay), over = s.h - s.ay, h = s.h; this.o.add(g); const top = strip('groundTop', T, o.x0, o.x1, o.y + over - h, h, 1), fill = strip('groundFill', T, o.x0, o.x1, o.y - 9, 9 + over - h + .01, .5); g.add(top, fill); void up;
    { const W = o.x1 - o.x0, q = new THREE.PlaneGeometry(W, -WALL + FRONT), u = q.attributes.uv; for (let i = 0; i < 4; i++) { u.setX(i, (i % 2 ? o.x1 : o.x0) / 10); u.setY(i, i < 2 ? .975 : .975 - (-WALL + FRONT) / 8); } const m = new THREE.Mesh(q, mat(this.tile)); m.rotation.x = -Math.PI / 2; m.position.set((o.x0 + o.x1) / 2, o.y + .01, (WALL + FRONT) / 2); m.renderOrder = -6 + o.y * .1; g.add(m); g.userData.q = q;
      // the back of a higher or lower floor is dark, so the edge can be seen
      if (o.y > .1) { const b = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ color: AIR[T], depthWrite: false })); b.scale.set(W, o.y + 4, 1); b.position.set((o.x0 + o.x1) / 2, (o.y - 4) / 2, WALL + .02); b.renderOrder = -8; g.add(b); } }
    // the ends. Later pieces of floor lie next to this one only if they are higher or lower
    for (const e of [0, 1]) for (const i of [0, 1]) { const q = new Sprite(g, 'groundEnd', T, { order: 1.5, z: FRONT + .005, flip: !!e, frame: i }); q.at(e ? o.x1 : o.x0, o.y - i * 1);
      // the floor is a solid block: its side can be seen down to the next floor, or into the dark
      if (i) { const x = e ? o.x1 : o.x0, next = r.o.find((n) => n.k === 'ground' && Math.abs((e ? n.x0 : n.x1) - x) < .01), low = next ? next.y : o.y - 9, H = o.y - low, D = FRONT - WALL; if (H > .05) { const m = face(shade('groundFill', T, 'side'), .2, D, H, 0, e ? Math.PI / 2 : -Math.PI / 2, D / 4, H / 2, -H / 2); m.position.set(x, o.y - H / 2, (WALL + FRONT) / 2); g.add(m); (g.userData.more ||= []).push(m); } } }
    L.push({ drop() { g.userData.q?.dispose(); g.userData.more?.forEach((m) => m.geometry.dispose()); top.geometry.dispose(); fill.geometry.dispose(); g.traverse((m) => m.material?.dispose()); g.removeFromParent(); } }); L.x1 = o.x1; return L;
  }
  // lit: the ring that the tongue can reach now
  update(r, t, dt, fx, lit, cx, wide) {
    const seen = new Set(); for (const o of r.o) {
      const a = o.x0 ?? (o.k === 'lift' ? o.cx - 2 : o.x - 2), b = o.x1 ?? a + 4; if (b < cx - wide || a > cx + wide) continue; let L = this.map.get(o); if (L && L.x1 !== undefined && L.x1 !== o.x1) { gone(L); L = null; } if (!L) this.map.set(o, L = this.make(o, r)); seen.add(o); const s = L[0];
      if (o.k === 'coin') { if (o.got) { s.m.visible = false; continue; } s.frame(Math.floor(t * 7 + o.x) % 4); s.at(o.x, o.y + Math.sin(t * 3 + o.x) * .04); }
      else if (o.k === 'check') { s.frame(o.on ? 1 : 0); s.turn = Math.sin(t * 2.2) * .025; s.at(o.x, o.y); } else if (o.k === 'jet') { const j = jetAt(o, r.t); s.frame(j === 2 ? 2 + Math.floor(t * 12) % 2 : j); }
      else if (o.k === 'hook') { s.frame(o === lit ? 1 : 0); s.turn = Math.sin(t * 1.6 + o.x) * .05; s.at(o.x, o.y); } else if (o.k === 'bag') { s.turn = bagAt(o, r.t + this.al); s.at(o.x, o.y); }
      else if (o.k === 'lift') { const [x, y] = liftAt(o, r.t + this.al); for (const q of L) q.at(x - o.w / 2 + q.dx, y); L.lid.m.position.set(x, y - .01, 0); }
      else if (o.k === 'crumble') { const n = o.n, gone = n > 26, f = gone ? (n - 26) / 60 : 0; L.lid.m.visible = !n || n > 168; if (n && !gone) { L.lid.m.visible = true; L.lid.m.position.x = (o.x0 + o.x1) / 2 + Math.sin(n * 2.1) * .025; } for (const q of L) { q.m.visible = f * 60 < 40 || n > 150; q.turn = gone && n < 150 ? (q.dx - .8) * f : 0; q.at(o.x0 + q.dx + (n && !gone ? Math.sin(n * 2.1 + q.dx * 9) * .025 : 0), n > 150 ? o.y - (170 - n) * .01 : o.y - 9 * f * f); } }
      else if (o.k === 'wall') { if (o.gone) for (const q of L) q.m.visible = false; else if (o.hurt && o.hurt !== L.hurt) { L.hurt = o.hurt; for (const q of L) q.frame?.(1); } }
      else if (o.k === 'walker' || o.k === 'spiky' || o.k === 'flyer') this.beast(o, s, r, t, dt);
    }
    for (const [o, L] of this.map) if (!seen.has(o)) { gone(L); this.map.delete(o); }
  }
  beast(o, s, r, t, dt) {
    const P = r.p; if (o.dead) { o.dd = (o.dd || 0) + dt; const u = o.dd, x = o.X ?? o.x, y = o.Y ?? o.y; if (u > 1.1) { s.m.visible = false; return; }
      if (o.how === 'stomp' && o.k === 'walker') { s.frame(2); s.k = [1, clamp(1.1 - u * .4)]; s.m.material.uniforms.k.value = clamp((1 - u) * 4); s.at(x, y); return; }
      if (o.how === 'snap') { const v = clamp((u - .10) / .16); if (v >= 1) { s.m.visible = false; return; } s.k = [1 - v * .7, 1 - v * .7]; s.at(lerp(x, P.x + P.face * .5, v), lerp(y, P.y + 1, v)); return; }
      s.frame(Math.min(2, s.t.length - 1)); const d = o.x >= P.x ? 1 : -1; s.turn = -d * u * 11; s.at(x + d * u * 5, y + .3 + u * 6 - u * u * 11); return; }
    if (o.k === 'flyer') { const [x, y] = flyAt(o, r.t + this.al); s.frame(Math.floor(t * 18) % 2); s.at(x, y + .25); return; }
    s.flip = o.dir > 0; s.frame(Math.floor(t * 6 + o.a) % 2); s.k = [1, 1 + Math.abs(Math.sin(t * 9 + o.a)) * .05]; s.at(o.x, o.y);
  }
  clear() { for (const L of this.map.values()) gone(L); this.map.clear(); this.o.removeFromParent(); }
}

// ---- the guards that run after you: a cloud of dust with caps in it ----
class Chase {
  constructor(scene, theme) { this.o = new THREE.Group(); scene.add(this.o); this.puff = Array.from({ length: 9 }, (_, i) => new Sprite(this.o, 'puff', theme, { order: 9 + (i % 3) * 2, z: .4 + (i % 3) * .1, frame: i % 2 })); this.men = [0, 1, 2, 3, 4].map((i) => { const s = new Sprite(this.o, i % 5 === 3 ? 'flyer' : 'walker', theme, { order: 10 + (i % 3) * 2, z: .45 + (i % 3) * .1, flip: true }); return s; }); }
  update(x, y, t) { this.o.visible = x !== null; if (x === null) return; this.puff.forEach((s, i) => { const u = (t * 1.3 + i / 9) % 1, k = .8 + Math.sin(u * 3.14) * .8; s.k = [k, k]; s.turn = Math.sin(t * 3 + i) * .2; s.at(x - .5 - (i % 5) * .75 - u * .9, y + .1 + (i % 3) * .55 + u * .5); }); this.men.forEach((s, i) => { const h = Math.abs(Math.sin(t * (7 + i % 3) + i * 1.3)); s.k = i === 3 ? [1.1, 1.1] : [1.35, 1.35 * (.94 + h * .1)]; s.frame(Math.floor(t * 9 + i) % 2); s.turn = -.12 + h * .1; s.at(x - .25 - i * .62, y + (i === 3 ? 2.1 : i % 2 ? .65 : 0) + h * .35); }); }
  drop() { [...this.puff, ...this.men].forEach((s) => s.drop()); this.o.removeFromParent(); }
}

// ---- the figure ----
// How each of them runs. c: metres for two steps, d: how much of that a foot is on the floor (the rest he flies), y: how far the body goes up and down, lean: forward, back: how high the foot comes up behind,
// knee: how high it is in front, arm: how far the fists swing, el: how high they are, z: how far from the body, sway: turning of hips and chest, side: how far apart the feet are, yaw: how far he turns to the side
const GAIT = {
  quibbo: { c: 3.0, d: .28, y: .085, lean: 27, back: .46, knee: .30, arm: .40, el: .98, z: .27, sway: 15, side: .08, hip: -.13, yaw: 80 },
  glubbok: { c: 2.55, d: .36, y: .075, lean: 11, back: .24, knee: .20, arm: .33, el: .92, z: .46, sway: 13, side: .13, hip: -.10, yaw: 70 },
  rukko: { c: 2.5, d: .40, y: .06, lean: 21, back: .22, knee: .24, arm: .34, el: .80, z: .58, sway: 13, side: .19, hip: -.13, yaw: 74 },
  twizzy: { c: 2.9, d: .28, y: .10, lean: 7, back: .36, knee: .42, arm: .26, el: 1.16, z: .36, sway: 11, side: .08, hip: -.10, yaw: 76 },
}, A = pose({}), B = pose({}), SM = (t) => t * t * (3 - 2 * t), way = (K, u) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= u) i++; const a = K[i], b = K[i + 1], t = SM(clamp((u - a[0]) / (b[0] - a[0]))); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * t); };
// ph: where in the two steps he is, k: how fast (0 to 1), size: how big the figure is. The foot on the floor stays where it is while the body goes over it
function runPose(P, w, ph, k, size) {
  const g = GAIT[w], goo = w === 'glubbok', pup = w === 'twizzy', a = lerp(.55, 1, k), big = g.d * g.c * a / 2 / size / Math.sin(g.yaw * Math.PI / 180), mid = Math.cos((ph - g.d / 2 - .25) * 2 * TAU), s = Math.cos((ph - .02) * TAU); A.set(stance(w));
  A[HIP] = .02; A[HIP + 1] = g.hip + mid * g.y * k; A[HIP + 2] = Math.sin((ph - g.d / 2 + .25) * TAU) * (w === 'rukko' ? .07 : .025); A[HR] = -s * g.sway * .7; A[HR + 1] = g.lean * .4 * k; A[HR + 2] = Math.sin((ph + .1) * TAU) * (w === 'rukko' ? 6 : 3); A[CH] = s * g.sway; A[CH + 1] = g.lean * k + 4 - mid * 3; A[CH + 2] = 0; A[HD] = -s * g.sway * .35; A[HD + 1] = -g.lean * .55 * k - 2 + Math.cos((ph - g.d / 2 - .33) * 2 * TAU) * 3; A[HD + 2] = pup ? Math.sin(ph * TAU - .8) * 11 : 0;
  for (const [F, q0, sd] of [[LF, 0, 1], [RF, .5, -1]]) {
    const q = (((ph + q0) % 1) + 1) % 1, d = g.d; let x, y, h; if (q < d) { const u = q / d; x = big * (1 - 2 * u); y = 0; h = u < .25 ? -14 * (1 - u * 4) : u > .5 ? (u - .5) * 96 : 0; }
    else [x, y, h] = way([[0, -big, 0, 48], [.26, -big * 1.12 - .07, g.back * a, 84], [.56, .07, g.knee * .9 * a + .03, 52], [.80, big * 1.18 + .05, g.knee * .62 * a, 10], [1, big, 0, -14]], (q - d) / (1 - d));
    A[F] = x + .03; A[F + 1] = y; A[F + 2] = sd * g.side; A[F + 3] = goo ? h * .35 : h; A[F + 4] = sd * 3; A[F + 5] = pup ? -4 : 5;
  }
  // the arms swing against the legs, elbows bent: in front the fist comes up to the chin, behind it stays at the hip
  for (const [H, c, sd] of [[LH, -s, 1], [RH, s, -1]]) { const f = Math.max(0, c), b = Math.max(0, -c); A[H] = .13 + c * g.arm * a; A[H + 1] = g.el + f * (pup ? .30 : .24) * k + b * .04 + mid * .03; A[H + 2] = sd * (g.z - f * .10); A[H + 3] = pup ? 46 : 8 + b * 16; A[H + 4] = pup ? 50 : 10; }
  if (!pup) { A[AT.fist] = A[AT.fist + 1] = 1; A[AT.wrist] = A[AT.wrist + 1] = 0; } mix(P, P, A, clamp(k * 3));
}
// the upper half comes out of another pose: he hits while his legs go on running
const UPPER = [HR, CH, HD, LH, RH, AT.fist, AT.wrist, FACE, AT.size], LONG = { [HR]: 3, [CH]: 3, [HD]: 3, [LH]: 5, [RH]: 5, [AT.fist]: 2, [AT.wrist]: 2, [FACE]: 3, [AT.size]: 2 };
const upper = (P, Q, k = 1) => { for (const a of UPPER) for (let i = a; i < a + LONG[a]; i++) P[i] += (Q[i] - P[i]) * k; };
export class Runner {
  constructor(F) { this.F = F; this.ph = 0; this.roll = 0; this.len = 0; }
  // one step of the run. The figure (fighter.js) then shows a picture between two steps
  update(r) {
    const F = this.F, P = F.P, p = r.p, w = r.who, c = p.act; F.t += 1 / 60; F.old.set(F.out); F.catch = 0; F.want = 86; const sp = Math.abs(p.vx) / RUNNER[w].v; const size = F.fig.o.scale.y * F.fig.rig.k, go = clamp(sp); this.ph += Math.abs(p.vx) / (GAIT[w].c * lerp(.55, 1, go)); const h = p.hit, ht = h ? (h.t < h.s ? h.t / h.s - 1 : h.t < h.s + h.a ? (h.t - h.s) / h.a : 1 + (h.t - h.s - h.a) / h.r) : 0, skid = p.on && p.vx * p.face < -.02; if (p.vx * p.face > 0 && !p.on) this.fw = lerp(this.fw || 0, 1, .1); else if (p.on) this.fw = sp > .5 ? 1 : 0;
    if (r.over && r.over !== 'gate') { F.to('dead', 3); sample(P, state(w, 'fly'), .35); P[FACE] = 1; }
    else if (p.hang) { F.to('hang', 4); sample(P, state(w, 'jump'), .5); P[ALL] = clamp(p.hang.a, -1, 1) * -34; P[HD + 1] -= 30; P[FACE + 2] = 1; P[LF] += .15; P[RF] += .25; P[RF + 1] += .1; }
    else if (c?.k === 'snap') { F.to('snap' + r.t0, 2); const t = c.t < 5 ? c.t / 5 - 1 : c.t < 10 ? (c.t - 5) / 5 : 1 + (c.t - 10) / 12; sample(P, act(w, 'sp'), clamp(t, -1, 2)); if (c.far) F.catch = Math.max(.7, c.far - .3); if (!p.on) { P[LF + 1] += .25; P[RF + 1] += .2; } }
    else if (c?.k === 'roll') { F.to('roll', 3); sample(P, act(w, 'roll'), .5); this.roll += p.vx * p.face * 100; P[ALL] = this.roll % 360; }
    else if (p.low) { F.to('pool', 5); sample(P, act(w, 'puddle'), .5); P[HIP] += Math.sin(F.t * 14) * .03; }
    else if (c?.k === 'rise') { F.to('rise', 2); sample(P, act(w, 'geyser'), clamp(c.t / 7 - .2, -1, 1.6)); }
    else if (c?.k === 'glide') { F.to('glide', 6); sample(P, state(w, 'jump'), .12); P[AT.goo + 1] = .25; P[ALL + 2] = Math.sin(F.t * 5) * 5; P[LF] += .10 + Math.sin(F.t * 7) * .06; P[RF] -= .06 + Math.sin(F.t * 7 + 1) * .06; P[HD + 2] += Math.sin(F.t * 3) * 12; }
    else if (h && (h.kick || h.air || sp < .12)) { F.to('hit' + p.hn, Math.min(3, h.s * .6)); sample(P, act(w, h.act), clamp(ht, -1, 2)); F.want = 84; }
    else if (!p.on) { F.to('air', 5); this.leap(P, w, p); }
    else if (skid) { F.to('skid', 4); P.set(stance(w)); P[HIP] -= .16; P[HIP + 1] -= .10; P[CH + 1] -= 24; P[CH] *= .5; P[HD + 1] += 6; P[LF] = .50; P[LF + 3] = -16; P[RF] = -.18; P[RF + 3] = 12; P[LH + 1] += .14; P[RH] -= .22; P[RH + 1] += .22; F.want = 78; }
    else { F.to(h ? 'rush' + p.hn : 'ground', h ? 2 : 5); F.idle(P); if (sp > .04) { runPose(P, w, this.ph, go, size); F.want = GAIT[w].yaw; } if (h) { upper(P, sample(B, act(w, h.act), clamp(ht, -1, 2))); F.want = 82; } if (p.land < 7) { const q = sample(B, state(w, 'land'), p.land / 6); mix(P, P, q, .55 * (1 - p.land / 7) * (sp > .3 ? .5 : 1)); } if (sp <= .04 && !h) F.want = 66; }
    this.keep(P, r, size, c);
    if (c?.k !== 'roll') this.roll = 0; const a = F.from[ALL]; F.from[ALL] = a - Math.round((a - P[ALL]) / 360) * 360; F.k = Math.min(1, F.k + 1 / F.len); const e = F.k * F.k * (3 - 2 * F.k); if (F.k < 1) mix(F.out, F.from, P, e); else F.out.set(P); const o = F.old[ALL]; F.old[ALL] = o - Math.round((o - F.out[ALL]) / 360) * 360;
    F.x0 = F.x1 ?? p.x; F.y0 = F.y1 ?? p.y; F.x1 = p.x; F.y1 = p.y; if (Math.abs(F.x1 - F.x0) > .8) { F.x0 = F.x1; F.y0 = F.y1; } if (p.face !== F.face) { F.old.set(F.out); F.fig.hung = 0; } F.face = p.face; F.yaw = F.yaw1; F.yaw1 += (F.want - F.yaw1) * .3; F.flash *= .72;
  }
  // in the air: one knee goes up in front and the other leg stays behind, on the way down both feet look for the floor
  leap(P, w, p) {
    const j = RUNNER[w].jump, u = clamp((j - p.vy) / (2 * j)), run = this.fw || 0, g = GAIT[w], pup = w === 'twizzy'; sample(P, state(w, 'jump'), clamp(u * .92, .06, .92)); if (!run) return; A.set(P); const d = SM(clamp((u - .45) / .45)), t = SM(clamp(u / .25));
    const K = (a, x0, x1) => { A[a] = lerp(x0, x1, d); }; K(HIP + 1, -.02, -.10); K(HR + 1, 10, 4); K(CH + 1, g.lean + 2, g.lean * .5 - 6); A[CH] = -10; A[HR] = 8; K(HD + 1, -12, 6);
    K(LF, .34, .36); K(LF + 1, .44, .12); K(LF + 3, 30, -6); K(RF, -.44, -.20); K(RF + 1, .26, .30); K(RF + 3, 74, 46); A[LF + 2] = g.side; A[RF + 2] = -g.side; A[LF + 5] = A[RF + 5] = pup ? -4 : 8;
    K(LH, -.18, .16); K(LH + 1, 1.02, 1.42); K(LH + 2, g.z + .08, g.z + .26); K(RH, .46, .02); K(RH + 1, 1.36, 1.44); K(RH + 2, -g.z, -g.z - .24); mix(P, P, A, run * t);
  }
  // hands, feet and the head stay out of crates and walls
  keep(P, r, size, c) {
    const p = r.p; if (c?.k === 'roll' || p.low || p.hang) return; let f = 9, b = 9; for (const o of r.o) { const q = o.k === 'crate' || (o.k === 'wall' && !o.gone) ? [o.y0, o.y1] : o.k === 'ground' ? [-9, o.y] : 0; if (!q || o.x1 < p.x - 2 || o.x0 > p.x + 2 || q[1] < p.y + .25 || q[0] > p.y + 1.7) continue; const R = o.x0 - p.x, L = p.x - o.x1; if (R > 0) { if (p.face > 0) f = Math.min(f, R); else b = Math.min(b, R); } if (L > 0) { if (p.face > 0) b = Math.min(b, L); else f = Math.min(f, L); } }
    const own = RUNNER[r.who].fist, lim = (a, m) => { P[a] = Math.max(-(b - m) / size, Math.min((f - m) / size, P[a])); }; if (f < 2 || b < 2) { lim(LH, own); lim(RH, own); lim(LF, own + .03); lim(RF, own + .03); }
  }
}
// the tongue while he swings: a soft pink bar with an ink line, from the mouth to the ring
class Rope {
  constructor(scene) { this.m = ['#1a1613', '#d0605c', '#ee9a8c'].map((c, i) => { const m = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); m.renderOrder = 9 + i * .1; m.visible = false; scene.add(m); return m; }); }
  set(a, b, on) { this.m.forEach((m, i) => { m.visible = on; if (!on) return; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); m.position.set((a[0] + b[0]) / 2 + (i === 2 ? .02 : 0), (a[1] + b[1]) / 2, -.05); m.rotation.z = Math.atan2(dy, dx); m.scale.set(l, [.15, .10, .03][i], 1); }); }
  drop() { this.m.forEach((m) => { m.material.dispose(); m.removeFromParent(); }); }
}

const floorAt = (r, x) => { let y = 0; for (const o of r.o) if (o.k === 'ground' && o.x0 <= x && o.x1 > x) y = o.y; return y; };
// a gap in the floor is dark, and darker the deeper it goes
const pit = (S, name) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(70, 9), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(AIR[name]).multiplyScalar(.45) }, ...DUO }, transparent: true, depthWrite: false, vertexShader: 'varying float y; void main(){ y = position.y - 4.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c, duoC; uniform float duo; varying float y; void main(){ gl_FragColor = vec4(mix(c, duoC, duo), clamp(.62 - y * .22, 0., 1.)); }' })); m.position.set(0, -4.5, WALL + .01); m.renderOrder = -900; m.frustumCulled = false; S.o.add(m); return S; };
// ---- all together ----
export class RunView {
  // keeps the rooms, everything else is new for every try
  constructor(scene) { this.scene = scene; this.back = {}; this.things = null; }
  async open(theme, view) { if (this.theme !== theme) this.free(theme); const I = await fetchPlace(theme); await prepare(theme, view.r); const b = this.back[theme] ||= pit(new Room(this.scene, theme, I), theme); for (const k in this.back) this.back[k].o.visible = k === theme; this.now = b; this.theme = theme; }
  // the pictures of the rooms he has left go off the graphics card, it needs the space. If he comes back they go there again
  free(theme) { for (const k in this.back) if (k !== theme) { empty(this.back[k]); this.back[k].I.tile?.dispose(); for (const n in SPRITES) { TEX[n + k]?.forEach((t) => t.dispose()); for (const h of ['top', 'side']) SIDE[n + k + h]?.dispose(); LID[n + k]?.dispose(); } } }
  start(r, F, view, fx) { this.end(); this.things = new Things(this.scene, this.theme, this.now.I); this.chase = new Chase(this.scene, this.theme); this.cheer = 0; this.rope = new Rope(this.scene); this.scene.add(F.o, fx.o); F.o.visible = true; F.reset(); F.foe = null; F.clip = null; F.fig.calm = true; F.fig.ride = .72; F.fig.hung = 0; F.fig.m.u.paint.value = 1; this.F = F; this.run = new Runner(F); this.cx = r.p.x + 2.4; this.cy = clamp(r.p.y - .3, 0, 2.6); this.t = 0; this.cam(r, view, 0, true); }
  cam(r, view, dt, snap) {
    const p = r.p, asp = view.cam.aspect, h = clamp(12.6 / asp, 6.9, 8.6), dead = r.over && r.over !== 'gate', ahead = Math.min(3, h * asp * .2) + (p.act?.k === 'roll' ? 1.4 : 0); this.cx = lerp(this.cx, dead ? this.cx : p.x + ahead * (p.face > 0 ? 1 : .35), snap ? 1 : 1 - Math.exp(-dt * (p.face > 0 ? 4.5 : 1.6))); const g = p.on || p.y > this.cy + 2.4 || p.y < this.cy ? clamp(p.y - .3, 0, 2.6) : this.cy; if (!dead) this.cy = lerp(this.cy, g, snap ? 1 : 1 - Math.exp(-dt * 3));
    view.t += dt; view.h = h; view.x = this.cx; view.y = h * .5 - 1.75 + this.cy; view.shake *= Math.exp(-dt * 9); view.kick *= Math.exp(-dt * 8); view.roll = 0; view.place(); this.half = h * asp / 2 + 2.5;
  }
  draw(r, dt, al, view, fx, cheer) {
    const F = this.F; this.t += dt; this.cam(r, view, dt); { const b = this.now; b.cheer = Math.max(b.cheer, cheer || 0); b.update(dt, null); b.at(this.cx); b.o.position.set(this.cx, 0, 0); if (b.city) b.city.position.y = b.city.userData.y ??= b.city.position.y, b.city.position.y += this.cy * .8; } this.chase.update(r.chase, r.chaseY = lerp(r.chaseY ?? 0, floorAt(r, r.chase), .1), this.t); this.foe?.(dt, al); this.things.al = al; this.things.update(r, this.t, dt, fx, ring(r), this.cx, this.half);
    // whoever gets onto a shelf stands further back
    { const p = r.p, up = r.o.some((o) => o.back && p.x > o.x0 - .3 && p.x < o.x1 + .3 && p.y > o.y - .12); F.o.position.z = lerp(F.o.position.z, up ? SHELF : 0, 1 - Math.exp(-dt * 16)); } F.draw(al, dt); const h = r.p.hang, m = h && F.at('snout'); this.rope.set(h ? [m.x + r.p.face * .02, m.y - .08] : 0, h ? [h.x, h.y - .1] : 0, !!h);
  }
  end() { if (this.F) { this.F.fig.ride = 0; this.F.fig.hung = 0; this.F.fig.calm = false; this.F.o.position.z = 0; } this.F = null; this.things?.clear(); this.things = null; this.chase?.drop(); this.chase = null; this.foe = null; this.rope?.drop(); this.rope = null; }
}

// ---- the display ----
const HEART = '<svg viewBox="0 0 60 56"><path class="h" d="M30 51C17 41 5 31 5 18C5 9 11 4 18 5C24 5 28 9 30 14C33 8 38 4 44 5C51 6 56 11 55 19C54 32 42 42 30 51Z"/><path class="s" d="M13 20C12 15 15 12 19 12"/></svg>';
export class RunHud {
  constructor(root) { this.o = root; }
  // R: the room, tip: show the keys
  start(r, R, tip) {
    const s = RUNNER[r.who].skill, n = ROOMS.indexOf(r.room); this.o.hidden = false; this.was = {}; this.o.innerHTML = `<div class="rmap" aria-label="Room ${n + 1} of ${ROOMS.length}">${ROOMS.map((k, i) => `<i class="${i < n ? 'done' : i === n ? 'now' : ''}"><b></b></i>`).join('')}</div><div class="rname">${R.name}</div><div class="lives" role="img">${Array.from({ length: r.max }, () => HEART).join('')}</div><div class="gold"><i></i><b class="co">0</b></div><div class="say"></div><div class="talk" hidden></div>${tip ? `<div class="tip run">${frame(1000, 60, { w: 4, seed: 8, j: 5 })}<span>${caps('left', 'right')}<em>run</em></span><span>${cap('up', { run: 1 })}<em>jump, hold = higher</em></span><span>${cap('lp', { run: 1 })}${cap('lk', { run: 1 })}<em>punch, kick</em></span><span>${cap('down', { run: 1 })}<em>${s[0]}</em></span></div>` : ''}`; this.words = this.o.querySelector('.say'); this.bar = this.o.querySelector('.now b');
  }
  update(r) { if (this.was.l !== r.lives) { this.was.l = r.lives; const l = this.o.querySelector('.lives'); if (l) { l.setAttribute('aria-label', `${r.lives} of ${r.max} lives`); [...l.children].forEach((h, i) => h.classList.toggle('off', i >= r.lives)); } } const u = Math.round(part(r) * 200) / 200; if (this.was.u !== u) { this.was.u = u; this.bar?.style.setProperty('--p', u); } if (this.was.c !== r.coins) { const g = this.o.querySelector('.gold'); if (!g) return; g.lastChild.textContent = r.coins; if (this.was.c !== undefined) { g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop'); } this.was.c = r.coins; } }
  // somebody says something. face: their picture
  talk(name, face, color, text) { const t = this.o.querySelector('.talk'); if (!t) return; t.hidden = false; t.innerHTML = `${frame(620, 130, { w: 5, seed: 5 })}<img src="${face}" alt=""><p><b style="color:${color}">${name}</b>${text}</p>`; }
  tipOff() { this.o.querySelector('.tip')?.classList.add('off'); }
}
