// Elf Dungeon: a co-op survivors-style run. Weapons fire themselves, kills drop sugar, and when the team levels up
// everyone picks one of three upgrades on their phone while the fight is frozen.
import { Base, W, H, clamp, blank, register } from './base.js';
import { Nav, hits } from './nav.js';
const S = register('elf', 'ginger', 'ghost', 'snowman', 'nut', 'cracker', 'grump', 'snowball', 'coal', 'cane', 'cookie', 'gold', 'present', 'ring', 'star', 'gem', 'orb', 'glow');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const LEVELS = [{ name: 'Snowy Halls', a: '#4d5f7d', b: '#546887', w: '#2c3850', t: '#eef6fd', foes: ['ginger', 'ginger', 'snowman'], boss: 'ginger' }, { name: 'Toy Factory', a: '#5d4a3a', b: '#66523f', w: '#33251b', t: '#ffcf6b', foes: ['ginger', 'ghost', 'cracker', 'snowman'], boss: 'snowman' },
  { name: 'Frozen Crypt', a: '#2e5560', b: '#335e6a', w: '#17323a', t: '#8fe9ff', foes: ['ghost', 'ghost', 'nut', 'snowman', 'cracker'], boss: 'nut' }, { name: "The Grump's Lair", a: '#3c2c48', b: '#443352', w: '#1f1428', t: '#a6e04a', foes: ['nut', 'ginger', 'cracker', 'ghost', 'snowman'], boss: 'grump' }];
const PER = 3, ROOMS = LEVELS.length * PER;
const LAYOUTS = [[[400, 190, 60, 280], [820, 190, 60, 280]], [[300, 170, 200, 50], [780, 170, 200, 50], [300, 440, 200, 50], [780, 440, 200, 50]], [[560, 130, 160, 60], [560, 470, 160, 60], [330, 300, 60, 60], [890, 300, 60, 60]], [[590, 280, 100, 100], [300, 280, 60, 100], [920, 280, 60, 100]],
  [[250, 180, 60, 60], [500, 420, 60, 60], [720, 180, 60, 60], [970, 420, 60, 60]], [[360, 130, 50, 180], [360, 310, 170, 50], [870, 350, 50, 180], [750, 300, 170, 50]], [[480, 160, 320, 45], [480, 455, 320, 45], [260, 290, 45, 80], [975, 290, 45, 80]]];
const FOE = { ginger: { hp: 2, sp: 98, r: 22, s: 54 }, ghost: { hp: 1.6, sp: 128, r: 19, s: 48, fly: true }, snowman: { hp: 3, sp: 48, r: 25, s: 62 }, nut: { hp: 8, sp: 64, r: 28, s: 74, dmg: 2 }, cracker: { hp: 2.2, sp: 140, r: 20, s: 52 } };
export const UP = {
  snowball: { n: 'Snowballs', d: ['aimed throws', 'harder', 'two at once', 'harder', 'three, and they pierce'] },
  orbit: { n: 'Bauble ring', d: ['baubles circle you', 'a third bauble', 'wider and harder', 'a fourth bauble', 'five heavy baubles'] },
  chain: { n: 'Fairy lightning', d: ['zaps jump between enemies', 'more jumps', 'harder', 'faster, more jumps', 'jumps seven times'] },
  cane: { n: 'Candy boomerang', d: ['flies out and back', 'harder', 'two canes', 'harder', 'three canes'] },
  nova: { n: 'Frost burst', d: ['a freezing ring', 'wider', 'harder', 'faster', 'huge and brutal'] },
  might: { n: 'Mulled might', d: ['+12% damage', '+12% damage', '+12% damage'], p: true }, haste: { n: 'Sugar rush', d: ['fire 8% faster', 'fire 8% faster', 'fire 8% faster'], p: true },
  boots: { n: 'Warm boots', d: ['run faster', 'run faster', 'run faster'], p: true }, heart: { n: 'Big heart', d: ['+2 health', '+2 health', '+2 health'], p: true }, magnet: { n: 'Sweet tooth', d: ['collect from further away', 'even further'], p: true },
};
const W_ = { // weapon numbers by level
  snowball: { cd: .5, n: [1, 1, 2, 2, 3], dmg: [1, 1.4, 1.4, 1.8, 2] }, orbit: { n: [2, 3, 3, 4, 5], R: [78, 84, 98, 104, 112], dmg: [.7, .75, 1.1, 1.2, 1.7] },
  chain: { cd: [1.9, 1.8, 1.7, 1.45, 1.3], n: [3, 4, 4, 5, 7], dmg: [1.1, 1.2, 1.7, 1.8, 2.2] }, cane: { cd: [2.2, 2.1, 2, 1.9, 1.7], n: [1, 1, 2, 2, 3], dmg: [1, 1.5, 1.4, 1.9, 2.1] }, nova: { cd: [3.2, 3.1, 3, 2.5, 2.3], R: [105, 130, 138, 145, 180], dmg: [.8, .9, 1.4, 1.5, 2.1] },
};
// Difficulty in one place: enemy health growth per room, boss health, how much bosses summon, crowd size.
export const TUNE = { grow: .3, bossBase: 30, bossGrow: 20, summon: 1, crowd: 1, xp: .5 };
const SPIN = 2.6; // orbit speed: the TV draws the circling baubles itself, from the same clock

export class ElfDungeon extends Base {
  setup() { this.room = 0; this.lv = 1; this.xp = 0; this.kills = 0; this.note = ''; this.noteT = 0; this.clock = 0; this.pick = null; this.shots = []; this.foes = []; this.gems = []; this.items = []; }
  init() { return { x: 110, y: this.r(200, 460), vx: 0, vy: 0, hp: 6, max: 6, hurt: 1, up: 0, face: 1, cd: {}, w: { snowball: 1 }, dx: 1, dy: 0, sp: 0, dead: 0 }; }
  begin() { this.next(); }
  need() { return Math.round((6 + this.lv * 4) * TUNE.xp * (.5 + .45 * Math.max(1, this.P.size))); }
  say(s, t = 2.5) { this.note = s; this.noteT = t; }
  ev(...e) { if (this.e.length < 9) this.e.push(e); } // a big crowd can produce hundreds of hits a second; the TV only needs a taste
  get idx() { return this.room - 1; } get L() { return LEVELS[Math.min(LEVELS.length - 1, Math.floor(this.idx / PER))]; } get bossRoom() { return this.idx % PER === PER - 1; }
  next() {
    this.room++; this.key = String(this.room); const l = this.all(), n = Math.max(1, l.length), i = this.idx;
    let k; do k = Math.floor(this.rand() * LAYOUTS.length); while (k === this.lay); this.lay = k; this.walls = this.bossRoom ? [] : LAYOUTS[k]; this.nav = new Nav(this.walls);
    this.shots = []; this.items = []; this.gems = []; this.foes = []; this.open = 0; this.st = 0; this.fieldT = 0;
    this.quota = this.bossRoom ? 0 : Math.round((14 + i * 3) * TUNE.crowd * (.5 + .45 * n)); this.total = this.quota; this.cap = Math.min(55, Math.round((8 + i * 1.7) * (.55 + .4 * n))); this.sT = 1.2;
    l.forEach((a, j) => { Object.assign(a, { x: 80 + j % 2 * 45, y: 330 + (j - (n - 1) / 2) * 40, vx: 0, vy: 0, hurt: 1.5, up: 0 }); if (a.hp <= 0) a.hp = 2; });
    if (this.bossRoom) this.spawn(this.L.boss, true);
    if (i % PER === 0) this.say(`Level ${Math.floor(i / PER) + 1}: ${this.L.name}`, 4);
  }
  spawn(k, boss, near) {
    const F = FOE[k] || { hp: 9, sp: 78, r: 30, s: 80 }, i = this.idx, n = Math.max(1, this.P.size), up = this.all().filter(a => a.hp > 0); let x, y, t = 0;
    if (boss) { x = 1000; y = 330; } else if (near) { x = clamp(near.x + this.r(-90, 90), 50, W - 50); y = clamp(near.y + this.r(-90, 90), 60, H - 50); }
    else do { const e = this.rand(); if (e < .5) { x = W - 50; y = this.r(70, H - 60); } else { x = this.r(300, W - 60); y = e < .75 ? 60 : H - 50; } } while (t++ < 40 && (up.some(a => dist(a, { x, y }) < 260) || hits(x, y, 34, this.walls)));
    const elite = !boss && !near && this.rand() < .02 + i * .006, m = (1 + i * TUNE.grow + i * i * .022) * (elite ? 5 : 1), hp = boss ? (TUNE.bossBase + TUNE.bossGrow * i) * (.45 + .55 * n) : F.hp * m;
    this.foes.push({ id: this.nid++, k, boss: !!boss, elite, x, y, vx: 0, vy: 0, hp, top: hp, sp: boss ? 70 + i * 2 : (F.sp + i * 2.6) * (elite ? .85 : 1), r: boss ? 58 : F.r * (elite ? 1.4 : 1), s: boss ? 165 : F.s * (elite ? 1.5 : 1), dmg: boss ? (i > 5 ? 2 : 1) : F.dmg || 1, fly: F.fly || boss, cd: this.r(1, 2.5), wob: this.r(0, 6), slow: 0, orb: 0, act: 0, fuse: 0, in: blank(), side: this.rand() < .5 ? 1 : -1 });
  }
  hit(a, n = 1) { if (a.hurt > 0 || a.hp <= 0) return; a.hp = Math.max(0, a.hp - n); a.hurt = .85; this.e.push([a.hp > 0 ? 'h' : 'x', a.x, a.y, a.slot]); if (a.hp <= 0) this.say(`${a.p.name} is down! Stand close to revive`); }
  wound(f, d, kx = 0, ky = 0) { // hurt an enemy, with a shove
    if (f.hp <= 0) return; f.hp -= d; const k = f.boss ? 0 : f.k === 'nut' ? .4 : 1; f.vx += kx * k; f.vy += ky * k; if (f.hp > 0) { if (this.rand() < .25) this.ev('h', f.x, f.y, 0); return; }
    this.kills++; this.ev('k', f.x, f.y, 0);
    const v = f.boss ? 14 : f.elite ? 6 : f.k === 'nut' ? 3 : 1; if (this.gems.length < 26) this.gems.push({ id: this.nid++, x: clamp(f.x, 35, W - 35), y: clamp(f.y, 45, H - 35), v }); else this.gems[Math.floor(this.rand() * 26)].v += v;
    const q = this.rand(), k2 = f.elite ? 'present' : q < .022 ? 'cookie' : q < .028 ? 'present' : q < .036 ? 'gold' : null; if (k2) this.items.push({ id: this.nid++, k: k2, x: clamp(f.x, 40, W - 40), y: clamp(f.y, 50, H - 40) });
  }
  grab(a, i) {
    if (i.k === 'cookie') { a.hp = Math.min(a.max, a.hp + 2); this.say(`${a.p.name} ate a cookie: +2 health`); }
    if (i.k === 'gold') { for (const g of this.gems) g.pull = a; this.say(`${a.p.name} called in all the sugar`); }
    if (i.k === 'present') { for (const f of this.foes) { f.slow = 3; this.wound(f, 3 + this.idx * 1.1); } this.shots = this.shots.filter(s => !s.bad); this.e.push(['N', a.x, a.y, 620]); this.say(`${a.p.name} opened a blizzard!`); }
    this.e.push(['G', i.x, i.y, a.slot]);
  }
  // --- levelling up ---
  choices(a) {
    const guns = Object.keys(a.w).filter(k => !UP[k].p).length, l = Object.keys(UP).filter(k => (a.w[k] || 0) < UP[k].d.length && (a.w[k] || UP[k].p || guns < 4));
    const gun = l.filter(k => !UP[k].p); const o = this.shuffle(l); if (gun.length && !o.slice(0, 3).some(k => !UP[k].p)) o.unshift(gun[Math.floor(this.rand() * gun.length)]); return o.slice(0, 3);
  }
  levelUp() { this.xp -= this.need(); this.lv++; this.pick = { t: 14, m: new Map() }; for (const a of this.all()) { const c = this.choices(a); if (!c.length) continue; if (a.bot) this.gain(a, c.find(k => a.w[k] && !UP[k].p) || c.find(k => !UP[k].p) || c[0]); else this.pick.m.set(a.id, c); } this.e.push(['n', 784, 0, 0]); if (!this.pick.m.size) this.pick = null; }
  gain(a, k) { a.w[k] = (a.w[k] || 0) + 1; if (k === 'heart') { a.max += 2; a.hp += a.hp > 0 ? 2 : 0; } a.hurt = Math.max(a.hurt, 1.2); }
  act(id, m) { const a = this.P.get(id), c = this.pick?.m.get(id); if (!a || !c || this.pick.t > 13.3 || !c[m.c]) return; this.gain(a, c[m.c]); this.pick.m.delete(id); } // the short wait stops a thumb that was already down from choosing
  remove(id) { super.remove(id); this.pick?.m.delete(id); }
  // --- the fight ---
  step(dt) {
    if (this.pick) { this.pick.t -= dt; if (this.pick.t <= 0) for (const [id, c] of this.pick.m) this.gain(this.P.get(id), c[Math.floor(this.rand() * c.length)]); if (this.pick.t <= 0 || !this.pick.m.size) this.pick = null; return; }
    this.clock += dt; this.st += dt; this.noteT -= dt; const l = this.all(), up = l.filter(a => a.hp > 0);
    if (l.length && !up.length) { this.done = true; return; }
    if ((this.fieldT -= dt) <= 0) { this.fieldT = .25; this.field = this.nav.field(up); }
    if (this.quota > 0 && (this.sT -= dt) <= 0) { this.sT = 26 / this.total * this.r(.6, 1.4); const n = this.st < 2 ? 4 : 1 + (this.rand() < .3 ? 2 : 0); for (let i = 0; i < n && this.quota > 0 && this.foes.length < this.cap; i++) { this.quota--; const f = this.L.foes; this.spawn(f[Math.floor(this.rand() * f.length)]); } }
    for (const a of l) this.player(a, up, dt);
    for (const f of this.foes) if (f.hp > 0) this.foe(f, up, dt);
    this.crowd(); this.fly(up, dt); this.foes = this.foes.filter(f => f.hp > 0);
    for (const g of this.gems) if (g.pull) { const d = dist(g, g.pull) || 1, v = Math.min(d, 620 * dt); g.x += (g.pull.x - g.x) / d * v; g.y += (g.pull.y - g.y) / d * v; if (d < 26) { g.got = true; this.xp += g.v; } }
    this.gems = this.gems.filter(g => !g.got);
    if (!this.foes.length && !this.quota) {
      if (!this.open) { this.open = .01; this.shots = []; if (up[0]) for (const g of this.gems) g.pull = up[0]; for (const a of up) a.hp = Math.min(a.max, a.hp + 1); if (this.bossRoom) this.items.push({ id: this.nid++, k: 'cookie', x: 560, y: 260 }, { id: this.nid++, k: 'cookie', x: 560, y: 400 }); this.e.push(['G', W - 60, 330, 0]); }
      this.open += dt; if (this.room >= ROOMS) { if (this.open > 1.5) { this.won = true; this.done = true; } } else if (this.open > 14 || (this.open > 1.5 && up.every(a => a.x > W - 190))) return this.next();
    }
    if (this.xp >= this.need()) this.levelUp();
  }
  player(a, up, dt) {
    a.hurt = Math.max(0, a.hurt - dt);
    if (a.hp <= 0) { const h = up.some(o => o.hp > 0 && dist(o, a) < 62); a.up = h ? a.up + dt : Math.max(0, a.up - dt); if (a.up > 2.5) { a.hp = 2; a.up = 0; a.hurt = 1.8; this.e.push(['G', a.x, a.y, a.slot]); } return; }
    if (a.bot) this.think(a, up, dt);
    this.drive(a, 205 + (a.w.boots || 0) * 22, 1300, dt); a.x = clamp(a.x, 38, W - 38); a.y = clamp(a.y, 45, H - 38); this.out(a, 22);
    const reach = 75 + (a.w.magnet || 0) * 55; for (const g of this.gems) if (!g.pull && dist(g, a) < reach) g.pull = a;
    this.items = this.items.filter(i => { if (dist(i, a) > 46) return true; this.grab(a, i); return false; });
    const d = 1 + (a.w.might || 0) * .12, fast = 1 + (a.w.haste || 0) * .08, w = a.w, can = (k, cd) => { a.cd[k] = (a.cd[k] ?? .5) - dt * fast; if (a.cd[k] > 0) return false; a.cd[k] = cd; return true; };
    const aimed = Math.hypot(a.in.ax, a.in.ay) > .35; let q = aimed ? Math.atan2(a.in.ay, a.in.ax) : null; const t = this.target(a, 420); if (q === null && t) q = Math.atan2(t.y - a.y, t.x - a.x);
    if (q !== null) a.face = Math.cos(q) < 0 ? -1 : 1; const add = o => { if (this.shots.length < 110) this.shots.push({ id: this.nid++, x: a.x, y: a.y, own: a, ...o }); };
    if (q !== null && can('snowball', W_.snowball.cd)) { const g = W_.snowball, v = w.snowball - 1; for (let i = 0; i < g.n[v]; i++) { const z = q + (i - (g.n[v] - 1) / 2) * .17; add({ vx: Math.cos(z) * 520, vy: Math.sin(z) * 520, life: .85, r: 9, dmg: g.dmg[v] * d, pierce: v === 4 ? 2 : 0 }); } }
    if (w.cane && t && can('cane', W_.cane.cd[w.cane - 1])) { const g = W_.cane, v = w.cane - 1, z0 = Math.atan2(t.y - a.y, t.x - a.x); for (let i = 0; i < g.n[v]; i++) { const z = z0 + i * 6.283 / g.n[v]; add({ cane: true, vx: Math.cos(z) * 430, vy: Math.sin(z) * 430, life: 2.4, r: 20, dmg: g.dmg[v] * d, pierce: 99, age: 0 }); } }
    if (w.nova && this.foes.length && can('nova', W_.nova.cd[w.nova - 1])) { const g = W_.nova, v = w.nova - 1; this.e.push(['N', a.x, a.y, g.R[v]]); for (const f of this.foes) { const z = dist(f, a); if (z < g.R[v] + f.r) { f.slow = Math.max(f.slow, 1.3); this.wound(f, g.dmg[v] * d, (f.x - a.x) / (z || 1) * 170, (f.y - a.y) / (z || 1) * 170); } } }
    if (w.chain && t && dist(t, a) < 330 && can('chain', W_.chain.cd[w.chain - 1])) { const g = W_.chain, v = w.chain - 1, seen = new Set(), p = [Math.round(a.x), Math.round(a.y)]; let at = t; for (let i = 0; i < g.n[v] && at; i++) { seen.add(at); p.push(Math.round(at.x), Math.round(at.y)); this.wound(at, g.dmg[v] * d * Math.pow(.92, i)); let b = null; for (const f of this.foes) if (f.hp > 0 && !seen.has(f) && dist(f, at) < 175 && (!b || dist(f, at) < dist(b, at))) b = f; at = b; } this.e.push(['L', p]); }
    if (w.orbit) { const g = W_.orbit, v = w.orbit - 1; for (let i = 0; i < g.n[v]; i++) { const z = this.clock * SPIN + i * 6.283 / g.n[v] + a.slot, o = { x: a.x + Math.cos(z) * g.R[v], y: a.y + Math.sin(z) * g.R[v] }; for (const f of this.foes) if (f.orb < this.clock && dist(f, o) < f.r + 17) { f.orb = this.clock + .4; const e = dist(f, a) || 1; this.wound(f, g.dmg[v] * d, (f.x - a.x) / e * 130, (f.y - a.y) / e * 130); } } }
  }
  target(a, R) { let b = null, bd = R; for (const f of this.foes) { if (f.hp <= 0) continue; const d = dist(f, a) - (f.boss ? 60 : 0); if (d < bd && (f.fly || this.nav.sees(a, f, 6))) { bd = d; b = f; } } return b; }
  out(a, r) { for (const [x, y, w, h] of this.walls) { const cx = clamp(a.x, x, x + w), cy = clamp(a.y, y, y + h), dx = a.x - cx, dy = a.y - cy, d = Math.hypot(dx, dy); if (d >= r) continue; if (d > 0) { a.x = cx + dx / d * r; a.y = cy + dy / d * r; } else { const o = [[a.x - x, -1, 0], [x + w - a.x, 1, 0], [a.y - y, 0, -1], [y + h - a.y, 0, 1]].sort((p, q) => p[0] - q[0])[0]; a.x += o[1] * (o[0] + r); a.y += o[2] * (o[0] + r); } } }
  foe(f, up, dt) {
    let t = null; for (const a of up) if (a.hp > 0 && (!t || dist(a, f) < dist(t, f))) t = a; if (!t) return; const d = dist(f, t) || 1; f.wob += dt * 3; f.slow = Math.max(0, f.slow - dt); f.cd -= dt * (f.slow > 0 ? .4 : 1);
    let [x, y] = f.fly ? [(t.x - f.x) / d, (t.y - f.y) / d] : this.nav.toward(this.field, f, t), sp = f.sp * (f.slow > 0 ? .45 : 1);
    const coal = (q, v = 200) => this.shots.push({ id: this.nid++, bad: true, x: f.x, y: f.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, life: 4.5, r: 11 }), aim = Math.atan2(t.y - f.y, t.x - f.x);
    if (f.boss) {
      const rage = f.hp < f.top / 2, lvl = Math.floor(this.idx / PER);
      if (f.rush > 0) { f.rush -= dt; x = f.rx; y = f.ry; sp = 430 + lvl * 35; } else if (f.wind > 0) { f.wind -= dt; sp = 0; if (f.wind <= 0) { f.rush = .75; f.rx = Math.cos(aim); f.ry = Math.sin(aim); } } else if (f.spin > 0) { f.spin -= dt; sp *= .3; if ((f.sc = (f.sc || 0) - dt) <= 0) { f.sc = .13; f.sa = (f.sa || 0) + .52; coal(f.sa, 215); coal(f.sa + 3.14, 215); } }
      else if (f.cd <= 0) { f.cd = (rage ? 1.9 : 2.8) - lvl * .2; const moves = [['wind', 'summon'], ['ring', 'summon', 'fan'], ['wind', 'fan', 'summon', 'wind'], ['spin', 'wind', 'ring', 'summon']][lvl], m = moves[f.act++ % moves.length];
        if (m === 'wind') { f.wind = .8; this.e.push(['f', f.x, f.y, 0]); } if (m === 'spin') f.spin = 2.4; if (m === 'ring') for (let i = 0; i < 14 + lvl * 2; i++) coal(i / (14 + lvl * 2) * 6.283 + f.act); if (m === 'fan') for (let i = -3; i <= 3; i++) coal(aim + i * .16, 260); if (m === 'summon') for (let i = 0; i < Math.round((1 + lvl * .7 + this.P.size * .4) * TUNE.summon) && this.foes.length < 6 + lvl * 4 + this.P.size * 2; i++) this.spawn(this.L.foes[i % this.L.foes.length], false, f); }
    } else if (f.k === 'snowman') { const clear = this.nav.sees(f, t, 8); if (clear && d < 340) { sp *= d < 210 ? 1 : .35; const s = d < 210 ? -1 : 0; const nx = x * s - y * f.side, ny = y * s + x * f.side; x = nx; y = ny; } if (clear && f.cd <= 0 && d < 520) { f.cd = 2.3 - this.idx * .06; coal(aim, 205 + this.idx * 6); if (this.idx >= 6) { coal(aim + .2, 205); coal(aim - .2, 205); } } }
    else if (f.k === 'cracker') { if (f.fuse > 0) { sp = 0; f.fuse -= dt; if (f.fuse <= 0) { f.hp = 0; this.kills++; this.e.push(['x', f.x, f.y, 0], ['N', f.x, f.y, 95]); for (const a of up) if (dist(a, f) < 110) this.hit(a, 2); for (const o of this.foes) if (o !== f && dist(o, f) < 110) this.wound(o, 4 + this.idx); return; } } else if (d < 68) f.fuse = .65; }
    else if (f.k === 'ghost') { const s = Math.sin(f.wob * 1.4) * .8; const nx = x - y * s, ny = y + x * s; x = nx; y = ny; }
    const m = Math.hypot(x, y) || 1, k = Math.min(1, 7 * dt * (f.rush > 0 ? 3 : 1)); f.vx += (x / m * sp - f.vx) * k; f.vy += (y / m * sp - f.vy) * k; f.x = clamp(f.x + f.vx * dt, 36, W - 36); f.y = clamp(f.y + f.vy * dt, 42, H - 36); if (!f.fly) this.out(f, Math.min(f.r, 24));
    for (const a of up) if (dist(a, f) < f.r + 16) this.hit(a, f.dmg);
  }
  crowd() { const l = this.foes; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * .85; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = Math.hypot(dx, dy) || 1; if (d < m) { const p = (m - d) / 2 / d, s = a.boss ? 0 : b.boss ? 2 : 1; a.x -= dx * p * s; a.y -= dy * p * s; b.x += dx * p * (2 - s); b.y += dy * p * (2 - s); } } }
  fly(up, dt) {
    this.shots = this.shots.filter(s => {
      if (s.cane) { s.age += dt; if (s.age > .55) { const d = dist(s, s.own) || 1; if (d < 34) return false; const v = Math.min(620, 200 + s.age * 380); s.vx += ((s.own.x - s.x) / d * v - s.vx) * Math.min(1, 6 * dt); s.vy += ((s.own.y - s.y) / d * v - s.vy) * Math.min(1, 6 * dt); } }
      s.x += s.vx * dt; s.y += s.vy * dt; if ((s.life -= dt) <= 0) return false; const off = s.x < 22 || s.x > W - 22 || s.y < 26 || s.y > H - 22; if (s.cane) { s.x = clamp(s.x, 22, W - 22); s.y = clamp(s.y, 26, H - 22); } else if (off || hits(s.x, s.y, 3, this.walls)) return false;
      if (s.bad) { const a = up.find(q => q.hp > 0 && dist(q, s) < s.r + 15); if (a) this.hit(a); return !a; }
      for (const f of this.foes) { if (f.hp <= 0 || dist(f, s) > s.r + f.r || (s.seen && s.seen.get(f.id) > this.clock)) continue; const v = Math.hypot(s.vx, s.vy) || 1; this.wound(f, s.dmg, s.vx / v * 70, s.vy / v * 70); if (!s.pierce) return false; s.pierce--; (s.seen ||= new Map()).set(f.id, this.clock + (s.cane ? .45 : 9)); }
      return true;
    });
  }
  // Computer friends look around in 16 directions and take the one that makes progress without walking into trouble.
  think(a, up, dt) {
    a.tT = (a.tT || 0) - dt; const near = (l, R) => { let b = null, bd = R; for (const o of l) { const d = dist(o, a); if (d < bd) { bd = d; b = o; } } return b; };
    if (a.tT <= 0) { a.tT = .2 + this.rand() * .1; const down = near(this.all().filter(o => o.hp <= 0), 9999), foe = near(this.foes, 9999), heal = a.hp < a.max - 1 ? near(this.items, 700) : near(this.items.filter(i => i.k !== 'cookie'), 500), gem = near(this.gems.filter(g => !g.pull), 420);
      a.goal = down && !(this.foes.some(f => f.boss) && a.hp < 2) ? down : heal || (this.open > 1 ? { x: W - 70, y: 330 + (a.slot % 5 - 2) * 30 } : gem || (foe && dist(foe, a) > 330 ? foe : null)); a.gf = a.goal ? this.nav.field([a.goal]) : null; }
    let g = [0, 0]; if (a.goal && dist(a.goal, a) > 24) g = this.nav.toward(a.gf, a, a.goal); let best = .12, bx = 0, by = 0;
    const danger = []; for (const f of this.foes) { const d = dist(f, a), R = f.boss ? 260 : f.fuse > 0 ? 190 : 165; if (d < R) danger.push([(f.x - a.x) / (d || 1), (f.y - a.y) / (d || 1), (R - d) / R * (f.boss ? 2.6 : 1.7)]); } for (const s of this.shots) if (s.bad) { const d = dist(s, a); if (d < 130 && (a.x - s.x) * s.vx + (a.y - s.y) * s.vy > 0) danger.push([(s.x - a.x) / (d || 1), (s.y - a.y) / (d || 1), (130 - d) / 130 * 1.6]); }
    for (let i = 0; i < 16; i++) { const x = Math.cos(i * .3927), y = Math.sin(i * .3927); let v = x * g[0] + y * g[1] + (x * a.dx + y * a.dy) * .18; for (const [dx, dy, w] of danger) v -= Math.max(-.25, x * dx + y * dy) * w; for (const [s, w] of [[42, 3], [85, .7]]) { const px = a.x + x * s, py = a.y + y * s; if (px < 36 || px > W - 36 || py < 44 || py > H - 36 || hits(px, py, 18, this.walls)) v -= w; } if (v > best) { best = v; bx = x; by = y; } }
    a.dx = bx; a.dy = by; a.in.mx = bx; a.in.my = by; a.in.ax = a.in.ay = 0;
  }
  // --- what everyone sees ---
  team() { const n = this.won ? ROOMS : this.room - 1; return { score: n, text: this.won ? `You beat the Grump! ${this.kills} enemies defeated` : `You reached level ${Math.floor(this.idx / PER) + 1}, room ${this.idx % PER + 1}. ${this.kills} enemies defeated`, unit: `of ${ROOMS} rooms` }; }
  msg() { if (this.pick) return `LEVEL ${this.lv}! Choosing: ${[...this.pick.m.keys()].map(i => this.P.get(i)?.p.name).join(', ')}`; if (this.noteT > 0) return this.note; const lv = `${Math.floor(this.idx / PER) + 1}-${this.idx % PER + 1}`; return this.open ? 'Clear! Run to the star' : this.bossRoom ? `${lv}: BOSS` : `${lv}: ${this.quota + this.foes.length > 10 ? 'fight!' : 'nearly clear'}`; }
  // Health is drawn over each head and sugar under the gem, so the top bar can stay still.
  hud() { return [[`Level ${this.lv}`, '', -1], ...this.all().map(a => [a.p.name, a.hp > 0 ? '' : 'down', a.slot])]; }
  pad(id) { const c = this.pick?.m.get(id), a = this.P.get(id); if (c) return { type: 'choice', q: this.lv, title: `Level ${this.lv}! Pick one`, opts: c.map(k => `${UP[k].n} ${(a.w[k] || 0) + 1}: ${UP[k].d[a.w[k] || 0]}`) }; if (this.pick) return { type: 'wait', title: 'Waiting for the others', sub: Object.entries(a.w).map(([k, v]) => `${UP[k].n} ${v}`).join(', ') }; return { type: 'twin', a: 'MOVE', b: 'AIM (or let it auto-fire)' }; }
  scene() { const L = this.L, o = [['r', 0, 0, W, H, L.a]]; for (let x = 0; x < 16; x++) for (let y = 0; y < 9; y++) if ((x + y) % 2) o.push(['r', x * 80, y * 80, 80, 80, L.b]); for (const [x, y, w, h] of [[0, 0, W, 24], [0, H - 20, W, 20], [0, 0, 20, H], [W - 20, 0, 20, 240], [W - 20, 420, 20, 240], ...this.walls]) o.push(['r', x + 5, y + 7, w, h, 'rgba(0,0,0,.3)'], ['r', x, y, w, h, L.w], ['r', x, y, w, 7, L.t]); return o; }
  orbs() { return this.all().filter(a => a.w.orbit && a.hp > 0).map(a => [a.id, W_.orbit.n[a.w.orbit - 1], W_.orbit.R[a.w.orbit - 1], a.slot, Math.round((this.clock * SPIN + a.slot) * 100) / 100, this.pick ? 0 : SPIN]); }
  objs() {
    const o = [[3, S.gem, 48, 42, 0, 34, 0, 0, Math.min(1, this.xp / this.need())]]; for (const g of this.gems) o.push([g.id, S.gem, g.x, g.y, 0, 20 + Math.min(16, g.v * 2), 0]); for (const i of this.items) o.push([i.id, S.glow, i.x, i.y, 0, 90, -1], [i.id + .5, S[i.k], i.x, i.y, 0, 44, 0]);
    for (const f of this.foes) { if (f.elite || f.wind > 0 || f.fuse > 0) o.push([f.id + .5, S.glow, f.x, f.y, 0, f.s * 2, -1]); o.push([f.id, S[f.k], f.x, f.y, Math.sin(f.wob * 2) * .12, f.s * (f.fuse > 0 ? 1.25 : 1), 0, 0, f.boss || f.elite ? f.hp / f.top : undefined]); }
    for (const a of this.all()) { o.push([a.id, S.elf, a.x, a.y, a.hp > 0 ? 0 : 1.5, 58 * a.face, a.slot, 1, a.hp > 0 ? a.hp / a.max : a.up / 2.5]); if (a.hurt > 0 && a.hp > 0) o.push([a.id + .5, S.ring, a.x, a.y, 0, 66, 0]); }
    for (const s of this.shots) o.push([s.id, s.cane ? S.cane : s.bad ? S.coal : S.snowball, s.x, s.y, s.cane ? s.age * 14 : 0, s.cane ? 46 : s.r * 2.2, 0]); if (this.open) o.push([2, S.star, W - 45, 330, 0, 60, 0]); return o;
  }
}
export default { id: 'dungeon', rec: 'dungeon2', name: 'Elf Dungeon', how: 'Four levels, a boss in each. Your weapons fire themselves: keep moving, collect sugar, and pick an upgrade each time the team levels up. Stand by a fallen friend to revive them.', coop: true, bots: 3, min: 1, est: 240, cls: ElfDungeon };
