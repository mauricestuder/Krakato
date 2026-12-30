// The marionette Twizzy: carved wood, every part hangs on one bone, so nothing bends (build/twizzy.mjs carves him, figure.js reads the file).
// Thin strings go up from his head, hands and knees and end in the air, as if somebody held them. Scarf and coat tails swing by themselves.
import * as THREE from 'three';
import { Rig } from './rig.js';
import { AT } from './pose.js';
import { figureMats, hex, Streaks, INK } from './ink.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const SIZE = 1.0;
const TONES = (lit, shade, high, at = .56, top = .96) => `two(${hex(shade)}, ${hex(lit)}, ${hex(high)}, t, n1, ${at.toFixed(2)}, ${top.toFixed(2)})`;
// how one part is painted: 0 wood, 1 face, 2 coat, 3 mustard cloth, 4 the eye that glows, 5 ink, 6 trousers, 7 shoes and hat, 8 red patch, 9 lapel, 10 horn buttons, 11 joints
const FRAG = `
  uniform float glow;
  vec3 two(vec3 d, vec3 l, vec3 h, float t, float n, float a, float b){ vec3 c = mix(d, l, band(t + (n - .5) * .07, a)); return mix(c, h, band(t + (n - .5) * .10, b)); }
  void main(){
    vec3 n = normalize(vN), r = vR, c; float part = floor(vA.w + .5), t = (dot(n, normalize(light + vec3(-.05, .10, .0))) * .5 + .5) * mix(.45, 1., vA.y), n1 = ns(r * 11.), n2 = ns(r * 34. + 5.), g = dye > .5 ? 1. : 0.;
    if (part < .5) { c = ${TONES('#b67f4c', '#6b4433', '#d9aa6c')};
      float k = abs(fract(ns(vec3(r.x * 30., r.y * 3.2, r.z * 30.) + 7.) * 3.) - .5), w = max(fwidth(k), 1e-4); c = mix(mix(c, ${hex('#4a2c24')}, .72), c, smoothstep(.0, .05 + w, k)); }
    else if (part < 1.5) {
      c = ${TONES('#ece2cd', '#a3969b', '#fdf8ea', .50, 1.2)};
      vec2 q = vec2(abs(r.x) - .082, r.y - 1.588); float ch = length(q * vec2(1., 1.12)) + (n2 - .5) * .010; if (r.z > .02) c = mix(mix(c, t > .5 ? ${hex('#c9525a')} : ${hex('#85404f')}, .92), c, band(ch, .027));
      float peel = ns(r * vec3(16., 13., 16.) + 3.), e = band(peel + (n2 - .5) * .12, .80); c = mix(c, t > .5 ? ${hex('#b67f4c')} : ${hex('#6b4433')}, e); c = mix(c, ${hex(INK)}, (band(peel + (n2 - .5) * .12, .785) - e) * .9);
      vec2 s = vec2(r.x + .049, r.y - 1.630); float eye = length(s * vec2(1., .94)); if (r.z > .05) c = mix(${hex('#241d2c')}, c, band(eye + (n2 - .5) * .006, .040));
      if (vA.x > .045) { c = ${hex('#3a1d24')}; t = .3; }
    }
    else if (part < 2.5) { c = ${TONES('#33457f', '#1c2348', '#5470b0', .55, .93)}; if (g > .5) c = ${TONES('#3f63a8', '#24396e', '#6f97d6', .55, .93)};
      c = mix(c, c * .82, band(ns(vec3(r.x * 40., r.y * 60., r.z * 40.)), .74) * .6);
      if (vA.x < .004) { c = ${TONES('#b67f4c', '#6b4433', '#d9aa6c')}; float k = abs(fract(r.x * 26. + ns(vec3(r.x * 20., r.y * 5., 1.)) * .8) - .5); c = mix(${hex('#4a2c24')}, c, smoothstep(.02, .07, k)); c = mix(${hex(INK)}, c, band(-vA.x, -.0005)); } }
    else if (part < 3.5) { c = ${TONES('#d99f2f', '#8a5626', '#f6cf62', .55, .95)}; if (g > .5) c = ${TONES('#c9d2e4', '#7a86a6', '#f4f7ff', .55, .95)}; }
    else if (part < 4.5) { float a = vA.x; c = mix(${hex('#f4ffff')}, ${hex('#8fe3f2')}, band(a, .42)); c = mix(c, ${hex('#3fa3c4')}, band(a, .86)); c = mix(${hex('#2b4a5a')}, c, glow); c = mix(c, vec3(1., .98, .93), flash); if (duo < .5) { gl_FragColor = vec4(dye < -.5 ? other(c, -dye) : c, 1.); return; } t = .9; }
    else if (part < 5.5) { c = ${hex(INK)}; t = 0.; }
    else if (part < 6.5) { float s = abs(fract(vA.x * 3.2) - .5); c = ${TONES('#6d6a78', '#3a3748', '#928fa0', .55, .98)}; c = mix(c * .66, c, band(s, .16)); }
    else if (part < 7.5) c = ${TONES('#3d3850', '#1d1a2a', '#77708f', .60, .90)};
    else if (part < 8.5) c = ${TONES('#a8443c', '#5f2630', '#d06c56')};
    else if (part < 9.5) { c = ${TONES('#5570ab', '#2c3a6c', '#7f9cd4', .55, .95)}; }
    else if (part < 10.5) c = ${TONES('#e0b64c', '#8a5626', '#fbe08a', .45, .95)};
    else { c = ${TONES('#94603a', '#543327', '#c08a52', .55, .92)}; float k = abs(fract(r.y * 30. + n1 * 1.2) - .5); c = mix(mix(c, ${hex('#4a2c24')}, .6), c, smoothstep(.02, .10, k)); }
    if (part > 4.5 && part < 5.5) gl_FragColor = vec4(mix(c, air, airK * .5), 1.); else { float d = dye; gl_FragColor = vec4(paint2(c, t), 1.); }
  }`;
// a guard has his own colours here, so the general ones for guards are left out
const PAINT = `
  vec3 paint2(vec3 c, float tone){
    if (dye < -.5) c = other(c, -dye);
    if (duo > .5) return tone > .52 ? vec3(1., .965, .875) : vec3(.10, .086, .075);
    c = mix(c * tint, air, airK);
    if (paint < .999) { vec3 pc = vec3(.961, .933, .890) * mix(.90, 1.02, band(tone, .42)); float e = (vW.x * .8 + vW.y * .6 - sweep.x) / sweep.y + (ns(vW * vec3(9., 34., 9.)) - .5) * .22; c = mix(pc, c, band(paint * 1.4 - .2, e)); }
    return mix(c, vec3(1., .98, .93), flash);
  }`;
export const THREAD = `void main(){ float t = dot(normalize(vN), light) * .5 + .5; gl_FragColor = vec4(finish(${hex('#efe4c8')}, t), 1.); }`;

// a thin thread along a list of points
export class Thread {
  constructor(parent, u, N = 16, r = .0042, frag = THREAD, line = .0052) {
    this.N = N; this.r = r; const M = this.M = 5, n = (N + 1) * M, g = this.g = new THREE.BufferGeometry(), ix = []; this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.c = Array.from({ length: N + 1 }, () => V());
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = i * M + j, s = i * M + (j + 1) % M; ix.push(q, s, q + M, s, s + M, q + M); } this.a = new Float32Array(n * 4).fill(1);
    for (const [k, x, w] of [['position', this.pos, 3], ['rest', this.pos, 3], ['normal', this.nor, 3], ['a', this.a, 4]]) g.setAttribute(k, new THREE.BufferAttribute(x, w)); g.setIndex(ix);
    const m = this.m = figureMats({ line: { value: line } }, 0, frag); if (u) for (const k of ['paint', 'flash', 'sweep', 'dye']) m.u[k] = m.fill.uniforms[k] = m.hull.uniforms[k] = u[k]; this.o = [m.fill, m.hull].map((q) => { const o = new THREE.Mesh(g, q); o.frustumCulled = false; parent.add(o); return o; });
  }
  show(on) { for (const o of this.o) o.visible = on; }
  // fade: how much of the end gets thinner and thinner
  draw(fade = .25, k = 1) {
    const { N, M, c, pos, nor } = this; for (let i = 0; i <= N; i++) { dz.copy(c[Math.min(N, i + 1)]).sub(c[Math.max(0, i - 1)]); if (dz.lengthSq() < 1e-10) dz.set(0, 1, 0); dz.normalize(); dx.set(0, 0, 1).addScaledVector(dz, -dz.z); if (dx.lengthSq() < 1e-4) dx.set(1, 0, 0); dx.normalize(); dy.crossVectors(dz, dx); const u = i / N, w = this.r * k * (fade ? clamp((1 - u) / fade, .02, 1) : 1);
      for (let j = 0; j < M; j++) { const A = j / M * Math.PI * 2, o = (i * M + j) * 3, x = Math.cos(A), y = Math.sin(A); for (let q = 0; q < 3; q++) { const e = dx.getComponent(q) * x + dy.getComponent(q) * y; nor[o + q] = e; pos[o + q] = c[i].getComponent(q) + e * w; } this.a[(i * M + j) * 4 + 2] = fade ? clamp((1 - u) / fade, 0, 1) : 1; } }
    for (const n of ['position', 'rest', 'normal', 'a']) this.g.attributes[n].needsUpdate = true;
  }
}
// where the strings are tied: bone, place on it at rest, how far above him they end
const TIES = [['hat', [.02, 1.93, -.02], .26], ['handL', [.36, .74, .02], .44], ['handR', [-.36, .74, .02], .44], ['shinL', [.115, .55, .03], .32], ['shinR', [-.115, .55, .03], .32]], FINS = ['a', 'b', 'c', 'd'], CLOTH = [['u', .095, -1], ['v', .080, -1], ['w', .115, -1.2], ['x', .115, -1.2]];
export class Puppet {
  constructor({ head, g }) {
    const r = this.rig = new Rig(head, false, [1.45, 1.45], [1.16, 1.12, 1.12], { r: .075, fore: .05, head: .125, body: .13, leg: .075, hand: .17 }), n = r.names.length; this.B = r.matrices([]); this.o = new THREE.Group(); this.t = 0;
    const m = this.m = figureMats({ B: { value: this.B }, lo: { value: V(...head.lo) }, hi: { value: V(...head.hi) }, glow: { value: 1 }, line: { value: .0125 } }, n, PAINT + FRAG); for (const mat of [m.fill, m.hull]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; this.o.add(o); }
    this.sh = new Streaks(this.o, 2); this.o.scale.setScalar(SIZE); this.wind = 1; this.ties = TIES.map(([b, p, up]) => ({ b, p: V(...p), up, a: V(), top: V(), th: new Thread(this.o, m.u) }));
    this.cloth = CLOTH.map(([c, l, s]) => Array.from({ length: 4 }, (_, i) => ({ n: c + i, l, s, p: V(), o: V() })));
  }
  apply(P, dt = 0) {
    const r = this.rig; this.t += dt; r.apply(P); r.follow('hat'); const f = AT.face; this.m.u.glow.value = 1 - .8 * clamp(P[f] - .3);
    // the loose hat, one step behind the head
    { const w = r.w.head, l = this.hatQ ||= w.clone(); if (this.hung) l.slerp(w, 1 - Math.exp(-dt * 16)); else l.copy(w); q0.copy(w).invert().multiply(l); q0.w = Math.abs(q0.w) + 1.4; q0.normalize(); r.w.hat.copy(w).multiply(q0); }
    if (this.bare) r.s.hat = .001;      // a guard wears a cap instead
    for (const [i, S, s] of [[0, 'L', 1], [1, 'R', -1]]) {
      const L = r.L[S], k = P[AT.fist + i], q = k * Math.PI / 180, h = r.w['hand' + S], bend = (n, a, w = L.across) => { r.w[n + S].copy(h).multiply(q1.setFromAxisAngle(w, a)); r.joint(n + S); }, rest = Math.sin(this.t * 2.1 + i * 2) * .05 * (1 - k);
      v1.copy(L.palm).applyQuaternion(h).multiplyScalar(-.030 * k * r.s['hand' + S]); FINS.forEach((n, j) => { const e = 1 - k, sp = (j - 1.5) * -.13 * e * s; r.w[n + '1' + S].copy(h).multiply(q1.setFromAxisAngle(L.palm, sp)).multiply(q0.setFromAxisAngle(L.across, 92 * q + (.10 + j * .05) * e + rest)); r.joint(n + '1' + S); r.p[n + '1' + S].add(v1); r.w[n + '2' + S].copy(h).multiply(q1.setFromAxisAngle(L.palm, sp)).multiply(q0.setFromAxisAngle(L.across, 178 * q + (.38 + j * .07) * e + rest * 2)); r.joint(n + '2' + S); });
      bend('t1', 60 * q * s, L.hd); bend('t2', 100 * q * s, L.hd);
    }
    this.swing(dt); this.strings(P, dt); r.matrices(this.B); this.sh.set([[r.p.footL, .85], [r.p.footR, .85]], this.o.position.y); this.hung = true;
  }
  // the strings: tight they pull straight up, slack they hang in waves. goo: [slack, how much higher the ends are]
  strings(P, dt) {
    const r = this.rig, t = this.t, slack = clamp(P[AT.goo]), up = P[AT.goo + 1], first = !this.hung; this.ties.forEach((s, i) => {
      r.place(s.a, s.b, s.p); v1.set(s.a.x * .62 + Math.sin(t * 1.3 + i * 1.7) * .03, Math.max(s.a.y + s.up * .5, 1.93 + s.up + up - slack * .25), s.a.z * .55 + Math.sin(t * 1.1 + i) * .03); if (first) s.top.copy(v1); else s.top.lerp(v1, 1 - Math.exp(-dt * 9));
      const c = s.th.c, N = s.th.N, wave = .012 + slack * .16; for (let k = 0; k <= N; k++) { const u = k / N, b = Math.sin(u * Math.PI); c[k].copy(s.a).lerp(s.top, u); c[k].x += Math.sin(u * (3 + slack * 6) + t * 2.3 + i * 2) * b * wave; c[k].z += Math.sin(u * (4 + slack * 5) + t * 1.9 + i) * b * wave; } s.th.draw(.30);
    });
  }
  // small weights on a line, in the world: every movement pulls at them (like the belt in figure.js)
  swing(dt) {
    const r = this.rig; this.o.updateMatrixWorld(); const M = this.o.matrixWorld, I = inv.copy(M).invert(), first = !this.hung, steps = first ? 60 : Math.min(4, Math.max(1, Math.round(dt * 120))), h = first ? 1 / 60 : dt / steps, size = M.getMaxScaleOnAxis(), low = .03 + Math.min(0, this.o.position.y), flip = Math.sign(M.determinant());
    const mx = M.elements[12], my = M.elements[13]; if (!first) { const sx = mx - this.mx, sy = my - this.my, kx = Math.abs(sx) > .5 ? 1 : this.ride || 0, ky = Math.abs(sy) > .5 ? 1 : this.ride || 0; if (kx || ky) for (const c of this.cloth) for (const j of c) { j.p.x += sx * kx; j.o.x += sx * kx; j.p.y += sy * ky; j.o.y += sy * ky; } } this.mx = mx; this.my = my;
    const legs = ['L', 'R'].map((S) => [r.p['leg' + S].clone().applyMatrix4(M), r.p['shin' + S].clone().applyMatrix4(M), r.p['foot' + S].clone().applyMatrix4(M)]);
    for (const c of this.cloth) {
      const bone = r.par[c[0].n], top = r.place(v1, bone, r.at[c[0].n]).applyMatrix4(M); out.set(0, 0, 1).applyQuaternion(r.w[bone]).transformDirection(M).multiplyScalar(c[0].s); const l = c[0].l * size;
      if (first) c.forEach((j, i) => { j.p.copy(top); j.p.y -= i * l; j.p.addScaledVector(out, i * .02); j.o.copy(j.p); });
      for (let s = 0; s < steps && h > 0; s++) {
        c.forEach((j, i) => { if (!i) { j.p.copy(top); j.o.copy(top); return; } v2.copy(j.p).sub(j.o).multiplyScalar(1 - 2.6 * h); if (v2.length() > .12) v2.setLength(.12); j.o.copy(j.p); j.p.add(v2); const w = this.t * 1.9 + i * .6 + j.l * 40; j.p.y -= 7.5 * h * h; j.p.addScaledVector(out, (1.5 + Math.sin(w) * .8) * h * h * this.wind); });
        for (let k = 0; k < 4; k++) c.forEach((j, i) => { if (!i) return; const q = c[i - 1]; v2.copy(j.p).sub(q.p); const d = v2.length() || 1e-6, e = (d - l) / d; if (i === 1) j.p.addScaledVector(v2, -e); else { j.p.addScaledVector(v2, -e * .5); q.p.addScaledVector(v2, e * .5); }
          // not through his back, not through the legs, not through the floor
          v2.copy(j.p).sub(top); const back = v2.dot(out) / Math.abs(c[0].s) ; if (back < .01 && j.p.y > top.y - .45) j.p.addScaledVector(out, (.01 - back) / Math.abs(c[0].s));
          for (const L of legs) for (let b = 0; b < 2; b++) { v3.copy(L[b + 1]).sub(L[b]); const u = clamp(v2.copy(j.p).sub(L[b]).dot(v3) / v3.lengthSq()); v2.copy(j.p).sub(L[b]).addScaledVector(v3, -u); const d2 = v2.length(), R = .105 * size; if (d2 < R && d2 > 1e-5) j.p.addScaledVector(v2, (R - d2) / d2); } if (j.p.y < low) { j.p.y = low; j.o.x += (j.p.x - j.o.x) * .5; } });
      }
      c.forEach((j) => { r.p[j.n].copy(j.p).applyMatrix4(I); r.s[j.n] = 1; }); dw.set(0, 0, 1).applyQuaternion(r.w[bone]);
      c.forEach((j, i) => { const a = r.p[j.n], b = c[i + 1] ? r.p[c[i + 1].n] : null; if (!b) { r.w[j.n].copy(r.w[c[i - 1].n]); return; } dy.copy(a).sub(b).normalize(); dz.copy(dw).addScaledVector(dy, -dw.dot(dy)); if (dz.lengthSq() < .01) dz.set(1, 0, 0).addScaledVector(dy, -dy.x); dz.normalize(); dx.crossVectors(dy, dz); r.w[j.n].setFromRotationMatrix(bas.makeBasis(dx, dy, dz)); });
    }
  }
}
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), inv = new THREE.Matrix4(), bas = new THREE.Matrix4(), v1 = V(), v2 = V(), v3 = V(), out = V(), dx = V(), dy = V(), dz = V(), dw = V();
