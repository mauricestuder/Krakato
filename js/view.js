// Renderer and camera. The picture is flat like in a drawing: far away camera, long lens.
import * as THREE from 'three';
import { RULE as R } from './data.js';
const lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export const FOV = 20, TH = Math.tan(FOV / 2 * Math.PI / 180);
const WHOLE = 2 * (R.wall + 1.55);
export class View {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setClearColor('#f5eee3', 0);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, .5, 200); this.q = 1; this.ms = 16; this.slow = 0; this.size(); addEventListener('resize', () => this.size());
    this.shake = 0; this.kick = 0; this.t = 0; this.x = 0; this.h = 4; this.y = 1.4; this.side = 0; this.wide = 1; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  // the picture is as big as the canvas on the page: the window, or a frame on a phone
  size() { const c = this.r.domElement, w = this.w = c.clientWidth || innerWidth, h = this.vh = c.clientHeight || innerHeight; this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1) * this.q); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  // slow computer? Then fewer dots. Asks for two bad seconds before it does something
  // a slow picture gets fewer dots. If that does not help, it is the screen that is slow, or the computer is busy elsewhere: then all of them come back
  watch(dt) { if (this.given) return; this.ms = lerp(this.ms, Math.min(100, dt * 1000), .04); if (this.ms > 24) this.slow += dt; else this.slow = Math.max(0, this.slow - dt * .5); if (this.slow > 2 && this.q <= .5 && this.was && this.ms > this.was * .88) { this.q = this.q0; this.given = true; this.size(); return; } if (this.slow > 2 && this.q > .5) { if (!this.was) { this.was = this.ms; this.q0 = this.q; } this.q = Math.max(.5, this.q - .17); this.slow = 0; this.ms = 16; this.size(); } }
  hit(k, dir = 0) { if (this.calm) k *= .25; this.shake = Math.max(this.shake, k); this.kick += dir * k * .07; }
  // f: the fight, A and B: Fighter
  follow(dt, f, A, B, snap) {
    this.t += dt; const asp = this.cam.aspect, gap = Math.abs(A.x - B.x), high = Math.max(A.y, B.y); let x = (A.x + B.x) / 2, tall = asp < 1.2, flat = [A, B].some((q) => ['fly', 'lie', 'rise', 'ko'].includes(q.st)) ? .9 : 0, h = Math.max(3.35, tall ? Math.min(9.6, (gap + 2.1 + flat) / asp) : (gap + 2.9) / asp, 2.9 + high * (f.C?.grav ? 1.2 : A.y > .6 !== B.y > .6 && (A.st === 'fly' || B.st === 'fly') ? .95 : .7)), y, k = 1 - Math.exp(-dt * 6);
    if (f.phase === 'ready' && f.round === 1) { const u = ease((f.pt - (f.lead || 0)) / 130); h = lerp(4.6, h, u); }
    if (f.phase === 'over') { if (f.ko && f.pt < 70) { const v = f.win === 0 ? B : A; x = lerp(x, v.x, .45); h *= .84; k = 1 - Math.exp(-dt * 4); } else if (f.win >= 0 && f.pt >= 70) { const v = f.win ? B : A; h = tall ? Math.max(2.9, 2.7 / asp) : 2.9; x = v.x - this.side * h * asp; k = 1 - Math.exp(-dt * 2.6); } }
    // a super move begins: closer to whoever does it
    if (f.dark > 0) { x = lerp(x, (f.by ? B : A).x, .6); h *= this.wide > 1 ? 1 : (f.by ? B : A).kind ? .95 : tall ? .84 : .78; k = 1 - Math.exp(-dt * 11); }
    if (f.opt?.arms && f.phase === 'fight') for (const p of f.p) if (p.A?.fall && p.st === 'air') h = Math.max(h, Math.min(6, p.y + 4.3));        // there must be room for the open umbrella
    if (f.phase === 'fight' && f.dark <= 0 && f.p) for (const p of f.p) if (p.hung && p.st === 'throw' || p.mv?.seq[p.seg]?.hung && p.st === 'attack' && p.t > 8 && p.t < 74) h = Math.max(h, 5.3);        // the cross comes from high above
    h *= this.wide;        // the tutorial has a card above the heads
    const lim = Math.max(0, R.wall + 1.75 + (this.side ? 1 : 0) - h * asp / 2); x = Math.max(-lim, Math.min(lim, x)); if (snap) k = 1; this.x = lerp(this.x, x, k); this.h = lerp(this.h, h, h > this.h ? Math.min(1, k * 1.8) : k); y = this.h * .5 - .52;
    // both are up in the air: the camera goes up with them, so that an air combo stays in the picture and does not end behind the bars or the card
    const low = Math.min(A.y, B.y), up = f.phase === 'fight' && low > .25 ? Math.max(0, Math.min(low + .1, high + 2.1 - this.h * (this.wide > 1 ? .02 : .27) - y)) : 0; this.up = lerp(this.up || 0, up, snap ? 1 : Math.min(1, k * (up > (this.up || 0) ? 1.6 : 1.1))); this.y = y + this.up;
    this.shake *= Math.exp(-dt * 9); this.kick *= Math.exp(-dt * 8); this.place();
  }
  place() { const s = this.shake * .045, t = this.t, d = this.h / 2 / TH, c = this.cam; c.position.set(this.x + this.kick + Math.sin(t * 71) * s, this.y + .85 + Math.sin(t * 83 + 1) * s, d); c.lookAt(this.x + this.kick, this.y + Math.sin(t * 77 + 2) * s * .6, 0); c.rotation.z += Math.sin(t * 59) * s * .05 + (this.roll || 0); c.updateMatrixWorld(); }
  // the camera of the menus stands still
  still(h, y) { this.x = 0; this.h = h; this.y = y; this.shake = this.kick = 0; this.place(); }
  // the fight behind the main menu: the camera stands still and shows the whole arena from wall to wall
  whole() { const asp = this.cam.aspect; this.h = Math.min(7.2, WHOLE / asp); this.x = 0; this.y = this.h * .33; this.shake = this.kick = 0; this.place(); }
  // everything goes to the graphics card before it is needed, so that nothing jerks at the first hit
  ready(scene, tex) { for (const t of tex) this.r.initTexture(t); this.r.compile(scene, this.cam); }
  draw() { if (this.page) return this.page.render(this); this.r.render(this.scene, this.cam); }
}
