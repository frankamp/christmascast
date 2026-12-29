import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { WORMS, FORMS, KID, NOPE } from '../games/ostrich.js';
const meta = GAMES.find(g => g.id === 'ostrich'), rng = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const game = (n, bot = true, seed = 7) => new meta.cls(Array.from({ length: n }, (_, i) => ({ id: i + 1, name: 'P' + i, slot: i, bot })), rng(seed));
const play = (g, until, each = () => {}) => { let t = 0; while (!g.done && !until() && t < 400) { g.step(1 / 30); g.objs(); each(); g.e = []; t += 1 / 30; } return t; };

test('the race goes on into the worms, the panic, the mountain, the ice cream, the taxes and graduation', () => {
  for (const n of [1, 5, 12]) { const g = game(n), parts = []; const t = play(g, () => false, () => { assert.equal(g.banner(), null); const k = g.part + (g.part === 'ski' ? g.run : ''); if (parts.at(-1) !== k) parts.push(k); });
    assert.deepEqual(parts, ['race', 'field', 'panic', 'ski1', 'ski2', 'ski3', 'eat', 'tax', 'grad', ...parts.filter(p => p === 'prize')]); assert.equal(parts.at(-1), 'prize'); console.log(n, 'ostriches', Math.round(t), 's', g.all().map(a => `${a.score}:${a.worms}w${a.cones}c${a.forms}f${Math.round(a.high * 100)}`).join(' ')); assert(t < 290, String(t)); }
});
test('every part has its own buttons', () => { const g = game(3), seen = new Set(); play(g, () => false, () => { const p = g.pad(1); seen.add(p.b || p.label || p.type); }); for (const k of ['HOLD TO SPRINT', 'PECK', 'PANIC!', 'SKI!', 'EAT!', 'choice', 'WIND UP!', 'CELEBRATE!', 'SNIFF THE CONE', 'HUG HER', 'DANCE!']) assert(seen.has(k), k); });
test('past the line the picture never cuts, and the buttons become move and peck for whoever is over it', () => {
  const g = game(4), k = g.key, pads = new Set(); let was = 0; play(g, () => g.part === 'panic', () => { if (g.part === 'panic') return; assert.equal(g.key, k); assert(g.cam() >= was && g.cam() - was < 60, 'the camera glides'); was = g.cam(); if (g.part === 'race') pads.add(g.all().map(a => g.pad(a.id).type).sort().join()); });
  assert([...pads].some(p => p.includes('duo') && /mash|button/.test(p)), 'some still race while others eat');
});
test('two at one hole compete for one worm, and move goes somewhere else', () => {
  const g = game(2, false); for (const a of g.all()) Object.assign(a, { fin: 1, hole: 0, there: true }); g.go('field', 0); const [a, b] = g.all(), h = g.holes[0]; a.seat = 0; b.seat = 1; for (const x of [a, b]) [x.x, x.y] = g.spot(x);
  h.up = 1; g.act(1, { tap: 1 }); g.act(2, { tap: 1 }); assert.deepEqual([a.worms, b.worms, b.stuck], [1, 0, 0]); g.step(.5); h.up = 0; h.wait = 9; h.gone = 9; g.act(2, { tap: 1 }); assert(b.stuck > 0, 'no worm, stuck');
  g.act(1, { tap: 0 }); assert.notEqual(a.hole, 0); g.act(1, { tap: 1 }); assert.equal(a.worms, 1, 'cannot peck on the way'); play(g, () => a.there); assert.deepEqual([a.x, a.y], g.spot(a));
});
test('pecking wildly is slower than watching', () => {
  const g = game(2, false); g.go('field', 0); const [a, b] = g.all(); a.hole = 0; b.hole = 1; for (const h of g.holes) Object.assign(h, { slow: .6, stock: 999 }); let shown = 0; play(g, () => g.part !== 'field', () => { if (g.part !== 'field') return; g.act(b.id, { tap: 1 }); shown = g.holes[0].up > 0 ? shown + 1 : 0; if (shown > 9) g.act(a.id, { tap: 1 }); });
  assert.equal(g.part, 'panic'); assert.equal(a.worms, WORMS); assert(b.worms < a.worms, `${a.worms} watching, ${b.worms} wild`);
});
test('skiing goes across and back, and the slowest is pulled along to the door', () => {
  const g = game(2, false); g.slope(g.all()); const [a, b] = g.all(); for (const w of [1, -1, 1]) { const r = g.run; play(g, () => g.t > .5); const x = g.at(a)[0]; let gap = 0; play(g, () => g.run > r || g.part === 'eat', () => { if (g.part !== 'ski' || g.run !== r) return; g.act(a.id, { tap: 0 }); gap = Math.max(gap, a.x - b.x); if (g.t < 1.5) return; if (g.t < 1.6) assert.equal(Math.sign(g.at(a)[0] - x), w); }); assert(gap < 560, String(gap)); }
  assert.equal(g.part, 'eat');
});
test('eating as fast as possible is a brain freeze, and a steady pace beats it', () => {
  const g = game(2, false); g.go('eat', 0); const [a, b] = g.all(); let i = 0, froze = false; play(g, () => g.part !== 'eat', () => { if (++i % 10 === 0) g.act(a.id, { tap: 0 }); if (i % 4 === 0) g.act(b.id, { tap: 0 }); froze ||= b.frozen > 0; });
  assert(froze); assert(a.cones > b.cones, `${a.cones} steady, ${b.cones} fast`);
});
test('taxes: one right answer, no repeats, always a kid', () => {
  const g = game(2, false); g.go('tax', 0); const [a, b] = g.all(); for (let i = 0; i < 500; i++) { g.ask(a); const [, x, y] = a.q.title.match(/(\d+) × (\d+)/), o = a.q.opts; assert.equal(o.length, 5); assert.equal(new Set(o).size, 5); assert.equal(o[3], KID); assert.equal(o[4], NOPE); assert.equal(o[a.q.right], String(x * y)); }
  g.ask(b); g.act(1, { c: 3 }); assert.equal(g.pad(1).title, 'Fair enough. Try this one.'); assert.equal(a.forms, 0); g.act(2, { c: (b.q.right + 1) % 3 }); assert.equal(g.pad(2).title, 'AUDITED!'); g.act(1, { c: 'x' }); play(g, () => !b.wait); for (let i = 0; i < FORMS; i++) g.act(2, { c: b.q.right }); assert.equal(b.forms, FORMS); assert.equal(g.pad(2).type, 'stick');
});
test('more presses throw the cap higher, all caps go up together, and then the game is over', () => {
  const g = game(3, false), [a, b, c] = g.all(); g.go('grad', 0); let n = 0; play(g, () => a.thrown !== null, () => { if (n % 5 === 0) g.act(1, { tap: 0 }); if (n++ % 15 === 0) g.act(2, { tap: 0 }); }); assert(a.high > .8 && a.high > b.high * 1.3 && b.high > c.high && c.high > 0, [a.high, b.high, c.high].join()); assert.equal(a.thrown, b.thrown); assert.equal(a.thrown, c.thrown); assert.equal(a.dance, 0);
  const t = play(g, () => g.part === 'prize'); assert(t < 5); assert(a.score > b.score); play(g, () => g.done);
});
test('nobody touching a phone still gets to the end', () => { const g = game(3, false); const t = play(g, () => false); assert(g.done, g.part); assert(t < 370, String(t)); });
test('everybody wins something, and a kid gets a special prize', () => {
  for (const n of [1, 3, 12]) { const g = game(n, true, 5 + n); let got = new Set(); play(g, () => g.part === 'tax'); g.act(1, { c: 0 }); play(g, () => g.t > 0 && g.part === 'tax'); const kid = g.P.get(1); kid.wait = 0; g.ask(kid); g.act(1, { c: 3 }); play(g, () => g.part === 'prize'); console.log(n, g.prizes.map(q => `${q.title} (${q.who.length}): ${q.say}`).join(' | '));
    for (const q of g.prizes) { for (const id of q.who) got.add(id); assert(q.title.length < 32 && q.say.length < 60, q.say); assert(!/NaN|undefined/.test(q.say)); } assert.equal(got.size, n); assert(g.prizes.some(q => q.title.includes('JUST A KID'))); const t = play(g, () => false); assert(g.done && t < 48, String(t)); }
});
test('every room has its own layout, nobody sits on anybody and everybody fits', () => {
  for (let n = 1; n <= 12; n++) { const g = game(n), seen = new Set(); for (const part of ['eat', 'tax', 'grad']) { g.part = part; const l = g.all().map((_, i) => g.seat(i, n)); seen.add(JSON.stringify(l));
    l.forEach(([x, y, , s], i) => { assert(x > s * .5 && x < 1280 - s * .5 && y > 250 && y + s * .5 < 655, `${part} ${n} ${x} ${y}`); l.forEach(([X, Y], j) => assert(i === j || Math.abs(x - X) > s * .75 || Math.abs(y - Y) > s * .75, `${part} ${n}: ${i} on ${j}`)); }); if (n > 3) assert.equal(new Set(l.map(q => q[2])).size, 2); } assert.equal(seen.size, 3); }
});
test('whoever does not like doing taxes runs around the room, and can sit down again', () => {
  const g = game(2, false); g.go('tax', 0); const [a, b] = g.all(); g.ask(a); g.ask(b); a.in.f = true; g.act(1, { c: 4 }); assert(a.loose); assert.equal(g.pad(1).b, 'OK, BACK TO TAXES'); const x = g.at(a)[0]; g.act(1, { c: a.q.right }); assert.equal(a.forms, 0, 'no forms on the run');
  g.input(1, { mx: 1, my: 0 }); for (let i = 0; i < 60; i++) g.step(1 / 30); assert(a.loose && g.at(a)[0] > x + 500); g.input(1, { mx: 1, my: 1 }); for (let i = 0; i < 90; i++) g.step(1 / 30); const [X, Y] = g.at(a); assert(X <= 1220 && Y <= 600);
  g.input(1, { f: true }); g.step(1 / 30); assert(!a.loose); assert.equal(g.pad(1).type, 'choice'); play(g, () => g.part === 'prize'); assert(g.prizes.some(q => q.title === 'RAN AWAY FROM THE TAXES' && q.who[0] === 1));
});
test('skis are never left lying at the edge of the screen', () => {
  const g = game(6), skis = g.objs().length && [], id = o => o[0] > 4000 && o[0] < 5000; play(g, () => g.part === 'eat', () => { if (g.part !== 'ski') return; for (const o of g.objs().filter(id)) skis.push([g.run, g.t, o]); });
  for (const [, t, o] of skis) if (t < 0) assert(o[2] + Math.abs(o[5]) / 2 < 5 || o[2] - Math.abs(o[5]) / 2 > 1275, `waiting in view at ${o[2]}`); g.run = 1; g.part = 'ski'; g.all()[0].fin = 1; assert(!g.objs().some(o => o[0] === 4000 + g.all()[0].id));
});
test('over the line there is time to celebrate before any worm shows', () => {
  const g = game(1, false), [a] = g.all(); a.d = 7590; g.t = 5; play(g, () => a.fin); assert.equal(g.pad(1).label, 'CELEBRATE!'); let up = 0; const t = play(g, () => a.party <= 0, () => { g.act(1, { tap: 0 }); up = Math.max(up, a.z); if (a.party > .6) assert(!g.holes.some(h => h.up > 0)); });
  assert(t > 3 && up > 40 && a.cheer > 3); assert.equal(g.pad(1).b, 'PECK');
});
test('the secrets: a hug, a high five, a sniff, a plant, a dance and flowers', () => {
  const g = game(2, false), [a, b] = g.all(); a.x = b.x = 700; a.y = b.y = 450; g.mum = 0; g.go('panic', 0); assert.equal(g.pad(1).b, 'HUG HER'); g.act(1, { tap: 1 }); play(g, () => a.hugging <= 0 || a.love > 0); assert(a.love > 0 && a.x < 400); play(g, () => a.hugging <= 0); assert(a.v > 500); assert.equal(g.pad(1).label, 'PANIC!');
  g.slope([a, b]); g.slope([a, b]); play(g, () => g.canFive(a)); assert.equal(g.pad(1).b, 'HIGH FIVE'); g.act(1, { tap: 1 }); assert(g.wave > 0); assert(!g.canFive(a));
  g.go('eat', -2); g.act(1, { tap: 0 }); assert.equal(a.nose, 1); assert.equal(a.licks, 0); assert.equal(g.pad(1).type, 'wait');
  g.go('tax', 0); g.ask(a); g.act(1, { c: 4 }); a.x = 640; a.y = 455; g.step(1 / 30); assert.equal(g.plant, 1); g.step(1 / 30); assert.equal(g.plant, 1, 'one drink at a time');
  a.loose = false; a.cool = 0; g.go('grad', 0); for (let i = 0; i < 182; i++) { g.act(1, { tap: 0 }); g.step(1 / 30); } assert(a.thrown !== null); g.act(1, { tap: 0 }); assert.equal(a.dance, 0, 'still mashing is not a dance'); for (let i = 0; i < 40; i++) g.step(1 / 30); g.act(1, { tap: 0 }); assert.equal(a.dance, 1); assert.equal(a.eggs, 5);
  play(g, () => g.part === 'prize'); g.prizes[0].who = [2]; g.act(1, { tap: 0 }); assert.equal(g.flowers.length, 1); g.act(2, { tap: 0 }); assert(b.nod > 0); assert(g.prizes.some(q => q.title === 'FOUND THE MOST SECRETS' && q.who[0] === 1));
});
test('when every person is running around, the tax office gives up', () => {
  const g = game(3, false); g.go('tax', 0); const l = g.all(); l.forEach(a => g.ask(a)); l[2].bot = true; g.act(1, { c: 4 }); for (let i = 0; i < 300; i++) g.step(1 / 30); assert.equal(g.part, 'tax', 'somebody is still at a desk'); g.act(2, { c: 4 }); const t = play(g, () => g.part !== 'tax'); assert(t > 6 && t < 9, String(t)); assert.equal(g.part, 'grad');
});
test('a hugged mother comes skiing instead of chasing', () => { const g = game(2, false); g.happy = true; g.slope(g.all()); g.t = 1; for (const a of g.all()) a.x = 500; const o = g.objs(), m = o.find(q => q[0] === 1), x = game(2, false); x.slope(x.all()); x.t = 1; for (const a of x.all()) a.x = 500; assert(m[2] > 500); assert(x.objs().find(q => q[0] === 1)[2] < 400); });
