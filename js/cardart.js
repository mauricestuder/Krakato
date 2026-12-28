// The twelve cards, drawn with the same pen as everything else. picture(id) gives a canvas, 400 x 300, that is drawn once.
import { INK, Pen, brush, curve } from './pen.js';
import { CARDS } from './cards.js';
import { frame, tape } from './art.js';
const W = 400, H = 300, CREAM = '#fff6df', T = Math.PI * 2;
const heads = {}, head = (w, s) => (heads[w + s] ||= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL(`../img/${w}-${s}.webp`, import.meta.url); }));
// a head from the pictures. o.turn: degrees, o.flip, o.filter
const put = (P, i, x, y, s, o = {}) => { if (!i) return; const X = P.x; X.save(); X.translate(x, y); X.rotate((o.turn || 0) * T / 360); X.scale(o.flip ? -1 : 1, 1); if (o.filter) X.filter = o.filter; X.drawImage(i, -s / 2, -s / 2, s, s); X.restore(); };
const sky = (P, c, d, seed = 3) => { P.fill([[0, 0], [W, 0], [W, H], [0, H]], c); if (d) P.x.fillStyle = d, P.x.fill(new Path2D(brush([[-30, 215], [200, 190], [430, 225]], 190, { seed, dry: .9, n: 12 }))); };
const star = (P, x, y, r, c, w = 0, n = 5, k = .44) => P.shape(Array.from({ length: n * 2 }, (_, i) => { const t = -T / 4 + i / (n * 2) * T, q = i % 2 ? r * k : r; return [x + Math.cos(t) * q, y + Math.sin(t) * q, 1]; }), { c, w });
const rays = (P, x, y, a, b, n, c) => { for (let i = 0; i < n; i++) { const t = i / n * T + .1, k = T / n * .26; P.fill([[x + Math.cos(t - k * .4) * a, y + Math.sin(t - k * .4) * a], [x + Math.cos(t - k) * b, y + Math.sin(t - k) * b], [x + Math.cos(t + k) * b, y + Math.sin(t + k) * b], [x + Math.cos(t + k * .4) * a, y + Math.sin(t + k * .4) * a]], c); } };
const heart = (P, x, y, s, o = {}) => P.shape([[x, y + s * .95, 1], [x - s * .62, y + s * .38], [x - s * .98, y - s * .12], [x - s * .84, y - s * .62], [x - s * .42, y - s * .74], [x, y - s * .36, 1], [x + s * .42, y - s * .74], [x + s * .84, y - s * .62], [x + s * .98, y - s * .12], [x + s * .62, y + s * .38]], { c: '#e8668f', s: '#a93763', sd: [-s * .12, -s * .1], w: 7, ...o });
// a fist from the side. d: 1 looks to the right
const fist = (P, x, y, k, d, c, s, hi) => {
  const q = (a) => a.map(([u, v, e]) => [x + u * k * d, y + v * k, e]), o = { c, s, sd: [-7 * d, -9], w: 7 };
  P.shape(q([[-150, -34], [-60, -40], [-52, 40], [-150, 34]]), o); P.shape(q([[-66, -58], [-10, -74], [44, -66], [66, -20], [64, 34], [30, 66], [-30, 68], [-70, 48]]), o);
  for (const [i, v] of [-46, -14, 18, 46].entries()) P.shape(q([[24, v - 19], [66, v - 17], [80, v], [66, v + 16], [24, v + 17], [10, v]]), { ...o, w: 6 }); P.shape(q([[-46, -6], [-6, -20], [34, -10], [40, 14], [10, 26], [-36, 24]]), { ...o, w: 6 }); P.line(q([[-34, -52], [-8, -61], [18, -60]]), 6, hi, { a: 0, b: 0, end: .5 }); P.line(q([[-28, 2], [-4, -7], [16, -4]]), 5, hi, { a: 0, b: 0, end: .5 });
};
const drop = (P, x, y, s, o = {}) => P.shape([[x, y - s * 1.25, 1], [x + s * .42, y - s * .35], [x + s * .62, y + s * .28], [x + s * .3, y + s * .78], [x - s * .3, y + s * .78], [x - s * .62, y + s * .28], [x - s * .42, y - s * .35]], { c: '#3d4f7c', s: '#1e2745', sd: [-s * .12, -s * .1], w: 6, ...o });
const flake = (P, x, y, r, w, c) => { for (let i = 0; i < 6; i++) { const t = i / 6 * T + .2, a = [Math.cos(t), Math.sin(t)]; P.line([[x, y], [x + a[0] * r * .5, y + a[1] * r * .5], [x + a[0] * r, y + a[1] * r]], w, c, { a: 1, b: .5 }); for (const s of [-1, 1]) { const u = t + s * .8; P.line([[x + a[0] * r * .55, y + a[1] * r * .55], [x + a[0] * r * .55 + Math.cos(u) * r * .16, y + a[1] * r * .55 + Math.sin(u) * r * .16], [x + a[0] * r * .55 + Math.cos(u) * r * .32, y + a[1] * r * .55 + Math.sin(u) * r * .32]], w * .8, c, { a: 1, b: .4 }); } } };
const ART = {
  async moon(P) {
    sky(P, '#39406e', '#2d325a'); for (const [x, y, r] of [[52, 52, 13], [128, 26, 8], [338, 46, 15], [366, 128, 8], [36, 144, 8], [280, 24, 7]]) star(P, x, y, r, '#f2d27a');
    P.oval(200, 402, 268, 190, { c: '#efe3c2', s: '#c4b08c', sd: [-10, -16], w: 8 }); for (const [x, y, a, b] of [[92, 268, 30, 11], [296, 262, 38, 13], [202, 284, 20, 7]]) P.oval(x, y, a, b, { c: '#c4b08c', s: '#9c8968', sd: [4, 5], w: 5 });
    P.oval(204, 222, 46, 8, { c: '#b7a37f', w: 0 }); P.oval(204, 112, 78, 76, { c: '#8fb7c4', w: 7 }); put(P, await head('quibbo', 'win'), 204, 114, 126, { turn: -9 }); P.x.globalAlpha = .9; P.line([[150, 92], [162, 66], [190, 50]], 9, CREAM, { a: 0, b: 0, end: .5 }); P.line([[146, 116], [146, 108], [148, 102]], 7, CREAM, { a: 0, b: 0, end: .5 }); P.x.globalAlpha = 1; for (const x of [152, 204, 256]) P.line([[x, 206 - Math.abs(x - 204) * .1], [x, 200], [x, 192 - Math.abs(x - 204) * .1]], 7, CREAM, { a: .3, b: .1 });
  },
  async fists(P) { sky(P, '#e9b265', '#dd9a4c'); star(P, 200, 142, 138, '#fff0c4', 7, 11, .62); star(P, 200, 142, 92, '#d9602f', 0, 11, .6); fist(P, 122, 168, 1.12, 1, '#8bb23a', '#547842', '#d6e58a'); fist(P, 284, 128, 1.12, -1, '#4e7a72', '#37485a', '#93b8a4'); },
  async heads(P) {
    sky(P, '#c9d8a4', '#b4c88a'); rays(P, 200, 140, 90, 330, 14, '#dfe9c2'); put(P, await head('glubbok', 'ok'), 200, 138, 330); for (const s of [-1, 1]) for (const [a, b] of [[[[118, 66], [138, 48], [150, 26]], 0], [[[130, 104], [154, 98], [176, 86]], 0]]) P.line(a.map(([x, y]) => [200 + s * x, y]), 9);
    P.x.drawImage(await head('glubbok', 'ok') || P.c, 72, 2, 256, 256); P.line([[334, 58], [352, 40], [362, 18]], 8); P.line([[344, 92], [366, 86], [386, 74]], 8); P.line([[66, 58], [48, 40], [38, 18]], 8); P.line([[56, 92], [34, 86], [14, 74]], 8);
  },
  async ice(P) {
    sky(P, '#c4dfe6'); flake(P, 66, 66, 40, 8, CREAM); flake(P, 344, 52, 28, 7, CREAM); flake(P, 292, 132, 15, 5, CREAM); P.shape([[-20, 196], [120, 186], [270, 194], [430, 184], [430, 330], [-20, 330]], { c: '#8fc0d2', s: '#5f97b2', sd: [0, -26], w: 8 });
    for (const [x, y, l] of [[24, 232, 82], [196, 222, 60], [300, 252, 74], [110, 272, 110]]) P.line([[x, y + 4], [x + l * .5, y], [x + l, y - 3]], 8, '#e6f5f7', { a: 0, b: 0, end: .5 }); P.oval(222, 232, 72, 9, { c: '#5f97b2', w: 0 }); put(P, await head('rukko', 'hurt'), 224, 146, 164, { turn: 21 }); for (const [y, a, b] of [[104, 22, 122], [142, 6, 112], [182, 34, 128]]) P.line([[a, y], [(a + b) / 2, y - 3], [b, y - 1]], 9, INK, { a: 0, b: .4, end: .5 });
  },
  async wind(P) {
    sky(P, '#8fa3b5', '#7b90a5'); P.shape([[-24, 96], [6, 50], [64, 34], [112, 58], [134, 100], [118, 148], [68, 168], [10, 158], [-24, 130]], { c: '#eef0ea', s: '#b7c1c6', sd: [-10, -14], w: 8 }); P.line([[50, 88], [60, 79], [72, 86]], 7); P.line([[88, 86], [97, 78], [108, 86]], 7); P.oval(114, 118, 13, 15, { c: '#1a1613', w: 0 }); P.oval(76, 118, 14, 8, { c: '#eab0a4', w: 0 });
    const swirl = (y, l, r) => { const p = [[142, y]]; for (let i = 1; i < 5; i++) p.push([142 + l * i / 4, y + Math.sin(i * 1.4) * 5]); for (let i = 1; i <= 9; i++) { const t = T / 4 - i * .62, q = r * (1 - i * .066); p.push([142 + l + Math.cos(t) * q, y - r + Math.sin(t) * q]); } return p; };
    for (const [y, l, r] of [[104, 178, 34], [142, 122, -28], [174, 196, -30]]) { P.line(swirl(y, l, r), 17, INK, { a: .1, b: .2 }); P.line(swirl(y, l, r), 8, CREAM, { a: 0, b: 0 }); }
    for (const [x, y, r, c, s] of [[60, 226, .5, '#d9602f', '#9c3f24'], [158, 252, -.4, '#f2bf4b', '#b9762a'], [246, 256, .9, '#d9602f', '#9c3f24'], [346, 90, -.7, '#f2bf4b', '#b9762a'], [366, 236, .2, '#8bb23a', '#547842']]) { const C = Math.cos(r), S = Math.sin(r), q = (u, v, e) => [x + u * C - v * S, y + u * S + v * C, e]; P.shape([q(-26, 0, 1), q(-8, -13), q(14, -10), q(28, 0, 1), q(12, 11), q(-8, 12)], { c, s, sd: [-3, -5], w: 5 }); P.line([q(-36, 1), q(0, 0), q(20, 0)], 4); }
  },
  async sketch(P) {
    P.fill([[0, 0], [W, 0], [W, H], [0, H]], '#fbf5e8'); P.x.globalAlpha = .55; for (let i = 0; i < 14; i++) P.line([[-5, 14 + i * 22], [200, 13 + i * 22], [405, 15 + i * 22]], 1.6, '#a9c0cc', { a: 1, b: 1 }); P.x.globalAlpha = 1; P.hatch(96, 210, 190, 60, { g: 10, c: '#a59b90', w: 3, len: 46, dir: -52 }); put(P, await head('quibbo', 'ok'), 176, 172, 262, { filter: 'grayscale(1) brightness(2.1) contrast(1.6)' });
    P.x.save(); P.x.translate(300, 214); P.x.rotate(.86); P.shape([[-104, 0, 1], [-62, -19, 1], [-62, 19, 1]], { c: '#f3dcb0', s: '#d3b27c', sd: [0, -9], w: 6 }); P.fill([[-104, 0], [-84, -9], [-84, 9]], INK); P.box(-62, -19, 128, 38, { c: '#f2bf4b', s: '#c98a2c', sd: [0, -14], w: 6 }); P.box(66, -20, 16, 40, { c: '#c9c4ba', s: '#8f8a80', sd: [0, -14], w: 6 }); P.box(82, -19, 30, 38, { c: '#e08a92', s: '#a9545f', sd: [0, -14], w: 6 }); P.x.restore();
  },
  async life(P) { sky(P, '#f3cfd3', '#eabcc4'); rays(P, 200, 146, 100, 340, 12, '#fbe4e2'); heart(P, 200, 142, 104, { w: 9 }); P.line([[134, 92], [150, 74], [174, 72]], 13, '#ffd5df', { a: 0, b: 0, end: .5 }); P.line([[128, 120], [127, 112], [128, 106]], 10, '#ffd5df', { a: 0, b: 0, end: .5 }); P.shape([[184, 98, 1], [218, 98, 1], [218, 126, 1], [246, 126, 1], [246, 160, 1], [218, 160, 1], [218, 188, 1], [184, 188, 1], [184, 160, 1], [156, 160, 1], [156, 126, 1], [184, 126, 1]], { c: CREAM, w: 7 }); for (const [x, y, s] of [[54, 66, 24], [342, 62, 29], [70, 232, 19], [350, 226, 22]]) heart(P, x, y, s, { w: 5 }); },
  async power(P) { sky(P, '#5a3f7c', '#4a3268'); rays(P, 200, 150, 40, 360, 16, '#f2bf4b'); star(P, 200, 150, 130, '#d9602f', 7, 12, .7); P.shape([[222, 14, 1], [118, 164, 1], [184, 166, 1], [152, 288, 1], [288, 120, 1], [214, 122, 1], [266, 26, 1]], { c: '#ffe07a', s: '#f2a33c', sd: [-12, -8], w: 10 }); P.line([[222, 40], [186, 94], [152, 144]], 8, CREAM, { a: 0, b: 0, end: .5 }); },
  async fast(P) {
    sky(P, '#e07a4a', '#d2663a'); for (const [y, a, b, w] of [[34, 10, 190, 9], [78, -5, 96, 12], [120, 16, 82, 8], [180, 2, 78, 10], [222, -5, 112, 12], [264, 22, 214, 9]]) P.line([[a, y], [(a + b) / 2, y - 2], [b, y]], w, CREAM, { a: 0, b: .1, end: .5 });
    for (const x of [96, 218]) { P.shape([[x, 58, 1], [x + 138, 150, 1], [x, 244, 1], [x + 22, 150]], { c: '#ffe07a', s: '#e59a34', sd: [-10, -14], w: 10 }); P.line([[x + 26, 92], [x + 56, 112], [x + 84, 132]], 8, CREAM, { a: 0, b: 0, end: .5 }); }
  },
  async dark(P) {
    P.fill([[0, 0], [W, 0], [W, H], [0, H]], '#1d1a26'); P.x.fillStyle = '#292436'; P.x.fill(new Path2D(brush([[-20, 60], [200, 90], [420, 50]], 150, { seed: 4, dry: 1.3, n: 11 }))); P.fill(curve([[218, 92, 1], [262, 74, 1], [356, 262, 1], [228, 278], [108, 268, 1]], true), '#f4dc90'); P.fill(curve([[226, 100, 1], [250, 90, 1], [308, 262, 1], [230, 270], [158, 266, 1]], true), '#fff3c6'); P.oval(232, 268, 122, 17, { c: '#fff3c6', w: 5 });
    P.line([[214, -6], [224, 22], [230, 48]], 7); P.line([[214, -6], [224, 22], [230, 48]], 3, '#8f8a80', { a: 1, b: 1 }); P.shape([[216, 48, 1], [246, 38, 1], [284, 74, 1], [200, 106, 1]], { c: '#d9602f', s: '#8c3420', sd: [-8, -6], w: 7 }); P.oval(246, 92, 17, 14, { c: '#ffe07a', w: 6 }); put(P, await head('rukko', 'tired'), 232, 206, 112); for (const [x, y] of [[52, 170], [340, 116], [82, 74]]) for (const s of [-1, 1]) { P.oval(x + s * 15, y, 11, 13, { c: '#ffe9a8', w: 0 }); P.oval(x + s * 15 + 3, y + 1, 4, 8, { c: '#1a1613', w: 0 }); }
  },
  async rain(P) {
    sky(P, '#dcd3c2', '#cfc4b0'); P.oval(204, 262, 118, 21, { c: '#1e2745', w: 0 }); for (const [x, y, a] of [[70, 252, 15], [340, 268, 18], [112, 284, 9]]) P.oval(x, y, a, a * .42, { c: '#1e2745', w: 0 }); drop(P, 204, 144, 92, { w: 9 }); P.line([[166, 154], [164, 128], [180, 96]], 13, '#a9b9e0', { a: 0, b: 0, end: .5 }); P.line([[172, 184], [168, 178], [167, 172]], 10, '#a9b9e0', { a: 0, b: 0, end: .5 }); drop(P, 62, 96, 34); drop(P, 342, 72, 40); drop(P, 324, 192, 20);
    for (const x of [62, 342]) for (const s of [-10, 10]) P.line([[x + s, x === 62 ? 34 : 4], [x + s, x === 62 ? 24 : -6], [x + s, x === 62 ? 14 : -20]], 5); for (const s of [-1, 1]) P.line([[204 + s * 96, 240], [204 + s * 122, 224], [204 + s * 134, 200]], 8, '#1e2745', { a: .6, b: 0 });
  },
  async eraser(P) {
    sky(P, '#e6b878', '#d99f5c'); P.oval(300, 80, 44, 42, { c: '#d9602f', s: '#a63f22', sd: [-8, -8], w: 6 }); P.shape([[228, 232], [270, 150, 1], [312, 196], [344, 138, 1], [430, 240], [430, 320], [200, 320]], { c: '#8f7aa3', s: '#5d4d70', sd: [-12, -10], w: 7 });
    P.x.fillStyle = '#fffaf0'; P.x.fill(new Path2D(brush([[-40, 90], [90, 70], [226, 96]], 150, { seed: 5, dry: .5, n: 9 }))); P.x.fill(new Path2D(brush([[-40, 220], [90, 232], [250, 214]], 170, { seed: 8, dry: .5, n: 9 })));
    P.x.save(); P.x.translate(196, 150); P.x.rotate(-.52); P.box(-84, -40, 100, 80, { c: '#ef9aa4', s: '#b8606e', sd: [-6, -22], w: 8 }); P.box(16, -42, 82, 84, { c: '#6fa9bd', s: '#417a92', sd: [-6, -22], w: 8 }); P.line([[-70, -26], [-40, -29], [-8, -27]], 7, '#ffd9dc', { a: 0, b: 0, end: .5 }); P.line([[30, -28], [54, -30], [82, -28]], 7, '#c4e2ea', { a: 0, b: 0, end: .5 }); P.x.restore();
    for (const [x, y, a] of [[70, 262, .3], [112, 244, -.5], [148, 270, .9], [44, 226, -.2], [180, 252, .2], [92, 284, -.7]]) P.line([[x - 9, y - a * 7], [x, y + 3], [x + 9, y + a * 7]], 8, '#b8606e', { a: .5, b: .4 }); for (const s of [0, 1]) P.line([[88 - s * 22, 60 + s * 26], [70 - s * 20, 84 + s * 22], [64 - s * 18, 112 + s * 18]], 7);
  },
};
const done = {};
export const picture = (id) => (done[id] ||= (async () => { const P = new Pen(W, H, 9); P.lw = 7; P.x.beginPath(); P.x.rect(0, 0, W, H); P.x.clip(); await ART[id](P); return P.c; })());
// a card as part of a page. The picture comes a moment later
export function cardOf(id, cls = '') {
  const o = document.createElement('div'), C = CARDS[id]; o.className = 'rulecard ' + cls; o.innerHTML = `${frame(300, 330, { w: 6, seed: 5 + id.length, j: 5 })}<span class="pic"></span><b>${C.name}</b><p>${C.text}</p>`; if (cls.includes('taped')) o.insertAdjacentHTML('beforeend', tape(4));
  picture(id).then((c) => { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); o.querySelector('.pic').append(k); }); return o;
}

