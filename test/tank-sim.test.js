import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, WALLS, SPAWNS, W, H, R, WIN, MAX_TANKS } from '../games/tank-sim.js';
const DT = 1 / 30;
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const deep = t => WALLS.some(([a, b, w, h]) => Math.hypot(t.x - Math.max(a, Math.min(a + w, t.x)), t.y - Math.max(b, Math.min(b + h, t.y))) < R - 1.5);
const duel = () => { const g = new Game(rand); g.fillBots = () => {}; const a = g.add('A'), b = g.add('B'); a.shield = b.shield = 0; return [g, a, b]; };

test('spawns are clear of walls', () => { for (const [x, y] of SPAWNS) assert(!deep({ x, y })); });
test('bots fill for one human and leave with them', () => {
  const g = new Game(rand), p = g.add('A'); g.step(DT); assert.equal(g.tanks.size, 4);
  g.remove(p.id); g.step(DT); assert.equal(g.tanks.size, 0);
});
test('three hits kill, score and respawn', () => {
  const [g, a, b] = duel(); a.x = 300; a.y = 70; b.x = 500; b.y = 70; a.ta = 0; a.in = { mx: 0, my: 0, ax: 1, ay: 0, f: true };
  for (let i = 0; i < 60 && !a.score; i++) g.step(DT);
  assert.equal(a.score, 1); assert(b.dead > 0); a.in.f = false;
  for (let i = 0; i < 70; i++) g.step(DT);
  assert.equal(b.hp, 3); assert(b.dead <= 0);
});
test('walls stop direct shots', () => {
  const [g, a, b] = duel(); a.x = 210; a.y = 200; b.x = 320; b.y = 200; a.ta = 0; a.in = { mx: 0, my: 0, ax: 1, ay: 0, f: true };
  for (let i = 0; i < 150; i++) g.step(DT); assert.equal(b.hp, 3);
});
test('winning ends the round, then resets', () => {
  const [g, a, b] = duel(); a.score = WIN - 1; b.hp = 1; a.x = 300; a.y = 70; b.x = 400; b.y = 70; a.ta = 0; a.in = { mx: 0, my: 0, ax: 1, ay: 0, f: true };
  for (let i = 0; i < 30 && !g.winner; i++) g.step(DT); assert.equal(g.winner, a); a.in.f = false;
  for (let i = 0; i < 200; i++) g.step(DT); assert.equal(g.winner, null); assert.equal(a.score, 0); assert.equal(b.hp, 3);
});
test('joining a full game replaces nobody when all are human', () => {
  const g = new Game(rand); for (let i = 0; i < MAX_TANKS; i++) assert(g.add('p')); assert.equal(g.add('late'), null);
});
test('10 minutes of bot play stays in bounds and scores', () => {
  const g = new Game(rand); g.add('A'); let kills = 0;
  for (let i = 0; i < 18000; i++) { g.step(DT); kills += g.events.filter(e => e[0] === 'x').length; g.events = [];
    for (const t of g.tanks.values()) { assert(t.x > 0 && t.x < W && t.y > 0 && t.y < H && Number.isFinite(t.ta)); if (t.dead <= 0 && !g.winner) assert(!deep(t), `in wall ${t.x},${t.y}`); }
    assert(g.shots.length < 60); }
  assert(kills > 10, `kills ${kills}`); console.log('kills', kills);
});
test('tanks ramp up to speed, then stop', () => {
  const [g, a, b] = duel(); a.x = 300; a.y = 70; b.x = 1210; b.y = 590; a.in = { mx: 1, my: 0, ax: 0, ay: 0, f: false };
  g.step(DT); assert(a.vx > 0 && a.vx < 100); for (let i = 0; i < 12; i++) g.step(DT); assert(Math.abs(a.vx - 170) < 1);
  a.in.mx = 0; for (let i = 0; i < 6; i++) g.step(DT); assert.equal(Math.round(a.vx), 0);
});
