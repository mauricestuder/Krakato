// The computer's brain. It sees the fight a little late, like a person, decides every few steps, and remembers what you do often.
import { blowOf, reach, top, NONE } from './sim.js';
// see: reaction in steps, wits: how often it does the right thing, rest: pause between decisions, combo: how well it chains, spam: wits against somebody who does the same thing over and over, super: how often it thinks of the super move, care: how much it takes to heart what has hit it in this fight
// the special moves that throw them up, those that end a combo, and from where the others make sense in the middle of a fight
const LIFTS = { quibbo: ['fsp', 'bsp'], glubbok: ['fsp'], rukko: ['bsp'], twizzy: ['fsp'] }, ENDS = { quibbo: ['sp'], glubbok: ['sp', 'bsp'], rukko: ['dsp', 'fsp'], twizzy: ['bsp'] }, MORE = { quibbo: { bsp: 1.5 }, glubbok: { bsp: 2.5 }, rukko: { fsp: 2.7, bsp: 1.9 }, twizzy: { bsp: 1.9 } };
export const BRAIN = [{ see: 32, wits: .18, rest: 38, combo: .08, special: .2, spam: .18, super: .25, care: .06 }, { see: 22, wits: .42, rest: 21, combo: .33, special: .5, spam: .9, super: .5, care: .65 }, { see: 16, wits: .70, rest: 11, combo: .7, special: .8, spam: .93, super: .85, care: 1 }];
// 0 to 2, and everything in between
const between = (v) => { const i = Math.min(1, Math.floor(v)), a = BRAIN[i], b = BRAIN[i + 1], t = v - i, o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; o.see = Math.round(o.see); return o; };
// habits: how much somebody likes to come near, jump, throw, wait
const LIKE = { quibbo: { near: 1.4, jump: 1.1, th: .8, wait: .5, sp: .7, quick: .70 }, glubbok: { near: .95, jump: .5, th: 1.0, wait: .9, sp: .7, quick: 1.2, sharp: 1.0 }, rukko: { near: 1.0, jump: .35, th: 1.1, wait: .8, sp: .7, quick: 1.68, dash: .3, sharp: 1.11, care: 1.2 }, twizzy: { near: 1.05, jump: .8, th: .5, wait: .9, sp: .5, quick: .86, lift: .3 } };       // sharp, care: he is slow, so he has to see more and be more careful
// from how far away the super move makes sense, and from where they hit
const FAR = { quibbo: 2.5, glubbok: 3.6, rukko: 2.3, twizzy: 5 }, NEAR = { quibbo: 1.68, glubbok: 1.95, rukko: 1.85, twizzy: 1.8 };
export class Brain {
  constructor(i, level = 1, rnd = Math.random, o = {}) { this.i = i; this.b = { ...between(level), ...o }; this.rnd = rnd; this.seen = []; this.plan = null; this.wait = 0; this.mem = { low: 1, over: .6, high: 2, throw: .8, jump: .8 }; this.last = -1; this.tapped = 0; this.rep = 0; this.repId = ''; this.know = o.know || null; this.sore = { low: 0, air: 0 }; this.next = { low: 1, high: 1 }; this.sure = { low: 0, air: 0, same: 0 }; this.rank = 0; this.lead = -99; this.sit = 0; this.second = 0; this.nr = 0; }
  pick(w) { let s = 0; for (const k in w) s += Math.max(0, w[k]); let r = this.rnd() * s; for (const k in w) { r -= Math.max(0, w[k]); if (r <= 0) return k; } return Object.keys(w)[0]; }
  // what hurts makes careful: low blows, blows from the air, and any other blow that comes all the time. It fades again. next: what they do after the first blow
  feel(f) {
    const o = this.sore, you = f.p[1 - this.i]; for (const e of f.ev) {
      if (e.k === 'move' && e.i === you.i) {
        const m = you.M[e.id], b = m.seq[0]; for (const k in o) o[k] *= .95;
        this.more = f.t - this.lead < 45 && m.rank > this.rank; this.rank = m.rank; if (f.t - this.lead < 45) { for (const k in this.next) this.next[k] *= .8; this.next[b.low ? 'low' : 'high']++; } this.lead = m.rank < 3 && !m.air ? f.t : -99;
      }
      if ((e.k === 'hit' && e.i === you.i && e.act !== 'throw') || (e.k === 'block' && e.i === this.i)) {
        const b = blowOf(you), id = you.mv?.id || e.act, k = you.y > 0 && id !== 'dsp' ? 'air' : b?.low ? 'low' : this.more ? '' : id; if (k) o[k] = (o[k] || 0) + (e.k === 'hit' ? 1 : .4);
      }
    }
    // a second blow after a lighter one does not count here, the first one is the problem. And only what comes nearly always counts: against a good mix there is nothing to expect
    let all = 0, one = 0; for (const k in o) { all += o[k]; if (k !== 'low' && k !== 'air') one = Math.max(one, o[k]); } const much = (n) => (all ? n * Math.min(1, Math.max(0, n / all - .3) * 5) : 0); this.sure = { low: much(o.low), air: much(o.air), same: much(one) };
  }
  // how careful it is about that now, 0 to 1. Once or twice can happen to everybody
  fear(k) { return Math.min(1, this.b.care * (this.care || 1)) * Math.min(1, Math.max(0, this.sure[k] - 1) / 3); }
  // what was to be seen a moment ago
  look(f) {
    const you = f.p[1 - this.i], b = blowOf(you), w = this.was;
    // every blow has its number. The clock would not do: it goes on while both hang after a hit
    if (you.mv && (!w || w.mv !== you.mv || w.seg !== you.seg || you.t < w.t)) this.nr++; this.was = { mv: you.mv, seg: you.seg, t: you.t };
    this.seen.push({ st: you.st, id: you.mv?.id, seg: you.seg, t: you.t, low: b?.low, over: b?.over, grab: b?.grab, flat: b?.flat, air: you.y > .3, block: you.block, sq: you.low, n: you.mv ? this.nr : 0, b: b && !b.none ? b : null, rank: you.mv?.rank });
    if (this.seen.length > this.b.see + 1) this.seen.shift(); return this.seen[0];
  }
  think(f) {
    if (!this.ready) { this.ready = 1; this.b.wits *= LIKE[f.p[this.i].who].sharp || 1; this.care = LIKE[f.p[this.i].who].care; } if (this.know) this.b.wits = this.w0 ? this.w0 + (1 - this.w0) * .30 * this.know.old() : (this.w0 = this.b.wits); const me = f.p[this.i], you = f.p[1 - this.i], B = this.b, rnd = this.rnd, L = LIKE[me.who], b = blowOf(you), out = { x: 0, y: 0, press: [] }, fwd = me.face, d = Math.abs(me.x - you.x), s = this.look(f); this.duck = s.sq; this.arm = (me.A?.len || 0) * .5;
    const big = me.power >= 1 && d < FAR[me.who] && you.y <= 0;
    if (s.n && s.n !== this.last && (s.b || s.flat)) {
      this.last = s.n; const m = this.mem; for (const k in m) m[k] *= .93; m[s.grab ? 'throw' : s.air ? 'jump' : s.low ? 'low' : s.over ? 'over' : 'high'] += 1; this.rep = s.id === this.repId ? this.rep + 1 : 0; const K = this.know, likes = K ? K.likes(s.grab ? 'th' : s.id === 'sp' || s.id === 'dsp' ? s.id : s.air ? 'jump' : s.low ? 'low' : s.b?.w > 2 ? 'hard' : 'high') : 0, wits0 = this.rep >= 1 ? B.spam : B.wits + (s.rank === 5 ? .2 : 0), wits = wits0 + (1 - wits0) * .75 * likes;
      // what he has learned to expect surprises him less
      this.good = rnd() < wits; this.repId = s.id; this.repN = f.t; this.repB = s.b; this.repLow = s.low; this.repAir = s.air;
      this.idea = this.pick({ block: 1.4, hit: 1.2, jump: s.low && !s.air ? 1 : 0, none: 2.2 * (1 - wits) });
    }
    const again = this.rep >= 1 && f.t - this.repN < (this.repId === 'th' ? 170 : 75), wits = again ? B.spam : B.wits;       // the same thing over and over
    // chains: go on when the blow has landed
    if (me.st === 'attack' && me.touch && blowOf(me)?.up && !blowOf(me).hop && me.mv.rank > 2 && me.mv.rank < 5 && you.st === 'fly') { if (this.chase !== me.mv || this.chaseT > me.t) { this.chase = me.mv; this.go = rnd() < B.combo * .85 + .05; } this.chaseT = me.t; if (this.go) { out.y = 1; this.airhit = 0; this.follow = 1; return out; } }
    if (me.st === 'attack' && me.touch && !this.chained) {
      this.chained = true; if (rnd() < B.combo) {
        // up into the air with them, or a hard end
        if (you.st === 'hit' && (me.mv.rank === 3 || me.mv.rank === 2 && rnd() < .3) && rnd() < B.special * .75 * (L.lift ?? 1)) { const id = this.pick(Object.fromEntries([...LIFTS[me.who].map((k) => [k, 1.3]), ...ENDS[me.who].map((k) => [k, .7])])), q = me.M[id].seq[0]; if (d < reach(q, you) + (q.go || 0) + (q.ride || 0) * .6) return this.press(me, id, out); }
        const c = me.mv.rank, P = me.who === 'twizzy', hit = you.st === 'hit' || you.st === 'fly', end = me.who === 'rukko' || me.who === 'twizzy' ? 'dsp' : 'sp', id = c === 1 ? this.pick({ lp: me.chain < 1 ? .8 : 0, mp: 1, mk: 1, cmk: 1, hp: hit ? .5 : 0 }) : c === 2 ? (hit || rnd() < .25 ? this.pick({ hp: 1, hk: this.duck ? 0 : 1, chk: 1, chp: d < 1.4 ? .8 : 0, [end]: P ? 0 : B.special }) : null) : c === 3 && hit && (P ? me.mv.id === 'chp' : you.st !== 'fly') && rnd() < B.special ? end : null;
        if (big && hit && you.st !== 'fly' && c > 1 && c < 5 && rnd() < B.super) return this.press(me, 'su', out);
        if (id && (id === end || d < reach(me.M[id].seq[0], you) + me.M[id].seq[0].go + .1)) { this.press(me, id, out); return out; }
      }
    }
    if (me.st !== 'attack' || !me.touch) this.chained = false;
    if (['hit', 'fly', 'lie', 'thrown', 'ko', 'throw', 'attack', 'airhit'].includes(me.st)) { this.plan = null; this.wait = 0; this.freed = me.st === 'hit' || me.st === 'thrown' || me.st === 'lie'; return out; }
    // something is coming: block, jump over it, duck under it or hit it out of the air
    const done = b && !b.none && you.t > b.s + b.a + 1, danger = !done && (s.b || s.flat) && (you.mv || you.st === 'airhit') && !['hit', 'fly', 'ko'].includes(you.st) && d < (s.flat ? 2.6 : reach(s.b, me) + (s.b.go || 0) + .35 + (s.air ? .6 : 0)), left = b && !b.none ? b.s - you.t : 9;
    // a shadow under the feet: away from there, with a jump if there is time
    if (b?.hung && me.st === 'free' && this.good && s.id === 'su' && you.t < b.s + b.a) { const side = Math.abs(me.x) > f.wall - 1.2 ? -Math.sign(me.x) : -fwd; if (you.t < b.s - b.hung - 6) return out; out.x = side; if (you.t < b.s - 10 && !this.hopped) { this.hopped = 1; out.y = 1; } return out; } this.hopped = 0;
    if (me.st === 'blocked' || (danger && this.good && (me.st === 'free' || me.st === 'land'))) {
      if (s.grab && danger) { out.press.push(rnd() < .5 ? 'th' : 'lp'); return out; }
      if (s.flat && me.st === 'free') { if (d < reach(me.M.cmk.seq[0], me) - .1 && rnd() < .4) return this.press(me, this.pick({ clk: 1, cmk: 1.4, chk: .4 }), out); out.y = d < 1.7 ? 1 : 0; if (out.y) { this.airhit = 1; return out; } out.x = -fwd; return out; }
      if (s.id === 'su' && you.who === 'glubbok' && me.st === 'free' && left < 9 && left > -4 && rnd() < .12) { out.y = 1; out.x = d > 1.6 ? fwd : 0; this.airhit = 1; return out; }
      if (s.id === 'sp' && s.b && me.st === 'free' && left > 4 && d > 1.5 && !(this.sit > 0)) { if (you.who !== 'quibbo') { if (you.who === 'rukko' && d > 2.2 && left > 6) return out; if (rnd() < (me.who === 'rukko' ? .1 : .5)) { out.y = 1; out.x = fwd; this.airhit = 1; return out; } } else if (me.d.crouch < s.b.y[0]) { out.y = -1; return out; } }
      const up = me.st === 'free' && this.above(me, you, out, f); if (up) return up;
      out.x = -Math.sign(you.x - me.x) || -fwd; out.y = s.over || s.air ? 0 : s.low ? -1 : s.b && s.b.y[0] > me.d.crouch ? -1 : 0;
      // what it has seen is over already and the next one has begun: then the feeling decides
      if (s.n !== this.nr && !s.air && me.st === 'free' && this.fear('low') > .3) out.y = this.sit > 0 && this.second > 0 ? 0 : -1;
      if (me.st === 'free' && this.sit > 0 && this.second > 0 && !s.low) out.y = 0;
      // the second blow comes too quickly to see it: a guess, from what they did after the low one until now
      if (me.st === 'blocked') { if (me.t === 0) { this.second = you.mv?.rank < 3 && rnd() < 1.4 * Math.max(this.fear('low'), this.fear('same')) ? (rnd() * (this.next.low + this.next.high) < this.next.high ? 1 : -1) : 0; if (this.second) this.sit = this.second > 0 ? 20 : 12; } if (this.second && me.t > 4) out.y = Math.min(0, this.second); } return out;
    }
    if (me.st !== 'free') return out;
    const up = this.above(me, you, out, f); if (up) return up;
    // the loop has caught them: hit while they are being dragged. Somebody hits high: fall down under it
    if (me.who === 'twizzy') { if (you.st === 'hit' && you.pull) { this.wait = 0; if (you.stun - you.t < 22 && rnd() < wits) { const id = this.fits(me, you, d, 22, 'hard'); if (id) return this.press(me, big && rnd() < B.super ? 'su' : id, out); } return out; } if (danger && you.t < 3 && s.b?.y[0] > .5 && d < 1.7 && rnd() < wits * .25) return this.press(me, 'dsp', out); }
    if (this.freed) { this.freed = false; if (again && d < 1.7 && rnd() < wits) { this.wait = 0; const id = this.fits(me, you, d, 9, 'hard'); if (id) return this.press(me, id, out); } }
    // they do the same thing over and over: block it, jump over it, or hit first
    if (again && d < 2.6 && !['hit', 'fly', 'lie', 'rise'].includes(you.st) && this.idea !== 'none') {
      if (this.repId === 'dsp' && you.st === 'free' && d < 1.9) { out.x = -fwd; return out; }
      const r = this.repB, high = r && !this.repAir && r.y[0] > me.d.crouch;
      if (this.idea === 'hit' && ((you.st === 'attack' && b && you.t > b.s + b.a) || rnd() < .10)) { const id = this.fits(me, you, d, 26, 'hard'); if (id) return this.press(me, id, out); }
      if (this.idea === 'jump' && you.st === 'free' && d > 1.2) { out.y = 1; out.x = fwd; this.airhit = 1; this.idea = 'hit'; return out; }
      if (high) {
        out.y = -1; const w = {}; if (rnd() < .2 * wits) for (const id of ['cmk', 'chp', 'chk']) { const q = me.M[id].seq[0]; if (d < reach(q, you) + q.go * .8 && (id !== 'chp' || d < 1.4) && (r.y[0] > (me.d.bent || 0) || (b && you.t > b.s + b.a && b.s + b.a + b.r - you.t + b.s > q.s + 1))) w[id] = id === 'chk' ? .7 : 1; }
        return Object.keys(w).length ? this.press(me, this.pick(w), out) : out;        // the golem gets up a little when he hits from down there, so he waits until the blow is past
      }
      if (this.repAir && you.st === 'air' && rnd() < .08 * wits) return this.press(me, me.who === 'quibbo' && rnd() < .6 ? 'dsp' : 'chp', out);
      if (this.idea === 'block' && d < 2.0 && rnd() < .92) { out.x = -fwd; out.y = this.repLow || (!this.repAir && this.fear('low') > .3) ? -1 : 0; return out; }
    }
    // it knows what is coming from there: crouch behind the arms for a moment, just out of a feeling and not because it has seen something
    if (this.sit > 0) { this.sit--; if (d > 1.05 || rnd() > .1 * wits) { if (you.st !== 'attack' || !b || you.t <= b.s + b.a) { out.x = -fwd; out.y = this.second > 0 ? 0 : -1; return out; } } this.sit = 0; }
    // somebody who jumps in all the time: stand and take the arms up
    if (s.air && you.y > .2 && d < 2.6 && rnd() < .5 + .5 * this.fear('air') && this.fear('air') > .1) { out.x = -fwd; return out; }
    // throws all the time, and he is too slow to see them coming: keep them away with long arms
    if (again && this.repId === 'th' && me.who === 'rukko' && d < 2.2 && you.st !== 'lie' && you.st !== 'rise' && (me.st === 'free') && rnd() < wits) { const id = this.pick({ lp: 1, clp: 1, mp: d > 1.5 ? 2 : 0, cmk: 1 }); if (d < reach(me.M[id].seq[0], you) + .1) return this.press(me, id, out); }
    // they missed or their attack was blocked: hit back
    if (you.st === 'attack' && b && !b.none && you.t > b.s + b.a && you.seg === you.mv.seq.length - 1) { const free = b.s + b.a + b.r - you.t; if (you.y > .15) { if (d < 2 && this.good) out.x = d > 1.35 ? fwd : 0; return out; } if (big && free > 20 && rnd() < wits * B.super * .3) return this.press(me, 'su', out); if (free > 8 && rnd() < wits * (this.know ? .42 : .30)) { const id = this.fits(me, you, d, free, 'hard'); if (id) { this.plan = null; return this.press(me, id, out); } } }
    if (you.st === 'lie' || you.st === 'rise') { if (d < 1.3) out.x = -fwd; else if (d > 2) out.x = fwd; return out; }
    if (this.wait > 0) { this.wait--; if (this.plan === 'grab') { if (d < reach(me.M.th.seq[0], you) + .05) { this.plan = null; this.wait = 0; out.press.push('th'); } else out.x = fwd; return out; } if (this.wary && d < 2.4 && (!this.plan || ['stay', 'back', 'guard'].includes(this.plan) || (this.plan === 'go' && d < 1.4 + this.arm))) { out.x = -fwd; out.y = Math.min(0, this.wary); } else if (this.plan) this.move(out, fwd, d); return out; }
    if (big && me.who !== 'twizzy' && !['lie', 'rise', 'fly'].includes(you.st) && rnd() < B.super * .10) return this.press(me, 'su', out);
    const low = this.fear('low'), same = this.fear('same'), fear = Math.max(low, same); if (fear && d < 2.5 && rnd() < Math.min(.85, fear * 1.1)) { this.plan = null; this.second = same > low ? 1 : -1; this.sit = 16 + Math.round(rnd() * 24); out.x = -fwd; out.y = same > low ? 0 : -1; return out; }
    this.wary = rnd() < fear ? (same > low ? 1 : -1) : 0; this.wait = Math.round(B.rest * L.quick * (.4 + rnd() * 1.2) * (1 - .6 * fear)); const mine = NEAR[me.who] + (me.A?.len || 0) * .6, m = this.mem, sum = m.low + m.over + m.high + m.throw + m.jump;
    if (d > mine + .75) this.plan = this.pick({ go: 2.2 * L.near, dash: (L.dash ?? 1) * L.near * (.3 + .7 * B.wits), stay: .45 * L.wait, jump: .3 * L.jump, special: d < reach(me.M.sp.seq[0], you) + (me.who === 'twizzy' ? .9 : 0) && !me.snare ? B.special * .6 * L.sp : 0, slide: me.who !== 'quibbo' && d < (me.who === 'twizzy' ? 2.1 : 3.2) ? (me.who === 'twizzy' ? .08 : .22) * B.special : 0 });
    else if (d > mine) this.plan = this.pick({ go: 1.3 * L.near, stay: .5 * L.wait, back: .35 * L.wait, hit: 1.5, jump: .4 * L.jump, special: me.snare ? 0 : .45 * B.special * L.sp, dash: .4 * (L.dash ?? 1) * L.near, slide: me.who !== 'quibbo' ? (me.who === 'twizzy' ? .1 : .25) * B.special : 0 });
    else this.plan = this.pick({ hit: 2.7, low: .9 + (s.block && !s.sq ? 1.3 * B.wits : 0), over: s.sq ? 1.5 * B.wits : .25, throw: L.th * (s.block ? 1.7 * B.wits + .4 : .4) * (d < 1.4 ? 1.3 : .2), back: .5 * L.wait, guard: .6 * (m.high + m.low) / sum + .15, stay: .4 * L.wait });
    if (this.know) this.adapt(f, me, you, d, m);
    if (this.plan === 'hit') { const id = this.fits(me, you, d, 99); if (id) return this.press(me, id, out); this.plan = 'go'; }
    if (this.plan === 'low') { this.plan = null; const id = this.pick({ clk: 1, cmk: 1.2, chk: .7 }), q = me.M[id].seq[0]; if (d < reach(q, you) + .05) return this.press(me, id, out); this.plan = 'go'; }
    if (this.plan === 'over') { this.plan = null; if (rnd() < .5 && d < reach(me.M.hp.seq[0], you) + .2) return this.press(me, 'hp', out); out.y = 1; out.x = fwd; this.airhit = 1; return out; }
    if (this.plan === 'throw') { this.plan = null; if (d < reach(me.M.th.seq[0], you) + .08) { out.press.push('th'); return out; } this.plan = 'go'; }
    if (this.plan === 'special' || this.plan === 'slide') { const M = Object.entries(MORE[me.who]).filter(([id, far]) => d < far && d > far * .45); if (M.length && rnd() < .4) { this.plan = null; return this.press(me, M[Math.floor(rnd() * M.length)][0], out); } }
    if (this.plan === 'special') { this.plan = null; return this.press(me, 'sp', out); } if (this.plan === 'slide') { this.plan = null; return this.press(me, 'dsp', out); }
    if (this.plan === 'jump') { this.plan = null; out.y = 1; out.x = fwd; this.airhit = 1; return out; }
    this.move(out, fwd, d); return out;
  }
  // the adaptive enemy changes its plan because of what it has learned: what will they do from here, and what beats that?
  adapt(f, me, you, d, mem) {
    const K = this.know, rnd = this.rnd, [k, sure] = K.guess(), use = sure * (.35 + .5 * this.b.wits), far = d > NEAR[me.who] + .3;
    // they block nearly everything: throw them, hit them low, come from above. They hardly block: more and harder blows
    const bl = K.blocks(); if (!far && bl > .6 && rnd() < (bl - .45) * (.5 + this.b.wits)) { this.plan = this.pick({ grab: 2 * K.worth('th'), low: 1, over: you.low ? 1.4 : .5 }); if (this.plan === 'grab') this.wait = 40; return; }
    if (rnd() > use) return;
    if (k === 'jump') { this.plan = far ? 'stay' : 'back'; this.wait = Math.min(this.wait, 10); }                 // let them come, and hit them out of the air
    else if (k === 'low' || k === 'hard') { if (!far) { this.plan = 'guard'; mem.low = k === 'low' ? mem.high + 2 : 0; this.wait = 14; } }
    else if (k === 'th') { if (d < 1.7) this.plan = rnd() < .5 ? 'back' : 'hit'; }
    else if (k === 'sp' && far) this.plan = this.pick({ dash: this.b.wits, jump: you.who === 'quibbo' ? .2 : 1, go: .6 });
    else if (k === 'dsp') this.plan = you.who === 'quibbo' ? 'guard' : this.pick({ low: d < 2 ? 1 : 0, jump: .6, guard: .8 });
  }
  // on the moon a jump takes long and goes far: wait on the way down until a blow meets them
  float(f, me, you) {
    const w = {}, out = { x: 0, y: 0, press: [] }; if (me.vy < 0) for (const id of ['jmp', 'jhp', 'jmk', 'jhk']) { const b = me.M[id].seq[0], n = b.s + 2, y = me.y + me.vy * n - f.grav * n * n / 2, d = Math.abs(me.x + me.vx * n - you.x); if (y > 0 && y + b.y[0] < top(you) - .15 && d < reach(b, you)) w[id] = 1; }
    if (Object.keys(w).length) { this.airhit = 0; out.press.push(this.pick(w).slice(1)); } return out;
  }
  // both are in the air: light, medium, heavy and then down with them
  after(f, me, you) {
    const out = { x: 0, y: 0, press: [] }, rnd = this.rnd; if (you.st !== 'fly') { this.follow = 0; return out; }
    if (me.st === 'airhit') { if (me.touch && this.linked !== me.mv) { this.linked = me.mv; const id = me.mv.id; if (rnd() < .25 + this.b.combo * .8) { const next = id === 'jlp' || id === 'jlk' ? ['mp', 'mk'] : id === 'jmp' || id === 'jmk' ? (rnd() < .6 ? ['hp', 'hk'] : ['sp']) : id === 'jhp' || id === 'jhk' ? ['sp'] : []; if (next.length) out.press.push(next[Math.floor(rnd() * next.length)]); } } return out; }
    const w = {}; for (const id of ['jlp', 'jmp', 'jmk', 'jhp']) { const b = me.M[id].seq[0], n = b.s + 1, high = me.y + me.vy * n - f.grav * n * n / 2, there = you.y + you.vy * n - f.grav * .82 * n * n / 2; if (there > .05 && high + b.y[1] > there + .3 && high + b.y[0] < there + 1.3 && Math.abs(me.x - you.x) < reach(b, you) + .3) w[id] = id === 'jhp' ? .5 : 1; }
    if (Object.keys(w).length && rnd() < .15 + this.b.combo * .6) { this.linked = null; out.press.push(this.pick(w).slice(1)); } return out;
  }
  // somebody comes flying: where will they be when my blow is there?
  above(me, you, out, f) {
    if (!(you.st === 'air' || you.st === 'airhit') || you.y < .3 || this.rnd() > .30 * this.b.wits * (1 + 1.6 * (this.know?.likes('jump') || 0) + 1.5 * this.fear('air'))) return null; const w = {};
    for (const id of ['chp', 'hk', ...(me.who === 'quibbo' ? ['dsp'] : []), ...(me.who !== 'rukko' && this.rnd() < this.b.special * .6 ? ['fsp'] : [])]) { const b = me.M[id].seq[0], n = b.s + 2, y = you.y + you.vy * n - f.grav * n * n / 2, d = Math.abs(you.x + you.vx * n - me.x); if (y > .12 && d < reach(b, you) + (b.go || 0) * .5 && b.y[1] > y + .25 && b.y[0] < y + you.d.tall) w[id] = id === 'dsp' ? 1.5 : 1; }
    return Object.keys(w).length ? this.press(me, this.pick(w), out) : null;
  }
  move(out, fwd, d) { const p = this.plan; if (p === 'go') out.x = d > 1.25 + this.arm ? fwd : 0; else if (p === 'back' || p === 'guard') { out.x = -fwd; if (p === 'guard' && this.mem.low > this.mem.high) out.y = -1; } else if (p === 'dash') { this.tapped = (this.tapped + 1) % 4; out.x = this.tapped % 2 ? fwd : 0; if (d < 1.9) this.plan = null; } }
  // a blow that reaches this far, at the right height, and is quick enough
  fits(me, you, d, time, hard) {
    const w = {}, tall = top({ ...you, low: this.duck }); for (const id of ['lp', 'mp', 'hp', 'lk', 'mk', 'hk', ...(this.duck || this.rnd() < .3 ? ['clp', 'cmp', 'clk', 'cmk', 'chk'] : []), ...(hard ? ['sp'] : [])]) { const b = me.M[id].seq[0]; if (id === 'sp' && (this.rnd() > this.b.special * .6 || (me.who === 'quibbo' && d < 1.5) || me.who === 'rukko' || me.who === 'twizzy')) continue; if (b.y[0] > tall - .04 || b.s > time - 1 || d > reach(b, you) + b.go * .8 + .02) continue; w[id] = hard ? b.dmg : { lp: 1.3, lk: 1.2, mp: 1.3, mk: 1.3, hp: .8, hk: .9, clp: .5, cmp: .7, clk: .6, cmk: .9, chk: .5 }[id]; }
    if (this.know) for (const id in w) w[id] *= this.know.worth(id); return Object.keys(w).length ? this.pick(w) : null;
  }
  press(me, id, out) { out.x = 0; if (id[0] === 'c') { out.y = -1; out.press.push(id.slice(1)); } else if (id === 'dsp') { out.y = -1; out.press.push('sp'); } else if (id === 'fsp' || id === 'bsp') { out.y = 0; out.x = id === 'fsp' ? me.face : -me.face; out.press.push('sp'); } else { out.y = 0; out.press.push(id); } return out; }
  // a loop lies on the floor in front of them: jump over it, or wait until it is gone. Whoever does not look walks into it
  mind(f, me, you, out) {
    const s = you.snare; if (!s || me.st !== 'free') return out; const to = s.x - me.x, d = Math.abs(to); if (this.loop !== s) { this.loop = s; this.saw = this.rnd() < .25 + this.b.wits * .85; } if (!this.saw || s.t < Math.min(14, this.b.see * .6) || d > .85) return out;
    const into = out.x && Math.sign(out.x) === Math.sign(to); if (d < .42) { if (s.t > 8 || into) { out.y = 1; out.x = Math.abs(you.x - me.x) > 1.4 ? me.face : -me.face; out.press = []; this.airhit = out.x === me.face ? 1 : 0; } return out; }
    if (!into || out.y > 0) return out; if (this.rnd() < .08) { out.y = 1; this.airhit = 1; } else out.x = 0; return out;
  }
  act(f) {
    this.know?.see(f); this.feel(f); const me = f.p[this.i], you = f.p[1 - this.i]; if (f.phase !== 'fight' || f.stop > 0) return { ...NONE, press: [] }; if (f.dark > 0) { this.look(f); return { ...NONE, press: [] }; }
    if (this.follow) { if (me.st === 'free' || me.st === 'hit' || me.st === 'fly' || me.st === 'land') this.follow = 0; else if (me.y > 0 && (me.st === 'air' || me.st === 'airhit')) return this.after(f, me, you); }
    if (me.st === 'air' && this.airhit && f.grav < .01) return this.float(f, me, you);
    if (me.st === 'air' && this.airhit) { const d = Math.abs(me.x - you.x); if (me.vy < .03 && d < 2.3) { this.airhit = 0; const id = this.pick({ mp: 1, hp: 1, mk: 1.2, hk: 1.4, lk: .4, sp: me.y > .6 && (me.who === 'quibbo' ? d > .9 : d < 1) ? .5 * this.b.special : 0 }); return { x: 0, y: 0, press: [id] }; } return { ...NONE, press: [] }; }
    if (f.C.dark && !this.dim) { this.dim = 1; this.b.see += 6; }
    const wet = f.drops?.find((d) => d.t > 22 && Math.abs(d.x - me.x) < .8); if (wet && ['free', 'dash'].includes(me.st) && this.rnd() < .12 + this.b.wits * .8) { const s = Math.sign(me.x - wet.x) || -me.face, to = Math.abs(me.x + s * .8) > f.wall ? -s : s; return { x: to, y: 0, press: [] }; }
    const out = this.mind(f, me, you, this.think(f)); if (f.grav < .01 && out.y > 0 && Math.abs(me.x - you.x) < 2.2) out.x = 0; return out;        // on the moon he would fly over them
  }
}
// stands still and only blocks if asked to, for practice
export class Dummy { constructor(i, how = 'stand') { this.i = i; this.how = how; } act(f) { const me = f.p[this.i], hot = ['attack', 'airhit'].includes(f.p[1 - this.i].st); /* back is block: only when a blow comes, or he would walk away */ return { x: hot && (this.how === 'block' || this.how === 'low') ? -me.face : 0, y: this.how === 'crouch' || this.how === 'low' ? -1 : this.how === 'jump' && f.t % 50 === 0 ? 1 : 0, press: [] }; } }
