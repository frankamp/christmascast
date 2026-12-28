// Shared pieces for games. A game is a pure simulation: no sockets, no timers, everything driven by step(dt).
// What each kind of effect costs the TV is in budget.js, and a test fails if a game's busiest second asks for too much.
import { W, H } from './tank-sim.js';
export { W, H };
// Sprite names become small numbers on the wire. Register them when the module loads; public/sprites.js paints them.
export const SPR = [];
export const register = (...names) => { for (const n of names) if (!SPR.includes(n)) SPR.push(n); return Object.fromEntries(names.map(n => [n, SPR.indexOf(n)])); };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const BRISK = 3800;
export const blank = () => ({ mx: 0, my: 0, ax: 0, ay: 0, f: false });

export class Base {
  constructor(players, rand = Math.random) {
    this.rand = rand; this.P = new Map(); this.e = []; this.done = false; this.nid = 1000; this.key = '0'; this.ink = null; this.diary = []; this.age = 0;
    this.setup(); for (const p of players) this.add(p); this.begin();
  }
  setup() {} begin() {} init() { return {}; }
  add(p) { if (!this.P.has(p.id)) this.P.set(p.id, { p, id: p.id, slot: p.slot, bot: !!p.bot, score: 0, in: blank(), ...this.init(p) }); }
  remove(id) { this.P.delete(id); }
  input(id, m) { const a = this.P.get(id); if (a) Object.assign(a.in, m); }
  jot(...x) { if (this.diary.length < 3000) this.diary.push([Math.round(this.age * 10) / 10, ...x]); } // one line in the recording's diary: what happened, in words
  act() {}            // one-off input: a tap, an answer, a pen stroke
  step() {}
  all() { return [...this.P.values()]; }
  pad() { return { type: 'wait', title: 'Watch the TV' }; }
  panel() { return null; }  // text screen instead of the canvas
  scene() { return []; }    // static background, resent when this.key changes
  objs() { return []; }     // [id, sprite, x, y, angle, size, slot, showName, bar, frame, blue bar instead of green]
  cam() { return 0; }       // horizontal scroll, used with bands()
  bands() { return null; }  // [[y, height, speed]]: slices of the background that scroll at their own speed
  orbs() { return []; }     // [owner id, how many, radius, colour slot, angle, spin, list of sprites to use in turn instead of the bauble]: circling things, placed by picture.js
  rings() { return []; }    // [x, y, radius]: thin circles, for showing a range
  meter() { return null; }  // 0 to 1: a thin progress bar across the whole top of the picture
  villain() { return null; } // [health from 0 to 1, stages]: a final boss's health, in place of the progress bar
  snowfall() { return 0; }  // flakes drawn over the scene, moved entirely by the graphics chip
  hud() { return this.all().sort((a, b) => b.score - a.score).slice(0, 8).map(a => [a.p.name, a.score, a.slot]); } // names in the top bar
  team() { return null; }   // co-op games: { score, text, unit }
  banner() { return null; } // giant text over the paused game: { id, big, sub, t, who: [[name, slot, what they chose]], live: the fight goes on behind it, high: smaller and near the top }
  left() { return null; }
  msg() { return ''; }
  r(a, b) { return a + this.rand() * (b - a); }
  shuffle(l) { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  // acc: how fast an elf answers the stick. At BRISK a full turn from left to right takes about a tenth of a second; at 1300 it took a third.
  drive(a, speed, acc, dt) {
    const m = Math.hypot(a.in.mx, a.in.my), k = m > 1 ? 1 / m : 1, go = m > .1;
    const dx = (go ? a.in.mx * k * speed : 0) - a.vx, dy = (go ? a.in.my * k * speed : 0) - a.vy, d = Math.hypot(dx, dy), f = d ? Math.min(1, acc * dt / d) : 0;
    a.vx += dx * f; a.vy += dy * f; a.x += a.vx * dt; a.y += a.vy * dt;
  }
}
export const snow = (extra = []) => [['r', 0, 0, W, H, '#a9c6db'], ...[[180, 140, 130], [560, 90, 90], [980, 190, 150], [330, 480, 160], [760, 530, 120], [1150, 520, 110]].map(([x, y, r]) => ['c', x, y, r, '#b7d1e3']), ...extra];
export const night = (extra = []) => [['r', 0, 0, W, H, '#16264a'], ...Array.from({ length: 40 }, (_, i) => ['c', (i * 397) % W, (i * 211) % 430, 1.5 + i % 3, '#dfe9ff']), ...extra];

