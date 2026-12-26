'use strict';
/* art_trees.js: every tree and plant in the game. Sprites are painted once from leaf clusters, boughs, limbs and
   blades, all lit from the upper left; small ground plants are painted into the cached ground chunks.
   Loaded just before levels.js. Only TreeArt is added to the shared scope. */

const TreeArt = { turf: 1 }; // turf: how thickly the ground grass grows (0 turns it off)
{
  // ---------- Colour ----------
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  // ramps run from deep cool shade to sunlit highlight
  const LEAF = {
    oak: ['#173a40', '#22553f', '#33803d', '#55a83c', '#85c944', '#c3ea74'],
    warm: ['#1f4038', '#2f6238', '#4a8c36', '#72b23a', '#a6d64c', '#dcf484'],
    cool: ['#15363f', '#1e5048', '#2c7448', '#459a50', '#74c264', '#b4e694'],
    lime: ['#24483a', '#3c7038', '#5d9a38', '#8cc142', '#bcdc58', '#eaf896'],
    birch: ['#2a4a42', '#437446', '#6a9f48', '#98c556', '#c6e274', '#f0faac'],
    pink: ['#5a3560', '#93507f', '#cc7ba4', '#eda3c0', '#fbc9d8', '#fff0f3'],
    spruce: ['#0f2b36', '#153f42', '#1f5f52', '#2f7d64', '#54a077', '#97cd92'],
    fir: ['#0e2a33', '#123a3c', '#1a5349', '#286f58', '#4a9268', '#8cc487'],
    blue: ['#12293e', '#1a414c', '#25605f', '#377d76', '#5fa292', '#a3d2b2'],
    larch: ['#4a2540', '#7d3a36', '#b45a30', '#dc8638', '#f3b24e', '#ffe08a'],
    gold: ['#4d3140', '#7f5230', '#b38432', '#dcb040', '#f4d463', '#fff2a6'],
    frost: ['#1d3a52', '#2b566a', '#3c6f79', '#5a929a', '#8dbcc0', '#cfe6ea'],
    marsh: ['#153638', '#1f4a42', '#33695a', '#52907a', '#7fb795', '#b8dcb0'],
    marshy: ['#1a3a34', '#28543e', '#417850', '#64a062', '#94c67c', '#cbe6a0'],
    black: ['#12282e', '#1a3a38', '#2a5548', '#40755a', '#68997a', '#a2c49c'],
    palm: ['#17423f', '#23654a', '#338a4c', '#5aae4e', '#94d060', '#d6f08e'],
    dry: ['#3c3a3e', '#555a3c', '#77804a', '#9da35a', '#c3c274', '#e8e2a0'],
    straw: ['#6a6a40', '#8a8648', '#aca458', '#cbbf6c', '#e4d88c', '#f8f0b8'],
    sea: ['#1a3b44', '#26564c', '#3b7a56', '#5e9c64', '#90bf7c', '#cbe2a4'],
    cactus: ['#143f42', '#1f5f4a', '#2f7f50', '#4ba45e', '#82cc78', '#c6f0a0'],
    grass: ['#2f6a3c', '#4a8c3a', '#6cab40', '#93c74c', '#bfe064', '#e8f79c'],
    hedge: ['#0d2a33', '#14403f', '#1d5a4c', '#2d7a5c', '#4e9d68', '#8ccb86'],
  };
  const BARK = { // lit edge, mid, dark, deep
    oak: ['#c29470', '#8a5c46', '#5c3c40', '#38263f'], pine: ['#b98262', '#7d4c3e', '#52333c', '#32233a'],
    scots: ['#efab74', '#bd6f45', '#7e4840', '#4a2e40'], birch: ['#ffffff', '#e4e2e6', '#aaa6be', '#706b90'],
    mangrove: ['#b79880', '#7d6052', '#523e45', '#302a3c'], cypress: ['#c0a48c', '#8a7060', '#5c4a50', '#383044'],
    palm: ['#e6c594', '#b48c62', '#7c5a4c', '#4c3844'], dead: ['#d6cfc8', '#a09792', '#6d6474', '#443d58'],
    juniper: ['#dcb48c', '#a47858', '#6c4c48', '#402f42'], cherry: ['#b58078', '#7a4a50', '#503244', '#33213c'],
    frost: ['#c9c4d0', '#7d6a72', '#54465a', '#352f4a'], thorn: ['#c79cb4', '#7d5878', '#533c5c', '#332641'],
  };
  const SH = 'rgba(24,26,78,'; // the shared cool shadow
  const pick = (r, k) => r[k < 0 ? 0 : k > r.length - 1 ? r.length - 1 : Math.floor(k)];

  // ---------- Building blocks ----------
  /** A tapered, curved limb. pts = [x, y, width] from thick to thin; the side facing the light is lit. */
  function limb(c, pts, B_, R, o = {}) {
    const S_ = [], n = 10;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, q = (j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3); S_.push([q(0), q(1), lerp(p1[2], p2[2], t)]); }
    }
    const N = S_.map((p, i) => { const a = S_[Math.max(0, i - 1)], b = S_[Math.min(S_.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
    let sum = 0; for (const q of N) sum += q[0] * -0.7 + q[1] * -0.7;
    const sg = sum >= 0 ? 1 : -1, at = (i, u) => [S_[i][0] + N[i][0] * sg * u * S_[i][2] / 2, S_[i][1] + N[i][1] * sg * u * S_[i][2] / 2];
    const strip = (u0, u1, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < S_.length; i++) { const p = at(i, u1); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } for (let i = S_.length - 1; i >= 0; i--) { const p = at(i, u0); c.lineTo(p[0], p[1]); } c.closePath(); c.fill(); };
    strip(-1, 1, B_[1]); strip(-1, -0.1, B_[2]); strip(-1, -0.58, B_[3]); strip(0.52, 1, B_[0]);
    const W0 = pts[0][2];
    if (W0 > 4 && o.bark !== 0) for (let k = 0, m = (S_.length * W0) / (o.sparse || 9); k < m; k++) { // bark: short broken furrows following the wood
      const i = Math.floor(R() * (S_.length - 4)), u = R() * 1.7 - 0.85, a = at(i, u), b = at(i + 2 + Math.floor(R() * 2), u + (R() - 0.5) * 0.3);
      line(c, a[0], a[1], b[0], b[1], u > 0.35 ? B_[1] : u > -0.2 ? (R() < 0.35 ? B_[0] : B_[2]) : B_[3], 0.7 + R() * 0.5);
    }
    return { S_, at };
  }
  /** Leafy mass. lobes = [x, y, rx, ry]; each lobe is a ball of small leaf dabs, dark below, bright where the light lands. */
  function canopy(c, lobes, ramp, R, o = {}) {
    const leaf = o.leaf || 2.3, dens = o.dens || 1, L = lobes.slice().sort((a, b) => a[1] - b[1]);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y, rx, ry] of L) { x0 = Math.min(x0, x - rx); x1 = Math.max(x1, x + rx); y0 = Math.min(y0, y - ry); y1 = Math.max(y1, y + ry); }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2;
    const dab = (x, y, a, s, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, s, s * (o.thin || 0.62), a, 0, TAU); c.fill(); };
    const rim = (x, y, rx, ry, col, s) => { const n = Math.ceil((rx + ry) * 1.15); c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); for (let k = 0; k < n; k++) { const a = (k + R() * 0.7) / n * TAU; dab(x + Math.cos(a) * rx, y + Math.sin(a) * ry, a + (R() - 0.5) * 1.4, s * (0.75 + R() * 0.5), col); } };
    if (!o.airy) for (const [x, y, rx, ry] of L) rim(x + 1, y + 1.8, rx * 0.98, ry * 0.98, ramp[0], leaf);
    for (const [x, y, rx, ry] of L) {
      const G_ = -((x - mx) / hw) * 0.13 - ((y - my) / hh) * 0.13;
      rim(x, y, rx * 0.9, ry * 0.88, ramp[G_ > 0.06 ? 1 : G_ > -0.12 ? 1 : 0], leaf);
      const D = [];
      for (let k = 0, n = rx * ry * 0.62 * dens; k < n; k++) {
        const a = R() * TAU, r = Math.sqrt(R()) * 1.02, nx = Math.cos(a) * r, ny = Math.sin(a) * r;
        const v = 0.43 - nx * 0.33 - ny * 0.56 + G_ + (R() - 0.5) * 0.2 - (r > 0.8 && ny > 0.1 ? 0.14 : 0);
        D.push([v, x + nx * rx, y + ny * ry, Math.atan2(ny * ry, nx * rx) + Math.PI / 2 + (R() - 0.5) * 1.5]);
      }
      D.sort((p, q) => p[0] - q[0]);
      for (const [v, px, py, a] of D) dab(px, py, a, leaf * (0.72 + R() * 0.5), pick(ramp, v * 5.3 + 0.35));
      for (let k = 0; k < rx * ry * 0.014; k++) dab(x - rx * (0.2 + R() * 0.45), y - ry * (0.3 + R() * 0.45), R() * 3, leaf * 0.42, ramp[5]);
    }
  }
  /** Ring of lobes round a middle, for a natural crown. */
  function crown(R, x, y, w, h, n, r) {
    const L = [[x, y - h * 0.1, w * 0.6, h * 0.6]];
    for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k + (R() - 0.5) * 0.5) / n * TAU, q = r * (0.82 + R() * 0.36); L.push([x + Math.cos(a) * (w - q), y + Math.sin(a) * (h - q * 0.85), q, q * 0.86]); }
    L.push([x - w * 0.3, y + h * 0.16, r * 0.92, r * 0.74], [x + w * 0.3, y + h * 0.04, r * 0.86, r * 0.7], [x - w * 0.02, y - h * 0.24, r * 0.9, r * 0.72]);
    return L;
  }
  /** Flare of roots gripping the ground. */
  function roots(c, w, B_, R, n = 4, len = 7) {
    for (let k = 0; k < n; k++) { const u = n === 1 ? 0 : k / (n - 1) * 2 - 1, l = len * (0.75 + R() * 0.5); limb(c, [[u * w * 0.3, -6, w * 0.4], [u * w * 0.58, -1.5, w * 0.3], [u * (w * 0.5 + l), 1.6 + (1 - Math.abs(u)) * 1.6, 0.8]], B_, R, { bark: 0 }); }
  }
  const contact = (c, rx, ry = rx * 0.36) => { ell(c, 3, 0.5, rx, ry, SH + '.22)', 0.12); ell(c, 1.5, 0, rx * 0.72, ry * 0.72, SH + '.3)', 0.1); };
  function moss(c, x, y, w, R, col = ['#2f6a3c', '#5f9e40', '#a4cf5a']) { for (let k = 0; k < w * 1.6; k++) { const u = R() * 2 - 1; circ(c, x + u * w, y + (R() - 0.3) * w * 0.45, 0.8 + R() * 0.6, col[u < -0.1 && R() < 0.5 ? 2 : R() < 0.6 ? 1 : 0]); } }
  function strands(c, x, y, len, R, cols = ['#4d6a5e', '#7d9a7c', '#a9c09a']) { for (let k = 0; k < 4; k++) { const l = len * (0.5 + R() * 0.5), dx = (k - 1.5) * 1.3, w = (R() - 0.5) * 2; poly(c, [x + dx - 0.9, y, x + dx + 0.9, y, x + dx + w + 0.5, y + l * 0.6, x + dx + w * 0.4, y + l], cols[k === 0 ? 2 : k === 3 ? 0 : 1]); } }
  function toadstool(c, x, y, s, cap = '#d8493c', lt = '#ff8d6c', dots = true) {
    ell(c, x + 1.2 * s, y + 0.3, 2.6 * s, 0.9 * s, SH + '.3)'); poly(c, [x - 0.9 * s, y, x - 0.6 * s, y - 3 * s, x + 0.7 * s, y - 3 * s, x + 1.1 * s, y], '#f0e4cf'); poly(c, [x + 0.2 * s, y, x + 0.2 * s, y - 3 * s, x + 0.7 * s, y - 3 * s, x + 1.1 * s, y], '#b9a5a4');
    c.fillStyle = mix(cap, '#2a1c4a', 0.35); c.beginPath(); c.ellipse(x, y - 2.8 * s, 3 * s, 2.7 * s, 0, Math.PI, 0); c.quadraticCurveTo(x, y - 1.9 * s, x - 3 * s, y - 2.8 * s); c.fill();
    c.fillStyle = cap; c.beginPath(); c.ellipse(x - 0.4 * s, y - 3 * s, 2.5 * s, 2.3 * s, 0, Math.PI, 0); c.fill(); ell(c, x - 1.1 * s, y - 4.2 * s, 1 * s, 0.6 * s, lt, -0.5);
    if (dots) { circ(c, x + 0.6 * s, y - 4.4 * s, 0.42 * s, '#fff'); circ(c, x - 1.7 * s, y - 3.4 * s, 0.35 * s, '#fff'); circ(c, x + 1.6 * s, y - 3.4 * s, 0.35 * s, '#f1dede'); }
  }
  /** One curved, tapering blade of grass. */
  function blade(c, x, y, h, lean, w, col, tip) {
    const tx = x + lean, ty = y - h, mx = x + lean * 0.25, my = y - h * 0.6;
    c.fillStyle = col; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(mx - w * 0.5, my, tx, ty); c.quadraticCurveTo(mx + w * 0.55, my, x + w / 2, y); c.fill();
    if (tip) { c.strokeStyle = tip; c.lineWidth = w * 0.28; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - w * 0.15, y - h * 0.3); c.quadraticCurveTo(mx - w * 0.2, my, tx, ty + 0.5); c.stroke(); }
  }
  function flower(c, x, y, r, col, mid, n = 5, sq = 0.75) {
    const dk = mix(col, '#5a3a86', 0.28), a0 = x * 1.7 + y;
    for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU; ell(c, x + Math.cos(a) * r * 0.62 + 0.25, y + Math.sin(a) * r * 0.62 * sq + 0.35, r * 0.5, r * 0.36, dk, a); }
    for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU; ell(c, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6 * sq, r * 0.46, r * 0.32, col, a); }
    circ(c, x, y, r * 0.34, mid); circ(c, x - r * 0.1, y - r * 0.12, r * 0.14, '#fff6c8');
  }
  const berries = (c, pts, r, col) => { for (const [x, y] of pts) { circ(c, x + 0.4, y + 0.5, r, mix(col, '#2a1040', 0.5)); circ(c, x, y, r * 0.88, col); circ(c, x - r * 0.3, y - r * 0.35, r * 0.32, '#fff'); } };

  // ---------- Trees ----------
  const mk = (w, h, ax, ay, seed, fn, litter) => { const s = makeSprite(w, h, ax, ay, (c) => { c.lineJoin = 'round'; fn(c, mulberry(seed * 7919 + 13));
    if (h > 84 && w < 120) { // sunlight from the upper left warms one side; the far side falls into deep cool shade
      const g = c.createLinearGradient(-w * 0.3, -h * 0.86, w * 0.3, 0); g.addColorStop(0, 'rgba(255,240,120,.26)'); g.addColorStop(0.3, 'rgba(255,240,120,0)'); g.addColorStop(0.36, 'rgba(8,22,66,0)'); g.addColorStop(0.62, 'rgba(8,22,66,.38)'); g.addColorStop(0.8, 'rgba(8,22,66,.2)'); g.addColorStop(1, 'rgba(8,22,66,0)');
      c.globalAlpha = litter === null ? 0.3 : 1; c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(-ax, -ay, w, h); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    } }); s.litter = litter; return s; };
  function broadleaf(o) { // oaks, limes, fruit and blossom trees
    return mk(86, 98, 43, 90, o.seed, (c, R) => {
      const B_ = BARK[o.bark || 'oak'], w = o.w || 11, lean = o.lean || 0, T = o.top || 34;
      contact(c, 13); roots(c, w, B_, R, 4, 6);
      limb(c, [[0, 1, w * 1.12], [lean * 0.2, -9, w * 0.82], [lean * 0.7, -20, w * 0.72], [lean, -T - 6, w * 0.55]], B_, R, { sparse: 6 });
      limb(c, [[lean * 0.6, -19, w * 0.46], [lean - 9, -28, w * 0.34], [lean - 15, -38, 1.6]], B_, R); limb(c, [[lean * 0.7, -21, w * 0.42], [lean + 9, -29, w * 0.32], [lean + 15, -39, 1.5]], B_, R);
      c.save(); c.beginPath(); c.rect(-w, -30, w * 2, 15); c.clip(); const g = c.createLinearGradient(0, -31, 0, -15); g.addColorStop(0, SH + '.62)'); g.addColorStop(1, SH + '0)'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(-w * 2, -32, w * 4, 18); c.restore(); // the crown shades the top of its trunk
      const L = o.lobes ? o.lobes(R) : crown(R, lean, -o.cy, o.cw, o.ch, o.n, o.r);
      canopy(c, L, LEAF[o.leaf], R, o.can);
      if (o.moss) { moss(c, -w * 0.3, -3, 4, R); moss(c, -w * 0.32, -13, 2.4, R); }
      if (o.more) o.more(c, R, L);
    }, o.litter);
  }
  const onCrown = (R, L, n, lo = -0.5, hi = 0.75) => { const P_ = []; for (let g = 0; P_.length < n && g < 300; g++) { const [x, y, rx, ry] = L[Math.floor(R() * L.length)], a = R() * TAU, r = Math.sqrt(R()) * 0.8, q = [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]; if ((q[1] - y) / ry > lo && (q[1] - y) / ry < hi && P_.every((p) => dist(p[0], p[1], q[0], q[1]) > 7)) P_.push(q); } return P_; };
  function birch(seed, leaf = 'birch') {
    return mk(70, 98, 35, 90, seed, (c, R) => {
      const B_ = BARK.birch; contact(c, 9); roots(c, 6, B_, R, 3, 4);
      const tr = (x, w, top, ln) => { limb(c, [[x, 1, w], [x + ln * 0.3, -18, w * 0.8], [x + ln, -top, w * 0.4]], B_, R, { bark: 0 }); for (let k = 0; k < 9; k++) { const y = -3 - R() * (top - 14), q = x + ln * (-y / top) * 0.9, l = w * (0.2 + R() * 0.3), sd = R() < 0.5 ? -1 : 1; line(c, q + sd * w * 0.32, y, q + sd * (w * 0.32 - l), y + 0.3, k % 3 ? '#4a4460' : '#2f2a48', 0.8 + R() * 0.7); } };
      tr(1.5, 4.6, 62, 5); tr(-2, 6, 70, -3);
      canopy(c, [[-3, -70, 11, 11], [-13, -57, 10, 9], [9, -60, 11, 10], [-3, -52, 13, 10], [-16, -42, 9, 8], [15, -45, 10, 8.5], [2, -39, 11, 8], [-1, -79, 7, 6]], LEAF[leaf], R, { leaf: 1.9, dens: 1.15 });
      for (const [x, y, l] of [[-19, -38, 9], [-13, -37, 7], [17, -40, 9], [11, -39, 6], [-6, -36, 6], [5, -34, 7]]) for (let k = 0; k < l; k++) ell(c, x + Math.sin(k * 1.4) * 1.1, y + k * 1.15, 1.5, 0.9, LEAF[leaf][x < 0 ? (k % 3 ? 3 : 4) : (k % 3 ? 2 : 3)], k); // trailing twigs
    }, leaf === 'gold' ? 'gold' : 'leaf');
  }
  function conifer(o) { // tiers of drooping boughs, front ones over back ones
    return mk(64, 98, 32, 90, o.seed, (c, R) => {
      const F = LEAF[o.leaf], n = o.tiers || 6, w = o.w || 21, H_ = o.h || 78, y0 = o.y0 || 9, B_ = BARK[o.snow ? 'frost' : 'pine'], lean = o.lean || 0;
      contact(c, 12, 4.6); roots(c, 7, B_, R, 3, 4); limb(c, [[0, 1, 8], [0, -10, 6], [lean * 0.5, -40, 4]], B_, R, { sparse: 7 });
      const g = c.createLinearGradient(0, -y0 - 9, 0, -1); g.addColorStop(0, SH + '.7)'); g.addColorStop(1, SH + '0)'); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(-9, -y0 - 9, 18, y0 + 8); c.restore();
      const step = (H_ - y0 - 8) / n;
      for (let i = 0; i < n; i++) {
        const k = i / n, wi = w * Math.pow(1 - k, 0.82) * (0.93 + R() * 0.14) + 2.5, yb = -y0 - i * step, th = step * 1.75 + 4, cx = lean * Math.pow((i + 1) / n, 1.5), m = 5 + Math.round(wi / 3.6);
        if (i) { c.save(); c.globalCompositeOperation = 'source-atop'; const q = c.createLinearGradient(0, yb + 2, 0, yb + step * 1.25); if (o.snow) { q.addColorStop(0, 'rgba(38,66,128,.5)'); q.addColorStop(0.4, 'rgba(48,80,146,.2)'); } else { q.addColorStop(0, 'rgba(8,12,52,.78)'); q.addColorStop(0.4, 'rgba(8,12,52,.5)'); } q.addColorStop(1, o.snow ? 'rgba(48,80,146,0)' : 'rgba(10,16,58,0)'); c.fillStyle = q; c.beginPath(); c.ellipse(cx + 1.5, yb + 1, wi * 1.12, step * 1.25, 0, 0, TAU); c.fill(); c.restore(); } // each tier shades the one below
        ell(c, cx + 1, yb - 1.5, wi * 0.86, 3.6 + wi * 0.09, F[0]);
        const A = []; for (let j = 0; j < m; j++) A.push((j + 0.5 + (R() - 0.5) * 0.5) / m * 2 - 1);
        A.sort((p, q) => Math.abs(q) - Math.abs(p));
        for (const a of A) {
          const tx = cx + a * wi, ty = yb + (1 - a * a) * (3 + wi * 0.15) - 1 + (R() - 0.5) * 3.4, rx = cx + a * wi * 0.1, ry = yb - th, bw = 3 + wi * 0.19, sx = (rx + tx) / 2 + a * wi * 0.08, sy = (ry + ty) / 2 - Math.abs(a) * 1.5;
          const v = 2.6 - a * 1.2 + (R() - 0.5) * 1.1;
          const body = (dx, dy, s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(rx + dx, ry + dy); c.quadraticCurveTo(sx - bw * s + dx, sy + dy, tx + dx, ty + dy); c.quadraticCurveTo(sx + bw * s + dx, sy + 1 + dy, rx + dx, ry + dy); c.fill(); };
          body(1, 1.8, 1.12, F[0]); body(0, 0, 1, pick(F, v));
          const Q = (t) => { const u = 1 - t; return [u * u * rx + 2 * u * t * sx + t * t * tx, u * u * ry + 2 * u * t * sy + t * t * ty]; };
          for (let q = 0; q < 7; q++) { // needles hang from the bough and catch the light on its back
            const t = 0.3 + q * 0.105, [x, y] = Q(t), l = (1 - Math.abs(t - 0.62)) * bw * 0.75;
            for (const sd of [-1, 1]) line(c, x, y, x + sd * l * 0.75 + a * 1.2, y + l * 0.9, pick(F, v - (sd > 0 ? 0.75 : 0.1) + (t - 0.62) * 2.6 + (R() - 0.5) * 0.7), 1.15);
          }
          if (o.snow) {
            if (i >= n - 2) { const p = Q(0.86), l = a < 0.2; if (Math.abs(a) > 0.2) { ell(c, p[0], p[1] - 0.6, 2.7, 1.7, l ? '#a9c0de' : '#7f9bc4', a * 0.7); ell(c, p[0] - 0.3, p[1] - 1.3, 2.4, 1.4, l ? '#fbfdff' : '#cbdaf0', a * 0.7); } continue; }
            if (R() < 0.1) continue; const s0 = Q(0.2), s1 = Q(0.8 + R() * 0.12), sb = Q(0.66), sw = Math.min(wi * 0.3, bw * (1.15 + R() * 0.55) * o.snow), lit = a < 0.15;
            const cap = (d, col, s) => { c.fillStyle = col; c.beginPath(); c.moveTo(s0[0], s0[1]); c.quadraticCurveTo(sb[0] - sw * s, sb[1] + d, s1[0], s1[1] - 1 + d); c.quadraticCurveTo(sb[0] + sw * s, sb[1] + 0.6 + d, s0[0], s0[1]); c.fill(); };
            cap(0.6, lit ? '#a9c0de' : '#7f9bc4', 1.05); cap(-0.7, lit ? '#fbfdff' : '#cbdaf0', 0.82); ell(c, s1[0] - a, s1[1] - 1.7, 2.3, 1.5, lit ? '#fff' : '#cbdaf0', a * 0.6);
          } else if (a < 0.4 && Math.abs(a) > 0.16) { const p = Q(0.42), q = Q(0.86); line(c, p[0], p[1] - 0.4, q[0], q[1] - 0.7, pick(F, v + 1.5), 1); }
        }
      }
      const top = -H_ - 3; for (const [dx, y, l, i] of [[1, 10, 3.6, 1], [-1, 10, 3.6, 3], [1, 6.5, 2.4, 2], [-1, 6.5, 2.4, 4]]) line(c, lean, top + y - 3, lean + dx * l, top + y + 1.5, F[i], 1.7); poly(c, [lean - 1.3, top + 10, lean + 1.5, top + 10, lean + 0.2, top], F[2]); line(c, lean - 0.3, top + 9, lean, top + 2.5, F[4], 0.8);
      if (o.snow) { poly(c, [lean - 1.7, top + 7, lean + 1.3, top + 6, lean + 0.2, top - 0.6], '#fbfdff'); ell(c, lean - 2.4, top + 9.6, 1.8, 1.2, '#fbfdff'); for (let k = 0; k < 5; k++) ell(c, -8 + k * 4.6, 1.5 + (k % 2), 4, 1.6, k < 3 ? '#fbfdff' : '#d4e0f2'); }
      if (o.cones) for (let k = 0; k < 6; k++) { const x = lean * 0.4 + (R() * 2 - 1) * w * 0.55, y = -y0 - 6 - R() * H_ * 0.45; ell(c, x + 0.5, y + 0.5, 1.5, 2.6, '#432838'); ell(c, x, y, 1.3, 2.4, '#a5683e'); ell(c, x - 0.4, y - 0.8, 0.6, 1, '#e0a566'); }
      if (o.moss) moss(c, -2, -2, 4, R);
    }, o.snow ? null : o.leaf === 'larch' ? 'larch' : 'needle');
  }
  function scots(seed) { // tall bare orange trunk, needle clouds on top
    return mk(72, 98, 36, 90, seed, (c, R) => {
      const B_ = BARK.scots, d = R() < 0.5 ? -1 : 1; contact(c, 10); roots(c, 7, BARK.pine, R, 3, 5);
      limb(c, [[0, 1, 8], [1.5 * d, -22, 6], [-1.5 * d, -44, 5], [2 * d, -72, 3]], B_, R, { sparse: 5 });
      limb(c, [[0, -36, 3.4], [-9, -42, 2.6], [-17, -48, 1.4]], B_, R); limb(c, [[0, -44, 3.2], [9, -48, 2.4], [18, -56, 1.3]], B_, R); line(c, 1.5 * d, -24, 8, -27, B_[2], 1.8); line(c, 0, -31, -8, -32, B_[1], 1.4);
      canopy(c, [[-16, -50, 13, 6.5], [17, -57, 13, 6.5], [-8, -65, 13, 7.5], [7, -74, 13, 7.5], [3, -58, 11, 6], [-2, -80, 9, 5.5]], LEAF.spruce, R, { leaf: 2, thin: 0.42, dens: 1.25 });
    }, 'needle');
  }
  function snag(seed, snow) { // a dead tree
    return mk(64, 90, 32, 82, seed, (c, R) => {
      const B_ = BARK.dead; contact(c, 9); roots(c, 9, B_, R, 4, 6);
      limb(c, [[0, 1, 10], [-1, -16, 7], [2, -36, 5.4], [-1, -58, 2.6], [1, -66, 1]], B_, R, { sparse: 5 });
      for (const p of [[[0, -26, 4], [-9, -36, 2.6], [-13, -48, 1.2]], [[1, -34, 3.6], [10, -42, 2.4], [18, -44, 1]], [[1, -44, 2.8], [-7, -53, 1.8], [-8, -62, 0.8]], [[0, -50, 2.4], [7, -57, 1.6], [9, -67, 0.7]], [[-10, -39, 1.8], [-17, -42, 1.2], [-21, -48, 0.6]], [[12, -43, 1.6], [15, -51, 1], [15, -56, 0.6]]]) { limb(c, p, B_, R, { bark: 0 }); if (snow) { const [a, b, e] = p; c.strokeStyle = '#fbfdff'; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1] - a[2] * 0.4); c.quadraticCurveTo(b[0] - 0.6, b[1] - b[2] * 0.6, e[0], e[1] - 0.5); c.stroke(); } }
      ell(c, -0.5, -20, 2, 3.4, '#241a33'); ell(c, -1, -20.6, 1.2, 2.4, '#0f0b1c');
      if (snow) { for (let k = 0; k < 5; k++) ell(c, -8 + k * 4.4, 1.4, 4, 1.7, k < 3 ? '#fbfdff' : '#d4e0f2'); } else { moss(c, -2, -4, 5, R); moss(c, -2, -31, 2.4, R); for (const [x, y, s] of [[4.4, -10, 1], [4, -14, 0.75]]) { ell(c, x, y + 0.7, 3.2 * s, 1.5 * s, '#6d3c3a'); ell(c, x, y, 3.2 * s, 1.3 * s, '#e39a5a'); ell(c, x - 0.6, y - 0.4, 1.6 * s, 0.6 * s, '#ffd79a'); } }
    }, snow ? null : 'leaf');
  }
  function mangrove(o) { // stilt roots under a low, wide, layered crown
    return mk(86, 86, 43, 76, o.seed, (c, R) => {
      const B_ = BARK.mangrove; ell(c, 3, 0, 18, 5, SH + '.3)');
      const st = [[-17, -1], [15, -1], [-10, 2], [11, 2.5], [-3, 3.5], [4, 4]]; st.forEach(([x, y], k) => { const h = -21 - R() * 6; limb(c, [[(k % 2 ? 1 : -1) * 1.5, h, 4], [x * 0.72, h * 0.62, 3.2], [x * 1.02, h * 0.22, 2.6], [x * 1.05, y, 1.7]], k % 2 ? [B_[1], B_[2], B_[3], B_[3]] : B_, R, { bark: 0 }); });
      limb(c, [[0, -17, 7], [o.lean * 0.4, -28, 6], [o.lean, -44, 4]], B_, R, { sparse: 5 }); limb(c, [[0, -24, 4], [-9, -31, 3], [-17, -37, 1.4]], B_, R); limb(c, [[1, -25, 3.8], [10, -32, 2.8], [18, -38, 1.4]], B_, R);
      const L = [[-21, -41, 12, 7.5], [21, -42, 12, 7.5], [-8, -38, 13, 8], [9, -38, 13, 8], [0, -48, 16, 9], [-14, -52, 12, 8], [14, -53, 12, 8], [o.lean, -60, 13, 8]].map(([x, y, a, b]) => [x + (R() - 0.5) * 4, y + (R() - 0.5) * 3, a, b]);
      if (o.hang) for (const x of [-27, -20, -13, -5, 5, 13, 20, 27]) strands(c, x, -36, o.hang * (0.6 + R() * 0.7) + 4, R);
      canopy(c, L, LEAF[o.leaf], R, { leaf: 2.3, thin: 0.5 });
      if (o.bloom) for (const [x, y] of onCrown(R, L, 7)) flower(c, x, y, 2.4, '#e2bdee', '#ffd76a');
      if (o.glow) for (const [x, y] of [[-2.5, -21], [2.6, -27], [-1, -32]]) { circ(c, x, y, 3.6, 'rgba(140,255,214,.18)'); ell(c, x, y + 0.6, 2.4, 1.1, '#2d7a78'); ell(c, x, y, 2.4, 1, '#9ff5d8'); }
      moss(c, -1.5, -19, 3, R);
    }, 'leaf');
  }
  function cypress(o) { // swamp cypress: a flared, fluted foot, knees round it and long hanging moss
    return mk(78, 104, 39, 94, o.seed, (c, R) => {
      const B_ = BARK.cypress; ell(c, 3, 0.5, 17, 5.5, SH + '.32)');
      for (const [x, y, h] of [[-15, 0, 7], [15, 1, 6], [18, -2, 4]]) limb(c, [[x, y + 1, 4], [x + 0.4, y - h * 0.6, 2.6], [x, y - h, 1]], B_, R, { bark: 0 });
      for (const u of [-1, 1, -0.45, 0.5, 0]) limb(c, [[u * 11, 2.5 - Math.abs(u) * 1.5, 5.5], [u * 5.4, -10, 4.6], [u * 2, -26, 3.6]], u > 0.2 ? [B_[1], B_[2], B_[3], B_[3]] : B_, R, { bark: 0 });
      limb(c, [[0, -14, 9], [o.lean * 0.4, -36, 6], [o.lean, -74, 3]], B_, R, { sparse: 4 }); limb(c, [[0, -44, 3], [-10, -50, 2], [-18, -52, 1]], B_, R); limb(c, [[1, -40, 3], [11, -47, 2], [19, -49, 1]], B_, R);
      const L = [[-17, -53, 11, 6.5], [18, -50, 11, 6.5], [0, -57, 14, 8], [-10, -66, 11, 7], [11, -67, 11, 7], [o.lean, -77, 11, 8], [o.lean, -85, 7, 5.5]];
      for (const x of [-25, -18, -9, 5, 13, 23]) strands(c, x, -51, 13 + R() * 14, R); canopy(c, L, LEAF[o.leaf], R, { leaf: 2.1, thin: 0.42, dens: 1.15 });
      moss(c, -4, -5, 5, R); moss(c, -3, -17, 2.6, R);
    }, 'leaf');
  }
  function frond(c, x, y, a, len, F, v, R, droop) { // one feathered palm leaf
    const dx = Math.cos(a), dy = Math.sin(a) * 0.62, ex = x + dx * len, ey = y + dy * len + droop, mx = x + dx * len * 0.55, my = y + dy * len * 0.55 - len * 0.26, Q = (t) => { const u = 1 - t; return [u * u * x + 2 * u * t * mx + t * t * ex, u * u * y + 2 * u * t * my + t * t * ey]; };
    const side = (sd, o_, dv) => { for (let k = 0; k <= 15; k++) { const t = 0.12 + k * 0.058, p = Q(t), q = Q(Math.min(1, t + 0.05)), an = Math.atan2(q[1] - p[1], q[0] - p[0]), l = Math.sin(Math.min(1, t * 1.08) * Math.PI * 0.86 + 0.3) * len * 0.3 + 1.5, b = an + sd * 0.95; const X = p[0] + Math.cos(b) * l, Y = p[1] + Math.sin(b) * l * 0.8 + l * 0.42; poly(c, [p[0] + o_, p[1] + o_, p[0] + Math.cos(an) * 2.2 + o_, p[1] + Math.sin(an) * 2.2 + o_, X + o_, Y + o_], pick(F, v + dv + (R() - 0.5) * 0.7)); } };
    side(-1, 1, -2); side(1, 1, -2); const up = dx > 0 ? -1 : 1; side(-up, 0, -0.75); side(up, 0, 0.55);
    c.strokeStyle = pick(F, v + 1.6); c.lineWidth = 1; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
  }
  function palm(o) {
    return mk(108, 102, 54, 94, o.seed, (c, R) => {
      const B_ = BARK.palm, F = LEAF[o.leaf || 'palm'], X = o.lean, Y = -(o.h || 58); contact(c, 10); roots(c, 7, B_, R, 4, 4);
      const { S_ } = limb(c, [[0, 1, 9], [X * 0.12, -12, 6.4], [X * 0.5, Y * 0.6, 5], [X, Y, 4.4]], B_, R, { bark: 0 });
      for (let i = 2; i < S_.length - 1; i += 1) { const [x, y, w] = S_[i]; c.strokeStyle = i % 2 ? B_[3] : B_[2]; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x - w * 0.48, y - 0.8); c.quadraticCurveTo(x, y + 1.6, x + w * 0.48, y - 0.4); c.stroke(); line(c, x - w * 0.42, y + 0.6, x - w * 0.12, y + 1.4, B_[0], 0.8); }
      const A = []; const n = o.n || 11; for (let k = 0; k < n; k++) A.push(-Math.PI / 2 + (k + 0.5 + (R() - 0.5) * 0.4) / n * TAU); A.sort((p, q) => Math.sin(p) - Math.sin(q));
      const go = (a) => frond(c, X, Y - 1, a, (o.len || 30) * (0.8 + R() * 0.32), F, 2.5 - Math.cos(a) * 0.85 - Math.sin(a) * 0.45, R, 7 + Math.max(0, Math.sin(a)) * 5 + Math.abs(Math.cos(a)) * 5);
      A.filter((a) => Math.sin(a) < 0.75).forEach(go);
      if (!o.dates) for (const [dx, dy] of [[-3.4, 3], [3.2, 3.6], [0, 5]]) { circ(c, X + dx + 0.5, Y + dy + 0.6, 2.7, '#3b2438'); circ(c, X + dx, Y + dy, 2.5, '#87573c'); circ(c, X + dx - 0.8, Y + dy - 0.9, 1, '#d29c68'); }
      A.filter((a) => Math.sin(a) >= 0.75).forEach((a) => { if (o.dates) go(a); }); if (o.dates) for (const dx of [-6, 5.5]) { for (let k = 0; k < 16; k++) { const x = X + dx + (R() - 0.5) * (6 - k * 0.2), y = Y + 5 + k * 0.62; circ(c, x + 0.3, y + 0.4, 1.3, '#5c2a35'); circ(c, x, y, 1.05, k % 3 ? '#c56a35' : '#f0a650'); } } ell(c, X, Y - 2, 3.4, 2.2, F[3]); ell(c, X - 0.8, Y - 2.8, 1.6, 0.9, F[5]);
    }, 'frond');
  }
  function juniper(o) { // twisted dry-country tree with flat pads of leaves
    return mk(86, 92, 43, 84, o.seed, (c, R) => {
      const B_ = BARK[o.bark || 'juniper'], d = o.d; contact(c, 11); roots(c, 9, B_, R, 4, 6);
      limb(c, [[0, 1, 10], [d * 4, -11, 7.5], [-d * 3, -26, 6.5], [d * 3, -46, 3.5]], B_, R, { sparse: 4 }); limb(c, [[d * 3, -15, 4.6], [d * 13, -23, 3.4], [d * 20, -36, 1.6]], B_, R); limb(c, [[-d * 2, -25, 4.2], [-d * 12, -31, 3], [-d * 18, -41, 1.4]], B_, R);
      canopy(c, [[d * 20, -41, 14, 8], [-d * 18, -45, 14, 8.5], [d * 5, -50, 15, 9], [-d * 6, -59, 15, 9], [d * 13, -61, 12, 8], [d * 2, -68, 12, 7.5]], LEAF[o.leaf], R, { leaf: 2, thin: 0.5, dens: 1.15 });
    }, 'leaf');
  }

  function windswept(seed, d) { // a shore cypress combed flat by the sea wind
    return mk(100, 86, 50, 78, seed, (c, R) => {
      const B_ = BARK.dead; contact(c, 11); roots(c, 9, B_, R, 4, 6);
      limb(c, [[0, 1, 9.5], [-d * 3, -14, 7], [d * 3, -30, 5.6], [d * 15, -44, 2.6]], B_, R, { sparse: 4 }); limb(c, [[-d, -20, 4], [-d * 9, -30, 2.8], [-d * 11, -40, 1.4]], B_, R); limb(c, [[d * 3, -28, 4], [d * 16, -32, 2.8], [d * 30, -36, 1.2]], B_, R);
      canopy(c, [[-d * 13, -42, 11, 7], [0, -47, 14, 8], [d * 13, -52, 15, 8], [d * 28, -51, 13, 6.5], [d * 37, -46, 9, 4.6], [d * 17, -41, 14, 6], [d * 31, -39, 11, 5]], LEAF.sea, R, { leaf: 2, thin: 0.42, dens: 1.2 });
    }, 'leaf');
  }
  function seaGrape(seed, d) { // a shore shrub, not a tree: bare stems sprawling low over the sand, big round red-veined leaves, hanging grapes. d: the way the sea wind has pushed it
    return mk(108, 74, 54, 62, seed, (c, R) => {
      const B_ = ['#e6cdb4', '#b08c78', '#75564f', '#46323f'], F = ['#1d4a4a', '#2e6a55', '#4c8a5a', '#74a762', '#a5c777', '#dbe8a8'], OLD = ['#5e3036', '#8f4a38', '#c4703f', '#e39a55', '#f6c67e', '#ffe6b4'];
      ell(c, 4 + d * 4, 0.5, 33, 6.4, SH + '.2)'); ell(c, 2, 0, 17, 4, SH + '.24)');
      const st = [[-6, -15, -10, -34, -17], [-3, -13, -17, -11, -33], [1, -2, -20, 10, -36], [4, 15, -10, 20, -29], [3, 17, -6, 39, -18]].map((q) => q.map((v, k) => (k === 2 || k === 4 ? v : v * d)));
      for (const [a, x1, y1, x2, y2] of st) limb(c, [[a, 1, 5], [x1, y1, 3.6], [x2, y2, 1.6]], B_, R, { sparse: 7 });
      const P_ = [[-35, -19, 9, 6], [-24, -25, 11, 8], [-13, -33, 12, 8], [1, -37, 13, 9], [14, -34, 12, 8], [25, -28, 12, 8], [37, -20, 10, 6.5], [-3, -28, 12, 6], [12, -25, 11, 5.5]].map(([x, y, a, b]) => [x * d, y, a, b]);
      for (const [x, y, a, b] of P_) { ell(c, x + 1, y + 2.4, a * 0.92, b * 0.9, F[0]); }
      const leaf = (x, y, r, a, C_, v) => { // one leaf: a round plate with a notch at the stalk, a pale rim to the light and coral veins
        c.save(); c.translate(x, y); c.rotate(a); ell(c, 0.7, 0.9, r, r * 0.8, C_[0]); ell(c, 0, 0, r, r * 0.8, pick(C_, v)); ell(c, -r * 0.18, -r * 0.18, r * 0.68, r * 0.5, pick(C_, v + 0.9));
        const V = C_ === OLD ? '#8f3a38' : mix(pick(C_, v + 0.9), '#e8806c', 0.42); line(c, r * 0.9, 0, -r * 0.7, 0, V, 0.65); for (const k of [-1, 1]) { line(c, r * 0.4, 0, -r * 0.1, k * r * 0.5, V, 0.45); line(c, -r * 0.05, 0, -r * 0.45, k * r * 0.4, V, 0.45); } c.restore(); };
      const D = [];
      for (const [x, y, a, b] of P_) for (let k = 0, n = a * b * 0.17; k < n; k++) { const t = R() * TAU, q = Math.sqrt(R()) * 1.04, nx = Math.cos(t) * q, ny = Math.sin(t) * q; D.push([y + ny * b, x + nx * a, 2.55 - nx * 0.75 - ny * 1.45 - (x / 40) * 0.45 + (R() - 0.5) * 0.8]); }
      D.sort((p, q) => p[2] - q[2]);
      for (const [y, x, v] of D) leaf(x, y, 3.3 + R() * 1.3, R() * TAU, R() < 0.07 ? OLD : F, v);
      for (const [x, y, m] of [[-29, -17, 9], [-15, -24, 6], [-9, -22, 9], [14, -21, 8], [28, -18, 6], [33, -15, 9]]) { const X = x * d; line(c, X, y - 4, X, y + 1, '#8a5a58', 0.8); for (let k = 0; k < m; k++) { const w = 1.9 * (1 - k / m), px = X + (k % 2 ? w : -w) * (k > m - 2 ? 0 : 1), py = y + k * 1.15; circ(c, px + 0.4, py + 0.5, 1.6, '#35184f'); circ(c, px, py, 1.4, k % 4 === 3 ? '#7fae5c' : px < X ? '#a463c4' : '#7a3f9e'); circ(c, px - 0.5, py - 0.5, 0.45, '#f3dcff'); } }
      for (const [x, y, a] of [[-16, 2.4, 0.4], [19, 3.4, 2.2]]) leaf(x * d, y, 2.4, a, OLD, 3.1); // fallen leaves on the sand
    }, 'leaf');
  }

  // ---------- Cacti ----------
  /** A ribbed, rounded tube along a path, shaded across its width. */
  function tube(c, pts, w, F, ribs = 1) {
    const path = (dx, dy) => { c.beginPath(); c.moveTo(pts[0][0] + dx, pts[0][1] + dy); for (let i = 1; i < pts.length - 1; i++) { const m = i === pts.length - 2 ? pts[i + 1] : [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; c.quadraticCurveTo(pts[i][0] + dx, pts[i][1] + dy, m[0] + dx, m[1] + dy); } if (pts.length === 2) c.lineTo(pts[1][0] + dx, pts[1][1] + dy); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    [[1, 0, 0, 0], [0.86, -0.06, -0.03, 1], [0.66, -0.13, -0.06, 2], [0.42, -0.2, -0.1, 3], [0.17, -0.29, -0.14, 4]].forEach(([k, dx, dy, i]) => { c.strokeStyle = F[i]; c.lineWidth = w * k; path(dx * w, dy * w); c.stroke(); });
    if (ribs) for (const [u, col] of [[-0.36, F[2]], [-0.12, F[2]], [0.12, F[1]], [0.32, F[0]]]) { c.strokeStyle = col; c.globalAlpha = 0.75; c.lineWidth = 0.7; path(u * w, 0); c.stroke(); c.globalAlpha = 1; }
  }
  const spines = (c, R, n, f) => { for (let k = 0; k < n; k++) { const [x, y] = f(R); line(c, x, y, x - 1.1, y - 0.9, '#fff3c4', 0.5); line(c, x, y, x + 1, y - 1, '#f3dca0', 0.5); } };
  const bloom = (c, x, y, s, col = '#ff7fae') => { for (let k = 0; k < 5; k++) { const a = -Math.PI + k * Math.PI / 4; ell(c, x + Math.cos(a) * 1.9 * s, y + Math.sin(a) * 1.7 * s, 1.8 * s, 1 * s, k > 2 ? mix(col, '#6a2a70', 0.3) : k < 2 ? mix(col, '#ffffff', 0.45) : col, a); } circ(c, x, y - 0.4 * s, 1 * s, '#ffe27a'); };
  function stones(c, R, n, w) { for (let k = 0; k < n; k++) { const x = (R() * 2 - 1) * w, y = R() * 3.5, r = 1.4 + R() * 1.4; ell(c, x + 0.9, y + 0.7, r, r * 0.6, SH + '.28)'); ell(c, x, y, r, r * 0.7, '#b9825c'); ell(c, x - r * 0.25, y - r * 0.2, r * 0.6, r * 0.36, '#f4d6a4'); } }
  const cactus = (seed, fn) => mk(58, 78, 28, 69, seed, fn);
  const CF = LEAF.cactus, CB = ['#1c4550', '#2a6460', '#3f8570', '#62a884', '#98cda0', '#d6f0c4'];
  const saguaro = (seed, h, arms, F = CF, fl = '#ff7fae') => cactus(seed, (c, R) => {
    contact(c, 10); for (const [x, y, ax, top, w] of arms) tube(c, [[x * 0.25, -y + 1], [ax, -y + 2], [ax, -top]], w, F);
    tube(c, [[0, -4], [0, -h]], 13, F);
    spines(c, R, 26, () => [(R() * 2 - 1) * 5, -4 - R() * h]); for (const [, y, ax, top] of arms) spines(c, R, 6, () => [ax + (R() * 2 - 1) * 2.6, -top + R() * (top - y)]);
    bloom(c, -1, -h - 6, 1.05, fl); bloom(c, 3.6, -h - 4.4, 0.7, fl); for (const [, , ax, top, w] of arms) if (R() < 0.75) bloom(c, ax, -top - w * 0.5, 0.75, fl);
    stones(c, R, 4, 11);
  });
  const barrels = (seed) => cactus(seed, (c, R) => {
    contact(c, 16, 5.5);
    for (const [x, y, r] of [[7, -11, 10], [-8, -8, 9.5], [2, -3.5, 6.5]]) {
      ell(c, x, y, r, r * 0.98, CF[0]); for (let k = 0; k < 9; k++) { const u = -0.92 + k * 0.23, i = u < -0.55 ? 3 : u < -0.1 ? 4 : u < 0.25 ? 3 : u < 0.6 ? 2 : 1; c.strokeStyle = CF[i]; c.lineWidth = r * 0.17; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + u * r * 0.25, y - r * 0.82); c.bezierCurveTo(x + u * r * 1.05, y - r * 0.6, x + u * r * 1.12, y + r * 0.45, x + u * r * 0.62, y + r * 0.8); c.stroke(); }
      spines(c, R, 14, () => { const a = R() * TAU, q = Math.sqrt(R()) * r * 0.85; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }); for (let k = 0; k < 4; k++) bloom(c, x - r * 0.42 + k * r * 0.28, y - r * 0.86 + (k % 2), r * 0.09, k % 2 ? '#ffb13e' : '#ff8a4a');
    } stones(c, R, 5, 16);
  });
  const prickly = (seed) => cactus(seed, (c, R) => { // flat pads growing out of one another
    contact(c, 14, 5); const pad = (x, y, rx, ry, a) => { ell(c, x + 1.1, y + 0.9, rx, ry, CB[0], a); ell(c, x, y, rx * 0.96, ry * 0.96, CB[2], a); ell(c, x - rx * 0.14, y - ry * 0.1, rx * 0.74, ry * 0.76, CB[3], a); ell(c, x - rx * 0.32, y - ry * 0.26, rx * 0.38, ry * 0.42, CB[4], a); for (let k = 0; k < 9; k++) { const q = k * 2.4, r = Math.sqrt((k + 0.5) / 9) * 0.82, u = Math.cos(q) * rx * r, v = Math.sin(q) * ry * r, X = x + u * Math.cos(a) - v * Math.sin(a), Y = y + u * Math.sin(a) + v * Math.cos(a); circ(c, X, Y, 0.45, CB[1]); line(c, X, Y, X - 0.9, Y - 1, '#fff3c4', 0.45); } };
    pad(9, -21, 6.5, 8.5, 0.5); pad(-10, -20, 6.5, 8.5, -0.45); pad(1, -9, 8, 10.5, 0.05); pad(13, -10, 6, 7.5, 0.8); pad(-12, -8, 6, 7.5, -0.75); pad(-2, -27, 6.8, 8.8, -0.1); pad(-13, -33, 4.8, 6.2, -0.3); pad(6, -39, 5, 6.4, 0.3);
    for (const [x, y] of [[-15, -39], [-11.5, -39.5], [4.5, -45.5], [8.5, -45], [14, -28.5], [-4, -36], [18.5, -15]]) { ell(c, x + 0.4, y + 0.5, 1.7, 2.3, '#7a1e4a'); ell(c, x, y, 1.5, 2.1, '#e0436c'); circ(c, x - 0.5, y - 0.8, 0.5, '#ffc0cf'); } stones(c, R, 4, 13);
  });
  const organ = (seed) => cactus(seed, (c, R) => {
    contact(c, 15, 5); for (const [x, h, w, b] of [[-3, 50, 8, -4], [6, 44, 8, -3], [-11, 38, 7.5, -2], [13, 33, 7.5, -1.5], [1, 35, 8, 0], [-6, 24, 7, 1], [8, 20, 7, 1.5]]) { tube(c, [[x * 0.7, b - 2], [x, -h * 0.5], [x, -h]], w, CB); spines(c, R, 8, () => [x + (R() * 2 - 1) * 2.6, -4 - R() * (h - 4)]); if (R() < 0.7) bloom(c, x, -h - w * 0.48, 0.65, '#ffd0e0'); } stones(c, R, 4, 15);
  });

  // ---------- Low plants ----------
  function tuft(o) { // tall grass: dark blades behind, bright ones in front, sometimes with flowers or seed heads
    return mk(46, 42, 23, 35, o.seed, (c, R) => {
      const F = LEAF[o.leaf || 'grass'], h = o.h || 22; ell(c, 2, -0.5, 14, 4, SH + '.2)');
      for (let r = 0; r < 3; r++) for (let k = 0, n = 9 - r; k < n; k++) { const u = (k + 0.5 + (R() - 0.5) * 0.6) / n * 2 - 1, l = h * (1.05 - r * 0.2) * (1 - u * u * 0.32) * (0.82 + R() * 0.3), v = r * 1.15 + 0.7 - u * 0.7 + R() * 0.6; blade(c, u * (11 + r), -2 + r * 1.6 + (R() - 0.5), l, u * 7 + (R() - 0.35) * 5, 3.3 - r * 0.2, pick(F, v), r ? pick(F, v + 1.4) : null); }
      for (let k = 0; k < (o.heads || 0); k++) { const x = -9 + k * 18 / Math.max(1, o.heads - 1) + (R() - 0.5) * 3, y = -h * (1 + R() * 0.25), bx = x * 0.6; c.strokeStyle = F[2]; c.lineWidth = 0.9; c.beginPath(); c.moveTo(bx, -3); c.quadraticCurveTo(bx, y * 0.6, x, y); c.stroke();
        if (o.seedy) for (let q = 0; q < 5; q++) { ell(c, x + (q % 2 ? 1 : -1) * 0.9 + q * 0.25, y + q * 1.5, 1.2, 0.8, q % 2 ? '#c9a24e' : '#f3dc8c', q % 2 ? 0.7 : -0.7); }
        else if (o.bell) for (let q = 0; q < 4; q++) { ell(c, x + (q % 2 ? 1.6 : -1.4), y + q * 2.4, 1.6, 1.3, mix(o.col, '#4a2a80', 0.35)); ell(c, x + (q % 2 ? 1.3 : -1.7), y + q * 2.4 - 0.4, 1.1, 0.8, o.col); } else flower(c, x, y, 2.7, o.col, o.mid || '#f5a62c', 6); }
    });
  }
  function reed(o) {
    return mk(46, 68, 23, 60, o.seed, (c, R) => {
      const F = ['#33503f', '#4f6d44', '#77904e', '#a0b262', '#cbd382', '#eef0b0']; ell(c, 1, 0, 12, 3.4, 'rgba(24,46,66,.2)');
      for (let k = 0; k < 7; k++) { const u = k / 6 * 2 - 1; blade(c, u * 9, 0, 22 + R() * 12, u * 9 + (R() - 0.5) * 5, 2.8, pick(F, R() * 1.4 + 0.4)); }
      for (let k = 0; k < o.n; k++) { const u = o.n === 1 ? 0 : k / (o.n - 1) * 2 - 1, x = u * 7 + (R() - 0.5) * 2, tx = x + u * 3 + (R() - 0.5) * 2, h = 28 + R() * 12, lit = u < 0.2; line(c, x, 0, tx, -h, F[lit ? 3 : 2], 1.5); line(c, x - 0.4, -2, tx - 0.4, -h, F[lit ? 5 : 3], 0.5);
        if (o.plume) for (let q = 0; q < 9; q++) { const yy = -h - 7 + q * 1.35; ell(c, tx + (q % 2 ? 1.3 : -1.1) * (0.5 + q * 0.09), yy, 2.1, 0.95, q % 2 ? '#b08a78' : '#ecd6b8', q % 2 ? 0.9 : -0.9); }
        else { line(c, tx, -h, tx, -h - 11, '#c9b27a', 0.9); rrect(c, tx - 2.1, -h - 8, 4.4, 10, 2.1, '#4a2c36'); rrect(c, tx - 2.1, -h - 8, 3.2, 9.6, 1.6, '#8a5638'); rrect(c, tx - 1.6, -h - 7, 1.1, 7, 0.6, '#d39a62'); } }
      for (let k = 0; k < 7; k++) { const u = k / 6 * 2 - 1, v = 2.6 - u + R() * 0.8; blade(c, u * 9.5, 1.5, 13 + R() * 12, u * 8 + (R() - 0.5) * 6, 2.9, pick(F, v), pick(F, v + 1.3)); }
      if (o.iris) for (const [x, y] of [[-6, -25], [5, -21]]) { line(c, x * 0.7, 0, x, y, F[2], 1.2); ell(c, x + 1.8, y + 0.8, 2.4, 1.4, '#6a4ab0', 0.7); ell(c, x - 1.8, y + 0.6, 2.4, 1.4, '#a98be8', -0.7); ell(c, x, y - 1.6, 1.4, 2.5, '#c9b4f6'); circ(c, x, y + 0.6, 0.8, '#ffd23e'); }
    });
  }
  function fern(o) { // arching fronds with paired leaflets
    return mk(52, 48, 26, 34, o.seed, (c, R) => {
      const F = LEAF[o.leaf]; ell(c, 2, 0, 14, 4.2, SH + '.26)');
      const fr = (a, len, v) => { const dx = Math.cos(a), dy = Math.sin(a), ex = dx * len, ey = -3 + dy * len * 0.62 + len * 0.2, mx = dx * len * 0.5, my = -5 + dy * len * 0.5 - len * 0.42, Q = (t) => { const u = 1 - t; return [2 * u * t * mx + t * t * ex, u * u * -2 + 2 * u * t * my + t * t * ey]; };
        for (const [off, dv] of [[0.9, -1.7], [0, 0]]) for (let k = 0; k < 12; k++) { const t = 0.14 + k * 0.074, p = Q(t), q = Q(t + 0.03), an = Math.atan2(q[1] - p[1], q[0] - p[0]), l = (1 - t) * len * 0.3 + 1.1; for (const sd of [-1, 1]) { const b = an + sd * 1.15, lit = Math.sin(b) < 0; ell(c, p[0] + Math.cos(b) * l * 0.5 + off, p[1] + Math.sin(b) * l * 0.5 + off, l * 0.56, Math.max(0.6, l * 0.22), pick(F, v + dv + (lit ? 0.6 : -0.4) + (R() - 0.5) * 0.4), b); } }
        c.strokeStyle = pick(F, v + 1.5); c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, -2); c.quadraticCurveTo(mx, my, ex, ey); c.stroke(); };
      const n = o.n || 9, A = []; for (let k = 0; k < n; k++) A.push((k + 0.5 + (R() - 0.5) * 0.4) / n * TAU - Math.PI / 2); A.sort((p, q) => Math.sin(p) - Math.sin(q));
      for (const a of A) fr(a, 17 + R() * 4, 2.5 - Math.cos(a) * 0.8 + Math.sin(a) * 0.35);
      for (const x of [-1.5, 2]) { c.strokeStyle = F[4]; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x * 0.3, -4); c.quadraticCurveTo(x, -11, x * 1.8, -11.5); c.arc(x * 1.4, -10.3, 1.2, -1, 3); c.stroke(); } // a curled young frond
      if (o.shroom) { toadstool(c, 10, 2, 0.95); toadstool(c, 14, 0.5, 0.7); }
    });
  }
  function dryBush(o) {
    return mk(46, 36, 23, 29, o.seed, (c, R) => {
      const B_ = o.pal || ['#ecd096', '#c29a5c', '#8e6646', '#5c3f46']; ell(c, 3, 0, 13, 3.8, 'rgba(96,50,70,.28)');
      const tw = (x, y, a, l, w, d) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; line(c, x + 0.6, y + 0.5, ex + 0.6, ey + 0.5, B_[3], w); line(c, x, y, ex, ey, Math.cos(a) < 0.25 ? B_[d % 2 ? 0 : 1] : B_[d % 2 ? 1 : 2], w * 0.85); if (d) { tw(ex, ey, a - 0.35 - R() * 0.4, l * 0.72, w * 0.7, d - 1); tw(ex, ey, a + 0.3 + R() * 0.45, l * 0.68, w * 0.7, d - 1); } else if (o.leaf && R() < 0.8) { ell(c, ex, ey, 1.7, 1, pick(o.leaf, 2.4 - ex * 0.08 + R() * 1.4), a); if (o.col && R() < 0.3) { circ(c, ex, ey - 0.6, 1.5, mix(o.col, '#5a2a60', 0.3)); circ(c, ex - 0.3, ey - 0.9, 1, o.col); } } };
      for (let k = 0; k < 6; k++) tw((k - 2.5) * 0.7, 0, -Math.PI + 0.32 + k * 0.5 + (R() - 0.5) * 0.2, 7.5 + R() * 1.5, 1.7, 2);
      stones(c, R, 2, 9);
    });
  }
  function bramble(seed) { // a knot of thorned canes: reads as a wall you must cut
    return mk(62, 58, 27, 46, seed, (c, R) => {
      const T = BARK.thorn; shadow(c, 0, 1, 18, 5);
      canopy(c, [[-9, -8, 9, 8], [9, -8, 9, 8], [0, -6, 11, 8], [-8, -21, 9, 8], [9, -22, 9, 8], [0, -29, 10, 8]], ['#231b38', '#33284a', '#463a5c', '#57506a', '#5f7a5a', '#86a868'], R, { leaf: 2.1, dens: 0.8 });
      const cane = (p) => { const { S_ } = limb(c, p, T, R, { bark: 0 }); for (let i = 2; i < S_.length - 1; i += 4) { const [x, y] = S_[i], sd = i % 8 < 4 ? -1 : 1, a = Math.atan2(S_[i + 1][1] - y, S_[i + 1][0] - x) + sd * 1.25; poly(c, [x - Math.cos(a - sd * 1.25) * 1.5, y - Math.sin(a - sd * 1.25) * 1.5, x + Math.cos(a - sd * 1.25) * 1.5, y + Math.sin(a - sd * 1.25) * 1.5, x + Math.cos(a) * 5, y + Math.sin(a) * 5], sd < 0 ? '#f6ecf6' : '#b9a3c8'); } };
      cane([[-17, 1, 4.4], [-15, -20, 4], [0, -34, 3.4], [15, -21, 2.6], [12, -10, 1.6]]); cane([[17, 1, 4.4], [12, -16, 4], [-3, -19, 3.4], [-16, -30, 2]]); cane([[-6, 2, 4], [6, -10, 3.6], [17, -31, 2]]); cane([[8, 2, 3.6], [-6, -9, 3.2], [-19, -13, 1.6]]);
      for (const [x, y] of [[-9, -25], [8, -14], [1, -8], [13, -26]]) flower(c, x + R() * 2, y, 2.9, '#f27aa8', '#ffe08a', 5, 0.9); berries(c, [[-3, -14], [-1, -12.4], [-14, -8], [5, -31]], 1.6, '#8a2f86');
    });
  }
  function hedge(seed, extra) { // clipped maze hedge: a lit flat top, a dark leafy front
    return mk(44, 56, 22, 46, seed, (c, R) => {
      const F = LEAF.hedge; ell(c, 4, 2, 18, 5, SH + '.3)'); rrect(c, -17, -36, 34, 39, 5, F[0]); rrect(c, -16.5, -37, 33, 16, 6, F[2]);
      const D = []; for (let k = 0; k < 330; k++) { const x = (R() * 2 - 1) * 17, y = -37 + Math.pow(R(), 0.9) * 39, top = y < -22; const v = top ? 2.9 - x * 0.03 + (R() - 0.5) * 2 - (y > -24.5 ? -0.9 : 0) : 1.55 - (y + 22) * 0.045 - x * 0.016 + (R() - 0.5) * 1.4; D.push([v, x, y]); }
      D.sort((a, b) => a[0] - b[0]); for (const [v, x, y] of D) ell(c, x, y, 2 + R() * 0.5, 1.25, pick(F, v), R() * 3);
      if (extra === 1) berries(c, [[-9, -13], [-6.6, -11.6], [6, -17], [10, -7]], 1.5, '#ee4b3e'); if (extra === 2) for (const [x, y] of [[-8, -28], [-3, -12], [9, -18]]) flower(c, x, y, 2.6, '#f6eef8', '#ffd23e'); if (extra === 3) { c.strokeStyle = '#4e9d68'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(6, -24); c.bezierCurveTo(1, -16, 10, -9, 5, 0); c.stroke(); for (let k = 0; k < 6; k++) ell(c, 5 + (k % 2 ? 2 : -1.6), -21 + k * 3.8, 1.9, 1.2, k % 2 ? '#4e9d68' : '#8ccb86', k); }
    });
  }

  // ---------- The great hollow oak, herbs, coral ----------
  function greatOak() {
    return mk(176, 178, 86, 160, 77, (c, R) => {
      const B_ = BARK.oak; ell(c, 14, 4, 50, 13, SH + '.3)', 0.1); ell(c, 5, 2, 34, 9, SH + '.28)');
      for (const [x, y, w] of [[-41, 5, 9], [43, 6, 9], [-29, 9, 10], [30, 11, 10]]) limb(c, [[x * 0.3, -16, w * 1.3], [x * 0.55, -3, w], [x * 0.85, y - 2, w * 0.55], [x, y, 1.4]], B_, R, { sparse: 8 });
      limb(c, [[0, 6, 44], [0, -10, 36], [-1, -34, 29], [1, -66, 24]], B_, R, { sparse: 5 });
      for (const p of [[[-8, -44, 13], [-25, -60, 10], [-42, -84, 4]], [[8, -46, 13], [27, -60, 9], [43, -82, 4]], [[-2, -58, 12], [-8, -84, 9], [-14, -110, 3]], [[4, -56, 11], [14, -82, 8], [20, -106, 3]]]) limb(c, p, B_, R, { sparse: 8 });
      const g = c.createLinearGradient(0, -64, 0, -26); g.addColorStop(0, SH + '.68)'); g.addColorStop(1, SH + '0)'); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(-60, -90, 120, 66); c.restore();
      // the hollow: a lip of healed bark round darkness, with something faintly glowing inside
      ell(c, 1, -12, 12.5, 17.5, B_[3], 0.04); ell(c, -0.8, -13, 11.6, 16.6, B_[0], 0.04); ell(c, 0.4, -12, 10.2, 15.2, B_[2], 0.04); ell(c, 0.6, -11.6, 8.6, 13.6, '#1a1226', 0.04); ell(c, 0, -10.5, 6.4, 11, '#0b0818', 0.04); ell(c, 1, -2.5, 5.4, 2.6, 'rgba(255,196,110,.18)');
      for (const [x, y, r] of [[-15, -2, 7], [-31, 5, 6], [-13, -28, 5], [15, 2, 5], [32, 9, 5]]) moss(c, x, y, r, R);
      for (const [x, y, s] of [[17, -18, 1.3], [16, -24, 1], [18, -12, 0.9]]) { ell(c, x, y + 1.2, 4.6 * s, 2 * s, '#5a3140'); ell(c, x, y, 4.6 * s, 1.8 * s, '#d98e58'); ell(c, x - 1, y - 0.5, 2.4 * s, 0.8 * s, '#ffd79a'); }
      const L = [[0, -84, 31, 27], [-34, -66, 20, 16], [35, -65, 20, 16], [-51, -82, 17, 15], [52, -80, 17, 15], [-15, -62, 19, 13], [17, -61, 19, 13], [-37, -101, 20, 17], [38, -100, 20, 17], [-15, -118, 21, 17], [17, -117, 21, 17], [0, -133, 18, 14], [-22, -87, 20, 17], [23, -88, 19, 16], [0, -102, 22, 18]];
      canopy(c, L, ['#123038', '#1a4a42', '#256b46', '#3f944a', '#76c054', '#bdea80'], R, { leaf: 2.7, dens: 0.95 });
      for (const [x, y, l] of [[-46, -68, 26], [-22, -52, 20], [26, -51, 24], [49, -67, 22]]) { c.strokeStyle = '#2a5f42'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 3, y + l * 0.5, x - 1, y + l); c.stroke(); for (let k = 0; k < l / 3; k++) ell(c, x + (k % 2 ? 2.4 : -0.6) + Math.sin(k) * 0.6, y + k * 3, 2, 1.2, k % 2 ? '#3f944a' : '#8fce5c', k % 2 ? 0.6 : -0.6); }
      toadstool(c, -24, 11, 1.3); toadstool(c, -19, 13, 0.95); toadstool(c, 23, 13, 1.1);
    });
  }
  const herb = {
    sunpetal: () => mk(32, 40, 16, 33, 5, (c) => {
      ell(c, 2.5, 0.5, 8, 2.8, SH + '.28)'); c.lineCap = 'round'; c.strokeStyle = '#3f7a35'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-1.6, -8, 0, -15); c.stroke(); c.strokeStyle = '#8cc84a'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-0.6, 0); c.quadraticCurveTo(-2.2, -8, -0.5, -14); c.stroke();
      for (const [x, y, a, l, k] of [[4, -3, -0.35, 5.6, 0], [-4.4, -3, 0.4, 5.6, 1], [3.6, -7.5, -0.6, 4, 0], [-4, -7, 0.55, 4, 1]]) { ell(c, x, y + 0.7, l, l * 0.42, '#2c5f35', a); ell(c, x, y, l * 0.94, l * 0.36, k ? '#86c648' : '#559a3e', a); line(c, x - l * 0.7 * Math.cos(a), y - l * 0.7 * Math.sin(a), x + l * 0.7 * Math.cos(a), y + l * 0.7 * Math.sin(a), k ? '#cfee88' : '#8cc84a', 0.6); }
      for (let r = 0; r < 2; r++) for (let k = 0; k < 10; k++) { const a = (k + r * 0.5) / 10 * TAU, q = r ? 4.4 : 6.2, li = -Math.cos(a) * 0.6 - Math.sin(a) * 0.8; ell(c, Math.cos(a) * q, -17 + Math.sin(a) * q * 0.88, r ? 3 : 3.5, 1.7, r ? (li > 0.2 ? '#fff0a0' : li > -0.5 ? '#ffd640' : '#f2ac2e') : (li > 0.2 ? '#ffd23e' : li > -0.5 ? '#f2a92c' : '#c8702c'), a); }
      circ(c, 0.3, -16.6, 3.1, '#7a3a2c'); circ(c, 0, -17, 2.8, '#c8642a'); for (let k = 0; k < 9; k++) { const a = k * 2.4, q = Math.sqrt(k / 9) * 2.2; circ(c, Math.cos(a) * q - 0.2, -17.2 + Math.sin(a) * q, 0.45, k % 2 ? '#ffc45a' : '#8a4228'); }
    }),
    shade: () => mk(44, 46, 22, 37, 9, (c, R) => { // Wood lily: what the healing herb looks like under the pines, where no meadow flower would grow
      ell(c, 3, 0.8, 13, 4, SH + '.34)'); const g = c.createRadialGradient(0, -17, 2, 0, -17, 19); g.addColorStop(0, 'rgba(226,240,255,.26)'); g.addColorStop(1, 'rgba(226,240,255,0)'); c.fillStyle = g; c.fillRect(-22, -37, 44, 40);
      const F = LEAF.cool;
      for (const [ex, ey, v] of [[-16, -11, 2.6], [-12, -20, 2.9], [16, -10, 1.7], [13, -19, 2]]) for (let k = 0; k <= 10; k++) { const t = 0.12 + k * 0.086, u = 1 - t, x = 2 * u * t * ex * 0.4 + t * t * ex, y = 2 * u * t * (ey - 7) + t * t * ey, a = Math.atan2(ey, ex), l = (1 - t) * 4.6 + 1; for (const sd of [-1, 1]) ell(c, x + Math.cos(a + sd * 1.2) * l * 0.55, y + Math.sin(a + sd * 1.2) * l * 0.55, l * 0.6, 0.95, pick(F, v + (sd * ex > 0 ? 0.7 : -0.4)), a + sd * 1.2); } // fern behind
      const stem = (x, y) => { c.lineCap = 'round'; for (const [o, col, w] of [[0.4, '#17423a', 2.4], [-0.3, '#7fbf72', 1.1]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x * 0.2 + o, 0); c.quadraticCurveTo(x * 0.35 + o, y * 0.55, x + o, y); c.stroke(); } };
      const broad = (x, y, a, l, lit) => { c.save(); c.translate(x, y); c.rotate(a); const B2 = (k, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.25, -l * 0.42 * k, l * 0.7, -l * 0.36 * k, l, 0); c.bezierCurveTo(l * 0.7, l * 0.36 * k, l * 0.25, l * 0.42 * k, 0, 0); c.fill(); }; B2(1.12, '#143a3a'); B2(0.92, lit ? '#4c9a58' : '#2b6d4d'); c.fillStyle = lit ? '#83c873' : '#3f8a58'; c.beginPath(); c.moveTo(0.6, 0); c.bezierCurveTo(l * 0.25, -l * 0.34, l * 0.7, -l * 0.28, l - 0.6, 0); c.fill(); line(c, 0.6, 0, l - 1, 0, lit ? '#d6f0b0' : '#7fbf82', 0.6); c.restore(); };
      const bloom = (x, y, r) => { for (const [ox, oy, k, col] of [[0.7, 1, 1.05, '#5c5a92'], [0, 0, 1, '#dfe0f8'], [-0.3, -0.35, 0.86, '#ffffff']]) for (let q = 0; q < 3; q++) { const a = -Math.PI / 2 + q * TAU / 3, l = r * k; c.save(); c.translate(x + ox, y + oy); c.scale(1, 0.88); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.2, -l * 0.6, l * 0.8, -l * 0.5, l * 1.12, 0); c.bezierCurveTo(l * 0.8, l * 0.5, l * 0.2, l * 0.6, 0, 0); c.fill(); if (k === 0.86) line(c, l * 0.3, 0, l * 0.95, 0, '#c9c6ea', 0.55); c.restore(); }
        for (let q = 0; q < 3; q++) { const a = Math.PI / 2 + q * TAU / 3; line(c, x, y, x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.32, '#8cc46e', 0.9); } for (let q = 0; q < 6; q++) { const a = q * 1.05; circ(c, x + Math.cos(a) * r * 0.24, y + Math.sin(a) * r * 0.22, 0.75, q % 2 ? '#ffd23e' : '#f2a02c'); } circ(c, x - 0.2, y - 0.2, 0.7, '#fff3b0'); };
      stem(-7.5, -18); stem(8, -16); stem(0.5, -26);
      for (const q of [[-0.5, -2, -2.75, 12, 1], [0.5, -2, -0.4, 12, 0], [-2.4, -9, -2.9, 8.5, 1], [2.6, -8.4, -0.24, 8.5, 0], [0, -13, -2.45, 7.6, 1], [0.2, -13, -0.7, 7.6, 0]]) broad(...q);
      bloom(-8.6, -18.6, 6.4); bloom(9, -16.6, 6.1); bloom(0.6, -27.6, 7.2);
      toadstool(c, -9.4, 1.4, 1.02, '#c9783f', '#ffc27e', false); toadstool(c, -5.6, 2.6, 0.72, '#c9783f', '#ffc27e', false); moss(c, 5, 0.6, 4.4, R);
    }),
    resin: () => mk(34, 34, 16, 26, 6, (c, R) => {
      const B_ = BARK.pine; ell(c, 3, 1, 10, 3.4, SH + '.3)'); roots(c, 13, B_, R, 4, 3); limb(c, [[0, 2, 15.5], [0, -10, 13]], B_, R, { sparse: 5 });
      ell(c, 0, -10.4, 6.9, 3.1, '#8f5f42'); ell(c, -0.2, -10.7, 6.2, 2.6, '#e3b882'); for (const r of [4.6, 2.9, 1.3]) { c.strokeStyle = '#b57f52'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(-0.2, -10.7, r, r * 0.42, 0, 0, TAU); c.stroke(); }
      const drop = (x, y, w, h) => { const d = (k, col, ox, oy) => { c.fillStyle = col; c.beginPath(); c.moveTo(x + ox, y - h * k + oy); c.bezierCurveTo(x + w * k + ox, y - h * 0.3 * k + oy, x + w * k + ox, y + h * 0.5 * k + oy, x + ox, y + h * 0.5 * k + oy); c.bezierCurveTo(x - w * k + ox, y + h * 0.5 * k + oy, x - w * k + ox, y - h * 0.3 * k + oy, x + ox, y - h * k + oy); c.fill(); }; d(1, '#8a3a22', 0.4, 0.5); d(0.95, '#e8821e', 0, 0); d(0.65, '#ffb340', -0.4, 0.4); ell(c, x - w * 0.32, y - h * 0.1, w * 0.17, h * 0.17, '#fff2c0', 0.3); };
      drop(1.2, -4, 5, 7.5); drop(-4.4, -5.6, 2.4, 4.4); moss(c, -5, 1, 3, R);
    }),
    reed: () => mk(36, 44, 18, 36, 7, (c) => {
      ell(c, 2.5, 0.5, 8.5, 2.8, SH + '.28)'); for (let i = -2; i <= 2; i++) { const x = i * 1.6, tx = i * 4.6, h = 22 - Math.abs(i) * 1.6; line(c, x * 1.5 + 0.6, 0, tx + 0.6, -h, '#6d5a3c', 2.6); line(c, x * 1.5, 0, tx, -h, i < 1 ? '#d9c17c' : '#ab9154', 2); line(c, x * 1.5 - 0.5, 0, tx - 0.5, -h, i < 1 ? '#f8ecb4' : '#d9c17c', 0.6); line(c, tx, -h, tx * 1.12, -h - 9, '#c9b27a', 0.8); c.save(); c.translate(tx, -h - 2); c.rotate(i * 0.1); rrect(c, -2, -5, 4.2, 8.6, 2, '#4a2c36'); rrect(c, -2, -5, 3, 8.2, 1.5, '#8a5638'); rrect(c, -1.5, -4, 1, 6, 0.5, '#d39a62'); c.restore(); }
      rrect(c, -4.9, -9.6, 9.8, 4.4, 1.6, '#8f2c34'); rrect(c, -4.9, -9.6, 6.4, 3.4, 1.4, '#ea5a42'); line(c, -4, -8.6, 0, -8.6, '#ffa287', 0.7); poly(c, [2, -6, 5.4, -1.4, 3, -2, 1.8, -0.4, 0.6, -5.8], '#c23c3a');
    }),
  };
  function coralSprite(sh, col, seed) {
    const F = [mix(col, '#2a1c5a', 0.66), mix(col, '#33206a', 0.42), mix(col, '#4a2a80', 0.16), col, mix(col, '#fff4d8', 0.42), mix(col, '#ffffff', 0.78)];
    return mk(64, 60, 32, 50, seed, (c, R) => {
      ell(c, 3, 1, 14, 4.2, SH + '.26)'); for (const [x, r] of [[-7, 4.4], [6, 5], [0, 5]]) { ell(c, x + 0.6, -0.4, r, r * 0.6, '#5c5470'); ell(c, x, -1.2, r * 0.9, r * 0.45, '#a59cae'); ell(c, x - 1, -1.9, r * 0.45, r * 0.2, '#ded6d8'); }
      if (sh === 1) { // brain coral: a dome cut by winding grooves
        for (const [x, y, r] of [[8, -6, 7], [-2, -10, 12.5]]) { ell(c, x + 0.8, y + 1, r, r * 0.84, F[0]); ell(c, x, y, r * 0.97, r * 0.8, F[2]); ell(c, x - r * 0.18, y - r * 0.16, r * 0.74, r * 0.58, F[3]); ell(c, x - r * 0.34, y - r * 0.32, r * 0.42, r * 0.3, F[4]);
          c.save(); c.beginPath(); c.ellipse(x, y, r * 0.95, r * 0.78, 0, 0, TAU); c.clip(); c.lineCap = 'round'; for (let i = -4; i <= 4; i++) for (const [o_, col2, w] of [[0.5, F[1], 1.1], [-0.35, F[5], 0.5]]) { c.strokeStyle = col2; c.globalAlpha = o_ > 0 ? 0.85 : 0.5; c.lineWidth = w; c.beginPath(); for (let k = 0; k <= 14; k++) { const t = k / 14 * 2 - 1, X = x + i * r * 0.24 * Math.sqrt(1.05 - t * t * 0.7) + Math.sin(k * 1.35 + i * 2.1) * r * 0.075 + o_, Y = y + t * r * 0.8; k ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); } c.restore(); c.globalAlpha = 1; }
      } else if (sh === 2) { // sea fan: a net of branching veins
        const tips = []; const br = (x, y, a, l, w, d) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; if (d > 0) for (const s of [-1, 1]) br(ex, ey, a + s * (0.2 + R() * 0.2), l * (0.78 + R() * 0.12), w * 0.74, d - 1); else tips.push([ex, ey]); line(c, x + 0.6, y + 0.6, ex + 0.6, ey + 0.6, F[0], w); line(c, x, y, ex, ey, pick(F, 2.7 - ex * 0.06 - (ey + 20) * 0.03), w * 0.85); };
        c.globalAlpha = 0.34; ell(c, 0.5, -21, 16, 14.5, F[1]); c.globalAlpha = 1; for (const a of [-0.75, -0.25, 0.25, 0.75]) br(0, -5, -Math.PI / 2 + a * 0.9, 8, 2.4, 4); line(c, 0, 0, 0, -7, F[1], 4); line(c, -0.8, 0, -0.8, -7, F[3], 1.6); for (const [x, y] of tips) circ(c, x, y, 0.75, x < 3 ? F[5] : F[4]);
      } else { // branching stag coral
        const br = (x, y, a, l, w, d) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, lit = ex < 4 ? 0 : 1; line(c, x + 1, y + 0.7, ex + 1, ey + 0.7, F[0], w); line(c, x, y, ex, ey, F[3 - lit], w * 0.92); line(c, x - w * 0.22, y - w * 0.1, ex - w * 0.22, ey - w * 0.1, F[4 - lit], w * 0.32); if (d) { br(ex, ey, a - 0.38 - R() * 0.25, l * 0.76, w * 0.8, d - 1); br(ex, ey, a + 0.36 + R() * 0.25, l * 0.74, w * 0.8, d - 1); } else { circ(c, ex, ey, w * 0.56, F[4]); circ(c, ex - 0.4, ey - 0.6, w * 0.3, F[5]); } };
        br(7, -2, -1.15, 8, 4, 2); br(-7, -2, -2, 8, 4, 2); br(0, -1, -1.57, 11, 5, 3);
      }
    });
  }

  // ---------- Building the set ----------
  function buildTrees() {
    const BL = (seed, o) => broadleaf(Object.assign({ seed, leaf: 'oak', cw: 32, ch: 25, cy: 53, n: 7, r: 13, litter: 'leaf', can: { leaf: 1.95, dens: 1.25 } }, o));
    const blossoms = (n, col) => (c, R, L) => { for (const [x, y] of onCrown(R, L, n)) flower(c, x, y, 2.3, col, '#f27a9c'); };
    Spr.obj[O.TREE] = [
      BL(1, { moss: 1 }), BL(2, { leaf: 'warm', cw: 34, ch: 23, n: 8, r: 12.5, lean: -2 }), BL(3, { leaf: 'cool', cw: 30, ch: 28, cy: 56, r: 12.5, w: 12, moss: 1 }),
      BL(4, { leaf: 'lime', cw: 26, ch: 28, cy: 56, n: 7, r: 11.5, w: 9 }),
      BL(5, { leaf: 'warm', cw: 29, ch: 21, cy: 48, n: 8, r: 11, w: 9, lean: 2, litter: 'apple', more: (c, R, L) => berries(c, onCrown(R, L, 11, -0.3, 0.8), 2.2, '#ea4436') }),
      birch(6), BL(7, { leaf: 'pink', bark: 'cherry', cw: 32, ch: 21, cy: 49, n: 9, r: 11, w: 8.5, lean: -3, litter: 'petal', can: { leaf: 1.9, dens: 1.2 }, more: blossoms(14, '#fff4f6') }),
      BL(8, { cw: 31, ch: 26, cy: 54, n: 7, r: 13.5, lean: 3 }), BL(9, { leaf: 'cool', cw: 33, ch: 22, cy: 50, n: 9, r: 11.5 }),
    ];
    const CO = (seed, leaf, o) => conifer(Object.assign({ seed, leaf }, o));
    Spr.obj[O.PINE] = [CO(11, 'spruce', { cones: 1 }), CO(12, 'fir', { tiers: 7, w: 18, h: 84 }), CO(13, 'blue', { w: 22, h: 74 }), CO(14, 'spruce', { tiers: 7, w: 20, h: 81, lean: 2, moss: 1 }), CO(15, 'fir', { w: 21, h: 70, tiers: 5, cones: 1, moss: 1 }),
      scots(16), CO(17, 'larch', { w: 19, h: 78 }), CO(18, 'blue', { tiers: 7, w: 19, h: 83, lean: -2 }), CO(19, 'gold', { w: 18, h: 70, tiers: 5 }), snag(20), scots(21)];
    Spr.obj[O.SNOWPINE] = [CO(31, 'frost', { snow: 1.25 }), CO(32, 'frost', { snow: 1.0, tiers: 7, w: 18, h: 84 }), CO(33, 'blue', { snow: 0.85, w: 21, h: 74 }), CO(34, 'frost', { snow: 1.4, w: 22, h: 68, tiers: 5, lean: 3 }), CO(35, 'blue', { snow: 1.1, tiers: 7, w: 19, h: 80, lean: -3 }), snag(36, true)];
    Spr.obj[O.MANGROVE] = [mangrove({ seed: 41, leaf: 'marshy', lean: 2, bloom: 1 }), mangrove({ seed: 42, leaf: 'marsh', lean: -3, hang: 9 }), cypress({ seed: 43, leaf: 'marshy', lean: 2 }), mangrove({ seed: 44, leaf: 'marshy', lean: -1 })];
    Spr.obj[O.CACTUS] = [saguaro(51, 47, [[-6, 20, -14, 38, 7], [6, 27, 14, 43, 7]]), saguaro(52, 42, [[6, 18, 14, 34, 7.5]], CB, '#ffd0e0'), barrels(53), prickly(54), organ(55), saguaro(56, 52, [[-6, 26, -14, 40, 6.6], [6, 17, 14.5, 30, 7]], CF, '#fff0c8')];
    Spr.obj[O.TALLGRASS] = [tuft({ seed: 61 }), tuft({ seed: 62, h: 24, heads: 4, seedy: 1 }), tuft({ seed: 63, heads: 3, col: '#ffffff', h: 20 }), tuft({ seed: 64, h: 25 }), tuft({ seed: 65, heads: 3, col: '#b79cf2', bell: 1, h: 21 }), tuft({ seed: 66, h: 22, heads: 2, col: '#ffd23e', mid: '#e8812a' }), tuft({ seed: 67, h: 19 })];
    Spr.obj[O.REED] = [reed({ seed: 71, n: 3 }), reed({ seed: 72, n: 4 }), reed({ seed: 73, n: 3, plume: 1 }), reed({ seed: 74, n: 1, iris: 1 }), reed({ seed: 75, n: 2 })];
    Spr.obj[O.FERN] = [fern({ seed: 81, leaf: 'cool' }), fern({ seed: 82, leaf: 'spruce', n: 11 }), fern({ seed: 83, leaf: 'cool', shroom: 1 }), fern({ seed: 84, leaf: 'marshy', n: 8 })];
    Spr.obj[O.DRYBUSH] = [dryBush({ seed: 91 }), dryBush({ seed: 92, leaf: LEAF.dry }), dryBush({ seed: 93, leaf: LEAF.dry, col: '#ffb13e' }), dryBush({ seed: 94, pal: BARK.dead }), dryBush({ seed: 95, leaf: LEAF.sea, col: '#f58ab4' })];
    Spr.obj[O.BRAMBLE] = [bramble(101), bramble(102)];
    Spr.obj[O.HEDGE] = [hedge(111), hedge(112, 1), hedge(113), hedge(114, 2), hedge(115, 3)];
    TreeArt.oak = greatOak(); TreeArt.herb = {}; for (const k in herb) TreeArt.herb[k] = herb[k](); TreeArt.coral = {};
    // the same tile object looks different from land to land
    const coastGrass = [tuft({ seed: 201, leaf: 'sea', h: 21 }), tuft({ seed: 202, leaf: 'straw', h: 24, heads: 4, seedy: 1 }), tuft({ seed: 203, leaf: 'sea', h: 19, heads: 2, col: '#f58ab4' }), tuft({ seed: 204, leaf: 'straw', h: 22 })];
    const deep = [mangrove({ seed: 211, leaf: 'black', lean: -2, hang: 15, glow: 1 }), cypress({ seed: 212, leaf: 'black', lean: -3 }), mangrove({ seed: 213, leaf: 'marsh', lean: 3, hang: 12 }), cypress({ seed: 214, leaf: 'marsh', lean: 2 }), snag(215)];
    TreeArt.bio = {
      [B.SAND]: { [O.TREE]: [palm({ seed: 221, lean: 5, dates: 1, h: 54, leaf: 'palm' }), palm({ seed: 222, lean: -4, dates: 1, h: 60, n: 12 }), palm({ seed: 223, lean: -9, h: 50, dates: 1 })] },
      [B.COAST]: { [O.TREE]: [palm({ seed: 231, lean: 14, h: 58 }), palm({ seed: 232, lean: -12, h: 54 }), palm({ seed: 233, lean: 6, h: 64, n: 12 }), seaGrape(234, 1), palm({ seed: 235, lean: -5, h: 46, len: 27, n: 9 }), windswept(236, 1), palm({ seed: 237, lean: -17, h: 60 }), seaGrape(238, -1)], [O.TALLGRASS]: coastGrass },
      [B.PASS]: { [O.TREE]: [juniper({ seed: 241, leaf: 'dry', d: 1 }), juniper({ seed: 242, leaf: 'warm', d: -1, bark: 'oak' }), Spr.obj[O.TREE][1], juniper({ seed: 243, leaf: 'dry', d: -1 }), Spr.obj[O.TREE][7]], [O.TALLGRASS]: [tuft({ seed: 244, leaf: 'straw', heads: 4, seedy: 1 }), Spr.obj[O.TALLGRASS][0], tuft({ seed: 245, leaf: 'straw', h: 20 })] },
      [B.SKY]: { [O.TALLGRASS]: [tuft({ seed: 251, leaf: 'birch', heads: 3, col: '#ffffff' }), tuft({ seed: 252, leaf: 'cool', heads: 3, bell: 1, col: '#9fd8ff' }), tuft({ seed: 253, leaf: 'birch', h: 20 }), tuft({ seed: 254, leaf: 'cool', heads: 2, col: '#ffc4e0' })] },
      [B.DEEP]: { [O.MANGROVE]: deep, [O.REED]: [reed({ seed: 261, n: 2 }), reed({ seed: 262, n: 3, plume: 1 }), Spr.obj[O.REED][0], reed({ seed: 263, n: 4 })] },
    };
  }
  // levels.js starts Spr.bio afresh each time, so the regional sets are merged in once it has finished
  const mergeBio = () => { if (!Spr.bio) Spr.bio = {}; for (const b in TreeArt.bio) Spr.bio[b] = Object.assign({}, Spr.bio[b], TreeArt.bio[b]); };
  const spriteAt = (x, y) => { const o = W.obj[ti(x, y)], bt = Spr.bio && Spr.bio[W.biome[ti(x, y)]], arr = (bt && bt[o]) || Spr.obj[o]; return arr && arr[Math.floor(hash2(x, y, 70) * arr.length)]; };

  // ---------- Small ground plants, painted into the ground chunks ----------
  const TUFT_C = { grass: ['#3f8a3a', '#6fb23e', '#c4e76c'], forest: ['#1f4f46', '#3f8060', '#7dbb84'], marsh: ['#3f6450', '#6f9568', '#bcd698'], sand: ['#a07c46', '#cfa95c', '#f2dc94'], coast: ['#6a8a58', '#9db06a', '#dfe0a0'], snow: ['#7d8aa0', '#b59c78', '#e0cda4'], sky: ['#5fae8c', '#8fd3a2', '#e0f8d0'] };
  function gTuft(c, x, y, s, C_, R) { for (let k = -2; k <= 2; k++) blade(c, x + k * 1.3 * s, y + (2 - Math.abs(k)) * 0.4, (6.5 - Math.abs(k) * 1.1 + R() * 1.5) * s, k * 1.7 * s, 1.7 * s, C_[k > 0 ? 0 : k === 0 ? 1 : 2]); }
  function gClover(c, x, y, R) { for (let k = 0; k < 9; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 7.5, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * 0.62; for (let q = 0; q < 3; q++) ell(c, X + Math.cos(q * 2.1 - 1.57) * 1.1 + 0.3, Y + Math.sin(q * 2.1 - 1.57) * 0.9 + 0.5, 1.1, 0.9, '#3d8040'); for (let q = 0; q < 3; q++) ell(c, X + Math.cos(q * 2.1 - 1.57) * 1.1, Y + Math.sin(q * 2.1 - 1.57) * 0.9, 1, 0.8, k % 3 ? '#5fae4a' : '#8fd062'); if (k % 5 === 0) { circ(c, X + 1.6, Y - 1.8, 1.3, '#d9a7cc'); circ(c, X + 1.3, Y - 2.1, 0.9, '#fbe9f4'); } } }
  function gMoss(c, x, y, r, C_, R) { for (let k = 0; k < r * 3; k++) { const a = R() * TAU, q = Math.sqrt(R()) * r, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q * 0.55; circ(c, X + 0.4, Y + 0.6, 1.3, C_[0]); circ(c, X, Y, 1.05, Math.cos(a) < 0.1 ? C_[2] : C_[1]); } }
  function gLeaf(c, x, y, col, R) { const a = R() * 3; ell(c, x + 0.5, y + 0.6, 1.9, 1, SH + '.22)', a); ell(c, x, y, 1.8, 0.9, col, a); line(c, x - Math.cos(a) * 1.4, y - Math.sin(a) * 1.4, x + Math.cos(a) * 1.4, y + Math.sin(a) * 1.4, mix(col, '#fff0c0', 0.45), 0.4); }
  function gFern(c, x, y, C_) { for (const a of [-2.7, -2.1, -1.57, -1, -0.45]) for (let k = 1; k < 7; k++) { const X = x + Math.cos(a) * k * 1.35, Y = y + Math.sin(a) * k * 1.2 + k * k * 0.07; ell(c, X, Y, 1.7 - k * 0.17, 0.8, C_[a < -1.6 ? 2 : a < -1.3 ? 1 : 0], a + 1.1); } }
  function gLily(c, x, y, r, rot, fl) { ell(c, x + 1.1, y + 1.3, r, r * 0.68, 'rgba(16,50,84,.38)'); const pad = (k, col, dx) => { c.fillStyle = col; c.beginPath(); c.moveTo(x + dx, y + dx); c.ellipse(x + dx, y + dx, r * k, r * 0.68 * k, 0, rot + 0.28, rot + TAU - 0.28); c.closePath(); c.fill(); }; pad(1, '#2c6e52', 0); pad(0.93, '#4f9a5c', -0.25); pad(0.6, '#79bd68', -0.7); for (let k = 0; k < 6; k++) { const a = rot + 0.6 + k * 0.98; line(c, x, y, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.54, 'rgba(40,104,78,.7)', 0.5); } if (fl) { for (let q = 0; q < 2; q++) for (let k = 0; k < 7; k++) { const a = (k + q * 0.5) / 7 * TAU, d = q ? 1.5 : 2.6; ell(c, x + Math.cos(a) * d, y - 1 + Math.sin(a) * d * 0.65 - q, 1.7, 0.85, q ? '#fff1f7' : Math.cos(a) < 0.2 ? '#ffc6de' : '#d98ab8', a); } circ(c, x, y - 2, 1, '#ffd23e'); } }
  // the turf: clumps of blades, stamped by the thousand. Each land has four sets, from deep shade to full sun
  const TURF = {
    grass: [['#24583f', '#34764a', '#4b9450'], ['#458a3c', '#6cb044', '#9ed052'], ['#54973a', '#8cc846', '#cdea66'], ['#75a636', '#b9dc48', '#f6f88c']],
    forest: [['#15403f', '#1d5147', '#2a674f'], ['#1f5746', '#317352', '#549a62'], ['#2c6a49', '#4f9156', '#90c26e'], ['#467c42', '#82b550', '#d2e27c']],
    marsh: [['#2f5546', '#406b50', '#58865c'], ['#4a7450', '#6b965e', '#93b976'], ['#567f50', '#83ab64', '#bcd486'], ['#6f9250', '#a6c368', '#e2eb9c']],
    coast: [['#4a7a54', '#66965a', '#8bb468'], ['#6a964e', '#93b75a', '#bed272'], ['#7fa24c', '#b0c85e', '#e0e488'], ['#94ab4c', '#ccd766', '#f8f3a0']],
    sky: [['#4d9484', '#66b090', '#8ccca2'], ['#5fae8c', '#86cc9c', '#b6e8b4'], ['#6fba90', '#a2dca6', '#dcf6c4'], ['#86c48c', '#c0e8a4', '#fbffd0']],
  };
  const TURF_N = 6; let turf = null;
  function buildTurf() {
    turf = {};
    for (const land in TURF) turf[land] = TURF[land].map((C_, li) => Array.from({ length: TURF_N }, (_, v) => {
      const cv = document.createElement('canvas'); cv.width = 36; cv.height = 32; const c = cv.getContext('2d'), R = mulberry(li * 97 + v * 31 + 7); c.scale(2, 2); c.translate(9, 13.5);
      ell(c, 0.8, 0.2, 5, 1.7, li ? 'rgba(20,60,50,.26)' : 'rgba(12,36,52,.3)');
      for (let k = 0; k < 4; k++) blade(c, -4 + k * 2.6 + R(), -0.6, 5.5 + R() * 4, (k - 1.5) * 1.3 + R() * 1.6, 1.8, C_[0]);
      for (let k = 0; k < 5; k++) { const h = 5 + R() * 4.6, x = -4.4 + k * 2.1 + R() * 0.8, l = (k - 2) * 1.2 + (R() - 0.3) * 2; blade(c, x, 0.7 + R(), h, l, 1.75, k > 3 ? C_[0] : C_[1]); line(c, x + l * 0.42, 0.7 - h * 0.62, x + l * 0.94, 1.2 - h, C_[2], k > 3 ? 0.5 : 0.95); }
      return cv;
    }));
  }
  const CANOPY = (o) => o === O.TREE || o === O.PINE || o === O.MANGROVE;
  /** How sunlit a spot is, 0 (under the trees) to 1 (a pool of sun). World pixels, so it runs on across chunks. */
  function sunAt(px, py) {
    const x = px / TILE, y = py / TILE; let l = 0.5 + (vnoise(x * 0.17, y * 0.24, 331) - 0.5) * 1.15 + (vnoise(x * 0.5, y * 0.6, 332) - 0.5) * 0.3;
    const tx = Math.floor(x), ty = Math.floor(y); let sh = 0;
    for (let dy = -2; dy <= 1; dy++) for (let dx = -3; dx <= 1; dx++) if (inMap(tx + dx, ty + dy) && CANOPY(W.obj[ti(tx + dx, ty + dy)])) { const ex = (x - (tx + dx + 1.25)) / 1.5, ey = (y - (ty + dy + 1.05)) / 0.8, d = ex * ex + ey * ey; if (d < 1) sh = Math.max(sh, 1 - d); }
    return clamp(l - Math.min(0.75, sh * 1.3), 0, 1);
  }
  /** Broad light laid on the ground before the blades: warm pools in the open, long cool shade beside the trees. */
  function sunlight(c, cx, cy) {
    const land = (x, y) => { if (!inMap(x, y)) return false; const g = W.ground[ti(x, y)]; return g !== G.DEEP && g !== G.SHALLOW && g < 16 && g !== G.CLIFF && g !== G.CHASM; };
    const X0 = cx * CH, Y0 = cy * CH, ok = (b) => b === B.GRASS || b === B.FOREST || b === B.WET || b === B.DEEP || b === B.PASS; // open sand is already bright, so the beach is left alone
    for (let y = Y0 - 4; y < Y0 + CH + 4; y++) for (let x = X0 - 4; x < X0 + CH + 4; x++) {
      if ((x + y * 2) % 3 || !land(x, y) || !ok(W.biome[ti(x, y)]) || faceAt(x, y) || !land(x - 1, y) || !land(x + 1, y) || !land(x, y - 1) || !land(x, y + 1)) continue;
      const v = vnoise(x * 0.17, y * 0.24, 331), px = x * TILE + 16, py = y * TILE + 16, fo = W.biome[ti(x, y)] === B.FOREST;
      if (v > 0.6) lvSoft(c, px, py, 62, 36, 'rgba(255,' + (fo ? '232,120,' : '238,96,') + ((v - 0.56) * (fo ? 0.42 : 0.5)).toFixed(3) + ')', -0.25);
      else if (v < 0.4) lvSoft(c, px, py, 62, 36, 'rgba(10,64,84,' + ((0.44 - v) * 0.42).toFixed(3) + ')', -0.25);
    }
    c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.34; c.fillStyle = '#5f7fb0'; c.beginPath();
    for (let y = Y0 - 2; y < Y0 + CH + 1; y++) for (let x = X0 - 4; x < X0 + CH + 1; x++) {
      if (!inMap(x, y) || !CANOPY(W.obj[ti(x, y)]) || !land(x + 1, y) || !land(x + 2, y) || !land(x + 1, y + 1)) continue;
      const pine = W.obj[ti(x, y)] === O.PINE, px = x * TILE + 16, py = y * TILE + 27;
      if (pine) { c.moveTo(px - 8, py - 3); c.quadraticCurveTo(px + 20, py - 10, px + 58, py + 17); c.quadraticCurveTo(px + 22, py + 22, px - 5, py + 6); c.closePath(); } else { c.moveTo(px + 60, py + 11); c.ellipse(px + 30, py + 8, 31, 13, 0.16, 0, TAU); }
    }
    c.fill(); c.restore();
  }
  function gSapling(c, x, y, s) { ell(c, x + 3 * s, y + 0.6, 5.5 * s, 1.9 * s, SH + '.26)'); line(c, x, y, x, y - 3 * s, '#6b4438', 1.4 * s); for (let k = 0; k < 4; k++) { const w = (6 - k * 1.35) * s, yy = y - (2.4 + k * 2.9) * s; poly(c, [x - w, yy, x - w * 0.45, yy + 1 * s, x, yy + 0.3 * s, x + w * 0.5, yy + 1.1 * s, x + w, yy, x, yy - 5 * s], '#184a45'); poly(c, [x - w, yy, x - w * 0.45, yy + 1 * s, x + w * 0.1, yy + 0.3 * s, x, yy - 5 * s], '#3a8a58'); poly(c, [x - w, yy, x - w * 0.6, yy + 0.4 * s, x, yy - 5 * s], '#93c86a'); } }
  function gStump(c, x, y) { ell(c, x + 3, y + 0.8, 7.5, 2.6, SH + '.3)'); poly(c, [x - 6.4, y + 1.6, x - 4.4, y - 5, x + 4.4, y - 5, x + 6.6, y + 1.8, x + 2, y + 1, x - 1, y + 2.2, x - 3, y + 0.8], '#8a5c46'); poly(c, [x + 0.8, y + 1.4, x + 1, y - 5, x + 4.4, y - 5, x + 6.6, y + 1.8, x + 2, y + 1], '#51343f'); line(c, x - 3.2, y - 3.6, x - 4, y, '#c29470', 0.9); ell(c, x, y - 5.2, 4.6, 2.3, '#a8764c'); ell(c, x - 0.2, y - 5.4, 4, 1.9, '#f0cc92'); for (const q of [2.8, 1.5]) { c.strokeStyle = '#bb8856'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(x - 0.2, y - 5.4, q, q * 0.46, 0, 0, TAU); c.stroke(); } }
  function gLog(c, x, y, R) { ell(c, x + 3, y + 2.4, 14, 3.4, SH + '.3)', 0.08); limb(c, [[x - 12, y - 2.6, 6.4], [x, y - 1.6, 6.6], [x + 11, y, 6.4]], BARK.oak, R, { sparse: 5 }); ell(c, x + 11.4, y, 2.1, 3.3, '#a8764c', 0.08); ell(c, x + 11.2, y, 1.6, 2.7, '#f0cc92', 0.08); c.strokeStyle = '#bb8856'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(x + 11.2, y, 0.8, 1.4, 0.08, 0, TAU); c.stroke(); gMoss(c, x - 4, y - 4, 4, ['#2f6a3c', '#5f9e40', '#b4da62'], R); toadstool(c, x + 4, y - 3.4, 0.6, '#d98e58', '#ffd79a', false); }
  const LIT = { leaf: ['#8a9a3e', '#c08a3e', '#6f8a3a'], larch: ['#e39248', '#c56a35', '#f3b24e'], gold: ['#f4d463', '#dcb040', '#c98a3a'], petal: ['#fbc9d8', '#fff0f3', '#eda3c0'], needle: ['#8a6444', '#a5784a', '#6e5444'], frond: ['#b0a060', '#8a9a50', '#c9b070'] };
  const BLOOMS = [['#ffffff', '#ffc52e'], ['#ffd84a', '#e8812a'], ['#ff9ec4', '#fff0b0'], ['#8fb4ff', '#fff0b0'], ['#ff7a62', '#5a2a40'], ['#cda6f6', '#ffe27a']];
  function flora(cv, cx, cy) {
    const c = cv.getContext('2d'); c.setTransform(CH_RES, 0, 0, CH_RES, -cx * CH * TILE * CH_RES, -cy * CH * TILE * CH_RES);
    sunlight(c, cx, cy); if (!turf) buildTurf();
    const okG = new Set([G.GRASS, G.FOREST, G.MARSH, G.SAND, G.SNOW]);
    const pool = (px, py) => (W.falls || []).some(([fx, fy]) => Math.abs(px - fx * TILE - 16) < 92 && py > (fy + 0.7) * TILE && py < (fy + 4.7) * TILE);
    const clear = (px, py, g) => { for (const [dx, dy] of [[0, 1], [-6, 0], [6, 0], [0, -8]]) { const x = Math.floor((px + dx) / TILE), y = Math.floor((py + dy) / TILE); if (gAt(x, y) !== g || faceAt(x, y) || stepAt(x, y)) return false; } return !pool(px, py); };
    const todo = [];
    for (let y = cy * CH - 1; y <= (cy + 1) * CH; y++) for (let x = cx * CH - 1; x <= (cx + 1) * CH; x++) {
      if (!inMap(x, y)) continue;
      const i = ti(x, y), g = W.ground[i], b = W.biome[i], o = W.obj[i];
      if (y >= OVER_H && b !== B.SKY && !lvZone(x, y)) continue;
      const R = mulberry(Math.floor(hash2(x, y, 301) * 1e9)), px = x * TILE, py = y * TILE;
      const hiE = lvOf(x + 1, y) < lvOf(x, y) ? px + 21 : 1e9, hiW = lvOf(x - 1, y) !== lvOf(x, y) && !faceAt(x - 1, y) ? px + 11 : -1e9; // nothing grows on the rock rims
      const put = (fn, n = 1) => { for (let k = 0; k < n; k++) { const X = px + R() * TILE, Y = py + R() * TILE, r = R; if (X > hiW && X < hiE && clear(X, Y, g)) { const sd = R() * 1e9; todo.push([Y + 7, () => fn(X, Y, mulberry(sd))]); } else R(); } }; // drawn a little late, so blades in front do not bury them
      if ((g === G.DEEP || g === G.SHALLOW) && y < OVER_H) { // lily pads gather in still corners; the coast and the moving pools have none
        if (b === B.COAST || b === B.SNOW || b === B.SAND) continue;
        const v = vnoise(x * 0.4, y * 0.4, 311), dn = b === B.WET || b === B.DEEP ? 0.52 : 0.68; if (v > dn && !o) { const n = 1 + Math.floor((v - dn) * 9); for (let k = 0; k < n; k++) { const X = px + 6 + R() * 20, Y = py + 7 + R() * 18, r = 3.4 + R() * 3.4, a = R() * TAU, fl = R() < 0.22 && r > 4.6; if (clear(X, Y, g)) todo.push([Y, () => gLily(c, X, Y, r, a, fl)]); } }
        continue;
      }
      if (g === G.TIDE) { if (vnoise(x * 0.35, y * 0.35, 317) > 0.6 && R() < 0.5) { const X = px + 6 + R() * 20, Y = py + 14 + R() * 14, n = 3 + Math.floor(R() * 3), hue = R() < 0.5; todo.push([Y, () => { for (let k = 0; k < n; k++) { const dx = (k - n / 2) * 3; for (const [w, col, o_] of [[2.4, 'rgba(60,50,60,.22)', 1], [2, hue ? '#4f7a4a' : '#8a4a52', 0], [0.7, hue ? '#9cc077' : '#d98a80', -0.4]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(X + dx * 0.4 + o_, Y + o_); c.bezierCurveTo(X + dx + 3 + o_, Y - 5 + o_, X + dx - 4 + o_, Y - 9 + o_, X + dx * 1.6 + o_, Y - 13 - (k % 2) * 3 + o_); c.stroke(); } } }]); } continue; }
      if (!okG.has(g) || faceAt(x, y)) continue;
      if (g === G.GRASS || g === G.FOREST || g === G.MARSH) { // turf, thick where it is lush, thinner on the shore
        const set = turf[g === G.FOREST ? 'forest' : g === G.MARSH ? 'marsh' : b === B.COAST ? 'coast' : b === B.SKY ? 'sky' : 'grass'], n = Math.round((g === G.GRASS ? (b === B.COAST ? 7 : 14) : 9) * TreeArt.turf * Math.min(1, Perf.quality + 0.15));
        const L = lvOf(x, y), rimE = lvOf(x + 1, y) < L ? 15 : 0, rimW = lvOf(x - 1, y) !== L && !faceAt(x - 1, y) ? 13 : 0, solid = o === O.WALL || o === O.HEDGE, // rock rims of high ground stay in view
          edge = gAt(x, y - 1) !== g ? 2 : 0;
        for (let k = 0; k < n && !solid; k++) { const X = px + rimW + R() * (TILE - rimW - rimE), Y = py + edge + R() * (TILE - 1 - edge), l = sunAt(X, Y) + (R() - 0.5) * 0.24, q = R(); if (!stepAt(x, y) && !pool(X, Y)) todo.push([Y, null, set[l < 0.22 ? 0 : l < 0.5 ? 1 : l < 0.74 ? 2 : 3][Math.floor(q * TURF_N)], X, 0.82 + R() * 0.42]); }
      }
      if ((g === G.GRASS || g === G.FOREST) && b !== B.SKY && b !== B.COAST && !o && R() < 0.035 && !W.props.some((p) => Math.abs(p.x - px - 16) < 64 && Math.abs(p.y - py - 16) < 64) && !W.pickups.some((p) => Math.abs(p.x - px - 16) < 34 && Math.abs(p.y - py - 16) < 34)) { const q = R(); put((X, Y, r) => (q < 0.5 ? gSapling(c, X, Y, 0.9 + r() * 0.35) : q < 0.78 ? gStump(c, X, Y) : gLog(c, X, Y, r))); }
      const f1 = vnoise(x * 0.27, y * 0.27, 303), f2 = vnoise(x * 0.21, y * 0.21, 304), f3 = vnoise(x * 0.33, y * 0.33, 305);
      if (o === O.TREE || o === O.PINE || o === O.MANGROVE) { // what a tree drops lies round its foot
        const sp = spriteAt(x, y), lt = sp && sp.litter, C_ = LIT[lt === 'apple' ? 'leaf' : lt];
        if (C_) for (let k = 0, n = lt === 'petal' ? 26 : lt === 'larch' || lt === 'gold' ? 20 : 9; k < n; k++) { const a = R() * TAU, r = 8 + R() * 22, X = px + 18 + Math.cos(a) * r, Y = py + 29 + Math.sin(a) * r * 0.5, sd = R() * 1e9; if (clear(X, Y, g)) todo.push([Y - 40, () => gLeaf(c, X, Y, C_[k % 3], mulberry(sd))]); }
        if (lt === 'apple') for (let k = 0; k < 3; k++) { const X = px + 4 + R() * 30, Y = py + 31 + R() * 6; if (clear(X, Y, g)) todo.push([Y, () => { ell(c, X + 0.8, Y + 0.8, 2, 1.1, SH + '.3)'); berries(c, [[X, Y]], 1.9, '#ea4436'); }]); }
        if (g === G.FOREST && R() < 0.3) put((X, Y, r) => { toadstool(c, X, Y, 0.9 + r() * 0.3, r() < 0.5 ? '#d8493c' : '#b9773e', '#ffb58a', r() < 0.6); toadstool(c, X + 4.5, Y + 1.4, 0.65, '#d8493c'); });
      }
      if (o === O.WALL || o === O.HEDGE || o === O.BRAMBLE || o === O.GATE || o === O.ROCK) continue;
      if (g === G.GRASS) {
        const sky = b === B.SKY, C_ = sky ? TUFT_C.sky : TUFT_C.grass;
        if (R() < 0.35) put((X, Y, r) => gTuft(c, X, Y, 0.75 + r() * 0.4, C_, r));
        if (f1 > 0.62) { const pal = BLOOMS[Math.floor(vnoise(x * 0.11, y * 0.11, 306) * 11.9) % 6]; put((X, Y, r) => { line(c, X, Y + 3.4, X, Y, '#4f9a3a', 0.9); ell(c, X + 1.5, Y + 2.8, 1.5, 0.7, '#5fae4a', -0.5); flower(c, X, Y - 0.6, 1.9 + r() * 0.9, pal[0], pal[1], 5 + Math.floor(r() * 2)); }, 1 + Math.floor((f1 - 0.62) * 11)); }
        else if (f1 < 0.27 && R() < 0.55) put((X, Y, r) => gClover(c, X, Y, r));
        if (R() < 0.025) put((X, Y) => { toadstool(c, X, Y, 0.85, '#e8d2a8', '#fff6dc', false); toadstool(c, X + 4, Y + 1.5, 0.6, '#e8d2a8', '#fff6dc', false); });
      } else if (g === G.FOREST) {
        if (R() < 0.35) put((X, Y, r) => gTuft(c, X, Y, 0.75 + r() * 0.4, TUFT_C.forest, r));
        if (f1 > 0.6 && R() < 0.7) put((X, Y, r) => gMoss(c, X, Y, 4 + r() * 4, ['#1f5140', '#3f7f50', '#74ae60'], r));
        if (f2 > 0.66) put((X, Y, r) => { gTuft(c, X, Y + 2, 0.55, TUFT_C.forest, r); for (let k = 0; k < 3; k++) { const dx = (k - 1) * 2.4; ell(c, X + dx + 0.3, Y - 4 - (k === 1 ? 2 : 0) + 0.5, 1.4, 1.3, '#4a48a8'); ell(c, X + dx, Y - 4 - (k === 1 ? 2 : 0), 1.1, 1, '#9aa4f6'); } }, 1 + Math.floor((f2 - 0.62) * 6)); // bluebells
        else if (f2 < 0.3 && R() < 0.5) put((X, Y) => gFern(c, X, Y, TUFT_C.forest));
        if (f3 > 0.55) put((X, Y, r) => gLeaf(c, X, Y, ['#a5683e', '#c98a3a', '#7d5a3e', '#b4552f'][Math.floor(r() * 4)], r), 2);
        if (R() < 0.05) put((X, Y, r) => { for (let k = 0; k < 3; k++) toadstool(c, X + (k - 1) * 4.4, Y + (k === 1 ? 1.5 : 0), 0.6 + r() * 0.4, k % 2 ? '#d8493c' : '#c8743a', '#ffb58a', k % 2 === 1); });
        if (R() < 0.04) put((X, Y) => { line(c, X + 0.7, Y + 0.9, X + 10.7, Y - 1.6, SH + '.25)', 1.8); line(c, X, Y, X + 10, Y - 2.6, '#7a5644', 1.7); line(c, X, Y - 0.4, X + 9, Y - 2.8, '#b98c6c', 0.6); line(c, X + 5, Y - 1.4, X + 7, Y - 5, '#7a5644', 1); });
      } else if (g === G.MARSH) {
        if (R() < 0.4) put((X, Y, r) => gTuft(c, X, Y, 0.85 + r() * 0.5, TUFT_C.marsh, r));
        if (f1 > 0.6 && R() < 0.6) put((X, Y, r) => gMoss(c, X, Y, 4 + r() * 4, ['#3f6450', '#6b945e', '#a5c478'], r));
        if (f2 > 0.64) put((X, Y, r) => { line(c, X, Y + 3, X, Y, '#5f8a58', 0.8); flower(c, X, Y, 1.7 + r() * 0.6, b === B.DEEP ? '#c9b4f6' : '#fdf6ea', '#e8b83e', 5); }, 1 + Math.floor((f2 - 0.6) * 7));
        if (R() < (b === B.DEEP ? 0.06 : 0.025)) put((X, Y) => { const q = b === B.DEEP; if (q) circ(c, X, Y - 3, 7, 'rgba(140,255,214,.13)'); toadstool(c, X, Y, 0.95, q ? '#57c9b4' : '#b9773e', '#d8fff0', false); toadstool(c, X + 4, Y + 1.4, 0.65, q ? '#57c9b4' : '#b9773e', '#d8fff0', false); });
      } else if (g === G.SAND) {
        const co = b === B.COAST;
        if (R() < (co ? 0.16 : 0.07)) put((X, Y, r) => gTuft(c, X, Y, 0.85 + r() * 0.4, co ? TUFT_C.coast : TUFT_C.sand, r));
        if (f1 > 0.7 && R() < 0.5) put((X, Y, r) => { for (let k = 0; k < 5; k++) { const a = k * 1.256 + r(); ell(c, X + Math.cos(a) * 2.2 + 0.4, Y + Math.sin(a) * 1.4 + 0.6, 2, 1.1, 'rgba(110,60,50,.3)', a); ell(c, X + Math.cos(a) * 2.2, Y + Math.sin(a) * 1.4, 1.9, 1, Math.cos(a) < 0.2 ? '#a8cf94' : '#5f9a7c', a); } flower(c, X, Y - 0.8, 1.7, co ? '#fff0f6' : '#ff8fb4', '#ffd23e'); }); // little succulents in bloom
      } else if (g === G.SNOW) {
        if (R() < 0.06) put((X, Y, r) => { ell(c, X, Y + 0.6, 5, 1.8, 'rgba(120,150,200,.3)'); gTuft(c, X, Y, 0.7 + r() * 0.35, TUFT_C.snow, r); });
        if (f2 > 0.72 && R() < 0.45) put((X, Y) => { for (const dx of [-2.5, 0.5, 3]) { line(c, X + dx, Y + 1, X + dx + 0.5, Y - 4, '#6f9a80', 0.9); ell(c, X + dx + 1.1, Y - 3.6, 1.1, 1.6, '#8fa6d4', 0.3); ell(c, X + dx + 0.8, Y - 3.9, 0.9, 1.4, '#ffffff', 0.3); } });
      }
    }
    todo.sort((a, b) => a[0] - b[0]); for (const t of todo) if (t[1]) t[1](); else c.drawImage(t[2], t[3] - 9 * t[4], t[0] - 13.5 * t[4], 18 * t[4], 16 * t[4]);
  }

  // ---------- Hooks ----------
  let hooked = false;
  function hook() { // levels.js is loaded after this file, so its painter can only be wrapped once the game starts
    if (hooked) return; hooked = true;
    const lf = lvFinish; lvFinish = function (cv, cx, cy) { lf(cv, cx, cy); flora(cv, cx, cy); };
  }
  const bs = buildSprites; buildSprites = function () { bs(); buildTrees(); hook(); queueMicrotask(mergeBio); };
  const dp = drawProp; drawProp = function (c, p) {
    if (p.kind !== 'oak' || !TreeArt.oak) return dp(c, p);
    const s = TreeArt.oak; c.drawImage(s.cv, p.x - s.ax, p.y + 4 - s.ay, s.w, s.h);
  };
  const dn = drawNode; drawNode = function (c, type, x, y, t) {
    const s = TreeArt.herb && ((type === 'sunpetal' && biomeAtPx(x, y) === B.FOREST && TreeArt.herb.shade) || TreeArt.herb[type] || (type !== 'sunpetal' && type !== 'resin' && TreeArt.herb.reed)); if (!s) return dn(c, type, x, y, t);
    c.save(); c.translate(x, y); c.transform(1, 0, type === 'resin' ? 0 : Math.sin(t * 1.7 + x) * 0.05, 1, 0, 0); c.drawImage(s.cv, -s.ax, -s.ay, s.w, s.h); c.restore();
    const k = Math.sin(t * 3 + x * 0.1); if (k > 0.8) { const r = (k - 0.8) * 16; line(c, x + 7 - r, y - 20, x + 7 + r, y - 20, '#fff', 0.9); line(c, x + 7, y - 20 - r, x + 7, y - 20 + r, '#fff', 0.9); }
  };
  // a loose herb (from cut grass or a boar) matches the land it falls in; mountain.js does the same for the snow
  const dd = drawDrop; drawDrop = function (c, type, x, y, t) {
    const b = type === 'sunpetal' ? biomeAtPx(x, y) : -1; if (b !== B.FOREST && b !== B.COAST) return dd(c, type, x, y, t);
    const by = y - 6 - Math.abs(Math.sin(t * 4)) * 3; shadow(c, x, y, 5, 2, 0.2); line(c, x + 0.6, by + 6, x, by, '#2b6d4d', 1.6); ell(c, x + 3, by + 4.6, 3.2, 1.4, '#4c9a58', -0.5);
    if (b === B.FOREST) return flower(c, x, by - 1, 5.6, '#f6f5ff', '#ffc93a', 3, 0.9);
    for (let k = 0; k < 13; k++) { const a = k * 2.4, q = Math.sqrt(k / 13) * 4.4; circ(c, x + Math.cos(a) * q + 0.3, by - 1 + Math.sin(a) * q * 0.85 + 0.5, 1.7, '#a83a72'); circ(c, x + Math.cos(a) * q, by - 1 + Math.sin(a) * q * 0.85, 1.45, Math.cos(a) + Math.sin(a) < 0.2 ? '#ffb3cf' : '#ee76a6'); } circ(c, x - 1.4, by - 2.6, 0.7, '#fff0f6'); // sea thrift
  };
  // one pine resin was placed where levels.js later digs a waterfall pond: it stands on the south bank instead. Same id, so old saves still know it
  const gw = genWorld; genWorld = function () { gw(); const p = W.pickups.find((q) => q.id === 'resin6'); if (p && Math.floor(p.x / TILE) === 11 && Math.floor(p.y / TILE) === 17) { p.x = 13.4 * TILE; p.y = 21.5 * TILE; } };
  if (typeof SAGA_PROP !== 'undefined') {
    const cols = ['#ff7f9c', '#ffb14a', '#b98cff', '#58d6c9', '#ffd23e', '#ff9ec4'];
    SAGA_PROP.coral = function (c, p, x, y, t) {
      if (!TreeArt.coral) return; const k = p.v % 18, sh = Math.floor(p.v / 2) % 3, s = TreeArt.coral[k + '/' + sh] || (TreeArt.coral[k + '/' + sh] = coralSprite(sh, cols[p.v % 6], 300 + k));
      if (sh !== 2) return c.drawImage(s.cv, x - s.ax, y + 1 - s.ay, s.w, s.h);
      c.save(); c.translate(x, y + 1); c.transform(1, 0, Math.sin(t * 1.5 + p.v) * 0.06, 1, 0, 0); c.drawImage(s.cv, -s.ax, -s.ay, s.w, s.h); c.restore();
    };
    SAGA_PROP.anemone = function (c, p, x, y, t) {
      const F = [['#8a2f66', '#ff7f9c', '#ffd0d8'], ['#5a3aa0', '#b98cff', '#ecdcff'], ['#1f7a86', '#58d6c9', '#d0fff4'], ['#a84a30', '#ffb14a', '#ffecc0']][p.v % 4];
      ell(c, x + 2, y + 0.5, 8, 3, SH + '.24)'); ell(c, x + 0.4, y - 2, 6, 4, F[0]); ell(c, x - 0.6, y - 3, 4.8, 3, F[1]);
      for (let r = 0; r < 2; r++) for (let i = -4 + r; i <= 4 - r; i++) { const sw = Math.sin(t * 2.2 + i * 0.8 + p.v + r) * 2.2, X = x + i * (2.4 - r * 0.3) + sw, Y = y - (r ? 9 : 13) - (4 - Math.abs(i)) * 0.8; c.lineCap = 'round'; c.strokeStyle = r ? F[1] : F[0]; c.lineWidth = 2; c.beginPath(); c.moveTo(x + i * 1.1, y - 3); c.quadraticCurveTo(x + i * 2, y - 7, X, Y); c.stroke(); circ(c, X, Y, 1.3, i < 2 ? F[2] : F[1]); }
    };
  }
  TreeArt.build = buildTrees; TreeArt.flora = flora;
}
