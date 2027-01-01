// node test/book.mjs [fights] [part] : the computer plays book fights against itself. Is it fair, how long is a fight, how often does the lead change, and do the same keys always give the same fight?
import { newFight, step } from '../js/sim.js'; import { Brain } from '../js/ai.js'; import { BOOK, Book, life } from '../js/book.js'; import { spawn } from 'child_process'; import { RULE } from '../js/data.js';
const N = +(process.argv[2] || 200), PART = process.argv[3], ALL = ['quibbo', 'glubbok', 'rukko', 'twizzy'], PAIRS = ALL.flatMap((a, i) => ALL.slice(i).map((b) => [a, b]));
if (!PART) { const r = await Promise.all([...PAIRS.keys()].map((q) => new Promise((ok) => { let t = ''; const c = spawn(process.execPath, [process.argv[1], N, q]); c.stdout.on('data', (d) => { t += d; }); c.stderr.on('data', (d) => { t += d; }); c.on('close', (e) => ok([t, e])); }))); let e = 0; for (const [t, c] of r) { process.stdout.write(t); if (c) e++; } console.log(e ? e + ' parts have problems' : 'ALL GOOD'); process.exit(e ? 1 : 0); }
let seed = 11 + +PART, bad = 0; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), said = new Set(), fail = (t) => { bad++; if (!said.has(t)) console.log('  BAD', t); said.add(t); };
function play(a, b, l, keys) {
  const f = newFight(a, b, { quick: 1, book: 1, time: BOOK.time, a: { hp: life(a) }, b: { hp: life(b) } }), B = [new Brain(0, l, rnd), new Brain(1, l, rnd)], log = [], n = { rips: 0, turns: 0, torn: 0, t: 0 }; f.book = new Book(f); let k = 0, led = 0;
  while (f.phase !== 'over' && k < 30000) {
    const ins = keys ? keys[k] : B.map((x) => x.act(f)); log.push(ins); k++; for (const e of step(f, ins)) if (e.k === 'page') { n.rips++; const s = Math.sign(e.n - 2); if (s && led && s !== led) n.turns++; if (s) led = s; } if (f.phase === 'fight') { n.t++; if (f.book.torn(0) || f.book.torn(1)) n.torn++; }
    for (const p of f.p) if (!Number.isFinite(p.x + p.y + p.hp + p.power) || p.y < 0 || p.hp > p.max + .01 || Math.abs(p.x) > RULE.wall + .01) fail(`broken state ${p.who} ${f.phase} ${!Number.isFinite(p.x + p.y + p.hp + p.power) ? 'no number' : p.y < 0 ? 'under the floor' : p.hp > p.max + .01 ? 'too much health' : 'outside'}`); if (f.book.page < 0 || f.book.page >= BOOK.pages) fail('no such page');
  }
  if (f.phase !== 'over' || f.win < 0) fail('no end'); return { f, log, n, k, end: [f.win, f.book.page, f.p[0].hp, f.p[1].hp, f.p[0].x, k].join() };
}
const [A, B] = PAIRS[PART], out = []; for (const l of [0, 1, 2]) {
  let w = 0, rips = 0, turns = 0, len = 0, ko = 0, torn = 0, t = 0; for (let i = 0; i < N; i++) { const s = i % 2, r = s ? play(B, A, l) : play(A, B, l); w += (r.f.win === 0) !== !!s; rips += r.n.rips; turns += r.n.turns > 0; len += r.k; ko += r.f.ko; torn += r.n.torn; t += r.n.t; if (i < 3 && play(s ? B : A, s ? A : B, l, r.log).end !== r.end) fail('the same keys give another fight'); }
  const pc = Math.round(100 * w / N); out.push(`L${l} ${pc}%  ${(len / N / 60).toFixed(0)} s, ${(rips / N).toFixed(1)} pages, knocked out ${Math.round(100 * ko / N)}%, lead changed in ${Math.round(100 * turns / N)}%, somebody without colour ${Math.round(100 * torn / t)}%`); if (l && A !== B && (pc < 37 || pc > 63)) fail(`${A} ${B} level ${l}: ${pc} %`);
} console.log(`${A} ${B}\n  ` + out.join('\n  ')); process.exit(bad ? 1 : 0);
