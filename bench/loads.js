// The standard workloads: the busiest seconds of a real match with 8 players, found by playing the same seeded match twice.
// The same seed always gives the same match, so two versions of the code can be compared on identical action.
import { pathToFileURL } from 'node:url';
const seeded = s => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
export const load = async (dir, file) => import(pathToFileURL(dir + '/' + file).href);
// Survivors at its very worst: a late room, everyone with four strong weapons, and a crowd that never thins out.
function worst(G) {
  G.room = 10; G.lv = 12; G.next(); G.quota = G.total = 400; G.need = () => 1e9; let k = 0;
  for (const a of G.all()) { const e = k++ % 2 === 0; a.w = e ? { snowball: 5, orbit: 5, chain: 5, nova: 4 } : { snowball: 4, ember: 5, cane: 4, gumdrop: 2 }; a.fam = e ? { frost: 9, spark: 9, sweet: 3, hearth: 3 } : { frost: 3, spark: 3, sweet: 6, hearth: 6 }; a.fu = e ? { storm: 1, halo: 1 } : { flame: 1 }; a.max = a.hp = 30; }
  const hit = G.hit; G.hit = function (a, n) { hit.call(this, a, n); if (a.hp < 6) a.hp = 30; };
}
// The way from one Survivors room to the next: "trip" within a level, "level" when a new level is announced. ("full" is a normal match with the bar at the top nearly full.)
function trip(room, mode) { const G = room.game; G.room = mode === 'level' ? 2 : 1; G.next(); G.foes = []; G.quota = 0; for (let i = 0; i < 300 && !G.trip; i++) room.step(1 / 30); }
export async function games(dir) { return (await load(dir, 'games/index.js')).GAMES.map(g => g.id).concat('survivors:worst'); }
export async function record(dir, name, { players = 8, secs = 8, seed = 11 } = {}) {
  const { Room } = await load(dir, 'room.js'), { GAMES } = await load(dir, 'games/index.js'), [id, mode] = name.split(':'), meta = GAMES.find(g => g.id === id), N = secs * 30;
  const start = tv => { const room = new Room({ rand: seeded(seed), tv }); for (let i = 0; i < players; i++) room.join('t' + i, 'Player' + i, () => {}); room.intro(meta); room.play(); for (const a of room.game.all()) a.bot = true; if (mode === 'worst') worst(room.game); if (mode === 'full') room.game.meter = () => .97; return room; };
  if (mode === 'trip' || mode === 'level') { let out = null; const ticks = [], room = start(m => out && out.push(m)); trip(room, mode); room.tvJoined(); while (room.game.trip && ticks.length < 300) { out = []; room.step(1 / 30); out.load = room.load; out.objs = room.game.objs().length; ticks.push(out); } return { name, ticks, at: 0, bill: {} }; }
  if (mode === 'title') { // four people pick upgrades one after another, then the fight goes on, then a cleared room
    let out = null; const ticks = [], room = start(m => out && out.push(m)), G = room.game, l = G.all().slice(0, 4); for (const a of G.all().slice(4)) room.players.delete(a.id), G.remove?.(a.id); for (const a of l) a.bot = false; for (let i = 0; i < 90; i++) room.step(1 / 30); room.tvJoined();
    for (let i = 0; i < 390; i++) { out = []; for (const a of l) a.hp = a.max; if (i === 15 || i === 195) { G.xp = 0; G.levelUp(); } const k = i % 180; if (k > 60 && k % 25 === 0) { const w = [...(G.pick?.m.keys() || [])][0]; if (w !== undefined) G.act(w, { c: 0 }); } room.step(1 / 30); out.load = room.load; out.objs = 0; ticks.push(out); }
    return { name, ticks, at: 0, bill: {} };
  }
  let size = [], room = start(m => { if (typeof m !== 'string') size[size.length - 1] = m.length; }); for (let i = 0; i < 30 * 900 && room.phase === 'play' && (mode !== 'worst' || i < 30 * 16); i++) { size.push(0); room.step(1 / 30); }
  if (!size.some(Boolean)) return null; // a text game: nothing to draw
  let sum = 0, best = 0, at = 0; for (let i = 0; i < size.length; i++) { sum += size[i] - (size[i - N] || 0); if (i >= N && sum > best) { best = sum; at = i - N + 1; } }
  let out = null; const ticks = [], bill = {}; room = start(m => out && out.push(m)); for (let i = 0; i < at; i++) room.step(1 / 30); room.tvJoined();
  for (let i = 0; i < N && room.phase === 'play'; i++) { out = []; const c = room.game.objs().length; room.step(1 / 30); ticks.push(out); out.load = room.load || 0; out.objs = c; for (const k in room.pic?.bill) bill[k] = (bill[k] || 0) + room.pic.bill[k] / N; bill.talk = (bill.talk || 0) + (room.talk || 0) / N; }
  return { name, ticks, at: Math.round(at / 30), bill: Object.fromEntries(Object.entries(bill).map(([k, v]) => [k, Math.round(v)]).filter(q => q[1])) };
}
