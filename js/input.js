// The keyboard. read() gives what sim.js wants for one step: { x, y, press }. Which key does what is in keys.js.
// A controller can be added here later: fill x, y and push the same names (lp mp hp lk mk hk th sp su) into the queue. Nothing else needs to know.
import { job } from './keys.js';
const BLOW = ['lp', 'mp', 'hp', 'lk', 'mk', 'hk', 'sp', 'su'], down = new Set(), real = new Set();
// every press and release waits here in its order until the fight has seen it, so that even the quickest tap on a slow computer counts
let queue = [];
const turn = ([c, on]) => { if (on) down.add(c); else down.delete(c); }, flush = () => { queue.forEach(turn); queue = []; };
export const letGo = () => { down.clear(); queue = []; };
// what is still held on the keyboard when a run starts or goes on: whoever holds D wants to run
export const keepHeld = () => { for (const c of real) if (['left', 'right'].includes(job(c))) down.add(c); };
const is = (f) => { for (const c of down) if (f(c)) return true; return false; }, held = (j) => is((c) => job(c) === j), side = () => held('right') - held('left');
// key(code, event) is called for every press, for the menus. playing(): true while the keys belong to the fight
export function initInput(key, playing) {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.target.matches?.('input[type=range]') && ['ArrowLeft', 'ArrowRight'].includes(e.code)) return;
    if (playing() && (job(e.code) || SHIFT.includes(e.code) || ['Space', 'Tab'].includes(e.code)) || ['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    real.add(e.code); if (e.repeat) return; queue.push([e.code, true]); if (!playing()) flush(); key(e.code, e);
  });
  addEventListener('keyup', (e) => { real.delete(e.code); queue.push([e.code, false]); if (!playing()) flush(); }); addEventListener('blur', () => { real.clear(); letGo(); });
}
export function read() {
  const press = [], seen = new Set();
  // one step sees every key change only once: pressed now, let go in the next step
  while (queue.length && !seen.has(queue[0][0])) { const q = queue.shift(), j = job(q[0]); seen.add(q[0]); turn(q); if (q[1] && BLOW.includes(j)) press.push(j); }
  return { x: side(), y: held('down') ? -1 : held('up') ? 1 : 0, press };
}
// the story has fewer keys: jump, and one skill
const SHIFT = ['ShiftLeft', 'ShiftRight'], jump = (c) => ['up', 'sp'].includes(job(c)), skill = (c) => ['lp', 'mp', 'hp', 'lk', 'mk', 'hk', 'su', 'down'].includes(job(c)) || (SHIFT.includes(c) && !job(c));
export function readRun() {
  let pj = false, pa = false; const seen = new Set(); while (queue.length && !seen.has(queue[0][0])) { const q = queue.shift(); seen.add(q[0]); turn(q); if (q[1]) { if (jump(q[0])) pj = true; if (skill(q[0])) pa = true; } }
  return { x: side(), jump: is(jump), act: is(skill), pj, pa };
}
