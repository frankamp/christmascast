// Christmas Survivors: a co-op run. Weapons fire themselves, kills drop sugar, and when the team levels up
// everyone picks one of three upgrades on their phone while the fight is frozen.
import { Base, W, H, clamp, blank, register, BRISK } from './base.js';
import { Nav, hits } from './nav.js';
const S = register('elf', 'ginger', 'ghost', 'snowman', 'nut', 'cracker', 'grump', 'snowball', 'coal', 'cane', 'cookie', 'gold', 'present', 'ring', 'star', 'gem', 'orb', 'glow', 'gumdrop', 'flame', 'flake', 'drift', 'zap', 'stormball', 'shockdrop', 'icepop', 'icecane', 'firecane', 'cometball', 'iceball');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const LEVELS = [{ name: 'Snowy Halls', a: '#4d5f7d', b: '#546887', w: '#2c3850', t: '#eef6fd', foes: ['ginger', 'ginger', 'snowman'], boss: 'ginger' }, { name: 'Toy Factory', a: '#5d4a3a', b: '#66523f', w: '#33251b', t: '#ffcf6b', foes: ['ginger', 'ghost', 'cracker', 'snowman'], boss: 'snowman' },
  { name: 'Frozen Crypt', a: '#2e5560', b: '#335e6a', w: '#17323a', t: '#8fe9ff', foes: ['ghost', 'ghost', 'nut', 'snowman', 'cracker'], boss: 'nut' }, { name: 'Lost Letter Office', a: '#4a3550', b: '#533c5a', w: '#241529', t: '#ff9ecb', foes: ['ghost', 'cracker', 'ghost', 'nut', 'snowman'], boss: 'ghost' }, { name: "The Grump's Lair", a: '#3c2c48', b: '#443352', w: '#1f1428', t: '#a6e04a', foes: ['nut', 'ginger', 'cracker', 'ghost', 'snowman'], boss: 'grump' }];
export const PER = 3, ROOMS = LEVELS.length * PER;
const LAYOUTS = [[[400, 190, 60, 280], [820, 190, 60, 280]], [[300, 170, 200, 50], [780, 170, 200, 50], [300, 440, 200, 50], [780, 440, 200, 50]], [[560, 130, 160, 60], [560, 470, 160, 60], [330, 300, 60, 60], [890, 300, 60, 60]], [[590, 280, 100, 100], [300, 280, 60, 100], [920, 280, 60, 100]],
  [[250, 180, 60, 60], [500, 420, 60, 60], [720, 180, 60, 60], [970, 420, 60, 60]], [[360, 130, 50, 180], [360, 310, 170, 50], [870, 350, 50, 180], [750, 300, 170, 50]], [[480, 160, 320, 45], [480, 455, 320, 45], [260, 290, 45, 80], [975, 290, 45, 80]]];
const FOE = { ginger: { hp: 2, sp: 98, r: 22, s: 54 }, ghost: { hp: 1.6, sp: 128, r: 19, s: 48, fly: true }, snowman: { hp: 3, sp: 48, r: 25, s: 62 }, nut: { hp: 8, sp: 64, r: 28, s: 74, dmg: 2 }, cracker: { hp: 2.2, sp: 140, r: 20, s: 52 } };
// Every upgrade belongs to a family. Three and six ranks in one family give a bonus, two weapons at level 2 fuse by themselves,
// and the marks families leave on enemies react with each other no matter which player left them.
export const FAM = {
  frost: { n: 'Frost', c: '#6fd3ff', b: ['frost hits chill', '+25% against chilled'] },
  spark: { n: 'Spark', c: '#ffe14d', b: ['hits can arc', 'arcs twice as often'] },
  sweet: { n: 'Sweet', c: '#ff8fc7', b: ['sugar heals you', '+1 cane, +1 gumdrop'] },
  hearth: { n: 'Hearth', c: '#ff9a4d', b: ['hits set fires', 'burning enemies burst'] },
};
export const UP = {
  snowball: { f: 'frost', n: 'Snowballs', d: ['aimed throws', 'harder', 'two at once', 'harder', 'three, and they pierce'] },
  nova: { f: 'frost', n: 'Frost burst', d: ['a freezing ring', 'wider', 'harder', 'faster', 'huge and brutal'] },
  boots: { f: 'frost', n: 'Ice skates', d: ['move faster', 'move faster', 'move faster'], p: true },
  chain: { f: 'spark', n: 'Fairy lightning', d: ['zaps jump between enemies', 'more jumps', 'harder', 'faster, more jumps', 'jumps seven times'] },
  orbit: { f: 'spark', n: 'Bauble ring', d: ['baubles circle you', 'a third bauble', 'wider and harder', 'a fourth bauble', 'five heavy baubles'] },
  haste: { f: 'spark', n: 'Sugar rush', d: ['fire 8% faster', 'fire 8% faster', 'fire 8% faster'], p: true },
  cane: { f: 'sweet', n: 'Candy boomerang', d: ['flies out and back', 'harder', 'two canes', 'harder', 'three canes'] },
  gumdrop: { f: 'sweet', n: 'Gumdrop mines', d: ['sticky mines that explode', 'harder', 'two at once', 'bigger blasts', 'three huge blasts'] },
  magnet: { f: 'sweet', n: 'Sweet tooth', d: ['collect from further away', 'even further'], p: true },
  ember: { f: 'hearth', n: 'Cinder trail', d: ['leave fire where you walk', 'burns harder', 'bigger flames', 'burns longer', 'a roaring trail'] },
  might: { f: 'hearth', n: 'Mulled might', d: ['+12% damage', '+12% damage', '+12% damage'], p: true },
  heart: { f: 'hearth', n: 'Big heart', d: ['+2 health', '+2 health', '+2 health'], p: true },
};
const ICON = { snowball: 'snowball', nova: 'flake', chain: 'zap', orbit: 'orb', cane: 'cane', gumdrop: 'gumdrop', ember: 'flame', boots: '⛸️', haste: '⏩', magnet: '🧲', might: '💪', heart: '❤️' }; // sprites, or for the plain boosts a character
export const FUSE = { // each weapon can fuse with two others. pic: what it becomes, on: the weapon that changes its look
  storm: { on: 'snowball', pic: 'stormball', of: ['snowball', 'chain'], n: 'Storm snowballs', d: 'snowballs zap two more enemies' }, blizzard: { on: 'cane', pic: 'icecane', of: ['cane', 'snowball'], n: 'Candy blizzard', d: 'canes throw snowballs as they fly' },
  halo: { on: 'orbit', pic: 'iceball', of: ['nova', 'orbit'], n: 'Frozen halo', d: 'every bauble turns to ice and bursts with frost' }, pops: { on: 'gumdrop', pic: 'icepop', of: ['gumdrop', 'nova'], n: 'Ice pops', d: 'gumdrops burst into ice and freeze a wide area' },
  shock: { on: 'gumdrop', pic: 'shockdrop', of: ['chain', 'gumdrop'], n: 'Shock drops', d: 'gumdrops burst into a star of lightning' }, flame: { on: 'cane', pic: 'firecane', of: ['cane', 'ember'], n: 'Flaming canes', d: 'canes burn and leave a trail of fire' },
  comet: { on: 'orbit', pic: 'cometball', of: ['orbit', 'ember'], n: 'Comet ring', d: 'baubles turn into fireballs that set enemies alight' },
};
const NAME = { ginger: 'a gingerbread man', ghost: 'a ghost', snowman: 'a snowman', nut: 'a nutcracker', cracker: 'an exploding cracker', grump: 'the Grump', coal: 'a lump of coal' }, PLAIN = ic => /[^a-z]/.test(ic), GALE = 900, CRASH = .9, FUSE_AT = 2, PICK = 10;
const W_ = { // weapon numbers by level
  snowball: { cd: .5, n: [1, 1, 2, 2, 3], dmg: [1, 1.4, 1.4, 1.8, 2] }, orbit: { n: [2, 3, 3, 4, 5], R: [78, 84, 98, 104, 112], dmg: [.7, .75, 1.1, 1.2, 1.7] },
  chain: { cd: [1.9, 1.8, 1.7, 1.45, 1.3], n: [3, 4, 4, 5, 7], dmg: [1.1, 1.2, 1.7, 1.8, 2.2] }, cane: { cd: [2.2, 2.1, 2, 1.9, 1.7], n: [1, 1, 2, 2, 3], dmg: [1, 1.5, 1.4, 1.9, 2.1] }, nova: { cd: [3.2, 3.1, 3, 2.5, 2.3], R: [105, 130, 138, 145, 180], dmg: [.8, .9, 1.4, 1.5, 2.1] },
  gumdrop: { cd: [2.6, 2.5, 2.4, 2.3, 2.1], n: [1, 1, 2, 2, 3], R: [80, 85, 90, 110, 125], dmg: [2, 2.8, 2.8, 3.2, 3.8] }, ember: { cd: .45, life: [1.8, 1.8, 2, 2.8, 3], R: [34, 36, 46, 48, 56], dmg: [.55, .8, .9, 1.1, 1.6] },
};
// Difficulty in one place: enemy health growth per room (late growth is steeper for big teams, whose upgrades feed each other), alone: how much of it a single player meets, boss health, how much bosses summon, crowd size.
export const TUNE = { grow: .36, late: .04, lateEach: .009, alone: .91, bossBase: 30, bossGrow: 22, bossLate: .4, summon: 1, crowd: 1, xp: 18, xpEach: 4, solo: .95, bossXp: 2.5, apart: 1, room: 110, grump: 1.3, grumpFew: 8.5, helpers: 1.4, team: .05, teamEach: .5 }; // xp, xpEach: sugar needed for a level, and how much more each time; bossXp: sugar in each of the 8 bursts a boss drops; team: extra damage for everyone per level, plus teamEach shared between the players, so that rarer levels do not make the game harder
const WALL = 2000, WALL_V = 2100, SWEEP = .95, SWAP = SWEEP + (150 + W + (WALL - W) / 2) / WALL_V; // the sweeping snow: how wide, how fast, when it starts, and when it hides everything
const SPIN = 2.6; // orbit speed: picture.js draws the circling baubles from the same clock

export class ChristmasSurvivors extends Base {
  setup() { this.room = 0; this.lv = 1; this.xp = 0; this.kills = 0; this.note = ''; this.noteT = 0; this.clock = 0; this.pick = null; this.trip = null; this.shots = []; this.foes = []; this.gems = []; this.items = []; this.fires = []; this.bits = []; this.gales = []; this.pops = 0; this.call = null; this.calls = 0; }
  init() { return { x: 110, y: this.r(200, 460), vx: 0, vy: 0, hp: 6, max: 6, hurt: 1, up: 0, face: 1, cd: {}, w: { snowball: 1 }, fu: {}, look: {}, show: [], fam: { frost: 1, spark: 0, sweet: 0, hearth: 0 }, sug: 0, dx: 1, dy: 0, sp: 0, dead: 0 }; }
  begin() { this.next(); }
  get power() { return 1 + (this.lv - 1) * (TUNE.team + TUNE.teamEach / Math.max(1, this.P.size)); }
  get crew() { return .5 + .45 * Math.max(1, this.P.size); } // how much more of everything a bigger team meets
  need() { return Math.round((TUNE.xp + this.lv * TUNE.xpEach) * this.crew * (this.P.size < 2 ? TUNE.solo : 1) * (this.lv < 2 ? .85 : 1)); }
  shout(big, sub, t = 1.8) { this.call = { id: `S${++this.calls}`, live: true, high: true, big, sub, t: null, who: [], left: t }; } // big words over the running fight
  say(s, t = 2.5) { this.note = s; this.noteT = t; }
  ev(...e) { if (this.e.length < 9) this.e.push(e); } // a big crowd can produce hundreds of hits a second; the TV only needs a taste
  get idx() { return this.room - 1; } get hard() { return this.idx * 11 / (ROOMS - 1); } // hard: how far into the run, from 0 to 11, however many rooms there are
  get L() { return LEVELS[Math.min(LEVELS.length - 1, Math.floor(this.idx / PER))]; } get bossRoom() { return this.idx % PER === PER - 1; }
  next() {
    this.room++; this.key = String(this.room); this.jot(`room ${this.room} starts`); const l = this.all(), n = Math.max(1, l.length), i = this.idx, e = this.hard;
    let k; do k = Math.floor(this.rand() * LAYOUTS.length); while (k === this.lay); this.lay = k; this.walls = this.bossRoom ? [] : LAYOUTS[k]; this.nav = new Nav(this.walls);
    this.shots = []; this.items = []; this.gems = []; this.foes = []; this.fires = []; this.bits = []; this.gales = []; this.open = 0; this.st = 0; this.fieldT = 0;
    this.quota = this.bossRoom ? 0 : Math.round((14 + e * 3) * TUNE.crowd * (.5 + .45 * n)); this.total = this.quota; this.cap = Math.min(55, Math.round((8 + e * 1.7) * (.55 + .4 * n))); this.sT = 1.2;
    l.forEach((a, j) => { Object.assign(a, { x: 80 + j % 2 * 45, y: 330 + (j - (n - 1) / 2) * 40, vx: 0, vy: 0, hurt: 1.5, up: 0 }); if (a.hp <= 0) a.hp = 2; });
    this.call = null; if (this.bossRoom) this.spawn(this.L.boss, true);
    this.noteT = 0; if (i % PER === 0) this.say(`Level ${Math.floor(i / PER) + 1}: ${this.L.name}`, 4);
  }
  spawn(k, boss, near) {
    const F = FOE[k] || { hp: 9, sp: 78, r: 30, s: 80 }, i = this.hard, n = Math.max(1, this.P.size), up = this.all().filter(a => a.hp > 0); let x, y, t = 0;
    if (boss) { x = 1000; y = 330; } else if (near) { x = clamp(near.x + this.r(-90, 90), 50, W - 50); y = clamp(near.y + this.r(-90, 90), 60, H - 50); }
    else do { const e = this.rand(); if (e < .5) { x = W - 50; y = this.r(70, H - 60); } else { x = this.r(300, W - 60); y = e < .75 ? 60 : H - 50; } } while (t++ < 40 && (up.some(a => dist(a, { x, y }) < 260) || hits(x, y, 34, this.walls)));
    const elite = !boss && !near && this.rand() < .02 + i * .006, m = (1 + i * TUNE.grow + i * i * (TUNE.late + TUNE.lateEach * n)) * (elite ? 5 : 1) * (n < 2 ? TUNE.alone : 1), hp = boss ? (TUNE.bossBase + TUNE.bossGrow * i + TUNE.bossLate * n * i * i) * (.45 + .55 * n) * (n < 2 ? TUNE.alone : 1) * (k === 'grump' ? TUNE.grump + TUNE.grumpFew / n : 1) : F.hp * m;
    this.foes.push({ id: this.nid++, k, boss: !!boss, elite, x, y, vx: 0, vy: 0, hp, top: hp, sp: boss ? 70 + i * 2 : (F.sp + i * 2.6) * (elite ? .85 : 1), r: boss ? 58 : F.r * (elite ? 1.4 : 1), s: boss ? 165 : F.s * (elite ? 1.5 : 1), dmg: boss ? (i > 5 ? 2 : 1) : F.dmg || 1, fly: F.fly || boss, cd: this.r(1, 2.5), wob: this.r(0, 6), slow: 0, burn: 0, bd: 0, bt: 0, by: null, stage: 1, guard: 0, helper: false, steam: -1, lit: 0, orb: 0, act: 0, fuse: 0, sweet: boss ? 8 : 0, in: blank(), side: this.rand() < .5 ? 1 : -1 });
  }
  // by: what did it, so that the end of a run can say so
  hit(a, n = 1, by = 'coal') { if (a.hurt > 0 || a.hp <= 0) return; a.by = NAME[by] || by; a.hp = Math.max(0, a.hp - n); a.hurt = .85; if (a.hp <= 0) this.jot(a.p.name, 'went down, hit by', a.by); else if (a.hp === 1) { this.jot(a.p.name, 'has 1 health left, hit by', a.by); if (!a.bot) this.say(`${a.p.name} has 1 health left!`, 3); } this.e.push([a.hp > 0 ? 'h' : 'x', a.x, a.y, a.slot]); if (a.hp <= 0) this.say(`${a.p.name} is down! Stand close to revive`); }
  // One player's hit on one enemy: family bonuses, then reactions with whatever the enemy is already covered in.
  strike(a, f, d, fam, kx = 0, ky = 0) {
    if (f.hp <= 0) return; const s = a.fam, cold = f.slow > 0, hot = f.burn > 0;
    if (cold && s.frost >= 6) d *= 1.25;
    if (cold && fam === 'spark') { d *= 1.6; this.ev('g', f.x, f.y, 0); } // frost + spark: shatter
    if ((hot && fam === 'frost') || (cold && fam === 'hearth')) { // frost + fire: a burst of steam
      if (f.steam < this.clock) { f.steam = this.clock + 1.5; f.slow = f.burn = 0; this.ev('N', f.x, f.y, 95); for (const o of this.foes) if (o !== f && dist(o, f) < 95 + o.r) this.wound(o, d * 1.2); d *= 1.6; }
    } else {
      if (fam === 'frost' && s.frost >= 3) f.slow = Math.max(f.slow, 1);
      if (fam === 'hearth' || s.hearth >= 3) this.ignite(a, f, d * (fam === 'hearth' ? .5 : .25));
    }
    this.wound(f, d, kx, ky);
    if (s.spark >= 3 && fam !== 'arc' && this.rand() < (s.spark >= 6 ? .24 : .12)) this.zap(a, f, 1, d * .6, 'arc', f);
  }
  ignite(a, f, d) { f.burn = 2; f.bd = Math.max(f.bd, d); f.by = a; }
  zap(a, from, n, dmg, fam, skip) { // lightning from a point, jumping to the nearest enemy it has not touched
    const seen = new Set([skip]), p = [Math.round(from.x), Math.round(from.y)]; let at = from;
    for (let i = 0; i < n; i++) { let b = null, bd = 175; for (const f of this.foes) { if (f.hp <= 0 || seen.has(f)) continue; const q = dist(f, at); if (q < bd) { bd = q; b = f; } } if (!b) break; seen.add(b); p.push(Math.round(b.x), Math.round(b.y)); this.strike(a, b, dmg * Math.pow(.92, i), fam); at = b; }
    if (p.length > 2) this.ev('L', p);
  }
  frost(a, x, y, R, dmg, chill) { this.ev('N', x, y, R); for (const f of this.foes) { const z = Math.hypot(f.x - x, f.y - y); if (z >= R + f.r) continue; this.strike(a, f, dmg, 'frost', (f.x - x) / (z || 1) * 170, (f.y - y) / (z || 1) * 170); f.slow = Math.max(f.slow, chill); } }
  fire(a, x, y, v, k = 1) { if (this.fires.length >= 40) this.fires.shift(); const g = W_.ember; this.fires.push({ id: this.nid++, x, y, own: a, t: g.life[v] * k, r: g.R[v], d: g.dmg[v] * (1 + (a.w.might || 0) * .12) * this.power, w: this.r(0, 6) }); }
  blast(s) {
    const a = s.own; this.ev('x', s.x, s.y, 0); this.ev('N', s.x, s.y, s.R);
    for (const f of this.foes) { const z = dist(f, s); if (z >= s.R + f.r) continue; this.strike(a, f, s.dmg, 'sweet', (f.x - s.x) / (z || 1) * 200, (f.y - s.y) / (z || 1) * 200); }
    if (a.fu.pops) { this.frost(a, s.x, s.y, s.R * 1.4, s.dmg * .4, 2.2); this.scatter(S.flake, s.x, s.y, 7, s.R * 2.6); }
    if (a.fu.shock) { const p = []; for (let i = 0; i < 6; i++) p.push(Math.round(s.x + Math.sin(i * 2.513) * s.R), Math.round(s.y - Math.cos(i * 2.513) * s.R)); this.ev('L', p); this.zap(a, s, 5, s.dmg * .7, 'spark'); } // a five-pointed star, then the jumps
  }
  // The Grump fights in three stages. However hard he is hit, he always stops at the edge of each one.
  turn(f) {
    f.stage++; f.wind = f.rush = f.spin = f.act = 0; f.cd = 1.6; this.shots = this.shots.filter(s => !s.bad); this.ev('N', f.x, f.y, 330); this.jot(`the Grump, stage ${f.stage}`); const n = Math.max(1, this.P.size);
    for (let i = 0; i < 1 + Math.ceil(n / 2); i++) { const q = i * 2.4; this.items.push({ id: this.nid++, k: 'cookie', x: clamp(f.x + Math.cos(q) * 170, 60, W - 60), y: clamp(f.y + Math.sin(q) * 170, 70, H - 60) }); }
    if (f.stage === 2) {
      this.shout('HE CALLS FOR HELP!', 'Beat his helpers to break the shield'); f.guard = 25; for (const s of [330, 294, 262]) this.e.push(['n', s, 0, 0]);
      for (let i = 0; i < Math.max(2, Math.round((1 + n * .75) * TUNE.helpers)); i++) { this.spawn(i % 3 === 2 ? 'cracker' : i % 2 ? 'ghost' : 'nut', false, f); this.foes.at(-1).helper = true; }
    } else { this.shout('HE IS FURIOUS!', 'One last push'); for (const s of [262, 330, 262, 392]) this.e.push(['n', s, 0, 0]); }
  }
  scatter(k, x, y, n, v) { for (let i = 0; i < n && this.bits.length < 28; i++) { const q = i * 6.283 / n + this.rand(); this.bits.push({ id: this.nid++, k, x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, t: .55 }); } } // little pictures flying out, only for show
  wound(f, d, kx = 0, ky = 0) { // hurt an enemy, with a shove
    if (f.hp <= 0 || f.guard > 0) return; f.hp -= d; if (f.k === 'grump' && f.stage < 3 && f.hp <= f.top * (3 - f.stage) / 3) { f.hp = f.top * (3 - f.stage) / 3; this.turn(f); } const k = f.boss ? 0 : f.k === 'nut' ? .4 : 1; f.vx += kx * k; f.vy += ky * k;
    if (f.boss) for (const at = Math.max(0, f.hp) / f.top; f.sweet > 0 && at < f.sweet / 9; f.sweet--) this.sugar(clamp(f.x + this.r(-90, 90), 35, W - 35), clamp(f.y + this.r(-90, 90), 45, H - 35), Math.round(TUNE.bossXp * this.crew)); // a boss loses sugar all through the fight
    if (f.hp > 0) { if (this.rand() < .25) this.ev('h', f.x, f.y, 0); return; }
    this.kills++; this.ev('k', f.x, f.y, 0); if (f.k === 'grump') { this.fell = { x: f.x, y: f.y }; this.ev('N', f.x, f.y, 500); for (const o of this.foes) if (o !== f && o.hp > 0) { o.hp = 0; this.ev('k', o.x, o.y, 0); } } // his helpers go with him
    if (f.burn > 0 && f.by?.fam.hearth >= 6 && this.pops < 4) { this.pops++; this.ev('N', f.x, f.y, 80); for (const o of this.foes) if (o !== f && dist(o, f) < 80 + o.r) this.wound(o, f.bd * 3); }
    this.sugar(clamp(f.x, 35, W - 35), clamp(f.y, 45, H - 35), f.boss ? 6 : f.elite ? 6 : f.k === 'nut' ? 3 : 1);
    const q = this.rand(), k2 = f.elite ? 'present' : q < .022 ? 'cookie' : q < .028 ? 'present' : q < .036 ? 'gold' : null; if (k2) this.items.push({ id: this.nid++, k: k2, x: clamp(f.x, 40, W - 40), y: clamp(f.y, 50, H - 40) });
  }
  sugar(x, y, v) { if (this.gems.length < 26) this.gems.push({ id: this.nid++, x, y, v }); else this.gems[Math.floor(this.rand() * 26)].v += v; }
  grab(a, i) {
    if (i.k === 'cookie') { a.hp = Math.min(a.max, a.hp + 2); this.say(`${a.p.name} ate a cookie: +2 health`); }
    if (i.k === 'gold') { for (const g of this.gems) g.pull = a; this.say(`${a.p.name} called in all the sugar`); }
    if (i.k === 'present') { this.gales.push({ x: a.x, y: a.y, R: 20, hit: new Set(), n: 0, by: a.p.name }); this.e.push(['N', a.x, a.y, 200]); this.say(`${a.p.name} opened a blizzard!`, 3); }
    this.e.push(['G', i.x, i.y, a.slot]);
  }
  // A blizzard from a present: a wall of snow that rolls out over the whole room and hits each enemy as it gets there.
  gale(w, dt) {
    w.R += GALE * dt; for (const f of this.foes) if (f.hp > 0 && !w.hit.has(f) && dist(f, w) < w.R) { w.hit.add(f); f.slow = 3; const d = dist(f, w) || 1; this.wound(f, 3 + this.hard * 1.1, (f.x - w.x) / d * 260, (f.y - w.y) / d * 260); if (f.hp <= 0) w.n++; }
    this.shots = this.shots.filter(s => !s.bad || dist(s, w) > w.R); if (w.R < 1300) return true; this.jot(`${w.by}'s blizzard beat ${w.n} of ${w.hit.size} enemies`); return false;
  }
  // --- levelling up ---
  choices(a) {
    const guns = Object.keys(a.w).filter(k => !UP[k].p).length, l = Object.keys(UP).filter(k => (a.w[k] || 0) < UP[k].d.length && (a.w[k] || UP[k].p || guns < 4));
    const o = this.shuffle(l), gun = o.filter(k => !UP[k].p), fuse = o.filter(k => this.makes(a, k)).slice(0, 1); // a card that completes a fusion always comes up
    if (gun.length && !o.slice(0, 3 - fuse.length).some(k => !UP[k].p)) o.unshift(gun[0]); return [...new Set([...fuse, ...o])].slice(0, 3);
  }
  makes(a, k) { return Object.keys(FUSE).find(z => !a.fu[z] && FUSE[z].of.includes(k) && (a.w[k] || 0) === FUSE_AT - 1 && a.w[FUSE[z].of.find(q => q !== k)] >= FUSE_AT); } // the fusion this card completes
  // Everything an upgrade card shows. It has to be understood at a glance, so it is pictures and dots, with very few words.
  card(a, k) {
    const f = UP[k].f, F = FAM[f], n = a.fam[f] + 1, lv = (a.w[k] || 0) + 1, now = this.makes(a, k), goal = n <= 3 ? 3 : 6;
    return { n: UP[k].n, ic: ICON[k], lv, max: UP[k].d.length, d: UP[k].d[lv - 1], c: F.c, fam: n > 6 ? null : [F.n, n, goal, n === goal ? F.b[goal / 3 - 1] : ''], now: now ? [FUSE[now].n, FUSE[now].d] : null,
      fu: Object.keys(FUSE).filter(z => FUSE[z].of.includes(k)).map(z => { const o = FUSE[z].of.find(q => q !== k); return { ic: ICON[o], lv: a.w[o] || 0, to: FUSE[z].pic, n: FUSE[z].n, got: !!a.fu[z], now: z === now }; }).sort((p, q) => q.now - p.now || q.lv - p.lv) };
  }
  best(a, c) { return c.find(k => this.makes(a, k)) || c.find(k => a.w[k] && !UP[k].p) || c.find(k => !UP[k].p) || c[0]; }
  levelUp() {
    this.xp -= this.need(); this.lv++; this.jot(`team level ${this.lv}`); this.pick = { t: PICK, m: new Map(), got: [] };
    for (const a of this.all()) { const c = this.choices(a); if (!c.length) continue; if (a.bot) this.gain(a, this.best(a, c)); else this.pick.m.set(a.id, c); }
    for (const f of [392, 523, 659, 784]) this.e.push(['n', f, 0, 0]); if (!this.pick.m.size) this.pick = null;
  }
  gain(a, k) {
    this.jot(a.p.name, 'took', UP[k].n, (a.w[k] || 0) + 1, this.pick?.m.has(a.id) ? `(offered ${this.pick.m.get(a.id).map(q => UP[q].n).join(', ')})` : '');
    const z = this.makes(a, k); this.pick?.got.push([a.p.name, a.slot, z ? `FUSION: ${FUSE[z].n}!` : `${UP[k].n} ${(a.w[k] || 0) + 1}`]); a.hurt = Math.max(a.hurt, 1.2);
    a.w[k] = (a.w[k] || 0) + 1; const f = UP[k].f, n = ++a.fam[f]; if (n === 3 || n === 6) this.say(`${a.p.name}: ${FAM[f].n} bonus, ${FAM[f].b[n / 3 - 1]}`, 4);
    for (const z of Object.keys(FUSE)) if (!a.fu[z] && FUSE[z].of.includes(k) && FUSE[z].of.every(q => a.w[q] >= FUSE_AT)) this.fuse(a, z);
    if (k === 'heart') { a.max += 2; a.hp += a.hp > 0 ? 2 : 0; }
  }
  fuse(a, z) { this.jot(a.p.name, 'made', FUSE[z].n); a.fu[z] = 1; (a.look[FUSE[z].on] ||= []).push(S[FUSE[z].pic]); a.show.push({ z, t: 0 }); this.say(`${a.p.name} made ${FUSE[z].n}: ${FUSE[z].d}`, 5); }
  // The moment of fusing, over the elf's head: the two weapons circle in, crash, and the new one hangs there for a second.
  showing(a, dt) { const h = a.show[0], was = h.t; h.t += dt; if (was < CRASH && h.t >= CRASH) { this.e.push(['N', a.x, a.y - 70, 90], ['G', a.x, a.y - 70, a.slot]); for (const f of [523, 784, 1047]) this.e.push(['n', f, 0, 0]); } if (h.t > CRASH + 1.3) a.show.shift(); }
  act(id, m) { const a = this.P.get(id), c = this.pick?.m.get(id); if (!a || !c || this.pick.t > PICK - .7 || !c[m.c]) return; this.gain(a, c[m.c]); this.pick.m.delete(id); } // the short wait stops a thumb that was already down from choosing
  remove(id) { super.remove(id); this.pick?.m.delete(id); }
  // --- the fight ---
  step(dt) {
    if (this.pick) { this.pick.t -= dt; if (this.pick.t <= 0) for (const [id, c] of this.pick.m) { const a = this.P.get(id); this.gain(a, this.best(a, c)); } if (this.pick.t <= 0 || !this.pick.m.size) this.pick = null; return; }
    if (this.call && (this.call.left -= dt) <= 0) this.call = null; this.clock += dt; if (this.trip) return this.travel(dt); this.st += dt; this.pops = 0; this.noteT -= dt; const l = this.all(), up = l.filter(a => a.hp > 0);
    if (l.length && !up.length) { // everyone is down: stay on the scene long enough to see it and read why
      if (!this.lost) { this.lost = .01; const a = l.find(a => a.hurt > 0 && !a.bot) || l.find(a => !a.bot) || l[0]; this.last = `${a.p.name} was hit by ${a.by}`; this.jot('everyone is down,', this.quota + this.foes.length, 'enemies left'); for (const f of [392, 330, 262]) this.e.push(['n', f, 0, 0]); }
      if ((this.lost += dt) > 4) this.done = true; return;
    }
    if ((this.fieldT -= dt) <= 0) { this.fieldT = .25; this.field = this.nav.field(up); }
    if (this.quota > 0 && (this.sT -= dt) <= 0) { this.sT = 26 / this.total * this.r(.6, 1.4); const n = this.st < 2 ? 4 : 1 + (this.rand() < .3 ? 2 : 0); for (let i = 0; i < n && this.quota > 0 && this.foes.length < this.cap; i++) { this.quota--; const f = this.L.foes; this.spawn(f[Math.floor(this.rand() * f.length)]); } }
    for (const a of l) { if (a.show.length) this.showing(a, dt); this.player(a, up, dt); }
    this.bits = this.bits.filter(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .93; b.vy *= .93; return (b.t -= dt) > 0; });
    for (const f of this.foes) if (f.hp > 0) this.foe(f, up, dt);
    for (const f of this.foes) if (f.hp > 0 && f.burn > 0) { f.burn -= dt; if ((f.bt -= dt) <= 0) { f.bt = .5; this.wound(f, f.bd * .5); } if (f.burn <= 0) f.bd = 0; }
    this.fires = this.fires.filter(q => { for (const f of this.foes) if (f.hp > 0 && f.lit < this.clock && dist(f, q) < q.r + f.r) { f.lit = this.clock + .4; this.strike(q.own, f, q.d, 'hearth'); } return (q.t -= dt) > 0; });
    this.gales = this.gales.filter(w => this.gale(w, dt)); this.crowd(); this.fly(up, dt); this.foes = this.foes.filter(f => f.hp > 0);
    for (const g of this.gems) if (g.pull) { const d = dist(g, g.pull) || 1, v = Math.min(d, (this.open ? 1500 : 620) * dt); g.x += (g.pull.x - g.x) / d * v; g.y += (g.pull.y - g.y) / d * v; if (d < 26) { g.got = true; this.xp += g.v; const a = g.pull; if (a.fam.sweet >= 3 && (a.sug += g.v) >= 18) { a.sug = 0; if (a.hp > 0) a.hp = Math.min(a.max, a.hp + 1); } } }
    this.gems = this.gems.filter(g => !g.got);
    if (!this.foes.length && !this.quota) {
      if (!this.open) { // the room is clear: friends get up, everyone heals, and what is lying around comes to them
        this.open = .01; this.shots = []; this.call = null; if (this.room >= ROOMS) for (const k of [S.present, S.star, S.cookie, S.gold]) this.scatter(k, this.fell?.x ?? W / 2, this.fell?.y ?? 330, 7, 380 + k % 3 * 120); this.jot('room clear,', l.map(a => `${a.p.name} ${a.hp}/${a.max}`).join(', ')); this.say(this.room >= ROOMS ? 'The Grump is beaten!' : this.bossRoom ? 'Boss beaten! Everyone heals' : 'Room clear!', 3);
        for (const a of l) if (a.hp <= 0) { a.hp = 2; a.up = 0; up.push(a); } else a.hp = Math.min(a.max, a.hp + (this.bossRoom || this.room === ROOMS - 1 ? 3 : 1)); // a breather before the Grump
        for (const i of this.items.filter(i => i.k === 'cookie')) { const a = up.reduce((p, q) => q.hp - q.max < p.hp - p.max ? q : p); a.hp = Math.min(a.max, a.hp + 2); this.e.push(['G', a.x, a.y, a.slot]); } this.items = [];
        for (const a of up) this.e.push(['G', a.x, a.y, a.slot]); for (const f of [523, 659, 784, 1047]) this.e.push(['n', f, 0, 0]);
      }
      for (const g of this.gems) g.pull ||= up.reduce((p, q) => dist(q, g) < dist(p, g) ? q : p);
      this.open += dt; if (this.room >= ROOMS) { if (this.open > 4) { this.won = true; this.done = true; } } else if (this.xp < this.need() && this.open > (this.gems.length ? 2.4 : 1.6)) this.leave();
    }
    if (this.xp >= this.need() && !(this.open && this.room >= ROOMS)) this.levelUp(); // nothing left to choose once the Grump is beaten
  }
  // --- from room to room ---
  // Nobody has to find the way: the elves run out of the door, a wall of snow sweeps the old room away, and they run into the next.
  leave() { for (const g of this.gems) this.xp += g.v; this.gems = []; this.fires = []; this.shots = []; this.bits = []; this.gales = []; this.trip = { t: 0, hold: 0, moved: false, way: this.nav.field([{ x: W - 60, y: 330 }]) }; }
  travel(dt) {
    const T = this.trip, l = this.all(); if (T.hold > 0) { T.hold -= dt; return; } T.t += dt;
    if (!T.moved) for (const a of l) {
      const to = { x: W - 60, y: 330 + (a.slot % 5 - 2) * 26 }, out = a.x > W - 95, v = Math.max(340, dist(a, to) / Math.max(.25, 1.2 - T.t)), [x, y] = out ? [1, 0] : this.nav.toward(T.way, a, to), m = Math.hypot(x, y) || 1;
      a.x = Math.min(W + 90, a.x + x / m * v * dt); a.y += y / m * v * dt; a.face = 1; a.hurt = 0; if (!out) this.out(a, 22);
    } else for (const a of l) { a.x = Math.min(a.home, a.x + 270 * dt); a.face = 1; }
    if (!T.moved && T.t >= SWAP) { T.moved = true; this.next(); for (const a of l) { a.home = a.x; a.x -= 200; a.hurt = 0; } if (this.idx % PER === 0) { T.hold = 2.3; for (const f of [392, 494, 587, 784]) this.e.push(['n', f, 0, 0]); } }
    if (T.t >= SWAP + 1.3) { for (const a of l) { a.x = a.home ?? a.x; a.hurt = 1.5; } this.trip = null; }
  }
  wall(o) { // the snow: big snowballs along both edges, solid white between them
    const x = W + 150 - (this.trip.t - SWEEP) * WALL_V; if (this.trip.t < SWEEP) return;
    for (const [e, at] of [[0, x], [1, x + WALL]]) if (at > -160 && at < W + 160) for (let i = 0; i < 6; i++) o.push([910 + e * 10 + i, S.snowball, at + [0, 34, -18, 26, -30, 12][i], 20 + i * 126, 0, 190 + i % 3 * 24, 0]);
    for (let i = 0; i < 3; i++) { const at = x + 370 + i * (WALL - 740) / 2; if (at > -380 && at < W + 380) o.push([930 + i, S.drift, at, 330, 0, 760, 0]); }
  }
  player(a, up, dt) {
    a.hurt = Math.max(0, a.hurt - dt);
    if (a.hp <= 0) { const h = up.some(o => o.hp > 0 && dist(o, a) < 62); a.up = h ? a.up + dt : Math.max(0, a.up - dt); if (a.up > 2.5) { this.jot(a.p.name, 'is back up'); a.hp = 2; a.up = 0; a.hurt = 1.8; this.e.push(['G', a.x, a.y, a.slot]); } return; }
    if (a.bot) this.think(a, up, dt);
    this.drive(a, 205 + (a.w.boots || 0) * 22, BRISK, dt); a.x = clamp(a.x, 38, W - 38); a.y = clamp(a.y, 45, H - 38); this.out(a, 22);
    const reach = 75 + (a.w.magnet || 0) * 55; for (const g of this.gems) if (!g.pull && dist(g, a) < reach) g.pull = a;
    this.items = this.items.filter(i => { if (dist(i, a) > 46) return true; this.grab(a, i); return false; });
    const d = (1 + (a.w.might || 0) * .12) * this.power, fast = 1 + (a.w.haste || 0) * .08, w = a.w, can = (k, cd) => { a.cd[k] = (a.cd[k] ?? .5) - dt * fast; if (a.cd[k] > 0) return false; a.cd[k] = cd; return true; };
    const aimed = Math.hypot(a.in.ax, a.in.ay) > .35; let q = aimed ? Math.atan2(a.in.ay, a.in.ax) : null; const t = this.target(a, 420); if (q === null && t) q = Math.atan2(t.y - a.y, t.x - a.x);
    if (q !== null) a.face = Math.cos(q) < 0 ? -1 : 1; const add = o => { if (this.shots.length < 110) this.shots.push({ id: this.nid++, x: a.x, y: a.y, own: a, ...o }); };
    if (q !== null && can('snowball', W_.snowball.cd)) { const g = W_.snowball, v = w.snowball - 1; for (let i = 0; i < g.n[v]; i++) { const z = q + (i - (g.n[v] - 1) / 2) * .17; add({ vx: Math.cos(z) * 520, vy: Math.sin(z) * 520, life: .85, r: 9, dmg: g.dmg[v] * d, pierce: v === 4 ? 2 : 0 }); } }
    if (w.cane && t && can('cane', W_.cane.cd[w.cane - 1])) { const g = W_.cane, v = w.cane - 1, n = g.n[v] + (a.fam.sweet >= 6 ? 1 : 0), z0 = Math.atan2(t.y - a.y, t.x - a.x); for (let i = 0; i < n; i++) { const z = z0 + i * 6.283 / n; add({ cane: true, vx: Math.cos(z) * 430, vy: Math.sin(z) * 430, life: 2.4, r: 20, dmg: g.dmg[v] * d, pierce: 99, age: 0 }); } }
    if (w.nova && this.foes.length && can('nova', W_.nova.cd[w.nova - 1])) { const g = W_.nova, v = w.nova - 1; this.frost(a, a.x, a.y, g.R[v], g.dmg[v] * d, 1.3); if (a.fu.halo && w.orbit) for (const o of this.baubles(a)) this.frost(a, o.x, o.y, 70, g.dmg[v] * d * .5, 1.3); }
    if (w.chain && t && dist(t, a) < 330 && can('chain', W_.chain.cd[w.chain - 1])) { const g = W_.chain, v = w.chain - 1, q = [Math.round(a.x), Math.round(a.y), Math.round(t.x), Math.round(t.y)]; this.ev('L', q); const from = { x: t.x, y: t.y }; this.strike(a, t, g.dmg[v] * d, 'spark'); this.zap(a, from, g.n[v] - 1, g.dmg[v] * d * .92, 'spark', t); }
    if (w.gumdrop && t && can('gumdrop', W_.gumdrop.cd[w.gumdrop - 1])) { const g = W_.gumdrop, v = w.gumdrop - 1, n = g.n[v] + (a.fam.sweet >= 6 ? 1 : 0), z0 = Math.atan2(t.y - a.y, t.x - a.x), far = Math.min(230, dist(t, a)); for (let i = 0; i < n; i++) { const z = z0 + (i - (n - 1) / 2) * .6; add({ mine: true, arm: .35, vx: Math.cos(z) * far / .35, vy: Math.sin(z) * far / .35, life: 5, r: 14, R: g.R[v], dmg: g.dmg[v] * d }); } }
    if (w.ember && can('ember', W_.ember.cd) && !this.fires.some(q => q.own === a && dist(q, a) < 22 && q.t > .6)) this.fire(a, a.x, a.y + 12, w.ember - 1);
    if (w.orbit) { const D = W_.orbit.dmg[w.orbit - 1] * d * (a.fu.comet ? 1.4 : 1); for (const o of this.baubles(a)) for (const f of this.foes) if (f.orb < this.clock && dist(f, o) < f.r + 17) { f.orb = this.clock + .4; const e = dist(f, a) || 1; this.strike(a, f, D, 'spark', (f.x - a.x) / e * 130, (f.y - a.y) / e * 130); if (a.fu.comet) this.ignite(a, f, D * .5); } }
  }
  baubles(a) { const g = W_.orbit, v = a.w.orbit - 1; return Array.from({ length: g.n[v] }, (_, i) => { const z = this.clock * SPIN + i * 6.283 / g.n[v] + a.slot; return { x: a.x + Math.cos(z) * g.R[v], y: a.y + Math.sin(z) * g.R[v] }; }); }
  target(a, R) { let b = null, bd = R; for (const f of this.foes) { if (f.hp <= 0 || f.guard > 0) continue; const d = dist(f, a) - (f.boss ? 60 : 0); if (d < bd && (f.fly || this.nav.sees(a, f, 6))) { bd = d; b = f; } } return b; }
  out(a, r) { for (const [x, y, w, h] of this.walls) { const cx = clamp(a.x, x, x + w), cy = clamp(a.y, y, y + h), dx = a.x - cx, dy = a.y - cy, d = Math.hypot(dx, dy); if (d >= r) continue; if (d > 0) { a.x = cx + dx / d * r; a.y = cy + dy / d * r; } else { const o = [[a.x - x, -1, 0], [x + w - a.x, 1, 0], [a.y - y, 0, -1], [y + h - a.y, 0, 1]].sort((p, q) => p[0] - q[0])[0]; a.x += o[1] * (o[0] + r); a.y += o[2] * (o[0] + r); } } }
  foe(f, up, dt) {
    let t = null; for (const a of up) if (a.hp > 0 && (!t || dist(a, f) < dist(t, f))) t = a; if (!t) return; const d = dist(f, t) || 1; f.wob += dt * 3; f.slow = Math.max(0, f.slow - dt); f.cd -= dt * (f.slow > 0 ? .4 : 1);
    let [x, y] = f.fly ? [(t.x - f.x) / d, (t.y - f.y) / d] : this.nav.toward(this.field, f, t), sp = f.sp * (f.slow > 0 ? .45 : 1);
    const coal = (q, v = 200) => this.shots.push({ id: this.nid++, bad: true, x: f.x, y: f.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, life: 4.5, r: 11 }), aim = Math.atan2(t.y - f.y, t.x - f.x);
    if (f.guard > 0) { // safe behind his shield, he walks to the middle and throws coal now and then
      f.guard -= dt; const o = { x: W / 2 + 160, y: 330 }, m = dist(f, o) || 1; x = (o.x - f.x) / m; y = (o.y - f.y) / m; sp = Math.min(150, m * 3); if (f.cd <= 0) { f.cd = 2.3; for (let i = -1; i <= 1; i++) coal(aim + i * .3, 210); }
      if (!this.foes.some(o => o.helper && o.hp > 0)) f.guard = 0; if (f.guard <= 0) { f.guard = 0; f.cd = 1; this.ev('N', f.x, f.y, 200); this.ev('x', f.x, f.y, 0); this.shout('SHIELD BROKEN!', 'Get him!', 1.3); this.jot('the shield breaks'); }
    } else if (f.boss) {
      const rage = f.k === 'grump' ? f.stage === 3 : f.hp < f.top / 2, act = Math.floor(this.idx / PER), lvl = act * 3 / (LEVELS.length - 1); // lvl: 0 for the first boss, 3 for the last
      if (f.rush > 0) { f.rush -= dt; x = f.rx; y = f.ry; sp = 430 + lvl * 35; } else if (f.wind > 0) { f.wind -= dt; sp = 0; if (f.wind <= 0) { f.rush = .75; f.rx = Math.cos(aim); f.ry = Math.sin(aim); } } else if (f.spin > 0) { f.spin -= dt; sp *= .3; if ((f.sc = (f.sc || 0) - dt) <= 0) { f.sc = .13; f.sa = (f.sa || 0) + .52; coal(f.sa, 215); coal(f.sa + 3.14, 215); } }
      else if (f.cd <= 0) { f.cd = (rage ? 1.9 : 2.8) - lvl * .2; const moves = [['wind', 'summon'], ['ring', 'summon', 'fan'], ['wind', 'fan', 'summon', 'wind'], ['ring', 'wind', 'summon', 'wind', 'fan'], f.stage === 1 ? ['wind', 'fan', 'ring'] : f.stage === 2 ? ['wind', 'spin', 'fan', 'ring'] : ['wind', 'spin', 'wind', 'ring', 'summon']][act], m = moves[f.act++ % moves.length];
        if (m === 'wind') { f.wind = .8; this.e.push(['f', f.x, f.y, 0]); } if (m === 'spin') f.spin = 2.4; if (m === 'ring') for (let i = 0, n = Math.round(14 + lvl * 2); i < n; i++) coal(i / n * 6.283 + f.act); if (m === 'fan') for (let i = -3; i <= 3; i++) coal(aim + i * .16, 260); if (m === 'summon') for (let i = 0; i < Math.round((1 + lvl * .7 + this.P.size * .4) * TUNE.summon) && this.foes.length < 6 + lvl * 4 + this.P.size * 2; i++) this.spawn(this.L.foes[i % this.L.foes.length], false, f); }
    } else if (f.k === 'snowman') { const clear = this.nav.sees(f, t, 8); if (clear && d < 340) { sp *= d < 210 ? 1 : .35; const s = d < 210 ? -1 : 0; const nx = x * s - y * f.side, ny = y * s + x * f.side; x = nx; y = ny; } if (clear && f.cd <= 0 && d < 520) { f.cd = 2.3 - this.hard * .06; coal(aim, 205 + this.hard * 6); if (this.hard >= 6) { coal(aim + .2, 205); coal(aim - .2, 205); } } }
    else if (f.k === 'cracker') { if (f.fuse > 0) { sp = 0; f.fuse -= dt; if (f.fuse <= 0) { f.hp = 0; this.kills++; this.e.push(['x', f.x, f.y, 0], ['N', f.x, f.y, 95]); for (const a of up) if (dist(a, f) < 110) this.hit(a, 2, 'cracker'); for (const o of this.foes) if (o !== f && dist(o, f) < 110) this.wound(o, 4 + this.hard); return; } } else if (d < 68) f.fuse = .65; }
    else if (f.k === 'ghost') { const s = Math.sin(f.wob * 1.4) * .8; const nx = x - y * s, ny = y + x * s; x = nx; y = ny; }
    const m = Math.hypot(x, y) || 1, k = Math.min(1, 7 * dt * (f.rush > 0 ? 3 : 1)); f.vx += (x / m * sp - f.vx) * k; f.vy += (y / m * sp - f.vy) * k; f.x = clamp(f.x + f.vx * dt, 36, W - 36); f.y = clamp(f.y + f.vy * dt, 42, H - 36); if (!f.fly) this.out(f, Math.min(f.r, 24));
    for (const a of up) if (dist(a, f) < f.r + 16) this.hit(a, f.dmg, f.k);
  }
  crowd() { const l = this.foes; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * .85; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = Math.hypot(dx, dy) || 1; if (d < m) { const p = (m - d) / 2 / d, s = a.boss ? 0 : b.boss ? 2 : 1; a.x -= dx * p * s; a.y -= dy * p * s; b.x += dx * p * (2 - s); b.y += dy * p * (2 - s); } } }
  fly(up, dt) {
    const extra = [];
    this.shots = this.shots.filter(s => {
      if (s.mine) { if (s.arm > 0) { s.arm -= dt; const x = s.x + s.vx * dt, y = s.y + s.vy * dt; if (x > 34 && x < W - 34 && y > 40 && y < H - 34 && !hits(x, y, 12, this.walls)) { s.x = x; s.y = y; } } else if (this.foes.some(f => f.hp > 0 && dist(f, s) < f.r + 24)) { this.blast(s); return false; } if ((s.life -= dt) <= 0) { this.blast(s); return false; } return true; }
      if (s.cane && (s.own.fu.blizzard || s.own.fu.flame) && (s.em = (s.em ?? .15) - dt) <= 0) { s.em = .28; if (s.own.fu.flame) this.fire(s.own, s.x, s.y, 0, .6); if (s.own.fu.blizzard) for (const q of [1, -1]) { const v = Math.hypot(s.vx, s.vy) || 1; extra.push({ id: this.nid++, own: s.own, x: s.x, y: s.y, vx: -s.vy / v * 420 * q, vy: s.vx / v * 420 * q, life: .5, r: 9, dmg: s.dmg * .5, pierce: 0 }); } }
      if (s.cane) { s.age += dt; if (s.age > .55) { const d = dist(s, s.own) || 1; if (d < 34) return false; const v = Math.min(620, 200 + s.age * 380); s.vx += ((s.own.x - s.x) / d * v - s.vx) * Math.min(1, 6 * dt); s.vy += ((s.own.y - s.y) / d * v - s.vy) * Math.min(1, 6 * dt); } }
      s.x += s.vx * dt; s.y += s.vy * dt; if ((s.life -= dt) <= 0) return false; const off = s.x < 22 || s.x > W - 22 || s.y < 26 || s.y > H - 22; if (s.cane) { s.x = clamp(s.x, 22, W - 22); s.y = clamp(s.y, 26, H - 22); } else if (off || hits(s.x, s.y, 3, this.walls)) return false;
      if (s.bad) { const a = up.find(q => q.hp > 0 && dist(q, s) < s.r + 15); if (a) this.hit(a); return !a; }
      for (const f of this.foes) { if (f.hp <= 0 || dist(f, s) > s.r + f.r || (s.seen && s.seen.get(f.id) > this.clock)) continue; const v = Math.hypot(s.vx, s.vy) || 1; this.strike(s.own, f, s.dmg, s.cane ? 'sweet' : 'frost', s.vx / v * 70, s.vy / v * 70); if (s.cane && s.own.fu.flame) this.ignite(s.own, f, s.dmg * .5); if (!s.cane && s.own.fu.storm) this.zap(s.own, f, 2, s.dmg * .45, 'spark', f); if (!s.pierce) return false; s.pierce--; (s.seen ||= new Map()).set(f.id, this.clock + (s.cane ? .45 : 9)); }
      return true;
    });
    if (this.shots.length < 110) this.shots.push(...extra);
  }
  // Computer friends look around in 16 directions and take the one that makes progress without walking into trouble. They keep
  // out of each other's way, share out what there is to fetch, and send one rescuer rather than everybody.
  think(a, up, dt) {
    a.tT = (a.tT || 0) - dt; const near = (l, R) => { let b = null, bd = R; for (const o of l) { const d = dist(o, a); if (d < bd) { bd = d; b = o; } } return b; };
    if (a.tT <= 0) { a.tT = .2 + this.rand() * .1; const pals = this.all().filter(o => o !== a && o.bot && o.hp > 0), mine = l => l.filter(o => !pals.some(p => p.goal === o || dist(p, o) < dist(a, o) - 40)), down = near(this.all().filter(o => o.hp <= 0 && !pals.some(p => p.goal === o)), 9999), foe = near(this.foes, 9999), heal = a.hp < a.max - 1 ? near(mine(this.items), 700) : near(mine(this.items.filter(i => i.k !== 'cookie')), 500), gem = near(mine(this.gems.filter(g => !g.pull)), 420);
      a.goal = down && !(this.foes.some(f => f.boss) && a.hp < 2) ? down : heal || gem || (foe && dist(foe, a) > 330 ? foe : null); a.gf = a.goal ? this.nav.field([a.goal]) : null; }
    let g = [0, 0]; if (a.goal && dist(a.goal, a) > 24) g = this.nav.toward(a.gf, a, a.goal); let best = .12, bx = 0, by = 0;
    const danger = []; for (const f of this.foes) { const d = dist(f, a), R = f.boss ? 260 : f.fuse > 0 ? 190 : 165; if (d < R) danger.push([(f.x - a.x) / (d || 1), (f.y - a.y) / (d || 1), (R - d) / R * (f.boss ? 2.6 : 1.7)]); } for (const s of this.shots) if (s.bad) { const d = dist(s, a); if (d < 130 && (a.x - s.x) * s.vx + (a.y - s.y) * s.vy > 0) danger.push([(s.x - a.x) / (d || 1), (s.y - a.y) / (d || 1), (130 - d) / 130 * 1.6]); }
    const room = TUNE.room * Math.min(1, 4 / this.P.size); for (const o of this.all()) if (o !== a && o.hp > 0 && a.goal?.hp !== 0) { const d = dist(o, a), q = d < 1 ? a.id * 2.4 : Math.atan2(o.y - a.y, o.x - a.x); if (d < room) danger.push([Math.cos(q), Math.sin(q), (room - d) / room * TUNE.apart]); } // elbow room
    for (let i = 0; i < 16; i++) { const x = Math.cos(i * .3927), y = Math.sin(i * .3927); let v = x * g[0] + y * g[1] + (x * a.dx + y * a.dy) * .18; for (const [dx, dy, w] of danger) v -= Math.max(-.25, x * dx + y * dy) * w; for (const [s, w] of [[42, 3], [85, .7]]) { const px = a.x + x * s, py = a.y + y * s; if (px < 36 || px > W - 36 || py < 44 || py > H - 36 || hits(px, py, 18, this.walls)) v -= w; } if (v > best) { best = v; bx = x; by = y; } }
    a.dx = bx; a.dy = by; a.in.mx = bx; a.in.my = by; a.in.ax = a.in.ay = 0;
  }
  // --- what everyone sees ---
  team() { const n = this.won ? ROOMS : this.room - 1; return { score: n, text: this.won ? `You beat the Grump! ${this.kills} enemies defeated` : `Everyone went down in level ${Math.floor(this.idx / PER) + 1}, room ${this.idx % PER + 1}, with ${this.quota + this.foes.length} left to beat. ${this.kills} enemies defeated`, unit: `of ${ROOMS} rooms` }; }
  msg() { if (this.lost) return 'Everyone is down'; if (this.pick) return `Team level ${this.lv}`; if (this.noteT > 0) return this.note; const lv = `${Math.floor(this.idx / PER) + 1}-${this.idx % PER + 1}`; return this.open ? 'On to the next room' : this.bossRoom ? `${lv}: BOSS` : `${lv}: ${this.quota + this.foes.length > 10 ? 'fight!' : `only ${this.quota + this.foes.length} left`}`; }
  // Health is drawn over each head and sugar along the top edge, so the top bar can stay still.
  hud() { return [[`Team level ${this.lv}`, '', -1], ...this.all().map(a => [a.p.name, a.hp > 0 ? '' : 'down', a.slot])]; }
  build(a) { return [...Object.keys(a.fu).map(k => FUSE[k].n), ...Object.entries(a.w).map(([k, v]) => `${UP[k].n} ${v}`)].join(', '); }
  pad(id) {
    const c = this.pick?.m.get(id), a = this.P.get(id);
    if (c) return { type: 'choice', q: this.lv, title: 'Pick one', opts: c.map(k => UP[k].n), cards: c.map(k => this.card(a, k)), have: Object.entries(a.w).map(([k, v]) => ({ ic: ICON[k], lv: v, max: UP[k].d.length, to: Object.keys(a.fu).filter(z => FUSE[z].on === k).map(z => FUSE[z].pic) })).sort((p, q) => (PLAIN(p.ic) - PLAIN(q.ic))) };
    if (this.pick) return { type: 'wait', title: 'Waiting for the others', sub: this.build(a) }; return { type: 'twin', a: 'MOVE', b: 'AIM (or let it auto-fire)' };
  }
  banner() { // the giant level-up screen
    if (this.lost) { const n = this.quota + this.foes.length; return { id: 'lost', live: true, big: 'EVERYONE IS DOWN!', sub: `${this.last}. ${n} ${n === 1 ? 'enemy' : 'enemies'} left`, t: null, who: [] }; }
    if (this.trip?.hold > 0) return { id: `L${this.room}`, big: this.L.name.toUpperCase(), sub: `Level ${Math.floor(this.idx / PER) + 1} of ${LEVELS.length}`, t: null, who: [] };
    if (!this.pick && this.call) { const { left, ...b } = this.call; return b; }
    if (!this.pick && this.open && this.room >= ROOMS) return { id: 'won', live: true, big: 'YOU BEAT THE GRUMP!', sub: 'Christmas is saved', t: null, who: [] };
    if (!this.pick && this.open && !this.trip && this.room < ROOMS) return { id: `C${this.room}`, live: true, big: this.bossRoom ? 'BOSS BEATEN!' : 'ROOM CLEAR!', sub: this.bossRoom ? `Next: ${LEVELS[Math.floor(this.idx / PER) + 1].name}` : `Next: room ${this.idx % PER + 2} of ${PER}${this.idx % PER + 2 === PER ? ', the boss' : ''}`, t: null, who: [] };
    if (!this.pick) return null; const wait = [...this.pick.m.keys()].map(i => this.P.get(i)).filter(Boolean);
    return { id: this.lv, big: this.lv % 2 ? 'UUUUUUUPGRADE!' : 'LLLLEVEL UUUUP!', sub: 'The whole team hits harder. Now pick one on your phone', t: Math.max(0, Math.ceil(this.pick.t)), who: [...wait.map(a => [a.p.name, a.slot, '']), ...this.pick.got] };
  }
  scene() { const L = this.L, o = [['r', 0, 0, W, H, L.a]]; for (let x = 0; x < 16; x++) for (let y = 0; y < 9; y++) if ((x + y) % 2) o.push(['r', x * 80, y * 80, 80, 80, L.b]); for (const [x, y, w, h] of [[0, 0, W, 24], [0, H - 20, W, 20], [0, 0, 20, 240], [0, 420, 20, 240], [W - 20, 0, 20, 240], [W - 20, 420, 20, 240], ...this.walls]) o.push(['r', x + 5, y + 7, w, h, 'rgba(0,0,0,.3)'], ['r', x, y, w, h, L.w], ['r', x, y, w, 7, L.t]); return o; }
  orbs() { return this.all().filter(a => a.w.orbit && a.hp > 0).map(a => [a.id, W_.orbit.n[a.w.orbit - 1], W_.orbit.R[a.w.orbit - 1], a.slot, Math.round((this.clock * SPIN + a.slot) * 100) / 100, this.pick ? 0 : SPIN, a.look.orbit]); }
  villain() { const f = this.foes.find(f => f.k === 'grump'); return f && !this.trip ? [Math.max(0, f.hp / f.top), 3] : null; }
  rings() { return this.foes.filter(f => f.guard > 0).map(f => [f.x, f.y, 108 + Math.sin(this.clock * 6) * 8]).concat(this.gales.flatMap(w => [w.R, w.R - 16, w.R - 40].filter(R => R > 5).map(R => [w.x, w.y, R]))); }
  meter() { return Math.min(1, this.xp / this.need()); } // sugar until the next team level
  face(s, k) { const l = s.own.look[k]; return l ? l[s.id % l.length] : S[k]; } // a weapon with two fusions takes turns showing them
  // Weapons grow with their level, and once more when they fuse, so a strong build looks strong.
  big(s) { if (s.bad) return s.r * 2.2; const k = s.mine ? 'gumdrop' : s.cane ? 'cane' : 'snowball', a = s.own; return (s.mine ? 31 : s.cane ? 44 : 20) * (1 + .07 * ((a.w[k] || 1) - 1)) * (a.look[k] ? 1.25 : 1); }
  objs() {
    const o = []; for (const g of this.gems) o.push([g.id, S.gem, g.x, g.y, 0, 20 + Math.min(16, g.v * 2), 0]); for (const i of this.items) o.push([i.id, S.glow, i.x, i.y, 0, 90, -1], [i.id + .5, S[i.k], i.x, i.y, 0, 44, 0]);
    for (const q of this.fires) o.push([q.id, S.flame, q.x, q.y, Math.sin(this.clock * 9 + q.w) * .15, q.r * 1.5 * Math.min(1, q.t * 2 + .3), 0]); let marks = 0;
    for (const f of this.foes) { if (f.elite || f.wind > 0 || f.fuse > 0 || f.helper || f.stage === 3) o.push([f.id + .5, S.glow, f.x, f.y, 0, f.s * (f.stage === 3 ? 1.7 + Math.sin(this.clock * 10) * .3 : f.helper ? 1.4 : 2), -1]); o.push([f.id, S[f.k], f.x, f.y, Math.sin(f.wob * 2) * .12, f.s * (f.fuse > 0 ? 1.25 : 1), 0, 0, f.boss || f.elite ? f.hp / f.top : undefined]); if ((f.burn > 0 || f.slow > 0) && marks++ < 20) o.push([f.id + .25, f.burn > 0 ? S.flame : S.flake, f.x + f.s * .3, f.y - f.s * .35, 0, 26, 0]); }
    // The bar under a fallen elf is blue: it shows how far along the rescue is, not health. An elf on its last health pulses.
    for (const a of this.all()) { if (a.hp === 1) o.push([a.id + .6, S.glow, a.x, a.y, 0, 120 + Math.sin(this.clock * 12) * 50, -1]); o.push([a.id, S.elf, a.x, a.y, a.hp > 0 ? 0 : 1.5, 58 * a.face, a.slot, 1, a.hp > 0 ? a.hp / a.max : a.up / 2.5, 0, a.hp <= 0]); if (a.hurt > 0 && a.hp > 0) o.push([a.id + .5, S.ring, a.x, a.y, 0, 66, 0]);
      const h = a.show[0]; if (h) { const y = a.y - 70 < 50 ? a.y + 70 : a.y - 70, F = FUSE[h.z]; if (h.t < CRASH) F.of.forEach((k, i) => { const q = h.t * 7 + i * 3.1416, R = 78 * (1 - (h.t / CRASH) ** 3); o.push([a.id + .1 + i * .1, S[ICON[k]], a.x + Math.cos(q) * R, y + Math.sin(q) * R * .6, 0, 54, a.slot]); }); else { const q = h.t - CRASH, z = 74 + 40 * Math.max(0, 1 - q * 5); o.push([a.id + .3, S.glow, a.x, y, 0, z * 2.1, -1], [a.id + .4, S[F.pic], a.x, y, Math.sin(q * 9) * .15, z, 0]); } } }
    this.gales.slice(0, 3).forEach((w, j) => { for (let i = 0; i < 20; i++) { const q = i * .3142 + w.R * .001, R = w.R - i % 3 * 22, x = w.x + Math.cos(q) * R, y = w.y + Math.sin(q) * R; if (x > -20 && x < W + 20 && y > -20 && y < H + 20) o.push([940 + j * 20 + i, i % 2 ? S.flake : S.snowball, x, y, w.R * .01, 40 + i % 3 * 12, 0]); } });
    for (const b of this.bits) o.push([b.id, b.k, b.x, b.y, b.t * 6, 34 * Math.min(1, b.t * 3), 0]);
    for (const s of this.shots) o.push([s.id, s.bad ? S.coal : s.mine ? this.face(s, 'gumdrop') : s.cane ? this.face(s, 'cane') : this.face(s, 'snowball'), s.x, s.y, s.cane ? s.age * 14 : 0, this.big(s), 0]); if (this.trip) this.wall(o); return o;
  }
}
export default { id: 'survivors', name: 'Christmas Survivors', how: 'Five levels, a boss in each. Your weapons fire themselves: keep moving, collect sugar to fill the bar at the top, and pick an upgrade each time it is full. Clear a room and you all run on to the next. Families of upgrades add up, and some pairs of weapons fuse into a new one when both reach level 2. Stand by a fallen friend to revive them.', coop: true, bots: 3, min: 1, est: 240, cls: ChristmasSurvivors };
