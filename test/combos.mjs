// Is every combo of the trainer possible, against everybody and in both directions, and does the trainer see it?   node test/combos.mjs
import { FIGHTERS } from '../js/data.js'; import { NONE, newFight, step } from '../js/sim.js'; import { COMBOS, Demo, Trainer, steps } from '../js/trainer.js';
let bad = 0, n = 0; const fail = (t) => { bad++; console.log('WRONG ' + t); };
const begin = (me, foe, gap, turn = 1, at = 0) => { const f = newFight(me, foe, { train: 1 }); f.phase = 'fight'; f.pt = 0; f.p[0].x = at - turn * gap / 2; f.p[1].x = at + turn * gap / 2; f.p[0].power = 1; return f; };
for (const me of FIGHTERS) for (const [i, c] of COMBOS[me].entries()) {
  const s = steps(c); let slack = 99, dmg = 0; for (const foe of FIGHTERS) for (const [gap, turn, at] of [[2.4, 1, 0], [2.4, -1, 0], [1, 1, 0], [4, 1, 0], [1.2, 1, 3.4]]) {
    let best = -1; for (let late = 0; late <= 8; late += 2) { const f = begin(me, foe, gap, turn, at), T = new Trainer(f, COMBOS[me].map((_, k) => k)); T.open(i); T.show = false; const d = new Demo(s, late); let ok = 0; for (let t = 0; t < 700 && !ok; t++) { const ev = step(f, [T.act(f, d.act(f)), NONE]).slice(); for (const e of ev) T.see(e); if (T.good) ok = 1; if (T.bad) break; } if (!ok) break; best = late; dmg = Math.round(T.dmg); }
    n++; if (best < 2) fail(`${me} "${c[0]}" (${c[1]}) against ${foe}, gap ${gap}, turn ${turn}, at ${at}: only ${best} steps late`); slack = Math.min(slack, best);
  } console.log(`${me.padEnd(8)}${c[0].padEnd(18)}${c[1].padEnd(22)}damage ${String(dmg).padStart(2)}  may be ${slack} steps late`);
}
// the trainer itself: shows first, then a wrong blow, one that comes too late, and the right one. In the end all of them have a star
for (const me of FIGHTERS) {
  const f = begin(me, 'quibbo', 2.4), said = [], T = new Trainer(f, [], (k) => said.push(k)); let shown = 0, d = null, first = T.i; const run = (k, g) => { for (let t = 0; t < k; t++) { const inp = g?.() || NONE, ev = step(f, [T.act(f, inp), NONE]).slice(); for (const e of ev) T.see(e); if (T.demo) shown++; } };
  run(500); if (!shown || T.demo || T.show) fail(me + ': the combo is not shown'); if (said.length) fail(me + ': what it shows counts');
  const one = (list) => { d = new Demo(list); run(200, () => d.act(f)); }; one(['lp']); if (!said.includes('miss') || T.hint?.k !== 'late') fail(me + ': too late is not seen'); said.length = 0; one(['lp', 'mp']); if (!said.includes('miss') || T.hint?.k !== 'wrong') fail(me + ': the wrong blow is not seen ' + said + JSON.stringify(T.hint));
  for (let i = 0; i < T.list.length; i++) { const k = T.i; for (let t = 0; t < 1500 && (T.show || T.demo); t++) run(1); d = new Demo(T.s); for (let t = 0; t < 700 && !T.good; t++) run(1, () => d.act(f)); if (!T.have[k]) fail(`${me}: no star for "${T.name}"`); for (let t = 0; t < 600 && T.good; t++) run(1); if (T.i === k) fail(`${me}: no next combo after ${T.name}`); } if (T.have.some((h) => !h)) fail(me + ': not all of them');
}
console.log(bad ? bad + ' problems' : `ALL GOOD, ${n} ways`); process.exit(bad ? 1 : 0);
