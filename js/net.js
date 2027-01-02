// Playing against a friend over the internet. Both browsers calculate the same fight and send each other only the keys, a few times each, so that a lost packet does not matter.
// A key counts a few steps later than it was pressed, on both sides at the same step, so there is time for it to arrive. Whoever has no keys of the other one yet waits.
import { ARENAS, FIGHTERS } from './data.js'; import { CARDS, draw } from './cards.js';
const NAMES = ['lp', 'mp', 'hp', 'lk', 'mk', 'hk', 'sp', 'su', 'th'], ALL = 9 << NAMES.length;
// one step of keys as a small number
export const pack = (i) => (i.x + 1) + (i.y + 1) * 3 + 9 * i.press.reduce((m, b) => NAMES.includes(b) ? m | (1 << NAMES.indexOf(b)) : m, 0);
export const unpack = (n) => ({ x: n % 3 - 1, y: Math.floor(n / 3) % 3 - 1, press: NAMES.filter((_, i) => Math.floor(n / 9) & (1 << i)) });
const valid = (n) => Number.isInteger(n) && n >= 0 && n < ALL;
// a number that is different as soon as anything in the fight is different
const num = new Float64Array(1), bits = new Uint32Array(num.buffer);
export function print(f) { let h = 2166136261; const add = (x) => { num[0] = +x || 0; h = Math.imul(h ^ bits[0], 16777619); h = Math.imul(h ^ bits[1], 16777619); }; add(f.time); add(f.stop); add(f.dark); for (const p of f.p) for (const k of ['x', 'y', 'vx', 'vy', 'hp', 'power', 't', 'seg', 'stun', 'face', 'wins']) add(p[k]); for (const p of f.p) { add(p.snare ? p.snare.x + p.snare.t : 99); add(p.mark); } return h >>> 0; }

export class Lockstep {
  // me: 0 or 1, delay: how many steps a key waits, send(packet)
  constructor(me, delay, send, now = () => performance.now()) { this.me = me; this.d = delay; this.send = send; this.now = now; this.r = 0; this.got = {}; this.marks = {}; this.n = 0; this.lead = 0; this.ahead = 0; this.since = now(); this.broken = false; }
  round(r) { this.r = r; this.n = 0; this.mine = Array(this.d).fill(4); this.theirs = this.at(r); for (const k in this.got) if (k < r) delete this.got[k]; this.lead = this.ahead = 0; this.since = this.now(); }
  at(r) { return (this.got[r] ||= Array(this.d).fill(4)); }
  // the keys of both for the next step of this round, or nothing: the other one is not that far yet
  next(r, read) {
    if (r !== this.r) this.round(r); const { n, d } = this;
    if (this.mine.length <= n + d) { this.mine.push(pack(read())); this.tell(); }
    const o = this.theirs[n]; if (o === undefined) { if (this.now() - (this.told || 0) > 100) this.tell(); return null; } this.n++; this.since = this.now(); const a = unpack(this.mine[n]), b = unpack(o); return this.me ? [b, a] : [a, b];
  }
  tell() { this.told = this.now(); const s = Math.max(0, this.mine.length - 10); this.send({ k: 'i', r: this.r, n: this.n, l: Math.round(this.lead * 10) / 10, s, a: this.mine.slice(s), c: this.mark }); }
  // after a step: twice a second both compare whether they still see the same fight
  check(f) { if (this.n % 30) return; const k = this.r + ':' + this.n; this.mark = [k, print(f)]; this.same(k, this.mark[1]); }
  same(k, h) { if (this.marks[k] === undefined) this.marks[k] = h; else if (this.marks[k] !== h) this.broken = true; const q = Object.keys(this.marks); if (q.length > 40) delete this.marks[q[0]]; }
  hear(m) {
    if (!Number.isInteger(m.r) || m.r < this.r || m.r > this.r + 1 || !Number.isInteger(m.s) || m.s < 0 || !Array.isArray(m.a) || m.a.length > 20 || m.s > 36000) return;
    const t = this.at(m.r); m.a.forEach((x, i) => { if (valid(x) && t[m.s + i] === undefined) t[m.s + i] = x; }); if (Array.isArray(m.c) && typeof m.c[0] === 'string' && m.c[0].length < 12 && +m.c[0].split(':')[0] >= this.r) { if (this.seen !== m.c[0]) { this.seen = m.c[0]; this.same(m.c[0], m.c[1]); } }
    if (m.r === this.r && Number.isFinite(m.n) && Number.isFinite(m.l)) { this.lead = this.n - m.n; this.ahead += ((this.lead - m.l) / 2 - this.ahead) * .1; }
  }
  // whoever is ahead goes a little slower, until both are at the same step
  get rate() { return this.ahead > 3 ? .88 : this.ahead > .8 ? .96 : 1; }
  // how long nothing has come, in seconds
  get wait() { return (this.now() - this.since) / 1000; }
}

// ---- the connection ----
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ID = 'krakato-game-'; export const LONG = 5;
export const newCode = () => [...crypto.getRandomValues(new Uint32Array(LONG))].map((n) => ABC[n % ABC.length]).join('');
export const clean = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LONG);
let lib; const library = () => (lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(new Error('net')); }; document.head.append(s); }));
// PeerJS only introduces the two browsers to each other, then they talk directly. on: { ready, open, data, close, error(why) }. Gives { send, close }
export async function peerLink(host, code, on, opt = {}) {
  await library(); let c = null, dead = false, up = false, down = 0; const peer = host ? new Peer(ID + code, { debug: 0, ...opt }) : new Peer({ debug: 0, ...opt }), fail = (why) => { if (dead || c) return; on.error(why); };
  const take = (q) => { q.on('open', () => { if (dead) return q.close(); if (c) { q.send({ k: 'full' }); setTimeout(() => q.close(), 800); return; } c = q; on.open(); }); q.on('data', (m) => { if (q === c && !dead) on.data(m); }); q.on('close', () => { if (q === c && !dead) on.close(); }); };
  peer.on('open', () => { if (dead) return; down = 0; if (host) { if (!up) on.ready(); up = true; } else if (!c) { take(peer.connect(ID + code, { reliable: false, serialization: 'json' })); setTimeout(() => fail('net'), 20000); } });
  peer.on('connection', (q) => (host ? take(q) : q.close())); peer.on('disconnected', () => { if (!dead && !c && !peer.destroyed) setTimeout(() => { if (!dead && !c && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500); });
  // an open room survives a short break of the line to the server (it tries again for a minute), and a guest who gives up while connecting
  peer.on('error', (e) => { if (up && (e.type === 'peer-unavailable' || !peer.destroyed && performance.now() - (down ||= performance.now()) < 60000)) return; fail(e.type === 'unavailable-id' ? 'used' : e.type === 'peer-unavailable' ? 'none' : 'net'); });
  return { send: (m) => { if (c?.open) c.send(m); }, close: () => { dead = true; peer.destroy(); } };
}

// ---- a room for two ----
// The one who made the room (0) decides what is true: who fights, where, and when it starts. The other one (1) sends wishes.
export class Room {
  // on: { code, open, change, go(game), gone(why) }
  constructor(on, link = peerLink, ver = '') { this.on = on; this.link = link; this.ver = ver; this.me = 0; this.code = ''; this.here = false; this.v = 0; this.game = 0; this.who = [null, null]; this.ready = [false, false]; this.place = null; this.times = []; this.last = 0; this.heard = 0; this.step = null; this.delay = 3; this.cards = false; this.card = ''; this.deck = []; }
  async start(code) {
    this.me = code ? 1 : 0; this.code = code || newCode(); this.dead = false;
    const on = { ready: () => this.on.code(this.code), open: () => { this.heard = performance.now(); this.send({ k: 'hi', ver: this.ver }); this.beat = setInterval(() => this.pulse(), 500); }, data: (m) => this.hear(m), close: () => this.end('left'), error: (why) => { if (why === 'used' && !this.me && !this.dead) { this.con?.close(); return this.start(); } this.end(why); } };
    try { const c = await this.link(!this.me, this.code, on, this.opt); if (this.dead) c.close(); else this.con = c; } catch { this.end('net'); }
  }
  send(m) { this.con?.send(m); }
  pulse() { const t = performance.now(); if (t - this.heard > 15000) return this.end('lost'); this.send({ k: 'ping', t }); }
  // half a second in the middle of the room: how long a message needs there and back
  get ping() { const a = [...this.times].sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; }
  wish() { const a = [...this.times].sort((x, y) => x - y), most = a[Math.floor((a.length - 1) * .9)] || 60; return Math.max(3, Math.min(10, Math.ceil(most / 2 / 16.7) + 2)); }
  hear(m) {
    if (this.dead || !m || typeof m !== 'object') return; this.heard = performance.now();
    if (m.k === 'i') { if (m.g === this.game) this.step?.hear(m); return; }
    if (m.k === 'ping') { if (Number.isFinite(m.t)) this.send({ k: 'pong', t: m.t }); return; }
    if (m.k === 'pong') { const t = performance.now() - m.t; if (t >= 0 && t < 1e4) { this.times.push(t); if (this.times.length > 20) this.times.shift(); if (this.times.length % 4 === 1) this.on.change(); } return; }
    if (m.k === 'full') return this.end('full'); if (m.k === 'bye') return this.end('left');
    if (m.k === 'hi') { if (m.ver !== this.ver) return this.end('old', true); if (!this.here) { this.here = true; this.on.open(); if (!this.me) this.share(); } return; }
    if (m.k === 'wish' && !this.me && this.here) { if (!(m.v > this.v1 || !this.v1) || m.g !== this.game) return; this.v1 = m.v; const w = FIGHTERS.includes(m.who) ? m.who : null; if (w) this.who[1] = w; this.ready[1] = !!m.ready && !!w; return this.share(); }
    if (m.k === 'room' && this.me) {
      if (!(m.v > this.v) || !Array.isArray(m.who) || !Array.isArray(m.ready)) return; this.v = m.v; const w = (x) => (FIGHTERS.includes(x) ? x : null), new_ = m.game > this.game, mine = [this.who[1], this.ready[1]]; this.who = [w(m.who[0]), w(m.who[1])]; this.place = ARENAS.includes(m.place) ? m.place : null; this.ready = [!!m.ready[0], !!m.ready[1]]; this.cards = !!m.cards; this.card = typeof m.card === 'string' && Object.hasOwn(CARDS, m.card) ? m.card : '';
      // the other one has not heard the last wish yet: it still counts on this side
      if (!new_ && m.s < (this.mv || 0)) [this.who[1], this.ready[1]] = mine;
      if (new_ && this.who[0] && this.who[1] && this.place) { this.game = m.game; return this.go(Math.max(2, Math.min(10, m.d | 0))); } this.on.change();
    }
  }
  // the host: something has changed. Tells the other one, and starts when both are ready
  share() {
    const go = this.here && this.ready[0] && this.ready[1] && this.who[0] && this.who[1] && this.place; if (go) { this.game++; this.card = this.cards ? draw(this.deck) : ''; this.delay = this.wish(); if (CARDS[this.card]?.fast) this.delay = Math.min(10, Math.ceil(this.delay * CARDS[this.card].fast)); this.ready = [false, false]; }
    this.send({ k: 'room', v: ++this.v, who: this.who, place: this.place, ready: this.ready, game: this.game, d: this.delay, s: this.v1 || 0, cards: this.cards, card: this.card }); if (go) this.go(this.delay); else this.on.change();
  }
  go(d) { const g = this.game; this.ready = [false, false]; this.step = new Lockstep(this.me, d, (m) => this.send({ ...m, g })); this.on.go({ who: [...this.who], place: this.place, d, cards: !!this.card, card: this.card, seed: this.seed() }); }
  // both have the same number for everything that happens by chance: from the code of the room and the number of the game
  seed() { let h = this.game * 7919 + 1; for (const c of this.code) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0 || 1; }
  // what the player on this side wants: { who, place, ready, cards }
  want(o) {
    const i = this.me; if (o.who) { this.who[i] = o.who; this.ready[i] = false; } if (o.place && !i) this.place = o.place; if ('cards' in o && !i) this.cards = !!o.cards; if ('ready' in o) this.ready[i] = o.ready && !!this.who[i];
    if (!i) return this.share(); this.mv = (this.mv || 0) + 1; this.send({ k: 'wish', v: this.mv, g: this.game, who: this.who[1], ready: this.ready[1] }); this.on.change();
  }
  end(why, tell) { if (this.dead) return; this.stop(tell ? { k: 'hi', ver: this.ver } : null); this.on.gone(why); }
  // closes everything without a word on this side
  stop(m = { k: 'bye' }) { if (this.dead) return; this.dead = true; clearInterval(this.beat); if (m) this.send(m); const c = this.con; setTimeout(() => c?.close(), 250); }
}
