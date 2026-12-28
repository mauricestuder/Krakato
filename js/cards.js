// The card fight: before the first round one card is drawn, and its rule counts for both, in every round of this fight. Only numbers here, so sim.js can use them without a browser.
// first: how many rounds you need, time: seconds of a round, hp: how much of the usual health
import { LIMB } from './data.js';
export const DUEL = { wins: 5, time: 30, hp: .72, show: 190 };
// grav, jump: how fast everything falls, how hard they push off. slip: the floor is ice. fast: the whole fight. blow: changes a blow. wind: metres every step on the floor, in the air it is twice as much
// head: damage to the head. pow: all damage. life: how much of the damage comes back as health. fill: how fast the super bar fills. shrink: how far the walls come in. rain: steps between two drops
export const CARDS = {
  moon: { name: 'On the moon', text: 'You jump high and come down slowly.', grav: .4, jump: .74 },
  fists: { name: 'Giant fists', text: 'Punches reach further and hurt more.', blow: (b, w) => (/^hand/.test(LIMB[w]?.[b.act] || '') && b.dmg && !b.grab ? { ...b, far: b.far + .24, y: [b.y[0] - .08, b.y[1] + .08], dmg: b.dmg * 1.3 } : b) },
  heads: { name: 'Big heads', text: 'Hits to the head hurt twice as much.', head: 2 },
  ice: { name: 'Ice rink', text: 'The floor is ice. Everybody slides.', slip: 1 },
  wind: { name: 'Storm', text: 'The wind pushes you, and it keeps turning.', wind: .015 },
  sketch: { name: 'Only a sketch', text: 'You are thin as paper. Every hit hurts a lot more.', pow: 1.7 },
  life: { name: 'Heart thief', text: 'Every hit gives you health back.', life: .6 },
  power: { name: 'Full power', text: 'The super bar fills four times as fast.', fill: 4 },
  fast: { name: 'Fast forward', text: 'The whole fight runs faster.', fast: 1.3 },
  dark: { name: 'Lights out', text: 'Only one lamp is left, and it swings.', dark: 1 },
  rain: { name: 'Ink rain', text: 'Big drops fall. Watch the shadows on the floor!', rain: 62 },
  eraser: { name: 'Eraser', text: 'The arena gets smaller and smaller.', shrink: 1.95 },
};
export const DECK = Object.keys(CARDS);
// the next card. deck: what is still in the pile, it is changed here. Every card comes once before one comes again
export function draw(deck, rnd = Math.random) {
  if (!deck.length) deck.push(...DECK); let i = Math.floor(rnd() * deck.length); if (deck.length === DECK.length && deck[i] === deck.last) i = (i + 1) % deck.length; const c = deck.splice(i, 1)[0]; deck.last = c; return c;
}
const made = {};
// the blows of a fighter with this card
export function movesWith(who, moves, card) {
  const fn = CARDS[card]?.blow; if (!fn) return moves; return (made[who + card] ||= Object.fromEntries(Object.entries(moves).map(([id, m]) => [id, { ...m, seq: m.seq.map((b) => fn(b, who)) }])));
}
