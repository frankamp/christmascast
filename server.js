import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { Room, OPTIONS, SPR } from './room.js';
import { layout } from './picture.js';
import { discover, cast } from './cast.js';
import { saver } from './tape.js';

const PORT = Number(process.env.PORT || 3000), DEV = !!process.env.DEV;
const nets = Object.values(os.networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal).map(i => i.address);
const ip = process.env.HOST_IP || nets.find(a => a.startsWith('192.168.')) || nets.find(a => /^(10|172\.(1[6-9]|2\d|3[01]))\./.test(a)) || nets[0] || 'localhost';
const joinUrl = `http://${ip}:${PORT}/`, build = String(Date.now()), at = p => new URL(p, import.meta.url);

// The scoreboard lives in data/scores.json. Delete that file to start again.
const dir = process.env.DATA_DIR ? new URL(`file://${process.env.DATA_DIR}/`) : at('./data/'), scores = new URL('scores.json', dir);
let saved = {}; try { saved = JSON.parse(fs.readFileSync(scores, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { console.error('Could not read data/scores.json, so not starting:', e.message); process.exit(1); } }
const store = saved.players || {}, ratings = saved.ratings || {}, records = saved.records || {};
const save = () => { fs.mkdirSync(dir, { recursive: true }); const tmp = new URL('scores.tmp', dir); fs.writeFileSync(tmp, JSON.stringify({ players: store, ratings, records }, null, 1)); fs.renameSync(tmp, scores); };

const ATLAS = layout(SPR), tvs = new Set(); let stats = null;
// The screen reports once a second. When it goes quiet for longer than three, that is written down, with how long the Chromecast has been on.
let heard = 0; const gaps = [], alive = () => { const n = Date.now(), s = heard ? (n - heard) / 1000 : 0; heard = n; if (s > 3) { gaps.push({ at: new Date(n - s * 1000).toLocaleTimeString(), s: Math.round(s * 10) / 10, during: room.phase === 'play' ? room.meta.id : room.phase }); if (gaps.length > 50) gaps.shift(); if (room.phase === 'play') room.tape?.silent(s); console.log(`The screen went silent for ${s.toFixed(1)} s (${gaps.at(-1).during}). If this keeps happening, unplug the Chromecast for ten seconds.`); } };
let skipped = 0; // pictures not sent because the Wi-Fi was still busy with earlier ones
const toTv = s => { let ok = false; for (const w of tvs) if (w.readyState === 1) { if (w.bufferedAmount < 24576 || typeof s === 'string') { w.send(s); ok = true; } else skipped++; } return ok; };
const room = new Room({ store, ratings, records, save, tv: toTv, renew: () => { console.log('Pictures were coming through too slowly, so the screen gets a new connection.'); for (const w of tvs) w.terminate(); tvs.clear(); }, record: process.env.NO_RECORDING ? null : saver(new URL('games/', dir)) }); // see bench/replay.js

// Once a second during a match, ask the Chromecast itself if it is there. When the screen freezes, this tells the two causes apart:
// if the Chromecast is slow to answer too, it is the Wi-Fi; if it answers at once, it is the page or its connection.
let probe = null; const watch = () => { const to = room.phase === 'play' && [...tvs][0]?._socket?.remoteAddress?.replace('::ffff:', ''); if (!to || to === '::1' || to.startsWith('127.')) { probe?.kill(); probe = null; return; } if (probe) return;
  const p = probe = spawn('ping', process.platform === 'win32' ? ['-t', to] : [to], { stdio: ['ignore', 'pipe', 'ignore'] }); let was = performance.now(); p.on('error', () => {});
  p.stdout.on('data', d => { for (const [, ms] of String(d).matchAll(/time[=<] ?([\d.]+)/g)) { const n = performance.now(), late = Math.max(+ms, n - was - 1000); was = n; if (late > 200) room.tape?.ping(late); } }); };
setInterval(watch, 1000).unref(); process.on('exit', () => probe?.kill());

const PAGES = { '/': ['public/phone.html', 'text/html'], '/tv': ['public/tv.html', 'text/html'], '/sprites.js': ['public/sprites.js', 'text/javascript'], '/candidates.js': ['candidates/sprites.js', 'text/javascript'], '/lab': ['lab/render/index.html', 'text/html'] };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), send = (type, body) => { res.writeHead(200, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store' }); res.end(body); };
  const page = PAGES[url.pathname];
  if (page) { try { return send(page[1], fs.readFileSync(at(page[0]))); } catch { return url.pathname === '/candidates.js' ? send(page[1], '') : (res.writeHead(404), res.end()); } }
  if (url.pathname === '/qr.svg') return send('image/svg+xml', await QRCode.toString(joinUrl, { type: 'svg', margin: 2 }));
  if (url.pathname === '/stats') return send('application/json', JSON.stringify({ phase: room.phase, game: room.meta?.id, players: room.on().length, tvs: tvs.size, gaps, tv: stats }));
  if (DEV && url.pathname === '/dev/start') { room.start(url.searchParams.get('id')); if (url.searchParams.has('now')) room.play(); return send('text/plain', 'ok'); }
  if (DEV && url.pathname === '/dev/go') { toTv(JSON.stringify({ k: 'go', url: url.searchParams.get('url') === 'lab' ? '/lab' : '/tv' })); return send('text/plain', 'ok'); }
  if (DEV && url.pathname === '/dev/lab') { toTv(JSON.stringify({ k: 'lab', test: url.searchParams.get('test'), n: Number(url.searchParams.get('n')) || 0 })); return send('text/plain', 'ok'); }
  res.writeHead(404); res.end();
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Is the game already running? Or try: PORT=3100 npm start` : e.message); process.exit(1); });

const num = v => Number.isFinite(+v) ? Math.max(-1, Math.min(1, +v)) : 0, name = v => String(v || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 10) || 'Elf';
new WebSocketServer({ server, maxPayload: 8192 }).on('connection', (ws, req) => {
  ws._socket.setNoDelay(true); ws.on('error', () => {});
  if (req.url === '/tv') {
    tvs.add(ws); heard = Date.now(); console.log('TV connected:', req.socket.remoteAddress); ws.send(JSON.stringify({ k: 'hi', build, joinUrl, options: OPTIONS, ...ATLAS })); room.tvJoined();
    ws.on('message', d => { try { const m = JSON.parse(d); if (m.k === 'ping') ws.send(JSON.stringify({ k: 'pong', t: m.t })); if (m.k === 'got') room.got(m.t); if (m.k === 'stats') { alive(); stats = m; if (room.phase === 'play') room.tape?.seen(m, skipped); skipped = 0; } } catch {} });
    return ws.on('close', () => tvs.delete(ws));
  }
  let p = null; const send = s => { if (ws.readyState === 1) ws.send(s); };
  send(JSON.stringify({ k: 'hi', build, options: OPTIONS }));
  ws.on('message', d => {
    let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.k === 'join' && !p) { const token = String(m.token || '').slice(0, 64); if (!token) return; const old = [...room.players.values()].find(q => q.token === token)?.ws;
      p = room.join(token, name(m.name), send); if (!p) return send('{"k":"full"}'); if (old && old !== ws) old.close(4000, 'replaced'); p.ws = ws; return send(JSON.stringify({ k: 'joined', slot: p.slot })); }
    if (!p || p.ws !== ws) return;
    try { if (m.k === 'in') { const v = m.v || {}; room.message(p, { k: 'in', v: { mx: num(v.mx), my: num(v.my), ax: num(v.ax), ay: num(v.ay), f: !!v.f } }); } else room.message(p, m); } catch (e) { room.broke(e); }
  });
  ws.on('close', () => { if (p && p.ws === ws) { p.ws = null; room.drop(p); } });
});
// A plain setInterval drifts to 29.7 a second, which the TV shows as an extra stumble every few seconds.
let last = performance.now(), due = last; (function tick() { const n = performance.now(); try { room.step(Math.min(.1, (n - last) / 1000)); } catch (e) { room.broke(e); } last = n; due = Math.max(due + 1000 / 30, n - 100); setTimeout(tick, Math.max(0, due - performance.now())); })();

async function tvMenu() {
  const want = process.env.CAST || process.argv.slice(2).filter(a => a !== '--cast').join(' '), go = d => cast(d, joinUrl + 'tv').catch(e => console.log('That did not work:', e.message));
  if (!want && !process.stdin.isTTY) return;
  console.log('Looking for Chromecasts...'); let list = await discover();
  if (want) { const d = list.find(x => x.name.toLowerCase() === want.toLowerCase()); return d ? go(d) : console.log(`Could not find "${want}". Found: ${list.map(x => x.name).join(', ') || 'none'}`); }
  const show = () => console.log(list.length ? '\nPut it on a TV:\n' + list.map((d, i) => `  ${i + 1}  ${d.name}`).join('\n') + '\nType a number and press Enter (r to search again).' : 'No Chromecast found. Press r and Enter to search again, or open the TV link in any browser.'); show();
  readline.createInterface({ input: process.stdin }).on('line', async l => { if (l.trim() === 'r') { list = await discover(); show(); } else if (list[l.trim() - 1]) go(list[l.trim() - 1]); });
}
server.listen(PORT, () => { console.log(`\n  ChristmasCast is running. Keep this window open.\n\n  Phones:  ${joinUrl}\n  TV:      ${joinUrl}tv\n`); tvMenu(); });
