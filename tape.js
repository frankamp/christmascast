// Records every match so it can be played again exactly. A game depends only on its random numbers, the time steps and what
// the players press, so a recording is just those: a few dozen KB for five minutes. It also keeps the game's own diary
// (levels, upgrades, who fell), which stays readable after the rules have changed and an exact replay is no longer possible.
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
const KEEP = 300;
export const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const who = p => ({ id: p.id, name: p.name, slot: p.slot, bot: !!p.bot }); // never the token that identifies a phone
const print = g => crypto.createHash('sha1').update(JSON.stringify([g.objs(), g.all().map(a => [a.id, a.score, a.hp]), g.done])).digest('hex').slice(0, 12); // where everything is: equal only if the replay is exact
// The rules a recording was made with.
export const rules = () => { const h = crypto.createHash('sha1'), d = new URL('./games/', import.meta.url); for (const f of fs.readdirSync(d).sort()) if (f.endsWith('.js')) h.update(fs.readFileSync(new URL(f, d))); return h.digest('hex').slice(0, 12); };

export class Tape {
  constructor(meta, players, seed) { this.head = { v: 1, game: meta.id, at: new Date().toISOString(), seed, players: players.map(who) }; this.steps = []; this.todo = []; this.time = 0; this.screen = []; this.held = []; this.quiet = []; this.renewed = []; this.air = []; }
  note(kind, args) { this.todo.push([kind, ...args.map(x => kind === 'add' ? who(x) : structuredClone(x))]); }
  // Once a second from the Chromecast: [time, frames a second, slowest frame, longest wait for a picture, round trip, pictures skipped because the Wi-Fi was behind, new pictures that arrived]
  silent(s) { this.quiet.push([Math.round(this.time * 10) / 10, Math.round(s * 10) / 10]); }
  renew() { this.renewed.push(Math.round(this.time * 10) / 10); } // the screen was given a new connection
  ping(ms) { if (this.air.length < 2000) this.air.push([Math.round(this.time * 10) / 10, Math.round(ms)]); } // the Chromecast itself, not the page on it, answered this late
  seen(m, skipped) { if (this.screen.length < 7200) this.screen.push([Math.round(this.time * 10) / 10, m.fps, m.worst, m.wait || 0, m.rtt, skipped, m.pics].map(v => Number(v) || 0)); }
  step(dt) { this.time += dt; this.steps.push(this.todo.length ? [dt, this.todo] : dt); this.todo = []; }
  end(g) { return { ...this.head, seconds: Math.round(this.steps.reduce((a, s) => a + (s[0] ?? s), 0)), finished: g.done, result: g.team() || g.all().map(a => [a.p.name, a.score]), diary: g.diary, print: print(g), screen: this.screen, held: this.held, quiet: this.quiet, renewed: this.renewed, air: this.air, steps: this.steps }; }
}
// Plays a recording again. each(game, dt) is called after every step. Returns the game and whether it ended exactly as it did then.
export function replay(tape, meta, each = () => {}) {
  const g = new meta.cls(tape.players, seeded(tape.seed)); g.e = [];
  for (const s of tape.steps) { const dt = s[0] ?? s; for (const [k, ...a] of s[1] || []) g[k](...a); g.age += dt; g.step(dt); each(g, dt); g.e = []; g.ink = null; }
  return { game: g, exact: print(g) === tape.print };
}
export const read = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
export function saver(dir) { // dir: a URL ending in /
  const code = rules(); return tape => zlib.gzip(JSON.stringify({ code, ...tape }), (e, b) => { if (e) return console.error('Could not save the recording:', e.message);
    try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(new URL(`${tape.at.replace(/[:.]/g, '-')}-${tape.game}.json.gz`, dir), b); for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json.gz')).sort().slice(0, -KEEP)) fs.unlinkSync(new URL(f, dir)); } catch (e) { console.error('Could not save the recording:', e.message); } });
}
