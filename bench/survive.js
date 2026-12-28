// How a run of Christmas Survivors goes for computer players: node bench/survive.js <players> <runs>
// Used to check that a change to levelling or rooms leaves the difficulty where it was.
import { ChristmasSurvivors, TUNE, ROOMS } from '../games/survivors.js';
if (process.env.TUNE) Object.assign(TUNE, JSON.parse(process.env.TUNE));
const [n, runs] = process.argv.slice(2).map(Number), rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let won = 0, rooms = 0, gaps = [], short = 0, end = 0, time = 0, early = 0, wins = 0; const by = [], len = [], reach = [];
for (let r = 0; r < runs; r++) {
  const g = new ChristmasSurvivors(Array.from({ length: n }, (_, i) => ({ id: i + 1, name: 'P' + i, slot: i, bot: true })), rng(r * 977 + 5)); let t = 0, last = 0, lv = g.lv, rm = 1, rt = 0;
  while (!g.done && t < 1500) { g.step(1 / 30); t += 1 / 30; g.e.length = 0; if (g.room !== rm) { (len[rm] ||= []).push(t - rt); (reach[g.room] ||= []).push(g.lv); rm = g.room; rt = t; } if (g.lv !== lv) { lv = g.lv; gaps.push(t - last); (by[lv] ||= []).push(t - last); if (t - last < 8) short++; last = t; if (t < 60) early++; } }
  won += !!g.won; if (g.won) wins += t; rooms += g.won ? g.room : g.room - 1; end += g.lv; time += t;
}
gaps.sort((a, b) => a - b); const f = x => x.toFixed(1);
console.log(`${n} players: won ${won}/${runs}, rooms ${f(rooms / runs)} of ${ROOMS} (${Math.round(rooms / runs / ROOMS * 100)}%), last level ${f(end / runs)}, minutes ${f(time / runs / 60)}, average gap ${f(gaps.reduce((a, b) => a + b, 0) / gaps.length)}, usual ${f(gaps[gaps.length >> 1])}, ${Math.round(short / gaps.length * 100)}% under 8 s, first minute ${f(early / runs)}`);
if (process.env.SHORT) process.exit(0);
const avg = l => l && l.length > 1 ? Math.round(l.reduce((a, b) => a + b) / l.length) : '-';
console.log(`   seconds to reach level 2, 3, ...: ${by.slice(2).map(avg).join(' ')}\n   seconds in room 1, 2, ...: ${len.slice(1).map(avg).join(' ')}\n   team level on entering room 2, 3, ...: ${reach.slice(2).map(avg).join(' ')}; a won run takes ${won ? f(wins / won / 60) : '-'} minutes`);
