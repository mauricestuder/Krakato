// What you see of a book fight: every page is drawn in another way, the paper tears where somebody flies through it, and whoever is hit loses colour.
import * as THREE from 'three';
import { BOOK, PAGES } from './book.js'; import { COL } from './art.js'; import { rnd } from './pen.js'; import { world } from './ink.js';
const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; }, calm = matchMedia('(prefers-reduced-motion: reduce)'), ease = (t) => 1 - (1 - t) ** 3, lim = (x) => Math.max(0, Math.min(1, x));
// The arena is drawn into a picture first, and this turns it into pencil, crayon, newspaper or blueprint. The fighters stay in full colour in front of it, so they are always easy to see
const LOOK = `
  varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float page, k, x;
  float h2(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
  float at(vec2 o, float b){ return lum(texture2D(t, v + o * px, b).rgb); }
  float edge(float w, float b){ float a = at(vec2(-w, -w), b), c = at(vec2(w, -w), b), d = at(vec2(-w, w), b), e = at(vec2(w, w), b), l = at(vec2(-w, 0), b), r = at(vec2(w, 0), b), u = at(vec2(0, w), b), q = at(vec2(0, -w), b); return length(vec2(c + 2. * r + e - a - 2. * l - d, d + 2. * u + e - a - 2. * q - c)); }
  float line(float s, float w){ float a = abs(fract(s) - .5) * 2.; return 1. - smoothstep(w, w + .35, a); }
  void main(){
    vec2 p = gl_FragCoord.xy / k; p.x += x; vec3 c;        // p: 720 steps from the bottom to the top, and it moves along with the camera
    if (page < .5) {        // pencil
      float l = at(vec2(0), 2.) + (n2(p * .05) - .5) * .12, e = smoothstep(.35, 1.5, edge(1.3 * k, .6)), g = .7 + .6 * n2(p * .9), w = n2(p * .02) * 5.;
      float d = line((p.x + p.y) / 7. + w * .12, .25) * (1. - smoothstep(.34, .66, l)) * .30 + line((p.x * .8 - p.y) / 6. + w * .1, .2) * (1. - smoothstep(.18, .42, l)) * .24 + e * .34; c = mix(vec3(.965, .945, .905), vec3(.27, .27, .30), lim_(d * g));
    } else if (page < 1.5) {        // crayon
      vec2 j = vec2(n2(p * .06) - .5, n2(p * .06 + 40.) - .5) * 9. * k * px; vec3 a = texture2D(t, v + j, 2.6).rgb; float l = lum(a), s = n2(vec2(p.x * .9 + p.y * .9, p.x * .10 - p.y * .10)), q = n2(p * .8);
      a = clamp(mix(vec3(l), a, 1.7) * .74 + .34, 0., 1.); c = mix(vec3(.985, .965, .92), a, .34 + .62 * smoothstep(.22, .5, s * .65 + q * .35 + (.5 - l) * .25)); c = mix(c, a * .5, smoothstep(.45, 1.5, edge(2.4 * k, 1.6)) * (.25 + .55 * q));
    } else if (page < 3.5) {        // newspaper
      vec2 r = mat2(.7071, -.7071, .7071, .7071) * p / 6.2; float l = at(vec2(0), 2.2), d = length(fract(r) - .5); float w = max(fwidth(r.x), .02); float o = sqrt(lim_(.80 - l * .95)) * .56;
      c = mix(vec3(.935, .905, .83), vec3(.34, .325, .31), (1. - smoothstep(o - w, o + w, d)) * .72); c *= 1. - .34 * smoothstep(.6, 1.8, edge(1.4 * k, .9)); c *= .97 + .05 * n2(p * .3);
    } else {        // blueprint
      float l = at(vec2(0), 2.4), e = smoothstep(.28, 1.3, edge(1.2 * k, .5)), g = max(line(p.x / 36. + .5, .0), line(p.y / 36. + .5, .0)) * 0.; vec2 q = abs(fract(p / 36.) - .5) * 2.; g = smoothstep(.93, .98, max(q.x, q.y)); vec2 b = abs(fract(p / 180.) - .5) * 2.; g = max(g * .5, smoothstep(.982, .992, max(b.x, b.y)));
      c = mix(vec3(.105, .25, .50), vec3(.17, .36, .64), smoothstep(.2, .8, l)); c = mix(c, vec3(.62, .78, .95), g * .30); c = mix(c, vec3(.86, .93, 1.), e * .62 * (.75 + .5 * n2(p * .5)));
    }
    gl_FragColor = vec4(c, 1.);
  }`.replace(/lim_/g, 'sat').replace('float h2', 'float sat(float q){ return clamp(q, 0., 1.); }\n  float h2');
class Look {
  constructor() {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); const u = this.u = { t: { value: this.rt.texture }, px: { value: new THREE.Vector2() }, page: { value: 2 }, k: { value: 1 }, x: { value: 0 } };
    this.scene = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: LOOK })); m.frustumCulled = false; this.scene.add(m); this.cam = new THREE.Camera(); this.v2 = new THREE.Vector2();
  }
  draw(view, stage) {
    const r = view.r, s = view.scene, b = r.getDrawingBufferSize(this.v2); if (this.rt.width !== b.x || this.rt.height !== b.y) this.rt.setSize(b.x, b.y); this.u.px.value.set(1 / b.x, 1 / b.y); const k = this.u.k.value = b.y / 720; this.u.x.value = view.x / view.h * 720;
    const on = s.children.filter((o) => o.visible && o !== stage); for (const o of on) o.visible = false; r.setRenderTarget(this.rt); r.clear(); r.render(s, view.cam); r.setRenderTarget(null); r.render(this.scene, this.cam);
    for (const o of on) o.visible = true; stage.visible = false; r.autoClear = false; r.clearDepth(); r.render(s, view.cam); r.autoClear = true; stage.visible = true; return k;
  }
}
let look = null;
export class BookView {
  // view, stage: the group of the arena, F: both figures
  constructor(f, o) {
    Object.assign(this, o); this.f = f; this.book = f.book; this.page = f.book.page; this.warm = false; this.wear = [1, 1]; this.t = 0; this.hole = null; look ||= new Look(); const h = this.hud.o; h.classList.add('book');
    this.strip = $(`<div class="pages" role="status">${PAGES.map((n, i) => `<i class="p${i}"></i>`).join('')}</div>`); this.cry = $('<div class="cry co" role="status"></div>'); h.append(this.strip, this.cry); this.strip.style.setProperty('--a', COL[f.p[0].who]); this.strip.style.setProperty('--b', COL[f.p[1].who]);
    this.c = document.createElement('canvas'); this.c.className = 'tear'; h.before(this.c); this.view.page = this; this.mark();
    for (const q of this.F) q.fig.m.u.sweep.value.y = 2.3;
  }
  mark() { [...this.strip.children].forEach((e, i) => e.classList.toggle('on', i === this.page)); this.strip.setAttribute('aria-label', `${PAGES[this.page]}, page ${this.page + 1} of ${BOOK.pages}`); }
  render(view) { if (!this.warm) { this.warm = true; look.u.page.value = 0; look.draw(view, this.stage); }        // once at the beginning, so that nothing jerks at the first hole
    if (this.page === 2 || world.duo.value) return view.r.render(view.scene, view.cam); look.u.page.value = this.page; look.draw(view, this.stage); }
  // colour that is gone: the rest stays in the lower part, and with the last of it the whole figure is only a sketch
  draw(dt) {
    if (!this.f.book) return;
    const f = this.f; this.t += dt; if (f.phase !== 'over') this.F.forEach((q, i) => {
      const p = f.p[i], torn = this.f.book.torn(i), want = torn ? 0 : .22 + .78 * p.hp / p.max; this.wear[i] += (want - this.wear[i]) * Math.min(1, dt * 9); const u = q.fig.m.u; u.paint.value = this.wear[i] > .995 ? 1 : this.wear[i]; u.sweep.value.x = q.o.position.x * .8 - .6; if (torn && f.phase === 'fight') q.flash = Math.max(q.flash || 0, .10 + .10 * Math.sin(this.t * 11));
      const r = f.book.rip, c = f.book.c; q.o.position.z = r && r.v === i && f.phase === 'rip' && c < BOOK.fly ? -3.2 * (c / BOOK.fly) ** 1.5 : 0;
    });
    const s = f.phase !== 'fight' ? '' : this.me === null ? (f.book.torn(0) || f.book.torn(1) ? 'One heavy hit!' : '') : f.book.torn(1 - this.me) ? 'Now a heavy hit!' : f.book.torn(this.me) ? 'Careful!' : ''; if (s !== this.said) { this.said = s; this.cry.textContent = s; this.cry.classList.toggle('on', !!s); this.cry.classList.toggle('me', s === 'Careful!'); } this.tear(dt);
  }
  // where a fighter is on the screen, in pixels
  spot(q, up = 1) { const v = new THREE.Vector3(q.o.position.x, q.o.position.y + up, q.o.position.z).project(this.view.cam); return [(v.x / 2 + .5) * this.c.width, (.5 - v.y / 2) * this.c.height]; }
  size() { const g = this.view.r.domElement, w = Math.min(1600, g.width); this.c.width = w; this.c.height = Math.round(w * g.height / g.width); }
  // cracks in the paper, as long as they fly towards it
  crack(i) { this.size(); this.hole = { i, t: 0, R: this.shape() }; }
  shape() { const r = rnd(1 + Math.floor(Math.random() * 1e6)), n = 30; return Array.from({ length: n }, (_, i) => [i / n * Math.PI * 2 + (r() - .5) * .12, (i % 2 ? 1 : .74) * (.84 + r() * .32), r()]); }
  // the next page: what was there is kept as a picture, and the hole in it grows until nothing is left of it
  turn(n) { const h = this.hole || (this.crack(this.f.book.rip.v), this.hole); [h.x, h.y] = this.spot(this.F[h.i]); this.view.draw(); const o = document.createElement('canvas'); o.width = this.c.width; o.height = this.c.height; o.getContext('2d').drawImage(this.view.r.domElement, 0, 0, o.width, o.height); h.old = o; h.t = 0; this.page = n; this.mark(); }
  tear(dt) {
    const h = this.hole; if (!h) return; h.t += dt; const c = this.c, x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H); x.lineJoin = 'miter';
    if (!h.old) { const [X, Y] = this.spot(this.F[h.i]), l = H * .46 * ease(lim(h.t / .5)); x.strokeStyle = '#1a1613'; for (const [a, r, k] of h.R) { if (k < .45) continue; x.lineWidth = H * .006 * k; x.beginPath(); const s = H * .13; x.moveTo(X + Math.cos(a) * s, Y + Math.sin(a) * s); const m = s + l * r * .5, b = a + (k - .7) * .3; x.lineTo(X + Math.cos(b) * m, Y + Math.sin(b) * m); x.lineTo(X + Math.cos(a) * (s + l * r), Y + Math.sin(a) * (s + l * r)); x.stroke(); } if (h.t > 3) this.stop(); return; }
    const k = lim(h.t / (calm.matches ? .3 : .62)); if (k >= 1) return this.stop(); if (calm.matches) { x.globalAlpha = 1 - k; x.drawImage(h.old, 0, 0); x.globalAlpha = 1; return; }
    const R = H * .16 + Math.hypot(W, H) * 1.15 * k ** 1.9, path = (m) => { h.R.forEach(([a, r], i) => { const d = R * r + m; x[i ? 'lineTo' : 'moveTo'](h.x + Math.cos(a) * d, h.y + Math.sin(a) * d); }); x.closePath(); };
    x.save(); x.beginPath(); x.rect(0, 0, W, H); path(0); x.clip('evenodd'); x.drawImage(h.old, 0, 0); x.restore();
    // the torn edge is white paper, and some pieces of it are folded back
    x.beginPath(); path(0); x.lineWidth = H * .035; x.strokeStyle = '#1a1613'; x.stroke(); x.lineWidth = H * .024; x.strokeStyle = '#fbf6ea'; x.stroke();
    h.R.forEach(([a, r, q], i) => { if (i % 2 || q < .25) return; const d = R * r, w = .13, f = H * (.10 + .12 * q); x.beginPath(); x.moveTo(h.x + Math.cos(a - w) * d * 1.06, h.y + Math.sin(a - w) * d * 1.06); x.lineTo(h.x + Math.cos(a + .05) * (d + f), h.y + Math.sin(a + .05) * (d + f)); x.lineTo(h.x + Math.cos(a + w) * d * 1.06, h.y + Math.sin(a + w) * d * 1.06); x.closePath(); x.fillStyle = '#efe6d2'; x.fill(); x.lineWidth = H * .005; x.strokeStyle = '#1a1613'; x.stroke(); });
  }
  stop() { this.hole = null; this.c.getContext('2d').clearRect(0, 0, this.c.width, this.c.height); }
  // the last film plays on the page where it ended, with both in full colour
  full() { this.F.forEach((q) => { const u = q.fig.m.u; u.paint.value = 1; u.sweep.value.set(-1, 2.4); q.o.position.z = 0; }); this.cry.classList.remove('on'); this.stop(); }
  end() { this.full(); this.view.page = null; this.c.remove(); this.strip.remove(); this.cry.remove(); this.hud.o.classList.remove('book'); }
}
