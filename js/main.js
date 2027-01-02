// Puts everything together: loading, the pages of the menu, the fight.
import * as THREE from 'three';
import { View, TH } from './view.js';
import { readFigure, Quibbo } from './figure.js';
import { Glubbok } from './slime.js';
import { Golem } from './golem.js'; import { Puppet } from './twizzy.js';
import { Fighter } from './fighter.js';
import { FX } from './fx.js';
import { AIR, PLACES, empty, fetchPlace } from './stage.js';
import { world } from './ink.js';
import { ARENAS, FIGHTERS, WHO, RULE } from './data.js';
import { NONE, THROW, blowOf, newFight, newRound, step, take, winner } from './sim.js';
import { Brain, Dummy } from './ai.js';
import { BOOK, PAGES, Book, life } from './book.js'; import { BookView } from './bookview.js';
import { Hud } from './hud.js';
import { DUMMY, Menus } from './menus.js';
import { COL, TWO, bands, drawLogo, key, paper, swash } from './art.js';
import { fixed, job } from './keys.js'; import { initInput, keepHeld, letGo, padLook, read, readRun } from './input.js'; import { pad, shake } from './pad.js';
import { asleep, audioSleep, cheer, clap, initAudio, loadSounds, ooh, side, song } from './audio.js'; import { sfx } from './sounds.js';
import { S, anyone, foe, save } from './state.js';
import { Learner, fresh } from './learn.js'; import { Room, clean, LONG } from './net.js';
import { Boxes, dev } from './boxes.js';
import { Lesson } from './lesson.js'; import { Trainer } from './trainer.js';
import { Finish, drawings, veils } from './finish.js';
import { CARDS, DUEL, draw as drawCard } from './cards.js'; import { CardFx } from './cardfx.js'; import { ARMS, offer } from './arms.js'; import { hand } from './armory.js';
import { ROOMS, newRun, step as runStep } from './run.js'; import { RunHud, RunView } from './runview.js'; import { BELT, ROOM, foeOf, fresh as anew, roomOf, way } from './story.js'; import { dress } from './wear.js';
const $ = (q) => document.querySelector(q), ui = $('#ui'), wipeEl = $('#wipe'), backEl = $('#back'), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), soft = matchMedia('(prefers-reduced-motion: reduce)');
// a phone gets no fight of its own, only two bots to watch. Some phones say they have a fine pointer too, so small screens count as well
const phone = matchMedia('(pointer: coarse)').matches && (!matchMedia('(any-pointer: fine)').matches || Math.min(screen.width, screen.height) < 600), root = document.documentElement; root.classList.toggle('phone', phone); root.classList.toggle('dev', dev);
// V: a hundredth of the page on a phone that is held upright, U: a hundredth of a 16:9 picture. The same as --v and --u in style.css
const tall = () => phone && innerHeight > innerWidth, V = () => Math.min(innerWidth / 100, innerHeight * .0066), U = () => (tall() ? V() * 1.9 : Math.min(innerWidth / 100, innerHeight / 56.25));

// ---- loading ----
paper($('#paper')); addEventListener('resize', () => paper($('#paper')));
ui.innerHTML = `<div class="load"><canvas></canvas><div class="bar">${swash('#e4d6bb', 6)}${swash(COL.orange, 6)}</div></div>`;
{ const c = ui.querySelector('canvas'); c.style.width = 'calc(var(--u) * 46)'; drawLogo(c, U() * 46, 'ink'); }
const bar = (p) => ui.querySelector('.load')?.style.setProperty('--p', p);
let got = 0; async function load(url, a0 = 0, share = .9) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const all = +r.headers.get('content-length') || 1.26e6, R = r.body.getReader(), a = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; a.push(value); n += value.length; got = Math.max(got, a0 + clamp(n / all) * share); bar(got); } return URL.createObjectURL(new Blob(a)); }
const picture = (n) => { const i = new Image(); i.src = `img/${n}.webp`; return i.decode().catch(() => {}); };
let view, F, fx, rule, menu, fight, track, runs, don, model, wood; const twins = {}; const rhud = new RunHud($('#hud')); const stages = {}, hud = new Hud($('#hud')), boxes = new Boxes($('#game'));

// the colour behind a fighter in the menus, and which two are on the first page. Every visit shows another pair
const TINT = ['#efd3a2', '#d5dfb0', '#ecc3cf', '#c2d9e6'], PAIRS = [[0, 2], [3, 1], [2, 3], [1, 0], [3, 2], [0, 1], [2, 0], [1, 3], [0, 3], [2, 1], [3, 0], [1, 2]], HERO = 24; let turn = Math.floor(Math.random() * 2);
// ---- the state of the game ----
const G = { state: 'load', f: null, paused: false, acc: 0, hold: 0, slow: 0, rate: 1, brain: null, o: {}, ended: false, page: '' };
// the screen stays on while the bots fight
let lock = null; const awake = async (on) => { try { if (on) { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } else { const l = lock; lock = null; await l?.release(); } } catch { /* not possible here */ } };
const app = {
  wiping: false, phone,
  // the drawings of the arenas for the pages where you choose one. They come after the start, and those pages wait for them
  cards() { return app.drawn ||= Promise.all(ARENAS.flatMap((k) => [k, k + '-ink']).map(picture)); },
  // a brush covers the page, then fn changes it, then the brush leaves
  async wipe(fn) {
    if (app.wiping) return; app.wiping = true; letGo(); sfx.wipe(); wipeEl.className = 'in'; await sleep(soft.matches ? 60 : 440); const w = setTimeout(() => wipeEl.classList.add('wait'), 250);
    // a picture that does not load (no internet) must not leave an empty page behind
    try { await fn(); } catch (e) { if (!/^Picture missing/.test(e?.message)) throw e; console.warn(e.message); net?.stop(); net = null; app.leave(); G.state = 'load'; menus.title(); menus.lost(); } finally { clearTimeout(w); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); wipeEl.className = 'out'; await sleep(soft.matches ? 60 : 300); app.wiping = false; await sleep(220); if (!app.wiping) wipeEl.className = ''; }
  },
  // which drawing stands behind the page
  scene(name, again) {
    G.page = name; if (name === 'select' || name === 'place') for (const k of ARENAS) fetchPlace(k).catch(() => {}); if (name === 'phone') fetchPlace(S.place).catch(() => {}); if (G.state !== 'menu' || G.show) { app.leave(); G.state = 'menu'; view.scene = menu; for (const q of F) { menu.add(q.o); q.reset(); q.clip = null; q.paint = 0; } song('menu'); } view.size(); view.r.setClearColor('#f5eee3', 0); G.blank = false; if (name === 'title') { G.on = []; G.m = 0; backEl.innerHTML = ''; F.forEach((q) => { q.o.visible = false; }); return show(); }
    const two = name === 'phone', up = two && tall(), on = G.on = name === 'select' ? [0, 1, 2, 3] : two ? [again ? G.on[0] : turn++ % 4] : []; F.forEach((q, i) => { q.o.visible = on.includes(i); q.fig.dry = name === 'select'; }); backEl.innerHTML = ''; if (!on.length) return;
    // one big hero: who was played last, on the phone somebody else every time
    if (two) { const n = on[0], q = F[n]; G.m = [19.5, 18, 17.5, 17.5][n]; G.y = 22; q.mx = up ? 0 : HERO / G.m; q.face = -1; q.want1 = 1; } else { G.m = 9.4; G.y = 5; F.forEach((q, i) => { q.mx = ((i - 1.5) * 23.7 + .5) / G.m; q.face = i > 1 ? -1 : 1; }); } app.lay();
    backEl.innerHTML = on.map((n, i) => `<i class="${two || i > 1 ? 'r' : ''}" style="${up ? 'left:calc(50% - var(--v) * 33);top:calc(var(--ct) + var(--v) * 9);width:calc(var(--v) * 66);height:calc(var(--v) * 40)' : two ? `left:calc(50% + var(--u) * ${HERO - 20});top:calc(50% - var(--u) * 11);width:calc(var(--u) * 40);height:calc(var(--u) * 28)` : `left:calc(50% + var(--u) * ${i * 23.7 - 46});top:calc(50% - var(--u) * 13.5);width:calc(var(--u) * 22.4);height:calc(var(--u) * 17.5)`}">${swash(TINT[n], 3 + n, { w: 86, dry: 1.7 })}</i>`).join(''); if (two) setTimeout(() => backEl.querySelectorAll('i').forEach((q) => q.classList.add('on')), 260);
  },
  // the camera of the menu: G.m units (hundredths of the page) are one metre, the floor lies G.y units under the middle
  lay() { if (G.state !== 'menu' || !G.m) return; view.size(); if (G.page === 'phone' && tall()) { const h = view.vh / (V() * 100 / 4.4); view.still(h, h / 2 - .3); } else { const k = U() * G.m; view.still(view.vh / k, G.y / G.m); } for (const q of F) { q.x0 = q.x1 = q.mx; q.y0 = q.y1 = 0; q.fig.m.u.sweep.value.set(q.mx * .8 - .8, 2.7); } },
  pick(i) { if (G.page !== 'select') return; F.forEach((q, k) => { const on = k === i, was = q.want1; q.want1 = on ? 1 : 0; if (on && was !== 1) k > 1 ? q.play('win', k > 2 ? 110 : 74) : q.play(k ? 'mp' : 'mk'); }); backEl.querySelectorAll('i').forEach((q, k) => q.classList.toggle('on', k === i)); },
  shown(w) { sfx.greet(FIGHTERS.indexOf(w), .05); },
  play(o) { G.o = o; return app.wipe(() => (o.story ? beginStory(true) : begin())); },
  again() { if (G.o.surprise && (G.o.cards || G.o.arms)) G.o.foe = anyone(); return app.wipe(() => (G.o.story ? beginStory() : begin())); },
  resume() { G.paused = false; menus.clear(); if (G.choose) menus.arms(G.choose); letGo(); keepHeld(G.state !== 'run'); audioSleep(away); view.last = 0; },
  // the weapon fight: this one is in the hand while the brush is on it, and with take it stays there
  hold(id) { const c = G.choose; if (c && c.id !== id) { c.id = id; hand(G.F[0], id); } },
  take(id) { const c = G.choose, f = G.f; if (!c) return; app.hold(id); G.choose = null; f.pt = 0; f.wait = false; G.took = [id, c.foe]; take(f.p[0], id); take(f.p[1], c.foe); $('#hud').classList.remove('choosing'); hud.arms(G.took); menus.clear(); letGo(); keepHeld(true); view.wide = 1; G.acc = 0; sfx.arms(id); fx.dust(f.p[0].x, .8); },
  halted() { pause(); },
  // the fight of the bots stands still or goes on
  // a room for two over the internet. Without a code it is a new one
  room(code) {
    app.offline(); const n = net = new Room({
      code: () => net === n && menus.waiting(n), change: () => net === n && menus.roomNews(n), gone: (why) => net === n && lost(why),
      open: () => { if (net !== n) return; if (document.hidden || !document.hasFocus()) { document.title = 'Your friend is here!'; } sfx.star(1); calm(() => net === n && !n.dead, () => app.cards().then(() => menus.room(n))); },
      go: (g) => { if (net !== n) return; const o = { ...g, net: n, book: !g.card }; sfx.start(); calm(() => net === n && !n.dead, () => { G.o = o; return begin(); }); },
    }, app.link, $('#version').textContent); n.opt = app.peer; n.start(code); return n;
  },
  offline() { net?.stop(); net = null; G.net = null; },
  get net() { return net; },
  halt() { if (G.state !== 'fight' || !G.o.watch) return false; G.paused = !G.paused; view.last = 0; return G.paused; },
  // the story from the beginning again
  anew() { anew(); },
  // the combo trainer on or off, in the middle of the practice
  trainer() { if (G.f && G.o.train) { G.o.how = 0; coach(); } },
  boxes() { S.boxes = !S.boxes; save(); menus.boxes(); },
  leave() { if (G.show) hide(); G.bv?.end(); G.bv = null; if (G.run) { runs.end(); G.run = null; rhud.o.innerHTML = ''; rhud.o.hidden = true; fight.add(fx.o); fx.clear(); } $('#hud').classList.remove('alarm', 'choosing'); G.choose = G.took = null; rule.end(); for (const q of [...F, ...Object.values(twins)]) { CardFx.dress(q, ''); hand(q, ''); } for (const q of F) dress(q); if (don) don.o.visible = false; for (const w in twins) twins[w].o.visible = false; G.fin?.end(); G.fin = null; $('#hud').classList.remove('film'); root.classList.remove('watching'); awake(false); if (G.f) { hud.end(); fx.clear(); G.f = null; G.lesson = G.trainer = null; for (const q of G.F) q.foe = null; } G.paused = false; view.side = 0; world.duo.value = 0; world.tint.value.set('#ffffff'); for (const k in stages) stages[k].o.visible = false; document.body.classList.remove('fighting'); },
};
const menus = new Menus(ui, app);
// a brush that comes from outside waits until the one that is moving has finished
let net = null; addEventListener('pagehide', () => net?.stop()); async function calm(still, fn) { while (app.wiping) await sleep(40); if (still()) app.wipe(async () => { if (still()) await fn(); }); }
// the friend has gone, or the connection. After the match the page with the result stays
function lost(why) { if (G.o.net && G.f && (G.state === 'result' || winner(G.f) >= 0)) return menus.roomNews(net); calm(() => !!net?.dead, () => { app.leave(); menus.gone(why); }); }

// a floor of wood sounds softer than one of stone
const hard = (k) => k !== 'ring' && k !== 'swamp';
// the light in each place
const TONE = { ring: '#ffffff', temple: '#fff3ea', swamp: '#edf3ff', street: '#e2e4fa', sewer: '#e4f2dc', kitchen: '#fffaf0', casino: '#ffeede', laser: '#def0f4', vault: '#f2f4f6', roof: '#e2e0fa' };
// the figure of an enemy in the story, in the right clothes
const body = (q) => { if (q.look === 'don') { don ||= new Fighter('rukko', new Golem(true), fight); don.o.visible = true; return don; } const f = F[FIGHTERS.indexOf(q.who)]; dress(f, q.look); return f; };
// two of the same: the name alone would not say who it was
const victor = (i) => (!G.F?.[1].two ? called(G.f.p[i]) + ' wins' : i === (G.net ? G.net.me : 0) ? 'You win' : G.net ? 'Your friend wins' : 'You lose');
// both have taken the same fighter: the second one has a body of its own, in other colours
const twin = (w) => { if (!twins[w]) { const q = twins[w] = new Fighter(w, w === 'quibbo' ? new Quibbo(model) : w === 'glubbok' ? new Glubbok() : w === 'twizzy' ? new Puppet(wood) : new Golem(), fight); q.want1 = 1; q.two = true; q.fig.m.u.dye.value = -TWO[w][0]; } return twins[w]; };
const called = (p) => p.cast?.name || WHO[p.who].name, inked = (p) => p.cast?.color || COL[p.who];
// ---- the fight ----
async function begin() {
  app.leave(); menus.clear(); $('#hud').classList.toggle('boss', !!G.o.story); if (G.state !== 'fight') G.state = 'wait'; for (const q of F) q.o.visible = false; root.classList.toggle('watching', !!G.o.watch); view.size(); const N = G.net = G.o.net || null; if (N) G.o.wait = 0; const pl = G.place = G.o.story || N ? G.o.place : S.place, st = stages[pl] || await place(pl); warm(); for (const k in stages) { stages[k].o.visible = k === pl; if (k !== pl && !ARENAS.includes(k)) empty(stages[k]); } G.stage = st; world.tint.value.set(TONE[pl]);
  const o = G.o, foe1 = o.story && o.foe; if (o.learn) o.train = true; const [me, you] = N ? o.who : o.watch ? PAIRS[turn++ % PAIRS.length].map((i) => FIGHTERS[i]) : [S.who, o.learn ? { quibbo: 'glubbok', glubbok: 'quibbo', rukko: 'twizzy', twizzy: 'quibbo' }[S.who] : foe1 ? foe1.who : o.foe || foe()]; const card = G.card = !o.cards ? '' : N ? o.card : o.card || drawCard(S.deck); if (card && !N) save(); const book = !!o.book && !(o.train || o.learn || card || o.arms || o.story); G.f = newFight(me, you, { train: !!o.train, card, arms: !!o.arms, seed: N ? o.seed : 1 + Math.floor(Math.random() * 1e9), ...(book ? { book, time: BOOK.time, a: { hp: life(me) } } : 0), b: book ? { hp: life(you) } : foe1 && { hp: foe1.hp, pow: foe1.pow } }); G.F = [me, you].map((w, i) => (i && w === me && !foe1 ? twin(w) : F[FIGHTERS.indexOf(w)])); if (me === you) G.f.p[1].cast = { two: true, color: TWO[you][1], look: you + '2' }; if (foe1) { G.F[1] = body(foe1); G.f.p[1].cast = foe1.name && foe1; dress(G.F[0], '', pl === 'roof'); st.at(o.x); st.take(false); if (ROOM[pl].alarm) $('#hud').classList.add('alarm'); } G.F.forEach((q, i) => { fight.add(q.o); q.o.visible = true; q.reset(); q.clip = null; q.fig.dry = false; q.fig.m.u.paint.value = 1; q.face = i ? -1 : 1; q.foe = G.F[1 - i]; });
  backEl.innerHTML = ''; const lv = o.watch ? 1.9 : foe1 ? foe1.level : S.level; if (foe1) for (const p of G.f.p) p.wins = RULE.wins - 1; G.bot = o.watch ? new Brain(0, lv) : null; G.lesson = o.learn ? new Lesson(G.f, taught) : null; view.wide = o.learn ? 1.24 : 1; G.brain = N ? null : G.lesson || (o.train ? new Dummy(1, DUMMY[o.how || 0]) : new Brain(1, lv, Math.random, { know: G.know = S.adapt && !o.watch && !foe1 && !card && !o.arms ? new Learner(1, S.know[me] ||= fresh()) : null })); if (N) G.know = null; G.acc = G.hold = G.slow = 0; G.ended = false; G.wallT = [0, 0]; view.scene = fight; view.r.setClearColor(foe1 ? AIR[pl] : '#6f6780', 1); view.side = 0; G.state = 'fight'; hud.start(G.f, { train: o.train, watch: o.watch, me: N ? N.me : 0, net: !!N }); if (book) { G.f.book = new Book(G.f); paged(); } coach(); if (o.surprise && !card && !o.arms) setTimeout(() => { if (G.f?.p[1].who !== you || G.o !== o || G.paused || G.f.round !== 1) return; hud.shout(WHO[you].name + '!', { ms: 900, two: 1, ink: COL[you] }); sfx.greet(FIGHTERS.indexOf(you)); }, 250); for (const q of G.F) CardFx.dress(q, card); rule.start(card || (o.arms ? 'life' : '')); if (card) { hud.deal(card, DUEL.show / 60); sfx.deal(); } if (o.watch) { menus.watch(); awake(true); } letGo(); keepHeld(true); song(foe1 ? (pl === 'roof' ? 'chase' : 'brawl') : pl); document.body.classList.add('fighting'); if (o.train) { G.f.pt = 168; G.f.phase = 'ready'; } if (o.arms) choose();
  for (let i = 0; i < 2; i++) one(); for (const q of G.F) { q.x = q.x1; q.y = q.y1; } view.follow(1, G.f, G.F[0], G.F[1], true); draw(0); draw(0);
}
// the weapon fight, before every round: the enemy has taken something already, and the player takes one of three. Never the same twice in a row
function choose() {
  const f = G.f, was = G.took || [], foe = offer([was[1]])[0], c = G.choose = { foe, who: f.p[1].who, list: offer([was[0], foe]), round: f.round, wins: f.p.map((p) => p.wins), need: f.need, id: '' }; f.wait = true; hand(G.F[0], ''); hand(G.F[1], foe); hud.arms([]); $('#hud').classList.add('choosing'); view.wide = 1.8; menus.arms(c); if (f.round === 1) sfx.greet(FIGHTERS.indexOf(c.who), .5);
}
// the pages of the book, as long as the fight is in one. In the tutorial that is only one lesson
function paged() { const f = G.f, b = f.book; if (G.bv && G.bv.book !== b) { G.bv.end(); G.bv = null; fx.clear(); } if (b && !G.bv) G.bv = new BookView(f, { view, stage: G.stage.o, F: G.F, hud, me: G.o.watch ? null : G.net ? G.net.me : 0 }); }
// the combo trainer, if the player has switched it on, or the tips
function coach() {
  const o = G.o, f = G.f, me = f.p[0].who, on = o.train && !o.learn && S.combo; for (const e of document.querySelectorAll('#hud .combos, #hud .combos ~ .skip')) e.remove(); hud.was = hud.li = null; if (o.train && !o.learn) view.wide = on ? 1.2 : 1; G.trainer = on ? new Trainer(f, Array.isArray(S.combos[me]) ? S.combos[me] : [], coached) : null; if (on) G.brain = new Dummy(1, 'stand'); hud.tip(!o.watch && !o.learn && !on && (o.train || S.played < 3), o.train);
}
function coached(k) {
  const T = G.trainer; if (!T) return; if (k === 'point') sfx.star(0); else if (k === 'miss') sfx.back(); else if (k === 'done') { sfx.star(1); cheer(.5); clap(.6); G.stage.cheer = Math.max(G.stage.cheer, .6); S.combos[G.f.p[0].who] = T.have.flatMap((h, i) => (h ? [i] : [])); save(); if (T.have.every(Boolean)) sfx.perfect(); }
  // both stand in the middle again
  else if (k === 'place') { G.F.forEach((q, i) => { const p = G.f.p[i]; q.x = q.x0 = q.x1 = p.x; q.face = p.face; fx.dust(p.x, .8); }); }
}
// what the tutorial tells: a point, a whole lesson, everything
function taught(k) { if (k === 'point') return sfx.star(0); if (k === 'done') { sfx.star(1); cheer(.4); if (G.stage) G.stage.cheer = Math.max(G.stage.cheer, .5); return; } const f = G.f; setTimeout(() => { if (G.f !== f || G.state !== 'fight') return; G.paused = true; letGo(); sfx.perfect(); clap(1); menus.learned(f.p[0].who); }, 350); }
// one 60th of a second
function one() {
  if (G.choose) { const f = G.f; read(); f.pt = Math.min(168, f.pt + 1); G.F.forEach((q, i) => q.update(f.p[i], f, f.p[1 - i], 1 / 60)); return; }
  const f = G.f, was = f.phase, left = G.auto || G.bot, N = G.net, L = N?.step; let ins;
  // over the internet the keys of both come from net.js, and without the ones of the friend it does not go on
  if (N && was === 'fight') { if (L.r !== f.round) f.t = 0; ins = L.next(f.round, () => (G.paused || away ? NONE : left ? left.act(f) : read())); if (!ins) return false; } else if (N) { read(); ins = [NONE, NONE]; } else { let inp = read(); if (G.trainer && was === 'fight') inp = G.trainer.act(f, inp); ins = [was === 'fight' ? (left ? left.act(f) : inp) : NONE, G.brain.act(f)]; }
  if (f.book !== (G.bv?.book || null) && (f.book || G.bv)) paged(); const ev = step(f, ins).slice(); if (N && was === 'fight') { L.check(f); if (L.broken) { N.end('apart', true); return false; } } G.F.forEach((q, i) => q.update(f.p[i], f, f.p[1 - i], 1 / 60)); for (const e of ev) happen(e);
  if (!f.stop) f.p.forEach((p, i) => { side(p.x / RULE.wall); sounds(f, p, G.F[i]); }); side();
  // somebody is pushed against the wall
  f.p.forEach((p, i) => { const s = p.x > 0 ? 1 : 0, near = Math.abs(p.x) - (f.wall - .35), push = ['hit', 'fly', 'blocked'].includes(p.st); G.wallT[s] = Math.max(G.wallT[s] * .9, near > 0 ? near * (push ? 1.3 : .35) : 0); if (near > .3 && push && !G.rope) { G.rope = 30; side(p.x / RULE.wall); G.place === 'ring' && f.wall === RULE.wall ? sfx.rope() : sfx.wall(); side(); } }); if (G.rope > 0) G.rope--; G.stage.push[0] = f.wall < RULE.wall ? 0 : G.wallT[0]; G.stage.push[1] = f.wall < RULE.wall ? 0 : G.wallT[1];
  const T = f.opt.train; const news = f.time !== G.sec; G.sec = f.time; if (news && !T && f.phase === 'fight' && f.time % 60 === 0 && f.time <= 600 && f.time > 0) sfx.tick(f.time <= 300); if (!T && f.phase === 'fight' && f.t % 54 === 0 && f.p.some((p) => p.hp < p.max * .2)) sfx.heart(); if (f.phase === 'over' && !G.ended) over(f);
}
// the newer special moves, and which of them are kicks
const MORE = /^[fbj]sp$/, FOOT = (w, id) => !w && MORE.test(id) || w === 3 && /^[bj]sp$/.test(id);
// what is heard while they move: a swing when the arm flies (not when the button is pressed), feet, voices
function sounds(f, p, q) {
  const w = q.kind, stone = hard(G.place), b = blowOf(p), t = p.t, chance = (k) => Math.random() < k;
  if (f.dark > 0 && f.by !== p.i) return;
  if (b && (p.st === 'attack' || p.st === 'airhit')) {
    if (t === Math.max(1, b.s - 3) && !b.none && (p.mv.rank !== 4 || MORE.test(p.mv.id)) && !b.ride) { sfx.whoosh(b.w, w, p.mv.id.at(-1) === 'k' || FOOT(w, p.mv.id) || (!w && b.act.startsWith('su') && b.act !== 'su4')); if (chance([0, .25, .5, 1][b.w])) sfx.effort(b.w, w); }
    if (p.mv.id === 'sp') { if (t === b.s - 3) [sfx.tongue, sfx.stretch, sfx.heave, sfx.lasso][w](); if (w < 2 && t === b.s + b.a + (w ? 8 : 5)) w ? sfx.twang() : sfx.slurp(); } if (p.mv.id === 'dsp' && !w && (t === 9 || t === 17)) sfx.flip(); if (b.ride && t >= b.s && t < b.s + b.a) { if ((t - b.s) % 7 === 0) b.act === 'roll' ? sfx.rolling(stone) : sfx.step(2, stone); if ((t - b.s) % 5 === 0) fx.dust(p.x - p.face * .5, .75, -p.face); } if (p.mv.id === 'bsp' && w === 1 && t === b.s + b.a + 6) sfx.twang(); if ((b.act === 'su3' || p.mv.id === 'bsp') && w === 2 && t === b.s) { sfx.quake(stone); view.hit(2); fx.quake(p.x + p.face * 1.15); G.stage.cheer = Math.max(G.stage.cheer, .7); }
    if (b.run && w === 1 && t === b.s) { sfx.wave(stone); view.hit(1.3); fx.dust(p.x + p.face * 1.1, 1.5); G.stage.cheer = Math.max(G.stage.cheer, .7); }
  }
  if (p.st === 'throw' && p.hung) { if (t === 3) sfx.lift(w); if (t >= 22 && t < 84 && (t - 22) % 15 === 0) sfx.dance((t - 22) / 15); if (t === 94) sfx.fling(w); } else if (p.st === 'throw') { const T = THROW[p.who]; if (t === Math.round(T.at * .24)) sfx.lift(w); if (t === Math.round(T.at * .70)) sfx.fling(w); } if (p.st === 'rise' && t === 1) sfx.rise(w);
  const n = Math.floor(q.wp * 2); if (n !== q.foot) { if (p.walk && p.st === 'free' && f.phase === 'fight') sfx.step(w, stone); q.foot = n; }
  const low = p.low && p.st === 'free'; if (low && !q.lowS && f.phase === 'fight') sfx.crouch(w); q.lowS = low;
}
// what begins and ends a round
const CALL = { ring: (n) => sfx.bell(n), temple: () => sfx.gong(), swamp: (n) => sfx.horn(n) };
function happen(e) {
  G.log?.push({ ...e });        // for the test
  G.lesson?.see(e); G.trainer?.see(e);
  const f = G.f, q = G.F, sl = (i) => q[i].kind, pl = G.place, stone = hard(pl); side((e.x ?? 0) / RULE.wall);
  switch (e.k) {
    case 'round': if (!f.opt.train) { const last = f.p.every((p) => p.wins >= f.need - 1), old = f.round; setTimeout(() => { if (G.f !== f || G.paused || f.round !== old) return; if (f.book) { hud.shout('Into the book!', { ms: 850, two: 1 }); sfx.round(false); if (!G.o.watch && S.played < 6) setTimeout(() => G.f === f && f.phase !== 'over' && hud.note('Empty their health bar. Then a <b>heavy hit</b> knocks them through the page!'), S.played < 3 ? 9000 : 0); return; } hud.shout(G.o.story ? G.o.foe.title : last ? 'Last round' : 'Round ' + e.n, { ms: 850, two: last }); sfx.round(last); const t = e.n > 1 && noticed(f); if (t) hud.note(t); }, e.n === 1 && !G.o.arms ? (G.o.surprise && !G.card ? 1450 : 1250) + f.lead * 1000 / 60 : 350); } break;
    case 'go': if (!f.opt.train) { hud.shout('Fight!', { ms: 520, ink: COL.yellow }); sfx.fight(); CALL[pl]?.(1); cheer(.6); if (G.stage) G.stage.cheer = .6; } setTimeout(() => G.f === f && !f.opt.train && hud.tipOff(), 9000); break;
    case 'rip': { const k = sl(e.i); G.bv.crack(e.i); if (!G.lesson) hud.shout('Riiip!', { ms: 520, low: 1, two: 1, w: 40, c: '#1a1613', ink: COL.yellow }); sfx.tear(stone); sfx.rip(); sfx.smash(.8); sfx.faint(k); view.hit(1.8); cheer(.9); clap(.7); G.stage.cheer = 1; G.slow = .22; break; }
    case 'page': sfx.wipe(); sfx.tear(stone); G.bv.turn(e.n); fx.clear(); q.forEach((a, i) => { a.reset(); a.face = f.p[i].face; a.update(f.p[i], f, f.p[1 - i], 1 / 60); a.x = a.x1; a.y = a.y1; }); view.follow(1, f, q[0], q[1], true); if (!G.lesson) setTimeout(() => G.f === f && hud.shout(e.last ? 'Last page!' : PAGES[e.n], { ms: 900, two: 1, ink: e.last ? COL.yellow : COL.cream }), 380); break;
    case 'on': sfx.fight(); break;
    case 'move': if (e.rank === 4) { side(f.p[e.i].x / RULE.wall); const k = sl(e.i); if (e.id === 'sp') { [() => sfx.effort(2, 0), sfx.arm, () => { sfx.tear(stone); fx.tear(e.x ?? f.p[e.i].x, f.p[e.i].face); }, sfx.strum][k](); } else if (e.id === 'dsp') [sfx.hop, sfx.puddle, sfx.curl, sfx.heap][k](); else if (e.id === 'fsp') [sfx.hop, sfx.stretch, sfx.heave, sfx.flip][k](); else if (e.id === 'bsp') [sfx.flip, sfx.arm, () => sfx.effort(3, 2), sfx.lasso][k](); else [sfx.hop, sfx.puddle, sfx.heave, sfx.pluck][k](); if (MORE.test(e.id)) sfx.effort(2, k); } break;
    // out of the air onto the floor
    case 'flop': { const k = sl(e.i); if (k === 2) { sfx.quake(stone); fx.quake(e.x); view.hit(1.6); G.stage.cheer = Math.max(G.stage.cheer, .5); } else if (k === 1) { sfx.fall(1, stone); view.hit(.7); } fx.dust(e.x, [.8, 1.5, 1.6, .9][k]); break; }
    case 'snare': sfx.loop(); fx.dust(e.x, .6); break; case 'snap': sfx.pluck(); fx.dust(e.x, 1); view.hit(.4); break;
    case 'full': sfx.full(); hud.full(e.i); break;
    case 'super': { const s = sl(e.i); sfx.super(s); fx.begin(e.x, 1.05, s, f.dark / 60 + .1, q[e.i].two); hud.shout(e.name, { ms: 760, two: 1, ink: inked(f.p[e.i]), low: 1, w: 58 }); view.hit(.4); cheer(.5); G.stage.cheer = Math.max(G.stage.cheer, .5); break; }
    case 'next': if (e.act === 'geyser') { sfx.geyser(); fx.dust(e.x, 1.1); } break;
    case 'jump': sfx.jump(sl(e.i)); fx.dust(e.x, .7); break;
    case 'dash': sfx.dash(sl(e.i), stone); fx.dust(e.x, .8, -e.dir); break;
    case 'land': sfx.land(sl(e.i), stone); if (e.heavy) sfx.fall(sl(e.i), stone); fx.dust(e.x, e.heavy ? 1.2 : .8); if (e.heavy) view.hit(.3); break;
    case 'hit': { const v = 1 - e.i, dir = f.p[e.i].face; if (!G.o.watch && !G.fin) { const mine = v === (G.net ? G.net.me : 0); shake((mine ? .5 : .22) + e.w * .14, 60 + e.w * 45); } fx.hit(e, dir, sl(v), q[v].two); q[v].flash = [0, .35, .5, .7][e.w]; if (sl(v) === 1) q[v].fig.jolt = [0, .6, .85, 1.15][e.w]; view.hit([0, .35, .8, 1.5][e.w] + (e.ko ? 1 : 0), dir); e.act === 'throw' ? sfx.slam(sl(v), stone) : sfx.hit(e.w, sl(v), e.act.at(-1) === 'k' || /^(dsp|su[12356])$/.test(e.act) && !sl(e.i) || FOOT(sl(e.i), e.act)); if (e.arm) { sfx.arms(e.arm, e.w); fx.word(e, ARMS[e.arm].word); } else if (e.pull) sfx.snap(); if (sl(e.i) === 2 && e.act === 'sp') { sfx.smash(); fx.shatter(e.x, e.y, dir, e.i); } if (e.counter) sfx.counter(); if (e.combo > 1) sfx.combo(e.combo); if (e.w > 2) sfx.rip(); if (!e.ko && (e.w > 1 || Math.random() < .5)) sfx.hurt(e.w, sl(v)); if (!e.ko && (e.act === 'throw' || e.counter && e.w > 1)) ooh(1); if (e.combo === 3) clap(.7); hud.hit(e); const c = e.ko ? 1 : e.w > 2 ? .55 : e.combo > 3 ? .5 : 0; if (c) { cheer(c); G.stage.cheer = Math.max(G.stage.cheer, c); } if (pl === 'temple' && e.w > 2 && G.stage.bell) G.stage.bell(.5); break; }
    case 'life': rule.hearts(e.x, e.y, q[e.i]); break;
    case 'drop': sfx.ink(); rule.splash(e.x); view.hit(.35); break;
    case 'inked': q[e.i].flash = .5; if (sl(e.i) === 1) q[e.i].fig.jolt = .85; view.hit(.8); sfx.hurt(2, sl(e.i)); hud.ouch(e.i, 2); break;
    case 'wall': sfx.bump(stone); view.hit(1); fx.dust(e.x, 1.4); fx.shatter(e.x, .7, -f.p[e.i].face); break;
    case 'block': if (f.p[e.i].A?.shield) sfx.arms('umbrella'); if (sl(1 - e.i) === 2 && f.p[1 - e.i].mv?.id === 'sp') { sfx.smash(.7); fx.shatter(e.x, e.y, f.p[1 - e.i].face, 1 - e.i); } fx.block(e, f.p[1 - e.i].face); sfx.block(e.w, sl(e.i)); view.hit(.18 * e.w, f.p[1 - e.i].face); break;
    case 'grab': sfx.grab(sl(1 - e.i)); break;
    case 'tech': sfx.tech(); fx.block({ x: e.x, y: e.y, w: 2 }, 1); break;
    case 'fall': sfx.fall(sl(e.i), stone); fx.dust(e.x, 1.3); view.hit(.7); break;
    case 'end': letGo(); if (G.know) save(); if (e.ko) { G.hold = soft.matches ? .3 : .62; G.slow = 1.1; world.duo.value = 1; hud.shout('K.O.', { ms: 1500, w: 46, top: '16%', c: '#1a1613', ink: COL.cream }); sfx.ko(stone); setTimeout(() => { if (G.f === f && !G.paused) for (const i of [0, 1]) if (i !== e.win) sfx.faint(sl(i)); }, 650); cheer(1); clap(1); G.stage.cheer = 1; } else { hud.shout('Time!', { ms: 1100 }); (CALL[pl] || sfx.gong)(3); } break;
  }
}
// what the adaptive enemy has learned, in one sentence
const noticed = (f) => { const t = G.know?.tell(f.p[0].who); return t ? `${WHO[f.p[1].who].name} has noticed: ${t}` : ''; };
// the big finish: a film after the match, always. Enter, the button or a tap skips it
function film(f) {
  G.bv?.full();
  rule.end(); if (G.card !== 'sketch') for (const q of G.F) CardFx.dress(q, '');
  for (const q of G.F) if (q.arm) q.arm.w.o.visible = !(q.arm.off = true);
  const w = winner(f), [W, L] = [G.F[w], G.F[1 - w]], h = $('#hud'), say = hud.words; G.hold = G.slow = G.acc = 0; world.duo.value = 0; say.innerHTML = ''; h.classList.add('film'); h.insertAdjacentHTML('beforeend', `<button class="skip" data-skip tabindex="-1">${phone ? '<b>Skip</b>' : fixed('Enter', 'Pad0', 1) + ' Skip'}</button>`); if (G.net && G.paused) app.resume(); letGo();
  W.foe = L.foe = null; G.fin = new Finish(W, L, { fx, view, stage: G.stage, place: G.place, words: () => { if (f.perfect) sfx.perfect(); hud.shout(f.perfect ? 'Perfect!' : victor(w), { two: 1, ms: 1500, ink: inked(f.p[w]), w: 80, low: 1 }); } });
}
function filmFrame(dt) {
  const f = G.f, n = G.fin; if (G.paused) { view.draw(); return; } if (n.update(dt)) return filmed(); G.stage.update(dt * (n.stop > 0 ? 0 : 1), f); view.draw();
}
// the film is over: both stand where it ended
function filmed() { const f = G.f, n = G.fin, w = winner(f), p = f.p[w], l = f.p[1 - w]; Object.assign(p, { x: G.F[w].x1, y: 0, st: 'free', t: 0, mv: null, face: n.d, vx: 0, vy: 0 }); Object.assign(l, { x: n.d * (n.last[0] > 1.5 ? -1 : 2.4), y: 0, st: 'ko', t: 99, mv: null, vx: 0, vy: 0 }); G.fin.over = true; if (G.F[w].arm) G.F[w].arm.off = false; f.pt = 205; G.acc = 0; one(); one(); }
// a round is over: say who has won, then the next round or the last page
function over(f) {
  if (f.pt >= 64 && winner(f) >= 0 && !G.fin) return film(f);
  if (f.pt === (G.card || G.o.arms ? 56 : 82)) { if (f.perfect) sfx.perfect(); hud.shout(f.win < 0 ? 'Draw' : f.perfect ? 'Perfect!' : victor(f.win), { two: 1, ms: 1500, ink: f.win < 0 ? COL.cream : inked(f.p[f.win]), w: 80 }); if (f.win >= 0) { sfx.greet(FIGHTERS.indexOf(f.p[f.win].who), .4); } hud.wins.length && f.win >= 0 && hud.round2?.(); }
  if (f.pt < ((G.card || G.o.arms) && winner(f) < 0 ? 138 : 205)) return; const w = winner(f); G.ended = true;
  if (w < 0) { app.wipe(() => { if (G.f !== f) return; newRound(f); letGo(); keepHeld(true); G.F.forEach((q, i) => { q.reset(); q.face = i ? -1 : 1; }); fx.clear(); rule.round(); hud.round(); hud.tipOff(); G.ended = false; G.slow = 0; if (G.o.arms) choose(); one(); view.follow(1, f, G.F[0], G.F[1], true); }); return; }
  if (G.o.story) return after(f, w);
  const me = G.net ? G.net.me : 0, p = f.p[me], say = WHO[f.p[w].who].say; $('#hud').hidden = true;
  if (G.o.watch) { view.side = tall() ? 0 : .17; sfx.win(); clap(1); G.state = 'result'; menus.watched({ who: f.p[w].who, say: say[Math.floor(Math.random() * say.length)] }); return; }
  if (!G.net) { S.played++; if (w === 0) S.wins++; save(); } view.side = .17; w === me ? (sfx.win(), clap(1)) : sfx.lose(); G.state = 'result'; menus.result({ net: G.net, won: w === me, say: say[Math.floor(Math.random() * say.length)], best: p.stats.best, hits: p.stats.hits, blocks: p.stats.blocks, level: S.level, card: CARDS[G.card]?.name, arms: !!G.o.arms, pages: f.book && f.book.rips, learned: noticed(f), score: `${p.wins} : ${f.p[1 - me].wins}` });
}
function draw(dt) { const f = G.f, al = clamp(G.acc), [a, b] = G.F; if (G.fin?.over) { G.F[winner(f)].draw(al, dt); G.fin.update(dt); return view.draw(); } a.draw(al, dt); b.draw(al, dt); fx.follow(0, a, f.p[0]); fx.follow(1, b, f.p[1]); G.bv?.draw(dt); view.draw(); }
function fightFrame(dt) {
  const f = G.f; if (G.fin && !G.fin.over) return filmFrame(dt); if (G.paused && !G.net) { view.draw(); return; } let r = 1; if (G.hold > 0) { G.hold -= dt; r = 0; if (G.hold <= 0) world.duo.value = 0; } else if (G.slow > 0) { G.slow -= dt; r = .32; } else if (G.lesson) r = G.lesson.rate; else if (G.trainer) r = G.trainer.rate; else if (f.phase === 'fight') r = (G.net ? G.net.step.rate : 1) * (f.C.fast || 1);
  G.acc += dt * 60 * r; let n = 0; while (G.acc >= 1 && n++ < 4) { if (one() === false) { G.acc = Math.min(G.acc, 1); break; } G.acc--; if (G.hold > 0 || G.f !== f || (G.fin && !G.fin.over)) break; } if (G.acc > 1 || (G.acc === 1 && !G.net)) G.acc = 0; if (G.f !== f || (G.fin && !G.fin.over)) return; if (G.net && f.phase === 'fight' && G.net.step.r === f.round && G.net.step.wait > 30) return G.net.end('away'); if (G.net) hud.waits(f.phase === 'fight' && G.net.step.r === f.round && G.net.step.wait > .7); const d = dt * r; fx.update(d); G.stage.update(d, f); rule.update(d, f, G.F[0], G.F[1]); view.follow(dt * (r ? 1 : .15), f, G.F[0], G.F[1]); if (G.state === 'fight') hud.update(dt); if (G.lesson && !G.lesson.end) hud.lesson(G.lesson); if (G.trainer) hud.combo(G.trainer); draw(d);
}

// ---- the story ----
// goes on where this fighter is: in a room, or in the fight at its end. start: comes from the menu
async function beginStory(start) {
  const q = way(), k = roomOf(), first = start && !q.room && !q.at && !q.fight; if (!q.on) { q.on = true; save(); } G.o = { story: true };
  if (q.fight) { G.o = { story: true, foe: foeOf(k, S.who), place: k, x: newRun(S.who, k).foe.x - 1.35 }; return begin(); }
  await enter(k, q); if (first) { G.paused = true; menus.intro(S.who); }
}
async function enter(k, q) {
  app.leave(); menus.clear(); G.state = 'wait'; backEl.innerHTML = ''; document.body.classList.add('fighting'); G.place = k; await runs.open(k, view); world.tint.value.set(TONE[k]); view.size(); view.side = 0; view.wide = 1; view.scene = track; view.r.setClearColor(AIR[k], 1); hud.o = $('#hud'); song(ROOM[k].song); $('#hud').classList.toggle('alarm', !!ROOM[k].alarm); if (ROOM[k].alarm) sfx.alarm?.();
  dress(F[KIND()], '', k === 'roof'); set(newRun(S.who, k, { at: q.at, coins: q.coins, lives: 3 })); rhud.start(G.run, ROOM[k], k === 'street'); hud.words = rhud.words; keepHeld(); G.state = 'run'; rhud.update(G.run); for (let i = 0; i < 2; i++) runs.run.update(G.run); runs.draw(G.run, 0, 1, view, fx); view.draw(); const r = G.run;
  if (q.at) hud.shout('Go on!', { ms: 700, ink: COL.yellow }); else { hud.shout(ROOM[k].name, { ms: 1300, two: 1, ink: COL.yellow, top: '16%', w: 26 + ROOM[k].name.length * 3.2 }); const s = ROOM[k].say; if (s) setTimeout(() => { if (G.place === k && G.run && !G.run.over) speak(s.don ? { name: 'Don Blingo', face: 'blingo', color: '#f2bf4b', text: s.don } : { who: S.who, text: s.me[S.who] }, 4200); }, 1500); }
}
// puts them on the course: at the beginning, and again at the flag after a hit
function set(r) {
  const q = F[KIND()]; G.run = r; G.acc = G.hold = G.slow = 0; G.dead = G.meet = 0; G.streak = 0; G.cheer = 0; track.add(q.o); fx.clear(); runs.start(r, q, view, fx); letGo(); keepHeld();
  // whoever waits at the exit stands there from the beginning
  const foe = r.foe && foeOf(r.room, S.who); if (foe) { const b = body(foe); track.add(b.o); b.o.visible = true; b.reset(); b.foe = null; b.clip = null; b.fig.dry = false; b.fig.m.u.paint.value = 1; b.face = -1; b.x0 = b.x1 = r.foe.x; b.y0 = b.y1 = r.foe.y; r.who2 = foe; runs.foe = (dt) => { if (Math.abs(r.foe.x - runs.cx) < 11) { b.o.visible = true; b.show_(dt); } else b.o.visible = false; }; }
}
let hush = 0; const speak = (q, ms) => { rhud.talk(q.name || WHO[q.who].name, `img/${q.face || q.who}-ok.webp`, q.color || COL[q.who], q.text); sfx.talk?.(q.look === 'don' || q.face === 'blingo' ? 4 : FIGHTERS.indexOf(q.who)); clearTimeout(hush); const t = rhud.o.querySelector('.talk'); if (ms) hush = setTimeout(() => { if (t.isConnected) t.hidden = true; }, ms); };
// a fight of the story is over. w: 0 the player has won
function after(f, w) {
  const q = way(), k = G.place; $('#hud').hidden = true; if (w) { sfx.lose(); view.side = .17; G.state = 'result'; q.falls++; save(); return menus.beaten({ name: called(f.p[1]), say: f.p[1].cast?.name ? 'You are not going anywhere.' : WHO[f.p[1].who].say[0] }); }
  q.fight = false; q.at = 0; q.room++; if (q.room >= ROOMS.length) { q.won = true; q.on = false; q.room = 0; save(); sfx.win(); clap(1); song('menu'); $('#hud').classList.remove('alarm'); view.side = .17; G.state = 'result'; return menus.ending({ who: S.who, coins: q.coins, falls: q.falls }); }
  save(); if (k === 'vault') { sfx.win(); view.side = .17; G.stage.take(true); dress(G.F[0], '', true); G.state = 'result'; return menus.belt(BELT); } app.wipe(() => { if (G.f === f) return beginStory(); });
}
const KIND = () => FIGHTERS.indexOf(S.who);
function runOne() {
  const r = G.run, k = KIND(), stone = hard(G.place), p = r.p, foot = Math.floor(runs.run.ph * 2); for (const e of runStep(r, G.pilot ? G.pilot(r) : readRun())) runHappen(e, r, k, stone);
  runs.run.update(r); if (p.on && Math.floor(runs.run.ph * 2) !== foot && !p.low && !p.act) sfx.step(k, stone); if (p.act?.k === 'roll') { if (r.t % 7 === 0) sfx.rolling(stone); if (r.t % 5 === 0 && p.on) dustAt(p.x - p.face * .4, p.y, .7, -p.face); }
}
const dustAt = (x, y, k, dir) => { const n = fx.n; fx.dust(x, k, dir); for (let i = 1; i <= (dir ? 1 : 2); i++) fx.pool[(n + i) % fx.pool.length].y += y; };
function runHappen(e, r, k, stone) {
  G.log?.push({ ...e, o: undefined }); side(0); switch (e.k) {
    case 'jump': sfx.jump(k); dustAt(e.x, e.y, .6); break; case 'land': if (e.v > .06) { sfx.land(k, stone); dustAt(e.x, e.y, .7); } break;
    case 'coin': G.streak = r.t - (G.ct || -99) < 40 ? G.streak + 1 : 0; G.ct = r.t; sfx.coin(G.streak); fx.add(fx.one(fx.T.small), e.x, e.y, { size: .7, life: .2, grow: .5 }); break;
    case 'blow': sfx.whoosh(e.n, k, e.kick); break; case 'knock': sfx.hit(Math.min(3, e.n), k); view.hit(.25 + e.n * .15, r.p.face); fx.add(fx.one(fx.T.small), e.x, e.y, { size: .8 + e.n * .2, life: .2, grow: .5 }); if (!e.bag) fx.chips(e.x, e.y, 3 + e.n * 2, -r.p.face, .7); break;
    case 'kill': if (e.how === 'blow') { sfx.hit(e.n, k, r.p.hit?.kick); fx.hit({ x: e.x, y: e.y, w: Math.max(2, e.n) }, r.p.face, 3); view.hit(.35 + e.n * .25, r.p.face); G.cheer = .5; cheer(.25); break; } e.how === 'snap' ? (sfx.snap(), sfx.slurp()) : sfx.stomp(e.who); if (e.how !== 'snap') { fx.add(fx.one([fx.T.hitQ, fx.T.hitG, fx.T.hitR, fx.T.hitK][k]), e.x, e.y, { size: .9, life: .2, grow: .35 }); fx.add(fx.one(fx.T.rays), e.x, e.y, { size: 1.3, life: .24, grow: .5, wait: .04 }); view.hit(.45); } G.cheer = .5; cheer(.25); break;
    case 'smash': sfx.smash(); view.hit(1.1, r.p.face); fx.add(fx.T.dust, e.x, e.y, { size: 1.8, life: .4, grow: .6, turn: 0, anim: 1 }); fx.chips(e.x, e.y + .5, 10, r.p.face, 1.3); fx.chips(e.x, e.y - .5, 8, r.p.face, 1.2); G.cheer = .8; cheer(.4); break;
    case 'crack': sfx.crumble(); fx.chips(e.x, e.y - .2, 3, 0, .5); break; case 'bump': sfx.bump(stone); view.hit(.4); break; case 'snap': sfx.tongue(); break; case 'swing': sfx.tongue(); sfx.snap(); break; case 'glide': sfx.strum(); break; case 'letgo': sfx.flip(); break;
    case 'puddle': sfx.puddle(); break; case 'rise': sfx.rise(1); break; case 'roll': sfx.curl(); break;
    case 'check': { const q = way(); q.at = r.flag; q.coins = r.coins; save(); sfx.star(1); fx.add(fx.one(fx.T.rays), e.x + .4, e.y, { size: 1.5, life: .3, grow: .6 }); break; }
    case 'gate': { const q = way(); q.coins = r.coins; q.at = 0; if (r.foe) { q.fight = true; save(); letGo(); G.meet = .001; speak(r.who2); sfx.greet(FIGHTERS.indexOf(r.who2.who), .1); break; } q.room++; save(); sfx.gate(); app.wipe(() => { if (G.run === r) return beginStory(); }); break; }
    case 'hurt': way().falls++; save(); view.hit(1.2); ooh(.6); if (e.how === 'pit') sfx.whistle(.4); else { sfx.hit(2, k); fx.hit({ x: e.x, y: e.y + .9, w: 2 }, 1, k); } sfx.hurt(2, k); break;
    case 'die': G.dead = .001; way().falls++; save(); letGo(); view.hit(1.6); ooh(1); if (e.how === 'pit') sfx.whistle(.5); else { sfx.hit(3, k); fx.hit({ x: e.x, y: e.y + .9, w: 3 }, 1, k); r.p.vy = .17; r.p.vx = -.05; } sfx.hurt(3, k); break;
  }
}
function runFrame(dt) {
  const r = G.run; if (G.paused) { F[KIND()].o.visible = true; runs.draw(r, 0, 1, view, fx, 0); view.draw(); return; } let n = 0; G.acc += dt * 60; while (G.acc >= 1 && n++ < 4) { G.acc--; if (G.dead) fallen(r); else if (r.over !== 'gate') runOne(); else through(r); } if (G.acc >= 1) G.acc = 0;
  G.cheer *= Math.exp(-dt * 1.5); fx.update(dt); F[KIND()].o.visible = !r.safe || !!r.over || r.safe % 14 > 4; runs.draw(r, dt, clamp(G.acc), view, fx, G.cheer); view.draw(); rhud.update(r); if (r.t > 720 && G.tipped !== r) { G.tipped = r; rhud.tipOff(); }
  if (G.meet) { G.meet += dt; if (G.meet > 2.3 && !app.wiping) { G.meet = 0; app.wipe(() => { if (G.run === r) return beginStory(); }); } }
  // back to the flag, without any waiting
  if (G.dead) { G.dead += dt; if (G.dead > .95 && !app.wiping) { const q = way(); r.flag && (q.at = r.flag); set(newRun(S.who, r.room, { at: q.at, coins: q.coins, lives: 3 })); for (let i = 0; i < 2; i++) runs.run.update(G.run); rhud.was.u = -1; sfx.back(); } }
}
// at the exit: stops in front of whoever waits there, or walks through the door
function through(r) { const p = r.p; r.t++; p.hang = p.act = null; p.low = false; p.h = p.h || 1; p.vx = r.foe ? p.vx * .84 : Math.min(.09, p.vx + .005); p.x += p.vx; p.vy -= .011; p.y += p.vy; if (p.y <= r.gate.y) { p.y = r.gate.y; p.vy = 0; p.on ||= r.gate; } runs.run.update(r); }
// after a hit: flies back in an arc and falls out of the picture
function fallen(r) { const p = r.p; p.on = null; p.hang = p.act = null; p.vy -= .011; p.y += p.vy; if (r.over !== 'pit') p.x += p.vx; r.t++; runs.run.update(r); }

// ---- the fight behind the main menu ----
// two bots, without any sound. Their health never goes down, so the fight has no end. Every visit shows another two, and the other arena
const place = (k) => (G.made ||= {})[k] ||= PLACES[k][2](fight).then((s) => { s.o.visible = false; return stages[k] = s; }).catch((e) => { delete G.made[k]; throw e; });
let bout = Math.floor(Math.random() * PAIRS.length), before = ARENAS[Math.floor(Math.random() * ARENAS.length)]; const other = () => ARENAS[(ARENAS.indexOf(before) + 1) % ARENAS.length]; const dim = $('#dim');
function hide() { const s = G.show; G.show = null; root.classList.remove('show'); dim.className = ''; clearTimeout(s.wait); fx.clear(); for (const q of F) q.foe = null; Object.assign(view, s.eye); for (const k in stages) stages[k].o.visible = false; world.tint.value.set('#ffffff'); }
// eye: how fine the picture is drawn. What the menu changes there does not count for the fights
function show() { const s = G.show = { f: null, eye: { q: view.q, ms: view.ms, slow: view.slow } }; root.classList.add('show'); dim.className = 'shut'; next(s); }
// without a connection the menu stays dark and tries again
const next = (s) => { if (G.show === s) pair(s).catch(() => { if (G.show === s) s.wait = setTimeout(next, 5000, s); }); };
async function pair(s) {
  const n = bout++, k = other(), st = stages[k] || await place(k); if (G.show !== s) return; if (!G.warm) { warm(); await sleep(30); if (G.show !== s) return; } before = k; const who = PAIRS[n % PAIRS.length].map((i) => FIGHTERS[i]), f = newFight(...who, { quick: 1, time: Infinity });
  fx.clear(); s.acc = 0; for (const q of F) q.o.visible = false; for (const q of F) q.foe = null; s.F = who.map((w) => F[FIGHTERS.indexOf(w)]); s.F.forEach((q, i) => { fight.add(q.o); q.o.visible = true; q.reset(); q.clip = null; q.fig.dry = false; q.paint = q.want1 = q.fig.m.u.paint.value = 1; q.face = i ? -1 : 1; q.foe = s.F[1 - i]; });
  for (const j in stages) stages[j].o.visible = j === k; s.st = st; st.push[0] = st.push[1] = 0; world.tint.value.set(TONE[k]); view.scene = fight; view.r.setClearColor('#6f6780', 1); s.b = [0, 1].map((i) => new Brain(i, 2, Math.random, { rest: 5 })); s.f = f; for (let i = 0; i < 2; i++) showStep(s); for (const q of s.F) { q.x = q.x1; q.y = q.y1; } view.whole(); dim.className = '';
}
function showStep(s) {
  const f = s.f, still = { x: 0, y: 0, press: [] }; for (const p of f.p) p.hp = p.max; const ev = step(f, f.phase === 'fight' ? s.b.map((b) => b.act(f)) : [still, still]).slice(); s.F.forEach((q, i) => q.update(f.p[i], f, f.p[1 - i], 1 / 60)); const kind = (i) => s.F[i].kind, wow = (c) => { s.st.cheer = Math.max(s.st.cheer, c); };
  for (const e of ev) switch (e.k) {
    case 'super': fx.begin(e.x, 1.05, kind(e.i), f.dark / 60 + .1); wow(.5); break; case 'next': if (e.act === 'geyser') fx.dust(e.x, 1.1); break; case 'jump': fx.dust(e.x, .7); break; case 'dash': fx.dust(e.x, .8, -e.dir); break; case 'land': fx.dust(e.x, e.heavy ? 1.2 : .8); break; case 'fall': fx.dust(e.x, 1.3); view.hit(.4); break; case 'flop': if (kind(e.i) === 2) fx.quake(e.x); fx.dust(e.x, 1.3); break; case 'wall': view.hit(.5); fx.dust(e.x, 1.4); break; case 'tech': fx.block({ x: e.x, y: e.y, w: 2 }, 1); break; case 'move': if (e.id === 'sp' && kind(e.i) === 2) fx.tear(f.p[e.i].x, f.p[e.i].face); break;
    case 'hit': { const v = 1 - e.i, d = f.p[e.i].face; fx.hit(e, d, kind(v)); s.F[v].flash = [0, .35, .5, .7][e.w]; if (kind(v) === 1) s.F[v].fig.jolt = [0, .6, .85, 1.15][e.w]; view.hit([0, .15, .4, .8][e.w], d); if (kind(e.i) === 2 && e.act === 'sp') fx.shatter(e.x, e.y, d, e.i); if (e.w > 2) wow(.5); break; }
    case 'block': { const d = f.p[1 - e.i].face; if (kind(1 - e.i) === 2 && f.p[1 - e.i].mv?.id === 'sp') fx.shatter(e.x, e.y, d, 1 - e.i); fx.block(e, d); break; }
  }
}
function showFrame(s, dt) {
  const f = s.f; if (!f) return; s.acc += dt * 60; let n = 0; while (s.acc >= 1 && n++ < 4) { s.acc--; showStep(s); } if (s.acc >= 1) s.acc = 0; const [a, b] = s.F, d = dt, al = clamp(s.acc);
  fx.update(d); s.st.update(d, f); a.draw(al, d); b.draw(al, d); fx.follow(0, a, f.p[0]); fx.follow(1, b, f.p[1]); view.whole(); view.draw(); if (!app.wiping) view.watch(dt);
}
// what comes later is made ready while nobody waits for it: the other arena and the drawings of the finishers, one at a time
function warm() { if (G.warm) return; G.warm = true; const home = F.map((q) => q.o.parent); for (const q of F) fight.add(q.o); view.ready(fight, fx.textures); F.forEach((q, i) => home[i].add(q.o)); if (!phone) prepare(); }
const drawn = (o) => { const T = new Set(); o.traverse((m) => { for (const a of [m.material].flat()) if (a) for (const t of [a.map, ...Object.values(a.uniforms || {}).map((u) => u.value)]) if (t?.isTexture && t.image) T.add(t); }); return [...T]; };
async function prepare() {
  const jobs = [...ARENAS.map((k) => async () => { const s = stages[k] || await place(k); jobs.unshift(...drawn(s.o).map((t) => () => view.r.initTexture(t))); }), ...drawings.map((f) => () => f().forEach((t) => view.r.initTexture(t))), () => { const s = new THREE.Scene(); s.add(...(G.veils = veils())); view.r.compile(s, view.cam); }];
  while (jobs.length) { do await sleep(300); while (app.wiping || G.state === 'run' || (G.f && G.f.phase !== 'ready')); try { await jobs.shift()(); } catch { /* then it is made when it is needed */ } }
}

let act = 3;
function menuFrame(dt) {
  if (G.show) return showFrame(G.show, dt);
  if (G.page === 'place') { if (!G.blank) { G.blank = true; view.draw(); } return; } G.blank = false; act -= dt; if (act < 0) { act = 3.5 + Math.random() * 3; const on = G.page === 'select' ? F.findIndex((q) => q.want1) : G.on[0]; if (on >= 0 && !F[on].clip) { const c = [['mk', 'lp', 'hk', 'sp'], ['mp', 'lp', 'mk', 'chp'], ['mp', 'lp', 'hp', 'win'], ['mp', 'hk', 'lp', 'win']][on][Math.floor(Math.random() * (G.page === 'select' ? 4 : 3))]; F[on].play(c, 74); } }
  for (const q of G.on.map((i) => F[i])) { q.paint += clamp(q.want1 - q.paint, -dt * 2.6, dt * 1.7); q.fig.m.u.paint.value = q.paint; q.show_(dt); } view.draw();
}
let last = 0;
// somebody has gone to another window or tab: no sound at all, and nothing moves. A fight goes into the pause, the finisher and the bots of the phone wait where they are
let away = false; const leave = (z) => { if (z === away) return; away = z; audioSleep(z); if (!z) document.title = 'Krakato'; if (net) { letGo(); if (!z) { last = performance.now(); if (view) view.last = 0; } return; } if (z) pause(); else { last = performance.now(); if (view) view.last = 0; if (G.f && G.o.watch) awake(true); const back = () => { if (away) return; if (app.wiping) return setTimeout(back, 60); pause(); }; back(); } }, look = () => leave(document.hidden || !document.hasFocus());
function frame(now) { requestAnimationFrame(frame); if (!phone) padLook(onKey, pads); const dt = G.fix || Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden || (away && !net && !G.show)) return; world.time.value += dt; if (G.state === 'menu') menuFrame(dt); else if (G.run && G.state === 'run') { runFrame(dt); if (!G.paused && !app.wiping) view.watch(dt); } else if (G.f && (G.state === 'fight' || G.state === 'result')) { fightFrame(dt); if (!G.paused && !app.wiping) view.watch(dt); } boxes.draw(G, view); }
const pause = () => { if (G.state === 'run' && !G.paused && !app.wiping && !G.dead && G.run.over !== 'gate') { G.paused = true; letGo(); if (!away) sfx.back(); menus.pause(S.who, false, 'run'); return; } if (G.state !== 'fight' || G.paused || G.o.watch || app.wiping || G.f?.phase === 'over') return; G.paused = true; letGo(); if (!away) sfx.back(); G.net ? menus.pause(G.f.p[G.net.me].who, false, false, true, G.card) : menus.pause(S.who, !!G.o.train, G.o.story && 'fight', false, G.card); };

const skip = () => { if (G.fin && !G.fin.over && !G.paused && !app.wiping) { sfx.move(); G.fin.skip(); return; } if (G.paused || app.wiping || G.f?.phase !== 'fight') return; sfx.move(); G.lesson?.skip(); G.trainer?.skip(); };
const again = () => { if (G.trainer && !G.paused && !app.wiping) { sfx.move(); G.trainer.again(); } };
$('#hud').addEventListener('click', (e) => { if (e.target.closest('[data-skip]')) skip(); if (e.target.closest('[data-again]')) again(); });
// on a phone a tap on the picture is enough
addEventListener('click', (e) => { if (phone && G.fin && !G.fin.over && !e.target.closest('button')) skip(); });

// ---- keys ----
const onKey = (code, e) => { initAudio(); if (app.wiping || G.state === 'load') return; if (G.fin && !G.fin.over && (code === 'Enter' || code === 'NumpadEnter' || code === 'Escape')) { e.preventDefault(); return skip(); } if (menus.wait) return menus.key(code, e); if (code === 'KeyH' && !(job(code) && G.state === 'fight' && !G.paused) && (dev || G.f?.opt.train || (menus.name === 'place' && menus.train))) return app.boxes(); if (G.state === 'run' && !G.paused) { if (code === 'Escape' || job(code) === 'pause') { e.preventDefault(); pause(); } return; } if (G.state === 'fight' && !G.paused && !G.o.watch && !G.choose) { if ((G.lesson || G.trainer) && (code === 'Enter' || code === 'NumpadEnter')) { e.preventDefault(); return skip(); } if (G.trainer && code === 'KeyV' && !job(code)) return again(); if (code === 'Escape' || job(code) === 'pause') { e.preventDefault(); pause(); } return; } menus.key(code, e); }, playing = () => (G.state === 'fight' || G.state === 'run') && !G.paused && !G.o.watch && !G.choose, filming = () => !!G.fin && !G.fin.over; initInput(onKey, playing);
// a small card in the corner for a moment
const note = (t) => { $('#note')?.remove(); const d = document.createElement('div'); d.id = 'note'; d.setAttribute('role', 'status'); d.innerHTML = `<b>${t[0]}</b> ${t[1]}`; document.body.append(d); setTimeout(() => d.classList.add('off'), 3400); setTimeout(() => d.remove(), 3900); };
// the controller was plugged in or has gone. mine: it was the one in use, then the fight waits
pad.tell = (on, mine) => { if (phone) return; if (on) setTimeout(() => note(['Controller ready', asleep() === 'running' ? '' : 'Click once with the mouse for the sound.']), 250); else { note(['Controller gone', mine ? 'You can go on with the keyboard.' : '']); if (mine) pause(); } };
const pads = { playing, film: filming, paused: () => ['pause', 'arms'].includes(menus.name), get quiet() { return away || app.wiping || G.state === 'load'; } };
// phones allow sound only after a whole tap, not at its beginning
for (const k of ['pointerdown', 'click']) addEventListener(k, initAudio); document.addEventListener('visibilitychange', look); addEventListener('blur', () => leave(true)); addEventListener('focus', look); for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => leave(false), true); addEventListener('resize', () => { if (G.state === 'menu' && G.page === 'phone') app.scene('phone', true); else app.lay(); if (G.show) view.size(); if (G.state === 'result' && G.o.watch) view.side = tall() ? 0 : .17; if (G.paused) view.draw(); }); addEventListener('contextmenu', (e) => e.preventDefault());

// ---- start ----
(async () => {
  try {
    wipeEl.innerHTML = bands() + '<p>Drawing the arena</p>'; const [url, url2] = await Promise.all([load('DecompressionStream' in self ? 'models/quibbo.pack' : 'models/quibbo.bin', 0, .7), load('DecompressionStream' in self ? 'models/twizzy.pack' : 'models/twizzy.bin', .7, .2), ...['Krakato', 'Mansalva'].map((n) => document.fonts.load(`20px ${n}`)), ...FIGHTERS.flatMap((w) => ['ok', 'hurt', 'tired', 'win'].map((s) => `${w}-${s}`)).map(picture), ...(phone ? [app.cards()] : [])]); for (const k in ARMS) new Image().src = `img/arm-${k}.webp`;
    loadSounds(); view = new View($('#game')); fight = view.scene; menu = new THREE.Scene(); track = new THREE.Scene(); runs = new RunView(track); F = [new Fighter('quibbo', new Quibbo(model = await readFigure(url)), menu), new Fighter('glubbok', new Glubbok(), menu), new Fighter('rukko', new Golem(), menu), new Fighter('twizzy', new Puppet(wood = await readFigure(url2)), menu)]; fx = new FX(fight); rule = new CardFx(fight, fx); URL.revokeObjectURL(url); URL.revokeObjectURL(url2); bar(1); for (const q of F) q.want1 = 1; if (!phone) place(other()).catch(() => {}).then(app.cards); await sleep(50);
    G.F = F; requestAnimationFrame(frame); { // a link to the room of a friend
      const code = clean(new URLSearchParams(location.search).get('room')); if (code) history.replaceState(null, '', location.pathname); app.wipe(() => { if (code.length === LONG && !phone) menus.join(code); else menus.title(); }); }
  } catch (e) { console.error(e); ui.innerHTML = `<div class="load"><h2 class="big">Krakato could not start</h2><p>Your browser needs WebGL 2. Try a new version of Chrome, Edge or Firefox.</p></div>`; }
})();
window.krakato = { G, S, app, menus, hud, get view() { return view; }, get F() { return F; }, get fx() { return fx; }, get rule() { return rule; }, get runs() { return runs; }, runOne, runFrame, way, anew, foeOf };
