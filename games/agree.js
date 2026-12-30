// Great Minds: two choices, and the points go to whoever picks what most people pick.
import { Base } from './base.js';

const EITHER = [['Mince pies', 'Gingerbread'], ['Real tree', 'Fake tree'], ['Christmas Eve', 'Christmas Day'], ['Open presents early', 'Make everyone wait'], ['White lights', 'Coloured lights'], ['Star on top', 'Angel on top'], ['Turkey', 'Anything but turkey'], ['Elf', 'Home Alone'], ['Snowball fight', 'Build a snowman'], ['Be Santa', 'Be a reindeer'], ['Sprouts', 'No sprouts, ever'], ['Matching pyjamas', 'Absolutely not'], ['Hot chocolate', 'Mulled wine'], ['Sing carols', 'Hide from carol singers'], ['Nap after dinner', 'Board game after dinner'], ['Give presents', 'Get presents'], ['Wrap neatly', 'Use a gift bag'], ['Christmas jumper', 'Smart outfit'], ['Too many sweets', 'Too much cheese'], ['Snowed in for a week', 'Christmas on a beach']];
class GreatMinds extends Base {
  setup() { this.n = 0; this.N = 8; this.list = this.shuffle(EITHER); } begin() { this.ask(); }
  ask() { this.o = this.list[this.n++]; this.st = 'ask'; this.t = 12; for (const a of this.all()) { a.c = null; a.got = 0; } }
  act(id, m) { const a = this.P.get(id); if (a && this.st === 'ask' && a.c == null && (m.c === 0 || m.c === 1)) a.c = m.c; }
  step(dt) { this.t -= dt; const l = this.all(); if (this.st === 'ask' && (this.t <= 0 || (l.length && l.every(a => a.c != null)))) { const v = [0, 1].map(i => l.filter(a => a.c === i).length); this.win = v[0] === v[1] ? null : v[0] > v[1] ? 0 : 1; for (const a of l) if (a.c != null) { a.got = this.win === null ? 5 : a.c === this.win ? 10 : 0; a.score += a.got; } this.st = 'show'; this.t = 5; this.e.push(['n', 880, 0, 0]); } else if (this.st === 'show' && this.t <= 0) { if (this.n >= this.N) this.done = true; else this.ask(); } }
  left() { return this.t; } msg() { return `Round ${this.n} of ${this.N}`; }
  pad(id) { const a = this.P.get(id); return this.st === 'show' ? { type: 'wait', title: a.got === 10 ? 'With the crowd! +10' : a.got ? 'A tie! +5' : 'On your own there', sub: '' } : a.c == null ? { type: 'choice', q: this.n, title: 'What will most people pick?', opts: this.o } : { type: 'wait', title: 'Locked in', sub: this.o[a.c] }; }
  panel() { return { title: 'What will most people pick?', opts: this.o, ans: this.st === 'show' ? this.win ?? -1 : null, who: this.all().map(a => [a.p.name + (this.st === 'show' && a.c != null ? ` (${'AB'[a.c]})` : ''), a.slot, this.st === 'show' ? a.c : a.c == null ? -1 : -2]) }; }
}
export default { id: 'agree', name: 'Great Minds', how: 'Two choices. Pick the one you think most people will pick.', bots: 0, min: 3, est: 90, cls: GreatMinds };
