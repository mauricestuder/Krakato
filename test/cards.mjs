// node krakato/test/cards.mjs [fights] : the bots fight with every card. Is it fair, is it short enough, and does the card really change something?
import { newFight, step, newRound, winner } from '../js/sim.js'; import { Brain } from '../js/ai.js'; import { CARDS, DECK, DUEL, draw } from '../js/cards.js'; import { spawn } from 'child_process'; import { cpus } from 'os';
const N = +(process.argv[2] || 300), ONE = process.argv[3], ALL = ['quibbo', 'glubbok', 'rukko', 'twizzy'], PAIRS = ALL.flatMap((a, i) => ALL.slice(i + 1).map((b) => [a, b]));
if (!ONE) {
  const jobs = ['', ...DECK], out = {}; let bad = 0; await Promise.all(Array.from({ length: cpus().length }, async () => { while (jobs.length) { const c = jobs.shift(); await new Promise((ok) => { const p = spawn(process.execPath, [process.argv[1], N, c || 'none']); let t = ''; p.stdout.on('data', (d) => { t += d; }); p.stderr.on('data', (d) => { t += d; }); p.on('close', (e) => { if (e) bad++; out[c] = t; ok(); }); }); } }));
  for (const c of ['', ...DECK]) process.stdout.write(out[c]);
  // the pile: every card once before one comes again, and never the same twice in a row
  { const d = [], a = Array.from({ length: 600 }, () => draw(d)); for (let i = 0; i < 600; i += DECK.length) if (new Set(a.slice(i, i + DECK.length)).size !== DECK.length) { bad++; console.log('  BAD pile', i); } if (a.some((c, i) => c === a[i - 1])) { bad++; console.log('  BAD twice in a row'); } }
  console.log(bad ? bad + ' problems' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
}
let seed = 11, bad = 0; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), fail = (t) => { bad++; console.log('  BAD', ONE, t); }, card = ONE === 'none' ? undefined : ONE;
const S = { len: [], secs: [], rounds: [], ko: 0, n: 0, hits: 0, jumps: 0, supers: 0, drops: 0, edge: 0, heal: 0 }, res = [];
function match(a, b, l) {
  const f = newFight(a, b, { card, seed: Math.floor(rnd() * 1e9) + 1 }), B = [new Brain(0, l, rnd), new Brain(1, l, rnd)]; let all = 0;
  for (;;) {
    let n = 0; while (f.phase !== 'over') { for (const e of step(f, B.map((q) => q.act(f)))) { if (e.k === 'hit') S.hits++; if (e.k === 'jump') S.jumps++; if (e.k === 'super') S.supers++; if (e.k === 'inked') S.drops++; if (e.k === 'life') S.heal++; } if (f.phase === 'fight') n++; if (f.p.some((p) => Math.abs(p.x) > f.wall + .01)) S.edge++; if (n > 9000) { fail('a round never ends'); break; } }
    S.ko += f.ko; S.n++; S.secs.push(n / 60); all += n + (f.round === 1 ? 360 : 84) + 150; if (winner(f) >= 0) break; if (f.round > 20) { fail('never ends'); break; } newRound(f);
  }
  S.rounds.push(f.round); S.len.push(all / 60 / (f.C.fast || 1)); return winner(f);
}
const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
for (const [a, b] of PAIRS) for (const l of [1, 2]) { let w = 0; for (let i = 0; i < N; i++) { const sw = i % 2, r = sw ? 1 - match(b, a, l) : match(a, b, l); if (r === 0) w++; } const p = Math.round(100 * w / N); res.push(`${a[0]}${b[0]}${l} ${p}`); if (card && (p < 28 || p > 72)) fail(`${a} wins ${p}% against ${b} at level ${l}`); }
const m = avg(S.len), top = S.len.sort((x, y) => x - y)[Math.floor(S.len.length * .95)];
console.log(ONE.padEnd(7), res.join('  '), `| round ${avg(S.secs).toFixed(0)}s KO ${Math.round(100 * S.ko / S.n)}% rounds ${avg(S.rounds).toFixed(1)} fight ${(m / 60).toFixed(1)}/${(top / 60).toFixed(1)}min | per round: hits ${(S.hits / S.n).toFixed(1)} jumps ${(S.jumps / S.n).toFixed(1)} supers ${(S.supers / S.n).toFixed(2)} drops ${(S.drops / S.n).toFixed(2)}`);
if (card) { if (top > 330) fail('too long'); if (S.edge) fail('outside the wall'); if (card === 'rain' && !S.drops) fail('no drops'); if (card === 'life' && !S.heal) fail('no hearts'); }
process.exit(bad ? 1 : 0);
