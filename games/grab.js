// Present Grab: collect presents, and run from the Grump who steals them.
import { Base, W, H, clamp, blank, snow, register, BRISK } from './base.js';
const S = register('gold', 'present', 'elf', 'grump');

const TREES = [[330, 190], [950, 190], [330, 470], [950, 470], [640, 330]];
class PresentGrab extends Base {
  setup() { this.T = 60; this.items = []; this.g = { x: 640, y: 60, vx: 0, vy: 0, nap: 3, in: blank() }; }
  spot() { for (let i = 0; i < 40; i++) { const x = this.r(60, W - 60), y = this.r(70, H - 50); if (TREES.every(t => Math.hypot(t[0] - x, t[1] - y) > 75)) return [x, y]; } return [100, 100]; }
  init() { const [x, y] = this.spot(); return { x, y, vx: 0, vy: 0, stun: 0, safe: 2 }; }
  drop(x, y) { this.items.push({ id: this.nid++, x: clamp(x, 40, W - 40), y: clamp(y, 60, H - 40), gold: this.rand() < .18 }); }
  solid(a, r) {
    a.x = clamp(a.x, r, W - r); a.y = clamp(a.y, r + 20, H - r);
    for (const [x, y] of TREES) { const dx = a.x - x, dy = a.y - y, d = Math.hypot(dx, dy) || 1; if (d < r + 34) { a.x = x + dx / d * (r + 34); a.y = y + dy / d * (r + 34); } }
  }
  chase(a, t, k = 1) { const d = Math.hypot(t.x - a.x, t.y - a.y) || 1; let x = (t.x - a.x) / d, y = (t.y - a.y) / d;
    for (const [tx, ty] of TREES) { const dx = a.x - tx, dy = a.y - ty, q = Math.hypot(dx, dy); if (q < 85) { x += -dy / q * .9; y += dx / q * .9; } } // slide round trees
    a.in.mx = x * k; a.in.my = y * k; }
  step(dt) {
    this.T -= dt; if (this.T <= 0) { this.done = true; return; }
    while (this.items.length < 7 + this.P.size) this.drop(...this.spot());
    const g = this.g;
    for (const a of this.all()) {
      a.safe = Math.max(0, a.safe - dt); a.stun = Math.max(0, a.stun - dt);
      if (a.bot && this.items.length) { let b = null, bd = 1e9; for (const i of this.items) { const d = Math.hypot(i.x - a.x, i.y - a.y) - (i.gold ? 120 : 0) + (i.id * 37 + a.slot * 91) % 90; if (d < bd) { bd = d; b = i; } } this.chase(a, b, .72); }
      if (a.stun > 0) { a.vx = a.vy = 0; continue; }
      this.drive(a, 235, BRISK, dt); this.solid(a, 24);
      this.items = this.items.filter(i => { if (Math.hypot(i.x - a.x, i.y - a.y) > 42) return true; a.score += i.gold ? 3 : 1; this.e.push([i.gold ? 'G' : 'g', i.x, i.y, a.slot]); return false; });
    }
    if ((g.nap -= dt) <= 0) {
      let t = null, bd = 1e9; for (const a of this.all()) { if (a.safe > 0) continue; const d = Math.hypot(a.x - g.x, a.y - g.y) - Math.min(a.score, 20) * 12; if (d < bd) { bd = d; t = a; } }
      if (t) { this.chase(g, t); this.drive(g, 168 + (60 - this.T), 700, dt); this.solid(g, 28);
        if (Math.hypot(t.x - g.x, t.y - g.y) < 50) { const n = Math.min(3, t.score); t.score -= n; t.stun = 1; t.safe = 3.5; g.nap = 1.2; for (let i = 0; i < n; i++) this.drop(t.x + this.r(-110, 110), t.y + this.r(-110, 110)); this.e.push(['x', t.x, t.y, t.slot]); } }
    }
  }
  left() { return this.T; }
  pad() { return { type: 'stick', a: 'RUN' }; }
  scene() { return snow(TREES.map(([x, y]) => ['spr', 'tree', 0, x, y - 14, 110])); }
  objs() { return [...this.items.map(i => [i.id, i.gold ? S.gold : S.present, i.x, i.y, 0, 44, 0]), ...this.all().map(a => [a.id, S.elf, a.x, a.y, a.stun > 0 ? 1.4 : 0, 62, a.slot, 1]),
    [1, S.grump, this.g.x, this.g.y, 0, 74, 0]]; }
}
export default { id: 'grab', name: 'Present Grab', how: 'Run over presents to collect them. Gold is worth 3. Keep away from the Grump, who steals them!', bots: 4, min: 1, est: 60, cls: PresentGrab };
