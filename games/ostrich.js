// Ostrich Derby: jump the candy canes, and sprint without running out of puff.
import { Base, W, clamp, register } from './base.js';
const S = register('hurdle', 'post', 'ostrich');

// Parallax slices, a run cycle picked by distance travelled, and snow computed on the graphics chip.
class OstrichDerby extends Base {
  setup() { this.heat = 0; this.HEATS = 2; this.LEN = 7600; }
  init() { return { d: 0, v: 0, z: 0, vz: 0, st: 1, puff: false, fin: 0, trip: 0, hop: 0 }; }
  begin() { this.next(); }
  next() { this.heat++; this.t = -3; this.order = 0; this.first = 0; this.hur = []; for (let x = 900; x < this.LEN - 300; x += this.r(330, 620)) this.hur.push(Math.round(x)); for (const a of this.all()) Object.assign(a, this.init(), { skill: this.r(.72, .93) }); }
  jump(a) { if (a.z <= 0 && a.trip <= 0 && this.t > 0 && !a.fin) { a.vz = 430; a.z = .1; } }
  act(id, m) { const a = this.P.get(id); if (a && m.tap === 0) this.jump(a); }
  step(dt) {
    this.t += dt; if (this.t < 0) return; const n = this.P.size;
    for (const a of this.all()) {
      if (a.fin) { a.d += 200 * dt; continue; }
      if (a.bot) { const h = this.hur.find(x => x > a.d); if (h && h - a.d < a.v * .3 && a.hop !== h) { a.hop = h; if (this.rand() < a.skill) this.jump(a); } a.in.f = a.puff ? false : a.st > .25 || a.in.f; }
      const run = a.in.f && !a.puff && a.trip <= 0; a.st = clamp(a.st + (run ? -.3 : .2) * dt, 0, 1); if (a.st <= 0) a.puff = true; if (a.st > .45) a.puff = false;
      a.trip = Math.max(0, a.trip - dt); const want = a.trip > 0 ? 70 : a.puff ? 210 : run ? 430 : 300; a.v += clamp(want - a.v, -900 * dt, 420 * dt);
      const was = a.d; a.d += a.v * dt; if (a.z > 0 || a.vz > 0) { a.vz -= 1350 * dt; a.z = Math.max(0, a.z + a.vz * dt); if (a.z === 0) a.vz = 0; }
      if (a.trip <= 0 && a.z < 16 && this.hur.some(x => was < x && a.d >= x)) { a.trip = .75; a.v = 60; this.e.push(['x', this.sx(a), this.y(a), a.slot]); }
      if (a.d >= this.LEN) { a.fin = ++this.order; a.score += Math.max(1, n - a.fin + 1); this.e.push([a.fin === 1 ? 'G' : 'g', this.sx(a), this.y(a), a.slot]); this.first ||= this.t; }
    }
    if (this.order >= n || this.t > 60 || (this.first && this.t > this.first + 8)) { if (this.heat >= this.HEATS) this.done = true; else this.next(); }
  }
  cam() { return clamp(Math.max(0, ...this.all().map(a => a.d)) - 760, 0, this.LEN - 900); }
  slant(a) { const n = this.P.size; return ((n - 1) / 2 - this.all().indexOf(a)) * Math.min(46, 260 / n); } // lanes lean back so nobody hides behind anybody
  sx(a) { return clamp(a.d - this.cam() + 190 + this.slant(a), 45, W + 60); }
  y(a) { const l = this.all(); return 380 + (l.indexOf(a) + .5) * 250 / l.length; }
  msg() { return this.t < 0 ? `Heat ${this.heat} of ${this.HEATS}: ${Math.ceil(-this.t)}...` : `Heat ${this.heat} of ${this.HEATS}: jump the candy canes!`; }
  pad() { return { type: 'duo', a: 'JUMP', b: 'HOLD TO SPRINT' }; }
  snowfall() { return 700; }
  bands() { return [[0, 150, .03], [150, 90, .15], [240, 80, .45], [320, 340, 1]]; }
  scene() { const o = [['r', 0, 0, W, 240, '#1a2c57'], ['c', 980, 70, 36, '#f6efcf']]; for (let i = 0; i < 30; i++) o.push(['c', i * 397 % W, i * 53 % 140, 2, '#fff']);
    for (let i = 0; i < 8; i++) o.push(['p', i % 2 ? '#3a5688' : '#45639a', [i * 160, 240, i * 160 + 80, 160 + i % 3 * 18, i * 160 + 160, 240]]); o.push(['r', 0, 240, W, 80, '#2a4672']); for (let i = 0; i < 20; i++) o.push(['p', i % 2 ? '#1c5a38' : '#236b43', [i * 64, 320, i * 64 + 32, 246 + i % 3 * 10, i * 64 + 64, 320]]);
    o.push(['r', 0, 320, W, 340, '#b9d3e4'], ['r', 0, 320, W, 10, '#e8f3fa'], ['r', 0, 640, W, 20, '#8fb0c8']); for (let i = 0; i < 26; i++) o.push(['r', i * 149 % 1240, 345 + i * 67 % 280, 34, 4, '#d5e6f1']); return o; }
  objs() { const c = this.cam(), o = [], l = this.all(), s = clamp(400 / l.length, 58, 92);
    this.hur.forEach((h, i) => { const x = h - c + 190; l.forEach((a, j) => { const q = x + this.slant(a); if (q > -40 && q < W + 40) o.push([2000 + i * 16 + j, S.hurdle, q, this.y(a) + s * .22, 0, s * .55, 0]); }); });
    const f = this.LEN - c + 190; if (f < W + 60) o.push([1, S.post, f, 470, 0, 330, 0]);
    for (const a of l) o.push([a.id, S.ostrich, this.sx(a), this.y(a) - a.z, a.trip > 0 ? .5 : 0, s, a.slot, 1, a.st, a.z > 0 ? 1 : a.d / 26]); return o; }
}
export default { id: 'ostrich', name: 'Ostrich Derby', how: 'Jump the candy canes. Hold to sprint, but do not run out of puff!', bots: 4, min: 1, est: 65, cls: OstrichDerby };
