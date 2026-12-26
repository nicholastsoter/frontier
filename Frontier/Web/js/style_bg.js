'use strict';
/* style_bg.js: paints the backdrops at the edge of each world: snowy ranges, mesas, forest ridges, mangrove
   shallows and sea cliffs, in layers that fade into mist. borders.js decides where they go and keeps the finished
   pieces in Veil.chunks, so nothing here runs every frame except the few drifting wisps in bdDrift. */

// hi: sunlit edges, lit: faces to the upper left, mid, dark: faces to the lower right, deep: cracks. base/far: the ground near and far.
// mist: what distance does to colour: each layer back is deeper, bluer and softer. fog: the paler vapour where a road runs out.
const BD = {
  mount: { hi: '#ffffff', lit: '#c9d6ea', mid: '#8ea3c6', dark: '#56709f', deep: '#344b7a', snow: '#fbfcff', snowSh: '#a3b8de', base: '#a9bcda', far: '#7f98c4', mist: '#6785b8', fog: '#c3d4ea' },
  desert: { hi: '#ffe9b4', lit: '#f2b877', mid: '#cd7f52', dark: '#9a4f3a', deep: '#64322e', base: '#dfa95f', far: '#c4865e', mist: '#8f5f70', fog: '#e9bd92' },
  swamp: { hi: '#c9dc74', lit: '#7fa957', mid: '#3f7553', dark: '#214b45', deep: '#122f33', base: '#2f625e', far: '#24535a', mist: '#1c434f', fog: '#6d9a95' },
  forest: { hi: '#dcec6c', lit: '#8fbf43', mid: '#3f8345', dark: '#1c5144', deep: '#0f3336', base: '#3f7d3d', far: '#215249', mist: '#183f4c', fog: '#71a08f' },
  coast: { hi: '#fff6dc', lit: '#ecd9b2', mid: '#b9a283', dark: '#7f6f66', deep: '#4a4448', top: '#b9d94f', topSh: '#4f9147', base: '#cdbb7f', far: '#2f86b4', mist: '#4a86ae', fog: '#a9d0de' },
};
const bdHex = {}, bdRgb = (h) => bdHex[h] || (bdHex[h] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const bdMix = (a, b, k) => { const p = bdRgb(a), q = bdRgb(b); return 'rgb(' + p.map((v, i) => Math.round(lerp(v, q[i], k))).join(',') + ')'; };
const bdA = (h, a) => 'rgba(' + bdRgb(h).join(',') + ',' + a.toFixed(3) + ')';
/** A soft patch like lvSoft, but stamped from one small picture per colour, which is much quicker. col is an rgba() string. */
const bdSofts = {};
function bdSoft(c, x, y, rx, ry, col) {
  const i = col.lastIndexOf(','), rgb = col.slice(0, i), a = parseFloat(col.slice(i + 1)); let s = bdSofts[rgb];
  if (!s) { s = bdSofts[rgb] = document.createElement('canvas'); s.width = s.height = 64; lvSoft(s.getContext('2d'), 32, 32, 25, 25, rgb + ',1)'); }
  c.globalAlpha = a; c.drawImage(s, x - rx * 1.28, y - ry * 1.28, rx * 2.56, ry * 2.56); c.globalAlpha = 1;
}
const bdHaze = (d) => { const k = clamp((d - 1.2) / 9.5, 0, 1); return k * (1.45 - 0.55 * k); }; // how much mist lies between you and something d tiles in

// ---------- Where the backdrop lies ----------
const Bd = { src: null, d: {}, puff: null };
/** The bare rock walls along the borders and the rim of the map belong to the backdrop too. */
const bdBand = (x, y) => gAt(x, y) === G.CLIFF && (x < 3 || y < 9 || (y < 10 && x > 137) || y >= 112 || (x >= 93 && x <= 97) || (x >= 133 && x <= 137) || ((y === 61 || y === 91) && x > 92 && x < 138))
  && !(mesaAt(x, y) && gAt(x, y + 1) !== G.CLIFF && y < 60 && y > 0); // the finished cliff faces under the northern range stay as they are
const bdIn = (r, x, y) => !inMap(x, y) || y >= OVER_H || !regionSees(r, x, y) || bdBand(x, y);
/** Distance in tiles from the open land to every tile of a world's backdrop. */
function bdField(r) {
  if (Bd.src !== W.ground) { Bd.src = W.ground; Bd.d = {}; }
  if (Bd.d[r]) return Bd.d[r];
  const w = MAP_W, h = OVER_H, f = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f[y * w + x] = bdIn(r, x, y) ? 99 : 0;
  const go = (i, x, y, X, Y, k) => { if (X >= 0 && Y >= 0 && X < w && Y < h && f[Y * w + X] + k < f[i]) f[i] = f[Y * w + X] + k; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; go(i, x, y, x - 1, y, 1); go(i, x, y, x, y - 1, 1); go(i, x, y, x - 1, y - 1, 1.41); go(i, x, y, x + 1, y - 1, 1.41); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; go(i, x, y, x + 1, y, 1); go(i, x, y, x, y + 1, 1); go(i, x, y, x + 1, y + 1, 1.41); go(i, x, y, x - 1, y + 1, 1.41); }
  return (Bd.d[r] = f);
}
/** The same distance at any point (in tiles), smooth between tiles; 0 or less is open land. */
function bdDist(f, x, y) {
  x = clamp(x - 0.5, 0, MAP_W - 1.001); y = clamp(y - 0.5, 0, OVER_H - 1.001);
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, i = yi * MAP_W + xi;
  return (f[i] * (1 - u) + f[i + 1] * u) * (1 - v) + (f[i + MAP_W] * (1 - u) + f[i + MAP_W + 1] * u) * v - 0.5;
}
/** Which land shows at a point of world r's backdrop. The seams between lands wander, so they never line up with the grid. */
function bdTheme(r, x, y, d) {
  const n = (vnoise(x * 0.35, y * 0.35, 311) - 0.5) * 5, X = x + n * 0.5, Y = y + n;
  if (r === 'mount' && d < (y > 61 && x > 97 && x < 133 ? 5.4 : 3.7) + n * 0.5 && y > 9) return 'mount'; // your own foothills run on before the next land begins
  if (r === 'coast' && x > 137) return 'coast';
  if (y < 9 && x < 136) return 'mount';
  if (x < 4) return Y < 71 ? 'forest' : 'desert';
  if (r === 'home' || r === 'ridge') return x > 92 ? (Y < 61 ? 'mount' : 'swamp') : y < 9 ? 'mount' : 'desert';
  if (r === 'desert') return y > 111 && x < 134 ? 'desert' : x > 132 ? 'coast' : x > 92 ? 'swamp' : X > 58 ? 'swamp' : 'forest';
  if (r === 'coast') return Y < 61 ? 'mount' : Y < 91 ? 'swamp' : 'desert';
  if (x > 132) return 'coast';
  if (x < 98) return Y < 71 ? 'forest' : 'desert';
  return r === 'mount' ? 'swamp' : y < 70 ? 'mount' : 'desert';
}

// ---------- Things that stand in it. X, Y: the middle of the foot, in pixels; m: 0 crisp .. 1 lost in mist ----------
function bdPath(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); }
const bdFill = (c, p, col) => { bdPath(c, p); c.fillStyle = col; c.fill(); };
/** Mist gathers at the foot of whatever shape is given. */
function bdFoot(c, p, Y, h, T, a) {
  const g = c.createLinearGradient(0, Y - h, 0, Y + 2); g.addColorStop(0, bdA(T.mist, 0)); g.addColorStop(1, bdA(T.mist, a));
  bdPath(c, p); c.fillStyle = g; c.fill();
}
/** A pine in stacked tiers with ragged hems: a sunlit left flank, a cool dark right one and a visible trunk. */
function bdPine(c, x, y, s, T, m, snow, warm) {
  const D = bdMix(warm ? '#7a3a2a' : '#12403f', T.mist, m), M = bdMix(warm ? '#b9622f' : snow ? '#2c6a62' : '#2f7348', T.mist, m), L = bdMix(warm ? '#f0a350' : snow ? '#5f9c80' : '#a5c94a', T.mist, m), N = s > 17 ? 4 : 3, st = 0.8 / N;
  c.fillStyle = bdMix('#5a3b2e', T.mist, m); c.fillRect(x - s * 0.06, y - s * 0.18, s * 0.13, s * 0.2);
  for (let k = 0; k < N; k++) {
    const by = y - s * (0.13 + k * st), w = s * 0.37 * (1 - k / (N + 0.6)), t = by - s * (st + 0.17), hem = s * 0.05;
    c.fillStyle = M; c.beginPath(); c.moveTo(x, t); c.lineTo(x - w, by + hem * 0.4); c.lineTo(x - w * 0.62, by - hem * 0.3); c.lineTo(x - w * 0.42, by + hem * 1.3); c.lineTo(x - w * 0.12, by + hem * 0.1); c.lineTo(x + w * 0.1, by + hem * 1.5); c.lineTo(x + w * 0.2, by); c.fill();
    c.fillStyle = D; c.beginPath(); c.moveTo(x, t); c.lineTo(x + w * 0.02, by + hem * 0.6); c.lineTo(x + w * 0.1, by + hem * 1.5); c.lineTo(x + w * 0.38, by + hem * 0.1); c.lineTo(x + w * 0.56, by + hem * 1.1); c.lineTo(x + w * 0.7, by - hem * 0.2); c.lineTo(x + w, by + hem * 0.3); c.fill();
    c.fillStyle = L; c.beginPath(); c.moveTo(x - w * 0.06, t + s * 0.05); c.lineTo(x - w * 0.92, by + hem * 0.2); c.lineTo(x - w * 0.6, by - hem * 0.7); c.lineTo(x - w * 0.42, by + hem * 0.4); c.lineTo(x - w * 0.26, by - hem * 2.2); c.fill();
    if (snow) { c.fillStyle = bdMix('#f6faff', T.mist, m * 0.9); c.beginPath(); c.moveTo(x, t); c.lineTo(x - w * 0.62, by - hem * 2); c.lineTo(x - w * 0.34, by - hem * 1.9); c.lineTo(x - w * 0.16, by - hem * 3.4); c.lineTo(x + w * 0.14, by - hem * 3); c.fill(); }
  }
}
/** Blades of grass in a clump: dark at the root, light at the tip. */
function bdTuft(c, x, y, s, rn, T, m) {
  const D = bdMix(T.mid, T.mist, m), L = bdMix(T.top || T.lit, T.mist, m), H = bdMix(T.hi, T.mist, m);
  for (let k = 0; k < 7; k++) { const bx = x + (k - 3) * s * 0.17, l = s * (0.5 + rn() * 0.6), lean = (k - 3) * s * 0.09; c.fillStyle = k % 3 === 0 ? D : k % 3 === 1 ? L : H; c.beginPath(); c.moveTo(bx - s * 0.08, y); c.lineTo(bx + lean, y - l); c.lineTo(bx + s * 0.08, y); c.fill(); }
}
function bdMountain(c, X, Y, w, h, rn, T, m, sub) {
  const q = (col, k = 1) => bdMix(col, T.mist, clamp(m * k, 0, 1));
  if (!sub && w > 34) { // shoulders behind the main peak
    const s = rn() < 0.5 ? -1 : 1;
    bdMountain(c, X + s * w * (0.42 + rn() * 0.12), Y - 1, w * 0.52, h * (0.5 + rn() * 0.2), rn, T, clamp(m + 0.07, 0, 1), 1);
    if (rn() < 0.6) bdMountain(c, X - s * w * (0.5 + rn() * 0.1), Y - 1, w * 0.45, h * (0.36 + rn() * 0.16), rn, T, clamp(m + 0.04, 0, 1), 1);
  }
  const n = 7, L = [], R = [], S = [], ax = X + (rn() - 0.5) * w * 0.3, bend = 0.72 + rn() * 0.35;
  for (let i = 0; i <= n; i++) {
    const t = i / n, j = i && i < n ? 1 : 0, y = Y - h * (1 - t);
    L.push([ax - (ax - X + w) * Math.pow(t, bend + 0.16) + (rn() - 0.5) * w * 0.12 * j, y + (rn() - 0.5) * h * 0.07 * j]);
    R.push([ax + (X + w - ax) * Math.pow(t, bend) + (rn() - 0.5) * w * 0.12 * j, y + (rn() - 0.5) * h * 0.07 * j]);
    S.push([ax + (i % 2 ? 1 : -0.6) * w * 0.075 * j * (0.6 + rn()) + t * w * 0.14, y]);
  }
  const all = L.concat(R.slice().reverse());
  bdFill(c, L.concat(S.slice().reverse()), q(T.lit));
  bdFill(c, S.concat(R.slice().reverse()), q(T.dark));
  // spurs: each side is broken into smaller faces that turn toward and away from the light
  for (let i = 1; i < n - 1; i++) {
    const e = Math.min(n, i + 2 + (rn() < 0.4 ? 1 : 0)), f = 0.35 + rn() * 0.4;
    const lx = lerp(S[i][0], L[i][0], f), l2 = lerp(S[e][0], L[e][0], f + 0.12), ly = S[i][1] + h * 0.03;
    bdFill(c, [[lx, ly], [l2, S[e][1]], [lerp(S[e][0], L[e][0], f - 0.26), S[e][1] - h * 0.02], [lerp(lx, S[i][0], 0.45), ly + h * 0.09]], q(i % 2 ? T.mid : '#a9bbdb'));
    const g = 0.3 + rn() * 0.4, rx = lerp(S[i][0], R[i][0], g), r2 = lerp(S[e][0], R[e][0], g - 0.1);
    bdFill(c, [[rx, ly], [r2, S[e][1]], [lerp(S[e][0], R[e][0], g - 0.3), S[e][1] - h * 0.03], [lerp(rx, S[i][0], 0.5), ly + h * 0.08]], q(T.mid));
    if (rn() < 0.7) bdFill(c, [[rx, ly], [r2, S[e][1]], [lerp(S[e][0], R[e][0], g + 0.14), S[e][1]]], q('#435b8c'));
  }
  // snow: a ragged cap, then tongues of it lying in the gullies
  const sl = 2 + Math.floor(rn() * 2.7), sn = (A, k0) => { const o = []; for (let i = 0; i <= sl; i++) o.push(A[i]); const N = 5; for (let k = 0; k <= N; k++) { const t = k / N; o.push([lerp(A[sl][0], S[sl][0], t) + (k && k < N ? (rn() - 0.5) * w * 0.05 : 0), lerp(A[sl][1], S[sl][1], t) + (k % 2 ? 1 : -1) * h * (0.045 + rn() * 0.06) * k0]); } for (let i = sl; i >= 0; i--) o.push(S[i]); return o; };
  bdFill(c, sn(R, 1), q(T.snowSh)); bdFill(c, sn(L, 1.2), q(T.snow));
  for (let k = 0; k < 7; k++) {
    const i = Math.min(n - 1, sl + Math.floor(rn() * (n - sl))), left = rn() < 0.6, A = left ? L : R, f = 0.12 + rn() * 0.7, x0 = lerp(S[i][0], A[i][0], f), y0 = S[i][1] - h * rn() * 0.08, dx = (A[n][0] - ax) * 0.13 * (0.4 + f), l = h * (0.1 + rn() * 0.13), ww = w * (0.025 + rn() * 0.035);
    bdFill(c, [[x0 - ww * 0.4, y0], [x0 + ww, y0 - 1], [x0 + dx + ww * 0.7, y0 + l * 0.7], [x0 + dx, y0 + l]], left ? q(T.snow) : q(T.snowSh));
  }
  c.lineCap = 'round'; // scratches of stone along the fall of the slope
  c.strokeStyle = bdA(T.deep, 0.34 * (1 - m)); c.lineWidth = 0.9; c.beginPath();
  for (let k = 0; k < w / 4; k++) { const i = 2 + Math.floor(rn() * (n - 2)), A = rn() < 0.45 ? L : R, f = rn() * 0.9, x0 = lerp(S[i][0], A[i][0], f), l = 3 + rn() * h * 0.07; c.moveTo(x0, S[i][1]); c.lineTo(x0 + (A[n][0] - ax) / h * l * 0.6, S[i][1] + l); }
  c.stroke();
  c.strokeStyle = bdA('#ffffff', 0.85 * (1 - m * 0.7)); c.lineWidth = 1.3; c.beginPath(); L.slice(0, 5).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
  if (!sub) bdFoot(c, all, Y, h * 0.55, T, 0.34 + m * 0.5);
}
/** Table rock: a lit cap seen a little from above and a tall banded wall that turns from light to shade. Also sea cliffs and stacks. */
function bdMesa(c, X, Y, w, h, rn, T, m, o = {}) {
  const q = (col) => bdMix(col, T.mist, m), cap = Math.min(w * 0.34, h * 0.3) * (0.7 + rn() * 0.3), ty = Y - h + cap;
  const n = Math.max(5, Math.round(w / 6)), F = [], B = [], K = [], tw = w * (o.stack ? 0.8 : 0.74);
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = Math.PI * (1 - t), jx = i && i < n ? (rn() - 0.5) * w * 0.1 : 0, bulge = Math.sin(a);
    F.push([X + Math.cos(a) * tw + jx, ty + bulge * cap * 0.55 + (rn() - 0.5) * 3]);
    K.push([X + Math.cos(a) * tw - jx, ty - bulge * cap * 0.75 + (rn() - 0.5) * 3]);
    B.push([X + Math.cos(a) * w + jx, Y - (1 - bulge) * h * 0.1 + (rn() - 0.5) * 2]);
  }
  for (let i = 0; i < n; i++) { // the wall, one upright face at a time
    const t = (i + 0.5) / n + (rn() - 0.5) * 0.24, col = t < 0.3 ? T.lit : t < 0.58 ? T.mid : t < 0.82 ? T.dark : bdMixHex(T.dark, T.deep, 0.45);
    bdFill(c, [F[i], [F[i + 1][0] + 0.6, F[i + 1][1]], [B[i + 1][0] + 0.6, B[i + 1][1]], B[i]], q(col));
  }
  const wall = F.concat(B.slice().reverse());
  c.save(); bdPath(c, wall); c.clip();
  for (let k = 0; k < 6; k++) { // bands of harder and softer stone
    const f = 0.12 + k * 0.15 + rn() * 0.06, th = h * (0.02 + rn() * 0.04);
    c.beginPath(); for (let i = 0; i <= n; i++) { const x = lerp(F[i][0], B[i][0], f), y = lerp(F[i][1], B[i][1], f); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.strokeStyle = k % 2 ? bdA(T.hi, 0.36 * (1 - m)) : bdA(T.deep, 0.3 * (1 - m)); c.lineWidth = Math.max(1, th); c.stroke();
  }
  c.strokeStyle = bdA(T.deep, 0.5 * (1 - m)); c.lineWidth = 1.2; c.beginPath();
  for (let i = 1; i < n; i++) if (rn() < 0.65) { const e = 0.3 + rn() * 0.6; c.moveTo(F[i][0], F[i][1] + 2); c.lineTo(lerp(F[i][0], B[i][0], e), lerp(F[i][1], B[i][1], e)); }
  c.stroke();
  // fallen stone heaped against the foot
  if (!o.sea) for (let k = 0; k < w / 7; k++) { const a = rn(), bx = X - w + a * 2 * w, r = 3 + rn() * h * 0.09, by = Y + 1 - (1 - Math.sin(a * Math.PI)) * h * 0.1; bdFill(c, [[bx - r * 1.5, by], [bx - r * 0.2, by - r * 1.5], [bx + r * 1.6, by]], q(a < 0.5 ? T.lit : T.mid)); }
  c.restore();
  const top = K.concat(F.slice().reverse()), g = c.createLinearGradient(X - tw, 0, X + tw, 0);
  g.addColorStop(0, q(T.top || T.hi)); g.addColorStop(1, q(T.topSh || bdMixHex(T.lit, T.hi, 0.35)));
  bdPath(c, top); c.fillStyle = g; c.fill();
  if (T.top) for (let i = 1; i < n; i++) ell(c, F[i][0], F[i][1] + 1, 5, 3.4, q(i / n < 0.5 ? T.top : T.topSh)); // turf hangs over the edge
  c.strokeStyle = bdA(T.hi, 0.9 * (1 - m)); c.lineWidth = 1.4; c.beginPath(); F.slice(0, Math.ceil(n * 0.7)).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
  if (o.tier && w > 30) bdMesa(c, X - w * 0.12, ty + cap * 0.1, w * (0.3 + rn() * 0.14), h * (0.34 + rn() * 0.2), rn, T, m, { sea: 1 });
  bdFoot(c, wall, Y, h * 0.5, T, (o.sea ? 0.12 : 0.26) + m * 0.5);
  if (o.surf) for (let k = 0; k < 3; k++) { c.strokeStyle = 'rgba(255,255,255,' + (0.85 - k * 0.25) * (1 - m * 0.6) + ')'; c.lineWidth = 2.4 - k * 0.6; c.beginPath(); c.ellipse(X, Y - h * 0.04, w * (1.04 + k * 0.16), h * 0.09 + k * 3.4, 0, k ? 0.3 + rn() * 0.3 : 0.05, k ? 2.7 + rn() * 0.3 : 3.09); c.stroke(); }
}
const bdMixHex = (a, b, k) => '#' + bdRgb(a).map((v, i) => Math.round(lerp(v, bdRgb(b)[i], k)).toString(16).padStart(2, '0')).join('');
function bdDune(c, X, Y, w, h, rn, T, m) {
  const px = X + (rn() - 0.3) * w * 0.4, py = Y - h;
  c.fillStyle = bdMix('#f4d08a', T.mist, m); c.beginPath(); c.moveTo(X - w, Y); c.bezierCurveTo(X - w * 0.5, Y - h * 0.2, px - w * 0.3, py, px, py); c.bezierCurveTo(px + w * 0.3, py + h * 0.25, X + w * 0.6, Y - h * 0.1, X + w, Y); c.quadraticCurveTo(X, Y + h * 0.3, X - w, Y); c.fill();
  c.fillStyle = bdMix('#cf9553', T.mist, m); c.beginPath(); c.moveTo(px, py); c.bezierCurveTo(px + w * 0.3, py + h * 0.25, X + w * 0.6, Y - h * 0.1, X + w, Y); c.quadraticCurveTo(X + w * 0.4, Y + h * 0.18, px + w * 0.02, Y + h * 0.1); c.bezierCurveTo(px + w * 0.22, Y - h * 0.3, px - w * 0.12, py + h * 0.5, px, py); c.fill();
  c.strokeStyle = bdA('#fff0c8', 0.8 * (1 - m)); c.lineWidth = 1.3; c.beginPath(); c.moveTo(px, py); c.bezierCurveTo(px - w * 0.12, py + h * 0.5, px + w * 0.22, Y - h * 0.3, px + w * 0.02, Y + h * 0.1); c.stroke();
}
/** A rounded crown of leaves: dark underneath, lit from the upper left. */
function bdCrown(c, x, y, rx, ry, rn, T, m, warm) {
  const q = (col) => bdMix(col, T.mist, m), B = []; for (let k = 0; k < 7; k++) { const a = k * 0.9 + rn(), e = k ? 0.62 : 0; B.push([x + Math.cos(a) * rx * e, y + Math.sin(a) * ry * e, rx * (0.42 + rn() * 0.16)]); }
  const lay = (dx, dy, s, col) => { c.fillStyle = q(col); c.beginPath(); for (const [u, v, r] of B) { c.moveTo(u + dx + r * s, v + dy); c.ellipse(u + dx, v + dy, r * s, r * s * (ry / rx) * 1.1, 0, 0, TAU); } c.fill(); };
  lay(rx * 0.06, ry * 0.16, 1, warm ? '#7d4a2b' : T.dark); lay(-rx * 0.03, -ry * 0.02, 0.92, warm ? '#b8703a' : T.mid); lay(-rx * 0.13, -ry * 0.18, 0.62, warm ? '#dc9a4e' : T.lit);
  c.fillStyle = bdA(warm ? '#f2c572' : T.hi, 0.62 * (1 - m)); c.beginPath(); for (const [u, v, r] of B) if (u < x + rx * 0.35 && v < y + ry * 0.3) { c.moveTo(u - r * 0.1, v - r * 0.5); c.ellipse(u - r * 0.36, v - r * 0.5, r * 0.34, r * 0.17, -0.5, 0, TAU); } c.fill();
}
/** A wooded hill: crowns and pines stacked up its slope, so a row of them reads as a treeline. */
function bdWood(c, X, Y, w, h, rn, T, m) {
  c.fillStyle = bdMix(T.deep, T.mist, m); c.beginPath(); c.moveTo(X - w, Y); c.bezierCurveTo(X - w * 0.8, Y - h * 0.7, X - w * 0.3, Y - h * 0.8, X, Y - h * 0.8); c.bezierCurveTo(X + w * 0.4, Y - h * 0.8, X + w * 0.8, Y - h * 0.5, X + w, Y); c.fill();
  const rows = h > 50 ? 4 : 3, s = clamp(w * 0.42, 15, 30);
  for (let j = rows - 1; j >= 0; j--) {
    const f = j / rows, half = w * Math.sqrt(1 - f * f) * 0.86, y = Y - h * 0.72 * f, n = Math.max(2, Math.round(half * 2 / (s * 0.62)));
    for (let i = 0; i <= n; i++) {
      const x = X - half + (i / n) * half * 2 + (rn() - 0.5) * s * 0.4, yy = y - Math.sin((i / n) * Math.PI) * h * 0.08 + rn() * 3, warm = rn() < 0.09, mm = clamp(m + f * 0.13, 0, 1);
      if (rn() < 0.52) bdPine(c, x, yy + 2, s * (1.15 + rn() * 0.5), T, mm, false, warm);
      else { c.fillStyle = bdMix('#4a3630', T.mist, mm); c.fillRect(x - 1.5, yy - s * 0.4, 3, s * 0.44); bdCrown(c, x, yy - s * 0.62, s * 0.42, s * 0.38, rn, T, mm, warm); }
    }
  }
}
function bdMangrove(c, X, Y, w, h, rn, T, m) {
  const q = (col) => bdMix(col, T.mist, m), cy = Y - h * 0.7;
  ell(c, X + w * 0.1, Y + 1, w * 1.05, h * 0.1, bdA('#17393b', 0.5 * (1 - m))); // dark water under the roots, with a glint
  c.strokeStyle = 'rgba(214,244,238,' + (0.55 * (1 - m)).toFixed(3) + ')'; c.lineWidth = 1.2; c.beginPath(); for (let k = 0; k < 3; k++) { const gx = X - w * 0.8 + rn() * w * 1.4, gy = Y + 2 + rn() * h * 0.09; c.moveTo(gx, gy); c.lineTo(gx + 5 + rn() * 9, gy); } c.stroke();
  c.lineCap = 'round';
  for (let k = 0; k < 7; k++) { const e = (k - 3) / 3 + (rn() - 0.5) * 0.12, ex = X + e * w * 0.62; c.strokeStyle = q(e < -0.1 ? '#8a6450' : '#563c38'); c.lineWidth = Math.max(1.4, w * 0.045); c.beginPath(); c.moveTo(X + e * w * 0.1, cy + h * 0.2); c.bezierCurveTo(X + e * w * 0.2, Y - h * 0.32, ex, Y - h * 0.34, ex + e * 3, Y + rn() * 2); c.stroke(); }
  c.strokeStyle = q('#6b4b40'); c.lineWidth = Math.max(2.4, w * 0.12); c.beginPath(); c.moveTo(X, Y - h * 0.3); c.lineTo(X, cy); c.stroke();
  bdCrown(c, X - w * 0.45, cy + h * 0.05, w * 0.5, h * 0.2, rn, T, m); bdCrown(c, X + w * 0.45, cy + h * 0.03, w * 0.52, h * 0.2, rn, T, m); bdCrown(c, X, cy - h * 0.08, w * 0.62, h * 0.24, rn, T, m);
  c.strokeStyle = q('#7f9f78'); c.lineWidth = 1.3; c.beginPath(); for (let k = 0; k < 8; k++) { const mx = X + (rn() - 0.5) * w * 1.6, l = h * (0.08 + rn() * 0.16); c.moveTo(mx, cy + h * 0.15); c.quadraticCurveTo(mx + 2, cy + h * 0.15 + l * 0.5, mx - 1, cy + h * 0.15 + l); } c.stroke();
}
function bdSnag(c, X, Y, h, rn, T, m) { // a dead tree
  c.lineCap = 'round'; const q = bdMix('#5b4a48', T.mist, m), l = bdMix('#a08d80', T.mist, m), s = rn() < 0.5 ? -1 : 1;
  for (const [col, w, o] of [[q, 4, 0], [l, 1.2, -1.2]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X + o, Y); c.quadraticCurveTo(X + s * 3 + o, Y - h * 0.5, X + o, Y - h); c.moveTo(X + s + o, Y - h * 0.5); c.lineTo(X + s * h * 0.28 + o, Y - h * 0.78); c.moveTo(X + o, Y - h * 0.68); c.lineTo(X - s * h * 0.22 + o, Y - h * 0.92); c.stroke(); }
}
/** A crag at the foot of the slope: the first step up from the open land. */
function bdCrag(c, X, Y, w, h, rn, P_, cap) {
  const a = X - w * (0.1 + rn() * 0.3), j = () => (rn() - 0.5) * w * 0.2, t = Y - h;
  const L = [X - w, Y], L2 = [X - w * 0.86 + j() * 0.4, Y - h * (0.5 + rn() * 0.2)], A = [a, t], A2 = [X + w * (0.3 + rn() * 0.2), t + h * (0.08 + rn() * 0.14)], R2 = [X + w * 0.88, Y - h * (0.36 + rn() * 0.2)], R = [X + w, Y], M = [X - w * 0.1 + j(), Y - h * 0.44], F = [X - w * 0.16 + j(), Y + h * 0.05], G_ = [X + w * 0.42, Y - h * 0.5], H = [X + w * 0.5, Y + h * 0.03];
  ell(c, X + w * 0.4, Y + 1, w * 1.1, h * 0.17, 'rgba(' + P_.ink + ',.3)');
  bdFill(c, [L, L2, A, M, F], P_.top); bdFill(c, [M, G_, H, F], P_.mid); bdFill(c, [G_, R2, R, H], P_.dark); bdFill(c, [A, A2, G_, M], bdMixHex(P_.top, P_.mid, 0.45)); bdFill(c, [A2, R2, G_], bdMixHex(P_.mid, P_.dark, 0.6));
  bdFill(c, [L2, A, [lerp(a, M[0], 0.5), lerp(t, M[1], 0.42)], [lerp(L2[0], M[0], 0.3), L2[1] + h * 0.06]], cap ? cap[0] : P_.hi);
  if (cap) bdFill(c, [A, A2, [lerp(A2[0], G_[0], 0.5), lerp(A2[1], G_[1], 0.45)], [lerp(a, M[0], 0.6), lerp(t, M[1], 0.5)]], cap[1]);
  c.strokeStyle = 'rgba(' + P_.ink + ',.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(M[0], M[1]); c.lineTo(F[0], F[1]); c.moveTo(G_[0], G_[1]); c.lineTo(H[0], H[1]); c.moveTo(lerp(L[0], M[0], 0.5), Y - h * 0.3); c.lineTo(lerp(L[0], M[0], 0.62), Y - h * 0.1); c.stroke();
}
const bdCap = (R) => (R === ICEPAL ? ['#ffffff', '#cfdcf0'] : R === ROCKPAL ? ['#a6d75c', '#6fae48'] : R === SWAMPPAL ? ['#93b67c', '#5f8a62'] : null);
const bdLandPal = { mount: ICEPAL, desert: MESAPAL, swamp: SWAMPPAL, forest: ROCKPAL, coast: SHOREPAL };
const bdEdgePal = (r, x, y) => (r === 'coast' || (x > 137 && r !== 'mount') ? SHOREPAL : r === 'mount' || y < 9 ? ICEPAL : r === 'swamp' ? SWAMPPAL : r === 'desert' ? MESAPAL : r === 'home' && x > 58 && y > 9 ? SWAMPPAL : ROCKPAL);

/** Where the land ends on its south side you look over a brow: a tall rock face going down into the mist. */
function bdBrow(c, r, f, x, y) {
  const P_ = bdEdgePal(r, x, y), px = x * TILE, py = y * TILE; let deep = 0; while (deep < 3 && bdIn(r, x, y + deep)) deep++;
  // columns of uneven width that run on across the tiles: a column's edge sits at (id + jitter) * 21 px
  const bw = 21, ex = (i) => (i + (hash2(i, y, 320) - 0.5) * 0.8) * bw, H = (i) => Math.min(deep * TILE - 4, 46 + vnoise(i * 0.4, y, 322) * 26 + hash2(i, y, 321) * 8);
  c.save(); c.beginPath(); c.rect(px - 0.3, py, TILE + 0.8, deep * TILE); c.clip();
  for (let i = Math.floor(px / bw) - 1; i <= Math.ceil((px + TILE) / bw) + 1; i++) {
    const u = hash2(i, y, 323), v = hash2(i, y, 324), a = ex(i), b = ex(i + 1) + 0.6, h = H(i), h2 = H(i + 1), t = lerp(0.3, 0.7, u), mx = lerp(a, b, t), y1 = py + h * (0.3 + v * 0.2), y2 = py + h * (0.62 + u * 0.16), m2 = mx + (v - 0.5) * 9;
    const A = u < 0.5 ? P_.top : bdMixHex(P_.top, P_.mid, 0.5), B_ = u < 0.35 ? P_.mid : P_.dark;
    bdFill(c, [[a, py], [mx, py], [m2, y1], [mx + 1, py + h], [a, py + h]], A);
    bdFill(c, [[mx, py], [b, py], [b, py + h2], [mx + 1, py + h], [m2, y1]], B_);
    bdFill(c, [[a, y1 - 5], [m2, y1], [mx, y2], [a, y2 - 7]], bdMixHex(P_.mid, P_.top, 0.3 + v * 0.3)); // smaller planes, broken across the column
    bdFill(c, [[m2, y1], [b, y1 + 4 - v * 9], [b, y2 + 3], [mx, y2]], bdMixHex(P_.dark, v < 0.5 ? P_.mid : P_.deep, 0.35));
    if (v < 0.6) bdFill(c, [[a + 1, y1 - 7], [m2, y1 - 2], [m2 - 1, y1 + 2], [a + 1, y1 - 3]], P_.hi);
    else line(c, m2, y2 - 1, b, y2 + 2, 'rgba(' + P_.ink + ',.4)', 1.3);
    line(c, b, py + 4, b, py + h2, 'rgba(' + P_.ink + ',.42)', 1.4);
  }
  c.restore();
  const g = c.createLinearGradient(0, py, 0, py + 74); g.addColorStop(0, 'rgba(' + P_.ink + ',.34)'); g.addColorStop(0.2, 'rgba(' + P_.ink + ',0)'); g.addColorStop(0.5, 'rgba(' + P_.ink + ',.2)'); g.addColorStop(0.72, 'rgba(' + P_.ink + ',.12)'); g.addColorStop(1, 'rgba(' + P_.ink + ',0)');
  c.fillStyle = g; c.fillRect(px, py, TILE + 0.5, Math.min(deep * TILE, 74));
  if (deep > 2) { const T = BD[bdTheme(r, x + 0.5, y + 2, 2.5)]; bdSoft(c, px + 16, py + 66 + hash2(x, y, 325) * 8, 30, 15, bdA(bdMixHex(T.base, T.mist, 0.6), 0.7)); } // its foot is lost in mist
}
function bdLip(c, r, x, y) { // snow, turf or sand curling over the brow
  const P_ = bdEdgePal(r, x, y), px = x * TILE, py = y * TILE, cap = bdCap(P_), g = gAt(x, y - 1), wet = g === G.DEEP || g === G.SHALLOW, col = cap ? cap[0] : P_ === MESAPAL ? '#efcf86' : '#f0dfae';
  if (wet) { // a broken line of stones holds the water in
    c.fillStyle = 'rgba(' + P_.ink + ',.45)'; c.fillRect(px, py - 1, TILE + 0.5, 4);
    for (let k = 0; k < 3; k++) { const id = x * 3 + k, u = hash2(id, y, 331), v = hash2(id, y, 334); if (u > 0.2) bdCrag(c, px + 5 + k * 10.7 + (v - 0.5) * 6, py + 4 + v * 3, 5 + u * 7, 5 + u * v * 13, mulberry(id), P_, u > 0.75 ? cap : null); }
    return;
  }
  const bumps = (fn) => { c.beginPath(); for (let k = -1; k < 4; k++) { const id = x * 3 + k, u = hash2(id, y, 330), v = hash2(id, y, 332), bx = (id + 0.5 + (v - 0.5) * 0.7) * 10.67; fn(bx, py + vnoise(id * 0.35, y, 333) * 11 - 4, 6 + u * 5, 4 + u * 6); } c.fill(); };
  c.fillStyle = 'rgba(' + P_.ink + ',.32)'; bumps((X, Y, a, b) => { c.moveTo(X + a, Y + 4); c.ellipse(X + 1, Y + 4, a, b, 0, 0, TAU); });
  c.fillStyle = bdLandCol(x, y - 1) || bdLandCol(x - 1, y - 1) || col; bumps((X, Y, a, b) => { c.rect(X - a, py - 3, a * 2, Math.max(0, Y - py + 3)); c.moveTo(X + a, Y); c.ellipse(X, Y, a, b, 0, 0, TAU); });
  c.fillStyle = bdA(cap ? cap[1] : P_.mid, 0.4); bumps((X, Y, a, b) => { c.moveTo(X + a * 0.8, Y + b * 0.5); c.ellipse(X, Y + b * 0.5, a * 0.8, b * 0.42, 0, 0, Math.PI); }); // the underside of each fold is in shade
  if (cap === null) return; c.fillStyle = bdA(cap[0], 0.5); bumps((X, Y, a) => { c.moveTo(X, Y - 3); c.ellipse(X - 3, Y - 3, a * 0.7, 1.6, -0.15, 0, TAU); });
}
/** The colour of the open ground, so an overhang is the same stuff as the land it hangs from. */
function bdLandCol(x, y) { const g = gAt(x, y); return g === G.SNOW || g === G.GRASS || g === G.SAND || g === G.FOREST || g === G.MARSH ? landColor(x, y) : null; }

// ---------- One finished piece ----------
function* bdPaint(c, r, cx, cy) { // stops for breath between items, so a piece can be painted over several frames
  const f = bdField(r), R = REGIONS[r], x0 = cx * CH, y0 = cy * CH, x1 = x0 + CH, y1 = y0 + CH;
  const X0 = x0 * TILE, Y0 = y0 * TILE, X1 = x1 * TILE, Y1 = y1 * TILE;
  const dAt = (x, y) => bdDist(f, x, y), inn = (x, y) => bdIn(r, x, y), eAt = (x, y) => { let e = 99; for (const q of R.exits) e = Math.min(e, dist(x, y, q[0], q[1])); return e; };
  // 1. the ground it all stands on, painted small and scaled up so it stays smooth
  const N = 34, lo = document.createElement('canvas'); lo.width = lo.height = N; const lc = lo.getContext('2d'), im = lc.createImageData(N, N), memo = {};
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + (i - 0.5) / 4, y = y0 + (j - 0.5) / 4, d = dAt(x, y), m = bdHaze(d + 1.2), fg = clamp(1.5 - eAt(x, y) / 2.6, 0, 0.85), nz = fbm(x * 0.5, y * 0.9, 340) - 0.5;
    let a = 0, b = 0, g = 0; // average a few nearby lands, so one melts into the next
    for (const [ox, oy] of [[0, 0], [1.1, 0.5], [-1.1, -0.5], [0.4, -1.2], [-0.4, 1.2]]) {
      const T = BD[bdTheme(r, x + ox, y + oy, d)], k = clamp((d - (T === BD.coast ? 1.8 : 3)) / 2.4 + nz * 0.8, 0, 1), P0 = bdRgb(T.base), P1 = bdRgb(T.far), M = bdRgb(T.mist), Fg = bdRgb(T.fog);
      a += lerp(lerp(lerp(P0[0], P1[0], k), M[0], m), Fg[0], fg); b += lerp(lerp(lerp(P0[1], P1[1], k), M[1], m), Fg[1], fg); g += lerp(lerp(lerp(P0[2], P1[2], k), M[2], m), Fg[2], fg);
    }
    const s = 1 + nz * 0.34 * (1 - m), q = (j * N + i) * 4; im.data[q] = a / 5 * s; im.data[q + 1] = b / 5 * s; im.data[q + 2] = g / 5 * s; im.data[q + 3] = 255;
  }
  lc.putImageData(im, 0, 0); yield;
  c.save(); c.beginPath();
  for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) if (inn(x, y)) c.rect(x * TILE - 0.3, y * TILE - 0.3, TILE + 0.6, TILE + 0.6);
  c.clip(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(lo, X0 - 8, Y0 - 8, N * 8, N * 8); c.restore();
  // 2. what is near the sea: lines of swell
  c.lineCap = 'round';
  for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) {
    const d = dAt(x + 0.5, y + 0.5); if (d < 2.6 || bdTheme(r, x + 0.5, y + 0.5, d) !== 'coast') continue;
    const u = hash2(x, y, 341), v = hash2(x, y, 342), m = bdHaze(d); if (u > 0.75) continue;
    c.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - m)).toFixed(3) + ')'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x * TILE + u * 32, y * TILE + v * 32, 8 + v * 9, 3, 0, 3.5, 5.9); c.stroke();
    if (v > 0.5) { c.strokeStyle = 'rgba(24,96,140,' + (0.3 * (1 - m)).toFixed(3) + ')'; c.beginPath(); c.ellipse(x * TILE + v * 30, y * TILE + u * 40, 11, 3, 0, 3.4, 6); c.stroke(); }
  }
  // undergrowth: clumps of grass thick on the ground near the open land, thinning into the shade
  for (let j = y0 * 2 - 1; j <= y1 * 2 + 1; j++) for (let i = x0 * 2 - 1; i <= x1 * 2; i++) {
    const u = hash2(i, j, 343), v = hash2(i, j, 344), x = (i + u) / 2, y = (j + v) / 2, d = dAt(x, y); if (d < 0.1 || d > 4.5 || v < d * 0.16) continue;
    const th = bdTheme(r, x, y, d); if (th === 'mount' || th === 'desert' || (th === 'coast' && d > 1.7) || (th === 'swamp' && u > 0.4) || eAt(x, y) < 2) continue;
    bdTuft(c, x * TILE, y * TILE, 7 + u * 6, mulberry(i * 977 + j), BD[th], bdHaze(d));
  }
  yield;
  // 3. gather everything that can reach into this piece, then paint it from the back to the front
  const list = [], add = (y, minX, minY, maxX, fn) => { if (maxX > X0 && minX < X1 && minY < Y1 && y > Y0 - 26) list.push([y, list.length, fn]); };
  const fits = (X, Y, w, h) => { const o = (px, py, k) => dAt(px / TILE, py / TILE) > k; return o(X - w * 0.92, Y - 4, -0.15) && o(X + w * 0.92, Y - 4, -0.15) && o(X, Y - h, 0.12) && o(X - w * 0.45, Y - h * 0.62, 0.05) && o(X + w * 0.45, Y - h * 0.62, 0.05) && o(X, Y, -0.35); };
  // from the mountains you look down on the other lands, so what stands there is smaller and closer together
  for (const z of r === 'mount' ? [1, 0.55] : [1]) for (let gy = Math.floor(y0 / 1.25 / z) - 1; gy * 1.25 * z < y1 + 7 * z; gy++) for (let gx = Math.floor((x0 - 5 * z) / 2.3 / z); gx * 2.3 * z < x1 + 5 * z; gx++) {
    const u = hash2(gx, gy, 350), v = hash2(gx, gy, 351), s = hash2(gx, gy, 352), x = (gx + (gy % 2 ? 0.5 : 0) + (u - 0.5) * 0.7) * 2.3 * z, y = (gy + v * 0.8) * 1.25 * z, d = dAt(x, y);
    if (d < -0.1 || eAt(x, y) < 2.7) continue;
    const th = bdTheme(r, x, y, d), T = BD[th]; if (r === 'mount' && (th === 'mount') !== (z === 1)) continue;
    const m = clamp(bdHaze(d) + (u - 0.5) * 0.08, 0, 0.93), big = lerp(0.75, 1.25, clamp(d / 6, 0, 1)) * z;
    let w = (1.05 + s * s * 1.5) * TILE * big, h = w * (0.95 + v * 0.5), kind = 0;
    if (th === 'desert') { if (u < 0.36) { kind = 1; w *= 1.25; h = w * 0.36; } else h = w * (0.7 + v * 0.65); }
    else if (th === 'forest') h = w * (0.62 + v * 0.3);
    else if (th === 'swamp') { w = (0.72 + s * 0.65) * TILE * big; h = w * (1.35 + v * 0.35); }
    else if (th === 'coast') { if (d > 3.1) { if (u < (z < 1 ? 0.84 : 0.5)) continue; kind = 1; w = (0.4 + s * 0.6) * TILE; h = w * (1.4 + v * 1.1); } else h = w * (0.7 + v * 0.35); }
    const X = x * TILE, Y = y * TILE; let ok = false; h = Math.min(h, 5.2 * TILE);
    for (let k = 0; k < 6 && !(ok = fits(X, Y, w, h)); k++) { w *= 0.78; h *= 0.78; }
    if (!ok || w < 11 * z) continue;
    const seed = strHash(gx + ',' + gy);
    add(Y, X - w * 1.6, Y - h * 1.3, X + w * 1.6, () => {
      const rn = mulberry(seed);
      if (!(th === 'coast' && d > 2)) bdSoft(c, X + w * 0.3, Y, w * 1.15, h * 0.13 + 3, bdA(T.deep, 0.3 * (1 - m)));
      if (th === 'mount') bdMountain(c, X, Y, w, h, rn, T, m);
      else if (th === 'desert') kind ? bdDune(c, X, Y, w, h, rn, T, m) : bdMesa(c, X, Y, w, h, rn, T, m, { tier: s > 0.3 });
      else if (th === 'forest') bdWood(c, X, Y, w, h, rn, T, m);
      else if (th === 'swamp') bdMangrove(c, X, Y, w, h, rn, T, m);
      else bdMesa(c, X, Y, w, h, rn, T, m, { stack: kind, sea: 1, surf: d > 2.2 });
      if (d > 0.9) bdSoft(c, X + (u - 0.5) * w, Y + 3, w * 1.25, 7 + h * 0.1, bdA(T.mist, 0.12 + m * 0.42)); // mist lying between this row and the next
    });
  }
  for (let y = y0 - 1; y < y1 + 3; y++) for (let x = x0 - 2; x < x1 + 2; x++) { // small things between them: pines, boulders, snags, cacti
    const u = hash2(x, y, 360), v = hash2(x, y, 361), X = (x + 0.15 + v * 0.7) * TILE, Y = (y + 0.2 + hash2(x, y, 362) * 0.75) * TILE, d = dAt(X / TILE, Y / TILE);
    if (u > 0.62 || d < 0.05 || d > 7 || eAt(x, y) < 2.4) continue;
    const th = bdTheme(r, X / TILE, Y / TILE, d), T = BD[th], m = bdHaze(d), s = TILE * (0.62 + v * 0.55);
    if (dAt(X / TILE, (Y - s * 1.15) / TILE) < 0) continue;
    add(Y, X - 24, Y - 50, X + 24, () => {
      const rn = mulberry(strHash(x + '.' + y));
      if (th === 'mount') { if (u < 0.42) for (let k = 0; k < 2 + (u < 0.2 ? 1 : 0); k++) bdPine(c, X + (k - 0.7) * s * 0.42, Y + (k % 2) * 4 - 2, s * (0.8 + rn() * 0.45), T, m, true); else bdCrag(c, X, Y, s * 0.42, s * 0.5, rn, bdPalHaze(ICEPAL, T, m), ['#ffffff', '#cfdcf0']); }
      else if (th === 'desert') { if (u < 0.2) { const g = bdMix('#3f9a58', T.mist, m), l = bdMix('#7cc971', T.mist, m); for (const [col, w, o] of [[g, 5, 0], [l, 1.5, -1.3]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X + o, Y); c.lineTo(X + o, Y - s * 0.75); c.moveTo(X + o, Y - s * 0.3); c.lineTo(X + s * 0.24 + o, Y - s * 0.34); c.lineTo(X + s * 0.24 + o, Y - s * 0.56); c.moveTo(X + o, Y - s * 0.22); c.lineTo(X - s * 0.22 + o, Y - s * 0.26); c.lineTo(X - s * 0.22 + o, Y - s * 0.44); c.stroke(); } } else bdCrag(c, X, Y, s * 0.42, s * 0.42, rn, bdPalHaze(MESAPAL, T, m), null); }
      else if (th === 'forest') { if (u < 0.35) bdPine(c, X, Y, s * 1.35, T, m, false, v > 0.86); else bdCrown(c, X, Y - s * 0.3, s * 0.42, s * 0.36, rn, T, m, v > 0.88); }
      else if (th === 'swamp') { if (u < 0.12) bdSnag(c, X, Y, s * 1.3, rn, T, m); else if (u < 0.36) { c.lineWidth = 1.4; for (let k = 0; k < 6; k++) { const bx = X + k * 3.2 - 8, l = s * (0.35 + rn() * 0.4); line(c, bx, Y, bx + (rn() - 0.5) * 6, Y - l, bdMix(k % 2 ? '#8fae62' : '#5f8a56', T.mist, m), 1.5); if (k % 3 === 0) ell(c, bx, Y - l, 1.5, 3.4, bdMix('#7a4a32', T.mist, m)); } } else { ell(c, X, Y, s * 0.55, s * 0.15, bdA('#7fc3c4', 0.55 * (1 - m))); line(c, X - 6, Y - 1, X + 5, Y - 1, 'rgba(235,255,250,' + (0.6 * (1 - m)).toFixed(3) + ')', 1.2); } }
      else if (d < 2.8) { if (u < 0.3) bdCrown(c, X, Y - s * 0.22, s * 0.36, s * 0.27, rn, BD.forest, m); else bdCrag(c, X, Y, s * 0.4, s * 0.4, rn, bdPalHaze(SHOREPAL, T, m), null); }
    });
  }
  // 4. the first step up from (or down off) the open land
  const lips = [];
  for (let y = y0 - 3; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1; x++) {
    if (!inMap(x, y) || y >= OVER_H || !inn(x, y)) continue;
    const S_ = !inn(x, y + 1), N_ = !inn(x, y - 1), Wt = !inn(x - 1, y), E = !inn(x + 1, y) , way = eAt(x + 0.5, y + 0.5) < 1.7;
    if (N_ && gAt(x, y - 1) !== G.CHASM && !way) { bdBrow(c, r, f, x, y); lips.push([x, y]); }
    if (way) continue;
    const crag = (X, Y, w, h, k) => {
      const z = hash2(x * 8 + k, y, 372); if (z < 0.12) return; const sc = 0.55 + z * z * 1.05; // a few big ones, many small
      const P2 = bdLandPal[bdTheme(r, x + 0.5, y + 0.5, 0.5)], cap2 = P2 === ROCKPAL || P2 === SWAMPPAL ? (z > 0.55 ? null : bdCap(P2)) : bdCap(P2); w *= sc; h *= sc;
      add(Y, X - w * 1.6, Y - h * 1.2, X + w * 1.8, () => bdCrag(c, X, Y, w, h, mulberry(strHash(x + ':' + y + ':' + k)), P2, cap2));
    };
    for (let k = 0; k < 2; k++) {
      const u = hash2(x * 2 + k, y, 370), v = hash2(x, y * 2 + k, 371);
      if (S_) crag((x + 0.25 + k * 0.5) * TILE + (u - 0.5) * 8, (y + 1) * TILE + (gAt(x, y + 1) === G.CLIFF ? 3 : 1) + v * 4, 10 + u * 9, 14 + v * 20, k);
      if (Wt) crag(x * TILE + 8 + u * 20, (y + 0.4 + k * 0.5) * TILE + v * 5, 11 + v * 8, 17 + u * 17, k + 2);
      if (E) crag((x + 1) * TILE - 10 - u * 20, (y + 0.4 + k * 0.5) * TILE + v * 5, 11 + v * 8, 17 + u * 17, k + 4);
      if (N_ && gAt(x, y - 1) === G.CHASM) crag((x + 0.25 + k * 0.5) * TILE + (u - 0.5) * 8, y * TILE + 9 + v * 7, 7 + u * 7, 8 + v * 9, k + 6);
    }
  }
  yield; list.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const it of list) { it[2](); yield; }
  for (const [x, y] of lips) bdLip(c, r, x, y);
  // 5. roads run on a little way before the mist takes them
  for (const q of R.exits) {
    if (Math.abs(q[0] - (x0 + x1) / 2) > 10 || Math.abs(q[1] - (y0 + y1) / 2) > 10) continue;
    const gxd = dAt(q[0] + 2, q[1]) - dAt(q[0] - 2, q[1]), gyd = dAt(q[0], q[1] + 2) - dAt(q[0], q[1] - 2), hor = Math.abs(gxd) > Math.abs(gyd), sx = hor ? Math.sign(gxd) : 0, sy = hor ? 0 : Math.sign(gyd);
    const T = BD[bdTheme(r, q[0] + sx * 3, q[1] + sy * 3, 3)];
    if (hor) for (let k = 0; k < 22; k++) { const u = hash2(k, q[0], 390), v = hash2(k, q[0], 391); bdSoft(c, (q[0] + sx * (0.75 - u * u * 2.1)) * TILE, (q[1] + (v - 0.5) * 3.1) * TILE, (0.6 + v * 0.8) * TILE, (0.3 + u * 0.24) * TILE, bdA(T.fog, 0.62 - u * 0.36)); } // wisps spill back over the border, so no straight edge shows
    for (let k = 0; k < 3; k++) bdSoft(c, (q[0] + sx * (1.6 + k * 1.3)) * TILE, (q[1] + sy * (1.6 + k * 1.3)) * TILE, (1.5 + k * 0.5) * TILE, (1.1 + k * 0.35) * TILE, bdA(T.fog, 0.75));
  }
}
const bdPalHaze = (P_, T, m) => (m < 0.03 ? P_ : { hi: bdMixHex(P_.hi, T.fog, m), top: bdMixHex(P_.top, T.fog, m), mid: bdMixHex(P_.mid, T.fog, m), dark: bdMixHex(P_.dark, T.fog, m), deep: P_.deep, ink: P_.ink });
/** Does any backdrop (or its overhang) fall inside this piece? */
function bdHas(r, cx, cy) {
  for (const q of REGIONS[r].exits) if (q[0] > cx * CH - 4 && q[0] < (cx + 1) * CH + 4 && q[1] > cy * CH - 4 && q[1] < (cy + 1) * CH + 4) return true;
  for (let y = cy * CH - 1; y <= (cy + 1) * CH; y++) for (let x = cx * CH - 1; x <= (cx + 1) * CH; x++) if (inMap(x, y) && y < OVER_H && bdIn(r, x, y)) return true;
  return false;
}

/** Wisps of mist drifting across the ranges: one small picture, drawn a handful of times. */
function bdDrift(c, r, x0, y0, x1, y1, a) {
  if (!Bd.puff) {
    const cv = document.createElement('canvas'); cv.width = 192; cv.height = 64; const p = cv.getContext('2d');
    for (let k = 0; k < 9; k++) lvSoft(p, 44 + k * 13, 34 + Math.sin(k * 2.3) * 7, 26 + (k % 3) * 5, 9 + (k % 4) * 2, 'rgba(255,255,255,.3)');
    Bd.puff = cv;
  }
  const f = bdField(r), gw = 7 * TILE, gh = 3.4 * TILE;
  for (let gy = Math.floor(y0 / gh); gy <= y1 / gh; gy++) for (let gx = Math.floor(x0 / gw) - 1; gx <= x1 / gw + 1; gx++) {
    const u = hash2(gx, gy, 380), v = hash2(gx, gy, 381), X = (gx + u) * gw + Math.sin(Game.time * (0.09 + v * 0.06) + u * 9) * 30, Y = (gy + v) * gh, d = bdDist(f, X / TILE, Y / TILE);
    if (d < 2.2) continue;
    const w = 150 + u * 110, dl = Math.min(d, bdDist(f, (X - w * 0.42) / TILE, Y / TILE), bdDist(f, (X + w * 0.42) / TILE, Y / TILE)); if (dl < 0.4) continue;
    c.globalAlpha = a * 0.32 * clamp((dl - 0.4) / 1.5, 0, 1); c.drawImage(Bd.puff, X - w / 2, Y - w / 6, w, w / 3);
  }
  c.globalAlpha = 1;
}
{ // a gate opening in a border wall changes the backdrop beside it
  const fd = flushDirty; flushDirty = function () {
    for (let i = 0; i < W.dirty.length; i += 2) { const x = W.dirty[i], y = W.dirty[i + 1]; if (y < OVER_H + 1 && (x < 4 || y < 10 || y > 110 || (x > 91 && x < 99) || (x > 131 && x < 139) || y === 61 || y === 91)) { Bd.d = {}; Veil.chunks.clear(); break; } }
    fd();
  };
}
