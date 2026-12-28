import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../room.js'; import { GAMES } from '../games/index.js'; import { replay, seeded } from '../tape.js';
for (const meta of GAMES) test(`a recording of ${meta.id} plays back exactly, with people joining, leaving and pressing things`, () => {
  let tape = null; const r = seeded(5), room = new Room({ rand: seeded(9), record: t => { tape = JSON.parse(JSON.stringify(t)); } }), ps = [0, 1, 2].map(i => room.join('secret' + i, 'P' + i, () => {})); room.intro(meta); room.play();
  for (let i = 0; i < 1500 && room.phase === 'play'; i++) {
    for (const p of ps) if (p.send && r() < .4) room.message(p, { k: 'in', v: { mx: r() * 2 - 1, my: r() * 2 - 1, ax: r() * 2 - 1, ay: r() * 2 - 1, f: r() < .5 } }); if (r() < .1) room.message(ps[0], { k: 'act', c: Math.floor(r() * 3), tap: 0 });
    if (i === 200) room.drop(ps[1]); if (i === 900) room.join('secret3', 'Late', () => {}); room.step(.03 + r() * .01);
  }
  if (room.phase === 'play') { room.hub(); room.step(.033); }
  assert(tape, 'saved even when everyone leaves early'); assert(!JSON.stringify(tape).includes('secret'), 'phone tokens stay out of it'); assert(replay(tape, meta).exact);
});
