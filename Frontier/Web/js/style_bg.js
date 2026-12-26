'use strict';
/* style_bg.js: paints the backdrops at the edge of each world: snowy ranges, mesas, forest ridges, mangrove
   shallows and sea cliffs, in layers that fade into mist. borders.js decides where they go and keeps the finished
   pieces in Veil.chunks, so nothing here runs every frame except the few drifting wisps in bdDrift. */

// hi: sunlit edges, lit: faces to the upper left, mid, dark: faces to the lower right, deep: cracks. base/far: the ground near and far.
// mist: the air between you and it: every plane farther back is paler, bluer and softer. fog: the paler vapour where a road runs out.
const BD = {
  mount: { hi: '#ffffff', lit: '#c9d6ea', mid: '#849bc4', dark: '#4a6397', deep: '#344b7a', snow: '#fbfcff', snowSh: '#a3b8de', base: '#a9bcda', far: '#7f98c4', mist: '#b3c8e6', fog: '#c3d4ea' },
  desert: { hi: '#ffe9b4', lit: '#f2b877', mid: '#cd7f52', dark: '#9a4f3a', deep: '#64322e', base: '#dfa95f', far: '#c4865e', mist: '#e6bfa6', fog: '#e9bd92' },
  swamp: { hi: '#c9dc74', lit: '#7fa957', mid: '#3f7553', dark: '#214b45', deep: '#122f33', base: '#2f625e', far: '#24535a', mist: '#8fb3b9', fog: '#6d9a95' },
  forest: { hi: '#dcec6c', lit: '#8fbf43', mid: '#3f8345', dark: '#1c5144', deep: '#0f3336', base: '#3f7d3d', far: '#215249', mist: '#93bcc2', fog: '#71a08f' },
  coast: { hi: '#fff6dc', lit: '#ecd9b2', mid: '#b9a283', dark: '#7f6f66', deep: '#4a4448', top: '#b9d94f', topSh: '#4f9147', base: '#cdbb7f', far: '#2f86b4', mist: '#aed3e6', fog: '#a9d0de' },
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
const BD_PLANES = [ // from the open land outward. a, b: where it lies (tiles in); s: scale of what stands there; m: how much air lies in front of it
  { a: -0.2, b: 2.1, s: 1.15, m: 0 }, { a: 1.7, b: 4.5, s: 0.9, m: 0.14 }, { a: 4.1, b: 7.2, s: 0.46, m: 0.4 }, { a: 6.8, b: 14, s: 0.25, m: 0.64 }];
const bdPlaneAt = (d) => (d < 1.9 ? 0 : d < 4.3 ? 1 : d < 7 ? 2 : 3);
const bdHaze = (d) => { const p = bdPlaneAt(d), P_ = BD_PLANES[p]; return clamp(P_.m + 0.1 * (d - P_.a) / (P_.b - P_.a), 0, 0.93); }; // how much mist lies between you and something d tiles in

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

/** Is this part of the backdrop far below you? True all round the high mountains, and past the sea cliffs in the south. */
const bdAbove = (r, x, y) => (r === 'mount' ? y > 9 : r === 'coast' && y >= 112);
/** Where the open land ends on its south side the country beyond lies a step lower, so it is drawn smaller. */
const bdStepDown = (r, x, y) => (r === 'home' ? y >= 73 : r === 'swamp' ? y >= 91 : r === 'desert' && y >= 112);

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
    if (snow) { // snow lies along every bough, white to the light and blue in the shade; the green hem shows below it
      const q = (pts, col) => { c.fillStyle = bdMix(col, T.mist, m * 0.9); c.beginPath(); c.moveTo(x, t - s * 0.012); for (const [u, v] of pts) c.lineTo(x + w * u, by - hem * v); c.fill(); };
      q([[0.84, 0.9], [0.66, 1.5], [0.52, 0.5], [0.36, 1.5], [0.2, 0.7], [0.04, 1.7]], '#a9bfe4');
      q([[-0.88, 0.7], [-0.7, 1.4], [-0.54, 0.3], [-0.38, 1.5], [-0.2, 0.4], [-0.04, 1.6], [0.12, 0.9]], '#fbfdff');
    }
  }
}
/** Blades of grass in a clump: dark at the root, light at the tip. */
function bdTuft(c, x, y, s, rn, T, m) {
  const D = bdMix(T.mid, T.mist, m), L = bdMix(T.top || T.lit, T.mist, m), H = bdMix(T.hi, T.mist, m);
  for (let k = 0; k < 7; k++) { const bx = x + (k - 3) * s * 0.17, l = s * (0.5 + rn() * 0.6), lean = (k - 3) * s * 0.09; c.fillStyle = k % 3 === 0 ? D : k % 3 === 1 ? L : H; c.beginPath(); c.moveTo(bx - s * 0.08, y); c.lineTo(bx + lean, y - l); c.lineTo(bx + s * 0.08, y); c.fill(); }
}
function bdMountain(c, X, Y, w, h, rn, T, m, sub) {
  const q = (col, k = 1) => bdMix(col, T.mist, clamp(m * k, 0, 1));
  if (w < 20 && !sub) { // far away only the lit side, the shaded side and a touch of snow are left
    const ax = X + (rn() - 0.5) * w * 0.5, t = Y - h, k = 0.3 + rn() * 0.2, L1 = [lerp(ax, X - w, 0.5) - w * 0.08, Y - h * 0.46], R1 = [lerp(ax, X + w, 0.45) + w * 0.06, Y - h * 0.5], F = [ax + w * 0.12, Y];
    bdFill(c, [[X - w, Y], L1, [ax, t], F], q(T.lit)); bdFill(c, [[ax, t], R1, [X + w, Y], F], q(T.dark));
    bdFill(c, [[ax, t], [lerp(ax, L1[0], k * 1.6), lerp(t, L1[1], k * 1.6)], [ax - w * 0.04, t + h * k * 0.6], [lerp(ax, R1[0], k), lerp(t, R1[1], k)]], q(T.snow));
    bdFoot(c, [[X - w, Y], L1, [ax, t], R1, [X + w, Y]], Y, h * 0.8, T, 0.8); return;
  }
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
  if (!sub) bdFoot(c, all, Y, h * 0.6, T, 0.42 + m * 0.6);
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
/** A wooded hill far off: a soft mound with a skin of tiny crowns, lit along its upper left. */
function bdCarpet(c, X, Y, w, h, rn, T, m) {
  const D = [], n = Math.round(w * 1.1);
  for (let k = 0; k < n; k++) { const a = rn() * Math.PI, e = Math.sqrt(rn()), px = Math.cos(a) * e, py = Math.sin(a) * e; D.push([X + px * w, Y - py * h * 0.86, 2.4 + rn() * 1.8, px * 0.8 - py]); }
  D.sort((a, b) => a[1] - b[1]);
  c.fillStyle = bdMix(T.dark, T.mist, m); c.beginPath(); c.ellipse(X, Y, w, h * 0.9, 0, Math.PI, 0); c.fill();
  for (const [ox, oy, k, col, lim] of [[0.5, 0.7, 1, T.dark, 9], [0, 0, 0.92, T.mid, 9], [-0.5, -0.7, 0.62, T.lit, 0.1]]) { c.fillStyle = bdMix(col, T.mist, m); c.beginPath(); for (const [x, y, q, l] of D) if (l < lim) { c.moveTo(x + ox + q * k, y + oy); c.arc(x + ox, y + oy, q * k, 0, TAU); } c.fill(); }
  const g = c.createLinearGradient(0, Y - h * 0.7, 0, Y + 2); g.addColorStop(0, bdA(T.mist, 0)); g.addColorStop(1, bdA(T.mist, 0.75)); c.fillStyle = g; c.beginPath(); c.ellipse(X, Y, w + 3, h * 0.9, 0, Math.PI, 0); c.fill();
}
/** A wooded hill: crowns and pines stacked up its slope, so a row of them reads as a treeline. */
function bdWood(c, X, Y, w, h, rn, T, m, pl = 0) {
  if (pl > 1) return bdCarpet(c, X, Y, w, h, rn, T, m);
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
  if (w < 13) return bdCarpet(c, X, Y, w * 1.5, h * 0.7, rn, T, m);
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
  const bw = 21, ex = (i) => (i + (hash2(i, y, 320) - 0.5) * 0.8) * bw, H = (i) => Math.min(deep * TILE - 4, 36 + vnoise(i * 0.4, y, 322) * 22 + hash2(i, y, 321) * 8);
  c.save(); c.beginPath(); c.rect(px - 0.3, py, TILE + 0.8, deep * TILE); c.clip();
  for (let i = Math.floor(px / bw) - 1; i <= Math.ceil((px + TILE) / bw) + 1; i++) {
    const u = hash2(i, y, 323), v = hash2(i, y, 324), a = ex(i), b = ex(i + 1) + 0.6, h = H(i), h2 = H(i + 1), t = lerp(0.3, 0.7, u), mx = lerp(a, b, t), y1 = py + h * (0.3 + v * 0.2), y2 = py + h * (0.62 + u * 0.16), m2 = mx + (v - 0.5) * 9;
    const A = u < 0.5 ? P_.top : bdMixHex(P_.top, P_.mid, 0.5), B_ = u < 0.35 ? P_.mid : P_.dark;
    bdFill(c, [[a, py], [mx, py], [m2, y1], [mx + 1, py + h], [a, py + h]], A);
    bdFill(c, [[mx, py], [b, py], [b, py + h2], [mx + 1, py + h], [m2, y1]], B_);
    bdFill(c, [[a, y1 - 5], [m2, y1], [mx, y2], [a, y2 - 7]], bdMixHex(P_.mid, P_.top, 0.3 + v * 0.3)); // smaller planes, broken across the column
    bdFill(c, [[m2, y1], [b, y1 + 4 - v * 9], [b, y2 + 3], [mx, y2]], bdMixHex(P_.dark, v < 0.5 ? P_.mid : P_.deep, 0.35));
    if (P_ === ICEPAL && v < 0.5) bdFill(c, [[a - 3, y1 - 6 - v * 5], [m2 - 4, y1 - 8], [m2 + 7, y1 - 1], [m2 + 1, y1 + 2 + u * 3], [a + 6, y1 + 1], [a - 1, y1 + 3]], '#ffffff'); // snow caught on a shelf
    else if (v < 0.6) bdFill(c, [[a + 1, y1 - 7], [m2, y1 - 2], [m2 - 1, y1 + 2], [a + 1, y1 - 3]], P_.hi);
    else line(c, m2, y2 - 1, b, y2 + 2, 'rgba(' + P_.ink + ',.4)', 1.3);
    line(c, b, py + 4, b, py + h2, 'rgba(' + P_.ink + ',.42)', 1.4);
  }
  c.restore();
  const lowk = bdAbove(r, x, y + 0.5), g = c.createLinearGradient(0, py, 0, py + 70); g.addColorStop(0, 'rgba(' + P_.ink + ',.3)'); g.addColorStop(0.16, 'rgba(' + P_.ink + ',0)'); g.addColorStop(0.62, 'rgba(26,34,84,' + (lowk ? 0.62 : 0.3) + ')'); g.addColorStop(1, 'rgba(26,34,84,0)'); // down into the shade
  c.fillStyle = g; c.fillRect(px, py, TILE, Math.min(deep * TILE, 70));
  if (!lowk && deep > 2) bdSoft(c, px + 18, py + 62, 34, 12, bdA(BD[bdTheme(r, x + 0.5, y + 2, 2)].deep, 0.38)); // its shadow on the ground below
}
/** The same ledge on its west (dir -1: open land lies to the west of the tile) or east side: a ragged strip of rock, then the drop. */
function bdSide(c, x, y, dir) {
  const P_ = ICEPAL, X = (dir < 0 ? x : x + 1) * TILE, st = 13, into = -dir, lit = dir > 0, sd = lit ? 340 : 345; // into: which way the drop lies
  const yk = (i) => (i + (hash2(i, x, sd) - 0.5) * 0.7) * st, wd = (i) => 7 + vnoise(i * 0.31, x, sd + 1) * 17 + hash2(i, x, sd + 2) * 6;
  c.save(); c.beginPath(); c.rect(X - 60, y * TILE, 120, TILE); c.clip();
  for (let i = Math.floor(y * TILE / st) - 1; i <= (y + 1) * TILE / st + 1; i++) {
    const a = yk(i), b = yk(i + 1) + 0.5, w = wd(i), w2 = wd(i + 1), u = hash2(i, x, sd + 3), v = hash2(i, x, sd + 4), h = 0.35 + v * 0.3;
    bdFill(c, [[X, a], [X + into * w * h, a], [X + into * w2 * h, b], [X, b]], lit ? (u < 0.5 ? P_.hi : P_.top) : (u < 0.5 ? P_.top : P_.mid));
    bdFill(c, [[X + into * w * h, a], [X + into * w, a + 3], [X + into * w2 * 0.97, b], [X + into * w2 * h, b]], lit ? (u < 0.4 ? P_.top : P_.mid) : (u < 0.4 ? P_.mid : P_.dark));
    bdFill(c, [[X + into * w * h, a + 1], [X + into * w, a + 3], [X + into * w * 0.72, a + 7 + u * 4]], lit ? P_.dark : P_.deep);
    line(c, X + into * 3, b, X + into * w2, b, 'rgba(' + P_.ink + ',.35)', 1.1);
  }
  c.fillStyle = 'rgba(' + P_.ink + ',.28)'; for (let k = -1; k < 4; k++) { const id = y * 3 + k, u = hash2(id, x, 350), Y = (id + 0.5) * 10.67; c.beginPath(); c.ellipse(X + into * (1 + vnoise(id * 0.35, x, 351) * 8), Y + 2, 4.5 + u * 5, 7.5, 0, 0, TAU); c.fill(); }
  c.fillStyle = bdLandCol(dir < 0 ? x - 1 : x + 1, y) || '#eef4fc'; c.fillRect(Math.min(X, X - into * 6), y * TILE, 6.5, TILE); for (let k = -1; k < 4; k++) { const id = y * 3 + k, u = hash2(id, x, 350), Y = (id + 0.5) * 10.67; c.beginPath(); c.ellipse(X + into * (vnoise(id * 0.35, x, 351) * 8 - 2), Y, 4 + u * 5, 7.5, 0, 0, TAU); c.fill(); }
  c.restore();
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

/** A band of haze lying along the far edge of a plane, so the next one back stands clear of it. */
function bdHazeBand(c, r, dAt, x0, y0, at, wide, strength) {
  const N = 34, cv = document.createElement('canvas'); cv.width = cv.height = N; const o = cv.getContext('2d'), im = o.createImageData(N, N); let any = false;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + (i - 0.5) / 4, y = y0 + (j - 0.5) / 4, d = dAt(x, y), nz = vnoise(x * 0.5, y * 0.8, 395 + Math.round(at)) - 0.5, t = 1 - Math.abs(d - at + nz * wide) / wide;
    if (t <= 0 || d < 0.5 || bdAbove(r, x, y)) continue;
    any = true; const T = bdRgb(BD[bdTheme(r, x, y, 99)].mist), q = (j * N + i) * 4; im.data[q] = T[0]; im.data[q + 1] = T[1]; im.data[q + 2] = T[2]; im.data[q + 3] = 255 * t * t * (3 - 2 * t) * strength * (0.75 + nz);
  }
  if (any) { o.putImageData(im, 0, 0); c.drawImage(cv, x0 * TILE - 8, y0 * TILE - 8, N * 8, N * 8); }
}

// ---------- The world far below: the land as it looks from a high ledge, straight down, painted dot by dot ----------
const BD_LOW = [ // b: where the plane ends (tiles out), lam: size of its ranges (tiles), m: how much air lies over it
  { b: 3, lam: 1.2, m: 0.08 }, { b: 4.3, lam: 0.62, m: 0.27 }, { b: 5.7, lam: 0.34, m: 0.46 }, { b: 99, lam: 0.2, m: 0.63 }];
const BD_AIR = [186, 207, 234]; // the cold air under the high ledges
/** Noise made of flat facets instead of smooth hills: this is what gives the slopes their cut planes. */
function bdFacet(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = hash2(xi, yi, s), d = hash2(xi + 1, yi + 1, s);
  if (u > v) { const b = hash2(xi + 1, yi, s); return a + u * (b - a) + v * (d - b); }
  const e = hash2(xi, yi + 1, s); return a + v * (e - a) + u * (d - e);
}
const bdCrest = (x, y, s) => 1 - Math.abs(2 * bdFacet(x, y, s) - 1);
const bdStream = (x, y) => vnoise(x * 0.12 + 3, y * 0.12, 401) - 0.5 + (vnoise(x * 0.85, y * 0.85, 402) - 0.5) * 0.09; // 0 along a wandering river
const bdRoad = (x, y) => vnoise(x * 0.13 + 40, y * 0.2, 403) - 0.5 + (vnoise(x * 0.9, y * 0.9, 404) - 0.5) * 0.06;
/** How high the ground stands (0 .. about 1.2). Ranges with spurs and broad low valleys between them. */
function bdLand(x, y, pl, kind) {
  const L = BD_LOW[pl].lam * (kind === 1 ? 0.8 : kind === 3 ? 1.15 : 1), wx = x + (pl > 1 ? 0 : (vnoise(x * 1.1 / L, y * 1.1 / L, 450) - 0.5) * L * 0.5), wy = y + (pl > 1 ? 0 : (vnoise(x * 1.1 / L, y * 1.1 / L, 451) - 0.5) * L * 0.5), u = (wx * 0.88 + wy * 0.47) / L, v = (wy * 0.88 - wx * 0.47) / L * 1.25;
  const big = vnoise(x / L * 0.42 + pl * 9, y / L * 0.5, 452 + pl), c1 = bdCrest(u, v, 454 + pl), lift = clamp((big - (kind ? 0.32 : 0.17)) * 2.7, 0.06, 1.2);
  if (kind === 3) { const t = vnoise(u * 1.7, v * 1.7, 456 + pl) * 0.9 + bdFacet(u * 3.6, v * 3.6, 457) * 0.12 + (big - 0.5) * 0.4; return clamp((t - 0.4) * 2.1, 0, 0.99); } // tables and buttes
  if (lift < 0.07) return (c1 * c1 * 0.72 + 0.1 + c1 * 0.1) * lift; // valley floor
  const c2 = bdCrest(u * 2.2 + v * 0.7, v * 2.2 - u * 0.7, 458), c3 = pl > 2 ? 0.5 : bdCrest(u * 4.9 - v, v * 4.9 + u, 459);
  return (c1 * c1 * 0.72 + (0.15 + c1 * 0.5) * (c2 * 0.42 + c3 * 0.17)) * lift;
}
/** Ranges run along the border they lie behind: turned a quarter in the south, with a soft change of grain at the corners. */
function bdLie(r, x, y, pl, kd) {
  if (r !== 'mount') return bdLand(y * 0.9, -x, pl, kd);
  const k = clamp((y - 61 - Math.max(98 - x, x - 133)) / 1.6 + 0.5, 0, 1);
  return (k < 1 ? bdLand(x, y, pl, kd) * (1 - k) : 0) + (k > 0 ? bdLand(y * 1.05, -x * 0.95, pl, kd) * k : 0);
}
const BD_KIND = { mount: 0, forest: 1, swamp: 2, desert: 3, coast: 4 };
const bdRamp = (o, tone, l) => { const a = tone[0], b = tone[1], c = tone[2], f = l < 0.5 ? l * 2 : l * 2 - 1, p = l < 0.5 ? a : b, q = l < 0.5 ? b : c; o[0] = p[0] + (q[0] - p[0]) * f; o[1] = p[1] + (q[1] - p[1]) * f; o[2] = p[2] + (q[2] - p[2]) * f; };
const BD_TONES = { // shade, middle, light
  snow: [[78, 104, 178], [198, 213, 243], [255, 255, 255]], rock: [[34, 48, 100], [84, 106, 160], [190, 204, 230]], pine: [[18, 48, 66], [44, 96, 92], [116, 160, 118]],
  wood: [[17, 58, 58], [52, 120, 70], [146, 190, 84]], field: [[84, 140, 78], [150, 186, 92], [214, 222, 130]], bog: [[18, 56, 62], [50, 104, 82], [128, 162, 96]], mud: [[50, 110, 116], [84, 146, 142], [140, 188, 168]],
  mesa: [[104, 50, 48], [212, 136, 88], [255, 222, 164]], sand: [[190, 132, 82], [230, 180, 112], [250, 218, 152]], turf: [[60, 118, 78], [126, 178, 78], [206, 224, 112]], shore: [[150, 132, 108], [220, 202, 160], [252, 242, 212]] };
function* bdBelow(c, r, dAt, eAt, X0, Y0, X1, Y1) {
  const N = 190, st = 256 / 184, W2 = N + 2, H = new Float32Array(W2 * W2), PL = new Int8Array(W2 * W2), E = new Float32Array(W2 * W2), DD = new Float32Array(W2 * W2), KD = new Int8Array(W2 * W2), KG = new Int8Array(4096).fill(-1), LT = new Float32Array(W2 * W2), WD = new Int8Array(W2 * W2), MM = new Float32Array(W2 * W2), LS = new Float32Array(W2 * W2);
  const kindAt = (x, y, pl) => { const i = Math.floor(x * 2), j = Math.floor(y * 2), k = ((i & 31) * 32 + (j & 31)) * 4 + pl; return KG[k] >= 0 ? KG[k] : (KG[k] = BD_KIND[r === 'mount' && !pl ? 'mount' : bdTheme(r, (i + 0.5) / 2, (j + 0.5) / 2, 99)]); };
  // the broad, slow fields are worked out on a coarse net and read off between its knots
  const Q = 4, QN = Math.ceil(W2 / Q) + 2, net = (fn) => { const a = new Float32Array(QN * QN); for (let j = 0; j < QN; j++) for (let i = 0; i < QN; i++) a[j * QN + i] = fn((X0 + (i * Q - 4) * st) / TILE, (Y0 + (j * Q - 4) * st) / TILE); return a; };
  const rd_ = (a, i, j) => { const I = i / Q | 0, J = j / Q | 0, u = i / Q - I, v = j / Q - J, k = J * QN + I; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + QN] * (1 - u) + a[k + QN + 1] * u) * v; };
  const nD = net(dAt), nB = [0, 1, 2].map((pl) => net((x, y) => vnoise(x * 0.33, y * 0.33, 418 + pl))), nM = net((x, y) => vnoise(x * 0.5, y * 0.5, 419)); yield;
  const nW = net((x, y) => vnoise(x * 0.9, y * 1.1, 421)), nS = net(bdStream), nR = net(bdRoad), nC = net((x, y) => vnoise(x * 0.3, y * 0.42, 426)), nX = net((x, y) => (vnoise(x * 1.3, y * 1.3, 429) - 0.5) * 1.3), nY = net((x, y) => (vnoise(x * 1.3, y * 1.3, 430) - 0.5) * 1.3); yield;
  for (let j = 0; j < W2; j++) {
    for (let i = 0; i < W2; i++) {
      const x = (X0 + (i - 4) * st) / TILE, y = (Y0 + (j - 4) * st) / TILE, q = j * W2 + i, d = rd_(nD, i, j); DD[q] = d; PL[q] = -1;
      if (d < -0.2 || !bdAbove(r, x, y)) continue; const kx = x + rd_(nX, i, j), ky = y + rd_(nY, i, j);
      let from = 0, h = 0;
      for (let pl = d > 6.2 ? 2 : d > 4.6 ? 1 : 0; pl < 4; pl++) { // spurs of a nearer plane reach out over the next one, its valleys draw back
        let kd = kindAt(kx, ky, pl); if (r === 'mount' && pl === 1 && rd_(nM, i, j) + (d - 3.4) * 0.1 < 0.6) kd = 0;
        h = bdLie(r, x, y, pl, kd) * (pl ? 1 : clamp((d - 0.7) / 1.2, 0.1, 1)); const b = BD_LOW[pl].b + (Math.min(h, 0.8) - 0.32) * (pl ? 0.9 : 1.5) + (pl < 3 ? rd_(nB[pl], i, j) - 0.5 : 0) * 1.1;
        if (d < b || pl === 3) { H[q] = h; PL[q] = pl; E[q] = d - from; KD[q] = kd; break; }
        from = b;
      }
    }
    if (j % 3 === 2) yield;
  }
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const o = cv.getContext('2d'), im = o.createImageData(N, N), D = im.data, col = [0, 0, 0], S_ = BD_TONES, AIR = Object.keys(BD_KIND).map((k) => (r === 'mount' ? BD_AIR : bdRgb(BD[k].mist)));
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const q = (j + 1) * W2 + i + 1, pl = PL[q]; if (pl < 0) continue;
      const wx = X0 + (i - 3) * st, wy = Y0 + (j - 3) * st, x = wx / TILE, y = wy / TILE, kd = KD[q], P_ = BD_LOW[pl], d = DD[q]; let h = H[q];
      const nb = (k) => (PL[k] === pl && KD[k] === kd ? H[k] : h), step = kd === 3 ? (v) => { const t = v * 2.4, f = Math.floor(t); return (f + clamp((t - f - 0.68) / 0.32, 0, 1)) / 2.4; } : null;
      let gx = nb(q + 1) - nb(q - 1), gy = nb(q + W2) - nb(q - W2);
      if (step) { gx = step(nb(q + 1)) - step(nb(q - 1)); gy = step(nb(q + W2)) - step(nb(q - W2)); }
      const rel = P_.lam * (kd === 0 ? 30 : kd === 3 ? 16 : 14); gx *= rel; gy *= rel; let lt = 0.5 + 0.5 * (gx * 0.78 + gy * 0.62) / Math.sqrt(0.32 + gx * gx + gy * gy); // sun from the upper left
      const wild = rd_(nW, i + 1, j + 1), str = rd_(nS, i + 1, j + 1), riv = Math.abs(str), wood = kd === 1 ? wild < 0.62 || h > 0.4 : kd === 2 ? wild < 0.6 : kd === 0 ? h < 0.2 + wild * 0.14 : false;
      if (wood) { LT[q] = lt; WD[q] = 1; lt = clamp(lt * 0.8 + (hash2(Math.floor(wx / 2.6), Math.floor(wy / 2.6 + (Math.floor(wx / 2.6) % 2) * 0.5), 423) - 0.5) * 0.34, 0, 1); }
      if (kd === 0) { if (wood) bdRamp(col, S_.pine, lt); else if (h > 0.27 + (wild - 0.5) * 0.12 + (lt < 0.4 ? 0.2 : 0)) bdRamp(col, S_.snow, lt); else bdRamp(col, S_.rock, lt); }
      else if (kd === 1) bdRamp(col, (wood ? S_.wood : S_.field), lt);
      else if (kd === 2) { const pool = vnoise(x * 3.1, y * 4.2, 431); if (wood) bdRamp(col, S_.bog, lt); else if (pool > 0.5) { col[0] = 58; col[1] = 128 + (pool > 0.52 && pool < 0.56 ? 50 : 0); col[2] = 150 + (pool > 0.52 && pool < 0.56 ? 40 : 0); } else bdRamp(col, S_.mud, clamp(0.2 + pool + (hash2(Math.floor(wx / 2.4), Math.floor(wy / 2.4), 432) - 0.5) * 0.3, 0, 1)); }
      else if (kd === 3) { const t = h * 2.4 - Math.floor(h * 2.4); if (t > 0.68) bdRamp(col, S_.mesa, clamp(0.5 + (lt - 0.5) * 1.5, 0, 1)); else bdRamp(col, (h > 0.41 ? S_.mesa : S_.sand), h > 0.41 ? 0.6 + h * 0.3 + (wild - 0.5) * 0.2 : clamp(0.55 + (wild - 0.5) * 0.7, 0, 1)); }
      else { // the sea and its islands
        const w = h - 0.4; if (w > 0.1) bdRamp(col, S_.turf, lt); else if (w > 0) bdRamp(col, S_.shore, lt * 0.7 + 0.3);
        else { const sh = clamp(1 + w * 5, 0, 1), rp = Math.sin(wy * 0.8 + vnoise(x * 1.6, y * 1.6, 425) * 14) > 0.93 && wild > 0.45 ? 0.16 : 0; col[0] = lerp(30, 104, sh * sh) + rp * 220; col[1] = lerp(104, 196, sh * sh) + rp * 160; col[2] = lerp(164, 214, sh * sh) + rp * 90; if (w > -0.035) { col[0] = 240; col[1] = 250; col[2] = 252; } }
      }
      if (kd < 3 && pl) { // a river and a road, no more than threads from up here
        const wd = [0, 0.0125, 0.0085, 0.006][pl], rd = Math.abs(rd_(nR, i + 1, j + 1));
        const wt = clamp((wd - riv) / 0.004, 0, 1), bk = clamp((wd * 1.6 - riv) / 0.006, 0, 1) * 0.4, rt = kd ? clamp((wd * 0.5 - rd) / 0.003, 0, 1) : 0, gl = str > 0;
        const put = (R_, G_, B_, k) => { col[0] += (R_ - col[0]) * k; col[1] += (G_ - col[1]) * k; col[2] += (B_ - col[2]) * k; };
        if (rt) put(236, 210, 160, rt * 0.9); if (bk) put(20, 54, 70, bk); if (wt) { put(gl ? 158 : 58, gl ? 220 : 138, gl ? 242 : 196, wt); }
        if (riv < wd * 1.3 || rt > 0.4) WD[q] = 0;
      }
      // where a nearer plane stands over this one it throws a thin shadow, and past that the haze lies thickest
      const e = E[q], air = AIR[kd], cs_ = pl ? clamp(1 - e / 0.16, 0, 1) * 0.5 : 0;
      const q9 = q - 3 * W2 - 3, cast = j > 2 && i > 2 && PL[q9] === pl ? clamp((H[q9] - h - 0.07) * 3.4, 0, 0.34) : 0;
      const cl = cast + clamp((rd_(nC, i + 1, j + 1) - 0.6) * 5, 0, 1) * 0.3, low = clamp(1 - h * 2, 0, 1), m = clamp(P_.m + (pl ? Math.exp(-Math.max(0, e - 0.08) / 0.34) * 0.5 : 0) + low * (0.1 + pl * 0.03) + (pl === 3 ? (d - 5.6) * 0.06 : 0) + (pl ? 0 : Math.exp(-(d - 2.05) * (d - 2.05) * 14) * wild * 0.42), 0, 0.96);
      const led = clamp((1.95 + (wild - 0.5) * 0.9 - d) / 1.15, 0, 1), ls = led * led * (3 - 2 * led) * 0.8, k = ((j * N) + i) * 4; MM[q] = m; LS[q] = Math.max(ls, 1 - (1 - cl) * (1 - cs_));
      for (let a = 0; a < 3; a++) { let v = col[a]; const ink = a === 0 ? 30 : a === 1 ? 40 : 96; v = lerp(v, ink, Math.max(cl, cs_)); v = lerp(v, air[a], m); D[k + a] = lerp(v, ink, ls); }
      D[k + 3] = 255;
    }
    if (j % 4 === 3) yield;
  }
  o.putImageData(im, 0, 0);
  // forests: a skin of tiny crowns, dark below and lit on the upper left, smaller with every plane
  const B_ = {};
  for (const [pl, sp] of [[0, 4.4], [1, 3.6]]) for (let j = Math.floor((Y0 - 4) / sp); j * sp < Y1 + 4; j++) for (let i = Math.floor((X0 - 4) / sp); i * sp < X1 + 4; i++) {
    const X = (i + (j % 2 ? 0.5 : 0) + (hash2(i, j, 427) - 0.5) * 0.6) * sp, Y = (j + (hash2(i, j, 428) - 0.5) * 0.6) * sp, u = Math.round((X - X0) / st) + 4, v = Math.round((Y - Y0) / st) + 4;
    if (u < 0 || v < 0 || u >= W2 || v >= W2) continue; const q = v * W2 + u; if (!WD[q] || PL[q] !== pl) continue;
    const k = KD[q] + '|' + pl + '|' + Math.round(MM[q] * 7) + '|' + Math.round(LS[q] * 4) + '|' + (LT[q] > 0.62 ? 2 : LT[q] > 0.42 ? 1 : 0); (B_[k] = B_[k] || []).push([(X - X0) / st + 3.5, (Y - Y0) / st + 3.5]);
  }
  yield; let nk = 0;
  for (const lay of [0, 1, 2]) for (const key in B_) {
    if (++nk % 12 === 0) yield;
    const [kd, pl, mm, ls, tn] = key.split('|').map(Number); if (lay === 2 && !tn) continue;
    const R_ = pl ? 1.75 : 2.2, T = BD_TONES[kd === 0 ? 'pine' : kd === 1 ? 'wood' : 'bog'], a = [0, 0, 0], air = r === 'mount' ? BD_AIR : bdRgb(BD[['mount', 'forest', 'swamp'][kd]].mist); bdRamp(a, T, lay === 0 ? 0.04 : lay === 1 ? 0.3 + tn * 0.12 : 0.62 + tn * 0.17);
    o.fillStyle = 'rgb(' + a.map((v, i) => Math.round(lerp(lerp(v, air[i], mm / 7), [30, 40, 96][i], ls / 4 * 0.85))).join(',') + ')'; o.beginPath();
    for (const [x, y] of B_[key]) { const w = R_ * [1.12, 0.94, 0.52][lay], X = x + [0.6, 0, -0.7][lay], Y = y + [0.8, 0, -0.8][lay]; if (kd === 0) { o.moveTo(X, Y - w * 1.7); o.lineTo(X - w * 0.85, Y + w * 0.7); o.lineTo(X + w * 0.85, Y + w * 0.7); } else { o.moveTo(X + w, Y); o.arc(X, Y, w, 0, TAU); } }
    o.fill();
  }
  c.save(); c.beginPath(); c.rect(X0, Y0, X1 - X0, Y1 - Y0); c.clip(); c.beginPath();
  for (let y = Y0 / TILE; y < Y1 / TILE; y++) for (let x = X0 / TILE; x < X1 / TILE; x++) if (bdIn(r, x, y)) c.rect(x * TILE - 0.2, y * TILE - 0.2, TILE + 0.4, TILE + 0.4);
  c.clip(); c.imageSmoothingEnabled = true; c.drawImage(cv, X0 - st * 3.5, Y0 - st * 3.5, N * st, N * st); c.restore(); yield;
}

// ---------- One finished piece ----------
function* bdPaint(c, r, cx, cy) { // stops for breath between items, so a piece can be painted over several frames
  const f = bdField(r), R = REGIONS[r], x0 = cx * CH, y0 = cy * CH, x1 = x0 + CH, y1 = y0 + CH;
  const X0 = x0 * TILE, Y0 = y0 * TILE, X1 = x1 * TILE, Y1 = y1 * TILE;
  const dAt = (x, y) => bdDist(f, x, y), inn = (x, y) => bdIn(r, x, y), eAt = (x, y) => { let e = 99; for (const q of R.exits) e = Math.min(e, dist(x, y, q[0], q[1])); return e; };
  // 1. the ground it all stands on, painted small and scaled up so it stays smooth
  const N = 34, lo = document.createElement('canvas'); lo.width = lo.height = N; const lc = lo.getContext('2d'), im = lc.createImageData(N, N), memo = {};
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + (i - 0.5) / 4, y = y0 + (j - 0.5) / 4, d = dAt(x, y), low = bdAbove(r, x, y) ? 1 : 0, sh = low * clamp(1 - (d - (r === 'mount' && y < 61 ? 0.6 : 1.5)) / 1.1, 0, 1) * (r === 'home' ? 0 : 1), m = low ? clamp(0.1 + d * 0.075, 0, 0.85) : clamp(0.05 + d * 0.12, 0, 0.92), fg = clamp(1.5 - eAt(x, y) / 2.6, 0, 0.85), nz = fbm(x * 0.5, y * 0.9, 340) - 0.5;
    let a = 0, b = 0, g = 0; // average a few nearby lands, so one melts into the next
    for (const [ox, oy] of [[0, 0], [1.1, 0.5], [-1.1, -0.5], [0.4, -1.2], [-0.4, 1.2]]) {
      const T = BD[bdTheme(r, x + ox, y + oy, low && d > 2.4 ? 99 : d)], k = clamp((d - (T === BD.coast ? 1.8 : 3)) / 2.4 + nz * 0.8, 0, 1), P0 = bdRgb(T.base), P1 = bdRgb(T.far), M = low && r === 'mount' ? BD_AIR : bdRgb(T.mist), Fg = bdRgb(T.fog);
      a += lerp(lerp(lerp(P0[0], P1[0], k), M[0], m), Fg[0], fg); b += lerp(lerp(lerp(P0[1], P1[1], k), M[1], m), Fg[1], fg); g += lerp(lerp(lerp(P0[2], P1[2], k), M[2], m), Fg[2], fg);
    }
    a = lerp(a, 5 * 40, sh * 0.8); b = lerp(b, 5 * 58, sh * 0.8); g = lerp(g, 5 * 104, sh * 0.8); // the foot of the drop lies in deep shade
    const s = 1 + nz * 0.34 * (1 - m), q = (j * N + i) * 4; im.data[q] = a / 5 * s; im.data[q + 1] = b / 5 * s; im.data[q + 2] = g / 5 * s; im.data[q + 3] = 255;
  }
  lc.putImageData(im, 0, 0); yield;
  c.save(); c.beginPath();
  for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) if (inn(x, y)) c.rect(x * TILE - 0.3, y * TILE - 0.3, TILE + 0.6, TILE + 0.6);
  c.clip(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(lo, X0 - 8, Y0 - 8, N * 8, N * 8); c.restore();
  // 2. what is near the sea: lines of swell
  c.lineCap = 'round';
  for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) {
    const d = dAt(x + 0.5, y + 0.5); if (d < 2.6 || bdAbove(r, x + 0.5, y + 0.5) || bdTheme(r, x + 0.5, y + 0.5, d) !== 'coast') continue;
    const u = hash2(x, y, 341), v = hash2(x, y, 342), m = bdHaze(d); if (u > 0.75) continue;
    c.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - m)).toFixed(3) + ')'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x * TILE + u * 32, y * TILE + v * 32, 8 + v * 9, 3, 0, 3.5, 5.9); c.stroke();
    if (v > 0.5) { c.strokeStyle = 'rgba(24,96,140,' + (0.3 * (1 - m)).toFixed(3) + ')'; c.beginPath(); c.ellipse(x * TILE + v * 30, y * TILE + u * 40, 11, 3, 0, 3.4, 6); c.stroke(); }
  }
  // undergrowth: clumps of grass thick on the ground near the open land, thinning into the shade
  for (let j = y0 * 2 - 1; j <= y1 * 2 + 1; j++) for (let i = x0 * 2 - 1; i <= x1 * 2; i++) {
    const u = hash2(i, j, 343), v = hash2(i, j, 344), x = (i + u) / 2, y = (j + v) / 2, d = dAt(x, y); if (d < 0.1 || d > 4.5 || v < d * 0.16) continue;
    const th = bdTheme(r, x, y, d); if (th === 'mount' || th === 'desert' || (th === 'coast' && d > 1.7) || (th === 'swamp' && u > 0.4) || bdAbove(r, x, y) || eAt(x, y) < 2) continue;
    bdTuft(c, x * TILE, y * TILE, 7 + u * 6, mulberry(i * 977 + j), BD[th], bdHaze(d));
  }
  yield;
  // 3. gather everything that can reach into this piece; it is painted plane by plane, the farthest first, each from back to front
  const list = [], add = (y, minX, minY, maxX, fn, pl = 0) => { if (maxX > X0 && minX < X1 && minY < Y1 && y > Y0 - 26) list.push([y, list.length, fn, pl]); };
  const fits = (X, Y, w, h) => { const o = (px, py, k) => dAt(px / TILE, py / TILE) > k; return o(X - w * 0.92, Y - 4, -0.15) && o(X + w * 0.92, Y - 4, -0.15) && o(X, Y - h, 0.12) && o(X - w * 0.45, Y - h * 0.62, 0.05) && o(X + w * 0.45, Y - h * 0.62, 0.05) && o(X, Y, -0.35); };
  let low = false, level = false;
  for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) if (inn(x, y)) { if (bdAbove(r, x + 0.5, y + 0.5)) low = true; else level = true; }
  if (low) yield* bdBelow(c, r, dAt, eAt, X0, Y0, X1, Y1);
  if (level) for (let pl = 3; pl >= 0; pl--) {
    const PL = BD_PLANES[pl], sx = [3.1, 2.7, 1.3, 0.72][pl], sy = [1.5, 1.15, 0.52, 0.3][pl], rx = [4, 5, 3, 2][pl], dn = [5, 7, 4, 2][pl];
    for (let gy = Math.floor(y0 / sy) - 1; gy * sy < y1 + dn; gy++) for (let gx = Math.floor((x0 - rx) / sx); gx * sx < x1 + rx; gx++) {
      const u = hash2(gx, gy, 350 + pl * 9), v = hash2(gx, gy, 351 + pl * 9), s = hash2(gx, gy, 352 + pl * 9), x = (gx + (gy % 2 ? 0.5 : 0) + (u - 0.5) * 0.8) * sx, y = (gy + v * 0.9) * sy, d = dAt(x, y);
      if (d < PL.a || d >= PL.b || eAt(x, y) < 2.7) continue;
      if (bdAbove(r, x, y)) continue; // that country is painted by bdBelow
      const th = bdTheme(r, x, y, d), T = BD[th], gap = vnoise(x * 0.21 / PL.s, y * 0.16 / PL.s, 353 + pl);
      if (th !== 'forest' && gap < [0, 0.27, 0.4, 0.44][pl]) continue; // valleys and gaps, through which the next plane shows
      const hero = s > 0.8 && gap > 0.45, m = clamp(PL.m + 0.1 * (d - PL.a) / (PL.b - PL.a) + (u - 0.5) * 0.05, 0, 0.93);
      let w = (0.8 + s * 0.85 + (hero ? 0.75 : 0)) * TILE * PL.s * 1.5, h, kind = 0;
      if (th === 'mount') { w *= [0.8, 1.2, 1.55, 1.7][pl]; h = w * ([0.62, 1.12, 0.72, 0.6][pl] + v * 0.35 + (hero && pl ? 0.3 : 0)); } // foothills first, then the high peaks towering over them
      else if (th === 'desert') { if (u < 0.22) { kind = 1; w *= 1.2; h = w * 0.34; } else { h = w * (0.5 + v * 0.45 + (hero ? 0.45 : 0)); if (v > 0.75) { w *= 0.5; h *= 0.95; } } }
      else if (th === 'forest') { w *= 1.1; h = w * (0.55 + v * 0.35 + (hero ? 0.2 : 0)); }
      else if (th === 'swamp') { w *= 0.62; h = w * (1.35 + v * 0.35); }
      else { if (d > 3) { if (u < [0.4, 0.42, 0.74, 0.86][pl]) continue; kind = 1; w *= 0.36 + s * 0.2; h = w * (1.3 + v * 1.2); } else h = w * (0.55 + v * 0.35); }
      if (bdStepDown(r, x, y)) { w *= 0.62; h *= 0.62; }
      const X = x * TILE, Y = y * TILE; let ok = false; h = Math.min(h, 6 * TILE);
      for (let k = 0; k < 6 && !(ok = fits(X, Y, w, h)); k++) { w *= 0.8; h *= 0.84; }
      if (!ok || w < 26 * PL.s * (th === 'coast' || th === 'swamp' ? 0.5 : 1)) continue;
      const seed = strHash(pl + ',' + gx + ',' + gy);
      add(Y, X - w * 1.6, Y - h * 1.3, X + w * 1.9, () => {
        const rn = mulberry(seed);
        if (pl < 3 && !(th === 'coast' && d > 2)) bdSoft(c, X + w * 0.45, Y + 1, w * 1.2, h * 0.14 + 3, bdA(T.deep, 0.5 * (1 - m))); // its shadow on the ground to the lower right
        if (th === 'mount') bdMountain(c, X, Y, w, h, rn, T, m);
        else if (th === 'desert') kind ? bdDune(c, X, Y, w, h, rn, T, m) : bdMesa(c, X, Y, w, h, rn, T, m, { tier: s > 0.4 && pl < 2 });
        else if (th === 'forest') bdWood(c, X, Y, w, h, rn, T, m, pl);
        else if (th === 'swamp') bdMangrove(c, X, Y, w, h, rn, T, m);
        else bdMesa(c, X, Y, w, h, rn, T, m, { stack: kind, sea: 1, surf: d > 2.2 });
        if (d > 0.8 && th !== 'coast' && th !== 'swamp') bdSoft(c, X, Y + 3, w * 1.12, 6 + h * 0.07, bdA(bdMixHex(T.base, T.mist, 0.3 + m * 0.7), 0.8)); // the foot melts into the ground haze, never a hard line
      }, pl);
    }
    if (pl) list.push([1e9, 0, () => bdHazeBand(c, r, dAt, x0, y0, PL.a + 0.2, [0, 0.95, 1.5, 1.8][pl], [0, 0.72, 0.85, 0.7][pl]), pl]); // after this plane, before the next one nearer
    yield;
  }
  for (let y = y0 - 1; y < y1 + 3; y++) for (let x = x0 - 2; x < x1 + 2; x++) { // small things between them: pines, boulders, snags, cacti; only near by, and smaller with distance
    const u = hash2(x, y, 360), v = hash2(x, y, 361), X = (x + 0.15 + v * 0.7) * TILE, Y = (y + 0.2 + hash2(x, y, 362) * 0.75) * TILE, d = dAt(X / TILE, Y / TILE);
    if (u > 0.62 || d < 0.05 || d > 4.6 || bdAbove(r, X / TILE, Y / TILE) || eAt(x, y) < 2.4) continue;
    const pl = bdPlaneAt(d), th = bdTheme(r, X / TILE, Y / TILE, d), T = BD[th], m = bdHaze(d), s = TILE * (0.62 + v * 0.55) * [1.12, 0.62, 0.36, 0.2][pl];
    if (dAt(X / TILE, (Y - s * 1.15) / TILE) < 0) continue;
    add(Y, X - 24, Y - 50, X + 24, () => {
      const rn = mulberry(strHash(x + '.' + y));
      if (th === 'mount') { if (u < 0.42) for (let k = 0; k < (pl ? 4 : 2) + (u < 0.2 ? 1 : 0); k++) bdPine(c, X + (k - 0.7 + rn() * 0.7) * s * 0.42, Y + rn() * s * 0.45 - 2, s * (0.8 + rn() * 0.45), T, m, true); else bdCrag(c, X, Y, s * 0.42, s * 0.5, rn, bdPalHaze(ICEPAL, T, m), ['#ffffff', '#cfdcf0']); }
      else if (th === 'desert') { if (u < 0.2) { const g = bdMix('#3f9a58', T.mist, m), l = bdMix('#7cc971', T.mist, m); for (const [col, w, o] of [[g, 5, 0], [l, 1.5, -1.3]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X + o, Y); c.lineTo(X + o, Y - s * 0.75); c.moveTo(X + o, Y - s * 0.3); c.lineTo(X + s * 0.24 + o, Y - s * 0.34); c.lineTo(X + s * 0.24 + o, Y - s * 0.56); c.moveTo(X + o, Y - s * 0.22); c.lineTo(X - s * 0.22 + o, Y - s * 0.26); c.lineTo(X - s * 0.22 + o, Y - s * 0.44); c.stroke(); } } else bdCrag(c, X, Y, s * 0.42, s * 0.42, rn, bdPalHaze(MESAPAL, T, m), null); }
      else if (th === 'forest') { if (u < 0.35) bdPine(c, X, Y, s * 1.35, T, m, false, v > 0.86); else bdCrown(c, X, Y - s * 0.3, s * 0.42, s * 0.36, rn, T, m, v > 0.88); }
      else if (th === 'swamp') { if (u < 0.12) bdSnag(c, X, Y, s * 1.3, rn, T, m); else if (u < 0.36) { c.lineWidth = 1.4; for (let k = 0; k < 6; k++) { const bx = X + k * 3.2 - 8, l = s * (0.35 + rn() * 0.4); line(c, bx, Y, bx + (rn() - 0.5) * 6, Y - l, bdMix(k % 2 ? '#8fae62' : '#5f8a56', T.mist, m), 1.5); if (k % 3 === 0) ell(c, bx, Y - l, 1.5, 3.4, bdMix('#7a4a32', T.mist, m)); } } else { ell(c, X, Y, s * 0.55, s * 0.15, bdA('#7fc3c4', 0.55 * (1 - m))); line(c, X - 6, Y - 1, X + 5, Y - 1, 'rgba(235,255,250,' + (0.6 * (1 - m)).toFixed(3) + ')', 1.2); } }
      else if (d < 2.8) { if (u < 0.3) bdCrown(c, X, Y - s * 0.22, s * 0.36, s * 0.27, rn, BD.forest, m); else bdCrag(c, X, Y, s * 0.4, s * 0.4, rn, bdPalHaze(SHOREPAL, T, m), null); }
    }, pl);
  }
  // 4. the first step up from (or down off) the open land
  const lips = [], sides = [];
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
    if (bdAbove(r, x + 0.5, y + 0.5) && r === 'mount') { if (Wt) sides.push([x, y, -1]); if (E) sides.push([x, y, 1]); }
    else for (let k = 0; k < 2; k++) {
      const u = hash2(x * 2 + k, y, 370), v = hash2(x, y * 2 + k, 371);
      if (S_) crag((x + 0.25 + k * 0.5) * TILE + (u - 0.5) * 8, (y + 1) * TILE + (gAt(x, y + 1) === G.CLIFF ? 3 : 1) + v * 4, 10 + u * 9, 14 + v * 20, k);
      if (Wt) crag(x * TILE + 8 + u * 20, (y + 0.4 + k * 0.5) * TILE + v * 5, 11 + v * 8, 17 + u * 17, k + 2);
      if (E) crag((x + 1) * TILE - 10 - u * 20, (y + 0.4 + k * 0.5) * TILE + v * 5, 11 + v * 8, 17 + u * 17, k + 4);
      if (N_ && gAt(x, y - 1) === G.CHASM) crag((x + 0.25 + k * 0.5) * TILE + (u - 0.5) * 8, y * TILE + 9 + v * 7, 7 + u * 7, 8 + v * 9, k + 6);
    }
  }
  yield; list.sort((a, b) => b[3] - a[3] || a[0] - b[0] || a[1] - b[1]);
  for (const it of list) { it[2](); yield; }
  for (const e of sides) bdSide(c, ...e); for (const [x, y] of lips) bdLip(c, r, x, y);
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
  const f = bdField(r), gw = 7 * TILE, gh = 3.4 * TILE, sx = (x0 + x1) * 0.045, sy = (y0 + y1) * 0.045; // clouds over the low country slip past more slowly than the ledge you walk on
  const low = r === 'mount' || y1 > 111 * TILE || (r === 'swamp' && y1 > 91 * TILE), ox = low ? sx : 0, oy = low ? sy : 0;
  if (low && !Bd.shade) { const cv = document.createElement('canvas'); cv.width = 96; cv.height = 32; const p = cv.getContext('2d'); p.drawImage(Bd.puff, 0, 0, 96, 32); p.globalCompositeOperation = 'source-in'; p.fillStyle = '#1c2c60'; p.fillRect(0, 0, 96, 32); Bd.shade = cv; }
  for (let gy = Math.floor((y0 - oy) / gh); gy <= (y1 - oy) / gh; gy++) for (let gx = Math.floor((x0 - ox) / gw) - 1; gx <= (x1 - ox) / gw + 1; gx++) {
    const u = hash2(gx, gy, 380), v = hash2(gx, gy, 381), X = (gx + u) * gw + Math.sin(Game.time * (0.09 + v * 0.06) + u * 9) * 30 + ox, Y = (gy + v) * gh + oy, d = bdDist(f, X / TILE, Y / TILE);
    if (d < 1.6) continue;
    const dn = bdAbove(r, X / TILE, Y / TILE); if (!dn && d < 2.2) continue;
    const w = dn ? 90 + u * 90 : 150 + u * 110, dl = Math.min(d, bdDist(f, (X - w * 0.42) / TILE, Y / TILE), bdDist(f, (X + w * 0.42) / TILE, Y / TILE), dn ? bdDist(f, X / TILE, (Y - w / 7) / TILE) : 99); if (dl < 0.4) continue;
    const al = a * clamp((dl - 0.4) / 1.5, 0, 1);
    if (dn) { c.globalAlpha = al * 0.34; c.drawImage(Bd.shade, X - w / 2 + 16, Y - w / 6 + 22, w, w / 3); }
    c.globalAlpha = al * (dn ? 0.75 : 0.32); c.drawImage(Bd.puff, X - w / 2, Y - w / 6, w, w / 3);
  }
  c.globalAlpha = 1;
}
{ // a gate opening in a border wall changes the backdrop beside it
  const fd = flushDirty; flushDirty = function () {
    for (let i = 0; i < W.dirty.length; i += 2) { const x = W.dirty[i], y = W.dirty[i + 1]; if (y < OVER_H + 1 && (x < 4 || y < 10 || y > 110 || (x > 91 && x < 99) || (x > 131 && x < 139) || y === 61 || y === 91)) { Bd.d = {}; Veil.chunks.clear(); break; } }
    fd();
  };
}
