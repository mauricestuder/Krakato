// The picture of the endless run: the moving backdrop, everything on the course, the running figure, the camera and the display at the top. What happens is in run.js.
import * as THREE from 'three';
import { AT, pose, sample, mix } from './pose.js';
import { act, state, stance } from './moves.js';
import { PPM, SPRITES, sheet } from './runart.js';
import { RUNNER, bagAt, dist, flyAt, liftAt, ring } from './run.js';
import { DUO, Stage, fetchPlace, mat, soft } from './stage.js';
import { shader } from './fx.js';
import { INK } from './pen.js';

import { frame, key } from './art.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, PLANE = new THREE.PlaneGeometry(1, 1);
const HIP = AT.hip, HR = AT.hr, CH = AT.ch, HD = AT.hd, LH = AT.lh, RH = AT.rh, LF = AT.lf, RF = AT.rf, ALL = AT.all, FACE = AT.face, TO = AT.tongue;

// ---- pictures ----
const TEX = {}; const texOf = (name, theme) => (TEX[name + theme] ||= sheet(name, theme).map((c) => soft(new THREE.CanvasTexture(c)))), seam = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// draws everything once before the run begins, a few at a time, so nothing stutters later
export async function prepare(theme, r) { for (const n in SPRITES) if (!TEX[n + theme]) { for (const t of texOf(n, theme)) { if (/^ground(Top|Fill)$/.test(n)) seam(t); r.initTexture(t); } await new Promise((k) => setTimeout(k)); } }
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
  constructor(scene, theme) { this.o = new THREE.Group(); scene.add(this.o); this.theme = theme; this.map = new Map(); }
  make(o) {
    const T = this.theme, S = (n, q) => { const s = new Sprite(this.o, n, T, q); L.push(s); return s; }, L = [], x = o.x0, w = o.x1 - o.x0;
    if (o.k === 'ground') return this.ground(o, L); if (o.k === 'coin') S('coin', { order: 6, z: .25 }).at(o.x, o.y); if (o.k === 'hook') S('hook', { order: 5, z: -.6 }).at(o.x, o.y); if (o.k === 'gate') S('gate', { order: -4, z: -.9 }).at(o.x, o.y);
    if (o.k === 'crate') for (let i = 0; i < w - .01; i++) for (let j = 0; j < o.y1 - o.y0 - .01; j++) S('crate', { order: 3 + j * .01 }).at(x + i, o.y0 + j);
    if (o.k === 'wall') for (let j = 0; j < o.y1 - o.y0 - .01; j++) S('wall', { order: 3 + j * .01, frame: j % 2 }).at(x, o.y0 + j);
    if (o.k === 'spikes') for (let i = 0; i < w - .01; i++) S('spikes', { order: 3, z: .3 }).at(x + i, o.y); if (o.k === 'bag') S('bag', { order: 7, z: .3 });
    if (o.k === 'plat' || o.k === 'crumble' || o.k === 'lift') { const W = o.w || w, n = Math.max(2, Math.round(W / .5)); for (let i = 0; i < n; i++) { const s = S(o.k, { order: 4, frame: i === 0 ? 0 : i === n - 1 ? 2 : 1 }); s.dx = i * W / n; s.k[0] = W / n / .5; if (o.k !== 'lift') s.at(x + s.dx, o.y); } }
    if (['walker', 'spiky', 'flyer'].includes(o.k)) S(o.k, { order: 8, z: .35 }); return L;
  }
  ground(o, L) {
    const T = this.theme, g = new THREE.Group(), s = SPRITES.groundTop, up = s.h - (s.h - s.ay), over = s.h - s.ay, h = s.h; this.o.add(g); const top = strip('groundTop', T, o.x0, o.x1, o.y + over - h, h, 1), fill = strip('groundFill', T, o.x0, o.x1, o.y - 9, 9 + over - h + .01, .5); g.add(top, fill); void up;
    // the ends. Later pieces of floor lie next to this one only if they are higher or lower
    for (const e of [0, 1]) for (const i of [0, 1]) { const q = new Sprite(g, 'groundEnd', T, { order: 1.5, z: -.31, flip: !!e, frame: i }); q.at(e ? o.x1 : o.x0, o.y - i * 1); }
    L.push({ drop() { top.geometry.dispose(); fill.geometry.dispose(); g.traverse((m) => m.material?.dispose()); g.removeFromParent(); } }); L.x1 = o.x1; return L;
  }
  // lit: the ring that the tongue can reach now
  update(r, t, dt, fx, lit, cx, wide) {
    const seen = new Set(); for (const o of r.o) {
      const a = o.x0 ?? (o.k === 'lift' ? o.cx - 2 : o.x - 2), b = o.x1 ?? a + 4; if (b < cx - wide || a > cx + wide) continue; let L = this.map.get(o); if (L && L.x1 !== undefined && L.x1 !== o.x1) { L.forEach((s) => s.drop()); L = null; } if (!L) this.map.set(o, L = this.make(o)); seen.add(o); const s = L[0];
      if (o.k === 'coin') { if (o.got) { s.m.visible = false; continue; } s.frame(Math.floor(t * 7 + o.x) % 4); s.at(o.x, o.y + Math.sin(t * 3 + o.x) * .04); }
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

// ---- the backdrop: the drawings of the arenas, one behind the other, each moves at its own speed ----
const LONG = 'varying vec2 v; uniform vec2 off, rep; void main(){ v = uv * rep + off; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
class Backdrop {
  constructor(scene, theme, I) {
    this.o = new THREE.Group(); scene.add(this.o); this.L = []; this.t = 0; const air = theme === 'ring' ? '#2a3547' : '#5d4468'; this.stage = new Stage(this.o, theme); const S = this.stage;
    // img: w metres wide, its lower edge at y, at the depth z. k: how fast it goes by (0: far away, 1: like the course)
    const add = (img, w, y, z, k, hz, order, plain) => { const t = soft(new THREE.Texture(img)), h = w * img.height / img.width, W = 60; t.wrapS = plain ? THREE.RepeatWrapping : THREE.MirroredRepeatWrapping; const m = new THREE.Mesh(new THREE.PlaneGeometry(W, h), mat(t, { haze: air, hz })); m.material.uniforms.off = { value: new THREE.Vector2() }; m.material.uniforms.rep = { value: new THREE.Vector2(W / w, 1) }; m.material.vertexShader = LONG; m.position.set(0, y + h / 2, z); m.renderOrder = order; m.frustumCulled = false; this.o.add(m); this.L.push({ m, k: k / w }); };
    const crowd = (rows, k) => { const m = S.crowd(I.crowd, rows, air, 9); m.renderOrder = -60; m.material.uniforms.wide.value = 26; this.L.push({ c: m, k }); };
    const cut = (img, w) => { const c = document.createElement('canvas'); c.width = w; c.height = img.height; c.getContext('2d').drawImage(img, -140, 0); return c; };
    if (theme === 'ring') { add(I.hall, 30, -2.9, -12, .30, .46, -90); crowd([{ z: -9, y: 1.9, x: 26, d: .95, hz: .72 }, { z: -8, y: 1.35, x: 26, d: .92, hz: .64 }, { z: -7, y: .8, x: 26, d: .92, hz: .57 }, { z: -6, y: .25, x: 26, d: .92, hz: .50 }], .46); add(cut(I.front, RINGCUT), 19.6 * RINGCUT / 4038, -.75, -5.6, .46, .42, -50, true); }
    else { add(I.sky, 40, -1.5, -30, .05, .10, -95); add(I.back, 27, -.2, -12, .28, .46, -90); crowd([{ z: -8, y: 1.35, x: 26, d: 1, hz: .66 }, { z: -7, y: .85, x: 26, d: .95, hz: .60 }, { z: -6, y: .35, x: 26, d: .95, hz: .53 }], .46); add(I.front, 20, -.4, -5.6, .46, .42, -50); }
    // the dark under the floor
    const d = new THREE.Mesh(PLANE, new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(theme === 'ring' ? '#171b24' : '#2a1f33') }, ...DUO }, depthWrite: false, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c, duoC; uniform float duo; void main(){ gl_FragColor = vec4(mix(c, duoC, duo), 1.); }' })); d.scale.set(70, 8, 1); d.position.set(0, theme === 'ring' ? -3.6 : -3.9, -5.5); d.renderOrder = -48; this.o.add(d);
  }
  update(dt, x, y, cheer) { this.t += dt; const S = this.stage; S.cheer = Math.max(S.cheer, cheer || 0); S.update(dt, null); this.o.position.set(x, y, 0); for (const q of this.L) if (q.m) q.m.material.uniforms.off.value.x = (x * q.k) % 2; else q.c.material.uniforms.roll.value = x * q.k; }
}
const RINGCUT = 1709;

// ---- the figure ----
const CYCLE = { quibbo: 2.15, glubbok: 1.75, rukko: 1.7 }, A = pose({}), B = pose({});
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

// ---- all together ----
export class RunView {
  // keeps the backdrops, everything else is new for every stretch
  constructor(scene) { this.scene = scene; this.back = {}; this.things = null; }
  async open(theme, view) { const I = await fetchPlace(theme); await prepare(theme, view.r); const b = this.back[theme] ||= new Backdrop(this.scene, theme, I); for (const k in this.back) this.back[k].o.visible = k === theme; this.now = b; this.theme = theme; }
  start(r, F, view, fx) { this.end(); this.things = new Things(this.scene, this.theme); this.rope = new Rope(this.scene); this.scene.add(F.o, fx.o); F.o.visible = true; F.reset(); F.foe = null; F.clip = null; F.fig.dry = false; F.fig.ride = .72; F.fig.hung = 0; F.fig.m.u.paint.value = 1; this.F = F; this.run = new Runner(F); this.cx = r.p.x + 2.4; this.cy = 0; this.t = 0; this.cam(r, view, 0, true); }
  cam(r, view, dt, snap) {
    const p = r.p, asp = view.cam.aspect, h = clamp(12.6 / asp, 6.9, 8.6), dead = r.over && r.over !== 'gate', ahead = Math.min(3, h * asp * .2) + (p.act?.k === 'roll' ? 1.4 : 0); this.cx = lerp(this.cx, dead ? this.cx : p.x + ahead * (p.face > 0 ? 1 : .35), snap ? 1 : 1 - Math.exp(-dt * (p.face > 0 ? 4.5 : 1.6))); const g = p.on || p.y > this.cy + 2.4 || p.y < this.cy ? clamp(p.y - .3, 0, 2.6) : this.cy; if (!dead) this.cy = lerp(this.cy, g, snap ? 1 : 1 - Math.exp(-dt * 3));
    view.t += dt; view.h = h; view.x = this.cx; view.y = h * .5 - 1.75 + this.cy; view.shake *= Math.exp(-dt * 9); view.kick *= Math.exp(-dt * 8); view.roll = 0; view.place(); this.half = h * asp / 2 + 2.5;
  }
  draw(r, dt, al, view, fx, cheer) {
    const F = this.F; this.t += dt; this.cam(r, view, dt); this.now.update(dt, this.cx, this.cy * .5, cheer); this.things.al = al; this.things.update(r, this.t, dt, fx, ring(r), this.cx, this.half); F.draw(al, dt); const h = r.p.hang, m = h && F.at('snout'); this.rope.set(h ? [m.x + r.p.face * .02, m.y - .08] : 0, h ? [h.x, h.y - .1] : 0, !!h);
  }
  end() { if (this.F) { this.F.fig.ride = 0; this.F.fig.hung = 0; } this.F = null; this.things?.clear(); this.things = null; this.rope?.drop(); this.rope = null; }
}

// ---- the display ----
export class RunHud {
  constructor(root) { this.o = root; }
  start(r, best, first, told) { const s = RUNNER[r.who].skill; this.o.hidden = false; this.was = { new: told }; this.left = 1e9; this.o.innerHTML = `<div class="rtop"><div class="far"><b class="co">0</b><small>m</small></div><div class="gold"><i></i><b class="co">0</b></div></div><div class="rbar"><i></i><span></span></div><div class="rbest ${told ? 'new' : ''}">${told ? 'New best!' : best ? `Best ${best} m` : ''}</div><div class="say"></div>${first ? `<div class="tip run">${frame(1000, 60, { w: 4, seed: 8, j: 5 })}<span>${key('A')}${key('D')}<em>run</em></span><span>${key('W')}<em>jump, hold = higher</em></span><span>${key('J')}<em>${s[0]}</em></span></div>` : ''}`; this.words = this.o.querySelector('.say'); this.best = best; }
  set(k, v, f) { if (this.was[k] === v) return; this.was[k] = v; f(this.o); }
  update(r) { const d = dist(r); this.set('d', d, (o) => { o.querySelector('.far b').textContent = d; }); this.set('c', r.coins, (o) => { const g = o.querySelector('.gold'); g.lastChild.textContent = r.coins; g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop'); }); const end = r.gate ? r.gate.x : r.len + 12, left = this.left = Math.min(this.left, Math.max(r.over === 'gate' ? 0 : 1, Math.ceil(end - r.top))), u = Math.round(clamp(1 - left / (r.len + 12)) * 200) / 200; this.set('b', left, (o) => { o.querySelector('.rbar i').style.setProperty('--p', u); o.querySelector('.rbar span').textContent = left ? `Boss in ${left} m` : 'Boss!'; }); if (this.best && d > this.best && !this.was.new) { this.was.new = 1; this.o.querySelector('.rbest').textContent = 'New best!'; this.o.querySelector('.rbest').classList.add('new'); return 'best'; } }
  tipOff() { this.o.querySelector('.tip')?.classList.add('off'); }
}
