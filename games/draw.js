// Sketchy Santa: one person draws on their phone, everyone else guesses.
import { Base, clamp } from './base.js';

const WORDS = ['Snowman', 'Christmas tree', 'Reindeer', 'Santa', 'Sleigh', 'Stocking', 'Candy cane', 'Present', 'Star', 'Bell', 'Angel',
  'Candle', 'Fireplace', 'Snowflake', 'Penguin', 'Gingerbread man', 'Wreath', 'Robin', 'Turkey', 'Elf', 'Mince pie', 'Igloo', 'Ice skates', 'Mistletoe',
  'Fairy lights', 'Hot chocolate', 'Nutcracker', 'Polar bear', 'Scarf', 'Chimney', 'Christmas cracker', 'Sack of toys'];

class SketchySanta extends Base {
  setup() { this.turn = 0; this.words = this.shuffle(WORDS); }
  begin() { this.queue = this.shuffle(this.all()).slice(0, 4).map(a => a.id); this.TURNS = this.queue.length; this.next(); }
  next() {
    while (this.queue.length && !this.P.has(this.queue[0])) this.queue.shift();
    if (!this.queue.length || this.P.size < 2) { this.done = true; return; }
    this.who = this.queue.shift(); this.turn++; const o = this.words.splice(0, 4); if (this.words.length < 4) this.words = this.shuffle(WORDS);
    this.word = o[0]; this.opts = this.shuffle(o); this.st = 'draw'; this.t = 45; this.strokes = []; this.ink = { clear: true, s: [] }; for (const a of this.all()) { a.c = null; a.got = 0; }
  }
  act(id, m) {
    const a = this.P.get(id); if (!a || this.st !== 'draw') return;
    if (id === this.who) {
      if (m.clear) { this.strokes = []; this.ink = { clear: true, s: [] }; }
      else if (Array.isArray(m.s)) for (const q of m.s.slice(0, 40)) if (Array.isArray(q) && q.length === 4 && q.every(Number.isFinite) && this.strokes.length < 5000) { const v = q.map(n => Math.round(clamp(n, 0, 1) * 1000) / 1000); this.strokes.push(v); (this.ink ||= { s: [] }).s.push(v); }
    } else if (a.c == null && m.c >= 0 && m.c < 4) { a.c = Math.floor(m.c); if (this.opts[a.c] === this.word) { a.got = 60 + Math.round(this.t); const d = this.P.get(this.who); if (d) d.got += 40; } }
  }
  step(dt) {
    this.t -= dt; const g = this.all().filter(a => a.id !== this.who);
    if (this.st === 'draw' && (this.t <= 0 || !this.P.has(this.who) || !g.length || g.every(a => a.c != null))) { for (const a of this.all()) a.score += a.got; this.st = 'show'; this.t = 5; this.e.push(['n', 880, 0, 0]); }
    else if (this.st === 'show' && this.t <= 0) this.next();
  }
  left() { return this.t; }
  msg() { return `Drawing ${this.turn} of ${this.TURNS}`; }
  pad(id) { const a = this.P.get(id); if (this.st === 'show') return { type: 'wait', title: `It was: ${this.word}`, sub: a.got ? `+${a.got}` : '' };
    if (id === this.who) return { type: 'draw', q: this.turn, title: `Draw: ${this.word}` };
    return a.c == null ? { type: 'choice', q: this.turn, title: 'What is it? One guess!', opts: this.opts } : { type: 'wait', title: 'Locked in', sub: this.opts[a.c] }; }
  panel() { const d = this.P.get(this.who), n = d ? d.p.name : 'The artist'; return { paper: true, title: this.st === 'show' ? `It was: ${this.word}` : `${n} is drawing. Guess on your phone!`, who: this.all().filter(a => a.id !== this.who).map(a => [a.p.name, a.slot, this.st === 'show' ? (a.got ? 1 : 0) : a.c == null ? -1 : -2]) }; }
}
export default { id: 'draw', name: 'Sketchy Santa', how: 'One person draws on their phone while everyone else guesses. One guess each!', bots: 0, min: 2, est: 130, cls: SketchySanta };
