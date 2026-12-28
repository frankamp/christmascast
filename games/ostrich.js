// Ostrich Derby: jump the candy canes, and sprint without running out of puff. The finish line is not the end of it, and nobody
// is told: candy cane worms come up beside the track, then there is panic, skiing, free ice cream, taxes, a graduation and prizes for everybody.
import { Base, W, H, clamp, blank, register, BRISK } from './base.js';
const S = register('hurdle', 'post', 'ostrich', 'worm', 'cone', 'skis', 'cap', 'form', 'desk', 'gauge', 'mark', 'trophy', 'lolly', 'table', 'chair', 'heart', 'scoop', 'plant', 'flower', 'snowman', 'happy');
const PLANT = [640, 455], MATE = 640; // the sad plant in the tax office, and how far down the second run the snowman stands
export const WORMS = 20, RUNS = 3, LICKS = 8, FORMS = 5, KID = "I'm just a kid", NOPE = "I don't like doing taxes";
const BIG = [10, 7, 5, 4, 3, 2, 1], SMALL = [5, 3, 2, 1], TILT = .2, SLOPE = Math.atan(TILT), EAT = 20, TAX = 35, THROW = 14, LEN = 7600, END = LEN + 150, DOOR = [1130, 500];
// Power from 0 to 1 and back. The picture reaches the thrower's eyes, and the press comes back, about LAG seconds later.
export const GREEN = [.72, .9]; const LAG = .13, power = t => { const q = t / 1.3 % 2; return q < 1 ? q : 2 - q; };

class OstrichDerby extends Base {
  setup() { this.run = 0; this.part = 'race'; this.view = 0; this.holes = []; this.plant = 0; this.wave = 0; this.flowers = []; this.happy = false; this.quit = 0; this.calm = 3.5; } // calm: a moment to celebrate before any worm stirs
  init() { return { d: 0, v: 0, z: 0, vz: 0, st: 1, puff: false, fin: 0, trip: 0, hop: 0, skill: this.r(.72, .93), x: -80, y: 480, worms: 0, hole: -1, seat: 0, there: false, side: 1, stuck: 0, nod: 0, cool: 0, think: 0, bored: 0, spin: 0, bump: 0, pace: 5, licks: 0, cones: 0, cold: 0, frozen: 0, q: null, forms: 0, wait: 0, note: '', thrown: null, high: 0, time: 99, place: 99, runs: 0, trips: 0, beak: 0, moves: 0, tricks: 0, freezes: 0, kid: 0, audits: 0, loose: false, ran: 0, vx: 0, vy: 0, turn: 0, party: 0, love: 0, hugging: 0, sip: 0, wig: 0, eggs: 0, cheer: 0, hug: 0, five: 0, nose: 0, water: 0, dance: 0 }; }
  begin() {
    this.hur = []; for (let x = 900; x < LEN - 300; x += this.r(330, 620)) this.hur.push(Math.round(x)); this.go('race', -3);
    const n = clamp(this.P.size + 2, 5, 12), cols = Math.ceil(n / (n > 8 ? 3 : 2)), rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) this.holes.push({ x: 190 + (i % cols + .5 + (Math.floor(i / cols) % 2 ? .12 : -.12)) * 1020 / cols, y: 395 + Math.floor(i / cols) * 190 / Math.max(1, rows - 1), up: 0, wait: this.r(.5, 2.5), gone: 9, ...this.rich() });
  }
  rich() { return { slow: this.rand() < .4 ? this.r(.15, .4) : this.r(.7, 1.7), stock: 4 + Math.floor(this.rand() * 5) }; } // a busy hole or a sleepy one, until it runs dry
  go(part, t) { this.part = part; this.t = t; this.order = 0; this.first = 0; this.key = part === 'field' ? 'race0' : part + this.run; this.jot(part === 'ski' ? `ski run ${this.run}` : part, ...this.all().map(a => `${a.p.name} ${a.score}`)); }
  // Points by place. Equal results get equal points.
  award(val, table) { const l = this.all(), v = l.map(val); l.forEach((a, i) => { a.score += table[v.filter(x => x > v[i]).length] || 0; }); }
  jump(a) { if (a.z <= 0 && a.trip <= 0 && this.t > 0) { a.vz = 430; a.z = .1; } }
  act(id, m) { const a = this.P.get(id); if (!a) return; if (this.part === 'tax') { if (Number.isInteger(m.c)) this.answer(a, m.c); } else if (m.tap === 0 || m.tap === 1) this.tap(a, m.tap); }
  // Little secrets along the way. The first time somebody finds one it is worth two points.
  egg(a, k) { if (!a[k]++) { a.eggs++; a.score += 2; this.jot(a.p.name, 'found', k); } }
  tap(a, k = 0) {
    if (this.part === 'eat' && this.t < 0) { if (!a.nose) { this.egg(a, 'nose'); a.nod = .35; this.ev('g', a); } return; } // too close to the cone
    if (this.part === 'race' && !a.fin) return k === 0 ? this.jump(a) : undefined; if (this.part !== 'race' && this.t < 0 || a.cool > 0) return; a.cool = .08;
    if (this.part === 'field' || this.part === 'race') {
      if (a.party > 0) { if (a.z <= 0) { a.vz = 400; a.z = .1; a.spin = .5; this.egg(a, 'cheer'); this.ev(a.cheer % 2 ? 'g' : 'f', a); } return; }
      if (a.stuck > 0 || !a.there) return; if (k === 0) return this.move(a);
      const h = this.holes[a.hole]; a.nod = .2;
      if (h.up > 0) { a.worms++; h.up = 0; h.gone = 0; h.wait = h.slow * this.r(.7, 1.3); if (--h.stock <= 0) Object.assign(h, this.rich(), { wait: 3 }); this.ev('g', a); }
      else if (h.gone > .3) { a.stuck = 1.1; a.beak++; this.ev('h', a); } // beak in the snow. Losing a worm to a neighbour by a moment costs nothing more
    } else if (this.part === 'panic') { if (k === 1) { if (this.canHug(a)) { this.egg(a, 'hug'); a.hugging = 1.1; this.happy = true; } } else a.v = Math.min(560, a.v + 34); }
    else if (this.part === 'ski') { if (a.fin) return; if (k === 1) { if (this.canFive(a)) { this.egg(a, 'five'); a.love = 1.2; this.wave = .8; this.ev('G', a); } return; } a.v = Math.min(420, a.v + 22); if (a.z > 0 && a.spin <= 0) { a.spin = .5; a.tricks++; this.ev('f', a); } } // in the air it is a trick
    else if (this.part === 'eat' && a.frozen <= 0) {
      a.nod = .14; a.cold += .13; if (++a.licks >= LICKS) { a.licks = 0; a.cones++; this.ev('g', a); }
      if (a.cold >= 1) { a.frozen = 3; a.licks = 0; a.freezes++; this.ev('x', a); }
    } else if (this.part === 'grad') { if (a.thrown === null) { this.throw(a, power(Math.max(0, this.t - (a.bot ? 0 : LAG)))); a.cool = .5; } else { this.egg(a, 'dance'); a.wig = .45; a.side = -a.side; this.ev('f', a); } }
    else if (this.part === 'prize') { a.cool = .14; if (this.prizes[this.run].who.includes(a.id)) a.nod = .45; else if (this.flowers.length < 40) this.flowers.push({ id: this.nid++, x0: this.r(100, W - 100), x: this.r(330, 950), y: this.r(500, 540), a: this.r(-1, 1), t: 0 }); }
  }
  canHug(a) { return !a.hug && this.t < 3 && a.x < W - 100; }
  canFive(a) { return this.run === 2 && !a.five && !a.fin && a.x > MATE - 330 && a.x < MATE + 170; }
  ev(k, a) { const [x, y] = this.at(a); if (this.e.length < 9) this.e.push([k, clamp(x, 0, W), clamp(y, 0, H), a.slot]); }
  step(dt) { this.t += dt; for (const a of this.all()) { a.cool = Math.max(0, a.cool - dt); a.nod = Math.max(0, a.nod - dt); a.love = Math.max(0, a.love - dt); a.wig = Math.max(0, a.wig - dt); } this.wave = Math.max(0, this.wave - dt); this[this.part](dt); }
  // Whoever is behind gets pulled along, more the further back they are.
  band(a, val, slack, most) { return clamp((Math.max(...this.all().map(val)) - val(a) - slack) * .9, 0, most); }

  race(dt) {
    if (this.t < 0) return; const n = this.P.size, late = this.first && this.t > this.first + 9;
    for (const a of this.all()) {
      if (a.fin) { this.feed(a, dt); continue; }
      if (a.bot) { const h = this.hur.find(x => x > a.d); if (h && h - a.d < a.v * .3 && a.hop !== h) { a.hop = h; if (this.rand() < a.skill) this.jump(a); } a.in.f = a.puff ? false : a.st > .25 || a.in.f; }
      const run = a.in.f && !a.puff && a.trip <= 0; a.st = clamp(a.st + (run ? -.3 : .2) * dt, 0, 1); if (a.st <= 0) a.puff = true; if (a.st > .45) a.puff = false;
      a.trip = Math.max(0, a.trip - dt); const want = a.trip > 0 ? 70 : a.puff ? 210 : run ? 430 : 300; a.v += clamp(want - a.v, -900 * dt, 420 * dt);
      const was = a.d; a.d += (a.v + (a.trip > 0 ? 0 : this.band(a, o => o.d, 500, 160))) * dt; if (a.z > 0 || a.vz > 0) this.fall(a, 1350, dt);
      if (a.trip <= 0 && a.z < 16 && this.hur.some(x => was < x && a.d >= x)) { a.trip = .75; a.v = 60; a.trips++; this.ev('x', a); }
      if (a.d >= LEN || late) { const [x, y] = this.at(a); this.ev(this.order ? 'g' : 'G', a); a.fin = ++this.order; a.time = this.t; a.place = a.fin; this.first ||= this.t; a.d = Math.max(a.d, LEN); a.x = x - (END - this.view); a.y = y; a.z = a.vz = 0; a.party = a.fin === 1 ? 4 : 3; this.move(a, true); }
    }
    this.view = this.first ? Math.min(END, this.view + 430 * dt) : clamp(Math.max(0, ...this.all().map(a => a.d)) - 760, 0, END); if (this.first) this.dig(dt);
    if (this.order >= n) { this.award(a => -a.fin, BIG); this.go('field', 0); this.view = Math.max(this.view, LEN - 760); }
  }
  fall(a, g, dt) { a.vz -= g * dt; a.z = Math.max(0, a.z + a.vz * dt); if (a.z === 0) a.vz = 0; }

  // Candy cane worms. MOVE runs to another hole, whichever it is: perhaps a better one, perhaps somebody else's.
  move(a, first) {
    const free = i => !this.all().some(o => o !== a && o.hole === i), l = this.holes.map((_, i) => i).filter(i => i !== a.hole && (!first || free(i))), h = l.length ? l[Math.floor(this.rand() * l.length)] : 0;
    const taken = this.all().filter(o => o !== a && o.hole === h).map(o => o.seat); a.hole = h; a.seat = 0; while (taken.includes(a.seat)) a.seat++; a.there = false; a.bored = this.r(3, 8); if (!first) { a.moves++; this.ev('f', a); }
  }
  spot(a) { const h = this.holes[a.hole], s = this.size(); return [h.x + (a.seat % 2 ? 1 : -1) * s * .62, h.y + Math.floor(a.seat / 2) * 24]; }
  dig(dt) { if ((this.calm -= dt) > 0) return; for (const h of this.holes) { h.gone += dt; if (h.up > 0) h.up = Math.max(0, h.up - dt); else if ((h.wait -= dt) <= 0) { h.up = 1.1; h.wait = h.slow * this.r(.7, 1.3); } } }
  feed(a, dt) {
    a.party = Math.max(0, a.party - dt); a.spin = Math.max(0, a.spin - dt); if (a.z > 0 || a.vz > 0) this.fall(a, 1350, dt); if (a.bot && a.party > 0 && this.rand() < 3 * dt) this.tap(a, 0);
    const [x, y] = this.spot(a), dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy), go = 520 * dt; a.stuck = Math.max(0, a.stuck - dt);
    if (d > go) { a.there = false; a.x += dx / d * go; a.y += dy / d * go; if (Math.abs(dx) > 4) a.side = Math.sign(dx); return; }
    a.x = x; a.y = y; if (!a.there) { a.there = true; a.think = this.r(.22, .6); } a.side = a.seat % 2 ? -1 : 1; if (!a.bot || a.stuck > 0 || a.party > 0) return;
    const h = this.holes[a.hole]; if (h.up > 0 ? h.up < 1.1 - a.think : this.rand() < .1 * dt) { this.tap(a, 1); a.think = this.r(.22, .6); } else if ((a.bored -= dt * (h.slow > .6 ? 2 : 1)) <= 0) this.tap(a, 0);
  }
  field(dt) {
    this.view = Math.min(END, this.view + 430 * dt); this.dig(dt); for (const a of this.all()) this.feed(a, dt); if (this.t < 45 && !this.all().some(a => a.worms >= WORMS)) return;
    this.award(a => a.worms, BIG); this.jot('worms', ...this.all().map(a => `${a.p.name} ${a.worms}`)); this.mum = 0; for (const a of this.all()) { a.x = clamp(a.x, 60, W); a.z = a.vz = a.spin = a.party = 0; a.v = 0; a.stuck = 0; a.side = 1; } this.view = END; this.go('panic', -.9); this.e.push(['G', 640, 300, 0], ['x', 150, 560, 0]);
  }
  // Mother has noticed.
  panic(dt) {
    this.mum = Math.min(1, this.mum + dt * 1.1); if (this.t < 0) return;
    for (const a of this.all()) {
      if (a.hugging > 0) { a.hugging -= dt; const x = this.mother() + 105; a.side = a.x > x + 5 ? -1 : 1; a.x += clamp(x - a.x, -1500 * dt, 1500 * dt); if (Math.abs(a.x - x) < 8) a.love = 1.3; if (a.hugging <= 0) { a.side = 1; a.v = 560; this.ev('G', a); } continue; } // she is so surprised that she throws you
      if (a.bot && this.rand() < 6 * dt) this.tap(a); if (a.bot && this.rand() < .06 * dt) this.tap(a, 1); a.v = Math.max(a.v, 120); a.v += (120 - a.v) * .9 * dt; a.x = Math.min(W + 400, a.x + (a.v + this.band(a, o => o.x, 300, 260)) * dt); }
    if (this.t > 10 || this.all().every(a => a.x > W + 60)) this.slope(this.all().sort((a, b) => b.x - a.x));
  }
  mother() { return 150 + Math.max(0, this.t) * 60; }
  // The next time down the mountain, the other way across it. Whoever left the last screen first starts a little ahead.
  slope(order) { this.run++; order.forEach((a, i) => Object.assign(a, { fin: 0, z: 0, vz: 0, spin: 0, bump: 0, v: 130, pace: this.r(3, 8), x: -90 - i * 8 })); this.go('ski', -1); }
  goal() { return this.run < RUNS ? W + 100 : DOOR[0]; } // skis are long: all of them has to be off the screen
  ski(dt) {
    if (this.t < 0) return; const n = this.P.size;
    for (const a of this.all()) {
      if (a.fin) continue; if (a.bot && this.rand() < a.pace * dt) this.tap(a); if (a.bot && this.rand() < .35 * dt) this.tap(a, 1);
      a.v += (110 - a.v) * .9 * dt; a.x += (a.v + this.band(a, o => o.x, 220, 300)) * dt; a.spin = Math.max(0, a.spin - dt); if (a.z > 0 || a.vz > 0) this.fall(a, 700, dt);
      const b = Math.floor(a.x / 320); if (b > a.bump) { a.bump = b; if (a.z <= 0 && b < (this.run < RUNS ? 4 : 3)) { a.vz = 150 + a.v * .35; a.z = .1; } } // over a bump
      if (a.x > this.goal()) { a.x = this.goal(); a.fin = ++this.order; this.ev(a.fin === 1 ? 'G' : 'g', a); this.first ||= this.t; }
    }
    if (this.order < n && this.t < 25 && !(this.first && this.t > this.first + 6)) return;
    const far = a => a.fin ? 1e6 - a.fin : a.x, l = this.all().sort((a, b) => far(b) - far(a)); this.award(far, SMALL); l.forEach((a, i) => { a.runs += i; });
    if (this.run < RUNS) return this.slope(l); for (const a of l) Object.assign(a, { z: 0, spin: 0, think: this.r(2.6, 4.2) }); this.go('eat', -3.5);
  }
  // Every lick makes a head colder. All the way cold means three seconds of brain freeze and a dropped cone, so the fastest thumb does not win.
  eat(dt) {
    if (this.t < 0) { for (const a of this.all()) if (a.bot && this.rand() < .15 * dt) this.tap(a); return; }
    for (const a of this.all()) { if (a.frozen > 0) { a.frozen = Math.max(0, a.frozen - dt); a.cold = a.frozen / 3; } else a.cold = Math.max(0, a.cold - .42 * dt); if (a.bot && a.cold < .8 && this.rand() < a.think * dt) this.tap(a); }
    if (this.t < EAT) return; this.award(a => a.cones * LICKS + a.licks, BIG); this.jot('cones', ...this.all().map(a => `${a.p.name} ${a.cones}`)); this.go('tax', -2.5); for (const a of this.all()) this.ask(a);
  }

  // Times tables, with three answers and two ways out.
  ask(a) {
    const x = 2 + Math.floor(this.rand() * 9), y = 2 + Math.floor(this.rand() * 9), r = x * y, near = this.shuffle([r + x, r - x, r + y, r - y, r + 1, r + 10, r - 1].filter(v => v > 0 && v !== r).filter((v, i, l) => l.indexOf(v) === i)).slice(0, 2), l = this.shuffle([r, ...near]);
    a.q = { title: `${x} × ${y} = ?`, opts: [...l.map(String), KID, NOPE], right: l.indexOf(r) }; a.think = this.r(1.6, 4); a.note = '';
  }
  answer(a, c) {
    if (this.t < 0 || a.wait > 0 || a.loose || a.forms >= FORMS || !a.q || !(c >= 0 && c < 5)) return; if (c === 4) return this.leave(a);
    if (c === a.q.right) { a.forms++; this.ev('g', a); if (a.forms >= FORMS) { a.done = this.t; this.ev('G', a); this.leave(a); } else this.ask(a); }
    else { if (c === 3) a.kid++; else a.audits++; a.wait = c === 3 ? 1.2 : 2.5; a.note = c === 3 ? 'Fair enough. Try this one.' : 'AUDITED!'; this.ev(c === 3 ? 'f' : 'x', a); }
  }
  // Up from the desk and round the room, until sitting down again.
  leave(a) { [a.x, a.y] = this.at(a); a.loose = true; a.in = blank(); a.vx = a.vy = a.turn = 0; a.think = this.r(4, 8); this.ev('f', a); }
  roam(a, dt) {
    if (a.bot) { if ((a.turn -= dt) <= 0) { a.turn = this.r(.4, 1.1); const q = Math.atan2(470 - a.y, 640 - a.x) + this.r(-1.6, 1.6); a.in.mx = Math.cos(q); a.in.my = Math.sin(q); } a.in.f = (a.think -= dt) <= 0; }
    this.drive(a, 400, BRISK, dt); a.x = clamp(a.x, 60, W - 60); a.y = clamp(a.y, 345, 600); if (Math.abs(a.vx) > 20) a.side = Math.sign(a.vx);
    a.sip = Math.max(0, a.sip - dt); if (a.sip <= 0 && Math.hypot(a.x - PLANT[0], a.y - PLANT[1]) < 85) { a.sip = 2.5; a.love = 1; this.plant++; this.egg(a, 'water'); this.ev('g', a); }
    if (a.forms >= FORMS) return; a.ran += Math.hypot(a.vx, a.vy) * dt; if (a.in.f) { a.loose = false; a.in = blank(); this.ask(a); }
  }
  tax(dt) {
    if (this.t < 0) return;
    for (const a of this.all()) { if (a.loose) this.roam(a, dt); else if (a.wait > 0 && (a.wait -= dt) <= 0) { a.wait = 0; this.ask(a); } else if (a.bot && a.wait <= 0 && a.forms < FORMS && (a.think -= dt) <= 0) this.answer(a, this.rand() < a.skill - .05 ? a.q.right : this.rand() < .35 ? 4 : this.rand() < .4 ? 3 : (a.q.right + 1) % 3); }
    const l = this.all(), people = l.filter(a => !a.bot); if ((people.length ? people : l).every(a => a.loose)) this.quit += dt; // nobody left at a desk: after a while the tax office gives up
    if (this.t < TAX && this.quit < 8 && l.some(a => a.forms < FORMS)) return;
    this.award(a => a.forms * 100 - (a.forms >= FORMS ? a.done : 0), BIG); this.jot('tax forms', ...this.all().map(a => `${a.p.name} ${a.forms}`)); for (const a of this.all()) { a.thrown = null; a.think = this.r(1.5, 5); a.q = null; a.loose = false; a.side = 1; } this.go('grad', -2);
  }

  // One throw each. In the green it goes nearly out of sight.
  throw(a, p) { const mid = (GREEN[0] + GREEN[1]) / 2, off = Math.abs(p - mid), good = p >= GREEN[0] && p <= GREEN[1]; a.thrown = this.t; a.hit = p; a.high = good ? 1.2 - off : clamp(.7 - off, .12, .6); this.ev(good ? 'G' : 'f', a); }
  grad(dt) {
    if (this.t < 0) return; const l = this.all();
    for (const a of l) if (a.thrown === null && (this.t > THROW || a.bot && this.t > a.think && (this.rand() < .05 || power(this.t) > GREEN[0] + .04 && power(this.t) < GREEN[1] && this.rand() < a.skill * .4))) this.throw(a, this.t > THROW ? .05 : power(this.t));
    for (const a of l) if (a.bot && a.thrown !== null && this.rand() < 1.2 * dt) this.tap(a);
    if (l.every(a => a.thrown !== null && this.t > a.thrown + 4.5)) { this.award(a => a.high, BIG); this.jot('caps', ...l.map(a => `${a.p.name} ${Math.round(a.high * 100)}`)); this.honour(); }
  }

  // Prizes. The serious ones first, then a few made of whatever went wrong, for whoever has not won anything yet.
  honour() {
    const l = this.all(), won = new Set(), list = [], many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
    const give = (title, val, say, prize = 'trophy') => { const top = Math.max(...l.map(val)); if (!(top > -1e5) || !l.length) return; const who = l.filter(a => val(a) === top); for (const a of who) won.add(a.id); list.push({ title, who: who.map(a => a.id), say: say(who[0]), prize }); };
    give('FASTEST OSTRICH', a => -a.place, a => `${a.time.toFixed(1)} seconds, and then just kept running`);
    if (l.some(a => a.worms)) give('MOST WORMS EATEN', a => a.worms, a => `${many(a.worms, 'candy cane worm')}. Mother is furious.`);
    give('BEST SKIER', a => -a.runs, () => 'Never had a lesson. Has no arms.');
    if (l.some(a => a.cones)) give('ICE CREAM CHAMPION', a => a.cones * LICKS + a.licks, a => many(a.cones, 'whole cone'));
    if (l.some(a => a.forms)) give('BEST AT TAXES', a => a.forms * 100 - (a.forms >= FORMS ? a.done : 0), a => `${many(a.forms, 'form')} filed. A future accountant.`);
    give('HIGHEST CAP', a => a.high, a => `${Math.round(a.high * 100)} metres. ${a.high > 1 ? 'A plane had to turn.' : 'It was windy.'}`);
    const silly = [['eggs', 'FOUND THE MOST SECRETS', n => `${many(n, 'secret')}. There are six.`], ['hug', "MOTHER'S FAVOURITE", () => 'Hugged a giant worm. She came along for the skiing.'], ['water', 'FRIEND OF THE PLANT', n => `Watered it ${many(n, 'time')}. It is less sad now.`], ['dance', 'BEST DANCER', n => `${many(n, 'move')}, none of them good`], ['cheer', 'BIGGEST SHOW-OFF', n => `Celebrated ${many(n, 'time')} before anything had happened`], ['nose', 'ICE CREAM ON THE BEAK', () => 'Sniffed too hard. Nobody said anything.'], ['five', "THE SNOWMAN'S BEST FRIEND", () => 'High five at 60 kilometres an hour'], ['trips', 'BEST FRIEND OF CANDY CANES', n => `Fell over ${many(n, 'of them', 'of them')}`], ['beak', 'MOST SNOW EATEN', n => `Beak stuck ${many(n, 'time')}`], ['freezes', 'COLDEST BRAIN', n => `${many(n, 'brain freeze')}, no lessons learned`], ['tricks', 'MOST UNNECESSARY SPINS', n => `${many(n, 'spin')}. Nobody asked.`], ['moves', 'CANNOT STAND STILL', n => `Changed worm holes ${many(n, 'time')}`], ['audits', 'WANTED BY THE TAX OFFICE', n => `Audited ${many(n, 'time')}`]];
    for (let i = 0; i < 5; i++) { let best = null; for (const q of silly) { const top = Math.max(...l.map(a => a[q[0]])); if (!top) continue; const fresh = l.filter(a => a[q[0]] === top && !won.has(a.id)).length; if (!best || fresh > best[1]) best = [q, fresh]; } if (!best) break; const q = best[0]; silly.splice(silly.indexOf(q), 1); give(q[1], a => a[q[0]], a => q[2](a[q[0]])); }
    if (l.some(a => a.ran >= 100)) give('RAN AWAY FROM THE TAXES', a => Math.round(a.ran / 50), a => `${many(Math.round(a.ran / 50), 'metre')} around the office. The forms are still there.`);
    if (l.some(a => a.kid)) { give('SPECIAL PRIZE: JUST A KID', a => a.kid, a => `Said so ${many(a.kid, 'time')}. Fair enough. Have a lolly.`, 'lolly'); for (const id of list.at(-1).who) this.P.get(id).score += 5; }
    const rest = l.filter(a => !won.has(a.id)); if (rest.length) list.push({ title: 'PARTICIPATION WORM', who: rest.map(a => a.id), say: 'You were there. Nobody can take that away.', prize: 'worm' });
    this.prizes = list; for (const q of list) this.jot('prize', q.title, ...q.who.map(id => this.P.get(id).p.name)); this.run = 0; this.go('prize', 0); this.e.push(['G', 640, 360, 0]);
  }
  prize(dt) {
    for (const f of this.flowers) f.t = Math.min(1, f.t + dt / .55); for (const a of this.all()) if (a.bot && this.rand() < 1.1 * dt) this.tap(a); if (this.t < 2.9) return; this.flowers = []; if (this.run + 1 >= this.prizes.length) { this.done = true; return; } this.run++; this.t = 0; this.key = 'prize' + this.run; this.e.push(['G', 640, 360, 0], ['N', 640, 400, 260]);
  }
  winners() { return this.prizes[this.run].who.map(id => this.P.get(id)).filter(Boolean); }

  cam() { return this.key === 'race0' ? this.view : 0; }
  size() { return clamp(400 / this.P.size, 58, 92); }
  slant(a) { const n = this.P.size; return ((n - 1) / 2 - this.all().indexOf(a)) * Math.min(46, 260 / n); } // lanes lean back so nobody hides behind anybody
  // Every room is laid out its own way: [x, y, which way they face, size].
  seat(i, n) {
    if (this.part === 'eat') { // two to a table, face to face
      const T = Math.ceil(n / 2), cols = Math.min(3, T), rows = Math.ceil(T / cols), t = i >> 1, row = Math.floor(t / cols), inRow = Math.min(cols, T - row * cols), dir = i % 2 ? -1 : 1, s = clamp(rows > 1 ? 104 : 126, 0, 380 / inRow);
      return [640 + (t % cols - (inRow - 1) / 2) * 410 - dir * s * .92, rows > 1 ? 400 + row * 175 : 455 + t % 2 * 55, dir, s];
    }
    if (this.part === 'tax') { // desks along all four walls, everybody facing the middle
      const s = clamp(820 / n, 80, 118); if (i < 2) return [i ? 1165 : 115, 470, i ? -1 : 1, s];
      const top = i % 2 === 0, k = (i - 2) >> 1, m = top ? Math.ceil((n - 2) / 2) : Math.floor((n - 2) / 2), x = 640 + (k - (m - 1) / 2) * Math.min(340, 740 / m); return [x, top ? 352 : 590, Math.abs(x - 640) < 20 ? (top ? 1 : -1) : Math.sign(640 - x), s];
    }
    const { rows, gap, s } = this.risers(n), per = Math.ceil(n / rows), row = Math.min(rows - 1, Math.floor(i / per)), inRow = row < rows - 1 ? per : n - per * (rows - 1), x = 640 + (i - row * per - (inRow - 1) / 2) * Math.min(260, 1060 / per); // the class photo
    return [x, 535 - row * gap, x > 640 ? -1 : 1, s];
  }
  risers(n) { const rows = n < 4 ? 1 : n < 9 ? 2 : 3; return { rows, gap: rows > 2 ? 122 : 150, s: rows > 2 ? 82 : 108 }; }
  way() { return this.run % 2 ? 1 : -1; } // left to right first, then back
  at(a) { // where an ostrich is on the screen
    const l = this.part === 'prize' ? this.winners() : this.all(), i = l.indexOf(a), n = Math.max(1, l.length); if (this.part === 'prize') return [640 + (i - (n - 1) / 2) * Math.min(230, 1100 / n), 430 - Math.abs(Math.sin(this.t * 6)) * 26];
    if (this.part === 'ski') {
      const x = Math.min(a.x, W + 100), lane = 140 + TILT * x + (i + .5) * 215 / n - a.z, k = this.run < RUNS ? 0 : clamp((x - 780) / (DOOR[0] - 780), 0, 1), q = k * k * (3 - 2 * k); // the last run ends at a door
      return [this.way() > 0 ? x : W - x, lane + (DOOR[1] - lane) * q];
    }
    if (this.part === 'panic') return [Math.min(a.x, W + 60), a.y];
    if (this.part === 'field' || this.part === 'race' && a.fin) return [clamp(a.x + END - this.view, -60, W + 60), a.y - a.z];
    if (this.part === 'race') return [clamp(a.d - this.view + 190 + this.slant(a), 45, W + 60), 380 + (i + .5) * 250 / n - a.z];
    if (this.part === 'tax' && a.loose) return [a.x, a.y];
    return this.seat(i, n).slice(0, 2);
  }
  msg() {
    if (this.part === 'race') return this.t < 0 ? `Ready: ${Math.ceil(-this.t)}...` : 'Jump the candy canes!';
    return { field: `First to ${WORMS} worms`, panic: 'PANIC! PANIC! PANIC!', ski: 'Down the mountain!', eat: 'Too fast is a brain freeze', tax: this.quit > 3 ? 'The tax office is giving up...' : `Now do your own taxes: ${FORMS} forms`, grad: 'Throw your cap in the green!', prize: 'And the winner is...' }[this.part];
  }
  hud() { const k = { field: 'worms', eat: 'cones', tax: 'forms' }[this.part]; return k ? this.all().sort((a, b) => b[k] - a[k]).slice(0, 8).map(a => [a.p.name, a[k], a.slot]) : super.hud(); }
  left() { return this.part === 'eat' ? Math.min(EAT, EAT - this.t) : this.part === 'tax' ? Math.min(TAX, TAX - this.t) : null; }
  pad(id) {
    const a = this.P.get(id); if (this.part === 'race' && !a?.fin) return { type: 'duo', a: 'JUMP', b: 'HOLD TO SPRINT' };
    if (a.party > 0) return { type: 'button', label: 'CELEBRATE!' };
    if (this.part === 'race' || this.part === 'field') return { type: 'mash', a: 'MOVE', b: a.stuck > 0 ? 'STUCK!' : 'PECK' };
    if (this.part === 'tax') return this.t < 0 ? { type: 'wait', title: 'You have to do your own taxes', sub: 'Sorry.' } : a.forms >= FORMS ? { type: 'stick', a: 'Refund approved! RUN AROUND' } : a.loose ? { type: 'stick', a: 'RUN AROUND', b: 'OK, BACK TO TAXES' } : a.wait > 0 ? { type: 'wait', title: a.note } : { type: 'choice', title: a.q.title, opts: a.q.opts, sub: `Tax form ${a.forms + 1} of ${FORMS}` };
    if (this.part === 'grad') return { type: 'button', label: a.thrown !== null ? 'DANCE!' : 'THROW!' };
    if (this.part === 'prize') return { type: 'button', label: this.prizes[this.run].who.includes(id) ? 'TAKE A BOW' : 'THROW FLOWERS' };
    if (this.part === 'eat' && this.t < 0) return a.nose ? { type: 'wait', title: 'It is on your beak now', sub: 'Ready to eat?' } : { type: 'button', label: 'SNIFF THE CONE' };
    if (this.part === 'panic' && this.canHug(a)) return { type: 'mash', a: 'PANIC!', b: 'HUG HER' }; if (this.part === 'ski' && this.canFive(a)) return { type: 'mash', a: 'SKI!', b: 'HIGH FIVE' };
    return { type: 'button', label: a?.frozen > 0 ? 'BRAIN FREEZE' : { panic: 'PANIC!', ski: 'SKI!', eat: 'EAT!' }[this.part] };
  }
  snowfall() { return ['eat', 'tax', 'grad', 'prize'].includes(this.part) ? 0 : 700; }
  bands() { return this.key === 'race0' ? [[0, 150, .03], [150, 90, .15], [240, 80, .45], [320, 340, 1]] : null; }

  scene() {
    const inside = { ski: () => this.mountain(), eat: () => this.parlour(), tax: () => this.office(), grad: () => this.hall(), prize: () => this.stage() }[this.part]; if (inside) return inside();
    const red = this.part === 'panic', o = [['r', 0, 0, W, 240, red ? '#5a1526' : '#1a2c57'], ['c', 980, 70, 36, red ? '#ff8d6b' : '#f6efcf']]; for (let i = 0; i < 30; i++) o.push(['c', i * 397 % W, i * 53 % 140, 2, '#fff']);
    for (let i = 0; i < 8; i++) o.push(['p', red ? (i % 2 ? '#6b2a3c' : '#7a3346') : i % 2 ? '#3a5688' : '#45639a', [i * 160, 240, i * 160 + 80, 160 + i % 3 * 18, i * 160 + 160, 240]]); o.push(['r', 0, 240, W, 80, red ? '#4a1c2c' : '#2a4672']);
    for (let i = 0; i < 20; i++) o.push(['p', red ? (i % 2 ? '#3a1a2a' : '#4a2030') : i % 2 ? '#1c5a38' : '#236b43', [i * 64, 320, i * 64 + 32, 246 + i % 3 * 10, i * 64 + 64, 320]]);
    o.push(['r', 0, 320, W, 340, red ? '#d9b3ba' : '#b9d3e4'], ['r', 0, 320, W, 10, red ? '#f0d5da' : '#e8f3fa'], ['r', 0, 640, W, 20, red ? '#b08890' : '#8fb0c8']); for (let i = 0; i < 26; i++) o.push(['r', i * 149 % 1240, 345 + i * 67 % 280, 34, 4, red ? '#e8c8ce' : '#d5e6f1']);
    if (red) o.push(['t', 'PANIC!', 640, 170, 140, '#ffe14d'], ['r', 1150, 330, 10, 90, '#7a5230'], ['r', 1070, 295, 180, 52, '#94683f'], ['t', 'FREE SKIS →', 1160, 330, 26, '#fff']); return o;
  }
  mountain() {
    const f = this.way() > 0, X = x => f ? x : W - x, low = this.run === RUNS, o = [['r', 0, 0, W, H, ['#5f8fc9', '#7a86c4', '#b5709a'][this.run - 1]]], tri = (c, p) => o.push(['p', c, p.map((v, i) => i % 2 ? v : X(v))]);
    tri('#8fb0d8', [500, 420, 860, 40, 1290, 480]); tri('#f4f9ff', [775, 130, 860, 40, 950, 132, 905, 118, 860, 150, 820, 120]);
    tri('#eef6fb', [-10, 130, W + 10, 130 + TILT * W, W + 10, H + 10, -10, H + 10]); tri('#d5e6f1', [-10, 385, W + 10, 385 + TILT * W, W + 10, H + 10, -10, H + 10]);
    for (let i = 0; i < 12; i++) { const x = 40 + i * 108, y = 142 + TILT * x; if (!low || x < 900) tri(i % 2 ? '#1c5a38' : '#236b43', [x - 24, y, x, y - 70 - i % 3 * 14, x + 24, y]); }
    for (let b = 1; b < (low ? 3 : 4); b++) for (let k = 0; k < 8; k++) { const x = b * 320 + k % 2 * 10, y = 178 + TILT * x + k * 28; o.push(['c', X(x), y + 5, 17, '#bcd3e3'], ['c', X(x), y, 17, '#ffffff']); } // bumps
    if (low) o.push(['r', 1010, 330, 260, 235, '#8c5a34'], ['r', 1010, 380, 260, 5, '#74482a'], ['r', 1010, 440, 260, 5, '#74482a'], ['r', 1010, 500, 260, 5, '#74482a'], ['p', '#c62f36', [975, 335, 1140, 245, 1305, 335]], ['p', '#f4f9ff', [1060, 289, 1140, 245, 1220, 289, 1180, 281, 1140, 292, 1100, 281]], // the parlour, with its door open
      ['r', DOOR[0] - 56, 415, 112, 150, '#5a3820'], ['r', DOOR[0] - 48, 423, 96, 142, '#ffe9a8'], ['r', 1080, 195, 8, 90, '#5a3820'], ['r', 1192, 195, 8, 90, '#5a3820'], ['r', 990, 130, 280, 72, '#c62f36'], ['r', 996, 136, 268, 60, '#fff4e0'], ['t', 'FREE ICE CREAM', 1130, 176, 28, '#c62f36']);
    return o;
  }
  parlour() {
    const o = [['r', 0, 0, W, H, '#f7c6d4']]; for (let i = 0; i < 16; i += 2) o.push(['r', i * 80, 0, 80, 300, '#fbdde6']); o.push(['r', 0, 300, W, H, '#fff4e0']); for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) o.push(['r', x * 160 - (y % 2) * 80, 300 + y * 72, 80, 72, '#e9a9b8']); o.push(['r', 0, 296, W, 8, '#c62f36']);
    o.push(['r', 250, 40, 780, 96, '#c62f36'], ['r', 258, 48, 764, 80, '#fff4e0'], ['t', 'ICE CREAM EATING CONTEST', 640, 104, 46, '#c62f36']);
    for (let i = 0; i < 9; i++) { const x = 120 + i * 130; o.push(['p', '#d99a4e', [x - 18, 210, x + 18, 210, x, 262]], ['c', x, 200, 22, ['#fff4e0', '#ff9fc0', '#9be0b8'][i % 3]]); } return o;
  }
  office() {
    const o = [['r', 0, 0, W, H, '#b9bfae'], ['r', 0, 320, W, H, '#7d8378']]; for (let i = 0; i < 7; i++) o.push(['r', 40 + i * 180, 205, 120, 100, '#8d9384'], ['r', 46 + i * 180, 211, 108, 41, '#a3a998'], ['r', 46 + i * 180, 257, 108, 41, '#a3a998'], ['r', 88 + i * 180, 228, 24, 5, '#5e6358'], ['r', 88 + i * 180, 274, 24, 5, '#5e6358']); // filing cabinets
    o.push(['p', '#6e5a4a', [430, 440, 850, 440, 930, 560, 350, 560]], ['p', '#8d7560', [446, 450, 834, 450, 906, 550, 374, 550]]); // a rug, for one sad plant
    o.push(['r', 150, 30, 980, 110, '#2f4a3a'], ['r', 158, 38, 964, 94, '#eef0e4'], ['t', 'NOW DO YOUR OWN TAXES', 640, 104, 62, '#2f4a3a'], ['t', 'No, really. The answers are on your phone.', 640, 180, 28, '#3f453a']); return o;
  }
  stage() {
    const q = this.prizes[this.run], who = this.winners().map(a => a.p.name), names = who.length > 5 ? `${who.slice(0, 4).join(', ')} and ${who.length - 4} more` : who.join(', '), o = [['r', 0, 0, W, H, '#3a1230'], ['p', '#6a2a56', [640, -40, 300, 560, 980, 560]], ['r', 0, 540, W, H, '#6b4a2f'], ['r', 0, 540, W, 8, '#94683f']]; for (const x of [0, 1130]) for (let i = 0; i < 5; i++) o.push(['r', x + i * 30, 0, 30, 540, i % 2 ? '#a3202a' : '#c62f36']); o.push(['r', 0, 0, W, 34, '#a3202a']);
    for (let i = 0; i < 30; i++) o.push(['c', 170 + i * 397 % 940, 60 + i * 173 % 460, 4, ['#ffd24a', '#5fe3ff', '#ff9fc0', '#9be0b8'][i % 4]]); o.push(['t', q.title, 640, 150, q.title.length > 22 ? 56 : 72, '#ffd24a'], ['t', names, 640, 596, names.length > 34 ? 30 : 46, '#ffd24a'], ['t', q.say, 640, 638, 28, '#ffffff']); return o;
  }
  hall() {
    const { rows, gap, s } = this.risers(this.P.size), o = [['r', 0, 0, W, H, '#1f2a5c']], foot = 535 + s * .47; for (let k = rows - 1; k > 0; k--) o.push(['r', 60 + k * 40, foot - k * gap, W - 120 - k * 80, H, k % 2 ? '#7a5634' : '#8a6440'], ['r', 60 + k * 40, foot - k * gap, W - 120 - k * 80, 8, '#b98a56']); o.push(['r', 0, foot, W, H, '#6b4a2f'], ['r', 0, foot, W, 8, '#94683f']); for (let i = 0; i < 14; i++) o.push(['p', ['#ffd24a', '#d8322f', '#ffffff'][i % 3], [i * 96, 0, i * 96 + 96, 0, i * 96 + 48, 46]]);
    for (let i = 0; i < 40; i++) o.push(['c', i * 397 % W, 60 + i * 211 % 480, 1.5 + i % 3, '#dfe9ff']); o.push(['t', 'CONGRATULATIONS, GRADUATES', 640, 120, 54, '#ffd24a']); return o;
  }

  objs() {
    const o = this.draw(); for (const a of this.all()) if (a.love > 0 && !(this.part === 'ski' && a.fin)) { const [x, y] = this.at(a); o.push([9000 + a.id, S.heart, clamp(x, 0, W), Math.max(20, y - 75 - (1.3 - a.love) * 30), Math.sin(a.love * 9) * .2, 46, 0]); }
    return o;
  }
  draw() {
    const l = this.all(), o = [], w = this.way();
    if (this.key === 'race0') {
      const c = this.view, s = this.size(), y = l.map((_, i) => 380 + (i + .5) * 250 / l.length);
      this.hur.forEach((h, i) => { const x = h - c + 190; l.forEach((a, j) => { const q = x + this.slant(a); if (q > -40 && q < W + 40) o.push([2000 + i * 16 + j, S.hurdle, q, y[j] + s * .22, 0, s * .55, 0]); }); });
      const f = LEN - c + 190; if (f < W + 60) o.push([1, S.post, f, 470, 0, 330, 0]);
      if (this.first || this.part === 'field') this.holes.forEach((h, i) => { const x = h.x + END - c; if (h.up > 0 && x < W + 60) o.push([3000 + i, S.worm, x, h.y + s * .2 + 26 * Math.max(0, h.up - .95) / .15, 0, s * .66, 0, 0, undefined, this.t * 8]); });
      for (const a of l) { const [x, q] = this.at(a); if (!a.fin) { o.push([a.id, S.ostrich, x, q, a.trip > 0 ? .5 : 0, s, a.slot, 1, a.st, a.z > 0 ? 1 : a.d / 26]); continue; }
        const down = a.nod > 0 || a.stuck > 0; o.push([a.id, S.ostrich, x, q + (down ? s * .12 : 0), a.side * (down ? 1.1 + (a.stuck > 0 ? Math.sin(this.t * 40) * .06 : 0) : a.z > 0 && a.spin > 0 ? (a.spin / .5 - 1) * 6.283 : 0), a.side * s, a.slot, 1, undefined, a.z > 0 ? 1 : a.there ? 0 : (a.x + a.y) / 24]); }
      return o;
    }
    if (this.part === 'panic') { const s = this.size(); o.push([1, this.happy ? S.happy : S.worm, this.mother(), 770 - 330 * this.mum, Math.sin(this.t * 9) * .1, 380, 0, 0, undefined, this.t * 8]); for (const a of l) o.push([a.id, S.ostrich, ...this.at(a), 0, a.side * s, a.slot, 1, undefined, this.t > 0 ? a.x / 24 : 0]); return o; }
    if (this.part === 'ski') { // mother has skis too, and is never far behind the last of them
      const s = clamp(560 / l.length, 58, 96), x = clamp(Math.min(...l.map(a => a.x)) - 190, -190, this.run < RUNS ? W : 860), X = w > 0 ? x : W - x, y = 262 + TILT * x, hop = Math.abs(Math.sin(this.t * 6)) * 12;
      if (this.happy) { // hugged: she leads the way, having the time of her life
        const x = clamp(Math.max(...l.map(a => a.x)) + 170, -190, this.run < RUNS ? W + 150 : 900), X = w > 0 ? x : W - x, y = 235 + TILT * x - hop * 2, h = this.t * 1.4 % 1; o.push([2, S.skis, X, y + 52, w * SLOPE, w * 210, 0], [1, S.happy, X, y - 38, w * Math.sin(this.t * 5) * .16, w * 200, 0, 0, undefined, this.t * 5], [4, S.heart, X - w * 40, y - 120 - h * 50, 0, 44 * (1 - h) + 6, 0]);
      } else o.push([2, S.skis, X, y + 52 - hop, w * SLOPE, w * 210, 0], [1, S.worm, X, y - 38 - hop, w * Math.sin(this.t * 6) * .08, w * 200, 0, 0, undefined, this.t * 6]);
      if (this.run === 2) o.push([3, S.snowman, W - MATE, 128 + TILT * MATE - Math.abs(Math.sin(this.wave * 8)) * 30, this.wave > 0 ? Math.sin(this.wave * 16) * .25 : 0, 96, 0]);
      for (const a of l) { if (a.fin) continue; const [x, y] = this.at(a), ang = w * (SLOPE - (a.spin > 0 ? (1 - a.spin / .5) * 6.283 : 0)), k = s * .42; o.push([4000 + a.id, S.skis, x - Math.sin(ang) * k, y + Math.cos(ang) * k, ang, w * s * 1.15, 0], [a.id, S.ostrich, x, y, ang, w * s, a.slot, 1, undefined, 0]); }
      return o;
    }
    if (this.part === 'prize') { for (const f of this.flowers) o.push([f.id, S.flower, f.x0 + (f.x - f.x0) * f.t, 700 + (f.y - 700) * f.t - Math.sin(f.t * 3.14) * 260, f.a + f.t * 6, 44, 0]); const l = this.winners(), s = clamp(1000 / l.length, 80, 210), k = S[this.prizes[this.run].prize]; for (const a of l) { const [x, y] = this.at(a); const bow = Math.sin(Math.min(1, a.nod / .45) * 3.14) * .75, c = Math.cos(bow), n = Math.sin(bow), px = s * .25, py = -s * .58; o.push([a.id, S.ostrich, x, y, bow, s, a.slot, 0, undefined, 0], [3000 + a.id, S.cap, x + px * c - py * n, y + px * n + py * c, bow - .12, s * .44, 0], [4000 + a.id, k, x + s * .5, y + s * .26, Math.sin(this.t * 5) * .15, s * .46, 0]); } return o; }
    const seats = l.map((a, i) => [a, ...this.seat(i, l.length)]).sort((p, q) => p[2] - q[2]); // the back of the room first
    if (this.part === 'eat' && this.happy) o.push([1, S.happy, 1185, 262, Math.sin(this.t * 3) * .06, -190, 0, 0, undefined, this.t * 3], [2, S.cone, 1100, 268, 0, 84, 0, 0, undefined, Math.max(0, Math.floor(this.t / 4))]); // she got one too
    if (this.part === 'eat') for (const [a, x, y, dir, s] of seats) if (l.indexOf(a) % 2 === 0) o.push([8000 + a.id, S.table, x + dir * s * .92, y + s * .24, 0, s * .86, 0]);
    if (this.part === 'tax') o.push([5, S.plant, PLANT[0], PLANT[1] - Math.min(3, this.plant >> 1) * 6, Math.sin(this.t * 2) * .04, 104 + Math.min(3, this.plant >> 1) * 14, 0, 0, undefined, Math.min(3, this.plant >> 1)]);
    for (const [a, x, y, dir, s] of seats) {
      if (this.part === 'eat') { const shake = a.frozen > 0 ? Math.sin(this.t * 50) * 4 : 0; o.push([a.id, S.ostrich, x + shake, y, a.nod > 0 ? dir * .4 : 0, dir * s, a.slot, 1, a.cold, 0, true], [3000 + a.id, S.cone, x + dir * s * .62, y - s * .16, 0, s * .54, 0, 0, undefined, Math.floor(a.licks * 6 / LICKS)]); if (a.nose) { const q = dir * (a.nod > 0 ? .4 : 0), px = dir * s * .4, py = -s * .4; o.push([9500 + a.id, S.scoop, x + shake + px * Math.cos(q) - py * Math.sin(q), y + px * Math.sin(q) + py * Math.cos(q), 0, s * .22, 0]); } }
      else if (this.part === 'tax') { const mad = a.wait > 0 && a.note === 'AUDITED!'; o.push([8000 + a.id, S.chair, x - dir * s * .3, y + s * .22, 0, dir * s * .8, 0], ...(a.loose ? [] : [[a.id, S.ostrich, x - dir * s * .1 + (mad ? Math.sin(this.t * 40) * 4 : 0), y - s * .08, !mad ? dir * (.16 + Math.sin(this.t * 5 + a.id) * .06) : 0, dir * s, a.slot, 1]]), [3000 + a.id, S.desk, x + dir * s * .42, y + s * .3, 0, dir * s * .85, 0]); for (let k = 0; k < a.forms; k++) o.push([4000 + a.id * 8 + k, S.form, x + dir * s * .5 + k % 2 * 3, y + s * .04 - k * s * .07, 0, s * .34, 0]); }
      else { // the cap sits on the head until it is thrown, goes up, and comes down again
        const T = a.thrown === null ? -1 : this.t - a.thrown, up = T < 0 ? 0 : Math.max(0, 1 - (T / 1.5 - 1) ** 2) * a.high * (y + 60), hx = x + dir * s * .25, hy = y - s * .58; const d = a.wig > 0 ? dir * a.side : dir; o.push([a.id, S.ostrich, x, y - (a.wig > 0 ? Math.sin(a.wig / .45 * 3.14) * 22 : 0), a.wig > 0 ? Math.sin(a.wig * 28) * .4 : T >= 0 && T < .3 ? dir * -.25 : 0, d * s, a.slot, 0, undefined, a.wig > 0 ? a.wig * 14 : 0], [7000 + a.id, S.mark, x, y + s * .5 + 20, 0, 1, a.slot, 1], [3000 + a.id, S.cap, hx + (up ? Math.sin(T * 3) * 10 : 0), Math.max(-150, hy - up), up ? dir * T * 7 : dir * -.12, dir * s * .44, 0]);
        const gx = x - dir * s * .66, p = a.thrown === null ? power(Math.max(0, this.t)) : a.hit; o.push([5000 + a.id, S.gauge, gx, y, 0, s * 1.05, 0], [6000 + a.id, S.mark, gx - dir * s * .16, y + s * 1.05 * (.44 - .88 * p), 0, dir * s * .26, 0]);
      } }
    if (this.part === 'tax') for (const [a, , , , s] of seats) if (a.loose) o.push([a.id, S.ostrich, a.x, a.y, 0, a.side * s, a.slot, 1, undefined, Math.hypot(a.vx, a.vy) > 20 ? this.t * 14 : 0]); // off round the room
    return o;
  }
}
export default { id: 'ostrich', name: 'Ostrich Derby', how: 'Jump the candy canes. Hold to sprint, but do not run out of puff!', bots: 4, min: 1, est: 225, cls: OstrichDerby };
