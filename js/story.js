// The story "The big heist": what the rooms are called, who waits there, and what they say. The way through the rooms is in run.js.
import { ROOMS } from './run.js';
import { S, others, save } from './state.js';
const GUARD = { quibbo: 'Officer Croak', glubbok: 'Officer Drip', rukko: 'Officer Pebble', twizzy: 'Officer Splinter' };
const SHIFT = { quibbo: ['Stop! No jumping in this street!', 'Nobody steals soup on my shift.'], glubbok: ['Halt! You look... slippery.', 'You are standing in my kitchen. And in me.'], rukko: ['No way through. I am the way.', 'Kitchen closed. Mouth closed.'], twizzy: ['Halt! My hand says stop. I did not move it.', 'Knock knock. Nobody gets in.'] };
const HIRED = { quibbo: ['Sorry, friend. Blingo pays in flies.', 'The belt? Over my long legs.'], glubbok: ['Glub. He gave me a golden bucket.', 'Take the belt? You will have to mop me up first.'], rukko: ['Blingo gave me a new rock. I like the rock.', 'Vault is my home now. Go away.'], twizzy: ['Blingo pulls the strings here. Mine too.', 'He promised to oil my joints. Every one.'] };
export const DON = { name: 'Don Blingo', face: 'blingo', color: '#f2bf4b' };
// who fights at the end of a room. level: 0 easy to 2 hard. hp, pow: compared with the normal fighter
const FIGHT = {
  street: (w) => ({ who: others(w)[0], look: 'guard', level: .25, hp: .75, pow: .8, text: SHIFT[others(w)[0]][0] }), kitchen: (w) => ({ who: others(w)[1], look: 'guard', level: .6, hp: .85, pow: .85, text: SHIFT[others(w)[1]][1] }),
  casino: (w) => ({ who: others(w)[2], level: .9, text: HIRED[others(w)[2]][0], title: 'Old friend' }), vault: (w) => ({ who: others(w)[1], level: 1.2, text: HIRED[others(w)[1]][1], title: 'Old friend' }),
  roof: () => ({ who: 'rukko', look: 'don', level: 1.5, hp: 1.1, pow: 1, text: 'That is MY belt! I stole it myself!', title: 'Final fight' }),
};
export const foeOf = (room, w) => { const q = FIGHT[room]?.(w); if (!q) return null; return { title: 'Guard!', ...q, ...(q.look === 'don' ? DON : q.look === 'guard' ? { name: GUARD[q.who], face: q.who + '-guard', color: '#8fb4e8' } : {}) }; };
// name: on the sign. say: what is heard at the beginning, by the hero (me) or out of the loudspeaker (don)
export const ROOM = {
  street: { name: 'Blingo Street', song: 'sneak' }, sewer: { name: 'The Sewer', song: 'sneak', say: { me: { quibbo: 'Smells like home.', glubbok: 'Is that... my cousin?', rukko: 'Wet. I hate wet.', twizzy: 'Water is bad for wood.' } } }, kitchen: { name: 'The Kitchen', song: 'sneak', say: { me: { quibbo: 'Flies on the menu! Focus. Belt first.', glubbok: 'Do not touch the soup. Do not become the soup.', rukko: 'Hot in here. Good for the back.', twizzy: 'So much fire. Wood does not like fire.' } } },
  casino: { name: 'The Casino', song: 'sneak', say: { don: 'Welcome, dear guests! Everything here is mine. Some of it I even paid for!' } }, laser: { name: 'The Laser Hall', song: 'sneak', say: { me: { quibbo: 'Red lights. Wait... and hop.', glubbok: 'One wrong step and I am steam.', rukko: 'Lights. Why always lights.', twizzy: 'Do not cut my strings. Do not cut my strings.' } } },
  vault: { name: 'The Vault', song: 'sneak', say: { don: 'Who is in my vault? GUARDS!' } }, roof: { name: 'The Roof', song: 'chase', alarm: true, say: { don: 'ALARM! They have the belt! After them!' } },
};
export const INTRO = ['Don Blingo has stolen the golden Krakato belt.', 'Without the belt there are no more fights. Ever.', 'Get into his tower. Rob it back. And then: run.'];
export const BELT = { title: 'You have the belt!', text: 'And now everybody knows it. Up to the roof, quickly!' };
export const END = {
  quibbo: 'Quibbo hung the belt over the pond. Every fly in town comes to look at it. Best trap ever built.', glubbok: 'Glubbok swallowed the belt so nobody can steal it again. You can still see it, if the light is right.', rukko: 'Rukko put the belt down in front of the old temple and sat on it. It has been very quiet since. He likes that.',
  twizzy: 'Twizzy wears the belt as a scarf. At night it dances through the empty theatre. Nobody is holding it.',
};
// how far everybody is. room: number of the room, at: the flag, fight: the course is done and the fight waits
const NEW = () => ({ room: 0, at: 0, fight: false, coins: 0, falls: 0, on: false });
export const way = (w = S.who) => (S.story[w] = { ...NEW(), ...S.story[w] }), fresh = (w = S.who) => { const won = way(w).won; S.story[w] = { ...NEW(), won, on: true }; save(); return S.story[w]; };
export const roomOf = (w = S.who) => ROOMS[Math.min(ROOMS.length - 1, way(w).room)];
// what stands under a fighter when you choose who does the job
export const where = (w) => { const q = way(w); return q.on ? `Now in: ${ROOM[roomOf(w)].name.replace('The ', '')}` : q.won ? 'Has the belt!' : 'Not started yet'; };
