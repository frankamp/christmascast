import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ChristmasSurvivors, UP, FUSE, FAM, ROOMS } from '../games/survivors.js';
import { Picture } from '../picture.js'; import { SPR } from '../games/base.js';
const rng = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const team = (n = 1, bot = false) => new ChristmasSurvivors(Array.from({ length: n }, (_, i) => ({ id: i + 1, name: 'P' + i, slot: i, bot })), rng());
const enemy = (g, x = 640, y = 330) => { g.spawn('nut'); const f = g.foes.at(-1); Object.assign(f, { x, y, hp: 1000, top: 1000 }); return f; };

test('every upgrade has a family and every fusion uses real weapons from two families', () => {
  for (const u of Object.values(UP)) assert(FAM[u.f]);
  for (const f of Object.values(FUSE)) { assert(f.of.every(k => UP[k] && !UP[k].p)); assert.notEqual(UP[f.of[0]].f, UP[f.of[1]].f); }
});
test('frost sets up lightning, and frost with fire makes steam, across players', () => {
  const g = team(2), [a, b] = g.all(); g.foes = []; const f = enemy(g), o = enemy(g, 690);
  g.strike(b, f, 10, 'spark'); assert.equal(f.hp, 990); g.frost(a, f.x, f.y, 20, 0, 2); const h = f.hp; g.strike(b, f, 10, 'spark'); assert.equal(h - f.hp, 16);
  const q = o.hp; g.strike(b, f, 10, 'hearth'); assert(o.hp < q, 'steam reaches the neighbour'); assert.equal(f.slow, 0);
});
test('two weapons fuse by themselves the moment both are level 2, and the card that does it always comes up', () => {
  for (const [z, F] of Object.entries(FUSE)) for (const k of F.of) {
    const g = team(), a = g.all()[0]; a.w = { snowball: 1 }; for (const q of F.of) a.w[q] = 2; a.w[k] = 1;
    assert(g.choices(a).some(c => g.makes(a, c))); assert.equal(g.makes(a, k), z); const c = g.card(a, k); assert.equal(c.now[0], F.n); assert.equal(c.fu[0].to, F.pic); assert.equal(c.lv, 2); assert(g.card(a, 'heart').fu.length === 0);
    g.gain(a, k); assert(a.fu[z]); assert(a.look[F.on].includes(SPR.indexOf(F.pic))); assert.equal(a.show.length, 1);
    const seen = new Set(); g.foes = []; g.quota = 9; g.sT = 99; for (let i = 0; i < 90; i++) { g.step(1 / 30); for (const o of g.objs()) seen.add(o[1]); } assert(seen.has(SPR.indexOf(F.pic)), 'the new weapon is shown'); assert.equal(a.show.length, 0);
  }
});
test('lightning leaps from enemy to enemy instead of appearing all at once', () => {
  const g = team(), P = new Picture(SPR), n = []; g.objs = () => []; g.meter = () => null; for (let i = 0; i < 14; i++) n.push(P.frame(g, i / 30, i ? [] : [['L', [100, 100, 200, 100, 300, 100, 400, 100]]]).readUInt16LE(20));
  assert(n[1] > 0 && n[3] > n[1] && n[4] > n[1], n.join()); assert.equal(n.at(-1), 0);
});
test('every fusion deals damage in a fight', () => {
  for (const [k, z] of Object.entries(FUSE)) { const g = team(), a = g.all()[0]; for (const q of z.of) a.w[q] = 5; a.fu[k] = 1; a.max = a.hp = 1e6; g.foes = []; g.quota = 0; g.walls = []; const f = enemy(g, 300, a.y); for (let i = 0; i < 300; i++) g.step(1 / 30); assert(f.hp < 990, k); }
});
test('levelling up pauses the fight, counts down on the TV and picks for anyone who does not', () => {
  const g = team(2), [a, b] = g.all(); g.levelUp(); assert.equal(g.banner().t, 10); assert.equal(g.banner().who.length, 2);
  g.act(1, { c: 0 }); assert.equal(g.pick.m.size, 2, 'too early to count'); const at = g.clock; for (let i = 0; i < 30; i++) g.step(1 / 30);
  assert.equal(g.clock, at); g.act(1, { c: 0 }); assert.equal(g.pick.m.size, 1); assert.equal(g.banner().who.length, 2);
  for (let i = 0; i < 300; i++) g.step(1 / 30); assert.equal(g.banner(), null); for (const p of [a, b]) assert.equal(Object.values(p.fam).reduce((x, y) => x + y), 2);
});
test('a cleared room moves on by itself, whatever the players do, and fallen friends come along', () => {
  const g = team(3), [a, b] = g.all(); g.foes = []; g.quota = 0; b.hp = 0; let t = 0, wall = 0; while (g.room === 1 && t < 10) { g.step(1 / 30); t += 1 / 30; if (g.trip) wall = Math.max(wall, g.objs().filter(o => o[5] === 760).length); }
  assert.equal(g.room, 2); assert(t < 4.5, `took ${t}`); assert(b.hp > 0); assert(wall > 0);
  const s = g.objs().filter(o => o[5] === 760).map(o => o[2]).sort((x, y) => x - y); assert(s[0] - 370 <= 0 && s.at(-1) + 370 >= 1280, 'the snow hides the change of room'); for (let i = 1; i < s.length; i++) assert(s[i] - s[i - 1] < 740);
  for (let i = 0; i < 60; i++) g.step(1 / 30); assert.equal(g.trip, null); for (const p of g.all()) assert(p.x > 38 && p.x < 300);
});
test('a new level is announced, and the fight waits for it', () => {
  const g = team(2); g.room = 2; g.next(); g.foes = []; g.quota = 0; let seen = null; for (let i = 0; i < 300 && !(seen && !g.trip); i++) { g.step(1 / 30); const b = g.banner(); if (b && !b.live) seen ||= b; } assert.equal(seen.big, 'TOY FACTORY'); assert.equal(g.banner(), null); assert.equal(g.room, 4);
});
test('the bar along the top fills with sugar and comes alive when it is nearly full', async () => {
  const g = team(2), P = new Picture(SPR), quads = () => { g.clock += 1 / 30; return P.frame(g, g.clock, []).readUInt16LE(20); };
  quads(); const calm = quads(); g.xp = Math.floor(g.need() * .9); assert(g.meter() > .8 && g.meter() < 1); const near = quads(); assert.equal(near - calm, 3); g.xp = 1e9; assert.equal(g.meter(), 1);
});
test('a blizzard rolls out from the elf who opened it instead of hitting everyone at once', () => {
  const g = team(), a = g.all()[0]; g.foes = []; g.quota = 9; g.sT = 99; const near = enemy(g, a.x + 200, a.y), far = enemy(g, 1200, 330); a.w = {}; g.target = () => null; g.grab(a, { k: 'present', x: a.x, y: a.y }); assert.equal(near.hp, 1000);
  for (let i = 0; i < 10; i++) g.step(1 / 30); assert(near.hp < 1000); assert.equal(far.hp, 1000); for (let i = 0; i < 40; i++) g.step(1 / 30); assert(far.hp < 1000); assert.equal(g.gales.length, 0);
});
test('a cleared room says so while the picture keeps moving', () => { const g = team(); g.foes = []; g.quota = 0; g.step(1 / 30); const b = g.banner(); assert.equal(b.big, 'ROOM CLEAR!'); assert(b.live); });
test('when everyone is down the game says who, by what and how close it was, before it ends', () => {
  const g = team(), a = g.all()[0]; g.foes = []; g.quota = 0; enemy(g, a.x, a.y); a.hurt = 0; a.hp = 3; g.hit(a, 2, 'nut'); assert.match(g.msg(), /1 health left/); a.hurt = 0; g.hit(a, 2, 'nut'); g.step(1 / 30);
  assert(!g.done); assert.match(g.banner().sub, /P0 was hit by a nutcracker. 1 enemy left/); for (let i = 0; i < 130; i++) g.step(1 / 30); assert(g.done); assert.match(g.team().text, /Everyone went down in level 1, room 1, with 1 left/);
});
test('a rescue bar is blue, a health bar is green, and an elf that cannot be hurt wears a ring', () => {
  const g = team(2), [a, b] = g.all(), of = p => g.objs().find(o => o[0] === p.id && o[1] === SPR.indexOf('elf')); b.hp = 0; b.up = 1; a.hurt = 1; assert(!of(a)[10]); assert(of(b)[10]); assert(g.objs().some(o => o[1] === SPR.indexOf('ring')));
});
test('two fusions on one weapon both show', () => {
  const g = team(), a = g.all()[0]; g.foes = []; a.w = { orbit: 3, ember: 2, nova: 2, gumdrop: 3 }; for (const z of ['comet', 'halo', 'pops', 'shock']) g.fuse(a, z); const P = new Picture(SPR), used = new Set(), spr = P.spr; P.spr = function (k, ...r) { used.add(SPR[k]); return spr.call(this, k, ...r); };
  a.show = []; g.shots = [1, 2].map(id => ({ id, own: a, mine: true, arm: 1, x: 300, y: 300, vx: 0, vy: 0, life: 5, r: 14 })); P.frame(g, 1, []); for (const k of ['cometball', 'iceball', 'icepop', 'shockdrop']) assert(used.has(k), k);
});
const lair = n => { const g = team(n); g.room = ROOMS - 1; g.next(); return [g, g.foes.find(f => f.k === 'grump')]; };
test('the Grump fights in three stages that no amount of damage can skip, with a shield until his helpers are beaten', () => {
  const [g, f] = lair(3); assert.deepEqual(g.villain(), [1, 3]); g.wound(f, 1e9); assert.equal(f.stage, 2); assert(Math.abs(g.villain()[0] - 2 / 3) < 1e-9); assert.match(g.banner().big, /HELP/); assert(g.items.some(i => i.k === 'cookie'));
  const hp = f.hp; g.wound(f, 1e9); assert.equal(f.hp, hp, 'shielded'); assert(g.rings().length === 1); assert.notEqual(g.target(g.all()[0], 9999), f); for (const o of g.foes) if (o.helper) o.hp = 0;
  for (const a of g.all()) a.hurt = 99; g.step(1 / 30); assert.equal(f.guard, 0); g.wound(f, 1e9); assert.equal(f.stage, 3); assert.match(g.banner().big, /FURIOUS/); g.wound(f, 1e9); assert(f.hp <= 0); assert(g.foes.every(o => o.hp <= 0), 'his helpers go with him');
  for (let i = 0; i < 20; i++) g.step(1 / 30); assert.match(g.banner().big, /BEAT THE GRUMP/); for (let i = 0; i < 130; i++) g.step(1 / 30); assert(g.won);
});
test('the shield never lasts for ever', () => { const [g, f] = lair(1), a = g.all()[0]; g.wound(f, 1e9); a.w = {}; for (let i = 0; i < 26 * 30; i++) { a.hp = a.max; a.w = {}; g.target = () => null; g.step(1 / 30); } assert.equal(f.guard, 0); });
test('giant words are part of the picture: nothing is laid on top of the game', () => {
  const g = team(12), P = new Picture(SPR); let t = 0; const n = () => P.frame(g, t += 1 / 30, [], g.banner()).readUInt16LE(20); g.levelUp(); assert.equal(g.banner().who.length, 12); const all = n(); assert(all > 60 && all < 400, String(all)); assert(P.cost < 5000, String(P.cost));
  P.banner({ id: 'x', live: true, big: 'Ünknown ☃!', sub: 'Zoë was hit', t: null, who: [] }, 0, 1); const tv = fs.readFileSync(new URL('../public/tv.html', import.meta.url), 'utf8'); assert(!tv.includes('setBan'));
});
