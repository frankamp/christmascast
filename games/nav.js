// Pathfinding for crowds. One flood fill from the goals gives every cell its distance, and then any number of
// walkers can just step downhill. Far cheaper than a path each, and nobody gets stuck on corners.
import { W, H } from './tank-sim.js';
const C = 40, GW = W / C, GH = Math.ceil(H / C), N = GW * GH;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), cell = (x, y) => clamp(Math.floor(y / C), 0, GH - 1) * GW + clamp(Math.floor(x / C), 0, GW - 1);
export const hits = (x, y, r, walls) => walls.some(([a, b, w, h]) => { const dx = x - clamp(x, a, a + w), dy = y - clamp(y, b, b + h); return dx * dx + dy * dy < r * r; });
export class Nav {
  constructor(walls, r = 22) { this.walls = walls; this.r = r; this.block = Array.from({ length: N }, (_, i) => hits((i % GW + .5) * C, (Math.floor(i / GW) + .5) * C, r, walls)); }
  // distance from every cell to the nearest goal
  field(goals) {
    const f = new Int16Array(N).fill(9999), q = []; for (const g of goals) { const i = cell(g.x, g.y); if (f[i]) { f[i] = 0; q.push(i); } }
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % GW, d = f[i] + 1; for (const j of [x > 0 ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, i - GW, i + GW]) if (j >= 0 && j < N && f[j] > d && !this.block[j]) { f[j] = d; q.push(j); } }
    return f;
  }
  // unit vector downhill from here
  flow(f, x, y) {
    const i = cell(x, y), cx = i % GW, cy = Math.floor(i / GW); let best = this.block[i] ? 9999 : f[i], bx = null, by;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = ny * GW + nx; if (this.block[j] || (dx && dy && (this.block[cy * GW + nx] || this.block[ny * GW + cx]))) continue; const v = f[j] + (dx && dy ? .4 : 0); if (v < best) { best = v; bx = nx; by = ny; } }
    if (bx === null) return [0, 0]; const vx = (bx + .5) * C - x, vy = (by + .5) * C - y, d = Math.hypot(vx, vy) || 1; return [vx / d, vy / d];
  }
  sees(a, b, r = this.r * .8) { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 22); for (let i = 1; i < n; i++) if (hits(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, r, this.walls)) return false; return true; }
  // straight there if the way is clear, otherwise follow the field
  toward(f, a, b) { if (b && this.sees(a, b)) { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.x - a.x) / d, (b.y - a.y) / d]; } return this.flow(f, a.x, a.y); }
}
