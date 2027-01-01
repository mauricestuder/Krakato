// The fight itself, without any graphics. step(fight, [inputA, inputB]) goes one 60th of a second further.
// An input: { x: -1 / 0 / 1 (left, right), y: -1 down / 1 up, press: ['lp', ...] }. Holding away from the other one blocks.
import { RULE as R, WHO, MOVES, SNARE, HUNG } from './data.js'; import { CARDS, DUEL, movesWith } from './cards.js'; import { ARMS, MATCH, armed } from './arms.js';
export const NONE = { x: 0, y: 0, press: [] };
// the same result in every browser, to the last digit: two players over the internet calculate the same fight. Math.sin and ** may differ a little
const pow = (x, n) => { let r = 1; while (n-- > 0) r *= x; return r; }, arc = (u) => { const x = (u - .5) * Math.PI, q = x * x; return Math.max(0, 1 - q / 2 * (1 - q / 12 * (1 - q / 30 * (1 - q / 56 * (1 - q / 90))))); };
// x to the power of 1.6, nearly, without **
const soft = (x) => x * (.77 * Math.sqrt(x) + .23 * x);
const fresh = { y: 0, vx: 0, vy: 0, st: 'free', t: 0, mv: null, seg: 0, hitSeg: -1, low: false, block: false, guard: false, stun: 0, safe: 0, firm: 0, combo: 0, taken: 0, juggle: 0, walk: 0, pull: 0, touch: 0, caught: 0, snare: null, mark: 0, hung: 0, hop: 0, spent: 0, back: 0 };
export function fighter(who, i, opt = {}) {
  const hp = Math.round(WHO[who].hp * (opt.hp || 1)); return { i, who, power: opt.power || 0, d: WHO[who], M: MOVES[who], hp, max: hp, pow: WHO[who].pow * (opt.pow || 1), wins: 0, x: 0, face: 1, buf: [], tap: [0, 0, 0], at: 'head', heavy: 1, hitN: 0, ...fresh, stats: { hits: 0, best: 0, blocks: 0, dmg: 0, throws: 0, specials: 0, supers: 0 } };
}
// opt.card: a card fight with the rule of this card, see cards.js. C: its numbers, in a normal fight there are none
export function newFight(a, b, opt = {}) {
  const C = CARDS[opt.card] || {}, duel = CARDS[opt.card] ? { hp: DUEL.hp, pow: C.pow } : 0, f = { p: [fighter(a, 0, duel || opt.a), fighter(b, 1, duel || opt.b)], opt, C, need: opt.book ? 1 : duel ? DUEL.wins : opt.arms ? MATCH.wins : R.wins, grav: R.gravity * (C.grav || 1), wall: R.wall, seed: (opt.seed || 1) | 0, round: 0, ev: [], t: 0 };
  if (duel) for (const p of f.p) { p.M = movesWith(p.who, p.M, opt.card); p.pow *= p.d.cards?.[opt.card] || 1; if (C.jump) p.d = { ...p.d, jump: p.d.jump * C.jump }; } newRound(f); return f;
}
// a weapon in the right hand, for this round. arm: see arms.js, or nothing
export function take(p, arm) { p.arm = ARMS[arm] ? arm : ''; p.A = ARMS[arm] || {}; p.M = armed(p.who, MOVES[p.who], arm); }
export function newRound(f) {
  f.round++; f.time = (f.opt.time ?? (f.opt.card ? DUEL.time : R.round)) * 60; f.phase = 'ready'; f.pt = 0; f.stop = f.dark = 0; f.ct = 0; f.lead = f.opt.card && f.round === 1 && !f.opt.quick ? DUEL.show : 0; f.wall = R.wall; f.wind = 0; f.drops = [];
  f.p.forEach((p, i) => Object.assign(p, fresh, { hp: p.max, dirty: false, x: (i ? 1 : -1) * R.start, face: i ? -1 : 1, buf: [], tap: [0, 0, 0], lastX: 0, lastId: '', same: 0 }));
}
const ev = (f, k, o = {}) => f.ev.push({ k, ...o });
export const blowOf = (p) => p.mv?.seq[p.seg];
export const canAct = (p) => p.st === 'free' || (p.st === 'dash' && p.t > 10);
const grounded = (p) => p.y <= 0, isFlat = (p) => p.st === 'attack' && !!blowOf(p)?.flat && p.t > blowOf(p).s * .6;
export const gap = (f) => Math.abs(f.p[0].x - f.p[1].x);
// from how far away a blow hits this enemy
export const reach = (b, o) => b.far + o.d.wide;
function go(f, p, id) {
  // the same blow again and again gets weaker, until you use another one
  p.same = id === p.lastId ? (p.same || 0) + 1 : 0; p.lastId = id;
  const m = p.M[id]; p.mv = m; p.st = m.air ? 'airhit' : 'attack'; p.t = 0; p.seg = 0; p.hitSeg = -1; p.touch = 0; p.low = !!m.crouch; p.block = p.guard = false; p.vx *= m.air ? 1 : f.C.slip ? .8 : .3; p.safe = 0; p.caught = 0; p.walk = 0; if (id === 'jsp') { p.spent = 1; const o = f.p[1 - p.i]; if (o.st === 'fly' && o.y > .3) o.vy = Math.min(o.vy, .02); }        // they hang there for a moment, so that the end of an air combo meets them
  if (m.rank === 4) p.stats.specials++;
  // a super move: the bar is empty again, and everything else stands still for a moment
  if (m.rank === 5) { p.power = 0; p.full = false; p.base = -1; p.stats.supers++; f.both = f.dark > 0; f.dark = Math.max(f.dark, m.seq[0].wait); f.by = p.i; ev(f, 'super', { i: p.i, name: m.name, x: p.x }); } ev(f, 'move', { i: p.i, id, name: m.name, rank: m.rank || 0 }); return true;
}
// which attack does a button mean right now?
export function meaning(p, b, inp) {
  if (b === 'su') return grounded(p) && p.power >= 1 ? 'su' : null;
  if (!grounded(p)) return b === 'th' || (b === 'sp' && (p.spent || p.y < .45)) ? null : 'j' + b;        // one special move for every jump
  if (b === 'sp') return inp.y < 0 ? 'dsp' : inp.x === p.face ? 'fsp' : inp.x === -p.face ? 'bsp' : 'sp'; if (b === 'th') return 'th'; return inp.y < 0 ? 'c' + b : b;
}
// light goes into medium, medium into heavy, everything into a special, and a special into a super move, but only when it has touched the other one
function mayChain(p, id) {
  const m = p.mv, n = p.M[id]; if (!m || !p.touch || p.st !== 'attack' || !m.rank || !n.rank || n.air) return false; const b = blowOf(p); if (b.grab || p.t > b.s + b.a + 10 || m.rank === 5 || (m.rank === 4 && n.rank < 5)) return false;
  return n.rank > m.rank || (n.rank === 1 && m.rank === 1 && p.chain < 2);
}
// the same in the air: light, medium, heavy, special
const airChain = (p, id) => { const m = p.mv, n = p.M[id], b = blowOf(p); return p.st === 'airhit' && p.touch && !!m?.rank && !!n.air && n.rank > m.rank && p.t <= b.s + b.a + 8; };
// how long a press waits for its turn. The super waits longer, so that it is not lost when it is pressed in the middle of a slow kick
const keep = (b) => (b === 'su' ? R.superBuffer : R.buffer);
function control(f, p, o, inp) {
  p.tap = p.tap.map((t) => Math.max(0, t - 1)); for (const b of inp.press) p.buf.push({ b, t: keep(b), x: inp.x, y: inp.y }); p.buf = p.buf.filter((q) => q.t-- > 0);
  // light punch and light kick together are a throw, also when one finger is a little late
  const a = grounded(p) && p.buf.find((q) => q.b === 'lp'), k = p.buf.find((q) => q.b === 'lk'); if (a && k) { p.buf = p.buf.filter((q) => q !== a && q !== k); p.buf.unshift({ b: 'th', t: R.buffer, x: inp.x, y: inp.y }); }
  else if ((a || k) && p.st === 'attack' && p.seg === 0 && p.t <= 3 && !p.touch && ((k && ['lp', 'clp'].includes(p.mv.id)) || (a && ['lk', 'clk'].includes(p.mv.id)))) { p.buf = p.buf.filter((q) => q !== a && q !== k); go(f, p, 'th'); return; }
  if (inp.x !== p.lastX && inp.x) { const n = inp.x + 1; if (p.tap[n] && p.st === 'free' && grounded(p) && inp.y >= 0) dash(f, p, inp.x); p.tap[n] = 13; } p.lastX = inp.x;
  // the oldest press first; quick fingers can be up to three presses ahead
  if (p.buf.length > 3) p.buf.splice(0, p.buf.length - 3); const used = (q) => { p.buf.splice(0, p.buf.indexOf(q) + 1); for (const r of p.buf) r.t = Math.max(r.t, R.buffer + 3); };
  const back = inp.x === -p.face, low = inp.y < 0;
  for (const q of [...p.buf]) {
    const id = meaning(p, q.b, { x: q.x || inp.x, y: q.y || inp.y }); if (!id) continue;
    if (grounded(p) ? canAct(p) : p.st === 'air') { p.chain = 0; used(q); go(f, p, id); return; } if (grounded(p) && mayChain(p, id)) { p.chain = p.M[id].rank === 1 ? (p.chain || 0) + 1 : 0; used(q); go(f, p, id); return; }
    if (airChain(p, id)) { used(q); go(f, p, id); return; }
  }
  // whoever has just thrown somebody up jumps after them
  if (inp.y > 0) p.hop = 9; else if (p.hop) p.hop--;
  if (p.hop && p.st === 'attack' && p.touch && o.st === 'fly' && p.mv.rank > 2 && p.mv.rank < 5 && blowOf(p).up && !blowOf(p).hop && p.t <= blowOf(p).s + blowOf(p).a + 12) { p.st = 'air'; p.t = 0; p.mv = null; p.hop = p.touch = 0; p.low = false; p.buf = p.buf.filter((q) => q.b !== 'sp'); p.y = .01; p.vy = p.d.jump * .97; p.vx = p.face * Math.min(.075, Math.max(.02, (Math.abs(o.x - p.x) - .85) / 16)); ev(f, 'jump', { i: p.i, x: p.x }); return; }
  if (p.st === 'hit') p.hold = [back, low]; if (p.st === 'blocked') { p.low = low; p.block = back; return; } if (p.st !== 'free') return;
  p.block = back; p.low = low; p.walk = 0;
  // an attack is coming: stop walking and take the arms up
  const b = blowOf(o); p.guard = back && !!b && !b.none && !b.hung && (o.st === 'attack' || o.st === 'airhit') && o.t < b.s + b.a + 3 && Math.abs(o.x - p.x) < reach(b, p) + (b.go || 0) + .7 + Math.abs(o.vx) * 8;
  if (inp.y > 0) { p.st = 'air'; p.t = 0; p.vy = p.d.jump; p.vx = inp.x * p.d.leap; p.block = p.guard = false; ev(f, 'jump', { i: p.i, x: p.x }); return; }
  const ice = f.C.slip, was = p.vx; if (!low && inp.x && !p.guard) { p.walk = inp.x * p.face; p.vx = inp.x * p.d.walk * (p.walk < 0 ? R.walkBack : 1); } else p.vx = 0; if (ice) p.vx = was + (p.vx * 1.15 - was) * (p.vx ? .075 : .028);
}
function dash(f, p, x) { p.st = 'dash'; p.t = 0; p.walk = x * p.face; p.vx = x * (p.walk > 0 ? p.d.dash : p.d.back); p.block = p.guard = p.low = false; if (p.walk < 0) p.safe = 6; ev(f, 'dash', { i: p.i, x: p.x, dir: x }); }
export const top = (p) => (isFlat(p) ? .40 : p.low && grounded(p) ? (p.st === 'attack' && p.d.bent) || p.d.crouch : p.d.tall);
export function guards(p, b) { if (!p.block || !grounded(p) || !(p.st === 'free' || p.st === 'blocked')) return false; if (b.low) return p.low; if (b.over) return !p.low; return true; }
const old = (p) => Math.min(6, Math.max(0, (p.same || 0) - 2));
// the bar for the super move. Being hit fills it faster than hitting, so whoever is behind gets it first
const fill = (f, p, n) => { p.power = Math.min(1, p.power + n * (f.C.fill || 1)); if (p.power >= 1 && !p.full) { p.full = true; ev(f, 'full', { i: p.i, x: p.x }); } };
function hurt(f, a, v, b, o = {}) {
  const sup = a.mv?.rank === 5; if (sup && a.base < 0) a.base = v.taken;        // all hits of a super move count as one step of the combo
  const k = sup ? Math.max(.6, pow(R.scale, a.base)) : Math.max(R.scaleMin, pow(R.scale, v.taken)), counter = !o.throw && (v.st === 'attack' || v.st === 'airhit') && v.t < (blowOf(v) ? blowOf(v).s + blowOf(v).a + blowOf(v).r : 0), dmg = Math.max(1, (b.dmg + (v.y > 0 ? b.air || 0 : 0)) * a.pow * k * (counter ? R.counter : 1) * pow(R.stale, old(a)) * (f.C.head && (b.at === 'head' || a.y > 0 && a.y + (b.y[0] + b.y[1]) / 2 > bodyBox(v).y1 - .6) ? f.C.head : 1));
  if (!v.taken) v.tugged = 0; if (b.pull && v.tugged) b = { ...b, pull: 0, down: 1, push: .08 }; if (b.pull) v.tugged = 1;        // the tongue pulls only once in a combo
  v.hp = Math.max(f.opt.train ? 1 : 0, v.hp - dmg); if (f.book) f.book.worn(a, v, b, !!o.throw); const gone = v.hp <= 0 || !!f.book?.rip; const life = b.life || f.C.life; if (life && a.hp > 0) { a.hp = Math.min(a.max, a.hp + dmg * life); ev(f, 'life', { i: a.i, x: v.x, y: v.y + 1.1 }); } v.taken++; v.dirty = true; a.combo++; a.stats.hits++; a.stats.dmg += dmg; a.stats.best = Math.max(a.stats.best, a.combo); if (!sup) fill(f, a, dmg * R.deal * (b.fill || 1)); fill(f, v, dmg * R.take);
  const flat = isFlat(v), low = v.low && grounded(v); v.mv = null; v.block = v.guard = false; v.at = b.at; v.heavy = b.w; v.t = 0; v.hitN++; v.pull = 0; const back = a.face, wall = Math.abs(v.x) > f.wall - .05 && Math.sign(v.x) === back; v.vx = back * b.push; if (wall) a.vx = -back * b.push * .9;
  const air = !grounded(v) || v.st === 'fly';
  if (b.up || b.down || air || flat || gone) { v.st = 'fly'; v.vy = b.up ? b.up * (air ? .62 : .82) : air ? .10 : b.w > 2 ? .13 : .1; v.vx = back * (b.up ? .024 : .036 + b.push * .35); v.juggle++; v.back = b.bounce ? 1 : 0; if (b.bounce) { v.vx = back * .13; v.vy = .13; } if (a.y > .2 && v.y > .2 && !sup) { if (a.mv?.rank === 4) { v.vy = -.16; v.vx = back * .05; } else { v.vy = .092; v.vx = back * .034; a.vy = Math.max(a.vy, .075); a.vx = back * .034; } } if (sup) { v.juggle = b.up ? 9 : v.juggle - 1; if (!b.up) { v.vy = .06; v.vx = back * .03; } } if (v.y <= 0) v.y = .01; v.low = false; if (b.pull) { v.vx = -back * .10; } }
  else { v.st = 'hit'; v.low = low; v.stun = Math.max(8, b.stun - old(a) - (sup ? 0 : Math.max(0, v.taken - 3) * 3) + (counter ? 3 : 0));        // long combos end by themselves
    if (b.pull) { v.pull = b.pull; v.vx = 0; } }
  if (a.i !== undefined && b.pull) a.caught = b.act === 'snare' ? 0 : 1;
  f.stop = gone ? 16 : (b.stop || [0, 6, 9, 13][b.w]) + (counter ? 3 : 0); const my = (b.y[0] + b.y[1]) / 2, ty = v.y + (v.low ? v.d.crouch : v.d.tall) * .8;
  ev(f, 'hit', { i: a.i, act: b.act, at: b.at, w: b.w, dmg, combo: a.combo, counter, x: v.x - back * v.d.wide * .7, y: Math.min(ty, Math.max(v.y + .25, a.y + my)), old: old(a), up: !!b.up, sup, down: !!b.down, pull: !!b.pull, wall, ko: v.hp <= 0, arm: b.arm });
}
// Where somebody can be hit, and where a blow hits: it counts when the two touch. boxes.js draws exactly these.
export const bodyBox = (v) => ({ x0: v.x - v.d.wide, x1: v.x + v.d.wide, y0: v.y + (v.y > 0 ? .22 : 0), y1: v.y + top(v), flat: isFlat(v), safe: v.safe > 0 || ['lie', 'rise', 'thrown', 'throw', 'ko'].includes(v.st) || (v.st === 'fly' && v.juggle >= R.juggle) });
// soon: the blow is on its way, on: now, done: it has hit already. v: the enemy, who can also be hit when they stand a little behind
export function blowBox(a, v) {
  const b = blowOf(a); if (!b || b.none) return null; const f = b.run ? Math.min(b.far, b.from + b.run * Math.max(0, a.t - b.s)) : b.far, p = a.x + a.face * (b.run ? Math.max(0, f - b.tail) : v.d.wide - .25), q = a.x + a.face * f;
  if (b.hung) return { x0: a.mark - .36, x1: a.mark + .36, y0: 0, y1: b.y[1], soon: a.t < b.s, on: a.t >= b.s && a.t < b.s + b.a, done: a.hitSeg === a.seg, grab: true };
  const up = b.drop ? b.drop * soft(Math.max(0, 1 - Math.max(0, a.t - b.s) / 11)) : 0;        // comes from over the head
  return { x0: Math.min(p, q), x1: Math.max(p, q), y0: a.y + b.y[0] + up, y1: a.y + b.y[1] + up, soon: a.t < b.s, on: a.t >= b.s && a.t < b.s + b.a, done: a.hitSeg === a.seg, grab: !!b.grab };
}
export const touch = (p, q) => p.x0 <= q.x1 && p.x1 >= q.x0 && p.y0 <= q.y1 && p.y1 >= q.y0;
function strike(f, a, v) {
  const b = blowOf(a), box = blowBox(a, v), body = bodyBox(v), flying = v.y > 0, caught = a.mv?.rank === 5 && a.base >= 0 && v.st === 'fly' && v.juggle < 9; if (!box?.on || box.done || (body.safe && !caught) || !touch(box, body)) return;
  if (body.flat && !b.low && box.y0 > .1) return;        // a puddle: only low kicks and things that come down on it
  if (b.hung) { a.hitSeg = a.seg; startThrow(f, a, v, b); a.hung = 1; return; }
  if (b.grab) { if (flying || v.firm > 0 || isFlat(v) || ['hit', 'blocked', 'fly', 'air', 'airhit'].includes(v.st)) return; a.hitSeg = a.seg; startThrow(f, a, v, b); return; }
  a.hitSeg = a.seg; a.touch = 1;
  if (guards(v, b)) {
    v.st = 'blocked'; v.t = 0; v.stun = Math.max(4, b.stunB); v.heavy = b.w; v.guard = true; v.vx = a.face * b.push * .9; if (Math.abs(v.x) > f.wall - .05) a.vx = -a.face * b.push * .9; if (v.A?.shield) { v.vx *= .4; if (Math.abs(a.x - v.x) < 2.6) a.vx = -a.face * .11; } const chip = v.A?.shield ? 0 : a.mv.rank >= 4 ? b.dmg * R.chip * (a.mv.rank - 3) : 0; fill(f, v, R.guard * (a.mv.rank === 5 ? .5 : 1)); if (a.mv.rank < 5) fill(f, a, R.guard * .6); if (chip && !f.opt.train) { v.hp = Math.max(Math.min(1, v.hp), v.hp - chip); v.dirty = true; }
    v.stats.blocks++; f.stop = b.stop || (b.w > 1 ? 7 : 4); ev(f, 'block', { i: v.i, w: b.w, x: v.x - a.face * .42, y: Math.min(v.y + top(v) * .8, a.y + (b.y[0] + b.y[1]) / 2) }); return;
  }
  hurt(f, a, v, b);
}
function startThrow(f, a, v, b) {
  // both grab at the same moment: nobody gets thrown
  if (v.st === 'attack' && blowOf(v)?.grab && !b.hung && !blowOf(v).hung && v.t < blowOf(v).s + 4) { for (const p of [a, v]) { p.st = 'hit'; p.t = 0; p.mv = null; p.stun = 20; p.at = 'body'; p.heavy = 1; p.vx = -p.face * .12; p.pull = 0; p.hitN++; } ev(f, 'tech', { x: (a.x + v.x) / 2, y: 1.2 }); return; }
  a.st = 'throw'; a.t = 0; a.grip = b; a.hung = 0; v.st = 'thrown'; v.t = 0; v.mv = null; v.vx = v.vy = 0; v.block = v.guard = v.low = false; a.stats.throws++; f.stop = 4; ev(f, 'grab', { i: a.i, x: v.x, y: 1.3 });
}
// at: when they hit the ground, len: when the thrower can move again, x: how far in front they land
export const THROW = { quibbo: { len: 56, at: 33, x: 1.5 }, glubbok: { len: 62, at: 40, x: 1.05 }, rukko: { len: 66, at: 42, x: 1.2 }, twizzy: { len: 60, at: 38, x: 1.1 } };
export const throwOf = (p) => (p.hung ? HUNG : THROW[p.who]);
function motion(f, p, o) {
  p.t++; if (p.safe > 0) p.safe--; if (p.firm > 0) p.firm--; const ice = f.C.slip, fr = () => { p.vx *= ice ? .93 : .86; };
  if (p.st === 'free') { if (!p.walk && !ice) p.vx = 0; }
  else if (p.st === 'dash') { if (p.t > 9) p.vx *= ice ? .97 : .8; if (p.t >= R.dash) { p.st = 'free'; p.t = 0; } }
  else if (p.st === 'air' || p.st === 'airhit') { p.y += p.vy; p.vy -= f.grav; const D = p.st === 'airhit' && blowOf(p); if (D?.dive) { if (p.t < D.s) { p.vx *= .8; p.vy = Math.max(p.vy, -.01) * .8; } else if (p.touch && D.spring) { p.st = 'air'; p.mv = null; p.vy = .125; p.vx = -p.face * .03; } else if (!p.touch) { const q = f.p[1 - p.i]; p.vx = p.face * (q.st === 'fly' ? Math.min(.14, Math.max(.01, ((q.x - p.x) * p.face - .6) / 7)) : D.dive[0]); p.vy = D.dive[1]; } } if (p.A?.fall && p.vy < -p.A.fall) p.vy = -p.A.fall; if (p.st === 'airhit' && p.t >= p.mv.len) { p.st = 'air'; p.mv = null; } if (p.y <= 0) { p.y = 0; p.vy = 0; p.vx *= ice ? .8 : 0; p.stun = p.st === 'airhit' ? (p.mv.id === 'jsp' ? (p.touch ? 9 : 17) : 7) : 4; if (p.mv?.id === 'jsp') ev(f, 'flop', { i: p.i, x: p.x }); p.spent = 0; p.st = 'land'; p.t = 0; p.mv = null; ev(f, 'land', { i: p.i, x: p.x }); } }
  else if (p.st === 'land') { if (p.t >= p.stun) { p.st = 'free'; p.t = 0; } }
  else if (p.st === 'attack') {
    const b = blowOf(p); fr(); if (p.t < (b.safe || 0)) p.safe = 1; if (b.hung && p.t < b.s - b.hung) p.mark = o.x; if (b.snare && p.t === b.s) { p.snare = { x: Math.max(.3 - f.wall, Math.min(f.wall - .3, p.x + p.face * b.snare)), t: 0, face: p.face }; ev(f, 'snare', { i: p.i, x: p.snare.x }); }
    const from = b.wait || (b.none ? b.s * .7 : b.s * .3), to = b.none ? b.s + b.a : b.s + 1; if (b.go && p.t < to && p.t > from) { const v = b.go / (to - from), d = Math.abs(o.x - p.x); if (d > (b.none ? .75 : 1.0) || Math.sign(o.x - p.x) !== p.face) p.x += p.face * v; else if (b.none && p.t > b.s + 2) p.t = b.s + b.a; }
    if (b.ride && p.t >= b.s && p.t < b.s + b.a) { const d = (o.x - p.x) * p.face, over = Math.abs(o.y - p.y) > 1.1; if (p.touch) p.t = b.s + b.a; else if (d < 0 || d > .9 || over) p.x += p.face * b.ride / b.a; if (Math.abs(p.x) >= f.wall && Math.sign(p.x) === p.face) { p.t = b.s + b.a; ev(f, 'wall', { i: p.i, x: p.x }); } }
    if (b.hop) { const u = Math.min(1, Math.max(0, (p.t - b.s * .6) / (b.a + b.s * .4 + 9))); p.y = arc(u) * b.hop; if (u >= 1 && !p.fell) { p.fell = 1; ev(f, 'land', { i: p.i, x: p.x, heavy: 1 }); } if (u < 1) p.fell = 0; }
    if (p.t >= b.s + b.a + b.r) { if (p.seg < p.mv.seq.length - 1) { p.seg++; p.t = 0; p.touch = 0; if (o.st !== 'fly') p.face = Math.sign(o.x - p.x) || p.face; ev(f, 'next', { i: p.i, act: blowOf(p).act, x: p.x }); } else { p.st = 'free'; p.t = 0; p.mv = null; p.low = false; p.y = 0; p.caught = 0; } }
  } else if (p.st === 'hit' || p.st === 'blocked') {
    fr(); if (p.pull && p.st === 'hit') { const want = o.x + o.face * p.pull; p.x += (want - p.x) * .16; }
    if (p.t >= p.stun) { if (p.st === 'hit' && p.hold) [p.block, p.low] = p.hold; p.st = 'free'; p.t = 0; p.taken = 0; o.combo = 0; p.pull = 0; }
  } else if (p.st === 'fly') { p.y += p.vy; p.vy -= f.grav * .82; if (p.back && Math.abs(p.x) >= f.wall - .03 && Math.sign(p.x) === Math.sign(p.vx)) { p.back = 0; p.vx *= -.42; p.vy = .15; f.stop = 5; ev(f, 'wall', { i: o.i, x: p.x }); } if (p.y <= 0) { p.back = 0; p.y = 0; p.vy = 0; p.st = p.hp <= 0 ? 'ko' : 'lie'; p.t = 0; ev(f, 'fall', { i: p.i, x: p.x }); } }
  else if (p.st === 'lie') { fr(); if (p.t >= R.lie) { p.st = 'rise'; p.t = 0; p.taken = 0; o.combo = 0; p.juggle = 0; } } else if (p.st === 'rise') { p.vx = 0; if (p.t >= R.rise) { p.st = 'free'; p.t = 0; p.safe = 5; p.firm = 16; }        // firm: just got up, nobody can throw them yet
    } else if (p.st === 'ko') fr();
  else if (p.st === 'throw') { const T = throwOf(p); p.vx = 0; if (p.t === T.at) { o.x = Math.max(-f.wall, Math.min(f.wall, p.hung ? p.mark : p.x + p.face * T.x)); hurt(f, p, o, { ...p.grip, act: 'throw', at: 'body', y: [.1, .3], down: 1, push: .05, w: 3 }, { throw: 1 }); o.st = 'fly'; o.y = .12; o.vy = -.02; o.vx = p.face * .035; o.juggle = 9; } if (p.t >= T.len) { p.st = 'free'; p.t = 0; p.mv = null; } }
  else if (p.st === 'thrown') { if (o.st !== 'throw') { p.st = 'free'; p.t = 0; } else { const u = Math.min(1, o.t / 8), want = o.hung ? o.mark : o.x + o.face * 1.0; p.x += (want - p.x) * .3 * u; } }
  p.x += p.vx;
}
export function step(f, inputs) {
  f.ev.length = 0; f.t++; const [a, b] = f.p; f.pt++;
  if (f.phase === 'ready') { if (f.pt === 1) ev(f, 'round', { n: f.round }); if (f.pt >= (f.opt.quick ? 1 : f.opt.card ? (f.round === 1 ? 170 + f.lead : 84) : f.opt.arms ? 96 : f.round === 1 ? 170 : 110)) { f.phase = 'fight'; f.pt = 0; ev(f, 'go'); } return f.ev; }
  if (f.phase === 'rip') { f.book.tick((k, o) => ev(f, k, o), (p, o) => motion(f, p, o), () => fence(f), (p, o) => { if (['free', 'dash', 'land'].includes(p.st)) { p.vx = p.walk = 0; p.st = 'free'; p.block = p.guard = p.low = false; p.t++; } else motion(f, p, o); }); return f.ev; }
  if (f.phase === 'over') { for (const [p, o] of [[a, b], [b, a]]) { if (p.st === 'free' || p.st === 'dash' || p.st === 'land') { p.vx = 0; p.walk = 0; p.block = p.guard = p.low = false; p.st = 'free'; p.t++; } else motion(f, p, o); } fence(f); return f.ev; }
  if (f.stop > 0) { f.stop--; for (const p of f.p) if (inputs[p.i].y > 0) p.hop = 9; for (const p of f.p) for (const q of inputs[p.i].press) p.buf.push({ b: q, t: keep(q), x: inputs[p.i].x, y: inputs[p.i].y }); return f.ev; }
  if (f.dark > 0) { f.dark--; for (const p of f.p) for (const q of inputs[p.i].press) p.buf.push({ b: q, t: keep(q), x: inputs[p.i].x, y: inputs[p.i].y }); motion(f, f.p[f.by], f.p[1 - f.by]); if (f.both) motion(f, f.p[1 - f.by], f.p[f.by]); fence(f); return f.ev; }
  if (!f.opt.train) f.time = Math.max(0, f.time - 1); if (f.opt.card) rule(f);
  for (const [p, o] of [[a, b], [b, a]]) { if (['free', 'land'].includes(p.st) || (p.st === 'attack' && p.t < 3 && p.seg === 0)) { const s = Math.sign(o.x - p.x); if (s && Math.abs(o.x - p.x) > .05) p.face = s; } }
  for (const [p, o] of [[a, b], [b, a]]) control(f, p, o, inputs[p.i]);
  motion(f, a, b); motion(f, b, a); fence(f); snares(f, a, b); snares(f, b, a);
  // both can hit at the same time: who comes first changes every step, and then both get hit
  const [p, q] = f.t % 2 ? [a, b] : [b, a], was = q.mv && (q.st === 'attack' || q.st === 'airhit') ? { mv: q.mv, seg: q.seg, t: q.t, st: q.st, hitSeg: q.hitSeg, y: q.y } : null; strike(f, p, q);
  if (q.mv) strike(f, q, p); else if (was && !was.mv.seq[was.seg].grab && p.mv && q.st !== 'thrown') { const now = { mv: null, seg: q.seg, t: q.t, st: q.st, hitSeg: q.hitSeg, y: q.y }; Object.assign(q, was); strike(f, q, p); const hit = q.hitSeg !== was.hitSeg; Object.assign(q, now); if (hit) q.touch = 0; }
  if (f.book?.rip) { f.phase = 'rip'; f.pt = 0; ev(f, 'rip', { i: f.book.rip.v, x: f.p[f.book.rip.v].x, y: f.p[f.book.rip.v].y }); }
  else if (f.opt.train) { for (const p of f.p) if (p.st === 'free') fill(f, p, .012); for (const p of f.p) if (p.st === 'free' && p.t > 30 && !f.book) p.hp = Math.min(p.max, p.hp + 1.5); }
  else if (a.hp <= 0 || b.hp <= 0 || (f.time <= 0 && a.st !== 'throw' && b.st !== 'throw')) {
    const ko = a.hp <= 0 || b.hp <= 0, ra = a.hp / a.max, rb = b.hp / b.max, w = f.book && !ko ? f.book.ahead() : (ko ? ra === rb : Math.abs(ra - rb) < .001) ? -1 : ra > rb ? 0 : 1; f.phase = 'over'; f.pt = 0; f.win = w; if (w >= 0) f.p[w].wins++; else { a.wins++; b.wins++; } f.perfect = w >= 0 && f.p[w].hp >= f.p[w].max && !f.p[w].dirty; f.drops = []; f.ko = ko; ev(f, 'end', { ko, win: w, perfect: f.perfect });
  }
  return f.ev;
}
// Twizzy's loop on the floor: it needs a moment, waits, and snaps shut around the first foot. If he gets hit himself, it is gone
function snares(f, p, o) {
  const s = p.snare; if (!s) return; if (++s.t > SNARE.life || ['hit', 'fly', 'thrown', 'ko'].includes(p.st)) { p.snare = null; return; } const b = SNARE.blow;
  if (s.t < SNARE.wake || !grounded(o) || o.st === 'blocked' || o.firm > 0 || bodyBox(o).safe || Math.abs(o.x - s.x) > SNARE.wide + o.d.wide * .5) return; p.snare = null; const face = p.face; p.face = Math.sign(o.x - p.x) || p.face; ev(f, 'snap', { i: p.i, x: s.x });
  if (guards(o, b)) { o.st = 'blocked'; o.t = 0; o.stun = b.stunB; o.heavy = 1; o.guard = true; o.stats.blocks++; f.stop = 4; fill(f, o, R.guard); ev(f, 'block', { i: o.i, w: 1, x: o.x, y: .3 }); } else hurt(f, p, o, { ...b, pull: Math.max(b.pull, Math.abs(o.x - p.x) - .95) }); p.face = face;
}
// what the card does on its own, every step: the wind, the drops, the walls
const chance = (f) => { let s = f.seed | 0; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; f.seed = s | 0; return (s >>> 0) / 4294967296; };
export const DROP = { fall: 64, wide: .42, dmg: 9 };
function rule(f) {
  const C = f.C, n = ++f.ct;
  if (C.wind) { const len = 270, u = n % len, k = Math.min(1, u / 40, (len - u) / 40); f.wind = ((Math.floor(n / len) + f.round) % 2 ? 1 : -1) * k; for (const p of f.p) if (!['thrown', 'throw', 'lie', 'ko'].includes(p.st)) p.x += f.wind * C.wind * (p.y > 0 ? 2 : 1); }
  if (C.shrink) f.wall = R.wall + (C.shrink - R.wall) * Math.min(1, Math.max(0, n - 150) / 1050);
  if (C.rain) {
    // half of them anywhere, the others where somebody stands, and never twice in a row at the same one
    if (n > 60 && n % C.rain === 0) { const k = (n / C.rain) % 4, r = chance(f), x = k === 1 || k === 3 ? f.p[((k === 1) === (f.round % 2 === 1)) ? 0 : 1].x + (r - .5) * .5 : (r - .5) * 2 * f.wall; f.drops.push({ x: Math.max(-f.wall, Math.min(f.wall, x)), t: 0 }); }
    for (const d of f.drops) if (++d.t === DROP.fall) { ev(f, 'drop', { x: d.x }); for (const v of f.p) if (Math.abs(v.x - d.x) < DROP.wide + v.d.wide * .5 && !bodyBox(v).safe) splash(f, v, d); } f.drops = f.drops.filter((d) => d.t < DROP.fall);
  }
}
// a big drop of ink on the head: nobody can block that
function splash(f, v, d) {
  const o = f.p[1 - v.i]; v.hp = Math.max(0, v.hp - DROP.dmg); v.mv = null; v.block = v.guard = false; v.at = 'head'; v.heavy = 2; v.t = 0; v.hitN++; v.pull = 0; v.touch = 0; const s = Math.sign(v.x - d.x) || -v.face;
  if (v.y > 0 || v.st === 'fly' || v.hp <= 0) { v.st = 'fly'; v.vy = .1; v.vx = s * .03; v.y = Math.max(.01, v.y); v.low = false; } else { v.st = 'hit'; v.stun = 22; v.vx = s * .05; } fill(f, v, DROP.dmg * R.take); ev(f, 'inked', { i: v.i, x: v.x, y: v.y + top(v), ko: v.hp <= 0 }); if (!v.taken) o.combo = 0;
}
const rides = (p) => p.st === 'attack' && blowOf(p)?.ride && p.t >= blowOf(p).s;
// the golem needs more room than others, and most of all while both fists come down
const bulk = (p) => (!p.d.bulk ? 0 : p.st === 'attack' && p.mv?.rank === 5 && (p.seg < 2 || p.t < blowOf(p).s + blowOf(p).a) ? .34 : p.d.bulk);
function fence(f) {
  const [a, b] = f.p, W = f.wall; for (const p of f.p) p.x = Math.max(-W, Math.min(W, p.x));
  const out = ['throw', 'thrown', 'ko', 'lie']; if (out.includes(a.st) || out.includes(b.st) || Math.abs(a.y - b.y) > 1.15) return; const thin = isFlat(a) || isFlat(b), dx = b.x - a.x, min = thin ? .7 : rides(a) || rides(b) ? .88 : R.push * 2 + bulk(a) + bulk(b), over = min - Math.abs(dx);
  if (over > 0) { const s = Math.sign(dx) || (a.face > 0 ? 1 : -1), k = Math.min(1, .35 + over); const go = Math.min(over * k, .16) / 2; a.x -= s * go; b.x += s * go; for (const [p, o] of [[a, b], [b, a]]) { if (p.x > W) { o.x -= p.x - W; p.x = W; } if (p.x < -W) { o.x += -W - p.x; p.x = -W; } } }
}
// has somebody won the whole fight? -1: not yet
export const winner = (f) => { const [a, b] = f.p; if (a.wins >= f.need && b.wins >= f.need) return a.wins > b.wins ? 0 : b.wins > a.wins ? 1 : -1; return a.wins >= f.need ? 0 : b.wins >= f.need ? 1 : -1; };
