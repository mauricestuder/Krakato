// Which key does what. The player can change all of it (menus.js, keys()), it is kept in S.keys. Esc always stops the fight and the arrow keys always walk, unless they got another job.
// Keys are kept by their place (event.code), so the hands lie the same on every keyboard. S.names remembers what is written on them.
import { key } from './art.js'; import { S, save } from './state.js';
export const JOBS = { left: ['KeyA', 'Walk left'], right: ['KeyD', 'Walk right'], up: ['KeyW', 'Jump'], down: ['KeyS', 'Crouch'], lp: ['KeyU', 'Light punch'], mp: ['KeyI', 'Medium punch'], hp: ['KeyO', 'Heavy punch'], sp: ['Space', 'Special'], lk: ['KeyJ', 'Light kick'], mk: ['KeyK', 'Medium kick'], hk: ['KeyL', 'Heavy kick'], su: ['KeyE', 'Super move'], pause: ['Backspace', 'Pause'] };
const ALL = Object.keys(JOBS), ARROW = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }, usual = () => Object.fromEntries(ALL.map((j) => [j, JOBS[j][0]]));
// keys that the browser, the menu or the computer needs itself
const ok = (c) => typeof c === 'string' && /^(Key[A-Z]|Digit\d|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal)|Arrow(Left|Right|Up|Down)|Space|Backspace|Shift(Left|Right)|Comma|Period|Slash|Semicolon|Quote|Bracket(Left|Right)|Backslash|Minus|Equal|Backquote|IntlBackslash|Insert|Delete|Home|End|Page(Up|Down))$/.test(c);
{ const k = S.keys, l = ALL.map((j) => k?.[j]); S.keys = l.every((c) => c === '' || ok(c)) && l.every((c, i) => !c || l.indexOf(c) === i) ? Object.fromEntries(ALL.map((j, i) => [j, l[i]])) : usual(); if (!S.names || typeof S.names !== 'object') S.names = {}; }
let of; const turn = () => { of = { ...ARROW }; for (const j of ALL) if (S.keys[j]) of[S.keys[j]] = j; }; turn();
// what this key does: a name out of JOBS, or nothing
export const job = (code) => of[code];
let map = null; navigator.keyboard?.getLayoutMap?.().then((m) => { map = m; relabel(); }).catch(() => {});
const FIX = { Space: 'Space', Backspace: 'Back&shy;space', ShiftLeft: 'Shift', ShiftRight: 'Shift R', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'Pg up', PageDown: 'Pg dn', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: '\'', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', IntlBackslash: '<' };
const safe = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), one = (t) => (typeof t === 'string' && [...t].length === 1 && t.trim() ? safe(t.toUpperCase().length === 1 ? t.toUpperCase() : t) : '');
const name = (c) => (!c ? '–' : FIX[c]?.length > 1 && c !== 'IntlBackslash' ? FIX[c] : /^Numpad\d/.test(c) ? 'Num ' + c.slice(6) : one(map?.get(c)) || one(S.names[c]) || safe(FIX[c] || c.replace(/^(Key|Digit)/, '')));
// a drawn key for a job, red if it has none. When the keys change, relabel() writes the new names on all that can be seen
export const cap = (j) => key(name(S.keys[j])).replace('<kbd', `<kbd data-k="${j}"${S.keys[j] ? '' : ' class="none"'}`), caps = (...a) => a.map(cap).join('');
export const relabel = () => { for (const e of document.querySelectorAll('[data-k]')) { e.innerHTML = name(S.keys[e.dataset.k]); e.classList.toggle('none', !S.keys[e.dataset.k]); } };
// gives a job another key. If that key has a job already, that one loses it and has no key ('') until the player chooses one. Returns false if the key cannot be used, otherwise the other job or ''
export function give(j, code, e) {
  if (!ok(code)) return false; const other = ALL.find((q) => q !== j && S.keys[q] === code) || ''; if (other) S.keys[other] = ''; S.keys[j] = code; if (e && !e.shiftKey && one(e.key)) S.names[code] = e.key; turn(); save(); relabel(); return other;
}
export const reset = () => { S.keys = usual(); turn(); save(); relabel(); };
