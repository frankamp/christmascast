import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import fs from 'node:fs';
import { W, H, SPR } from '../games/base.js';
import { Nav, hits } from '../games/nav.js';
import { Room, OPTIONS, CAMPAIGNS } from '../room.js';
const has = id => GAMES.some(g => g.id === id), skip = !has('quiz') && 'needs candidates/';
const DT = 1 / 30, rng = (s = 11) => () => (s = (s * 16807) % 2147483647) / 2147483647;
// a person who mashes everything at random
function poke(room, p, rand) {
  const pad = JSON.parse(p.cache.pad || '{"p":{}}').p, r = () => rand() * 2 - 1;
  if (rand() < .1) room.message(p, { k: 'in', v: { mx: r(), my: r(), ax: r(), ay: r(), f: rand() < .5 } });
  if (rand() < .2) room.message(p, { k: 'act', tap: p.tp = p.tp ? 0 : 1 });
  if (['choice', 'pads'].includes(pad.type) && rand() < .05) room.message(p, { k: 'act', c: Math.floor(rand() * 4) });
  if (pad.type === 'number' && rand() < .05) room.message(p, { k: 'act', n: Math.floor(rand() * 15) });
  if (pad.type === 'build' && rand() < .2) room.message(p, { k: 'act', ...[{ t: 1 }, { b: 1 }, { b: 1 }, { t: -1 }, { sell: rand() < .1 }][Math.floor(rand() * 5)] });
  if (pad.type === 'draw' && rand() < .3) room.message(p, { k: 'act', s: [[rand(), rand(), rand(), rand()]] });
}
function party(n, seed) { const tv = [], room = new Room({ rand: rng(seed), tv: s => tv.push(s) }), ps = Array.from({ length: n }, (_, i) => room.join('t' + i, 'P' + i, () => {})); return { room, ps, tv }; }
function run(room, ps, until, secs, rand) { for (let i = 0; i < secs * 30; i++) { if (until()) return i / 30; for (const p of ps) if (p.send && room.phase === 'play') poke(room, p, rand); room.step(DT); } assert.fail(`stuck in ${room.phase} ${room.meta?.id}`); }

for (const g of GAMES) for (const n of [g.min, 3, 12]) test(`${g.id} with ${n} finishes`, () => {
  const { room, ps, tv } = party(n, 5 + n), rand = rng(n + 3); room.start(g.id); room.play();
  const secs = run(room, ps, () => room.phase !== 'play', 900, rand); assert.equal(room.phase, 'result');
  if (g.coop) { assert(Number.isFinite(room.coop.score)); assert.deepEqual(room.store, {}); console.log(g.id, room.coop.text); } else assert(room.result.length >= n); for (const r of room.result) assert(Number.isFinite(r.score));
  let most = 0; for (const s of tv) { const m = JSON.parse(s); if (m.k !== 's') continue; most = Math.max(most, m.o.length); for (const o of m.o) assert(o.slice(0, 7).every(Number.isFinite) && o[2] > -200 && o[2] < W + 200 && o[3] > -200 && o[3] < H + 200, JSON.stringify(o)); }
  console.log(g.id, 'players', n, 'secs', Math.round(secs), 'max objects', most);
});
test('every sprite a published game uses is in public/sprites.js', { skip: GAMES.some(g => g.candidate) && 'checked without candidates/' }, () => { const src = fs.readFileSync(new URL('../public/sprites.js', import.meta.url), 'utf8'); for (const n of SPR) assert(src.includes(`sprite('${n}'`), n); });
test('pathfinding walks round walls to the goal', () => { const nav = new Nav([[600, 100, 60, 460]]), goal = { x: 900, y: 330 }, f = nav.field([goal]), a = { x: 400, y: 330 }; let i = 0; for (; i < 600 && Math.hypot(a.x - goal.x, a.y - goal.y) > 10; i++) { const [x, y] = nav.toward(f, a, goal); a.x += x * 5; a.y += y * 5; assert(!hits(a.x, a.y, 12, nav.walls)); } assert(i < 600); });
test('vote: needs a choice, all locked starts it, changing a vote unlocks', { skip }, () => {
  const { room, ps: [a, b] } = party(2, 1);
  room.message(a, { k: 'ready', on: true }); assert.equal(a.ready, false);
  room.message(a, { k: 'vote', id: 'quiz' }); room.message(a, { k: 'ready', on: true }); room.step(DT); assert.equal(room.t, null);
  room.message(a, { k: 'vote', id: 'grab' }); assert.equal(a.ready, false); room.message(a, { k: 'ready', on: true });
  room.message(b, { k: 'vote', id: 'grab' }); room.message(b, { k: 'ready', on: true });
  for (let i = 0; i < 100; i++) room.step(DT); assert.equal(room.phase, 'intro'); assert.equal(room.meta.id, 'grab');
});
test('majority locked starts a countdown so one person cannot hold everyone up', { skip }, () => {
  const { room, ps } = party(3, 1); for (const p of ps.slice(0, 2)) { room.message(p, { k: 'vote', id: 'race' }); room.message(p, { k: 'ready', on: true }); }
  room.step(DT); assert(room.t > 19); for (let i = 0; i < 21 * 30; i++) room.step(DT); assert.equal(room.phase, 'intro');
});
test('skip vote needs a majority and awards nothing', () => {
  const { room, ps } = party(3, 1); room.start('tanks'); room.play(); room.message(ps[0], { k: 'switch', v: 'skip' }); room.step(DT); assert.equal(room.phase, 'play');
  room.message(ps[1], { k: 'switch', v: 'skip' }); room.step(DT); assert.equal(room.phase, 'hub'); assert.deepEqual(room.store, {});
});
test('drawing needs two people', { skip }, () => { const { room, ps: [a] } = party(1, 1); room.message(a, { k: 'vote', id: 'draw' }); assert.equal(a.vote, null); });
for (const o of OPTIONS.filter(o => o.camp)) test(`${o.id} plays through to the podium`, () => {
  const { room, ps } = party(3, 9), rand = rng(4); let matches = 0; const f = room.finish.bind(room); room.finish = () => { matches++; f(); }; room.start(o.id);
  run(room, ps, () => room.phase === 'final', 9000, rand); assert.equal(matches, (c => c.games * c.per)(CAMPAIGNS.find(c => c.id === o.id)));
  const s = room.standings(); assert.equal(s.length, 3); assert.equal(s.reduce((a, r) => a + r.pts, 0), Object.values(room.store).reduce((a, r) => a + r.points, 0));
  assert(Object.values(room.store).some(r => r.campaigns === 1));
});
test('leaving, coming back and joining mid-game', { skip }, () => {
  const { room, ps: [a] } = party(1, 2); room.start('grab'); room.play(); assert.equal(room.game.P.size, 4);
  const b = room.join('new', 'P0', () => {}); assert.equal(b.name, 'P0 2'); assert.equal(room.game.P.size, 4); assert(room.game.P.has(b.id));
  room.drop(a); room.step(DT); assert.equal(room.join('t0', 'P0', () => {}), a);
  room.drop(b); for (let i = 0; i < 21 * 30; i++) room.step(DT); assert.equal(room.players.size, 1);
});
test('everyone leaving resets the room', { skip }, () => { const { room, ps } = party(2, 2); room.start('c5'); ps.forEach(p => room.drop(p)); for (let i = 0; i < 700; i++) room.step(DT); assert.equal(room.phase, 'hub'); assert.equal(room.camp, null); });
