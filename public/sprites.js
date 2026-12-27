// Sprite painters. Each paints one 64x64 cell. "per" sprites are painted once per player colour, and
// "frames" sprites once per animation frame, so drawing them later is only ever a copy from the atlas.
var COL = ['#ff5a4f', '#4da3ff', '#4fd05f', '#ffc933', '#c77dff', '#ff8f3f', '#3fd6cf', '#ff7ac0', '#b8e04a', '#8f9bff', '#e0b080', '#e8edf5'];
var PAINT = {};
function sprite(name, fn, o) { fn.per = (o && o.per) || 0; fn.frames = (o && o.frames) || 1; PAINT[name] = fn; }
function shade(hex, f) { return 'rgb(' + [1, 3, 5].map(function (i) { return Math.min(255, Math.round(parseInt(hex.substr(i, 2), 16) * f)); }).join() + ')'; }
function box(A, c, x, y, w, h) { A.fillStyle = c; A.fillRect(x, y, w, h); }
function dot(A, c, x, y, r, ry) { A.fillStyle = c; A.beginPath(); A.ellipse(x, y, r, ry || r, 0, 0, 7); A.fill(); }
function poly(A, c, p) { A.fillStyle = c; A.beginPath(); A.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) A.lineTo(p[i], p[i + 1]); A.closePath(); A.fill(); }
function line(A, c, w, p) { A.strokeStyle = c; A.lineWidth = w; A.lineCap = A.lineJoin = 'round'; A.beginPath(); A.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) A.lineTo(p[i], p[i + 1]); A.stroke(); }
sprite('hull', function (A, c) { box(A, shade(c, .45), 8, 10, 48, 11); box(A, shade(c, .45), 8, 43, 48, 11); box(A, c, 11, 19, 42, 26); box(A, shade(c, .85), 46, 22, 7, 20); box(A, '#fff', 11, 19, 6, 26); }, { per: 12 });
sprite('turret', function (A, c) { box(A, shade(c, .6), 30, 26, 32, 12); box(A, shade(c, .95), 30, 28, 31, 8); dot(A, shade(c, .5), 32, 32, 13); dot(A, c, 32, 32, 11); dot(A, '#fff', 32, 32, 4); }, { per: 12 });
sprite('snowball', function (A) { dot(A, '#33506e', 32, 32, 30); dot(A, '#fff', 32, 32, 23); });
sprite('ring', function (A) { A.strokeStyle = '#fff'; A.lineWidth = 4; A.beginPath(); A.arc(32, 32, 28, 0, 7); A.stroke(); });
