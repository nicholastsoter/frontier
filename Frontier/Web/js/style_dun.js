'use strict';
/* style_dun.js: how the five dungeons look. Load after levels.js.
   Each room is painted once onto its own canvas (floor, pits, walls, shadows) and reused every frame.
   Every room owns the inner half of the walls around it, so two rooms side by side always join into one clean wall.
   The view is the same as outdoors: we look from the south and a little above, light falls from the upper left.
     north wall: a tall lit face with its top above it      south wall: only its top, drawn over your feet
     west and east walls: thin tops, seen from above        doors, torches and moving water: drawn live on top */

const DS = {
  FACE: 46, CAP: 15, FADE: 26, RES: 2, BLK: 20,       // face height, wall top width, fade into the dark, canvas scale, block height
  rooms: new Map(), blk: [], blocks: {}, doorAt: null, anim: {}, view: [], sp: {},
};
const DTH = [
  { void: '#0d0a08', floor: '#8b6d49', f2: '#a3835a', f3: '#6f5437', line: '#543d28', face: '#74533a', fHi: '#9b7450', fLo: '#432f20', cap: '#a98a5e', capHi: '#dcc08a', capLo: '#5e4630', ink: '38,22,14', shade: '#7a6c9e', trim: '#7fae52', stone: '#a59a86', gem: '#ffb14a', glow: '255,176,84' },
  { void: '#120c0a', floor: '#d2ab6c', f2: '#e2c083', f3: '#bd9355', line: '#94693a', face: '#b57c47', fHi: '#dca469', fLo: '#74472a', cap: '#ecca8e', capHi: '#fff0c4', capLo: '#a87846', ink: '84,40,20', shade: '#a9829a', trim: '#3f9c9a', stone: '#d9b27a', gem: '#ffcf4a', glow: '255,170,74' },
  { void: '#061015', floor: '#4f8c90', f2: '#64a3a3', f3: '#3d7580', line: '#275560', face: '#376b78', fHi: '#5a96a0', fLo: '#1b3d49', cap: '#8fbdb6', capHi: '#d6f2e6', capLo: '#3f6f76', ink: '8,34,50', shade: '#6f86bd', trim: '#ff8f8a', stone: '#8aa9a8', gem: '#7ff0e0', glow: '255,196,110' },
  { void: '#0a1424', floor: '#b4d2e8', f2: '#cbe3f3', f3: '#9dbfdc', line: '#7ba3c8', face: '#7ba6d0', fHi: '#b5d8f0', fLo: '#46709f', cap: '#eaf4fc', capHi: '#ffffff', capLo: '#9dbcdc', ink: '30,62,112', shade: '#a9b6e6', trim: '#ffffff', stone: '#a9c4de', gem: '#9fe8ff', glow: '255,178,96' },
  { void: '#a9c4ee', floor: '#e6e6f2', f2: '#f5f4fb', f3: '#d3d6ea', line: '#b4b9d8', face: '#bcc3e2', fHi: '#eceffb', fLo: '#8189b8', cap: '#f8f7ff', capHi: '#ffffff', capLo: '#b9bedd', ink: '60,66,120', shade: '#a5a6e0', trim: '#e3b14a', stone: '#dcdff0', gem: '#ffe27a', glow: '255,214,130' },
];
const dMixC = {};
function dMix(a, b, k) { // blend two #rrggbb colours
  if (a.length !== 7 || b.length !== 7) return a;
  const q = a + b + (k * 50 | 0); if (dMixC[q]) return dMixC[q];
  const n = parseInt(a.slice(1), 16), m = parseInt(b.slice(1), 16), f = (s) => Math.round(lerp((n >> s) & 255, (m >> s) & 255, k));
  return (dMixC[q] = '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1));
}
const dLt = (c, k) => dMix(c, '#fff6dc', k), dDk = (c, k) => dMix(c, '#1c1440', k);
const dMul = (c, i, fn, a = 0.8) => { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = a; c.fillStyle = DTH[i].shade; fn(); c.restore(); };
const dRect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function dGrad(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([k, col]) => g.addColorStop(k, col)); return g; }
/** A round solid: lit on its upper left, dark on its lower right. */
function dBall(c, x, y, rx, ry, col, rot = 0) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(1, ry / rx);
  if (col === '#ffffff') c.fillStyle = col;
  else { const g = c.createRadialGradient(-rx * 0.38, -rx * 0.45, rx * 0.08, 0, 0, rx * 1.08); g.addColorStop(0, dLt(col, 0.5)); g.addColorStop(0.42, col); g.addColorStop(1, dDk(col, 0.48)); c.fillStyle = g; }
  c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
}
/** An upright rounded solid (a post, a jar, a body) lit across its width. */
function dTube(c, x, y, w, h, r, col) {
  c.fillStyle = col === '#ffffff' ? col : dGrad(c, x, 0, x + w, 0, [[0, dLt(col, 0.12)], [0.26, dLt(col, 0.42)], [0.55, col], [1, dDk(col, 0.45)]]);
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
}
const dunBandOf = (x, y) => (inMap(x, y) && y >= 267 && W.biome[ti(x, y)] >= B.L0 && W.biome[ti(x, y)] <= B.L4 ? W.biome[ti(x, y)] - B.L0 : -1);
const dNumber = (L, r) => L.i * 97 + r.k * 13 + 5;
const dGeo = (r) => ({ X0: (r.x0 + 1) * TILE, X1: (r.x0 + 14) * TILE, Y0: (r.y0 + 1) * TILE, Y1: (r.y0 + 9) * TILE });
const dDoorsOf = (L, r) => L.doors.filter((d) => d.a === r.id || d.b === r.id).map((d) => {
  const x = d.tiles[0][0], y = d.tiles[0][1], side = !d.side ? (y === r.y0 ? 'N' : 'S') : (x === r.x0 ? 'W' : 'E');
  return { d, side, n: L.doors.indexOf(d) };
});
const dSkyKind = (r, ix, iy) => { const p = (DUN_PAT[r.p] || DUN_PAT.open)(ix, iy); return p; };

// ---------- The floor ----------
function dStone(c, x, y, w, h, col, ink, rnd) { // one paving stone: uneven corners, a lit top-left bevel, a shaded lower-right one
  const j = () => rnd() * 2.4, p = [x + 1 + j(), y + 0.6 + j() * 0.5, x + w - 1 - j(), y + 0.6 + j() * 0.5, x + w - 0.6 - j() * 0.4, y + h * 0.5, x + w - 1 - j(), y + h - 0.8 - j() * 0.4, x + 1 + j(), y + h - 0.8 - j() * 0.4, x + 0.6 + j() * 0.4, y + h * 0.5];
  poly(c, p, col);
  if (rnd() < 0.6) { const m = 0.3 + rnd() * 0.4; poly(c, [p[0], p[1], p[2], p[3], x + w * m, y + h * 0.55], 'rgba(255,248,220,' + (0.05 + rnd() * 0.11) + ')'); poly(c, [p[6], p[7], p[8], p[9], x + w * m, y + h * 0.55], 'rgba(' + ink + ',' + (0.04 + rnd() * 0.1) + ')'); }
  line(c, p[0] + 1, p[1] + 0.8, p[2] - 1, p[3] + 0.8, 'rgba(255,250,225,.42)', 1.3); line(c, p[0] + 0.7, p[1] + 1, p[8] + 0.7, p[9] - 1, 'rgba(255,250,225,.24)', 1.1);
  line(c, p[8] + 1, p[9] - 0.6, p[6] - 1, p[7] - 0.6, 'rgba(' + ink + ',.34)', 1.3); line(c, p[2] - 0.6, p[3] + 1, p[6] - 0.6, p[7] - 1, 'rgba(' + ink + ',.26)', 1.2);
}
function dSlabs(c, i, G2, rnd, big) { // cut stone laid in courses, every piece a different length; never a checkerboard
  const T = DTH[i], broad = mulberry(i + 3)() * 9; let y = G2.Y0 - 34;
  dRect(c, G2.X0 - 34, G2.Y0 - 34, G2.X1 - G2.X0 + 68, G2.Y1 - G2.Y0 + 68, dDk(T.line, 0.14));
  while (y < G2.Y1 + 34) {
    const hh = big[0] + rnd() * big[1]; let x = G2.X0 - 34 - rnd() * 40;
    while (x < G2.X1 + 34) {
      const w = big[2] + rnd() * rnd() * big[3], n = vnoise(x * 0.012 + broad, y * 0.016, 5) * 0.65 + rnd() * 0.35, col = n > 0.5 ? dMix(T.floor, T.f2, Math.min(1, (n - 0.5) * 2.6)) : dMix(T.floor, T.f3, Math.min(1, (0.5 - n) * 2.6));
      if (w > 26 && rnd() < 0.2) { dStone(c, x, y, w, hh * 0.5, col, T.ink, rnd); dStone(c, x, y + hh * 0.5, w * 0.55, hh * 0.5, dDk(col, 0.06), T.ink, rnd); dStone(c, x + w * 0.55, y + hh * 0.5, w * 0.45, hh * 0.5, dLt(col, 0.06), T.ink, rnd); } else dStone(c, x, y, w, hh, col, T.ink, rnd);
      const q = rnd();
      if (q < 0.1) { const a = x + w * (0.25 + rnd() * 0.4); c.strokeStyle = 'rgba(' + T.ink + ',.5)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(a, y + 1); c.lineTo(a + 4, y + hh * 0.35); c.lineTo(a + 1, y + hh * 0.6); c.lineTo(a + 6, y + hh - 1); c.moveTo(a + 1, y + hh * 0.6); c.lineTo(a - 6, y + hh * 0.8); c.stroke(); c.strokeStyle = 'rgba(255,250,225,.3)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(a + 1.1, y + 1.6); c.lineTo(a + 5.1, y + hh * 0.35 + 0.6); c.stroke(); }
      else if (q < 0.16) { for (let k = 0; k < 4; k++) circ(c, x + 4 + rnd() * (w - 8), y + 4 + rnd() * (hh - 8), 0.7 + rnd() * 0.6, 'rgba(' + T.ink + ',.35)'); }
      x += w;
    }
    y += hh;
  }
}
/** A clump of blades: dark at the root, bright at the tip. */
function dTuft(c, x, y, n, h, dark, light, rnd) {
  ell(c, x + 2, y + 0.6, n * 0.9 + 2, 2, 'rgba(10,14,20,.3)');
  for (let q = 0; q < 2; q++) for (let k = 0; k < n; k++) { const u = (k / Math.max(1, n - 1) - 0.5) * 2, l = h * (1 - Math.abs(u) * 0.35) * (0.7 + rnd() * 0.5) * (q ? 0.72 : 1), bx = x + u * n * 0.65, tx = bx + u * l * 0.55 + rnd() * 2, ty = y - l; c.fillStyle = q ? light : dark; c.beginPath(); c.moveTo(bx - 1.2, y); c.quadraticCurveTo(bx - 0.6 + u, y - l * 0.6, tx, ty); c.quadraticCurveTo(bx + 0.9 + u, y - l * 0.5, bx + 1.2, y); c.fill(); }
}
/** A broken piece of stone with a clear lit top, a mid side and a dark side. */
function dRock(c, x, y, q, col, rnd) {
  const h = q * (0.85 + rnd() * 0.35), l = q * (0.95 + rnd() * 0.2), m = x + (rnd() - 0.6) * q * 0.4;
  poly(c, [x - l * 0.6, y + 1, x + l, y - q * 0.2, x + l * 1.8, y + q * 0.42, x + l * 0.6, y + q * 0.42], 'rgba(14,10,40,.36)');
  poly(c, [x - l, y, x - l * 0.8, y - h * 0.6, m, y - h, m + q * 0.2, y - h * 0.35, x - q * 0.1, y + q * 0.24], dLt(col, 0.14)); poly(c, [x - l * 0.8, y - h * 0.6, m, y - h, x + l * 0.6, y - h * 0.72, m + q * 0.2, y - h * 0.35], dLt(col, 0.52)); poly(c, [m + q * 0.2, y - h * 0.35, x + l * 0.6, y - h * 0.72, x + l, y - h * 0.1, x + l * 0.72, y + q * 0.16, x - q * 0.1, y + q * 0.24], dDk(col, 0.42));
}
function dFloor(c, L, r, G2, rnd) {
  const i = L.i, T = DTH[i], W0 = G2.X1 - G2.X0, H0 = G2.Y1 - G2.Y0, any = () => [G2.X0 + rnd() * W0, G2.Y0 + rnd() * H0];
  if (i === 0) { // trodden earth with old paving showing through
    dRect(c, G2.X0 - 34, G2.Y0 - 34, W0 + 68, H0 + 68, T.floor);
    for (let n = 0; n < 34; n++) { const [x, y] = any(); lvSoft(c, x, y, 34 + rnd() * 34, 15 + rnd() * 16, n % 2 ? 'rgba(178,146,100,.3)' : 'rgba(84,58,36,.3)', -0.3); }
    for (let y = G2.Y0 - 30, q = 0; y < G2.Y1 + 30; y += 11.5, q++) for (let x = G2.X0 - 30 + (q % 2) * 8; x < G2.X1 + 30; x += 16) { // cobbles, sinking under the earth here and there
      const v = vnoise(x * 0.016 + r.k * 7, y * 0.024 + L.i, 8) + (rnd() - 0.5) * 0.24; if (v < 0.36) continue; const a = x + (rnd() - 0.5) * 6, b = y + (rnd() - 0.5) * 4, w = 6 + rnd() * 3, h = 4.4 + rnd() * 1.8, col = dMix('#a8946f', '#77603f', rnd() * 0.75 + (v < 0.46 ? 0.25 : 0)); ell(c, a + 1, b + 1.6, w + 0.8, h + 0.6, 'rgba(' + T.ink + ',.62)'); ell(c, a, b, w, h, dDk(col, 0.28)); ell(c, a - 0.7, b - 0.8, w - 1.2, h - 1.1, col); ell(c, a - w * 0.28, b - h * 0.36, w * 0.48, h * 0.34, dLt(col, 0.34)); }
    const laid = []; for (let n = 0; n < 40 && laid.length < 7; n++) { // a few sunken flagstones together, no two the same, never on top of each other
      const [x, y] = any(); if (laid.some((q) => Math.hypot(q[0] - x, (q[1] - y) * 1.3) < 92)) continue; laid.push([x, y]);
      let oy = 0; for (let q = 0; q < 2 + (rnd() < 0.4 ? 1 : 0); q++) { const h = 13 + rnd() * 7; let ox = -rnd() * 14; for (let k = 0; k < 2 + (rnd() < 0.5 ? 1 : 0); k++) { const w = 15 + rnd() * 17; if (rnd() > 0.14) { const a = x + ox, b = y + oy, col = dMix('#9b8a6c', T.floor, 0.15 + rnd() * 0.5), pts = [a + 2 + rnd() * 3, b + rnd() * 2, a + w - 2 - rnd() * 3, b + rnd() * 2, a + w, b + h * 0.6, a + w - 3 - rnd() * 4, b + h, a + 3, b + h - rnd() * 2, a, b + h * 0.45], j = (dx, dy) => pts.map((v, m) => v + (m % 2 ? dy : dx)); c.lineJoin = 'round'; poly(c, j(1.2, 2), 'rgba(' + T.ink + ',.5)'); poly(c, pts, col); c.strokeStyle = col; c.lineWidth = 2; c.stroke(); line(c, pts[0] + 1, pts[1] + 0.6, pts[2] - 1, pts[3] + 0.6, 'rgba(255,244,210,.34)', 1.4); line(c, pts[0], pts[1] + 1, pts[10] + 0.6, pts[11], 'rgba(255,244,210,.2)', 1.1); } ox += w + 4; } oy += h + 4; }
    }
    for (let n = 0; n < 90; n++) { const [x, y] = any(), s = 1  + rnd() * 2; ell(c, x + 1, y + 1.2, s * 1.2, s * 0.8, 'rgba(' + T.ink + ',.4)'); ell(c, x, y, s * 1.2, s * 0.85, dMix('#b7a17c', '#7d6345', rnd())); }
    for (let n = 0; n < 7; n++) { const e = rnd() < 0.5, x = e ? (rnd() < 0.5 ? G2.X0 + 10 : G2.X1 - 12) : G2.X0 + rnd() * W0, y = e ? G2.Y0 + rnd() * H0 : (rnd() < 0.5 ? G2.Y0 + 16 : G2.Y1 - 10); lvSoft(c, x, y, 26, 13, 'rgba(74,112,50,.6)'); for (let k = 0; k < 5; k++) dTuft(c, x + (rnd() - 0.5) * 40, y + (rnd() - 0.4) * 16, 5, 8 + rnd() * 4, '#3f6a34', '#a8d25c', rnd); for (let k = 0; k < 7; k++) circ(c, x + (rnd() - 0.5) * 38, y + (rnd() - 0.5) * 16, 1.6 + rnd() * 1.4, k % 2 ? '#8fbe58' : '#5c8a42'); }
  } else if (i === 1) {
    dSlabs(c, i, G2, rnd, [22, 8, 24, 38]);
    for (let n = 0; n < 12; n++) { const [x, y] = any(); lvSoft(c, x, y, 40, 18, n % 2 ? 'rgba(255,232,172,.24)' : 'rgba(150,92,50,.14)', -0.2); }
    for (const [x, y, a, b] of [[G2.X0 + 8, G2.Y1 - 6, 74, 30], [G2.X1 - 4, G2.Y0 + 16, 60, 24], [G2.X1 - 10, G2.Y1 - 4, 46, 20]]) { lvSoft(c, x + 4, y + 4, a, b, 'rgba(150,96,48,.3)'); lvSoft(c, x, y, a, b, 'rgba(244,214,146,.95)'); } // blown sand in the corners
  } else if (i === 2) {
    dSlabs(c, i, G2, rnd, [18, 8, 20, 30]);
    for (let n = 0; n < 12; n++) { const [x, y] = any(); lvSoft(c, x, y, 44, 20, n % 2 ? 'rgba(150,226,206,.16)' : 'rgba(16,52,78,.22)', 0.2); }
    for (let n = 0; n < 5; n++) { const [x, y] = any(), a = 18 + rnd() * 16; ell(c, x + 1, y + 1.4, a + 1.5, a * 0.42 + 1.5, 'rgba(8,40,54,.4)'); ell(c, x, y, a, a * 0.42, '#6fc0c6'); ell(c, x + 2, y + 2, a * 0.8, a * 0.28, '#4ea2b2'); ell(c, x - a * 0.35, y - a * 0.16, a * 0.36, a * 0.08, 'rgba(255,255,255,.7)'); } // standing water
    for (let n = 0; n < 6; n++) { const [x, y] = any(); for (let k = 0; k < 4; k++) circ(c, x + rnd() * 14, y + rnd() * 9, 1.4 + rnd(), k % 2 ? '#7fb07a' : '#3f7f68'); }
  } else if (i === 3) {
    dSlabs(c, i, G2, rnd, [27, 11, 32, 46]);
    for (let n = 0; n < 12; n++) { const [x, y] = any(); lvSoft(c, x, y, 50, 18, n % 2 ? 'rgba(255,255,255,.4)' : 'rgba(96,140,200,.2)', -0.5); }
    for (let n = 0; n < 9; n++) { const [x, y] = any(); line(c, x, y, x + 18 + rnd() * 16, y - 10 - rnd() * 8, 'rgba(255,255,255,.55)', 1.6); line(c, x + 7, y + 3, x + 17, y - 3, 'rgba(255,255,255,.4)', 1.1); }
    for (const [x, y, a, b] of [[G2.X0 + 6, G2.Y1 - 4, 70, 24], [G2.X1 - 4, G2.Y0 + 12, 58, 20], [G2.X0 + W0 * 0.7, G2.Y1 - 2, 60, 12]]) { lvSoft(c, x + 3, y + 5, a, b, 'rgba(90,130,196,.35)'); lvSoft(c, x, y, a, b, 'rgba(255,255,255,1)'); }
  } else {
    dSlabs(c, i, G2, rnd, [26, 6, 30, 32]);
    for (let n = 0; n < 10; n++) { const [x, y] = any(); lvSoft(c, x, y, 46, 18, n % 2 ? 'rgba(255,255,255,.5)' : 'rgba(150,160,216,.17)', -0.3); }
  }
  // a laid border and, in the open halls, a medallion: the room was built by somebody
  if (i !== 0) {
    c.strokeStyle = 'rgba(' + T.ink + ',.3)'; c.lineWidth = 1.4; c.strokeRect(G2.X0 + 13, G2.Y0 + 13, W0 - 26, H0 - 26);
    c.strokeStyle = i === 4 ? '#e8c46c' : i === 1 ? 'rgba(63,156,154,.7)' : i === 2 ? 'rgba(150,214,200,.55)' : 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.strokeRect(G2.X0 + 16, G2.Y0 + 16, W0 - 32, H0 - 32);
  }
  if (r.p === 'open') {
    const x = (G2.X0 + G2.X1) / 2, y = (G2.Y0 + G2.Y1) / 2, col = i === 4 ? '#e3b14a' : i === 0 ? '#c9ac78' : i === 1 ? '#3f9c9a' : i === 2 ? '#a5dccd' : '#ffffff';
    c.save(); c.translate(x, y); c.scale(1, 0.72); c.globalAlpha = i === 0 ? 0.4 : 0.75; c.strokeStyle = col;
    c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 54, 0, TAU); c.stroke();
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; poly(c, [Math.cos(a) * 50, Math.sin(a) * 50, Math.cos(a + 0.2) * 20, Math.sin(a + 0.2) * 20, Math.cos(a - 0.2) * 20, Math.sin(a - 0.2) * 20], col); }
    c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.stroke(); c.restore();
  }
}

// ---------- Pits, pools and ice ----------
function dHoles(c, L, r) {
  const i = L.i, T = DTH[i], sky = i === 4, cells = { p: [], d: [], i: [] }, at = {};
  for (let iy = 0; iy < 8; iy++) for (let ix = 0; ix < 13; ix++) { let k = dSkyKind(r, ix, iy); if (sky && k) k = k === 'i' ? null : 'p'; if (k && k !== 'w') { cells[k].push([ix, iy]); at[ix + ',' + iy] = k; } }
  for (const kind of ['i', 'p', 'd']) {
    const cs = cells[kind]; if (!cs.length) continue;
    const X = (ix) => (r.x0 + 1 + ix) * TILE, Y = (iy) => (r.y0 + 1 + iy) * TILE, has = (x, y) => at[x + ',' + y] === kind;
    const path = (g, R, ox = 0, oy = 0) => { c.beginPath(); for (const [x, y] of cs) { const l = has(x - 1, y), q = has(x + 1, y), u = has(x, y - 1), dn = has(x, y + 1); c.roundRect(X(x) - g + ox, Y(y) - g + oy, TILE + g * 2, TILE + g * 2, [l || u ? 0 : R, q || u ? 0 : R, q || dn ? 0 : R, l || dn ? 0 : R]); } };
    if (kind === 'i') { // one sheet of clear ice, a finger lower than the floor
      path(4, 14); c.fillStyle = '#ffffff'; c.fill(); path(1.5, 12); c.fillStyle = '#6f9cc9'; c.fill(); path(0, 11);
      c.save(); c.clip(); const x0 = X(2), y0 = Y(1), x1 = X(11), y1 = Y(7);
      dRect(c, x0, y0, x1 - x0, y1 - y0, dGrad(c, x0, y0, x1, y1, [[0, '#8cc9ec'], [0.35, '#b4e4f7'], [0.6, '#94d0ef'], [1, '#6fb2de']]));
      for (let k = -3; k < 9; k++) { const a = x0 + k * 62; poly(c, [a, y1, a + 26, y1, a + 26 + 130, y0, a + 130, y0], 'rgba(255,255,255,' + (k % 2 ? 0.13 : 0.24) + ')'); }
      for (let k = 0; k < 7; k++) { const a = x0 + 24 + hash2(r.x0, k, 1) * 250, b = y0 + 20 + hash2(r.y0, k, 2) * 140; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(a, b); c.lineTo(a + 14, b + 8); c.lineTo(a + 26, b + 5); c.moveTo(a + 14, b + 8); c.lineTo(a + 18, b + 20); c.stroke(); }
      dMul(c, i, () => { c.beginPath(); c.rect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10); for (const [x, y] of cs) c.rect(X(x) + 7, Y(y) + 8, TILE, TILE); c.fill('evenodd'); }, 0);
      dRect(c, x0, y0, x1 - x0, 6, 'rgba(40,86,150,.35)'); dRect(c, x0, y0, 5, y1 - y0, 'rgba(40,86,150,.28)'); c.restore();
      continue;
    }
    const water = kind === 'd';
    // the lip: a raised ring of dressed stone round the edge
    path(7, 11, 3, 4); c.fillStyle = 'rgba(' + T.ink + ',.35)'; c.fill();
    path(6, 11); c.fillStyle = T.capLo; c.fill(); path(5, 10, -0.8, -0.8); c.fillStyle = T.cap; c.fill(); path(1.6, 8); c.fillStyle = dDk(T.face, 0.35); c.fill();
    path(0, 7); c.save(); c.clip(); const waterG = dGrad(c, X(2), Y(1), X(11), Y(7), [[0, '#175a7c'], [0.55, '#2a86a2'], [1, '#3a9fb4']]);
    for (const [x, y] of cs) {
      const px = X(x), py = Y(y);
      dRect(c, px, py, TILE + 0.5, TILE + 0.5, sky ? '#86ace0' : water ? waterG : '#07060a');
    }
    if (sky) for (const [x, y] of cs) { const h = hash2(x, y, r.k + 3); if (h > 0.45) lvSoft(c, X(x) + 16, Y(y) + 26, 16 + h * 14, 6 + h * 8, 'rgba(255,255,255,' + (0.1 + h * 0.6) + ')'); }
    for (const [x, y] of cs) { // the far wall of the hole goes down and away from us
      const px = X(x), py = Y(y);
      if (!has(x, y - 1)) {
        const dep = water ? 11 : 26;
        dRect(c, px, py, TILE + 0.5, dep, dGrad(c, 0, py, 0, py + dep, sky ? [[0, '#aab2da'], [0.45, '#8a92c4'], [1, 'rgba(120,150,214,0)']] : water ? [[0, T.face], [1, dDk(T.face, 0.45)]] : [[0, T.face], [0.4, dDk(T.face, 0.5)], [1, 'rgba(7,6,10,0)']]));
        if (!water) { for (let k = 0; k < 2; k++) dRect(c, px + 7 + k * 15 + hash2(x, k, 9) * 5, py + 1, 1.3, 13, 'rgba(' + T.ink + ',.45)'); dRect(c, px, py + 8, TILE + 0.5, 1.3, 'rgba(' + T.ink + ',.45)'); }
        dRect(c, px, py, TILE + 0.5, 3.5, 'rgba(' + T.ink + ',.5)');
        if (water) dRect(c, px, py + dep, TILE + 0.5, 1.6, 'rgba(220,255,250,.7)');
      }
      if (water) {
        const h1 = hash2(x, y, 41), h2 = hash2(x, y, 42);
        for (let k = 0; k < 2; k++) { const a = px + 4 + ((h1 * 31 + k * 17) % 26), b = py + 13 + ((h2 * 29 + k * 11) % 18); c.strokeStyle = 'rgba(150,226,232,.26)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(a - 9, b); c.quadraticCurveTo(a - 3, b - 6, a + 2, b); c.quadraticCurveTo(a + 7, b + 5, a + 13, b - 2); c.stroke(); }
      }
      if (!has(x - 1, y)) dRect(c, px, py, water ? 8 : 10, TILE + 0.5, dGrad(c, px, 0, px + 10, 0, [[0, sky ? 'rgba(120,130,190,.9)' : 'rgba(4,6,16,.75)'], [1, 'rgba(4,6,16,0)']]));
      if (!has(x, y + 1)) dRect(c, px, py + TILE - 2, TILE + 0.5, 2.5, water ? 'rgba(200,250,250,.45)' : 'rgba(255,240,210,.16)');
      if (!has(x + 1, y)) dRect(c, px + TILE - 2, py, 2.5, TILE + 0.5, water ? 'rgba(200,250,250,.35)' : 'rgba(255,240,210,.13)');
    }
    c.restore();
    for (const [x, y] of cs) { const px = X(x), py = Y(y); if (!has(x, y + 1)) dRect(c, px + 2, py + TILE + 1, TILE - 4, 1.5, T.capHi); if (!has(x + 1, y)) dRect(c, px + TILE + 1, py + 2, 1.4, TILE - 4, T.capHi); if (!has(x, y - 1)) dRect(c, px, py - 5.5, TILE, 1.4, T.capHi); if (!has(x - 1, y)) dRect(c, px - 5.5, py, 1.4, TILE, T.capHi); }
  }
}

// ---------- Walls ----------
/** The tall face of a north wall, between x0 and x1, standing on yb. */
function dFace(c, i, x0, x1, yb, H, rnd, plain) {
  const T = DTH[i], w = x1 - x0, yt = yb - H;
  c.save(); c.beginPath(); c.rect(x0, yt, w, H); c.clip();
  dRect(c, x0, yt, w, H, T.face);
  if (i === 0) { // packed earth and fieldstone, held together by roots
    for (let k = 0; k < w / 4.6; k++) { const x = x0 + rnd() * w, y = yt + 6 + rnd() * (H - 10), a = 3.4 + rnd() * 5, b = 3 + rnd() * 3; ell(c, x + 1.2, y + 1.6, a, b, 'rgba(30,18,12,.6)'); dBall(c, x, y, a, b, dMix('#8f7758', '#6d553c', rnd())); }
    for (let k = 0; k < w / 22; k++) { const x = x0 + rnd() * w, d = (rnd() - 0.5) * 34, ww = 2 + rnd() * rnd() * 5; for (const [ox, col, lw] of [[1.6, 'rgba(26,14,8,.6)', ww + 1], [0, '#6b4527', ww], [-ww * 0.24, '#a97a4a', ww * 0.36]]) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + ox, yt - 2); c.bezierCurveTo(x + d + ox, yt + H * 0.35, x - d * 0.6 + ox, yt + H * 0.65, x + d * 0.8 + ox, yb + 2); c.stroke(); } }
  } else if (i === 4) { // a marble parapet: open sky between the balusters
    dRect(c, x0, yt, w, H, dGrad(c, 0, yt, 0, yb, [[0, '#8fb2ea'], [1, '#c9dcf8']]));
    for (let k = 0; k < w / 60; k++) lvSoft(c, x0 + rnd() * w, yb - 8 - rnd() * 16, 34, 10, 'rgba(255,255,255,.8)');
    for (let x = x0 - (x0 % 16) + 8; x < x1 + 8; x += 16) { dTube(c, x - 3, yt + 8, 6, H - 14, 2, '#ccd2ec'); dBall(c, x, yb - 18, 5.4, 9, '#d8dcf2'); }
    dRect(c, x0, yb - 10, w, 10, T.face); dRect(c, x0, yb - 10, w, 2, T.fHi); dRect(c, x0, yt, w, 9, T.face); dRect(c, x0, yt + 7, w, 2.4, T.trim); dRect(c, x0, yt + 9.4, w, 2, 'rgba(60,66,120,.35)');
    for (let x = x0 - (x0 % 96) + 48; x < x1 + 20; x += 96) { dTube(c, x - 9, yt, 18, H, 1, '#d5d9f0'); dRect(c, x - 11, yt + 6, 22, 4, T.trim); dRect(c, x - 11, yb - 9, 22, 9, dDk(T.face, 0.1)); dRect(c, x - 11, yb - 9, 22, 1.6, '#ffffff'); }
  } else { // cut blocks in three courses
    const rows = Math.max(1, Math.round(H / (i === 3 ? 15 : 11.5))), hh = H / rows;
    for (let q = 0; q < rows; q++) {
      let x = x0 - rnd() * 30; const y = yt + q * hh;
      while (x < x1) {
        const bw = (i === 3 ? 24 : 15) + rnd() * 19, k = rnd(), col = k < 0.5 ? dMix(T.face, T.fHi, k * 0.75) : dMix(T.face, T.fLo, (k - 0.5) * 0.7);
        dRect(c, x, y, bw, hh, T.fLo); rrect(c, x + 0.8, y + 0.8, bw - 1.6, hh - 1.6, 2, col);
        dRect(c, x + 2, y + 1, bw - 4, 1.6, T.fHi); dRect(c, x + 1, y + 2, 1.4, hh - 4, 'rgba(255,250,230,.28)'); dRect(c, x + bw - 2.6, y + 2, 1.7, hh - 4, 'rgba(' + T.ink + ',.35)');
        if (i === 3 && k > 0.4) { poly(c, [x + 3, y + hh - 3, x + bw * 0.45, y + 3, x + bw * 0.62, y + 3, x + 12, y + hh - 3], 'rgba(255,255,255,.3)'); }
        else if (rnd() < 0.16) line(c, x + bw * 0.4, y + 2, x + bw * 0.55, y + hh - 3, 'rgba(' + T.ink + ',.5)', 1.2);
        x += bw;
      }
    }
    if (i === 1) { // a carved band of turquoise and bronze
      dRect(c, x0, yt + 11, w, 9, '#8a5530'); dRect(c, x0, yt + 11, w, 1.4, 'rgba(60,24,10,.7)'); dRect(c, x0, yt + 19, w, 1.4, T.fHi);
      for (let x = x0 - (x0 % 22); x < x1; x += 22) { poly(c, [x + 3, yt + 18, x + 9, yt + 12.5, x + 15, yt + 18], '#4fb3ad'); circ(c, x + 19.5, yt + 15.6, 1.8, '#f0c86a'); }
    }
    if (i === 2) { // a tide line: dark and slimy below, dry above, shells where the water stood
      dRect(c, x0, yb - 17, w, 17, dGrad(c, 0, yb - 17, 0, yb, [[0, 'rgba(10,60,58,.25)'], [1, 'rgba(6,36,44,.65)']])); dRect(c, x0, yb - 18, w, 1.5, 'rgba(190,240,220,.45)');
      for (let k = 0; k < w / 26; k++) { const x = x0 + rnd() * w, y = yb - 12 - rnd() * 9; circ(c, x + 0.8, y + 1, 2.9, 'rgba(4,24,34,.6)'); circ(c, x, y, 2.6, '#cfe0d2'); circ(c, x + 0.2, y + 0.3, 1, '#4b6f74'); }
      for (let k = 0; k < (plain ? 0 : w / 120); k++) { const x = x0 + rnd() * w; for (const a of [-0.6, 0, 0.55]) { line(c, x + 1.3, yb - 1, x + 1.3 + a * 16, yb - 15 - rnd() * 5, 'rgba(6,30,44,.5)', 4); line(c, x, yb - 2, x + a * 16, yb - 15 - rnd() * 5, k % 2 ? '#e0707e' : '#f0a070', 3.4); } }
      for (let k = 0; k < w / 70; k++) { const x = x0 + rnd() * w, l = 12 + rnd() * 16; c.strokeStyle = '#4f8f62'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, yt); c.quadraticCurveTo(x + 5, yt + l * 0.5, x - 1, yt + l); c.stroke(); }
    }
  }
  // light runs out toward the foot of the wall
  dRect(c, x0, yb - H * 0.55, w, H * 0.55, dGrad(c, 0, yb - H * 0.55, 0, yb, [[0, 'rgba(' + T.ink + ',0)'], [1, 'rgba(' + T.ink + ',' + (i === 4 ? 0.22 : 0.5) + ')']]));
  dRect(c, x0, yt, w, 5, dGrad(c, 0, yt, 0, yt + 5, [[0, 'rgba(' + T.ink + ',.5)'], [1, 'rgba(' + T.ink + ',0)']]));
  c.restore();
  if (plain) return;
  if (i === 0) for (let k = 0; k < w / 17; k++) { const x = x0 + 6 + rnd() * (w - 12), l = 3 + rnd() * 9; ell(c, x + 1, yt + 3, 7, 3 + l * 0.35, 'rgba(24,30,14,.5)'); ell(c, x, yt + 1, 7, 2.6 + l * 0.3, dMix('#6f9a48', '#8fbe58', rnd())); if (rnd() < 0.3) line(c, x, yt + 2, x + 1, yt + 6 + l, '#5c8a42', 1.6); }
  if (i === 3) for (let k = 0; k < w / 15; k++) { const x = x0 + 5 + rnd() * (w - 10), l = 7 + rnd() * 13, q = 2 + rnd() * 1.6; poly(c, [x - q, yt, x + q, yt, x + 0.4, yt + l], '#d9eefb'); poly(c, [x, yt, x + q, yt, x + 0.4, yt + l], '#8fb8dd'); }
}
/** The flat top of a wall: a course of stones, bright because it faces the light. */
function dCap(c, i, x, y, w, h, rnd) {
  const T = DTH[i], hz = w > h, len = hz ? w : h;
  dRect(c, x, y, w, h, T.cap);
  for (let p = -rnd() * 20; p < len;) { const s = 13 + rnd() * 17, k = rnd(), col = k < 0.5 ? dMix(T.cap, T.capHi, k * 0.7) : dMix(T.cap, T.capLo, (k - 0.5) * 0.6), a = Math.max(0, p), b = Math.min(len, p + s); if (b > a) { if (hz) { dRect(c, x + a, y, b - a, h, col); if (i !== 3) dRect(c, x + b - 1.2, y, 1.2, h, 'rgba(' + T.ink + ',.32)'); } else { dRect(c, x, y + a, w, b - a, col); if (i !== 3) dRect(c, x, y + b - 1.2, w, 1.2, 'rgba(' + T.ink + ',.32)'); } } p += s; }
  if (i === 0) for (let k = 0; k < len / 20; k++) { const a = rnd() * len; ell(c, x + (hz ? a : rnd() * w), y + (hz ? rnd() * h : a), hz ? 9 : 5, hz ? 3.4 : 8, k % 2 ? 'rgba(127,174,82,.85)' : 'rgba(94,138,64,.85)'); }
  if (i === 2) for (let k = 0; k < len / 40; k++) { const a = rnd() * len; ell(c, x + (hz ? a : rnd() * w), y + (hz ? rnd() * h : a), 5, 4, 'rgba(84,140,110,.7)'); }
}
function dPaintRoom(L, r) {
  const i = L.i, T = DTH[i], G2 = dGeo(r), { X0, X1, Y0, Y1 } = G2, C = DS.CAP, F = DS.FADE, H = DS.FACE, bx = X0 - C - F, by = Y0 - H - C - F, bw = X1 - X0 + (C + F) * 2, bh = Y1 - by + C + F;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(bw * DS.RES); cv.height = Math.ceil(bh * DS.RES);
  const c = cv.getContext('2d'), rnd = mulberry(dNumber(L, r) * 7919), doors = dDoorsOf(L, r), S2 = {}; doors.forEach((o) => { S2[o.side] = o; });
  c.scale(DS.RES, DS.RES); c.translate(-bx, -by);
  dRect(c, bx, by, bw, bh, T.void);
  dFloor(c, L, r, G2, rnd); dHoles(c, L, r);
  // light hand blend: short strokes of the colours already there, on the floor only, before any crisp edge goes on
  { const sx = Math.round((X0 - bx) * DS.RES), sy = Math.round((Y0 - by) * DS.RES), sw = (X1 - X0) * DS.RES, sh = (Y1 - Y0) * DS.RES, img = c.getImageData(sx, sy, sw, sh).data, n = Math.round(sw * sh * 0.0042 * Math.min(1, Perf.quality + 0.2)); c.lineCap = 'round'; const fn = parseInt(T.floor.slice(1), 16), fr = fn >> 16, fg = (fn >> 8) & 255, fb = fn & 255;
    for (let k = 0; k < n; k++) { const x = Math.floor(rnd() * sw), y = Math.floor(rnd() * sh), j = (y * sw + x) * 4, a = -0.6 + (rnd() - 0.5) * 1.2, l = 1.5 + rnd() * 2.2; if (Math.abs(img[j] - fr) + Math.abs(img[j + 1] - fg) + Math.abs(img[j + 2] - fb) > 62) continue; c.strokeStyle = 'rgba(' + img[j] + ',' + img[j + 1] + ',' + img[j + 2] + ',.3)'; c.lineWidth = 1.6 + rnd() * 1.6; const wx = X0 + x / 2, wy = Y0 + y / 2; c.beginPath(); c.moveTo(wx - Math.cos(a) * l, wy - Math.sin(a) * l); c.lineTo(wx + Math.cos(a) * l, wy + Math.sin(a) * l); c.stroke(); } }
  // shadows on the floor: walls first, then blocks, all thrown to the lower right
  c.save(); c.beginPath(); c.rect(X0, Y0, X1 - X0, Y1 - Y0); c.clip();
  dRect(c, X0, Y0, X1 - X0, 40, dGrad(c, 0, Y0, 0, Y0 + 40, [[0, 'rgba(' + T.ink + ',' + (i > 2 ? 0.18 : 0.34) + ')'], [1, 'rgba(' + T.ink + ',0)']]));
  dRect(c, X0, Y0, 34, Y1 - Y0, dGrad(c, X0, 0, X0 + 34, 0, [[0, 'rgba(' + T.ink + ',' + (i > 2 ? 0.14 : 0.26) + ')'], [1, 'rgba(' + T.ink + ',0)']]));
  dRect(c, X1 - 16, Y0, 16, Y1 - Y0, dGrad(c, X1 - 16, 0, X1, 0, [[0, 'rgba(' + T.ink + ',0)'], [1, 'rgba(' + T.ink + ',.3)']]));
  dMul(c, i, () => {
    const gw = S2.W ? (r.y0 + 4) * TILE : Y1 + 20;
    c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y0); c.lineTo(X1, Y0 + 15); c.lineTo(X0 + 15, Y0 + 15); c.lineTo(X0 + 15, gw + 6); c.lineTo(X0, gw); c.closePath(); c.fill();
    if (S2.W) { const g2 = (r.y0 + 6) * TILE; c.beginPath(); c.moveTo(X0, g2 - 2); c.lineTo(X0 + 15, g2 + 9); c.lineTo(X0 + 15, Y1); c.lineTo(X0, Y1); c.fill(); }
    // blocks: one shape for the whole room, so shadows never double up
    c.beginPath();
    for (let iy = 0; iy < 8; iy++) for (let ix = 0; ix < 13; ix++) if (i !== 4 && dSkyKind(r, ix, iy) === 'w') { const x = X0 + ix * TILE, y = Y0 + iy * TILE; c.moveTo(x + 30, y); c.lineTo(x + 32, y - 6); c.lineTo(x + 50, y + 12); c.lineTo(x + 50, y + 42); c.lineTo(x + 18, y + 42); c.lineTo(x, y + 30); c.closePath(); }
    c.fill();
  }, i === 4 ? 0.75 : 0.95);
  c.restore();
  dClutter(c, L, r, G2, rnd, S2);
  // ---- walls ----
  const gapY0 = (r.y0 + 4) * TILE, gapY1 = (r.y0 + 6) * TILE, gx = (r.x0 + 7.5) * TILE, gw2 = 42;
  dFace(c, i, X0, X1, Y0, H, rnd);
  // the west wall stands in the light's way: its shadow leans across the north face
  dMul(c, i, () => { c.beginPath(); c.moveTo(X0, Y0 - H); c.lineTo(X0 + 4, Y0 - H); c.lineTo(X0 + 18, Y0); c.lineTo(X0, Y0); c.fill(); }, 0.85);
  dDecor(c, L, r, G2, rnd, S2);
  const yt = Y0 - H;
  dCap(c, i, X0 - C, yt - C, X1 - X0 + C * 2, C, rnd);
  dCap(c, i, X0 - C, yt, C, Y1 - yt, rnd); dCap(c, i, X1, yt, C, Y1 - yt, rnd);
  dCap(c, i, X0 - C, Y1, X1 - X0 + C * 2, C, rnd);
  // edges: the rim over the north face, the lit rim of the west wall, the shaded rim of the east wall, the near rim of the south wall
  dRect(c, X0 - 1, yt - 3.4, X1 - X0 + 2, 3.4, T.capHi); dRect(c, X0, yt, X1 - X0, 2, 'rgba(' + T.ink + ',.55)');
  dRect(c, X0 - 3.4, yt - 3.4, 3.4, Y1 - yt + 6.8, T.capHi); dRect(c, X0 - 0.4, yt, 1.4, Y1 - yt, 'rgba(' + T.ink + ',.45)');
  dRect(c, X1, yt - 1, 4.6, Y1 - yt + 1, dMix(T.capLo, T.fLo, 0.45)); dRect(c, X1 + 4.6, yt, 1.2, Y1 - yt, 'rgba(' + T.ink + ',.2)');
  dRect(c, X0 - 3.4, Y1, X1 - X0 + 6, 3, T.capHi); dRect(c, X0, Y1 - 1.4, X1 - X0, 1.4, 'rgba(' + T.ink + ',.4)');
  if (i === 3) { c.fillStyle = '#ffffff'; for (let x = X0 + 4; x < X1; x += 17) { c.beginPath(); c.ellipse(x + rnd() * 6, Y1 + 1, 10, 3.4, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + rnd() * 6, yt - 1, 10, 3.6, 0, 0, TAU); c.fill(); } }
  dLightMap(c, L, r, bx, by, bw, bh, S2);
  // the wall's thickness falls away into the dark
  const V = T.void, V0 = V + '00', ox0 = X0 - C, ox1 = X1 + C, oy0 = yt - C, oy1 = Y1 + C;
  const vf = [[0, dMix(T.capLo, V, 0.45)], [0.35, dMix(T.capLo, V, 0.75)], [1, V]];
  dRect(c, bx, by, ox0 - bx, bh, V); dRect(c, ox1, by, ox1 - bx, bh, V); dRect(c, bx, by, bw, oy0 - by, V); dRect(c, bx, oy1, bw, by + bh - oy1, V);
  const fade = (x0, y0, x1, y1, pts) => { c.fillStyle = dGrad(c, x0, y0, x1, y1, vf); c.beginPath(); c.moveTo(pts[0], pts[1]); for (let k = 2; k < pts.length; k += 2) c.lineTo(pts[k], pts[k + 1]); c.fill(); };
  const e = 20;
  fade(0, oy0, 0, oy0 - e, [ox0, oy0, ox1, oy0, ox1 + e, oy0 - e, ox0 - e, oy0 - e]); fade(0, oy1, 0, oy1 + e, [ox0, oy1, ox1, oy1, ox1 + e, oy1 + e, ox0 - e, oy1 + e]);
  fade(ox0, 0, ox0 - e, 0, [ox0, oy0, ox0 - e, oy0 - e, ox0 - e, oy1 + e, ox0, oy1]); fade(ox1, 0, ox1 + e, 0, [ox1, oy0, ox1 + e, oy0 - e, ox1 + e, oy1 + e, ox1, oy1]);
  // ---- doorways cut through the walls ----
  const pave = (x, y, w, h, vert) => { // a worn threshold
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); dRect(c, x, y, w, h, T.line);
    const n = vert ? Math.ceil(h / 16) : Math.ceil(w / 16); for (let k = 0; k < n; k++) { const col = dMix(T.floor, T.f3, 0.25 + (k % 2) * 0.35); if (vert) { rrect(c, x + 0.5, y + k * 16 + 0.6, w - 1, 14.8, 2, col); dRect(c, x + 1, y + k * 16 + 0.8, w - 2, 1.2, 'rgba(255,250,225,.3)'); } else { rrect(c, x + k * 16 + 0.6, y + 0.5, 14.8, h - 1, 2, col); dRect(c, x + k * 16 + 0.8, y + 1, 1.2, h - 2, 'rgba(255,250,225,.3)'); } }
    c.restore(); };
  for (const o of doors) {
    if (o.side === 'W' || o.side === 'E') {
      const w = o.side === 'W', x = w ? bx : X1, ww = C + F; pave(x, gapY0, ww, gapY1 - gapY0, false);
      dMul(c, i, () => c.fillRect(x, gapY0, ww, 14), 0.9);
      const pX = w ? X0 - C - 3 : X1 - 3, pw = C + 6; // two gate posts: the far one shows its face, the near one only its top
      dPost(c, i, pX, gapY0 - 58, pw, 24, 34); dPost(c, i, pX, gapY1 - 5, pw, 19, 7);
      if (w) dMul(c, i, () => { c.beginPath(); c.moveTo(pX + pw, gapY0 - 20); c.lineTo(pX + pw + 12, gapY0 - 6); c.lineTo(pX + pw + 12, gapY0 + 8); c.lineTo(pX, gapY0 + 8); c.lineTo(pX, gapY0); c.lineTo(pX + pw, gapY0); c.fill(); }, 0.8);
      // the way on is dark until you step into it
    } else if (o.side === 'S') {
      pave(gx - 43, Y1, 86, C + F, true); dMul(c, i, () => c.fillRect(gx - 43, Y1, 13, C + F), 0.9);
      dPost(c, i, gx - 62, Y1 - 7, 20, 23, 6); dPost(c, i, gx + 42, Y1 - 7, 20, 23, 6);
    } else { // north: an arch. What shows through it is drawn live
      c.save(); dArch(c, gx, Y0, gw2, H - 3); c.clip(); c.clearRect(gx - 60, Y0 - H - 10, 120, H + 10); c.restore();
      c.save(); c.beginPath(); c.rect(gx - gw2, Y0 - 32, gw2 * 2, 32); c.clip(); dArch(c, gx, Y0, gw2, H - 3); c.clip(); pave(gx - gw2, Y0 - 32, gw2 * 2, 33, true); dMul(c, i, () => { c.beginPath(); c.moveTo(gx - gw2, Y0 - 32); c.lineTo(gx - gw2 + 7, Y0 - 32); c.lineTo(gx - gw2 + 16, Y0); c.lineTo(gx - gw2, Y0); c.fill(); }, 0.9); c.restore();
      dArchFrame(c, i, gx, Y0, gw2, H - 3);
    }
  }
  return { cv, bx, by, bw, bh, L, r, G2, doors, S2 };
}
function dPost(c, i, x, y, w, h, f) { // a squared post: top h deep, face f high
  const T = DTH[i], col = i === 4 ? '#eef0fa' : i === 0 ? '#b3a48a' : T.stone;
  dRect(c, x - 1, y + h + f - 1, w + 5, 3, 'rgba(' + T.ink + ',.4)');
  dRect(c, x, y + h, w, f, dGrad(c, x, 0, x + w, 0, [[0, dLt(col, 0.1)], [0.35, dDk(col, 0.12)], [1, dDk(col, 0.5)]]));
  if (f > 14) { dRect(c, x, y + h + f - 7, w, 7, dDk(col, 0.35)); dRect(c, x, y + h + f - 7, w, 1.4, dLt(col, 0.15)); }
  rrect(c, x, y, w, h, 2, dLt(col, 0.25)); dRect(c, x, y, w, 1.8, dLt(col, 0.75)); dRect(c, x, y, 1.8, h, dLt(col, 0.7)); dRect(c, x + w - 2, y + 1, 2, h - 1, dDk(col, 0.35)); dRect(c, x, y + h - 1.6, w, 1.6, dLt(col, 0.6));
  if (h > 14) { rrect(c, x + 4, y + 4, w - 8, h - 9, 2, dDk(i === 4 || i === 1 ? T.trim : T.face, 0.08)); dRect(c, x + 4, y + 4, w - 8, 1.6, 'rgba(' + T.ink + ',.5)'); }
}
function dArch(c, x, yb, hw, h) { c.beginPath(); c.moveTo(x - hw, yb); c.lineTo(x - hw, yb - h + 16); c.quadraticCurveTo(x - hw, yb - h, x - hw + 20, yb - h); c.lineTo(x + hw - 20, yb - h); c.quadraticCurveTo(x + hw, yb - h, x + hw, yb - h + 16); c.lineTo(x + hw, yb); c.closePath(); }
function dArchFrame(c, i, x, yb, hw, h) { // dressed stones round a doorway, proud of the wall
  const T = DTH[i], col = i === 4 ? '#eef0fa' : i === 0 ? '#b3a48a' : dLt(T.stone, 0.12), o = 11;
  dMul(c, i, () => { c.beginPath(); c.rect(x + hw + o, yb - h + 2, 8, h - 2); c.fill(); }, 0.9);
  c.save(); c.beginPath(); c.rect(x - 90, yb - h - 40, 180, h + 40); dArch2(c, x, yb, hw, h); c.clip('evenodd');
  c.fillStyle = dGrad(c, x - hw - o, 0, x + hw + o, 0, [[0, dLt(col, 0.3)], [0.5, col], [1, dDk(col, 0.35)]]);
  c.beginPath(); c.moveTo(x - hw - o, yb); c.lineTo(x - hw - o, yb - h + 8); c.quadraticCurveTo(x - hw - o, yb - h - o, x - hw + 14, yb - h - o); c.lineTo(x + hw - 14, yb - h - o); c.quadraticCurveTo(x + hw + o, yb - h - o, x + hw + o, yb - h + 8); c.lineTo(x + hw + o, yb); c.fill();
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const y = yb - 13 * (k + 1); dRect(c, s < 0 ? x - hw - o : x + hw, y, o, 1.5, 'rgba(' + T.ink + ',.45)'); dRect(c, s < 0 ? x - hw - o : x + hw, y + 1.5, o, 1.3, 'rgba(255,255,240,.4)'); }
  for (let k = -3; k <= 3; k++) { if (!k) continue; const a = x + k * 12; line(c, a + k * 1.2, yb - h - o, a, yb - h + 2, 'rgba(' + T.ink + ',.45)', 1.4); }
  dRect(c, x - hw + 4, yb - h - o, hw * 2 - 8, 2, dLt(col, 0.8)); dRect(c, x - hw - o, yb - h + 6, 2, h - 6, dLt(col, 0.7));
  c.restore();
  poly(c, [x - 11, yb - h - o - 4, x + 11, yb - h - o - 4, x + 7, yb - h + 4, x - 7, yb - h + 4], dLt(col, 0.35)); poly(c, [x + 2, yb - h - o - 4, x + 11, yb - h - o - 4, x + 7, yb - h + 4, x + 2, yb - h + 4], 'rgba(' + T.ink + ',.22)'); dRect(c, x - 11, yb - h - o - 4, 22, 2, dLt(col, 0.85));
  dBall(c, x, yb - h - 4.5, 3.6, 3.6, T.trim === '#ffffff' ? '#5fa8dc' : T.trim);
  c.strokeStyle = 'rgba(' + T.ink + ',.65)'; c.lineWidth = 2; dArch(c, x, yb, hw, h); c.stroke();
}
function dArch2(c, x, yb, hw, h) { c.moveTo(x - hw, yb); c.lineTo(x - hw, yb - h + 16); c.quadraticCurveTo(x - hw, yb - h, x - hw + 20, yb - h); c.lineTo(x + hw - 20, yb - h); c.quadraticCurveTo(x + hw, yb - h, x + hw, yb - h + 16); c.lineTo(x + hw, yb); c.closePath(); }
const dTorchX = (G2) => [G2.X0 + 3.1 * TILE, G2.X1 - 3.1 * TILE];
function dBit(c, i, x, y, col, rnd) { // one small thing on the floor: rubble, a tuft, a shell, a drift
    const T = DTH[i];
    const q = rnd();
    if (q < 0.4) { const n = 1 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) dRock(c, x + (rnd() - 0.5) * 15, y + (rnd() - 0.5) * 5, 2.2 + rnd() * (k ? 2.2 : 4.4), dMix(col, T.f3, rnd() * 0.5), rnd); for (let k = 0; k < 3; k++) circ(c, x + (rnd() - 0.5) * 22, y + (rnd() - 0.3) * 8, 0.8 + rnd() * 0.6, dDk(col, 0.25)); }
    else if (i === 0) { if (q < 0.82) dTuft(c, x, y, 5 + Math.floor(rnd() * 4), 8 + rnd() * 6, '#365f30', rnd() < 0.5 ? '#a8d25c' : '#7fb648', rnd); else for (let k = 0; k < 3; k++) { const a = x + k * 5 - 5, h = 3 + rnd() * 4; dRect(c, a - 0.9, y - h, 2, h, '#efe0c0'); c.fillStyle = k % 2 ? '#e8b24a' : '#d9583a'; c.beginPath(); c.ellipse(a, y - h, 3.6, 2.9, 0, Math.PI, 0); c.fill(); ell(c, a - 1.1, y - h - 1.4, 1, 0.6, '#fff'); } if (rnd() < 0.3) circ(c, x + 6, y - 3, 1.3, '#f4ecff'); }
    else if (i === 1) { if (q < 0.62) { lvSoft(c, x + 2, y + 2, 17, 6, 'rgba(120,70,36,.4)'); lvSoft(c, x, y, 16, 5.6, 'rgba(250,220,152,1)'); } else if (q < 0.84) dTuft(c, x, y, 4, 8 + rnd() * 4, '#8d6a30', '#e6c96a', rnd); else { dBall(c, x, y - 4, 5.4, 5, '#b5653c'); dRect(c, x - 3, y - 11, 6, 3, '#8f4a2c'); ell(c, x, y - 11, 3, 1.1, '#2a100a'); poly(c, [x + 8, y + 1, x + 13, y - 3, x + 15, y + 2], '#c9774a'); } }
    else if (i === 2) { if (q < 0.68) dTuft(c, x, y, 4 + Math.floor(rnd() * 3), 10 + rnd() * 7, '#1f5a52', rnd() < 0.5 ? '#6fc08a' : '#4aa39a', rnd); else if (q < 0.84) { const cc = rnd() < 0.5 ? '#ff8f8a' : '#f7b26a'; for (const a of [-0.7, -0.1, 0.55]) dLimb(c, x, y, x + a * 4, y - 6, x + a * 11, y - 10 - rnd() * 4, cc, 2.4); } else { for (let k = 0; k < 5; k++) { const a = k * TAU / 5; line(c, x, y - 1, x + Math.cos(a) * 5, y - 1 + Math.sin(a) * 3.6, '#c9552e', 3.4); line(c, x, y - 1.6, x + Math.cos(a) * 4.4, y - 1.6 + Math.sin(a) * 3.1, '#ffa25a', 1.6); } } }
    else if (i === 3) { if (q < 0.74) { lvSoft(c, x + 2, y + 2, 15, 6, 'rgba(70,110,190,.4)'); lvSoft(c, x, y, 15, 5.6, 'rgba(255,255,255,1)'); } else for (let k = -1; k <= 1; k++) { const h = 13 - Math.abs(k) * 5 + rnd() * 3, a = x + k * 5; poly(c, [a - 2.8, y, a + k * 2, y - h, a + 2.8, y], '#e8f8ff'); poly(c, [a, y, a + k * 2, y - h, a + 2.8, y], '#5f97d4'); } }
    else if (q < 0.72) { dTuft(c, x, y, 5, 7 + rnd() * 4, '#5f9f86', '#bfe9b0', rnd); for (let k = 0; k < 2; k++) { circ(c, x - 4 + k * 7, y - 7 - rnd() * 3, 1.9, k ? '#ffd65a' : '#ff9ec4'); circ(c, x - 4 + k * 7, y - 7.6, 0.8, '#fff'); } } else lvSoft(c, x, y, 18, 7, 'rgba(255,255,255,.95)');
}
function dClutter(c, L, r, G2, rnd, S2) { // the small broken, growing and forgotten things that gather along walls and round the feet of blocks
  const i = L.i, T = DTH[i], { X0, X1, Y0, Y1 } = G2, gx = (X0 + X1) / 2, gy = Y0 + 4 * TILE, col = i === 0 ? '#8d7a5e' : i === 4 ? '#c9cde6' : i === 3 ? '#a8cdec' : dDk(T.floor, 0.06);
  const okAt = (x, y) => { const ix = Math.floor((x - X0) / TILE), iy = Math.floor((y - Y0) / TILE); return ix >= 0 && iy >= 0 && ix < 13 && iy < 8 && !dSkyKind(r, ix, iy) && !(Math.abs(x - gx) < 62 && (y < Y0 + 60 || y > Y1 - 60)) && !(Math.abs(y - gy) < 46 && (x < X0 + 50 || x > X1 - 50)); };
  const spots = []; const edge = (n, f) => { for (let k = 0; k < n; k++) { const [x, y] = f(); if (okAt(x, y)) spots.push([x, y]); } };
  edge(17, () => [X0 + 12 + rnd() * (X1 - X0 - 24), Y0 + 7 + rnd() * 9]); edge(13, () => [X0 + 12 + rnd() * (X1 - X0 - 24), Y1 - 3 - rnd() * 7]); edge(9, () => [X0 + 6 + rnd() * 9, Y0 + 20 + rnd() * (Y1 - Y0 - 26)]); edge(9, () => [X1 - 6 - rnd() * 9, Y0 + 20 + rnd() * (Y1 - Y0 - 26)]);
  if (i !== 4) for (let iy = 0; iy < 8; iy++) for (let ix = 0; ix < 13; ix++) if (dSkyKind(r, ix, iy) === 'w') for (let k = 0; k < 3; k++) { const x = X0 + ix * TILE + rnd() * 34 - 1, y = Y0 + iy * TILE + (rnd() < 0.7 ? 33 + rnd() * 5 : rnd() * 30); if (okAt(x, y)) spots.push([x, y]); }
  spots.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of spots) dBit(c, i, x, y, col, rnd);
  // somebody did not make it out: bones in one quiet corner of some rooms
  if (i !== 4 && !r.start && rnd() < 0.5) { const x = rnd() < 0.5 ? X0 + 34 : X1 - 36, y = Y1 - 20; if (okAt(x, y)) { ell(c, x + 4, y + 3, 13, 4, 'rgba(14,10,40,.3)'); for (const [a, b, d, e] of [[-10, 2, 2, -2], [-6, -3, 8, 3], [2, 4, 13, 1]]) { line(c, x + a, y + b + 1, x + d, y + e + 1, 'rgba(40,24,40,.5)', 3); line(c, x + a, y + b, x + d, y + e, '#efe6d0', 2.2); } dBall(c, x - 5, y - 4, 5, 4.6, '#efe6d0'); circ(c, x - 7, y - 4, 1.3, '#2a1626'); circ(c, x - 3.4, y - 4, 1.3, '#2a1626'); } }
}
/** Light is painted into the room once: cool shade everywhere, warm pools under the torches, and long soft shadows behind the blocks. */
function dLightMap(c, L, r, bx, by, bw, bh, S2) {
  const i = L.i, Q = 0.25, cv = document.createElement('canvas'); cv.width = Math.ceil(bw * Q); cv.height = Math.ceil(bh * Q); const k = cv.getContext('2d'); k.scale(Q, Q); k.translate(-bx, -by);
  const { X0, X1, Y0, Y1 } = dGeo(r), amb = ['#5a5a92', '#8c6f94', '#4d74a6', '#8093d0', '#b9c2ee'][i], warm = ['255,190,112', '255,200,128', '255,204,140', '255,196,146', '120,110,60'][i];
  dRect(k, bx, by, bw, bh, amb); k.globalCompositeOperation = 'lighter';
  const pool = (x, y, rx, ry, rgb, a) => { k.save(); k.translate(x, y); k.scale(1, ry / rx); const g = k.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(0.35, 'rgba(' + rgb + ',' + a * 0.68 + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); k.fillStyle = g; k.fillRect(-rx, -rx, rx * 2, rx * 2); k.restore(); };
  for (const x of dTorchX({ X0, X1 })) pool(x, Y0 + 14, 205, 168, warm, 0.92);
  pool((X0 + X1) / 2 - 20, (Y0 + Y1) / 2 + 16, 215, 130, i === 4 ? '90,84,40' : '150,140,120', 0.5);
  if (r.start) pool((X0 + X1) / 2, Y1 - 8, 120, 110, '255,236,190', 0.8);
  if (r.sw) pool(X0 + 2.5 * TILE, Y0 + 3.6 * TILE, 90, 80, '160,190,150', 0.5);
  if (i === 4) for (const o of [-150, 10, 170]) { k.fillStyle = 'rgba(80,70,30,.55)'; k.beginPath(); k.moveTo(X0 + 150 + o, Y0); k.lineTo(X0 + 215 + o, Y0); k.lineTo(X0 + 345 + o, Y1); k.lineTo(X0 + 250 + o, Y1); k.fill(); } // sunlight between the balusters
  k.globalCompositeOperation = 'multiply'; k.beginPath(); k.rect(X0, Y0, X1 - X0, Y1 - Y0); k.clip();
  if (i !== 4) for (let iy = 0; iy < 8; iy++) for (let ix = 0; ix < 13; ix++) if (dSkyKind(r, ix, iy) === 'w') { const x = X0 + ix * TILE, y = Y0 + iy * TILE; k.fillStyle = dGrad(k, x + 20, y + 14, x + 92, y + 74, [[0, 'rgba(70,64,140,.62)'], [1, 'rgba(70,64,140,0)']]); k.beginPath(); k.moveTo(x + 26, y + 2); k.lineTo(x + 96, y + 46); k.lineTo(x + 78, y + 82); k.lineTo(x + 4, y + 32); k.fill(); }
  c.save(); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(cv, bx, by, bw, bh); c.restore();
}
function dChain(c, x, y, n) { for (let k = 0; k < n; k++) { const yy = y + k * 4.6; c.lineWidth = 1.7; c.strokeStyle = 'rgba(10,8,20,.6)'; c.beginPath(); c.ellipse(x + 1.2, yy + 1, k % 2 ? 0.8 : 2.2, 2.9, 0, 0, TAU); c.stroke(); c.strokeStyle = k % 2 ? '#7d879c' : '#c3ccdd'; c.beginPath(); c.ellipse(x, yy, k % 2 ? 0.8 : 2.2, 2.9, 0, 0, TAU); c.stroke(); } c.strokeStyle = '#aab4c8'; c.lineWidth = 2.2; c.beginPath(); c.arc(x, y + n * 4.6 + 2.4, 4, 0.5, 5.6); c.stroke(); }
function dDecor(c, L, r, G2, rnd, S2) { // small things on the north wall, between the torches and the corners
  const i = L.i, T = DTH[i], y = G2.Y0;
  if (i !== 4) for (const x of [G2.X0 + 16, G2.X1 - 14]) if (rnd() < 0.7) dChain(c, x, y - DS.FACE + 6, 4 + Math.floor(rnd() * 3));
  if (!S2.N && !r.boss) { const x = (G2.X0 + G2.X1) / 2, cl = ['#5f8a3e', '#2f8a88', '#3f6fa8', '#5a78c4', '#c9524a'][i]; // where there is no door, a hanging cloth with the dungeon's mark
    for (const o of [-46, 46]) { dRect(c, x + o - 12, y - 41, 28, 34, 'rgba(' + T.ink + ',.5)'); dRect(c, x + o - 15, y - 44, 30, 3, '#d9a63c'); c.fillStyle = dGrad(c, x + o - 13, 0, x + o + 13, 0, [[0, dLt(cl, 0.25)], [0.3, cl], [0.5, dDk(cl, 0.25)], [0.7, cl], [1, dDk(cl, 0.45)]]); c.beginPath(); c.moveTo(x + o - 13, y - 41); c.lineTo(x + o + 13, y - 41); c.lineTo(x + o + 13, y - 12); c.lineTo(x + o + 5, y - 16); c.lineTo(x + o, y - 8); c.lineTo(x + o - 6, y - 15); c.lineTo(x + o - 13, y - 10); c.fill(); dRect(c, x + o - 13, y - 37, 26, 2, '#f0c86a'); circ(c, x + o, y - 26, 5.4, '#f0c86a'); circ(c, x + o, y - 26, 2.8, dDk(cl, 0.3)); } }
  for (const x of [G2.X0 + 46, G2.X1 - 46]) {
    if (i === 0) { for (let k = 0; k < 4; k++) { const mx = x - 14 + k * 9 + rnd() * 3, mh = 5 + rnd() * 6; dRect(c, mx - 1.3, y - mh, 2.8, mh, '#f0e2c4'); c.fillStyle = k % 2 ? '#e0603e' : '#f0a848'; c.beginPath(); c.ellipse(mx, y - mh, 5, 4, 0, Math.PI, 0); c.fill(); ell(c, mx - 1.6, y - mh - 2, 1.4, 0.9, 'rgba(255,255,255,.8)'); } }
    else if (i === 1) { rrect(c, x - 13, y - 25, 26, 20, 2, '#7e4c2a'); rrect(c, x - 11.5, y - 23.5, 23, 17, 2, '#c08a52'); circ(c, x, y - 15, 5.4, '#4fb3ad'); circ(c, x, y - 15, 2.6, '#f4d480'); for (let k = 0; k < 8; k++) line(c, x + Math.cos(k * 0.785) * 7, y - 15 + Math.sin(k * 0.785) * 6.4, x + Math.cos(k * 0.785) * 9, y - 15 + Math.sin(k * 0.785) * 8, '#7e4c2a', 1.4); }
    else if (i === 2) { circ(c, x + 1, y - 21, 11, 'rgba(6,30,44,.55)'); circ(c, x, y - 22, 11, '#a9824a'); circ(c, x, y - 22, 8.4, '#123b4c'); c.save(); c.beginPath(); c.arc(x, y - 22, 8.4, 0, TAU); c.clip(); dRect(c, x - 9, y - 21, 18, 12, '#3a97a8'); line(c, x - 7, y - 26, x + 1, y - 31, 'rgba(255,255,255,.6)', 2.4); c.restore(); for (let k = 0; k < 6; k++) circ(c, x + Math.cos(k * 1.05) * 9.8, y - 22 + Math.sin(k * 1.05) * 9.8, 1.1, '#f0d48c'); }
    else if (i === 3) { for (let k = -1; k <= 1; k++) { const h = 24 - Math.abs(k) * 9; poly(c, [x + k * 9 - 5, y + 2, x + k * 11, y - h, x + k * 9 + 5, y + 2], '#dff3ff'); poly(c, [x + k * 10, y + 2, x + k * 11, y - h, x + k * 9 + 5, y + 2], '#6f9fd0'); } }
  }
}

// ---------- Blocks that stand in a room ----------
function dBlockSprite(i, mask, v) { // mask: 1 north 2 east 4 south 8 west neighbour is also a block
  const key = i + '_' + mask + '_' + v; if (DS.blocks[key]) return DS.blocks[key];
  const T = DTH[i], H = DS.BLK, cv = document.createElement('canvas'); cv.width = 40 * 3; cv.height = (TILE + H + 8) * 3; const c = cv.getContext('2d'); c.scale(3, 3); c.translate(4, 4); // local: tile base spans x 0..32, y H..H+32
  const N = mask & 1, E = mask & 2, S0 = mask & 4, W2 = mask & 8, rnd = mulberry(i * 100 + mask * 7 + v), x0 = W2 ? 0 : 1, x1 = E ? 32 : 31, y0 = N ? 0 : 1;
  if (!S0) {
    if (i === 0) { if (mask) dRect(c, x0, 30, x1 - x0, H + 2, '#6b4a30'); else ell(c, 16, 30 + H - 7, 17, 9, '#4a3220'); if (!mask) dRect(c, x0, 18, x1 - x0, H + 8, '#6b4a30'); for (let k = 0; k < 5; k++) { const x = 3 + k * 6.6; c.fillStyle = dGrad(c, x - 3, 0, x + 4, 0, [[0, '#a87a4c'], [0.5, '#7a5434'], [1, '#432c1c']]); c.beginPath(); c.moveTo(x - 3, mask ? 28 : 19); c.lineTo(x + 3.5, mask ? 28 : 19); c.lineTo(x + 4 + (k - 2), 32 + H); c.lineTo(x - 3.5 + (k - 2), 32 + H); c.fill(); } }
    else { dFace(c, i === 4 ? 4 : i, x0, x1, 32 + H, H, rnd, true); if (i === 1) { rrect(c, 9, 37, 14, 11, 2, '#7e4c2a'); rrect(c, 10, 38, 12, 9, 2, '#4fb3ad'); circ(c, 16, 42.5, 2.6, '#f4d480'); } }
    if (mask || i) dRect(c, x0, 32, x1 - x0, H, dGrad(c, x0, 0, x1, 0, [[0, 'rgba(255,248,220,.2)'], [0.4, 'rgba(255,248,220,0)'], [1, 'rgba(' + T.ink + ',.5)']]));
  }
  if (i === 0) { // the top of an old stump
    if (mask) dCap(c, i, x0, y0, x1 - x0, 33 - y0, rnd);
    else { ell(c, 16, 18, 16.6, 16, '#5a3d26'); ell(c, 16, 16.4, 16.4, 15.8, '#94704a'); ell(c, 15, 15, 14.6, 14, '#e2bd84'); ell(c, 16, 16, 13.4, 13.2, '#cfa66c'); for (const q of [10, 7, 4]) { c.strokeStyle = 'rgba(110,70,36,.55)'; c.lineWidth = 1.1; c.beginPath(); c.ellipse(15.4, 15.6, q, q * 1.06, 0, 0, TAU); c.stroke(); } ell(c, 7, 27, 7, 3.6, '#7fae52'); ell(c, 25, 5, 6, 3.4, '#8fbe58'); }
  } else {
    dCap(c, i, x0, y0, x1 - x0, 33 - y0, rnd);
    if (!mask) { rrect(c, 6, 6, 20, 19, 3, 'rgba(' + T.ink + ',.28)'); rrect(c, 7, 7.4, 19, 18, 3, dMix(T.cap, T.capLo, 0.28)); dRect(c, 8, 24, 17, 1.4, T.capHi); }
    if (i === 3 && v < 2) { lvSoft(c, 12 + v * 7, 11 + v * 6, 12, 8, 'rgba(255,255,255,.95)'); lvSoft(c, 14 + v * 7, 18 + v * 6, 10, 3, 'rgba(120,166,220,.4)'); }
    if (i === 2 && v === 1) { ell(c, 25, 7, 6, 4, '#5f9a7a'); circ(c, 7, 26, 2.6, '#ff8f8a'); circ(c, 11, 28, 1.8, '#ffb09a'); }
  }
  if (i === 0 && !mask) return (DS.blocks[key] = cv);
  if (!N) dRect(c, x0, y0, x1 - x0, 2, T.capHi); if (!W2) dRect(c, x0, y0, 2.2, 32 - y0, T.capHi); if (!E) dRect(c, x1 - 3, y0 + 1, 3, 32 - y0, dMix(T.capLo, T.fLo, 0.3)); if (!S0) { dRect(c, x0, 30.4, x1 - x0, 2, T.capHi); dRect(c, x0, 32.4, x1 - x0, 1.8, 'rgba(' + T.ink + ',.5)'); }
  return (DS.blocks[key] = cv);
}
{
  const gw = genWorld; genWorld = function () {
    gw(); DS.rooms.clear(); DS.anim = {}; DS.blk = [];
    // blocks are drawn in depth order with everything else, so you can walk behind them
    LABS.forEach((L) => { if (L.i === 4) return; Object.values(DUN[L.i].rooms).forEach((r) => {
      const at = (x, y) => x >= 0 && y >= 0 && x < 13 && y < 8 && dSkyKind(r, x, y) === 'w';
      for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) if (at(x, y)) DS.blk.push({ kind: 'dblock', id: 'dblock', r: 0, lab: L.i, rm: r, x: (r.x0 + 1.5 + x) * TILE, y: (r.y0 + 2 + y) * TILE - 1, m: (at(x, y - 1) ? 1 : 0) | (at(x + 1, y) ? 2 : 0) | (at(x, y + 1) ? 4 : 0) | (at(x - 1, y) ? 8 : 0), v: (x + y) % 3 });
    }); });
  };
}

// ---------- Doors ----------
/** What stands in a doorway now: open, k (lock), s (bars), x (slammed shut), t (needs the tool), 0 1 2 (needs that switch state). */
function dDoorKind(L, d) {
  const lock = Saga.lockin && Saga.lockin.lab === L.i ? Saga.lockin.room : null;
  if (dunOpen(L, d)) return lock && (d.a === lock || d.b === lock) ? 'x' : 'open';
  return d.t;
}
function dKeyPlate(c, x, y, s) { // big brass lock: you cannot miss the keyhole
  c.save(); c.translate(x, y); c.scale(s, s);
  rrect(c, -10.5, -11, 24, 27, 5, 'rgba(20,10,10,.45)');
  c.fillStyle = dGrad(c, -12, -13, 12, 13, [[0, '#fff3b0'], [0.35, '#ffcf45'], [0.75, '#d9942a'], [1, '#93591a']]); c.beginPath(); c.roundRect(-12, -13, 24, 26, 5); c.fill();
  c.strokeStyle = '#6e3f12'; c.lineWidth = 1.6; c.stroke(); c.strokeStyle = 'rgba(255,255,225,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-9.6, 8); c.lineTo(-9.6, -10.4); c.lineTo(8, -10.4); c.stroke();
  for (const [a, b] of [[-8.4, -9.4], [8.4, -9.4], [-8.4, 9.4], [8.4, 9.4]]) circ(c, a, b, 1.4, '#8a5418');
  circ(c, 0, -3, 5, '#180d0a'); poly(c, [-2.4, -1, 2.4, -1, 4.2, 9, -4.2, 9], '#180d0a'); c.strokeStyle = 'rgba(255,240,170,.8)'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, -3, 5.6, 0.3, 1.2); c.stroke(); c.restore();
}
function dMedal(c, x, y, icon, lit, s = 1) { // a round sign showing which tool clears the way
  circ(c, x + 1.5 * s, y + 2 * s, 14.5 * s, 'rgba(14,10,24,.5)'); circ(c, x, y, 14.5 * s, lit ? '#8a5a18' : '#4a4452'); circ(c, x - 0.6, y - 0.8, 13.4 * s, lit ? '#ffd65a' : '#a79fb0'); circ(c, x, y, 11.2 * s, lit ? '#5a3a2a' : '#3a3444'); circ(c, x + 0.6, y + 0.8, 10.4 * s, lit ? '#fff0c4' : '#cfc8d6');
  c.save(); c.translate(x, y); c.scale(0.86 * s, 0.86 * s); DUN_ICON[icon](c); c.restore();
}
const DST = ['#6fc94f', '#ffc928', '#4fb4f0'];
function dGem(c, x, y, st, t) { // the switch state this doorway needs: same colour and mark as on the switch
  circ(c, x + 1, y + 1.6, 12, 'rgba(14,10,24,.5)'); circ(c, x, y, 12, '#4d4658'); circ(c, x - 0.6, y - 0.8, 10.8, '#c3bccd'); dBall(c, x, y, 8.8, 8.8, DST[st]); c.fillStyle = '#ffffff'; c.strokeStyle = 'rgba(20,16,40,.75)'; c.lineWidth = 2.6; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const m = ['I', 'II', 'III'][st]; c.strokeText(m, x, y + 0.8); c.fillText(m, x, y + 0.8); c.textBaseline = 'alphabetic';
}
function dBar(c, x, y0, y1, w) { dRect(c, x - w / 2, y0, w, y1 - y0, dGrad(c, x - w / 2, 0, x + w / 2, 0, [[0, '#8f9ab0'], [0.28, '#e6ecf6'], [0.55, '#7c869c'], [1, '#30364a']])); }
/** A door seen from the front, filling x-hw..x+hw and standing on yb with height h. */
function dLeaf(c, L, d, kind, x, yb, hw, h, t) {
  const i = L.i, T = DTH[i], x0 = x - hw, w = hw * 2, y0 = yb - h, tool = DUN[i].tool, have = !!(S && S.tools[tool]);
  if (kind === 'k') {
    const wd = i === 3 ? '#6d86a8' : i === 4 ? '#8a94c4' : i === 2 ? '#4f6f6a' : '#8a5a34';
    dRect(c, x0, y0, w, h, dDk(wd, 0.6));
    for (let k = 0; k < 6; k++) { const a = x0 + k * w / 6; dRect(c, a + 0.6, y0, w / 6 - 1.2, h, dGrad(c, a, 0, a + w / 6, 0, [[0, dLt(wd, 0.32)], [0.4, wd], [1, dDk(wd, 0.3)]])); }
    for (const q of [0.2, 0.76]) { const y = y0 + h * q; dRect(c, x0, y - 0.5, w, 8, 'rgba(16,10,20,.55)'); dRect(c, x0, y - 2, w, 7.4, dGrad(c, 0, y - 2, 0, y + 6, [[0, '#cfd6e4'], [0.3, '#818ba0'], [1, '#434a5e']])); for (let k = 0; k < 6; k++) { circ(c, x0 + (k + 0.5) * w / 6, y + 1.8, 2, '#3a4052'); circ(c, x0 + (k + 0.5) * w / 6 - 0.5, y + 1.2, 1.2, '#eef2fa'); } }
    dRect(c, x - 0.8, y0, 1.8, h, 'rgba(16,10,20,.8)');
    dKeyPlate(c, x, y0 + h * 0.52, Math.min(1.12, h / 32));
  } else if (kind === 's' || kind === 'x') { // a portcullis
    dRect(c, x0, y0, w, h, dGrad(c, 0, y0, 0, yb, [[0, '#050409'], [1, 'rgba(12,10,20,.75)']]));
    for (let k = 0; k < 7; k++) { const a = x0 + (k + 0.5) * w / 7; dBar(c, a, y0, yb - 5, 5.4); poly(c, [a - 3.4, yb - 6, a + 3.4, yb - 6, a, yb + 1], '#aeb8cc'); poly(c, [a, yb - 6, a + 3.4, yb - 6, a, yb + 1], '#4a5268'); }
    for (const q of [0.24, 0.62]) { const y = y0 + h * q; dRect(c, x0, y + 5, w, 2, 'rgba(8,6,16,.6)'); dRect(c, x0, y, w, 5.4, dGrad(c, 0, y, 0, y + 5.4, [[0, '#eef2fa'], [0.4, '#98a2b8'], [1, '#434a5e']])); for (let k = 0; k < 7; k++) circ(c, x0 + (k + 0.5) * w / 7, y + 2.6, 1.5, '#2f3547'); }
    if (kind === 'x') { circ(c, x, y0 + h * 0.46, 13 + Math.sin(t * 6) * 1.5, 'rgba(255,70,60,.25)'); circ(c, x, y0 + h * 0.46, 9.6, '#30364a'); dBall(c, x, y0 + h * 0.46, 7.6, 7.6, '#e23b3b'); }
  } else dFill(c, L, d, kind, x0, y0, w, h, t, have);
  if (kind === 't') dMedal(c, x, y0 + h * 0.5, tool, have, Math.min(1.1, h / 34)); else if (kind >= '0' && kind <= '2') dGem(c, x, y0 + h * 0.5, +kind, t);
}
/** The thing that blocks a tool doorway or a switch doorway, in each dungeon's own material. */
function dFill(c, L, d, kind, x0, y0, w, h, t, have) {
  const i = L.i, T = DTH[i], tool = kind === 't', yb = y0 + h, rnd = mulberry(d.n * 31 + 7), vert = h > w;
  c.save(); c.beginPath(); c.rect(x0, y0 - 1, w, h + 2); c.clip();
  if (i === 0) {
    dRect(c, x0, y0, w, h, '#1c120c'); const n = Math.round((w + h) / (tool ? 9 : 11)), sw = tool ? 8.5 : 5, col = tool ? '#7d5533' : '#5f8a3e';
    for (let k = 0; k < n; k++) { const a = rnd() * w, b = rnd() * w, u = rnd(), hz = k % 3 === 0; for (const [o, cc, lw] of [[1.6, 'rgba(12,6,4,.75)', sw + 1.6], [0, dDk(col, u * 0.25), sw], [-sw * 0.24, dLt(col, 0.35), sw * 0.3]]) { c.strokeStyle = cc; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); if (hz) { const q = rnd.call ? y0 + ((k * 0.37 + 0.15) % 1) * h : 0; c.moveTo(x0 - 4, q + o); c.bezierCurveTo(x0 + w * 0.3, q - 9 + o, x0 + w * 0.7, q + 10 + o, x0 + w + 4, q - 3 + o); } else { c.moveTo(x0 + a + o, y0 - 4); c.bezierCurveTo(x0 + b + o, y0 + h * 0.4, x0 + a - 8 + o, y0 + h * 0.6, x0 + b + o, yb + 4); } c.stroke(); } }
    if (!tool) for (let k = 0; k < w * h / 260; k++) { const a = x0 + rnd() * w, b = y0 + rnd() * h; ell(c, a + 1, b + 1, 4, 2.4, 'rgba(10,20,8,.5)', k); ell(c, a, b, 4, 2.4, k % 2 ? '#8fcf58' : '#6aa53f', k); }
  } else if (i === 1) {
    if (tool) { dSlabWall(c, i, x0, y0, w, h, rnd); // cracked masonry, dark splits running out from the middle
      const cx = x0 + w / 2, cy = y0 + h / 2; for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.2, l = Math.max(w, h) * (0.35 + rnd() * 0.3); let px = cx, py = cy; for (let s = 1; s <= 4; s++) { const nx = cx + Math.cos(a) * l * s / 4 + (rnd() - 0.5) * 9, ny = cy + Math.sin(a) * l * s / 4 + (rnd() - 0.5) * 7; line(c, px + 0.9, py + 1.1, nx + 0.9, ny + 1.1, 'rgba(255,226,170,.65)', 1.2); line(c, px, py, nx, ny, '#2c140c', 4 - s * 0.7); px = nx; py = ny; } }
      for (let k = 0; k < 6; k++) { const a = x0 + rnd() * w; dBall(c, a, yb - 2.5, 4 + rnd() * 2, 3, '#c08a52'); }
    } else { dRect(c, x0, y0, w, h, dGrad(c, 0, y0, 0, yb, [[0, '#4a2c1a'], [0.25, '#8a5c34'], [1, '#c9974f']])); // poured sand, heaped against the door
      c.fillStyle = '#e6be78'; c.beginPath(); c.moveTo(x0, yb); c.lineTo(x0, y0 + h * 0.42); c.quadraticCurveTo(x0 + w * 0.3, y0 + h * 0.16, x0 + w * 0.55, y0 + h * 0.3); c.quadraticCurveTo(x0 + w * 0.8, y0 + h * 0.42, x0 + w, y0 + h * 0.3); c.lineTo(x0 + w, yb); c.fill();
      for (let k = 0; k < 4; k++) { c.strokeStyle = k % 2 ? 'rgba(255,240,196,.7)' : 'rgba(150,96,48,.4)'; c.lineWidth = 1.6; const q = y0 + h * (0.5 + k * 0.13); c.beginPath(); c.moveTo(x0, q); c.quadraticCurveTo(x0 + w / 2, q - 7, x0 + w, q + 2); c.stroke(); } }
  } else if (i === 2) { // water filling the passage: pale for the valves, black for the deep one
    dRect(c, x0, y0, w, h, dGrad(c, 0, y0, 0, yb, tool ? [[0, '#0f3550'], [1, '#04101c']] : [[0, '#79d6de'], [0.3, '#3b9cbc'], [1, '#1d5f86']])); dRect(c, x0, y0, w, 2.5, 'rgba(235,255,255,.85)');
    for (let k = 0; k < 5; k++) { const y = y0 + 6 + ((k * h / 5 + t * 5) % (h - 6)); c.strokeStyle = 'rgba(210,250,255,' + (tool ? 0.2 : 0.45) + ')'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0 + 3, y); c.quadraticCurveTo(x0 + w * 0.3, y - 4 + Math.sin(t * 2 + k) * 2, x0 + w * 0.5, y); c.quadraticCurveTo(x0 + w * 0.75, y + 4, x0 + w - 3, y); c.stroke(); }
    if (tool) for (let k = 0; k < 6; k++) { const b = (t * 0.4 + k / 6) % 1; c.strokeStyle = 'rgba(200,245,255,.8)'; c.lineWidth = 1.1; c.beginPath(); c.arc(x0 + w * (0.12 + ((k * 0.37) % 0.8)), yb - b * h, 1.6 + (k % 3), 0, TAU); c.stroke(); }
  } else if (i === 3) { // ice: one old blue block, or a row of new clear ones
    const a = tool ? ['#4f8fd0', '#78b8ea', '#2a5fa4'] : ['#a5dcf4', '#def6ff', '#6fb0d8'];
    dRect(c, x0, y0, w, h, dGrad(c, x0, y0, x0 + w, yb, [[0, a[1]], [0.4, a[0]], [1, a[2]]]));
    const n = Math.max(1, Math.round(w / 30)); for (let k = 0; k < n; k++) { const q = x0 + k * w / n, ww = w / n; poly(c, [q, y0, q + ww * 0.5, y0, q + ww * 0.24, y0 + h * 0.55, q, y0 + h * 0.75], 'rgba(255,255,255,.42)'); poly(c, [q + ww, yb, q + ww * 0.45, yb, q + ww * 0.75, y0 + h * 0.4, q + ww, y0 + h * 0.25], 'rgba(22,64,130,.28)'); line(c, q + ww * 0.24, y0 + h * 0.55, q + ww * 0.75, y0 + h * 0.4, 'rgba(255,255,255,.8)', 1.4); dRect(c, q + ww - 1, y0, 1.6, h, 'rgba(24,70,140,.5)'); dRect(c, q, y0, 1.6, h, 'rgba(255,255,255,.7)'); }
    dRect(c, x0, y0, w, 3, '#ffffff');
  } else { // the bridge is out: open sky, with the broken ends of the old one
    dRect(c, x0, y0, w, h, dGrad(c, 0, y0, 0, yb, [[0, '#7fa6e2'], [1, '#aecbf4']]));
    for (let k = 0; k < 3; k++) lvSoft(c, x0 + ((k * 0.37 + t * 0.015) % 1) * w, y0 + h * (0.35 + k * 0.25), Math.min(24, w * 0.4), 6, 'rgba(255,255,255,.75)');
    if (tool) { for (const s of [0, 1]) for (let k = 0; k < 2; k++) { const q = vert ? [s ? x0 + w - 7 : x0, y0 + 10 + k * (h - 28), 7, 9] : [x0 + 10 + k * (w - 29), s ? yb - 8 : y0, 9, 8]; rrect(c, q[0], q[1], q[2], q[3], 1, '#9a6a3c'); dRect(c, q[0], q[1], q[2], 1.6, '#dcb07a'); } }
    else { for (let k = 0; k < 4; k++) circ(c, x0 + w * (0.15 + k * 0.23), y0 + h * (0.3 + (k % 2) * 0.4), 1.8 + Math.sin(t * 3 + k) * 0.8, '#ffffff'); }
  }
  c.restore();
}
function dSlabWall(c, i, x0, y0, w, h, rnd) { const T = DTH[i]; let y = y0; while (y < y0 + h) { let x = x0 - rnd() * 14; const hh = 13; while (x < x0 + w) { const b = 17 + rnd() * 14; dRect(c, x, y, b, hh, T.fLo); rrect(c, x + 0.7, y + 0.7, b - 1.4, hh - 1.4, 2, dMix(T.fHi, T.face, rnd() * 0.7)); dRect(c, x + 2, y + 1, b - 4, 1.4, T.capHi); x += b; } y += hh; } }

function dDrawDoorN(c, V, o, t, k, kind, through) {
  const L = V.L, i = L.i, T = DTH[i], yb = V.G2.Y0, x = (V.r.x0 + 7.5) * TILE, h = DS.FACE - 3;
  if (!through) { // dark beyond the arch, with just the first of the floor showing
    c.save(); dArch(c, x, yb, 42, h); c.clip();
    if (i === 4) { dRect(c, x - 43, yb - h - 1, 86, h + 2, dGrad(c, 0, yb - h, 0, yb, [[0, '#6c86cc'], [0.6, 'rgba(120,146,214,.75)'], [1, 'rgba(160,176,224,0)']])); }
    else dRect(c, x - 43, yb - h - 1, 86, h + 2, dGrad(c, 0, yb - h, 0, yb, [[0, '#040307'], [0.55, 'rgba(4,3,7,.94)'], [1, 'rgba(4,3,7,.2)']]));
    c.restore();
  }
  if (k <= 0.01) return;
  c.save(); dArch(c, x, yb, 42, h); c.clip(); const up = kind === 's' || kind === 'x' || kind === 'k';
  dLeaf(c, L, o.d, kind, x, yb + (up ? -1 : 1) * (1 - k) * (h + 4), 42, h, t);
  dRect(c, x - 42, yb - h, 84, 7, dGrad(c, 0, yb - h, 0, yb - h + 7, [[0, 'rgba(8,4,14,.7)'], [1, 'rgba(8,4,14,0)']])); dRect(c, x - 42, yb - h, 6, h, dGrad(c, x - 42, 0, x - 36, 0, [[0, 'rgba(8,4,14,.55)'], [1, 'rgba(8,4,14,0)']]));
  c.restore();
}
function dDrawDoorS(c, V, o, t, k, kind) { // the same door from behind: it stands lower, because we look over the wall
  if (k <= 0.01) return; const x = (V.r.x0 + 7.5) * TILE, y = V.G2.Y1, h = 34;
  c.save(); c.beginPath(); c.rect(x - 43, y - 8, 86, h + 4); c.clip();
  dRect(c, x - 43, y - 8, 86, 7, dGrad(c, 0, y - 8, 0, y - 1, [[0, kind === 'k' ? '#c99a64' : '#eef2fa'], [1, kind === 'k' ? '#8a5a34' : '#7c869c']]));
  if (kind === 't' || (kind >= '0' && kind <= '2')) dRect(c, x - 43, y - 8, 86, 7, DTH[V.L.i].cap);
  dLeaf(c, V.L, o.d, kind, x, y - 2 + h + (1 - k) * h, 43, h, t); c.restore();
}
function dDrawDoorSide(c, V, o, t, k, kind, through) {
  const L = V.L, i = L.i, T = DTH[i], w = o.side === 'W', cx = (w ? V.r.x0 + 0.5 : V.r.x0 + 14.5) * TILE, y0 = (V.r.y0 + 4) * TILE, y1 = y0 + 64;
  if (!through) { const a = w ? V.G2.X0 : V.G2.X1, b = w ? V.bx : V.bx + V.bw, vc = i === 4 ? '169,196,238' : T.void; dRect(c, Math.min(a, b), y0 - 1, Math.abs(a - b), 66, dGrad(c, a, 0, b, 0, [[0, T.void + '00'], [0.55, T.void + 'd8'], [0.8, T.void], [1, T.void]])); }
  if (k <= 0.01) return;
  const x = cx + (w ? 6 : -6); // stands toward the room you see it from
  c.save(); c.beginPath(); c.rect(x - 30, y0 - 26, 60, 64 + 30); c.clip();
  if (kind === 's' || kind === 'x') { // a row of iron stakes across the way
    dRect(c, x - 13, y0 - 2, w || i !== 4 ? 34 : 26, 66, 'rgba(8,6,16,.42)'); dRect(c, x - 13, y0, 26, 64, '#3a4154'); dRect(c, x - 13, y0, 26, 1.6, '#8f9ab0'); dRect(c, x - 13, y0, 1.6, 64, '#8f9ab0'); // an iron sill with two staggered rows of stakes
    for (let n = 0; n < 9; n++) { const y = y0 + 9 + n * 6.6, q = x + (n % 2 ? 6.4 : -6.4), h = 15 * k; ell(c, q + 3, y + 1, 6, 2.6, 'rgba(6,4,14,.7)'); dBar(c, q, y - h, y, 5.6); poly(c, [q - 5, y - h, q, y - h - 10 * k, q + 5, y - h, q, y - h + 3], '#f2f6fc'); poly(c, [q, y - h - 10 * k, q + 5, y - h, q, y - h + 3], '#667189'); }
    if (kind === 'x' && k > 0.5) { circ(c, x, y0 + 22, 12 + Math.sin(t * 6) * 1.5, 'rgba(255,70,60,.25)'); circ(c, x, y0 + 22, 9, '#30364a'); dBall(c, x, y0 + 22, 7, 7, '#e23b3b'); }
  } else if (kind === 'k') { // a thick door edge-on: a long lit top, its near end in shade, and the lock turned to face you
    const wd = i === 3 ? '#6d86a8' : i === 4 ? '#8a94c4' : i === 2 ? '#4f6f6a' : '#8a5a34', dy = (1 - k) * -50, H = 20; c.save(); c.beginPath(); c.rect(x - 30, y0 - 26, 60, 90); c.clip(); c.translate(0, dy);
    if (w || i !== 4) dRect(c, x + 9, y0, 9, 62, 'rgba(8,6,16,.35)'); dRect(c, x - 9, y1 - H, 18, H, dGrad(c, x - 9, 0, x + 9, 0, [[0, wd], [1, dDk(wd, 0.5)]]));
    dRect(c, x - 9, y0 - H, 18, 64, dGrad(c, x - 9, 0, x + 9, 0, [[0, dLt(wd, 0.55)], [0.2, dLt(wd, 0.25)], [1, dDk(wd, 0.12)]])); dRect(c, x - 0.6, y0 - H, 1.4, 64, 'rgba(20,10,14,.5)');
    for (const q of [4, 48]) { dRect(c, x - 10, y0 - H + q, 20, 8, '#4b5266'); dRect(c, x - 10, y0 - H + q, 20, 3, '#c5cddc'); circ(c, x - 5.5, y0 - H + q + 4.6, 1.5, '#f2f5fb'); circ(c, x + 5.5, y0 - H + q + 4.6, 1.5, '#aab4c8'); }
    dRect(c, x - 9, y1 - H - 1, 18, 1.6, dLt(wd, 0.6)); c.restore(); if (k > 0.9) dKeyPlate(c, x, y0 + 18, 1.08);
  } else { // the passage is filled from wall to wall
    const H = 15, dy = (1 - k) * 70, rnd = mulberry(5); c.save(); c.beginPath(); c.rect(x - 22, y0 - H, 44, 64 + H); c.clip(); c.translate(0, dy); c.globalAlpha = Math.min(1, k * 1.6);
    if (i === 4) { dFill(c, L, o.d, kind, x - 19, y0, 38, 64, t); dRect(c, x - 19, y0, 38, 10, dGrad(c, 0, y0, 0, y0 + 10, [[0, 'rgba(110,118,176,.95)'], [1, 'rgba(110,118,176,0)']])); }
    else { dRect(c, x - 13, y0, 42, 64, 'rgba(8,6,16,.3)'); dFill(c, L, o.d, kind, x - 15, y0 - H, 30, 64 + H, t); dRect(c, x - 15, y1 - H, 30, H, 'rgba(' + T.ink + ',.42)'); dRect(c, x - 15, y1 - H - 1.5, 30, 1.8, 'rgba(255,255,240,.45)'); dRect(c, x - 15, y0 - H, 2, 64, 'rgba(255,255,240,.4)'); dRect(c, x + 12.5, y0 - H, 2.5, 64, 'rgba(' + T.ink + ',.4)'); }
    c.restore(); const have = !!(S && S.tools[DUN[i].tool]);
    if (k > 0.9) { if (kind === 't') dMedal(c, x, y0 + 22, DUN[i].tool, have, 1); else dGem(c, x, y0 + 22, +kind, t); }
  }
  c.restore();
}
/** How far shut a doorway is drawn, easing toward where it should be. */
function dShut(L, o) {
  const kind = dDoorKind(L, o.d), key = L.i + '_' + o.n; let a = DS.anim[key]; const want = kind === 'open' ? 0 : 1;
  if (!a || Game.time < a.at || Game.time - a.at > 0.4) a = DS.anim[key] = { k: want, kind, at: Game.time };
  const dt = Game.time - a.at; a.at = Game.time; if (want) a.kind = kind;
  a.k = want ? Math.min(1, a.k + dt / 0.16) : Math.max(0, a.k - dt / 0.45); return a;
}

// ---------- Putting a frame together ----------
function dRoomCv(L, r) { const k = L.i + r.id; let v = DS.rooms.get(k); if (v) { DS.rooms.delete(k); DS.rooms.set(k, v); return v; } v = dPaintRoom(L, r); DS.rooms.set(k, v); if (DS.rooms.size > 6) DS.rooms.delete(DS.rooms.keys().next().value); return v; }
/** Paints the rooms next door (and the arena behind the boss door) one at a time in quiet moments, so walking on never stalls. */
let dAheadT = 0;
function dAhead() {
  const v = DS.now; if (!v || v.q || Game.time < dAheadT) return; dAheadT = Game.time + 0.35;
  for (const o of dDoorsOf(v.L, v.r)) { const q = DUN[v.L.i].rooms[o.d.a === v.r.id ? o.d.b : o.d.a]; if (!DS.rooms.has(v.L.i + q.id)) { setTimeout(() => dRoomCv(v.L, q), 0); return; } }
  if (v.r.boss && !(DS.arena && DS.arena.i === v.L.i)) setTimeout(() => dArenaCv(v.L), 0);
}
/** The room you are in, or both rooms while you stand in the doorway between them. */
function dView() {
  if (Game.mode !== 'play' || !S || P.y < 267 * TILE || P.x >= 121 * TILE) return null;
  const L = LABS[Math.floor((P.y / TILE - 267) / 30)]; if (!L || !L.grid) return null;
  const tx = P.x / TILE - DX0, ty = P.y / TILE - L.y0, cx = Math.floor(tx / DW), cy = Math.floor(ty / DH), r = L.grid[cx + ',' + cy];
  if (!r) return null;
  const inW = tx - cx * DW < 1, inN = ty - cy * DH < 1, q = inW ? L.grid[(cx - 1) + ',' + cy] : inN ? L.grid[cx + ',' + (cy - 1)] : null;
  return { L, r, q: q || null, dir: !q ? '' : inW ? 'W' : 'N' };
}
const dSeen = (p) => { const v = DS.now; if (!v) return true; if (p.y < 267 * TILE) return false; const q = p.kind === 'dblock' ? p.rm : dunRoomAt(v.L, p.x, p.kind === 'zdoor' && p.lgate ? p.y + 2 : p.y); return q === v.r || (q && q === v.q); };
function dBlit(c, V, x0, y0, x1, y1) { const R = DS.RES; x0 = Math.max(x0, V.bx); y0 = Math.max(y0, V.by); x1 = Math.min(x1, V.bx + V.bw); y1 = Math.min(y1, V.by + V.bh); if (x1 <= x0 || y1 <= y0) return; c.drawImage(V.cv, (x0 - V.bx) * R, (y0 - V.by) * R, (x1 - x0) * R, (y1 - y0) * R, x0, y0, x1 - x0, y1 - y0); }
const dOpp = { N: 'S', W: 'E' };
function dPre(c, t) { // under everything that moves
  const v = DS.now = dView(); if (!v) return;
  const A = v.main = dRoomCv(v.L, v.r), Q = v.other = v.q ? dRoomCv(v.L, v.q) : null, { X0, Y0 } = A.G2, far = 1e6;
  if (Q) { if (v.dir === 'W') dBlit(c, Q, -far, -far, X0 - 16, far); else dBlit(c, Q, -far, -far, far, Q.G2.Y1 + 40); }
  if (v.dir === 'W') dBlit(c, A, X0 - 16, -far, far, far);
  else if (v.dir === 'N') dBlit(c, A, -far, A.by + DS.FADE, far, far); else dBlit(c, A, -far, -far, far, far);
  for (const V of [Q, A]) if (V) {
    dLive(c, V, t);
    for (const o of V.doors) {
      const sh = dShut(v.L, o), here = Q && ((V === A && o.side === v.dir) || (V === Q && o.side === dOpp[v.dir]));
      if (V === Q && here) continue;
      if (o.side === 'N') dDrawDoorN(c, V, o, t, sh.k, sh.kind, here); else if (o.side !== 'S') dDrawDoorSide(c, V, o, t, sh.k, sh.kind, here);
    }
  }
}
function dPost2(c, x0, y0, vw, vh, t) { // over everything that moves
  const v = DS.now; if (!v || !v.main) return; const A = v.main, Q = v.other, x1 = x0 + vw, y1 = y0 + vh;
  let bx0 = A.bx, by0 = A.by, bx1 = A.bx + A.bw, by1 = A.by + A.bh;
  for (const V of [A, Q]) if (V) {
    if (V === Q && v.dir === 'N') continue;
    const { X0, X1, Y1 } = V.G2, gx = (V.r.x0 + 7.5) * TILE, o = V.S2.S, l = v.dir === 'W' && V === A ? X0 - 16 : V.bx, q = v.dir === 'W' && V === Q ? X1 + 16 : V.bx + V.bw;
    if (o) { dBlit(c, V, l, Y1, gx - 43, 1e6); dBlit(c, V, gx + 43, Y1, q, 1e6);
      dRect(c, gx - 43.5, Y1, 87, DS.CAP + DS.FADE, dGrad(c, 0, Y1, 0, Y1 + DS.CAP + DS.FADE, [[0, DTH[v.L.i].void + '00'], [0.75, DTH[v.L.i].void], [1, DTH[v.L.i].void]])); const sh = dShut(v.L, o); dDrawDoorS(c, V, o, t, sh.k, sh.kind); }
    else dBlit(c, V, l, Y1, q, 1e6);
  }
  if (Q && v.dir === 'N') { // you pass under the arch
    const gx = (v.r.x0 + 7.5) * TILE, yb = A.G2.Y0, h = DS.FACE - 3; dBlit(c, A, gx - 56, yb - h - 18, gx + 56, yb - h + 1); by0 = Q.by; }
  else if (Q) bx0 = Q.bx;
  c.fillStyle = DTH[v.L.i].void; const e = 0.6;
  if (by0 > y0) c.fillRect(x0 - 2, y0 - 2, vw + 4, by0 - y0 + 2 + e); if (by1 < y1) c.fillRect(x0 - 2, by1 - e, vw + 4, y1 - by1 + 4);
  if (bx0 > x0) c.fillRect(x0 - 2, y0 - 2, bx0 - x0 + 2 + e, vh + 4); if (bx1 < x1) c.fillRect(bx1 - e, y0 - 2, x1 - bx1 + 4, vh + 4);
  if (v.L.i === 4) dClouds(c, x0, y0, vw, vh, t, bx0, by0, bx1, by1);
}
function dClouds(c, x0, y0, vw, vh, t, bx0, by0, bx1, by1) { // slow cloud banks round the edge of the sky rooms
  const a = bx0 + 24, b = by0 + 24, d = bx1 - 24, e = by1 - 18; c.save(); c.beginPath(); c.rect(x0, y0, vw, vh); c.rect(a, b, d - a, e - b); c.clip('evenodd');
  const sp = DS.sp.cloud || (DS.sp.cloud = (() => { const cv = document.createElement('canvas'); cv.width = 240; cv.height = 110; const k = cv.getContext('2d'); [[60, 66, 40], [105, 48, 44], [155, 58, 42], [190, 74, 28], [120, 76, 40]].forEach(([x, y, r]) => { lvSoft(k, x, y, r, r * 0.62, 'rgba(255,255,255,.85)'); }); k.globalCompositeOperation = 'source-atop'; k.fillStyle = dGrad(k, 0, 30, 0, 110, [[0, 'rgba(150,170,225,0)'], [1, 'rgba(140,158,220,.6)']]); k.fillRect(0, 0, 240, 110); return cv; })());
  for (let k = 0; k < 9; k++) { const w = 190 + (k % 3) * 60, sx = bx0 - 60 + ((k * 173 + t * (3 + k % 3)) % (bx1 - bx0 + 120)) - w / 2, sy = k % 2 ? by1 - 44 + (k % 4) * 8 : by0 - 42 + (k % 3) * 8; c.globalAlpha = 0.85; c.drawImage(sp, sx, sy, w, w * 0.46); }
  c.restore();
}
function dLive(c, V, t) { // torches, moving water, the way out
  const i = V.L.i, T = DTH[i], { X0, X1, Y0 } = V.G2;
  if (V.r.p === 'pool' && i === 2) { c.strokeStyle = 'rgba(210,250,250,.4)'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k < 9; k++) { const ring = k % 2, x = X0 + (3.5 + (k * 0.71) % 5.6) * TILE + Math.sin(t * 0.9 + k) * 5, y = Y0 + (ring ? 2.6 : 5.35) * TILE + Math.sin(t * 1.3 + k * 2) * 3; c.moveTo(x, y); c.quadraticCurveTo(x + 6, y - 3, x + 12, y); } c.stroke(); }
  dTorchX(V.G2).forEach((x, n) => dTorch(c, i, x, Y0 - 16, t + n * 3.7));
}
function dTorch(c, i, x, y, t) {
  const T = DTH[i], f = Math.sin(t * 11) * 0.5 + Math.sin(t * 17.3) * 0.5;
  c.save(); c.globalCompositeOperation = 'lighter'; const g = DS.sp.warm || (DS.sp.warm = glowSprite(128, 0.02, '255,150,60'));
  c.globalAlpha = (i === 4 ? 0.12 : i === 3 || i === 1 ? 0.24 : 0.36) + f * 0.03; c.drawImage(g, x - 74, y - 58, 148, 150); c.restore(); // warm light on the wall and a pool of it on the floor
  dRect(c, x - 4, y - 6, 9, 13, 'rgba(' + T.ink + ',.5)'); dTube(c, x - 2.4, y - 2, 4.8, 12, 2, i === 4 ? '#d9a63c' : '#6a4a34'); poly(c, [x - 8, y - 7, x + 8, y - 7, x + 5, y, x - 5, y], i === 4 ? '#e3b14a' : '#5b6478'); dRect(c, x - 8, y - 8, 16, 2.4, i === 4 ? '#fff0b8' : '#c5cddc'); poly(c, [x + 1, y - 5.6, x + 8, y - 5.6, x + 5, y, x + 1, y], 'rgba(20,14,40,.35)');
  const fl = (s, col, ph) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - 6.6 * s, y - 8); c.quadraticCurveTo(x - 8 * s, y - 8 - 9 * s, x + Math.sin(t * 9 + ph) * 2.6 * s, y - 8 - (20 + f * 2.5) * s); c.quadraticCurveTo(x + 8 * s, y - 8 - 9 * s, x + 6.6 * s, y - 8); c.fill(); };
  fl(1, '#ff7a2e', 0); fl(0.7, '#ffb938', 1); fl(0.4, '#fff4bc', 2);
}

{
  const sg = sagaGroundFx; sagaGroundFx = function (c, tx0, ty0, tx1, ty1, t) { DS.now = null; if (dView()) { dPre(c, t); return; } sg(c, tx0, ty0, tx1, ty1, t); const L = Game.mode === 'play' && S && P.y > 267 * TILE && P.x > 121 * TILE && labOf(); if (L) dArenaTorches(L).forEach(([x, y], n) => dTorch(c, L.i, x, y, t + n * 2.3)); };
  const lm = labMask; labMask = function (c, x0, y0, vw, vh) { if (DS.now) return dPost2(c, x0, y0, vw, vh, Game.time); lm(c, x0, y0, vw, vh); };
  const rn = render; render = function (dt) { // only what belongs to the rooms in view is handed to the renderer
    if (Game.mode === 'play' && P.y > 267 * TILE && P.x >= 121 * TILE) { // chunks can span two dungeons: only the arena you are in is painted, and old ones are dropped when that changes
      const b = Math.floor((P.y / TILE - 267) / 30); if (b !== DS.arBand) { DS.arBand = b; for (const k of [...chunks.keys()]) { const [cx, cy] = k.split(','); if (cx * CH >= 120 && cy * CH >= 264) chunks.delete(k); } } }
    const v = dView(); if (!v) return rn(dt); const keep = W.props; DS.now = v; W.props = keep.filter((p) => p.y > 267 * TILE && dSeen(p)).concat(DS.blk.filter(dSeen)); try { rn(dt); } finally { W.props = keep; } dAhead(); };
  const dp = drawProp; drawProp = function (c, p) { if (DS.now && !dSeen(p)) return; if (p.y > 267 * TILE) { if (p.kind === 'chest') return dChest(c, p, p.x, p.y, Game.time); if (p.kind === 'sign') return dSign(c, p, p.x, p.y); } dp(c, p); };
  const dc = drawCreature; drawCreature = function (c, e) { if (DS.now && !dSeen(e)) return; const d = CREATURES[e.type]; if (e.y < 267 * TILE || !d || !d.boss || e.type === 'centi' || Perf.quality < 0.8) return dc(c, e);
    const R = 130, up = 175 + (e.air || 0), sc = Math.min(2, Math.max(1, c.getTransform().a)), px = Math.ceil(R * 2 * sc), ph = Math.ceil((up + 60) * sc), b = DS.boss || (DS.boss = document.createElement('canvas')); if (b.width !== px || b.height !== ph) { b.width = px; b.height = ph; } const o = b.getContext('2d'), x0 = e.x - R, y0 = e.y - up;
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.clearRect(0, 0, px, ph); o.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc); dc(o, e); o.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc); o.globalCompositeOperation = 'source-atop'; o.globalAlpha = 1;
    const my = e.y - (e.air || 0) - e.r * 1.4, g = o.createRadialGradient(e.x - e.r * 0.8, my - e.r * 1.1, e.r * 0.2, e.x - e.r * 0.2, my, e.r * 3); g.addColorStop(0, 'rgba(255,246,206,.42)'); g.addColorStop(0.32, 'rgba(255,246,206,.05)'); g.addColorStop(0.55, 'rgba(30,18,80,.2)'); g.addColorStop(1, 'rgba(30,18,80,.55)'); o.fillStyle = g; o.fillRect(x0, y0, R * 2, up + 60); o.globalCompositeOperation = 'source-over';
    c.drawImage(b, 0, 0, px, ph, x0, y0, px / sc, ph / sc); };
  // rooms are painted on their own canvases, so the ground beneath them only needs the colour of the dark
  const dg = drawGroundTile; drawGroundTile = function (c, x, y) { const i = x < 121 ? dunBandOf(x, y) : -1; if (i < 0) return dg(c, x, y); dRect(c, x * TILE, y * TILE, TILE + 0.5, TILE + 0.5, DTH[i].void); };
  const gc = getChunk; getChunk = function (cx, cy) { const fresh = cx * CH >= 120 && cy * CH >= 264 && !chunks.has(cx + ',' + cy), cv = gc(cx, cy); if (fresh) dArenaChunk(cv, cx, cy); return cv; };
  // the iron gate posts of old are gone from dungeon doorways; the doors above replace them
  const bs = buildSprites; buildSprites = function () { bs(); Spr.bio = Spr.bio || {}; const blank = document.createElement('canvas'); blank.width = blank.height = 1; for (let b = B.L0; b <= B.L4; b++) { Spr.bio[b] = Spr.bio[b] || {}; Spr.bio[b][O.GATE] = [{ cv: blank, w: 1, h: 1, ax: 0, ay: 0 }]; } };
  // torchlight cuts real holes in the dark
  const dl = drawLight; drawLight = function (x0, y0, s) {
    const v = DS.now; if (!v || !v.main) return dl(x0, y0, s);
    Game.dark = lerp(Game.dark, BIOMES[B.L0 + v.L.i].dark, 0.04); const k = Game.cam.scale / 3, lw = lightCv.width, lh = lightCv.height;
    if (Game.dark > 0.015) {
      lctx.globalCompositeOperation = 'source-over'; lctx.globalAlpha = 1; lctx.clearRect(0, 0, lw, lh); lctx.fillStyle = 'rgba(8,10,40,' + Game.dark * 0.62 + ')'; lctx.fillRect(0, 0, lw, lh); lctx.globalCompositeOperation = 'destination-out';
      const hole = (wx, wy, r, a) => { const x = (wx - x0) * k, y = (wy - y0) * k, q = r * k; lctx.globalAlpha = a; lctx.drawImage(Spr.hole, x - q, y - q, q * 2, q * 2); };
      hole(P.x, P.y - 10, P.lantern ? lanternRadius() * 1.3 : 82, P.lantern ? 1 : 0.75);
      for (const V of [v.main, v.other]) if (V) { for (const x of dTorchX(V.G2)) hole(x, V.G2.Y0 + 4, 150 + Math.sin(Game.time * 9 + x) * 4, 0.95); if (V.r.start) hole((V.r.x0 + 7.5) * TILE, V.G2.Y1 - 20, 90, 0.9); if (V.r.sw) hole((V.r.x0 + 3.5) * TILE, (V.r.y0 + 4.3) * TILE, 80, 0.8); if (V.r.boss) hole((V.r.x0 + 7.5) * TILE, V.G2.Y0, 110, 0.7); }
      for (const p of W.props) if (p.kind === 'glyph' && p.vis > 0.05) hole(p.x, p.y, 40, p.vis);
      for (const e of creatures) if ((e.type === 'wisp' || e.type === 'angler') && dSeen(e)) hole(e.x, e.y - 16, 54, 0.8);
      for (const q of shots) hole(q.x, q.y, 30, 0.8);
      lctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(lightCv, 0, 0, view.width, view.height);
    }
    ctx.setTransform(s, 0, 0, s, Math.round(-x0 * s), Math.round(-y0 * s)); ctx.globalCompositeOperation = 'lighter';
    for (const e of creatures) if (e.type === 'lurker' && !e.still && Game.dark > 0.4 && dSeen(e)) { const q = e.r / 11; circ(ctx, e.x - 4 * q, e.y - 14 * q, 3, 'rgba(255,77,106,.9)'); circ(ctx, e.x + 4 * q, e.y - 14 * q, 3, 'rgba(255,77,106,.9)'); }
    if (P.lantern && Game.dark > 0.05) { const r = lanternRadius(), g = ctx.createRadialGradient(P.x, P.y - 10, 4, P.x, P.y - 10, r), al = (v.L.i === 0 ? 0.2 : 0.13) * Math.min(1, Game.dark * 3); g.addColorStop(0, 'rgba(255,190,90,' + al + ')'); g.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y - 10, r, 0, TAU); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
  };
}

// ---------- Things in the rooms ----------
function dShadow(c, x, y, w, d, a = 0.34) { c.fillStyle = 'rgba(20,14,48,' + a + ')'; c.beginPath(); c.moveTo(x - w, y - 2); c.lineTo(x + w, y - d); c.lineTo(x + w + d * 1.5, y + d * 0.5); c.lineTo(x + w * 0.7 + d, y + d); c.lineTo(x - w + 3, y + 2); c.closePath(); c.fill(); }
function dChest(c, p, x, y, t) {
  const open = S && S.opened[p.id], big = p.big, L = LABS.find((q) => p.y / TILE >= q.y0 - 1 && p.y / TILE < q.y0 + 29) || LABS[0], w = big ? 19 : 14, h = big ? 15 : 11, d = big ? 13 : 10, wd = big ? '#3c5aa8' : '#a9632c', gd = big ? '#ffd65a' : '#d9b25a';
  const guard = !open && p.guard && creatures.some((q) => q.guard === p.guard && !q.dead);
  dShadow(c, x, y + 1, w, 9); const fy = y - h;
  dRect(c, x - w, fy, w * 2, h + 1, dGrad(c, x - w, 0, x + w, 0, [[0, dLt(wd, 0.22)], [0.5, wd], [1, dDk(wd, 0.42)]])); dRect(c, x - w, y - 2, w * 2, 3, 'rgba(24,10,20,.4)'); if (!big) for (const q of [0.36, 0.7]) dRect(c, x - w, fy + h * q, w * 2, 1, 'rgba(40,16,10,.4)');
  if (open) {
    rrect(c, x - w, fy - d - 12, w * 2, 14, [6, 6, 0, 0], dDk(wd, 0.35)); rrect(c, x - w + 2.5, fy - d - 9, w * 2 - 5, 11, [4, 4, 0, 0], dDk(wd, 0.62)); dRect(c, x - w, fy - d - 12, w * 2, 2, gd);
    dRect(c, x - w, fy - d + 1, w * 2, d, dLt(wd, 0.3)); dRect(c, x - w + 3, fy - d + 3, w * 2 - 6, d - 4, '#140c14'); dRect(c, x - w + 3, fy - d + 3, w * 2 - 6, 3, '#000');
  } else {
    c.fillStyle = dGrad(c, 0, fy - d - 3, 0, fy + 1, [[0, dLt(wd, 0.6)], [0.55, dLt(wd, 0.2)], [1, wd]]); c.beginPath(); c.roundRect(x - w - 1, fy - d - 2, w * 2 + 2, d + 4, [7, 7, 1, 1]); c.fill(); dRect(c, x + w - 4, fy - d + 1, 5, d + 1, 'rgba(24,10,40,.3)'); dRect(c, x - w + 4, fy - d - 1.6, w * 2 - 8, 1.6, 'rgba(255,250,220,.75)'); dRect(c, x - w - 1, fy + 0.6, w * 2 + 2, 1.8, 'rgba(24,10,20,.6)');
  }
  const top = open ? fy : fy - d - 2; for (const s of [-1, 1]) { const q = x + s * (w - 4) - 2; dRect(c, q, top, 4.4, y - top + 1, dGrad(c, 0, top, 0, y, [[0, dLt(gd, 0.6)], [0.5, gd], [1, dDk(gd, 0.42)]])); }
  if (!open) {
    dRect(c, x - w - 1, fy - 1.6, w * 2 + 2, 3, dGrad(c, x - w, 0, x + w, 0, [[0, dLt(gd, 0.5)], [1, dDk(gd, 0.35)]]));
    rrect(c, x - 4.6, fy - 4.6, 9.2, 10.6, 2, '#5a3412'); rrect(c, x - 4, fy - 4.4, 8, 9.4, 2, dLt(gd, 0.25)); circ(c, x, fy - 1, 1.7, '#1a0e0a'); dRect(c, x - 0.8, fy - 0.6, 1.6, 4, '#1a0e0a');
    if (big) { dBall(c, x, fy - d + 1, 3.2, 3.2, '#e8405a'); }
    if (guard) { for (const s of [-1, 1]) line(c, x - s * w, fy - d, x + s * w, y - 1, '#2b3040', 4.4), line(c, x - s * w, fy - d - 0.8, x + s * w, y - 1.8, '#b6bfd0', 1.6); dBall(c, x, fy - 1, 6.4, 6.4, '#e23b3b'); circ(c, x, fy - 1, 2.2, '#2a0a0e'); }
    else if (p.lock && !S.flags[p.lock] && p.stNeed !== undefined) dGem(c, x, fy, p.stNeed, t);
    else if (p.lock2 && !S.flags[p.lock2]) { for (const s of [-1, 1]) line(c, x - s * w, fy - d, x + s * w, y - 1, '#2b3040', 4.4), line(c, x - s * w, fy - d - 0.8, x + s * w, y - 1.8, '#b6bfd0', 1.6); dMedal(c, x, fy - 1, DUN[L.i].tool, false, 0.72); }
    else if (Math.sin(t * 3 + x) > 0.9) { const q = x + w - 6, u = fy - d + 2; line(c, q - 4, u, q + 4, u, '#fff', 1.4); line(c, q, u - 4, q, u + 4, '#fff', 1.4); }
  }
}
function dSign(c, p, x, y) { // a carved stone tablet
  dShadow(c, x, y, 11, 8); dRect(c, x - 13, y - 5, 26, 6, '#6d6878'); dRect(c, x - 13, y - 6, 26, 2, '#c9c3d2');
  c.fillStyle = dGrad(c, x - 11, 0, x + 11, 0, [[0, '#d5cfdd'], [0.4, '#a39db0'], [1, '#625c72']]); c.beginPath(); c.roundRect(x - 11, y - 31, 22, 26, [9, 9, 1, 1]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 10, y - 8); c.lineTo(x - 10, y - 22); c.quadraticCurveTo(x - 10, y - 30, x - 2, y - 30.4); c.stroke();
  for (let k = 0; k < 4; k++) { dRect(c, x - 6.5, y - 24 + k * 4.4, [13, 9, 12, 7][k], 1.7, '#4a4458'); dRect(c, x - 6.5, y - 22.3 + k * 4.4, [13, 9, 12, 7][k], 0.8, 'rgba(255,255,255,.4)'); }
}
function dBossDoor(c, p, x, y, t) {
  const L = LABS[p.lab], done = S && S.flags[L.done], key = S && S.bk && S.bk[p.lab], yb = (L.y0 + 1) * TILE + (Math.floor((p.y / TILE - L.y0) / DH) * DH) * TILE, hw = 44, h = 58, T = DTH[p.lab];
  dMul(c, p.lab, () => c.fillRect(x + hw + 12, yb - h, 12, h), 0.9);
  // frame: black stone and gold
  c.fillStyle = dGrad(c, x - hw - 12, 0, x + hw + 12, 0, [[0, '#8a7fa6'], [0.3, '#544a70'], [1, '#231c38']]); c.beginPath(); c.moveTo(x - hw - 12, yb + 2); c.lineTo(x - hw - 12, yb - h + 8); c.lineTo(x - hw + 8, yb - h - 14); c.lineTo(x + hw - 8, yb - h - 14); c.lineTo(x + hw + 12, yb - h + 8); c.lineTo(x + hw + 12, yb + 2); c.fill();
  c.strokeStyle = '#ffd65a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - hw - 8, yb); c.lineTo(x - hw - 8, yb - h + 9); c.lineTo(x - hw + 10, yb - h - 10); c.lineTo(x + hw - 10, yb - h - 10); c.lineTo(x + hw + 8, yb - h + 9); c.lineTo(x + hw + 8, yb); c.stroke();
  for (const s of [-1, 1]) { poly(c, [x + s * 26, yb - h - 10, x + s * 38, yb - h - 26, x + s * 40, yb - h - 4], s < 0 ? '#fff0c4' : '#d3b888'); }
  c.save(); c.beginPath(); c.moveTo(x - hw, yb); c.lineTo(x - hw, yb - h + 12); c.lineTo(x - hw + 13, yb - h); c.lineTo(x + hw - 13, yb - h); c.lineTo(x + hw, yb - h + 12); c.lineTo(x + hw, yb); c.clip();
  if (done) { dRect(c, x - hw, yb - h, hw * 2, h, dGrad(c, 0, yb - h, 0, yb, [[0, '#040208'], [1, '#2c2144']])); c.restore(); return; }
  for (const s of [-1, 1]) { const a = s < 0 ? x - hw : x; dRect(c, a, yb - h, hw, h, dGrad(c, a, 0, a + hw, 0, s < 0 ? [[0, '#b8434f'], [0.5, '#8c2838'], [1, '#6b1c2e']] : [[0, '#8c2838'], [0.5, '#6e1d30'], [1, '#3a0e20']])); for (let q = 0; q < 2; q++) { rrect(c, a + 6, yb - h + 8 + q * 26, hw - 12, 20, 3, 'rgba(24,4,18,.45)'); rrect(c, a + 7.4, yb - h + 9.6 + q * 26, hw - 13.6, 17.4, 2, s < 0 ? '#9c3040' : '#742236'); } }
  for (const q of [2, h - 9]) { dRect(c, x - hw, yb - h + q, hw * 2, 6, dGrad(c, 0, yb - h + q, 0, yb - h + q + 6, [[0, '#fff3b0'], [0.5, '#e0a030'], [1, '#8a5418']])); }
  dRect(c, x - 1, yb - h, 2, h, '#16060f'); dRect(c, x - hw, yb - h, hw * 2, 8, dGrad(c, 0, yb - h, 0, yb - h + 8, [[0, 'rgba(8,2,14,.75)'], [1, 'rgba(8,2,14,0)']])); c.restore();
  // the great skull lock: the keyhole is its mouth
  const cy = yb - h * 0.52, pulse = 0.5 + Math.sin(t * 2.4) * 0.5; circ(c, x + 2, cy + 3, 21, 'rgba(12,2,14,.5)'); dBall(c, x, cy, 21, 20, '#e0a030'); circ(c, x, cy, 17.4, '#5e3410');
  dBall(c, x, cy - 3, 14.5, 12.5, '#f3ead6'); rrect(c, x - 8.5, cy + 4, 17, 10, 3, '#d8cbb2'); dRect(c, x + 4, cy + 4, 4.5, 9, 'rgba(60,30,50,.3)');
  for (const s of [-1, 1]) { ell(c, x + s * 6, cy - 3, 4.4, 4.8, '#1c0a16'); circ(c, x + s * 6, cy - 2.6, 2.4, key ? '#ffd65a' : 'rgba(255,60,60,' + (0.55 + pulse * 0.45) + ')'); }
  circ(c, x, cy + 5.4, 3, '#1c0a16'); poly(c, [x - 1.6, cy + 6, x + 1.6, cy + 6, x + 3, cy + 14, x - 3, cy + 14], '#1c0a16'); for (const s of [-1, 1]) dRect(c, x + s * 5.6 - 0.5, cy + 8, 1.1, 5, '#6b5a4a');
  if (key) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + pulse * 0.25; c.drawImage(Spr.glow, x - 40, cy - 40, 80, 80); c.restore(); }
}
function dStairsOut(c, p, x, y, t) { // daylight falling on the steps you came down
  const L = LABS[p.lab], r = Object.values(DUN[p.lab].rooms).find((q) => q.start), yb = (r.y0 + 9) * TILE; x = (r.x0 + 7.5) * TILE;
  dRect(c, x - 27, yb - 31, 54, 31, '#241c2c'); for (let k = 0; k < 4; k++) { const y0 = yb - 29 + k * 7.4, m = 2 + (3 - k) * 0; dRect(c, x - 23 + m, y0, 46 - m * 2, 4.8, dMix('#a59a9a', '#fff4d2', k / 3)); dRect(c, x - 23 + m, y0, 46 - m * 2, 1.2, '#fffdf0'); dRect(c, x - 23 + m, y0 + 4.8, 46 - m * 2, 2.6, dMix('#4d4458', '#a08a78', k / 3)); }
  for (const s of [-1, 1]) { dRect(c, s < 0 ? x - 28 : x + 22, yb - 33, 6, 33, s < 0 ? '#d5cbc0' : '#857b86'); dRect(c, s < 0 ? x - 28 : x + 22, yb - 33, 6, 2, '#fff6e2'); }
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = dGrad(c, 0, yb - 60, 0, yb, [[0, 'rgba(255,240,190,0)'], [1, 'rgba(255,240,190,' + (0.34 + Math.sin(t * 1.4) * 0.05) + ')']]); c.beginPath(); c.moveTo(x - 23, yb); c.lineTo(x + 23, yb); c.lineTo(x + 38, yb - 60); c.lineTo(x - 14, yb - 60); c.fill(); c.restore();
}
function dPedestal(c, x, y, w, h, col) { dShadow(c, x, y, w, 9); dRect(c, x - w, y - h, w * 2, h, dGrad(c, x - w, 0, x + w, 0, [[0, dLt(col, 0.3)], [0.4, col], [1, dDk(col, 0.5)]])); dRect(c, x - w, y - 2.5, w * 2, 3, 'rgba(20,10,40,.35)'); ell(c, x, y - h, w, w * 0.42, dLt(col, 0.35)); ell(c, x + 0.6, y - h + 0.8, w * 0.78, w * 0.3, dDk(col, 0.12)); }
{
  const z0 = SAGA_PROP.zdoor;
  Object.assign(SAGA_PROP, {
    dblock(c, p) { if (Math.abs(p.x - Game.cam.x) > 700) return; c.drawImage(dBlockSprite(p.lab, p.m, p.v), p.x - 20, p.y + 1 - TILE - DS.BLK - 4, 40, TILE + DS.BLK + 8); },
    ddoor() {}, // doors belong to the walls now: see dDrawDoorN, dDrawDoorS and dDrawDoorSide
    zdoor(c, p, x, y, t) { if (p.lab !== undefined && p.look === 'lgate') return dBossDoor(c, p, x, y, t); if (p.lab !== undefined && p.look === 'path') return dStairsOut(c, p, x, y, t); z0(c, p, x, y, t); },
    dlever(c, p, x, y, t) {
      const on = S && S.flags[dunFlag(LABS[p.lab], LABS[p.lab].doors[p.n])], key = 'lv' + p.lab + '_' + p.n, a = DS.anim[key] || (DS.anim[key] = { k: on ? 1 : 0 }); a.k = lerp(a.k, on ? 1 : 0, 0.2);
      dPedestal(c, x, y + 2, 13, 9, '#7f8aa0'); rrect(c, x - 9, y - 10, 18, 5, 2, '#1c2030'); dRect(c, x - 8, y - 6, 16, 1, 'rgba(255,255,255,.5)');
      c.save(); c.translate(x, y - 7); c.rotate(lerp(-0.75, 0.75, a.k)); dRect(c, -2.4, -23, 4.8, 23, dGrad(c, -2.4, 0, 2.4, 0, [[0, '#eef2fa'], [0.5, '#98a2b8'], [1, '#434a5e']])); dBall(c, 0, -25, 6.6, 6.6, on ? '#6fc94f' : '#e23b3b'); c.restore();
    },
    dswitch(c, p, x, y, t) {
      const i = p.lab, st = dunState(i), k = p.hit && Game.time >= p.hit ? clamp((Game.time - p.hit) / 0.5, 0, 1) : 1, col = DST[st], T = DTH[i], pop = 1 + Math.sin(k * Math.PI) * 0.18;
      dPedestal(c, x, y + 4, 16, 9, i === 0 ? '#8a7458' : i === 4 ? '#b9bfe0' : dDk(T.stone, 0.12));
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 + Math.sin(t * 2.6) * 0.06; const g = DS.sp['g' + st] || (DS.sp['g' + st] = glowSprite(96, 0.02, ['110,230,90', '255,200,50', '90,180,255'][st])); c.drawImage(g, x - 46, y - 66, 92, 92); c.restore();
      if (i === 0) { for (let n = -2; n <= 2; n++) { c.lineCap = 'round'; for (const [o, cc, w] of [[1.3, 'rgba(20,10,8,.6)', 6], [0, '#7d5533', 5], [-1.2, '#b98a58', 1.6]]) { c.strokeStyle = cc; c.lineWidth = w; c.beginPath(); c.moveTo(x + n * 3 + o, y - 14); c.quadraticCurveTo(x + n * 9 + o, y - 8, x + n * 9.5 + o, y + 2); c.stroke(); } } dBall(c, x, y - 19, 14 * pop, 14 * pop, '#8a5c38'); }
      else if (i === 1 || i === 2) { dTube(c, x - 4, y - 24, 8, 22, 2, '#8d97a8'); c.save(); c.translate(x, y - 23); c.rotate(st * 1.05 + (1 - k) * 1.05); for (const [o, cc, w] of [[1.6, 'rgba(14,10,24,.55)', 6], [0, i === 1 ? '#c08a34' : '#4f8a84', 5], [-1.2, i === 1 ? '#ffe09a' : '#b6ece0', 1.5]]) { c.strokeStyle = cc; c.lineWidth = w; c.beginPath(); c.arc(0, o, 14, 0, TAU); c.stroke(); } for (let n = 0; n < 6; n++) { const a = n * 1.047; line(c, 0, 0, Math.cos(a) * 17, Math.sin(a) * 17, i === 1 ? '#a8742a' : '#3f756f', 3.4); circ(c, Math.cos(a) * 18, Math.sin(a) * 18, 2.6, i === 1 ? '#ffd27a' : '#a8e2d6'); } c.restore(); }
      else if (i === 3) { rrect(c, x - 14, y - 27, 28, 28, 4, '#3b4256'); dTube(c, x - 14, y - 28, 27, 27, 4, '#7b86a0'); dRect(c, x - 12, y - 28, 23, 2, '#dfe6f2'); rrect(c, x - 9.5, y - 15, 18, 13, 3, st ? '#ff7a2e' : '#141a28'); if (st) { for (let n = 0; n < 3; n++) { const q = Math.sin(t * 10 + n * 2) * 2; poly(c, [x - 8 + n * 6, y - 3, x - 5 + n * 6 + q, y - 13, x - 2 + n * 6, y - 3], n % 2 ? '#fff0a8' : '#ffb938'); } } else dRect(c, x - 7, y - 5, 13, 2, '#39445c'); for (let n = 0; n < 4; n++) dRect(c, x - 8 + n * 4.6, y - 15, 1.6, 13, '#2a3144'); dTube(c, x - 5, y - 40, 9, 13, 1, '#66718a'); }
      else { for (const s of [-1, 1]) dTube(c, x + s * 15 - 2, y - 42, 4, 42, 1, '#d9a63c'); dTube(c, x - 18, y - 44, 36, 5, 2, '#e3b14a'); c.save(); c.translate(x, y - 40); c.rotate(Math.sin(t * 14) * 0.5 * (1 - k)); c.fillStyle = dGrad(c, -11, 0, 11, 0, [[0, '#fff3b0'], [0.4, '#ffcf45'], [1, '#93591a']]); c.beginPath(); c.moveTo(-11, 24); c.quadraticCurveTo(-7, 18, -7, 8); c.quadraticCurveTo(-6, 0, 0, 0); c.quadraticCurveTo(6, 0, 7, 8); c.quadraticCurveTo(7, 18, 11, 24); c.fill(); ell(c, 0, 24, 11, 3, '#8a5418'); dBall(c, 0, 26, 3, 3, '#c9862a'); c.restore(); }
      const gy = i === 0 ? y - 19 : i === 3 ? y - 46 : i === 4 ? y - 26 : y - 23; dGem(c, x, gy, st, t);
    },
    banchor(c, p, x, y, t) {
      const off = p.until > Game.time, i = p.lab; dPedestal(c, x, y + 3, 14, 8, i === 0 ? '#6f5a44' : dDk(DTH[i].stone, 0.2));
      if (i === 0) { for (let n = -1; n <= 1; n++) for (const [o, cc, w] of [[1.5, 'rgba(16,8,8,.6)', 8], [0, off ? '#5a4028' : '#8a5a34', 7], [-1.8, off ? '#7a5a3c' : '#c7925c', 2]]) { c.lineCap = 'round'; c.strokeStyle = cc; c.lineWidth = w; c.beginPath(); c.moveTo(x + n * 7 + o, y - 2); c.quadraticCurveTo(x + n * 12 + o, y - (off ? 5 : 16), x + n * 5 + Math.sin(t * 2 + n) * 2 + o, y - (off ? 8 : 32)); c.stroke(); } if (!off) dBall(c, x, y - 30, 7 + Math.sin(t * 4), 7, '#b46cff'); }
      else if (i === 2) { c.save(); c.translate(x, y - 17); c.rotate(off ? t * 6 : 0); c.strokeStyle = '#6e4a1c'; c.lineWidth = 6; c.beginPath(); c.arc(0, 1, 12, 0, TAU); c.stroke(); c.strokeStyle = '#d9a650'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.stroke(); for (let n = 0; n < 4; n++) line(c, 0, 0, Math.cos(n * 1.57) * 12, Math.sin(n * 1.57) * 12, '#c08a3c', 3.4); dBall(c, 0, 0, 4, 4, '#ffd27a'); c.restore(); }
      else if (i === 3) { poly(c, [x - 13, y - 14, x + 13, y - 14, x + 9, y - 4, x - 9, y - 4], '#4b5266'); poly(c, [x - 13, y - 14, x - 2, y - 14, x - 3, y - 4, x - 9, y - 4], '#8f9ab0'); ell(c, x, y - 14, 13, 4.6, '#c5cddc'); ell(c, x, y - 14, 10.6, 3.4, off ? '#ff9a3e' : '#1c2434'); if (off) for (let n = 0; n < 3; n++) poly(c, [x - 8 + n * 5, y - 13, x - 3 + n * 5 + Math.sin(t * 9 + n) * 3, y - 34 + n * 3, x + 1 + n * 5, y - 13], ['#ff7a2e', '#ffb938', '#fff0a8'][n]); }
      else { dTube(c, x - 3, y - 22, 6, 20, 2, '#d9a63c'); if (!off) { const q = Math.sin(t * 3) * 2; poly(c, [x - 17, y - 20 + q, x, y - 34, x + 17, y - 20 - q, x + 8, y - 16, x, y - 24, x - 8, y - 16], '#ffffff'); poly(c, [x, y - 34, x + 17, y - 20 - q, x + 8, y - 16, x, y - 24], '#a9b6e4'); } }
      if (!off) { c.strokeStyle = 'rgba(255,226,122,' + (0.35 + Math.sin(t * 3) * 0.2) + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 1, 21, 9, 0, 0, TAU); c.stroke(); }
    },
  });
}

// ---------- The guardians' arenas ----------
const dArenaTorches = (L) => { const R = L.i === 2 ? 10.45 : 9.4; return L.i === 4 ? [] : [-2.45, -1.95, -1.19, -0.69].map((a) => [(L.ax + Math.cos(a) * R) * TILE, (L.ay + Math.sin(a) * R) * TILE - 18]); };
function dArenaCv(L) {
  if (DS.arena && DS.arena.i === L.i) return DS.arena;
  const i = L.i, T = DTH[i], ax = L.ax * TILE, ay = L.ay * TILE, R0 = 13 * TILE, SC = 1.6, cv = document.createElement('canvas'); cv.width = cv.height = R0 * 2 * SC; const c = cv.getContext('2d'); c.scale(SC, SC); c.translate(-ax + R0, -ay + R0);
  const rnd = mulberry(500 + i * 77), H = 52, disc = (r, ox = 0, oy = 0) => { c.beginPath(); c.arc(ax + ox, ay + oy, r, 0, TAU); }, top = (g, R) => { c.beginPath(); c.arc(ax, ay - H, R + g, Math.PI, 0); c.arc(ax, ay, R + g, 0, Math.PI); c.closePath(); };
  dRect(c, ax - R0, ay - R0, R0 * 2, R0 * 2, T.void);
  const floor = (R) => { c.save(); disc(R); c.clip(); const q = R + 30, G2 = { X0: ax - q, X1: ax + q, Y0: ay - q, Y1: ay + q }; dFloor(c, L, { p: 'arena' }, G2, rnd);
    for (const [r, w, col] of [[R * 0.62, 5, T.f3], [R * 0.62 - 5, 1.6, T.capHi], [R * 0.3, 4, T.f3], [R * 0.3 - 4, 1.4, T.capHi]]) { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = 0.75; disc(r); c.stroke(); c.globalAlpha = 1; }
    c.globalAlpha = 0.6; for (let k = 0; k < 8; k++) { const a = k * TAU / 8; poly(c, [ax + Math.cos(a) * R * 0.6, ay + Math.sin(a) * R * 0.6, ax + Math.cos(a + 0.1) * R * 0.32, ay + Math.sin(a + 0.1) * R * 0.32, ax + Math.cos(a - 0.1) * R * 0.32, ay + Math.sin(a - 0.1) * R * 0.32], i === 4 ? '#e3b14a' : T.f3); } c.globalAlpha = 1;
    c.restore(); };
  const wall = (R) => {
    const ring = (g, g0, col) => { c.beginPath(); c.arc(ax, ay - H, R + g, Math.PI, 0); c.arc(ax, ay, R + g, 0, Math.PI); c.closePath(); c.moveTo(ax - R - g0, ay - H); c.arc(ax, ay - H, R + g0, Math.PI, 0); c.arc(ax, ay, R + g0, 0, Math.PI); c.closePath(); c.fillStyle = col; c.fill('evenodd'); };
    top(0, R); c.fillStyle = T.fLo; c.fill();
    const f = document.createElement('canvas'); f.width = R * 2 * 2; f.height = H * 2; const k = f.getContext('2d', { willReadFrequently: true }); k.scale(2, 2); dFace(k, i, 0, R * 2, H, H, rnd, true); k.getImageData(0, 0, 1, 1); // settled once, so each slice below is a plain copy
    for (let x = -R; x < R; x += 1) { const yy = -Math.sqrt(Math.max(0, R * R - (x + 0.5) * (x + 0.5))); c.drawImage(f, (x + R) * 2, 0, 2, H * 2, ax + x, ay + yy - H, 1.5, H + 1.5); }
    ring(DS.CAP + 22, 0, dMix(T.capLo, T.void, 0.6)); ring(DS.CAP, 0, T.capLo); ring(DS.CAP - 1.5, 0, T.cap);
    c.save(); top(DS.CAP, R); c.clip(); for (let k = 0; k < 70; k++) { const a = k * TAU / 70; c.strokeStyle = 'rgba(' + T.ink + ',.3)'; c.lineWidth = 1.4; const oy = Math.sin(a) < 0 ? -H : 0; c.beginPath(); c.moveTo(ax + Math.cos(a) * R, ay + oy + Math.sin(a) * R); c.lineTo(ax + Math.cos(a) * (R + 16), ay + oy + Math.sin(a) * (R + 16)); c.stroke(); if (i === 0 && k % 2) ell(c, ax + Math.cos(a) * (R + 8), ay + oy + Math.sin(a) * (R + 8), 9, 5, 'rgba(127,174,82,.85)'); } c.restore();
    ring(3, 0, T.capHi); 

    c.save(); top(0, R); c.clip(); dRect(c, ax + R * 0.45, ay - R - H, R * 0.6, R + H, dGrad(c, ax + R * 0.45, 0, ax + R, 0, [[0, 'rgba(255,246,214,0)'], [1, 'rgba(255,246,214,.18)']])); dRect(c, ax - R, ay - R - H, R * 0.7, R + H, dGrad(c, ax - R, 0, ax - R * 0.3, 0, [[0, 'rgba(' + T.ink + ',.5)'], [1, 'rgba(' + T.ink + ',0)']])); c.restore();
  };
  const cast = (R) => { c.save(); disc(R); c.clip(); dMul(c, i, () => { c.beginPath(); c.rect(ax - R - 9, ay - R - 9, R * 2 + 18, R * 2 + 18); c.arc(ax + 13, ay + 17, R + 2, 0, TAU, true); c.fill(); }, 0.95); c.restore(); };
  if (i === 2) {
    const R = 10.45 * TILE; wall(R); disc(R); c.fillStyle = '#2b86a4'; c.fill(); c.save(); disc(R); c.clip(); dRect(c, ax - R, ay - R, R * 2, R * 2, dGrad(c, 0, ay - R, 0, ay + R, [[0, 'rgba(8,44,74,.6)'], [0.5, 'rgba(8,44,74,.1)'], [1, 'rgba(8,44,74,.35)']])); c.restore(); cast(R);
    const r = 7.35 * TILE; ell(c, ax + 10, ay + 24, r, r, 'rgba(6,30,54,.5)'); disc(r + 5, 0, 17); c.fillStyle = '#1b3d49'; c.fill(); disc(r + 4, 0, 10); c.fillStyle = '#376b78'; c.fill(); disc(r + 6); c.fillStyle = T.capLo; c.fill(); disc(r + 5, -0.8, -1); c.fillStyle = T.capHi; c.fill(); disc(r + 3); c.fillStyle = T.cap; c.fill(); disc(r - 2); c.fillStyle = 'rgba(' + T.ink + ',.5)'; c.fill(); floor(r - 3.5);
    c.strokeStyle = 'rgba(225,255,255,.6)'; c.lineWidth = 2; c.beginPath(); c.arc(ax, ay + 20, r + 7, 0.15, Math.PI - 0.15); c.stroke();
  } else if (i === 4) {
    dRect(c, ax - R0, ay - R0, R0 * 2, R0 * 2, '#a9c4ee'); lvSoft(c, ax, ay, 11 * TILE, 11 * TILE, 'rgba(110,150,222,.8)');
    for (let k = 0; k < 46; k++) { const a = rnd() * TAU, d = (9.6 + rnd() * 3) * TILE; lvSoft(c, ax + Math.cos(a) * d, ay + Math.sin(a) * d, 50 + rnd() * 40, 20 + rnd() * 14, 'rgba(255,255,255,.6)'); }
    const r = 8.35 * TILE; lvSoft(c, ax + 24, ay + 74, r * 0.95, r * 0.9, 'rgba(70,84,160,.4)'); for (let k = 34; k >= 0; k -= 2) { disc(r + 2 - k * 0.35, 0, k); c.fillStyle = dMix('#aab2da', '#5a629c', k / 34); c.fill(); }
    disc(r + 5); c.fillStyle = '#9aa2cc'; c.fill(); disc(r + 4, -0.8, -1.2); c.fillStyle = '#ffffff'; c.fill(); disc(r + 1.5); c.fillStyle = '#dcdff0'; c.fill(); disc(r - 5); c.fillStyle = '#b07c22'; c.fill(); disc(r - 5.6, -0.6, -0.8); c.fillStyle = '#ffd97a'; c.fill(); floor(r - 9);
  } else { const R = 9.4 * TILE; wall(R); floor(R); cast(R); c.save(); disc(R); c.clip(); c.strokeStyle = 'rgba(' + T.ink + ',.28)'; c.lineWidth = 26; disc(R + 6); c.stroke(); c.restore(); top(0, R); c.save(); c.beginPath(); c.rect(ax - R - 9, ay, R * 2 + 18, R + 9); c.clip(); c.strokeStyle = T.capHi; c.lineWidth = 3; disc(R + 1.4); c.stroke(); c.restore(); }
  { const R = (i === 2 ? 7.1 : i === 4 ? 7.9 : 9.15) * TILE, col = i === 0 ? '#8d7a5e' : i === 4 ? '#c9cde6' : i === 3 ? '#a8cdec' : dDk(T.floor, 0.06), pts = []; for (let k = 0; k < 84; k++) { const a = rnd() * TAU, d = R - rnd() * rnd() * 26; if (Math.abs(a - Math.PI / 2) > 0.22) pts.push([ax + Math.cos(a) * d, ay + Math.sin(a) * d]); } pts.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => dBit(c, i, x, y, col, rnd));
    const m = document.createElement('canvas'); m.width = m.height = 208; const k = m.getContext('2d'); k.scale(0.25, 0.25); k.translate(-ax + R0, -ay + R0); dRect(k, ax - R0, ay - R0, R0 * 2, R0 * 2, ['#66649c', '#93769a', '#527aa8', '#8395d2', '#c3caf2'][i]); k.globalCompositeOperation = 'lighter';
    const pool = (x, y, q, col2) => { const g = k.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(' + col2 + ',.85)'); g.addColorStop(0.4, 'rgba(' + col2 + ',.5)'); g.addColorStop(1, 'rgba(' + col2 + ',0)'); k.fillStyle = g; k.fillRect(x - q, y - q, q * 2, q * 2); };
    for (const [x, y] of dArenaTorches(L)) pool(x, y + 24, 190, '255,192,118'); pool(ax - 30, ay - 10, 250, i === 4 ? '80,76,40' : '130,120,110'); c.save(); if (i === 4) { disc(8.4 * TILE); c.clip(); } c.globalCompositeOperation = 'multiply'; c.imageSmoothingQuality = 'high'; c.drawImage(m, ax - R0, ay - R0, R0 * 2, R0 * 2); c.restore(); }
  c.getImageData(0, 0, 1, 1);
  return (DS.arena = { i, cv, x: ax - R0, y: ay - R0, w: R0 * 2 });
}
function dArenaChunk(cv, cx, cy) {
  const c = cv.getContext('2d'), wx = cx * CH * TILE, wy = cy * CH * TILE, n = CH * TILE;
  for (const L of LABS) {
    const y0 = (L.y0 - 1) * TILE, y1 = (L.y0 + 28) * TILE; if (y1 <= wy || y0 >= wy + n) continue;
    c.setTransform(CH_RES, 0, 0, CH_RES, -wx * CH_RES, -wy * CH_RES); c.save(); c.beginPath(); c.rect(Math.max(wx, 121 * TILE), Math.max(wy, y0), n, Math.min(wy + n, y1) - Math.max(wy, y0)); c.clip();
    dRect(c, wx, wy, n, n, DTH[L.i].void); if (L.i === DS.arBand && wx + n > (L.ax - 13) * TILE && wx < (L.ax + 13) * TILE) { const A = dArenaCv(L); c.drawImage(A.cv, A.x, A.y, A.w, A.w); } c.restore();
  }
}

// ---------- The fifteen creatures ----------
const dEye = (c, x, y, r, col = '#ffffff', p = '#1a1024') => { circ(c, x, y, r, col); circ(c, x + r * 0.25, y + r * 0.1, r * 0.52, p); circ(c, x - r * 0.25, y - r * 0.35, r * 0.26, '#ffffff'); };
const dLimb = (c, x0, y0, x1, y1, x2, y2, col, w) => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [o, k, q] of [[0.9, dDk(col, 0.6), w + 1.8], [0, col, w], [-w * 0.24, dLt(col, 0.4), w * 0.3]]) { c.strokeStyle = col === '#ffffff' ? col : k; c.lineWidth = q; c.beginPath(); c.moveTo(x0 + o, y0 + o); c.quadraticCurveTo(x1 + o, y1 + o, x2 + o, y2 + o); c.stroke(); } };
const DF = {
  thornling(c, e, t, a, b, hi, up, mv) { // a ball of briar on six legs, rose-tipped horn
    for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) { const q = mv ? Math.sin(t * 14 + i * 2 + s) * 2.4 : 0; dLimb(c, s * 6, -7, s * 13, -10 + i, s * 14 + i * 3, 1 + q + i, b, 2.4); }
    for (let k = 0; k < 9; k++) { const u = Math.PI + 0.15 + k * 0.36; poly(c, [Math.cos(u - 0.17) * 10, -10 + Math.sin(u - 0.17) * 8, Math.cos(u) * 17, -10 + Math.sin(u) * 14.5, Math.cos(u + 0.17) * 10, -10 + Math.sin(u + 0.17) * 8], k < 5 ? '#e9dcae' : '#9a8a5c'); }
    dBall(c, 0, -10, 12, 9.4, a); for (const [x, y, r] of [[-5, -13, 3.6], [2, -15.4, 3.2], [-1, -9, 3], [-8, -8, 2.6]]) { ell(c, x + 0.7, y + 0.9, r, r * 0.62, dDk(a, 0.45), 0.5); ell(c, x, y, r, r * 0.62, dLt(a, 0.28), 0.5); }
    dBall(c, 9.4, -9, 5.6, 5.2, dLt(a, 0.12)); poly(c, [11, -13, 20, -18 - (up ? 3 : 0), 14.4, -8.6], hi); poly(c, [14, -11, 20, -18 - (up ? 3 : 0), 14.4, -8.6], dDk(hi, 0.4)); dEye(c, 10.4, -9.6, 2.2, up ? '#ffe27a' : '#ffffff'); line(c, 10, -5.4, 14, -5.8, '#1c1a14', 1.4);
  },
  scarab(c, e, t, a, b, hi, up, mv) { // living brass: split wing cases and a turquoise sun
    for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) { const q = mv ? Math.sin(t * 14 + i * 2 + s) * 2.4 : 0; dLimb(c, s * 7, -6, s * 14, -9 + i, s * 15.5 + i * 3, 1.4 + q + i, b, 2.6); }
    dBall(c, -1, -10, 13, 10, a); c.strokeStyle = 'rgba(60,30,6,.75)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-13, -11); c.quadraticCurveTo(-2, -14.5, 9, -11); c.stroke(); for (const k of [-6, -1, 4]) { c.strokeStyle = 'rgba(80,42,10,.45)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(k, -13); c.quadraticCurveTo(k + 1.6, -6, k - 1, -1.6); c.stroke(); }
    ell(c, -5.4, -16, 4.6, 1.8, 'rgba(255,255,230,.9)', -0.25); dBall(c, -1, -11, 4, 4, hi); dBall(c, 10, -8, 6, 5.6, b);
    dLimb(c, 13, -9, 20, -13 - (up ? 4 : 0), 19.6, -19 - (up ? 3 : 0), '#e9bd5c', 2.8); dLimb(c, 14, -6, 20, -5, 21.4, -10, '#e9bd5c', 2.6); circ(c, 11.6, -9, 1.9, hi); circ(c, 11.2, -9.6, 0.7, '#fff');
  },
  sporecap(c, e, t, a, b, hi, up) {
    for (const s of [-1, 1]) dBall(c, s * 4.4, -1, 4, 2.8, dDk(b, 0.15)); dTube(c, -6.4, -13, 12.8, 13, 5, b); dRect(c, -6, -13, 12, 4, 'rgba(60,20,60,.35)'); dEye(c, -2.4, -6.6, 1.9); dEye(c, 3.4, -6.6, 1.9); line(c, -1, -2.6, 2.4, -2.6, '#5a3040', 1.3);
    const r = 15 + (up ? 1.6 : 0), g = 11 + (up ? 3 : 0); ell(c, 0, -11.4, r - 2, 3.6, '#6c3f6e'); for (let k = -4; k <= 4; k++) line(c, k * 1.6, -13, k * 2.8, -9.4, 'rgba(240,210,230,.55)', 0.9);
    c.fillStyle = a === '#ffffff' ? a : (() => { const q = c.createRadialGradient(-6, -21, 1, 0, -13, 17); q.addColorStop(0, dLt(a, 0.55)); q.addColorStop(0.45, a); q.addColorStop(1, dDk(a, 0.5)); return q; })(); c.beginPath(); c.moveTo(-r, -12); c.bezierCurveTo(-r, -14 - g, r, -14 - g, r, -12); c.quadraticCurveTo(0, -8.4, -r, -12); c.fill();
    for (const [x, y, q] of [[-7, -15, 2.4], [1, -19, 3], [8, -14.6, 2.2], [-2, -13, 1.6]]) { ell(c, x + 0.6, y + 0.7, q, q * 0.76, 'rgba(50,10,50,.4)'); ell(c, x, y, q, q * 0.76, hi); ell(c, x - q * 0.3, y - q * 0.25, q * 0.4, q * 0.26, '#fff'); } if (up) for (let k = 0; k < 4; k++) circ(c, Math.sin(t * 9 + k * 2) * 7, -26 - ((t * 20 + k * 5) % 11), 1.9, hi);
  },
  angler(c, e, t, a, b, hi, up, mv) { // a deep-sea fish that walks on its fins, with its lamp out in front
    poly(c, [-10, -12, -20, -20 + Math.sin(t * 6) * 2, -18, -10, -21, -2 + Math.sin(t * 6) * 2], dDk(a, 0.25)); poly(c, [-10, -12, -20, -20 + Math.sin(t * 6) * 2, -17.6, -11], dLt(a, 0.2)); for (const s of [-1, 1]) dLimb(c, s * 4 - 2, -4, s * 7, -1, s * 7 + (mv ? Math.sin(t * 12 + s) * 2 : 0), 1, dDk(a, 0.2), 3.6);
    poly(c, [-7, -20, -2, -28, 3, -21], dDk(a, 0.15)); dBall(c, 0, -12, 13, 10.6, a); ell(c, 2, -6, 9, 4, 'rgba(210,240,250,.3)');
    const m = up ? 5 : 2.6; ell(c, 7, -7.4, 7, m, '#160a1e'); for (let k = 0; k < 5; k++) { poly(c, [2 + k * 2.4, -7.6 - m * 0.72, 4 + k * 2.4, -7.6 - m * 0.72, 3 + k * 2.4, -7.4 - m * 0.72 + 3.4], '#ffffff'); poly(c, [2.6 + k * 2.2, -7 + m * 0.7, 4.4 + k * 2.2, -7 + m * 0.7, 3.6 + k * 2.2, -9.4 + m * 0.7], '#e4edf0'); }
    dEye(c, 5, -15.4, 3.1, '#fdf6c8'); c.strokeStyle = dDk(a, 0.35); c.lineWidth = 2; c.beginPath(); c.moveTo(1, -22); c.quadraticCurveTo(8, -36, 16, -27); c.stroke(); circ(c, 16, -25, 7 + Math.sin(t * 5) * 1.2 + (up ? 3 : 0), 'rgba(255,226,122,.32)'); dBall(c, 16, -25, 3.9, 3.9, hi);
  },
  barkback(c, e, t, a, b, hi, up, mv) { // a walking stump, mossy shoulders and a club
    const q = mv ? Math.sin(t * 9) * 2.4 : 0; dBall(c, -6, -1 + Math.max(0, q) * -1, 6, 4.4, b); dBall(c, 6, -1 + Math.min(0, q), 6, 4.4, b); dLimb(c, -9, -20, -17, -15, -15, -5 - q, a, 6.4);
    dTube(c, -11.5, -30, 23, 28, 7, a); for (const x of [-7, -2, 4, 8]) line(c, x, -26, x + Math.sin(x) * 2, -5, 'rgba(34,16,8,.5)', 1.3); ell(c, 0, -30, 11, 4.4, dLt(a, 0.5)); for (const r of [7.4, 4.4, 1.8]) { c.strokeStyle = 'rgba(100,60,30,.6)'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, -30, r, r * 0.4, 0, 0, TAU); c.stroke(); }
    rrect(c, -7, -24, 15, 6.4, 3, '#1c0e08'); circ(c, -2.4, -20.8, 2, up ? '#ff6a3e' : '#ffd65a'); circ(c, 4.4, -20.8, 2, up ? '#ff6a3e' : '#ffd65a'); poly(c, [-4, -12, 6, -12, 4, -9.4, -2, -9.4], '#1c0e08');
    for (const [x, y, r] of [[-9, -28, 6], [9, -27.6, 5], [-3, -32, 4]]) dBall(c, x, y, r, r * 0.6, hi); c.save(); c.translate(11, -18); c.rotate(up ? -2.2 : 0.15); dLimb(c, 0, 0, 4, 4, 6, 10, a, 6); dLimb(c, 6, 10, 8, 2, 11, -12, '#8a6038', 5); dBall(c, 11.6, -14, 6.6, 8, '#9c6f42'); for (const [x, y] of [[6, -18], [17, -16], [12, -22.6]]) poly(c, [x - 1.6, y + 2, x, y - 3, x + 1.6, y + 2], '#e9dcc0'); c.restore();
  },
  shellback(c, e, t, a, b, hi, up, mv) { // a great upright crab with one huge claw
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const q = mv ? Math.sin(t * 12 + k * 2 + s) * 2 : 0; dLimb(c, s * 7, -8, s * (15 + k * 2), -13 + k * 3, s * (14 + k * 3.4), 1 + q - k * 0.6, b, 3.4); }
    dBall(c, 0, -15, 15.5, 13, a); for (const [x, y, r] of [[-7, -20, 3.4], [2, -23, 3], [8, -17, 2.6], [-2, -14, 2.4]]) { dBall(c, x, y, r, r * 0.86, dLt(a, 0.25)); } c.fillStyle = dDk(a, 0.35); c.beginPath(); c.ellipse(1, -7, 11.6, 4.8, 0, 0, TAU); c.fill(); ell(c, 1, -7.8, 10.6, 3.8, '#e9d3a4'); for (let k = -2; k <= 2; k++) line(c, 1 + k * 3.6, -10.6, 1 + k * 3.6, -5, 'rgba(120,80,50,.5)', 1);
    for (const s of [-3, 6]) { line(c, s, -11, s + 0.6, -17, dDk(a, 0.3), 2.4); dEye(c, s + 0.6, -18.4, 2.9, up ? '#ff9a7a' : hi); } dLimb(c, -12, -12, -20, -15, -18, -7, b, 4.4); dBall(c, -18, -6, 4.4, 3.6, dLt(b, 0.2));
    c.save(); c.translate(12, -14); c.rotate(up ? -1.3 : 0.1); dLimb(c, 0, 0, 6, 1, 9, -4, b, 5.4); dBall(c, 13, -11, 8.4, 9.6, '#d9674a'); poly(c, [9, -18, 12, -29, 17, -16], '#ef8f6c'); poly(c, [14, -17, 22, -25, 21, -12], '#a83f34'); poly(c, [13.4, -20, 16.6, -25, 17, -16], '#2a0e14'); c.restore();
  },
  talon(c, e, t, a, b, hi, up, mv) { // a bird-headed guard in white and gold
    poly(c, [-8, -26, -20, -6 + Math.sin(t * 4) * 2, -13, -2, -5, -8], '#a83a34'); poly(c, [-8, -26, -20, -6 + Math.sin(t * 4) * 2, -16, -4, -7, -14], '#d95a48'); const q = mv ? Math.sin(t * 9) * 2.4 : 0; for (const [s, k] of [[-5, q], [5, -q]]) { dTube(c, s - 3, -9, 6, 9 - Math.max(0, k), 2, b); poly(c, [s - 4, 1 - Math.max(0, k), s + 7, 1 - Math.max(0, k), s + 2, -4 - Math.max(0, k)], '#e3b14a'); }
    dTube(c, -10, -27, 20, 19, 7, a); dRect(c, -10, -13, 20, 3.4, '#b98524'); dRect(c, -10, -13, 20, 1.1, '#ffe9a0'); poly(c, [-4, -26, 5, -26, 0.6, -17], hi); poly(c, [0.6, -26, 5, -26, 0.6, -17], dDk(hi, 0.4)); dBall(c, -10, -24, 5.4, 4.8, '#e3b14a'); dBall(c, 10, -24, 5, 4.6, '#c08a2c');
    dBall(c, 1, -33, 8.4, 7.8, '#fbf7ea'); poly(c, [7, -35.4, 17.4, -30.6, 7.4, -28.4], '#ffb52e'); poly(c, [7, -31.4, 17.4, -30.6, 7.4, -28.4], '#c9761a'); poly(c, [-6, -36, -13, -45, 0, -40, 1, -48, 5, -39], hi); poly(c, [0, -40, 1, -48, 5, -39], dDk(hi, 0.35)); poly(c, [1, -37.4, 7.4, -35, 2, -34.4], '#33201a'); circ(c, 4.6, -33.8, 1.5, '#1a1024');
    dBall(c, -12, -16, 6.4, 8.4, '#5f7fc0'); dBall(c, -12, -16, 2.6, 2.8, '#ffd65a'); c.save(); c.translate(12, -18); c.rotate(up ? -1.25 : 0.28); dRect(c, -1.6, -26, 3.4, 40, dGrad(c, -1.6, 0, 1.8, 0, [[0, '#c98f52'], [1, '#5c3a1e']])); poly(c, [-5, -26, 0, -41, 5, -26, 0, -22], '#eef4fc'); poly(c, [0, -41, 5, -26, 0, -22], '#7f8ca8'); c.restore();
  },
  dustdevil(c, e, t, a, b) { for (let k = 0; k < 7; k++) { const y = 15 - k * 5.4, r = 3.4 + k * 1.75, x = Math.sin(t * 6 + k * 0.8) * (1 + k * 0.42); ell(c, x + 1, y + 1.5, r, r * 0.42, dDk(b, 0.32)); ell(c, x, y, r, r * 0.42, k % 2 ? a : dMix(a.length === 7 ? a : '#e0bd82', '#b98c50', 0.4)); c.strokeStyle = 'rgba(255,246,214,.85)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y - 0.4, r * 0.86, r * 0.32, 0, 2.6 + Math.sin(t * 8 + k), 4.6 + Math.sin(t * 8 + k)); c.stroke(); } for (let k = 0; k < 5; k++) { const u = t * 5 + k * 1.26; circ(c, Math.cos(u) * 15, -4 + k * 2 + Math.sin(u) * 4, 1.5, '#8f6636'); } const x = Math.sin(t * 6 + 4) * 2.6; ell(c, x - 3.6, -8, 2.4, 3.4, '#3a1e10', 0.25); ell(c, x + 4.4, -8, 2.4, 3.4, '#3a1e10', -0.25); circ(c, x - 3.2, -7.8, 1.2, '#ffd65a'); circ(c, x + 4.2, -7.8, 1.2, '#ffd65a'); },
  wraith(c, e, t, a, b) { dCloak(c, t, a, b); ell(c, 1, -9, 7.4, 7.6, '#1b2c4a'); ell(c, 1.4, -8, 6, 6, '#0d1830'); for (const s of [-1, 1]) { circ(c, 1.4 + s * 3, -8.6, 3.2, 'rgba(120,220,255,.35)'); circ(c, 1.4 + s * 3, -8.6, 1.7, '#d6f6ff'); } for (let k = -2; k <= 2; k++) poly(c, [k * 4 - 2, -16.4 + Math.abs(k) * 1.6, k * 4.6, -26 + Math.abs(k) * 4, k * 4 + 2, -16.4 + Math.abs(k) * 1.6], k < 1 ? '#f2fbff' : '#86b6de'); for (const s of [-1, 1]) dLimb(c, s * 8, 0, s * 14, 1, s * 14, -5 + Math.sin(t * 4 + s) * 2, a, 3.4); },
  zephyr(c, e, t, a, b) { c.lineCap = 'round'; for (let k = 0; k < 3; k++) { const y = 3 + k * 5, s = Math.sin(t * 6 + k) * 3; c.strokeStyle = 'rgba(255,255,255,' + (0.95 - k * 0.24) + ')'; c.lineWidth = 5 - k * 1.2; c.beginPath(); c.moveTo(6 - k * 2, y - 2); c.quadraticCurveTo(-6, y + 4 + s, -15 + k * 3, y + s); c.stroke(); } dBall(c, 0, -6, 11, 10, b); dBall(c, -1.6, -7.4, 9.4, 8.2, '#f4f8ff'); for (const [x, y, r] of [[-6, -14, 4.4], [2, -16.4, 4.8], [8, -12, 3.8]]) dBall(c, x, y, r, r, '#ffffff' === a ? '#f0f5ff' : a); c.strokeStyle = '#7fa0dc'; c.lineWidth = 1.7; c.beginPath(); c.arc(-6, -4, 3.4, 0.4, 4.8); c.stroke(); dEye(c, -0.6, -7, 2.5, '#5a78b0', '#16264a'); dEye(c, 5.8, -7, 2.5, '#5a78b0', '#16264a'); ell(c, 3, -1.6, 2.2, 1.7, '#5a78b0'); },
  thunderhead(c, e, t, a, b, hi, up) { for (const [x, y, r] of [[-11, 1, 8], [11, 1, 8.6], [0, 3, 10]]) dBall(c, x, y, r, r * 0.86, dDk(b, 0.15)); for (const [x, y, r] of [[-7, -6, 9], [7, -5, 9.4], [0, -11, 10]]) dBall(c, x, y, r, r * 0.9, a); if (up || Math.sin(t * 6 + e.anim) > 0.7) { poly(c, [-3, 8, 5, 8, 1, 16, 7, 16, -4, 29, 0, 19, -6, 19], '#c98a10'); poly(c, [-3.6, 7, 4.4, 7, 0.4, 15, 6, 15, -4, 27, -0.6, 18, -6.4, 18], hi); } poly(c, [-8, -9, -1.4, -5.6, -7, -4], '#fff6c0'); poly(c, [8, -9, 1.4, -5.6, 7, -4], '#fff6c0'); circ(c, -4.4, -5.6, 1.3, '#1a1024'); circ(c, 4.4, -5.6, 1.3, '#1a1024'); c.strokeStyle = '#1f2640'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 2.6, 3.6, Math.PI + 0.4, -0.4); c.stroke(); },
  urn(c, e, t, a, b, hi) { // a painted jar; when it wakes, a crab of clay and shadow lifts it
    const hid = e.state === 'idle' || e.state === 'down', l = hid ? 0 : -5; if (!hid) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) dLimb(c, s * 5, -5, s * (13 + k * 3), -11 + k * 3, s * (12 + k * 4), 1 + Math.sin(t * 13 + k * 2 + s) * 1.6, '#5a3040', 3.2);
    c.save(); c.translate(0, l); if (!hid) c.rotate(Math.sin(t * 10) * 0.05); c.fillStyle = a === '#ffffff' ? a : dGrad(c, -12, 0, 12, 0, [[0, dLt(a, 0.2)], [0.28, dLt(a, 0.5)], [0.58, a], [1, dDk(a, 0.5)]]); c.beginPath(); c.moveTo(-6, 0); c.bezierCurveTo(-16, -8, -12, -20, -6, -22); c.lineTo(6, -22); c.bezierCurveTo(12, -20, 16, -8, 6, 0); c.closePath(); c.fill(); c.save(); c.clip(); dRect(c, -14, -15, 28, 7, 'rgba(70,24,20,.55)'); for (let k = -3; k <= 3; k++) poly(c, [k * 5 - 2.5, -8.6, k * 5, -14, k * 5 + 2.5, -8.6], '#5fc0b4'); c.restore();
    dTube(c, -7.4, -26.4, 14.8, 4.8, 2, b); ell(c, 0, -26.4, 7.4, 2.8, dLt(a, 0.42)); ell(c, 0, -26.2, 5.6, 1.9, '#1c0a12'); for (const s of [-1, 1]) { c.strokeStyle = s < 0 ? dLt(a, 0.3) : dDk(a, 0.4); c.lineWidth = 2.4; c.beginPath(); c.arc(s * 9, -20, 4, s < 0 ? 1.4 : -1.7, s < 0 ? 5 : 1.8); c.stroke(); } if (!hid) for (const s of [-3, 3]) { circ(c, s, -28 , 3, 'rgba(255,226,122,.35)'); circ(c, s, -28, 1.9, hi); } else if (Math.sin(t * 1.3 + e.anim) > 0.9) for (const s of [-2.4, 2.4]) circ(c, s, -26.4, 1.2, hi); c.restore();
  },
  leech(c, e, t, a, b, hi) {
    const hid = e.state === 'idle' || e.state === 'down'; if (hid) { ell(c, 1, 0, 15, 5.6, 'rgba(6,34,40,.5)'); ell(c, 0, -1, 14, 5, '#6fc0c6'); ell(c, -5, -2.8, 5, 1, 'rgba(255,255,255,.8)'); dBall(c, 1, -2.4, 9, 3.6, a); circ(c, -2, -4, 1.4, hi); circ(c, 4, -4, 1.4, hi); return; }
    const w = Math.sin(t * 5) * 2.4; ell(c, 0, 0, 13, 4.6, '#6fc0c6'); ell(c, 0, 0, 10, 3.2, '#2f7f92'); for (let k = 0; k < 6; k++) { const u = k / 5; dBall(c, w * u * 1.2 + Math.sin(u * 3) * 3, -3 - k * 4.2, 9.4 - k * 0.6, 5.4, k % 2 ? a : dMix(a.length === 7 && a !== '#ffffff' ? a : '#ffffff', a === '#ffffff' ? '#ffffff' : '#2f6a66', 0.3)); } const x = w * 1.2 + 1.6, y = -27; dBall(c, x, y, 9.4, 8, b); ell(c, x + 1, y + 0.4, 6.6, 5.6, '#3c0a1c'); ell(c, x + 1, y + 0.4, 4.2, 3.4, hi); ell(c, x + 1, y + 1, 2.4, 1.8, '#5a1026'); for (let k = 0; k < 9; k++) { const u = k * TAU / 9; poly(c, [x + 1 + Math.cos(u - 0.2) * 6.4, y + 0.4 + Math.sin(u - 0.2) * 5.4, x + 1 + Math.cos(u) * 3, y + 0.4 + Math.sin(u) * 2.6, x + 1 + Math.cos(u + 0.2) * 6.4, y + 0.4 + Math.sin(u + 0.2) * 5.4], '#ffffff'); }
  },
  frostimp(c, e, t, a, b, hi, up, mv) {
    const q = mv ? Math.sin(t * 13) * 2 : 0; dBall(c, -4, -1 - Math.max(0, q), 3.6, 2.6, b); dBall(c, 4, -1 + Math.min(0, q), 3.6, 2.6, b); dLimb(c, -5, -4, -13, -3, -14, -9 + Math.sin(t * 6) * 2, b, 2.2); dTube(c, -5.6, -11, 11.2, 11, 5, b); ell(c, 0.6, -5, 3.4, 4, 'rgba(236,250,255,.7)');
    for (const s of [-1, 1]) { poly(c, [s * 5, -19, s * 17, -25, s * 9, -13], s < 0 ? dLt(a, 0.2) : dDk(a, 0.2)); poly(c, [s * 6.6, -18.4, s * 13.6, -22.6, s * 9, -15], '#e88fb0'); } dBall(c, 0, -17, 9.4, 8.4, a); for (const [x, h] of [[-4, 7], [0, 10], [4, 7]]) { poly(c, [x - 2.6, -23.6, x, -24 - h, x + 2.6, -23.6], '#ffffff'); poly(c, [x, -23.6, x, -24 - h, x + 2.6, -23.6], '#79b4dc'); }
    dEye(c, -2.6, -17.4, 2.7, '#fff6b8'); dEye(c, 4.2, -17.4, 2.7, '#fff6b8'); line(c, -5.4, -21, -1, -19.8, '#2f5f86', 1.7); line(c, 7, -21, 2.4, -19.8, '#2f5f86', 1.7); c.fillStyle = '#1b2c4a'; c.beginPath(); c.arc(0.8, -13.4, 3.6, 0.1, Math.PI - 0.1); c.fill(); poly(c, [-1.4, -13.2, 0, -13.2, -0.7, -11.4], '#fff');
    dLimb(c, 6, -8, 11, -8, 11.6, up ? -17 : -8, b, 2.8); if (up) { poly(c, [8, -20, 12, -32, 16, -20, 12, -15], '#ffffff'); poly(c, [12, -32, 16, -20, 12, -15], '#6fa8dc'); }
  },
  roller(c, e, t, a, b, hi, up, mv) {
    c.save(); c.translate(0, -14); const w = mv ? t * 8 : 0; for (let k = 0; k < 8; k++) { const u = w + k * TAU / 8, C2 = Math.cos, S3 = Math.sin; poly(c, [C2(u - 0.24) * 12.6, S3(u - 0.24) * 12.6, C2(u) * 19.6, S3(u) * 19.6, C2(u + 0.24) * 12.6, S3(u + 0.24) * 12.6], C2(u) + S3(u) < 0 ? '#f2fbff' : '#7fa9cc'); } dBall(c, 0, 0, 14, 14, a); c.beginPath(); c.arc(0, 0, 13.6, 0, TAU); c.clip(); for (let k = 0; k < 5; k++) { const u = w + k * 1.26; c.strokeStyle = 'rgba(70,120,170,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(Math.cos(u) * 3, Math.sin(u) * 3); c.lineTo(Math.cos(u + 0.4) * 8, Math.sin(u + 0.4) * 8); c.lineTo(Math.cos(u) * 14, Math.sin(u) * 14); c.stroke(); } c.restore();
    ell(c, 1, -13, 8.6, 5.4, 'rgba(24,44,84,.8)'); circ(c, -2.6, -13, 2.6, up ? '#ff6a4a' : '#ffd65a'); circ(c, 4.8, -13, 2.6, up ? '#ff6a4a' : '#ffd65a'); circ(c, -2, -13, 1.1, '#1a1024'); circ(c, 5.2, -13, 1.1, '#1a1024'); poly(c, [-7.6, -19.4, 0.6, -15.6, -6, -15], '#f2fbff'); poly(c, [9.4, -19.4, 1.6, -15.6, 8.4, -15], '#b5d4ea'); ell(c, -6, -23.6, 4.4, 2, 'rgba(255,255,255,.9)', -0.5);
  },
};
function dCloak(c, t, a, b) { // a hooded shape with a torn hem
  const pts = [[-9, 9], [-5, 15], [-1.6, 9.4], [2.4, 16], [5.6, 9], [9, 13]]; c.fillStyle = a === '#ffffff' ? a : dGrad(c, -12, -14, 12, 8, [[0, dLt(a, 0.55)], [0.45, a], [1, dDk(b, 0.4)]]); c.beginPath(); c.moveTo(-11.6, 4); c.bezierCurveTo(-13, -12, -8, -20, 1, -20); c.bezierCurveTo(10, -20, 13, -10, 11.6, 4); pts.slice().reverse().forEach(([x, y], k) => c.lineTo(x, y + Math.sin(t * 5 + k) * 1.8)); c.closePath(); c.fill(); for (const x of [-6, 0, 6]) line(c, x, 0, x + Math.sin(t * 3 + x) * 1.5, 9, 'rgba(50,80,130,.35)', 1.3);
}
{
  const flat = { ghost: 1, cloud: 1 };
  ['beetle', 'cap', 'knight', 'urn', 'blob', 'imp', 'roller', 'ghost', 'cloud'].forEach((s) => {
    const old = SAGA_DRAW['d_' + s];
    SAGA_DRAW['d_' + s] = (c, e, x, y, t, sc, face, W1) => {
      const f = DF[e.type]; if (!f) return old(c, e, x, y, t, sc, face, W1);
      const T = CREATURES[e.type].tint, up = e.state === 'windup' || e.state === 'rise' || e.state === 'charge', fl = e.flash > 0;
      if (flat[s]) { ell(c, x + 6, y + 3, 11, 4, 'rgba(20,14,48,.26)'); c.translate(x, y - 21 + Math.sin(t * 3) * 3); if (e.type === 'wraith' || e.type === 'zephyr') c.globalAlpha *= 0.93; }
      else { const hid = (e.type === 'leech') && (e.state === 'idle' || e.state === 'down'); if (!hid) { c.fillStyle = 'rgba(20,14,48,.32)'; c.beginPath(); c.ellipse(x + 7, y + 2, 15 * sc, 5 * sc, 0.12, 0, TAU); c.fill(); } c.translate(x, y + (e.moving && s !== 'roller' ? Math.abs(Math.sin(t * 9)) * -2 : 0)); }
      c.scale(sc * face, sc); f(c, e, t, W1(T[0]), W1(T[1]), fl ? '#ffffff' : T[2], up, e.moving);
    };
  });
}
