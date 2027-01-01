// The comic fight: one fight is a page with four panels. Everything that happened in the panels before happens again at the same time, and its hits count.
// Only rules here, no pictures: see comicview.js. The book writes down both fighters at every step of the clock, and reads it again in the next panels.
import { MOVES } from './data.js';
import { blowBox, blowOf, bodyBox, guards, hurt, newRound, touch } from './sim.js';
// hp: how much more health, time: seconds of a panel, pow: how hard the past hits, rest: steps between two hits of the past, gone: how long a past one is rubbed out after it was hit, calm: steps at the start of a panel without hits of the past
export const COMIC = { panels: 4, time: 12, hp: 2.15, pow: 1.1, rest: 18, gone: 80, calm: 40, most: 6 };
export class Comic {
  constructor(f) { this.f = f; this.book = [[]]; this.n = 0; this.ghosts = []; this.safe = [0, 0]; this.nr = [0, 0]; this.was = [null, null]; }
  get panel() { return this.book.length; }
  // what the past does at this step, and m steps later
  at(k, i, m = 0) { return this.book[k][this.n + m]?.[i]; }
  tick(f) {
    const page = this.book[this.panel - 1];
    page.push(f.p.map((p, i) => { const w = this.was[i]; if (p.mv && (!w || w.mv !== p.mv || w.seg !== p.seg || p.t < w.t)) this.nr[i]++; this.was[i] = { mv: p.mv, seg: p.seg, t: p.t }; const { buf, tap, hold, stats, ...s } = p; return { ...s, nr: this.nr[i], blocks: stats.blocks, hits: stats.hits }; }));
    for (const g of this.ghosts) {
      const s = this.at(g.k, g.i); g.on = !!s; if (!s) continue; if (g.gone > 0) g.gone--; Object.assign(g.p, s, { snare: null, arm: '' }); g.p.stats = { blocks: s.blocks, hits: s.hits };
      if (!g.on || g.gone > 0) continue; const o = f.p[1 - g.i], me = f.p[g.i], b = blowOf(g.p), box = blowBox(g.p, o);
      // the living enemy can rub out a picture of the past with a blow
      const hit = blowBox(o, g.p); if (hit?.on && !hit.grab && touch(hit, bodyBox(g.p)) && this.n > COMIC.calm) { g.gone = COMIC.gone; f.ev.push({ k: 'rubbed', i: g.i, g, x: g.p.x, y: g.p.y + 1 }); continue; }
      if (!b || !box?.on || box.grab || g.done === s.nr || this.n < COMIC.calm || this.n < this.safe[o.i] || (g.p.st !== 'attack' && g.p.st !== 'airhit')) continue; const body = bodyBox(o);
      if (body.safe || o.taken >= COMIC.most || o.firm > 0 || o.st === 'thrown' || !touch(box, body) || (body.flat && !b.low && box.y0 > .1)) continue; g.done = s.nr; this.safe[o.i] = this.n + COMIC.rest; const e0 = f.ev.length, stop = f.stop;
      const a = { ...g.p, stats: me.stats, pow: me.pow * COMIC.pow, combo: me.combo, power: me.power, full: me.full, same: 0, base: -1, touch: 1 }, B = { ...b, pull: 0 };
      // arms up helps against the past too, from every side
      if (guards(o, b)) { o.st = 'blocked'; o.t = 0; o.stun = Math.min(12, Math.max(4, b.stunB)); o.heavy = b.w; o.guard = true; o.vx = a.face * b.push * .6; o.stats.blocks++; f.stop = Math.max(stop, 3); f.ev.push({ k: 'block', i: o.i, w: b.w, x: o.x - a.face * .42, y: Math.min(o.y + 1.3, a.y + (b.y[0] + b.y[1]) / 2), past: 1, dir: a.face }); }
      else { hurt(f, a, o, B); Object.assign(me, { combo: a.combo, power: a.power, full: a.full }); f.stop = o.hp <= 0 ? f.stop : Math.max(stop, Math.min(f.stop, 5)); }
      for (let i = e0; i < f.ev.length; i++) Object.assign(f.ev[i], { past: 1, dir: a.face, panel: g.k + 1 });
    }
    this.n++;
  }
  // the panel is full: the fight goes on in the next one, with the health that is left
  turn(f) {
    if (this.panel >= COMIC.panels) return false; const keep = f.p.map((p) => ({ hp: p.hp, power: p.power, dirty: p.dirty, full: p.full })); f.ev.push({ k: 'panel', n: this.panel + 1 }); newRound(f); f.p.forEach((p, i) => Object.assign(p, keep[i]));
    const k = this.panel - 1; for (const i of [0, 1]) this.ghosts.push({ k, i, on: false, gone: 0, done: 0, p: { ...f.p[i], M: MOVES[f.p[i].who] } }); for (const g of this.ghosts) { g.gone = 0; g.done = 0; g.on = false; } this.book.push([]); this.n = 0; this.safe = [0, 0]; this.was = [null, null]; return true;
  }
  // the computer knows the page as well: it puts the arms up when a blow of the past is coming. wits: how often
  wary(f, i, out, wits, rnd = Math.random) {
    const me = f.p[i]; if (f.phase !== 'fight' || me.y > 0 || !['free', 'blocked', 'dash'].includes(me.st)) return out;
    for (const g of this.ghosts) { if (g.i === i || g.gone > 9) continue; for (let m = 0; m < 9; m += 2) { const s = this.at(g.k, g.i, m), b = s && blowOf(s); if (!b || g.done === s.nr || (s.st !== 'attack' && s.st !== 'airhit')) continue; const box = blowBox(s, me); if (!box?.on || box.grab || !touch({ ...box, x0: box.x0 - .15, x1: box.x1 + .15 }, bodyBox(me))) continue; if (g.seen !== s.nr) { g.seen = s.nr; g.know = rnd() < wits; } if (g.know) return { x: -me.face, y: b.low ? -1 : 0, press: [] }; } }
    return out;
  }
}
