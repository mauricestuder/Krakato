// Builds the body of Twizzy, the marionette, and writes it to models/twizzy.bin.   node build/twizzy.mjs
// Every part is carved out of round shapes that flow into each other (distances, "sd") and belongs to one bone, so nothing bends. Then it is turned into a skin of small squares.
import fs from 'fs'; import { fileURLToPath } from 'url'; import path from 'path';
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), mul = (a, k) => a.map((x) => x * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), nrm = (a) => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- skeleton: thin and crooked, arms and legs a bit too long ----
const FIN = [['a', .057], ['b', .019], ['c', -.019], ['d', -.057]], bones = { hips: [null, 0, .94, 0], spine: ['hips', 0, 1.05, 0], chest: ['spine', 0, 1.20, 0], neck: ['chest', 0, 1.41, .005], head: ['neck', 0, 1.50, .01], jaw: ['head', 0, 1.560, .0], hat: ['head', -.012, 1.750, -.005] };
for (const [S, s] of [['L', 1], ['R', -1]]) {
  Object.assign(bones, { ['clav' + S]: ['chest', s * .07, 1.36, -.01], ['arm' + S]: ['clav' + S, s * .212, 1.355, -.01], ['fore' + S]: ['arm' + S, s * .300, 1.030, -.03], ['hand' + S]: ['fore' + S, s * .355, .700, .02], ['leg' + S]: ['hips', s * .092, .895, 0], ['shin' + S]: ['leg' + S, s * .115, .500, .030], ['foot' + S]: ['shin' + S, s * .125, .085, -.01], ['toe' + S]: ['foot' + S, s * .130, .035, .105] });
  const h = bones['hand' + S].slice(1), d = nrm(sub(h, bones['fore' + S].slice(1))), at = (l, z) => add(add(h, d, l), [0, 0, z]);
  for (const [n, z] of FIN) { const k = Math.abs(z) < .03 ? .012 : 0; bones[n + '1' + S] = ['hand' + S, ...at(.135 + k, z)]; bones[n + '2' + S] = [n + '1' + S, ...at(.220 + k * 1.6, z * 1.06)]; } bones['t1' + S] = ['hand' + S, ...at(.040, .062)]; bones['t2' + S] = ['t1' + S, ...at(.105, .112)];
}
// cloth that hangs: two ends of the scarf and the two tails of his coat. js/twizzy.js lets them swing
for (const [c, x, y, z, l] of [['u', .045, 1.415, -.105, .095], ['v', -.035, 1.405, -.110, .080], ['w', .068, 1.000, -.100, .115], ['x', -.068, 1.000, -.100, .115]]) for (let i = 0; i < 4; i++) bones[c + i] = [i ? c + (i - 1) : c < 'w' ? 'chest' : 'hips', x, y - i * l, z];
const NAMES = Object.keys(bones), at = (n) => bones[n].slice(1);

// ---- shapes: each belongs to a bone ----
const ell = (bone, c, r, turn = 0) => { const k = Math.cos(turn), q = Math.sin(turn); return { bone, sd: (p) => { let x = p[0] - c[0], y = p[1] - c[1]; const z = p[2] - c[2], X = x * k + y * q, Y = -x * q + y * k, a = Math.hypot(X / r[0], Y / r[1], z / r[2]), b = Math.hypot(X / r[0] ** 2, Y / r[1] ** 2, z / r[2] ** 2); return b < 1e-6 ? -Math.min(...r) : a * (a - 1) / b; } }; };
const cone = (bone, a, b, ra, rb, bone2) => { const d = sub(b, a), l = dot(d, d); return { bone, bone2, t: (p) => cl(dot(sub(p, a), d) / l), sd: (p) => { const t = cl(dot(sub(p, a), d) / l); return len(sub(p, add(a, d, t))) - (ra + (rb - ra) * t); } }; };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const blend = (L, k) => (p) => { let d = 9; for (const s of L) d = smin(d, s.sd(p), s.k ?? k); return d; };
const grad = (f, p, e = .0015) => nrm([f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]);
// from distances to a skin: one point in every little cube that the surface goes through, then moved exactly onto it
function skin(f, lo, hi, h) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1), id = (x, y, z) => x + n[0] * (y + n[1] * z), D = new Float32Array(n[0] * n[1] * n[2]), P = [], N = [], T = [], cell = new Int32Array(D.length).fill(-1);
  // a coarse look first: far away from the surface nothing has to be worked out
  const K = 4; for (let Z = 0; Z < n[2]; Z += K) for (let Y = 0; Y < n[1]; Y += K) for (let X = 0; X < n[0]; X += K) { const m = f([lo[0] + (X + K / 2) * h, lo[1] + (Y + K / 2) * h, lo[2] + (Z + K / 2) * h]), skip = Math.abs(m) > K * h * 1.6; for (let z = Z; z < Math.min(n[2], Z + K); z++) for (let y = Y; y < Math.min(n[1], Y + K); y++) for (let x = X; x < Math.min(n[0], X + K); x++) D[id(x, y, z)] = skip ? m : f([lo[0] + x * h, lo[1] + y * h, lo[2] + z * h]); }
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    let s = [0, 0, 0], c = 0; const v = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => D[id(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]); if (v.every((d) => d > 0) || v.every((d) => d <= 0)) continue;
    for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b) && (v[i] > 0) !== (v[i | b] > 0)) { const t = v[i] / (v[i] - v[i | b]), q = [i & 1, i >> 1 & 1, i >> 2]; q[b >> 1] += t; s = add(s, q); c++; }
    let p = add([lo[0] + x * h, lo[1] + y * h, lo[2] + z * h], s, h / c); for (let i = 0; i < 3; i++) p = add(p, grad(f, p), -f(p)); cell[id(x, y, z)] = P.length; P.push(p); N.push(grad(f, p, .003));
  }
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) for (let a = 0; a < 3; a++) {
    const e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], u = e[(a + 1) % 3], w = e[(a + 2) % 3], g = e[a], A = D[id(x, y, z)] > 0, B = D[id(x + g[0], y + g[1], z + g[2])] > 0; if (A === B) continue;
    const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => cell[id(x - u[0] * i - w[0] * j, y - u[1] * i - w[1] * j, z - u[2] * i - w[2] * j)]); if (q.some((i) => i < 0)) continue; T.push(...(A ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]]));
  }
  return { P, N, T };
}
// ---- everything goes into one long list ----
const out = { v: [], n: [], a: [], w: [], t: [] }, solid = [];
function put(mesh, weights, part, o = {}) { const n0 = out.v.length; mesh.P.forEach((p, i) => { out.v.push(p); out.n.push(mesh.N[i]); out.a.push([o.a ? o.a(p, i) : 0, 1, o.line ? o.line(p, i) : 1, part, o.ao ?? 1]); out.w.push(weights(p, i)); }); for (const i of mesh.T) out.t.push(i + n0); }
// a line of ink on the skin, thick in the middle. pts: near the skin, w: how wide
function stroke(f, pts, w, weights, o = {}) {
  const N = o.n || 18, M = 6, P = [], T = [], Nn = [], c = [], at = (u) => { const x = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)), t = x - i, a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)]; return [0, 1, 2].map((k) => .5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t ** 3)); };
  for (let i = 0; i <= N; i++) { let p = at(i / N); for (let k = 0; k < 6; k++) p = add(p, grad(f, p), -f(p)); c.push(p); }
  for (let i = 0; i <= N; i++) { const u = i / N, n = grad(f, c[i]), d = nrm(sub(c[Math.min(N, i + 1)], c[Math.max(0, i - 1)])), s = nrm(cross(n, d)), r = w * (o.taper === 0 ? 1 : Math.sin(Math.PI * cl(u * .94 + .03)) ** .7); for (let j = 0; j < M; j++) { const q = j / M * Math.PI * 2, e = add(mul(s, Math.cos(q)), n, Math.sin(q)); P.push(add(add(c[i], s, Math.cos(q) * r), n, Math.sin(q) * Math.min(r, .0045))); Nn.push(e); if (i < N) { const a = i * M + j, b = i * M + (j + 1) % M; T.push(a, b, a + M, b, b + M, a + M); } } }
  put({ P, N: Nn, T }, weights, 5, { line: () => 0 });
}
const both = (f) => { f('L', 1); f('R', -1); };


// ---- carving ----
const wrapA = (a) => a - Math.round(a / Math.PI / 2) * Math.PI * 2, smax = (a, b, k) => -smin(-a, -b, k), boxOf = (L) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const s of L) for (const [c, r] of s.box) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c[i] - (r[i] ?? r) - .02); hi[i] = Math.max(hi[i], c[i] + (r[i] ?? r) + .02); } return [lo, hi]; };
const E = (c, r, turn) => { const m = Math.max(...r); return { ...ell('', c, r, turn), box: [[c, turn ? [m, m, r[2]] : r]] }; }, C = (a, b, ra, rb, k) => ({ ...cone('', a, b, ra, rb), box: [[a, [ra, ra, ra]], [b, [rb, rb, rb]]], ...(k === undefined ? {} : { k }) });
// a stick with flat sides, as a knife leaves it
const facets = (f, a, b, n, deep, turn = 0) => { const d = nrm(sub(b, a)), x = nrm(cross(d, [0, 0, 1])), y = cross(d, x), S = Math.PI * 2 / n; return (p) => { const q = sub(p, a), g = Math.atan2(dot(q, y), dot(q, x)) + turn, m = g - Math.round(g / S) * S; return f(p) + deep * (Math.cos(m) - 1) / (Math.cos(S / 2) - 1) * -1 + deep; }; };
const chip = (f, L) => (p) => { let d = f(p); for (const [c, r] of L) d = Math.max(d, r - len(sub(p, c))); return d; };
const part = (bone, L, paint, o = {}) => { const [lo, hi] = boxOf(L), g = blend(L, o.k ?? .03), f = o.f ? o.f(g) : g; if (!o.free) solid.push(f); put(skin(f, lo, hi, (o.h || .0075) * 1.25), () => ({ [bone]: 1 }), paint, { a: o.a, line: o.line }); f.bone = bone; f.lo = lo; f.hi = hi; return f; };
const line = (f, pts, w, o) => stroke(f, pts, w, () => ({ [o?.bone || f.bone]: 1 }), o), ball = (bone, c, r, o = {}) => part(bone, [E(c, [r, r, r])], 11, { h: .0085, ...o });

// ---- head: a carved egg with a pointed chin, a crooked nose, one deep eye and one button ----
const face = [E([0, 1.655, -.005], [.124, .130, .132]), E([0, 1.575, .040], [.098, .125, .098]), E([0, 1.470, .082], [.054, .046, .050]), E([.066, 1.588, .080], [.044, .034, .044]), E([-.066, 1.588, .080], [.044, .034, .044])];
for (const s of [1, -1]) face.push(C([s * .010, 1.652, .126], [s * .088, 1.700 - (s > 0 ? .014 : 0), .082], .021, .015, .02)); face.push(C([0, 1.640, .125], [.006, 1.590, .185], .017, .020, .018), C([.006, 1.590, .185], [.002, 1.560, .205], .020, .011, .014));
const EYE = [-.049, 1.630, .108], BTN = [.050, 1.632, .118], whole = blend(face, .035), holes = (p) => Math.max(whole(p), .036 - len(sub(p, add(EYE, [0, 0, .012]))), .034 - len(sub(p, add(BTN, [0, 0, .016])))), seam = (p) => 1.532 + 2.6 * p[0] * p[0] + .05 * p[0], side = (p) => p[2] - .012 - (1.56 - p[1]) * .25;
const BOX = [E([0, 1.62, .03], [.14, .20, .21])], inside = (p) => cl(-whole(p) * 10, -1, 1);
const fHead = part('head', BOX, 1, { h: .0052, a: inside, f: () => (p) => Math.max(holes(p), Math.min(p[1] - seam(p), side(p)) * -1) }), fJaw = part('jaw', BOX, 1, { h: .0052, a: inside, f: () => (p) => Math.max(whole(p) + .001, p[1] - seam(p) + .004, .004 - side(p)) });
part('head', [E([0, 1.53, .045], [.070, .060, .062])], 5, { line: () => 0, free: 1 });
part('head', [E(EYE, [.031, .031, .031])], 4, { h: .0045, line: () => 0, a: (p) => len(sub(p, add(EYE, [.006, -.002, .030]))) / .031 }); part('head', [E(BTN, [.034, .034, .010])], 10, { h: .0045, f: (g) => (p) => Math.max(g(p), -(Math.abs(Math.hypot(p[0] - BTN[0], p[1] - BTN[1]) - .023) - .003 + (BTN[2] + .0065 - p[2]))) });
{ const f = (p) => p[2] - BTN[2] - .011; f.bone = 'head'; line(f, [add(BTN, [-.012, -.012, .011]), add(BTN, [.012, .012, .011])], .0042, { n: 6, taper: 0 }); line(f, [add(BTN, [.012, -.012, .011]), add(BTN, [-.012, .012, .011])], .0042, { n: 6, taper: 0 }); }
// the grin goes up on both sides, held together by stitches
for (const [f, dy] of [[fHead, .0]]) { const g = (x) => { const p = [x, 0, .15]; p[1] = seam(p) + dy; return p; }; const w = whole; w.bone = 'head'; line(w, [-.092, -.06, -.03, 0, .03, .06, .096].map((x) => add(g(x), [0, .001, x * x * -10 + .02])), .0050, { n: 30 }); for (const x of [-.074, -.044, -.015, .015, .044, .076]) line(w, [add(g(x), [-.002, .001, -.02]), add(g(x + .004), [0, .021, -.015])], .0036, { n: 6 }); fJaw.w = 1; const u = (p) => whole(p); u.bone = 'jaw'; for (const x of [-.072, -.042, -.013, .017, .046, .074]) line(u, [add(g(x), [.0, -.006, -.02]), add(g(x - .003), [0, -.026, -.02])], .0036, { n: 6 }); }
// cracks in the paint, lines of an old face
{ const w = (p) => whole(p); w.bone = 'head'; line(w, [[-.075, 1.745, .09], [-.058, 1.725, .11], [-.066, 1.705, .12], [-.046, 1.682, .13]], .0036, { n: 16 }); line(w, [[-.058, 1.725, .11], [-.040, 1.722, .13]], .0026, { n: 6 }); line(w, [[-.050, 1.592, .13], [-.057, 1.565, .13], [-.050, 1.550, .13]], .0030, { n: 10 }); line(w, [[.085, 1.580, .1], [.100, 1.610, .08], [.096, 1.632, .08]], .0028, { n: 10 }); line(w, [[-.012, 1.684, .14], [-.008, 1.668, .15]], .0034, { n: 6 }); line(w, [[.013, 1.686, .14], [.010, 1.670, .15]], .0034, { n: 6 }); }
// the hat: too small, crooked, with a dent
{ const c = at('hat'), T = .20, ax = nrm([Math.sin(T), Math.cos(T), -.10]), up = (l, x = 0, z = 0) => add(add(c, ax, l), [x, 0, z]), HR = [E(up(.09), [.18, .17, .18])], P = (p) => { const q = sub(p, c), y = dot(q, ax), v = sub(q, mul(ax, y)); return [y, len(v), Math.atan2(v[0], v[2])]; };
  part('hat', HR, 7, { h: .0062, k: .01, f: () => (p) => { const [y, r, a] = P(p), top = .172 + .012 * Math.sin(a + .8) - .022 * Math.exp(-((r / .05) ** 2)), R = .088 + .028 * Math.max(0, y / .17) ** 1.6 - .010 * Math.exp(-(((y - .10) / .03) ** 2) - ((wrapA(a - 2.0) / .5) ** 2)); return Math.min(smax(r - R, y - top, .02), smax(r - .155 - .008 * Math.sin(a * 2 + 1), Math.abs(y - .002 - .018 * Math.cos(a * 2)) - .009, .012)); } });
  part('hat', HR, 3, { h: .0065, f: () => (p) => { const [y, r, a] = P(p); return smax(r - .097 - .002 * Math.sin(a * 6), Math.abs(y - .034) - .020, .01); } }); }

// ---- body: tailcoat in three pieces, wood under it ----
const Y0 = 1.300, coat = part('chest', [E([0, 1.262, -.004], [.158, .150, .112]), C([-.135, 1.345, -.01], [.135, 1.345, -.01], .064, .064), E([0, 1.285, .035], [.120, .105, .100])], 2, { a: (p) => (p[2] > 0 ? Math.abs(p[0]) - Math.max(0, (p[1] - 1.150) * .36) : 1), h: .0082 });
const waist = part('spine', [E([0, 1.105, 0], [.122, .118, .094])], 2, { a: () => 1 }), low = part('hips', [E([0, .975, -.004], [.136, .082, .114]), E([0, .935, -.03], [.128, .06, .10])], 2, { a: () => 1 }); part('hips', [E([0, .905, .0], [.105, .070, .085])], 6);
for (const s of [1, -1]) { const L = [[s * .070, 1.375, .092], [s * .096, 1.315, .110], [s * .010, 1.165, .136]]; part('chest', [C(L[0], L[1], .026, .030), C(L[1], L[2], .032, .010)], 9, { k: .02, h: .006, f: (g) => (p) => Math.max(g(p), Math.abs(coat(p) - .004) - .009) }); }
for (const [f, b, y, z] of [[coat, 'chest', 1.150, .125], [waist, 'spine', 1.085, .1]]) { let p = [.004, y, z]; for (let i = 0; i < 6; i++) p = add(p, grad(f, p), -f(p)); part(b, [E(p, [.0185, .0185, .010])], 10, { h: .005 }); }
line(coat, [[.004, 1.165, .14], [0, 1.120, .14]], .0040, { n: 8 }); line(waist, [[.0, 1.150, .11], [.004, 1.09, .11], [0, 1.02, .10]], .0042); line(waist, [[.115, 1.085, .03], [.085, 1.070, .07], [.045, 1.080, .09]], .0036, { n: 12 }); line(waist, [[-.112, 1.115, .03], [-.080, 1.095, .07], [-.050, 1.098, .09]], .0036, { n: 12 }); line(coat, [[-.140, 1.200, .05], [-.115, 1.185, .08], [-.085, 1.195, .1]], .0036, { n: 12 });
// patches with big stitches
const patch = (f, c, r, n, paint, turn = 0) => { const N = nrm(grad(f, c)), x = nrm(cross([Math.sin(turn), Math.cos(turn), 0], N)), y = cross(N, x), q = add(c, N, -f(c)); part(f.bone, [E(q, [r * 1.6, r * 1.6, r * 1.6])], paint, { h: .006, free: 1, f: () => (p) => { const v = sub(p, q); return Math.max(f(p) - .005, -f(p) - .004, Math.abs(dot(v, x)) - r - .004 * Math.sin(dot(v, y) * 160), Math.abs(dot(v, y)) - r * 1.12 - .004 * Math.sin(dot(v, x) * 140)); } }); for (let i = 0; i < 4; i++) for (const [a, b] of [[1, 0], [0, 1]]) for (const e of [1, -1]) { if ((i + (e > 0) + a) % 2) continue; const m = (i / 3 - .5) * r * 1.6, o = (l) => add(add(q, x, a ? e * l : m), y, a ? m : e * l * 1.1); line(f, [add(o(r * .76), N, .005), add(o(r * 1.24), N, .004)], .0036, { n: 5 }); } };
patch(coat, [-.118, 1.262, .070], .034, 0, 3, .2); patch(low, [.085, .975, .09], .030, 0, 8, -.2);
part('neck', [C([0, 1.36, 0], [0, 1.47, .008], .036, .032)], 0); ball('head', [0, 1.500, .008], .047);
// the scarf: two turns, and a knot at the back
{ const ring = (R0, y0, r, t, w) => (p) => { const a = Math.atan2(p[0], p[2]), R = R0 + .006 * Math.sin(a * 3 + w), q = Math.hypot(p[0], p[2] * 1.06) - R, y = p[1] - y0 - t * Math.sin(a + w) - .004 * Math.sin(a * 5); return (Math.hypot(q, y * .86) - r - .0035 * Math.sin(Math.atan2(y, q) * 4 + a * 6)) * .85; }, a = ring(.094, 1.392, .044, .012, .4), b = ring(.080, 1.442, .036, .014, 2.2); for (const f of [a, b]) { part('chest', [E([0, 1.41, 0], [.18, .11, .17])], 3, { h: .0066, f: () => f }); } a.bone = b.bone = 'chest';
  line(a, [[-.12, 1.40, .07], [-.07, 1.375, .12], [-.01, 1.38, .14]], .0040, { n: 14 }); line(a, [[.13, 1.405, .04], [.10, 1.385, .09], [.05, 1.392, .13]], .0036, { n: 14 }); part('chest', [E([.005, 1.418, -.125], [.044, .036, .030])], 3); }

// ---- arms and legs: ball, stick, ball, stick ----
both((S, s) => {
  const a = at('arm' + S), e = at('fore' + S), h = at('hand' + S), l = at('leg' + S), k = at('shin' + S), f = at('foot' + S), t = at('toe' + S), da = nrm(sub(e, a)), du = nrm(sub(k, l)), ds = nrm(sub(f, k));
  ball('clav' + S, a, .056); const up = (p) => dot(sub(p, a), da) / len(sub(e, a)), arc = (p, n) => Math.sin(Math.atan2(p[0] - a[0], p[2]) * n);
  const sleeve = part('arm' + S, [C(add(a, da, .035), mix(a, e, .70), .068, .064)], 2, { a: () => 1, f: (g) => (p) => smax(g(p), (up(p) - .60 - .035 * arc(p, 4) - .02 * arc(p, 9)) * .32, .008) }); line(sleeve, [add(mix(a, e, .28), [s * -.03, 0, .06]), add(mix(a, e, .36), [0, 0, .07]), add(mix(a, e, .34), [s * .035, 0, .06])], .0036, { n: 10 }); if (s < 0) patch(sleeve, add(mix(a, e, .40), [-.056, 0, .030]), .026, 0, 3, .3);
  part('arm' + S, [C(mix(a, e, .30), e, .040, .034)], 0, { f: (g) => facets(g, a, e, 6, .004) }); ball('fore' + S, e, .047);
  const F = part('fore' + S, [C(add(e, sub(h, e), .10), mix(e, h, .36), .036, .053), C(mix(e, h, .36), mix(e, h, .92), .053, .033)], 0, { k: .02, f: (g) => chip(facets(g, e, h, 7, .006, s), [[add(mix(e, h, .62), [s * .060, 0, .030]), .034], [add(mix(e, h, .30), [s * -.02, 0, .078]), .032]]) }); line(F, [.30, .46, .58, .70].map((u, i) => add(mix(e, h, u), [s * (.02 + (i % 2) * .010), 0, .05])), .0034, { n: 16 }); line(F, [add(mix(e, h, .66), [s * -.022, 0, .04]), add(mix(e, h, .84), [s * -.016, 0, .04])], .0028, { n: 10 });
  hand(S, s, h, nrm(sub(h, e)));
  ball('leg' + S, add(l, [s * .010, -.005, 0]), .064); const lu = (p) => dot(sub(p, l), du) / len(sub(k, l)), lc = (p, n) => Math.sin(Math.atan2(p[0] - l[0], p[2]) * n);
  const T = part('leg' + S, [C(add(l, du, .04), mix(l, k, .74), .080, .070)], 6, { f: (g) => (p) => smax(g(p), (lu(p) - .66 - .03 * lc(p, 5) - .02 * lc(p, 8)) * .38, .008), a: (p) => Math.atan2(p[0] - mix(l, k, lu(p))[0], p[2] - mix(l, k, lu(p))[2]) }); if (s > 0) patch(T, add(mix(l, k, .42), [.03, 0, .068]), .028, 0, 8, .15);
  part('leg' + S, [C(mix(l, k, .4), k, .046, .040)], 0, { f: (g) => facets(g, l, k, 6, .004) }); ball('shin' + S, add(k, [0, 0, .004]), .054);
  const B = part('shin' + S, [C(mix(k, f, .10), mix(k, f, .34), .042, .054), C(mix(k, f, .34), mix(k, f, .95), .054, .036)], 0, { k: .02, f: (g) => chip(facets(g, k, f, 7, .006, s * 2), [[add(mix(k, f, .55), [s * .02, 0, .082]), .038]]) }); line(B, [.24, .42, .56, .66].map((u, i) => add(mix(k, f, u), [s * (-.022 + (i % 2) * .012), 0, .05])), .0034, { n: 16 });
  // pointed old shoes
  part('foot' + S, [C(add(f, [0, .030, .0]), add(f, [0, -.020, -.012]), .046, .054, .02), E(add(f, [0, -.038, -.020]), [.054, .046, .060]), C(add(f, [0, -.034, .0]), add(t, [0, .008, -.01]), .050, .048)], 7, { k: .02, h: .007, f: (g) => (p) => smax(g(p), -p[1] + .001, .006) });
  part('toe' + S, [C(add(t, [0, .010, -.012]), add(t, [s * .006, .008, .075]), .050, .034), C(add(t, [s * .006, .008, .075]), add(t, [s * .012, .030, .135]), .034, .012)], 7, { k: .02, h: .007, f: (g) => (p) => smax(g(p), -p[1] + .001, .006) });
});
function hand(S, s, h, d) {
  const x = nrm(cross(d, [0, 0, 1])), P = (l, z, y = 0) => add(add(add(h, d, l), [0, 0, z]), x, y); ball('hand' + S, h, .036);
  const L = [C(P(.022, 0), P(.075, 0), .030, .036), ...FIN.map(([, z]) => C(P(.07, z * .72), P(.118, z), .032, .025)), C(P(.03, .025), P(.045, .056), .028, .025)]; const f = part('hand' + S, L, 0, { k: .022, h: .0062 }); line(f, [P(.05, .03, s * .03), P(.085, .02, s * .03), P(.11, .03, s * .03)], .0028, { n: 8 }); line(f, [P(.045, -.02, s * .03), P(.09, -.03, s * .03)], .0028, { n: 8 });
  for (const [n] of FIN) { const a = at(n + '1' + S), b = at(n + '2' + S), v = nrm(sub(b, a)); part(n + '1' + S, [E(a, [.0245, .0245, .0245]), C(add(a, v, .02), add(b, v, -.012), .020, .0195)], 0, { k: .006, h: .0058 }); part(n + '2' + S, [E(b, [.0225, .0225, .0225]), C(add(b, v, .018), add(b, v, .060), .0190, .0185), C(add(b, v, .060), add(b, v, .092), .0185, .010)], 0, { k: .006, h: .0058 }); }
  const a = at('t1' + S), b = at('t2' + S), v = nrm(sub(b, a)); part('t1' + S, [E(a, [.026, .026, .026]), C(add(a, v, .02), add(b, v, -.01), .021, .021)], 0, { k: .006, h: .0058 }); part('t2' + S, [E(b, [.024, .024, .024]), C(add(b, v, .018), add(b, v, .068), .021, .012)], 0, { k: .006, h: .0058 });
}
// ---- cloth that hangs: flat bands along their bones, each with ragged ends ----
function band(c, l, w0, w1, paint, end) {
  const P = [], N = [], T = [], W = [], A = [], n = 30, m = 14, p0 = at(c + '0'); for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const u = i / n * 3.9, g = j / m * Math.PI * 2, x = Math.cos(g), last = i === n, w = (w0 + (w1 - w0) * i / n) * (last ? .5 : 1), thick = .0085 * (last ? .1 : 1), cut = end(x) * cl((i / n - .72) / .28); P.push([p0[0] + x * w, p0[1] + .025 - (u - cut) * l, p0[2] + Math.sin(g) * thick]); N.push(nrm([x * .12, 0, Math.sin(g)])); const b = Math.min(3, Math.floor(Math.max(0, u - .3))), t = cl(Math.max(0, u - .3) - b); W.push(b < 3 ? { [c + b]: 1 - t, [c + (b + 1)]: t } : { [c + 3]: 1 }); A.push(1); if (i < n) { const a = i * m + j, b2 = i * m + (j + 1) % m; T.push(a, a + m, b2, b2, a + m, b2 + m); } } put({ P, N, T }, (p, i) => W[i], paint, { a: () => 1 });
}
band('u', .095, .036, .050, 3, (x) => (Math.abs(x) < .4 ? .55 : 0) + x * .2); band('v', .080, .032, .044, 3, (x) => (Math.abs(x) < .4 ? .5 : 0) - x * .3); band('w', .115, .062, .040, 2, (x) => x * -.9 + .3); band('x', .115, .062, .040, 2, (x) => x * .9 + .3);

// ---- dark places: how much of everything else is close by ----
{ const G = .06, far = (f, p) => [0, 1, 2].some((i) => p[i] < f.lo[i] - .08 || p[i] > f.hi[i] + .08), all = (p) => { let d = 9; for (const f of solid) if (!far(f, p)) d = Math.min(d, f(p)); return d; }; out.v.forEach((p, i) => { if (out.a[i][3] === 5) return; let o = 0; for (const l of [.03, G, .11]) o += cl((l - all(add(p, out.n[i], l))) / l) / 3; out.a[i][1] = 1 - .7 * o; }); }

// ---- write: the same format as build/pack.py ----
const n = out.v.length, lo = [0, 1, 2].map((k) => Math.min(...[0]) + out.v.reduce((m, v) => Math.min(m, v[k]), 9)), hi = [0, 1, 2].map((k) => out.v.reduce((m, v) => Math.max(m, v[k]), -9));
const f16 = (x) => { const s = x < 0 || Object.is(x, -0) ? 32768 : 0; x = Math.abs(x); if (x < 6e-8) return s; let e = Math.floor(Math.log2(x)); if (e < -14) return s | Math.round(x * 2 ** 24); let m = Math.round((x / 2 ** e - 1) * 1024); if (m === 1024) { m = 0; e++; } return s | (e + 15) << 10 | m; };
const pos = new Uint16Array(n * 3), nor = new Int16Array(n * 3), bi = new Uint8Array(n * 4), bw = new Uint8Array(n * 4), a = new Uint16Array(n * 4);
for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = Math.round((out.v[i][k] - lo[k]) / (hi[k] - lo[k]) * 65535); nor[i * 3 + k] = Math.round(cl(out.n[i][k], -1, 1) * 32767); } const w = Object.entries(out.w[i]).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = w.reduce((m, x) => m + x[1], 0); let left = 255; w.forEach(([b, x], k) => { const q = Math.round(x / sum * 255); bi[i * 4 + k] = NAMES.indexOf(b); bw[i * 4 + k] = q; left -= q; }); bw[i * 4] += left; for (let k = 0; k < 4; k++) a[i * 4 + k] = f16(out.a[i][k]); }
const cols = { position: [pos, 3, 'u2'], normal: [nor, 3, 'i2'], bi: [bi, 4, 'u1'], bw: [bw, 4, 'u1'], a: [a, 4, 'f2'], index: [Uint32Array.from(out.t), 1, 'u4'] }, headJ = { height: 1.8, bones, line: { L: [0, 0, -1], R: [0, 0, -1] }, points: n, lo, hi, data: {} }, parts = []; let size = 0;
for (const [k, [x, w, kind]] of Object.entries(cols)) { while (size % 4) { parts.push(Buffer.alloc(1)); size++; } headJ.data[k] = [size, x.length, w, kind]; const b = Buffer.from(x.buffer); parts.push(b); size += b.length; }
let j = Buffer.from(JSON.stringify(headJ)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length + 4) % 4) % 4, 32)]); const l4 = Buffer.alloc(4); l4.writeUInt32LE(j.length); const file = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../models/twizzy.bin'); fs.writeFileSync(file, Buffer.concat([l4, j, ...parts])); console.log(file, n, 'points', out.t.length / 3, 'triangles', Math.round((size + j.length) / 1024), 'KB');
