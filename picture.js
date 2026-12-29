// Works out the whole picture on the laptop, so the TV has almost nothing to do.
// The Chromecast's processor is the slowest part of the system: unpacking JSON and placing sprites took it 23 ms of a
// 33 ms frame. So the laptop picks the atlas cells, matches every object with where it was a moment ago, and turns health
// bars, name tags, circling baubles, lightning, rings and sparks into plain quads. The message is laid out exactly as the
// TV's graphics chip reads it: the TV passes the bytes on as a tiny image, and the chip does the in-between motion by itself.
//
// Header, 32 bytes: uint32 kind (1), uint32 from ms, uint32 to ms, float32 camera from, float32 camera to, uint16 quads, uint16 rings, uint16 sparks
// Quad, 24 bytes:   int16 x0 y0 x1 y1 (16ths), int16 width height (16ths), int16 angle0 angle1 (5000ths), uint16 u v (half texels), int8 cell width, cell height, opacity0, opacity1 (127ths)
// Ring or spark, 20 bytes: int16 x y (16ths), radius0 radius1 (16ths), size0 size1 (16ths), cos sin (32767ths), opacity0 opacity1 (32767ths). Rings use only place, radius and opacity.
// Padded to whole rows of 256 bytes, because the chip reads everything after the header as an image 64 pixels wide.
// A negative opacity adds light instead of covering what is behind.
import fs from 'node:fs';
import vm from 'node:vm';
import { PRICE, sprite as price } from './budget.js';
const HOP = .055; // seconds lightning takes from one enemy to the next
export const HEAD = 32, QUAD = 24, WAVE = 20, ROW = 256, MAXQ = 3000, MAXW = 200;
// Letters for the giant words, painted into the atlas with the sprites when the page loads. As a layer of text on top of the game the
// words froze a Chromecast for seconds at a time. As sprites they cost next to nothing, and they can move.
export const BIGS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?',.-&:", SMALLS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!?',.-&:()%/+*";
const WIDE = {}; [[278, "I,.:/ ijl'"], [333, '!-()ft'], [389, 'r*'], [500, 'z'], [556, 'Jacekosvxy0123456789'], [584, '+'], [611, 'FLTZbdghnpqu?'], [667, 'EPSVXY'], [722, 'ABCDHKNRU&'], [778, 'GOQw'], [833, 'M'], [889, 'm%'], [944, 'W']].forEach(([w, l]) => { for (const c of l) WIDE[c] = w / 1000; });
const plain = s => [...String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')].map(c => WIDE[c] ? c : '?'), wide = l => l.reduce((n, c) => n + WIDE[c], 0);
const SOLID = ['#e8412c', '#ffc93c', '#5fd0ff', '#1b2433', '#35c24a', '#fff', '*beam'], RINGS = 90, LIFE = { k: [.26, 24, 26], N: [.38], L: [.26], f: [.09, 20, 20], h: [.22, 50, 20], x: [.6, 50, 150], g: [.26, 40, 60], G: [.45, 60, 130] };

// Where each sprite sits in the TV's atlas: [first cell, one per colour, animation frames]. The TV paints from this same list.
export function layout(names) {
  const box = vm.createContext({}); for (const f of ['./public/sprites.js', './candidates/sprites.js']) { let src; try { src = fs.readFileSync(new URL(f, import.meta.url), 'utf8'); } catch (e) { if (e.code === 'ENOENT') continue; throw e; } vm.runInContext(src, box); }
  let at = 0; const cells = [...names, '*big', '*small', ...SOLID].map(n => { if (n === '*big' || n === '*small') { const c = [at, 0, n === '*big' ? BIGS.length : Math.ceil(SMALLS.length / 4)]; at += c[2]; return c; } const p = n[0] === '#' || n[0] === '*' ? {} : box.PAINT[n]; if (!p) throw new Error('no sprite called ' + n); const c = [at, p.per || 0, p.frames || 1]; at += (p.per || 1) * c[2]; return c; });
  if (at > 480) throw new Error('the sprite atlas is full'); return { names: [...names, '*big', '*small', ...SOLID], cells, big: BIGS, small: SMALLS };
}

export class Picture {
  constructor(names, rand = Math.random) {
    this.cells = layout(names).cells; this.rand = rand; this.glow = names.indexOf('glow'); this.orb = names.indexOf('orb');
    this.beam = this.cells.length - 1; this.white = this.beam - 1; this.green = this.white - 1; this.dark = this.white - 2; this.ice = this.dark - 1; this.gold = this.dark - 2; this.red = this.dark - 3; this.small = this.red - 1; this.big = this.red - 2; this.title = null;
    this.ab = new ArrayBuffer(HEAD + MAXQ * QUAD + 2 * MAXW * WAVE + ROW); this.dv = new DataView(this.ab); this.i16 = new Int16Array(this.ab); this.u16 = new Uint16Array(this.ab); this.i8 = new Int8Array(this.ab);
    this.bill = {}; this.cost = 0; this.clear(0);
  }
  clear(t) { this.was = new Map(); this.fx = []; this.t = t; this.c = null; } // a new background: nothing carries over
  pay(what, us) { this.bill[what] = (this.bill[what] || 0) + us; this.cost += us; } // what this picture costs the TV, in microseconds
  quad(x0, y0, x1, y1, w, h, a0, a1, u, v, uw, vh, o0, o1) {
    if (this.n >= MAXQ) return; const b = HEAD + this.n++ * QUAD, i = b >> 1, I = this.i16, k = z => Math.max(-32767, Math.min(32767, Math.round(z * 16)));
    I[i] = k(x0); I[i + 1] = k(y0); I[i + 2] = k(x1); I[i + 3] = k(y1); I[i + 4] = k(w); I[i + 5] = k(h); I[i + 6] = Math.round(a0 * 5000); I[i + 7] = Math.round(a1 * 5000);
    this.u16[i + 8] = Math.round(u * 2); this.u16[i + 9] = Math.round(v * 2); const B = this.i8; B[b + 20] = uw; B[b + 21] = vh; B[b + 22] = Math.round(o0 * 127); B[b + 23] = Math.round(o1 * 127);
  }
  spr(k, slot, frame, x0, y0, x1, y1, size, a0, a1, o0, o1 = o0) { this.pay('sprites', price(size)); const [at, per, fr] = this.cells[k], n = at + (per ? slot % per : 0) * fr + (fr > 1 ? (Math.floor(frame) % fr + fr) % fr : 0); this.quad(x0, y0, x1, y1, size, Math.abs(size), a0, a1, n % 32 * 64 + .5, Math.floor(n / 32) * 64 + .5, 63, 63, o0, o1); }
  solid(k, x0, y0, x1, y1, w, h, a, o0, o1 = o0) { const n = this.cells[k][0]; this.quad(x0, y0, x1, y1, w, h, a, a, n % 32 * 64 + 8, Math.floor(n / 32) * 64 + 8, 40, 40, o0, o1); }
  // lightning: a jagged line, re-rolled every time, drawn with the beam picture: a bright core that covers and a glow that adds light, in one go
  bolt(x0, y0, x1, y1, o0, o1) {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 38)), c = this.cells[this.beam][0], u = c % 32 * 64, v = Math.floor(c / 32) * 64; let px = x0, py = y0; this.pay('lightning', PRICE.bolt * n);
    for (let i = 1; i <= n; i++) { const j = i < n ? 22 : 0, x = x0 + (x1 - x0) * i / n + (this.rand() - .5) * j, y = y0 + (y1 - y0) * i / n + (this.rand() - .5) * j, d = Math.hypot(x - px, y - py) + 3, a = Math.atan2(y - py, x - px), X = (x + px) / 2, Y = (y + py) / 2;
      this.quad(X, Y, X, Y, d, 18, a, a, u + 8, v + .5, 40, 63, o0, o1); px = x; py = y; }
    if (this.glow >= 0) this.spr(this.glow, 0, 0, x1, y1, x1, y1, 90, 0, 0, -o0 * .7, -o1 * .7);
  }
  // A thin line across the whole top. From three quarters full it turns gold, thickens and beats faster and faster.
  meter(v, t0, t) {
    const w = Math.max(1, 1280 * v), near = Math.max(0, (v - .75) * 4), h = 8 + near * 8, a = this.beat || 0, b = this.beat = near ? a + (t - t0) * (5 + near * 13) : 0, z = q => (.5 - .5 * Math.cos(q)) * Math.min(1, near * 3);
    this.pay('bars', PRICE.bar * 8); this.solid(this.dark, 640, h / 2 + 1, 640, h / 2 + 1, 1280, h + 2, 0, 1); this.solid(near ? this.gold : this.ice, w / 2, h / 2, w / 2, h / 2, w, h, 0, 1); if (!near) return;
    this.solid(this.white, w / 2, h / 2, w / 2, h / 2, w, h, 0, z(a) * .75, z(b) * .75);
    if (this.glow >= 0) for (const s of [110 + near * 90, 60]) this.spr(this.glow, 0, 0, w, h / 2, w, h / 2, s, 0, 0, -(.35 + .6 * z(a)), -(.35 + .6 * z(b)));
  }
  // The health of a final boss, in the same place: red, with a notch where each stage begins.
  villain(v, stages) {
    const w = 1280 * v; this.pay('bars', PRICE.bar * 8); this.solid(this.dark, 640, 9, 640, 9, 1280, 18, 0, 1); if (v > 0) this.solid(this.red, w / 2, 8, w / 2, 8, w, 14, 0, 1);
    for (let i = 1; i < stages; i++) { const x = 1280 * i / stages; this.solid(this.white, x, 8, x, 8, 5, 16, 0, 1); }
  }
  // One line of words around x, never wider than max. Big ones drop in letter by letter and then sway. t0 and t: seconds since they appeared.
  words(text, x, y, px, big, max, t0, t) {
    const l = plain(big ? String(text).toUpperCase() : text), size = Math.min(px, max / Math.max(.1, wide(l))), from = this.cells[big ? this.big : this.small][0], q = big ? size * 64 / 54 : size * 32 / 26; let at = x - wide(l) * size / 2;
    l.forEach((c, i) => {
      const w = WIDE[c] * size, n = (big ? BIGS : SMALLS).indexOf(c), X = at + w / 2; at += w; if (n < 0) return; this.pay('words', price(q));
      const go = z => Math.max(0, Math.min(1, big ? (z - i * .045) / .22 : z / .25)), Y = z => big ? y - (1 - go(z)) ** 2 * 110 + Math.sin(z * 5 - i * .5) * size * .035 : y, u = big ? (from + n) % 32 * 64 : (from + (n >> 2)) % 32 * 64 + n % 2 * 32, v = big ? Math.floor((from + n) / 32) * 64 : Math.floor((from + (n >> 2)) / 32) * 64 + (n >> 1) % 2 * 32;
      this.quad(X, Y(t0), X, Y(t), q, q, 0, 0, u + .5, v + .5, big ? 63 : 31, big ? 63 : 31, go(t0), go(t));
    });
  }
  // The giant words of a game's banner(): over the running fight, or on a dark screen with a countdown and what everyone picked.
  banner(b, from, to) {
    if (this.title?.id !== b.id) this.title = { id: b.id, at: from }; const t0 = from - this.title.at, t = to - this.title.at, say = (s, x, y, px, big, max) => this.words(s, x, y, px, big, max, t0, t);
    if (b.live) { const k = b.high ? .62 : 1, y = b.high ? 84 : 225; say(b.big, 640, y, 140 * k, true, 1200 * k); say(b.sub, 640, y + 106 * k, 48 * (b.high ? .75 : 1), false, 1200); return; }
    this.pay('words', price(1280) / 2); this.solid(this.dark, 640, 330, 640, 330, 1280, 660, 0, .85); const n = b.who.length, y = n ? 125 : 270; say(b.big, 640, y, 145, true, 1200); say(b.sub, 640, y + 112, 46, false, 1180);
    if (b.t !== null) this.words(String(b.t), 640, 355, 150, true, 400, 9, 9); const per = n > 6 ? Math.ceil(n / 2) : n, gap = Math.min(300, 1240 / Math.max(1, per));
    b.who.forEach(([, slot, pick], i) => { const row = Math.floor(i / per), many = row ? n - per : per, x = 640 + (i % per - (many - 1) / 2) * gap, Y = 490 + row * 82; this.quad(x, Y, x, Y, 210, 50, 0, 0, slot * 84, 960, 84, 20, 1, 1); this.words(pick || 'choosing...', x, Y + 34, 27, false, gap - 14, 9, 9); });
  }
  event(e, t) { if (LIFE[e[0]] && this.fx.length < 40) this.fx.push({ k: e[0], x: e[1], y: e[2], r: e[3], t }); }
  // Everything that changed since the last call, as one message. t is the game clock in seconds.
  frame(g, t, events, ban = null) {
    const over = !!ban && !ban.live,  t0 = this.t, was = this.was, now = new Map(), own = new Map(), cam = g.cam(), c0 = this.c ?? cam, list = over ? [] : g.objs(); this.n = 0; this.bill = {}; this.cost = 0; for (const e of events) this.event(e, t0);
    for (const [id, k, x, y, ang, size, slot, name, bar, frame, blue] of list) {
      const key = k * 1e8 + id, a1 = Math.atan2(Math.sin(ang), Math.cos(ang)); let p = was.get(key); if (!p || Math.abs(p[0] - x) + Math.abs(p[1] - y) > 110) p = [x, y, a1]; // too far to slide: it jumped
      const d = a1 - p[2], a0 = a1 - Math.atan2(Math.sin(d), Math.cos(d)), s = Math.abs(size), at = [x, y, a1, p[0], p[1]]; now.set(key, at); own.set(id, at);
      this.spr(k, Math.max(0, slot), frame || 0, p[0], p[1], x, y, size, a0, a1, slot === -1 ? -.55 : 1);
      if (bar >= 0) { this.pay('bars', PRICE.bar); const q = s * .6, m = -21 + 21 * bar; this.solid(this.dark, p[0], p[1] + q, x, y + q, 46, 10, 0, 1); this.solid(blue ? this.ice : this.green, p[0] + m, p[1] + q, x + m, y + q, 42 * bar, 6, 0, 1); }
      if (name) this.pay('names', PRICE.name); if (name) this.quad(p[0], p[1] - s * .5 - 9, x, y - s * .5 - 9, 168, 40, 0, 0, slot * 84, 960, 84, 20, 1, 1);
    }
    const boss = over ? null : g.villain?.() ?? null, full = over ? null : g.meter?.() ?? null; if (boss) this.villain(...boss); else if (full !== null) this.meter(Math.min(1, full), t0, t);
    for (const [id, n, R, slot, ang, spin, look] of g.orbs()) { const p = own.get(id); if (!p) continue; const back = ang - spin * (t - t0);
      for (let j = 0; j < n; j++) { const h = j * 6.283 / n, put = (k, s, lag, size, o) => this.spr(k, s, 0, p[3] + Math.cos(back + h - lag) * R, p[4] + Math.sin(back + h - lag) * R, p[0] + Math.cos(ang + h - lag) * R, p[1] + Math.sin(ang + h - lag) * R, size, 0, 0, o); put(this.glow, 0, .2, 38, -.4); put(this.glow, 0, 0, 52, -.6); put(look ? look[j % look.length] : this.orb, slot, 0, look ? 44 : 36, 1); } }
    const rings = [], sparks = []; for (const [x, y, R] of over ? [] : g.rings()) rings.push([x, y, R, R, 0, 0, 0, 0, .4, .4]);
    this.fx = this.fx.filter(v => { const L = LIFE[v.k], hops = v.k === 'L' ? v.x.length / 2 - 2 : 0, a = Math.max(0, (t0 - v.t) / L[0]), b = Math.min(1, (t - v.t) / L[0]); if (t0 - v.t >= L[0] + hops * HOP) return false;
      if (v.k === 'N') { const R = q => v.r * (.35 + .65 * Math.sqrt(q)); rings.push([v.x, v.y, R(a), R(b), 0, 0, 0, 0, 1 - a, 1 - b]); }
      else if (v.k === 'L') { // lightning leaps: each hop shoots out of the one before it, then fades
        const p = v.x; for (let w = 0; w + 3 < p.length; w += 2) { const s = v.t + w / 2 * HOP, q = Math.min(1, (t - s) / HOP), o = z => Math.max(0, Math.min(1, 1 - (z - s) / L[0])); if (q > 0 && t0 - s < L[0]) this.bolt(p[w], p[w + 1], p[w] + (p[w + 2] - p[w]) * q, p[w + 1] + (p[w + 3] - p[w + 1]) * q, o(t0), o(t)); } }
      else { const R = q => (L[1] + L[2] * q) * .6, z = q => 14 * (1 - q) + 3; sparks.push([v.x, v.y, R(a), R(b), z(a), z(b), Math.cos(v.x), Math.sin(v.x), (1 - a) * .8, (1 - b) * .8]); } return true; });
    if (over) { rings.length = 0; sparks.length = 0; } if (ban) this.banner(ban, t0, t); else this.title = null;
    if (g.snowfall()) this.pay('snow', PRICE.flake * g.snowfall()); if (g.bands()) this.pay('parallax', PRICE.parallax); this.pay('rings', PRICE.ring * rings.length); this.pay('sparks', PRICE.spark * sparks.length);
    const waves = [...rings.slice(0, RINGS), ...sparks.slice(0, MAXW)], from = HEAD + this.n * QUAD, I = this.i16; let i = from >> 1; const k = z => Math.max(-32767, Math.min(32767, Math.round(z)));
    for (const w of waves) for (let j = 0; j < 10; j++) I[i++] = k(w[j] * (j < 6 ? 16 : 32767));
    const D = this.dv; D.setUint32(0, 1, true); D.setUint32(4, Math.round(t0 * 1000), true); D.setUint32(8, Math.round(t * 1000), true); D.setFloat32(12, c0, true); D.setFloat32(16, cam, true); D.setUint16(20, this.n, true); D.setUint16(22, Math.min(RINGS, rings.length), true); D.setUint16(24, Math.min(MAXW, sparks.length), true);
    this.was = now; this.t = t; this.c = cam; const end = from + waves.length * WAVE; this.pay('data', PRICE.kb * end / 1024); return Buffer.from(this.ab.slice(0, HEAD + Math.ceil((end - HEAD) / ROW) * ROW));
  }
}
