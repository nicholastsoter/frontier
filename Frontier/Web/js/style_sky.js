'use strict';
/* style_sky.js: the late game in the crisp, layered look. The Sky Islands, the Guardians' Vault and the Hollow.
   These lands are painted from outlines, not tile by tile: the edge of the walkable ground is traced once, rounded,
   and then given thickness (island undersides, tall walls, sunken water). Light comes from the upper left. */

const SkY = { g: null, stones: -1, glow: {}, lamps: null };
const skIn = (x, y, r) => x >= r[0] && y >= r[1] && x < r[2] && y < r[3];
// painted areas in tiles. They reach a little past the playable ground, so the camera never finds an edge.
const SK_AREAS = { sky: [[0, 520, 176, 680]], vault: [[84, 160, 136, 208]], hollow: [[72, 208, 176, 267], [138, 202, 176, 208]] };
const skG = (x, y) => (inMap(x, y) ? W.ground[ti(x, y)] : G.VOID);
const skInSky = (x, y) => y >= 520 && y < 680 && x >= 0 && x < 176;
const skInVault = (x, y) => x >= 84 && x < 136 && y >= 164 && y < 206;
const skInHollow = (x, y) => y >= 208 && y < 260 && x >= 84 && x < 168;
const skRGB = (a, b, k) => 'rgb(' + Math.round(lerp(a[0], b[0], k)) + ',' + Math.round(lerp(a[1], b[1], k)) + ',' + Math.round(lerp(a[2], b[2], k)) + ')';

const skSofts = new Map();
/** lvSoft from a stored picture: these lands use hundreds of soft patches per chunk, so the gradient is made once per colour. */
function skSoft(c, x, y, rx, ry, col, rot = 0) {
  const k = col.lastIndexOf(','), key = col.slice(0, k); let g = skSofts.get(key);
  if (!g) { g = document.createElement('canvas'); g.width = g.height = 48; const q = g.getContext('2d'), d = q.createRadialGradient(24, 24, 0, 24, 24, 24); d.addColorStop(0, key + ',1)'); d.addColorStop(0.45, key + ',1)'); d.addColorStop(1, key + ',0)'); q.fillStyle = d; q.fillRect(0, 0, 48, 48); skSofts.set(key, g); }
  const a = c.globalAlpha, X = rx * 1.25, Y = ry * 1.25; c.globalAlpha = a * parseFloat(col.slice(k + 1)); if (c.globalAlpha <= 0.004) { c.globalAlpha = a; return; }
  if (rot && rx / ry > 1.15) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(g, -X, -Y, X * 2, Y * 2); c.restore(); } else c.drawImage(g, x - X, y - Y, X * 2, Y * 2);
  c.globalAlpha = a;
}
// ---------- Outlines ----------
/** Trace the edge of a set of tiles into rounded shapes, one per connected piece (with its holes). */
function skShapes(mask, r, jit, rounds, cut = 0.25) {
  const [X0, Y0, X1, Y1] = r, w = X1 - X0, h = Y1 - Y0, id = new Int32Array(w * h), at = (x, y) => (x < X0 || y < Y0 || x >= X1 || y >= Y1 ? 0 : id[(y - Y0) * w + x - X0]);
  let n = 0;
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (mask(x, y)) id[(y - Y0) * w + x - X0] = -1;
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    if (at(x, y) !== -1) continue;
    n++; const q = [x, y]; id[(y - Y0) * w + x - X0] = n;
    while (q.length) { const b = q.pop(), a = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(a + dx, b + dy) === -1) { id[(b + dy - Y0) * w + a + dx - X0] = n; q.push(a + dx, b + dy); } }
  }
  const out = []; for (let i = 0; i < n; i++) out.push({ loops: [], path: new Path2D(), x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, n: 0 });
  const from = new Map(), K = (x, y) => x * 1000 + y;
  const edge = (x, y, dx, dy, c) => { const k = K(x, y); let a = from.get(k); if (!a) from.set(k, a = []); a.push([x, y, dx, dy, c, 0]); };
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const c = at(x, y); if (!c) continue; out[c - 1].n++;
    if (!at(x, y - 1)) edge(x, y, 1, 0, c); if (!at(x + 1, y)) edge(x + 1, y, 0, 1, c); if (!at(x, y + 1)) edge(x + 1, y + 1, -1, 0, c); if (!at(x - 1, y)) edge(x, y + 1, 0, -1, c);
  }
  for (const list of from.values()) for (const e0 of list) {
    if (e0[5]) continue;
    let pts = [], e = e0;
    while (e && !e[5]) { e[5] = 1; pts.push([e[0], e[1]]); const nx = e[0] + e[2], ny = e[1] + e[3], a = (from.get(K(nx, ny)) || []).filter((q) => !q[5] && q[4] === e[4]); const cr = (q) => e[2] * q[3] - e[3] * q[2]; a.sort((p, q) => cr(q) - cr(p)); e = a[0]; }
    pts = pts.map(([x, y]) => [x * TILE + (hash2(x, y, 401) - 0.5) * jit, y * TILE + (hash2(x, y, 402) - 0.5) * jit]);
    for (let k = 0; k < rounds; k++) { const q = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; q.push([lerp(a[0], b[0], cut), lerp(a[1], b[1], cut)], [lerp(a[0], b[0], 1 - cut), lerp(a[1], b[1], 1 - cut)]); } pts = q; }
    const s = out[e0[4] - 1]; s.loops.push(pts);
    pts.forEach((p, i) => { if (i) s.path.lineTo(p[0], p[1]); else s.path.moveTo(p[0], p[1]); s.x0 = Math.min(s.x0, p[0]); s.x1 = Math.max(s.x1, p[0]); s.y0 = Math.min(s.y0, p[1]); s.y1 = Math.max(s.y1, p[1]); }); s.path.closePath();
  }
  for (const s of out) { s.cx = (s.x0 + s.x1) / 2; s.cy = (s.y0 + s.y1) / 2; }
  return out;
}
function skGeo() {
  if (SkY.g) return SkY.g;
  const g = SkY.g = {}, S1 = [2, 522, 174, 678], H1 = [84, 208, 168, 260], V1 = [84, 164, 136, 206];
  const hard = (q) => q === G.VOID || q === G.ROCK;
  const land = (x, y) => { const q = skG(x, y); return !hard(q) && q !== G.CLOUD && !W.skCw[ti(x, y)]; };
  g.isles = skShapes(land, S1, 7, 2); g.cause = skShapes((x, y) => inMap(x, y) && !!W.skCw[ti(x, y)], S1, 3, 1);
  g.marble = skShapes((x, y) => skG(x, y) === G.STONE && !W.skCw[ti(x, y)], S1, 0, 3); for (const m of g.marble) m.plaza = dist(m.cx, m.cy, SKY_AT.stone[0] * TILE, SKY_AT.stone[1] * TILE) < 90; for (const m of g.isles) m.th = skT(Math.floor(m.cx / TILE), Math.floor(m.cy / TILE));
  g.clouds = []; for (let y = S1[1]; y < S1[3]; y++) for (let x = S1[0]; x < S1[2]; x++) if (skG(x, y) === G.CLOUD) g.clouds.push([x, y]);
  g.top = [null]; g.foot = [null]; for (let L = 1; L <= 3; L++) { g.top.push(skShapes((x, y) => skRel(x, y) >= L && !faceAt(x, y), S1, 0, 2, 0.16)); g.foot.push(skShapes((x, y) => (skRel(x, y) >= L && !faceAt(x, y)) || (faceAt(x, y) && skRel(x, y) >= L - 1), S1, 0, 1, 0.12)); }
  g.flights = []; g.walls = []; // runs of steps and of retaining wall, each [x0, x1, y, level it leads up to]
  for (let y = S1[1]; y < S1[3]; y++) for (let x = S1[0]; x < S1[2]; x++) { if (!faceAt(x, y)) continue; const st = stepAt(x, y) > 0, L = skRel(x, y) + 1; let e = x; while (faceAt(e + 1, y) && stepAt(e + 1, y) > 0 === st && skRel(e + 1, y) + 1 === L) e++; (st ? g.flights : g.walls).push([x, e, y, L]); x = e; }
  // the Hollow: one stitched continent, with a stolen piece at every crossing
  const hl = (x, y) => !hard(skG(x, y));
  g.hland = skShapes(hl, H1, 8, 2);
  g.nodes = [[92.5, 252.5, 4], [104.5, 244.5, 6], [118.5, 236.5, 6], [132.5, 246.5, 7], [144.5, 234.5, 6], [132.5, 222.5, 6], [154.5, 220.5, 7.8], [139.5, 228.6, 1.4], [149.5, 228.6, 1.4]].map(([a, b, r]) => skShapes((x, y) => hl(x, y) && dist(x + 0.5, y + 0.5, a, b) <= r, [Math.floor(a - r - 1), Math.floor(b - r - 1), Math.ceil(a + r + 2), Math.ceil(b + r + 2)], 8, 2).sort((p, q) => q.n - p.n)[0]).filter(Boolean);
  g.pieces = [[G.FOREST], [G.SAND], [G.SNOW], [G.GRASS], [G.DEEP], [G.STONE]].map(([q]) => [q, skShapes((x, y) => skG(x, y) === q || (q === G.SAND && skG(x, y) === G.DEEP), H1, 5, 2)]);
  // the Vault
  const vf = (x, y) => { const q = skG(x, y); return q === G.CAVE || q === G.DEEP || q === G.CHASM || q === G.SHALLOW; };
  g.vfloor = skShapes(vf, V1, 0, 2, 0.14);
  g.vwater = skShapes((x, y) => skG(x, y) === G.DEEP, V1, 0, 2, 0.16); g.vpit = skShapes((x, y) => skG(x, y) === G.CHASM, V1, 0, 1, 0.1);
  return g;
}
const skNear = (s, r, m = 0) => s.x1 + m > r.x0 && s.x0 - m < r.x1 && s.y1 + m > r.y0 && s.y0 - m < r.y1;
const skAll = (list, r, m = 0) => { const p = new Path2D(); let any = false; for (const s of list) if (skNear(s, r, m)) { p.addPath(s.path); any = true; } return any ? p : null; };
const skBut = (path, r, dx, dy) => { const p = new Path2D(); p.rect(r.x0 - 90, r.y0 - 90, r.x1 - r.x0 + 180, r.y1 - r.y0 + 180); p.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dy])); return p; }; // everything except the path, moved
/** Fill a shape as a slab: base colour, a lit edge to the upper left, a shaded one to the lower right. */
function skSlab(c, r, path, base, hi, lo, w = 3) {
  c.fillStyle = base; c.fill(path);
  c.save(); c.clip(path);
  c.fillStyle = lo; c.fill(skBut(path, r, -w, -w * 1.1), 'evenodd');
  c.fillStyle = hi; c.fill(skBut(path, r, w * 0.9, w), 'evenodd');
  c.restore();
}
/** Multiply shadow that a shape throws on what is inside `on`: down and to the right. */
function skCast(c, path, on, len, col, a) {
  c.save(); if (on) c.clip(on); c.globalCompositeOperation = 'multiply'; c.fillStyle = col; c.globalAlpha = a;
  const p = new Path2D(); for (let k = 1; k <= 4; k++) p.addPath(path, new DOMMatrix([1, 0, 0, 1, len * k / 4, len * 0.72 * k / 4])); c.fill(p); c.restore();
}

// ---------- Floating rock ----------
/** The rock under an island: the same outline drawn smaller and lower, again and again, then cut into lit and shaded facets. */
function skUnder(c, s, r, pal, deep) {
  const R = s.y1 - s.cy, D = deep || Math.min(104, 26 + Math.sqrt(s.n) * 9), T = 0.72;
  if (!skNear(s, { x0: r.x0, x1: r.x1, y0: r.y0 - D - 60, y1: r.y1 })) return;
  const f = (p, k) => { const q = 1 - T * Math.pow(k, 1.25); return [s.cx + (p[0] - s.cx) * q, s.cy + (p[1] - s.cy) * q + R * (1 - q) + D * k]; };
  const N = Math.round(D / 3);
  for (let i = N; i >= 0; i--) {
    const k = i / N, q = 1 - T * Math.pow(k, 1.25), top = k < 0.1;
    const g = c.createLinearGradient(s.x0, 0, s.x1, 0), a = top ? pal.soil : pal.rock, b = top ? pal.soilD : pal.rockD;
    g.addColorStop(0, skRGB(a, pal.haze, k * 0.4)); g.addColorStop(0.45, skRGB(a, b, 0.5 + k * 0.2)); g.addColorStop(1, skRGB(b, pal.haze, k * 0.25));
    c.save(); c.translate(s.cx + (hash2(i, s.n, 411) - 0.5) * 2.4 * k, s.cy + R * (1 - q) + D * k); c.scale(q, q); c.translate(-s.cx, -s.cy); c.fillStyle = g; c.fill(s.path); c.restore();
  }
  if (s.n > 14) for (const k of [0.17, 0.33, 0.55]) { // ledges: a lit lip with shade under it, following the rock round
    const q = new Path2D(); for (const pts of s.loops) { let on = false; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (b[0] - a[0] > -0.5 || hash2(Math.floor(i / 5), s.n, 416 + k * 100) < 0.3) { on = false; continue; } const u = f(a, k + (hash2(i, s.n, 417) - 0.5) * 0.03); if (on) q.lineTo(u[0], u[1]); else q.moveTo(u[0], u[1]); on = true; } }
    c.lineCap = c.lineJoin = 'round'; c.save(); c.translate(0, 2.2); c.lineWidth = 2.4; c.strokeStyle = 'rgba(' + pal.ink + ',.4)'; c.stroke(q); c.restore(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(' + pal.lit + ',.42)'; c.stroke(q);
  }
  for (const pts of s.loops) {
    const L = pts.length; let i = 0;
    while (i < L) {
      let j = i, len = 0; const want = 13 + hash2(i, L, 412) * 17;
      while (j < L && len < want) { len += dist(pts[j][0], pts[j][1], pts[(j + 1) % L][0], pts[(j + 1) % L][1]); j++; }
      const a = pts[i], b = pts[j % L], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = dy / m, ny = -dx / m; // outward
      if (ny > 0.05) {
        const lit = -nx * 0.75 + (hash2(i, L, 413) - 0.55) * 0.7, k1 = 0.45 + hash2(i, L, 414) * 0.5, k0 = 0.1, km = (k0 + k1) / 2;
        const a0 = f(a, k0), b0 = f(b, k0), a1 = f(a, km), b1 = f(b, km), a2 = f([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k1);
        c.fillStyle = lit > 0 ? 'rgba(' + pal.lit + ',' + Math.min(0.5, lit * 0.55) + ')' : 'rgba(' + pal.ink + ',' + Math.min(0.5, -lit * 0.6) + ')';
        c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(b0[0], b0[1]); c.lineTo(b1[0], b1[1]); c.lineTo(a2[0], a2[1]); c.lineTo(a1[0], a1[1]); c.closePath(); c.fill();
        line(c, a0[0], a0[1], a1[0], a1[1], 'rgba(' + pal.ink + ',.35)', 1.1);
        if (pal.vein && hash2(i, L, 415) < 0.34) { const v = f(a, k1 * 0.95), mx = (a1[0] + b1[0]) / 2; line(c, a0[0], a0[1], mx, a1[1], pal.vein, 1.5); line(c, mx, a1[1], v[0], v[1], pal.vein, 1); }
      }
      i = j;
    }
  }
}
/** A short straight drop along every south-facing edge, with a ragged lower rim. Used for narrow paths. */
function skDrop(c, s, r, pal, D) {
  if (!skNear(s, r, 60)) return;
  const spikes = (add) => { c.beginPath(); for (const pts of s.loops) for (let i = 0; i < pts.length; i += 2) { const a = pts[i], b = pts[(i + 2) % pts.length]; if (b[0] - a[0] > -3) continue; const h = hash2(Math.round(a[0]), Math.round(a[1]), 421); c.moveTo(a[0], a[1] + D - 3); c.lineTo(b[0], b[1] + D - 3); c.lineTo((a[0] + b[0]) / 2 + (h - 0.5) * 6, (a[1] + b[1]) / 2 + D + 4 + h * 17 + add); c.closePath(); } c.fill(); };
  c.fillStyle = skRGB(pal.rockD, pal.haze, 0.25); spikes(0);
  for (let d = D; d >= 0; d -= 2) { c.save(); c.translate(0, d); c.fillStyle = d < 6 ? skRGB(pal.soil, pal.soilD, 0.5) : skRGB(pal.rock, pal.rockD, clamp(0.2 + d / D * 0.8, 0, 1)); c.fill(s.path); c.restore(); }
  for (const pts of s.loops) for (let i = 0; i < pts.length; i += 3) { const a = pts[i], b = pts[(i + 3) % pts.length], dx = b[0] - a[0]; if (dx > -3) continue; const h = hash2(Math.round(a[0]), Math.round(a[1]), 422), nx = (b[1] - a[1]) / (Math.hypot(dx, b[1] - a[1]) || 1), lit = -nx * 0.6 + (h - 0.5) * 0.7; c.fillStyle = lit > 0 ? 'rgba(' + pal.lit + ',' + lit * 0.5 + ')' : 'rgba(' + pal.ink + ',' + -lit * 0.6 + ')'; c.beginPath(); c.moveTo(a[0], a[1] + 4); c.lineTo(b[0], b[1] + 4); c.lineTo(b[0] + 2, b[1] + D); c.lineTo(a[0] - 1, a[1] + D); c.closePath(); c.fill(); if (pal.vein && h > 0.72) line(c, a[0], a[1] + 3, a[0] - 3 + h * 6, a[1] + D - 2, pal.vein, 1.2); }
}
const SKPAL = { soil: [139, 104, 82], soilD: [84, 62, 66], rock: [168, 156, 196], rockD: [84, 72, 122], haze: [122, 132, 196], lit: '244,236,255', ink: '38,28,84' };
const HOLPAL = { soil: [98, 80, 128], soilD: [46, 34, 70], rock: [92, 74, 126], rockD: [28, 20, 48], haze: [24, 16, 44], lit: '206,178,255', ink: '8,4,22', vein: 'rgba(196,120,255,.6)' };

// ---------- Small pieces: grass by the blade, rocks, worn paths, blossom trees ----------
const SKTUFT = { // [base, body, tip] from deep shade to full sun
  sky: [['#14535c', '#1f7a70', '#3c9c80'], ['#1b6a62', '#33936f', '#62bb80'], ['#2a8462', '#57b06c', '#98d878'], ['#3b9a5a', '#84cb62', '#d0f07c'], ['#55a850', '#b4e25c', '#fbffa6']],
  wood: [['#0c2c38', '#154a4c', '#2a6a5c'], ['#123c42', '#1f6052', '#3f8a66'], ['#1a4f48', '#33795a', '#64a968'], ['#246350', '#4d9358', '#93c86c'], ['#33754c', '#76ad56', '#c8e47c']],
  dead: [['#1c1236', '#34265a', '#5a478a'], ['#281a48', '#483670', '#7a66ac'], ['#342458', '#5e4a8c', '#a08cd0'], ['#40306a', '#7a64ac', '#cbb8f0'], ['#4e3c7c', '#9682c8', '#f0e4ff']],
};
Object.assign(SKTUFT, {
  garden: [['#1b3f72', '#2a6a92', '#4a9cb0'], ['#22588a', '#3a8fae', '#74c8cc'], ['#2f78a0', '#62b8c4', '#b0ecdc'], ['#4490b0', '#8ed8d4', '#e2fff0'], ['#5fa6c8', '#b6ecec', '#fbefff']],
  city: [['#24504e', '#3b7460', '#64987a'], ['#2f655a', '#558e70', '#8cb88c'], ['#3f7a62', '#78aa7c', '#bcd89c'], ['#568e68', '#9cc484', '#e0eeb0'], ['#6fa26c', '#c0dc94', '#fbf8d0']],
  gold: [['#4a2c4e', '#84484c', '#b8704c'], ['#6a3a4a', '#a8604a', '#dc9450'], ['#8a4c40', '#cc8444', '#f4bc58'], ['#a86438', '#e2a448', '#ffdf78'], ['#c07c34', '#f2c454', '#fff6b4']],
  storm: [['#161c3e', '#26345c', '#40527c'], ['#1c2a4c', '#33486c', '#58708e'], ['#26385a', '#476280', '#7a96a4'], ['#344a68', '#5f7f92', '#a0bcb8'], ['#44607a', '#7c9ca4', '#ccdcc8']],
  high: [['#1e5668', '#2f7e84', '#54a694'], ['#246c74', '#469c8c', '#80c8a0'], ['#328680', '#6cb898', '#b0e4b0'], ['#4a9c88', '#98d2a4', '#dcf6c4'], ['#66b090', '#c0e8b4', '#ffffff']],
});
// Each group of islands has its own ground: [grass, base colours by height, sunlit wash, shaded wash, rim tufts, the rock below, flowers]
const SKLOOK = [
  { k: 'sky', b: ['#3f9f74', '#54b277', '#6cc07a', '#7ccc7e'], hi: '168,220,96', lo: '18,84,100', lip: ['#4f9f86', '#83cf9c'] },
  { k: 'garden', b: ['#4a9cb4', '#62b0c0', '#7ac0ca', '#90ccd4'], hi: '190,240,240', lo: '40,50,140', lip: ['#4a86b4', '#92d8dc'], rock: [[190, 164, 216], [96, 72, 150]], path: ['#7f86b8', '#c4c2e4'], g: O.FERN, f: ['#ffd3f6', '#ffffff', '#c8b4ff', '#ffb4dc'] },
  { k: 'city', b: ['#6aa07a', '#78ac82', '#88b88c', '#96c294'], hi: '220,226,150', lo: '40,70,100', lip: ['#6c9c86', '#b4d4a8'], f: ['#ffffff', '#fff2a0', '#ffffff', '#e4c8ff'] },
  { k: 'gold', b: ['#b8804a', '#c89050', '#d8a058', '#e0ac60'], hi: '255,216,110', lo: '96,36,84', lip: ['#a8604a', '#eeb45c'], rock: [[186, 142, 132], [98, 62, 92]], path: ['#8f5a48', '#c98f62'], g: O.REED, f: ['#fff2c0', '#ff9a5c', '#ffffff', '#ffd23e'] },
  { k: 'storm', b: ['#41607c', '#4c6c86', '#587892', '#62829a'], hi: '150,180,190', lo: '14,16,64', lip: ['#38506e', '#7894a2'], rock: [[116, 118, 158], [48, 46, 88]], path: ['#4c4a68', '#76728e'], g: O.DRYBUSH, f: ['#c4d4ff', '#fff6a0', '#a8b4f0', '#ffffff'] },
  { k: 'high', b: ['#5aae92', '#6abc9a', '#7cc8a4', '#8ad0ac'], hi: '214,246,190', lo: '30,80,120', lip: ['#58a490', '#aee4b8'], f: ['#ffffff', '#ffffff', '#d4ecff', '#fff2c8'] },
];
/** A sheet of grass clumps: five light levels down, fourteen shapes across. Each blade is dark at the root and bright at the tip. */
function skTufts(kind) {
  const K = SkY.tufts || (SkY.tufts = {}); if (K[kind]) return K[kind];
  const cw = 26, ch = 24, [cv, c] = skCv(cw * 14 * 2, ch * 5 * 2); c.scale(2, 2); c.lineCap = 'round'; const rnd = mulberry(kind.length * 31 + 7);
  for (let l = 0; l < 5; l++) for (let v = 0; v < 14; v++) {
    const [a, b, d] = SKTUFT[kind][l], ox = v * cw + cw / 2, oy = l * ch + ch - 3, n = 6 + (v % 4), bl = [];
    ell(c, ox + 1, oy, 7, 2.2, a);
    for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * 2; bl.push([u * 5.5 + (rnd() - 0.5) * 2, u * 6 + (rnd() - 0.35) * 5, 7.5 + rnd() * 7 - Math.abs(u) * 2.5, (rnd() - 0.5) * 2.4]); }
    bl.sort((p, q) => q[2] - p[2]);
    for (const [x, lean, h, dy] of bl) { const X = ox + x, Y = oy + dy, tx = X + lean, ty = Y - h, w = 1.25, g = c.createLinearGradient(0, Y, 0, ty); g.addColorStop(0, a); g.addColorStop(0.45, b); g.addColorStop(1, d); c.fillStyle = g; c.beginPath(); c.moveTo(X - w, Y); c.quadraticCurveTo(X - w * 0.7 + lean * 0.15, Y - h * 0.6, tx, ty); c.quadraticCurveTo(X + w * 1.3 + lean * 0.4, Y - h * 0.5, X + w, Y); c.closePath(); c.fill(); }
  }
  return K[kind] = { cv, cw, ch };
}
const skTuft = (c, T, x, y, l, v, k) => { const w = T.cw * k, h = T.ch * k; c.drawImage(T.cv, v * T.cw * 2, l * T.ch * 2, T.cw * 2, T.ch * 2, x - w / 2, y - h + 3 * k, w, h); };
/** Where the sun falls: broad pools of light, cool hollows between them, and shade under trees and below ledges. 0..1 */
function skLum(x, y) {
  let v = vnoise(x / 118, y / 104, 601) * 0.74 + vnoise(x / 47, y / 43, 602) * 0.26; v = clamp((v - 0.3) * 2.3, 0, 1);
  for (const q of SkY.trees || []) { const dx = (x - q[0] - 20) / 44, dy = (y - q[1] - 9) / 24, d = dx * dx + dy * dy; if (d < 1) v *= 0.12 + d * 0.88; }
  return v;
}
const SK_PATHS = SKY_PATHS;
function skPathPts() { // the paths as a string of points, slightly wandering
  if (SkY.pp) return SkY.pp; const o = []; for (const l of SK_PATHS) for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], n = Math.ceil(dist(a[0], a[1], b[0], b[1]) * TILE / 5); for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n) * TILE, y = lerp(a[1], b[1], k / n) * TILE; o.push([x + (vnoise(x / 26, y / 26, 611) - 0.5) * 15, y + (vnoise(x / 26, y / 26, 612) - 0.5) * 15, 8 + vnoise(x / 17, y / 17, 613) * 6]); } } SkY.pg = new Set(o.map((p) => Math.round(p[0] / 9) + ',' + Math.round(p[1] / 9))); return SkY.pp = o;
}
function skRock(c, x, y, s, a, b, d) { // a faceted stone with a clear top, sunk into the ground
  if (s < 4) { ell(c, x + s * 0.7, y + s * 0.35, s * 1.25, s * 0.5, 'rgba(24,26,84,.32)'); poly(c, [x - s, y + s * 0.3, x - s * 0.8, y - s * 0.5, x + s * 0.1, y - s, x + s, y - s * 0.3, x + s * 0.8, y + s * 0.4], b); poly(c, [x - s * 0.8, y - s * 0.5, x + s * 0.1, y - s, x + s * 0.5, y - s * 0.6, x - s * 0.1, y - s * 0.2], a); poly(c, [x + s * 0.5, y - s * 0.6, x + s, y - s * 0.3, x + s * 0.8, y + s * 0.4, x + s * 0.1, y + s * 0.35], d); return; } // chips and pebbles
  c.save(); c.globalCompositeOperation = 'multiply'; ell(c, x + s * 0.8, y + s * 0.25, s * 1.5, s * 0.55, 'rgba(60,64,150,.6)', 0.25); c.restore();
  poly(c, [x - s, y + s * 0.2, x - s * 0.85, y - s * 0.5, x - s * 0.2, y - s, x + s * 0.55, y - s * 0.75, x + s, y - s * 0.1, x + s * 0.8, y + s * 0.4, x - s * 0.4, y + s * 0.45], b);
  poly(c, [x - s * 0.85, y - s * 0.5, x - s * 0.2, y - s, x + s * 0.55, y - s * 0.75, x + s * 0.1, y - s * 0.35], a); poly(c, [x - s, y + s * 0.2, x - s * 0.85, y - s * 0.5, x + s * 0.1, y - s * 0.35, x - s * 0.1, y + s * 0.42, x - s * 0.4, y + s * 0.45], skMix(a, b)); poly(c, [x + s * 0.55, y - s * 0.75, x + s, y - s * 0.1, x + s * 0.8, y + s * 0.4, x + s * 0.3, y + s * 0.42, x + s * 0.1, y - s * 0.35], d);
  line(c, x - s * 0.85, y - s * 0.5, x + s * 0.1, y - s * 0.35, 'rgba(255,255,255,.6)', 0.9);
}
const skMix = (a, b) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)); return skRGB(p(a), p(b), 0.5); };
/** Dense growth over an area: clumps back to front, picked by how much sun each spot gets. */
function skGrow(c, r, kind, ok, step = 9, flowers) {
  const T = skTufts(kind), F = flowers || ['#ffffff', '#ffd3ec', '#fff2a0', '#bfe2ff'];
  for (let q = Math.floor((r.y0 - 6) / step); q <= (r.y1 + 26) / step; q++) for (let k = Math.floor((r.x0 - 16) / step); k <= (r.x1 + 16) / step; k++) {
    const h = hash2(k, q, 621), h2 = hash2(k, q, 622), x = (k + h * 1.1 + (q % 2) * 0.5) * step, y = (q + h2 * 0.9) * step, near = ok(x, y); if (!near || h * 1.0 > near) continue;
    const L = skLum(x, y), l = clamp(Math.floor(L * 4.4 + (hash2(k, q, 623) - 0.5) * 1.7 + 0.3), 0, 4), big = vnoise(x / 60, y / 60, 624);
    skTuft(c, T, x, y, l, Math.floor(hash2(k, q, 625) * 14), 0.58 + big * 0.42 + h2 * 0.16);
    if (h2 > 0.952 || (h2 > 0.85 && vnoise(x / 34, y / 34, 626) > 0.66)) { const col = F[Math.floor(vnoise(x / 70, y / 70, 627) * 3.99 + h) % 4], Y = y - 6 - h * 4; line(c, x, y, x + 0.6, Y, l > 1 ? '#3f8f5a' : '#1f6a5e', 0.9); for (let m = 0; m < 5; m++) circ(c, x + Math.cos(m * 1.257) * 1.9, Y + Math.sin(m * 1.257) * 1.6, 1.25, col); if (l < 2) { circ(c, x + 0.6, Y + 0.7, 2.6, 'rgba(30,60,130,.3)'); } circ(c, x, Y, 1, '#f2a03c'); }
  }
}
/** Blossom tree: a trunk under heaped crowns, each crown built from many small leaves lit from the upper left. */
function skTreeSprite(v) {
  const K = SkY.trs || (SkY.trs = []); if (K[v]) return K[v];
  const [cv, c] = skCv(232, 250), rnd = mulberry(300 + v * 17); c.scale(2, 2); const X = 58, Y = 116;
  const P0 = [[[86, 34, 92], [168, 70, 140], [240, 142, 190], [255, 208, 226], [255, 246, 244]], [[22, 76, 92], [38, 122, 108], [88, 174, 110], [178, 222, 104], [248, 255, 170]], [[62, 50, 120], [104, 92, 176], [164, 158, 226], [218, 220, 252], [255, 255, 255]], [[84, 34, 62], [160, 72, 52], [226, 128, 44], [255, 196, 78], [255, 246, 184]], [[20, 26, 62], [40, 58, 96], [70, 96, 130], [116, 146, 164], [190, 212, 206]], [[74, 92, 140], [130, 158, 196], [196, 220, 236], [236, 246, 250], [255, 255, 255]]][v % 6], col = (k) => { k = clamp(k, 0, 0.999) * 4; const i = Math.floor(k); return skRGB(P0[i], P0[i + 1], k - i); };
  for (const [a, b, w] of [[-9, 2, 4], [9, 3, 4], [-3, 4, 4], [15, 0, 3]]) line(c, X, Y - 8, X + a, Y + b, '#4a3350', w);
  const g = c.createLinearGradient(X - 7, 0, X + 7, 0); g.addColorStop(0, '#d8a888'); g.addColorStop(0.4, '#93645e'); g.addColorStop(1, '#40284a'); c.fillStyle = g; c.beginPath(); c.moveTo(X - 7, Y); c.quadraticCurveTo(X - 3, Y - 18, X - 6, Y - 46); c.lineTo(X + 5, Y - 46); c.quadraticCurveTo(X + 3, Y - 18, X + 8, Y); c.quadraticCurveTo(X, Y + 4, X - 7, Y); c.fill(); for (let i = 0; i < 5; i++) line(c, X - 3 + i * 2, Y - 4 - i * 5, X - 3.6 + i * 1.8, Y - 13 - i * 6, 'rgba(50,28,60,.55)', 1);
  const M = [[-20, -46, 18], [21, -44, 17], [2, -42, 18], [-13, -64, 20], [15, -63, 19], [1, -82, 18]].map(([a, b, r]) => [X + a + (rnd() - 0.5) * 5, Y + b + (rnd() - 0.5) * 4, r + rnd() * 3]);
  for (const [a, b, r] of M) { circ(c, a + 1.6, b + 2, r + 1, skRGB(P0[0], [20, 14, 60], 0.35)); const n = 190; const dabs = []; for (let i = 0; i < n; i++) { const q = Math.sqrt(rnd()) * r, t = rnd() * TAU; dabs.push([Math.cos(t) * q, Math.sin(t) * q * 0.92]); } dabs.sort((p, q) => q[1] + q[0] * 0.4 - p[1] - p[0] * 0.4); const hi = clamp((Y - b - 40) / 60, 0, 1); for (const [u, w] of dabs) { const li = 0.4 - (u * 0.36 + w * 0.62) / r * 0.52 + hi * 0.16 + (rnd() - 0.5) * 0.2 - (Math.abs(a - X) > 12 && a > X ? 0.09 : 0); c.save(); c.translate(a + u, b + w); c.rotate(rnd() * TAU); c.fillStyle = col(li); c.beginPath(); c.ellipse(0, 0, 3 + rnd() * 1.1, 1.8 + rnd() * 0.7, 0, 0, TAU); c.fill(); c.restore(); } }
  return K[v] = cv;
}

// ---------- The Sky Islands ----------
function skPuff(c, x, y, k, a) { // a small far cloud: shaded foot, body, lit crown
  const P2 = [[-26, 2, 13], [-10, -5, 17], [10, -7, 19], [27, 1, 13], [0, 4, 16]];
  c.save(); c.translate(x, y); c.scale(k, k * 0.72); c.globalAlpha = a;
  c.fillStyle = '#8fa0da'; c.beginPath(); for (const [u, v, r] of P2) { c.moveTo(u + r, v + 6); c.arc(u, v + 6, r, 0, TAU); } c.fill();
  c.fillStyle = '#cfdcf6'; c.beginPath(); for (const [u, v, r] of P2) { c.moveTo(u + r, v); c.arc(u, v, r, 0, TAU); } c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); for (const [u, v, r] of P2) { c.moveTo(u - 2 + r * 0.74, v - 3.5); c.arc(u - 2, v - 3.5, r * 0.74, 0, TAU); } c.fill();
  c.restore();
}
// ---------- Cut cloud-stone: retaining walls, kerbs and broad flights of steps ----------
const SKST = { hi: '#fbf9ff', top: '#e6e4f4', mid: '#c2c0de', dark: '#918dba', deep: '#5d5890', ink: '44,38,96' };
const skIn2 = (r, x0, y0, x1, y1) => x1 > r.x0 && x0 < r.x1 && y1 > r.y0 && y0 < r.y1;
/** The stone face under a piece of high ground: three courses of fitted blocks, deep in shade at the foot. */
function skWall(c, r, [x0, x1, y]) {
  const X0 = x0 * TILE, X1 = (x1 + 1) * TILE, Y = y * TILE, K = SKST; if (!skIn2(r, X0, Y - 4, X1, Y + 40)) return;
  c.fillStyle = K.deep; c.fillRect(X0 - 1, Y - 6, X1 - X0 + 2, 39);
  for (let q = 0; q < 3; q++) for (let k = Math.floor(X0 / 23) - 1; k <= X1 / 23 + 1; k++) { // uneven blocks, each course on its own rhythm
    const a = Math.max(X0, k * 23 + (hash2(k, y * 3 + q, 701) - 0.5) * 9 + (q % 2) * 11), b = Math.min(X1, (k + 1) * 23 + (hash2(k + 1, y * 3 + q, 701) - 0.5) * 9 + (q % 2) * 11), yy = Y + 3 + q * 9.8, h = hash2(k, y * 3 + q, 702); if (b - a < 1.5) continue;
    c.fillStyle = skRGB([204, 201, 228], [150, 146, 192], clamp(h * 0.7 + q * 0.2, 0, 1)); c.beginPath(); c.roundRect(a + 0.6, yy, b - a - 1.2, 8.8, 1.6); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(a + 1.6, yy + 0.4, b - a - 3.2, 1.2); c.fillRect(a + 0.8, yy + 1, 1, 6.6); c.fillStyle = 'rgba(' + K.ink + ',.3)'; c.fillRect(a + 1.6, yy + 7, b - a - 3.2, 1.6); c.fillRect(b - 2, yy + 1.4, 1.2, 6.4);
    if (h > 0.86) { c.strokeStyle = 'rgba(' + K.ink + ',.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a + 6, yy + 1); c.lineTo(a + 9, yy + 5); c.lineTo(a + 7, yy + 8); c.stroke(); }
    else if (h < 0.15) { ell(c, a + 7, yy + 7.6, 5, 1.8, '#5fa884'); ell(c, a + 6, yy + 7, 3, 1, '#9fdc9a'); }
  }
  const g = c.createLinearGradient(0, Y + 6, 0, Y + 33); g.addColorStop(0, 'rgba(' + K.ink + ',0)'); g.addColorStop(1, 'rgba(' + K.ink + ',.55)'); c.fillStyle = g; c.fillRect(X0 - 1, Y + 6, X1 - X0 + 2, 27);
  c.fillStyle = 'rgba(' + K.ink + ',.5)'; c.fillRect(X0 - 1, Y + 1.6, X1 - X0 + 2, 3.4); // the shade under the coping
}
/** Coping stones all round the lip of high ground, so its edge can never be taken for a change in the grass. */
function skKerb(c, r, list) {
  for (const s of list) { if (!skNear(s, r, 20)) continue;
    c.save(); c.lineJoin = 'round'; c.save(); c.translate(1.2, 2.2); c.lineWidth = 7.4; c.strokeStyle = 'rgba(' + SKST.ink + ',.5)'; c.stroke(s.path); c.restore();
    c.lineWidth = 7; c.strokeStyle = SKST.dark; c.stroke(s.path); c.save(); c.translate(-0.6, -0.8); c.lineWidth = 5.4; c.strokeStyle = SKST.top; c.stroke(s.path); c.translate(-0.6, -1); c.lineWidth = 1.8; c.strokeStyle = SKST.hi; c.stroke(s.path); c.restore();
    for (const pts of s.loops) { let d = 0, next = 15; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / m, ny = -(b[0] - a[0]) / m; while (next < d + m) { const u = (next - d) / m, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), h = hash2(Math.round(x), Math.round(y), 703); line(c, x - nx * 3, y - ny * 3, x + nx * 3, y + ny * 3, 'rgba(' + SKST.ink + ',.55)', 1.1); if (h > 0.8) { ell(c, x + 3, y - 1, 4, 2, '#5fa884'); ell(c, x + 2.4, y - 1.6, 2.4, 1.1, '#a9e2a0'); } next += 13 + h * 9; } d += m; } }
    c.restore(); }
}
/** A broad flight of steps: a paved landing, worn treads with shaded risers, a wall each side with a post at top and foot. */
function skStairs(c, r, [x0, x1, y]) {
  const X0 = x0 * TILE, X1 = (x1 + 1) * TILE, Y = y * TILE, W0 = X1 - X0, K = SKST, ink = (a) => 'rgba(' + K.ink + ',' + a + ')'; if (!skIn2(r, X0 - 30, Y - 34, X1 + 40, Y + 70)) return;
  const n = 6, T = Y - 7, D = 8.1, B = T + n * D, wide = W0 > 40, bw = wide ? 8 : 5;
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(112,108,196,.6)'; c.beginPath(); c.moveTo(X1, Y + 2); c.lineTo(X1 + 13, Y + 13); c.lineTo(X1 + 13, B + 8); c.lineTo(X0 + 9, B + 12); c.lineTo(X0 + 2, B); c.lineTo(X1, B); c.fill(); c.restore(); // the flight's own shadow
  // flagstones above and below, where feet have worn the grass away
  const flags = (yy, rows, spread) => { for (let q = 0; q < rows; q++) for (let k = 0; k < Math.round(W0 / 15); k++) { const h = hash2(x0 * 9 + k, y * 5 + q + spread, 704), h2 = hash2(k, x0 + y * 3 + q + spread, 705), w = W0 / Math.round(W0 / 15); if (q === rows - 1 && h < 0.34) continue; const a = X0 + k * w + (q % 2) * 4 - 1, b = yy + (spread > 0 ? q : -q) * 8; c.fillStyle = ink(0.35); c.beginPath(); c.roundRect(a + 1.4, b + 1.5, w - 1.4, 7.2, 2.4); c.fill(); c.fillStyle = skRGB([214, 208, 222], [168, 162, 194], h2); c.beginPath(); c.roundRect(a + 0.6, b, w - 1.6, 7.2, 2.4); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(a + 2.4, b + 0.5, w - 6, 1.1); } };
  flags(T - 8, 2, 0); flags(B + 1, 2, 9);
  c.fillStyle = K.deep; c.fillRect(X0, T, W0, B - T + 1);
  for (let k = 0; k < n; k++) {
    const yy = T + k * D, f = k / n; c.fillStyle = skRGB([228, 224, 240], [186, 181, 214], f); c.fillRect(X0, yy, W0, 4.7); // the tread, lit from above
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(X0, yy, W0, 1);
    const g = c.createLinearGradient(0, yy + 4.7, 0, yy + D); g.addColorStop(0, '#7a74ac'); g.addColorStop(1, '#4c4684'); c.fillStyle = g; c.fillRect(X0, yy + 4.7, W0, D - 4.7); // the riser, in shade
    for (let m = 0, x = X0 + bw + hash2(x0, k + y, 706) * 14; x < X1 - bw; m++) { c.fillStyle = ink(0.3); c.fillRect(x, yy + 1, 1, D - 1); x += 15 + hash2(m, k + x0 * 3, 707) * 12; }
    if (wide) { const mid = X0 + W0 / 2 + Math.sin(k * 1.3 + x0) * 5, w = W0 * 0.2; const u = c.createLinearGradient(mid - w, 0, mid + w, 0); u.addColorStop(0, ink(0)); u.addColorStop(0.5, ink(0.13)); u.addColorStop(1, ink(0)); c.fillStyle = u; c.fillRect(mid - w, yy + 1, w * 2, 4.3); ell(c, mid, yy + 4.7, w * 0.7, 1.1, skRGB([222, 218, 236], [180, 175, 208], f)); } // a dip worn by many feet
    const h = hash2(x0 + k, y, 708); if (h < 0.4) { const x = X0 + bw + 4 + h * 2.4 * (W0 - bw * 2 - 12); poly(c, [x, yy + 5.4, x + 2, yy + 3.2, x + 5, yy + 5.4], '#7a74aa'); } // a chipped edge
    if (h > 0.55) { const x = h > 0.78 ? X0 + bw + 3 : X1 - bw - 5; ell(c, x, yy + 5, 4.4, 1.8, '#5fa884'); ell(c, x - 0.6, yy + 4.4, 2.6, 1, '#a9e2a0'); }
  }
  { const g = c.createLinearGradient(X0 + bw, 0, X0 + bw + 13, 0); g.addColorStop(0, ink(0.42)); g.addColorStop(1, ink(0)); c.fillStyle = g; c.fillRect(X0 + bw, T, 13, B - T); }
  for (const s of [0, 1]) { // the side walls, and a post at each end
    const x = s ? X1 - bw : X0; c.fillStyle = K.deep; c.fillRect(x - 0.8, T - 3, bw + 1.6, B - T + 6); c.fillStyle = s ? K.dark : K.mid; c.fillRect(x, T - 3, bw, B - T + 5);
    c.fillStyle = K.top; c.fillRect(x, T - 4, bw - 1.8, B - T + 3); c.fillStyle = K.hi; c.fillRect(x, T - 4, 1.6, B - T + 3); for (let q = 1; q < 5; q++) { c.fillStyle = ink(0.35); c.fillRect(x, T + q * 10 - 4, bw, 1); }
    if (wide) for (const yy of [T - 1, B + 3]) { const m = x + bw / 2; c.save(); c.globalCompositeOperation = 'multiply'; ell(c, m + 6, yy + 1, 9, 3.6, 'rgba(100,96,186,.6)', 0.3); c.restore(); rrect(c, m - 6, yy - 11, 12, 13, 1.6, K.deep); rrect(c, m - 5.4, yy - 11, 10.8, 12, 1.4, K.dark); rrect(c, m - 5.4, yy - 11, 6.4, 12, 1.4, K.mid); rrect(c, m - 6.8, yy - 14, 13.6, 4.6, 1.4, K.top); c.fillStyle = K.hi; c.fillRect(m - 6, yy - 14, 11, 1.4); circ(c, m + 0.6, yy - 16.4, 4.4, K.dark); circ(c, m, yy - 17, 4.1, K.top); circ(c, m - 1.2, yy - 18.4, 1.8, '#ffffff'); }
  }
  skSoft(c, X0 + 8, B + 7, 20, 6, 'rgba(255,255,255,.55)'); skSoft(c, X1 - 12, B + 9, 24, 6, 'rgba(255,255,255,.45)'); // a little cloud caught at the foot
  const tf = skTufts('sky'); for (const [x, yy, v] of [[X0 - 4, B + 5, 2], [X0 + 3, B + 8, 7], [X1 + 3, B + 6, 4], [X0 - 5, T - 1, 9], [X1 + 5, T, 11]]) skTuft(c, tf, x, yy, 3, v, 0.66);
}
/** Where the ground ends: a pale broken lip of stone and a dark crease behind it, the same all the way round every island. */
function skRim(c, r, list) {
  for (const s of list) { if (!skNear(s, r, 24)) continue; c.save(); c.clip(s.path); c.lineJoin = 'round'; c.lineWidth = 21; c.strokeStyle = 'rgba(20,74,96,.2)'; c.stroke(s.path); c.lineWidth = 11; c.strokeStyle = 'rgba(252,240,196,.34)'; c.stroke(s.path); c.restore();
    for (const pts of s.loops) { let d = 0, next = 9; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / m, ny = -(b[0] - a[0]) / m; while (next < d + m) { const u = (next - d) / m, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), h = hash2(Math.round(x), Math.round(y), 711), h2 = hash2(Math.round(y), Math.round(x), 712); next += 12 + h * 22; if (skG(Math.floor((x + nx * 15) / TILE), Math.floor((y + ny * 15) / TILE)) !== G.VOID || skG(Math.floor((x - nx * 9) / TILE), Math.floor((y - ny * 9) / TILE)) === G.SHALLOW) continue; skRock(c, x - nx * (3 + h2 * 3), y - ny * (3 + h2 * 3) + 1, 3.1 + h2 * 3.4, '#ffffff', '#cbc8e4', '#7f7aac'); } d += m; } } }
}
/** Old paving: long pale flagstones in courses, worn, cracked, with moss and grass in the joints. */
function skPave(c, r, L) {
  const CO = 21; c.fillStyle = skRGB([150, 148, 182], [172, 168, 196], L / 3); c.fillRect(r.x0 - 9, r.y0 - 9, r.x1 - r.x0 + 18, r.y1 - r.y0 + 18);
  for (let q = Math.floor(r.y0 / CO) - 1; q <= r.y1 / CO; q++) for (let k = Math.floor(r.x0 / 40) - 1; k <= r.x1 / 40 + 1; k++) {
    const off = (q & 1) * 20, xa = k * 40 + (hash2(k, q, 721) - 0.5) * 22 + off, xb = (k + 1) * 40 + (hash2(k + 1, q, 721) - 0.5) * 22 + off, y = q * CO, h = hash2(k, q, 722), v = skLum((xa + xb) / 2, y + 10);
    c.fillStyle = skRGB([176, 172, 204], [238, 232, 236], clamp(v * 0.75 + (h - 0.5) * 0.35 + 0.12 + L * 0.05, 0, 1)); c.beginPath(); c.roundRect(xa + 0.8, y + 0.8, xb - xa - 1.6, CO - 1.6, 2.6); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(xa + 3, y + 1, xb - xa - 6, 1.2); c.fillStyle = 'rgba(56,48,110,.2)'; c.fillRect(xa + 3, y + CO - 2.6, xb - xa - 6, 1.6);
    if (h < 0.13) { c.strokeStyle = 'rgba(60,52,112,.45)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(xa + 9, y + 2); c.lineTo(xa + 15, y + 9); c.lineTo(xa + 11, y + 14); c.lineTo(xa + 18, y + 19); c.stroke(); }
    else if (h > 0.9) { ell(c, xa + 12, y + CO - 4, 8, 3.4, 'rgba(96,160,124,.6)'); ell(c, xa + 10, y + CO - 5, 4.6, 1.8, 'rgba(170,220,150,.6)'); }
    if (hash2(k, q, 723) > 0.8) skTuft(c, skTufts('city'), xa + 1, y + CO - 1, 1 + Math.floor(v * 3), Math.floor(h * 13), 0.42 + h * 0.2);
  }
}
/** A causeway: paving on a spine of rock, with the stumps of its parapet along both sides. */
function skCauseway(c, r, g) {
  const p = skAll(g.cause, r, 40); if (!p) return; skSlab(c, r, p, '#a8a4c6', 'rgba(255,255,255,.95)', 'rgba(60,54,120,.6)', 3.4); c.save(); c.clip(p); skPave(c, r, 1); c.lineWidth = 16; c.strokeStyle = 'rgba(70,62,130,.16)'; c.stroke(p); c.restore();
  for (const s of g.cause) if (skNear(s, r, 30)) for (let y = Math.floor(s.y0 / 26); y <= s.y1 / 26; y++) for (const e of [0, 1]) { // blocks left standing along the edge: pale tops, dark faces
    const Y = y * 26 + 12, h = hash2(y, e + Math.round(s.x0), 726); if (h > 0.72 || Y < s.y0 + 10 || Y > s.y1 - 8) continue; const X = e ? s.x1 - 5 : s.x0 + 5, w = 7, t = 7 + h * 9; if (X < r.x0 - 20 || X > r.x1 + 20 || Y < r.y0 - 30 || Y > r.y1 + 30) continue;
    rrect(c, X - w + 3, Y - 4, w * 2, 10, 2, 'rgba(50,44,110,.35)'); rrect(c, X - w, Y - t - 4, w * 2, t + 6, 1.6, '#6f6a9e'); rrect(c, X - w + 0.8, Y - t - 4, w * 1.1, t + 5, 1.4, '#b3aed0'); rrect(c, X - w - 0.6, Y - t - 9, w * 2 + 1.2, 8, 2, '#e4e1f2'); c.fillStyle = '#ffffff'; c.fillRect(X - w + 1, Y - t - 9, w * 2 - 3, 1.4); if (h < 0.25) ell(c, X - 1, Y - t - 3, 5, 2.2, '#8fce9a'); }
}
function skPaintSky(c, r) {
  const g = skGeo(); c.clearRect(r.x0, r.y0, r.x1 - r.x0 + 0.5, r.y1 - r.y0 + 0.5); // open air is left clear: the backdrop behind it is drawn live
  // each island's own shade, far below on the clouds
  for (const s of g.isles) if (s.n < 400 && skNear(s, r, 330)) { const w = (s.x1 - s.x0) / 2; skSoft(c, s.cx + 92, s.y1 + 142, w * 0.9, w * 0.3, 'rgba(66,70,168,.26)'); }
  for (const s of g.cause) skDrop(c, s, r, SKPAL, 34);
  for (const s of [...g.isles].sort((a, b) => a.y1 - b.y1)) { const K = SKLOOK[s.th]; skUnder(c, s, r, K.rock ? Object.assign({}, SKPAL, { rock: K.rock[0], rockD: K.rock[1] }) : SKPAL, s.n > 300 ? 150 : 0); }
  // cloud bridges: solid, rounded, lit on top
  const cl = g.clouds.filter(([x, y]) => x * TILE > r.x0 - 90 && x * TILE < r.x1 + 60 && y * TILE > r.y0 - 100 && y * TILE < r.y1 + 60);
  const puffs = (dx, dy, rr, col, only) => { c.fillStyle = col; c.beginPath(); for (const [x, y] of cl) { const h = hash2(x, y, 435), h2 = hash2(x, y, 436); for (const [u, v, q] of [[10, 10, 15], [23, 12, 13.5], [12, 23, 13.5], [23, 23, 14.5]]) { const R = q * rr + h * 3; const X = x * TILE + u + (h - 0.5) * 7 + dx, Y = y * TILE + v + (h2 - 0.5) * 7 + dy; c.moveTo(X + R, Y); c.arc(X, Y, R, 0, TAU); } } c.fill(); };
  if (cl.length) {
    puffs(4, 21, 0.92, '#7f8fd0'); puffs(3, 15, 1, '#9db0e2'); puffs(2, 9, 1.04, '#c0d0f1'); puffs(1, 4, 1.04, '#dfe9fa'); puffs(0, 0, 1, '#f6faff');
    for (const [x, y] of cl) { const h = hash2(x, y, 437), h2 = hash2(x, y, 438); c.strokeStyle = 'rgba(150,174,226,.5)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.arc(x * TILE + 6 + h * 20, y * TILE + 8 + h2 * 16, 7 + h * 4, 0.25, 1.75); c.stroke(); if (h2 > 0.45) ell(c, x * TILE + 8 + h2 * 14, y * TILE + 6 + h * 16, 8, 4.5, 'rgba(255,255,255,.95)'); }
  }
  // the tops
  skCauseway(c, r, g);
  const land = skAll(g.isles, r, 60); if (!land) return;
  for (const s of g.isles) if (skNear(s, r, 40)) { // turf hangs over the rim in rounded tufts
    const lip = (dy, rr, col) => { c.fillStyle = col; c.beginPath(); for (const pts of s.loops) for (let i = 0; i < pts.length; i += 2) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (b[0] - a[0] > 0.5) continue; const mm = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (skG(Math.floor((a[0] - (b[1] - a[1]) / mm * 14) / TILE), Math.floor((a[1] + (b[0] - a[0]) / mm * 14) / TILE)) === G.STONE) continue; const h = hash2(Math.round(a[0]), Math.round(a[1]), 441); c.moveTo(a[0] + rr, a[1] + dy + h * 3); c.ellipse(a[0], a[1] + dy + h * 3, rr, rr * 0.86, 0, 0, TAU); } c.fill(); };
    const K = SKLOOK[s.th]; lip(5, 7.6, 'rgba(40,34,80,.45)'); lip(2.5, 7.2, K.lip[0]); lip(-0.5, 6.4, K.lip[1]);
  }
  for (const s of g.isles) if (s.n > 14 && skNear(s, r, 60)) for (const pts of s.loops) for (let i = 0; i < pts.length; i += 7) { const a = pts[i], b = pts[(i + 1) % pts.length], h = hash2(i, s.n, 444); if (b[0] - a[0] > -1 || h > 0.42) continue; const l = 14 + h * 70; for (const [o, col, w] of [[1.4, 'rgba(30,24,70,.4)', 2.4], [0, '#4f9f7c', 2], [-0.6, '#a5e0a0', 0.8]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0] + o, a[1] + 4); c.quadraticCurveTo(a[0] + o + 4, a[1] + l * 0.6, a[0] + o - 2 + h * 6, a[1] + l); c.stroke(); } for (let q = 1; q < l / 7; q++) ell(c, a[0] + (q % 2 ? 3 : -1.6), a[1] + 4 + q * 7, 2.6, 1.6, q % 2 ? '#7fcf95' : '#58ab84', q % 2 ? 0.5 : -0.5); }
  for (const s of g.isles) if (skNear(s, r, 60)) skSlab(c, r, s.path, SKLOOK[s.th].b[0], 'rgba(240,255,200,.9)', 'rgba(20,80,110,.55)', 3.2);
  c.save(); c.clip(land);
  const t0 = Math.floor(r.x0 / TILE) - 1, t1 = Math.floor(r.x1 / TILE) + 1, u0 = Math.floor(r.y0 / TILE) - 1, u1 = Math.floor(r.y1 / TILE) + 1;
  const grass = (x, y) => skG(x, y) === G.GRASS;
  const pp = skPathPts(), onP = (x, y) => SkY.pg.has(Math.round(x / 9) + ',' + Math.round(y / 9));
  const lvlAt = (x, y) => { const X = Math.floor(x / TILE), Y = Math.floor(y / TILE); return grass(X, Y) && !W.face[ti(X, Y)] ? skRel(X, Y) : -1; };
  const looks = new Set(); for (let y = u0; y <= u1; y++) for (let x = t0; x <= t1; x++) if (grass(x, y)) looks.add(skT(x, y));
  const turf = (L) => {
    for (let y = u0; y <= u1; y++) for (let x = t0; x <= t1; x++) if (grass(x, y) && skRel(x, y) === L) { const K = SKLOOK[skT(x, y)], X = x * TILE + 16, Y = y * TILE + 16, v = skLum(X, Y); skSoft(c, X, Y, 24, 21, v > 0.5 ? 'rgba(' + K.hi + ',' + (v * 0.6).toFixed(2) + ')' : 'rgba(' + K.lo + ',' + ((0.55 - v) * 0.75).toFixed(2) + ')'); }
    if (L <= 1) { // paths worn by whoever lived up here
      for (const th of looks) for (const [k, col, m] of [[1.22, 'rgba(26,60,72,.42)', 1.6], [1, SKLOOK[th].path ? SKLOOK[th].path[0] : '#a9825a', 0], [0.74, SKLOOK[th].path ? SKLOOK[th].path[1] : '#d3ab74', -1.4]]) { c.fillStyle = col; c.beginPath(); for (const [x, y, q] of pp) if (skT(Math.floor(x / TILE), Math.floor(y / TILE)) === th && x > r.x0 - 20 && x < r.x1 + 20 && y > r.y0 - 20 && y < r.y1 + 20) { c.moveTo(x + m + q * k, y + m); c.ellipse(x + m, y + m, q * k, q * k * 0.84, 0, 0, TAU); } c.fill(); }
      pp.forEach(([x, y, q], i) => { if (x < r.x0 - 20 || x > r.x1 + 20 || y < r.y0 - 20 || y > r.y1 + 20) return; const h = hash2(i, 3, 631), h2 = hash2(i, 4, 631), X = x + (h - 0.5) * q * 1.6, Y = y + (h2 - 0.5) * q * 1.3, l = skLum(x, y); if (l > 0.55) skSoft(c, x, y, 11, 8, 'rgba(255,226,150,.16)'); else if (l < 0.3) skSoft(c, x, y, 11, 8, 'rgba(52,40,110,.17)'); if (h < 0.3) skRock(c, X, Y, 1.6 + h2 * 2.6, '#f3e6cc', '#b9a08c', '#7d6a7c'); else if (h > 0.86) ell(c, X, Y, 3, 1.4, 'rgba(112,76,60,.4)', h2 * 3); });
    }
    for (const th of looks) skGrow(c, r, SKLOOK[th].k, (x, y) => (skT(Math.floor(x / TILE), Math.floor(y / TILE)) !== th || lvlAt(x, y) !== L || lvlAt(x - 5, y) !== L || lvlAt(x + 5, y) !== L || lvlAt(x, y - 9) < L ? 0 : L === 0 && onP(x, y) ? 0.05 : 1), 8.5, SKLOOK[th].f);
    for (let y = u0; y <= u1; y++) for (let x = t0; x <= t1; x++) { // stones and weeds, thickest at the foot of ledges and along the rim
      if (!grass(x, y) || skRel(x, y) !== L || W.face[ti(x, y)] || W.obj[ti(x, y)]) continue; const h = hash2(x, y, 641), h2 = hash2(x, y, 642), rim = !grass(x - 1, y) || !grass(x + 1, y) || faceAt(x, y - 1); if (h > (rim ? 0.34 : 0.07) || stepAt(x, y - 1)) continue; const X = x * TILE + 7 + h2 * 18, Y = y * TILE + 12 + hash2(x, y, 643) * 14; if (onP(X, Y)) continue; const T = skTufts(SKLOOK[skT(x, y)].k), l = clamp(Math.floor(skLum(X, Y) * 4), 0, 3);
      const s2 = 5 + h2 * 5; skRock(c, X, Y, s2, '#f0ecf6', '#a9a3c6', '#605a92'); if (h2 > 0.4) skRock(c, X + s2 * 1.2, Y + 3, s2 * 0.55, '#f0ecf6', '#a9a3c6', '#605a92'); ell(c, X - s2 * 0.3, Y - s2 * 0.62, s2 * 0.42, s2 * 0.2, '#8fd48a'); for (let k = 0; k < 4; k++) skTuft(c, T, X - s2 + k * s2 * 0.75, Y + s2 * 0.55 + (k % 2) * 2, l, (k * 5 + x) % 14, 0.62); }
  };
  turf(0);
  c.restore(); skRim(c, r, g.isles);
  for (const [fx, y0, y1] of SkY.falls || []) if (fx * TILE > r.x0 - 60 && fx * TILE < r.x1 + 60) { // a spring that runs to the rim and over it
    const X = fx * TILE + 16, Y = y0 * TILE + 14, E = (y1 + 1) * TILE + 2; const pool = new Path2D(); pool.moveTo(X - 9, E); pool.bezierCurveTo(X - 8, Y + 34, X - 30, Y + 18, X - 25, Y - 2); pool.bezierCurveTo(X - 20, Y - 19, X + 20, Y - 19, X + 25, Y - 2); pool.bezierCurveTo(X + 30, Y + 18, X + 8, Y + 34, X + 9, E); pool.closePath();
    c.save(); c.clip(land); c.lineWidth = 6; c.strokeStyle = '#7a6a78'; c.stroke(pool); c.lineWidth = 1.4; c.strokeStyle = 'rgba(255,255,240,.6)'; c.save(); c.translate(2.5, 3); c.stroke(pool); c.restore(); c.clip(pool); c.fillStyle = '#66c4ea'; c.fillRect(X - 40, Y - 30, 80, E - Y + 40); skSoft(c, X, Y, 17, 10, 'rgba(30,110,190,.6)'); c.fillStyle = 'rgba(40,60,140,.45)'; c.fill(skBut(pool, r, 4, 7), 'evenodd'); c.restore();
  }
  // marble: the Sky Stone's plaza and the Stormcallers' perches
  const mar = skAll(g.marble, r, 40);
  if (mar) {
    skSlab(c, r, mar, '#c9cfe2', 'rgba(255,255,255,.95)', 'rgba(72,70,134,.55)', 4);
    c.save(); c.clip(mar);
    { const pv = skAll(g.marble.filter((m) => !m.plaza && m.n >= 12), r, 40); if (pv) { c.save(); c.clip(pv); skPave(c, r, 0); c.restore(); } }
    const mx = SKY_AT.stone[0] * TILE, my = SKY_AT.stone[1] * TILE; const plz = skAll(g.marble.filter((m) => m.plaza), r, 40);
    if (plz && mx + 260 > r.x0 && mx - 260 < r.x1 && my + 250 > r.y0 && my - 250 < r.y1) {
      c.save(); c.clip(plz);
      const rings = [0, 46, 78, 112, 146, 180, 226];
      for (let k = 1; k < rings.length; k++) {
        const a0 = rings[k - 1], a1 = rings[k], n = k === 1 ? 1 : 6 + k * 4;
        for (let i = 0; i < n; i++) { const A = (i / n) * TAU + k * 0.37, Z = ((i + 1) / n) * TAU + k * 0.37, h = hash2(k, i, 442), li = Math.cos((A + Z) / 2 + 2.356);
          c.fillStyle = k === 3 ? skRGB([176, 178, 214], [156, 158, 200], h) : skRGB([222, 226, 240], [198, 203, 224], h); c.beginPath(); c.arc(mx, my, a1, A, Z); c.arc(mx, my, a0, Z, A, true); c.closePath(); c.fill();
          if (n > 1) { const X = Math.cos(A), Y = Math.sin(A); line(c, mx + X * (a0 + 1), my + Y * (a0 + 1), mx + X * (a1 - 1), my + Y * (a1 - 1), 'rgba(92,90,150,.5)', 1.6); line(c, mx + X * (a0 + 1) + 1.3, my + Y * (a0 + 1) + 1.3, mx + X * (a1 - 1) + 1.3, my + Y * (a1 - 1) + 1.3, 'rgba(255,255,255,.6)', 1); } }
        c.lineWidth = 2; c.strokeStyle = 'rgba(92,90,150,.5)'; c.beginPath(); c.arc(mx, my, a1, 0, TAU); c.stroke(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(mx + 1.2, my + 1.4, a1, 0, TAU); c.stroke();
      }
      // gold inlay: a ring and a pair of wings
      const gold = (o, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(mx + o, my + o, 95, 0, TAU); c.stroke(); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(mx + o + s * 5, my + o + 14 - k * 5); c.quadraticCurveTo(mx + o + s * (22 + k * 2), my + o + 10 - k * 11, mx + o + s * (38 - k * 6), my + o - 6 - k * 9); c.stroke(); } };
      gold(1.2, 'rgba(80,60,110,.55)', 3.4); gold(0, '#d9ab4e', 2.6); gold(-0.7, 'rgba(255,240,190,.9)', 0.9);
      for (let k = 0; k < 26; k++) { const a = hash2(k, 7, 443) * TAU, d = 60 + hash2(k, 8, 443) * 150, X = mx + Math.cos(a) * d, Y = my + Math.sin(a) * d; skSoft(c, X, Y, 26, 15, k % 3 ? 'rgba(110,114,176,.16)' : 'rgba(255,255,255,.34)', a); if (k % 4 === 0 && d > 150) { ell(c, X, Y, 8, 4.5, '#7cc79a', a); ell(c, X - 1.5, Y - 1.5, 4.5, 2.4, '#b4e8ae', a); } }
      c.restore();
    }
    for (const s of g.marble) if (s.n < 12 && skNear(s, r)) { c.strokeStyle = 'rgba(92,90,150,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(s.cx, s.cy, 20, 0, TAU); c.stroke(); c.strokeStyle = '#d9ab4e'; c.lineWidth = 1.6; c.beginPath(); c.arc(s.cx, s.cy, 14, 0, TAU); c.stroke(); }
    c.restore();
  }
  // raised tiers: shadow on the ground, a rock face, then a lighter top
  for (let L = 1; L <= 3; L++) { const top = g.top[L], foot = g.foot[L];
    const f = skAll(foot, r, 60), t = skAll(top, r, 60); if (!f || !t) continue;
    skCast(c, f, land, 15, '#7f7cc4', 0.62);
    c.save(); c.clip(f); for (const q of g.walls.concat(g.flights)) if (q[3] === L) skWall(c, r, q); c.restore();
        for (const s of top) if (skNear(s, r, 60)) skSlab(c, r, s.path, SKLOOK[skT(Math.floor(s.cx / TILE), Math.floor(s.cy / TILE))].b[L], 'rgba(255,255,214,1)', 'rgba(20,84,110,.55)', 3);
    c.save(); c.clip(t); { const pv = skAll(g.marble.filter((m) => !m.plaza && m.n >= 12), r, 40); if (pv) { c.save(); c.clip(pv); skPave(c, r, L); c.restore(); } } turf(L); c.restore();
    skKerb(c, r, top); for (const q of g.flights) if (q[3] === L) skStairs(c, r, q);
  }
  c.save(); c.clip(land); c.globalCompositeOperation = 'multiply'; // trees and columns: shade broken up by the gaps in the leaves, painted here so it never falls on open air
  for (const [x, y] of SkY.trees || []) if (x > r.x0 - 90 && x < r.x1 + 90 && y > r.y0 - 60 && y < r.y1 + 60) { c.fillStyle = 'rgba(92,112,186,.42)'; c.beginPath(); for (let k = 0; k < 11; k++) { const a = hash2(k, Math.round(x), 671) * TAU, q = Math.sqrt(hash2(k, Math.round(y), 672)); const X = x + 22 + Math.cos(a) * q * 28, Y = y + 9 + Math.sin(a) * q * 9 + Math.cos(a) * 3; c.moveTo(X + 13, Y); c.ellipse(X, Y, 13, 7, 0.2, 0, TAU); } c.fill(); c.fillStyle = 'rgba(70,84,170,.45)'; c.beginPath(); c.ellipse(x + 6, y + 3, 15, 6, 0.2, 0, TAU); c.fill(); }
  for (const p of W.props) if (p.kind === 'skpillar' && p.x > r.x0 - 60 && p.x < r.x1 + 60 && p.y > r.y0 - 40 && p.y < r.y1 + 40) { const h = 74 * p.hh, { x, y } = p; c.fillStyle = 'rgba(110,104,190,.62)'; c.beginPath(); c.moveTo(x - 9, y + 4); c.lineTo(x + 9, y - 4); c.lineTo(x + 14 + h * 0.7, y - 4 + h * 0.36); c.lineTo(x - 2 + h * 0.7, y + 5 + h * 0.36); c.closePath(); c.fill(); }
  c.restore();
  c.save(); c.clip(land); // warm light pools, cool shade between them
  for (let y = Math.floor(r.y0 / 52) - 1; y <= r.y1 / 52 + 1; y++) for (let x = Math.floor(r.x0 / 52) - 1; x <= r.x1 / 52 + 1; x++) { const X = x * 52 + 26, Y = y * 52 + 26, v = skLum(X, Y); if (v > 0.6) { c.globalCompositeOperation = 'soft-light'; skSoft(c, X, Y, 52, 42, 'rgba(255,232,120,' + ((v - 0.5) * 0.75).toFixed(2) + ')'); } else if (v < 0.36) { c.globalCompositeOperation = 'multiply'; skSoft(c, X, Y, 50, 40, 'rgba(84,104,190,' + ((0.4 - v) * 0.8).toFixed(2) + ')'); } }
  c.restore();
}

// ---------- The Guardians' Vault ----------
const VWALL = 58; // height of the walls in pixels
const VHALL = [ // [x0, y0, x1, y1, colour, cx, cy, sign] in tiles
  [88, 192, 98, 201, '#b98cff', 93, 196.5, 0], [88, 178, 98, 187, '#ffc062', 93, 184.95, 1], [104, 168, 118, 179, '#9fe08a', 110.5, 174.55, 2], [123, 178, 134, 187, '#6fd8ea', 128.5, 182.5, 3], [123, 192, 134, 201, '#ff8f6a', 128.5, 196.5, 4], [106, 194, 116, 203, '#a9d4ff', 110.5, 198.5, 5],
];
function skSign(c, k, x, y, s, col) { // lantern, spade, bow, wave, sword
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = col; c.lineWidth = 1.8; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (k === 0) { c.rect(-3.5, -3, 7, 8); c.moveTo(-3, -3); c.quadraticCurveTo(0, -10, 3, -3); c.moveTo(0, -0.5); c.lineTo(0, 2.5); }
  else if (k === 1) { c.moveTo(0, -8); c.lineTo(0, 1); c.moveTo(-2.5, -8); c.lineTo(2.5, -8); c.moveTo(-4, 0); c.lineTo(4, 0); c.quadraticCurveTo(4.5, 6, 0, 8.5); c.quadraticCurveTo(-4.5, 6, -4, 0); }
  else if (k === 2) { c.arc(-4, 0, 8.5, -1.15, 1.15); c.lineTo(-0.5, -7.8); c.moveTo(-6, 0); c.lineTo(8, 0); c.lineTo(5, -2.6); c.moveTo(8, 0); c.lineTo(5, 2.6); }
  else if (k === 3) { for (const d of [-3, 3]) { c.moveTo(-8, d); c.quadraticCurveTo(-4, d - 6, 0, d); c.quadraticCurveTo(4, d + 6, 8, d); } }
  else if (k === 4) { c.rotate(0.785); c.moveTo(-1.8, 2.6); c.lineTo(-1.8, -7); c.lineTo(0, -10); c.lineTo(1.8, -7); c.lineTo(1.8, 2.6); c.closePath(); c.moveTo(-4.6, 3); c.quadraticCurveTo(0, 5, 4.6, 3); c.moveTo(0, 4.4); c.lineTo(0, 8.6); c.moveTo(-1.2, 9); c.lineTo(1.2, 9); }
  else { for (let i = 0; i < 5; i++) { const a = -1.571 + i * TAU / 5, b = a + TAU * 2 / 5; c.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); c.lineTo(Math.cos(b) * 9, Math.sin(b) * 9); } }
  c.stroke(); c.restore();
}
/** Wall lamps: crystal in a bracket, set on the tall north faces. */
function skLamps() {
  if (SkY.lamps) return SkY.lamps;
  const L = SkY.lamps = [], open = (x, y) => { const q = skG(x, y); return q === G.CAVE || q === G.DEEP || q === G.CHASM; };
  const on = (x, y, col, r) => { let k = Math.floor(y); while (open(Math.floor(x), k - 1)) k--; L.push({ x: x * TILE, y: k * TILE - 30, col, r: r || 1 }); };
  on(108.0, 196, '#ffc476', 1.25); on(113.0, 196, '#ffc476', 1.25);
  on(89.6, 181, '#ffc062'); on(95.4, 181, '#ffc062'); on(102.8, 182, '#ffc062', 0.8);
  on(105.3, 169, '#9fe08a'); on(109.3, 169, '#9fe08a'); on(112.9, 169, '#9fe08a'); on(117.3, 169, '#9fe08a');
  on(125.2, 180, '#6fd8ea'); on(130.4, 180, '#6fd8ea'); on(119.2, 182, '#6fd8ea', 0.8);
  on(124.7, 194, '#ff8f6a'); on(128.9, 194, '#ff8f6a'); on(132.9, 194, '#ff8f6a'); on(119.5, 197, '#ff8f6a', 0.8);
  on(102.6, 197, '#b98cff', 0.7);
  return L;
}
function skPaintVault(c, r) {
  const g = skGeo(), fl = skAll(g.vfloor, r, 90);
  c.fillStyle = '#20253a'; c.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
  const t0 = Math.floor(r.x0 / TILE) - 2, t1 = Math.floor(r.x1 / TILE) + 2, u0 = Math.floor(r.y0 / TILE) - 2, u1 = Math.floor(r.y1 / TILE) + 2;
  for (let y = u0; y <= u1; y++) for (let x = t0; x <= t1; x++) { const h = hash2(x, y, 451), h2 = hash2(x, y, 452); if (h < 0.3) skSoft(c, x * TILE + h2 * 30, y * TILE + h * 60, 40, 24, 'rgba(70,82,128,.2)', h2); else if (h > 0.8) line(c, x * TILE + h2 * 20, y * TILE + 6, x * TILE + h2 * 20 + 14, y * TILE + 15, 'rgba(8,10,24,.45)', 1.6); }
  for (let q = Math.floor(r.y0 / 34) - 1; q <= r.y1 / 34 + 1; q++) for (let k = Math.floor(r.x0 / 76) - 1; k <= r.x1 / 76 + 1; k++) { const X = k * 76 + (q % 2) * 38 + (hash2(k, q, 496) - 0.5) * 16, Y = q * 34, h = hash2(k, q, 497); c.fillStyle = h > 0.5 ? 'rgba(96,112,168,' + ((h - 0.5) * 0.26).toFixed(3) + ')' : 'rgba(6,8,24,' + ((0.5 - h) * 0.36).toFixed(3) + ')'; c.beginPath(); c.roundRect(X + 1.5, Y + 1.5, 71, 31, 4); c.fill(); line(c, X + 5, Y + 2.4, X + 68, Y + 2.4, 'rgba(150,168,224,.1)', 1.2); line(c, X + 5, Y + 32, X + 70, Y + 32, 'rgba(4,5,18,.4)', 1.6); } // the great blocks the halls are cut through
  for (const [x, y, w, h, dx, dy] of [[84, 160, 3, 48, 1, 0], [133, 160, 3, 48, -1, 0], [84, 205, 52, 3, 0, -1]]) { const X = x * TILE, Y = y * TILE, W2 = w * TILE, H2 = h * TILE, g2 = dx ? c.createLinearGradient(dx > 0 ? X : X + W2, 0, dx > 0 ? X + W2 : X, 0) : c.createLinearGradient(0, Y + H2, 0, Y); g2.addColorStop(0, '#161a2b'); g2.addColorStop(1, 'rgba(22,26,43,0)'); c.fillStyle = g2; c.fillRect(X, Y, W2, H2); } // solid dark past the last hall
  if (!fl) return;
  // the rim of the wall: one even band all the way round, lit from the upper left
  c.lineJoin = 'round';
  const band = (w, col, ox, oy) => { c.strokeStyle = col; c.lineWidth = w; for (let d = 0; d <= VWALL; d += 6) { c.save(); c.translate(ox, oy - Math.min(d, VWALL)); c.stroke(fl); c.restore(); } c.save(); c.translate(ox, oy - VWALL); c.stroke(fl); c.restore(); };
  band(24, 'rgba(6,8,20,.5)', 4, 5); band(19, '#93a2cb', -1.2, -1.4); band(17, '#5f6d98', 0.8, 1); band(6, '#333c60', 0, 0);
  // the faces
  const face = new Path2D(); for (let d = 0; d <= VWALL; d += 4) face.addPath(fl, new DOMMatrix([1, 0, 0, 1, 0, -Math.min(d, VWALL)])); face.addPath(fl, new DOMMatrix([1, 0, 0, 1, 0, -VWALL]));
  c.save(); c.clip(face); c.fillStyle = '#4c5a86'; c.fillRect(r.x0 - 9, r.y0 - 9, r.x1 - r.x0 + 18, r.y1 - r.y0 + 18);
  const open = (x, y) => { const q = skG(x, y); return q === G.CAVE || q === G.DEEP || q === G.CHASM || q === G.SHALLOW; };
  for (let y = u0; y <= u1 + 2; y++) for (let x = t0; x <= t1; x++) {
    if (!open(x, y) || open(x, y - 1)) continue;
    const px = x * TILE, by = y * TILE, ty = by - VWALL;
    for (let k = 0; k < 5; k++) { const cy = ty + 4 + k * 10.8, off = (k % 2) * 13 + 4; for (let bx = Math.floor((px - off) / 27) * 27 + off; bx < px + TILE; bx += 27) { const h = hash2(Math.round(bx), y * 10 + k, 453); c.fillStyle = skRGB([124, 140, 186], [78, 92, 138], h * 0.8 + k * 0.08); const a = Math.max(px, bx + 1), b = Math.min(px + TILE + 0.5, bx + 26); if (b <= a) continue; c.fillRect(a, cy, b - a, 9.6); c.fillStyle = 'rgba(214,226,255,.4)'; c.fillRect(a, cy, b - a, 1.6); c.fillStyle = 'rgba(14,16,44,.4)'; c.fillRect(a, cy + 8, b - a, 1.6); if (bx + 26 <= px + TILE) c.fillRect(bx + 24.4, cy, 1.6, 9.6); } }
    c.fillStyle = '#a9b6dc'; c.fillRect(px, ty - 1, TILE + 0.5, 4); c.fillStyle = 'rgba(12,14,40,.55)'; c.fillRect(px, ty + 3, TILE + 0.5, 4);
    if ((x * 7 + 3) % 5 === 0) { const X = px + 9; c.fillStyle = 'rgba(12,14,40,.45)'; c.fillRect(X + 14, ty + 3, 5, VWALL); c.fillStyle = '#7384b6'; c.fillRect(X, ty - 1, 14, VWALL + 1); c.fillStyle = '#c2cdee'; c.fillRect(X, ty - 1, 3, VWALL + 1); c.fillStyle = '#45527e'; c.fillRect(X + 10.5, ty - 1, 3.5, VWALL + 1); c.fillStyle = '#93a2cb'; c.fillRect(X - 3, ty - 3, 20, 6); c.fillRect(X - 3, by - 7, 20, 7); c.fillStyle = '#dbe4ff'; c.fillRect(X - 3, ty - 3, 20, 1.6); c.fillRect(X - 3, by - 7, 20, 1.6); }
    const gr = c.createLinearGradient(0, by - 26, 0, by); gr.addColorStop(0, 'rgba(14,12,46,0)'); gr.addColorStop(1, 'rgba(14,12,46,.62)'); c.fillStyle = gr; c.fillRect(px, by - 26, TILE + 0.5, 26);
  }
  c.restore();
  // the floor: worn slabs of uneven length, each course its own rhythm
  c.save(); c.clip(fl);
  c.fillStyle = '#56628a'; c.fillRect(r.x0 - 9, r.y0 - 9, r.x1 - r.x0 + 18, r.y1 - r.y0 + 18);
  const CO = 25;
  for (let q = Math.floor(r.y0 / CO) - 1; q <= r.y1 / CO; q++) for (let k = Math.floor(r.x0 / 58) - 1; k <= r.x1 / 58 + 1; k++) {
    const xa = k * 58 + (hash2(k, q, 454) - 0.5) * 30 + (q % 2) * 29, xb = (k + 1) * 58 + (hash2(k + 1, q, 454) - 0.5) * 30 + (q % 2) * 29, y = q * CO, h = hash2(k, q, 455), v = vnoise(k * 0.5, q * 0.24, 456);
    c.fillStyle = skRGB([124, 136, 176], [92, 104, 148], clamp(v * 0.8 + (h - 0.5) * 0.35, 0, 1)); c.beginPath(); c.roundRect(xa + 0.8, y + 0.8, xb - xa - 1.6, CO - 1.6, 3); c.fill();
    c.fillStyle = 'rgba(218,228,255,.2)'; c.fillRect(xa + 3, y + 1, xb - xa - 6, 1.4); c.fillStyle = 'rgba(20,20,60,.2)'; c.fillRect(xa + 3, y + CO - 2.6, xb - xa - 6, 1.6);
    if (h < 0.16) { c.strokeStyle = 'rgba(24,26,66,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(xa + 12, y + 3); c.lineTo(xa + 19, y + 11); c.lineTo(xa + 15, y + 17); c.lineTo(xa + 24, y + 23); c.stroke(); }
    if (h > 0.9) { ell(c, xa + 20, y + 15, 8, 4, 'rgba(92,150,136,.5)'); ell(c, xa + 18, y + 13.6, 4.5, 2, 'rgba(150,200,170,.5)'); }
  }
  for (let y = u0; y <= u1; y++) for (let x = t0; x <= t1; x++) if (skG(x, y) === G.CAVE) for (let k = 0; k < 5; k++) { // grit, chips and creeping moss, thickest against the walls
    const h = hash2(x * 5 + k, y, 494), h2 = hash2(x, y * 5 + k, 495), X = x * TILE + h * 32, Y = y * TILE + h2 * 32, wall = skG(x - 1, y) === G.ROCK || skG(x + 1, y) === G.ROCK || skG(x, y - 1) === G.ROCK; if (k > (wall ? 4 : 1)) break;
    if (h2 < 0.3) skRock(c, X, Y, 1.4 + h * 2.4, '#c6d0f0', '#8492bc', '#48537e'); else if (h2 > (wall ? 0.55 : 0.93)) skTuft(c, skTufts('wood'), X, Y, 1 + Math.floor(h * 2.4), Math.floor(h2 * 13), 0.5 + h * 0.2);
  }
  for (const [x0, y0, x1, y1, col, cx, cy, sg] of VHALL) { // each hall: a tinted wash and its inlaid sign
    const X = cx * TILE, Y = cy * TILE; if (X + 240 < r.x0 || X - 240 > r.x1 || Y + 240 < r.y0 || Y - 240 > r.y1) continue;
    const m = /#(..)(..)(..)/.exec(col).slice(1).map((v) => parseInt(v, 16)).join(',');
    c.save(); c.globalCompositeOperation = 'soft-light'; skSoft(c, X, Y, (x1 - x0) * 15, (y1 - y0) * 15, 'rgba(' + m + ',.55)'); c.restore();
    if (sg === 3 || sg === 5) continue;
    const R0 = 34; c.lineWidth = 3; c.strokeStyle = 'rgba(16,16,52,.55)'; c.beginPath(); c.arc(X + 1.2, Y + 1.4, R0, 0, TAU); c.stroke(); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, R0, 0, TAU); c.stroke(); c.lineWidth = 1; c.beginPath(); c.arc(X, Y, R0 - 6, 0, TAU); c.stroke();
    skSign(c, sg, X + 1, Y + 1.3, 2, 'rgba(16,16,52,.6)'); skSign(c, sg, X, Y, 2, col);
  }
  { // the hub: five coloured stones set round the altar, and five gold petals that join them
    const X = 110.5 * TILE, Y = 198.6 * TILE; if (!(X + 200 < r.x0 || X - 200 > r.x1 || Y + 200 < r.y0 || Y - 200 > r.y1)) {
      const wheel = (o, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(X + o, Y + o, 104, 0, TAU); c.stroke(); c.beginPath(); c.arc(X + o, Y + o, 84, 0, TAU); c.stroke(); c.beginPath(); for (let i = 0; i < 5; i++) { const a = 1.571 + i * TAU / 5, u = Math.cos(a), v = Math.sin(a), px2 = -v, py2 = u; c.moveTo(X + o + u * 84, Y + o + v * 84); c.quadraticCurveTo(X + o + u * 56 + px2 * 22, Y + o + v * 56 + py2 * 22, X + o + u * 30, Y + o + v * 30); c.quadraticCurveTo(X + o + u * 56 - px2 * 22, Y + o + v * 56 - py2 * 22, X + o + u * 84, Y + o + v * 84); } c.stroke(); };
      wheel(1.3, 'rgba(16,16,52,.55)', 3.2); wheel(0, '#cfa75a', 2.2); wheel(-0.6, 'rgba(255,238,190,.6)', 0.8);
      for (let i = 0; i < 40; i++) { const a = i * TAU / 40; line(c, X + Math.cos(a) * 88, Y + Math.sin(a) * 88, X + Math.cos(a) * (i % 2 ? 93 : 99), Y + Math.sin(a) * (i % 2 ? 93 : 99), 'rgba(207,167,90,.8)', 1.4); }
      SK_STONES.forEach((col, i) => { const a = 1.571 + i * TAU / 5, gx = X + Math.cos(a) * 94, gy = Y + Math.sin(a) * 94; circ(c, gx + 1.6, gy + 2, 11, 'rgba(14,14,46,.6)'); circ(c, gx, gy, 10.5, '#cfa75a'); circ(c, gx, gy, 8, '#1f2340'); circ(c, gx, gy, 6.6, col); ell(c, gx - 2, gy - 2.4, 2.8, 1.8, 'rgba(255,255,255,.85)'); });
    } }
  // signs set in the floor at the mouth of each passage
  [[0, 105.0, 198], [1, 105.0, 194.6], [2, 111, 192.6], [3, 117, 194.6], [4, 116.6, 198]].forEach(([k, x, y]) => { const col = VHALL[k][4]; circ(c, x * TILE + 1.2, y * TILE + 1.5, 14, 'rgba(14,14,46,.5)'); circ(c, x * TILE, y * TILE, 13.5, '#2c3454'); c.strokeStyle = '#cfa75a'; c.lineWidth = 1.8; c.beginPath(); c.arc(x * TILE, y * TILE, 13.5, 0, TAU); c.stroke(); skSign(c, k, x * TILE, y * TILE, 0.95, col); });
  // sunken water and the pit
  const wa = skAll(g.vwater, r, 40);
  if (wa) {
    c.save(); c.lineWidth = 9; c.strokeStyle = 'rgba(20,20,58,.5)'; c.save(); c.translate(1.5, 2); c.stroke(wa, 'evenodd'); c.restore(); c.strokeStyle = '#a3b0d6'; c.lineWidth = 7; c.stroke(wa); c.strokeStyle = '#d5def8'; c.lineWidth = 1.4; c.save(); c.translate(-2.4, -2.6); c.stroke(wa); c.restore();
    c.clip(wa); const wg = c.createLinearGradient(0, 178 * TILE, 0, 187 * TILE); wg.addColorStop(0, '#2b7ba6'); wg.addColorStop(1, '#3f9fc4'); c.fillStyle = wg; c.fillRect(r.x0 - 9, r.y0 - 9, r.x1 - r.x0 + 18, r.y1 - r.y0 + 18);
    for (let y = u0; y <= u1; y++) for (let x = t0; x <= t1; x++) { const h = hash2(x, y, 457), h2 = hash2(x, y, 458); skSoft(c, x * TILE + h * 30, y * TILE + h2 * 30, 24, 12, h < 0.5 ? 'rgba(16,62,120,.25)' : 'rgba(140,226,240,.17)'); if (h < 0.3) { c.strokeStyle = 'rgba(210,246,255,.4)'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(x * TILE + 16, y * TILE + 16, 9, 3.4, 0, 3.4, 5.9); c.stroke(); } }
    c.fillStyle = '#39466f'; c.fill(skBut(wa, r, 5, 9), 'evenodd'); c.fillStyle = 'rgba(200,214,250,.25)'; c.fill(skBut(wa, r, 1.4, 2), 'evenodd');
    c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(60,70,150,.6)'; c.fill(skBut(wa, r, 12, 18), 'evenodd'); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(190,244,255,.35)'; c.fill(skBut(wa, r, -2.4, -2.8), 'evenodd');
    c.restore();
  }
  const pit = skAll(g.vpit, r, 40);
  if (pit) { const py = 171 * TILE; c.save(); c.clip(pit); const pg = c.createLinearGradient(0, py, 0, py + 64); pg.addColorStop(0, '#5b6892'); pg.addColorStop(0.16, '#36406a'); pg.addColorStop(0.62, '#101428'); pg.addColorStop(1, '#080a16'); c.fillStyle = pg; c.fillRect(r.x0 - 9, py - 4, r.x1 - r.x0 + 18, 80); for (let x = t0; x <= t1; x++) { const h = hash2(x, 171, 459); c.fillStyle = 'rgba(10,12,34,.6)'; c.fillRect(x * TILE + h * 12, py, 1.8, 26 + h * 14); c.fillStyle = 'rgba(180,196,240,.18)'; c.fillRect(x * TILE + h * 12 + 2, py + 4, 9 + h * 8, 12 + h * 10); } c.fillStyle = 'rgba(6,8,22,.6)'; c.fillRect(104 * TILE, py, 9, 64); c.restore(); c.fillStyle = '#b7c3e6'; c.fillRect(Math.max(r.x0 - 9, 104 * TILE), py - 3, Math.min(r.x1 + 9, 118 * TILE) - Math.max(r.x0 - 9, 104 * TILE), 3.4); c.fillStyle = '#dbe4ff'; c.fillRect(Math.max(r.x0 - 9, 104 * TILE), py + 64, Math.min(r.x1 + 9, 118 * TILE) - Math.max(r.x0 - 9, 104 * TILE), 2.4); }
  // the walls' shade falls on the floor, down and to the right
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#5a58a0'; c.globalAlpha = 0.5; c.fill(skBut(fl, r, 16, 20), 'evenodd'); c.globalAlpha = 0.45; c.fill(skBut(fl, r, 8, 11), 'evenodd');
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  c.restore();
  // long banners in each hall's colour, and what the ceiling has let go of over the years
  for (const [bx, row, k] of [[93, 192, 0], [92.5, 178, 1], [107.6, 168, 2], [114.6, 168, 2], [128, 178, 3], [127.3, 192, 4], [130.2, 192, 4], [90, 192, 0], [95.3, 192, 0]]) {
    const X = bx * TILE, T = row * TILE - VWALL + 6, H = 46, col = VHALL[k][4]; if (X + 30 < r.x0 || X - 30 > r.x1 || T + 90 < r.y0 || T - 10 > r.y1) continue;
    c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(40,36,96,.6)'; c.beginPath(); c.moveTo(X - 6, T + 3); c.lineTo(X + 18, T + 3); c.lineTo(X + 18, T + H); c.lineTo(X + 6, T + H + 9); c.lineTo(X - 6, T + H); c.fill(); c.restore();
    const cloth = new Path2D(); cloth.moveTo(X - 12, T); cloth.lineTo(X + 12, T); cloth.lineTo(X + 12, T + H - 3); cloth.lineTo(X, T + H + 5); cloth.lineTo(X - 12, T + H - 3); cloth.closePath(); c.fillStyle = col; c.fill(cloth); c.save(); c.clip(cloth); c.fillStyle = 'rgba(28,18,70,.62)'; c.fillRect(X - 12, T, 24, H + 6); const bg = c.createLinearGradient(X - 12, 0, X + 12, 0); bg.addColorStop(0, 'rgba(255,255,255,.34)'); bg.addColorStop(0.25, 'rgba(255,255,255,0)'); bg.addColorStop(0.45, 'rgba(255,255,255,.14)'); bg.addColorStop(0.65, 'rgba(0,0,20,.15)'); bg.addColorStop(1, 'rgba(0,0,20,.45)'); c.fillStyle = bg; c.fillRect(X - 12, T, 24, H + 6); c.restore();
    c.strokeStyle = '#cfa75a'; c.lineWidth = 1.5; c.stroke(cloth); skSign(c, k, X, T + 23, 1.1, col); rrect(c, X - 15, T - 3, 30, 4, 2, '#8a6a34'); rrect(c, X - 15, T - 3, 30, 1.4, 1, '#ffe9b4');
  }
  for (let y = u0; y <= u1; y++) for (let x = t0; x <= t1; x++) { // fallen blocks in the corners, against the walls
    const h = hash2(x, y, 491); if (h > 0.13 || skG(x, y) !== G.CAVE || skG(x - 1, y) !== G.ROCK && skG(x + 1, y) !== G.ROCK || skG(x, y + 1) === G.ROCK && h < 0.02) continue; const e = skG(x - 1, y) === G.ROCK ? 8 : 24;
    for (let q = 0; q < 3; q++) { const h2 = hash2(x * 3 + q, y, 492), X = x * TILE + e + (h2 - 0.5) * 12, Y = y * TILE + 10 + q * 7, s = 3.5 + h2 * 3.5; c.save(); c.globalCompositeOperation = 'multiply'; ell(c, X + 3, Y + 3, s * 1.4, s * 0.8, 'rgba(50,46,120,.6)', 0.3); c.restore(); poly(c, [X - s, Y, X - s * 0.6, Y - s * 0.9, X + s * 0.6, Y - s, X + s, Y - s * 0.2, X + s * 0.2, Y + s * 0.2], '#b4c0e4'); poly(c, [X - s, Y, X + s * 0.2, Y + s * 0.2, X + s * 0.2, Y + s * 0.8, X - s * 0.8, Y + s * 0.6], '#7685b2'); poly(c, [X + s * 0.2, Y + s * 0.2, X + s, Y - s * 0.2, X + s * 0.9, Y + s * 0.5, X + s * 0.2, Y + s * 0.8], '#434e78'); }
  }
  for (const l of skLamps()) if (l.x > r.x0 - 40 && l.x < r.x1 + 40 && l.y > r.y0 - 50 && l.y < r.y1 + 50) {
    const { x, y, col } = l; c.save(); c.globalCompositeOperation = 'multiply'; ell(c, x + 6, y + 8, 9, 13, 'rgba(40,36,90,.5)', 0.4); c.restore();
    rrect(c, x - 6, y + 9, 12, 5, 2, '#cfa75a'); rrect(c, x - 6, y + 9, 12, 1.6, 1, '#ffe9b4'); rrect(c, x - 3, y + 14, 6, 4, 1, '#8a6a34');
    poly(c, [x, y - 11, x + 6, y - 1, x + 4, y + 9, x - 4, y + 9, x - 6, y - 1], col); poly(c, [x, y - 11, x + 6, y - 1, x + 4, y + 9, x + 1, y + 9], 'rgba(30,24,90,.35)'); poly(c, [x, y - 11, x - 6, y - 1, x - 2, y - 1], 'rgba(255,255,255,.75)');
  }
}

// ---------- The Hollow ----------
const SK_STONES = ['#7fd38a', '#ffd23e', '#5fd0dc', '#eaf6ff', '#d59cff'];
const ARENA = [154.5 * TILE, 220.5 * TILE];
function skSpire(c, x, y, h, w, seed) { // a tall splinter of black glass
  const lean = (hash2(seed, 1, 461) - 0.5) * w, ax = x + lean, ay = y - h, m = x + (hash2(seed, 2, 461) - 0.5) * w * 0.4;
  const g1 = c.createLinearGradient(0, ay, 0, y); g1.addColorStop(0, '#b79af0'); g1.addColorStop(0.35, '#6f54a8'); g1.addColorStop(1, '#2a1c48');
  const g2 = c.createLinearGradient(0, ay, 0, y); g2.addColorStop(0, '#4c3780'); g2.addColorStop(1, '#0e0820');
  poly(c, [x - w, y, x - w * 0.8, y - h * 0.45, ax, ay, m, y - h * 0.3, m, y + w * 0.4], g1); poly(c, [m, y + w * 0.4, m, y - h * 0.3, ax, ay, x + w * 0.85, y - h * 0.38, x + w, y], g2);
  line(c, ax, ay, m, y - h * 0.3, 'rgba(240,222,255,.75)', 1.3); line(c, m, y - h * 0.3, m, y + w * 0.3, 'rgba(210,180,255,.35)', 1.1); line(c, x - w * 0.8, y - h * 0.45, ax, ay, 'rgba(236,216,255,.6)', 1.2);
  poly(c, [x - w * 0.5, y - h * 0.2, x - w * 0.42, y - h * 0.5, x - w * 0.12, y - h * 0.62, x - w * 0.2, y - h * 0.25], 'rgba(226,204,255,.16)');
}
function skPaintHollow(c, r) {
  const g = skGeo(), n = S ? S.stones || 0 : 0, k0 = clamp(n / 5, 0, 1);
  c.clearRect(r.x0, r.y0, r.x1 - r.x0 + 0.5, r.y1 - r.y0 + 0.5);
  // black glass spires stand behind the arena and shut it in
  const sp = []; for (let i = 0; i < 27; i++) { const a = -3.45 + i * (3.76 / 26), d = 262 + hash2(i, 3, 477) * 44; sp.push([ARENA[0] + Math.cos(a) * d * 1.04, ARENA[1] + Math.sin(a) * d * 0.93 + 22, 58 + hash2(i, 4, 477) * 66 + Math.max(0, -Math.sin(a)) * 46, 11 + hash2(i, 5, 477) * 12, i]); }
  for (const s of sp.sort((a, b) => a[1] - b[1])) if (s[0] > r.x0 - 40 && s[0] < r.x1 + 40 && s[1] > r.y0 - 20 && s[1] - s[2] < r.y1 + 10 && skG(Math.floor(s[0] / TILE), Math.floor((s[1] + 4) / TILE)) !== G.HOLLOW) skSpire(c, s[0], s[1], s[2], s[3], s[4]);
  // undersides
  for (const s of g.hland) skDrop(c, s, r, HOLPAL, 26);
  for (const s of [...g.nodes].sort((a, b) => a.y1 - b.y1)) skUnder(c, s, r, HOLPAL);
  const land = skAll(g.hland, r, 60); if (!land) return;
  const base = skRGB([98, 82, 134], [122, 142, 176], k0);
  skSlab(c, r, land, base, 'rgba(214,190,255,.75)', 'rgba(20,10,44,.6)', 3.6);
  c.save(); c.clip(land);
  const t0 = Math.floor(r.x0 / TILE) - 1, t1 = Math.floor(r.x1 / TILE) + 1, u0 = Math.floor(r.y0 / TILE) - 1, u1 = Math.floor(r.y1 / TILE) + 1;
  const tiles = (fn) => { for (let y = u0; y <= u1; y++) for (let x = t0; x <= t1; x++) fn(x, y, skG(x, y), hash2(x, y, 83), hash2(x, y, 84), x * TILE, y * TILE); };
  tiles((x, y, q, h, h2, px, py) => { const v = vnoise(x * 0.25, y * 0.25, 91); if (v > 0.55) skSoft(c, px + 16 + (h - 0.5) * 14, py + 16 + (h2 - 0.5) * 14, 26, 16, 'rgba(190,168,232,.2)', h * 3); else if (v < 0.42) skSoft(c, px + 16, py + 16, 26, 16, 'rgba(26,14,56,.28)', h2 * 3); });
  tiles((x, y, q, h, h2, px, py) => { // dry, split ground: dark cracks with his light deep in some of them
    if (h < 0.34) { const X = px + 4 + h2 * 20, Y = py + 4 + h * 30, p = [X, Y, X + 7, Y + 6 + h2 * 5, X + 4, Y + 13, X + 13, Y + 21, X + 11, Y + 28]; const st = (ox, oy, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0] + ox, p[1] + oy); for (let i = 2; i < 10; i += 2) c.lineTo(p[i] + ox, p[i + 1] + oy); c.moveTo(p[4] + ox, p[5] + oy); c.lineTo(p[4] - 9 + ox, p[5] + 5 + oy); c.stroke(); }; st(1, 1.2, 'rgba(222,204,255,.35)', 1.4); st(0, 0, 'rgba(18,8,40,.75)', 2); if (h < 0.17) st(0, 0, 'rgba(206,130,255,' + (0.85 - k0 * 0.5) + ')', 1); }
    else if (h > 0.84) { ell(c, px + 14 + h2 * 8, py + 18, 6, 3.6, 'rgba(18,8,40,.5)'); ell(c, px + 12 + h2 * 8, py + 16, 5.6, 3.8, '#6c5a92'); ell(c, px + 10.6 + h2 * 8, py + 14.6, 3, 1.8, '#a893cf'); }
  });
  c.restore();
  { const [X, Y] = ARENA; c.save(); c.clip(land); skGrow(c, r, 'dead', (x, y) => (skG(Math.floor(x / TILE), Math.floor(y / TILE)) !== G.HOLLOW || skG(Math.floor(x / TILE), Math.floor((y - 9) / TILE)) !== G.HOLLOW || dist(x, y, X, Y) < 262 ? 0 : vnoise(x / 40, y / 40, 661) > 0.46 ? 0.9 : 0.12), 9.5, ['#d59cff', '#f4e2ff', '#a87cff', '#ff9ee0']);
    tiles((x, y, q, h, h2, px, py) => { if (q !== G.HOLLOW || h2 > 0.13 || dist(px, py, X, Y) < 275) return; const x2 = px + 8 + h * 16, y2 = py + 20; c.save(); c.globalCompositeOperation = 'multiply'; ell(c, x2 + 9, y2 + 2, 14, 5, 'rgba(50,34,110,.7)', 0.25); c.restore(); skShard(c, x2, y2, 3.4, 17 + h * 12, 3, '#b483f2', '#4a2a86', '#f0d8ff'); skShard(c, x2 - 5, y2 + 2, 2.6, 10, -4, '#9a6ae0', '#3e2272', '#e6c8ff'); skShard(c, x2 + 6, y2 + 2, 2.4, 9, 4, '#9a6ae0', '#3e2272', '#e6c8ff'); }); c.restore(); }
  // the stolen pieces, each a slab laid on the drained ground and sewn down with his thread
  const sat = 0.42 * (1 - k0), look = { [G.FOREST]: ['#3f7d63', 'rgba(150,220,160,.8)'], [G.SAND]: ['#e0bd70', 'rgba(255,244,200,.95)'], [G.SNOW]: ['#dde7f3', 'rgba(255,255,255,1)'], [G.GRASS]: ['#93d49f', 'rgba(236,255,214,.9)'], [G.STONE]: ['#8d86b8', 'rgba(230,220,255,.9)'] };
  for (const [q, list] of g.pieces) {
    const p = skAll(list, r, 60); if (!p) continue;
    if (q === G.DEEP) { c.save(); c.lineWidth = 6; c.strokeStyle = '#8d7448'; c.stroke(p); c.clip(p); c.fillStyle = '#2f86a6'; c.fillRect(r.x0 - 9, r.y0 - 9, r.x1 - r.x0 + 18, r.y1 - r.y0 + 18); tiles((x, y, qq, h, h2, px, py) => { skSoft(c, px + h * 30, py + h2 * 30, 24, 13, h < 0.5 ? 'rgba(20,60,120,.28)' : 'rgba(130,220,236,.18)'); if (h < 0.26) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(px + 16, py + 17, 8, 3, 0, 3.4, 5.9); c.stroke(); } }); c.fillStyle = '#6a5340'; c.fill(skBut(p, r, 3, 5.5), 'evenodd'); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(70,80,160,.6)'; c.fill(skBut(p, r, 9, 13), 'evenodd'); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(200,245,250,.4)'; c.fill(skBut(p, r, -3, -4), 'evenodd'); c.restore(); continue; }
    skCast(c, p, land, 9, '#6a58a8', 0.6);
    for (let d = 7; d > 0; d -= 1.4) { c.save(); c.translate(0, d); c.fillStyle = q === G.SAND ? '#8f6238' : q === G.SNOW ? '#7f93b8' : '#6a5446'; c.save(); c.translate(0, 0); c.fill(p); c.restore(); c.restore(); }
    skSlab(c, r, p, look[q][0], look[q][1], 'rgba(30,30,90,.35)', 3);
    c.save(); c.clip(p);
    tiles((x, y, qq, h, h2, px, py) => {
      const v = vnoise(x * 0.27, y * 0.27, 91), a = v > 0.55, b = v < 0.42, X = px + 16 + (h - 0.5) * 14, Y = py + 16 + (h2 - 0.5) * 14;
      if (q === G.SNOW) { if (a) skSoft(c, X, Y, 24, 14, 'rgba(255,255,255,.6)'); else if (b) skSoft(c, X, Y, 24, 14, 'rgba(130,160,214,.3)'); if (h < 0.25) { ell(c, px + 6 + h2 * 20, py + 11 + h * 40, 7, 2.8, '#bccde8'); ell(c, px + 5 + h2 * 20, py + 9.6 + h * 40, 6, 1.6, '#fff'); } }
      else if (q === G.SAND) { if (a) skSoft(c, X, Y, 24, 13, 'rgba(255,240,180,.36)', -0.3); else if (b) skSoft(c, X, Y, 24, 13, 'rgba(180,116,60,.24)', -0.3); c.strokeStyle = 'rgba(176,130,60,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px + 4, py + 10 + h * 12); c.quadraticCurveTo(px + 16, py + 4 + h * 12, px + 28, py + 10 + h * 12); if (h2 < 0.6) c.stroke(); }
      else if (q !== G.STONE) { const gr = q === G.GRASS; if (a) skSoft(c, X, Y, 24, 15, gr ? 'rgba(226,250,176,.32)' : 'rgba(120,190,130,.26)', h * 3); else if (b) skSoft(c, X, Y, 24, 15, gr ? 'rgba(44,140,132,.26)' : 'rgba(14,44,50,.32)', h * 3); if (h < 0.36) { const bx = px + 5 + h2 * 22, by = py + 12 + h * 50; for (let k = -2; k <= 2; k++) { const an = k * 0.3, l = 7.5 - Math.abs(k) * 1.2; c.fillStyle = k < 0 ? (gr ? '#d3f3b0' : '#6fb886') : gr ? '#4fa588' : '#22564a'; c.beginPath(); c.moveTo(bx + k * 1.6 - 1.2, by); c.lineTo(bx + k * 1.6 + Math.sin(an) * l, by - Math.cos(an) * l); c.lineTo(bx + k * 1.6 + 1.2, by); c.fill(); } } }
    });
    if (q === G.GRASS || q === G.FOREST) skGrow(c, r, q === G.GRASS ? 'sky' : 'wood', (x, y) => { const g2 = (a, b) => skG(Math.floor(a / TILE), Math.floor(b / TILE)) === q; return g2(x, y) && g2(x, y - 9) && g2(x - 5, y) && g2(x + 5, y) ? 1 : 0; }, 9);
    else if (q !== G.STONE) tiles((x, y, qq, h, h2, px, py) => { if (qq !== q) return; for (let k = 0; k < 3; k++) { const u = hash2(x * 3 + k, y, 662), v = hash2(x, y * 3 + k, 663); if (u < 0.3) skRock(c, px + v * 30, py + 6 + u * 70, 1.5 + v * 3.2, q === G.SNOW ? '#ffffff' : '#fbe6b8', q === G.SNOW ? '#b4c4e2' : '#c49a68', q === G.SNOW ? '#7a8cba' : '#875a48'); } });
    if (sat > 0.02) { c.globalAlpha = sat; c.fillStyle = '#6a5a90'; c.fillRect(r.x0 - 9, r.y0 - 9, r.x1 - r.x0 + 18, r.y1 - r.y0 + 18); c.globalAlpha = 1; } // drained of colour until the Stones come free
    c.restore();
    if (q !== G.STONE) for (const s of list) if (skNear(s, r, 20) && s.n > 8) for (const pts of s.loops) for (let i = 0; i < pts.length; i += 3) { // the stitches, only where a piece meets his ground
      const a = pts[i], b = pts[(i + 1) % pts.length], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / m, ny = -(b[0] - a[0]) / m; if (skG(Math.floor((a[0] + nx * 13) / TILE), Math.floor((a[1] + ny * 13) / TILE)) !== G.HOLLOW) continue;
      line(c, a[0] - nx * 6 + 1, a[1] - ny * 6 + 1.6, a[0] + nx * 8 + 1, a[1] + ny * 8 + 1.6, 'rgba(14,6,34,.7)', 3.4); line(c, a[0] - nx * 6, a[1] - ny * 6, a[0] + nx * 8, a[1] + ny * 8, '#c98cff', 2.4); line(c, a[0] - nx * 5, a[1] - ny * 5 - 0.7, a[0] + nx * 5, a[1] + ny * 5 - 0.7, '#f4e2ff', 0.9);
    }
  }
  lvShade(c, () => { c.beginPath(); tiles((x, y) => { const o = inMap(x, y) ? W.obj[ti(x, y)] : 0, bx = x * TILE + 16, by = y * TILE + 27; if (o === O.PINE || o === O.SNOWPINE) { c.moveTo(bx - 4, by); c.lineTo(bx + 10, by - 4); c.lineTo(bx + 34, by + 10); c.lineTo(bx + 12, by + 10); c.closePath(); } else if (o === O.CACTUS) { c.moveTo(bx - 2, by); c.lineTo(bx + 24, by + 7); c.lineTo(bx + 21, by + 11); c.lineTo(bx - 2, by + 4); c.closePath(); } }); c.fill(); }, 0.6);
  // his arena: rings of dark polished stone, five channels running from five empty sockets to the throne
  const [X, Y] = ARENA; if (X + 260 < r.x0 || X - 260 > r.x1 || Y + 250 < r.y0 || Y - 250 > r.y1) return;
  c.save(); c.clip(land);
  const disc = (R) => { c.beginPath(); c.arc(X, Y, R, 0, TAU); };
  c.globalCompositeOperation = 'multiply'; disc(262); c.fillStyle = 'rgba(70,52,120,.7)'; c.fill(); c.globalCompositeOperation = 'source-over';
  const R5 = [0, 52, 96, 140, 176, 212, 262];
  for (let k = 6; k >= 1; k--) { const a0 = R5[k - 1], a1 = R5[k], m = k === 1 ? 1 : 5 * (k + 1); for (let i = 0; i < m; i++) { const A = i / m * TAU + k * 0.21, Z = (i + 1) / m * TAU + k * 0.21, h = hash2(k, i, 481); c.fillStyle = k === 4 ? skRGB([54, 40, 86], [42, 30, 70], h) : skRGB([104, 88, 146], [78, 64, 116], h); c.beginPath(); c.arc(X, Y, a1, A, Z); c.arc(X, Y, a0, Z, A, true); c.closePath(); c.fill(); if (m > 1) { const u = Math.cos(A), v = Math.sin(A); line(c, X + u * (a0 + 1), Y + v * (a0 + 1), X + u * (a1 - 1), Y + v * (a1 - 1), 'rgba(12,6,30,.7)', 1.8); line(c, X + u * (a0 + 1) + 1.4, Y + v * (a0 + 1) + 1.4, X + u * (a1 - 1) + 1.4, Y + v * (a1 - 1) + 1.4, 'rgba(206,184,255,.28)', 1); } } c.lineWidth = 2.6; c.strokeStyle = 'rgba(12,6,30,.75)'; disc(a1); c.stroke(); c.lineWidth = 1.3; c.strokeStyle = 'rgba(214,194,255,.42)'; c.beginPath(); c.arc(X + 1.6, Y + 1.8, a1, 0, TAU); c.stroke(); }
  const gl = c.createRadialGradient(X - 60, Y - 80, 20, X, Y, 225); gl.addColorStop(0, 'rgba(208,170,255,.24)'); gl.addColorStop(0.55, 'rgba(120,80,190,0)'); gl.addColorStop(1, 'rgba(8,2,24,.42)'); c.fillStyle = gl; disc(262); c.fill();
  for (let i = 0; i < 40; i++) { // runes in the dark ring
    const a = i / 40 * TAU, d = 158, x = X + Math.cos(a) * d, y = Y + Math.sin(a) * d; c.save(); c.translate(x, y); c.rotate(a + 1.571); c.strokeStyle = i % 3 ? 'rgba(196,136,255,.75)' : 'rgba(240,214,255,.95)'; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); const h = hash2(i, 9, 482); c.moveTo(-3.5, -6); c.lineTo(-3.5, 6); if (h < 0.35) { c.lineTo(4, 1); c.lineTo(-3.5, -2); } else if (h < 0.7) { c.moveTo(-3.5, -6); c.lineTo(4, -1); c.lineTo(4, 6); } else { c.moveTo(3.5, -6); c.lineTo(3.5, 6); c.moveTo(-3.5, 0); c.lineTo(3.5, -2); } c.stroke(); c.restore(); }
  SK_STONES.forEach((col, i) => {
    const a = SK_SOCK(i), x = X + Math.cos(a) * 118, y = Y + Math.sin(a) * 118, tx = X, ty = Y - 96;
    const q1 = [lerp(x, tx, 0.35) + Math.cos(a + 1.5) * 16, lerp(y, ty, 0.35) + Math.sin(a + 1.5) * 16];
    const ch = (o, cl, w) => { c.strokeStyle = cl; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + o, y + o); c.quadraticCurveTo(q1[0] + o, q1[1] + o, tx + o, ty + o); c.stroke(); };
    ch(1.4, 'rgba(210,190,255,.3)', 5); ch(0, '#140a26', 5); ch(0, i < n ? 'rgba(120,96,160,.5)' : col, 1.7);
    circ(c, x + 2, y + 2.6, 17, 'rgba(8,2,22,.6)'); circ(c, x, y, 16, '#8f7bbd'); circ(c, x + 1, y + 1.4, 14.5, '#4d3c78'); circ(c, x, y, 11, '#120a22'); c.strokeStyle = 'rgba(230,214,255,.7)'; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, 15.4, 2.4, 5.2); c.stroke();
    if (i >= n) { circ(c, x, y, 7.5, col); ell(c, x - 2.4, y - 2.8, 3, 2, 'rgba(255,255,255,.9)'); } else { c.strokeStyle = col; c.globalAlpha = 0.55; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.stroke(); c.globalAlpha = 1; }
  });
  // splits running out from the seat
  for (let i = 0; i < 9; i++) { let a = 0.25 + i * 0.33, x = X + Math.cos(a) * 34, y = Y - 100 + Math.sin(a) * 18; const p = [[x, y]]; for (let q = 0; q < 6; q++) { a += (hash2(i, q, 483) - 0.5) * 1.1; x += Math.cos(a) * (13 + q * 3); y += Math.sin(a) * (13 + q * 3); p.push([x, y]); } for (const [o, cl, w] of [[1, 'rgba(214,190,255,.3)', 2], [0, '#120822', 2.6], [0, 'rgba(208,130,255,.8)', 1]]) { c.strokeStyle = cl; c.lineWidth = w; c.beginPath(); p.forEach((v, q) => (q ? c.lineTo(v[0] + o, v[1] + o) : c.moveTo(v[0], v[1]))); c.stroke(); } }
  c.restore();
  // the dais: three broad steps under the throne
  const dx = 154.5 * TILE, dy = 216.4 * TILE + 3;
  c.save(); c.clip(land); c.globalCompositeOperation = 'multiply'; ell(c, dx + 17, dy + 13, 74, 34, 'rgba(60,44,120,.75)'); c.restore();
  for (let k = 0; k < 3; k++) { const rx = 68 - k * 13, ry = 29 - k * 6, y = dy - k * 6.5; const sg = c.createLinearGradient(dx - rx, 0, dx + rx, 0); sg.addColorStop(0, '#7f69b0'); sg.addColorStop(0.4, '#4a3872'); sg.addColorStop(1, '#170d2c'); c.fillStyle = sg; c.beginPath(); c.ellipse(dx, y, rx, ry, 0, 0, TAU); c.ellipse(dx, y - 6.5, rx, ry, 0, 0, TAU); c.fill(); c.fillRect(dx - rx, y - 6.5, rx * 2, 6.5); const tg = c.createLinearGradient(dx - rx, y - ry, dx + rx, y + ry); tg.addColorStop(0, '#b09ad8'); tg.addColorStop(0.5, '#7d68aa'); tg.addColorStop(1, '#4a3873'); c.fillStyle = tg; c.beginPath(); c.ellipse(dx, y - 6.5, rx, ry, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(240,226,255,.7)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(dx, y - 6.5, rx - 0.8, ry - 0.8, 0, 2.7, 5.2); c.stroke(); }
}
const SK_SOCK = (i) => 0.25 + i * (2.64 / 4); // five sockets in an arc round the south of the arena


// ---------- Backdrops: what lies behind and below, drawn live under the ground, each layer sliding at its own speed ----------
const skCv = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return [v, v.getContext('2d')]; };
const skPN = (x, y, per, s) => { const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), m = (q) => ((q % per) + per) % per; return lerp(lerp(hash2(m(xi), m(yi), s), hash2(m(xi + 1), m(yi), s), u), lerp(hash2(m(xi), m(yi + 1), s), hash2(m(xi + 1), m(yi + 1), s), u), v); };
const skPF = (x, y, per, s) => skPN(x, y, per, s) * 0.52 + skPN(x * 2, y * 2, per * 2, s + 1) * 0.27 + skPN(x * 4, y * 4, per * 4, s + 2) * 0.14 + skPN(x * 8, y * 8, per * 8, s + 3) * 0.07;
/** The world far below: sea, coast, woods and snowy ranges, seen through miles of air. */
function skWorldBelow() {
  const w = 760, h = 560, H = new Float32Array(w * h), [cv, c] = skCv(w, h), im = c.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x * 0.0085 + 3, y * 0.0085, 501), r = 1 - Math.abs(fbm(x * 0.015 + 9, y * 0.015, 507) * 2 - 1); H[y * w + x] = n * 0.86 + r * r * 0.24 - 0.09 + (vnoise(x * 0.16, y * 0.16, 509) - 0.5) * 0.035; }
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = H[y * w + x], i = (y * w + x) * 4, sea = 0.5, gx = v - H[Math.max(0, y - 2) * w + Math.max(0, x - 2)]; let q;
    if (v < sea) { const k = clamp((sea - v) / 0.13, 0, 1); q = k < 0.22 ? mix([132, 232, 226], [44, 158, 214], k / 0.22) : mix([44, 158, 214], [18, 74, 170], (k - 0.22) / 0.78); }
    else { const k = (v - sea) / 0.26, m = vnoise(x * 0.05, y * 0.05, 511); q = k < 0.045 ? [246, 228, 176] : k < 0.42 ? mix([142, 194, 104], [66, 134, 88], clamp(m * 1.5 - 0.2, 0, 1)) : k < 0.72 ? mix([92, 136, 96], [140, 126, 128], (k - 0.42) / 0.3) : mix([150, 140, 156], [252, 252, 255], clamp((k - 0.72) / 0.12, 0, 1)); const s = clamp(gx * 17, -0.55, 0.5); q = s > 0 ? mix(q, [255, 246, 214], s) : mix(q, [30, 32, 92], -s); }
    const hz = mix([74, 138, 226], [226, 160, 200], clamp(y / h * 1.5 - 0.55, 0, 1)); q = mix(q, hz, 0.24); d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
  }
  c.putImageData(im, 0, 0);
  const g = c.createRadialGradient(w * 0.2, h * 0.12, 10, w * 0.2, h * 0.12, w * 0.8); g.addColorStop(0, 'rgba(255,246,208,.5)'); g.addColorStop(1, 'rgba(255,246,208,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  return cv;
}
/** A tile of cloud sea with real volume: every billow is lit from the upper left. Gaps show the world below. */
function skCloudSea(N, per, seed, cover, sharp, top, mid, low) {
  const [cv, c] = skCv(N, N), im = c.createImageData(N, N), d = im.data, H = new Float32Array(N * N), k = per / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x * k, v = y * k * 1.0, wx = skPN(u * 2, v * 2, per * 2, seed + 20) * 0.6; const b = 1 - Math.abs(skPF(u * 2 + wx, v * 2 + wx, per * 2, seed + 9) * 2 - 1); H[y * N + x] = skPF(u + wx * 0.5, v * 1 + wx * 0.3, per, seed) * 0.74 + b * 0.27; }
  const o = Math.round(N / 85), at = (x, y) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = H[y * N + x], i = (y * N + x) * 4, a = clamp((v - cover) * sharp, 0, 1); const s = clamp((v - at(x - o, y - o)) * 7.5 + (v - at(x - o * 3, y - o * 3)) * 3 + 0.5 + (v - cover) * 0.5, 0, 1), p = s < 0.5 ? low : mid, q = s < 0.5 ? mid : top, m = s < 0.5 ? s * 2 : s * 2 - 1; d[i] = lerp(p[0], q[0], m); d[i + 1] = lerp(p[1], q[1], m); d[i + 2] = lerp(p[2], q[2], m); d[i + 3] = a * a * (3 - 2 * a) * 255; }
  c.putImageData(im, 0, 0); return cv;
}
/** Tall heaped clouds close under the islands, drawn crisp. */
function skHeaps(N) {
  const [cv, c] = skCv(N, N), rnd = mulberry(77);
  for (let n = 0; n < 9; n++) {
    const X = rnd() * N, Y = rnd() * N, s = 0.6 + rnd() * 0.95, P2 = []; const m = 13 + Math.floor(rnd() * 7);
    for (let i = 0; i < m; i++) { const u = (i / (m - 1) - 0.5) * 2; P2.push([u * 92 + (rnd() - 0.5) * 16, -Math.pow(1 - u * u, 0.8) * 36 * rnd() - 4, 11 + (1 - u * u) * 19 + rnd() * 9]); } P2.sort((a, b) => a[1] - b[1]);
    const sh = skRGB([82, 118, 212], [118, 132, 220], rnd());
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (X + ox < -190 || X + ox > N + 190 || Y + oy < -130 || Y + oy > N + 130) continue; c.save(); c.translate(X + ox, Y + oy); c.scale(s, s * 0.8);
      skSoft(c, 34, 46, 112, 24, 'rgba(70,76,176,.24)');
      for (const [dy, k, col] of [[8, 0.98, sh], [4, 1, '#8aa9ec'], [0, 1, '#a4c2f5']]) { c.fillStyle = col; c.beginPath(); for (const [u, v, r] of P2) { c.moveTo(u + r * k, v + dy); c.arc(u, v + dy, r * k, 0, TAU); } c.fill(); }
      for (const [u, v, r] of P2) { const g = c.createRadialGradient(u - r * 0.35, v - r * 0.42, r * 0.1, u, v, r); g.addColorStop(0, 'rgba(255,246,236,.95)'); g.addColorStop(0.5, 'rgba(226,230,252,.6)'); g.addColorStop(1, 'rgba(180,194,240,0)'); c.fillStyle = g; c.beginPath(); c.arc(u, v, r, 0, TAU); c.fill(); }
      c.restore(); }
  }
  return cv;
}
/** One far-off island or spire, already faded by the air in front of it. */
function skFarIsle(kind, k, tint, amt, pal) {
  const [cv, c] = skCv(300, 340), rnd = mulberry(900 + kind * 13 + k), pts = [], cx = 150, cy = 122, tall = kind === 1;
  const rx = tall ? 30 + rnd() * 10 : 66 + rnd() * 26, ry = tall ? 11 : 20 + rnd() * 6; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, q = 0.86 + rnd() * 0.22; pts.push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q]); }
  const s = { loops: [pts], path: new Path2D(), n: 40, x0: cx - rx, x1: cx + rx, y0: cy - ry, y1: cy + ry, cx, cy }; pts.forEach((p, i) => (i ? s.path.lineTo(p[0], p[1]) : s.path.moveTo(p[0], p[1]))); s.path.closePath();
  const r = { x0: 0, y0: 0, x1: 300, y1: 340 }; skUnder(c, s, r, pal, tall ? 190 : 96 + rnd() * 26);
  const hol = pal === HOLPAL; skSlab(c, r, s.path, hol ? '#6d5a96' : '#8fd39f', hol ? '#c4aaf0' : '#ecffd8', 'rgba(40,60,110,.4)', 2.4);
  const tree = (x, y, q) => { ell(c, x + 6 * q, y + 1, 9 * q, 3 * q, 'rgba(40,60,120,.35)'); for (let i = 0; i < 3; i++) { poly(c, [x - (9 - i * 2) * q, y - i * 7 * q, x, y - (15 + i * 7) * q, x, y - i * 7 * q], hol ? '#7b67a8' : '#5fb58b'); poly(c, [x + (9 - i * 2) * q, y - i * 7 * q, x, y - (15 + i * 7) * q, x, y - i * 7 * q], hol ? '#35264f' : '#2f7a78'); } };
  if (kind === 0) { for (let i = 0; i < 6; i++) tree(cx - rx * 0.6 + i * rx * 0.23, cy - 6 + (i % 3) * 7, 0.8 + rnd() * 0.5); if (k % 2) { const fx = cx + rx * 0.3, g = c.createLinearGradient(0, cy, 0, cy + 170); g.addColorStop(0, 'rgba(240,252,255,.95)'); g.addColorStop(1, 'rgba(240,252,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(fx - 4, cy + ry * 0.7); c.lineTo(fx + 4, cy + ry * 0.7); c.lineTo(fx + 11, cy + 170); c.lineTo(fx - 11, cy + 170); c.fill(); } }
  else if (tall) { tree(cx - 9, cy + 2, 0.8); tree(cx + 8, cy + 5, 0.65); }
  else if (kind === 2) { // the shell of an old temple
    for (const [u, h] of [[-34, 44], [-20, 46], [20, 46], [34, 26]]) { const g = c.createLinearGradient(cx + u - 4, 0, cx + u + 4, 0); g.addColorStop(0, hol ? '#b8a0e0' : '#ffffff'); g.addColorStop(1, hol ? '#3a2a5c' : '#8a8ac0'); c.fillStyle = g; c.fillRect(cx + u - 4, cy - h, 8, h + 3); } rrect(c, cx - 42, cy - 52, 30, 7, 1, hol ? '#a48cd0' : '#f0f0fb'); rrect(c, cx + 12, cy - 52, 16, 7, 1, hol ? '#a48cd0' : '#f0f0fb'); tree(cx - 2, cy + 8, 0.9); tree(cx + 44, cy + 4, 0.7); }
  else { rrect(c, cx - 12, cy - 60, 24, 62, 3, hol ? '#5b477f' : '#cfd3ea'); c.fillStyle = hol ? '#291b45' : '#8d8fc2'; c.fillRect(cx + 1, cy - 60, 11, 62); poly(c, [cx - 16, cy - 58, cx, cy - 88, cx, cy - 58], hol ? '#8f76be' : '#f0a27e'); poly(c, [cx + 16, cy - 58, cx, cy - 88, cx, cy - 58], hol ? '#3b2a5e' : '#b0607a'); rrect(c, cx - 5, cy - 42, 6, 10, 3, hol ? '#d28cff' : '#ffe9a8'); tree(cx - 32, cy + 6, 0.9); tree(cx + 32, cy + 5, 0.8); }
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(' + tint + ',' + amt + ')'; c.fillRect(0, 0, 300, 340); const f = c.createLinearGradient(0, 120, 0, 330); f.addColorStop(0, 'rgba(' + tint + ',0)'); f.addColorStop(1, 'rgba(' + tint + ',.85)'); c.fillStyle = f; c.fillRect(0, 0, 300, 340);
  c.globalCompositeOperation = 'destination-out'; const e = c.createLinearGradient(0, 215, 0, 338); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = e; c.fillRect(0, 215, 300, 125); // its foot is lost in the haze
  return cv;
}
function skWhale() {
  const [cv, c] = skCv(420, 190); c.translate(200, 92); c.globalAlpha = 1; const g = c.createLinearGradient(0, -50, 30, 60); g.addColorStop(0, '#a9c6f0'); g.addColorStop(0.5, '#6f92cf'); g.addColorStop(1, '#4a62a8');
  ell(c, 46, 56, 62, 15, '#5570b4', 0.5); c.fillStyle = g; c.beginPath(); c.moveTo(170, 6); c.bezierCurveTo(150, -46, 20, -58, -70, -20); c.bezierCurveTo(-110, -6, -130, -10, -150, -14); c.bezierCurveTo(-164, -40, -186, -52, -196, -48); c.bezierCurveTo(-190, -30, -186, -18, -170, -4); c.bezierCurveTo(-188, 10, -192, 26, -194, 40); c.bezierCurveTo(-178, 40, -160, 24, -148, 6); c.bezierCurveTo(-90, 34, -20, 58, 70, 48); c.bezierCurveTo(130, 42, 168, 28, 170, 6); c.fill();
  c.strokeStyle = 'rgba(232,242,255,.55)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(160 - i * 3, 18 + i * 4); c.quadraticCurveTo(80, 34 + i * 4, 10 - i * 6, 30 + i * 3); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(150, -14); c.bezierCurveTo(100, -46, 0, -48, -74, -18); c.stroke(); circ(c, 128, 4, 4, '#2c3c78');
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(150,176,232,.42)'; c.fillRect(0, 0, 420, 190); return cv;
}
/** The storm his seat hangs over: arms of violet fire winding into a white-hot eye. */
function skVortex() {
  const N = 460, [cv, c] = skCv(N, N), im = c.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x - N / 2) / (N / 2), v = (y - N / 2) / (N / 2), r = Math.hypot(u, v), i = (y * N + x) * 4; if (r > 1) continue;
    const a = Math.atan2(v, u), w = a + Math.log(r + 0.03) * 2.6, X = Math.cos(w) * 1.8 + 5, Y = Math.sin(w) * 1.8 + 5, n = fbm(X * 1.5 + r * 2, Y * 1.5, 521), n2 = fbm(X * 4 + r * 5, Y * 4 + r * 3, 523), arm = Math.pow(0.5 + 0.5 * Math.sin(w * 3 + n * 5), 1.6), f = clamp(arm * 0.75 + n2 * 0.7 - 0.34, 0, 1), core = Math.exp(-r * r * 26), fade = Math.pow(1 - r, 0.7);
    const b = f * fade; d[i] = clamp(46 + b * 190 + core * 220, 0, 255); d[i + 1] = clamp(16 + b * b * 130 + core * 190, 0, 255); d[i + 2] = clamp(84 + b * 190 + core * 200, 0, 255); d[i + 3] = clamp((0.2 + b * 1.1 + core) * Math.min(1, (1 - r) * 3.2), 0, 1) * 255;
  }
  c.putImageData(im, 0, 0); return cv;
}
function skBack() {
  if (SkY.back) return SkY.back; const b = SkY.back = {}, W3 = [255, 255, 255];
  b.world = skWorldBelow(); b.sea = skCloudSea(512, 3, 541, 0.59, 8, [255, 250, 246], [196, 214, 250], [104, 138, 222]); b.wisp = skCloudSea(384, 3, 561, 0.56, 4.5, W3, [240, 244, 255], [190, 200, 240]); b.heaps = skHeaps(900);
  b.isles = [[0, 1], [1, 0], [2, 0], [0, 2], [3, 0], [1, 1], [2, 1]].map(([k, n], i) => skFarIsle(k, n, i % 2 ? '150,178,234' : '176,188,238', 0.34, SKPAL)); b.whale = skWhale();
  { const [cv, c] = skCv(128, 128), im = c.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { let a = 0; for (const [m, w, k] of [[14, 5, 0.6], [35, 3, 0.4], [55, 8, 0.62], [82, 4, 0.42], [103, 7, 0.55]]) { const q = (x - m) / (w * (0.8 + y / 128 * 0.9)); a += k * Math.exp(-q * q); } const i = (y * 128 + x) * 4; im.data[i] = 255; im.data[i + 1] = 243; im.data[i + 2] = 204; im.data[i + 3] = 255 * clamp(a, 0, 1) * 0.66 * Math.pow(1 - y / 128, 0.8) * Math.min(1, y / 26); } c.putImageData(im, 0, 0); b.rays = cv; }
  return b;
}
function skBackHollow() {
  if (SkY.hback) return SkY.hback; const b = SkY.hback = {}; b.storm = skVortex(); b.gas = skCloudSea(384, 3, 581, 0.44, 3, [150, 92, 220], [70, 44, 138], [22, 12, 52]);
  { const [cv, c] = skCv(512, 512), r = mulberry(5); for (let i = 0; i < 230; i++) { const q = r(); circ(c, r() * 512, r() * 512, 0.5 + q * q * 1.5, q > 0.8 ? '#f4e0ff' : q > 0.4 ? 'rgba(196,160,255,.8)' : 'rgba(130,100,210,.7)'); } b.stars = cv; }
  b.isles = [[2, 0], [0, 2], [3, 0], [1, 0], [2, 1], [3, 1]].map(([k, n]) => skFarIsle(k, n, '58,34,100', 0.36, HOLPAL)); return b;
}
/** A repeating layer, slid by any fraction of a pixel. The cuts between tiles stay on whole pixels (so no seams) and the picture itself
    moves inside them; it used to be snapped to whole pixels, and each layer jumped at a different moment as you walked. */
function skTile(c, v, ox, oy, z) {
  const N = v.width, M = 4; let q = v.skPad;
  if (!q) { q = v.skPad = document.createElement('canvas'); q.width = q.height = N + M * 2; const d = q.getContext('2d'); for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) d.drawImage(v, M + a, M + b); } // a border of its own far side, for the smoothing to reach into
  const k = c.getTransform().a, u = z * k, s = N * u, cw = c.canvas.width, ch = c.canvas.height, m = (a) => (((a * k) % s) + s) % s - s, fx = m(ox), fy = m(oy);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; fx + i * s < cw; i++) { const x0 = Math.max(0, Math.round(fx + i * s)), x1 = Math.min(cw, Math.round(fx + (i + 1) * s)); if (x1 <= x0) continue;
    for (let j = 0; fy + j * s < ch; j++) { const y0 = Math.max(0, Math.round(fy + j * s)), y1 = Math.min(ch, Math.round(fy + (j + 1) * s)); if (y1 <= y0) continue;
      c.drawImage(q, (x0 - fx - i * s) / u + M, (y0 - fy - j * s) / u + M, (x1 - x0) / u, (y1 - y0) / u, x0, y0, x1 - x0, y1 - y0); } }
  c.restore();
}
// far islands: [home x, home y in tiles, picture, size, how closely it follows the ground]
const SK_FAR = (() => { const o = [], r = mulberry(5190); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const z = 0.36 + r() * 0.42; o.push([6 + i * 20.5 + (r() - 0.5) * 15 + (j % 2) * 8, 526 + j * 18 + (r() - 0.5) * 12, Math.floor(r() * 7), z, 0.3 + z * 0.42]); } return o.sort((a, b) => a[4] - b[4]); })();
const HOL_FAR = [[100, 234, 0, 0.7, 0.6], [112, 254, 1, 0.8, 0.62], [126, 230, 2, 0.6, 0.5], [146, 246, 3, 0.8, 0.6], [164, 238, 4, 0.8, 0.6], [142, 214, 5, 0.6, 0.55], [168, 214, 1, 0.6, 0.55], [90, 240, 3, 0.6, 0.5], [120, 220, 4, 0.55, 0.5], [156, 256, 2, 0.7, 0.55], [106, 226, 5, 0.45, 0.42]];
/** The backdrop is painted at half size and laid down in one piece: cheap, and the softness reads as distance. */
function skDrawBack(c, where) {
  const m = c.getTransform(), w = Math.ceil(view.width / 2), h = Math.ceil(view.height / 2), b = SkY.bcv || (SkY.bcv = document.createElement('canvas')); if (b.width !== w || b.height !== h) { b.width = w; b.height = h; }
  const q = b.getContext('2d', { alpha: false }); q.setTransform(m.a / 2, 0, 0, m.d / 2, m.e / 2, m.f / 2); skPaintBack(q, where); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b, 0, 0, w * 2, h * 2); c.restore();
}
function skPaintBack(c, where) {
  const m = c.getTransform(), V = { x: -m.e / m.a, y: -m.f / m.a, w: c.canvas.width / m.a, h: c.canvas.height / m.a }, t = Game.time, mx = V.x + V.w / 2, my = V.y + V.h / 2;
  const far = (list, pics) => { for (const [hx, hy, k, z, p] of list) { const X = hx * TILE + (mx - hx * TILE) * (1 - p), Y = hy * TILE + (my - hy * TILE) * (1 - p) + Math.sin(t * 0.3 + hx) * 4, w = 300 * z, h = 340 * z; if (X + w / 2 < V.x || X - w / 2 > V.x + V.w || Y + h * 0.7 < V.y || Y - h * 0.4 > V.y + V.h) continue; c.drawImage(pics[k], X - w / 2, Y - h * 0.36, w, h); } };
  if (where === 1) {
    const b = skBack(), kx = clamp(V.x / (176 * TILE - V.w), 0, 1), ky = clamp((V.y - 520 * TILE) / (160 * TILE - V.h), 0, 1), s = Math.max((V.w + 520) / b.world.width, (V.h + 440) / b.world.height), ww = b.world.width * s, wh = b.world.height * s;
    c.drawImage(b.world, V.x - (ww - V.w) * kx, V.y - (wh - V.h) * ky, ww, wh); { const g0 = c.createRadialGradient(V.x, V.y, 10, V.x, V.y, V.w * 0.9); g0.addColorStop(0, 'rgba(255,214,130,.3)'); g0.addColorStop(1, 'rgba(255,214,130,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g0; c.fillRect(V.x, V.y, V.w, V.h); c.globalCompositeOperation = 'source-over'; }
    c.globalAlpha = 0.92; skTile(c, b.sea, -V.x * 0.3 + t * 3, -V.y * 0.3, 1.5); c.globalAlpha = 1;
    { const X = V.x + V.w * (0.5 + Math.sin(t * 0.045) * 0.75), Y = V.y + V.h * (0.52 + Math.cos(t * 0.031) * 0.34), dr = Math.cos(t * 0.045) >= 0 ? 1 : -1; c.save(); c.translate(X, Y); c.scale(dr * 0.62, 0.62); c.rotate(Math.sin(t * 0.5) * 0.04); c.globalAlpha = 0.85; c.drawImage(b.whale, -210, -95); c.restore(); } // the last guardian, slow and vast
    far(SK_FAR, b.isles);
    if (Perf.quality >= 0.65) { c.globalAlpha = 0.22; skTile(c, b.wisp, -V.x * 0.55 + t * 6, -V.y * 0.55, 1.7); c.globalAlpha = 1; }
    skTile(c, b.heaps, -V.x * 0.76 + t * 9, -V.y * 0.76, 1);
    const g = c.createLinearGradient(0, 520 * TILE, 0, 680 * TILE); g.addColorStop(0, 'rgba(20,84,210,.2)'); g.addColorStop(0.55, 'rgba(90,120,230,.05)'); g.addColorStop(1, 'rgba(255,140,160,.24)'); c.fillStyle = g; c.fillRect(V.x, V.y, V.w, V.h);
    for (let i = 0; i < 7; i++) { const u = ((t * 14 + i * 13) % 900) - 40, X = V.x + u, Y = V.y + V.h * 0.42 + (i % 2 ? i : -i) * 5 - u * 0.12, f = Math.sin(t * 7 + i) * 2.6; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X - 5, Y - f); c.quadraticCurveTo(X - 2, Y - 2.4, X, Y); c.quadraticCurveTo(X + 2, Y - 2.4, X + 5, Y - f); c.stroke(); }
    return;
  }
  const b = skBackHollow(), g = c.createLinearGradient(0, V.y, 0, V.y + V.h); g.addColorStop(0, '#1b0f36'); g.addColorStop(1, '#0a0518'); c.fillStyle = g; c.fillRect(V.x, V.y, V.w, V.h);
  skTile(c, b.gas, -V.x * 0.2 + t * 4, -V.y * 0.2, 1.7);
  { const X = ARENA[0] + (mx - ARENA[0]) * 0.66, Y = ARENA[1] + (my - ARENA[1]) * 0.66 + 20, R = 620; c.save(); c.translate(X, Y); c.scale(1, 0.8); c.rotate(-t * 0.05); c.globalAlpha = 0.95; c.drawImage(b.storm, -R, -R, R * 2, R * 2); c.restore(); }
  skTile(c, b.stars, -V.x * 0.34, -V.y * 0.34, 1);
  { const q = t % 6.5; if (q < 0.34) { const n = Math.floor(t / 6.5), X = V.x + V.w * (0.15 + hash2(n, 1, 591) * 0.7), a = (Math.sin(q * 60) * 0.3 + 0.7) * (1 - q / 0.34); c.lineCap = 'round'; for (const [w, col] of [[9, 'rgba(170,90,255,' + a * 0.3 + ')'], [2.2, 'rgba(250,232,255,' + a + ')']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); let u = X, v = V.y - 10; c.moveTo(u, v); for (let i = 0; i < 11; i++) { u += (hash2(n, i, 592) - 0.46) * 60; v += V.h / 10; c.lineTo(u, v); if (i === 4 || i === 6) { c.lineTo(u + 46, v + 34); c.moveTo(u, v); } } c.stroke(); } } }
  far(HOL_FAR, b.isles);
}

// ---------- Putting a chunk together ----------
function skBlend(cv, cx, cy, rects) {
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
  const Wd = cv.width, img = c.getImageData(0, 0, Wd, Wd).data, nS = Math.round(Wd * Wd * 0.009 * Math.min(1, Perf.quality + 0.2)), k = TILE * CH_RES;
  let sd = (cx * 7349 + cy * 9151 + 17) | 0; const R = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
  c.lineCap = 'round';
  for (let q = 0; q < nS; q++) {
    const x = Math.floor(R() * Wd), y = Math.floor(R() * Wd), i = (y * Wd + x) * 4, len = 2.5 + R() * 4.5, a = -0.6 + (R() - 0.5) * 1.4, w = 2 + R() * 1.8;
    if (!rects.some((r) => skIn(cx * CH + x / k, cy * CH + y / k, r))) continue;
    if (img[i + 3] < 250) continue;
    c.strokeStyle = 'rgba(' + img[i] + ',' + img[i + 1] + ',' + img[i + 2] + ',.5)'; c.lineWidth = w; c.beginPath(); c.moveTo(x - Math.cos(a) * len / 2, y - Math.sin(a) * len / 2); c.lineTo(x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2); c.stroke();
  }
}
function skChunk(cv, cx, cy) {
  const X0 = cx * CH, Y0 = cy * CH, X1 = X0 + CH, Y1 = Y0 + CH, done = [];
  for (const [name, fn] of [['sky', skPaintSky], ['vault', skPaintVault], ['hollow', skPaintHollow]]) for (const a of SK_AREAS[name]) {
    const x0 = Math.max(X0, a[0]), y0 = Math.max(Y0, a[1]), x1 = Math.min(X1, a[2]), y1 = Math.min(Y1, a[3]); if (x0 >= x1 || y0 >= y1) continue;
    const c = cv.getContext('2d'), r = { x0: x0 * TILE, y0: y0 * TILE, x1: x1 * TILE, y1: y1 * TILE };
    c.save(); c.setTransform(CH_RES, 0, 0, CH_RES, -X0 * TILE * CH_RES, -Y0 * TILE * CH_RES); c.beginPath(); c.rect(r.x0, r.y0, r.x1 - r.x0 + 0.5, r.y1 - r.y0 + 0.5); c.clip(); fn(c, r); c.restore(); done.push([x0, y0, x1, y1]);
  }
  if (done.length) skBlend(cv, cx, cy, done);
}

// ---------- Light ----------
function skGlow(c, x, y, r, col, a = 1) {
  let g = SkY.glow[col];
  if (!g) { g = SkY.glow[col] = document.createElement('canvas'); g.width = g.height = 64; const q = g.getContext('2d'), m = /#(..)(..)(..)/.exec(col).slice(1).map((v) => parseInt(v, 16)).join(','), d = q.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(' + m + ',.9)'); d.addColorStop(0.3, 'rgba(' + m + ',.36)'); d.addColorStop(1, 'rgba(' + m + ',0)'); q.fillStyle = d; q.fillRect(0, 0, 64, 64); }
  const k = c.globalAlpha; c.globalAlpha = k * a; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = k;
}

// ---------- Props ----------
const skAt = (p) => { const x = Math.floor(p.x / TILE), y = Math.floor(p.y / TILE); return skInSky(x, y) ? 1 : skInVault(x, y) ? 2 : skInHollow(x, y) ? 3 : 0; };
function skShard(c, x, y, w, h, lean, col, dk, hi) { // one faceted crystal
  const ax = x + lean, m = x + lean * 0.3; poly(c, [x - w, y, x - w * 1.15 + lean * 0.5, y - h * 0.6, ax, y - h, m, y - h * 0.5, m, y + w * 0.35], col); poly(c, [m, y + w * 0.35, m, y - h * 0.5, ax, y - h, x + w * 1.1 + lean * 0.5, y - h * 0.52, x + w, y], dk); poly(c, [x - w * 1.15 + lean * 0.5, y - h * 0.6, ax, y - h, m, y - h * 0.5], hi); line(c, ax, y - h, m, y - h * 0.5, 'rgba(255,255,255,.85)', 1); line(c, m, y - h * 0.5, m, y + w * 0.2, 'rgba(255,255,255,.35)', 0.9);
}
const skCrystal = SAGA_PROP.crystal, skStone0 = SAGA_PROP.sstone, skDoor0 = SAGA_PROP.zdoor, skAltar0 = SAGA_PROP.altar;
Object.assign(SAGA_PROP, {
  sktree(c, p, x, y, t) {
    const hide = Game.mode === 'play' && Math.abs(P.x - x) < 34 && P.y < y - 2 && P.y > y - 92, sw = Math.sin(t * 0.9 + x) * 0.012; c.save(); if (hide) c.globalAlpha = 0.42; c.translate(x, y + 3); c.transform(1, 0, sw, 1, 0, 0); c.drawImage(skTreeSprite(p.v), -58, -116, 116, 125); c.restore();
    for (let i = 0; i < 3; i++) { const q = (t * 0.13 + i / 3 + x * 0.01) % 1; ell(c, x - 18 + i * 17 + q * 34 + Math.sin(t * 1.7 + i * 2) * 6, y - 56 + q * 62, 2, 1.2, 'rgba(' + ['255,206,226', '214,240,130', '226,220,255', '255,196,96', '150,170,190', '255,255,255'][p.v] + ',' + (0.95 * Math.sin(q * Math.PI)).toFixed(2) + ')', t * 2 + i); } // petals let go on the wind
  },
  skpillar(c, p, x, y) {
    const h = 74 * p.hh, whole = p.hh === 1;
    const g = c.createLinearGradient(x - 11, 0, x + 11, 0); g.addColorStop(0, '#f4f3fc'); g.addColorStop(0.28, '#dadcf0'); g.addColorStop(0.62, '#9b9cc8'); g.addColorStop(1, '#5e5a92');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y + 1, 13, 5, 0, 0, Math.PI); c.lineTo(x - 13, y - 5); c.ellipse(x, y - 5, 13, 5, 0, Math.PI, 0, true); c.closePath(); c.fill(); ell(c, x, y - 5, 13, 5, '#d5d7ee');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 9, y - 5); c.lineTo(x - 8, y - h); if (whole) c.lineTo(x + 8, y - h); else { c.lineTo(x - 3, y - h - 6); c.lineTo(x + 2, y - h + 3); c.lineTo(x + 8, y - h + 8); } c.lineTo(x + 9, y - 5); c.ellipse(x, y - 5, 9, 3.4, 0, 0, Math.PI); c.closePath(); c.fill();
    for (let i = -1; i <= 1; i++) line(c, x + i * 4.6, y - 5, x + i * 4.2, y - h + (whole ? 0 : 7), 'rgba(74,70,130,.4)', 1.4);
    if (whole) { rrect(c, x - 12, y - h - 7, 24, 8, 2, '#8f8fc0'); rrect(c, x - 12, y - h - 7, 14, 8, 2, '#dfe0f4'); ell(c, x, y - h - 7, 12, 4, '#f6f6ff'); } else ell(c, x + 1, y - h + 1, 6, 2.4, 'rgba(255,255,255,.7)', 0.6);
    ell(c, x - 7, y - 2, 6, 3, '#6fbf8f'); ell(c, x - 9, y - 4, 3.5, 2, '#b7eab0');
  },
  crystal(c, p, x, y, t) {
    if (!skAt(p)) return skCrystal(c, p, x, y, t);
    const [a, b, h] = [['#8fd4f6', '#3f78c4', '#e6fbff'], ['#c99af6', '#6a48b8', '#f7e8ff'], ['#ffbfe6', '#b9609f', '#fff0fb'], ['#a0ecc6', '#3f9a90', '#eafff4']][p.v % 4];
    c.save(); c.globalCompositeOperation = 'multiply'; ell(c, x + 14, y + 5, 21, 7, 'rgba(104,110,190,.6)', 0.24); c.restore(); skGlow(c, x, y - 16, 34 + Math.sin(t * 2 + p.v) * 3, a, 0.4);
    skShard(c, x + 1, y - 3, 6, 46, 3, a, b, h); skShard(c, x - 8, y, 5, 28, -7, a, b, h); skShard(c, x + 10, y + 1, 4.5, 24, 7, a, b, h); skShard(c, x - 1, y + 4, 3.6, 14, -1, a, b, h);
    if (Math.sin(t * 1.7 + p.v * 2) > 0.86) { line(c, x + 3, y - 53, x + 3, y - 45, '#fff', 1.2); line(c, x - 1, y - 49, x + 7, y - 49, '#fff', 1.2); }
  },
  sstone(c, p, x, y, t) {
    if (p.sid !== 'sky') return skStone0(c, p, x, y, t);
    const f = S ? S.flags : {}, calm = f.skyDone && !(f.stolen && !f.won), dead = f.stolen && !f.won, col = dead ? '#4a5270' : calm ? '#e2b4ff' : '#a878ff', pu = 1 + Math.sin(t * (calm ? 1.5 : 5)) * 0.08;
    c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(104,100,186,.62)'; c.beginPath(); c.moveTo(x - 16, y + 4); c.lineTo(x + 18, y - 4); c.lineTo(x + 66, y + 18); c.lineTo(x + 42, y + 24); c.closePath(); c.fill(); c.restore();
    rrect(c, x - 24, y - 8, 48, 14, 5, '#7674a8'); ell(c, x, y - 8, 24, 8, '#dfe0f3'); ell(c, x + 3, y - 7, 17, 5.4, '#a9aace');
    if (!dead) skGlow(c, x, y - 42, 62 * pu, col, 0.55);
    skShard(c, x, y - 10, 15, 72, -2, '#a9b8dc', '#55618f', '#eef4ff');
    c.lineCap = c.lineJoin = 'round'; for (const [o, cl, w] of [[1.2, 'rgba(30,26,80,.6)', 4.6], [0, col, 3.2], [-0.4, dead ? '#6f7894' : '#fff', 1.1]]) { c.strokeStyle = cl; c.lineWidth = w; c.beginPath(); c.moveTo(x - 8 + o, y - 24 + o); c.quadraticCurveTo(x - 3 + o, y - 52 + o, x + 7 + o, y - 56 + o); c.moveTo(x - 8 + o, y - 24 + o); c.quadraticCurveTo(x + 1 + o, y - 36 + o, x + 6 + o, y - 38 + o); c.moveTo(x - 8 + o, y - 24 + o); c.quadraticCurveTo(x + o, y - 25 + o, x + 4 + o, y - 23 + o); c.stroke(); }
    for (let i = 0; i < 4; i++) { const a = t * 0.7 + i * 1.571, X = x + Math.cos(a) * 30, Y = y - 44 + Math.sin(a) * 9 + Math.sin(t * 2 + i) * 2; if (Math.sin(a) > -0.2) { poly(c, [X, Y - 7, X - 3.4, Y, X, Y + 7], dead ? '#7d86a4' : '#eef2ff'); poly(c, [X, Y - 7, X + 3.4, Y, X, Y + 7], dead ? '#454c68' : '#8f86cc'); } }
  },
  altar(c, p, x, y, t) {
    const n = S ? S.frags || 0 : 0, has = S && S.tools.dawn;
    c.save(); c.globalCompositeOperation = 'multiply'; ell(c, x + 14, y + 8, 38, 12, 'rgba(60,56,130,.7)', 0.12); c.restore();
    const blk = (w, y0, h, a, b, d) => { const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, d); rrect(c, x - w, y0, w * 2, h, 2.5, g); };
    blk(33, y - 6, 12, '#a7b4da', '#6b7aa8', '#3c466e'); c.fillStyle = '#d3dcf6'; c.fillRect(x - 32, y - 8, 64, 3.4);
    blk(24, y - 22, 16, '#8e9cc8', '#5a6896', '#333c62'); for (let i = -1; i <= 1; i++) { rrect(c, x + i * 14 - 5, y - 20, 10, 12, 2, 'rgba(22,24,62,.4)'); line(c, x + i * 14 - 4, y - 9, x + i * 14 + 4, y - 9, 'rgba(214,224,255,.35)', 1); }
    blk(30, y - 30, 9, '#c6d1f0', '#8b99c6', '#525f8e'); rrect(c, x - 30, y - 38, 60, 10, 4, '#b3bfe4'); rrect(c, x - 29, y - 38, 58, 2, 1, '#eef2ff');
    for (let i = 0; i < 5; i++) { const X = x - 22 + i * 11; ell(c, X, y - 33, 4.2, 3, '#1e2342'); if (i < n) { skGlow(c, X, y - 34, 11, SK_STONES[i], 0.8); ell(c, X, y - 33.6, 3.2, 2.4, SK_STONES[i]); circ(c, X - 1, y - 34.4, 0.9, '#fff'); } else { c.strokeStyle = 'rgba(207,167,90,.8)'; c.lineWidth = 1; c.beginPath(); c.ellipse(X, y - 33, 4.4, 3.2, 0, 0, TAU); c.stroke(); } }
    if (n >= 5 && !has) { const b = Math.sin(t * 2) * 2; skGlow(c, x, y - 66 + b, 52, '#ffc878', 0.8); poly(c, [x - 4, y - 46 + b, x, y - 90 + b, x, y - 46 + b], '#fff0d0'); poly(c, [x + 4, y - 46 + b, x, y - 90 + b, x, y - 46 + b], '#f0a050'); rrect(c, x - 9, y - 48 + b, 18, 4, 1.5, '#cfa75a'); rrect(c, x - 1.8, y - 44 + b, 3.6, 8, 1, '#8a6a34'); }
  },
  zdoor(c, p, x, y, t) {
    if (p.look === 'stair' && !p.well) { // a stair of cut cloud-stone, each step a solid block
      c.save(); c.globalCompositeOperation = 'multiply'; ell(c, x + 16, y + 2, 32, 9, 'rgba(110,112,190,.55)', 0.16); c.restore(); skGlow(c, x, y - 44, 38 + Math.sin(t * 2) * 3, '#ffffff', 0.55);
      for (let i = 5; i >= 0; i--) { const w = 23 - i * 2, Y = y - 3 - i * 8.4; rrect(c, x - w, Y - 2, w * 2, 9, 2, '#8492c4'); c.fillStyle = '#6474ac'; c.fillRect(x + w * 0.4, Y + 1, w * 0.6, 6); rrect(c, x - w, Y - 5, w * 2, 6, 2, '#dfe8fb'); c.fillStyle = '#ffffff'; c.fillRect(x - w + 1, Y - 5, w * 2 - 6, 1.7); }
      return; }
    if (p.look === 'gate') { // black glass in a ring of horned stone
      const open = S && S.tools.dawn, vault = skAt(p) === 2;
      c.save(); c.globalCompositeOperation = 'multiply'; ell(c, x + 20, y + 5, 42, 12, 'rgba(50,40,110,.75)', 0.15); c.restore();
      skShard(c, x - 25, y + 3, 9, 74, 7, '#7c66ae', '#2a1d48', '#b9a4e6'); skShard(c, x + 25, y + 3, 9, 74, -7, '#4d3a78', '#170e2c', '#8a74ba');
      c.fillStyle = '#0a0616'; c.beginPath(); c.moveTo(x - 19, y + 3); c.lineTo(x - 17, y - 48); c.quadraticCurveTo(x, y - 76, x + 17, y - 48); c.lineTo(x + 19, y + 3); c.closePath(); c.fill();
      c.save(); c.clip(); const g = c.createLinearGradient(0, y - 66, 0, y + 3); if (open) { g.addColorStop(0, '#f0d8ff'); g.addColorStop(0.3, '#a85cf0'); g.addColorStop(1, '#2c1450'); } else { g.addColorStop(0, '#4a3a70'); g.addColorStop(0.5, '#1c1232'); g.addColorStop(1, '#0a0616'); } c.fillStyle = g; c.fillRect(x - 20, y - 78, 40, 82);
      if (open) { c.lineCap = 'round'; for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(255,236,255,' + (0.5 - i * 0.06) + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y - 30, 3 + i * 3.6, 6 + i * 5.6, 0, t * 1.4 + i, t * 1.4 + i + 2.4); c.stroke(); } } else { poly(c, [x - 15, y - 2, x - 13, y - 48, x - 6, y - 56, x - 3, y - 2], 'rgba(214,196,255,.17)'); poly(c, [x + 3, y - 2, x + 7, y - 40, x + 10, y - 40, x + 8, y - 2], 'rgba(214,196,255,.1)'); } c.restore();
      c.lineWidth = 3; c.strokeStyle = '#8a72bf'; c.beginPath(); c.moveTo(x - 17, y - 48); c.quadraticCurveTo(x, y - 76, x + 17, y - 48); c.stroke(); c.lineWidth = 1; c.strokeStyle = '#e6d6ff'; c.beginPath(); c.moveTo(x - 18, y - 49); c.quadraticCurveTo(x - 6, y - 68, x, y - 64); c.stroke();
      poly(c, [x - 7, y - 60, x, y - 84, x + 1, y - 58], '#b9a4e6'); poly(c, [x + 7, y - 60, x, y - 84, x - 1, y - 58], '#3a2860'); circ(c, x, y - 60, 4.5, '#120a22'); circ(c, x, y - 60, 3, open ? '#fff' : '#b46cff');
      return; }
    if (p.look === 'path' && skAt(p) === 2) { const b = Math.sin(t * 2.4) * 1.5; ell(c, x, y + 4, 24, 9, 'rgba(255,244,214,.13)'); poly(c, [x - 13, y - 3 + b, x, y + 9 + b, x + 13, y - 3 + b, x, y + 2 + b], '#ffe9b4'); poly(c, [x - 13, y - 3 + b, x, y + 2 + b, x, y + 4 + b], '#fff'); return; }
    return skDoor0(c, p, x, y, t);
  },
  throne(c, p, x, y, t) {
    const n = S ? S.stones || 0 : 0; y -= 15; // it stands on top of the dais
    c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(50,36,108,.7)'; c.beginPath(); c.moveTo(x - 22, y + 4); c.lineTo(x + 26, y - 6); c.lineTo(x + 58, y + 20); c.lineTo(x + 28, y + 24); c.closePath(); c.fill(); c.restore();
    skGlow(c, x, y - 70, 120 + Math.sin(t * 1.6) * 6, '#8f4cff', 0.42);
    skShard(c, x - 30, y - 2, 8, 92, -15, '#6f58a4', '#1c1234', '#ab94dc'); skShard(c, x + 30, y - 2, 8, 92, 15, '#4a3878', '#120a24', '#7e68b2'); skShard(c, x - 20, y - 4, 10, 124, -9, '#7a62b0', '#22163e', '#bfa8ee'); skShard(c, x + 20, y - 4, 10, 124, 9, '#54408a', '#150c2a', '#8c76c0'); skShard(c, x, y - 8, 14, 142, 0, '#8a70c4', '#2a1c4c', '#d4c0ff');
    const g = c.createLinearGradient(x - 20, 0, x + 20, 0); g.addColorStop(0, '#4a3872'); g.addColorStop(0.5, '#1e1236'); g.addColorStop(1, '#0a0516'); rrect(c, x - 17, y - 62, 34, 52, [12, 12, 2, 2], g); c.strokeStyle = 'rgba(206,180,255,.65)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - 17, y - 14); c.lineTo(x - 17, y - 50); c.quadraticCurveTo(x - 16, y - 62, x - 4, y - 62); c.stroke();
    circ(c, x, y - 46, 6 + Math.sin(t * 3), 'rgba(186,110,255,.5)'); poly(c, [x, y - 54, x - 5, y - 46, x, y - 38], '#ecd2ff'); poly(c, [x, y - 54, x + 5, y - 46, x, y - 38], '#8a48d0'); // the eye of the throne
    rrect(c, x - 21, y - 22, 42, 9, 3, '#8a74ba'); rrect(c, x - 21, y - 22, 42, 2, 1, '#e2d2ff'); rrect(c, x - 20, y - 14, 40, 17, 2, '#2c1e4c'); rrect(c, x - 20, y - 14, 14, 17, 2, '#4e3c7a');
    for (const s of [-1, 1]) { rrect(c, x + s * 23 - 5, y - 34, 10, 36, 3, s < 0 ? '#6a549c' : '#241842'); rrect(c, x + s * 23 - 6, y - 38, 12, 7, 3, s < 0 ? '#c0acea' : '#6a549c'); poly(c, [x + s * 23 - 5, y - 38, x + s * 25, y - 52, x + s * 23 + 5, y - 38], s < 0 ? '#a58fd6' : '#463470'); }
    SK_STONES.forEach((col, i) => { const a = Math.PI + (i + 0.5) * Math.PI / 5, lx = x + Math.cos(a) * 66, ly = y - 78 + Math.sin(a) * 74 + Math.sin(t * 2 + i) * 3; if (i >= n) { skGlow(c, lx, ly, 26 + Math.sin(t * 3 + i) * 2, col, 0.85); poly(c, [lx, ly - 10, lx - 6, ly, lx, ly + 10], '#ffffff'); poly(c, [lx, ly - 10, lx + 6, ly, lx, ly + 10], col); line(c, lx, ly - 10, lx, ly + 10, 'rgba(255,255,255,.8)', 1); } else { poly(c, [lx, ly - 8, lx - 5, ly, lx, ly + 8], '#54457a'); poly(c, [lx, ly - 8, lx + 5, ly, lx, ly + 8], '#241840'); } });
  },
});
// ---------- Vane ----------
/** The last fight: a towering figure in a torn mantle, lit from the upper left by the light he stole. */
drawVane = function (c, x, y, t, face, flash, stun, st) {
  const n = S ? S.stones || 0 : 0, up = st === 'windup' || st === 'swell', W1 = (v) => (flash ? '#ffffff' : v), sw = Math.sin(t * 2), rage = st === 'rage';
  c.save(); c.globalCompositeOperation = 'multiply'; ell(c, x + 14, y + 5, 34, 11, 'rgba(46,34,104,.75)', 0.2); c.restore();
  skGlow(c, x, y - 40, 84 + Math.sin(t * 4) * 4, up ? '#e03cff' : '#7a2cf0', up ? 0.7 : 0.45);
  c.save(); c.translate(x, y); c.scale(1.5 * face, 1.5); const L = face > 0; // light stays on the left whichever way he turns
  const grad = (a, m, d, w) => { if (flash) return '#fff'; const g = c.createLinearGradient(L ? -w : w, -50, L ? w : -w, -8); g.addColorStop(0, a); g.addColorStop(0.45, m); g.addColorStop(1, d); return g; };
  // dark fire at his back
  for (let i = 0; i < 7; i++) { const u = (i - 3) * 6.4, h = 38 + Math.sin(t * 5 + i * 2) * 8 + (3 - Math.abs(i - 3)) * 8 + (up ? 12 : 0), q = Math.sin(t * 4 + i) * 5; c.fillStyle = flash ? '#fff' : i % 2 ? 'rgba(150,70,240,.5)' : 'rgba(92,36,180,.55)'; c.beginPath(); c.moveTo(u - 7, -6); c.quadraticCurveTo(u - 9 + q, -h * 0.6, u + q * 1.4, -h - 12); c.quadraticCurveTo(u + 8 + q, -h * 0.5, u + 7, -6); c.fill(); }
  // mantle, with a torn hem that never stops moving
  c.fillStyle = grad('#6a50a4', '#1c1030', '#07030f', 22); c.beginPath(); c.moveTo(-9, -44); c.bezierCurveTo(-20, -36, -23 + sw, -16, -25 + sw * 1.5, 1);
  for (let i = 0; i <= 8; i++) { const u = -25 + i * 6.25, w = Math.sin(t * 3 + i * 1.7) * 1.8; c.lineTo(u + 1.5 + sw, (i % 2 ? -8 : 2) + w); } c.bezierCurveTo(23 + sw, -16, 20, -36, 9, -44); c.closePath(); c.fill();
  if (!flash) { c.lineCap = 'round'; for (const [a, b, al] of [[-15, -19, 0.55], [-8, -11, 0.4], [9, 13, 0.5], [15, 19, 0.6]]) { c.strokeStyle = 'rgba(8,3,20,' + al + ')'; c.lineWidth = 2; c.beginPath(); c.moveTo(a * 0.7, -36); c.quadraticCurveTo(a, -20, b + sw, -5); c.stroke(); } const s = L ? -1 : 1; c.strokeStyle = 'rgba(226,204,255,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(s * 11, -42); c.bezierCurveTo(s * 20, -35, s * 22.5 + sw, -16, s * 24 + sw * 1.5, -2); c.stroke(); }
  // robe, sash and the violet lining
  poly(c, [-8, -40, 8, -40, 10, -3, 3, -7, 0, -1, -4, -7, -10, -3], grad('#3c2a62', '#150b26', '#06030c', 10)); poly(c, [-2.2, -26, 2.2, -26, 4.4, -4, 0, -1, -4, -4], W1('#a01a6a')); poly(c, [-2.2, -26, 0, -26, 0, -1, -4, -4], W1('#ff5aa8'));
  rrect(c, -9, -28, 18, 4, 1.5, W1('#8a6a34')); rrect(c, -9, -28, 18, 1.3, 0.6, W1('#ffe0a0')); circ(c, 0, -26, 3, W1('#cfa75a')); circ(c, 0, -26, 1.7, W1('#2a1448'));
  // the five settings on his chest: lit while he still holds that Stone
  SK_STONES.forEach((col, i) => { const a = 0.45 + i * 0.56, X = Math.cos(a) * 6.4, Y = -40 + Math.sin(a) * 6.6; circ(c, X, Y, 1.9, W1('#cfa75a')); circ(c, X, Y, 1.2, W1(i < n ? '#170c2c' : col)); });
  // shoulders: layered plates with a rising spike
  for (const s of [-1, 1]) { const li = (s < 0) === L; poly(c, [s * 6, -46, s * 15, -47, s * 22, -38, s * 17, -34, s * 7, -38], W1(li ? '#5c4690' : '#2c1c48')); poly(c, [s * 6, -47, s * 13, -49, s * 19, -42, s * 7, -42], W1(li ? '#b8a0ea' : '#6a529c')); poly(c, [s * 12, -47, s * 24, -60, s * 19, -41], W1(li ? '#efe2ff' : '#8f76c4')); poly(c, [s * 15, -45, s * 24, -60, s * 19, -41], W1(li ? '#7a5cb8' : '#2c1c48')); line(c, s * 7, -42, s * 18.5, -41.6, W1(li ? '#ffe0a0' : '#cfa75a'), 1); }
  // hood and the splintered crown
  for (let i = -2; i <= 2; i++) { const h = 12 - Math.abs(i) * 2.6, b = Math.sin(t * 2.2 + i) * 1; poly(c, [i * 4.6 - 1.9, -60 + Math.abs(i) * 2.4 + b, i * 5.8, -62 - h + Math.abs(i) * 2.4 + b, i * 4.6, -58 + Math.abs(i) * 2.4 + b], W1('#e6d4ff')); poly(c, [i * 4.6 + 1.9, -60 + Math.abs(i) * 2.4 + b, i * 5.8, -62 - h + Math.abs(i) * 2.4 + b, i * 4.6, -58 + Math.abs(i) * 2.4 + b], W1('#7a48c0')); }
  c.fillStyle = grad('#7458b0', '#1c1130', '#08040f', 11); c.beginPath(); c.moveTo(-10, -42); c.bezierCurveTo(-13, -54, -7, -62, 0, -62); c.bezierCurveTo(7, -62, 13, -54, 10, -42); c.quadraticCurveTo(0, -37, -10, -42); c.fill();
  ell(c, 1, -48.6, 7.4, 8, W1('#020006')); const ey = stun ? '#ffe27a' : '#ff6ad0';
  if (!flash) { for (const u of [-2.2, 4.2]) { poly(c, [u - 2.6, -51.6, u + 2.4, -50.2, u + 1.4, -48.2, u - 2, -49], ey); circ(c, u + 0.2, -49.9, 0.9, '#fff'); } c.save(); c.globalCompositeOperation = 'lighter'; skGlow(c, 1, -50, 9, stun ? '#ffd860' : '#ff3cb4', 0.42); c.restore(); const s = L ? -1 : 1; c.strokeStyle = 'rgba(236,220,255,.85)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(s * 10.4, -44); c.bezierCurveTo(s * 12, -54, s * 7, -61, 0, -61.6); c.stroke(); }
  // the staff arm
  const lift = up ? -13 + Math.sin(t * 40) * 0.8 : Math.sin(t * 2) * 1; c.save(); c.translate(16, -22 + lift); c.rotate(up ? 0.16 : 0.05);
  line(c, 0, 24, 0, -36, W1('#1a0f2c'), 4); line(c, -0.7, 24, -0.7, -36, W1('#8d74bd'), 1.5); c.strokeStyle = W1('#cfa75a'); c.lineWidth = 2.6; c.beginPath(); c.arc(0, -44, 8.6, -0.6, 3.74); c.stroke(); c.strokeStyle = W1('#ffe9b4'); c.lineWidth = 0.9; c.beginPath(); c.arc(-0.5, -44.4, 9, 2.1, 3.74); c.stroke();
  skGlow(c, 0, -46, up ? 30 : 19, '#b45cff', 0.95); poly(c, [0, -55, -4.6, -46, 0, -37], W1('#f6e8ff')); poly(c, [0, -55, 4.6, -46, 0, -37], W1('#9a4ce8')); c.restore();
  poly(c, [6, -40, 13, -38, 19, -24 + lift, 13, -19 + lift, 7, -30], grad('#4c3874', '#24173c', '#0e081c', 18)); circ(c, 16, -22 + lift, 2.8, W1('#cbb8e8')); poly(c, [12, -21 + lift, 19, -26 + lift, 20, -19 + lift, 14, -16 + lift], W1('#6b54a0')); circ(c, 16.4, -20 + lift, 2.2, W1('#d8c8f0'));
  c.restore();
  if (stun) for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.571; circ(c, x + Math.cos(a) * 20, y - 92 + Math.sin(a) * 6, 2.6, '#ffe27a'); }
  else for (let i = 0; i < 5; i++) { const a = t * 0.9 + i * 1.257, X = x + Math.cos(a) * 39, Y = y - 34 + Math.sin(a) * 12; if (Math.sin(a) < 0 && i % 2) continue; poly(c, [X, Y - 6, X - 2.8, Y, X, Y + 6], '#c4a4f4'); poly(c, [X, Y - 6, X + 2.8, Y, X, Y + 6], '#3c2468'); }
};
SAGA_DRAW.vane = (c, e, x, y, t, sc, face) => {
  if (e.state === 'hide') { skGlow(c, x, y - 24, 46, '#8f3cff', 0.7); for (let i = 0; i < 9; i++) { const a = t * 3.4 + i * 0.7, r = 8 + i * 2.6; ell(c, x + Math.cos(a) * r, y - 24 + Math.sin(a) * r * 0.7, 5 - i * 0.3, 2.4, i % 2 ? 'rgba(206,150,255,.7)' : 'rgba(52,26,96,.85)', a + 1.571); } return; }
  drawVane(c, x, y - (e.air || 0), t, face, e.flash > 0, e.stun > 0, e.state);
};
SAGA_DRAW.shade = (c, e, x, y, t, sc, face, W1) => {
  const wob = Math.sin(t * 5) * 1.5, wind = e.state === 'windup'; c.save(); c.globalCompositeOperation = 'multiply'; ell(c, x + 7, y + 2, 18, 6, 'rgba(50,40,110,.6)', 0.2); c.restore(); c.translate(x, y); c.scale(sc * face, sc);
  const g = c.createLinearGradient(face > 0 ? -12 : 12, -30, face > 0 ? 12 : -12, -4); g.addColorStop(0, '#8a74bc'); g.addColorStop(0.4, '#3a2a5a'); g.addColorStop(1, '#120a22'); c.fillStyle = e.flash > 0 ? '#fff' : g;
  c.beginPath(); c.moveTo(-12, 1); c.quadraticCurveTo(-15 + wob, -20, -5, -31); c.quadraticCurveTo(-1, -38, 6, -37); c.quadraticCurveTo(3, -34, 6, -29); c.quadraticCurveTo(15 - wob, -18, 12, 1); for (let i = 4; i >= 0; i--) c.lineTo(-12 + i * 5.4 + 1, i % 2 ? 1 : -5 + Math.sin(t * 6 + i) * 1.5); c.closePath(); c.fill();
  ell(c, 1, -21, 6.6, 7, W1('#0a0514')); poly(c, [-4, -23.6, -0.4, -21.6, -3.6, -19.8], '#e4b0ff'); poly(c, [6.4, -23.6, 2.6, -21.6, 6, -19.8], '#e4b0ff'); skGlow(c, 1, -21, 10, '#b45cff', 0.5);
  line(c, 9, -13, wind ? 20 : 17, wind ? -30 : -6, W1('#43306a'), 4.5); line(c, wind ? 20 : 17, wind ? -30 : -6, wind ? 29 : 27, wind ? -39 : -9, W1('#d9b4ff'), 2.4);
};
/** Dark fire coming down where a strike lands (called from sagaGroundFx). */
function skVaneStrike(c, s, k) {
  const g = c.createLinearGradient(0, s.y - 320, 0, s.y); g.addColorStop(0, 'rgba(150,60,255,0)'); g.addColorStop(1, 'rgba(178,96,255,' + 0.85 * k + ')'); c.fillStyle = g; const w = 20 * (0.5 + k * 0.5);
  c.beginPath(); c.moveTo(s.x - w * 0.6, s.y - 320); c.lineTo(s.x + w * 0.6, s.y - 320); c.lineTo(s.x + w, s.y); c.ellipse(s.x, s.y, w, w * 0.45, 0, 0, Math.PI); c.closePath(); c.fill(); const h = c.createLinearGradient(0, s.y - 260, 0, s.y); h.addColorStop(0, 'rgba(255,255,255,0)'); h.addColorStop(1, 'rgba(255,240,255,' + 0.95 * k + ')'); c.fillStyle = h; c.fillRect(s.x - w * 0.3, s.y - 260, w * 0.6, 262);
  skGlow(c, s.x, s.y, s.r * 1.25, '#a850ff', k); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3, r = s.r * (1.1 - k * 0.4); line(c, s.x + Math.cos(a) * r * 0.4, s.y + Math.sin(a) * r * 0.3, s.x + Math.cos(a) * r, s.y + Math.sin(a) * r * 0.75, 'rgba(230,190,255,' + k + ')', 2.4); }
}
/** Light and motion laid on the ground each frame. Kept to a handful of glows. */
function skFx(c, tx0, ty0, tx1, ty1, t) {
  if (Game.mode !== 'play') return;
  const x0 = tx0 * TILE, x1 = tx1 * TILE, y0 = ty0 * TILE, y1 = ty1 * TILE, a = skAt(P), see = (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
  if (a === 1) SkyB.draw(c, see, t);
  if (a === 1) for (const [fx, , y1] of SkY.falls || []) { // water leaving an island: a long fall that turns to mist
    const X = fx * TILE + 16, Y = (y1 + 1) * TILE; if (!see(X, Y, 200)) continue; const g = c.createLinearGradient(0, Y, 0, Y + 210); g.addColorStop(0, 'rgba(120,206,244,.95)'); g.addColorStop(0.25, 'rgba(206,240,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(X - 9, Y - 6); c.quadraticCurveTo(X - 10, Y + 90, X - 20, Y + 210); c.lineTo(X + 20, Y + 210); c.quadraticCurveTo(X + 10, Y + 90, X + 9, Y - 6); c.fill();
    c.lineCap = 'round'; for (let k = 0; k < 10; k++) { const p = (t * (0.7 + (k % 3) * 0.16) + k * 0.37) % 1, u = (k - 4.5) * (1.7 + p * 2.2); line(c, X + u, Y + p * 180, X + u * 1.06, Y + p * 180 + 16, 'rgba(255,255,255,' + (0.85 * (1 - p)).toFixed(2) + ')', 1.7); }
    ell(c, X, Y - 5, 10, 3, 'rgba(255,255,255,.85)'); for (let k = 0; k < 4; k++) { const p = (t * 0.22 + k / 4) % 1; circ(c, X + Math.sin(k * 5 + t * 0.6) * 12, Y + 120 + p * 90, 10 + p * 16, 'rgba(255,255,255,' + (0.2 * Math.sin(p * Math.PI)).toFixed(3) + ')'); }
  }
  if (a === 3 && see(ARENA[0], ARENA[1], 230)) {
    const [X, Y] = ARENA, boss = Game.boss && Game.boss.type === 'vane' ? Game.boss : null, rage = boss && boss.hp < boss.maxHp / 2, n = S.stones || 0;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineWidth = 15; c.strokeStyle = 'rgba(150,70,240,' + ((boss ? 0.2 : 0.1) + Math.sin(t * (rage ? 6 : 2)) * (boss ? 0.08 : 0.04)).toFixed(3) + ')'; c.beginPath(); c.arc(X, Y, 158, 0, TAU); c.stroke();
    if (boss) { c.lineWidth = 3; c.strokeStyle = rage ? 'rgba(255,120,220,.6)' : 'rgba(214,160,255,.45)'; for (let i = 0; i < 5; i++) { const q = t * (rage ? 0.9 : 0.4) + i * 1.257; c.beginPath(); c.arc(X, Y, 141, q, q + 0.5); c.stroke(); c.beginPath(); c.arc(X, Y, 176, -q, -q + 0.4); c.stroke(); } }
    SK_STONES.forEach((col, i) => { if (i >= n) skGlow(c, X + Math.cos(SK_SOCK(i)) * 118, Y + Math.sin(SK_SOCK(i)) * 118, 34 + Math.sin(t * 2 + i) * 3, col, 0.6); }); c.restore();
  }
  if (a === 3) for (const s of shots) if (!s.friendly && see(s.x, s.y, 20)) { skGlow(c, s.x, s.y, 22, '#a850ff', 0.9); circ(c, s.x, s.y, 5, '#3a1466'); }
}

/** The storm front: the light goes, rain drives across, and now and then the whole sky blinks. */
function skStorm(x0, y0, vw, vh) {
  const g = groundAtPx(P.x, P.y); if (g === G.GRASS || g === G.STONE) SkY.stormTo = skT(Math.floor(P.x / TILE), Math.floor(P.y / TILE)) === TH.STORM ? 1 : 0; const m = SkY.storm = lerp(SkY.storm || 0, SkY.stormTo || 0, 0.02); if (m < 0.02) return;
  const t = Game.time, u = t % 5.3; ctx.fillStyle = 'rgba(26,26,86,' + (0.3 * m).toFixed(3) + ')'; ctx.fillRect(x0, y0, vw, vh);
  ctx.strokeStyle = 'rgba(206,220,255,' + (0.42 * m).toFixed(3) + ')'; ctx.lineWidth = 1.1; ctx.beginPath(); const n = Math.round(vw * vh / 5200), w = Saga.gust ? Saga.windDir * 14 : -5; for (let i = 0; i < n; i++) { const X = x0 + hash2(i, 1, 761) * (vw + 60) - 30, k = (hash2(i, 2, 761) + t * (1.5 + hash2(i, 3, 761) * 0.6)) % 1, Y = y0 - 20 + k * (vh + 40); ctx.moveTo(X + w * k * 3, Y); ctx.lineTo(X + w * k * 3 + w * 0.7, Y + 13); } ctx.stroke();
  if (u < 0.22) { ctx.fillStyle = 'rgba(226,232,255,' + (0.26 * m * (1 - u / 0.22)).toFixed(3) + ')'; ctx.fillRect(x0, y0, vw, vh); }
}

// ---------- Hooks ----------
{
  const gw = genWorld; genWorld = function () { gw(); skTiers(); SkY.g = null; SkY.lamps = null; };
  const gc = getChunk; getChunk = function (cx, cy) {
    if (cy < 20) return gc(cx, cy);
    const n = S ? S.stones || 0 : 0; if (n !== SkY.stones) { SkY.stones = n; for (const k of [...chunks.keys()]) if (+k.split(',')[1] >= 25 && +k.split(',')[1] < 34) chunks.delete(k); } // the Hollow wakes as Stones come free
    if (SkY.due) { SkY.due = 0; const a = skAt(P); if (a & 1) skDrawBack(ctx, a); } // the first chunk of a frame: the backdrop goes down before it
    const key = cx + ',' + cy, old = chunks.get(key); if (old) return old;
    const c4 = [[cx * CH, cy * CH], [(cx + 1) * CH - 1, cy * CH], [cx * CH, (cy + 1) * CH - 1], [(cx + 1) * CH - 1, (cy + 1) * CH - 1]], all = Object.values(SK_AREAS).flat(); let cv;
    if (c4.every(([x, y]) => all.some((r) => skIn(x, y, r)))) { cv = document.createElement('canvas'); cv.width = cv.height = CH * TILE * CH_RES; if (chunks.size > 47) chunks.delete(chunks.keys().next().value); chunks.set(key, cv); } else cv = gc(cx, cy); // chunks wholly inside these lands skip the plain tile pass
    skChunk(cv, cx, cy); return cv;
  };
  const bs = buildSprites; buildSprites = function () {
    bs(); Spr.bio = Spr.bio || {}; const tall = (kind, F) => { const list = []; for (let v = 0; v < 4; v++) { const [cv, c] = skCv(104, 76); c.scale(2, 2); const T = skTufts(kind), rnd = mulberry(40 + v); for (let k = 0; k < 9; k++) skTuft(c, T, 15 + rnd() * 22, 20 + k * 1.5, 1 + Math.floor(k / 3) + (rnd() > 0.6 ? 1 : 0), Math.floor(rnd() * 14), 1.05 + rnd() * 0.35); for (let k = 0; k < 3; k++) { const x = 14 + rnd() * 24, y = 7 + rnd() * 9; for (let m = 0; m < 5; m++) circ(c, x + Math.cos(m * 1.257) * 2, y + Math.sin(m * 1.257) * 1.7, 1.4, F[v]); circ(c, x, y, 1.1, '#f2a03c'); } list.push({ cv, w: 52, h: 38, ax: 26, ay: 33 }); } return list; };
    Spr.bio[B.SKY] = Object.assign(Spr.bio[B.SKY] || {}, { [O.TALLGRASS]: tall('sky', ['#ffd3ec', '#ffffff', '#fff2a0', '#cfe6ff']), [O.FERN]: tall('garden', SKLOOK[1].f), [O.REED]: tall('gold', SKLOOK[3].f), [O.DRYBUSH]: tall('storm', SKLOOK[4].f) });
  };
  const uv = updateVeil; updateVeil = function (dt) { SkY.due = Game.mode === 'play' && Game.dbgBack !== 0 ? 1 : 0; return uv(dt); };
  const ahead = () => { // paint the next chunks before the hero gets there, one at a time, so walking never stutters
    if (Game.mode !== 'play' || !skAt(P)) return; const cs = CH * TILE, hw = Game.vw / Game.cam.scale / 2, hh = Game.vh / Game.cam.scale / 2, px = Game.cam.x + P.fx * (P.moving ? 150 : 60), py = Game.cam.y + P.fy * (P.moving ? 150 : 60);
    for (let y = Math.floor((py - hh) / cs); y <= Math.floor((py + hh) / cs); y++) for (let x = Math.floor((px - hw) / cs); x <= Math.floor((px + hw) / cs); x++) if (((y >= 20 && y < 34) || (y >= 65 && y < 85)) && x >= 0 && x < 22 && !chunks.has(x + ',' + y)) { getChunk(x, y); return; }
  };
  const sg = sagaGroundFx; sagaGroundFx = function (c, a, b, d, e, t) { sg(c, a, b, d, e, t); skFx(c, a, b, d, e, t); if ((SkY.tick = (SkY.tick || 0) + 1) % 6 === 0) ahead(); };
  // From inside the Vault nothing beyond its rock can be seen (the sky and the Hollow lie next to it on the map).
  const lm = labMask; labMask = function (c, x0, y0, vw, vh) {
    lm(c, x0, y0, vw, vh); if (Game.mode !== 'play' || skAt(P) !== 2) return;
    const a = 84 * TILE, b = 136 * TILE, d = 208 * TILE; c.fillStyle = '#161a2b'; if (x0 < a) c.fillRect(x0 - 2, y0 - 2, a - x0 + 2, vh + 4); if (x0 + vw > b) c.fillRect(b, y0 - 2, x0 + vw - b + 2, vh + 4); if (y0 + vh > d) c.fillRect(x0 - 2, d, vw + 4, y0 + vh - d + 2);
  };
  // Lamps, Stones and crystals push the dark back, then add their own colour.
  const dl = drawLight; drawLight = function (x0, y0, s) {
    const a = Game.mode === 'play' ? skAt(P) : 0; if (!a) return dl(x0, y0, s);
    const beams = (x, y, w, h, al) => { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al; ctx.drawImage(skBack().rays, x, y, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
    const grade = (hi, lo) => { const w = Game.vw / Game.cam.scale, h = Game.vh / Game.cam.scale, g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h); g.addColorStop(0, hi); g.addColorStop(0.5, hi.replace(/[^,]+\)$/, '0)')); g.addColorStop(0.5, lo.replace(/[^,]+\)$/, '0)')); g.addColorStop(1, lo); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h); }; // warm toward the light, cool away from it
    if (a === 1) { dl(x0, y0, s); grade('rgba(255,220,120,.1)', 'rgba(20,26,120,.24)'); const vw = Game.vw / Game.cam.scale, vh = Game.vh / Game.cam.scale, day = 1 - nightAmount() * 0.75; ctx.save(); ctx.transform(1, 0, -0.62, 1, 0.62 * (y0 + vh * 0.5), 0); beams(x0 - vw * 0.2 + Math.sin(Game.time * 0.1) * 24, y0 - 6, vw * 1.3, vh * 1.05, (0.36 + Math.sin(Game.time * 0.5) * 0.05) * day * (1 - (SkY.storm || 0) * 0.8)); ctx.restore(); skStorm(x0, y0, vw, vh); return; }
    const x1 = x0 + Game.vw / Game.cam.scale, y1 = y0 + Game.vh / Game.cam.scale, t = Game.time, L = [], n = S.stones || 0, see = (x, y) => x > x0 - 130 && x < x1 + 130 && y > y0 - 130 && y < y1 + 130;
    if (a === 2) { for (const l of skLamps()) if (see(l.x, l.y)) L.push([l.x, l.y + 6, 84 * l.r, l.col, 0.42]); if (see(110.5 * TILE, 197 * TILE)) L.push([110.5 * TILE, 200 * TILE, 110, '#8fb4ff', 0.12]); }
    if (a === 3) { if (see(ARENA[0], ARENA[1])) { L.push([ARENA[0], ARENA[1] - 196, 120, '#8f4cff', 0.3]); L.push([ARENA[0], ARENA[1], 190, '#6a3cc8', 0.1]); for (const d of [-110, 110]) L.push([ARENA[0] + d, ARENA[1] + 20, 120, '#6a3cc8', 0.07]); } for (const e of creatures) if (e.type === 'vane' && !e.dead) L.push([e.x, e.y + 2, 74, '#a050ff', 0.16]); }
    const k = L.length; for (const l of L) W.props.push({ kind: 'stone', x: l[0], y: l[1] + 26 });
    dl(x0, y0, s); W.props.length -= k;
    grade(a === 2 ? 'rgba(255,214,140,.07)' : 'rgba(190,110,255,.09)', a === 2 ? 'rgba(6,8,40,.34)' : 'rgba(6,0,30,.36)');
    ctx.globalCompositeOperation = 'lighter'; for (const l of L) skGlow(ctx, l[0], l[1], l[2] * (1 + Math.sin(t * 2.3 + l[0]) * 0.03), l[3], l[4]); ctx.globalCompositeOperation = 'source-over';
    if (a === 2) for (const [bx, by, w] of [[110.5, 202.4, 200], [93, 185.4, 170], [110.5, 177.6, 200], [128.5, 185.6, 170], [128.5, 199.4, 170]]) if (see(bx * TILE, by * TILE - 60)) { ctx.save(); const X = bx * TILE, Y = by * TILE; ctx.transform(1, 0, -0.34, 1, 0.34 * Y, 0); beams(X - w / 2, Y - 190, w, 205, (bx === 110.5 ? 0.42 : 0.6) + Math.sin(t * 0.7 + bx) * 0.05); ctx.restore(); } // old light finds its way down through the roof
  };
  const dp = drawProp; drawProp = function (c, p) { // in the Vault the writing is cut into the wall itself
    if (p.kind !== 'sign' || skAt(p) !== 2) return dp(c, p); const { x } = p, y = p.y + 9;
    rrect(c, x - 14, y - 27, 30, 24, 3, 'rgba(14,14,46,.55)'); rrect(c, x - 16, y - 30, 31, 25, 3, '#cfa75a'); rrect(c, x - 16, y - 30, 31, 1.8, 1, '#ffe9b4'); rrect(c, x - 13.5, y - 27.5, 26, 20, 2, '#dfe6fa'); c.fillStyle = 'rgba(60,66,120,.25)'; c.fillRect(x + 6, y - 27.5, 6.5, 20); for (let i = 0; i < 4; i++) line(c, x - 10, y - 24 + i * 4.4, x + (i % 2 ? 4 : 8), y - 24 + i * 4.4, '#4a5688', 1.5);
  };
  // Height counts in the sky as it does on the ground: no blows, shots or bites up a cliff.
  const lvl = (x, y) => { const i = ti(clamp(Math.floor(x / TILE), 0, MAP_W - 1), clamp(Math.floor(y / TILE), 0, MAP_H - 1)); return [W.lv[i], W.lv[i] + (W.face[i] ? 1 : 0)]; };
  const sky = (x, y) => skInSky(Math.floor(x / TILE), Math.floor(y / TILE));
  const ch = lvCanHit; lvCanHit = function (ax, ay, bx, by) { if (!W.lv || !sky(ax, ay) || !sky(bx, by)) return ch(ax, ay, bx, by); const a = lvl(ax, ay), b = lvl(bx, by); return a[1] >= b[0] && a[0] <= b[1]; };
  const ls = lvShots; lvShots = function () { ls(); if (W.lv) for (const s of shots) if (sky(s.x, s.y)) { const top = lvl(s.x, s.y)[1]; if (s.lv === undefined) s.lv = top; else if (top > s.lv) { s.life = 0; burst(s.x, s.y, '#c2bed8', 3, 40); } } };
  const hp = hurtPlayer; hurtPlayer = function (dmg, fx, fy) { if (fx !== undefined && W.lv && sky(fx, fy) && sky(P.x, P.y) && lvl(fx, fy)[1] < lvl(P.x, P.y)[0]) return false; return hp(dmg, fx, fy); };
}

// ---------- The Crystal Sentry: a tall crystal afloat in a broken ring of cloud-stone, with one great lens ----------
// Front: the lens, and the ring closed round it. Back: the ring is open and a raw pink crystal shows. (e.fa is the way it faces.)
ART_FOES.sentry = (c, e) => ART_FOES.frame(c, e, { sh: [12.5, 4.8, 0.3], flip: false, R: 44 }, (q, t) => {
  const fa = e.fa === undefined ? 0.85 : e.fa, dx = Math.cos(fa), dy = Math.sin(fa), bob = Math.sin(t * 2.6) * 1.5, y0 = -9 + bob;
  const w = e.atk === 'windup' ? clamp(e.atkT, 0, 1) : 0, beam = e.atk === 'strike' ? 1 : 0, rec = e.atk === 'recover', hot = Math.max(w, beam), dim = rec ? 0.55 : 1;
  const glow = (x, y, r, col, a) => skGlow(q, x, y, r, col, a), parts2 = [];
  const add = (z, fn) => parts2.push([z, fn]);
  // crumbs of stone hanging under it
  for (let i = 0; i < 3; i++) { const a = t * 0.9 + i * 2.1, x = Math.cos(a) * 6, y = y0 + 9 + Math.sin(a) * 2.2 + i % 2; poly(q, [x - 2, y, x, y - 1.8, x + 2, y - 0.4, x + 0.6, y + 2], '#6f6aa0'); poly(q, [x - 2, y, x, y - 1.8, x + 0.4, y], '#d9d6ee'); }
  // the crystal in the middle: it fills with light from the bottom while it charges
  add(0, () => {
    const h = 27, X = 0, Y = y0 + 5, W = 7.4; glow(X, Y - 14, 19 + hot * 9, '#8fe4ff', (0.3 + hot * 0.6) * dim);
    poly(q, [X, Y - h - 1.4, X + W + 1.2, Y - h * 0.6, X + W + 1, Y - 4, X, Y + 6.4, X - W - 1, Y - 4, X - W - 1.2, Y - h * 0.6], '#1e2a66');
    poly(q, [X, Y - h, X - W, Y - h * 0.6, X - W, Y - 4, X - 1.4, Y - 1.6, X - 1.4, Y - h * 0.5], rec ? '#7fa6c8' : '#8fdcf6'); poly(q, [X, Y - h, X + W, Y - h * 0.6, X + W, Y - 4, X - 1.4, Y - 1.6, X - 1.4, Y - h * 0.5], rec ? '#41598e' : '#4a83cc');
    poly(q, [X, Y - h, X - W, Y - h * 0.6, X - 1.4, Y - h * 0.5], rec ? '#c8dcea' : '#f2ffff'); poly(q, [X - W, Y - 4, X - 1.4, Y - 1.6, X, Y + 5], '#5a8fc8'); poly(q, [X + W, Y - 4, X - 1.4, Y - 1.6, X, Y + 5], '#2b4488');
    if (hot) { q.save(); q.globalAlpha = 0.85; const u = Y + 5 - (h + 5) * hot; q.beginPath(); q.moveTo(X, Y - h); q.lineTo(X + W, Y - h * 0.6); q.lineTo(X + W, Y - 4); q.lineTo(X, Y + 5); q.lineTo(X - W, Y - 4); q.lineTo(X - W, Y - h * 0.6); q.closePath(); q.clip(); q.fillStyle = beam ? '#ffffff' : 'rgba(236,255,255,.8)'; q.fillRect(X - 10, u, 20, 40); q.restore(); }
    line(q, X, Y - h, X - 1.4, Y - h * 0.5, 'rgba(255,255,255,.9)', 0.9); line(q, X - 1.4, Y - h * 0.5, X - 1.4, Y - 1.6, 'rgba(255,255,255,.5)', 0.8);
  });
  // the raw back: pink shards, always glowing a little
  add(-dy * 0.9, () => { const X = -dx * 9.4, Y = y0 + 2 - dy * 5.6, g = 0.55 + Math.sin(t * 4) * 0.12 + (rec ? 0.35 : 0); glow(X, Y - 3, 12, '#ff6ab4', g);
    for (const [a, h, l] of [[-3.4, 8, -2.4], [3.2, 9, 2], [0, 13, -0.4]]) { const x = X + a; poly(q, [x - 2.9, Y + 3, x - 2.6 + l * 0.4, Y - h * 0.6, x + l, Y - h, x + 2.7 + l * 0.4, Y - h * 0.5, x + 2.6, Y + 3.2, x, Y + 4.4], '#5e1a56'); poly(q, [x - 2.1, Y + 2.6, x - 1.8 + l * 0.4, Y - h * 0.55, x + l, Y - h + 1, x + 0.2, Y + 3], '#ffa6d6'); poly(q, [x + 0.2, Y + 3, x + l, Y - h + 1, x + 2 + l * 0.4, Y - h * 0.45, x + 1.9, Y + 2.6], '#e0559c'); } });
  // the ring: seven blocks, closed to the front and open behind
  for (const k of [-3, -2, -1, 1, 2, 3]) { const sp = 0.6 + (hot ? hot * 0.05 : 0) - (rec ? 0.05 : 0), a = fa + k * sp, X = Math.cos(a) * 14.6, Z = Math.sin(a), Y = y0 + 2 + Z * 8.8 + Math.sin(t * 2.6 + k) * 0.6, wd = 3.1 + Math.abs(Z) * 2.2, ht = 7.4 - Math.abs(k) * 0.7, li = clamp(0.62 - Math.cos(a) * 0.38 - Z * 0.12, 0, 1);
    add(Z, () => { const top = skRGB([176, 172, 212], [255, 255, 255], li), fc = skRGB([92, 86, 142], [206, 202, 232], li * 0.9), sd = skRGB([70, 64, 120], [150, 146, 192], li);
      poly(q, [X - wd - 1, Y - ht - 1.6, X, Y - ht - 3.4, X + wd + 1, Y - ht - 1.6, X + wd + 0.9, Y + 2.6, X, Y + 4.4, X - wd - 0.9, Y + 2.6], '#352f66'); poly(q, [X - wd, Y - ht - 0.8, X + 0.4, Y - ht + 0.8, X + 0.4, Y + 3.4, X - wd, Y + 2], fc); poly(q, [X + 0.4, Y - ht + 0.8, X + wd, Y - ht - 0.8, X + wd, Y + 2, X + 0.4, Y + 3.4], sd); poly(q, [X - wd, Y - ht - 0.8, X, Y - ht - 2.6, X + wd, Y - ht - 0.8, X + 0.4, Y - ht + 0.8], top);
      if (Math.abs(k) === 2) { line(q, X - wd + 1, Y - ht * 0.35, X + 0.2, Y - ht * 0.35 + 1, hot ? '#eaffff' : '#d9ab4e', 1.3); } }); }
  // the lens, right where the beam leaves it
  add(dy + 0.35, () => { const X = dx * 13, Y = -8 + dy * 11 + bob * 0.4, rx = 8 * (0.46 + 0.54 * Math.abs(dy)), ry = 8 * (0.86 + 0.14 * Math.abs(dy)), tl = -dx * dy * 0.35, away = dy < -0.3;
    ell(q, X, Y, rx + 2.2, ry + 2.2, '#352f66', tl); ell(q, X - 0.3, Y - 0.4, rx + 1.4, ry + 1.4, '#a8762c', tl); ell(q, X - 0.7, Y - 0.9, rx + 0.7, ry + 0.7, '#ffdc84', tl);
    if (away) { ell(q, X, Y, rx - 0.4, ry - 0.4, '#8f8abd', tl); ell(q, X - 1, Y - 1.2, rx - 2, ry - 2.2, '#cfcce6', tl); if (hot) glow(X, Y - 6, 10 + hot * 8, '#c8f6ff', hot); return; }
    ell(q, X, Y, rx - 0.5, ry - 0.5, '#16265e', tl); ell(q, X, Y + 0.6, rx - 1.3, ry - 1.5, rec ? '#46648e' : '#3f9ad8', tl); ell(q, X, Y + 1.6, (rx - 1.3) * 0.8, (ry - 1.5) * 0.66, rec ? '#7f9cba' : '#a6ecff', tl);
    const p = 1.5 + hot * 3.6; ell(q, X, Y, p * rx / 8 + 0.6, p + 1.4, rec ? '#2a3a66' : hot ? '#ffffff' : '#0e1a48', tl);
    if (hot) glow(X, Y, 11 + hot * 9, '#c8f6ff', 0.4 + hot * 0.6); ell(q, X - rx * 0.36, Y - ry * 0.46, rx * 0.26, ry * 0.18, 'rgba(255,255,255,.95)', -0.5); });
  parts2.sort((a, b) => a[0] - b[0]).forEach((v) => v[1]());
});
CREATURES.sentry.note = 'A crystal that floats inside a ring of cloud stone. Its front stops every blow and arrow. It gathers light, then fires a long beam. It turns slowly, so get behind it and hit the pink crystal.';
{ // its own hint when a blow glances off, in place of the one about crab shells
  let who = null; const dc = damageCreature; damageCreature = function (c, dmg, dx, dy) { who = c; try { return dc(c, dmg, dx, dy); } finally { who = null; } };
  const to = tipOnce; tipOnce = function (id, msg) { return id === 'crab' && who && who.type === 'sentry' ? to('sentryback', 'The stone ring stops every hit from the front. Go round it and hit the pink crystal at the back.') : to(id, msg); };
}
