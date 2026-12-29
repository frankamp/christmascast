// Plays blocks of messages to a real TV page and collects how long its frames take. One device, one block at a time.
import http from 'node:http'; import fs from 'node:fs'; import { WebSocketServer } from 'ws'; import { load } from './loads.js';
// block: { dir, page (folder to serve the page from), ticks: [[message]], secs, settle }
// Bench pages can draw the same sprites several times over, to weigh drawing without sending more bytes.
export const again = s => { const a = ' if(s.q){gl.bindTexture', b = ' work.d+=now()-T;work.n++;}'; s = s.replace("if(k==='snd')", "if(k==='js')return (0,eval)(m.js);if(k==='snd')"); return s.includes(a) && s.includes(b) ? s.replace(a, ' for(var R=scene.times||1;R--;){' + a).replace(b, '}' + b) : s; };
export async function play(blocks, { port = Number(process.env.PORT || 3000), limit = 600, note = () => {} } = {}) {
  let i = 0, ws = null, timer = null, begun = 0, was = 0, k = 0, build = 0; const T0 = performance.now(), out = blocks.map(() => ({ samples: [], quiet: 0, bytes: 0, sent: 0, dropped: 0 })), his = new Map();
  const cur = () => blocks[Math.min(i, blocks.length - 1)], pageOf = b => b.page || b.dir;
  const hi = async b => { if (!his.has(b.dir)) { const { OPTIONS, SPR } = await load(b.dir, 'room.js'), { layout } = await load(b.dir, 'picture.js'); his.set(b.dir, { k: 'hi', joinUrl: 'http://bench/', options: OPTIONS, ...layout(SPR) }); } return JSON.stringify({ ...his.get(b.dir), build: 'bench' + process.pid + '-' + build }); };
  for (const b of blocks) await hi(b);
  const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x').pathname, f = { '/tv': 'public/tv.html', '/sprites.js': 'public/sprites.js', '/candidates.js': 'candidates/sprites.js' }[u]; r.setHeader('cache-control', 'no-store'); r.setHeader('content-type', (u === '/tv' ? 'text/html' : 'text/javascript') + '; charset=utf-8'); let s = ''; try { s = fs.readFileSync((f === 'public/tv.html' ? pageOf(cur()) : cur().dir) + '/' + f); } catch {} if (f === 'public/tv.html') s = again(String(s)); r.end(s); });
  let finish; const done = new Promise(r => { finish = r; });
  const tick = () => { const b = cur(), o = out[i]; for (let m of b.ticks[k] || []) { if (typeof m !== 'string') { const now = Math.round(performance.now() - T0); m = Buffer.from(m); m.writeUInt32LE(was || now - 33, 4); m.writeUInt32LE(now, 8); was = now; o.bytes += m.length; o.sent++; if (ws.bufferedAmount > 24576) { o.dropped++; continue; } } ws.send(m); }
    if (++k >= b.ticks.length) k = b.loop ?? 0; if (performance.now() - begun > b.secs * 1000) next(); };
  const begin = () => { begun = performance.now(); k = 0; was = 0; let due = begun; clearTimeout(timer); const go = () => { tick(); if (!ws || i >= blocks.length) return; due = Math.max(due + 1000 / 30, performance.now() - 100); timer = setTimeout(go, Math.max(0, due - performance.now())); }; go(); };
  const next = () => { clearTimeout(timer); note(blocks[i], out[i]); const a = cur(); i++; if (i >= blocks.length) { ws.send(JSON.stringify({ k: 'panel', p: { title: 'Bench finished' } })); build++; return setTimeout(() => { for (const c of wss.clients) c.terminate(); srv.close(); finish(out); }, 300); } if (pageOf(cur()) !== pageOf(a) || cur().dir !== a.dir || cur().fresh) { build++; const w = ws; ws = null; w.close(); } else { k = 0; was = 0; begun = performance.now(); } };
  const wss = new WebSocketServer({ server: srv }); wss.on('connection', async (w, q) => { if (q.url !== '/tv' || i >= blocks.length) return w.close(); w._socket.setNoDelay(true); w.send(await hi(cur())); let hello = false;
    w.on('message', d => { const m = JSON.parse(d); if (m.k === 'ping') { w.send(JSON.stringify({ k: 'pong', t: m.t })); return; } if (m.k !== 'stats') return; out.who = q.socket.remoteAddress; if (w === ws && i < blocks.length) { const n = performance.now(); out[i].quiet = Math.max(out[i].quiet, n - Math.max(begun, w.seen || 0)); w.seen = n; } // the first report proves this page has loaded and is not about to reload
      if (!hello) { hello = true; if (w.readyState === 1) { ws = w; w.send(JSON.stringify({ k: 'room', phase: 'play', players: [], votes: {} })); w.send(JSON.stringify({ k: 'panel', p: null })); begin(); } return; }
      if (w !== ws || i >= blocks.length || performance.now() - begun < (cur().settle ?? (cur().fresh ? 3 : 1.7)) * 1000 || !m.fc) return; out[i].samples.push(m); if (m.err) out[i].err = m.err; });
    w.on('close', () => { if (w === ws) { ws = null; clearTimeout(timer); } }); });
  await new Promise((r, j) => { srv.on('error', j); srv.listen(port, '0.0.0.0', r); }); const stop = setTimeout(() => { console.log('time limit reached at block', i, 'of', blocks.length); for (const c of wss.clients) c.terminate(); srv.close(); finish(out); }, limit * 1000); const r = await done; clearTimeout(stop); return r;
}
export const ms = o => { let t = 0, c = 0; for (const s of o.samples) { t += s.ft; c += s.fc; } return c ? t / c : NaN; }; // average time per frame
export const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
export const err = l => l.length < 2 ? Infinity : Math.sqrt(l.reduce((a, b) => a + (b - mean(l)) ** 2, 0) / (l.length - 1) / l.length); // standard error
export const field = (o, f) => mean(o.samples.map(s => s[f] || 0));
// t for a two-sided 95% interval, by degrees of freedom
export const t95 = n => [0, 12.7, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13][Math.min(15, n)] || 2.1;
