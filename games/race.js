// Reindeer Dash: tap left, right, left, right.
import { Base, snow, register } from './base.js';
const S = register('deer');

class ReindeerDash extends Base {
  setup() { this.heat = 0; this.HEATS = 3; }
  init() { return { x: 70, v: 0, last: -1, fin: 0, rate: this.r(4.6, 6.6), nt: 0 }; }
  begin() { this.next(); }
  next() { this.heat++; this.t = -3; this.order = 0; this.first = 0; for (const a of this.all()) Object.assign(a, { x: 70, v: 0, last: -1, fin: 0 }); }
  act(id, m) { const a = this.P.get(id); if (a && (m.tap === 0 || m.tap === 1)) this.stride(a, m.tap); }
  stride(a, i) { if (this.t < 0 || a.fin || a.last === i) return; a.last = i; a.v = Math.min(300, a.v + 20); }
  step(dt) {
    this.t += dt; if (this.t < 0) return; const n = this.P.size;
    for (const a of this.all()) {
      if (a.fin) continue;
      if (a.bot && (a.nt -= dt) <= 0) { a.nt = this.r(.7, 1.3) / a.rate; this.stride(a, a.last === 0 ? 1 : 0); }
      a.v *= Math.exp(-1.2 * dt); a.x += a.v * dt;
      if (a.x >= 1190) { a.x = 1190; a.fin = ++this.order; a.score += Math.max(1, n - this.order + 1); this.e.push([this.order === 1 ? 'G' : 'g', a.x, this.y(a), a.slot]); if (!this.first) this.first = this.t; }
    }
    if (this.order >= n || this.t > 30 || (this.first && this.t > this.first + 7)) { if (this.heat >= this.HEATS) this.done = true; else this.next(); }
  }
  y(a) { const l = this.all(), h = Math.min(105, 580 / l.length); return 350 + (l.indexOf(a) - (l.length - 1) / 2) * h; }
  msg() { return this.t < 0 ? `Heat ${this.heat} of ${this.HEATS}: ${Math.ceil(-this.t)}...` : `Heat ${this.heat} of ${this.HEATS}: tap left, right, left, right!`; }
  pad() { return { type: 'mash', a: 'LEFT', b: 'RIGHT' }; }
  scene() { return snow([['r', 1205, 40, 14, 600, '#c62f36'], ...Array.from({ length: 15 }, (_, i) => ['r', 1205, 40 + i * 40, 14, 20, '#ffffff']), ['r', 100, 40, 4, 600, '#7f9fb8']]); }
  objs() { const s = Math.min(76, 620 / this.P.size); return this.all().map(a => [a.id, S.deer, a.x, this.y(a), a.fin || this.t < 0 ? 0 : Math.sin(a.x / 14) * .14, s, a.slot, 1]); }
}
export default { id: 'race', name: 'Reindeer Dash', how: 'Tap left, right, left, right as fast as you can. Three heats.', bots: 4, min: 1, est: 55, cls: ReindeerDash };
