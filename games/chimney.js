// Chimney Drop: sleighs cross the sky, and each present falls with the sleigh's speed. Tap to let go at the right moment.
import { Base, W, night, register } from './base.js';
const S = register('sleigh', 'present', 'star');

const CHIM = [[150, 70, 2], [400, 50, 3], [640, 92, 1], [880, 46, 3], [1130, 62, 2]], TOP = 500, GRAV = 520;
class ChimneyDrop extends Base {
  setup() { this.T = 50; this.drops = []; this.star = 1; this.starT = 7; this.n = 0; }
  init() { const lane = this.n++ % 6; return { lane, x: this.r(100, W - 100), dir: lane % 2 ? -1 : 1, cd: 0 }; }
  y(a) { return 55 + a.lane * 46; }
  act(id, m) { const a = this.P.get(id); if (a && m.tap !== undefined) this.release(a); }
  release(a) { if (a.cd > 0 || this.done) return; a.cd = .55; this.drops.push({ id: this.nid++, slot: a.slot, own: a.id, x: a.x, y: this.y(a) + 18, vx: a.dir * 115, vy: 0 }); this.e.push(['f', a.x, this.y(a) + 20, a.slot]); }
  step(dt) {
    this.T -= dt; if (this.T <= 0) { this.done = true; return; }
    if ((this.starT -= dt) <= 0) { this.starT = 7; this.star = (this.star + 1 + Math.floor(this.rand() * 4)) % 5; }
    for (const a of this.all()) {
      a.cd = Math.max(0, a.cd - dt); a.x += a.dir * 230 * dt;
      if (a.x < -50 || a.x > W + 50) { a.lane = (a.lane + 1) % 6; a.dir = a.lane % 2 ? -1 : 1; a.x = a.dir > 0 ? -45 : W + 45; } // everyone gets a turn at every height
      if (a.bot && a.cd <= 0) { const t = Math.sqrt(2 * (TOP - this.y(a) - 18) / GRAV), lx = a.x + a.dir * 115 * t; if (CHIM.some(c => Math.abs(lx - c[0]) < c[1] * .6) && this.rand() < .09) this.release(a); }
    }
    this.drops = this.drops.filter(d => {
      const was = d.y; d.vy += GRAV * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (was < TOP && d.y >= TOP) { const i = CHIM.findIndex(c => Math.abs(d.x - c[0]) < c[1] / 2 + 6); if (i >= 0) { const a = this.P.get(d.own); if (a) a.score += CHIM[i][2] * (i === this.star ? 2 : 1); this.e.push([i === this.star ? 'G' : 'g', CHIM[i][0], TOP, d.slot]); return false; } }
      return d.y < 590 && d.x > -40 && d.x < W + 40;
    });
  }
  left() { return this.T; }
  pad() { return { type: 'button', label: 'DROP!' }; }
  scene() { return night(CHIM.flatMap(([x, w, v]) => [['r', x - 105, 570, 210, 90, '#3a2a3f'], ['p', '#f1f6ff', [x - 122, 575, x, 528, x + 122, 575]], ['r', x - w / 2 - 6, TOP, w + 12, 62, '#8c3b32'], ['r', x - w / 2 - 10, TOP - 4, w + 20, 12, '#f4f9ff'], ['r', x - w / 2, TOP - 2, w, 8, '#1a1014'], ['t', String(v), x, 618, 40, '#ffd75e']])); }
  objs() { return [[1, S.star, CHIM[this.star][0], TOP - 34, 0, 46, 0], ...this.drops.map(d => [d.id, S.present, d.x, d.y, 0, 32, 0]), ...this.all().map(a => [a.id, S.sleigh, a.x, this.y(a), 0, a.dir * 68, a.slot, 1])]; }
}

export default { id: 'chimney', name: 'Chimney Drop', how: 'Tap to drop a present from your sleigh into a chimney. Narrow chimneys score more. The star doubles it.', bots: 3, min: 1, est: 50, cls: ChimneyDrop };
