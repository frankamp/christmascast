import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import fs from 'node:fs';
import { W, H, SPR } from '../games/base.js';
import { Nav, hits } from '../games/nav.js';
import { Picture, layout, HEAD, QUAD, WAVE } from '../picture.js';
import { LIMIT, HEAVY } from '../budget.js';
import { Room, OPTIONS, CAMPAIGNS } from '../room.js';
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
  const { room, ps, tv } = party(n, 5 + n), rand = rng(n + 3); room.start(g.id); room.play(); const seen = [], objs = room.game.objs; room.game.objs = function () { const l = objs.call(this); seen.push(...l); return l; };
  const secs = run(room, ps, () => room.phase !== 'play', 900, rand); assert.equal(room.phase, 'result');
  if (g.coop) { assert(Number.isFinite(room.coop.score)); assert.deepEqual(room.store, {}); console.log(g.id, room.coop.text); } else assert(room.result.length >= n); for (const r of room.result) assert(Number.isFinite(r.score));
  let most = 0; for (const b of tv) { if (typeof b === 'string') { JSON.parse(b); continue; } const n = b.readUInt16LE(20); most = Math.max(most, n); assert.equal(b.length, HEAD + Math.ceil((n * QUAD + (b.readUInt16LE(22) + b.readUInt16LE(24)) * WAVE) / 256) * 256); }
  for (const o of seen) { const far = Math.max(200, Math.abs(o[5]) / 2 + 40); assert(o.slice(0, 7).every(Number.isFinite) && o[2] > -far && o[2] < W + far && o[3] > -far && o[3] < H + far, JSON.stringify(o)); }
  console.log(g.id, 'players', n, 'secs', Math.round(secs), 'max quads', most);
});
test('every sprite a published game uses is in public/sprites.js', { skip: GAMES.some(g => g.candidate) && 'checked without candidates/' }, () => { const src = fs.readFileSync(new URL('../public/sprites.js', import.meta.url), 'utf8'); for (const n of SPR) assert(src.includes(`sprite('${n}'`), n); });
test('pathfinding walks round walls to the goal', () => { const nav = new Nav([[600, 100, 60, 460]]), goal = { x: 900, y: 330 }, f = nav.field([goal]), a = { x: 400, y: 330 }; let i = 0; for (; i < 600 && Math.hypot(a.x - goal.x, a.y - goal.y) > 10; i++) { const [x, y] = nav.toward(f, a, goal); a.x += x * 5; a.y += y * 5; assert(!hits(a.x, a.y, 12, nav.walls)); } assert(i < 600); });
test('vote: needs a choice, all locked starts it, changing a vote unlocks', () => {
  const { room, ps: [a, b] } = party(2, 1);
  room.message(a, { k: 'ready', on: true }); assert.equal(a.ready, false);
  room.message(a, { k: 'vote', id: 'quiz' }); room.message(a, { k: 'ready', on: true }); room.step(DT); assert.equal(room.t, null);
  room.message(a, { k: 'vote', id: 'grab' }); assert.equal(a.ready, false); room.message(a, { k: 'ready', on: true });
  room.message(b, { k: 'vote', id: 'grab' }); room.message(b, { k: 'ready', on: true });
  for (let i = 0; i < 100; i++) room.step(DT); assert.equal(room.phase, 'intro'); assert.equal(room.meta.id, 'grab');
});
test('majority locked starts a countdown so one person cannot hold everyone up', () => {
  const { room, ps } = party(3, 1); for (const p of ps.slice(0, 2)) { room.message(p, { k: 'vote', id: 'race' }); room.message(p, { k: 'ready', on: true }); }
  room.step(DT); assert(room.t > 19); for (let i = 0; i < 21 * 30; i++) room.step(DT); assert.equal(room.phase, 'intro');
});
test('skip vote needs a majority and awards nothing', () => {
  const { room, ps } = party(3, 1); room.start('tanks'); room.play(); room.message(ps[0], { k: 'switch', v: 'skip' }); room.step(DT); assert.equal(room.phase, 'play');
  room.message(ps[1], { k: 'switch', v: 'skip' }); room.step(DT); assert.equal(room.phase, 'hub'); assert.deepEqual(room.store, {});
});
test('drawing needs two people', () => { const { room, ps: [a] } = party(1, 1); room.message(a, { k: 'vote', id: 'draw' }); assert.equal(a.vote, null); });
for (const o of OPTIONS.filter(o => o.camp)) test(`${o.id} plays through to the podium`, () => {
  const { room, ps } = party(3, 9), rand = rng(4); let matches = 0; const f = room.finish.bind(room); room.finish = () => { matches++; f(); }; room.start(o.id);
  run(room, ps, () => room.phase === 'final', 9000, rand); assert.equal(matches, (c => c.games * c.per)(CAMPAIGNS.find(c => c.id === o.id)));
  const s = room.standings(); assert.equal(s.length, 3); assert.equal(s.reduce((a, r) => a + r.pts, 0), Object.values(room.store).reduce((a, r) => a + r.points, 0));
  assert(Object.values(room.store).some(r => r.campaigns === 1));
});
test('leaving, coming back and joining mid-game', () => {
  const { room, ps: [a] } = party(1, 2); room.start('grab'); room.play(); assert.equal(room.game.P.size, 4);
  const b = room.join('new', 'P0', () => {}); assert.equal(b.name, 'P0 2'); assert.equal(room.game.P.size, 4); assert(room.game.P.has(b.id));
  room.drop(a); room.step(DT); assert.equal(room.join('t0', 'P0', () => {}), a);
  room.drop(b); for (let i = 0; i < 21 * 30; i++) room.step(DT); assert.equal(room.players.size, 1);
});
test('everyone leaving resets the room', () => { const { room, ps } = party(2, 2); room.start('c5'); ps.forEach(p => room.drop(p)); for (let i = 0; i < 700; i++) room.step(DT); assert.equal(room.phase, 'hub'); assert.equal(room.camp, null); });
test('the picture carries where things were and are, and says so in the chip\'s own units', () => {
  const pic = new Picture(SPR), k = SPR.indexOf('elf'), g = { objs: () => o, cam: () => 5, orbs: () => [], rings: () => [[9, 9, 50]], snowfall: () => 0, bands: () => null }; let o = [[1, k, 100, 200, 3.1, 58, 2, 1, .5]];
  pic.frame(g, .1, []); o = [[1, k, 110, 190, -3.1, -58, 2, 1, .5], [2, k, 50, 50, 0, 20, 0]]; const b = pic.frame(g, .2, [['x', 7, 8, 0], ['L', [0, 0, 100, 0]]]), q = (i, j) => b.readInt16LE(HEAD + i * QUAD + j * 2);
  assert.deepEqual([b.readUInt32LE(4), b.readUInt32LE(8), b.readFloatLE(16), b.readUInt16LE(22), b.readUInt16LE(24)], [100, 200, 5, 1, 1]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(j => q(0, j)), [1600, 3200, 1760, 3040, -928, 928]); assert(Math.abs(q(0, 6) - q(0, 7)) < 500, 'turns the short way'); assert.deepEqual([q(4, 0), q(4, 2)], [800, 800]); // sprite, bar, bar, name, then the newcomer
  o = [[1, k, 900, 190, 0, 58, 2]]; const c = pic.frame(g, .3, []); assert.equal(c.readInt16LE(HEAD), 14400, 'a jump does not slide');
});
test('sprites do not share cells in the atlas', () => { const { cells } = layout(SPR); let at = 0; for (const [a, per, f] of cells) { assert.equal(a, at); at += (per || 1) * f; } assert(at <= 480); });
test('no game asks for more than the TV can draw, even at its busiest with 8 players', () => {
  for (const g of GAMES) { const { room } = party(8, 3); room.start(g.id); room.play(); for (const a of room.game.all()) a.bot = true; let sum = 0, n = 0, most = 0; for (let i = 0; i < 30 * 400 && room.phase === 'play'; i++) { room.step(DT); if (room.game) { sum += room.load - (sum / 30 || 0); most = Math.max(most, sum / 30); n++; } } // the fullest second of the match
    console.log(g.id, 'busiest second:', Math.round(most * 100) + '% of the budget'); assert(Number.isFinite(most) && most * LIMIT <= HEAVY, `${g.id} costs ${Math.round(most * LIMIT)} us, the most allowed is ${HEAVY}`); }
});

test('the match stands still while the screen cannot be reached, and goes on by itself', () => {
  const { room, tv } = party(1, 3); room.intro(GAMES.find(g => g.id === 'survivors')); room.play(); const g = room.game, pics = () => tv.filter(m => typeof m !== 'string').length, run = (s, ack) => { for (let i = 0; i < s * 30; i++) { room.step(DT); if (ack) room.got(room.now * 1000); } };
  run(2, false); assert.ok(g.age > 1.9, 'a screen that never confirms anything does not stop the game');
  run(2, true); const a = g.age; assert.ok(a > 3.9); run(2, false); const b = g.age, n = pics(); assert.ok(b - a < .5, `stands still, went on ${b - a}`); run(1, false); assert.equal(pics(), n, 'no pictures pile up');
  run(1, true); assert.ok(g.age - b > .9, 'goes on'); run(32, false); assert.ok(g.age - b > 1.5, 'and does not wait for ever'); room.got('x');
});
test('a connection that stays slow after a dropout is replaced, and a healthy one is left alone', () => {
  let calls = 0; const room = new Room({ rand: rng(3), tv() {}, renew: () => { calls++; } }); room.join('a', 'A', () => {}); room.intro(GAMES.find(g => g.id === 'tower')); room.play(); const g = room.game;
  const run = (s, every) => { for (let i = 0; i < s * 30; i++) { room.step(DT); if (i % every === 0) room.got(room.now * 1000); } };
  run(60, 1); assert.equal(calls, 0); for (let i = 0; i < 6; i++) { run(9, 1); room.step(DT); run(1, 30); } assert.equal(calls, 0, 'a pause now and then is normal');
  run(12, 32); assert.equal(calls, 1, 'one confirmation a second is not'); room.away = 5; const a = g.age; run(2, 1); assert.equal(g.age, a, 'the match waits for the new connection');
  room.tvJoined(); run(5, 1); assert.ok(g.age > a + 4.5, 'and goes on'); assert.equal(calls, 1);
  run(40, 32); assert.ok(calls >= 2 && calls <= 4, `tries again, but not all the time: ${calls}`); room.away = 0; run(8, 1); const b = g.age; run(2, 1); assert.ok(g.age > b);
});
