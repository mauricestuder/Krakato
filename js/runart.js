// Everything that stands in the way in the story, drawn with the pen: creatures, dangers, platforms, the ground. One look for each room, see LOOK.
// Every drawing uses dots with the anchor at 0, 0: x to the right, y down, so everything above the ground is negative. M dots are one metre.
import { INK, Pen, curve, path, rnd, stroke } from './pen.js';
export const PPM = 128;
const M = PPM, PI2 = Math.PI * 2, C = { red: '#d04c2e', redS: '#8f3024', redL: '#f08a55', blue: '#4f7690', blueS: '#2c4058', blueL: '#8db3c0', cream: '#f3e6c6', creamS: '#bfae8d', gold: '#f2b93a', goldS: '#b5742a', goldL: '#ffe38a', wood: '#b9824a', woodS: '#7d5232', woodL: '#dcae70', steel: '#b9c0be', steelS: '#6f7d84', stone: '#b3a893', stoneS: '#7b7168', moss: '#7f9a45', mossS: '#516d32', teal: '#3f7f86', tealS: '#27525e', tealL: '#7fb7ae' };
// a: the top of the floor, b: its shadow, d: what lies under it (dark, middle, light), e: a stripe along the edge, p: thin platforms
const LOOK = {
  street: { a: '#a9a5ad', b: '#6c6a82', d: '#4c4a62', d2: '#3c3a52', d3: '#6a6880', e: '#d9c49a', p: [C.red, C.redS, C.redL] },
  sewer: { a: '#93a184', b: '#52625c', d: '#3a4c4a', d2: '#2c3b3e', d3: '#56685c', e: '#a4c745', p: ['#b5643a', '#7c4432', '#dc9058'] },
  kitchen: { a: '#efe9d4', b: '#a9aeb0', d: '#4f7a88', d2: '#3d6070', d3: '#6fa0a4', e: '#7fb0ae', p: [C.steel, C.steelS, '#e4e8de'] },
  casino: { a: '#b9506a', b: '#6b2743', d: '#5a3838', d2: '#46292f', d3: '#7a5046', e: C.gold, p: ['#b0324a', '#701f38', '#e4707a'] },
  laser: { a: '#86b0b0', b: '#3d6070', d: '#2f5062', d2: '#233e50', d3: '#4c7682', e: '#ff5a4a', p: ['#8f9aa6', '#56637a', '#c9d2d0'] },
  vault: { a: '#d8dcd4', b: '#858f9a', d: '#5b6878', d2: '#485464', d3: '#7c8896', e: C.gold, p: [C.gold, C.goldS, C.goldL] },
  roof: { a: '#8f8c98', b: '#56546a', d: '#743a38', d2: '#5a2c34', d3: '#96504a', e: '#d9c49a', p: [C.blue, C.blueS, C.blueL] },
};
export const THEMES = Object.keys(LOOK), look = (t) => LOOK[t] || LOOK.street;
// the same drawing again to the left and to the right (and above and below), so that the edges fit together
const tile = (P, W, H, f) => { const X = P.x; for (const v of H ? [-1, 0, 1] : [0]) for (const u of [-1, 0, 1]) { X.save(); X.translate(u * W, v * (H || 0)); P.R = rnd(5); P.n = 500; f(); X.restore(); } };
// a flat ink line that repeats after W dots
const seam = (P, x0, x1, y, w, W, k = 0, c = INK) => { const a = [], b = [], T = PI2 / W; for (let x = x0; x <= x1; x += 2) { const e = Math.sin(x * T + k) * .6 + Math.sin(x * T * 2 + k * 3) * .4, q = w * (1 + .22 * Math.sin(x * T * 2 + k * 5)) / 2; a.push([x, y + e - q]); b.push([x, y + e + q]); } P.fill(path(a.concat(b.reverse())), c); };
const rect = (P, x, y, w, h, c) => { P.x.fillStyle = c; P.x.fillRect(x, y, w, h); };
const clip = (P, p, f) => { const X = P.x; X.save(); X.clip(new Path2D(path(curve(p, true, 5)))); f(X); X.restore(); };
const dot = (P, x, y, r, c, ry = r) => { P.x.fillStyle = c; P.x.beginPath(); P.x.ellipse(x, y, r, ry, 0, 0, 7); P.x.fill(); };
// a grumpy yellow eye that looks to the left. lid: how far the brow comes down
const eye = (P, x, y, r, inner = 1) => { P.oval(x, y, r, r * .95, { c: '#ffd95a', s: '#e0962f', sd: [-2, 3], w: 5 }); dot(P, x - r * .38, y + r * .15, r * .36, INK, r * .44); dot(P, x - r * .52, y - r * .08, r * .13, '#fff6df'); P.line([[x - r * 1.25 * inner, y - r * .12], [x, y - r * .72], [x + r * 1.25 * inner, y - r * 1.15]], r * .62, INK, { a: .6, b: .3 }); };
const dizzy = (P, x, y, r) => { P.oval(x, y, r, r * .95, { c: '#fff3cf', w: 4.5 }); const p = []; for (let i = 0; i < 20; i++) { const t = i * .62, q = r * .82 * i / 20; p.push([x + Math.cos(t) * q, y + Math.sin(t) * q]); } P.line(p, 3.4, INK, { a: .8, b: .6, v: .1 }); };
const eyes2 = (P, x1, x2, y, r) => { eye(P, x2, y, r * .95, 1); eye(P, x1, y + 1, r, -1); };
// stars that turn over somebody who is dizzy
const starry = (P, x, y, w) => { for (const [u, v, r] of [[-w, 3, 9], [0, -5, 11], [w, 4, 9]]) P.shape(Array.from({ length: 10 }, (_, i) => { const t = i / 10 * PI2 - 1.57, q = i % 2 ? r * .45 : r; return [x + u + Math.cos(t) * q, y + v + Math.sin(t) * q, 1]; }), { c: C.gold, w: 3.4 }); };
// two short legs. i: which step
const legs = (P, i, y, c, s, w = 17) => { for (const [x, up, fw] of i ? [[17, 0, -2], [-13, 11, -10]] : [[15, 9, 7], [-14, 0, -4]]) { P.line([[x, y], [x + fw * .5, (y - up) / 2 - 2], [x + fw, -9 - up]], 17, INK, { a: 1, b: 1, v: 0 }); P.line([[x, y], [x + fw * .5, (y - up) / 2 - 2], [x + fw, -9 - up]], 9, c, { a: 1, b: 1, v: 0 }); P.shape([[x + fw + w * .72, -1 - up, 1], [x + fw + w * .7, -10 - up], [x + fw, -15 - up], [x + fw - w, -9 - up], [x + fw - w * 1.12, -1 - up, 1]], { c, s, sd: [-3, -4], w: 5 }); } };

// the guard: a small robot with a cap
function walker(P, i) {
  const c = '#7a5aa8', s = '#4a3570', l = '#a98ad0', cap = '#2f3350', capS = '#1e2138'; const star = (x, y, r) => P.shape(Array.from({ length: 10 }, (_, k) => { const a = k / 10 * PI2 - 1.57, q = k % 2 ? r * .45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q, 1]; }), { c: C.gold, w: 3 });
  if (i === 2) { P.shape([[-52, -2, 1], [-56, -20], [-40, -30], [40, -30], [56, -20], [52, -2, 1]], { c, s, sd: [-5, -9], w: 7 }); P.shape([[-40, -29, 1], [-34, -44], [30, -46], [40, -29, 1]], { c: cap, s: capS, sd: [-5, -4], w: 6 }); dizzy(P, -17, -16, 12); dizzy(P, 14, -16, 11); return starry(P, 0, -60, 30); }
  const y = i ? -2 : 0; legs(P, i, -24, '#5a5a78', '#3a3a54'); P.shape([[-36, y - 22, 1], [-41, y - 44], [-38, y - 70], [-24, y - 78], [26, y - 78], [38, y - 70], [41, y - 44], [36, y - 22, 1], [0, y - 18]], { c, s, sd: [-10, -5], w: 7.5 }); P.line([[-28, y - 66], [-31, y - 48]], 5, l);
  P.box(-31, y - 30, 62, 9, { c: cap, w: 4.5, jit: .6 }); P.box(-9, y - 32, 15, 13, { c: C.gold, w: 4, jit: .5 }); eyes2(P, -22, 7, y - 56, 13); P.line([[-22, y - 37], [-9, y - 41], [5, y - 37]], 4.6, INK, { a: .4, b: .2 });
  P.shape([[-42, y - 74], [-46, y - 94], [-20, y - 106], [22, y - 106], [46, y - 92], [42, y - 74], [0, y - 70]], { c: cap, s: capS, sd: [-8, -6], w: 7 }); P.shape([[-40, y - 78], [-64, y - 70], [-62, y - 63], [-36, y - 67], [-4, y - 68], [-4, y - 76]], { c: capS, w: 6 }); star(-16, y - 89, 11); P.line([[40, y - 60], [50, y - 66], [52, y - 78]], 5); dot(P, 52, y - 81, 5, '#ff5a4a');
}
function spiky(P, i) {
  const y = i ? -2 : 0, S = (n, a0, a1, cx, cy, rx, ry, L, w, c, s) => { for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / (n - 1), u = Math.cos(a), v = Math.sin(a), x = cx + u * rx, z = cy + v * ry, l = L * (k % 2 ? .86 : 1.05); P.shape([[x - v * w, z + u * w, 1], [x + u * l, z + v * l, 1], [x + v * w, z - u * w, 1]], { c, s, sd: [-w * .55, -2], w: 5 }); } };
  legs(P, i, -22, C.blue, C.blueS); S(8, Math.PI * 1.02, Math.PI * 1.98, 0, y - 48, 36, 31, 26, 9, '#dfe4df', '#7d8b91');
    P.shape([[-40, y - 48], [-36, y - 70], [-18, y - 83], [10, y - 84], [34, y - 72], [42, y - 48], [34, y - 27], [12, y - 17], [-14, y - 17], [-34, y - 28]], { c: '#7b5aa0', s: '#4a3566', sd: [-9, -7], w: 7.5, in: () => { P.line([[-44, y - 34], [0, y - 27], [46, y - 36]], 17, C.gold, { a: 1, b: 1, v: .05 }); P.line([[-44, y - 43], [0, y - 36], [46, y - 45]], 3.5); P.line([[-44, y - 26], [0, y - 19], [46, y - 27]], 3.5); } });
    P.line([[-20, y - 76], [0, y - 80], [14, y - 78]], 5, '#b596d2'); eyes2(P, -20, 9, y - 56, 12); P.oval(-6, y - 27, 11, 9, { c: C.goldL, s: C.goldS, sd: [-3, -3], w: 4.5 });
}
// the watching eye: a round drone with a propeller and a lamp
function flyer(P, i) {
  const c = '#8d97a0', s = '#4c5870', l = '#dfe4da', w = [40, 26, 34][i]; P.line([[0, -28], [0, -46]], 8, INK, { a: 1, b: 1, v: 0 }); for (const q of [-1, 1]) P.shape([[0, -46], [q * w * .6, -56 + (i === 1 ? 9 : 0)], [q * w * 1.25, -50 + (i === 1 ? 4 : 0)], [q * w * .6, -43]], { c: '#e6f0ee', s: '#9fbcc0', sd: [-3, -3], w: 4.5 }); P.oval(0, -47, 6, 5, { c: C.red, w: 4 });
  P.shape([[-34, 0], [-28, -22], [0, -32], [28, -22], [34, 0], [28, 20], [0, 30], [-28, 20]], { c, s, sd: [-8, -8], w: 7.5, in: () => { P.line([[-40, 10], [0, 16], [40, 10]], 11, '#2f3350', { a: 1, b: 1, v: 0 }); } }); P.line([[-18, -20], [0, -25], [12, -23]], 5, l);
  for (const q of [-1, 1]) { P.line([[q * 30, 8], [q * 43, 14], [q * 42, 28]], 6); dot(P, q * 42, 30, 5, C.gold); }
  if (i === 2) { dizzy(P, -8, -5, 15); starry(P, 0, -66, 24); return; } P.oval(-9, -5, 17, 15, { c: '#fff6df', w: 5.5 }); dot(P, -15, -4, 8.5, '#ff5a4a'); dot(P, -17, -5, 4, INK); dot(P, -18, -8, 2, '#fff'); P.line([[-30, -21], [-14, -18], [6, -24]], 7, INK, { a: .8, b: .3 });
}
function coin(P, i) {
  const a = [29, 21, 7, 21][i], f = i === 3 ? -1 : 1; P.oval(i === 2 ? 0 : 3 * f, 0, a + (i === 2 ? 2 : 1), 29, { c: C.goldS, w: 6 }); P.oval(0, 0, a, 29, { c: C.gold, s: C.goldS, sd: [-4, -4], w: 5.5 }); if (i === 2) { P.line([[-1, -18], [-2, 0], [-1, 14]], 4, C.goldL); return; }
  P.oval(0, 0, a * .76, 22, { c: C.goldL, w: 3 }); const X = P.x; X.save(); X.scale(a / 29, 1); P.shape([[-11, -13, 1], [-3, -14, 1], [-3, -4, 1], [5, -14, 1], [14, -13, 1], [4, 0, 1], [15, 14, 1], [5, 15, 1], [-3, 5, 1], [-3, 14, 1], [-11, 14, 1]], { c: '#8a4c1e', w: 0 }); X.restore();
}
function hook(P, i) {
  for (let k = 0; k < 4; k++) { const y = -78 + k * 13; if (k % 2) P.line([[0, y - 9], [0, y + 9]], 8, INK, { a: 1, b: 1, v: 0 }); else P.oval(0, y, 6.5, 9.5, { c: null, w: 5 }); }
  P.x.save(); P.box(-9, -38, 18, 13, { c: C.steel, s: C.steelS, sd: [-4, -3], w: 5 }); const r = 27, c = i ? '#ffd95a' : '#d9a03c', s = i ? '#e58a2a' : '#8f5f28';
  P.x.lineWidth = 19; P.x.strokeStyle = INK; P.x.beginPath(); P.x.arc(0, 0, r - 3, 0, 7); P.x.stroke(); P.x.lineWidth = 9.5; P.x.strokeStyle = c; P.x.beginPath(); P.x.arc(0, 0, r - 3, 0, 7); P.x.stroke(); P.x.lineWidth = 4.5; P.x.strokeStyle = s; P.x.beginPath(); P.x.arc(0, 0, r - .5, -.6, 2.4); P.x.stroke(); P.x.lineWidth = 3; P.x.strokeStyle = '#fff3c4'; P.x.beginPath(); P.x.arc(0, 0, r - 4, 3.4, 4.5); P.x.stroke(); P.x.restore();
  if (i) for (const a of [-.45, 0, .45, 2.7, 3.14, 3.6, 1.25, 1.9]) { const u = Math.cos(a), v = Math.sin(a); P.line([[u * 36, v * 36], [u * 43, v * 43], [u * 51, v * 51]], 7, INK, { a: .9, b: .1 }); }
}
// What is sharp or hot in the way. It always belongs to the place, and a sign stands in front of it. i: 0 the near row, 1 the far row
function spikes(P, i, t) {
  const L = look(t), up = (x, w, h, lean, c, s) => P.shape([[x - w, 2, 1], [x + lean, -h, 1], [x + w, 2, 1]], { c, s, sd: [-w * .6, 0], w: 4.6 }), k4 = (f) => tile(P, M, 0, () => { for (let k = 0; k < 4; k++) f((k + .5) * 32, k); });
  // the street is torn open: broken slabs and the iron rods that were in them
  if (t === 'street') { if (i) { rect(P, 0, -50, M, 26, '#f3e6c6'); tile(P, M, 0, () => { for (const x of [0, 64]) P.shape([[x + 6, -23, 1], [x + 38, -23, 1], [x + 58, -51, 1], [x + 26, -51, 1]], { c: C.red, w: 0 }); }); seam(P, 0, M, -50, 6, M); seam(P, 0, M, -24, 6, M, 2); for (const x of [16, 112]) P.line([[x, 2], [x, -24]], 9, INK, { a: 1, b: 1, v: 0 }); return; }
    k4((x, k) => { P.line([[x + 4, 0], [x + [6, -4, 8, -7][k], -[44, 56, 40, 52][k]]], 9, INK, { a: 1, b: .5, v: 0 }); P.line([[x + 4, 0], [x + [6, -4, 8, -7][k], -[42, 54, 38, 50][k]]], 4, '#e0813f', { a: 1, b: .4, v: 0 }); }); k4((x, k) => P.shape([[x - 20, 3, 1], [x - 15, -[22, 14, 26, 17][k], 1], [x + 3, -[34, 25, 33, 28][k], 1], [x + 17, -[13, 20, 11, 18][k], 1], [x + 20, 3, 1]], { c: i ? L.b : L.a, s: i ? null : L.b, sd: [-8, -3], w: 5 })); return; }
  // sewer: old pipes that broke off
  if (t === 'sewer') { k4((x, k) => { const h = [44, 54, 38, 50][k], c = i ? '#7c4432' : '#b5643a'; P.shape([[x - 12, 3, 1], [x - 12, -h + 12, 1], [x - 6, -h, 1], [x - 1, -h + 16, 1], [x + 5, -h + 3, 1], [x + 12, -h + 14, 1], [x + 12, 3, 1]], { c, s: i ? null : '#7c4432', sd: [-9, 0], w: 5 }); if (!i) P.line([[x - 6, -h + 20], [x - 7, -12]], 4, '#dc9058'); }); if (!i) P.shape([[-9, 4, 1], [-9, -7], [18, -12], [40, -6], [66, -12], [92, -6], [116, -11], [137, -7], [137, 4, 1]], { c: '#a4c745', s: '#5f8a3e', sd: [0, -4], w: 4.5 }); return; }
  // laser hall and kitchen: a plate under power
  if (t === 'laser' || t === 'kitchen') { if (!i) { P.box(-9, -11, M + 18, 16, { c: '#56637a', w: 0, jit: 0 }); seam(P, 0, M, -11, 5, M); seam(P, 0, M, 3, 5, M, 2); for (let k = 0; k < 4; k++) dot(P, 16 + k * 32, -4, 3, '#ffd95a'); } k4((x, k) => { const h = [46, 34, 50, 38][k], Z = [[x - 9, -8], [x + 3, -h * .4], [x - 7, -h * .52], [x + 8, -h]].map((q) => [...q, 1]); P.line(Z, 13, INK, { a: 1, b: .4, v: 0 }); P.line(Z, 6, i ? '#e0962f' : '#ffe38a', { a: 1, b: .4, v: 0 }); }); return; }
  // on the roof the glass of a skylight is broken
  if (t === 'roof') { k4((x, k) => up(x, [17, 13, 18, 14][k], [44, 54, 36, 50][k], [7, -6, -9, 5][k], i ? '#7fa9bd' : '#c4e6ea', i ? null : '#7fa9bd')); if (!i) { rect(P, 0, -9, M, 13, '#5a5a70'); seam(P, 0, M, -10, 5, M); seam(P, 0, M, 3, 5, M, 2); } return; }
  // everywhere else a real trap with a golden frame
  k4((x, k) => { up(x, 15, k % 2 ? 50 : 56, k % 2 ? 2 : -1, i ? '#74838b' : '#d5dcda', i ? null : '#74838b'); }); if (!i) { rect(P, 0, -11, M, 15, C.gold); rect(P, 0, -4, M, 8, C.goldS); seam(P, 0, M, -12, 5, M); seam(P, 0, M, 3, 5, M, 2); }
}
// a warning before it
function sign(P, i, t) {
  P.line([[0, 0], [1, -64]], 14, INK, { a: 1, b: 1, v: 0 }); P.line([[0, -3], [1, -62]], 6, C.steel, { a: 1, b: 1, v: 0 }); P.oval(0, 0, 17, 5, { c: '#5a5a70', w: 4.5 }); P.shape([[0, -136, 1], [42, -62, 1], [-42, -62, 1]], { c: '#ffd95a', s: '#e0962f', sd: [-5, -5], w: 7 });
  if (t === 'laser' || t === 'kitchen') P.shape([[6, -114, 1], [-13, -86, 1], [-1, -86, 1], [-6, -68, 1], [14, -95, 1], [2, -95, 1]], { c: INK, w: 0 }); else { P.line([[0, -112], [0, -86]], 10, INK, { a: 1, b: .5, v: 0 }); dot(P, 0, -74, 5, INK); }
}
function crate(P, i, t) {
  const [c, s, l] = { laser: ['#8f9aa6', '#56637a', '#c9d2d0'], vault: ['#8f9aa6', '#56637a', '#c9d2d0'], casino: ['#a8483c', '#662a2c', '#d8785a'] }[t] || [C.wood, C.woodS, C.woodL]; P.box(3, -M + 3, M - 6, M - 6, { c, w: 0, jit: 0 });
  for (let k = 0; k < 4; k++) { const y = -M + 26 + k * 26; P.line([[14, y], [64, y + 1], [114, y - 1]], 4, s, { a: .7, b: .7 }); P.line([[24 + k * 9, y + 9], [44 + k * 9, y + 8]], 3, l); P.line([[70 - k * 5, y + 17], [96 - k * 5, y + 16]], 3, s); }
  const F = (p) => P.shape(p.map((q) => [...q, 1]), { c: l, s: c, sd: [-4, -5], w: 5 }); F([[4, -124], [24, -124], [24, -4], [4, -4]]); F([[104, -124], [124, -124], [124, -4], [104, -4]]); F([[4, -124], [124, -124], [124, -105], [4, -105]]); F([[4, -23], [124, -23], [124, -4], [4, -4]]); for (const x of [14, 114]) for (const y of [-114.5, -13.5]) dot(P, x, y, 3.2, INK);
  P.oval(64, -64, 29, 28, { c: C.cream, w: 5 }); font(P, t === 'kitchen' ? 'FISH' : 'B', 65, -62, t === 'kitchen' ? 21 : 44, C.red, 5);
  P.box(3, -M + 3, M - 6, M - 6, { w: 7, jit: 1 });
}
function wall(P, i, t) {
  const W = .9 * M, [c, s, l, g] = { sewer: ['#93a184', '#52625c', '#bcc8a4', '#2c3b3e'], kitchen: ['#e2dcc6', '#9aa3a8', '#fbf6e4', '#4f6a78'], laser: ['#8f9aa6', '#56637a', '#c9d2d0', '#2a3850'], vault: ['#eeb63e', '#b67c2e', '#ffe59a', '#5a3524'] }[t] || ['#c9714c', '#8a4030', '#e79b6d', '#5b2c26']; rect(P, 0, -M, W, M, g);
  tile(P, 9999, M, () => { for (let r = 0; r < 4; r++) { const y = -M + r * 32; for (const [a, b] of r % 2 ? [[2, 26], [30, 84], [88, 113]] : [[2, 54], [58, 113]]) P.box(a, y + 2, b - a, 28, { c, s, sd: [-5, -5], w: 0, jit: 1.6 }); P.line([[8 + r * 14, y + 8], [22 + r * 14, y + 7]], 3.4, l); } });
  const Z = [[60, -M - 6], [48, -104], [66, -84], [50, -62], [68, -40], [56, -18], [60, 8]].map((q) => [...q, 1]); P.line(Z, i ? 11 : 6.5, INK, { a: 1, b: 1 });
  P.line([[66, -84], [84, -92], [96, -84]], i ? 7 : 4.5); P.line([[50, -62], [30, -54], [18, -62]], i ? 7 : 4.5); P.line([[68, -40], [86, -30], [98, -36]], i ? 6 : 4); if (i) { P.line([[48, -104], [28, -100], [12, -110]], 6.5); P.line([[56, -18], [36, -20], [22, -12]], 6.5); P.shape([[54, -72, 1], [72, -80, 1], [80, -60, 1], [64, -48, 1], [50, -56, 1]], { c: INK, w: 0 }); P.shape([[84, -92, 1], [96, -84, 1], [92, -74, 1], [80, -80, 1]], { c: INK, w: 0 }); }
  for (const x of [3, W - 3]) P.line(curve([[x, -M - 9], [x + (x < 9 ? .8 : -.8), -64], [x, 9]]), 6.5, INK, { a: 1, b: 1, v: 0, raw: 1 });
}
// it swings on a chain: a ham in the kitchen, an iron ball everywhere else
function bag(P, i, t) {
  const top = Math.round(1.42 * M), bot = Math.round(2.38 * M); for (let y = 6, k = 0; y < top - 2; y += 15, k++) k % 2 ? P.line([[0, y - 9], [0, y + 10]], 8, INK, { a: 1, b: 1, v: 0 }) : P.oval(0, y, 6.5, 10.5, { c: null, w: 5 }); P.oval(0, 2, 8, 8, { c: C.steel, s: C.steelS, sd: [-2, -2], w: 5 }); const m = (top + bot) / 2 + 6;
  if (t === 'kitchen') { P.shape([[-9, top - 8, 1], [-13, top + 16], [-40, top + 48], [-46, bot - 40], [-28, bot - 6], [6, bot], [38, bot - 12], [46, bot - 46], [32, top + 44], [12, top + 16], [9, top - 8, 1]], { c: '#d9643c', s: '#8f3a30', sd: [-15, -6], w: 8, in: () => { for (const y of [m - 22, m + 2, m + 26]) P.line([[-54, y], [0, y + 9], [54, y - 3]], 4.5, '#f3e6c6', { a: 1, b: 1, v: .1 }); } }); P.line([[-28, m - 14], [-32, m + 8], [-26, m + 26]], 8, '#f6b28a'); return; }
  P.oval(0, m, 52, 51, { c: '#5a5a70', s: '#32324a', sd: [-15, -12], w: 8 }); P.line([[-32, m - 18], [-22, m - 33], [-6, m - 40]], 8, '#a3a3b8'); P.box(-13, top - 4, 26, 15, { c: C.steel, s: C.steelS, sd: [-5, -3], w: 6 }); for (const q of [-1, 1]) P.shape([[q * 7 - 1, m - 2, 1], [q * 31, m - 17, 1], [q * 29, m + 3], [q * 14, m + 7]], { c: '#ffd95a', w: 5 }); for (const q of [-1, 1]) dot(P, q * 18, m - 1, 4, INK); P.line([[-20, m + 26], [-8, m + 18], [8, m + 18], [20, m + 26]], 6);
}
// what shoots up again and again: slime, fire, steam. In the corridor a beam of light. i: 0 off, 1 it is about to begin, 2 and 3 on
function jet(P, i, t) {
  const H = 1.9 * M, beam = t === 'laser', col = { sewer: ['#a4c745', '#5f8a3e', '#e2f0a0'], kitchen: ['#ff9a35', '#d9482a', '#ffe07a'], roof: ['#f3ecd8', '#b9b3b0', '#ffffff'], street: ['#8fc4d0', '#4f7f96', '#e4f4f0'] }[t] || ['#ff9a35', '#d9482a', '#ffe07a'];
  if (beam) { const T = 2.6 * M; if (i === 1) for (let k = 0; k < 9; k++) P.line([[0, -30 - k * 34], [0, -44 - k * 34]], 5, '#ff8a78', { a: .4, b: .4 }); if (i > 1) { const w = i === 2 ? 13 : 17; P.line([[0, -14], [0, -T + 12]], w + 9, INK, { a: 1, b: 1, v: 0 }); P.line([[0, -14], [0, -T + 12]], w, '#ff4a3c', { a: 1, b: 1, v: 0 }); P.line([[0, -14], [0, -T + 12]], w * .38, '#fff0dc', { a: 1, b: 1, v: 0 }); }
    for (const [y, q] of [[0, -1], [-T, 1]]) { P.shape([[-25, y, 1], [-18, y + q * 20, 1], [18, y + q * 20, 1], [25, y, 1]], { c: C.steel, s: C.steelS, sd: [-8, -4], w: 6.5 }); P.oval(0, y + q * 19, 10, 6, { c: i ? '#ff5a4a' : '#7a2a34', w: 4.5 }); } return; }
  if (i > 1) { const h = i === 2 ? H : H * .93, k = i === 2 ? 1 : -1; P.shape([[-17, -8, 1], [-22, -h * .3], [-15 - 5 * k, -h * .55], [-30, -h * .78], [-14, -h * .9], [-4 * k, -h], [15, -h * .9], [30, -h * .76], [16 - 5 * k, -h * .52], [22, -h * .28], [17, -8, 1]], { c: col[0], s: col[1], sd: [-8, -2], w: 7 }); P.shape([[-7, -14, 1], [-9, -h * .35], [-6 + 4 * k, -h * .62], [2, -h * .8], [7 + 3 * k, -h * .55], [7, -h * .3], [7, -14, 1]], { c: col[2], w: 0 }); for (const [x, y] of [[-34, -h * .62], [36, -h * .5], [-27, -h * .95]]) P.oval(x, y + 5 * k, 6, 7, { c: col[0], w: 4.5 }); }
  if (i === 1) for (const [x, y, r] of [[-10, -24, 6], [6, -36, 8], [12, -20, 5]]) P.oval(x, y, r, r, { c: col[0], w: 4 }); P.shape([[-30, 0, 1], [-25, -15, 1], [25, -15, 1], [30, 0, 1]], { c: '#5a5a70', s: '#32324a', sd: [-8, -4], w: 6.5 }); for (const x of [-12, 0, 12]) P.line([[x, -12], [x, -4]], 4);
}
const font = (P, s, x, y, px, c, o = 9) => { const X = P.x; X.font = `${px}px Krakato, Impact, sans-serif`; X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.lineWidth = o; X.strokeStyle = INK; X.strokeText(s, x, y); X.fillStyle = c; X.fillText(s, x, y); };
// dust of many running feet
function puff(P, i) { P.shape([[-52, 8], [-60, -16], [-40, -38], [-14, -46], [6, -56], [32, -44], [52, -26], [60, -2], [46, 14], [20, 10], [-4, 18], [-30, 12]].map(([x, y]) => [i ? -x : x, y - 14]), { c: '#e6dcc6', s: '#b3a595', sd: [-9, -10], w: 6.5 }); P.line([[-24, -34], [-8, -26], [-10, -14]], 4.5, '#8a7d72'); P.line([[18, -38], [30, -28], [26, -18]], 4.5, '#8a7d72'); }
// the way out of a room
function gate(P, i, t) {
  const L = look(t), w = 1.08 * M, H = 2.75 * M; P.box(-w, -H, w * 2, H, { c: L.p[0], s: L.p[1], sd: [-13, -10], w: 9 }); P.box(-w + 20, -H + 20, w * 2 - 40, H - 20, { c: '#38344a', s: '#24212f', sd: [-9, -7], w: 7 });
  for (const q of [-1, 1]) { const x = q < 0 ? -w + 28 : 5; P.box(x, -H + 28, w - 33, H - 32, { c: L.a, s: L.b, sd: [-10, -6], w: 7 }); P.box(x + 14, -H + 48, w - 61, 100, { c: '#ffd873', s: '#e08a3c', sd: [-8, -7], w: 5.5 }); P.line([[x + 26, -H + 130], [x + 58, -H + 62]], 6, '#fff3b8'); P.box(x + 14, -118, w - 61, 74, { c: L.b, w: 4.5 }); dot(P, -q * -17, -H * .42, 8, INK); dot(P, -q * -17, -H * .42, 4.6, C.gold); }
  P.box(-80, -H - 50, 160, 56, { c: '#2f6a52', s: '#1f4a40', sd: [-6, -5], w: 7.5 }); font(P, t === 'roof' ? 'WAY OUT' : 'EXIT', 0, -H - 20, t === 'roof' ? 32 : 42, '#e8ffd8', 6); P.box(-w - 12, -10, w * 2 + 24, 14, { c: L.e, w: 6 });
}
// a flag that remembers how far you are. i: 1 reached
function check(P, i) {
  P.line([[0, 0], [0, -214]], 15, INK, { a: 1, b: 1, v: 0 }); P.line([[0, -4], [0, -210]], 6.5, C.steel, { a: 1, b: 1, v: 0 }); P.oval(0, -216, 9, 9, { c: C.gold, s: C.goldS, sd: [-2, -3], w: 5 }); const c = i ? [C.gold, C.goldS] : ['#a39aa8', '#6c6478']; P.shape([[4, -204, 1], [48, -210], [100, -196, 1], [82, -170, 1], [98, -140, 1], [48, -150], [4, -142, 1]], { c: c[0], s: c[1], sd: [-5, -12], w: 6.5 }); font(P, 'K', 44, -175, 40, i ? C.red : '#e4dce0', 6); P.oval(0, 0, 21, 6, { c: '#5a5a70', w: 5 });
}
// the thin platforms: three pieces of half a metre. kind: plat, lift, crumble
const thin = (kind) => (P, i, t) => {
  const L = look(t), W = M / 2, a = i === 0 ? 4 : -12, b = i === 2 ? W - 4 : W + 12, X = P.x, col = { plat: L.p, lift: [C.gold, C.goldS, C.goldL], crumble: ['#d99a63', '#94583a', '#f3c48c'] }[kind], h = kind === 'crumble' ? 32 : 38;
  if (kind === 'lift') for (const x of [16, 48]) { P.oval(x, h + 6, 8.5, 8.5, { c: C.steel, s: C.steelS, sd: [-2, -3], w: 5 }); dot(P, x, h + 6, 2.4, INK); }
  X.save(); X.beginPath(); X.roundRect(a, 0, b - a, h, [i === 0 ? 11 : 0, i === 2 ? 11 : 0, i === 2 ? 11 : 0, i === 0 ? 11 : 0]); X.clip(); rect(P, -20, 0, W + 40, h, col[0]); rect(P, -20, h * .62, W + 40, h, col[1]);
  if (kind === 'plat') { rect(P, -20, 0, W + 40, 12, L.a); seam(P, -20, W + 20, 13, 4, W); for (const x of [16, 48]) P.line([[x - 9, 20], [x + 5, 20]], 4, col[2]); seam(P, -20, W + 20, h - 9, 3, W, 1, INK); }
  if (kind === 'lift') { rect(P, -20, 0, W + 40, 9, col[2]); seam(P, -20, W + 20, 10, 4, W); for (const s of [0, 32]) P.shape([[s + 9, 15, 1], [s + 16, 15, 1], [s + 25, 23, 1], [s + 16, 31, 1], [s + 9, 31, 1], [s + 18, 23, 1]], { c: INK, w: 0 }); }
  if (kind === 'crumble') { rect(P, -20, 0, W + 40, 8, col[2]); P.line([[-1, 5], [4, 14], [-2, 22], [3, 36]].map((q) => [...q, 1]), 4.5); P.line([[63, 5], [68, 14], [62, 22], [67, 36]].map((q) => [...q, 1]), 4.5); P.line([[30, 0], [38, 10], [28, 18], [35, 34]].map((q) => [...q, 1]), 6.5, INK, { a: 1, b: .5 }); P.line([[36, 10], [48, 14], [54, 10]].map((q) => [...q, 1]), 4); P.line([[28, 18], [16, 22], [12, 18]].map((q) => [...q, 1]), 4); }
  X.restore(); seam(P, i === 0 ? 12 : a, i === 2 ? W - 12 : b, 1, 6, W); if (kind === 'crumble') { for (const [x, d] of [[10, 9], [32, 4], [52, 11]]) P.shape([[x - 9, h - 4, 1], [x + 9, h - 4, 1], [x + 2, h + d, 1]], { c: col[1], w: 4 }); } seam(P, i === 0 ? 12 : a, i === 2 ? W - 12 : b, h, 6.5, W, 2);
  const end = (x, s) => P.line([[x + s * 11, 1], [x + s * 2, 4], [x, 14], [x, h - 12], [x + s * 2, h - 3], [x + s * 11, h]], 6.5, INK, { a: .9, b: .9, v: .1 }); if (i === 0) end(4, 1); if (i === 2) end(W - 4, -1);
};
// what lies deep under the floor: big blocks
const deep = (P, t, y0) => { const g = look(t), W = 4 * M, H = 2 * M; rect(P, -9, y0, W + 18, H, g.d); tile(P, W, H, () => { for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = k * 128 + (r % 2) * 64 + P.r(-6, 6), y = y0 + r * 64; P.shape(P.j([[x + 6, y + 6], [x + 62, y + 4], [x + 120, y + 7], [x + 122, y + 34], [x + 118, y + 58], [x + 60, y + 60], [x + 7, y + 57], [x + 4, y + 30]], 2.5), { c: g.d, s: g.d2, sd: [-7, -8], w: 4, ink: '#241f2c' }); P.line([[x + 22, y + 15], [x + 48, y + 13]], 4, g.d3); } }); };
function top(P, t, W) {
  const g = look(t); X0(P, W, () => deep(P, t, 0)); rect(P, -9, 0, W + 18, 40, g.b); rect(P, -9, 40, W + 18, 12, '#241f2c');
  tile(P, W, 0, () => { let x = 0; for (const w of [118, 142, 104, 148]) { P.shape(P.j([[x + 3, 1, 1], [x + w - 2, 1, 1], [x + w - 3, 32], [x + w - 6, 41, 1], [x + 6, 41, 1], [x + 3, 28]], 1), { c: g.a, s: g.b, sd: [-4, -13], w: 5.5 }); P.line([[x + 16, 9], [x + w * .5, 8]], 4.5, '#fff6df'); x += w; } });
  rect(P, -9, 40, W + 18, 11, g.e); seam(P, -9, W + 9, 40, 5, W, 1); seam(P, -9, W + 9, 52, 6, W, 3); seam(P, -9, W + 9, 0, 6.5, W);
}
const X0 = (P, W, f) => { P.x.save(); P.x.beginPath(); P.x.rect(-9, 0, W + 18, 3 * M); P.x.clip(); f(); P.x.restore(); };
function groundEnd(P, i, t) {
  const X = P.x, W = .3 * M; X.save(); X.beginPath(); X.rect(4, 0, W, 2 * M + 18); X.clip(); if (i) deep(P, t, 0); else top(P, t, 4 * M); X.restore(); if (!i) { X.clearRect(-9, M, W + 18, 9 * M); }
  const H = i ? 2 * M : M; X.save(); X.beginPath(); X.rect(-9, i ? 0 : -9, W + 18, i ? H : H + 9); X.clip(); X.fillStyle = INK; X.globalAlpha = .28; X.fillRect(5, i ? -9 : 3, 11, H + 18); X.globalAlpha = 1; const a = [], b = []; for (let y = i ? -9 : -3; y <= H + 9; y += 3) { const e = Math.sin(y / M * PI2) * .7, w = 6.5 * (1 + .15 * Math.sin(y / M * PI2 * 2)) / 2; a.push([4 + e - w, y]); b.push([4 + e + w, y]); } P.fill(path(a.concat(b.reverse()))); X.restore();
}
const S = (w, h, ax, ay, n, f) => ({ w, h, ax, ay, n, draw(P, i, t) { P.x.save(); P.x.translate(ax * M, (h - ay) * M); f(P, i, t); P.x.restore(); } });
export const SPRITES = {
  walker: S(1.2, 1.05, .6, .06, 3, walker), spiky: S(1.2, 1.0, .6, .06, 2, spiky), flyer: S(1.2, 1.0, .6, .45, 3, flyer), coin: S(.62, .62, .31, .31, 4, coin), hook: S(.9, 1.2, .45, .45, 2, hook),
  spikes: S(1, .56, 0, .05, 2, spikes), sign: S(.8, 1.2, .4, .06, 1, sign), crate: S(1.1, 1.1, .05, .05, 1, crate), wall: S(.96, 1, .03, 0, 2, wall), bag: S(1, 2.54, .5, 2.45, 1, bag), gate: S(2.5, 3.3, 1.25, .06, 1, gate), check: S(1.1, 1.95, .2, .06, 2, check), puff: S(1.1, .9, .55, .2, 2, puff), jet: S(.8, 2.95, .4, .16, 4, jet), plat: S(.5, .4, 0, .35, 3, thin('plat')), lift: S(.5, .5, 0, .45, 3, thin('lift')), crumble: S(.5, .42, 0, .37, 3, thin('crumble')),
  groundTop: S(4, 1.05, 0, 1, 1, (P, i, t) => top(P, t, 4 * M)), groundFill: S(4, 2, 0, 2, 1, (P, i, t) => deep(P, t, 0)), groundEnd: S(.35, 2.05, .05, 2, 2, groundEnd),
};
const made = {};
// the finished pictures of one thing, drawn once. Needs the font Krakato for the gate
export const sheet = (name, theme) => (made[name + theme] ||= Array.from({ length: SPRITES[name].n }, (_, i) => { const s = SPRITES[name], P = new Pen(Math.round(s.w * M), Math.round(s.h * M), 11 + i); P.x.lineJoin = 'round'; s.draw(P, i, theme); return P.c; }));
