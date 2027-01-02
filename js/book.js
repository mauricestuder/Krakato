// The book fight: one health bar for every page, and the fight goes through the five pages of a sketchbook. Only rules here, what you see is in bookview.js.
// Whoever is hit loses colour. When all of it is gone, the next heavy blow, special, super or throw knocks them through the paper onto the next page,
// in the direction of the blow. The marker moves towards their own end of the book. Whoever is knocked out of the last page has lost. Nobody is ever far behind: every page can be won back.
export const BOOK = { pages: 5, time: 150, hp: .95, less: .07, least: .5, back: .8, gift: .15, fly: 24, rest: 130 };
export const PAGES = ['Pencil page', 'Crayon page', 'Sketchbook', 'Newspaper', 'Blueprint'];
// how much they can take on a page. Rukko is slow and Twizzy is thin, so they get a little more
export const life = (who) => BOOK.hp * ({ rukko: 1.05, twizzy: 1.03 }[who] || 1);
const LIFT = 2.6;
export class Book {
  constructor(f, page = 2) { this.f = f; this.page = page; this.rips = 0; this.rip = null; this.c = 0; this.base = f.p.map((p) => p.max); }
  // the last page of a fighter: one more, and it is over
  last(i) { return this.page === (i ? BOOK.pages - 1 : 0); }
  torn(i) { return this.f.p[i].hp < .5; }
  // called by hurt(), when the blow b of a has taken health from v
  worn(a, v, b, thrown) {
    if (v.hp > (this.f.opt.train ? 1 : .5)) return; const big = thrown || b.w > 2 || a.mv?.rank >= 4; if (!big || this.rip || this.f.p.some((p) => p !== v && p.hp <= 0)) { v.hp = .01; return; }
    if (this.last(v.i)) { v.hp = 0; return; } this.rip = { by: a.i, v: v.i, d: Math.sign(v.x - a.x) || a.face }; v.hp = .01;
  }
  // through the paper. move: lets a fighter fall and stand up, fence: keeps them in the arena
  tick(ev, move, fence, still) {
    const f = this.f, r = this.rip, a = f.p[r.by], v = f.p[r.v]; if (f.stop > 0) { f.stop--; return; } const c = ++this.c;
    if (c === 1) { Object.assign(v, { st: 'fly', t: 0, mv: null, vy: .045, vx: r.d * .10, face: -r.d, y: Math.max(.3, v.y) }); }
    if (c < BOOK.fly) { v.t++; v.x += v.vx; v.y = Math.max(.1, v.y + v.vy); v.vy -= f.grav * .5; still(a, v); fence(); return; }
    if (c === BOOK.fly) {
      this.page += r.v ? 1 : -1; this.rips++; const k = Math.max(BOOK.least, 1 - BOOK.less * this.rips), lost = 1 - a.hp / a.max;
      for (const p of f.p) { const s = p === v ? r.d : -r.d; p.max = this.base[p.i] * k; p.hp = p === v ? p.max : p.max * (1 - lost * (1 - BOOK.back)); Object.assign(p, { x: s * (p === v ? .1 : 1.3), face: -s, vx: 0, t: 0, mv: null, seg: 0, hitSeg: -1, taken: 0, combo: 0, juggle: 0, low: false, block: false, guard: false, pull: 0, caught: 0, walk: 0, snare: null, hung: 0, buf: [], tap: [0, 0, 0], same: 0, touch: 0, stun: 0, safe: 0 }); }
      Object.assign(v, { st: 'fly', y: LIFT, vy: 0, vx: r.d * .075, power: Math.min(1, v.power + BOOK.gift) }); Object.assign(a, { st: 'air', y: LIFT + 1.3, vy: 0 }); if (v.power >= 1) v.full = true; ev('page', { n: this.page, i: v.i, last: this.last(v.i) }); return;
    }
    if (v.st === 'free' || c > BOOK.rest) { this.rip = null; this.c = 0; f.phase = 'fight'; f.pt = 0; ev('on'); return; }
    if (a.st === 'free') still(a, v); else move(a, v); move(v, a); fence();
  }
  // the time is over: whoever has pushed the other one further wins
  ahead() { const [a, b] = this.f.p, d = this.page - 2 || a.hp / a.max - b.hp / b.max || a.stats.dmg - b.stats.dmg; return d > 0 ? 0 : d < 0 ? 1 : this.f.seed & 1; }
}
