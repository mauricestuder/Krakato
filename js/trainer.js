// The combo trainer of the practice mode. It plays a combo in slow motion, then it is the turn of the player, and it looks whether every blow hits in the right order.
// Without any graphics, so test/combos.mjs can check that every combo really works, against everybody.
import { NONE, blowOf, canAct } from './sim.js';
// c: crouching, j: in the air, d: down and special, f / b: forward or back and special. After a blow that throws them up, j means: jump after them. From easy to hard
export const COMBOS = {
  quibbo: [['Quick hands', 'lp lp'], ['One, two, three', 'lp mp hp'], ['Kick and lick', 'hk sp'], ['Legs only', 'lk mk hk'], ['From below', 'cmp hk sp'], ['Leap in', 'jhp mk hk'], ['Frog concert', 'cmp hp su'], ['The long way', 'lp lp mp hk sp'], ['Pond hopper', 'jhp mk hp sp'], ['All of it', 'jhp lp mp hk sp su'], ['Up you go', 'hp fsp'], ['Fly with me', 'fsp jmp jhp'], ['Heel and toe', 'hp bsp jmp'], ['Lily hop', 'mp fsp jmp jsp'], ['Sky frog', 'hp fsp jlp jmp jhp']],
  glubbok: [['Sticky fingers', 'lp lp'], ['One, two, three', 'lp mp hp'], ['Long goodbye', 'hp sp'], ['Drop and lift', 'jhp chp'], ['Push the slime', 'mk hp sp'], ['Now you see me', 'chp dsp'], ['Wet floor', 'mk hp su'], ['Slow and steady', 'lp lp mk hp sp'], ['Falling blob', 'jhp mk hp sp'], ['All of it', 'jhp mk hp su'], ['Going up', 'hp fsp'], ['Come here', 'mp bsp'], ['Lift off', 'fsp jmp jhp'], ['Up and away', 'chp jmp jhp'], ['Cloud nine', 'hp fsp jmp jhp']],
  rukko: [['Knock knock', 'lp lp'], ['Trip hazard', 'mp chk'], ['One, two, three', 'lp mp hp'], ['Rockfall', 'jhk mp'], ['Let it roll', 'hp dsp'], ['Heavy news', 'hp su'], ['Down to earth', 'jhk cmk chk'], ['Avalanche', 'jmp lp mp hp'], ['Rolling stone', 'lp cmk hp dsp'], ['All of it', 'jhk clk cmk hp su'], ['Wrecking ball', 'hp fsp'], ['Jump start', 'bsp jmp jhp'], ['Flying rocks', 'chp jmp jhp'], ['Earthquake', 'hp bsp jmp jhp'], ['Falling star', 'hp bsp jmp jsp']],
  twizzy: [['Knock knock', 'lp lp'], ['One, two, three', 'lp mp hp'], ['Loose legs', 'lk mk hk'], ['Pull the string', 'chp dsp'], ['Trip the guest', 'cmk chk'], ['From above', 'jhp mk hk'], ['Curtain up', 'cmp hp su'], ['Puppet show', 'jhk mk hp'], ['Long arms', 'lp lp mp hk'], ['All of it', 'jhp mk hp su'], ['Swing time', 'hp bsp'], ['Round and round', 'fsp jmp jhp'], ['Tangled', 'chp jmp jhp'], ['No strings', 'mp fsp jhp'], ['High society', 'hp fsp jmp jhp']],
};
export const steps = (c) => c[1].split(' ');
const NAME = { l: 'light', m: 'medium', h: 'heavy', p: 'punch', k: 'kick' };
// what is pressed for a step, and what it is called
export const step1 = (id, face = 1) => { const b = id.endsWith('sp') ? 'sp' : id.length > 2 ? id.slice(1) : id; return { keys: [...(id[0] === 'j' ? ['up'] : id[0] === 'c' || id === 'dsp' ? ['down'] : id === 'fsp' ? [face > 0 ? 'right' : 'left'] : id === 'bsp' ? [face > 0 ? 'left' : 'right'] : []), b], air: id[0] === 'j', text: b === 'su' ? 'super' : b === 'sp' ? 'special' : `${NAME[b[0]]} ${NAME[b[1]]}` }; };
// plays a combo: gives the keys for one step. late: how many steps after the first possible moment it presses
export class Demo {
  constructor(steps, late = 0) { this.s = steps; this.late = late; this.k = 0; this.n = 0; }
  act(f) {
    const p = f.p[0], o = f.p[1], id = this.s[this.k]; if (!id) return NONE; const to = Math.sign(o.x - p.x) || 1, gap = Math.abs(o.x - p.x), y = id[0] === 'c' || id === 'dsp' ? -1 : 0, b = step1(id).keys.at(-1), press = (x = id === 'fsp' ? p.face : id === 'bsp' ? -p.face : 0) => { this.k++; this.n = 0; return { x, y, press: [b] }; }, go = (x) => ({ x, y: 0, press: [] });
    if (f.stop || f.dark) return { x: 0, y, press: [] };
    if (this.k && id[0] === 'j') {
      const was = this.s[this.k - 1]; if (was[0] === 'j') return (p.st === 'airhit' && p.touch || p.st === 'air') && p.y > 0 && p.lastId === was && this.n++ >= this.late / 2 ? press(0) : NONE;
      if (p.y <= 0 || p.st !== 'air') return { x: 0, y: p.touch && blowOf(p)?.up && this.n++ >= this.late ? 1 : 0, press: [] };
      const b = p.M[id].seq[0], n = b.s + 1, high = p.y + p.vy * n - f.grav * n * n / 2, there = o.y + o.vy * n - f.grav * .82 * n * n / 2; return there > .05 && high + b.y[1] > there + .3 && high + b.y[0] < there + 1.3 ? press(0) : NONE;
    }
    if (id[0] === 'j') { if (p.y <= 0) return p.st !== 'free' ? NONE : gap > 2.5 ? go(to) : gap < 2.3 && Math.abs(p.x) < f.wall - .1 ? go(-to) : { x: to, y: 1, press: [] }; const m = p.M[id].seq[0]; return p.vy < 0 && p.y + p.vy * m.s < 1.0 ? press(to) : NONE; }
    if (!this.k) return p.st !== 'free' ? NONE : gap > 1.3 ? go(to) : press();
    if (this.s[this.k - 1][0] === 'j') return p.y <= 0 && p.st !== 'air' && p.st !== 'airhit' && this.n++ >= this.late ? press() : { x: 0, y, press: [] };
    return p.touch && p.lastId === this.s[this.k - 1] && this.n++ >= this.late ? press() : { x: 0, y, press: [] };
  }
}
export class Trainer {
  // say(k): 'point' a blow was right, 'done' the whole combo, 'miss'. done: which ones the player has done before
  constructor(f, done = [], say = () => {}) { this.f = f; this.say = say; this.list = COMBOS[f.p[0].who]; this.have = this.list.map((_, i) => done.includes(i)); const i = this.have.indexOf(false); this.open(i < 0 ? 0 : i); }
  open(i) { this.i = i; this.name = this.list[i][0]; this.s = steps(this.list[i]); this.k = 0; this.dmg = 0; this.hint = ''; this.good = 0; this.wait = 40; this.demo = null; this.show = !this.have[i]; this.bad = 0; }
  next() { const n = this.list.length, after = Array.from({ length: n }, (_, d) => (this.i + 1 + d) % n); this.open(this.good && after.find((i) => !this.have[i]) !== undefined ? after.find((i) => !this.have[i]) : after[0]); }
  // both back to the middle: with the wall behind them some combos do not reach
  centre() { const [p, o] = this.f.p; p.x = -1.2; o.x = 1.2; for (const q of [p, o]) { q.vx = 0; q.lastX = 0; } p.face = 1; o.face = -1; this.say('place'); }
  skip() { this.good = 0; this.next(); }
  again() { if (this.good) return; this.k = 0; this.hint = ''; this.demo = null; this.show = true; this.wait = 10; }
  get rate() { return this.demo ? .5 : 1; }
  // inp: what the player presses. Gives back what the fighter does
  act(f, inp) {
    const p = f.p[0], o = f.p[1], calm = canAct(p) && canAct(o) && !f.stop && !f.dark && p.y <= 0; if (this.s.includes('su') && !this.good && p.st === 'free') p.power = Math.max(p.power, 1);
    if (this.good) { if (calm && --this.good <= 0) { this.good = 1; this.next(); this.centre(); } return NONE; }
    this.idle = calm && !this.demo && !inp.x && !inp.y && !inp.press.length ? (this.idle || 0) + 1 : 0; if (this.idle > 30 && Math.abs(o.x) > 3.3) { this.centre(); return NONE; }
    // the player does not want to watch
    if ((this.demo || this.show) && inp.press.length) { this.demo = null; this.show = false; this.k = 0; this.wait = 0; return inp; }
    if (this.show) { if (calm && --this.wait <= 0) { this.show = false; if (Math.max(Math.abs(p.x), Math.abs(o.x)) > 2.6) this.centre(); this.demo = new Demo(this.s, 2); this.k = 0; this.t = 0; } return NONE; }
    if (this.demo) { if ((++this.t > 700) || (this.demo.k >= this.s.length && calm)) { this.demo = null; this.k = 0; return NONE; } return this.demo.act(f); }
    if (this.k && !p.combo) this.miss(this.k >= 1 ? 'late' : ''); return inp;
  }
  miss(why, id) { const t = this.s[this.k]; this.hint = why === 'late' ? { k: 'late', id: t } : { k: 'wrong', want: t }; this.k = 0; this.dmg = 0; this.bad++; this.say('miss'); }
  see(e) {
    if (e.k !== 'hit' || e.i !== 0 || this.show) return; if (this.good) { if (e.combo > this.most) { this.most = e.combo; this.dmg += e.dmg; } return; }        // a super hits more than once
    const id = this.f.p[0].lastId, was = this.s[this.k - 1];
    if (this.k && id === was && !(id === this.s[this.k] && this.f.p[0].combo > this.k)) { this.dmg += e.dmg; return; }
    if (id === this.s[this.k] && (this.k > 0 || e.combo === 1)) { if (!this.k) { this.dmg = 0; if (!this.demo) this.hint = ''; } this.k++; this.dmg += e.dmg; this.most = e.combo; if (this.demo) return; if (this.k === this.s.length) { this.good = 75; this.bad = 0; this.have[this.i] = true; this.say('done'); } else this.say('point'); return; }
    if (this.demo || e.combo > 1 && !this.k) return; if (this.k) this.miss('wrong', id);
  }
}
