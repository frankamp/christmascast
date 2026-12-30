// What happened in a recorded match: node bench/replay.js            lists the recordings
//                                    node bench/replay.js last        the story of the newest one (or give a file name)
//                                    node bench/replay.js last watch  plays it again at http://localhost:3100/tv
import fs from 'node:fs';
import { read, replay, rules } from '../tape.js'; import { GAMES } from '../games/index.js';
const dir = new URL('../data/games/', import.meta.url), [want, watch] = process.argv.slice(2), all = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.gz')).sort() : [], clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
if (!want) { for (const f of all) { const t = read(new URL(f, dir)); console.log(f, clock(t.seconds), t.players.filter(p => !p.bot).map(p => p.name).join(', '), t.finished ? '' : '(left early)', t.result.text || ''); } process.exit(0); }
const f = want === 'last' ? all.at(-1) : want; if (!f) { console.log('Nothing recorded yet.'); process.exit(1); }
const t = read(new URL(f, dir)), meta = GAMES.find(g => g.id === t.game); console.log(`${t.game}, ${clock(t.seconds)}, ${t.players.map(p => p.name + (p.bot ? ' (computer)' : '')).join(', ')}, ${t.finished ? 'finished' : 'left early'}. ${t.result.text || JSON.stringify(t.result)}`);
for (const [at, ...x] of t.diary) console.log(clock(at).padStart(6), x.join(' '));
const bad = (t.screen || []).filter(s => s[2] > 250 || s[3] > 250); if (t.screen) console.log(bad.length ? `\nHiccups on the screen (over a quarter of a second):` : '\nNo hiccups on the screen.');
for (const [at, fps, worst, wait, rtt, skipped] of bad) console.log(clock(at).padStart(6), wait > worst + 100 ? `the Wi-Fi went quiet for ${wait} ms` : `the screen itself was stuck for ${worst} ms`, `(${fps} fps, round trip ${rtt} ms, ${skipped} pictures skipped)`);
const few = (t.screen || []).filter(s => s[6] !== undefined && s[1] > 0 && s[6] < 15); if (few.length) console.log(`Fewer than 15 new pictures a second for ${few.length} seconds, from ${clock(few[0][0])}`);
if (t.renewed?.length) console.log(`The screen got a new connection at ${t.renewed.map(clock).join(', ')}`);
if (t.air) console.log(t.air.length ? `The Chromecast itself was slow to answer, so blame the Wi-Fi: ${t.air.slice(0, 20).map(([at, ms]) => `${clock(at)} (${ms} ms)`).join(', ')}` : 'The Chromecast itself always answered quickly.');
if (t.quiet?.length) console.log(`The screen stopped answering: ${t.quiet.map(([at, s]) => `${clock(at)} for ${s} s`).join(', ')}`);
if (t.held?.length) console.log(`The match stood still for the Wi-Fi ${t.held.length} times: ${t.held.map(([at, s]) => `${clock(at)} for ${s} s`).join(', ')}`);
if (t.code !== rules()) console.log('The rules have changed since, so playing it again will drift away from what really happened.');
if (!watch) { console.log(replay(t, meta).exact ? 'Played again: it ends exactly the same.' : 'Played again: it ends differently.'); process.exit(0); }
const { Room } = await import('../room.js'), { play } = await import('./tv.js'); let out = []; const ticks = [], r = new Room({ tv: m => out.push(m) }); r.meta = meta; r.phase = 'play';
replay(t, meta, (g, dt) => { r.game = g; r.now += dt; r.flush(); ticks.push(out); out = []; });
console.log('Open http://localhost:3100/tv to watch.'); await play([{ dir: new URL('..', import.meta.url).pathname.replace(/\/$/, ''), ticks, secs: ticks.length / 30 + 1 }], { port: 3100, limit: 3600 }); process.exit(0);
