// Is every room of the story possible for every fighter? A bot looks ahead (many futures at once, keeps the best) and has to get to the gate.
// node test/run.mjs [fighter]
import { PIECES, ROOMS, RUNNER, copy, newRun, step } from '../js/run.js'; import { spawn } from 'child_process'; import { cpus } from 'os'; import { fileURLToPath } from 'url';
const [who] = process.argv.slice(2), WHO = Object.keys(RUNNER);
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
    if (!next.size) return { ok: false, x: best }; const all = [...next.values()].sort((a, b) => b.p.x - a.p.x); B = all.slice(0, wide - 6); for (let i = 0; i < 6 && all.length > wide; i++) B.push(all[wide + Math.floor((all.length - wide) * i / 6)]);
    if (B[0].top > best + .05) { best = B[0].top; stuck = 0; } else if (++stuck > 90) return { ok: false, x: best, why: 'stuck', near: B[0].o.filter((o) => Math.abs((o.x0 ?? o.cx ?? o.x) - best) < 4).map((o) => o.k + ' ' + (o.x0 ?? o.cx ?? o.x).toFixed(1)).join(', ') };
  } return { ok: false, x: best, why: 'time' };
}
if (MAIN) {
  const same = JSON.stringify(newRun(WHO[0], 'vault').o) === JSON.stringify(newRun(WHO[0], 'vault').o); if (!who) console.log(`${same ? 'good' : 'BAD '} a room is always the same`);
  // the whole way of each room, from the flag on, and every piece alone at its easiest and at its hardest
  if (who) {
    let bad = 0, n = 0; const out = [], go = (name, make) => { n++; const first = solve(make()), q = first.ok ? first : solve(make(), 160); if (!q.ok) { bad++; out.push(`   ${name}: ended at ${q.x.toFixed(1)} ${q.why || ''} ${q.near || ''}`); } return q; };
    const time = ROOMS.map((k) => { const q = go(k, () => newRun(who, k)); go(k + ' from the flag', () => newRun(who, k, { at: 1 })); return q.ok ? Math.round(q.t / 60) : '?'; });
    for (const k in PIECES) for (const [room, d] of [['street', 0], ['laser', .4], ['roof', .75]]) go(`${k} ${room} ${d}`, () => newRun(who, room, { only: [k], d: [d, d] }));
    console.log(`${bad ? 'BAD ' : 'good'} ${who}: ${n - bad} of ${n}. Seconds for each room: ${time.join(' ')}`); out.forEach((l) => console.log(l)); process.exit(bad ? 1 : 0);
  }
  let bad = !same; await Promise.all(WHO.map((w) => new Promise((ok) => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url), w], { stdio: 'inherit' }); c.on('exit', (e) => { bad ||= !!e; ok(); }); }))); console.log(bad ? 'NOT GOOD' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
}
