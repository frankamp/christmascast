// One workload per drawing technique: the same calm scene plus a lot of one thing, so the difference is the price of that thing.
import { load } from './loads.js';
export async function techniques(dir) {
  const { SPR } = await load(dir, 'games/index.js'), { snow } = await load(dir, 'games/base.js'), { Picture } = await load(dir, 'picture.js'), S = n => SPR.indexOf(n), N = 120, base = { k: 'scene', ops: snow(), bands: null, snow: 0 };
  const names = JSON.stringify({ k: 'names', n: Array.from({ length: 12 }, (_, i) => i < 8 ? 'Player' + i : '') }), at = (i, t) => [120 + i * 389 % 1040 + Math.sin(t * 2 + i) * 60, 90 + i * 211 % 480 + Math.cos(t * 1.7 + i) * 40];
  const calm = t => Array.from({ length: 8 }, (_, i) => [1 + i, S('elf'), ...at(i, t), 0, 58, i, 1, .7]).concat(Array.from({ length: 24 }, (_, i) => [100 + i, S('ginger'), ...at(i + 20, t), 0, 60, 0])); // 8 players with names and bars, 24 enemies
  const make = (n, o = {}) => { const pic = new Picture(SPR), ticks = []; let ev = 0; for (let k = 0; k < N; k++) { const t = 10 + k / 30, out = []; if (!k) out.push(JSON.stringify({ ...base, ...o.scene }), names, JSON.stringify({ k: 'bar', time: 30, msg: 'Bench', items: [['Player0', 3, 0]] }));
      const g = { objs: () => calm(t).concat(o.objs ? Array.from({ length: n }, (_, i) => o.objs(1000 + i, ...at(i + 50, t), t)) : []), orbs: () => o.orbs ? o.orbs(t) : [], rings: () => o.rings ? Array.from({ length: n }, (_, i) => [...at(i + 50, t), o.rings]) : [], cam: () => o.cam ? t * 200 : 0, snowfall: () => 0, bands: () => null };
      const e = []; if (o.ev) for (ev += n / o.life / 30; ev >= 1; ev--) { const p = at(Math.floor(ev * 7) + k * 13, t); e.push(o.ev(...p.map(Math.round), k)); } let b = pic.frame(g, t, e); if (o.pad) b = Buffer.concat([b, Buffer.alloc(o.pad)]); out.push(b); if (o.msg) out.push(...o.msg(k, n)); ticks.push(out); } return { n, ticks }; };
  // Every price comes from a light and a heavy dose, both slow enough to be past the 30 fps cap, where extra work would not show.
  // units: how many more of the thing the heavy dose has. "times" redraws the same message, so only drawing is weighed, not sending.
  const spr = (s, z, slot = 0, more = []) => ({ objs: (id, x, y, t) => [id, S(s), x, y, 0, z, slot, ...more] }), CALM = 5;
  const drawn = (n, o, lo = 4, hi = 10) => ({ lo: make(n, { ...o, scene: { times: lo } }), hi: make(n, { ...o, scene: { times: hi } }), units: n * (hi - lo), less: hi - lo }); // less: the calm scene is redrawn too, so its price is taken off
  const more = (a, b, o) => ({ lo: make(a, { ...o, scene: { times: CALM * 3 } }), hi: make(b, { ...o, scene: { times: CALM * 3 } }), units: b - a, less: 0 });
  const scene = (a, b, units, cam) => ({ lo: make(0, { cam, scene: { times: CALM * 3, ...a } }), hi: make(0, { cam, scene: { times: CALM * 3, ...b } }), units, less: 0 });
  return {
    'calm scene': { lo: make(0, { scene: { times: 14 } }), hi: make(0, { scene: { times: 34 } }), units: 20, less: 0 },
    'sprite 24': drawn(250, spr('gem', 24)), 'sprite 60': drawn(200, spr('ginger', 60)), 'sprite 120': drawn(80, spr('ginger', 120)), 'sprite 190': drawn(40, spr('ginger', 190)),
    'spinning 60': drawn(200, { objs: (id, x, y, t) => [id, S('ginger'), x, y, t * 14, 60, 0] }), 'glow 90': drawn(120, spr('glow', 90, -1)), 'glow 200': drawn(40, spr('glow', 200, -1)),
    'health bar': drawn(120, spr('gem', 1, 0, [0, .5])), 'name tag': drawn(100, spr('gem', 1, 1, [1])), bauble: drawn(50, { orbs: t => Array.from({ length: 10 }, (_, i) => [100 + i, 5, 90, i, t * 2.6, 2.6]) }),
    'ring 100': drawn(20, { rings: 100 }), 'ring 300': drawn(12, { rings: 300 }), sparks: drawn(30, { ev: (x, y) => ['k', x, y, 0], life: .26 }), lightning: drawn(8, { ev: (x, y) => ['L', [x, y, (x + 400) % 1280, y]], life: .23 }),
    '1000 snowflakes': scene({ snow: 0 }, { snow: 2000 }, 2), parallax: scene({}, { bands: [[0, 150, .03], [150, 90, .15], [240, 80, .45], [320, 340, 1]] }, 1, 1),
    'sound a second': more(0, 40, { msg: (k, n) => n && k % 3 < 2 ? [JSON.stringify({ k: 'snd', s: ['khNLxgGf'[k % 8], ...(k % 3 ? [] : ['kNxG'[k % 4]])] })] : [] }), 'text change a second': more(0, 10, { msg: (k, n) => !n || k % 3 ? [] : [JSON.stringify({ k: 'bar', time: 30, msg: 'Bench ' + k, items: [['Player0', k, 0]] })] }),
    'KB sent a frame': { lo: make(0, { scene: { times: CALM * 3 } }), hi: make(0, { pad: 12288, scene: { times: CALM * 3 } }), units: 12, less: 0 },
  };
}
