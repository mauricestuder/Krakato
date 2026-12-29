// The weapon fight: before every round both take a weapon, and it changes the punches with the right hand. Only numbers here, so sim.js can use them without a browser. How they look is in armory.js.
import { LIMB } from './data.js';
export const MATCH = { wins: 3, offer: 3 };
// len: how far it goes beyond the fist, in metres. dmg: how much harder, slow: how much longer until it hits, rest: how much longer afterwards, stun: more steps to recover for whoever is hit, push: how much further they slide
// word: what is written in the air when it hits. more: only for this button { mp, hp }. fill: how much faster the super bar fills. life: how much of the damage comes back as health. pull: drags them close. poke: goes straight ahead, everything else is swung
export const ARMS = {
  pencil: { name: 'Giant pencil', text: 'Pokes from very far away.', word: 'Poke!', facts: ['Very long', 'A bit slow'], len: .98, dmg: .84, slow: 1.12, rest: 1.12, poke: 1 },
  pan: { name: 'Frying pan', text: 'Short and heavy. Leaves them dizzy.', word: 'Bong!', facts: ['Hits hard', 'Short'], len: .50, dmg: 1.2, slow: 1.08, rest: 1, stun: 5, push: .85 },
  fish: { name: 'Fresh fish', text: 'Slap, slap, slap! The fastest one.', word: 'Slap!', facts: ['Very quick', 'Weak'], len: .60, dmg: .83, slow: .78, rest: .82 },
  umbrella: { name: 'Umbrella', text: 'Floats down slowly. Blocking pushes them away.', word: 'Whack!', facts: ['Best shield', 'Floats'], len: .76, dmg: .98, slow: 1, rest: 1, poke: 1, shield: 1, fall: .055 },
  spring: { name: 'Spring glove', text: 'The heavy punch flies across the ring.', word: 'Boing!', facts: ['Knocks far away', 'Short jab'], len: .52, dmg: 1.14, slow: 1.02, rest: 1, push: 1.6, poke: 1, more: { hp: 1.25, jhp: .5, mp: .25 } },
  chicken: { name: 'Rubber chicken', text: 'Fills your super bar three times as fast.', word: 'Squeak!', facts: ['More supers', 'Weak'], len: .62, dmg: .84, slow: .95, rest: .95, fill: 3 },
  plunger: { name: 'Plunger', text: 'The heavy punch sticks and pulls them close.', word: 'Plop!', facts: ['Pulls', 'Goes on'], len: .72, dmg: .95, slow: 1, rest: .95, poke: 1, pull: { hp: 1.05 } },
  bread: { name: 'Baguette', text: 'Every hit is a bite. It gives you health.', word: 'Crunch!', facts: ['Heals you', 'Breaks nothing'], len: .70, dmg: .84, slow: 1.04, rest: 1.04, life: .34 },
};
export const RACK = Object.keys(ARMS);
// which punches use it, and which way it points when it hits, in degrees: 0 forward, 90 up
export const AIM = { mp: 0, hp: -12, cmp: 0, chp: 72, jmp: -35, jhp: -50 };
const made = {}, sin = (a) => Math.round(Math.sin(a * Math.PI / 180) * 1e4) / 1e4, cos = (a) => sin(a + 90);
// the blows of a fighter with this weapon
export function armed(who, moves, arm) {
  const A = ARMS[arm]; if (!A) return moves; return (made[who + arm] ||= Object.fromEntries(Object.entries(moves).map(([id, m]) => {
    if (!(id in AIM)) return [id, m]; let b = m.seq[0]; if (LIMB[who][b.act] !== 'handR') { const q = moves.jmp.seq[0]; b = { ...b, act: q.act, far: q.far, y: q.y }; }        // always with the right hand
    const l = A.len - .06 + (A.more?.[id] || 0), c = l * cos(AIM[id]), s = l * sin(AIM[id]), st = Math.max(4, Math.round(b.s * A.slow)), r = Math.round(b.r * A.rest), pull = A.pull?.[id];
    const n = { ...b, s: st, r, dmg: b.dmg * A.dmg, far: b.far + c, y: [id[0] === 'j' ? b.y[0] + Math.min(0, s) : Math.max(0, b.y[0] + Math.min(0, s)), b.y[1] + Math.max(0, s)], push: b.push * (A.push || 1), stun: b.stun + r - b.r + (A.stun || 0), stunB: b.stunB + r - b.r, arm, id, fill: A.fill, life: A.life, ...(pull && { pull, push: 0, stun: b.stun + 6 }) };
    return [id, { ...m, seq: [n], len: n.s + n.a + n.r }];
  })));
}
// three different ones to choose from. not: what they had in the round before
export function offer(not = [], rnd = Math.random) { const a = RACK.filter((k) => !not.includes(k)), out = []; while (out.length < MATCH.offer && a.length) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return out; }
