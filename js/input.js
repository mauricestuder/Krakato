// The keyboard. read() gives what sim.js wants for one step: { x, y, press }. Which key does what is in keys.js.
// The buttons of a controller (pad.js) go into the same queue, as keys called Pad0, PadL and so on. Nothing else needs to know.
import { job } from './keys.js'; import { look, use } from './pad.js';
const BLOW = ['lp', 'mp', 'hp', 'lk', 'mk', 'hk', 'sp', 'su'], down = new Set(), real = new Set();
// every press and release waits here in its order until the fight has seen it, so that even the quickest tap on a slow computer counts
let queue = [];
const turn = ([c, on]) => { if (on) down.add(c); else down.delete(c); }, flush = () => { queue.forEach(turn); queue = []; };
export const letGo = () => { down.clear(); queue = []; };
// what is still held on the keyboard when a run starts or goes on: whoever holds D wants to run
// (low: in a fight also whoever still crouches)
export const keepHeld = (low) => { for (const c of real) if (['left', 'right', low && 'down'].includes(job(c))) down.add(c); };
const is = (f) => { for (const c of down) if (f(c)) return true; return false; }, held = (j) => is((c) => job(c) === j), side = () => held('right') - held('left');
// key(code, event) is called for every press, for the menus. playing(): true while the keys belong to the fight
export function initInput(key, playing) {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; use(false); if (e.target.matches?.('input[type=range]') && ['ArrowLeft', 'ArrowRight'].includes(e.code)) return;
    if (playing() && (job(e.code) || SHIFT.includes(e.code) || ['Space', 'Tab'].includes(e.code)) || ['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    real.add(e.code); if (e.repeat) { if (['Enter', 'NumpadEnter'].includes(e.code)) e.preventDefault(); return; } queue.push([e.code, true]); if (!playing()) flush(); key(e.code, e);
  });
  addEventListener('keyup', (e) => { real.delete(e.code); queue.push([e.code, false]); if (!playing()) flush(); }); addEventListener('blur', () => { real.clear(); letGo(); });
}
// ---- the controller, once in every picture ----
const MENU = { Pad0: 'Enter', Pad1: 'Escape', Pad9: 'Enter', PadL: 'ArrowLeft', PadR: 'ArrowRight', PadU: 'ArrowUp', PadD: 'ArrowDown' }, fake = () => ({ pad: true, preventDefault() {}, target: document.activeElement || document.body }); let rep = '', at = 0, seen = 0;
// o: playing() as above, film(): the big finish runs, paused(): the pause is on the screen, quiet: only remember what is held
export function padLook(key, o) {
  const menu = (c) => { if (c === 'Pad9' && o.paused()) key('Escape', fake()); else if (MENU[c]) key(MENU[c], fake()); };
  look((c, on, quiet) => {
    if (on) real.add(c); else real.delete(c); if (on && quiet) return; if (!on) { if (rep === c) rep = ''; queue.push([c, false]); if (!o.playing()) flush(); return; }
    if (o.film()) { if (['Pad0', 'Pad1', 'Pad9'].includes(c)) key('Enter', fake()); return; }
    // in the fight Menu is the pause, View goes on to the next lesson, and pressing the right stick shows the combo
    if (o.playing()) { if (c === 'Pad9') return key('Escape', fake()); if (c === 'Pad8') return key('Enter', fake()); if (c === 'Pad11') return key('KeyV', fake()); queue.push([c, true]); return; }
    if (/^Pad[LRUD]$/.test(c)) { rep = c; seen = 0; at = performance.now() + 380; } menu(c);
  }, o.quiet);
  if (o.quiet || o.playing()) rep = ''; else if (rep && ++seen > 8 && performance.now() > at) {        // some pictures too: on a slow computer a short push is no long one
    at = performance.now() + 110; menu(rep); }
}
export function read() {
  const press = [], seen = new Set();
  // one step sees every key change only once: pressed now, let go in the next step
  while (queue.length && !seen.has(queue[0][0])) { const q = queue.shift(), j = job(q[0]); seen.add(q[0]); turn(q); if (q[1] && BLOW.includes(j)) press.push(j); }
  return { x: side(), y: held('down') ? -1 : held('up') ? 1 : 0, press };
}
// the story: jump, the six blows of the fight, and one skill on the key for crouching (or Shift, or the super move)
const SHIFT = ['ShiftLeft', 'ShiftRight'], PAD = /^Pad/, SIX = ['lp', 'mp', 'hp', 'lk', 'mk', 'hk'], PADS = { Pad1: 'lk', Pad2: 'lp', Pad3: 'mp', Pad5: 'hp', Pad7: 'hk' }, jump = (c) => (PAD.test(c) ? c === 'Pad0' : ['up', 'sp'].includes(job(c))), skill = (c) => (PAD.test(c) ? c === 'Pad4' || c === 'Pad6' : ['su', 'down'].includes(job(c)) || (SHIFT.includes(c) && !job(c))), blow = (c) => (PAD.test(c) ? PADS[c] : SIX.find((j) => j === job(c)));
export function readRun() {
  let pj = false, pa = false, hit; const seen = new Set(); while (queue.length && !seen.has(queue[0][0])) { const q = queue.shift(); seen.add(q[0]); turn(q); if (q[1]) { if (jump(q[0])) pj = true; if (skill(q[0])) pa = true; hit = blow(q[0]) || hit; } }
  return { x: side(), jump: is(jump), act: is(skill), pj, pa, hit };
}
