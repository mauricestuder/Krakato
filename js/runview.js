// The picture of the way through the tower: the rooms, everything on the course, the running figure, the camera and the display at the top. What happens is in run.js.
import * as THREE from 'three';
import { AT, pose, sample, mix } from './pose.js';
import { act, state, stance } from './moves.js';
import { PPM, SPRITES, sheet } from './runart.js';
import { ROOMS, RUNNER, bagAt, flyAt, jetAt, liftAt, part, ring } from './run.js';
import { AIR, DUO, Room, WALL, empty, fetchPlace, mat, soft } from './stage.js';
import { shader } from './fx.js';
import { INK } from './pen.js';

import { frame } from './art.js'; import { cap, caps } from './keys.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, PLANE = new THREE.PlaneGeometry(1, 1);
const HIP = AT.hip, HR = AT.hr, CH = AT.ch, HD = AT.hd, LH = AT.lh, RH = AT.rh, LF = AT.lf, RF = AT.rf, ALL = AT.all, FACE = AT.face, TO = AT.tongue;

// ---- pictures ----
const TEX = {}; const texOf = (name, theme) => (TEX[name + theme] ||= sheet(name, theme).map((c) => soft(new THREE.CanvasTexture(c)))), seam = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// draws everything once before the run begins, a few at a time, so nothing stutters later
export async function prepare(theme, r) { for (const n in SPRITES) { const was = TEX[n + theme]; for (const t of texOf(n, theme)) { if (/^ground(Top|Fill)$/.test(n)) seam(t); r.initTexture(t); } if (!was) await new Promise((k) => setTimeout(k)); } }
class Sprite {
  constructor(parent, name, theme, { z = -.3, order = 0, flip, frame = 0 } = {}) { this.s = SPRITES[name]; this.t = texOf(name, theme); this.m = new THREE.Mesh(PLANE, shader(this.t[0], { depth: 1 })); this.m.renderOrder = order; this.z = z; this.flip = flip; this.i = -1; this.turn = 0; this.k = [1, 1]; parent.add(this.m); this.frame(frame); }
  frame(i) { if (i === this.i) return; this.i = i; this.m.material.uniforms.map.value = this.t[i % this.t.length]; }
  // x, y: where the anchor is
  at(x, y) { const s = this.s, f = this.flip ? -1 : 1, dx = (s.w / 2 - s.ax) * f * this.k[0], dy = (s.h / 2 - s.ay) * this.k[1], c = Math.cos(this.turn), q = Math.sin(this.turn); this.m.position.set(x + dx * c - dy * q, y + dx * q + dy * c, this.z); this.m.rotation.z = this.turn; this.m.scale.set(s.w * f * this.k[0], s.h * this.k[1], 1); return this; }
  drop() { this.m.material.dispose(); this.m.removeFromParent(); }
}
// a piece of floor out of a repeating strip
function strip(name, theme, x0, x1, y0, h, order) { const s = SPRITES[name], g = new THREE.PlaneGeometry(x1 - x0, h), u = g.attributes.uv, top = name === 'groundTop' ? 1 : 0; for (let i = 0; i < 4; i++) { u.setX(i, (i % 2 ? x1 : x0) / s.w); if (!top) u.setY(i, (i < 2 ? y0 + h : y0) / s.h); } const m = new THREE.Mesh(g, shader(texOf(name, theme)[0], { depth: 1 })); m.position.set((x0 + x1) / 2, y0 + h / 2, -.32); m.renderOrder = order; return m; }

// ---- everything on the course ----
const EDGE = .3;
class Things {
  constructor(scene, theme, I) { this.o = new THREE.Group(); scene.add(this.o); this.theme = theme; this.map = new Map(); this.tile = I.tile ||= seam(soft(new THREE.Texture(I.floor))); }
  make(o) {
    const T = this.theme, S = (n, q) => { const s = new Sprite(this.o, n, T, q); L.push(s); return s; }, L = [], x = o.x0, w = o.x1 - o.x0;
    if (o.k === 'ground') return this.ground(o, L); if (o.k === 'coin') S('coin', { order: 6, z: .25 }).at(o.x, o.y); if (o.k === 'hook') S('hook', { order: 5, z: -.6 }).at(o.x, o.y); if (o.k === 'gate') S('gate', { order: -4, z: -.9 }).at(o.x, o.y); if (o.k === 'check') S('check', { order: -3, z: -.6 }).at(o.x, o.y); if (o.k === 'jet') S('jet', { order: 7.5, z: .3 }).at(o.x, o.y);
    if (o.k === 'crate') for (let i = 0; i < w - .01; i++) for (let j = 0; j < o.y1 - o.y0 - .01; j++) S('crate', { order: 3 + j * .01 }).at(x + i, o.y0 + j);
    if (o.k === 'wall') for (let j = 0; j < o.y1 - o.y0 - .01; j++) S('wall', { order: 3 + j * .01, frame: j % 2 }).at(x, o.y0 + j);
    if (o.k === 'spikes') for (let i = 0; i < w - .01; i++) S('spikes', { order: 3, z: .3 }).at(x + i, o.y); if (o.k === 'bag') S('bag', { order: 7, z: .3 });
    if (o.k === 'plat' || o.k === 'crumble' || o.k === 'lift') { const W = o.w || w, n = Math.max(2, Math.round(W / .5)); for (let i = 0; i < n; i++) { const s = S(o.k, { order: 4, frame: i === 0 ? 0 : i === n - 1 ? 2 : 1 }); s.dx = i * W / n; s.k[0] = W / n / .5; if (o.k !== 'lift') s.at(x + s.dx, o.y); } }
    if (['walker', 'spiky', 'flyer'].includes(o.k)) S(o.k, { order: 8, z: .35 }); return L;
  }
  ground(o, L) {
    const T = this.theme, g = new THREE.Group(), s = SPRITES.groundTop, up = s.h - (s.h - s.ay), over = s.h - s.ay, h = s.h; this.o.add(g); const top = strip('groundTop', T, o.x0, o.x1, o.y + over - h, h, 1), fill = strip('groundFill', T, o.x0, o.x1, o.y - 9, 9 + over - h + .01, .5); g.add(top, fill); void up;
    { const W = o.x1 - o.x0, q = new THREE.PlaneGeometry(W, -WALL - .3), u = q.attributes.uv; for (let i = 0; i < 4; i++) { u.setX(i, (i % 2 ? o.x1 : o.x0) / 10); u.setY(i, i < 2 ? .975 : .975 - (-WALL - .3) / 8); } const m = new THREE.Mesh(q, mat(this.tile)); m.rotation.x = -Math.PI / 2; m.position.set((o.x0 + o.x1) / 2, o.y + .01, (WALL - .3) / 2); m.renderOrder = -6; g.add(m); g.userData.q = q;
      // the back of a higher or lower floor is dark, so the edge can be seen
      if (o.y > .1) { const b = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ color: AIR[T], depthWrite: false })); b.scale.set(W, o.y + 4, 1); b.position.set((o.x0 + o.x1) / 2, (o.y - 4) / 2, WALL + .02); b.renderOrder = -8; g.add(b); } }
    // the ends. Later pieces of floor lie next to this one only if they are higher or lower
    for (const e of [0, 1]) for (const i of [0, 1]) { const q = new Sprite(g, 'groundEnd', T, { order: 1.5, z: -.31, flip: !!e, frame: i }); q.at(e ? o.x1 : o.x0, o.y - i * 1); }
    L.push({ drop() { g.userData.q?.dispose(); top.geometry.dispose(); fill.geometry.dispose(); g.traverse((m) => m.material?.dispose()); g.removeFromParent(); } }); L.x1 = o.x1; return L;
  }
  // lit: the ring that the tongue can reach now
  update(r, t, dt, fx, lit, cx, wide) {
    const seen = new Set(); for (const o of r.o) {
      const a = o.x0 ?? (o.k === 'lift' ? o.cx - 2 : o.x - 2), b = o.x1 ?? a + 4; if (b < cx - wide || a > cx + wide) continue; let L = this.map.get(o); if (L && L.x1 !== undefined && L.x1 !== o.x1) { L.forEach((s) => s.drop()); L = null; } if (!L) this.map.set(o, L = this.make(o)); seen.add(o); const s = L[0];
      if (o.k === 'coin') { if (o.got) { s.m.visible = false; continue; } s.frame(Math.floor(t * 7 + o.x) % 4); s.at(o.x, o.y + Math.sin(t * 3 + o.x) * .04); }
      else if (o.k === 'check') { s.frame(o.on ? 1 : 0); s.turn = Math.sin(t * 2.2) * .025; s.at(o.x, o.y); } else if (o.k === 'jet') { const j = jetAt(o, r.t); s.frame(j === 2 ? 2 + Math.floor(t * 12) % 2 : j); }
      else if (o.k === 'hook') { s.frame(o === lit ? 1 : 0); s.turn = Math.sin(t * 1.6 + o.x) * .05; s.at(o.x, o.y); } else if (o.k === 'bag') { s.turn = bagAt(o, r.t + this.al); s.at(o.x, o.y); }
      else if (o.k === 'lift') { const [x, y] = liftAt(o, r.t + this.al); for (const q of L) q.at(x - o.w / 2 + q.dx, y); }
      else if (o.k === 'crumble') { const n = o.n, gone = n > 26, f = gone ? (n - 26) / 60 : 0; for (const q of L) { q.m.visible = f * 60 < 40 || n > 150; q.turn = gone && n < 150 ? (q.dx - .8) * f : 0; q.at(o.x0 + q.dx + (n && !gone ? Math.sin(n * 2.1 + q.dx * 9) * .025 : 0), n > 150 ? o.y - (170 - n) * .01 : o.y - 9 * f * f); } }
      else if (o.k === 'wall') { if (o.gone) for (const q of L) q.m.visible = false; }
      else if (o.k === 'walker' || o.k === 'spiky' || o.k === 'flyer') this.beast(o, s, r, t, dt);
    }
    for (const [o, L] of this.map) if (!seen.has(o)) { L.forEach((s) => s.drop()); this.map.delete(o); }
  }
  beast(o, s, r, t, dt) {
    const P = r.p; if (o.dead) { o.dd = (o.dd || 0) + dt; const u = o.dd, x = o.X ?? o.x, y = o.Y ?? o.y; if (u > 1.1) { s.m.visible = false; return; }
      if (o.how === 'stomp' && o.k === 'walker') { s.frame(2); s.k = [1, clamp(1.1 - u * .4)]; s.m.material.uniforms.k.value = clamp((1 - u) * 4); s.at(x, y); return; }
      if (o.how === 'snap') { const v = clamp((u - .10) / .16); if (v >= 1) { s.m.visible = false; return; } s.k = [1 - v * .7, 1 - v * .7]; s.at(lerp(x, P.x + P.face * .5, v), lerp(y, P.y + 1, v)); return; }
      s.frame(Math.min(2, s.t.length - 1)); const d = o.x >= P.x ? 1 : -1; s.turn = -d * u * 11; s.at(x + d * u * 5, y + .3 + u * 6 - u * u * 11); return; }
    if (o.k === 'flyer') { const [x, y] = flyAt(o, r.t + this.al); s.frame(Math.floor(t * 18) % 2); s.at(x, y + .25); return; }
    s.flip = o.dir > 0; s.frame(Math.floor(t * 6 + o.a) % 2); s.k = [1, 1 + Math.abs(Math.sin(t * 9 + o.a)) * .05]; s.at(o.x, o.y);
  }
  clear() { for (const L of this.map.values()) L.forEach((s) => s.drop()); this.map.clear(); this.o.removeFromParent(); }
}

// ---- the guards that run after you: a cloud of dust with caps in it ----
class Chase {
  constructor(scene, theme) { this.o = new THREE.Group(); scene.add(this.o); this.puff = Array.from({ length: 9 }, (_, i) => new Sprite(this.o, 'puff', theme, { order: 9 + (i % 3) * 2, z: .4 + (i % 3) * .1, frame: i % 2 })); this.men = [0, 1, 2, 3, 4].map((i) => { const s = new Sprite(this.o, i % 5 === 3 ? 'flyer' : 'walker', theme, { order: 10 + (i % 3) * 2, z: .45 + (i % 3) * .1, flip: true }); return s; }); }
  update(x, y, t) { this.o.visible = x !== null; if (x === null) return; this.puff.forEach((s, i) => { const u = (t * 1.3 + i / 9) % 1, k = .8 + Math.sin(u * 3.14) * .8; s.k = [k, k]; s.turn = Math.sin(t * 3 + i) * .2; s.at(x - .5 - (i % 5) * .75 - u * .9, y + .1 + (i % 3) * .55 + u * .5); }); this.men.forEach((s, i) => { const h = Math.abs(Math.sin(t * (7 + i % 3) + i * 1.3)); s.k = i === 3 ? [1.1, 1.1] : [1.35, 1.35 * (.94 + h * .1)]; s.frame(Math.floor(t * 9 + i) % 2); s.turn = -.12 + h * .1; s.at(x - .25 - i * .62, y + (i === 3 ? 2.1 : i % 2 ? .65 : 0) + h * .35); }); }
  drop() { [...this.puff, ...this.men].forEach((s) => s.drop()); this.o.removeFromParent(); }
}

// ---- the figure ----
const CYCLE = { quibbo: 2.15, glubbok: 1.75, rukko: 1.7, twizzy: 2.05 }, A = pose({}), B = pose({});
function runPose(P, w, ph, k, t) {
  const heavy = w === 'rukko', goo = w === 'glubbok', s = Math.sin(ph * TAU), big = heavy ? .30 : goo ? .32 : .42, up = heavy ? .20 : goo ? .22 : .36; A.set(stance(w));
  A[HIP] = .05; A[HIP + 1] = -.10 + Math.abs(Math.cos(ph * TAU)) * (heavy ? .05 : .08); A[HIP + 2] = 0; A[HR] = -s * 10; A[HR + 1] = 8; A[CH] = s * (heavy ? 16 : 20); A[CH + 1] = heavy ? 26 : goo ? 20 : 24; A[HD] = -s * 6; A[HD + 1] = heavy ? 2 : -4;
  for (const [F, q0, sd] of [[LF, 0, 1], [RF, .5, -1]]) { const q = (((ph + q0) % 1) + 1) % 1, side = sd * (heavy ? .16 : .09); let x, y, h; if (q < .5) { const u = q * 2; x = big * (1 - 2 * u); y = 0; h = u > .6 ? (u - .6) * 90 : 0; } else { const u = (q - .5) * 2; x = big * (-1 + 2 * u * u * (3 - 2 * u)); y = Math.sin(u * Math.PI) ** .8 * up; h = 60 * (1 - u) + 10 * u; } A[F] = x + .02; A[F + 1] = y; A[F + 2] = side; A[F + 3] = goo ? h * .3 : h; A[F + 4] = 0; A[F + 5] = 4; }
  const arm = heavy ? .30 : .36, z = heavy ? .50 : goo ? .38 : .30; A[LH] = .12 - s * arm; A[LH + 1] = (heavy ? .92 : 1.02) + Math.max(0, -s) * .18; A[LH + 2] = z; A[LH + 3] = 10; A[RH] = .12 + s * arm; A[RH + 1] = (heavy ? .92 : 1.02) + Math.max(0, s) * .18; A[RH + 2] = -z; A[RH + 3] = 10; A[AT.fist] = A[AT.fist + 1] = 1; A[AT.wrist] = 0; void t;
  mix(P, P, A, k);
}
export class Runner {
  constructor(F) { this.F = F; this.ph = 0; this.roll = 0; this.len = 0; }
  // one step of the run. The figure (fighter.js) then shows a picture between two steps
  update(r) {
    const F = this.F, P = F.P, p = r.p, w = r.who, c = p.act; F.t += 1 / 60; F.old.set(F.out); F.catch = 0; F.want = 86; const sp = Math.abs(p.vx) / RUNNER[w].v; this.ph += Math.abs(p.vx) / CYCLE[w];
    if (r.over && r.over !== 'gate') { F.to('dead', 3); sample(P, state(w, 'fly'), .35); P[FACE] = 1; }
    else if (p.hang) { F.to('hang', 4); sample(P, state(w, 'jump'), .5); P[ALL] = clamp(p.hang.a, -1, 1) * -34; P[HD + 1] -= 30; P[FACE + 2] = 1; P[LF] += .15; P[RF] += .25; P[RF + 1] += .1; }
    else if (c?.k === 'snap') { F.to('snap' + r.t0, 2); const t = c.t < 5 ? c.t / 5 - 1 : c.t < 10 ? (c.t - 5) / 5 : 1 + (c.t - 10) / 12; sample(P, act(w, 'sp'), clamp(t, -1, 2)); if (c.far) F.catch = Math.max(.7, c.far - .3); if (!p.on) { P[LF + 1] += .25; P[RF + 1] += .2; } }
    else if (c?.k === 'roll') { F.to('roll', 3); sample(P, act(w, 'roll'), .5); this.roll += p.vx * p.face * 100; P[ALL] = this.roll % 360; }
    else if (p.low) { F.to('pool', 5); sample(P, act(w, 'puddle'), .5); P[HIP] += Math.sin(F.t * 14) * .03; }
    else if (c?.k === 'rise') { F.to('rise', 2); sample(P, act(w, 'geyser'), clamp(c.t / 7 - .2, -1, 1.6)); }
    else if (c?.k === 'glide') { F.to('glide', 6); sample(P, state(w, 'jump'), .12); P[AT.goo + 1] = .25; P[ALL + 2] = Math.sin(F.t * 5) * 5; P[LF] += .10 + Math.sin(F.t * 7) * .06; P[RF] -= .06 + Math.sin(F.t * 7 + 1) * .06; P[HD + 2] += Math.sin(F.t * 3) * 12; }
    else if (!p.on) { F.to('air', 4); const j = RUNNER[w].jump; sample(P, state(w, 'jump'), clamp((j - p.vy) / (2.3 * j), .06, .92)); }
    else { F.to('ground', 4); F.idle(P); if (sp > .06) runPose(P, w, this.ph, clamp(sp * 1.5), F.t); if (p.land < 7) { const q = sample(B, state(w, 'land'), p.land / 6); mix(P, P, q, .55 * (1 - p.land / 7) * (sp > .3 ? .5 : 1)); } if (sp <= .06) F.want = 72; }
    if (c?.k !== 'roll') this.roll = 0; const a = F.from[ALL]; F.from[ALL] = a - Math.round((a - P[ALL]) / 360) * 360; F.k = Math.min(1, F.k + 1 / F.len); const e = F.k * F.k * (3 - 2 * F.k); if (F.k < 1) mix(F.out, F.from, P, e); else F.out.set(P); const o = F.old[ALL]; F.old[ALL] = o - Math.round((o - F.out[ALL]) / 360) * 360;
    F.x0 = F.x1 ?? p.x; F.y0 = F.y1 ?? p.y; F.x1 = p.x; F.y1 = p.y; if (Math.abs(F.x1 - F.x0) > .8) { F.x0 = F.x1; F.y0 = F.y1; } if (p.face !== F.face) { F.old.set(F.out); F.fig.hung = 0; } F.face = p.face; F.yaw = F.yaw1; F.yaw1 += (F.want - F.yaw1) * .3; F.flash *= .72;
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
  free(theme) { for (const k in this.back) if (k !== theme) { empty(this.back[k]); this.back[k].I.tile?.dispose(); for (const n in SPRITES) TEX[n + k]?.forEach((t) => t.dispose()); } }
  start(r, F, view, fx) { this.end(); this.things = new Things(this.scene, this.theme, this.now.I); this.chase = new Chase(this.scene, this.theme); this.cheer = 0; this.rope = new Rope(this.scene); this.scene.add(F.o, fx.o); F.o.visible = true; F.reset(); F.foe = null; F.clip = null; F.fig.dry = false; F.fig.ride = .72; F.fig.hung = 0; F.fig.m.u.paint.value = 1; this.F = F; this.run = new Runner(F); this.cx = r.p.x + 2.4; this.cy = clamp(r.p.y - .3, 0, 2.6); this.t = 0; this.cam(r, view, 0, true); }
  cam(r, view, dt, snap) {
    const p = r.p, asp = view.cam.aspect, h = clamp(12.6 / asp, 6.9, 8.6), dead = r.over && r.over !== 'gate', ahead = Math.min(3, h * asp * .2) + (p.act?.k === 'roll' ? 1.4 : 0); this.cx = lerp(this.cx, dead ? this.cx : p.x + ahead * (p.face > 0 ? 1 : .35), snap ? 1 : 1 - Math.exp(-dt * (p.face > 0 ? 4.5 : 1.6))); const g = p.on || p.y > this.cy + 2.4 || p.y < this.cy ? clamp(p.y - .3, 0, 2.6) : this.cy; if (!dead) this.cy = lerp(this.cy, g, snap ? 1 : 1 - Math.exp(-dt * 3));
    view.t += dt; view.h = h; view.x = this.cx; view.y = h * .5 - 1.75 + this.cy; view.shake *= Math.exp(-dt * 9); view.kick *= Math.exp(-dt * 8); view.roll = 0; view.place(); this.half = h * asp / 2 + 2.5;
  }
  draw(r, dt, al, view, fx, cheer) {
    const F = this.F; this.t += dt; this.cam(r, view, dt); { const b = this.now; b.cheer = Math.max(b.cheer, cheer || 0); b.update(dt, null); b.at(this.cx); b.o.position.set(this.cx, 0, 0); if (b.city) b.city.position.y = b.city.userData.y ??= b.city.position.y, b.city.position.y += this.cy * .8; } this.chase.update(r.chase, r.chaseY = lerp(r.chaseY ?? 0, floorAt(r, r.chase), .1), this.t); this.foe?.(dt, al); this.things.al = al; this.things.update(r, this.t, dt, fx, ring(r), this.cx, this.half); F.draw(al, dt); const h = r.p.hang, m = h && F.at('snout'); this.rope.set(h ? [m.x + r.p.face * .02, m.y - .08] : 0, h ? [h.x, h.y - .1] : 0, !!h);
  }
  end() { if (this.F) { this.F.fig.ride = 0; this.F.fig.hung = 0; } this.F = null; this.things?.clear(); this.things = null; this.chase?.drop(); this.chase = null; this.foe = null; this.rope?.drop(); this.rope = null; }
}

// ---- the display ----
const HEART = '<svg viewBox="0 0 60 56"><path class="h" d="M30 51C17 41 5 31 5 18C5 9 11 4 18 5C24 5 28 9 30 14C33 8 38 4 44 5C51 6 56 11 55 19C54 32 42 42 30 51Z"/><path class="s" d="M13 20C12 15 15 12 19 12"/></svg>';
export class RunHud {
  constructor(root) { this.o = root; }
  // R: the room, tip: show the keys
  start(r, R, tip) {
    const s = RUNNER[r.who].skill, n = ROOMS.indexOf(r.room); this.o.hidden = false; this.was = {}; this.o.innerHTML = `<div class="rmap" aria-label="Room ${n + 1} of ${ROOMS.length}">${ROOMS.map((k, i) => `<i class="${i < n ? 'done' : i === n ? 'now' : ''}"><b></b></i>`).join('')}</div><div class="rname">${R.name}</div><div class="lives" role="img">${Array.from({ length: r.max }, () => HEART).join('')}</div><div class="gold"><i></i><b class="co">0</b></div><div class="say"></div><div class="talk" hidden></div>${tip ? `<div class="tip run">${frame(1000, 60, { w: 4, seed: 8, j: 5 })}<span>${caps('left', 'right')}<em>run</em></span><span>${cap('up', { run: 1 })}<em>jump, hold = higher</em></span><span>${cap('lk', { run: 1 })}<em>${s[0]}</em></span></div>` : ''}`; this.words = this.o.querySelector('.say'); this.bar = this.o.querySelector('.now b');
  }
  update(r) { if (this.was.l !== r.lives) { this.was.l = r.lives; const l = this.o.querySelector('.lives'); if (l) { l.setAttribute('aria-label', `${r.lives} of ${r.max} lives`); [...l.children].forEach((h, i) => h.classList.toggle('off', i >= r.lives)); } } const u = Math.round(part(r) * 200) / 200; if (this.was.u !== u) { this.was.u = u; this.bar?.style.setProperty('--p', u); } if (this.was.c !== r.coins) { const g = this.o.querySelector('.gold'); if (!g) return; g.lastChild.textContent = r.coins; if (this.was.c !== undefined) { g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop'); } this.was.c = r.coins; } }
  // somebody says something. face: their picture
  talk(name, face, color, text) { const t = this.o.querySelector('.talk'); if (!t) return; t.hidden = false; t.innerHTML = `${frame(620, 130, { w: 5, seed: 5 })}<img src="${face}" alt=""><p><b style="color:${color}">${name}</b>${text}</p>`; }
  tipOff() { this.o.querySelector('.tip')?.classList.add('off'); }
}
