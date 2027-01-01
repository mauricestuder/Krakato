// What you see of a comic fight: the past as figures in blue and red pencil, the page that fills up, and the finished page to keep.
import * as THREE from 'three';
import { COMIC } from './comic.js'; import { WHO } from './data.js'; import { COL } from './art.js'; import { rnd } from './pen.js';
const INK = '#1a1613', PAPER = '#f5eee3', PEN = ['#4f8fe0', '#ee6257'], W = 1600, H = 900, $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
// where the panels are on the page, in hundredths of its size. They have the shape of the screen, so the fight can come out of them and go back
const S = .435, CELL = [[.045, .085], [.52, .085], [.045, .535], [.52, .535]], calm = matchMedia('(prefers-reduced-motion: reduce)');
const TIPS = ['Remember this: <b>everything you do now comes back</b> in the next panel.', '<b style="color:#3f74b8">Blue</b> is your past, <b style="color:#c4463a">red</b> is theirs. Their hits are real!', 'Hit a <b style="color:#c4463a">red</b> one to rub it out for a moment.', 'Last panel: everybody is here!'];
export const tipOf = (n) => TIPS[n - 1];
const pool = {};        // figures are heavy, so they are made once and used in every fight
export class ComicView {
  // make: builds a new figure of a fighter
  constructor(f, o) { Object.assign(this, o); this.f = f; this.luck = Math.floor(Math.random() * 3); this.q = []; this.shots = []; this.best = 0; this.want = 0; this.tick = 0; this.used = {}; this.hudTag(); }
  hudTag() { const h = this.hud.o; h.classList.add('comic'); this.tag = $(`<div class="strip" aria-label="Panel 1 of 4">${'<i></i>'.repeat(COMIC.panels)}</div>`); h.append(this.tag); this.mark(); }
  mark() { const n = this.f.comic.panel; this.tag.setAttribute('aria-label', `Panel ${n} of ${COMIC.panels}`); [...this.tag.children].forEach((e, i) => { e.className = i < n - 1 ? 'done' : i === n - 1 ? 'now' : ''; }); }
  figure(w, i) {
    const key = w + i, n = this.used[key] = (this.used[key] || 0) + 1, list = pool[key] ||= []; if (list.length < n) { const q = this.make(w); q.fig.m.u.paint.value = 0; q.fig.m.u.pen.value.setStyle(PEN[i], THREE.LinearSRGBColorSpace); q.fig.m.u.sweep.value.set(-99, 1); q.fig.m.u.line.value *= .7; q.o.traverse((m) => { const u = m.material?.uniforms; if (u?.pen) { u.pen = q.fig.m.u.pen; u.paint = q.fig.m.u.paint; u.sweep = q.fig.m.u.sweep; } }); q.fig.dry = false; list.push(q); } return list[n - 1];
  }
  // a new panel: the figures of the one before join in
  next() {
    for (const g of this.f.comic.ghosts.slice(this.q.length)) { const q = this.figure(g.p.who, g.i); q.g = g; this.scene.add(q.o); this.q.push(q); } this.fx.more(2 + this.q.length);
    this.q.forEach((q, i) => { q.reset(); q.o.visible = false; q.o.position.z = -.42 - .13 * (i >> 1); q.foe = this.q[i ^ 1]; q.was = false; }); this.best = 0; this.want = 0; this.mark();
  }
  step() {
    const f = this.f; this.tick++; for (const q of this.q) { const g = q.g, on = f.phase === 'fight' && g.on && !(g.gone > 0); if (on && !q.was) { q.reset(); q.x = g.p.x; q.y = g.p.y; this.fx.dust(g.p.x, .7); } q.was = on; if (!on) { q.o.visible = false; continue; } q.update(g.p, f, this.f.comic.ghosts[this.q.indexOf(q) ^ 1].p, 1 / 60); }
    if (f.phase === 'fight' && !this.shots[f.comic.panel - 1] && f.comic.n === 150) this.want = 1;
  }
  // like an animation on paper: a new drawing only 15 times a second. That looks drawn by hand, and is easy for the computer
  draw(dt) { this.old = (this.old || 0) + dt; const now = this.old > 1 / 16; this.q.forEach((q, i) => { if (!q.was) { this.fx.rocks[2 + i].o.visible = this.fx.waves[2 + i].visible = false; this.fx.strings[2 + i].hide(); return; } if (now || !q.o.visible) { q.o.visible = true; q.draw(1, this.old); } this.fx.follow(2 + i, q, q.g.p); }); if (now) this.old = 0; }
  // the best moment of every panel goes onto the page
  moment(e) { const v = e.dmg * (e.ko ? 9 : 1) * (e.past ? 1.5 : 1) * (e.counter ? 1.3 : 1); if (v <= this.best) return; this.best = v; this.want = e.ko ? 3 : 6; this.why = e; }
  // closer to where it happens, as in a real comic. The first picture of a fight shows everything
  shot(canvas, cam) {
    if (!this.want || --this.want) return; const c = document.createElement('canvas'), x = c.getContext('2d'), a = canvas.width / canvas.height, r = W / H; c.width = 1120; c.height = 630; const e = this.why, z = e ? [.62, .74, .66, .82][this.f.comic.panel - 1] : 1, w = (a > r ? canvas.height * r : canvas.width) * z, h = w / r, v = new THREE.Vector3(e?.x ?? 0, (e?.y ?? 1) * .6 + .5, 0).project(cam), at = (p, full, part) => Math.max(0, Math.min(full - part, p * full - part / 2)), X = e ? at(v.x / 2 + .5, canvas.width, w) : (canvas.width - w) / 2, Y = e ? at(.5 - v.y / 2, canvas.height, h) : (canvas.height - h) / 2; x.drawImage(canvas, X, Y, w, h, 0, 0, 1120, 630); this.shots[this.f.comic.panel - 1] = { c, e: this.why, n: this.f.comic.panel }; this.why = null;
  }
  say(s) {
    const e = s?.e, f = this.f, N = (i) => WHO[f.p[i].who].name, a = e && N(e.i), b = e && N(1 - e.i), one = (...l) => l[(s.n + this.luck) % l.length]; if (!s) return ''; if (!e) return s.n === 1 ? 'It begins...' : 'Who moves first?';
    if (e.ko) return e.past ? `${a}'s past ends it!` : one(`${a} ends it!`, `And that was it, ${b}.`, `The last word: ${a}.`); if (e.past) return one(`${a} from panel ${e.panel} is back!`, `That came from panel ${e.panel}!`, `${b} forgot about panel ${e.panel}.`); if (e.counter) return one(`${a} was faster.`, `Too slow, ${b}!`, `${a} saw that coming.`); if (e.act === 'throw') return one('And up we go!', `${b} learns to fly.`, `${a} takes out the trash.`); return one('That one hurt.', `${a} does not hold back.`, 'Right on the spot!');
  }
  // the page: paper, frames, pictures, words
  page(end) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), R = rnd(5), f = this.f; c.width = W; c.height = H; x.fillStyle = PAPER; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(120,96,60,.05)'; for (let i = 0; i < 900; i++) x.fillRect(R() * W, R() * H, 2 + R() * 3, 1);
    x.textBaseline = 'middle'; x.font = '40px Krakato'; x.textAlign = 'left'; const t = [[WHO[f.p[0].who].name, COL[f.p[0].who]], [' vs ', INK], [WHO[f.p[1].who].name, COL[f.p[1].who]]]; let tx = W * .045; for (const [s, k] of t) { x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = INK; if (k !== INK) x.strokeText(s, tx, 40); x.fillStyle = k; x.fillText(s, tx, 40); tx += x.measureText(s).width; } x.textAlign = 'right'; x.fillStyle = INK; x.font = '30px Mansalva'; x.fillText(end || 'Krakato', W * .955, 42);
    CELL.forEach(([a, b], i) => {
      const X = a * W, Y = b * H, w = S * W, h = S * H - 8, s = this.shots[i], j = () => (R() - .5) * 7, P = [[X + j(), Y + j()], [X + w + j(), Y + j()], [X + w + j(), Y + h + j()], [X + j(), Y + h + j()]], path = () => { x.beginPath(); P.forEach((p, k) => (k ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); };
      x.save(); path(); x.clip(); x.fillStyle = s ? '#fff' : '#ece2d0'; x.fillRect(X - 9, Y - 9, w + 18, h + 18); if (s) x.drawImage(s.c, X - 4, Y - 4, w + 8, h + 8); x.restore(); path(); x.lineJoin = 'miter'; x.strokeStyle = INK; x.lineWidth = s ? 9 : 4; x.stroke(); if (!s) { x.fillStyle = '#b9a98e'; x.font = '90px Krakato'; x.textAlign = 'center'; x.fillText(i + 1, X + w / 2, Y + h / 2); return; }
      const say = this.say(s); x.font = '27px Mansalva'; const tw = x.measureText(say).width + 34, low = i % 2, bx = low ? X + w - tw - 14 : X + 14, by = low ? Y + h - 58 : Y + 14; x.fillStyle = '#fbe08a'; x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(bx + 3, by); x.lineTo(bx + tw, by + 3); x.lineTo(bx + tw - 4, by + 46); x.lineTo(bx, by + 43); x.closePath(); x.fill(); x.stroke(); x.fillStyle = INK; x.textAlign = 'left'; x.fillText(say, bx + 17, by + 25);
      if (!s.e) return; const word = s.e.ko ? 'K.O.' : s.e.act === 'throw' ? 'WHOOSH!' : ['KRAK!', 'BAM!', 'THWACK!', 'POW!'][(i + this.luck) % 4]; x.save(); x.translate(low ? X + 34 : X + w - 34, low ? Y + 78 : Y + h - 44); x.rotate(low ? -.12 : -.09); x.font = `${s.e.ko ? 104 : 74}px Krakato`; x.textAlign = low ? 'left' : 'right'; x.lineJoin = 'round'; x.lineWidth = 20; x.strokeStyle = INK; x.strokeText(word, 0, 0); x.fillStyle = s.e.ko ? '#f2bf4b' : s.e.past ? PEN[s.e.i] : '#f2bf4b'; x.fillText(word, 0, 0); x.restore();
    }); return c;
  }
  // between two panels: the fight shrinks into its place on the page, and comes out of the next one
  flip(n) {
    this.sheet?.remove(); const o = this.sheet = $('<div class="comicpage"></div>'), c = this.page(), into = (i) => { const [a, b] = CELL[i], k = 1 / S; return `translate(${(.5 - a - S / 2) * k * 100}%, ${(.5 - b - S / 2) * k * 100}%) scale(${k})`; }; o.append(c); document.body.append(o); c.style.transform = calm.matches ? 'none' : into(n - 2); void c.offsetWidth; c.style.transition = 'transform .5s cubic-bezier(.3,.9,.3,1)'; c.style.transform = 'none';
    setTimeout(() => { if (calm.matches) return; c.style.transition = 'transform .42s cubic-bezier(.7,0,.8,.4)'; c.style.transform = into(n - 1); }, 1250); setTimeout(() => o.classList.add('off'), 1640); setTimeout(() => o.remove(), 1900);
  }
  // the finished page. done: what comes after it
  finish(text, done) {
    const c = this.page(text), o = this.sheet = $(`<div class="comicpage end" role="dialog" aria-label="Your comic page"><div class="do"><button data-k="save">Save as a picture</button><button data-k="on">Go on</button></div></div>`); o.prepend(c); document.body.append(o); const close = () => { if (!o.isConnected) return; removeEventListener('keydown', key, true); o.remove(); done(); }, B = [...o.querySelectorAll('button')];
    const save = () => c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'krakato-comic.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }), t0 = performance.now(), key = (e) => { if (!o.isConnected) return removeEventListener('keydown', key, true); e.stopImmediatePropagation(); if (['Enter', 'Space', 'NumpadEnter', 'Escape'].includes(e.code)) e.preventDefault(); if (e.repeat || performance.now() - t0 < 500) return; if (e.code === 'Escape') return close(); if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) return B[document.activeElement === B[0] ? 1 : 0].focus(); if (['Enter', 'Space', 'NumpadEnter'].includes(e.code)) (document.activeElement === B[0] ? save : close)(); };
    B[0].onclick = save; B[1].onclick = close; addEventListener('keydown', key, true); B[1].focus();
  }
  hide() { for (const q of this.q) { q.o.visible = false; q.was = false; } for (let i = 2; i < this.fx.rocks.length; i++) { this.fx.rocks[i].o.visible = this.fx.waves[i].visible = false; this.fx.strings[i].hide(); this.fx.trails[i].p.length = 0; this.fx.trails[i].draw(); } }
  end() { this.hide(); this.sheet?.remove(); this.tag.remove(); this.hud.o.classList.remove('comic'); for (const q of this.q) { this.scene.remove(q.o); q.foe = null; } this.q = []; }
}
