// Is every course of the endless run possible for every fighter? A bot looks ahead (many futures at once, keeps the best) and has to get to the gate.
// node test/run.mjs [how many courses] [fighter] [piece]
import { PIECES, RUNNER, copy, newRun, step } from '../js/run.js'; import { spawn } from 'child_process'; import { cpus } from 'os'; import { fileURLToPath } from 'url';
const [N = '4', who, piece] = process.argv.slice(2), WHO = Object.keys(RUNNER);
// people are not as exact as the bot, so it has to do it with weaker legs than the player has
const MAIN = process.argv[1] === fileURLToPath(import.meta.url); if (MAIN) for (const w of WHO) { RUNNER[w].v *= .95; RUNNER[w].jump *= .97; }
const DO = [[1, 0, 0], [1, 1, 0], [1, 0, 1], [1, 1, 1], [0, 0, 0], [-1, 0, 0], [-1, 1, 0], [0, 1, 0], [0, 0, 1]], HOLD = 6;
const play = (r, d) => { for (let i = 0; i < HOLD && !r.over; i++) { step(r, { x: d[0], jump: d[1], act: d[2], pj: d[1] && !r.uj, pa: d[2] && !r.ua }); r.uj = d[1]; r.ua = d[2]; } return r; };
const dead = (r) => r.over && r.over !== 'gate', key = (r) => [Math.round(r.p.x * 4), Math.round(r.p.y * 4), Math.sign(Math.round(r.p.vy * 20)), Math.round(r.p.vx * 25), r.p.low, r.p.act?.k, !!r.p.hang, r.o.filter((o) => o.dead || o.gone).length].join();
// the keys of a solved course, one step after the other, for the test in the real game
export const keys = (way) => way.flatMap((d, i) => Array.from({ length: HOLD }, (_, n) => ({ x: d[0], jump: !!d[1], act: !!d[2], pj: !n && !!d[1] && !way[i - 1]?.[1], pa: !n && !!d[2] && !way[i - 1]?.[2] })));
// it is a little greedy: whoever fails gets a second try (wide) that looks at many more ways
export function solve(r, wide = 26) {
  let B = [r], best = 0, stuck = 0, used = {}; for (let n = 0; n < 4000; n++) {
    const next = new Map(); for (const b of B) for (const d of DO) { if (d[2] && !b.ua && b.p.wait > 6) continue; const c = play(copy(b), d); c.path = { d, up: b.path }; if (dead(c)) continue; if (c.over === 'gate') { const way = []; for (let q = c.path; q; q = q.up) way.unshift(q.d); return { ok: true, t: c.t, coins: c.coins, way }; } const k = key(c), o = next.get(k); if (!o || o.p.x < c.p.x) next.set(k, c); }
    if (!next.size) return { ok: false, x: best, was: r.was }; const all = [...next.values()].sort((a, b) => b.p.x - a.p.x); B = all.slice(0, wide - 6); for (let i = 0; i < 6 && all.length > wide; i++) B.push(all[wide + Math.floor((all.length - wide) * i / 6)]);
    if (B[0].top > best + .05) { best = B[0].top; stuck = 0; } else if (++stuck > 90) return { ok: false, x: best, why: 'stuck', near: B[0].o.filter((o) => Math.abs((o.x0 ?? o.cx ?? o.x) - best) < 4).map((o) => o.k + ' ' + (o.x0 ?? o.cx ?? o.x).toFixed(1)).join(', ') };
  } return { ok: false, x: best, why: 'time' };
}
if (MAIN) {
  if (who) { let bad = 0, t = 0; const P = piece ? [piece] : ['all', ...Object.keys(PIECES)], out = []; for (const k of P) for (const base of [0, 400, 1000, 2600]) for (let s = 1; s <= +N; s++) { const make = () => newRun(who, s * 7919 + base, { dist: base, boss: base ? 2 : 0, len: k === 'all' ? 130 : 45, only: k === 'all' ? undefined : [k] }), first = solve(make()), q = first.ok ? first : solve(make(), 160); t += q.t || 0; if (!q.ok) { bad++; out.push(`   ${k} from ${base} m, seed ${s}: ended at ${q.x.toFixed(1)} ${q.why || ''} ${q.near || ''}`); } } console.log(`${bad ? 'BAD ' : 'good'} ${who}: ${P.length * 4 * N - bad} of ${P.length * 4 * N} courses`); out.slice(0, 20).forEach((l) => console.log(l)); process.exit(bad ? 1 : 0); }
  // the same course for the same seed, whatever happens
  const same = [1, 2].map(() => { const r = newRun('quibbo', 5); while (!r.gate) { r.p.x += 5; step(r, { x: 0 }); r.over = null; r.p.y = 3; } return JSON.stringify(r.o.map((o) => [o.k, o.x0 ?? o.x])); }); let bad = same[0] !== same[1]; console.log(bad ? 'BAD  same seed, same course' : 'good same seed, same course');
  await Promise.all(WHO.map((w) => new Promise((ok) => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url), N, w], { stdio: 'inherit' }); c.on('exit', (e) => { bad ||= !!e; ok(); }); }))); console.log(bad ? 'NOT GOOD' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
}
