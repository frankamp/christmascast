// People come and go in the middle of every game, and nobody's phone may be left without something to show.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { Room } from '../room.js';
const rng = (s = 11) => () => (s = (s * 16807) % 2147483647) / 2147483647;
for (const g of GAMES) test(`${g.id}: people join and leave at any moment`, () => {
  for (let seed = 1; seed <= (g.id === 'ostrich' ? 40 : 4); seed++) {
    const rand = rng(seed * 97), room = new Room({ rand: rng(seed), tv: () => {} }), ps = []; let next = 0; const join = () => { const p = room.join('t' + next, 'P' + next++, () => {}); if (p) ps.push(p); };
    for (let i = 0; i < Math.max(g.min, seed); i++) join(); room.start(g.id); room.play();
    for (let i = 0; i < 30 * 900 && room.phase === 'play'; i++) {
      if (rand() < .012) join(); if (ps.length > g.min && rand() < .012) { const p = ps.splice(Math.floor(rand() * ps.length), 1)[0]; room.drop(p); p.gone = 19.9; }
      for (const p of ps) { const r = () => rand() * 2 - 1; if (rand() < .1) room.message(p, { k: 'in', v: { mx: r(), my: r(), ax: r(), ay: r(), f: rand() < .3 } }); if (rand() < .2) room.message(p, { k: 'act', tap: p.tp = p.tp ? 0 : 1 }); if (rand() < .05) room.message(p, { k: 'act', c: Math.floor(rand() * 5) }); }
      room.step(1 / 30);
    }
    assert.notEqual(room.phase, 'play', 'it still ends');
  }
});
test('a game that breaks is left behind, and the room goes on', () => {
  const room = new Room({ rand: rng(), tv: () => {} }), p = room.join('a', 'A', () => {}); room.start('ostrich'); room.play(); room.game.pad = () => { throw new Error('made up'); };
  const quiet = console.error; console.error = () => {}; try { try { room.step(1 / 30); assert.fail('should break'); } catch (e) { room.broke(e); } } finally { console.error = quiet; }
  assert.equal(room.game, null); assert(room.on().includes(p)); for (let i = 0; i < 90; i++) room.step(1 / 30); room.start('ostrich'); room.play(); room.step(1 / 30); assert.equal(room.phase, 'play');
});
