// The Chromecast bench. Stop the game first: this takes over its port, and the TV page follows by itself.
//   node bench/run.js costs [name...]            what each drawing technique costs, in ms of frame time
//   node bench/run.js compare <old> <new>...     accept or reject changes: project folders, same recorded action (LOAD=grab for another game)
//   node bench/run.js switch [idea...]           the same for small page changes (bench/ideas.js), flipped on and off in one running page
//   node bench/run.js games [id...]              every game at its busiest with 8 players
//   node bench/run.js health                     is this Chromecast in good shape, or does it need its power pulled? About 40 seconds
//   node bench/run.js feel [folder...]           from thumb to screen: how long until the elf turns when the stick does. As important as frame time
// A change is accepted only if it is faster by more than the noise: the 95% interval of the paired differences must not touch zero.
import path from 'node:path'; import fs from 'node:fs'; import { load, record, games } from './loads.js'; import { play, ms, mean, err, field, t95 } from './tv.js';
const FIT = [18, 20, 20]; // frames a second
const [, , cmd, ...args] = process.argv, here = path.resolve(new URL('..', import.meta.url).pathname), f1 = n => n.toFixed(1).padStart(6), f2 = n => n.toFixed(2).padStart(7);
if (cmd === 'compare') {
  const dirs = args.map(d => path.resolve(d)), name = process.env.LOAD || 'survivors:worst', n = +process.env.ROUNDS || 4, secs = +process.env.SECS || 7, data = await Promise.all(dirs.map(d => record(d, name)));
  const order = []; for (let i = 0; i < n; i++) { const l = dirs.map((_, v) => (v + i) % dirs.length); order.push(...(i % 2 ? l.reverse() : l)); } // every version once a round, in a different order each time, so drift hits all alike
  const r = await play(order.map(v => ({ dir: dirs[v], fresh: true, ticks: data[v].ticks, secs, loop: 1 })), { limit: 60 + order.length * (secs + 7) }), of = (v, i) => r[i * dirs.length + order.slice(i * dirs.length, (i + 1) * dirs.length).indexOf(v)];
  console.log(`${name}, ${n} rounds`); dirs.forEach((d, v) => {
    const l = Array.from({ length: n }, (_, i) => of(v, i)).filter(o => o?.samples.length); if (!l.length) return console.log(path.basename(d), 'no data'); const m0 = mean(l.map(ms)), diff = Array.from({ length: n }, (_, i) => ms(of(v, i)) - ms(of(0, i))).filter(Number.isFinite), m = mean(diff), w = t95(diff.length - 1) * err(diff);
    console.log(`${path.basename(d).padEnd(12)} ${f1(m0)} ms ${f1(1000 / m0)} fps  page ${f1(mean(l.map(o => field(o, 'js') + field(o, 'pm'))))} ms  worst ${Math.round(mean(l.map(o => field(o, 'worst'))))} ms  ${Math.round(mean(l.map(o => o.bytes / o.sent)))} bytes${v ? `  ${m.toFixed(1)} ms, give or take ${w.toFixed(1)}  ${m + w < 0 ? 'ACCEPT' : m - w > 0 ? 'REJECT: slower' : 'REJECT: within the noise'}` : '  (old)'}  ${[...new Set(l.map(o => o.err).filter(Boolean))].join()}`); });
} else if (cmd === 'switch') {
  const { ideas } = await import('./ideas.js'), names = ['now', ...(args.length ? args : Object.keys(ideas))], n = +process.env.ROUNDS || 6, secs = +process.env.SECS || 4.6, data = await record(here, process.env.LOAD || 'grab'), order = [];
  for (let i = 0; i < n; i++) { const l = names.map((_, v) => (v + i) % names.length); order.push(...(i % 2 ? l.reverse() : l)); }
  const js = j => JSON.stringify({ k: 'js', js: `(function(){${j}})()` }), r = await play(order.map((v, i) => { const t = [...data.ticks]; t[0] = [js(((i && ideas[names[order[i - 1]]]?.off) || '') + (ideas[names[v]]?.on || '')), ...t[0]]; return { dir: here, ticks: t, secs, loop: 1, settle: i ? 1.7 : 3 }; }), { limit: 40 + order.length * secs });
  const all = Array.from({ length: n }, (_, i) => i), at = (v, i) => r[i * names.length + order.slice(i * names.length, (i + 1) * names.length).indexOf(v)]; console.log(`${data.name}, ${n} rounds in one page`);
  names.forEach((k, v) => { const d = all.map(i => ms(at(v, i)) - ms(at(0, i))).filter(Number.isFinite), m = mean(d), w = t95(d.length - 1) * err(d); console.log(`${k.padEnd(12)} ${f1(mean(all.map(i => ms(at(v, i))).filter(Number.isFinite)))} ms${v ? `  ${m.toFixed(1)}, give or take ${w.toFixed(1)}  ${m + w < 0 ? 'ACCEPT' : m - w > 0 ? 'REJECT: slower' : 'REJECT: within the noise'}` : ''}  ${[...new Set(all.map(i => at(v, i)?.err).filter(Boolean))].join()}`); });
} else if (cmd === 'feel') {
  const { feel } = await import('./feel.js'), dirs = (args.length ? args : [here]).map(d => path.resolve(d)), r = await feel(dirs, { rounds: +process.env.ROUNDS || 2 }), mid = l => [...l].sort((a, b) => a - b);
  dirs.forEach((d, v) => { const l = mid(r[v].ms), m = mean(l), row = { k: 'feel', dir: path.basename(d), ms: Math.round(m), n: l.length }; fs.appendFileSync(new URL('./results.jsonl', import.meta.url), JSON.stringify(row) + '\n'); const w = l.length > 1 ? t95(l.length - 1) * err(l) : NaN; console.log(`${path.basename(d).padEnd(12)} thumb to screen ${Math.round(m)} ms, give or take ${Math.round(w)}, slowest tenth ${Math.round(l[Math.floor(l.length * .9)])} ms (${l.length} turns, round trip ${Math.round(mean(r[v].rtt))} ms, ${mean(r[v].fps).toFixed(1)} fps)`); });
} else if (cmd === 'health') {
  // Is this Chromecast in good shape? The same three jobs every time, against what a freshly started one does.
  const list = ['survivors:worst', 'survivors:title', 'ostrich'], dir = args[0] ? path.resolve(args[0]) : here, data = await Promise.all(list.map(g => record(dir, g))), r = await play(data.map((d, i) => ({ dir, fresh: !i, ticks: d.ticks, secs: d.name.endsWith('title') ? 13 : 8, loop: 1 })), { limit: 90 }), bad = [];
  let up = null; try { up = (await (await fetch(`http://${String(r.who).replace('::ffff:', '')}:8008/setup/eureka_info`, { signal: AbortSignal.timeout(4000) })).json()).uptime / 3600; } catch {}
  data.forEach((d, i) => { const o = r[i], fps = 1000 / ms(o), rtt = field(o, 'rtt'), worst = Math.max(0, ...o.samples.map(s => s.worst)); console.log(`${d.name.padEnd(16)} ${f1(fps)} fps  longest stuck picture ${worst} ms  longest silence ${(o.quiet / 1000).toFixed(1)} s  answers in ${Math.round(rtt)} ms`);
    if (!(fps > FIT[i])) bad.push(`${d.name} runs at ${fps.toFixed(1)} fps, a healthy one does over ${FIT[i]}`); if (o.quiet > 3000) bad.push(`it stopped answering for ${(o.quiet / 1000).toFixed(1)} s in ${d.name}`); if (o.err) bad.push(o.err); });
  console.log(up === null ? 'Could not ask how long it has been on.' : `It has been on for ${up.toFixed(1)} hours.`); console.log(bad.length ? 'NOT WELL: ' + bad.join('; ') + '. Unplug its power for ten seconds and try again.' : 'HEALTHY');
} else if (cmd === 'costs') {
  const { techniques } = await import('./techniques.js'), T = await techniques(here), pick = args.length ? args : Object.keys(T), secs = +process.env.SECS || 4, blocks = [], calm = +process.env.CALM || 0; // calm: price of redrawing the calm scene once, from "calm scene"
  pick.forEach((k, i) => { const d = i % 2 ? ['hi', 'lo'] : ['lo', 'hi']; for (const v of d) blocks.push({ k, v, dir: here, ticks: T[k][v].ticks, secs, loop: 1 }); });
  const r = await play(blocks, { limit: 40 + blocks.length * secs }), file = new URL('./results.jsonl', import.meta.url), get = (k, v) => r[blocks.findIndex(b => b.k === k && b.v === v)];
  const per = pick.includes('calm scene') ? (ms(get('calm scene', 'hi')) - ms(get('calm scene', 'lo'))) / 20 : calm;
  for (const k of pick) { const lo = get(k, 'lo'), hi = get(k, 'hi'), extra = ms(hi) - ms(lo) - T[k].less * per, row = { k, lo: +ms(lo).toFixed(2), hi: +ms(hi).toFixed(2), us: Math.round(extra / T[k].units * 1000), page: +(field(hi, 'js') + field(hi, 'pm') - field(lo, 'js') - field(lo, 'pm')).toFixed(2) }; fs.appendFileSync(file, JSON.stringify(row) + '\n');
    console.log(k.padEnd(20), f1(row.lo), '->', f1(row.hi), 'ms', String(row.us).padStart(7), 'us each, page', row.page, 'ms more', ms(lo) < 35 ? '(light dose hit the cap)' : '', lo.err || hi.err || ''); }
} else if (cmd === 'games') {
  const list = args.length ? args : await games(here), data = (await Promise.all(list.map(g => record(here, g)))).filter(Boolean), r = await play(data.map(d => ({ dir: here, ticks: d.ticks, secs: +process.env.SECS || 6, loop: 1 })), { limit: 40 + data.length * 8 });
  data.forEach((d, i) => console.log(d.name.padEnd(16), f1(ms(r[i])), 'ms', f1(1000 / ms(r[i])), 'fps  page', f1(field(r[i], 'js') + field(r[i], 'pm')), 'ms ', Math.round(r[i].bytes / r[i].sent), 'bytes ', Math.round(mean(d.ticks.map(t => t.objs))), 'objects  budget', (mean(d.ticks.map(t => t.load)) * 100).toFixed(0) + '%', JSON.stringify(d.bill), r[i].err || ''));
} else console.log('costs, compare, switch, games or feel: see the top of bench/run.js');
process.exit(0);
