// All pages of the sketchbook. Every page is a list of rows of real buttons: arrow keys or WASD move, Enter or Space chooses, Esc goes back. The mouse and Tab work too.
import { ARENAS, FIGHTERS, LEVEL, WHO } from './data.js';
import { COL, box, dashes, disc, drawLogo, frame, key, marks, mask, swash, tape, underline } from './art.js';
import { PLACES, fetchPlace } from './stage.js';
import { S, foe, others, save } from './state.js'; import { DECK, CARDS } from './cards.js'; import { cardOf } from './cardart.js';
import { mixer, mute, muted } from './audio.js'; import { sfx } from './sounds.js';
import { dev } from './boxes.js'; import { JOBS, cap, caps, fixed, give, job, reset } from './keys.js';
import { LONG, clean } from './net.js'; import { RUNNER } from './run.js'; import { END, INTRO, way, where } from './story.js';
const item = (id, text, o = {}) => `<button class="item ${o.cls || ''}" data-id="${id}">${swash(o.c || COL.yellow, o.seed || 3, { dry: .8 })}${dashes()}${dashes()}<b>${text}</b>${o.box ? box(o.seed) : ''}</button>`;
// in practice, everywhere else only for developers, see boxes.js
const boxText = () => (S.boxes ? 'Hide hitboxes' : 'Show hitboxes'), boxItem = (train) => (dev || train ? item('boxes', boxText(), { seed: 10 }) : ''), boxRow = (train) => (dev || train ? [['boxes']] : []);
const back = (t = 'Back') => `<button class="back" data-id="back">${fixed('Esc', 'Pad1')} ${t}</button>`;
const special = (w, i) => { const [n, t] = WHO[w].special[i]; return `<b>${n}</b><p>${t}</p>`; };
// what stands next to the fighters: on the first page, and under the names
const NOTE = { quibbo: 'all legs,<br>no patience', glubbok: 'do not shake<br>his hand', rukko: 'slept 300 years,<br>still grumpy' }, ROLE = { quibbo: 'Frog: light and quick', glubbok: 'Slime: a bit of both', rukko: 'Golem: slow, hits hard' }, SPOT = { quibbo: ['#f0cf96', '#fae7c6'], glubbok: ['#cfdca2', '#e2ebc8'], rukko: ['#ecc3cf', '#f8dfe6'] };
const face = (w, s = 'ok') => `<span class="face">${disc(SPOT[w][1])}<img src="img/${w}-${s}.webp" alt=""></span>`;
// the postcard of an arena
const card = (id, i) => `<button class="card ${'lmr'[i]}" data-id="p:${id}">${frame(320, 270, { w: 4.5, seed: i + 4 })}${tape(i + 2)}${dashes()}<span class="pic"><img src="img/${id}-ink.webp" alt=""><img class="c" src="img/${id}.webp" alt=""></span>${box(i + 3)}<h2>${PLACES[id][0]}</h2><p>${PLACES[id][1]}</p></button>`, PL = ARENAS.map((k) => 'p:' + k), after = (k) => ARENAS[(ARENAS.indexOf(k) + 1) % ARENAS.length];
const HOW = ['Stands', 'Blocks', 'Crouches', 'Jumps'];
export const DUMMY = ['stand', 'block', 'crouch', 'jump'];
const BASIC = () => `<h3>Moves</h3><div>${caps('left', 'right')}</div><span><b>Walk</b>Twice quickly: dash</span><div>${caps('up', 'down')}</div><span><b>Jump, crouch</b></span><div>${key('Back')}</div><span><b>Block</b>Walk away from the enemy. Crouch against low kicks</span><h3>Attacks</h3><div>${caps('lp', 'mp', 'hp')}</div><span><b>Punch</b>Light, medium, heavy</span><div>${caps('lk', 'mk', 'hk')}</div><span><b>Kick</b>Light, medium, heavy</span><div>${cap('lp')}+${cap('lk')}</div><span><b>Throw</b>Beats blocking</span>`;
const SPECIAL = (w) => `<div>${cap('sp')}</div><span><b>${WHO[w].special[0][0]}</b>${WHO[w].special[0][1]}</span><div>${cap('down')}+${cap('sp')}</div><span><b>${WHO[w].special[1][0]}</b>${WHO[w].special[1][1]}</span><div>${cap('su')}</div><span><b>${WHO[w].super[0]}</b>${WHO[w].super[1]}</span>`;
export const moveList = (w) => `<div class="moves">${BASIC()}<h3>${WHO[w].name}</h3>${SPECIAL(w)}</div>`;
const volume = () => `<div class="vol">${[['music', 'Music'], ['sfx', 'Fight sounds'], ['crowd', 'Crowd']].map(([k, t]) => `<label for="v-${k}">${t}</label><input type="range" id="v-${k}" data-vol="${k}" min="0" max="100" step="5" value="${Math.round(S.opt[k] * 100)}" style="--v:${S.opt[k] * 100}%">`).join('')}</div>`;

export class Menus {
  // app: { play(o), scene(name), pick(i), resume(), leave(), again(), wipe(fn) }
  constructor(root, app) {
    this.o = root; this.app = app; this.rows = []; this.at = [0, 0]; this.stack = []; this.name = ''; this.busy = 0; this.sel = {}; document.documentElement.style.setProperty('--mask', mask);
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b || performance.now() - this.busy < 260) return; this.focus(b, true); this.press(b); });
    root.addEventListener('pointermove', (e) => { if (!e.movementX && !e.movementY) return; const b = e.target.closest('[data-id]'); this.hover = true; if (b) this.focus(b); this.hover = false; }); root.addEventListener('focusin', (e) => { const b = e.target.closest('[data-id], [data-vol]'); if (b) this.focus(b, true); });
    root.addEventListener('input', (e) => { if (e.target.matches('.code')) return this.typed(e.target); const k = e.target.dataset.vol; if (!k) return; S.opt[k] = e.target.value / 100; e.target.style.setProperty('--v', e.target.value + '%'); save(); mixer(); if (k === 'sfx') sfx.hit(1); else sfx.tick(); });
    addEventListener('resize', () => this.logo());
  }
  logo() { const c = this.o.querySelector('.logo canvas'); if (c) drawLogo(c, c.clientWidth || 600, 'full'); }
  // builds a page. rows: list of lists of data-id; start: where the brush is
  page(name, html, rows, start) { this.wait = null; this.name = name; this.still = name === 'phone' || name === 'watch'; this.stack = []; this.o.innerHTML = `<section class="screen" id="${name}">${html}</section>`; this.root = this.o.firstChild; this.setRows(rows, start); this.logo(); }
  setRows(rows, start) { this.rows = rows.map((r) => r.map((id) => this.root.querySelector(`[data-id="${id}"], [data-vol="${id}"]`))); this.el = null; const s = start && this.rows.flat().find((e) => (e.dataset.id || e.dataset.vol) === start); this.focus(s || this.rows[0][0], false, true); }
  focus(b, own, quiet) {
    // with a finger there is nothing to walk over: the brush stays where it is
    if (this.still) { this.el = b; return; }
    const y = this.rows.findIndex((r) => r.includes(b)); if (y < 0 || b === this.el || (!own && !quiet && this.el?.value && document.activeElement === this.el && this.el.matches('.code') && performance.now() - this.busy > 260 && this.hover)) return; this.at = [y, this.rows[y].indexOf(b)]; this.el?.classList.remove('on'); this.el?.previousElementSibling?.classList?.remove?.('on'); this.el = b; b.classList.add('on'); if (b.dataset.vol) b.previousElementSibling.classList.add('on'); this.chosen(b); if (!own) b.focus({ preventScroll: true }); if (!quiet) sfx.move();
  }
  home0() { this.app.leave(); this.title(); }
  // moving over a fighter only colours him in. The check mark comes with a click or Enter, and then it stays, whatever the brush does. sel: what has a check mark on this visit
  chosen(b) { const id = b.dataset.id; if (this.name !== 'select' || !FIGHTERS.includes(id)) return; for (const p of this.root.querySelectorAll('.pick')) p.classList.toggle('on', p === b); this.app.pick(FIGHTERS.indexOf(id)); }
  marks() {
    const q = this.sel, C = this.name === 'phone' ? ['p:' + S.place] : [q.who, q.p && 'p:' + q.p, q.f && 'f:' + q.f, q.l != null && 'l:' + q.l, S.adapt && 'adapt', S.combo && 'combo']; for (const b of this.root.querySelectorAll('.pick, .card, .levels .item, [data-id=adapt], [data-id=combo]')) { const on = C.includes(b.dataset.id); b.classList.toggle('set', on); if (this.name === 'phone') b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    const n = this.need(), t = this.root.querySelector('.need'); if (t) t.textContent = n ? n[1] : ''; this.root.querySelector('.start')?.classList.toggle('ready', !n);
  }
  // what still has no check mark: its row, and what to say
  need() { const q = this.sel; return !q.p ? [0, 'Choose an arena'] : !q.f ? [1, 'Choose your enemy'] : q.l == null ? [2, this.train ? 'What should the enemy do?' : 'Choose how strong'] : null; }
  key(code, e) {
    if (this.wait) return this.given(code, e);
    if (performance.now() < (this.calm || 0)) return;
    // somebody types a code
    if (e?.target.matches?.('.code') && !['Enter', 'NumpadEnter', 'Escape', 'ArrowUp', 'ArrowDown'].includes(code) && !(['ArrowLeft', 'ArrowRight'].includes(code) && !e.target.value)) return;
    if (!this.root || !this.o.firstChild) return; const go = { ArrowUp: [-1, 0], KeyW: [-1, 0], ArrowDown: [1, 0], KeyS: [1, 0], ArrowLeft: [0, -1], KeyA: [0, -1], ArrowRight: [0, 1], KeyD: [0, 1] }[code];
    if (go) { e?.preventDefault(); const vol = this.el?.dataset.vol; if (go[1] && vol) { this.el.value = +this.el.value + go[1] * 5; this.el.dispatchEvent(new Event('input', { bubbles: true })); return; } let [y, x] = this.at; if (go[0]) { y = (y + go[0] + this.rows.length) % this.rows.length; const old = this.rows[y].find((b) => b.classList.contains('set')); x = old ? this.rows[y].indexOf(old) : Math.min(x, this.rows[y].length - 1); } else x = Math.max(0, Math.min(this.rows[y].length - 1, x + go[1])); this.focus(this.rows[y][x]); return; }
    if (['Enter', 'NumpadEnter', 'Space', 'KeyU', 'KeyJ'].includes(code)) { e?.preventDefault(); if (this.el && !this.el.dataset.vol) { this.busy = performance.now(); this.press(this.el); } return; } if (code === 'Escape' || code === 'Backspace' || (this.name === 'pause' && job(code) === 'pause')) { e?.preventDefault(); this.back(); }
  }
  // goes to the chosen button of another row
  down(y) { this.focus(this.rows[y].find((q) => q.classList.contains('set')) || this.rows[y][0], false, true); }
  back() { if (this.stack.length) return this.close(); const f = { select: () => this.title(), place: () => this.select(this.train, false, true), result: () => this.title(), beaten: () => this.home0(), ending: () => this.home0(), online: () => this.title(), wait: () => this.online(), room: () => this.online(), gone: () => this.online() }[this.name]; if (f) { sfx.back(); this.app.wipe(f); } }
  press(b) {
    const id = b.dataset.id, A = this.app, W = (f) => { sfx.pick(); A.wipe(f); }; if (A.wiping) return; if (this.wait && id !== 'k:' + this.wait) this.asks(null); if (id === 'back') return this.back();
    if (id === 'fight') return W(() => this.select(false)); if (id === 'cards') return W(() => this.select(false, false, false, false, true)); if (id === 'deck') { sfx.pick(); return this.deck(); } if (id === 'train') return W(() => this.select(true)); if (id === 'story') return W(() => this.select(false, false, false, true)); if (id === 'learn') return W(() => this.select(false, true)); if (id === 'help') { sfx.pick(); return this.help(); } if (id === 'sound') { sfx.pick(); return this.sound(); } if (id === 'keys') { sfx.pick(); return this.keys(); } if (id === 'usual') { sfx.pick(); reset(); return this.tell('All keys are back to normal.'); } if (id.startsWith('k:')) { sfx.pick(); return this.asks(this.wait === id.slice(2) ? null : id.slice(2)); }
    if (['online', 'wait', 'room', 'gone'].includes(this.name) || id === 'online') return this.net(id, b, W);
    if (id === 'boxes') { sfx.pick(); return A.boxes(); } if (this.still) return this.tap(id, b); if (id === 'combo') { sfx.pick(); if (this.name === 'pause') { S.combo = !S.combo; save(); A.trainer(); return this.close(); } S.combo = !S.combo; if (S.combo) { this.sel.l = 0; this.how = 0; } save(); return this.marks(); } if (id === 'adapt') { S.adapt = !S.adapt; save(); sfx.pick(); return this.marks(); } if (FIGHTERS.includes(id)) { this.sel.who = S.who = id; if (this.sel.f === id) this.sel.f = null; this.marks(); save(); A.shown?.(id); if (this.runs) { if (way(id).on) { sfx.pick(); return this.goOn(id); } A.anew(); sfx.start(); return A.play({ story: true }); } if (this.learn) { sfx.start(); return A.play({ learn: true }); } return W(() => this.place()); }
    const v = id.slice(2), keys = performance.now() - this.busy < 260, next = (y) => { this.marks(); if (keys) this.down(y); };        // with the keyboard the brush goes on to the next row by itself
    if (id.startsWith('p:')) { this.sel.p = S.place = v; sfx.place(v); return next(1); } if (id.startsWith('f:')) { this.sel.f = S.foe = v; sfx.greet(FIGHTERS.indexOf(v)); return next(2); }
    if (id.startsWith('l:')) { this.sel.l = +v; if (this.train) { this.how = +v; if (+v) S.combo = false; } else S.level = +v; sfx.level(+v); this.marks(); if (keys) this.focus(this.rows[2].at(-1), false, true); return; }
    if (id === 'go') { const n = this.need(); if (n) { sfx.back(); const r = this.rows[n[0]].filter((q) => q !== b); this.focus(r[0], false, true); for (const q of r) { q.classList.remove('ask'); void q.offsetWidth; q.classList.add('ask'); } return; } save(); sfx.start(); return A.play({ train: this.train, how: this.how, cards: this.cards }); }
    if (id === 'cont') { sfx.start(); return A.play({ story: true }); } if (id === 'new') { A.anew(); sfx.start(); return A.play({ story: true }); }
    if (A.net && this.name === 'pause') return this.net(id, b, W);
    if (A.net && this.name === 'result') { if (id === 'again') { sfx.pick(); return A.net.want({ ready: !A.net.ready[A.net.me] }); } if (id === 'other') return W(() => { const n = A.net; if (!n || n.dead) return this.online(); n.want({ ready: false }); A.leave(); this.room(n); }); }
    if (id === 'again') { sfx.start(); return A.again(); } if (id === 'other') return W(() => { A.leave(); this.select(this.train, this.learn, false, this.runs, this.cards); }); if (id === 'home') return W(() => { A.leave(); this.title(); }); if (id === 'resume') { sfx.back(); return A.resume(); }
  }
  // the pages on a phone: choose an arena, watch two bots
  tap(id, b) {
    const A = this.app, show = () => { save(); return A.play({ watch: true }); }; if (id === 'mute') { mute(!muted()); b.querySelector('b').textContent = this.loud(); sfx.pick(); return; } id === 'watch' || id === 'again' ? sfx.start() : id === 'arena' || id.startsWith('p:') ? sfx.place(id === 'arena' ? after(S.place) : id.slice(2)) : sfx.pick();
    if (id.startsWith('p:')) { S.place = id.slice(2); save(); this.marks(); fetchPlace(S.place).catch(() => {}); return; } if (id === 'watch' || id === 'again') return show(); if (id === 'arena') { S.place = after(S.place); return show(); }
    if (id === 'halt') { const h = A.halt(); b.querySelector('b').textContent = h ? 'Go on' : 'Stop'; b.classList.toggle('on', h); return; } if (id === 'home') return A.wipe(() => { A.leave(); this.title(); });
  }
  boxes() { for (const b of this.o.querySelectorAll('[data-id=boxes] b')) b.textContent = boxText(); }
  loud() { return muted() ? 'Sound on' : 'Sound off'; }
  phone() {
    this.app.scene('phone'); const C = (id, i) => `<button class="card ${'lmr'[i]}" data-id="p:${id}">${frame(410, 300, { w: 7, seed: i + 4 })}<span class="pic"><img src="img/${id}-ink.webp" alt=""><img class="c" src="img/${id}.webp" alt=""></span>${box(i + 3)}<h2>${PLACES[id][0]}</h2></button>`;
    this.page('phone', `<h1 class="logo"><canvas role="img" aria-label="Krakato"></canvas></h1><div class="show">${item('watch', 'Watch a fight', { cls: 'main on', seed: 4 })}<div class="cards">${ARENAS.map(C).join('')}</div><p>To fight yourself, open this page on a PC with a keyboard or a controller.</p></div>`, [['watch'], PL]); this.marks();
  }
  watch() { this.page('watch', `<h1 class="logo"><canvas role="img" aria-label="Krakato"></canvas></h1><div class="panel">${frame(400, 500, { w: 6, seed: 9 })}</div><div class="bar">${frame(900, 90, { w: 5, seed: 8, j: 4 })}${item('halt', 'Stop', { seed: 4 })}${item('arena', 'Other arena', { seed: 6 })}${item('mute', this.loud(), { seed: 8 })}${item('home', 'Menu', { seed: 12 })}${boxItem()}</div><p class="turn">Turn your phone for a bigger picture</p>`, [['halt', 'arena', 'mute', 'home'], ...boxRow()]); }
  // the bots are done: who has won, and the next fight
  watched(r) {
    const d = document.createElement('div'); d.className = 'won'; d.innerHTML = `${swash('#1a1613', 7, { dry: .35, w: 90 })}<h2 class="co" style="color:${COL[r.who]}">${WHO[r.who].name} wins!</h2><q>${r.say}</q>`; this.root.append(d);
    const b = this.root.querySelector('[data-id=halt]'); b.dataset.id = 'again'; b.classList.add('on'); b.querySelector('b').textContent = 'Next fight';
  }
  title() {
    this.app.offline();
    if (this.app.phone) return this.phone();
    this.app.scene('title'); this.page('title', `<h1 class="logo"><canvas role="img" aria-label="Krakato"></canvas></h1>
<nav aria-label="Main menu"><div class="modes">${item('fight', 'Fight', { cls: 'main', seed: 4 })}${item('cards', 'Card fight', { seed: 11 })}${item('story', 'Story', { seed: 5 }).replace('</button>', '<i class="beta">Beta</i></button>')}${item('online', 'Online', { seed: 8 })}</div><div class="more">${item('learn', 'Tutorial', { seed: 6 })}${item('train', 'Practice', { seed: 7 })}${item('help', 'How to play', { seed: 9 })}${item('sound', 'Sound', { seed: 12 })}${item('keys', 'Keys', { seed: 13 })}${boxItem()}</div></nav>`, [['fight'], ['cards'], ['story'], ['online'], ['learn', 'train', 'help', 'sound', 'keys', ...boxRow().flat()]]);
  }
  // ---- online ----
  // the buttons of all pages for two
  net(id, b, W) {
    const A = this.app, n = A.net; if (id === 'online') return W(() => this.online()); if (id === 'home') return W(() => { A.offline(); A.leave(); this.title(); }); if (id === 'resume') { sfx.back(); return A.resume(); } if (id === 'sound') { sfx.pick(); return this.sound(); }
    if (id === 'create') return W(() => { A.room(); this.looking('Making a room'); }); if (id === 'code') { if (b.value.length === LONG) return W(() => this.join(b.value)); return b.focus(); } if (id === 'retry') return W(() => (this.last ? this.join(this.last) : this.online()));
    if (id === 'copy') { const u = this.root.querySelector('.link'); sfx.pick(); const done = (ok) => { if (!b.isConnected) return; b.querySelector('b').textContent = ok ? 'Copied!' : 'Copy link'; if (!ok) getSelection().selectAllChildren(u); setTimeout(() => { if (b.isConnected) b.querySelector('b').textContent = 'Copy link'; }, 1800); }; try { navigator.clipboard.writeText(u.dataset.url).then(() => done(true), () => done(false)); } catch { done(false); } return; }
    if (this.name !== 'room' || !n) return; const i = n.me;
    if (id.startsWith('w:')) { const w = id.slice(2); sfx.greet(FIGHTERS.indexOf(w)); S.who = w; save(); return n.want({ who: w }); } if (id.startsWith('p:')) { if (i) return sfx.back(); sfx.place(id.slice(2)); return n.want({ place: id.slice(2) }); }
    if (id === 'mode') { if (i) return sfx.back(); sfx.pick(); return n.want({ cards: !n.cards }); }
    if (id === 'go') { const row = i ? (n.who[i] ? -1 : 0) : !n.place ? 0 : !n.who[i] ? 1 : -1; if (row < 0) { sfx.pick(); return n.want({ ready: !n.ready[i] }); } sfx.back(); const r = this.rows[row]; this.focus(r[0], false, true); for (const q of r) { q.classList.remove('ask'); void q.offsetWidth; q.classList.add('ask'); } }
  }
  typed(e) { const v = clean(e.value); if (v !== e.value) e.value = v; if (v.length === LONG && !this.app.wiping) { sfx.pick(); this.app.wipe(() => this.join(v)); } }
  online() {
    this.app.offline(); this.app.scene('place'); this.last = ''; this.page('online', `<h2 class="head">Fight a friend</h2><div class="half l">${frame(410, 270, { w: 4.5, seed: 4 })}${tape(2)}<h2>New room</h2><p>You get a code. Send it to a friend, and the fight can begin.</p>${item('create', 'Create a room', { seed: 5 })}</div><div class="half r">${frame(410, 270, { w: 4.5, seed: 5 })}${tape(3)}<h2>Join a friend</h2><p>Type in the code your friend has sent you.</p><input class="code" data-id="code" maxlength="${LONG + 3}" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code of the room" placeholder="_____"></div><p class="safe">You two are connected directly, so only play with people you know.</p><div class="foot">${back()}</div>`, [['create', 'code'], ['back']]);
  }
  looking(t) { this.app.scene('place'); this.page('wait', `<h2 class="head">Fight a friend</h2><div class="half one">${frame(560, 270, { w: 4.5, seed: 4 })}${tape(2)}<h2>${t}<i class="dots"></i></h2><p role="status">One moment</p></div><div class="foot">${back('Cancel')}</div>`, [['back']]); }
  join(code) { this.last = code; this.app.room(code); this.looking('Looking for room ' + code); }
  // the room is there, the friend not yet
  waiting(n) { if (this.name !== 'wait') return; if (n.me) return; const url = location.origin + location.pathname + '?room=' + n.code; this.page('wait', `<h2 class="head">Your room</h2><div class="half one">${frame(560, 270, { w: 4.5, seed: 4 })}${tape(2)}<h1 class="big co" aria-label="Code ${[...n.code].join(' ')}">${n.code}</h1><p>Send your friend this code or the link</p><p class="link" data-url="${url}">${url.replace(/^https?:\/\//, '')}</p>${item('copy', 'Copy link', { seed: 6 })}<p class="stay" role="status">Waiting for your friend<i class="dots"></i></p></div><div class="foot">${back('Cancel')}</div>`, [['copy'], ['back']]); }
  // both are here: everybody takes a fighter, and whoever made the room chooses the arena
  room(n) {
    this.train = this.learn = this.runs = false; this.app.scene('place');
    this.page('room', `<h2 class="head">${n.me ? 'Your friend chooses the arena' : 'Choose the arena'}</h2><p class="ping"></p>${ARENAS.map(card).join('')}<div class="levels foes"><span>You</span>${FIGHTERS.map((w, i) => item('w:' + w, WHO[w].name, { seed: i + 20, box: 1 }).replace('<b>', face(w) + '<b>')).join('')}</div><div class="levels friend"><span>Friend</span><p role="status"></p></div><div class="start">${item('go', 'Ready', { cls: 'go', c: COL.yellow, seed: 5 })}<p class="need" role="status"></p></div><div class="foot">${back('Leave')}${item('mode', 'Card fight<small>a new rule in every fight</small>', { seed: 23, box: 1 })}</div>`, [...(n.me ? [] : [PL]), FIGHTERS.map((w) => 'w:' + w), ['go'], n.me ? ['back'] : ['back', 'mode']], n.me ? 'w:' + S.who : 'p:' + S.place); if (n.me) this.root.querySelectorAll('.card, [data-id=mode]').forEach((q) => { q.tabIndex = -1; }); this.roomNews(n);
  }
  // something in the room has changed
  roomNews(n) {
    if (!n) return; const i = n.me, o = 1 - i;
    if (this.name === 'result') { const t = this.root.querySelector('.learned'), b = this.root.querySelector('[data-id=again]'); if (!t || !b) return; t.textContent = n.dead ? 'Your friend has left' : n.ready[i] ? 'Waiting for your friend' : n.ready[o] ? 'Your friend is ready for a rematch!' : ''; { const l = b.querySelector('b'), w = n.cards ? 'Next card' : 'Rematch'; if (l && l.textContent !== w) { l.textContent = w; if ('t' in l.dataset) l.dataset.t = w; } } b.disabled = n.dead; b.classList.toggle('gone', n.dead); return; }
    if (this.name !== 'room') return; const q = (s) => this.root.querySelector(s), ms = Math.round(n.ping);
    for (const b of this.root.querySelectorAll('.card, .foes .item')) { const [k, v] = b.dataset.id.split(':'), on = v === (k === 'p' ? n.place : n.who[i]); b.classList.toggle('set', on); b.setAttribute('aria-pressed', on); if (k === 'w') b.querySelector('.face').classList.toggle('two-' + v, !!i && n.who[0] === v); }
    { const m = q('[data-id=mode]'); m.classList.toggle('set', n.cards); m.classList.toggle('fixed', !!i); m.setAttribute('aria-pressed', n.cards); }
    const w = n.who[o], html = (w ? face(w).replace('"face"', `"face ${o && w === n.who[0] ? 'two-' + w : ''}"`) : '') + `<b>${w ? WHO[w].name : 'is choosing'}</b>${n.ready[o] ? '<em>Ready!</em>' : ''}`, p = q('.friend p'); if (p.was !== html) { p.innerHTML = html; p.was = html; } q('.ping').textContent = ms ? `Connection: ${ms < 70 ? 'good' : ms < 140 ? 'okay' : 'slow'} (${ms} ms)` : '';
    const need = !i && !n.place ? 'Choose an arena' : !n.who[i] ? 'Choose your fighter' : n.ready[i] ? 'Waiting for your friend' : ''; q('.need').textContent = need; q('.start').classList.toggle('ready', !need || n.ready[i]); q('[data-id=go]').classList.toggle('set', n.ready[i]);
  }
  gone(why) {
    const [h, t] = { left: ['Your friend has left', 'Make a new room if you want to go on.'], lost: ['Connection lost', 'Nothing has come from your friend for a while.'], none: ['Room not found', 'Is the code right, and does your friend still have the room open?'], full: ['The room is full', 'Only two can be in a room.'], old: ['Different versions', 'Both of you should reload the page with Ctrl + F5, then try again.'], apart: ['The fight fell apart', 'Your two computers no longer saw the same fight. Please start again.'] }[why] || ['No connection', 'Check your internet. In some networks, for example at school, two computers cannot reach each other.'];
    const again = this.last && ['none', 'net', 'full'].includes(why); this.app.offline(); this.app.scene('place'); this.page('gone', `<h2 class="head">Fight a friend</h2><div class="half one">${frame(560, 270, { w: 4.5, seed: 4 })}${tape(2)}<h2>${h}</h2><p>${t}</p>${item(again ? 'retry' : 'online', again ? 'Try again' : 'OK', { seed: 6 })}</div><div class="foot">${back()}</div>`, [[again ? 'retry' : 'online'], ['back']]); sfx.back();
  }
  // keep: back from the next page, so the check marks are still there
  select(train, learn, keep, runs, cards) {
    if (!keep) { this.sel = {}; this.cards = !!cards; } this.train = !!train; this.learn = !!learn; this.runs = !!runs; this.app.scene('select'); const P = (w, i) => { const q = WHO[w], s = q.stats, c = COL[w], g = RUNNER[w]; return `<button class="pick" style="--i:${i}" data-id="${w}" aria-label="${q.name}, ${ROLE[w]}. Speed ${s.speed}, power ${s.power}, reach ${s.reach} of 5">${box(i + 5)}<span class="info"><h2>${q.name}</h2><p class="who">${runs ? g.role : ROLE[w]}</p><span class="cols"><span>${(runs ? ['speed', 'jump', 'power'] : ['speed', 'power', 'reach']).map((k, n) => `<span class="stat"><span>${k[0].toUpperCase() + k.slice(1)}</span>${marks(k === 'jump' ? { quibbo: 5, glubbok: 3, rukko: 2 }[w] : s[k], c, n + i * 3 + 1)}</span>`).join('')}</span><span>${runs ? `<span class="spec"><b>${g.skill[0]}</b><p>${g.skill[1]}</p></span><span class="spec"><b>${where(w)}</b></span>` : `<span class="spec">${special(w, 0)}</span><span class="spec">${special(w, 1)}</span>`}</span></span></span></button>`; };
    this.page('select', `<h2 class="head">${learn ? 'Who do you want to learn?' : runs ? 'Who gets the belt back?' : 'Choose your fighter'}</h2>${FIGHTERS.map(P).join('')}<div class="foot">${back()}<span class="hint">${fixed('Enter', 'Pad0', 1)} Choose</span></div>`, [FIGHTERS], S.who); this.marks();
  }
  place() {
    this.how ??= 0; if (this.train && S.combo && this.sel.l == null) this.sel.l = this.how = 0; this.app.scene('place');
    const L = this.train ? HOW : LEVEL; this.page('place', `<h2 class="head">${this.train ? 'Practice' : this.cards ? 'Card fight' : 'Choose the arena'}</h2>${ARENAS.map(card).join('')}<div class="levels foes"><span>Against</span>${others().map((w, i) => item('f:' + w, WHO[w].name, { seed: i + 20, box: 1 }).replace('<b>', face(w) + '<b>')).join('')}</div><div class="levels${this.train ? ' four' : ''}"><span>${this.train ? 'Enemy' : 'Computer'}</span>${L.map((t, i) => item('l:' + i, t, { seed: i + 14, box: 1 })).join('')}</div><div class="start">${item('go', this.train ? 'Start' : 'Fight!', { cls: 'go', c: COL.yellow, seed: 5 })}<p class="need" role="status"></p></div><div class="foot">${back()}${this.train ? item('combo', 'Combo trainer<small>shows you combos, then it is your turn</small>', { seed: 23, box: 1 }) + boxItem(true) : this.cards ? item('deck', `See all ${DECK.length} cards<small>one is drawn, first to 5 wins</small>`, { seed: 23 }) : item('adapt', 'Adaptive enemy<small>learns how you fight</small>', { seed: 23, box: 1 })}</div>`, [PL, others().map((w) => 'f:' + w), [...L.map((_, i) => 'l:' + i), 'go'], ...(this.train ? [['combo', ...boxRow(true).flat()]] : [[this.cards ? 'deck' : 'adapt']])], 'p:' + (this.sel.p || S.place)); this.marks();
  }
  // a sheet of paper on top of everything
  sheet(html, rows, start) { this.stack.push({ rows: this.rows, el: this.el, root: this.root, old: document.activeElement }); const d = document.createElement('div'); d.className = 'veil'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.innerHTML = `<div class="sheet">${frame(780, 480, { w: 5, seed: 6 })}${tape(7)}${html}</div>`; this.o.append(d); this.root = d; this.setRows(rows, start); }
  close() { this.wait = null; const s = this.stack.pop(); if (!s) return; sfx.back(); const d = this.root; this.root = s.root; this.rows = s.rows; this.el = null; d.remove(); if (d.dataset.done) { this.o.innerHTML = ''; this.app.wipe(() => { this.app.leave(); this.title(); }); return; } if (d.dataset.pause) { this.o.innerHTML = ''; this.root = null; this.rows = []; this.app.resume(); return; } if (s.el) this.focus(s.el, false, true); }
  help() { this.sheet(`<h2>How to play</h2><div class="two">${BASIC().split('<h3>').slice(1).map((t) => `<div class="moves"><h3>${t}</div>`).join('')}</div><div class="three">${FIGHTERS.map((w, i) => `<div><div class="hero"><i>${swash(SPOT[w][0], 4 + i, { w: 84, dry: 1.4 })}</i>${face(w, 'win')}<h3>${WHO[w].name}</h3></div><div class="moves">${SPECIAL(w)}</div></div>`).join('')}</div><p class="tipp">Every hit fills the bar under your health, faster when you get hit. Full? Press ${cap('su')}</p><div class="end">${back('Close')}</div>`, [['back']]); this.root.firstChild.classList.add('wide'); }
  // all cards of the card fight
  deck() { this.sheet(`<h2>The cards</h2><p class="keysay">One card is drawn before the fight. Its rule is the same for both, in every round. Rounds are short, and five wins win the fight.</p><div class="deck"></div><div class="end">${back('Close')}</div>`, [['back']]); this.root.firstChild.classList.add('wide', 'cards'); const d = this.root.querySelector('.deck'); for (const c of DECK) d.append(cardOf(c)); }
  sound() { this.sheet(`<h2>Sound</h2><div class="one">${volume()}</div><div class="end">${back('Close')}</div>`, [['music'], ['sfx'], ['crowd'], ['back']]); this.root.firstChild.classList.add('small'); }
  // every key can be changed: choose what it is for, then press the new one
  keys() {
    const G = [['left', 'lp', 'lk'], ['right', 'mp', 'mk'], ['up', 'hp', 'hk'], ['down', 'sp', 'su'], ['pause']]; this.sheet(`<h2>Keys</h2><p class="keysay" role="status"></p><div class="keys">${G.flat().map((j) => `<button data-id="k:${j}"><b>${JOBS[j][1]}</b>${cap(j, { own: 1 })}<i>New key?</i></button>`).join('')}${item('usual', 'Back to normal', { seed: 9 })}</div><div class="end">${back('Close')}</div>`, [...G.slice(0, 4).map((r) => r.map((j) => 'k:' + j)), ['k:pause', 'usual'], ['back']]); this.tell();
  }
  tell(t = 'Choose one, then press the new key. The arrow keys walk too, and Esc always pauses. A controller works without any settings.') { const p = this.root.querySelector('.keysay'); if (p) p.textContent = t; }
  // waits for the new key of this job, or not any more
  asks(j) { this.wait = j; for (const b of this.root.querySelectorAll('.keys [data-id^="k:"]')) b.classList.toggle('wait', b.dataset.id === 'k:' + j); this.tell(j ? `Press the new key for ${JOBS[j][1]}. Esc: leave it as it is.` : undefined); }
  given(code, e) {
    if (e?.pad && code !== 'Escape') return;
    e?.preventDefault(); this.busy = performance.now(); const j = this.wait; if (code === 'Escape') { sfx.back(); return this.asks(null); } const other = give(j, code, e); if (other === false) { sfx.back(); return this.tell('This key cannot be used. Press another one.'); }
    sfx.pick(); this.asks(null); this.tell(other ? `Done! ${JOBS[other][1]} has no key now. Give it a new one.` : `Done! ${JOBS[j][1]} has a new key.`);
  }
  // this fighter is in the middle of the story
  goOn(w) { this.sheet(`<h2>${WHO[w].name}</h2><p class="end-text">${where(w)}</p><div class="list row">${item('cont', 'Continue', { seed: 4 })}${item('new', 'Start over', { seed: 7 })}</div><div class="end">${back('Close')}</div>`, [['cont', 'new'], ['back']]); this.root.firstChild.classList.add('small'); }
  // the beginning: what it is about
  intro(w) { this.clear(); this.root = this.o; this.name = 'intro'; this.sheet(`<div class="tale"><span class="pic">${swash('#f2bf4b', 6, { w: 84, dry: 1.2 })}<img src="img/blingo-win.webp" alt="Don Blingo"></span><div><h2>The big heist</h2>${INTRO.map((t) => `<p>${t}</p>`).join('')}</div><span class="pic r">${swash(SPOT[w][0], 5, { w: 84, dry: 1.2 })}<img src="img/${w}-ok.webp" alt="${WHO[w].name}"></span></div><div class="list row">${item('back', 'Go!', { seed: 4 })}</div>`, [['back']]); this.root.dataset.pause = 1; }
  // a card next to the figure. o: head, color, quote, text, facts, buttons
  card(name, o) { this.calm = performance.now() + 600; this.train = this.learn = false; this.runs = true; this.page('result', `<div class="result"><div class="won">${swash('#1a1613', 7, { dry: .35, w: 84 })}<h1 class="co${o.head.length > 11 ? ' long' : ''}" style="color:${o.color}">${o.head}</h1></div><div class="page">${frame(400, 210, { w: 5, seed: 9 })}${tape(4)}${o.quote ? `<q>${o.quote}</q>` : ''}${o.text ? `<p class="tell">${o.text}</p>` : ''}${o.facts ? `<dl>${o.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : ''}<div class="list">${o.buttons.map(([id, t], i) => item(id, t, { seed: 4 + i * 4 })).join('')}</div></div></div>`, [o.buttons.map((b) => b[0])]); this.name = name; }
  beaten(r) { this.card('beaten', { head: 'You lose', color: '#cfc4b4', quote: r.say, text: `${r.name} still stands in your way.`, buttons: [['again', 'Fight again'], ['home', 'Menu']] }); }
  belt(b) { this.card('belt', { head: b.title, color: COL.yellow, text: b.text, buttons: [['again', 'Run!']] }); }
  ending(r) { this.card('ending', { head: 'The belt is back!', color: COL.yellow, text: END[r.who], facts: [['Coins', r.coins], ['Mistakes', r.falls]], buttons: [['other', 'Play as another'], ['home', 'Menu']] }); }
  // how the way through the tower is played
  runList(w) { const [n, t] = RUNNER[w].skill; return `<div class="moves"><h3>On the way</h3><div>${caps('left', 'right')}</div><span><b>Run</b></span><div>${cap('up', { run: 1 })}</div><span><b>Jump</b>Hold it to jump higher. Land on guards to beat them, but not on spikes</span><div>${cap('lk', { run: 1 })}</div><span><b>${n}</b>${t}</span><h3>Good to know</h3><p class="rule">You have three lives. When they are gone, you are back at the last flag, and every flag fills them up. Whoever waits at the exit wants a fight.</p></div>`; }
  pause(w, train, run, net, card) { const C = CARDS[card], now = C ? `<p class="nowcard"><b>${C.name}</b> ${C.text}</p>` : ''; this.wait = null; this.o.innerHTML = ''; this.root = this.o; this.rows = []; this.el = null; this.stack = []; this.name = 'pause'; this.runs = !!run; this.learn = this.learn && !run; this.sheet(net ? `<h2>The fight goes on!</h2>${now}<div class="cols"><div class="list">${item('resume', 'Back to it', { seed: 4 })}${item('sound', 'Sound', { seed: 10 })}${item('keys', 'Keys', { seed: 13 })}${item('home', 'Leave', { seed: 12 })}</div>${moveList(w)}</div>` : `<h2>Pause</h2>${now}<div class="cols"><div class="list">${item('resume', 'Continue', { seed: 4 })}${item('again', run === 'run' ? 'Last flag' : 'Start again', { seed: 6 })}${item('other', 'Other fighter', { seed: 8 })}${item('sound', 'Sound', { seed: 10 })}${item('keys', 'Keys', { seed: 13 })}${train ? item('combo', S.combo ? 'Free practice' : 'Combo trainer', { seed: 14 }) : ''}${boxItem(train)}${item('home', 'Main menu', { seed: 12 })}</div>${run === 'run' ? this.runList(w) : moveList(w)}</div>`, net ? [['resume'], ['sound'], ['keys'], ['home']] : [['resume'], ['again'], ['other'], ['sound'], ['keys'], ...(train ? [['combo']] : []), ...boxRow(train), ['home']]); this.root.dataset.pause = 1; }
  // the tutorial is over
  learned(w) { this.clear(); this.root = this.o; this.name = 'learned'; this.sheet(`<h2>You know it all!</h2><p class="end-text">${WHO[w].name} is ready for a real fight. Start on Easy and block a lot.</p><div class="list row">${item('fight', 'Fight', { seed: 4 })}${item('train', 'Practice', { seed: 7 })}${item('home', 'Menu', { seed: 12 })}</div>`, [['fight', 'train', 'home']]); this.root.dataset.done = 1; this.root.firstChild.classList.add('small'); }
  result(r) {
    this.train = this.learn = this.runs = false; this.page('result', `<div class="result"><div class="won">${swash('#1a1613', 7, { dry: .35, w: 84 })}<h1 class="co" style="color:${r.won ? COL.yellow : '#cfc4b4'}">${r.won ? 'You win!' : 'You lose'}</h1></div><div class="page">${frame(400, 210, { w: 5, seed: 9 })}${tape(4)}<q>${r.say}</q>${r.learned || r.net ? `<p class="learned" role="status">${r.learned || ''}</p>` : ''}<dl><div><dt>Longest combo</dt><dd>${r.best}</dd></div><div><dt>Hits</dt><dd>${r.hits}</dd></div><div><dt>Blocked</dt><dd>${r.blocks}</dd></div><div><dt>${r.card || (r.net ? 'Online' : LEVEL[r.level])}</dt><dd>${r.score}</dd></div></dl><div class="list">${item('again', r.card ? 'Next card' : 'Rematch', { seed: 4 })}${item('other', 'Other fighter', { seed: 8 })}${item('home', 'Menu', { seed: 12 })}</div></div></div>`, [['again', 'other', 'home']]); if (r.net) this.roomNews(r.net);
  }
  clear() { this.wait = null; this.o.innerHTML = ''; this.root = null; this.rows = []; this.stack = []; this.el = null; this.name = ''; }
}
