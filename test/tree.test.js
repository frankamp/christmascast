import test from 'node:test';
import assert from 'node:assert/strict';
import { SaveTheTree, BONUS } from '../games/tree.js';
const rng = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const game = () => new SaveTheTree([{ id: 1, name: 'A', slot: 0 }, { id: 2, name: 'B', slot: 1 }], rng());
const clear = g => { g.gap = 0; g.queue = []; g.foes = []; g.step(1 / 30); };

test('beating wave 12 opens the bonus level on its own track, with every coin back', () => {
  const g = game(); while (g.wave < 12) clear(g); g.coins = 0; g.tow = [{ id: 9, k: 0, lv: 2, x: 200, y: 200, spent: 34, buff: 1, cd: 1, kick: 0, age: 1, stun: 0, face: 1 }]; g.tree = 3; clear(g);
  assert.equal(g.map, BONUS); assert.equal(g.wave, 13); assert.equal(g.tow.length, 0); assert(g.coins >= 34); assert.equal(g.tree, 20); assert(!g.done); assert.match(g.banner().big, /BONUS|BO+NUS/);
  for (let i = 0; i < 160; i++) g.step(1 / 30); assert.equal(g.banner(), null); assert.equal(g.key, '13'); assert.match(g.msg(), /builder|bonus/);
});
test('losing the bonus level still counts as saving the tree, and it can be won', () => {
  const g = game(); while (g.wave < 14) { g.show = 0; clear(g); } assert.equal(g.team().score, 13); assert.match(g.team().text, /saved the tree, then beat 1 of 4/);
  while (!g.done) clear(g); assert(g.won); assert.equal(g.team().score, 16);
});
test('the bonus track leaves plenty of room for towers and every road reaches the tree', () => {
  const g = game(); g.map = BONUS; let n = 0; for (let x = 80; x <= 1200; x += 40) for (let y = 80; y <= 600; y += 40) if (!g.why({ x, y })) n++; assert(n > 60, String(n));
  for (const p of BONUS.paths) { const e = p.at(-1); assert.deepEqual([e.x, e.y], [1180, 340]); }
});
test('a flick jumps to the next free spot or tower that way, and never onto the road', () => {
  const g = game(), a = g.P.get(g.build); let moved = 0; a.cx = 640; a.cy = 320;
  for (let i = 0; i < 400; i++) { const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][i * 7 % 13 % 4], was = g.spot(a); g.act(a.id, { hop: [dx, dy] }); const p = g.spot(a); if (p.x === was.x && p.y === was.y) continue; moved++; assert((p.x - was.x) * dx + (p.y - was.y) * dy > 0); assert(g.under(p) || !g.why(p), g.why(p)); }
  assert(moved > 100, String(moved)); g.coins = 999; const p = g.spot(a); g.act(a.id, { b: 1 }); g.act(a.id, { hop: [1, 0] }); g.act(a.id, { hop: [-1, 0] }); g.act(a.id, { hop: ['x'] }); assert(g.under(p)); assert(g.under(g.spot(a)) || !g.why(g.spot(a)));
});
test('there is twice as long to build', () => { const g = game(); assert.equal(g.gap, 52); clear(g); assert.equal(g.gap, 34); });
