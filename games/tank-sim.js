// Pure game simulation: no networking, no timers. World units are pixels.
export const W = 1280, H = 660, R = 22, MAX_HP = 3, WIN = 10, MAX_TANKS = 12;
const ACCEL = 850, BRAKE = 1300; // px/s^2: about 0.2 s to full speed, 0.13 s to stop
const SPEED = 170, SHOT_SPEED = 430, SHOT_R = 5, SHOT_LIFE = 2, COOLDOWN = .45;
const RESPAWN = 2, SHIELD = 1.5, OVER_TIME = 6, MIN_TANKS = 4;

// [x, y, w, h]. The centre block carries the join QR code on the TV.
export const WALLS = [
  [0, 0, W, 16], [0, H - 16, W, 16], [0, 0, 16, H], [W - 16, 0, 16, H],
  [570, 260, 140, 140],
  [240, 130, 40, 150], [240, 380, 40, 150], [1000, 130, 40, 150], [1000, 380, 40, 150],
  [400, 130, 130, 36], [750, 130, 130, 36], [400, 494, 130, 36], [750, 494, 130, 36],
  [80, 312, 90, 36], [1110, 312, 90, 36],
];
export const SPAWNS = [[70, 70], [1210, 590], [1210, 70], [70, 590], [640, 70], [640, 590], [420, 330], [860, 330]];
const NODES = [...SPAWNS, [640, 205], [640, 455], [200, 200], [200, 460], [1080, 200], [1080, 460],
  [340, 80], [940, 80], [340, 580], [940, 580]];
const BOT_NAMES = ['Rusty', 'Clank', 'Bolt'];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inWall = (x, y, r) => WALLS.some(([a, b, w, h]) => {
  const dx = x - clamp(x, a, a + w), dy = y - clamp(y, b, b + h);
  return dx * dx + dy * dy < r * r;
});
function clear(x0, y0, x1, y1, r) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12);
  for (let i = 1; i <= n; i++) if (inWall(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r)) return false;
  return true;
}
function turn(a, b, max) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + clamp(d, -max, max);
}

export class Game {
  constructor(rand = Math.random) {
    this.rand = rand; this.tanks = new Map(); this.shots = []; this.events = [];
    this.nextId = 1; this.winner = null; this.overFor = 0; this.rosterDirty = true;
  }
  humans() { return [...this.tanks.values()].filter(t => !t.bot).length; }
  add(name, bot = false) {
    if (!bot && this.tanks.size >= MAX_TANKS) {
      const b = [...this.tanks.values()].find(t => t.bot);
      if (!b) return null;
      this.remove(b.id);
    }
    const used = new Set([...this.tanks.values()].map(t => t.slot));
    let slot = 0; while (used.has(slot)) slot++;
    const t = { id: this.nextId++, name, bot, slot, score: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, ta: 0, hp: 0, dead: 0, shield: 0, cool: 0,
      in: { mx: 0, my: 0, ax: 0, ay: 0, f: false }, inT: 0, think: 0, node: null };
    this.tanks.set(t.id, t); this.spawn(t); this.rosterDirty = true;
    return t;
  }
  remove(id) { if (this.tanks.delete(id)) { this.shots = this.shots.filter(s => s.owner !== id); this.rosterDirty = true; } }
  spawn(t) {
    const others = [...this.tanks.values()].filter(o => o !== t && o.dead <= 0 && o.hp > 0);
    let best = SPAWNS[0], bd = -1;
    for (const s of SPAWNS) {
      const d = Math.min(9999, ...others.map(o => Math.hypot(o.x - s[0], o.y - s[1]))) + this.rand() * 60;
      if (d > bd) { bd = d; best = s; }
    }
    [t.x, t.y] = best; t.vx = t.vy = 0; t.a = t.ta = Math.atan2(H / 2 - t.y, W / 2 - t.x);
    t.hp = MAX_HP; t.dead = 0; t.shield = SHIELD; t.cool = 0; t.node = null;
  }
  fillBots() {
    const humans = this.humans(), bots = [...this.tanks.values()].filter(t => t.bot);
    const want = humans ? Math.max(0, MIN_TANKS - humans) : 0;
    for (let i = bots.length; i < want; i++) {
      const names = new Set([...this.tanks.values()].map(t => t.name));
      this.add(BOT_NAMES.find(n => !names.has(n)) || 'Bot', true);
    }
    for (const b of bots.slice(want)) this.remove(b.id);
  }
  think(t, dt) {
    t.think -= dt;
    let target = null, td = 520;
    for (const o of this.tanks.values()) {
      if (o === t || o.dead > 0 || o.shield > 0) continue;
      const d = Math.hypot(o.x - t.x, o.y - t.y);
      if (d < td && clear(t.x, t.y, o.x, o.y, SHOT_R)) { td = d; target = o; }
    }
    if (t.think <= 0) {
      const stuck = t.px !== undefined && Math.hypot(t.x - t.px, t.y - t.py) < 8;
      t.px = t.x; t.py = t.y; t.think = .6; t.err = (this.rand() - .5) * .45;
      if (stuck) t.node = null;
    }
    if (!t.node || Math.hypot(t.node[0] - t.x, t.node[1] - t.y) < 20) {
      const open = NODES.filter(n => Math.hypot(n[0] - t.x, n[1] - t.y) > 40 && clear(t.x, t.y, n[0], n[1], R + 2));
      const pool = open.length ? open : NODES;
      t.node = pool[Math.floor(this.rand() * pool.length)];
    }
    const d = Math.hypot(t.node[0] - t.x, t.node[1] - t.y) || 1;
    t.in.mx = (t.node[0] - t.x) / d * .75; t.in.my = (t.node[1] - t.y) / d * .75;
    t.in.f = !!target && this.rand() < .06; // slower trigger than a human
    if (target) { const a = Math.atan2(target.y - t.y, target.x - t.x) + (t.err || 0); t.in.ax = Math.cos(a); t.in.ay = Math.sin(a); }
    else t.in.ax = t.in.ay = 0;
  }
  collide(t) {
    for (let pass = 0; pass < 2; pass++) for (const [a, b, w, h] of WALLS) {
      const cx = clamp(t.x, a, a + w), cy = clamp(t.y, b, b + h), dx = t.x - cx, dy = t.y - cy, d = Math.hypot(dx, dy);
      if (d > 0 && d < R) { t.x = cx + dx / d * R; t.y = cy + dy / d * R; }
      else if (d === 0) { // centre is inside: leave by the nearest side
        const o = [[t.x - a, a - R, null], [a + w - t.x, a + w + R, null], [t.y - b, null, b - R], [b + h - t.y, null, b + h + R]]
          .sort((p, q) => p[0] - q[0])[0];
        if (o[1] !== null) t.x = o[1]; else t.y = o[2];
      }
    }
    t.x = clamp(t.x, 16 + R, W - 16 - R); t.y = clamp(t.y, 16 + R, H - 16 - R);
  }
  step(dt) {
    this.fillBots();
    if (this.winner) {
      this.overFor -= dt;
      if (this.overFor <= 0 || !this.tanks.size) {
        this.winner = null; this.shots = [];
        for (const t of this.tanks.values()) { t.score = 0; t.hp = 0; }
        for (const t of this.tanks.values()) this.spawn(t);
        this.rosterDirty = true;
      }
      return;
    }
    const tanks = [...this.tanks.values()];
    for (const t of tanks) {
      if (t.dead > 0) { t.dead -= dt; if (t.dead <= 0) this.spawn(t); continue; }
      t.shield = Math.max(0, t.shield - dt); t.cool = Math.max(0, t.cool - dt);
      if (t.bot) this.think(t, dt);
      const i = t.in, m = Math.hypot(i.mx, i.my), k = m > 1 ? 1 / m : 1;
      const go = m > .1, dvx = (go ? i.mx * k * SPEED : 0) - t.vx, dvy = (go ? i.my * k * SPEED : 0) - t.vy;
      const dv = Math.hypot(dvx, dvy), f = dv ? Math.min(1, (go ? ACCEL : BRAKE) * dt / dv) : 0;
      t.vx += dvx * f; t.vy += dvy * f; t.x += t.vx * dt; t.y += t.vy * dt;
      if (go) { t.a = turn(t.a, Math.atan2(i.my, i.mx), 9 * dt); }
      if (Math.hypot(i.ax, i.ay) > .1) t.ta = turn(t.ta, Math.atan2(i.ay, i.ax), 16 * dt);
      else if (m > .1) t.ta = turn(t.ta, t.a, 6 * dt);
    }
    const live = tanks.filter(t => t.dead <= 0);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= 2 * R) continue;
      if (!d) { dx = d = 1; }
      const p = (2 * R - d) / 2 / d; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p;
    }
    for (const t of live) {
      this.collide(t);
      if (t.in.f && t.cool <= 0) {
        t.cool = COOLDOWN; t.shield = 0;
        const c = Math.cos(t.ta), s = Math.sin(t.ta);
        // Start at the tank centre so a barrel poking through a wall cannot shoot past it.
        this.shots.push({ id: this.nextId++, owner: t.id, slot: t.slot, x: t.x, y: t.y, vx: c * SHOT_SPEED, vy: s * SHOT_SPEED, life: SHOT_LIFE, bounce: 1 });
        this.events.push(['f', Math.round(t.x + c * 30), Math.round(t.y + s * 30), t.slot]);
      }
    }
    for (const s of this.shots) {
      s.life -= dt;
      for (const [p, v] of [['x', 'vx'], ['y', 'vy']]) {
        const old = s[p]; s[p] += s[v] * dt;
        if (inWall(s.x, s.y, SHOT_R)) { s[p] = old; s[v] = -s[v]; if (s.bounce-- <= 0) s.life = 0; }
      }
      if (s.life <= 0) continue;
      const hit = live.find(t => t.id !== s.owner && t.dead <= 0 && Math.hypot(t.x - s.x, t.y - s.y) < R + SHOT_R);
      if (!hit) continue;
      s.life = 0;
      if (hit.shield > 0) continue;
      hit.hp--;
      this.events.push([hit.hp > 0 ? 'h' : 'x', Math.round(hit.x), Math.round(hit.y), hit.slot, hit.id]);
      if (hit.hp <= 0) {
        hit.dead = RESPAWN; this.rosterDirty = true;
        const by = this.tanks.get(s.owner);
        if (by && ++by.score >= WIN) { this.winner = by; this.overFor = OVER_TIME; this.shots = []; return; }
      }
    }
    this.shots = this.shots.filter(s => s.life > 0);
  }
}
