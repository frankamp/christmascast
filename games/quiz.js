// Christmas Quiz: the screen asks, the phones answer.
import { Base } from './base.js';

// [question, correct answer, three wrong answers]
const QUIZ = [
  ['Which country gives London a Christmas tree for Trafalgar Square each year?', 'Norway', 'Sweden', 'Finland', 'Canada'],
  ['Rudolph first appeared in a 1939 booklet for which store?', 'Montgomery Ward', "Macy's", 'Sears', 'Harrods'],
  ['Counting every repeat, how many gifts are given in The Twelve Days of Christmas?', '364', '78', '144', '365'],
  ['What are there eight of in The Twelve Days of Christmas?', 'Maids a-milking', 'Lords a-leaping', 'Swans a-swimming', 'Ladies dancing'],
  ['Silent Night was first performed in which country?', 'Austria', 'Germany', 'Switzerland', 'England'],
  ['Which fast food is a popular Christmas meal in Japan?', 'KFC', "McDonald's", 'Pizza Hut', 'Burger King'],
  ["Who was Scrooge's late business partner?", 'Jacob Marley', 'Bob Cratchit', 'Mr Fezziwig', 'Tiny Tim'],
  ['Including Marley, how many ghosts visit Scrooge?', 'Four', 'Three', 'Five', 'Two'],
  ['In Home Alone, where is the family flying to?', 'Paris', 'London', 'Miami', 'Rome'],
  ['Who plays Buddy in the film Elf?', 'Will Ferrell', 'Jim Carrey', 'Ben Stiller', 'Adam Sandler'],
  ['In Die Hard, which building is taken over?', 'Nakatomi Plaza', 'Wayne Tower', 'Trump Tower', 'Willis Tower'],
  ["Who is the angel in It's a Wonderful Life?", 'Clarence', 'Gabriel', 'Harold', 'Ernie'],
  ['What is the nose of Frosty the Snowman made from?', 'A button', 'A carrot', 'Coal', 'A cherry'],
  ["Which of these is NOT one of Santa's reindeer?", 'Bouncer', 'Comet', 'Cupid', 'Vixen'],
  ['Stollen is a Christmas bread from which country?', 'Germany', 'France', 'Spain', 'Denmark'],
  ['Panettone comes from which country?', 'Italy', 'Spain', 'Portugal', 'Greece'],
  ['Boxing Day falls on which date?', '26 December', '24 December', '31 December', '27 December'],
  ['Who composed The Nutcracker?', 'Tchaikovsky', 'Mozart', 'Beethoven', 'Bach'],
  ['Which actor plays the conductor in The Polar Express?', 'Tom Hanks', 'Tim Allen', 'Robin Williams', 'Steve Martin'],
  ['What colour are the berries on European mistletoe?', 'White', 'Red', 'Blue', 'Orange'],
  ['Which of these was NOT a gift from the wise men?', 'Silver', 'Gold', 'Frankincense', 'Myrrh'],
  ["What is the name of the Grinch's dog?", 'Max', 'Buddy', 'Rex', 'Spot'],
  ['Feliz Navidad is Merry Christmas in which language?', 'Spanish', 'Italian', 'Portuguese', 'Latin'],
  ['Whose recording of White Christmas is the most famous?', 'Bing Crosby', 'Frank Sinatra', 'Elvis Presley', 'Dean Martin'],
  ['Which spice is traditionally grated on top of eggnog?', 'Nutmeg', 'Paprika', 'Turmeric', 'Cumin'],
  ['Which organisation tracks Santa on Christmas Eve?', 'NORAD', 'NASA', 'The FBI', 'Interpol'],
  ['What is the classic flavour of a candy cane?', 'Peppermint', 'Cinnamon', 'Cherry', 'Aniseed'],
  ['In Australia, Christmas falls in which season?', 'Summer', 'Winter', 'Spring', 'Autumn'],
  ['What did my true love give me on the fifth day?', 'Gold rings', 'Calling birds', 'French hens', 'Turtle doves'],
  ['What does Olaf the snowman like?', 'Warm hugs', 'Hot soup', 'Cold showers', 'Snowball fights'],
  ['Who is the hero of The Nightmare Before Christmas?', 'Jack Skellington', 'Jack Frost', 'Oogie Boogie', 'Edward Scissorhands'],
  ['In Gremlins, what kind of creature is Gizmo?', 'A mogwai', 'A goblin', 'A troll', 'An elf'],
  ['The poinsettia is native to which country?', 'Mexico', 'Israel', 'China', 'Norway'],
  ["Which royal helped make Christmas trees popular in Britain?", 'Prince Albert', 'Henry VIII', 'King John', 'George VI'],
  ['Who had a hit with Last Christmas?', 'Wham!', 'Slade', 'ABBA', 'Queen'],
  ['How many sides does a typical snowflake have?', 'Six', 'Five', 'Eight', 'Four'],
  ['Christmas Island is a territory of which country?', 'Australia', 'New Zealand', 'Britain', 'Indonesia'],
  ['Who plays Scrooge in The Muppet Christmas Carol?', 'Michael Caine', 'Patrick Stewart', 'Bill Murray', 'Jim Carrey'],
  ['Which Finnish city calls itself the official home of Santa?', 'Rovaniemi', 'Helsinki', 'Tampere', 'Turku'],
  ['A bûche de Noël is a cake shaped like what?', 'A log', 'A star', 'A bell', 'A tree'],
];

class ChristmasQuiz extends Base {
  setup() { this.q = 0; this.Q = 6; this.list = this.shuffle(QUIZ).slice(0, this.Q); }
  begin() { this.ask(); }
  ask() { const [q, ...o] = this.list[this.q++]; this.text = q; this.opts = this.shuffle(o); this.right = this.opts.indexOf(o[0]); this.st = 'ask'; this.t = 15; for (const a of this.all()) { a.c = null; a.got = 0; } }
  act(id, m) { const a = this.P.get(id); if (!a || this.st !== 'ask' || a.c != null || !(m.c >= 0 && m.c < 4)) return; a.c = Math.floor(m.c); a.got = a.c === this.right ? 100 + Math.round(this.t / 15 * 50) : 0; }
  step(dt) {
    this.t -= dt; const l = this.all();
    if (this.st === 'ask' && (this.t <= 0 || (l.length && l.every(a => a.c != null)))) { for (const a of l) a.score += a.got || 0; this.st = 'show'; this.t = 5; this.e.push(['n', 880, 0, 0]); }
    else if (this.st === 'show' && this.t <= 0) { if (this.q >= this.Q) this.done = true; else this.ask(); }
  }
  left() { return this.t; }
  msg() { return `Question ${this.q} of ${this.Q}`; }
  pad(id) { const a = this.P.get(id); if (this.st === 'show') return { type: 'wait', title: a.got ? `Correct! +${a.got}` : a.c == null ? 'Too slow!' : 'Not this time', sub: `Answer: ${this.opts[this.right]}` };
    return a.c == null ? { type: 'choice', q: this.q, title: this.text, opts: this.opts } : { type: 'wait', title: 'Locked in', sub: this.opts[a.c] }; }
  panel() { const l = this.all(); return { title: this.text, opts: this.opts, ans: this.st === 'show' ? this.right : null, who: l.map(a => this.st === 'show' ? [a.p.name, a.slot, a.c] : [a.p.name, a.slot, a.c == null ? -1 : -2]) }; }
}
export default { id: 'quiz', name: 'Christmas Quiz', how: 'Six questions. Answer on your phone. Faster correct answers score more.', bots: 0, min: 1, est: 90, cls: ChristmasQuiz };
