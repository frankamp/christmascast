// Save the Tree: co-op tower defence. Enemies follow a fixed road. The builder steers a cursor on the TV and may build
// anywhere beside it; everyone else fights and picks up the coins. The builder changes every wave.
import { Base, W, H, clamp, blank, register, BRISK } from './base.js';
const S = register('elf', 'ring', 'glow', 'snowball', 'cookie', 'cane', 'pudding', 'orb', 'ghost', 'snowman', 'cracker', 'grump', 'coin', 'step', 'tileok', 'tilebad', 'pips', 'bigtree', 'gman', 'mouse', 'nutw', 'baker', 'thief', 'tsnow', 'tice', 'tcannon', 'tlights', 'tspin', 'tcane', 'tbell', 'tshop', 'tree');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), GOAL = { x: 1180, y: 340 };
export const TUNE = { hp: .8, count: 1, coins: 1, boss: 1, bonus: .75 };
export const TOWERS = [
  { n: 'Snowman', s: 'tsnow', d: 'Quick snowballs', cost: 20, R: 175, cd: .75, dmg: 1.2 },
  { n: 'Icicle', s: 'tice', d: 'Slows everything nearby', cost: 30, R: 125, cd: 1.2, dmg: .5 },
  { n: 'Pudding cannon', s: 'tcannon', d: 'Big splash, ground only', cost: 45, R: 230, cd: 2.1, dmg: 2.6 },
  { n: 'Bauble spinner', s: 'tspin', d: 'Baubles whirl round it', cost: 40, R: 92, cd: 0, dmg: 1 },
  { n: 'Fairy lights', s: 'tlights', d: 'Lightning that jumps', cost: 55, R: 180, cd: 1.5, dmg: 1.5 },
  { n: 'Candy sniper', s: 'tcane', d: 'Long range, goes through armour', cost: 60, R: 360, cd: 1.9, dmg: 5 },
  { n: 'Jingle bell', s: 'tbell', d: 'Nearby towers fire faster', cost: 45, R: 140, cd: 0, dmg: 0 },
  { n: 'Gift shop', s: 'tshop', d: 'Earns coins every wave', cost: 40, R: 0, cd: 0, dmg: 0 },
];
const MAXLV = 4, up = t => Math.round(TOWERS[t.k].cost * .7 * t.lv);
const FOE = {
  gman: { s: 'gman', hp: 3, sp: 62, z: 54, c: 2 }, mouse: { s: 'mouse', hp: 1.3, sp: 122, z: 42, c: 1 }, thief: { s: 'thief', hp: 6, sp: 98, z: 54, c: 9 }, ghost: { s: 'ghost', hp: 2.6, sp: 70, z: 48, c: 2, fly: true },
  nutw: { s: 'nutw', hp: 9, sp: 44, z: 74, c: 5, arm: .8, hurt: 2 }, snowman: { s: 'snowman', hp: 6, sp: 50, z: 64, c: 2 }, mini: { s: 'snowman', hp: 2, sp: 84, z: 40, c: 1 }, cracker: { s: 'cracker', hp: 4, sp: 76, z: 50, c: 3 }, baker: { s: 'baker', hp: 8, sp: 54, z: 60, c: 5 },
};
const WAVES = [['Gingerbread march', 'gman'], ['Mouse rush', 'mouse mouse gman'], ['Coin thieves', 'gman gman thief'], ['The Giant Gingerbread', 'gman mouse', 'gman'], ['Ghosts fly over towers', 'ghost ghost gman'], ['Nutcracker guard', 'nutw gman'], ['Crackers knock out towers', 'cracker gman mouse'], ['The Ghost King', 'ghost mouse', 'ghost'],
  ['Snowmen split in two', 'snowman snowman nutw'], ['Bakers heal the rest', 'baker gman nutw mouse'], ['Everybody at once', 'mouse ghost nutw snowman cracker thief baker'], ['THE GRUMP', 'gman nutw ghost cracker baker', 'grump'],
  // the bonus level, for teams that save the tree
  ['Stampede on the ice', 'mouse mouse thief gman'], ['Two giants', 'nutw snowman cracker', 'gman gman'], ['Haunted bakery', 'ghost ghost baker thief nutw', 'ghost'], ['THE GRUMP IS BACK, WITH FRIENDS', 'nutw ghost cracker baker thief snowman', 'gman ghost grump']];
const MAIN = 12, EXTRA = WAVES.length - MAIN;
// Each map has three roads that share their last stretch. The second opens in wave 4, the third in wave 7.
const OPENS = [1, 4, 7];
const MAPS = [
  { roads: [[[-30, 160], [320, 160], [320, 480], [600, 480], [600, 200], [880, 200], [880, 340], [1180, 340]], [[140, 690], [140, 320], [320, 320], [320, 480], [600, 480], [600, 200], [880, 200], [880, 340], [1180, 340]], [[760, -30], [760, 200], [880, 200], [880, 340], [1180, 340]]], pines: [[460, 80], [40, 600], [1040, 120], [740, 600]] },
  { roads: [[[-30, 520], [240, 520], [240, 160], [520, 160], [520, 520], [800, 520], [800, 240], [1000, 240], [1000, 340], [1180, 340]], [[380, -30], [380, 160], [520, 160], [520, 520], [800, 520], [800, 240], [1000, 240], [1000, 340], [1180, 340]], [[660, 690], [660, 520], [800, 520], [800, 240], [1000, 240], [1000, 340], [1180, 340]]], pines: [[80, 100], [660, 80], [960, 600], [80, 380]] },
  { roads: [[[-30, 340], [200, 340], [200, 120], [640, 120], [640, 340], [400, 340], [400, 560], [880, 560], [880, 340], [1180, 340]], [[-30, 560], [400, 560], [880, 560], [880, 340], [1180, 340]], [[880, -30], [880, 340], [1180, 340]]], pines: [[80, 120], [760, 80], [1040, 560], [1060, 120]] },
];
// The bonus track: three roads from three sides, nearly all open at once, and ice that makes everyone quicker.
export const BONUS = { opens: [13, 13, 14], ice: 1.15, ground: ['#2d3560', '#343d6c', '#5a669e', '#3b4678', '#48548a'], road: ['#1b2145', '#93b9d4', '#c1e0f1'],
  roads: [[[-30, 100], [520, 100], [520, 280], [160, 280], [160, 480], [680, 480], [680, 340], [1180, 340]], [[-30, 600], [880, 600], [880, 340], [1180, 340]], [[760, -30], [760, 180], [1000, 180], [1000, 340], [1180, 340]]], pines: [[60, 200], [400, 380], [900, 60], [1060, 560]] };
// a road as points every 10 pixels, so distance walked is just an index
const pave = pts => { const l = []; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = (Math.abs(c - a) + Math.abs(d - b)) / 10; for (let k = 0; k < n; k++) l.push({ x: a + (c - a) * k / n, y: b + (d - b) * k / n, a: Math.atan2(d - b, c - a) }); } const e = pts[pts.length - 1]; l.push({ x: e[0], y: e[1], a: 0 }); return l; };
for (const m of [...MAPS, BONUS]) m.paths = m.roads.map(pave);
const SPIN = 3;

export class SaveTheTree extends Base {
  setup() { this.wave = 0; this.clock = 0; this.coins = 70; this.tree = 20; this.foes = []; this.shots = []; this.tow = []; this.items = []; this.dead = []; this.build = null; this.turn = -1; this.map = MAPS[Math.floor(this.rand() * MAPS.length)]; this.kills = 0; this.shake = 0; this.note = ''; this.noteT = 0; this.show = 0; }
  get opens() { return this.map.opens || OPENS; } get extra() { return this.wave > MAIN; }
  init() { return { x: this.r(940, 1080), y: this.r(230, 450), vx: 0, vy: 0, cd: 0, face: 1, stun: 0, safe: 0, pow: 0, walk: 0, cx: 640, cy: 240, k: 0 }; }
  begin() { this.next(); }
  humans() { return this.all().filter(a => !a.bot); }
  say(s, t = 3) { this.note = s; this.noteT = t; }
  ev(...e) { if (this.e.length < 9) this.e.push(e); }
  along(j, s) { const l = this.map.paths[j], i = clamp(s / 10, 0, l.length - 1), a = l[Math.floor(i)], b = l[Math.min(l.length - 1, Math.floor(i) + 1)], f = i - Math.floor(i); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, a: a.a }; }
  left_(f) { return f.fly ? dist(f, GOAL) : this.map.paths[f.road].length * 10 - f.way; } // how far it still has to go
  rally() { for (const t of this.tow) t.buff = 1 + this.tow.reduce((s, b) => s + (b !== t && TOWERS[b.k].s === 'tbell' && dist(b, t) < this.reach(b) ? .15 + .1 * b.lv : 0), 0); }
  reach(t) { return TOWERS[t.k].R + (TOWERS[t.k].R ? (t.lv - 1) * 14 : 0); }
  // --- building ---
  building(a) { return a.id === this.build && (this.gap > 0 || this.humans().length > 1); }
  spot(a) { return { x: clamp(Math.round(a.cx / 40) * 40, 80, W - 80), y: clamp(Math.round(a.cy / 40) * 40, 80, 600) }; }
  under(p) { return this.tow.find(t => Math.abs(t.x - p.x) < 60 && Math.abs(t.y - p.y) < 60); }
  why(p) { // the reason this spot cannot be used, or '' when it is fine
    if (this.tow.some(t => Math.abs(t.x - p.x) < 80 && Math.abs(t.y - p.y) < 80) || this.map.pines.some(([x, y]) => Math.abs(x - p.x) < 80 && Math.abs(y - p.y) < 80)) return 'Something is in the way';
    if (dist(p, GOAL) < 125) return 'Too close to the tree';
    for (const l of this.map.paths) for (let i = 0; i < l.length; i += 2) if (Math.abs(l[i].x - p.x) < 66 && Math.abs(l[i].y - p.y) < 66) return 'That is on the road';
    return '';
  }
  // A flick on the phone: on to the next place in that direction that means something, a free spot or a tower to upgrade.
  // Free spots count from 80 pixels away, the width of a tower, so that one flick is one tower along.
  hop(a, dx, dy) {
    const p = this.spot(a), here = this.under(p); let best = null, bc = 1e9;
    for (const least of [80, 40]) {
      const look = (q, min) => { const x = q.x - p.x, y = q.y - p.y, on = x * dx + y * dy, off = Math.abs(x * dy - y * dx); if (on >= min && off <= on && on + off * 2 < bc) { bc = on + off * 2; best = q; } };
      for (const t of this.tow) if (t !== here) look(t, 40); for (let x = 80; x <= W - 80; x += 40) for (let y = 80; y <= 600; y += 40) if (!this.why({ x, y })) look({ x, y }, least);
      if (best) { a.cx = best.x; a.cy = best.y; this.ev('f', best.x, best.y, a.slot); return; }
    }
  }
  place(a) {
    const p = this.spot(a), t = this.under(p);
    if (t) { if (t.lv >= MAXLV || this.coins < up(t)) return false; this.coins -= up(t); t.spent += up(t); t.lv++; t.age = 0; this.ev('G', t.x, t.y, a.slot); this.rally(); return true; }
    const T = TOWERS[a.k]; if (this.coins < T.cost || this.tow.length >= 45 || this.why(p)) return false; this.coins -= T.cost; this.tow.push({ id: this.nid++, k: a.k, lv: 1, x: p.x, y: p.y, cd: .4, kick: 0, age: 0, stun: 0, face: -1, spent: T.cost, buff: 1 }); this.ev('g', p.x, p.y, a.slot); this.rally(); return true;
  }
  act(id, m) { const a = this.P.get(id); if (!a || !this.building(a)) return; if (m.t === 1 || m.t === -1) a.k = (a.k + m.t + TOWERS.length) % TOWERS.length; else if (m.hop) { const [x, y] = Array.isArray(m.hop) ? m.hop : []; if (Math.abs(x) + Math.abs(y) === 1 && !(x % 1)) this.hop(a, x, y); } else if (m.b) this.place(a); else if (m.go && this.gap > 1.5) this.gap = 1.5;
    else if (m.sell) { const t = this.under(this.spot(a)); if (t) { this.coins += Math.round(t.spent * .7); this.tow.splice(this.tow.indexOf(t), 1); this.ev('x', t.x, t.y, 0); this.rally(); } } }
  auto(dt) { // with nobody holding a phone, a computer builds, which is also how the difficulty is tuned
    if ((this.aT = (this.aT ?? 1) - dt) > 0) return; this.aT = .7; const a = this.all()[0]; if (!a) return; const ok = this.tow.filter(t => t.lv < MAXLV && this.coins >= up(t));
    if (ok.length && this.tow.length > 4 && this.rand() < .55) { const t = ok[Math.floor(this.rand() * ok.length)]; a.cx = t.x; a.cy = t.y; this.place(a); return; }
    const k = [0, 0, 1, 2, 2, 3, 4, 4, 5, 6][Math.floor(this.rand() * 10)]; if (this.coins < TOWERS[k].cost) return; a.k = k; let b = null, bs = 0; for (let i = 0; i < 14; i++) { const p = { x: 80 + Math.floor(this.rand() * 28) * 40, y: 80 + Math.floor(this.rand() * 14) * 40 }; let s = 0; this.map.paths.forEach((l, j) => { if (this.wave + 1 >= this.opens[j]) for (let q = 0; q < l.length; q += 3) if (dist(p, l[q]) < (TOWERS[k].R || 100)) s++; }); if (s > bs && !this.why(p)) { bs = s; b = p; } } // likes covering a lot of road
    if (b) { a.cx = b.x; a.cy = b.y; this.place(a); }
  }
  // --- waves ---
  next() {
    this.wave++; if (this.opens.includes(this.wave)) this.key = String(this.wave); this.gap = this.wave === 1 ? 52 : this.wave === MAIN + 1 ? 100 : 34; this.jot(`wave ${this.wave} next, tree ${this.tree}, coins ${this.coins}, towers ${this.tow.length}`); const w = this.wave - 1, n = Math.max(1, this.P.size), h = this.humans(), [, mix, boss] = WAVES[w], kinds = mix.split(' '); this.turn++; this.build = h.length ? h[this.turn % h.length].id : null; const b = this.P.get(this.build); if (b) { b.cx = clamp(b.cx, 80, W - 80); this.say(`${b.p.name} is the builder!` + (this.wave > 1 && this.wave !== MAIN + 1 && this.opens.includes(this.wave) ? ' A new road has opened!' : ''), 5); }
    const count = Math.round((8 + w * 2.4) * (.55 + .36 * n) * TUNE.count * (boss ? .7 : 1)); this.queue = Array.from({ length: Math.min(90, count) }, (_, i) => kinds[i < 3 ? i % kinds.length : Math.floor(this.rand() * kinds.length)]); if (boss) boss.split(' ').forEach((b, i, l) => this.queue.splice(Math.floor(this.queue.length * (i + 1) / (l.length + 1)), 0, 'boss:' + b)); this.every = (17 + w) / this.queue.length; this.sp = 0;
  }
  bonus() { // a fresh track: every tower is sold for what it cost, so the builder starts again with a full purse
    for (const t of this.tow) this.coins += t.spent; this.tow = []; this.shots = []; this.items = []; this.dead = []; this.tree = 20; this.map = BONUS; this.show = 5; for (const f of [523, 659, 784, 1047]) this.e.push(['n', f, 0, 0]); this.next();
  }
  banner() { return this.show > 0 ? { id: 'bonus', big: 'BOOOONUS LEVEL!', sub: 'Tree saved! New icy track, and all your coins back', t: Math.ceil(this.show), who: [] } : null; }
  spawn(kind, at) {
    const boss = kind.startsWith('boss:'), k = boss ? kind.slice(5) : kind, F = FOE[k] || { s: 'grump', hp: 1, sp: 40, z: 150, c: 40 }, w = this.wave - 1, n = Math.max(1, this.P.size), j = at ? at.road : Math.floor(this.rand() * this.opens.filter(q => this.wave >= q).length), s = at ? Math.max(0, at.way + this.r(-35, 25)) : 0, g = this.along(j, s), m = (1 + w * .3 + w * w * .035) * TUNE.hp * (this.extra ? TUNE.bonus : 1);
    const hp = boss ? (28 + w * 22) * (.5 + .5 * n) * TUNE.boss * (this.extra ? TUNE.bonus : 1) : F.hp * m; this.foes.push({ id: this.nid++, k, s: F.s, boss, road: j, way: s, lane: boss ? 0 : this.r(-17, 17), x: at && F.fly ? at.x + this.r(-60, 60) : g.x, y: at && F.fly ? at.y + this.r(-60, 60) : g.y, vx: 0, vy: 0, hp, top: hp, sp: (boss ? 36 : F.sp * this.r(.92, 1.08) * (1 + w * .012)) * (this.map.ice || 1), z: boss ? 150 : F.z, arm: (F.arm || 0) * (1 + w * .08), c: boss ? 40 : F.c, fly: !!F.fly, hurt: boss ? 6 : F.hurt || 1, slow: 0, walk: this.r(0, 4), cd: 3, orb: 0, flash: 0, fuse: 0 });
  }
  wound(f, d, pierce) {
    if (f.hp <= 0) return; f.hp -= pierce || !f.arm ? d : Math.max(d * .25, d - f.arm); f.flash = .1; if (f.hp > 0) return;
    this.kills++; this.ev(f.boss ? 'x' : 'k', f.x, f.y, 0); this.dead.push({ id: f.id, s: S[f.s], x: f.x, y: f.y, z: f.z, t: 0, dir: this.rand() < .5 ? -1 : 1 }); if (this.dead.length > 14) this.dead.shift();
    if (f.k === 'snowman' && !f.boss) { this.spawn('mini', f); this.spawn('mini', f); } const v = Math.max(1, Math.round(f.c * TUNE.coins)); if (this.items.length < 22) this.items.push({ id: this.nid++, x: clamp(f.x, 30, W - 30), y: clamp(f.y, 40, H - 40), v, t: 11 }); else this.coins += v;
    if (this.rand() < .025) this.items.push({ id: this.nid++, x: clamp(f.x + 20, 30, W - 30), y: clamp(f.y, 40, H - 40), cookie: true, v: 0, t: 14 });
  }
  boom(x, y, R, stun) { this.e.push(['N', x, y, R]); for (const t of this.tow) if (dist(t, { x, y }) < R) t.stun = Math.max(t.stun, stun); for (const a of this.all()) if (!this.building(a) && a.safe <= 0 && dist(a, { x, y }) < R) { a.stun = 1.3; a.safe = 2.6; } }
  step(dt) {
    if (this.show > 0) { this.show -= dt; return; }
    this.clock += dt; this.noteT -= dt; this.shake = Math.max(0, this.shake - dt); if (!this.P.has(this.build)) this.build = this.humans()[0]?.id ?? null; if (this.build === null) this.auto(dt);
    if (this.gap > 0) { this.gap -= dt; if (this.gap <= 0) this.say(`${this.label()}: ${WAVES[this.wave - 1][0]}`, 4); } else if (this.queue.length && (this.sp -= dt) <= 0 && this.foes.length < 55) { this.sp = this.every * this.r(.6, 1.4); this.spawn(this.queue.shift()); }
    for (const f of this.foes) this.walk(f, dt); for (const t of this.tow) this.fire(t, dt); for (const a of this.all()) this.fighter(a, dt); this.fly(dt);
    this.foes = this.foes.filter(f => f.hp > 0); this.items = this.items.filter(i => (i.t -= dt) > 0); this.dead = this.dead.filter(d => (d.t += dt) < .4);
    if (this.tree <= 0) { this.tree = 0; this.done = true; return; }
    if (this.gap <= 0 && !this.queue.length && !this.foes.length) { if (this.wave >= WAVES.length) { this.won = true; this.done = true; return; } for (const i of this.items) this.coins += i.v; this.items = this.items.filter(i => i.cookie); let shop = 0; for (const t of this.tow) if (TOWERS[t.k].s === 'tshop') { shop += 9 * t.lv; this.ev('G', t.x, t.y, 0); } this.coins += 12 + this.wave * 2 + shop; if (this.wave === MAIN) this.bonus(); else this.next(); }
  }
  walk(f, dt) {
    f.slow = Math.max(0, f.slow - dt); f.flash = Math.max(0, f.flash - dt); f.cd -= dt; let sp = f.sp * (f.slow > 0 ? (f.boss ? .75 : .5) : 1);
    if (f.k === 'cracker') { if (f.fuse > 0) { sp = 0; if ((f.fuse -= dt) <= 0) { f.hp = 0; this.ev('x', f.x, f.y, 0); this.boom(f.x, f.y, 120, 5); return; } } else if (f.x > 60 && this.tow.some(t => t.stun <= 0 && dist(t, f) < 72)) f.fuse = 1; }
    if (f.k === 'baker' && f.cd <= 0) { f.cd = 2; for (const o of this.foes) if (o !== f && o.hp > 0 && dist(o, f) < 130) o.hp = Math.min(o.top, o.hp + o.top * (o.boss ? .02 : .2)); this.ev('G', f.x, f.y, 3); }
    if (f.boss && f.cd <= 0) { f.cd = 5.5; this.boom(f.x, f.y, 175, 2.6); this.ev('x', f.x, f.y, 0); if (f.k !== 'gman') for (let i = 0; i < 2 + this.P.size / 3; i++) this.spawn(f.k === 'grump' ? 'mouse' : 'ghost', f); }
    const ox = f.x, oy = f.y; if (f.fly) { const d = dist(f, GOAL) || 1; f.x += (GOAL.x - f.x) / d * sp * dt; f.y = clamp(f.y + ((GOAL.y - f.y) / d + Math.sin(this.clock * 2 + f.id) * .35) * sp * dt, -40, H); }
    else { f.way += sp * dt; const p = this.along(f.road, f.way), k = Math.min(1, 8 * dt), tx = p.x - Math.sin(p.a) * f.lane, ty = p.y + Math.cos(p.a) * f.lane; f.x += (tx - f.x) * k; f.y += (ty - f.y) * k; } // easing towards its lane rounds the corners
    f.vx = (f.x - ox) / dt; f.vy = (f.y - oy) / dt; f.walk += sp * dt / 11;
    if (dist(f, GOAL) < (f.boss ? 95 : 62)) { f.hp = 0; this.tree -= f.hurt; this.shake = .5; if (f.k === 'thief') { const s = Math.min(this.coins, 25); this.coins -= s; this.say(`A thief ran off with ${s} coins!`); } this.e.push(['x', GOAL.x - 30, GOAL.y, 0]); }
  }
  fire(t, dt) {
    const T = TOWERS[t.k]; t.age += dt; t.kick = Math.max(0, t.kick - dt); if (t.stun > 0) { t.stun -= dt; return; } const R = this.reach(t), dmg = T.dmg * (1 + (t.lv - 1) * .65);
    if (T.s === 'tspin') { const n = 2 + t.lv; for (let i = 0; i < n; i++) { const q = this.clock * SPIN + i * 6.283 / n, o = { x: t.x + Math.cos(q) * R * .85, y: t.y + Math.sin(q) * R * .85 }; for (const f of this.foes) if (f.hp > 0 && f.orb < this.clock && dist(f, o) < f.z * .4 + 17) { f.orb = this.clock + .35; this.wound(f, dmg * t.buff); } } return; }
    if (!T.cd || (t.cd -= dt * t.buff * (1 + (t.lv - 1) * .1)) > 0) return; const l = this.foes.filter(f => f.hp > 0 && f.x > 0 && dist(f, t) < R + f.z * .3 && !(T.s === 'tcannon' && f.fly)); if (!l.length) { t.cd = .1; return; }
    t.cd = T.cd; t.kick = .22; const f = l.reduce((a, b) => (this.left_(b) < this.left_(a) ? b : a)); t.face = f.x < t.x ? -1 : 1; const d = dist(f, t) || 1, add = o => { if (this.shots.length < 90) this.shots.push({ id: this.nid++, x: t.x, y: t.y - 14, dmg, ...o }); };
    if (T.s === 'tsnow') { for (let i = 0; i < (t.lv === MAXLV ? 2 : 1); i++) add({ aim: i ? l[Math.floor(this.rand() * l.length)] : f, v: 560, life: 1.2 }); }
    else if (T.s === 'tice') { this.e.push(['N', t.x, t.y, R]); for (const q of l) { q.slow = 1.5 + t.lv * .2; this.wound(q, dmg); } }
    else if (T.s === 'tcannon') { const p = this.along(f.road, f.way + (f.fuse > 0 ? 0 : f.sp * (f.slow > 0 ? .5 : 1) * .66)); add({ lob: true, x0: t.x, y0: t.y, x1: p.x, y1: p.y, age: 0, R: 78 + t.lv * 9 }); }
    else if (T.s === 'tlights') { const p = [Math.round(t.x), Math.round(t.y - 20)], seen = new Set(); let q = f; for (let i = 0; i < 2 + t.lv && q; i++) { seen.add(q); p.push(Math.round(q.x), Math.round(q.y)); this.wound(q, dmg * Math.pow(.9, i)); let b = null; for (const o of this.foes) if (o.hp > 0 && !seen.has(o) && dist(o, q) < 130 && (!b || dist(o, q) < dist(b, q))) b = o; q = b; } this.e.push(['L', p]); }
    else if (T.s === 'tcane') add({ vx: (f.x - t.x) / d * 850, vy: (f.y - t.y) / d * 850, life: .5, cane: true, hit: new Set() });
  }
  fighter(a, dt) {
    if (this.building(a)) { a.vx = a.vy = 0; const m = Math.hypot(a.in.mx, a.in.my); if (m > .12) { a.cx = clamp(a.cx + a.in.mx * 420 * m * dt, 80, W - 80); a.cy = clamp(a.cy + a.in.my * 420 * m * dt, 80, 600); } else { const p = this.spot(a); a.cx = p.x; a.cy = p.y; } return; }
    a.cd = Math.max(0, a.cd - dt); a.stun = Math.max(0, a.stun - dt); a.safe = Math.max(0, a.safe - dt); a.pow = Math.max(0, a.pow - dt); if (a.bot) this.think(a); if (a.stun > 0) return;
    this.drive(a, 235, BRISK, dt); a.x = clamp(a.x, 30, W - 30); a.y = clamp(a.y, 40, H - 30); a.walk += Math.hypot(a.vx, a.vy) * dt / 14;
    this.items = this.items.filter(i => { if (dist(i, a) > 52) return true; if (i.cookie) { a.pow = 9; this.say(`${a.p.name} is on a sugar high!`); this.e.push(['G', i.x, i.y, a.slot]); } else { this.coins += i.v; this.ev('g', i.x, i.y, a.slot); } return false; });
    if (a.cd <= 0) { let q = null; if (Math.hypot(a.in.ax, a.in.ay) > .35) q = Math.atan2(a.in.ay, a.in.ax); else { let b = null; for (const f of this.foes) if (f.hp > 0 && f.x > 0 && dist(f, a) < 290 && (!b || dist(f, a) < dist(b, a))) b = f; if (b) q = Math.atan2(b.y - a.y, b.x - a.x); }
      if (q !== null) { a.face = Math.cos(q) < 0 ? -1 : 1; a.cd = a.pow > 0 ? .28 : .5; for (const w of a.pow > 0 ? [-.2, 0, .2] : [0]) if (this.shots.length < 90) this.shots.push({ id: this.nid++, x: a.x, y: a.y, vx: Math.cos(q + w) * 520, vy: Math.sin(q + w) * 520, life: .65, dmg: 1 + this.wave * .13 }); } }
    if (a.safe <= 0 && this.foes.some(f => f.hp > 0 && dist(f, a) < f.z * .35 + 14)) { a.stun = 1.2; a.safe = 2.6; this.e.push(['h', a.x, a.y, a.slot]); }
  }
  fly(dt) {
    this.shots = this.shots.filter(s => {
      if (s.lob) { s.age += dt / .66; const t = Math.min(1, s.age); s.x = s.x0 + (s.x1 - s.x0) * t; s.y = Math.max(-60, s.y0 + (s.y1 - s.y0) * t - Math.sin(t * 3.1416) * 95); if (t < 1) return true; this.ev('G', s.x1, s.y1, 0); this.e.push(['N', s.x1, s.y1, s.R]); for (const f of this.foes) if (!f.fly && dist(f, { x: s.x1, y: s.y1 }) < s.R + f.z * .25) this.wound(f, s.dmg); return false; }
      if (s.aim) { const d = dist(s, s.aim) || 1; s.vx = (s.aim.x - s.x) / d * s.v; s.vy = (s.aim.y - s.y) / d * s.v; if (s.aim.hp <= 0) s.aim = null; }
      s.x += s.vx * dt; s.y += s.vy * dt; if ((s.life -= dt) <= 0 || s.x < -40 || s.x > W + 40 || s.y < -40 || s.y > H + 40) return false;
      for (const f of this.foes) { if (f.hp <= 0 || dist(f, s) > f.z * .38 + (s.cane ? 16 : 8) || s.hit?.has(f)) continue; this.wound(f, s.dmg, s.cane); if (!s.cane) return false; s.hit.add(f); } return true;
    });
  }
  think(a) { // meet whoever is closest to the tree, keep a snowball's throw away, and pick up coins when it is safe
    let f = null, bs = 1e9; for (const q of this.foes) { const s = dist(q, a) + dist(q, GOAL) * .7; if (q.x > 0 && s < bs) { bs = s; f = q; } } let c = null; for (const i of this.items) if (!c || dist(i, a) < dist(c, a)) c = i; const near = this.foes.find(q => dist(q, a) < q.z * .5 + 75); let t = null, k = 1;
    if (near) { t = near; k = -1; } else if (c && dist(c, a) < 330) t = c; else if (f && dist(f, a) > 210) t = f; else if (!f) t = c || { x: 980, y: 260 + a.slot * 25 }; const d = t ? dist(t, a) || 1 : 1; a.in.mx = t && d > 14 ? (t.x - a.x) / d * k : 0; a.in.my = t && d > 14 ? (t.y - a.y) / d * k : 0; a.in.ax = a.in.ay = 0;
  }
  // --- what everyone sees ---
  team() {
    const n = this.won ? WAVES.length : this.wave - 1, x = n - MAIN, k = `${this.kills} enemies seen off`;
    return { score: n, text: this.won ? `The tree is safe, and you beat the bonus level! ${k}` : this.extra ? `You saved the tree, then beat ${x} of ${EXTRA} bonus waves! ${k}` : `You held out for ${n} of ${MAIN} waves. ${k}`, unit: 'waves' };
  }
  left() { return this.gap > 0 ? this.gap : null; }
  label() { return this.extra ? `Bonus wave ${this.wave - MAIN}` : `Wave ${this.wave}`; }
  msg() { if (this.noteT > 0) return this.note; const l = `${this.label()} of ${this.extra ? EXTRA : MAIN}`; return this.gap > 0 ? `Next, ${l[0].toLowerCase() + l.slice(1)}: ${WAVES[this.wave - 1][0]}` : l; }
  hud() { const b = this.P.get(this.build); return [[`Coins ${this.coins}`, '', 3], ...(b ? [[`Builder: ${b.p.name}`, '', b.slot]] : [])]; }
  pad(id) {
    const a = this.P.get(id); if (!this.building(a)) return { type: 'twin', a: 'MOVE', b: 'AIM (or let it auto-throw)' };
    const p = this.spot(a), t = this.under(p), T = TOWERS[t ? t.k : a.k], why = t ? '' : this.why(p), cost = t ? up(t) : T.cost, full = t && t.lv >= MAXLV;
    return { type: 'build', coins: this.coins, name: t ? `${T.n}, level ${t.lv}` : T.n, d: T.d, cost: full ? '' : cost, go: this.gap > 1.5, act: full ? 'TOP LEVEL' : why || (this.coins < cost ? `NEED ${cost - this.coins} MORE` : t ? 'UPGRADE' : 'BUILD'), ok: !full && !why && this.coins >= cost, sell: t ? Math.round(t.spent * .7) : 0 };
  }
  scene() { const G = this.map.ground || ['#5f80a8', '#6787af', '#7f9dc2', '#7391b8', '#86a3c8'], Q = this.map.road || ['#46648c', '#c9b799', '#d8c8ab'], o = [['r', 0, 0, W, H, G[0]]]; for (const [x, y, r] of [[180, 140, 130], [560, 90, 90], [980, 190, 150], [330, 480, 160], [760, 530, 120], [1150, 520, 110]]) o.push(['c', x, y, r, G[1]]); for (let i = 0; i < 70; i++) o.push(['c', i * 397 % W, i * 211 % H, 2 + i % 3, G[2]]);
    o.push(['c', GOAL.x, GOAL.y, 118, G[3]], ['c', GOAL.x, GOAL.y, 100, G[4]]); for (const [w, c, dy] of [[74, Q[0], 5], [66, Q[1], 0], [50, Q[2], 0]]) this.map.roads.forEach((l, j) => { if (this.wave < this.opens[j]) return; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [e, d] = l[i]; o.push(['r', Math.min(a, e) - w / 2, Math.min(b, d) - w / 2 + dy, Math.abs(a - e) + w, Math.abs(b - d) + w, c]); } }); // the ground is one picture, so a detailed road costs nothing to draw
    for (const [x, y] of this.map.pines) o.push(['c', x, y + 22, 34, this.map.ground ? G[0] : '#4d6c94'], ['spr', 'tree', 0, x, y - 6, 92]); return o; }
  orbs() { return this.tow.filter(t => TOWERS[t.k].s === 'tspin' && t.stun <= 0).map(t => [t.id, 2 + t.lv, Math.round(this.reach(t) * .85), t.id % 12, Math.round(this.clock * SPIN * 100) / 100, SPIN]); }
  rings() { const a = this.P.get(this.build); if (!a || !this.building(a)) return []; const p = this.spot(a), t = this.under(p), R = t ? this.reach(t) : TOWERS[a.k].R; return R ? [[p.x, p.y, R]] : []; }
  objs() {
    const o = [], b = this.P.get(this.build), on = b && this.building(b);
    if (this.gap > 0) { let n = 0; this.map.paths.forEach((l, j) => { if (this.wave < this.opens[j]) return; const t = this.clock * 1.4, d = Math.floor(t); for (let k = 0; k * 90 < l.length * 10 - 130 && n < 36; k++, n++) { const p = this.along(j, (k + t - d) * 90); o.push([3000 + j * 200 + ((k - d) % 150 + 150) % 150, S.step, p.x, p.y, p.a, 26, 0]); } }); } // arrows running along the road
    if (on) { const p = this.spot(b), t = this.under(p); o.push([5, t || !this.why(p) ? S.tileok : S.tilebad, p.x, p.y, 0, 88 + Math.sin(this.clock * 6) * 4, 0]); }
    for (const i of this.items) if (i.t > 2.5 || Math.floor(i.t * 6) % 2) o.push([i.id, i.cookie ? S.cookie : S.coin, i.x, i.y - Math.abs(Math.sin(i.t * 4)) * 5, 0, i.cookie ? 40 : 24 + Math.min(16, i.v * 2), 0]);
    for (const t of this.tow) { const T = TOWERS[t.k], pop = t.age < .35 ? .3 + 1.1 * Math.sin(Math.min(1, t.age / .35) * 2.2) * .9 : 1, z = (74 + t.lv * 4) * pop * (t.kick > 0 ? 1.08 : 1 + Math.sin(this.clock * 3 + t.id) * .015); o.push([t.id, S[T.s], t.x - (t.kick > .1 ? t.face * 5 : 0), t.y - 6, t.stun > 0 ? Math.sin(this.clock * 9) * .22 : 0, z * t.face, 0, 0, undefined, t.kick > 0 ? 1 : 0]); if (t.lv > 1) o.push([t.id + .5, S.pips, t.x, t.y + 32, 0, 40, 0, 0, undefined, t.lv - 2]); }
    const stage = this.tree > 13 ? 0 : this.tree > 6 ? 1 : 2; o.push([4, S.bigtree, GOAL.x + 10 + (this.shake > 0 ? Math.sin(this.clock * 60) * 7 : 0), GOAL.y - 25, this.shake > 0 ? Math.sin(this.clock * 40) * .05 : 0, 190, 0, 0, this.tree / 20, stage * 2 + Math.floor(this.clock * 1.6) % 2]);
    for (const d of this.dead) o.push([d.id, d.s, d.x + d.dir * d.t * 60, d.y - Math.sin(d.t / .4 * 3.14) * 26, d.dir * d.t * 9, d.z * (1 - d.t / .4), 0]);
    for (const f of this.foes) { const w = f.walk; if (f.flash > 0 || f.fuse > 0) o.push([f.id + .5, S.glow, f.x, f.y, 0, f.z * 1.7, -1]); o.push([f.id, S[f.s], f.x, f.y - Math.abs(Math.sin(w * 1.6)) * (f.fly ? 0 : 4) + (f.fly ? Math.sin(this.clock * 4 + f.id) * 7 - 12 : 0), Math.sin(w * 1.6) * .09, f.z * (f.fuse > 0 ? 1.2 + Math.sin(this.clock * 30) * .1 : 1) * (f.vx < -5 ? -1 : 1), 0, 0, f.hp < f.top ? f.hp / f.top : undefined, w % 4]); }
    for (const a of this.all()) { if (on && a === b) continue; o.push([a.id, S.elf, a.x, a.y - (a.stun > 0 ? 0 : Math.abs(Math.sin(a.walk)) * 5), a.stun > 0 ? 1.4 : Math.sin(a.walk) * .1, 58 * a.face, a.slot, 1]); if (a.pow > 0) o.push([a.id + .5, S.glow, a.x, a.y, 0, 120, -1]); }
    for (const s of this.shots) o.push([s.id, s.lob ? S.pudding : s.cane ? S.cane : S.snowball, s.x, s.y, s.lob ? s.age * 7 : s.cane ? Math.atan2(s.vy, s.vx) + 1.57 : 0, s.lob ? 34 : s.cane ? 46 : 18, 0]);
    if (on) { const p = this.spot(b), t = this.under(p); o.push([6, t ? S.tileok : S[TOWERS[b.k].s], p.x, p.y - (t ? 0 : 6), 0, t ? 100 : 72 + Math.sin(this.clock * 6) * 5, b.slot, 1]); }
    return o;
  }
}
export default { id: 'tower', rec: 'tower2', name: 'Save the Tree', how: 'One person builds: drag to steer the cursor or flick to jump to the next spot, and put towers anywhere beside the road. Everyone else fights and grabs coins. The builder changes every wave. Survive all 12 for a bonus level.', coop: true, bots: 3, min: 1, est: 660, cls: SaveTheTree };
