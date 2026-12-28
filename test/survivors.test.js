import test from 'node:test';
import assert from 'node:assert/strict';
import { ChristmasSurvivors, UP, FUSE, FAM } from '../games/survivors.js';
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
test('two weapons at level 2 always offer their fusion', () => {
  for (const [k, z] of Object.entries(FUSE)) { const g = team(), a = g.all()[0]; a.w = { snowball: 1 }; for (const q of z.of) a.w[q] = 2; assert(g.choices(a).includes(k)); g.gain(a, k); assert(!g.choices(a).includes(k)); }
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
  const g = team(2); g.room = 2; g.next(); g.foes = []; g.quota = 0; let seen = null; for (let i = 0; i < 300 && !(seen && !g.trip); i++) { g.step(1 / 30); seen ||= g.banner(); } assert.equal(seen.big, 'TOY FACTORY'); assert.equal(g.banner(), null); assert.equal(g.room, 4);
});
test('the bar along the top fills with sugar and comes alive when it is nearly full', async () => {
  const { Picture } = await import('../picture.js'), { SPR } = await import('../games/base.js'), g = team(2), P = new Picture(SPR), quads = () => { g.clock += 1 / 30; return P.frame(g, g.clock, []).readUInt16LE(20); };
  quads(); const calm = quads(); g.xp = Math.floor(g.need() * .9); assert(g.meter() > .8 && g.meter() < 1); const near = quads(); assert.equal(near - calm, 3); g.xp = 1e9; assert.equal(g.meter(), 1);
});
