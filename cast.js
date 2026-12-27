// Finds Chromecasts and opens a page on one through DashCast, a public receiver app, so no developer account is needed.
// Two things learned the hard way: launching DashCast while it is already running does nothing, so stop it first;
// and it loads from the internet, which can take 30 s or more, so wait patiently.
import tls from 'node:tls';
import mdns from 'multicast-dns';
const DASHCAST = '84912283', NS = 'urn:x-cast:com.google.cast.', wait = ms => new Promise(r => setTimeout(r, ms));

export function discover(ms = 4000) {
  return new Promise(done => {
    const m = mdns(), txt = new Map(), srv = new Map(), ip = new Map(), ask = () => m.query('_googlecast._tcp.local', 'PTR');
    m.on('error', () => {});
    m.on('response', r => { for (const a of [...r.answers, ...r.additionals]) {
      if (a.type === 'TXT' && a.name.includes('_googlecast')) txt.set(a.name, Object.fromEntries([].concat(a.data).map(b => { const s = b.toString(), i = s.indexOf('='); return [s.slice(0, i), s.slice(i + 1)]; })));
      if (a.type === 'SRV' && a.name.includes('_googlecast')) srv.set(a.name, a.data); if (a.type === 'A') ip.set(a.name, a.data); } });
    ask(); const again = setInterval(ask, 1000);
    setTimeout(() => { clearInterval(again); m.destroy(); done([...srv].map(([n, s]) => ({ name: txt.get(n)?.fn || n.split('.')[0], model: txt.get(n)?.md || '', host: ip.get(s.target), port: s.port })).filter(d => d.host).sort((a, b) => a.name.localeCompare(b.name))); }, ms);
  });
}
// The Cast protocol is length-prefixed protobuf with six simple fields, so a small hand-written codec is enough.
const varint = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return Buffer.from(o); };
const str = (f, s) => { const b = Buffer.from(s); return Buffer.concat([Buffer.from([f << 3 | 2]), varint(b.length), b]); };
function encode(to, ns, data) { const b = Buffer.concat([Buffer.from([8, 0]), str(2, 'sender-0'), str(3, to), str(4, ns), Buffer.from([40, 0]), str(6, JSON.stringify(data))]), l = Buffer.alloc(4); l.writeUInt32BE(b.length); return Buffer.concat([l, b]); }
function decode(b) { const o = {}; let i = 0; const num = () => { let n = 0, s = 0, c; do { c = b[i++]; n |= (c & 127) << s; s += 7; } while (c & 128); return n >>> 0; };
  while (i < b.length) { const t = num(), f = t >> 3; if ((t & 7) === 0) o[f] = num(); else if ((t & 7) === 2) { const n = num(); o[f] = b.toString('utf8', i, i += n); } else break; } return { ns: o[4], data: o[6] }; }

export async function cast(device, url, { log = console.log, timeout = 90000 } = {}) {
  const sock = tls.connect({ host: device.host, port: device.port || 8009, rejectUnauthorized: false }); // Chromecasts use self-signed certificates
  let app = null, seen = false, buf = Buffer.alloc(0), id = 1, failed = null;
  const send = (to, ns, d) => sock.write(encode(to, ns, d)), until = async (f, ms) => { const end = Date.now() + ms; while (!f()) { if (failed) throw failed; if (Date.now() > end) return false; await wait(100); } return true; };
  sock.on('error', e => { failed = e; }); sock.on('close', () => { failed ||= new Error('the Chromecast closed the connection'); });
  sock.on('data', c => { buf = Buffer.concat([buf, c]); while (buf.length >= 4 && buf.length >= 4 + buf.readUInt32BE(0)) { const n = buf.readUInt32BE(0), m = decode(buf.subarray(4, 4 + n)); buf = buf.subarray(4 + n);
    let d; try { d = JSON.parse(m.data); } catch { continue; }
    if (d.type === 'PING') send('receiver-0', NS + 'tp.heartbeat', { type: 'PONG' });
    if (d.type === 'RECEIVER_STATUS') { seen = true; app = d.status.applications?.[0] || null; } if (d.type === 'LAUNCH_ERROR') failed = new Error('the Chromecast could not start DashCast: ' + d.reason); } });
  const beat = setInterval(() => { if (!failed) send('receiver-0', NS + 'tp.heartbeat', { type: 'PING' }); }, 5000);
  try {
    send('receiver-0', NS + 'tp.connection', { type: 'CONNECT' }); send('receiver-0', NS + 'receiver', { type: 'GET_STATUS', requestId: id++ });
    if (!await until(() => seen, 10000)) throw new Error('the Chromecast did not answer');
    const old = app?.sessionId;
    if (app?.appId === DASHCAST) { send('receiver-0', NS + 'receiver', { type: 'STOP', sessionId: old, requestId: id++ }); await until(() => app?.sessionId !== old, 8000); await wait(2000); }
    log(`Starting on ${device.name}. On slow internet this can take a minute...`);
    send('receiver-0', NS + 'receiver', { type: 'LAUNCH', appId: DASHCAST, requestId: id++ });
    if (!await until(() => app?.appId === DASHCAST && app.sessionId !== old && app.statusText === 'Application ready', timeout)) throw new Error('DashCast did not start in time. Check the internet connection and try again');
    send(app.transportId, NS + 'tp.connection', { type: 'CONNECT' }); send(app.transportId, 'urn:x-cast:com.madmod.dashcast', { url, force: true, reload: false, reload_time: 0 });
    await wait(1500); log(`${device.name} is opening ${url}`);
  } finally { clearInterval(beat); failed ||= new Error('done'); sock.destroy(); }
}
