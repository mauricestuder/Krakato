// The three arenas, and at the end the seven rooms of the story (build/tower.py). All parts are 3D models that were drawn with the recipe of the fighters (build/ring.py, build/temple.py, build/swamp.py, build/crowd.py) and stand
// behind each other here, like the paper stage of a theatre. The crowd consists of single characters, each moves on its own. Same flat floor and same walls everywhere.
import * as THREE from 'three';
import { Pen, rnd } from './pen.js';
import { logo } from './logo.js';
import { world } from './ink.js';
import { RULE as R } from './data.js';

// shared by all layers. duo: the two-coloured picture at a knockout
export const DUO = { duo: world.duo, duoC: { value: new THREE.Color('#d9602f') } };
const FLAT = 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
export const mat = (map, o = {}) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, haze: { value: new THREE.Color(o.haze || '#000000') }, hz: { value: o.hz || 0 }, ...DUO }, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: FLAT, fragmentShader: 'uniform sampler2D map; uniform vec3 haze, duoC; uniform float duo, hz; varying vec2 v; void main(){ vec4 c = texture2D(map, v); if (c.a < .004) discard; gl_FragColor = vec4(mix(mix(c.rgb, haze * c.a, hz), duoC * c.a, duo), c.a); }' });
export const soft = (t) => { t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
export const tex = (P) => soft(new THREE.CanvasTexture(P.c));
// the pictures are loaded once
const IMG = {}, NEED = { ring: ['hall', 'crowd', 'front', 'post-l', 'post-r', 'floor', 'lamps'], temple: ['sky', 'back', 'tree', 'crowd', 'front', 'lion', 'floor'], swamp: ['sky', 'back', 'tree', 'crowd', 'front', 'post', 'floor'] };
for (const k of ['street', 'sewer', 'kitchen', 'casino', 'laser', 'vault', 'roof']) NEED[k] = ['wall', 'floor']; NEED.street.push('city'); NEED.roof.push('city'); NEED.casino.push('guests'); NEED.vault.push('bare');
const ALSO = { city: 'city', guests: 'ring-crowd' };
const pic = (n) => (IMG[n] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => { delete IMG[n]; no(new Error('Picture missing: ' + n)); }; i.src = new URL(`../img/${n}.webp`, import.meta.url); }));
export const fetchPlace = async (place) => { const o = {}; await Promise.all(NEED[place].map(async (n) => { o[n] = await pic(ALSO[n] || `${place}-${n}`); })); return o; };
// takes the pictures of a place off the graphics card. They go there again by themselves when it is drawn
export const empty = (S) => S.o.traverse((o) => { o.material?.uniforms?.map?.value?.dispose?.(); });
export class Stage {
  constructor(scene, name) { this.o = new THREE.Group(); scene.add(this.o); this.name = name; this.t = 0; this.move = []; this.cheer = 0; this.push = [0, 0]; }
  // a flat picture that stands in the world: w metres wide, its lower edge at y, centre at x
  layer(i, { x = 0, y = 0, z, w, order, flip, haze, hz }) { const t = i.isTexture ? i : soft(new THREE.Texture(i)), h = w * (t.image.height / t.image.width), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(t, { haze, hz })); m.position.set(x, y + h / 2, z); if (flip) m.scale.x = -1; m.renderOrder = order ?? z * 10 - 1000; this.o.add(m); return m; }
  floor(t, { x = 0, z0, z1, w, order = -300 }) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, z1 - z0), mat(t)); m.rotation.x = -Math.PI / 2; m.position.set(x, -.004, (z0 + z1) / 2); m.renderOrder = order; this.o.add(m); return m; }
  flat(c, { y, z0, z1, w, order }) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, z1 - z0), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(c) }, ...DUO }, depthWrite: false, vertexShader: FLAT, fragmentShader: 'uniform vec3 c, duoC; uniform float duo; void main(){ gl_FragColor = vec4(mix(c, duoC, duo), 1.); }' })); m.rotation.x = -Math.PI / 2; m.position.set(0, y, (z0 + z1) / 2); m.renderOrder = order; this.o.add(m); return m; }
  // rows of { z, y, x (half width), d (distance between two), hz (how much of the air lies over them), gap (free in the middle), not (free places) }, from the back to the front
  crowd(img, rows, haze, seed) {
    const name = this.name;     const T = soft(new THREE.Texture(img)), r = rnd(seed), at = [], how = []; let bag = [];
    for (const q of rows) { const n = Math.round(q.x * 2 / q.d); for (let i = 0; i <= n; i++) { const x = -q.x + i * q.d + (r() - .5) * q.d * .34; if (Math.abs(x) < (q.gap || 0) || q.not?.some((a) => Math.abs(x - a) < .62)) continue; if (!bag.length) bag = [...Array(20).keys()].filter((i) => ![14, 16, 18].includes(i) || name === 'temple' || r() < .55).sort(() => r() - .5); at.push(x, q.y + (r() - .5) * .13, q.z + r() * .05, (q.s || 1) * (.95 + r() * .12)); how.push(bag.pop(), r() < .5 ? -1 : 1, r(), q.hz); } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.72, -.08, 0, .72, -.08, 0, .72, 1.72, 0, -.72, 1.72, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('how', new THREE.InstancedBufferAttribute(new Float32Array(how), 4));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: T }, t: { value: 0 }, cheer: { value: 0 }, roll: { value: 0 }, wide: { value: 1e4 }, haze: { value: new THREE.Color(haze) }, ...DUO }, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 at, how; uniform float t, cheer, roll, wide; varying vec2 v; varying float hz;
        float h(float n){ return fract(sin(n * 78.233) * 43758.5453); }
        void main(){
          float id = at.x * 3.7 + at.y * 11.3 + how.z * 5., s = t * (.42 + how.z * .22) + how.z * 9., n = floor(s), up = step(h(n + id), .20 + cheer * 1.1), f = fract(s);          // now and then everybody throws up the arms, all of them when something happens
          vec2 p = position.xy * at.w; float j = up * (.05 + cheer * .16) * abs(sin(t * (5.4 + how.z * 1.6) + how.z * 20.)) + .012 * sin(t * (1.7 + how.z) + how.z * 30.); if (f < .10 || f > .92) p.y *= 1. - .05 * sin(clamp(f < .10 ? f / .10 : (1. - f) / .08, 0., 1.) * 3.1416);
          float a = (.012 + up * .035) * sin(t * (2.1 + how.z * 1.4) + how.z * 40.); p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p; float c = how.x * 2. + up; vec2 q = uv; if (how.y < 0. && how.x != 14. && how.x != 16. && how.x != 18.) q.x = 1. - q.x; q = q * vec2(.998, .996) + vec2(.001, .002);
          v = vec2((mod(c, 10.) + q.x) / 10., 1. - (floor(c / 10.) + 1. - q.y) / 4.); hz = how.w; gl_Position = projectionMatrix * modelViewMatrix * vec4(mod(at.x - roll + wide, wide * 2.) - wide + p.x, at.y + p.y + j, at.z, 1.); }`,
      fragmentShader: 'uniform sampler2D map; uniform vec3 haze, duoC; uniform float duo; varying vec2 v; varying float hz; void main(){ vec4 c = texture2D(map, v); if (c.a < .004) discard; gl_FragColor = vec4(mix(mix(c.rgb, haze * c.a, hz), duoC * c.a, duo), c.a); }' }));
    m.frustumCulled = false; this.o.add(m); this.people = at.length / 4; this.move.push((t) => { m.material.uniforms.t.value = t; m.material.uniforms.cheer.value = this.cheer; }); return m;
  }
  update(dt, f) { this.t += dt; this.cheer *= Math.exp(-dt * .8); for (const m of this.move) m(this.t, dt, f); }
  dispose() { this.o.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.uniforms?.map?.value?.dispose?.(); o.material.dispose(); } }); this.o.removeFromParent(); }
}

// ---- 1. the boxing ring ----
export async function ring(scene) {
  const I = await fetchPlace('ring'), S = new Stage(scene, 'ring'), air = '#2a3547';
  S.layer(I.hall, { y: -3.4, z: -15, w: 30.4, haze: air, hz: .12 });
  const pillars = [-13.2, -9.9, -3.3, 3.3, 9.9, 13.2]; S.crowd(I.crowd, [{ z: -14.8, y: 3.05, x: 14, d: .92, hz: .42, not: pillars }, { z: -9.4, y: 1.95, x: 10.6, d: .84, hz: .50 }, { z: -8.4, y: 1.5, x: 10, d: .82, hz: .42 }, { z: -7.4, y: 1.04, x: 9.4, d: .82, hz: .34 }, { z: -6.4, y: .60, x: 8.8, d: .82, hz: .26 }, { z: -5.5, y: .16, x: 8.4, d: .82, hz: .19 }, { z: -4.75, y: -.28, x: 8, d: .84, hz: .12 }], air, 5).renderOrder = -1060;
  S.layer(I.front, { y: -1.29, z: -4.4, w: 19.6, order: -1040 }); S.flat('#2b3444', { y: -1.25, z0: -6, z1: 6, w: 44, order: -1100 });
  { // the canvas with the painted logo
    const i = I.floor, P = new Pen(i.width, i.height, 7), W = i.width, H = i.height; P.x.drawImage(i, 0, 0); const X = P.x, h = H * .54; X.save(); X.translate(W / 2, h); X.scale(1, 1.75); X.translate(-W / 2, -h); X.globalAlpha = .86; logo(P, W / 2 - 720, h - 104, 1440, { look: 'floor', deep: 0, ink: '#5a3a34', lw: 4.6, paper: '#efe2c4', hole: '#efe2c4' }); X.restore(); S.floor(tex(P), { z0: -3.35, z1: 3.25, w: 11.2 });
  }
  for (const s of [-1, 1]) S.layer(I[s < 0 ? 'post-l' : 'post-r'], { x: s * 5.45, y: -.16, z: -3.05, w: 1.26, order: -150 });
  // the ropes: ribbons that give when somebody is pushed into them
  const C = ['#d04c2e', '#f0e2c0', '#4f7690'], K = ['#7e2f2a', '#b3a48c', '#2c4058'];
  for (const [i, y] of [.62, 1.08, 1.54].entries()) for (const side of [0, -1, 1]) {
    const n = 40, v = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), ix = []; for (let j = 0; j <= n; j++) { uv.set([j / n, 0, j / n, 1], j * 4); if (j < n) ix.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(C[i]) }, b: { value: new THREE.Color(K[i]) }, n: { value: side ? 22 : 38 }, ...DUO }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec3 a, b, duoC; uniform float duo, n; varying vec2 v;
      void main(){ float e = abs(v.y - .5) * 2., s = fract(v.x * n - v.y * .55), w = fwidth(v.x * n), i = floor(v.x * n - v.y * .55), o = .70 - .07 * sin(v.x * n * .9) - .05 * sin(v.x * n * 2.3); vec3 c = v.y < .40 ? b : a; if (v.y > .62 && v.y < .74 && s > .30 && s < .72) c = mix(a, vec3(1., .96, .82), .55);
        c = mix(vec3(.10, .086, .075), c, smoothstep(.055, .055 + w * 1.5, min(s, 1. - s) + (sin(i * 7.) + 1.) * .012)); c = mix(c, vec3(.10, .086, .075), smoothstep(o - .06, o + .06, e)); gl_FragColor = vec4(mix(c, duoC, duo), 1.); }` })); m.frustumCulled = false; m.renderOrder = -149 + (side ? 1 : 0); S.o.add(m);
    let bend = 0, vel = 0; S.move.push((t, dt) => {
      const to = side ? S.push[side < 0 ? 0 : 1] : 0; vel += ((to - bend) * 170 - vel * 9) * Math.min(dt, .03); bend += vel * Math.min(dt, .03); const w = .050;
      for (let j = 0; j <= n; j++) { const u = j / n, sag = Math.sin(u * Math.PI); let x, yy = y - sag * .03 + Math.sin(t * 1.6 + u * 5 + i) * .004, z; if (side) { const near = Math.exp(-(((u - .5) / .16) ** 2)); x = side * (5.28 + near * bend * (.6 + i * .25)); z = -3.05 + u * 6.1; } else { x = -5.28 + u * 10.56; z = -3.05; } v.set([x, yy - w, z, x, yy + w, z], j * 6); }
      g.attributes.position.needsUpdate = true; });
  }
  // lamps under the roof and their light
  S.layer(I.lamps, { y: 4.1, z: -2.9, w: 7.6, order: -140 }); { const B = new Pen(1024, 512, 13); for (let i = 0; i < 6; i++) { const x = 118 + i * 158; B.x.globalAlpha = .07; B.fill([[x - 26, 0], [x + 26, 0], [x + 120 + (i - 2.5) * 34, 512], [x - 120 + (i - 2.5) * 34, 512]], '#ffefc4'); } S.layer(tex(B), { y: .1, z: -3.3, w: 8.6, order: -151 }); }
  return S;
}

// ---- 2. the temple at dusk ----
export async function temple(scene) {
  const I = await fetchPlace('temple'), S = new Stage(scene, 'temple'), air = '#5d4468';
  S.layer(I.sky, { y: -2.2, z: -40, w: 48 }); S.layer(I.back, { y: -.4, z: -13, w: 24.8 });
  S.crowd(I.crowd, [{ z: -12.9, y: 1.52, x: 11.6, d: .95, hz: .30, gap: 4.9 }], air, 11).renderOrder = -1100;
  for (const s of [-1, 1]) S.layer(I.tree, { x: s * 5.9, y: -.1, z: -8.9, w: 5.3, flip: s > 0, order: -1080 });
  S.crowd(I.crowd, [{ z: -8.3, y: 1.62, x: 10, d: .84, hz: .42, gap: 3.3 }, { z: -7.4, y: 1.34, x: 9.4, d: .82, hz: .34, gap: 2.6 }, { z: -6.5, y: 1.04, x: 8.8, d: .82, hz: .26 }, { z: -5.6, y: .74, x: 8.4, d: .82, hz: .18 }, { z: -4.75, y: .42, x: 8, d: .84, hz: .10 }], air, 9).renderOrder = -1060;
  S.layer(I.front, { y: -.04, z: -4.4, w: 20, order: -1040 }); S.flat('#8d7f78', { y: -.03, z0: -8, z1: -4.6, w: 44, order: -1045 }); S.floor(soft(new THREE.Texture(I.floor)), { z0: -4.9, z1: 3.35, w: 26 });
  for (const s of [-1, 1]) S.layer(I.lion, { x: s * 5.75, y: -.08, z: -1.25, w: 1.7, flip: s > 0, order: -120 });
  { // falling petals, a few of them in front of the fighters
    const n = 90, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, -.7, 0, 1.1, 0, 0, 0, .7, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const R1 = rnd(5), a = new Float32Array(n * 4), z = new Float32Array(n); for (let i = 0; i < n; i++) { a.set([R1(), R1(), R1(), R1()], i * 4); z[i] = i < 9 ? 1.6 + R1() : -.8 - R1() * 8; } g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('z', new THREE.InstancedBufferAttribute(z, 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, ...DUO }, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 a; attribute float z; uniform float t; varying float k; varying vec2 q; void main(){ q = position.xy; float v = .32 + a.z * .3, y = 5.2 - mod(a.y * 5.4 + t * v, 5.4), x = mod(a.x * 20. + t * (.35 + a.w * .3), 20.) - 10. + sin(t * 1.3 + a.w * 20.) * .3, r = t * (1. + a.z * 2.) + a.w * 9.; vec2 p = position.xy * (.042 + a.w * .026) * vec2(1., .35 + .65 * abs(sin(r * 1.3))); p = mat2(cos(r), sin(r), -sin(r), cos(r)) * p; k = a.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(x + p.x, y + p.y, z, 1.); }', fragmentShader: 'uniform vec3 duoC; uniform float duo; varying float k; varying vec2 q; void main(){ vec3 c = k > .5 ? vec3(.98, .80, .77) : vec3(.93, .62, .68); if (abs(q.x) + abs(q.y) * 1.3 > .82) c = vec3(.30, .16, .20); gl_FragColor = vec4(mix(c, duoC, duo), 1.); }' })); m.frustumCulled = false; m.renderOrder = 40; S.o.add(m); S.move.push((t) => { m.material.uniforms.t.value = t; });
  }
  return S;
}
// ---- 3. the swamp at night ----
export async function swamp(scene) {
  const I = await fetchPlace('swamp'), S = new Stage(scene, 'swamp'), air = '#24505c';
  S.layer(I.sky, { y: -2.2, z: -40, w: 48 }); S.layer(I.back, { y: -.4, z: -13, w: 24.8 });
  for (const s of [-1, 1]) S.layer(I.tree, { x: s * 6.1, y: -.1, z: -8.9, w: 5.6, flip: s > 0, order: -1080 });
  S.crowd(I.crowd, [{ z: -8.3, y: 1.42, x: 10, d: .84, hz: .60, gap: 3.4 }, { z: -7.4, y: 1.20, x: 9.4, d: .82, hz: .52, gap: 2.2 }, { z: -6.5, y: .94, x: 8.8, d: .82, hz: .44 }, { z: -5.6, y: .66, x: 8.4, d: .82, hz: .35 }, { z: -4.75, y: .36, x: 8, d: .84, hz: .26 }], air, 17).renderOrder = -1060;
  S.flat('#1d4450', { y: -.10, z0: -13, z1: -4.6, w: 44, order: -1046 }); S.layer(I.front, { y: -.04, z: -4.4, w: 20, order: -1040 }); S.floor(soft(new THREE.Texture(I.floor)), { z0: -4.9, z1: 3.35, w: 26 });
  for (const s of [-1, 1]) S.layer(I.post, { x: s * 5.75, y: -.08, z: -1.25, w: 1.7, flip: s > 0, order: -120 });
  // points that move alone, all of them one mesh. a: four random numbers. where: the way of one point in the shader, look: how it is drawn
  const cloud = (n, seed, z, order, where, look) => {
    const g = new THREE.InstancedBufferGeometry(), R1 = rnd(seed), a = new Float32Array(n * 4), d = new Float32Array(n); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < n; i++) { a.set([R1(), R1(), R1(), R1()], i * 4); d[i] = z(i, R1); } g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('z', new THREE.InstancedBufferAttribute(d, 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, ...DUO }, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: `attribute vec4 a; attribute float z; uniform float t; varying float k; varying vec2 q; void main(){ q = position.xy; float x, y, r; ${where} gl_Position = projectionMatrix * modelViewMatrix * vec4(x + q.x * r, y + q.y * r, z, 1.); }`, fragmentShader: `uniform vec3 duoC; uniform float duo; varying float k; varying vec2 q; void main(){ float l = length(q); vec4 c; ${look} gl_FragColor = vec4(mix(c.rgb, duoC, duo), c.a); }` })); m.frustumCulled = false; m.renderOrder = order; S.o.add(m); S.move.push((t) => { m.material.uniforms.t.value = t; });
  };
  // fireflies: a drawn dot with a soft ring of light, they blink. A few of them fly in front of the fighters
  cloud(46, 5, (i, R1) => (i < 6 ? 1.5 + R1() * .6 : -1.2 - R1() * 7), 40, 'float s = t * (.16 + a.z * .16); x = (a.x - .5) * 17. + sin(s * 2.1 + a.w * 20.) * 1.1 + sin(s * 5.3 + a.y * 30.) * .28; y = .5 + a.y * 3.6 + sin(s * 3.1 + a.x * 25.) * .5; k = smoothstep(-.5, .35, sin(t * (.9 + a.z * 1.1) + a.w * 40.)); r = (.12 + a.w * .05) * (z > 0. ? .7 : 1.);',
    'if (l > 1.) discard; if (l < .17) c = vec4(1., 1., .82, k); else if (l < .29) c = vec4(.95, .95, .42, .25 + k * .75); else c = vec4(.90, .95, .45, k * (l < .60 ? .34 : .14)); if (c.a < .01) discard;');
  // bubbles of the swamp rise behind the fence and burst
  cloud(14, 9, (i, R1) => -4.5 - R1() * .1, -1035, 'float n = a.y + t * (.13 + a.z * .09), u = fract(n), j = fract(sin(floor(n) * 12.9 + a.x * 78.2) * 437.5); x = (j - .5) * 15. + sin(t * 2. + a.w * 9.) * .05; y = .05 + u * 1.15; k = smoothstep(.93, 1., u); r = (.05 + a.w * .055) * (smoothstep(0., .15, u) + k * .5);',
    'if (l > 1. || (k > .01 && l < .72 + k * .2)) discard; if (l > .76) c = vec4(.09, .15, .16, 1.); else if (length(q - vec2(-.3, .34)) < .2) c = vec4(.93, 1., .92, 1.); else c = vec4(.55, .82, .70, .55);');
  return S;
}
// ---- 4. the rooms of the tower. The wall is 20 m long and then begins again ----
export const AIR = { street: '#35335a', sewer: '#1d2a30', kitchen: '#4f7a88', casino: '#3a1626', laser: '#16283a', vault: '#3a4656', roof: '#2b2c58' }, WALL = -4.4;
const ROLL = 'varying vec2 v; uniform vec2 off, rep; void main(){ v = uv * rep + off; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', LONG = 64;
const rolling = (S, img, w, y, z, order, o) => { const t = soft(new THREE.Texture(img)), h = w * img.height / img.width, m = new THREE.Mesh(new THREE.PlaneGeometry(LONG, h), mat(t, o)); t.wrapS = THREE.RepeatWrapping; Object.assign(m.material.uniforms, { off: { value: new THREE.Vector2() }, rep: { value: new THREE.Vector2(LONG / w, 1) } }); m.material.vertexShader = ROLL; m.position.set(0, y + h / 2, z); m.renderOrder = order; m.frustumCulled = false; S.o.add(m); return m; };
// what stands behind the course and behind a fight. at(x): what is seen when the middle of the picture is x metres into the room
export class Room extends Stage {
  constructor(scene, name, I) {
    super(scene, name); this.I = I; if (I.city) this.city = rolling(this, I.city, 44, -7, -34, -1200, { haze: AIR[name], hz: .12 }); this.wall = rolling(this, I.wall, 20, -2.2, WALL, -1040);
    if (I.guests) { this.guests = this.crowd(I.guests, [{ z: WALL + .12, y: .46, x: 26, d: 1.45, hz: .10, s: .92 }], AIR[name], 21); this.guests.renderOrder = -1030; { const P = new Pen(512, 200, 5), X = P.x; X.save(); P.box(-20, 42, 552, 168, { c: '#8c2b44', s: '#5e1f36', sd: [-4, -26], w: 8 }); for (let i = 0; i < 4; i++) { P.box(16 + i * 128, 70, 96, 100, { c: '#b9405a', s: '#7a2743', sd: [-9, -8], w: 6 }); P.oval(64 + i * 128, 120, 15, 15, { c: '#efb63a', s: '#b9762a', sd: [-4, -4], w: 5 }); } P.box(-20, 14, 552, 32, { c: '#efb63a', s: '#b9762a', sd: [-3, -10], w: 8 }); P.line([[20, 23], [230, 22]], 5, '#ffe89a'); P.line([[290, 23], [480, 22]], 5, '#ffe89a'); X.restore(); this.rail = rolling(this, P.c, 2.4, -.02, WALL + .3, -1025); } this.guests.material.uniforms.wide.value = 26; }
  }
  // the belt is taken from its pillar, or lies there again
  take(gone) { const a = this.I.wall, b = this.I.bare, t = this.wall.material.uniforms.map.value; if (!b || !!this.gone === !!gone) return; this.gone = gone; let i = a; if (gone) { i = document.createElement('canvas'); i.width = a.width; i.height = a.height; const X = i.getContext('2d'), p = a.width / 20; X.drawImage(a, 0, 0); X.drawImage(b, Math.round(11.25 * p), Math.round(a.height - 6.2 * p)); } t.image = i; t.needsUpdate = true; }
  at(x) { this.wall.material.uniforms.off.value.x = ((x - LONG / 2) / 20) % 1; if (this.city) this.city.material.uniforms.off.value.x = (x * .1 / 44) % 1; if (this.guests) this.guests.material.uniforms.roll.value = x; if (this.rail) this.rail.material.uniforms.off.value.x = ((x - LONG / 2) / 2.4) % 1; if (this.ground) this.ground.material.uniforms.off.value.x = ((x - LONG / 2) / 10) % 1; }
}
const room = (name) => async (scene) => {
  const I = await fetchPlace(name), S = new Room(scene, name, I), t = soft(new THREE.Texture(I.floor)); t.wrapS = THREE.RepeatWrapping; S.flat(AIR[name], { y: -.05, z0: 0, z1: 9, w: 60, order: -330 });
  const m = S.ground = new THREE.Mesh(new THREE.PlaneGeometry(LONG, 8), mat(t)); Object.assign(m.material.uniforms, { off: { value: new THREE.Vector2() }, rep: { value: new THREE.Vector2(LONG / 10, 1) } }); m.material.vertexShader = ROLL; m.rotation.x = -Math.PI / 2; m.position.set(0, -.004, -.6); m.renderOrder = -300; m.frustumCulled = false; S.o.add(m); S.at(0); return S;
};
export const PLACES = { ring: ['Boxing Ring', 'Everybody came. Everybody yells.', ring], temple: ['Temple at Dusk', 'The whole village is watching.', temple], swamp: ['Swamp at Night', 'Mind the moss. It minds you.', swamp], ...Object.fromEntries(Object.keys(AIR).map((k) => [k, [k, '', room(k)]])) };
