// What is remembered: volume and the last choices. Stored in the browser only.
import { DECK } from './cards.js'; import { ARENAS } from './data.js';
const KEY = 'krakato', DEF = { opt: { music: .5, sfx: .7, crowd: .35 }, who: 'quibbo', foe: 'rukko', place: 'ring', level: 1, played: 0, wins: 0, boxes: false, adapt: false, know: {}, story: {}, deck: [], combo: false, combos: {} };
let old = {}; try { old = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window */ }
export const S = { ...DEF, ...old, opt: { ...DEF.opt, ...old.opt } };
const ALL = ['quibbo', 'glubbok', 'rukko', 'twizzy']; if (!ALL.includes(S.who)) S.who = 'quibbo'; S.deck = Array.isArray(S.deck) ? S.deck.filter((c) => DECK.includes(c)) : []; if (!ALL.includes(S.foe)) S.foe = 'rukko'; if (!ARENAS.includes(S.place)) S.place = 'ring'; if (!S.combos || typeof S.combos !== 'object') S.combos = {}; if (![0, 1, 2].includes(S.level)) S.level = 1; for (const k in DEF.opt) if (!(S.opt[k] >= 0 && S.opt[k] <= 1)) S.opt[k] = DEF.opt[k];
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* */ } };
// the computer never takes the fighter of the player
export const others = (w = S.who) => ALL.filter((x) => x !== w), foe = () => (S.foe === S.who ? others()[0] : S.foe), anyone = () => others()[Math.floor(Math.random() * 3)];
