// Things that figures wear: the cap of the guards and the golden belt. They hang on a bone and are drawn like everything else. And the other colours of a guard.
import * as THREE from 'three';
import { figure, shape } from './golem.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), GEO = {};
const MAKE = {
  cap: (S) => { S('r', [0, .045, 0], [.170, .075, .165], { round: 1, part: 9 }); S('r', [0, .125, -.005], [.225, .052, .205], { round: .9, part: 9, r: [-8, 0, 0] }); S('r', [0, .030, .004], [.178, .030, .176], { round: 1, part: 7 }); S('r', [0, .010, .185], [.135, .016, .100], { round: .9, part: 7, r: [16, 0, 0] }); S('r', [0, .085, .172], [.046, .052, .024], { round: .7, part: 10, n: 8 }); },
  belt: (S) => { const N = 16; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; S('r', [Math.sin(a) * .2, 0, Math.cos(a) * .2], [.046, .042, .016], { round: .4, part: 8, n: 6, q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a) }); } S('r', [0, 0, .222], [.125, .088, .022], { round: .85, part: 10, n: 14 }); S('r', [0, 0, .242], [.060, .046, .014], { round: 1, part: 8, n: 10 }); for (const s of [1, -1]) S('r', [s * .155, 0, .135], [.034, .056, .040], { round: .6, part: 10, n: 8, r: [0, s * 50, 0] }); },
};
// where it sits: bone, place, size [x, y, z]
const PUT = {
  cap: { quibbo: ['head', [0, .215, .045], [.98, 1, 1.05]], glubbok: ['head', [0, .165, -.005], [1.25, 1.25, 1.25]], rukko: ['head', [0, .275, .015], [1.15, 1.15, 1.15]], twizzy: ['head', [0, .235, .0], [.80, .95, .84]] },
  belt: { quibbo: ['hips', [0, .055, .005], [1.0, 1, .84]], glubbok: ['hips', [0, .075, .02], [1.45, 1.3, 1.30]], rukko: ['hips', [0, .085, .0], [2.0, 1.6, 1.62]], twizzy: ['hips', [0, .10, .0], [.86, .9, .74]] },
};
export class Wear {
  constructor(who, fig, what) {
    this.fig = fig; const g = GEO[what] ||= shape(['r'], V(-.5, -.5, -.5), V(.5, .5, .5), MAKE[what]); this.B = [new THREE.Matrix4()]; this.o = new THREE.Group(); figure(g, this.B, 1, this.o, .013); fig.o.add(this.o); [this.bone, this.at, this.k] = PUT[what][who]; this.o.visible = false; const old = fig.apply; fig.apply = (P, dt) => { old.call(fig, P, dt); this.set(); };
  }
  set() { const r = this.fig.rig, o = this.o, b = this.bone, k = r.s[b] ?? 1, melt = this.fig.head && this.fig.head.y < .75; if (!o.visible) return; o.quaternion.copy(r.w[b]); o.position.set(...this.at).multiplyScalar(k).applyQuaternion(o.quaternion).add(b === 'head' && this.fig.head ? this.fig.head : r.p[b]); if (b === 'head' && this.fig.head) o.position.y -= .02; const s = b === 'hips' && melt ? .001 : k; o.scale.set(this.k[0] * s, this.k[1] * s, this.k[2] * s); }
}
// look: 'guard' or nothing. belt: wears the golden belt
export function dress(F, look, belt) { const W = F.wear ||= {}; for (const [n, on] of [['cap', look === 'guard'], ['belt', !!belt]]) { if (on) W[n] ||= new Wear(F.who, F.fig, n); if (W[n]) W[n].o.visible = !!on; } F.fig.bare = look === 'guard'; F.fig.m.u.dye.value = look === 'guard' ? (F.who === 'rukko' ? 2 : 1) : 0; }
