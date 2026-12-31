// Everything around the games: joining, voting, readying up, campaigns and the shared scoreboard.
import { GAMES, SPR } from './games/index.js';
import { Picture } from './picture.js';
import { PRICE, LIMIT } from './budget.js';
import { Tape, seeded } from './tape.js';
const POINTS = [10, 7, 5, 4, 3, 2], ELVES = ['Jingle', 'Tinsel', 'Nutmeg', 'Figgy'], MAX = 12;
// Campaigns need at least three different games to be worth playing.
// Co-op games score nothing, so they are left out.
const RANKED = GAMES.filter(g => !g.coop), many = Math.min(10, RANKED.length);
export const CAMPAIGNS = RANKED.length < 3 ? [] : [{ id: 'c5', games: Math.min(5, many), per: 1 }, ...(many >= 8 ? [{ id: 'c10', games: many, per: 1 }, { id: 'c10x2', games: many, per: 2 }] : [])];
const avg = RANKED.reduce((a, g) => a + g.est + 30, 0) / RANKED.length;
export const OPTIONS = [...GAMES.map(g => ({ id: g.id, name: g.name, how: g.how, min: g.min, coop: !!g.coop, rec: g.rec || g.id, candidate: !!g.candidate })),
  ...CAMPAIGNS.map(c => ({ id: c.id, camp: true, min: 1, name: `Campaign: ${c.games} games`, how: `${c.per} match${c.per > 1 ? 'es' : ''} each, about ${Math.round(c.games * c.per * avg / 300) * 5} min` }))];

const HOLD = .35;
export class Room {
  constructor({ store = {}, ratings = {}, records = {}, save = () => {}, tv = () => {}, renew = null, rand = Math.random, record = null } = {}) { // record: gets a recording of every match. renew: gives the screen a new connection
    Object.assign(this, { store, ratings, records, save, tv, renew, rand, record, pauses: [], away: 0, renewed: -99, patience: 15 }); // store: token -> {name, points, wins, played, campaigns, games}
    this.players = new Map(); this.nextId = 1; this.phase = 'hub'; this.t = null; this.game = null; this.meta = null; this.camp = null; this.result = null; this.cache = {}; this.now = 0; this.last = null; this.pic = new Picture(SPR); this.heard = {}; this.out = []; this.sees = false; this.held = 0; this.snd = []; this.talk = 0; this.load = 0;
  }
  tell(kind, ...args) { this.tape?.note(kind, args); this.game[kind](...args); } // everything that reaches a game from outside goes through here, so that it is recorded
  on() { return [...this.players.values()].filter(p => p.send); }
  join(token, name, send) {
    let p = [...this.players.values()].find(q => q.token === token);
    if (!p) {
      if (this.players.size >= MAX) return null;
      const used = new Set([...this.players.values()].map(q => q.slot)); let slot = 0; while (used.has(slot)) slot++;
      p = { id: this.nextId++, token, slot, vote: null, ready: false, sw: null }; this.players.set(p.id, p);
    }
    p.send = send; p.gone = 0; p.cache = {}; p.name = this.unique(name, p);
    if (this.store[token]) this.store[token].name = p.name;
    if (this.game && !this.game.P.has(p.id)) { // make room by sending an elf home, first one wearing the same colour
      const bots = this.game.all().filter(a => a.bot), b = bots.find(a => a.slot === p.slot) || bots[0]; if (b) this.tell('remove', b.id);
      this.tell('add', p);
    }
    return p;
  }
  unique(name, p) { const taken = new Set([...this.players.values()].filter(q => q !== p).map(q => q.name.toLowerCase())); let n = name, i = 2; while (taken.has(n.toLowerCase())) n = `${name.slice(0, 8)} ${i++}`; return n; }
  drop(p) { p.send = null; p.gone = 0; if (this.game) this.tell('input', p.id, { mx: 0, my: 0, ax: 0, ay: 0, f: false }); }
  allowed(o) { return !!o && this.on().length >= o.min; }
  message(p, m) {
    if (m.k === 'vote' && this.phase === 'hub') { const o = OPTIONS.find(x => x.id === m.id); if (this.allowed(o) && p.vote !== o.id) { p.vote = o.id; p.ready = false; } }
    else if (m.k === 'ready') { if (this.phase !== 'hub' || p.vote) p.ready = !!m.on; }
    else if (m.k === 'rate' && this.phase === 'result' && this.meta?.candidate) { (this.ratings[this.meta.id] ||= {})[p.token] = m.v > 0 ? 1 : -1; this.save(); }
    else if (m.k === 'switch' && ['play', 'intro', 'result'].includes(this.phase)) p.sw = m.v === 'skip' || (m.v === 'end' && this.camp) ? m.v : null;
    else if (this.phase === 'play' && this.game) { if (m.k === 'in') this.tell('input', p.id, m.v); else if (m.k === 'act') this.tell('act', p.id, m); }
  }
  enter(phase, t) { this.phase = phase; this.t = t; for (const p of this.players.values()) { p.ready = false; p.sw = null; } }
  hub() { this.game = this.meta = this.camp = null; this.enter('hub', null); for (const p of this.players.values()) p.vote = null; }
  shuffle(l) { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  choose() {
    const n = {}; for (const p of this.on()) if (p.vote && p.ready && this.allowed(OPTIONS.find(o => o.id === p.vote))) n[p.vote] = (n[p.vote] || 0) + 1;
    const top = Math.max(0, ...Object.values(n)), tied = Object.keys(n).filter(k => n[k] === top); if (!tied.length) return this.hub();
    this.start(tied[Math.floor(this.rand() * tied.length)]);
  }
  start(id) {
    const c = CAMPAIGNS.find(x => x.id === id);
    if (!c) { this.camp = null; return this.intro(GAMES.find(g => g.id === id)); }
    const can = RANKED.filter(g => this.on().length >= g.min);
    this.camp = { per: c.per, list: this.shuffle(can).slice(0, c.games), i: 0, match: 1, pts: {} }; this.intro(this.camp.list[0]);
  }
  intro(meta) { this.meta = meta; this.game = null; this.enter('intro', this.camp ? 25 : 8); }
  play() {
    const people = this.on(), used = new Set([...this.players.values()].map(p => p.slot)), bots = [];
    for (let s = MAX - 1; s >= 0 && people.length + bots.length < this.meta.bots; s--) if (!used.has(s)) bots.push({ id: this.nextId++, name: ELVES[bots.length], slot: s, bot: true });
    const all = [...people, ...bots], seed = Math.floor(this.rand() * 2 ** 32); this.game = new this.meta.cls(all, seeded(seed)); this.tape = this.record && new Tape(this.meta, all, seed); this.taped = this.game; this.enter('play', null); this.cache = {};
  }
  finish() {
    if (this.meta.coop) { // no points: just the team's result against its best
      const t = this.game.team(), key = this.meta.rec || this.meta.id, best = this.records[key]; t.record = t.score > 0 && (best === undefined || t.score > best); if (t.record) this.records[key] = t.score; t.best = this.records[key] || 0;
      this.last = this.meta.id; this.result = []; this.coop = t; this.game = null; this.enter('result', 15); return this.save();
    }
    this.coop = null;
    const rows = this.game.all().map(a => ({ id: a.id, name: a.p.name, slot: a.slot, bot: a.bot, score: a.score, token: a.p.token })).sort((a, b) => b.score - a.score);
    for (const r of rows) {
      const place = rows.findIndex(q => q.score === r.score); r.place = place + 1; r.pts = r.bot ? 0 : r.score > 0 ? POINTS[place] || 1 : 1; if (r.bot) continue;
      const s = this.store[r.token] ||= { name: r.name, points: 0, wins: 0, played: 0, campaigns: 0, games: {} }, g = s.games[this.meta.id] ||= { points: 0, wins: 0, played: 0 }, w = place === 0 && r.score > 0 ? 1 : 0;
      s.name = r.name; for (const o of [s, g]) { o.points += r.pts; o.wins += w; o.played++; }
      if (this.camp) { const c = this.camp.pts[r.token] ||= { pts: 0 }; c.name = r.name; c.slot = r.slot; c.pts += r.pts; }
    }
    this.last = this.meta.id; this.result = rows; this.game = null; this.enter('result', 15); this.save();
  }
  advance(skip) { // after a match, or when people vote to move on
    const c = this.camp; if (!c) return this.hub();
    if (!skip && c.match < c.per) { c.match++; return this.intro(this.meta); }
    c.match = 1; do c.i++; while (c.i < c.list.length && this.on().length < c.list[c.i].min);
    if (c.i < c.list.length) return this.intro(c.list[c.i]);
    this.podium();
  }
  podium() {
    const s = this.standings(); this.game = null; if (!s.length) return this.hub();
    for (const [tok, r] of Object.entries(this.camp.pts)) if (r.pts === s[0].pts && this.store[tok]) this.store[tok].campaigns++;
    this.save(); this.enter('final', 45);
  }
  standings() { return this.camp ? Object.values(this.camp.pts).sort((a, b) => b.pts - a.pts) : []; }
  // The Wi-Fi in a living room drops out for a second or more now and then. The screen confirms the pictures it gets, and when
  // one stays unconfirmed for HOLD seconds the match stands still until it is back: nobody gets hit by what they cannot see,
  // and no old pictures pile up for a slow screen to work through afterwards.
  // After a long dropout the connection itself can stay broken: once, pictures came through only once a second for the last twelve
  // minutes of a match, which crawled along. Six pauses within eight seconds happens at no other time, so then the screen
  // gets a new connection, and the match waits for it. If that does not help, it tries again less and less often.
  mend() {
    this.pauses = this.pauses.filter(t => this.now - t < 8); this.pauses.push(this.now); if (!this.renew || this.pauses.length < 6 || this.now - this.renewed < this.patience) return;
    this.patience = this.now - this.renewed < 120 ? Math.min(120, this.patience * 2) : 15; this.renewed = this.now; this.pauses = []; this.away = 5; this.tape?.renew(); this.renew();
  }
  got(t) { if (!Number.isFinite(t)) return; this.sees = true; while (this.out.length && this.out[0] * 1000 <= t + 1) this.out.shift(); }
  holding(dt) {
    if (this.away > 0) { this.away -= dt; if (this.phase === 'play') return true; }
    if (this.phase === 'play' && this.sees && this.out.length && this.now - this.out[0] > HOLD) { if ((this.held += dt) < 30) return true; this.sees = false; this.out = []; } // gone for good: play on
    if (this.held) { this.tape?.held.push([Math.round(this.tape.time * 10) / 10, Math.round(this.held * 100) / 100]); this.held = 0; this.mend(); if (this.away > 0) return true; }
    return false;
  }
  step(dt) {
    this.now += dt; if (this.holding(dt)) return;
    for (const p of [...this.players.values()]) if (!p.send && (p.gone += dt) > 20) { this.players.delete(p.id); if (this.game) this.tell('remove', p.id); }
    const on = this.on(), n = on.length, ready = on.filter(p => p.ready).length, all = n > 0 && ready === n;
    if (!this.players.size) { if (this.phase !== 'hub' || this.t !== null) this.hub(); }
    else if (this.phase === 'hub') {
      if (all) this.t = Math.min(this.t ?? 3, 3); else if (ready > n / 2) this.t ??= 20; else this.t = null;
      if (this.t !== null && (this.t -= dt) <= 0) this.choose();
    } else if (n) { // everything else pauses if every phone has dropped
      const sw = v => on.filter(p => p.sw === v).length;
      if (sw('end') > n / 2) this.podium();
      else if (sw('skip') + sw('end') > n / 2) { this.game = null; this.advance(true); }
      else if (this.phase === 'play') { const d = Math.round(dt * 1e5) / 1e5; this.tape?.step(d); this.game.age += d; this.game.step(d); if (this.game.done) this.finish(); }
      else { if (all) this.t = Math.min(this.t, 1.5); if ((this.t -= dt) <= 0) ({ intro: () => this.play(), result: () => this.advance(false), final: () => this.hub() })[this.phase](); }
    }
    if (this.tape && this.game !== this.taped) { this.record(this.tape.end(this.taped)); this.tape = this.taped = null; } // over, or everyone moved on
    this.flush();
  }
  broke(e) { // a mistake in one game must not end the evening: write it down, leave that match and go on
    console.error(`${this.meta?.id || this.phase} broke, so everyone moves on:`, e); const t = this.tape, g = this.taped; this.tape = this.taped = null; try { if (t) this.record(t.end(g)); } catch {}
    if (this.game) { this.game = null; this.advance(true); } else this.hub();
  }
  board() { return Object.values(this.store).sort((a, b) => b.points - a.points).slice(0, 12).map(s => ({ name: s.name, points: s.points, wins: s.wins, campaigns: s.campaigns })); }
  rated() { return Object.fromEntries(Object.entries(this.ratings).map(([id, r]) => { const v = Object.values(r); return [id, [v.filter(x => x > 0).length, v.filter(x => x < 0).length]]; })); }
  champs() { const o = {}; for (const g of GAMES) { let b = null; for (const s of Object.values(this.store)) { const q = s.games[g.id]; if (q && q.points && (!b || q.points > b[1])) b = [s.name, q.points]; } if (b) o[g.id] = b[0]; } return o; }
  view() {
    const c = this.camp, votes = {}; for (const p of this.on()) if (p.vote) votes[p.vote] = (votes[p.vote] || 0) + 1;
    return { k: 'room', phase: this.phase, game: this.meta && { id: this.meta.id, name: this.meta.name, how: this.meta.how, candidate: !!this.meta.candidate }, last: this.last, votes, n: this.on().length,
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, slot: p.slot, on: !!p.send, ready: p.ready, vote: p.vote })), skip: this.on().filter(p => p.sw).length, need: Math.floor(this.on().length / 2) + 1,
      camp: c && { i: c.i, n: c.list.length, match: c.match, per: c.per, standings: this.standings() },
      board: this.phase === 'play' ? [] : this.board(), champs: this.phase === 'hub' ? this.champs() : {}, rated: this.phase === 'hub' ? this.rated() : {}, records: this.phase === 'hub' ? this.records : {}, coop: this.phase === 'result' ? this.coop : null, result: this.phase === 'result' ? this.result.map(({ token, ...r }) => r) : null };
  }
  put(cache, key, obj, send) { const s = JSON.stringify(obj); if (cache[key] !== s) { cache[key] = s; send(s); return true; } return false; }
  flush() {
    const v = this.view(), g = this.phase === 'play' ? this.game : null, ban = g?.banner() ?? null, left = this.t === null ? null : Math.max(0, Math.ceil(this.t));
    this.put(this.cache, 'room', v, this.tv); this.put(this.cache, 'left', { k: 'left', n: left }, this.tv);
    if (g) {
      const names = Array(MAX).fill(''); for (const a of g.all()) names[a.slot] = a.p.name;
      this.put(this.cache, 'names', { k: 'names', n: names }, this.tv);
      const panel = g.panel(); this.put(this.cache, 'panel', { k: 'panel', p: panel }, this.tv);
      if (!panel && this.cache.scene !== g.key) { this.cache.scene = g.key; this.pic.clear(this.now); this.tv(JSON.stringify({ k: 'scene', ops: g.scene(), bands: g.bands(), snow: g.snowfall() })); }
      if (!(this.cache.barAt > this.now - .4)) { const t = g.left(); if (this.put(this.cache, 'bar', { k: 'bar', time: t === null ? null : Math.max(0, Math.ceil(t)), msg: g.msg(), items: g.hud() }, this.tv)) { this.cache.barAt = this.now; this.talk += PRICE.text; } }
      if (g.ink) { this.tv(JSON.stringify({ k: 'ink', ...g.ink })); g.ink = null; }
      const e = g.e; g.e = []; this.talk *= .967; // talk: sounds and texts, fading over about a second
      if (!panel) { if (this.tv(this.pic.frame(g, this.now, e, ban)) !== false && this.sees) this.out.push(this.now); } else this.pic.t = this.now; this.load = (this.pic.cost + this.talk) / LIMIT;
      const snd = e.filter(v => v[0] === 'n' || !(this.heard[v[0]] > this.now - .12) && (this.heard[v[0]] = this.now)).map(v => v[0] === 'n' ? v[1] : v[0]); // each kind of sound at most eight times a second
      this.snd.push(...snd); if (this.snd.length && !(this.sndAt > this.now - .1)) { this.tv(JSON.stringify({ k: 'snd', s: [...new Set(this.snd)].sort() })); this.snd = []; this.sndAt = this.now; this.talk += PRICE.sound; } // starting a sound is slow on the TV, so those within a tenth of a second go together and are played as one
    }
    for (const p of this.on()) {
      const a = g?.P.get(p.id);
      this.put(p.cache, 'room', { ...v, you: { id: p.id, slot: p.slot, name: p.name, vote: p.vote, ready: p.ready, sw: p.sw, rate: (this.meta && this.ratings[this.meta.id]?.[p.token]) || 0 } }, p.send);
      this.put(p.cache, 'left', { k: 'left', n: left }, p.send);
      if (g) { this.put(p.cache, 'pad', { k: 'pad', p: a ? g.pad(p.id) : { type: 'wait', title: 'You are in the next match' } }, p.send); this.put(p.cache, 'score', { k: 'score', n: a ? a.score : 0 }, p.send); } else p.cache.pad = null;
    }
  }
  tvJoined() { this.cache = {}; this.out = []; this.sees = false; this.away = 0; const g = this.game; if (g?.strokes) g.ink = { clear: true, s: [...g.strokes] }; } // resend everything on the next tick
}
export { SPR, MAX };
