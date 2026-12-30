// Too Many Drivers: one sleigh, and everyone steers it at once. It follows the average of every thumb.
import { Base, W, clamp, night, register } from './base.js';
const S = register('sleigh', 'cloud', 'tree', 'present', 'gold', 'ring');

class TooManyDrivers extends Base {
  setup() { this.x = 230; this.y = 330; this.vy = 0; this.vx = 0; this.d = 0; this.lives = 3; this.got = 0; this.safe = 2; this.o = []; this.gap = 0; this.t = 0; }
  step(dt) {
    this.t += dt; const l = this.all(), n = l.length || 1, mx = l.reduce((s, a) => s + a.in.mx, 0) / n, my = l.reduce((s, a) => s + a.in.my, 0) / n, sp = Math.min(560, 240 + this.t * 4);
    this.vy += clamp(my * 420 - this.vy, -1100 * dt, 1100 * dt); this.vx += clamp(mx * 260 - this.vx, -800 * dt, 800 * dt); this.y = clamp(this.y + this.vy * dt, 45, 600); this.x = clamp(this.x + this.vx * dt, 80, 800); this.d += sp * dt; this.safe = Math.max(0, this.safe - dt);
    if ((this.gap -= sp * dt) <= 0) { this.gap = this.r(170, 290); const k = this.rand(); if (k < .5) this.o.push({ id: this.nid++, k: 'cloud', x: W + 80, y: this.r(70, 420), r: 44, s: 120 }); else if (k < .75) this.o.push({ id: this.nid++, k: 'tree', x: W + 80, y: 560, r: 62, s: 200 }); if (this.rand() < .75) this.o.push({ id: this.nid++, k: this.rand() < .2 ? 'gold' : 'present', x: W + 200, y: this.r(70, 520), r: 30, s: 48 }); }
    this.o = this.o.filter(o => { o.x -= sp * dt; const gift = o.k === 'gold' || o.k === 'present'; if (Math.hypot(o.x - this.x, o.y - this.y) < o.r + 26) { if (gift) { this.got += o.k === 'gold' ? 5 : 1; this.e.push(['g', o.x, o.y, 0]); return false; } if (this.safe <= 0) { this.lives--; this.safe = 2; this.e.push(['x', this.x, this.y, 0]); } } return o.x > -120; });
    if (this.lives <= 0 || this.t > 150) this.done = true;
  }
  team() { const s = this.got; return { score: s, text: `Together you delivered ${s} presents in ${Math.round(this.t)} seconds`, unit: 'presents' }; }
  cam() { return this.d; } snowfall() { return 1200; } hud() { return []; }
  bands() { return [[0, 260, .02], [260, 150, .2], [410, 250, .6]]; }
  msg() { return `Lives ${this.lives}   Presents ${this.got}   Steer together!`; }
  pad() { return { type: 'stick', a: 'EVERYONE STEERS' }; }
  scene() { const o = night([['c', 1000, 90, 44, '#f6efcf']]); for (let i = 0; i < 8; i++) o.push(['p', i % 2 ? '#2b4475' : '#243b68', [i * 160, 410, i * 160 + 80, 280 + i % 3 * 26, i * 160 + 160, 410]]); o.push(['r', 0, 410, W, 250, '#1d3158']); for (let i = 0; i < 16; i++) o.push(['r', i * 80 + 8, 520 + i % 3 * 26, 60, 140, '#15233f'], ['r', i * 80 + 24, 545 + i % 3 * 26, 12, 14, i % 4 ? '#ffd75e' : '#3a4d73'], ['r', i * 80 + 2, 514 + i % 3 * 26, 72, 8, '#e8f3fa']); return o; }
  objs() { return [...this.o.map(o => [o.id, S[o.k], o.x, o.y, 0, o.s, 0]), ...(this.safe > 0 ? [[2, S.ring, this.x, this.y, 0, 120, 0]] : []), [1, S.sleigh, this.x, this.y, this.vy / 1400, 100, 0]]; }
}
export default { id: 'drivers', name: 'Too Many Drivers', how: 'One sleigh, and everyone steers it at once. Collect presents, dodge clouds and trees.', coop: true, bots: 0, min: 1, est: 90, cls: TooManyDrivers };
