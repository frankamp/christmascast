import { Game as TankGame, WALLS } from './tank-sim.js';
import { Base, blank, snow, register } from './base.js';
const S = register('hull', 'turret', 'snowball', 'ring');

class SnowTanks extends Base {
  setup() { this.g = new TankGame(this.rand); this.g.fillBots = () => {}; this.T = 90; }
  add(p) {
    if (this.P.has(p.id)) return;
    const t = this.g.add(p.name, !!p.bot); if (!t) return;
    t.slot = p.slot; this.P.set(p.id, { p, id: p.id, slot: p.slot, bot: !!p.bot, score: 0, in: blank(), t });
  }
  remove(id) { const a = this.P.get(id); if (a) { this.g.remove(a.t.id); this.P.delete(id); } }
  step(dt) {
    this.T -= dt;
    for (const a of this.all()) if (!a.bot) a.t.in = { ...a.in, f: a.in.f || Math.hypot(a.in.ax, a.in.ay) > .35 };
    this.g.step(dt);
    for (const a of this.all()) a.score = a.t.score;
    for (const e of this.g.events) this.e.push(e.slice(0, 4)); this.g.events = [];
    if (this.g.winner || this.T <= 0) this.done = true;
  }
  left() { return this.T; }
  pad() { return { type: 'twin', a: 'DRIVE', b: 'AIM + THROW' }; }
  scene() { return snow([...WALLS.flatMap(([x, y, w, h]) => [['r', x + 5, y + 6, w, h, '#7f9fb8'], ['r', x, y, w, h, '#5c3d2e'], ['r', x, y, w, 9, '#f4f9ff']]), ['qr', 575, 265, 130]]); }
  objs() {
    const o = [];
    for (const { t, slot } of this.all()) if (t.dead <= 0) {
      o.push([t.id, S.hull, t.x, t.y, t.a, 60, slot], [t.id + .5, S.turret, t.x, t.y, t.ta, 60, slot, 1, t.hp / 3]);
      if (t.shield > 0) o.push([t.id + .2, S.ring, t.x, t.y, 0, 72, 0]);
    }
    for (const s of this.g.shots) o.push([s.id, S.snowball, s.x, s.y, 0, 18, 0]);
    return o;
  }
}
export default { id: 'tanks', name: 'Snow Tanks', how: 'Drive with one thumb, aim and throw with the other. Three hits knocks a tank out. First to 10 wins.', bots: 4, min: 1, est: 90, cls: SnowTanks };
