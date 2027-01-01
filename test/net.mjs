// Two players over a bad internet, without any graphics: both must see exactly the same fight.   node test/net.mjs
import { newFight, newRound, step, winner } from '../js/sim.js'; import { FIGHTERS } from '../js/data.js'; import { DECK } from '../js/cards.js'; import { BOOK, Book, life } from '../js/book.js'; import { Lockstep, pack, print, unpack } from '../js/net.js';
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'good' : 'BAD ', t); };
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, B = ['lp', 'mp', 'hp', 'lk', 'mk', 'hk', 'sp', 'su', 'th'];
{ let ok = true; for (let n = 0; n < 9 * 512; n++) if (pack(unpack(n)) !== n) ok = false; say(ok, 'keys survive the way'); say(unpack(pack({ x: 0, y: 0, press: ['th'] })).press[0] === 'th' && pack({ x: 0, y: 0, press: ['nothing'] }) === 4, 'the throw of a bot too, and an unknown key does not stop the fight'); }
// way: how long a packet needs in ms, wild: how much that changes, off: how much later the second one starts, slow: how fast the clock of the second one runs
function match(seed, { way, wild, delay, off = 0, slow = 1, card = '', book = false }) {
  const R = rnd(seed), who = [FIGHTERS[seed % 3], FIGHTERS[(seed + (seed >> 2) % 3) % 3]], air = []; let now = 0, stalls = 0, most = 0;
  const fresh = () => { const f = newFight(...who, card ? { card, seed: seed * 77 + 1 } : book ? { book, time: BOOK.time, a: { hp: life(who[0]) }, b: { hp: life(who[1]) } } : {}); if (book) f.book = new Book(f); return f; };
  const P = [0, 1].map((i) => { const K = rnd(seed * 31 + i + 5), L = new Lockstep(i, delay, (m) => air.push({ to: 1 - i, at: now + way + (R() < .1 ? wild * 3 : R() * wild), m: JSON.parse(JSON.stringify(m)) }), () => now); let x = 0, y = 0; return { L, f: fresh(), acc: 0, prints: [], hits: [], read: () => { if (K() < .06) x = Math.floor(K() * 3) - 1; if (K() < .06) y = K() < .7 ? 0 : K() < .5 ? -1 : 1; return { x, y, press: K() < .09 ? [B[Math.floor(K() * 9)]] : [] }; } }; });
  for (; now < 400000; now += 4) {
    for (let i = air.length - 1; i >= 0; i--) if (air[i].at <= now) P[air[i].to].L.hear(air.splice(i, 1)[0].m);
    P.forEach((q, i) => {
      if (i && now < off || q.done) return; q.acc += 4 * .06 * (i ? slow : 1) * q.L.rate; if (q.acc < 1) return; const f = q.f; let ins = [unpack(4), unpack(4)];
      if (f.phase === 'fight') { if (q.L.r !== f.round) f.t = 0; ins = q.L.next(f.round, q.read); if (!ins) { q.acc = 1; if (f.time < 3500) { stalls++; most = Math.max(most, q.L.wait); } return; } } q.acc--; const was = f.phase, ev = step(f, ins); if (was === 'fight') { q.L.check(f); q.prints.push(print(f)); } for (const e of ev) if (e.k === 'hit') q.hits.push(e.dmg);
      // the pause after a round is not equally long on both sides
      if (f.phase === 'over' && f.pt > 205 + (i ? 37 : 4)) { if (winner(f) >= 0) q.done = true; else newRound(f); }
    }); if (P.every((q) => q.done)) break;
  }
  const [a, b] = P; return { torn: a.f.book?.rips || 0, same: a.done && b.done && a.prints.length === b.prints.length && a.prints.every((h, k) => h === b.prints[k]) && winner(a.f) === winner(b.f), broken: a.L.broken || b.L.broken, n: a.prints.length, hits: a.hits.length, stalls: stalls / 2 / a.prints.length * 4 * .06, most };
}
for (const [name, o] of [['good internet', { way: 12, wild: 4, delay: 3 }], ['far away', { way: 60, wild: 15, delay: 6 }], ['bad wifi', { way: 30, wild: 60, delay: 5, off: 900 }], ['one computer is slower', { way: 15, wild: 8, delay: 3, off: 300, slow: .9 }]]) {
  let same = 0, broken = 0, n = 0, hits = 0, st = 0, most = 0; for (let s = 1; s <= 24; s++) { const r = match(s * 13, o); same += r.same; broken += r.broken; n += r.n; hits += r.hits; st = Math.max(st, r.stalls); most = Math.max(most, r.most); }
  say(same === 24 && !broken, `${name}: ${same} of 24 matches the same on both sides, ${n} steps, ${hits} hits, waits at most ${(st * 100).toFixed(1)} % of the time, ${most.toFixed(2)} s`);
}
{ // the twelve cards, over the bad wifi. A match may be over the time here, but never different
  for (const card of DECK) { let same = 0; for (let s = 1; s <= 3; s++) { const r = match(s * 17, { way: 30, wild: 60, delay: 5, off: 900, card }); same += r.same; } say(same === 3, `card ${card}: ${same} of 3 matches the same on both sides`); } }
{ // the fight through the pages, which is the normal one online
  for (const [name, o] of [['good internet', { way: 12, wild: 4, delay: 3 }], ['bad wifi', { way: 30, wild: 60, delay: 5, off: 900 }], ['one computer is slower', { way: 15, wild: 8, delay: 3, off: 300, slow: .9 }]]) { let same = 0, torn = 0; for (let s = 1; s <= 12; s++) { const r = match(s * 13, { ...o, book: true }); same += r.same; torn += r.torn; } say(same === 12 && torn > 12, `through the pages, ${name}: ${same} of 12 fights the same on both sides, ${torn} pages torn`); } }
{ // a cheater or a mistake is noticed
  const out = [], L = [0, 1].map((i) => new Lockstep(i, 2, (m) => out.push([1 - i, m]))), f = [newFight('quibbo', 'rukko', { quick: 1 }), newFight('quibbo', 'rukko', { quick: 1 })]; for (const q of f) step(q, [unpack(4), unpack(4)]);
  for (let n = 0; n < 400; n++) { if (n === 200) f[1].p[0].hp += 1; for (const i of [0, 1]) { const ins = L[i].next(1, () => unpack(4)); if (ins) { step(f[i], ins); L[i].check(f[i]); } } while (out.length) { const [t, m] = out.shift(); L[t].hear(m); } } say(L[0].broken && L[1].broken, 'a difference is noticed'); }
{ const L = new Lockstep(0, 2, () => {}); L.round(1); let ok = true; try { for (const m of [{}, { r: 1, s: -1, a: [1] }, { r: 1, s: 1e9, a: [1] }, { r: 1, s: 3, a: 'x' }, { r: 1, s: 2, a: [1e9, null, 'a', { x: 1 }] }, { r: 99, s: 0, a: [] }]) L.hear(m); } catch { ok = false; } say(ok && L.theirs.slice(2).every((x) => x === undefined), 'nonsense from outside does nothing'); }
console.log(bad ? bad + ' problems' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
