// The controller. Its buttons are keys with names of their own (Pad0 to Pad15, PadL PadR PadU PadD for the stick and the cross), so input.js can treat them like the keyboard.
// In the menus they become arrow keys, Enter and Esc. Every controller that the browser knows works, also when it is plugged in later.
// what a button does in a fight, and in the story
export const PADJOB = { PadL: 'left', PadR: 'right', PadU: 'up', PadD: 'down', Pad2: 'lp', Pad3: 'mp', Pad5: 'hp', Pad0: 'lk', Pad1: 'mk', Pad7: 'hk', Pad4: 'sp', Pad6: 'su', Pad9: 'pause' };
const NAMES = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'], sony: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3'], nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '-', '+', 'LS', 'RS'] }, WAY = { PadL: '←', PadR: '→', PadU: '↑', PadD: '↓' };
let kind = 'xbox', used = -1, last = null; const was = new Map();
// one controller can show up twice (some tools add a second, made-up one): a button counts once, as long as anyone holds it
const also = (c, i) => { for (const [j, s] of was) if (j !== i && s.has(c)) return true; return false; };
export const pad = { on: false, change: () => {}, tell: () => {} };
// what is written on it
export const padName = (c) => WAY[c] || NAMES[kind][+c.slice(3)] || '';
export const padFor = (j) => padName(Object.keys(PADJOB).find((c) => PADJOB[c] === j) || '');
// the player has touched the keyboard or the controller: all keys that are shown change with it
export const use = (on) => { if (pad.on !== on) { pad.on = on; pad.change(); } };
// everything that is held on one controller. A stick must be pushed further to begin than to stay
function held(g, old) {
  const out = new Set(), on = (c, v, a, b) => { if (v > (old.has(c) ? b : a)) out.add(c); }; g.buttons.forEach((b, i) => { if (i < 12) { const v = typeof b === 'object' ? Math.max(b.value, b.pressed ? 1 : 0) : b; on('Pad' + i, v, .4, .25); } });
  const [x = 0, y = 0] = g.axes, m = Math.hypot(x, y), k = m > (['PadL', 'PadR', 'PadU', 'PadD'].some((c) => old.has(c)) ? .28 : .4) ? 1 / m : 0, way = (i) => (g.buttons[i]?.pressed ? 1 : 0); on('PadL', Math.max(-x * k, way(14)), .42, .32); on('PadR', Math.max(x * k, way(15)), .42, .32); on('PadU', Math.max(-y * k, way(12)), .48, .38); on('PadD', Math.max(y * k, way(13)), .42, .32); return out;
}
// looks once in every picture. turn(code, on, quiet): something was pressed or let go. quiet: only remember that it is held
export function look(turn, quiet) {
  last = turn;  let all; try { all = navigator.getGamepads?.() || []; } catch { return; }
  for (const g of all) {
    if (!g?.connected) continue; const old = was.get(g.index) || new Set(), now = held(g, old); was.set(g.index, now);
    for (const c of now) if (!old.has(c) && !also(c, g.index)) { if (quiet) { turn(c, true, true); continue; } if (used !== g.index || !pad.on) { used = g.index; const n = g.id.toLowerCase(), k = /054c|sony|dual(shock|sense)|playstation/.test(n) ? 'sony' : /057e|nintendo|joy-con|pro controller/.test(n) ? 'nintendo' : 'xbox'; if (k !== kind) { kind = k; if (pad.on) pad.change(); } use(true); } turn(c, true); }
    for (const c of old) if (!now.has(c) && !also(c, g.index)) turn(c, false, quiet);
  }
}
addEventListener('gamepadconnected', () => pad.tell(true)); addEventListener('gamepaddisconnected', (e) => { const i = e.gamepad.index, lost = [...was.get(i) || []]; was.delete(i); for (const c of lost) if (!also(c, i)) last?.(c, false); const mine = pad.on && e.gamepad.index === used; if (mine) { used = -1; use(false); } pad.tell(false, mine); });
// it shakes a little. k: 0 to 1
export const shake = (k, ms = 120) => { if (!pad.on || used < 0) return; try { navigator.getGamepads()[used]?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * .6 })?.catch?.(() => {}); } catch { /* this one cannot */ } };
