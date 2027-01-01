// What you see during a fight: health bars, heads, clock, combos, big words. The words are real text, the bars are painted.
import { INK, brush, rnd, stroke, curve } from './pen.js';
import { COL, blot, disc, frame, key, medal, power, swash } from './art.js';
import { WHO, RULE } from './data.js'; import { CARDS } from './cards.js'; import { ARMS } from './arms.js'; import { cardOf, picture } from './cardart.js'; import { cap, caps, fixed, job } from './keys.js'; import { step1 } from './trainer.js';
const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; }, W = 370, H = 90, A = 12, B = 352, clamp = (x) => Math.max(0, Math.min(1, x));
const SHADE = { quibbo: ['#e9a63f', '#c97a2c', '#f8d284'], glubbok: ['#8bb23a', '#547842', '#cfe07a'], rukko: ['#d6588c', '#96345f', '#f4adc8'], quibbo2: ['#8f74d6', '#5d4699', '#cdbcf6'], glubbok2: ['#a77bd8', '#6a4a9c', '#dcc6f6'], rukko2: ['#5aa6d0', '#336f96', '#b5dcf0'], twizzy: ['#4f8fc0', '#2c5584', '#a9d8ee'], twizzy2: ['#d0616f', '#8c3446', '#f3b4b8'], guard: ['#6d92d4', '#3d5a9c', '#b4ccf2'], don: ['#efb63a', '#b9762a', '#ffe89a'] };
// one painted bar. It starts at the head and gets shorter towards it
class Bar {
  constructor(cv, who, flip) {
    this.cv = cv; this.x = cv.getContext('2d'); this.flip = flip; this.c = SHADE[who]; const y = 25, line = [[A, y + 2], [(A + B) / 2, y - 1], [B, y + 1]], P = (d) => new Path2D(d), s = flip ? 31 : 17;
    this.ink = P(brush([[A - 6, y + 2], [(A + B) / 2, y - 1], [B + 8, y + 1]], 37, { seed: s, dry: .25, n: 9 })); this.in = P(brush(line, 25, { seed: s + 1, dry: .12, n: 7 })); this.low = P(stroke([[A, y + 11], [(A + B) / 2, y + 8], [B, y + 10]], 13, { a: 1, b: 1, seed: s, v: .3 })); this.hi = P(stroke(curve([[A + 14, y - 5], [A + 120, y - 8], [A + 230, y - 7]]), 4.5, { a: .1, b: .1, seed: s })); this.pencil = P(Array.from({ length: 58 }, (_, i) => stroke([[A + i * 6, y + 12], [A + i * 6 + 5, y], [A + i * 6 + 9, y - 11]], 1.5, { a: .4, b: .2, seed: i })).join(''));
    const R = rnd(s); this.jag = Array.from({ length: 9 }, (_, i) => (i % 2 ? 1 : -1) * (2 + R() * 5)); this.R = R; this.hp = this.lag = 1; this.wait = 0; this.bits = []; this.dirty = true; this.size();
  }
  size() { const b = this.cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); this.cv.width = Math.max(1, Math.round(b.width * k)); this.cv.height = Math.max(1, Math.round(b.height * k)); this.dirty = true; }
  full() { this.hp = this.lag = 1; this.bits.length = 0; this.dirty = true; }
  set(v) { if (v === this.hp) return; if (v < this.hp - .012) { const a = A + (B - A) * v, w = (B - A) * (this.hp - v), n = Math.min(9, 2 + Math.round(w / 7)); for (let i = 0; i < n; i++) { const r = 4 + this.R() * 6, p = Array.from({ length: 5 }, (_, k) => { const t = k / 5 * 6.283 + this.R() * .8; return [Math.cos(t) * r * (.6 + this.R() * .7), Math.sin(t) * r * (.6 + this.R() * .7)]; }); this.bits.push({ p, x: a + this.R() * w, y: 16 + this.R() * 18, vx: (this.R() - .2) * 70, vy: -30 - this.R() * 60, a: 0, va: (this.R() - .5) * 14, t: 0, c: this.R() > .35 ? 0 : 1 }); } this.wait = .5; } this.hp = v; if (v > this.lag) this.lag = v; this.dirty = true; }
  edge(v) { const x = this.x, e = A + (B - A) * v; x.beginPath(); x.moveTo(-20, -9); x.lineTo(e, -9); this.jag.forEach((j, i) => x.lineTo(e + (v > .995 ? 30 : j * Math.min(1, v * 12)), 4 + i * 5)); x.lineTo(-20, 60); x.closePath(); x.clip(); }
  draw(dt, t) {
    if (this.wait > 0) this.wait -= dt; else if (this.lag > this.hp) { this.lag = Math.max(this.hp, this.lag - dt * .7); this.dirty = true; } for (const b of this.bits) { b.t += dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; } if (this.bits.length) { this.bits = this.bits.filter((b) => b.t < .75 && b.y < H + 12); this.dirty = true; } const low = this.hp > 0 && this.hp < .25; if (low) this.dirty = true;
    if (!this.dirty) return; this.dirty = false; const x = this.x, k = this.cv.width / W; x.setTransform(this.flip ? -k : k, 0, 0, k, this.flip ? this.cv.width : 0, 0); x.clearRect(0, 0, W, H); x.fillStyle = INK; x.fill(this.ink); x.fillStyle = '#f1e5cf'; x.fill(this.in); x.save(); x.clip(this.in); x.fillStyle = '#c3b299'; x.fill(this.pencil);
    if (this.lag > this.hp + .002) { x.save(); this.edge(this.lag); x.fillStyle = this.wait > .4 ? '#fff6df' : '#b5452f'; x.fill(this.in); x.restore(); }
    if (this.hp > 0) { const c = low && Math.sin(t * 9) > .1 ? ['#d9502f', '#a83a26', '#f3a06c'] : this.c; x.save(); this.edge(this.hp + .012); x.fillStyle = INK; x.fillRect(0, 0, W, 60); x.restore(); x.save(); this.edge(this.hp); x.fillStyle = c[0]; x.fill(this.in); x.fillStyle = c[1]; x.fill(this.low); x.fillStyle = c[2]; x.fill(this.hi); x.restore(); } x.restore();
    for (const b of this.bits) { x.save(); x.translate(b.x, b.y); x.rotate(b.a); x.beginPath(); b.p.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); x.fillStyle = this.c[b.c]; x.strokeStyle = INK; x.lineWidth = 2.4; x.lineJoin = 'round'; x.stroke(); x.fill(); x.restore(); }
  }
}
export class Hud {
  constructor(root) { this.o = root; this.t = 0; addEventListener('resize', () => this.bars?.forEach((b) => b.size())); }
  // the keys of the friend do not come
  waits(on) { if (on === !!this.slow) return; this.slow?.remove(); this.slow = null; if (on) { const d = this.slow = document.createElement('p'); d.className = 'slow'; d.setAttribute('role', 'status'); d.textContent = 'Waiting for your friend'; this.o.append(d); } }
  start(f, o = {}) {
    this.slow = null;
    this.f = f; this.train = o.train; this.o.hidden = false; const side = (i) => { const w = f.p[i].who, c = f.p[i].cast, pic = c?.face || w; return `<div class="side ${i ? 'r' : 'l'}"><canvas></canvas><div class="face ${c?.two ? 'two-' + w : ''}">${disc(i ? '#c9d6a2' : '#c9d6a2')}${['ok', 'hurt', 'tired', 'win'].map((s) => `<img src="img/${pic}-${s}.webp" class="${s}" alt="">`).join('')}</div><div class="name co" style="color:${c?.color || COL[w]}">${c?.name || WHO[w].name}${o.net && i === o.me ? '<em>You</em>' : ''}</div><div class="power">${power(i + 3)}<b class="co">${i !== (o.me || 0) || o.watch ? '' : cap('su')}Super!</b></div><div class="wins${f.need > 3 ? ' many' : ''}"></div></div>`; };
    this.o.innerHTML = side(0) + side(1) + `<div class="clock">${blot()}<b></b></div><div class="combo co l"></div><div class="combo co r"></div><div class="say"></div>`; const q = (s) => [...this.o.querySelectorAll(s)];
    this.bars = q('.side canvas').map((c, i) => new Bar(c, f.p[i].cast?.look || f.p[i].who, !!i)); this.faces = q('.face'); this.wins = q('.wins'); this.power = q('.power'); this.pw = [-1, -1]; this.combos = q('.combo'); this.clock = q('.clock')[0]; this.num = q('.clock b')[0]; this.mood = ['', '']; this.hurt = [0, 0]; this.ct = [0, 0]; this.sec = null; this.words = q('.say')[0]; this.round();
  }
  round() { this.bars.forEach((b) => b.full()); this.wins.forEach((w, i) => { w.innerHTML = this.train ? '' : Array.from({ length: Math.max(this.f.need, this.f.p[i].wins) }, (_, k) => medal(k < this.f.p[i].wins ? COL.yellow : null)).join(''); }); this.combos.forEach((c) => c.classList.remove('on')); this.hurt = [0, 0]; }
  face(i, s) { if (this.mood[i] === s) return; this.mood[i] = s; for (const m of this.faces[i].querySelectorAll('img')) m.classList.toggle('on', m.classList.contains(s)); }
  hit(e) {
    this.ouch(1 - e.i, e.w); const C = this.combos[e.i];
    const big = e.counter && e.w > 1; if (e.combo > 1 || big || this.train) { this.ct[e.i] = e.combo > 1 ? 1.3 : .8; C.innerHTML = `<b>${e.combo > 1 ? e.combo : big ? 'Counter!' : Math.round(e.dmg)}</b> <small>${e.combo > 1 ? 'hits' : big ? '' : 'damage'}</small>`; C.classList.add('on'); C.classList.remove('pop'); void C.offsetWidth; C.classList.add('pop'); }
  }
  ouch(v, w) { const F = this.faces[v]; this.hurt[v] = .3 + w * .14; F.classList.remove('ouch'); void F.offsetWidth; F.classList.add('ouch'); }
  // the card of this fight: big in the middle, then small under the clock, where it stays. s: how many seconds it is big
  deal(id, s) {
    const c = cardOf(id, 'deal taped'), f = this.f; c.setAttribute('role', 'status'); this.o.append(c); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('in')));
    setTimeout(() => { if (this.f !== f || !c.isConnected) return; c.classList.add('off'); setTimeout(() => c.remove(), 420); const t = $(`<div class="tag"><span class="pic"></span><b>${CARDS[id].name}</b></div>`); this.o.append(t); picture(id).then((q) => { const k = document.createElement('canvas'); k.width = 200; k.height = 150; k.getContext('2d').drawImage(q, 0, 0, 200, 150); t.firstChild.append(k); }); }, s * 1000);
  }
  // what both have in their hand in this round
  arms(a) { this.o.querySelectorAll('.held').forEach((e) => e.remove()); a.forEach((id, i) => this.o.querySelectorAll('.side')[i].append($(`<div class="held"><img src="img/arm-${id}.webp" alt="${ARMS[id].name}"></div>`))); }
  // the bar for the super move is full
  full(i) { const P = this.power[i]; P.classList.remove('pop'); void P.offsetWidth; P.classList.add('pop'); }
  // big brush letters in the middle. ms: how long they stay
  shout(text, o = {}) { clearTimeout(this.st); this.words.innerHTML = ''; const s = $(`<div class="shout co ${o.two ? 'two' : ''} ${o.low ? 'low' : ''}" role="status" aria-label="${text}" style="--w:${o.w || Math.min(94, 16 + text.length * (o.two ? 6.6 : 8.6))}">${swash(o.c || COL.cream, o.seed || 5)}<div aria-hidden="true">${[...text].map((c, i) => (c === ' ' ? ' ' : `<span style="--i:${i}">${c}</span>`)).join('')}</div></div>`); if (o.ink) s.style.color = o.ink; if (o.top) s.style.top = o.top; this.words.append(s); this.st = setTimeout(() => { s.classList.add('out'); this.st = setTimeout(() => s.remove(), 170); }, o.ms || 900); }
  // the card of the tutorial. L: the lesson, see lesson.js
  lesson(L) {
    const back = L.f.p[0].face > 0 ? 'left' : 'right', K = { back, fwd: back === 'left' ? 'right' : 'left', W: 'up', S: 'down', U: 'lp', I: 'mp', O: 'hp', J: 'lk', K: 'mk', L: 'hk', E: 'su', Space: 'sp' }, cut = (t) => t.replace(/(\[[^\]]+\] ?\+? ?)+[.,:]?/g, (g) => `<span>${g.trim().replace(/\[(.+?)\]/g, (_, k) => (K[k] ? cap(K[k]) : key(k)))}</span>${g.endsWith(' ') ? ' ' : ''}`), now = [L.i, L.hint, L.have, back, L.good > 0, L.cue].join();
    if (now === this.was) return; this.was = now; let c = this.card; if (!c?.isConnected) { c = this.card = $(`<div class="lesson" role="status">${frame(1000, 170, { w: 5, seed: 12, j: 5 })}<div class="no"></div><div class="what"><h3></h3><p></p></div><div class="stars"></div></div>`); this.o.append(c, $(`<button class="skip" data-skip tabindex="-1">${fixed('Enter', 'Pad8', 1)} Skip this lesson</button>`)); }
    const q = (s) => c.querySelector(s), good = L.good > 0; if (this.li !== L.i) { this.li = L.i; c.classList.remove('new'); void c.offsetWidth; c.classList.add('new'); } c.classList.toggle('good', good); c.classList.toggle('now', L.cue); c.classList.toggle('hint', !good && !!L.hint);
    q('.no').textContent = `${L.i + 1}/${L.list.length}`; q('h3').textContent = good ? 'Well done!' : L.l.title; q('p').innerHTML = cut(!good && L.hint || L.l.text); q('.stars').innerHTML = L.have.map((h, i) => `<span class="${h ? 'on' : ''}">${medal(h ? COL.yellow : null)}${L.names ? `<small>${L.names[i]}</small>` : ''}</span>`).join('');
  }
  // the card of the combo trainer. T: see trainer.js
  combo(T) {
    const show = !!(T.demo || T.show), now = [T.i, T.k, T.good > 0, show, T.good > 0 && T.most, JSON.stringify(T.hint)].join(); if (now === this.was) return; this.was = now; let c = this.card;
    if (!c?.isConnected) { c = this.card = $(`<div class="lesson combos" role="status">${frame(1000, 170, { w: 5, seed: 12, j: 5 })}<div class="no"></div><div class="what"><div class="top"><h3></h3><p></p></div><div class="steps"></div></div><div class="stars"></div></div>`); this.o.append(c, $(`<button class="skip" data-skip tabindex="-1">${fixed('Enter', 'Pad8', 1)} Next combo</button>`), $(`<button class="skip again" data-again tabindex="-1">${job('KeyV') ? '' : fixed('V', 'Pad11')} Show me</button>`)); }
    const q = (s) => c.querySelector(s), good = T.good > 0; if (this.li !== T.i) { this.li = T.i; c.classList.remove('new'); void c.offsetWidth; c.classList.add('new'); q('.steps').innerHTML = T.s.map((id, n) => { const s = step1(id, T.f.p[0].face); if (s.air && T.s[n - 1]?.[0] === 'j') s.keys.shift(); return `<span><i>${s.keys.map((k) => cap(k)).join(s.air ? '<u>then</u>' : '+')}</i><small>${s.air ? 'in the air' : s.text}</small></span>`; }).join('<b>›</b>'); }
    [...q('.steps').querySelectorAll('span')].forEach((e, i) => { e.classList.toggle('hit', i < T.k); e.classList.toggle('next', i === T.k && !good); }); c.classList.toggle('good', good); c.classList.toggle('show', show); c.classList.toggle('hint', !good && !show && !!T.hint);
    const say = (id) => { const s = step1(id, T.f.p[0].face); return s.keys.map((k) => cap(k)).join(s.air ? ' ' : '+'); }, h = T.hint; q('.no').textContent = `${T.i + 1}/${T.list.length}`; q('h3').textContent = good ? 'Perfect!' : T.name;
    q('p').innerHTML = good ? `${Math.max(T.s.length, T.most || 0)} hits, ${Math.round(T.dmg)} damage` : show ? 'Watch first. Any attack key: your turn.' : h ? (h.k === 'late' ? `Too slow. Press ${say(h.id)} a bit earlier.` : `Not that one. ${say(h.want)} comes next.`) : 'Your turn! Press the next key when the blow lands.'; q('.stars').innerHTML = `<span class="${T.have[T.i] ? 'on' : ''}">${medal(T.have[T.i] ? COL.yellow : null)}<small>${T.have.filter(Boolean).length} of ${T.list.length}</small></span>`;
  }
  tip(show, train) { this.tp?.remove(); this.tp = null; if (!show) return; this.tp = $(`<div class="tip">${frame(1000, 60, { w: 4, seed: 8, j: 5 })}<span>${caps('left', 'right')}<em>walk, back = block</em></span><span>${caps('up', 'down')}<em>jump, crouch</em></span><span>${caps('lp', 'mp', 'hp')}<em>punch</em></span><span>${caps('lk', 'mk', 'hk')}<em>kick</em></span><span>${cap('sp')}<em>special</em></span><span>${cap('su')}<em>super</em></span>${train && !job('KeyH') ? `<span>${key('H')}<em>hitboxes</em></span>` : ''}</div>`); this.o.append(this.tp); }
  // a small card at the bottom, for what the adaptive enemy has learned
  note(t) { this.nt?.remove(); this.nt = $(`<div class="tip note" role="status">${frame(1000, 60, { w: 4, seed: 9, j: 5 })}<span>${t}</span></div>`); this.o.append(this.nt); const n = this.nt; setTimeout(() => n.classList.add('off'), 4200); }
  tipOff() { this.tp?.classList.add('off'); }
  update(dt) {
    const f = this.f; if (!f) return; this.t += dt; f.p.forEach((p, i) => { this.bars[i].set(clamp(p.hp / p.max)); this.bars[i].draw(dt, this.t); const w = Math.round(clamp(p.power) * 100) / 100; if (w !== this.pw[i]) { this.pw[i] = w; this.power[i].style.setProperty('--p', w); this.power[i].classList.toggle('ready', w >= 1); } this.hurt[i] = Math.max(0, this.hurt[i] - dt); this.ct[i] -= dt; if (this.ct[i] < 0) this.combos[i].classList.remove('on'); this.face(i, f.phase === 'over' && f.win === i && f.pt > 40 ? 'win' : this.hurt[i] > 0 || p.st === 'ko' ? 'hurt' : p.hp / p.max < .3 ? 'tired' : 'ok'); });
    const s = this.train ? '∞' : Math.ceil(f.time / 60); if (s !== this.sec) { this.sec = s; this.num.textContent = s; this.clock.classList.toggle('low', !this.train && s <= 10 && f.phase === 'fight'); }
  }
  end() { this.o.hidden = true; this.o.innerHTML = ''; this.f = null; this.bars = null; clearTimeout(this.st); }
}
