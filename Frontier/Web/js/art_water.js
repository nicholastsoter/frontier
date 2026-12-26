'use strict';
/* art_water.js: the sea, the beach and every pond, stream and pool.
   Still parts are painted into the cached ground chunks (after lvFinish and the turf of art_trees.js, so water always ends on top).
   The tide is a small see-through sheet per chunk, redrawn only as the level creeps; waves, surf and glints are a few strokes per frame.
   Nothing here changes which tiles are water or when the tide is too deep: it only reads W.ground, W.tideD and Saga.level. */
const WaterArt = { keepGlints: false, sheets: new Map(), fresh: new Map(), spr: null, stats: {} };
{
  const N = 512, ND = 65; // chunk pixels, and nodes (one every 4 world pixels)
  const sm = (a, b, v) => { v = (v - a) / (b - a); v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const isW = (g) => g === G.SHALLOW || g === G.DEEP, isS = (g) => g === G.SEA || g === G.TIDE;
  const FAR = new Set([B.SKY, B.VAULT, B.HOLLOW]); // style_sky.js paints these lands itself
  const cl = (x, y) => ti(clamp(x, 0, MAP_W - 1), clamp(y, 0, MAP_H - 1));
  const gC = (x, y) => W.ground[cl(x, y)], bC = (x, y) => W.biome[cl(x, y)];

  // ---------- Noise ----------
  const vn = (x, y, s) => vnoise(x, y, s);
  const GR = new Float32Array(65536), WO = new Float32Array(65536), WI = new Float32Array(65536), WL = new Float32Array(65536); // grain; cracks (distance to the nearest crack), stone tint and stone light
  (() => {
    const R = mulberry(77), pt = [], n = 9, q = 256 / n;
    for (let i = 0; i < 65536; i++) GR[i] = R();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pt.push([(i + 0.12 + R() * 0.76) * q, (j + 0.12 + R() * 0.76) * q, R()]);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const ci = Math.floor(x / q), cj = Math.floor(y / q); let a = 1e9, b = 1e9, id = 0, lx = 0, ly = 0;
      for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) {
        const p = pt[((j + n) % n) * n + ((i + n) % n)], dx = x - p[0] - Math.floor(i / n) * 256, dy = y - p[1] - Math.floor(j / n) * 256, d = Math.sqrt(dx * dx + dy * dy);
        if (d < a) { b = a; a = d; id = p[2]; lx = dx; ly = dy; } else if (d < b) b = d;
      }
      const k = y * 256 + x; WO[k] = b - a; WI[k] = id; WL[k] = -(lx + ly) / q;
    }
  })();
  /** The network of light that ripples throw on a shallow bed: a tile for a moving pattern. */
  let cauCv = null;
  const caustic = () => {
    if (cauCv) return cauCv;
    cauCv = document.createElement('canvas'); cauCv.width = cauCv.height = 256; const c = cauCv.getContext('2d'), im = c.createImageData(256, 256), d = im.data;
    for (let i = 0; i < 65536; i++) { const v = Math.max(0, 1 - WO[i] / 5); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = v * v * 235; }
    c.putImageData(im, 0, 0); return cauCv;
  };

  /** Sea foam: torn lace with holes of every size, thick in some places and gone in others. */
  let foamCv = null;
  const foamTex = () => {
    if (foamCv) return foamCv; foamCv = document.createElement('canvas'); foamCv.width = foamCv.height = 256; const c = foamCv.getContext('2d'), im = c.createImageData(256, 256), d = im.data;
    const tn = (x, y, p, sd) => { const u = x / 256, v = y / 256, a = vnoise(u * p, v * p, sd), b = vnoise(u * p - p, v * p, sd), e = vnoise(u * p, v * p - p, sd), f = vnoise(u * p - p, v * p - p, sd); return lerp(lerp(a, b, u), lerp(e, f, u), v); }; // noise that meets itself at the edges
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const n = tn(x, y, 7, 31), sx = Math.round(x + (tn(x, y, 16, 32) - 0.5) * 34) & 255, sy = Math.round(y + (tn(x, y, 16, 33) - 0.5) * 34) & 255, th = 13 * sm(0.36, 0.72, n), v = th > 0.3 ? sm(th, th * 0.45, WO[sy * 256 + sx]) : 0, i = (y * 256 + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 240 * v; }
    c.putImageData(im, 0, 0); return foamCv;
  };

  // ---------- Smooth fields over the tile grid ----------
  /** A value per tile turned into a smooth surface (quadratic spline), sampled every 4 pixels. Same everywhere, so chunks join. */
  function nodes(cx, cy, fn, ox = 0, oy = 0) {
    const M = 4, L = CH + M * 2, lat = new Float32Array(L * L), out = new Float32Array(ND * ND);
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) lat[y * L + x] = fn(cx * CH + x - M, cy * CH + y - M);
    for (let j = 0; j < ND; j++) {
      const v = (j * 4 + oy) / TILE - 0.5 + M, y0 = Math.round(v), b = v - y0, wy = [0.5 * (0.5 - b) * (0.5 - b), 0.75 - b * b, 0.5 * (0.5 + b) * (0.5 + b)];
      for (let i = 0; i < ND; i++) {
        const u = (i * 4 + ox) / TILE - 0.5 + M, x0 = Math.round(u), a = u - x0, w0 = 0.5 * (0.5 - a) * (0.5 - a), w1 = 0.75 - a * a, w2 = 0.5 * (0.5 + a) * (0.5 + a);
        let s = 0; for (let k = 0; k < 3; k++) { const r = (y0 - 1 + k) * L + x0; s += wy[k] * (w0 * lat[r - 1] + w1 * lat[r] + w2 * lat[r + 1]); }
        out[j * ND + i] = s;
      }
    }
    return out;
  }
  const at = (px, py, fn) => { // the same surface at one world point
    const u = px / TILE - 0.5, v = py / TILE - 0.5, x0 = Math.round(u), y0 = Math.round(v), a = u - x0, b = v - y0, wx = [0.5 * (0.5 - a) ** 2, 0.75 - a * a, 0.5 * (0.5 + a) ** 2], wy = [0.5 * (0.5 - b) ** 2, 0.75 - b * b, 0.5 * (0.5 + b) ** 2];
    let s = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) s += wx[i] * wy[j] * fn(x0 - 1 + i, y0 - 1 + j); return s;
  };
  const nmap = (cx, cy, fn) => { const o = new Float32Array(ND * ND), X = cx * CH * TILE, Y = cy * CH * TILE; for (let j = 0; j < ND; j++) for (let i = 0; i < ND; i++) o[j * ND + i] = fn(X + i * 4, Y + j * 4, j * ND + i); return o; };
  const bufs = Array.from({ length: 8 }, () => null);
  function up(src, slot, n = N) { // nodes to pixels
    if (!bufs[slot]) bufs[slot] = new Float32Array(N * N);
    const o = bufs[slot], k = n / 64;
    for (let y = 0; y < n; y++) {
      const v = (y + 0.5) / k, j = v | 0, b = v - j, r = j * ND, r2 = r + ND;
      for (let i = 0, p = y * n; i < 64; i++) {
        const A = src[r + i] + (src[r2 + i] - src[r + i]) * b, Bq = src[r + i + 1] + (src[r2 + i + 1] - src[r + i + 1]) * b, st = (Bq - A) / k; let q = A + st * 0.5;
        for (let m = 0; m < k; m++) { o[p++] = q; q += st; }
      }
    }
    return o;
  }
  const rampOf = (st) => { const o = new Float32Array(256 * 3), s = st.map(([t, h]) => [t, hex(h)]); for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < s.length - 2 && t > s[k + 1][0]) k++; const f = clamp((t - s[k][0]) / (s[k + 1][0] - s[k][0]), 0, 1); for (let m = 0; m < 3; m++) o[i * 3 + m] = lerp(s[k][1][m], s[k + 1][1][m], f); } return o; };

  let scr = null;
  const scratch = () => { if (!scr) { scr = document.createElement('canvas'); scr.width = scr.height = N; } return scr; };
  const tileSet = (c, cx, cy) => c.setTransform(CH_RES, 0, 0, CH_RES, -cx * CH * TILE * CH_RES, -cy * CH * TILE * CH_RES);
  const some = (cx, cy, r, fn) => { for (let y = cy * CH - r; y < (cy + 1) * CH + r; y++) for (let x = cx * CH - r; x < (cx + 1) * CH + r; x++) if (inMap(x, y) && fn(x, y)) return true; return false; };

  // =====================================================================
  //  Small things that lie about: drawn once into sprites
  // =====================================================================
  const SHD = 'rgba(44,38,92,';
  const spline = (c, p, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length - 2; i += 2) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); c.lineTo(p[p.length - 2], p[p.length - 1]); c.stroke(); };
  const blade = (c, x, y, h, lean, w, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w * 0.3 + lean * 0.3, y - h * 0.6, x + lean, y - h); c.quadraticCurveTo(x + w * 0.6 + lean * 0.3, y - h * 0.5, x + w / 2, y); c.fill(); };
  const TUFT = { grass: ['#3a7f3a', '#74bb42', '#d3f078'], forest: ['#1c5044', '#3c8558', '#90c26e'], marsh: ['#335746', '#66925a', '#bcd486'], coast: ['#5a8648', '#a0c058', '#eeec9c'], dune: ['#85803f', '#bdb35c', '#f3e9a4'], oasis: ['#3f7f48', '#7db84e', '#dcec84'], snow: ['#8ba4c4', '#cddcec', '#ffffff'] };
  function tuft(c, C_, R, s) { ell(c, 1.5, 0.4, 6 * s, 1.8 * s, SHD + '.2)'); for (let k = 0; k < 9; k++) { const x = (k - 4) * 1.15 * s + (R() - 0.5), h = (5 + R() * 6 - Math.abs(k - 4) * 0.5) * s, l = (k - 4) * 1.1 * s + (R() - 0.3) * 2; blade(c, x, 0.6 + (k % 3) * 0.5, h, l, 1.9 * s, C_[k % 3 === 0 ? 0 : 1]); if (k % 3) line(c, x + l * 0.45, 0.6 - h * 0.62, x + l * 0.95, 0.9 - h, C_[2], 0.8 * s); } }
  function facet(c, x, y, r, P_, R, hh = 0.8) { // a stone in planes: lit top, mid left, dark right
    const h = r * hh, j = () => (R() - 0.5) * r * 0.24, a = [x - r + j(), y - h * 0.35], b = [x - r * 0.5 + j(), y - h], d = [x + r * 0.35 + j(), y - h * 0.95], e = [x + r, y - h * 0.3 + j()], f = [x + r * 0.7, y + r * 0.3], g = [x - r * 0.7, y + r * 0.32], m = [x + j(), y - h * 0.32];
    poly(c, [...a, ...b, ...d, ...e, ...f, ...g], P_[2]); poly(c, [...a, ...b, ...m, ...g], P_[1]); poly(c, [...b, ...d, ...e, ...m], P_[0]); poly(c, [...m, ...e, ...f], P_[3]);
    line(c, b[0], b[1] + 0.3, lerp(b[0], d[0], 0.7), lerp(b[1], d[1], 0.7) + 0.3, P_[4], Math.max(0.5, r * 0.11)); line(c, b[0], b[1], m[0], m[1], P_[4], Math.max(0.3, r * 0.05));
  }
  const RK = { sea: ['#b9b2a8', '#8b8590', '#6a6680', '#454463', '#f2ead8'], wet: ['#9fb0a2', '#73877f', '#546a6a', '#374b56', '#dfeadb'], pale: ['#d9d2c4', '#aba49e', '#857f8c', '#5d5a74', '#fffaf0'], grey: ['#c9c6dc', '#9490b2', '#726e96', '#4d4873', '#f1f0fa'], red: ['#eec08e', '#cc8f64', '#a9694a', '#7e412e', '#ffe9c4'], ice: ['#eef6fd', '#b9cbe2', '#8ea6c6', '#5f7aa2', '#ffffff'] };
  const CORAL = [['#8f2f57', '#f0637f', '#ffc0c0'], ['#a8492a', '#fb9a42', '#ffe0a0'], ['#54379a', '#a884f2', '#e4d4ff'], ['#17737c', '#43c8bf', '#c4fbee'], ['#a07416', '#f4c83c', '#fff2b0'], ['#8e3a86', '#ee86c6', '#ffd6ee']];
  function star(c, r, C_, rot) { c.save(); c.scale(1, 0.82); c.rotate(rot); const arm = (g, col, o) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, q = (i % 2 ? r * 0.4 : r) * g; if (i % 2) c.quadraticCurveTo(Math.cos(a - 0.16) * q * 1.3 + o, Math.sin(a - 0.16) * q * 1.3 + o, Math.cos(a) * q + o, Math.sin(a) * q + o); else c.lineTo(Math.cos(a) * q + o, Math.sin(a) * q + o); } c.closePath(); c.fill(); }; arm(1.08, SHD + '.3)', 0.9); arm(1.05, C_[0], 0); arm(0.88, C_[1], -0.2); for (let i = 0; i < 5; i++) for (let k = 1; k < 4; k++) circ(c, Math.cos(i * TAU / 5) * r * k * 0.22, Math.sin(i * TAU / 5) * r * k * 0.22, 0.55, C_[2]); c.restore(); }
  function scallop(c, r, col, dk, rot) { c.save(); c.rotate(rot); ell(c, 0.8, 0.8, r, r * 0.85, SHD + '.28)'); c.fillStyle = dk; c.beginPath(); c.moveTo(0, r * 0.8); for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.08 + i * 0.14); c.lineTo(Math.cos(a) * r * (i % 2 ? 1.06 : 0.98), Math.sin(a) * r); } c.closePath(); c.fill(); for (let i = -2; i <= 2; i++) line(c, i * 0.25, r * 0.55, i * r * 0.36, -r * 0.72 + Math.abs(i) * 0.4, col, r * 0.26); ell(c, 0, r * 0.75, r * 0.4, r * 0.2, dk); c.restore(); }
  function whelk(c, s, col, dk) { ell(c, 1, 1, 4.6 * s, 2 * s, SHD + '.28)', 0.3); poly(c, [-5 * s, 1.6 * s, -1 * s, -2 * s, 3 * s, -1.6 * s, 4 * s, 1 * s, 1 * s, 2 * s], dk); poly(c, [-5 * s, 1.6 * s, -1 * s, -2 * s, 3 * s, -1.6 * s, 2 * s, 0.4 * s], col); for (let i = 0; i < 3; i++) line(c, (-2.6 + i * 1.8) * s, (-0.6 - i * 0.4) * s, (-1.8 + i * 1.9) * s, 1.4 * s, dk, 0.6); ell(c, 2.6 * s, 0.6 * s, 1.3 * s, 0.8 * s, '#8a4a4a', 0.4); }
  function weed(c, R, C_, n, len) { for (let k = 0; k < n; k++) { const a = -2.6 + (k / n) * 2.4 + R() * 0.3, p = [0, 0]; let x = 0, y = 0, d = a; for (let i = 0; i < 5; i++) { d += (R() - 0.5) * 1.1; x += Math.cos(d) * len / 5; y += Math.sin(d) * len / 5 * 0.7; p.push(x, y); } spline(c, p.map((v, i) => v + 0.9), SHD + '.25)', 2.6); spline(c, p, C_[0], 2.7); spline(c, p.map((v) => v - 0.35), C_[1], 1.5); spline(c, p.map((v) => v - 0.6), C_[2], 0.5); } }
  const WEED = [['#2f5a3c', '#5b8f4a', '#a8cf72'], ['#5a2a3a', '#99485a', '#e08c8c'], ['#5a4a22', '#94803a', '#d8c670']];
  function buildDecor() {
    const S_ = {}, add = (k, n, w, h, ax, ay, fn) => { S_[k] = Array.from({ length: n }, (_, v) => makeSprite(w, h, ax, ay, (c) => fn(c, mulberry(strHash(k) + v * 101), v))); };
    for (const k in TUFT) add('t_' + k, 5, 34, 24, 16, 19, (c, R) => tuft(c, TUFT[k], R, 0.85 + R() * 0.35));
    add('dune', 5, 46, 36, 21, 30, (c, R) => { ell(c, 4, 0.6, 13, 3.6, 'rgba(150,96,70,.3)'); ell(c, 0, 0, 10, 3, '#e2cb8e'); for (let k = 0; k < 19; k++) { const x = (R() - 0.5) * 13, h = 12 + R() * 14, l = x * 0.9 + (R() - 0.3) * 8; blade(c, x, (R() - 0.2) * 2, h, l, 1.9, TUFT.dune[k % 4 === 0 ? 0 : 1]); if (k % 2) line(c, x + l * 0.4, -h * 0.6, x + l * 0.95, -h * 0.97, TUFT.dune[2], 0.7); if (k % 6 === 0) ell(c, x + l, -h, 1.1, 2.8, '#d8b878', l * 0.06); } });
    add('star', 6, 24, 22, 12, 11, (c, R, v) => star(c, 6 + R() * 2.4, [CORAL[1], CORAL[0], ['#7a3a2a', '#d9674a', '#ffc49a'], CORAL[2], CORAL[1], CORAL[4]][v], R() * 6));
    add('shell', 8, 16, 14, 7, 7, (c, R, v) => scallop(c, 3 + R() * 1.4, ['#fff1e0', '#ffd9df', '#ffe7b8', '#e6dcf6'][v % 4], ['#c99a78', '#cf8296', '#cf9a4c', '#9384bc'][v % 4], (R() - 0.5) * 3));
    add('whelk', 4, 16, 12, 8, 6, (c, R, v) => { c.scale(v % 2 ? -1 : 1, 1); whelk(c, 0.8 + R() * 0.4, ['#fbe6cc', '#f3c9a0', '#efe4f0', '#ffe0c4'][v], ['#b98a64', '#a86a44', '#978bb0', '#c07f58'][v]); });
    add('dollar', 3, 16, 14, 8, 7, (c, R) => { const r = 4 + R(); ell(c, 0.9, 1, r, r * 0.82, SHD + '.28)'); ell(c, 0, 0, r, r * 0.84, '#bfae90'); ell(c, -0.3, -0.4, r * 0.92, r * 0.75, '#efe4cc'); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; ell(c, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.38, r * 0.3, 0.75, '#b9a37e', a); } circ(c, 0, 0, 0.6, '#9c8560'); });
    add('hole', 4, 24, 18, 11, 9, (c, R) => { ell(c, 0, 0, 3.6, 2.4, '#fbeec4'); ell(c, 0.4, 0.5, 3, 1.9, '#8a7450'); ell(c, 0.5, 0.6, 2.2, 1.3, '#3a2e34'); for (let k = 0; k < 16; k++) { const a = R() * TAU, r = 4.4 + R() * 5; ell(c, Math.cos(a) * r + 0.4, Math.sin(a) * r * 0.62 + 0.4, 0.95, 0.7, 'rgba(96,74,60,.4)'); ell(c, Math.cos(a) * r, Math.sin(a) * r * 0.62, 0.85, 0.65, '#e3cf9c'); } });
    add('weed', 9, 34, 26, 18, 18, (c, R, v) => weed(c, R, WEED[v % 3], 4 + Math.floor(R() * 3), 12 + R() * 6));
    add('wrack', 6, 46, 18, 23, 9, (c, R, v) => { for (let k = 0; k < 9; k++) { const x = -17 + k * 4 + R() * 3, y = (R() - 0.5) * 6, C_ = WEED[(v + (k % 4 === 0 ? 1 : 0)) % 3], p = [x, y, x + 3, y - 2 + R() * 3, x + 7, y + 1, x + 9 + R() * 4, y - 1 + R() * 3]; spline(c, p.map((q, i) => q + (i % 2 ? 1 : 0.6)), SHD + '.24)', 2.2); spline(c, p, C_[0], 2); spline(c, p.map((q, i) => (i % 2 ? q - 0.5 : q)), C_[1], 0.9); if (R() < 0.4) { circ(c, x + 4, y, 1.2, C_[1]); circ(c, x + 3.7, y - 0.4, 0.5, C_[2]); } } });
    add('drift', 4, 58, 24, 28, 14, (c, R, v) => { const L_ = 18 + R() * 6, a = (R() - 0.5) * 0.4; c.rotate(a); ell(c, 2, 3, L_ + 2, 3, 'rgba(110,70,80,.3)'); const p = [-L_, 1, -L_ * 0.4, -1.5, L_ * 0.3, 0.8, L_, -1.5]; spline(c, p, '#6e5a58', 6); spline(c, p.map((q, i) => (i % 2 ? q - 0.7 : q)), '#a8927e', 4.4); spline(c, p.map((q, i) => (i % 2 ? q - 1.9 : q)), '#e6d6bc', 1.4); for (let k = 0; k < 4; k++) line(c, -L_ * 0.8 + k * L_ * 0.42, 0.5 + (k % 2), -L_ * 0.8 + k * L_ * 0.42 + 6, 0.4, '#7c6660', 0.7); spline(c, [L_ * 0.2, 0, L_ * 0.35, -5, L_ * 0.55, -8], '#8f7a70', 2.6); spline(c, [L_ * 0.2, -0.6, L_ * 0.33, -5.4, L_ * 0.52, -8.4], '#d8c6aa', 0.9); if (v % 2) spline(c, [-L_ * 0.4, 0, -L_ * 0.55, 4, -L_ * 0.5, 7], '#8f7a70', 2.2); ell(c, -L_, 0.8, 1.6, 2.8, '#d8c09a'); ell(c, -L_, 0.8, 0.8, 1.6, '#9c8068'); });
    add('plank', 4, 46, 26, 23, 13, (c, R, v) => { c.rotate((R() - 0.5) * 1.1); const w = 15 + R() * 4, col = ['#9c7a5c', '#8a94a0', '#a88a60', '#7f9a98'][v], li = ['#cfae84', '#bcc8d0', '#dcc08e', '#b4cfc8'][v]; poly(c, [-w + 1, -2, w + 1, -2.4, w + 4, 1, w + 1, 4.6, -w + 1, 4.2], 'rgba(70,46,70,.3)'); poly(c, [-w, -3.4, w - 3, -3.6, w, -1, w - 2, 0.6, w + 2, 2.8, -w, 3], '#56423e'); poly(c, [-w, -3.4, w - 3, -3.6, w, -1, w - 2, 0.6, w + 1, 2, -w, 2], col); line(c, -w, -3, w - 4, -3.2, li, 0.9); line(c, -w + 3, -0.6, w - 5, -0.8, '#5f4a44', 0.6); line(c, -w + 9, 0.9, w - 8, 0.7, '#5f4a44', 0.5); for (const q of [-w + 2.4, w - 6]) { circ(c, q, -1.8, 0.8, '#4a3a4a'); circ(c, q, 1, 0.8, '#4a3a4a'); } if (v === 1) for (let k = 0; k < 6; k++) circ(c, -w + 6 + k * 1.7, 1.4 - (k % 2), 0.8, '#efe8d8'); });
    add('rope', 3, 42, 26, 21, 14, (c, R) => { for (const [d, col, w] of [[1, 'rgba(90,60,60,.3)', 3], [0, '#8a6a42', 2.9], [-0.4, '#d8b87c', 1.7]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k <= 60; k++) { const a = k * 0.3, r = 3.4 + k * 0.075, x = Math.cos(a) * r + d, y = Math.sin(a) * r * 0.6 + d; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.bezierCurveTo(12 + d, 8 + d, 14 + d, -4 + d, 19 + d, 2 + d); c.stroke(); } c.strokeStyle = '#8a6a42'; c.lineWidth = 0.5; for (let k = 0; k < 60; k += 2) { const a = k * 0.3, r = 3.4 + k * 0.075; c.beginPath(); c.moveTo(Math.cos(a) * r - 0.7, Math.sin(a) * r * 0.6 - 0.8); c.lineTo(Math.cos(a) * r + 0.7, Math.sin(a) * r * 0.6 + 0.6); c.stroke(); } });
    add('net', 3, 54, 34, 27, 19, (c, R, v) => { c.strokeStyle = 'rgba(80,62,64,.55)'; c.lineWidth = 0.8; for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(-15 + Math.abs(k), k * 2.2); c.quadraticCurveTo(0, k * 2.6 + 3, 15 - Math.abs(k) * 1.6, k * 2.1); c.stroke(); c.beginPath(); c.moveTo(k * 3.5, -9 + Math.abs(k)); c.quadraticCurveTo(k * 3.5 + 2, 1, k * 3.2, 10 - Math.abs(k)); c.stroke(); } const F = [['#1f7a6a', '#58c9a4', '#d6fff0'], ['#a8432e', '#f0764a', '#ffd6b0'], ['#2a6a92', '#63b4dc', '#e0f6ff']]; for (let k = 0; k < 4; k++) { const x = -13 + k * 8.6, y = 5 - Math.abs(k - 1.5) * 3 + R() * 3, C_ = F[(k + v) % 3], r = 3 + R(); ell(c, x + 1.4, y + 1.6, r, r * 0.6, SHD + '.32)'); circ(c, x, y, r, C_[0]); circ(c, x - 0.4, y - 0.4, r * 0.78, C_[1]); circ(c, x - r * 0.35, y - r * 0.4, r * 0.28, C_[2]); line(c, x - r * 0.8, y + 0.4, x + r * 0.8, y + 0.4, 'rgba(60,40,40,.45)', 0.7); } });
    add('urchin', 4, 20, 18, 10, 10, (c, R, v) => { const r = 3 + R(), C_ = [['#2e2148', '#5d4488', '#b7a0e8'], ['#4a1838', '#8a3460', '#ec9cc0']][v % 2]; ell(c, 1.4, 1.6, r * 1.7, r, SHD + '.26)'); for (let i = 0; i < 20; i++) { const a = i * TAU / 20 + R() * 0.2, q = r * (1.7 + R() * 0.5); line(c, 0, 0, Math.cos(a) * q, Math.sin(a) * q * 0.85, i % 3 && a > 2.6 && a < 5.2 ? C_[1] : C_[0], 0.8); } circ(c, 0, -0.3, r, C_[0]); circ(c, -0.5, -0.8, r * 0.68, C_[1]); circ(c, -1.1, -1.5, 0.8, C_[2]); });
    add('peb', 6, 32, 20, 16, 11, (c, R) => { for (let k = 0; k < 7; k++) { const x = (R() - 0.5) * 20, y = (R() - 0.5) * 9, r = 1.2 + R() * 2.4, C_ = [['#6a6680', '#a09ab0', '#e4e0ec'], ['#8c6a5a', '#c9a48a', '#f4dcc4'], ['#59706e', '#8caaa0', '#d6e8dc']][k % 3]; ell(c, x + r * 0.4, y + r * 0.45, r * 1.05, r * 0.7, SHD + '.26)'); ell(c, x, y, r, r * 0.74, C_[0]); ell(c, x - r * 0.12, y - r * 0.14, r * 0.8, r * 0.54, C_[1]); ell(c, x - r * 0.32, y - r * 0.32, r * 0.32, r * 0.18, C_[2]); } });
    add('mussel', 4, 36, 28, 18, 19, (c, R) => { ell(c, 3, 2.4, 13, 4.6, SHD + '.26)'); facet(c, 0, 0, 10.5, RK.sea, R, 0.62); for (let k = 0; k < 20; k++) { const x = -7 + R() * 14, y = -4 + R() * 7; if (Math.abs(x) + Math.abs(y) * 1.6 > 10) continue; ell(c, x + 0.3, y + 0.4, 1.8, 1, '#232845', R() * 2); ell(c, x, y, 1.4, 0.6, '#4f5d92', R() * 2); } for (let k = 0; k < 7; k++) { const x = -7 + R() * 9, y = -5 + R() * 3; circ(c, x, y, 1, '#f1eadc'); circ(c, x + 0.1, y + 0.1, 0.4, '#6a6470'); } ell(c, -6, 2.4, 4, 1.4, '#5f8f4a'); ell(c, 5, 3, 4, 1.3, '#4a7a44'); });
    // the garden: low corals no taller than a boot, so they never look like something to walk around
    add('cbush', 12, 30, 24, 14, 19, (c, R, v) => { const C_ = CORAL[v % 6]; ell(c, 2.4, 0.8, 9, 2.8, SHD + '.3)'); for (let k = 0; k < 9; k++) { const a = -2.75 + k * 0.29 + R() * 0.16, l = 7 + R() * 5, x = Math.cos(a) * l, y = Math.sin(a) * l * 0.95; line(c, 0, 0, x, y, C_[0], 3); } for (let k = 0; k < 9; k++) { const a = -2.7 + k * 0.28 + R() * 0.16, l = 6.4 + R() * 5, x = Math.cos(a) * l - 0.4, y = Math.sin(a) * l * 0.95 - 0.3; line(c, 0, -0.6, x, y, k > 6 ? C_[0] : C_[1], 1.9); circ(c, x, y, 1.5, k > 6 ? C_[1] : C_[1]); if (k < 7) circ(c, x - 0.4, y - 0.5, 0.8, C_[2]); } });
    add('cbrain', 6, 26, 20, 12, 14, (c, R, v) => { const C_ = CORAL[(v + 2) % 6], r = 6.4 + R() * 2; ell(c, 2.6, 1.4, r + 1.4, 3.2, SHD + '.3)'); ell(c, 0, -2, r, r * 0.7, C_[0]); ell(c, -0.7, -2.8, r * 0.88, r * 0.56, C_[1]); c.lineWidth = 0.8; c.strokeStyle = C_[0]; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 2.7 - 1, -6.5 + Math.abs(i) * 0.7); c.bezierCurveTo(i * 2.7 + 2.4, -4, i * 2.7 - 2.4, -2.4, i * 2.9 + 0.8, 1.6 - Math.abs(i) * 0.5); c.stroke(); } ell(c, -2.4, -4.8, r * 0.36, r * 0.17, C_[2], -0.3); });
    add('ctube', 8, 26, 26, 12, 21, (c, R, v) => { const C_ = CORAL[(v * 5 + 3) % 6]; ell(c, 2.6, 0.8, 8, 2.8, SHD + '.3)'); for (const [x, y, h] of [[-4, -1, 8], [3.6, -1.4, 10], [0, 0, 12.5], [-2.4, 1, 6], [5.4, 0.6, 6], [2, 1.6, 5]]) { const w = 1.9 + R() * 0.7, H = h * (0.8 + R() * 0.35); c.fillStyle = C_[0]; c.fillRect(x - w, y - H, w * 2, H); c.fillStyle = C_[1]; c.fillRect(x - w, y - H, w * 1.25, H); c.fillStyle = C_[2]; c.fillRect(x - w + 0.4, y - H + 1, 0.6, H - 2); ell(c, x, y, w, w * 0.5, C_[0]); ell(c, x, y - H, w + 0.4, w * 0.62, C_[2]); ell(c, x + 0.1, y - H + 0.1, w * 0.62, w * 0.34, C_[0]); } });
    add('cplate', 6, 34, 22, 16, 15, (c, R, v) => { const C_ = CORAL[(v + 3) % 6]; ell(c, 3, 2, 12, 3.6, SHD + '.3)'); for (const [x, y, r] of [[4, 0, 8], [-4, -1.5, 9], [1, -5, 7]]) { ell(c, x, y + 1.4, r, r * 0.42, C_[0]); ell(c, x, y, r, r * 0.42, C_[1]); ell(c, x - r * 0.25, y - r * 0.12, r * 0.55, r * 0.18, C_[2]); c.strokeStyle = C_[0]; c.globalAlpha = 0.5; c.lineWidth = 0.6; c.beginPath(); c.ellipse(x, y, r * 0.72, r * 0.28, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } });
    add('anem', 8, 22, 18, 11, 12, (c, R, v) => { const C_ = CORAL[(v * 2 + (v > 3 ? 1 : 0)) % 6]; ell(c, 1.6, 1.4, 6.4, 2.6, SHD + '.28)'); ell(c, 0, 0, 5, 3, C_[0]); for (let k = 0; k < 18; k++) { const a = k * TAU / 18, q = 5 + R() * 2.4, x = Math.cos(a) * q, y = Math.sin(a) * q * 0.62 - 1.6; line(c, Math.cos(a) * 1.6, Math.sin(a) - 1.2, x, y, a > 0.2 && a < 2 ? C_[0] : C_[1], 1.5); circ(c, x, y, 0.85, C_[2]); } ell(c, 0, -1.4, 2.1, 1.2, C_[0]); ell(c, 0.1, -1.3, 1.1, 0.6, '#3a1c3c'); });
    add('grassw', 6, 32, 30, 16, 25, (c, R, v) => { const C_ = v % 2 ? ['#1d5a50', '#3a9a78', '#a2e6b4'] : ['#3a6a30', '#74a83e', '#d2ee80']; ell(c, 2, 0.4, 9, 2.8, SHD + '.24)'); for (let k = 0; k < 13; k++) { const x = (k - 6) * 1.25 + R(), h = 9 + R() * 11, l = (R() - 0.35) * 9; c.lineCap = 'round'; c.strokeStyle = C_[k % 3 ? 1 : 0]; c.lineWidth = 1.7; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x - 2.5, -h * 0.4, x + l + 2.5, -h * 0.6, x + l, -h); c.stroke(); if (k % 3 === 1) { c.strokeStyle = C_[2]; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x - 0.8, -h * 0.4); c.bezierCurveTo(x, -h * 0.6, x + l + 1, -h * 0.7, x + l - 0.3, -h); c.stroke(); } } });
    add('prints', 2, 22, 40, 11, 20, (c, R, v) => { for (let k = 0; k < 3; k++) { const x = k % 2 ? 3 : -3, y = -13 + k * 12; ell(c, x + 0.5, y + 0.8, 2.3, 3.6, 'rgba(255,248,214,.6)'); ell(c, x, y, 2, 3.2, 'rgba(136,92,62,.5)'); ell(c, x, y + 4.6, 1.5, 1.6, 'rgba(136,92,62,.42)'); } });
    add('gull', 2, 20, 18, 10, 9, (c) => { for (let k = 0; k < 3; k++) for (const a of [-0.6, 0, 0.6]) { const x = (k % 2 ? 3 : -3), y = -5 + k * 5; line(c, x, y + 2, x + Math.sin(a) * 2.6, y + 2 - Math.cos(a) * 2.8, 'rgba(120,84,62,.5)', 0.7); } });
    // rocks that stand in water
    const stack = (c, R, r, H, P_, top) => { // a sea stack: strata, a lit crown, a dark waist, weed at the foot
      const L_ = [], n = 5; for (let k = 0; k <= n; k++) { const t = k === 0 || k === n ? k / n : (k + (R() - 0.5) * 0.75) / n; L_.push([r * (1 - t * 0.38 + (k === 1 ? -0.08 : 0) + (R() - 0.5) * 0.14), -H * t, (R() - 0.5) * r * 0.16]); }
      for (let k = 0; k < n; k++) { const [w0, y0, o0] = L_[k], [w1, y1, o1] = L_[k + 1]; poly(c, [o0 - w0, y0 + 0.6, o1 - w1, y1, o1 + w1, y1, o0 + w0, y0 + 0.6], P_[2]); poly(c, [o0 - w0, y0 + 0.6, o1 - w1, y1, o1 - w1 * 0.25, y1, o0 - w0 * 0.2, y0 + 0.6], P_[1]); poly(c, [o0 + w0 * 0.38, y0 + 0.6, o1 + w1 * 0.46, y1, o1 + w1, y1, o0 + w0, y0 + 0.6], P_[3]); line(c, o1 - w1 * 0.95, y1 + 0.7, o1 + w1 * (R() * 0.9 - 0.5), y1 + 1 + R() * 1.6, 'rgba(255,246,224,.4)', 0.9); if (k) line(c, o0 - w0 * (R() * 0.9), y0 - 0.4, o0 + w0 * 0.92, y0 - 0.2 + R() * 2, 'rgba(38,32,76,.4)', 1.1); const f = (R() - 0.4) * w0; line(c, o0 + f, y0 - 1, o0 + f + R() * 3 - 1, lerp(y0, y1, 0.8), 'rgba(38,32,76,.3)', 0.9); }
      const [w, y, o] = L_[n]; ell(c, o, y, w, w * 0.42, P_[0]); ell(c, o - w * 0.25, y - w * 0.08, w * 0.62, w * 0.24, P_[4]);
      if (top) { ell(c, o + 1, y - 0.6, w * 0.8, w * 0.34, '#4f7f3e'); ell(c, o - 1, y - 1.4, w * 0.66, w * 0.26, '#8dbb4c'); for (let k = 0; k < 7; k++) blade(c, o - w * 0.6 + k * w * 0.2, y - 0.4, 4 + R() * 3, (R() - 0.4) * 4, 1.6, k % 2 ? '#bfe06a' : '#5f9a44'); }
      const [w0, , o0] = L_[0]; for (let k = 0; k < 9; k++) { const x = o0 - w0 * 0.9 + k * w0 * 0.225; ell(c, x, -0.6, 2.4, 1.7 + R() * 1.6, k < 5 ? '#5f7f48' : '#34544a'); } for (let k = 0; k < 8; k++) circ(c, o0 - w0 * 0.8 + R() * w0 * 1.1, -3.4 - R() * 3, 0.8, '#efe8d8');
    };
    add('stack', 4, 56, 74, 27, 62, (c, R, v) => { stack(c, R, 15 + R() * 3, [40, 28, 48, 34][v], RK.sea, v !== 1); if (v !== 2) { c.translate(15, 3); stack(c, R, 6.5, 11, RK.sea, false); } });
    add('skerry', 5, 44, 30, 21, 20, (c, R, v) => { facet(c, 4, -1, 9 + R() * 2, RK.sea, R, 0.85); facet(c, -7, 1, 7 + R() * 2, RK.sea, R, 0.7); if (v % 2) facet(c, 11, 3, 4.4, RK.sea, R, 0.7); for (let k = 0; k < 8; k++) ell(c, -13 + k * 3.6, 3.4 + (k % 2), 2.6, 1.3, k < 4 ? '#5f7f48' : '#34544a'); for (let k = 0; k < 7; k++) circ(c, -10 + R() * 16, -1 + R() * 3, 0.7, '#efe8d8'); if (v === 2) { ell(c, 3, -9.4, 3.4, 2.4, '#f4f4f6'); ell(c, 4.6, -8.9, 3, 1.5, '#8f9ab0'); circ(c, 0.2, -11.4, 1.7, '#ffffff'); poly(c, [-1.2, -11.6, -3.6, -10.9, -1.2, -10.7], '#f2a63a'); circ(c, -0.2, -11.7, 0.4, '#2a2a3a'); } });
    add('bould', 9, 44, 34, 20, 24, (c, R, v) => { const r = 6 + (v % 5) * 1.9; ell(c, 2, 2, r * 1.15, r * 0.42, 'rgba(20,30,70,.3)'); if (v % 3 === 0) facet(c, r * 0.9, 1.5, r * 0.55, RK.sea, R, 0.8); facet(c, 0, 0, r, RK.sea, R, 0.72 + R() * 0.3); if (v % 3 === 1) facet(c, -r * 0.95, 2.4, r * 0.45, RK.sea, R, 0.7); for (let k = 0; k < 6; k++) ell(c, -r * 0.8 + k * r * 0.32, r * 0.28 + (k % 2) * 0.7, 2.1, 1.1, k < 3 ? '#66864a' : '#34544a'); for (let k = 0; k < v; k++) circ(c, -r * 0.6 + R() * r, -r * 0.1 + R() * r * 0.3, 0.65, '#efe8d8'); });
    for (const k of ['grey', 'wet', 'red', 'ice', 'pale']) add('r_' + k, 5, 32, 24, 15, 16, (c, R, v) => { facet(c, 0, 0, 4.5 + v * 1.1 + R(), RK[k], R, 0.8); if (v > 2) facet(c, -8 + R() * 2, 2, 3.4, RK[k], R, 0.7); if (k === 'grey' || k === 'wet') { ell(c, -2, -3.4 - v * 0.5, 2.6, 1.1, '#6f9f4a'); } });
    add('cat', 5, 34, 44, 17, 38, (c, R, v) => { for (let k = 0; k < 8; k++) { const x = (k - 3.5) * 2.1 + R(), h = 16 + R() * 14, l = (k - 3.5) * 1.4 + (R() - 0.4) * 4; blade(c, x, 0, h, l, 2, k % 3 ? '#6f9448' : '#3f6a44'); if (k % 3 === 1) line(c, x + l * 0.35, -h * 0.55, x + l * 0.95, -h * 0.98, '#cfe07e', 0.7); } for (let k = 0; k < 3; k++) { const x = -5 + k * 5, h = 24 + R() * 8, l = (k - 1) * 2.4; line(c, x, 0, x + l, -h, '#7f8f4a', 1.3); line(c, x + l * 0.8, -h * 0.76, x + l * 0.98, -h * 0.97, '#55332c', 3.6); line(c, x + l * 0.8 - 0.8, -h * 0.77, x + l * 0.98 - 0.8, -h * 0.95, '#a5694a', 1.2); } });
    add('pad', 10, 22, 18, 11, 10, (c, R, v) => { const r = 4.4 + R() * 3.4, a = R() * TAU, C_ = v < 5 ? ['#1f5a44', '#3f8f4a', '#8cc85e'] : ['#2a4f3a', '#5a8444', '#a8bc58'], cut = (o, q, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(o, o * 0.7); c.ellipse(o, o * 0.7, r * q, r * q * 0.68, 0, a + 0.28, a + TAU - 0.28); c.closePath(); c.fill(); }; cut(1.1, 1.02, 'rgba(6,30,44,.4)'); cut(0, 1, C_[0]); cut(-0.2, 0.9, C_[1]); c.strokeStyle = C_[2]; c.lineWidth = 0.5; for (let k = 1; k < 7; k++) { const b = a + k * TAU / 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(b) * r * 0.8, Math.sin(b) * r * 0.54); c.stroke(); } ell(c, -r * 0.3, -r * 0.26, r * 0.36, r * 0.15, C_[2], -0.4); if (v % 5 === 4) { for (const [n, q, col] of [[8, 4.2, v > 5 ? '#e48ab8' : '#e9d6ee'], [7, 3, v > 5 ? '#ffc0dc' : '#ffffff']]) for (let k = 0; k < n; k++) { const b = k * TAU / n + q; ell(c, Math.cos(b) * q * 0.55, -1.8 + Math.sin(b) * q * 0.38, q * 0.5, 1.1, col, b); } circ(c, 0, -2.2, 1.2, '#ffcf45'); } });
    add('papy', 3, 36, 50, 18, 44, (c, R) => { ell(c, 3, 0.6, 9, 2.8, 'rgba(120,60,50,.22)'); for (let k = 0; k < 7; k++) { const x = (k - 3) * 1.8, h = 22 + R() * 14, l = (k - 3) * 3.2; c.strokeStyle = k % 2 ? '#5f9a4a' : '#3f7a44'; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x, -h * 0.6, x + l, -h); c.stroke(); for (let q = 0; q < 9; q++) { const a = -2.9 + q * 0.34; line(c, x + l, -h, x + l + Math.cos(a) * 5.4, -h + Math.sin(a) * 4, q < 6 ? '#b8d864' : '#6fa448', 0.8); } } });
    add('icef', 4, 30, 18, 15, 9, (c, R) => { const n = 7, p = []; for (let k = 0; k < n; k++) { const a = k * TAU / n, r = 7 + R() * 5; p.push(Math.cos(a) * r, Math.sin(a) * r * 0.55); } poly(c, p.map((v, i) => (i % 2 ? v + 1.8 : v)), '#6fa6cc'); poly(c, p, '#d3e9f6'); poly(c, p.map((v) => v * 0.8 - 0.6), '#f6fcff'); });
    WaterArt.spr = S_;
  }
  const put = (c, k, x, y, h, s = 1) => { const a = WaterArt.spr[k], q = a[Math.floor(h * 997) % a.length]; c.drawImage(q.cv, x - q.ax * s, y - q.ay * s, q.w * s, q.h * s); };

  // =====================================================================
  //  Fresh water: ponds, streams, marsh, oasis, cave pools, and the calm channels of the coast
  // =====================================================================
  const FP = {
    home: { r: rampOf([[0, '#b4e4c0'], [0.14, '#74d2c6'], [0.36, '#3caac6'], [0.68, '#2376b0'], [1, '#174e8a']]), earth: '#8a6644', dk: '#4a3530', rim: [224, 250, 236], cau: 0.5, rock: 'r_grey', cat: 0.6, pad: 0.6 },
    wood: { r: rampOf([[0, '#93c8a0'], [0.14, '#52a598'], [0.36, '#2f7f8a'], [0.68, '#1e5a76'], [1, '#133c5a']]), earth: '#6a5040', dk: '#33283a', rim: [190, 236, 214], cau: 0.4, rock: 'r_wet', cat: 0.55, pad: 0.62 },
    marsh: { r: rampOf([[0, '#a3b98c'], [0.12, '#6b9f8c'], [0.36, '#3c7a76'], [0.68, '#23555f'], [1, '#15394a']]), earth: '#5d5140', dk: '#2a2c30', rim: [190, 214, 160], cau: 0.1, rock: 'r_wet', cat: 0.5, pad: 0.5, still: 1 },
    bog: { r: rampOf([[0, '#8fa67c'], [0.12, '#54877a'], [0.36, '#2d6264'], [0.68, '#194350'], [1, '#0e2a3a']]), earth: '#4a4438', dk: '#1e2228', rim: [170, 206, 160], cau: 0.06, rock: 'r_wet', cat: 0.52, pad: 0.5, still: 1 },
    snow: { r: rampOf([[0, '#e8f7fb'], [0.14, '#aee0ee'], [0.36, '#6cb4d8'], [0.68, '#3c80b6'], [1, '#245690']]), earth: '#a9bdd6', dk: '#5f7aa2', rim: [255, 255, 255], cau: 0.4, rock: 'r_ice', cat: 2, pad: 2 },
    oasis: { r: rampOf([[0, '#e6efbc'], [0.14, '#94e4cc'], [0.36, '#3fc4c8'], [0.68, '#1d93b2'], [1, '#126a96']]), earth: '#b07a4a', dk: '#74452e', rim: [236, 255, 236], cau: 0.65, rock: 'r_red', cat: 2, pad: 0.72 },
    cave: { r: rampOf([[0, '#74aab4'], [0.14, '#3f8098'], [0.36, '#285a80'], [0.68, '#193d62'], [1, '#0f2746']]), earth: '#3c3f4e', dk: '#191c28', rim: [150, 214, 236], cau: 0.45, rock: 'r_grey', cat: 2, pad: 2 },
    lagoon: { r: rampOf([[0, '#e2eeb8'], [0.14, '#92e2c6'], [0.36, '#44bfb4'], [0.68, '#1f929e'], [1, '#136a84']]), earth: '#b3946a', dk: '#6d5648', rim: [240, 255, 240], cau: 0.55, rock: 'r_pale', cat: 2, pad: 2 },
  };
  const palAt = (x, y) => { const b = bC(x, y); return y >= OVER_H && b !== B.COAST ? FP.cave : b === B.FOREST ? FP.wood : b === B.WET ? FP.marsh : b === B.DEEP ? FP.bog : b === B.SNOW ? FP.snow : b === B.SAND ? FP.oasis : b === B.COAST ? FP.lagoon : FP.home; };
  const cityStone = (x, y) => gC(x, y) === G.STONE && bC(x, y) === B.COAST;
  const SOFT = (g) => g === G.GRASS || g === G.FOREST || g === G.MARSH || g === G.SAND || g === G.SNOW || g === G.PATH || g === G.CAMP || g === G.CAVE;
  /** 0 = leave alone (rock, planks, faces), 1 = fresh water, 2 = soft bank, 3 = the sea. */
  const kind = (x, y) => { if (!inMap(x, y)) return 0; const i = ti(x, y), g = W.ground[i]; if (FAR.has(W.biome[i])) return 0; if (W.face && W.face[i]) return 0; return isW(g) ? 1 : isS(g) ? 3 : SOFT(g) || (g === G.STONE && W.biome[i] === B.COAST) ? 2 : 0; };
  const fMask = (x, y) => (kind(x, y) === 2 ? 0 : 1);
  const dMask = (x, y) => (gC(x, y) === G.DEEP ? 1 : 0);
  const poolE = (px, py) => { let m = -9; for (const [fx, fy] of W.falls || []) { const dx = (px - fx * TILE - 16) / (2.62 * TILE), dy = (py - (fy + 2.62) * TILE) / (1.72 * TILE); if (Math.abs(dx) > 2 || Math.abs(dy) > 2.4) continue; m = Math.max(m, 1 - Math.hypot(dx, dy)); } return m; };
  const wob = (x, y) => (vn(x * 0.045, y * 0.045, 501) - 0.5) * 0.26 + (vn(x * 0.13, y * 0.13, 502) - 0.5) * 0.12;
  const fresh = (px, py) => Math.max(at(px, py, fMask), 0.5 + poolE(px, py) * 1.1) + wob(px, py);
  const landCol = (x, y) => { const g = gC(x, y), b = bC(x, y); return hex(cityStone(x, y) ? '#aeadb2' : g === G.PATH ? PAL.path[b] || '#d9bd84' : g === G.CAMP ? PAL.camp : landColor(clamp(x, 0, MAP_W - 1), clamp(y, 0, MAP_H - 1))); };
  const tuftFor = (x, y) => { const g = gC(x, y), b = bC(x, y); return cityStone(x, y) ? null : b === B.COAST ? (g === G.GRASS ? 't_coast' : 't_dune') : g === G.GRASS ? 't_grass' : g === G.FOREST ? 't_forest' : g === G.MARSH ? 't_marsh' : g === G.SNOW ? 't_snow' : g === G.SAND ? 't_oasis' : null; };

  function paintFresh(c, cx, cy) {
    const X0 = cx * CH, Y0 = cy * CH, WX = X0 * TILE, WY = Y0 * TILE;
    const pools = (W.falls || []).some(([x, y]) => x > X0 - 5 && x < X0 + CH + 4 && y > Y0 - 6 && y < Y0 + CH + 1);
    const wobN = nmap(cx, cy, (x, y) => (pools ? Math.max(-9, poolE(x, y)) : -9)), wb = nmap(cx, cy, wob);
    const mk = (ox, oy) => { const f = nodes(cx, cy, fMask, ox, oy); for (let i = 0; i < f.length; i++) { const e = !pools ? -9 : ox || oy ? poolE(WX + (i % ND) * 4 + ox, WY + ((i / ND) | 0) * 4 + oy) : wobN[i]; f[i] = Math.max(f[i], 0.5 + e * 1.1) + (ox || oy ? wob(WX + (i % ND) * 4 + ox, WY + ((i / ND) | 0) * 4 + oy) : wb[i]); } return f; };
    const fN = mk(0, 0), F = up(fN, 0), U = up(mk(-4, -10), 1), D = up(mk(2, 5), 2), K = up(nodes(cx, cy, dMask), 3);
    const n1 = up(nmap(cx, cy, (x, y) => vn(x * 0.02, y * 0.036, 503) * 0.65 + vn(x * 0.06, y * 0.11, 504) * 0.35), 4), salt = some(cx, cy, 2, (x, y) => isS(W.ground[ti(x, y)])), dm = nodes(cx, cy, (x, y) => (kind(x, y) === 1 ? 1 : 0)), DM = up(dm, 5), PE = pools ? up(nmap(cx, cy, (x, y, i) => sm(0.12, 0.85, wobN[i]) * 0.62), 6) : null;
    const cv = scratch(), o = cv.getContext('2d'), im = o.createImageData(N, N), d = im.data, S_ = 64;
    for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) {
      const x = X0 + tx, y = Y0 + ty, k = kind(x, y); if (!k) continue;
      let near = k === 1; for (let j = -2; j <= 2 && !near; j++) for (let i = -2; i <= 2; i++) if (kind(x + i, y + j) === 1) { near = true; break; }
      if (!near) continue;
      const inPool = pools && poolE(x * TILE + 16, y * TILE + 16) > -0.5 && !lvOf(x, y);
      const P_ = palAt(x, y), r_ = P_.r, ea = hex(P_.earth), dk = hex(P_.dk), rim = P_.rim, sw = P_.still, cau = P_.cau, col = [];
      // two lands sharing one water (marsh meets lagoon): mix their colours over the tile
      const PR = palAt(x + 1, y).r, PL = palAt(x - 1, y).r, mix = isW(gC(x + 1, y)) && PR !== r_ ? PR : isW(gC(x - 1, y)) && PL !== r_ ? PL : null, mdir = mix === PR ? 1 : -1;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { let q = null; for (const [i, j] of [[sx, 0], [0, sy], [sx, sy], [-sx, 0], [0, -sy], [0, 0]]) if (kind(x + i, y + j) === 2) { q = landCol(x + i, y + j); break; } col.push(q || ea); }
      for (let py = 0; py < S_; py++) for (let px = 0; px < S_; px++) {
        const p = (ty * S_ + py) * N + tx * S_ + px, f = F[p], q = p * 4;
        if (DM[p] < (k === 3 ? 0.2 : k === 2 ? 0.03 : -1) && !inPool) continue;
        const X = WX * 2 + tx * S_ + px, Y = WY * 2 + ty * S_ + py, g = GR[((Y & 255) << 8) | (X & 255)];
        if (f > 0.5) {
          const kd = pools ? Math.max(K[p], PE[p]) : K[p], u = U[p]; let t = 0.02 + sm(0.5, 0.92, f) * 0.24 + kd * kd * 0.5 + kd * 0.16 + (n1[p] - 0.5) * (0.16 + kd * 0.12), i = (clamp(t, 0, 1) * 255 | 0) * 3;
          let R = r_[i], Gq = r_[i + 1], Bq = r_[i + 2];
          if (mix) { const m = sm(0, 1, mdir > 0 ? px / S_ : 1 - px / S_) * 0.5; R += (mix[i] - R) * m; Gq += (mix[i + 1] - Gq) * m; Bq += (mix[i + 2] - Bq) * m; }
          // the bed: pebbles and grains showing through, and a still net of light
          const sh = 1 - sm(0.1, 0.5, t); if (sh > 0) { const w = ((((Y * 0.8) & 255) << 8) | ((X * 0.62) & 255)), ed = WO[w], v = (g - 0.5) * 14 + (ed < 3 ? cau * 46 * (1 - ed / 3) : 0) + (WI[w] - 0.5) * 12; R += v * sh; Gq += v * sh; Bq += v * sh * 0.8; }
          // long soft bands of sky lying on the surface
          const bd = sm(0.58, 0.72, n1[p]) * (sw ? 0.1 : 0.13); R += (rim[0] - R) * bd; Gq += (rim[1] - Gq) * bd; Bq += (rim[2] - Bq) * bd;
          if (u < 0.52) { // under the far bank: the earth wall of the bank, then its shade on the water
            const w = sm(0.52, 0.36, u), wall = sm(0.4, 0.33, u) * (f < 0.66 ? 1 : sm(0.8, 0.66, f));
            R *= 1 - w * 0.42; Gq *= 1 - w * 0.36; Bq *= 1 - w * 0.2;
            if (wall > 0) { const e = 0.75 + g * 0.3; R += (lerp(dk[0], ea[0], 0.4) * e - R) * wall; Gq += (lerp(dk[1], ea[1], 0.4) * e - Gq) * wall; Bq += (lerp(dk[2], ea[2], 0.4) * e - Bq) * wall; }
          }
          const lit = sm(0.6, 0.5, D[p]) * sm(0.7, 0.52, f) * 0.6; R += (rim[0] - R) * lit; Gq += (rim[1] - Gq) * lit; Bq += (rim[2] - Bq) * lit; // a bright lip on the near bank
          const e = f < 0.545 ? (f < 0.518 ? 0.85 : 0.85 * (1 - (f - 0.518) / 0.027)) : 0; if (e > 0 && u > 0.47) { R += (rim[0] - R) * e; Gq += (rim[1] - Gq) * e; Bq += (rim[2] - Bq) * e; }
          d[q] = R; d[q + 1] = Gq; d[q + 2] = Bq; d[q + 3] = k === 3 ? 255 * sm(0.2, 0.45, DM[p]) : 255;
        } else {
          const lip = sm(0.43, 0.49, f), L = col[(py >= 32 ? 2 : 0) + (px >= 32 ? 1 : 0)], full = k === 1 || (inPool && f > 0.24);
          if (!full && lip <= 0) continue;
          const e = 0.86 + g * 0.24, w = f > 0.475 ? 0.55 : 0;
          d[q] = lerp(L[0], lerp(ea[0], dk[0], w) * e, lip); d[q + 1] = lerp(L[1], lerp(ea[1], dk[1], w) * e, lip); d[q + 2] = lerp(L[2], lerp(ea[2], dk[2], w) * e, lip); d[q + 3] = full ? 255 : lip * 255;
        }
      }
    }
    o.putImageData(im, 0, 0);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, 0, 0); tileSet(c, cx, cy);
    // what grows and lies at the water's edge
    const todo = [];
    for (let y = Y0 - 2; y <= Y0 + CH + 1; y++) for (let x = X0 - 2; x <= X0 + CH + 1; x++) {
      const k = kind(x, y); if (k !== 1 && k !== 2) continue;
      let near = k === 1; for (let j = -1; j <= 1 && !near; j++) for (let i = -1; i <= 1; i++) if (kind(x + i, y + j) === 1) near = true;
      if (!near && !(pools && poolE(x * TILE + 16, y * TILE + 16) > -0.6)) continue;
      const P_ = palAt(x, y), R = mulberry(Math.floor(hash2(x, y, 511) * 1e9)), clump = vn(x * 0.42, y * 0.42, 512), busy = W.obj[ti(x, y)] !== O.NONE;
      const lush = pools && poolE(x * TILE + 16, y * TILE + 16) > -0.8; for (let n = 0; n < (lush ? 36 : 26); n++) {
        const X = (x + R()) * TILE, Y = (y + R()) * TILE, h = R(), h2 = R(), f = fresh(X, Y);
        if (f > (lush ? 0.02 : 0.3) && f < 0.5) { // bank: grass hanging over, or stones where nothing grows
          let q = k === 2 ? tuftFor(x, y) : null; if (k === 1) for (const [i, j] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, 1], [1, -1], [-1, 1]]) if (kind(x + i, y + j) === 2) { q = tuftFor(x + i, y + j); break; }
          if (q && (k === 1 || f > 0.4 || pools) && h2 < (q === 't_dune' || q === 't_oasis' ? 0.4 : q === 't_snow' ? 0.3 : 0.95)) todo.push([Y, q, X, Y, h, (lush ? 0.95 : 0.75) + h2 * 0.4]);
          else if (f > 0.44 && h2 > 0.8) todo.push([Y, P_.rock, X, Y, h * 0.6, 0.5 + h * 0.3]);
        } else if (f >= 0.5 && f < 0.62 && k === 1) {
          if (h2 < 0.1) todo.push([Y, P_.rock, X, Y, h, 0.7 + h * 0.5, 1]);
          else if (!busy && clump > P_.cat && h2 > 0.8) todo.push([Y, 'cat', X, Y, h, 0.8 + h * 0.3, 2]);
          else if (P_ === FP.oasis && clump > 0.55 && h2 > 0.88) todo.push([Y, 'papy', X, Y, h, 0.9, 2]);
          else if (P_ === FP.snow && h2 > 0.8) todo.push([Y, 'icef', X, Y, h, 0.7 + h * 0.5]);
        } else if (f > 0.7 && k === 1 && !busy) {
          const v = vn(X * 0.0125, Y * 0.0125, 513); if (v > P_.pad && h2 < (v - P_.pad) * 1.5 && poolE(X, Y) < 0) todo.push([Y - 60, 'pad', X, Y, h, 0.8 + h * 0.4]);
        }
        if (P_.still && k === 1 && f > 0.5 && vn(X * 0.016, Y * 0.026, 514) * 0.75 + vn(X * 0.06, Y * 0.09, 515) * 0.25 > 0.58) for (let m = 0; m < 9; m++) { // duckweed gathers in rafts
          const dx = X + (R() - 0.5) * 15, dy = Y + (R() - 0.5) * 8; if (kind(Math.floor(dx / TILE), Math.floor(dy / TILE)) === 1 && fresh(dx, dy) > 0.51) { const r = 0.7 + R() * 0.8; todo.push([-1e9, null, dx, dy, r, R() < 0.5 ? '#6f9a44' : '#a3c25a']); }
        }
      }
    }
    for (const [fx, fy] of W.falls || []) for (let x = fx - 3; x <= fx + 3; x++) if (x !== fx && faceAt(x, fy) && !stepAt(x, fy)) { c.save(); c.beginPath(); c.rect(x * TILE, (fy + 1) * TILE - 7, TILE + 0.5, 7); c.clip(); lvFaceRock(c, x, fy, x * TILE, fy * TILE); c.restore(); } // the old round pool ran up over the foot of the cliff
    todo.sort((a, b) => a[0] - b[0]);
    for (const [, s, X, Y, h, q, m] of todo) {
      if (!s) { ell(c, X + 0.4, Y + 0.5, h, h * 0.7, 'rgba(10,30,34,.4)'); ell(c, X, Y, h, h * 0.7, q); continue; }
      if (m === 1) { ell(c, X + 1, Y + 1.6, 8 * q, 3.4 * q, 'rgba(8,34,60,.3)'); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.9; c.beginPath(); c.ellipse(X, Y + 1.2, 8.6 * q, 3.6 * q, 0, 0.1, 3); c.stroke(); }
      if (m === 2) { for (let k = 0; k < 6; k++) { const dx = (k - 2.5) * 2.4; line(c, X + dx, Y + 1, X + dx * 1.2 + Math.sin(k * 2.1) * 1.2, Y + 9 + (k % 3) * 4, 'rgba(14,44,44,.26)', 1.7); } } // its reflection
      put(c, s, X, Y, h, q);
      if (m === 2) { c.strokeStyle = 'rgba(235,255,250,.4)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(X, Y + 0.8, 8 * q, 2.4 * q, 0, 0.2, 2.9); c.stroke(); }
    }
    return fN;
  }

  // =====================================================================
  //  The coast: height of the flats, sand, pools, reef and everything washed up on it
  // =====================================================================
  const REEF = [164.5, 70.5], KR = (x, y) => x >= 158 && x <= 174 && y >= 25 && y <= 33; // keep the Kraken's water clear of rocks
  let seaD = null, seaFor = null;
  function seaDist() { // tiles from the open sea back to anything that is not sea
    if (seaFor === W.ground && seaD) return seaD;
    seaFor = W.ground; const w = MAP_W, d = seaD = new Float32Array(w * OVER_H).fill(99);
    for (let i = 0; i < d.length; i++) if (W.ground[i] !== G.SEA) d[i] = 0;
    const rl = (i, j, k) => { if (d[j] + k < d[i]) d[i] = d[j] + k; };
    for (let y = 0; y < OVER_H; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) rl(i, i - 1, 1); if (y) { rl(i, i - w, 1); if (x) rl(i, i - w - 1, 1.41); if (x < w - 1) rl(i, i - w + 1, 1.41); } }
    for (let y = OVER_H - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) rl(i, i + 1, 1); if (y < OVER_H - 1) { rl(i, i + w, 1); if (x) rl(i, i + w - 1, 1.41); if (x < w - 1) rl(i, i + w + 1, 1.41); } }
    return d;
  }
  /** One height scale for flats and sea, in the units of W.tideD: 0 = top of the beach, 255 = the sea's edge, more = further out. */
  function heightT(x, y) {
    x = clamp(x, 0, MAP_W - 1); y = clamp(y, 0, OVER_H - 1);
    const i = ti(x, y), g = W.ground[i], nb = (q) => gC(x - 1, y) === q || gC(x + 1, y) === q || gC(x, y - 1) === q || gC(x, y + 1) === q;
    if (g === G.TIDE) return W.tideD[i];
    if (g === G.SEA) { const dd = seaDist()[i], land = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const q = gC(x + a, y + b); return !isS(q) && q !== G.DEEP; }); return land && !nb(G.TIDE) ? 900 : 300 + 90 * (dd - 1); }
    if (g === G.DEEP) return 300;
    return nb(G.SEA) && !nb(G.TIDE) ? -650 : -80;
  }
  const spl3 = (x, y) => { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += (i ? 0.125 : 0.75) * (j ? 0.125 : 0.75) * heightT(x + i, y + j); return s; };
  const heightS = (x, y) => { // sharpened a little, so the smooth surface still passes through each tidal tile's own value
    const v = heightT(x, y); if (gC(x, y) !== G.TIDE) return v;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (gC(x + a, y + b) !== G.TIDE) return v; return v + (v - spl3(x, y));
  };
  const zOf = (F) => (F / 255 - 1) * 0.86 - 0.07; // water depth at a spot = Saga.level + this (the same sum as tideOver)
  const seaMask = (x, y) => { const g = gC(x, y); return isS(g) || g === G.STONE || g === G.CLIFF || g === G.PLANK || g === G.DEEP ? 1 : 0; };
  const greenMask = (x, y) => (gC(x, y) === G.GRASS ? 1 : 0);
  const calmMask = (x, y) => (isW(gC(x, y)) ? 1 : 0);
  const poolN = (x, y) => vn(x * 0.021, y * 0.03, 521) * 0.72 + vn(x * 0.07, y * 0.09, 522) * 0.28;
  const reefAt = (px, py) => sm(8.2, 4.4, Math.hypot(px / TILE - REEF[0], (py / TILE - REEF[1]) * 1.02) + (vn(px * 0.03, py * 0.03, 523) - 0.5) * 3);
  const garden = (px, py) => Math.max(reefAt(px, py), sm(0.66, 0.78, vn(px * 0.0072, py * 0.0072, 524)) * 0.75);
  const softTile = (x, y) => { if (!inMap(x, y)) return false; const i = ti(x, y), g = W.ground[i]; return (g === G.SAND || g === G.GRASS) && !W.face[i] && !W.lv[i] && !(W.step[i]); };

  function paintCoast(c, cx, cy) {
    const X0 = cx * CH, Y0 = cy * CH, WX = X0 * TILE, WY = Y0 * TILE;
    const H = up(nodes(cx, cy, heightS), 0), M = up(nmap(cx, cy, (x, y) => at(x, y, seaMask) + (vn(x * 0.05, y * 0.05, 525) - 0.5) * 0.3 + (vn(x * 0.17, y * 0.17, 526) - 0.5) * 0.12), 1), Q = up(nmap(cx, cy, (x, y) => at(x, y, greenMask) + (vn(x * 0.055, y * 0.055, 527) - 0.5) * 0.5 + (vn(x * 0.2, y * 0.2, 528) - 0.5) * 0.22), 2);
    const PN = up(nmap(cx, cy, poolN), 3), RF = up(nmap(cx, cy, garden), 4), W1 = up(nmap(cx, cy, (x, y) => vn(x * 0.016, y * 0.016, 529) * 9 + vn(x * 0.05, y * 0.05, 530) * 3.4), 5), V = up(nmap(cx, cy, (x, y) => vn(x * 0.026 + y * 0.012, y * 0.04 - x * 0.01, 531) * 0.62 + vn(x * 0.09, y * 0.11, 532) * 0.38), 6);
    const hasStone = some(cx, cy, 2, (x, y) => W.ground[ti(x, y)] === G.STONE), SM = hasStone ? up(nmap(cx, cy, (x, y) => at(x, y, (a, b) => (gC(a, b) === G.STONE || isW(gC(a, b)) ? 1 : 0)) + (vn(x * 0.05, y * 0.05, 533) - 0.5) * 0.36 + (vn(x * 0.16, y * 0.16, 534) - 0.5) * 0.16), 7) : null;
    const cv = scratch(), o = cv.getContext('2d'), im = o.createImageData(N, N), d = im.data, S_ = 64;
    const sand = hex(PAL.land[B.COAST][1]);
    const flat = rampOf([[0, '#e4cd96'], [0.25, '#d2b984'], [0.55, '#b8a27a'], [0.85, '#9b9078'], [1, '#8c9280']]), rock = rampOf([[0, '#e2c6a4'], [0.4, '#cba792'], [0.75, '#a88a8c'], [1, '#7f8088']]), pool = rampOf([[0, '#c6ecd2'], [0.3, '#76d6cc'], [0.7, '#4fbcc4'], [1, '#379fb4']]);
    for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) {
      const x = X0 + tx, y = Y0 + ty, g = gC(x, y), wet = isS(g), stone = g === G.STONE && bC(x, y) === B.COAST; if (bC(x, y) !== B.COAST || (!wet && !stone && !softTile(x, y))) continue;
      let nearWet = wet, nearGreen = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (isS(gC(x + i, y + j))) nearWet = true; if (gC(x + i, y + j) === G.GRASS && !W.lv[cl(x + i, y + j)]) nearGreen = true; }
      if (!wet && !stone && !nearWet && (g !== G.GRASS && !nearGreen)) continue;
      for (let py = 0; py < S_; py++) for (let px = 0; px < S_; px++) {
        const p = (ty * S_ + py) * N + tx * S_ + px, q = p * 4, X = WX * 2 + tx * S_ + px, Y = WY * 2 + ty * S_ + py, n = GR[((Y & 255) << 8) | (X & 255)] - 0.5;
        if (stone && SM[p] > 0.5) { // worn flagstones, no two alike, with sand and moss in the joints
          const w = ((((Y * 0.62) & 255) << 8) | ((X * 0.5) & 255)), ed = WO[w], v = (WI[w] - 0.5) * 34 + WL[w] * 15 + n * 12 + (V[p] - 0.5) * 26, j = ed < 2.6 ? 1 - ed / 2.6 : 0, ms = sm(0.6, 0.74, V[p]) * 0.55;
          const ed2 = sm(0.62, 0.5, SM[p]) * 0.3; let R = (172 + v) * (1 - ed2), A = (171 + v) * (1 - ed2), E = (176 + v * 0.9) * (1 - ed2 * 0.7); R += (118 - R) * ms; A += (146 - A) * ms; E += (104 - E) * ms; R += (92 - R) * j * 0.8; A += (88 - A) * j * 0.8; E += (112 - E) * j * 0.75; if (ed > 2.6 && ed < 4.4 && WL[w] > 0.15) { R += 26; A += 25; E += 18; }
          d[q] = R; d[q + 1] = A; d[q + 2] = E; d[q + 3] = 255; continue;
        }
        const gm = Q[p], m = M[p]; let R, A, E, al = 255;
        if (gm > 0.5 && (g !== G.GRASS)) { // turf creeping out over the sand
          if (!wet) continue; R = sand[0] + n * 10; A = sand[1] + n * 10; E = sand[2] + n * 10; d[q] = R; d[q + 1] = A; d[q + 2] = E; d[q + 3] = 255; continue;
        }
        if (g === G.GRASS && gm > 0.5) continue;
        const a = stone ? 1 : nearWet ? sm(0.3, 0.66, m) : 0;
        if (!wet && !stone) { if (g === G.GRASS) al = 255; else if (a <= 0) continue; else al = a * 255; }
        const h = stone ? 0.6 : clamp(H[p] / 300, 0, 1), rf = RF[p] * sm(0.55, 0.8, m), fi = ((h * 255) | 0) * 3;
        R = flat[fi]; A = flat[fi + 1]; E = flat[fi + 2];
        if (rf > 0) { const w = ((((Y * 0.7) & 255) << 8) | ((X * 0.55) & 255)), ed = WO[w], v = (WI[w] - 0.5) * 26 + WL[w] * 12, j = ed < 3 ? (1 - ed / 3) * 0.55 : 0, k = rf * 0.85; let r = rock[fi] + v, s = rock[fi + 1] + v, t = rock[fi + 2] + v; const al_ = sm(0.55, 0.75, V[p]) * 0.5; r += (122 - r) * al_; s += (142 - s) * al_; t += (96 - t) * al_; const pk = sm(0.42, 0.28, V[p]) * 0.42; r += (226 - r) * pk; s += (138 - s) * pk; t += (150 - t) * pk; r *= 1 - j; s *= 1 - j; t *= 1 - j * 0.75; R += (r - R) * k; A += (s - A) * k; E += (t - E) * k; }
        // ripples combed into the sand by the tide: a lit side and a shaded side
        const amp = (1 - rf * 0.85) * sm(0.02, 0.2, h) * (0.4 + V[p] * 0.9), ph = (Y * 0.36 + X * 0.13) * 0.5 + W1[p] * 2.1, rp = Math.sin(ph), v = (rp > 0 ? rp * 13 : rp * 17) * amp + n * 13 + (V[p] - 0.5) * 20;
        R += v; A += v * 0.95; E += v * 0.75;
        if (rp < -0.35 && h > 0.3) { const k = amp * (h - 0.25) * 0.55; R += (176 - R) * k; A += (212 - A) * k; E += (216 - E) * k; } // water left in the troughs, holding the sky
        // tide pools
        const pt = PN[p] + rf * 0.05 - (1 - sm(0.7, 0.95, m)) * 0.5;
        if (pt > 0.625 && h < 0.99) {
          const t = clamp((pt - 0.655) / 0.12, 0, 1);
          if (pt < 0.655) { const k = pt < 0.64 ? 0.35 : 0.75; R += (108 - R) * k * 0.55; A += (92 - A) * k * 0.55; E += (84 - E) * k * 0.5; }
          else { const i = ((t * 255) | 0) * 3, w = ((((Y * 0.9) & 255) << 8) | ((X * 0.7) & 255)), ca = WO[w] < 2.4 ? (1 - WO[w] / 2.4) * 40 * (1 - t) : 0, e = t < 0.12 ? 40 * (1 - t / 0.12) : 0; R = pool[i] + ca + e + n * 8; A = pool[i + 1] + ca + e + n * 8; E = pool[i + 2] + ca * 0.8 + e + n * 8; }
        }
        if (wet && a < 1) { R += (sand[0] + n * 10 - R) * (1 - a); A += (sand[1] + n * 10 - A) * (1 - a); E += (sand[2] + n * 10 - E) * (1 - a); }
        if (g === G.GRASS) { if (!nearWet || a < 0.05) { R = sand[0] + n * 10; A = sand[1] + n * 10; E = sand[2] + n * 10; } if (gm > 0.45) { R *= 0.86; A *= 0.86; E *= 0.8; } }
        d[q] = R; d[q + 1] = A; d[q + 2] = E; d[q + 3] = al;
      }
    }
    o.putImageData(im, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, 0, 0); tileSet(c, cx, cy);
    dressCoast(c, cx, cy);
  }

  // furrows where boats were dragged up, and the tracks people leave: [points], in tiles
  const KEELS = [[156.6, 69.4, 153.6, 70.2], [156.8, 75.4, 152.4, 77.6], [159.4, 97.6, 155, 98.4]], TRACKS = [[152.6, 73.4, 155, 73.6, 158, 72.4, 161.4, 71.6], [149, 73.4, 147.4, 75.4, 145.4, 77], [153.4, 23.6, 157.6, 23.4, 162, 23.1], [152, 82, 156, 83.6, 160.6, 85.4, 163.6, 85.4]];
  function dressCoast(c, cx, cy) {
    const X0 = cx * CH, Y0 = cy * CH, todo = [], near = [], in_ = (x, y, r) => x > (X0 * TILE) - r && x < (X0 + CH) * TILE + r && y > Y0 * TILE - r && y < (Y0 + CH) * TILE + r;
    for (const p of W.props) if (in_(p.x, p.y, 70)) near.push(p);
    const clear = (x, y, r) => !near.some((p) => Math.abs(p.x - x) < r + (p.r || 4) * 0.7 && Math.abs(p.y - 4 - y) < r * 0.8 + (p.r || 4) * 0.5);
    const beach = (x, y) => { const g = gC(Math.floor(x / TILE), Math.floor(y / TILE)); return softTile(Math.floor(x / TILE), Math.floor(y / TILE)) && g === G.SAND; };
    for (const [ax, ay, bx, by] of KEELS) { // two rails and a keel, dug deeper toward the top
      const A = [ax * TILE, ay * TILE], Z = [bx * TILE, by * TILE]; if (!in_((A[0] + Z[0]) / 2, (A[1] + Z[1]) / 2, 110)) continue;
      const dx = Z[0] - A[0], dy = Z[1] - A[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
      for (const [o, w] of [[-9, 1.6], [0, 3.4], [9, 1.6]]) for (const [s, col] of [[1.2, 'rgba(255,248,216,.55)'], [0, 'rgba(140,98,64,.42)']]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(A[0] + nx * o * 0.6 + s, A[1] + ny * o * 0.6 + s); c.quadraticCurveTo((A[0] + Z[0]) / 2 + nx * (o + 5) + s, (A[1] + Z[1]) / 2 + ny * (o + 5) + s, Z[0] + nx * o * 0.8 + s, Z[1] + ny * o * 0.8 + s); c.stroke(); }
      todo.push([Z[1] + 12, 'rope', Z[0] - 12, Z[1] + 10, 0.3, 1]);
    }
    for (const t of TRACKS) for (let i = 0; i < t.length - 2; i += 2) { const dx = (t[i + 2] - t[i]) * TILE, dy = (t[i + 3] - t[i + 1]) * TILE, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx); for (let k = 0, n = Math.floor(l / 9); k < n; k++) { const s = k % 2 ? 1 : -1, x = t[i] * TILE + dx * k / n - Math.sin(a) * 3.4 * s + Math.sin(k * 1.7) * 1.4, y = t[i + 1] * TILE + dy * k / n + Math.cos(a) * 3.4 * s; if (!in_(x, y, 8) || !(isS(gC(Math.floor(x / TILE), Math.floor(y / TILE))) || beach(x, y))) continue; ell(c, x + 0.6, y + 0.8, 3.3, 1.9, 'rgba(255,248,214,.5)', a); ell(c, x, y, 3, 1.6, 'rgba(118,80,58,.46)', a); } }
    for (let y = Y0 - 2; y <= Y0 + CH + 1; y++) for (let x = X0 - 2; x <= X0 + CH + 1; x++) {
      if (!inMap(x, y) || bC(x, y) !== B.COAST) continue;
      const g = gC(x, y), R = mulberry(Math.floor(hash2(x, y, 541) * 1e9)), soft = softTile(x, y);
      if (g === G.GRASS || g === G.SAND) { // turf where the new edge of the green runs over sand
        if (soft && (g === G.SAND || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => gC(x + a, y + b) === G.SAND || isS(gC(x + a, y + b))))) for (let n = 0; n < 12; n++) { const X = (x + R()) * TILE, Y = (y + R()) * TILE, h = R(), v = at(X, Y, greenMask) + (vn(X * 0.055, Y * 0.055, 527) - 0.5) * 0.5; if (v > 0.44 && (g === G.SAND || v < 0.72)) todo.push([Y, 't_coast', X, Y, h, 0.8 + h * 0.35]); else if (v > 0.34 && v <= 0.44 && h < 0.3) todo.push([Y, 't_dune', X, Y, h, 0.8]); }
      }
      if (g === G.SAND && soft && !W.obj[ti(x, y)]) {
        const dn = vn(x * 0.3, y * 0.3, 542), X = (x + 0.2 + R() * 0.6) * TILE, Y = (y + 0.3 + R() * 0.6) * TILE, h = R(), shore = at(X, Y, seaMask);
        if (dn > 0.62 && shore < 0.02 && R() < 0.62 && clear(X, Y, 24) && gC(x, y - 1) === G.SAND) todo.push([Y, 'dune', X, Y, h, 0.8 + h * 0.35]);
        for (let n = 0; n < 7; n++) { // the drift line the last high tide left
          const A = (x + R()) * TILE, Z = (y + R()) * TILE, q = at(A, Z, seaMask) + (vn(A * 0.05, Z * 0.05, 525) - 0.5) * 0.3, k = R(), s = R(); if (q < 0.1 || q > 0.34 || !beach(A, Z) || !clear(A, Z, 12)) continue;
          if (k < 0.3) todo.push([Z, 'wrack', A, Z, s, 0.75 + s * 0.3]); else if (k < 0.62) todo.push([Z, 'shell', A, Z, s, 1]); else if (k < 0.72) todo.push([Z, 'peb', A, Z, s, 0.8]); else if (k < 0.76) todo.push([Z, 'drift', A, Z, s, 0.9]); else if (k < 0.8) todo.push([Z, 'whelk', A, Z, s, 1]);
        }
        if (h < 0.1 && clear(X, Y, 14)) todo.push([Y, h < 0.04 ? 'shell' : h < 0.07 ? 'gull' : 'peb', X, Y, R(), 0.9]);
        continue;
      }
      if (!isS(g) || (g === G.SEA && seaDist()[ti(x, y)] > 2.5)) continue;
      const wreck = Math.hypot(x - 160, y - 92) < 7, bits = vn(x * 0.34, y * 0.34, 543), wd = vn(x * 0.27, y * 0.27, 544), sh = vn(x * 0.31, y * 0.31, 545), kind_ = vn(x * 0.5, y * 0.5, 546);
      const push = (k, r, s0, s1) => { const X = (x + R()) * TILE, Y = (y + R()) * TILE, h = R(); if (at(X, Y, seaMask) > 0.62 && clear(X, Y, r)) todo.push([Y, k, X, Y, h, lerp(s0, s1, R())]); };
      const rf = garden(x * TILE + 16, y * TILE + 16), full = reefAt(x * TILE + 16, y * TILE + 16);
      if (rf > 0.3) { // the garden: thickets of one kind running into the next, open lanes between
        const n = Math.round((kind_ > 0.46 ? 4.4 : kind_ > 0.34 ? 1 : 0.4) * rf * (0.6 + full * 0.5)), sp = Math.floor(vn(x * 0.42, y * 0.42, 547) * 7.99);
        for (let k = 0; k < n; k++) push(R() < 0.6 ? ['cbush', 'ctube', 'grassw', 'cbrain', 'cplate', 'anem', 'cbush', 'grassw'][sp] : ['anem', 'cbrain', 'cbush', 'star', 'urchin', 'shell', 'ctube', 'peb'][Math.floor(R() * 8)], 11, 0.66, 0.98);
        if (R() < 0.3 * rf) push('mussel', 14, 0.8, 1.1);
      }
      if (wd > 0.58) for (let k = 0, n = 1 + Math.floor((wd - 0.55) * 14); k < n; k++) push('weed', 6, 0.7, 1.05);
      if (sh > 0.6) for (let k = 0, n = 1 + Math.floor((sh - 0.58) * 14); k < n; k++) push(['shell', 'shell', 'peb', 'whelk', 'dollar', 'star'][Math.floor(R() * 6)], 5, 0.8, 1.1);
      else if (sh < 0.3 && R() < 0.5) push('hole', 8, 0.8, 1.1);
      if (R() < 0.07) push('peb', 6, 0.8, 1); if (R() < 0.03) push('mussel', 14, 0.8, 1.1); if (R() < 0.035) push('star', 6, 0.8, 1.1); if (R() < 0.02) push('grassw', 8, 0.8, 1);
      if (bits > 0.7 || wreck) { if (R() < (wreck ? 0.34 : 0.3)) push(['plank', 'plank', 'net', 'rope', 'drift', 'plank'][Math.floor(R() * 6)], 18, 0.85, 1.05); }
    }
    todo.sort((a, b) => a[0] - b[0]); for (const [, k, X, Y, h, s] of todo) put(c, k, X, Y, h, s);
  }

  // =====================================================================
  //  The tide sheet, and the shape of the shore that the waves follow
  // =====================================================================
  const SN = 128, ZK = 256, Z0 = 3, LUT = new Uint32Array(8 * ZK); // sheet pixels, steps per unit of depth, offset
  {
    const st = [[-0.13, '#6b5a44', 0], [-0.05, '#6b5a44', 0.2], [-0.004, '#5c5346', 0.36], [0.0, '#d4f3e6', 0.38], [0.03, '#b4ecdf', 0.36], [0.09, '#92e4da', 0.42], [0.13, '#74d8d4', 0.48], [0.16, '#2fafc4', 0.74], [0.28, '#219abb', 0.81], [0.46, '#1b83b0', 0.87], [0.75, '#1870a4', 0.94], [1.15, '#155c94', 1], [1.8, '#114a80', 1], [2.8, '#0e3a6a', 1]].map(([z, h, a]) => [z, hex(h), a]);
    for (let i = 0; i < LUT.length; i++) { const z = i / ZK - Z0 - 0; if (z < st[0][0]) continue; let k = 0; while (k < st.length - 2 && z > st[k + 1][0]) k++; const f = clamp((z - st[k][0]) / (st[k + 1][0] - st[k][0]), 0, 1), m = [0, 1, 2].map((q) => Math.round(lerp(st[k][1][q], st[k + 1][1][q], f))), a = Math.round(255 * lerp(st[k][2], st[k + 1][2], f)); LUT[i] = ((a << 24) | (m[2] << 16) | (m[1] << 8) | m[0]) >>> 0; }
  }
  const T_ = (z) => (z >= -0.07 ? (z + 0.07) / 0.302 : (z + 0.07) / 0.107); // depth offset to tiles out from the sea's edge, so waves cross flats and sea at one pace
  const CN = 33; // corners of the 8-pixel cells
  function buildSheet(cx, cy) {
    const X0 = cx * CH, Y0 = cy * CH, WX = X0 * TILE, WY = Y0 * TILE; if (cx < 16 || Y0 >= OVER_H || !some(cx, cy, 1, (x, y) => y < OVER_H && isS(W.ground[ti(x, y)]))) return null;
    const h = nodes(cx, cy, heightS), zN = nmap(cx, cy, (x, y, i) => { const F = h[i], z = zOf(F), o = sm(260, 480, F), e = (vn(x * 0.05, y * 0.05, 551) - 0.5) * 0.034 + (vn(x * 0.13, y * 0.13, 552) - 0.5) * 0.014; return z + e + o * ((vn(x * 0.011, y * 0.017, 553) - 0.5) * 0.7 + (vn(x * 0.034, y * 0.05, 554) - 0.5) * 0.26); });
    const Zp = up(zN, 0, SN), idx = new Uint16Array(SN * SN), calm = some(cx, cy, 2, (x, y) => isW(W.ground[ti(x, y)])), cm = calm ? up(nmap(cx, cy, (x, y) => at(x, y, calmMask) + (vn(x * 0.04, y * 0.04, 555) - 0.5) * 0.34), 1, SN) : null, ca = calm ? new Uint8Array(SN * SN) : null;
    const soft = (x, y) => { const g = gC(x, y); return isS(g) || isW(g) || ((g === G.SAND || g === G.GRASS || g === G.PATH) && !W.lv[cl(x, y)] && !W.face[cl(x, y)]); };
    for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) if (Y0 + ty < OVER_H && soft(X0 + tx, Y0 + ty)) for (let y = ty * 16; y < ty * 16 + 16; y++) for (let x = tx * 16; x < tx * 16 + 16; x++) { const p = y * SN + x, g = GR[((y & 255) << 8) | ((x + 77) & 255)]; idx[p] = clamp((Zp[p] + Z0) * ZK + (Zp[p] > 0.3 ? (g - 0.5) * 9 : 0), 1, 7 * ZK); if (calm) ca[p] = 255 * sm(0.62, 0.36, cm[p]); }
    // cells for the wave lines: corner values in tiles out from the shore
    const T = new Float32Array(CN * CN), cells = []; let lo = 1e9, hi = -1e9; for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) { const z = zN[j * 2 * ND + i * 2]; T[j * CN + i] = T_(zOf(h[j * 2 * ND + i * 2]) > 0.2 ? lerp(z, zOf(h[j * 2 * ND + i * 2]), 0.75) : z); }
    for (let j = 0; j < CN - 1; j++) for (let i = 0; i < CN - 1; i++) { const x = X0 + (i >> 2), y = Y0 + (j >> 2); if (y >= OVER_H || !soft(x, y) || (calm && at(WX + i * 8 + 4, WY + j * 8 + 4, calmMask) > 0.36)) continue; const k = j * CN + i, a = Math.min(T[k], T[k + 1], T[k + CN], T[k + CN + 1]), b = Math.max(T[k], T[k + 1], T[k + CN], T[k + CN + 1]); if (b < -11) continue; cells.push(k, a, b); lo = Math.min(lo, a); hi = Math.max(hi, b); }
    // rocks that break the water
    const rocks = [];
    for (let y = Math.max(1, Y0); y < Math.min(OVER_H - 1, Y0 + CH); y++) for (let x = X0; x < X0 + CH && x < MAP_W; x++) {
      const g = gC(x, y), q = hash2(x, y, 561), q2 = hash2(x, y, 562), X = (x + 0.3 + q2 * 0.4) * TILE, Y = (y + 0.5 + q * 0.3) * TILE;
      if (g === G.SEA && !KR(x, y)) {
        const dd = seaDist()[ti(x, y)], byCalm = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => gC(x + a, y + b) === G.DEEP);
        if (byCalm) { if (q < 0.62) rocks.push(['skerry', X, Y, q2, 0.75 + q2 * 0.4, 12]); }
        else if (dd > 2.2 && dd < 8 && x < MAP_W - 1 && q < 0.022) rocks.push(['stack', X, Y, q2, 0.85 + q2 * 0.35, 17]);
        else if (dd > 1.2 && dd < 6 && q > 0.965) rocks.push(['skerry', X, Y, q2, 0.8 + q2 * 0.4, 13]);
      } else if (g === G.STONE && bC(x, y) === B.COAST) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // boulders heaped round the lighthouse rock
        const n = gC(x + a, y + b); if (!isS(n) || KR(x + a, y + b) && b === 0 || (a < 0 && y >= 21 && y <= 25)) continue; // the causeway's end stays open
        for (let k = 0; k < 2; k++) { const u = hash2(x * 5 + k, y * 3 + a + b * 2, 563), u2 = hash2(x * 3 + a, y * 5 + k + b, 564); if (u2 < 0.16) continue; const z = 0.55 + u * 0.75; rocks.push(['bould', (x + 0.5 + a * (0.42 + u2 * 0.28) + (b ? (k - 0.5) * 0.55 + (u - 0.5) * 0.5 : 0)) * TILE, (y + 0.6 + b * (0.4 + u2 * 0.25) + (a ? (k - 0.5) * 0.5 + (u - 0.5) * 0.4 : 0)) * TILE, u2, z, 9]); }
      }
    }
    rocks.sort((a, b) => a[2] - b[2]);
    const gl = []; for (let y = Y0; y < Math.min(OVER_H, Y0 + CH); y++) for (let x = X0; x < Math.min(MAP_W, X0 + CH); x++) if (isS(gC(x, y))) for (let k = 0; k < 3; k++) { const hh = hash2(x * 3 + k, y, 573), hv = hash2(x, y * 3 + k, 574); gl.push((x + hh) * TILE, (y + hv) * TILE, hh, hv * 40 + x * 0.5, 0.75 - vn(x * 0.21, y * 0.33, 575) * 0.55, gC(x, y) === G.SEA ? -9 : 0.27 + (1 - W.tideD[ti(x, y)] / 255) * 0.86); }
    const cv = document.createElement('canvas'); cv.width = cv.height = SN; const c = cv.getContext('2d');
    return { cv, gl: Float32Array.from(gl), c, im: c.createImageData(SN, SN), idx, ca, T, cells: Float32Array.from(cells), lo, hi, rocks, WX, WY, drawn: -9 };
  }
  function drawSheet(s, L) {
    const o = new Uint32Array(s.im.data.buffer), off = Math.round(L * ZK), ix = s.idx; s.drawn = L;
    for (let p = 0; p < o.length; p++) { const i = ix[p]; o[p] = i ? LUT[i + off] : 0; }
    if (s.ca) { const d = s.im.data, ca = s.ca; for (let p = 0; p < ca.length; p++) d[p * 4 + 3] = (d[p * 4 + 3] * ca[p]) >> 8; }
    s.c.putImageData(s.im, 0, 0);
  }
  function sheetAt(cx, cy) { const key = cx + ',' + cy, M = WaterArt.sheets; let s = M.get(key); if (s === undefined) { s = buildSheet(cx, cy); M.set(key, s); if (M.size > 60) M.delete(M.keys().next().value); } return s; }

  // ---------- Lines of equal depth ----------
  const OX = new Float32Array(CN), OY = new Float32Array(CN), pt = new Float32Array(4);
  /** Adds the line T = lv (bent by a slow sway of its own) to a path; gate(x, y) breaks it up. */
  function iso(path, s, lv, bend, id, gate, froth) {
    if (lv < s.lo - 1 || lv > s.hi + 1) return;
    for (let i = 0; i < CN; i++) { OX[i] = bend * 0.45 * Math.sin((s.WX + i * 8) * 0.021 - id * 1.3); OY[i] = bend * (Math.sin((s.WY + i * 8) * 0.0125 + id * 2.3) + 0.4 * Math.sin((s.WY + i * 8) * 0.041 + id * 4.1)); }
    const C = s.cells, T = s.T, m = bend * 1.9;
    for (let n = 0; n < C.length; n += 3) {
      if (lv < C[n + 1] - m || lv > C[n + 2] + m) continue;
      const k = C[n], j = (k / CN) | 0, i = k - j * CN, a = T[k] - OX[i] - OY[j] - lv, b = T[k + 1] - OX[i + 1] - OY[j] - lv, d = T[k + CN] - OX[i] - OY[j + 1] - lv, e = T[k + CN + 1] - OX[i + 1] - OY[j + 1] - lv, X = s.WX + i * 8, Y = s.WY + j * 8;
      if ((a > 0) === (b > 0) && (b > 0) === (d > 0) && (d > 0) === (e > 0)) continue;
      if (gate && !gate(X, Y)) continue;
      let q = 0; const add = (x, y) => { if (q === 4) { path.moveTo(pt[0], pt[1]); path.lineTo(pt[2], pt[3]); q = 0; } pt[q++] = x; pt[q++] = y; };
      if ((a > 0) !== (b > 0)) add(X + 8 * a / (a - b), Y); if ((b > 0) !== (e > 0)) add(X + 8, Y + 8 * b / (b - e)); if ((d > 0) !== (e > 0)) add(X + 8 * d / (d - e), Y + 8); if ((a > 0) !== (d > 0)) add(X, Y + 8 * a / (a - d));
      if (q === 4) { path.moveTo(pt[0], pt[1]); path.lineTo(pt[2], pt[3]); if (froth) { const h = hash2(X, Y, id & 255); if (h < froth[1]) { const r = froth[2] * (0.5 + h / froth[1]), x = pt[0] + (h * 53 % 1 - 0.5) * 5, y = pt[1] + (h * 97 % 1 - 0.5) * 5; froth[0].moveTo(x + r, y); froth[0].arc(x, y, r, 0, TAU); } } }
    }
  }
  // Shore lines: the line T = lv through every chunk in view, joined end to end into a few long smooth curves.
  // Each is an array of x, y, nx, ny and two slow noises (gaps, ragged edge), with the normal pointing out to sea, so foam can be given a thickness along it.
  const NX = new Map(), HAS = new Set();
  function shoreLines(vis, lv, bend, id) {
    NX.clear(); HAS.clear(); const seg = []; // ax, ay, bx, by, end key
    for (const s of vis) {
      if (lv < s.lo - 1 || lv > s.hi + 1) continue;
      for (let i = 0; i < CN; i++) { OX[i] = bend * 0.45 * Math.sin((s.WX + i * 8) * 0.021 - id * 1.3); OY[i] = bend * (Math.sin((s.WY + i * 8) * 0.0125 + id * 2.3) + 0.4 * Math.sin((s.WY + i * 8) * 0.041 + id * 4.1)); }
      const C = s.cells, T = s.T, m = bend * 1.9, gx = s.WX >> 3, gy = s.WY >> 3;
      for (let n = 0; n < C.length; n += 3) {
        if (lv < C[n + 1] - m || lv > C[n + 2] + m) continue;
        const k = C[n], j = (k / CN) | 0, i = k - j * CN, a = T[k] - OX[i] - OY[j] - lv, b = T[k + 1] - OX[i + 1] - OY[j] - lv, d = T[k + CN] - OX[i] - OY[j + 1] - lv, e = T[k + CN + 1] - OX[i + 1] - OY[j + 1] - lv, pa = a > 0, pb = b > 0, pd = d > 0, pe = e > 0;
        if (pa === pb && pb === pd && pd === pe) continue;
        const X = s.WX + i * 8, Y = s.WY + j * 8, K = ((gy + j) * 4096 + gx + i) * 2; let q = 0; // edges are numbered: 2n = the top of cell n, 2n+1 = its left side
        if (pa !== pb) { SX[q] = X + 8 * a / (a - b); SY[q] = Y; SK[q++] = K; } if (pb !== pe) { SX[q] = X + 8; SY[q] = Y + 8 * b / (b - e); SK[q++] = K + 3; } if (pd !== pe) { SX[q] = X + 8 * d / (d - e); SY[q] = Y + 8; SK[q++] = K + 8192; } if (pa !== pd) { SX[q] = X; SY[q] = Y + 8 * a / (a - d); SK[q++] = K + 1; }
        const hx = b - a + e - d, hy = d - a + e - b;
        for (let o = 0; o + 1 < q; o += 2) { const f = (SX[o + 1] - SX[o]) * hy - (SY[o + 1] - SY[o]) * hx > 0 ? o : o + 1, g = f === o ? o + 1 : o; NX.set(SK[f], seg.length); HAS.add(SK[g]); seg.push(SX[f], SY[f], SX[g], SY[g], SK[g]); }
      }
    }
    const out = [], walk = (k0) => {
      const pts = []; let k = k0, i; while ((i = NX.get(k)) !== undefined) { NX.delete(k); if (!pts.length) pts.push(seg[i], seg[i + 1]); pts.push(seg[i + 2], seg[i + 3]); k = seg[i + 4]; }
      const n = pts.length / 2; if (n < 4) return; const L_ = []; // thinned to a point every 12 pixels or so and eased, which takes the grid out of it
      let lx = 1e9, ly = 0; for (let q = 0; q < n; q++) { const u = q ? q - 1 : 0, v = q < n - 1 ? q + 1 : q, x = (pts[u * 2] + 2 * pts[q * 2] + pts[v * 2]) / 4, y = (pts[u * 2 + 1] + 2 * pts[q * 2 + 1] + pts[v * 2 + 1]) / 4; if (q < n - 1 && Math.abs(x - lx) + Math.abs(y - ly) < 12) continue; lx = x; ly = y; L_.push(x, y, 0, 0, vn(x * 0.013, y * 0.013, 556) * 15 + id * 2.1, vn(x * 0.055 + id * 9.1, y * 0.055, 558) * 2 - 1); }
      const c = L_.length; for (let q = 0; q < c; q += 6) { const u = q ? q - 6 : 0, v = q < c - 6 ? q + 6 : q, dx = L_[v] - L_[u], dy = L_[v + 1] - L_[u + 1], l = Math.hypot(dx, dy) || 1; L_[q + 2] = -dy / l; L_[q + 3] = dx / l; }
      if (c >= 18) out.push(L_);
    };
    for (const k of [...NX.keys()]) if (!HAS.has(k)) walk(k); for (const k of [...NX.keys()]) if (NX.has(k)) walk(k);
    return out;
  }
  const SX = new Float32Array(4), SY = new Float32Array(4), SK = [0, 0, 0, 0], WD = [];
  const curve = (p, g, n, first) => { for (let i = 0; i < n; i++) { const x = g(i, 0), y = g(i, 1); if (i === 0) { if (first) p.moveTo(x, y); else p.lineTo(x, y); } else { const u = g(i - 1, 0), v = g(i - 1, 1); p.quadraticCurveTo(u, v, (u + x) / 2, (v + y) / 2); } } p.lineTo(g(n - 1, 0), g(n - 1, 1)); };
  /** A ribbon along the lines from off to off + w pixels out to sea. cut (0..1) opens gaps in it, rag makes its outer edge uneven. */
  function ribbon(lines, off, w, cut, rag) {
    const p = new Path2D();
    for (const L_ of lines) {
      const n = L_.length / 6; let any = false;
      for (let i = 0; i < n; i++) { let v = w; if (cut > 0) { v = 0.5 + 0.7 * Math.sin(L_[i * 6 + 4]) - cut; v = v <= 0 ? 0 : v > 0.8 ? w : w * v / 0.8; } if (rag) v *= 1 + L_[i * 6 + 5] * rag; if (i === 0 || i === n - 1) v *= 0.3; if (v > 0) any = true; else v = 0; WD[i] = v; }
      if (!any) continue;
      curve(p, (i, a) => L_[i * 6 + a] + L_[i * 6 + 2 + a] * off, n, true); curve(p, (i, a) => { const q = (n - 1 - i) * 6; return L_[q + a] + L_[q + 2 + a] * (off + WD[n - 1 - i]); }, n, false); p.closePath();
    }
    return p;
  }
  const trace = (lines, off = 0) => { const p = new Path2D(); for (const L_ of lines) curve(p, (i, a) => L_[i * 6 + a] + L_[i * 6 + 2 + a] * off, L_.length / 6, true); return p; };
  /** Lumps of froth riding along a line. */
  function froth(lines, id, off, r, share) { const p = new Path2D(); for (const L_ of lines) for (let i = 0; i < L_.length; i += 6) { const h = hash2(L_[i] >> 4, L_[i + 1] >> 4, id + 600); if (h > share) continue; const q = r * (0.55 + 0.6 * h / share), x = L_[i] + L_[i + 2] * off + (h * 53 % 1 - 0.5) * 7, y = L_[i + 1] + L_[i + 3] * off + (h * 97 % 1 - 0.5) * 7; p.moveTo(x + q, y); p.arc(x, y, q, 0, TAU); } return p; }

  // =====================================================================
  //  Every frame
  // =====================================================================
  const PACE = 0.95, GAP = 3.3, REACH = 11; // tiles a second, seconds between crests, tiles out where a swell first shows
  const size = (i) => 0.62 + 0.38 * Math.sin(i * TAU / 6) + (i % 6 === 1 ? 0.12 : 0); // waves come in sets of six: they build, then ease
  function coastFx(c, tx0, ty0, tx1, ty1, t) {
    const L = Saga.level, vis = [], rich = Perf.quality > 0.8; let budget = 1; // slow phones skip the lace and froth
    for (let cy = Math.floor(ty0 / CH); cy <= Math.floor(ty1 / CH); cy++) for (let cx = Math.floor(tx0 / CH); cx <= Math.floor(tx1 / CH); cx++) { const s = sheetAt(cx, cy); if (s) vis.push(s); }
    if (!vis.length) return;
    vis.sort((a, b) => Math.abs(b.drawn - L) - Math.abs(a.drawn - L));
    for (const s of vis) if (s.drawn < -5 || Math.abs(s.drawn - L) > 0.05 || (budget > 0 && Math.abs(s.drawn - L) > 0.006)) { drawSheet(s, L); budget--; }
    const cs = CH * TILE; for (const s of vis) c.drawImage(s.cv, s.WX, s.WY, cs, cs);
    const Te = T_(-L); c.lineCap = c.lineJoin = 'round';
    const foamPat = c.createPattern(foamTex(), 'repeat'), fill = (p, col) => { c.fillStyle = col; c.fill(p); }, a3 = (v) => clamp(v, 0, 1).toFixed(3);
    const i1 = Math.floor(t / GAP), n = Math.ceil(REACH / PACE / GAP) + 1; let film_ = 0, fl = null; const edge = [];
    for (let i = i1 - n; i <= i1; i++) {
      const age = t - i * GAP, A = size(((i % 600) + 600) % 600), s = REACH - age * PACE, id = ((i % 97) + 97) % 97; // s: tiles still to go; it only ever falls, so every crest comes in
      if (s > 0) {
        const near = sm(3.4, 0.9, s), far = sm(REACH, REACH - 4, s), a = far * Math.min(1, A), l = shoreLines(vis, Te + s, 0.1 + 0.42 * sm(0, 4, s), id); if (!l.length) continue;
        fill(ribbon(l, 2, 17 + 6 * A, 0.1, 0.3), 'rgba(8,46,96,' + a3(0.27 * a) + ')'); // the dark back of the swell
        fill(ribbon(l, -9, 11, 0.08, 0.2), 'rgba(120,226,226,' + a3((0.26 + 0.24 * near) * a) + ')'); // light coming through its face, on the side toward the beach
        if (rich && near > 0.05) { foamPat.setTransform(new DOMMatrix([0.36, 0, 0, 0.3, id * 31, id * 17])); c.globalAlpha = 0.8 * near * a; fill(ribbon(l, 5, 24, 0.02, 0.5), foamPat); c.globalAlpha = 1; } // torn lace trailing behind
        fill(ribbon(l, -1.5, 2 + 2.4 * A + 8 * near * A, 0.42 - 0.36 * near, 0.4 + 0.5 * near), 'rgba(246,255,255,' + a3((0.55 + 0.4 * near) * a) + ')'); // the crest, then white water
        if (rich && near > 0.1) fill(froth(l, id, 1, 1 + 1.8 * near * A, 0.75 * near), 'rgba(255,255,255,' + a3(0.95 * near) + ')');
      } else {
        const u = -s / PACE, D_ = 4.4; if (u > D_) continue; // it has landed: a quick run up the sand, a slow drain back
        const top = 0.3 + 0.62 * A, r = u < 0.85 ? top * Math.sin(u / 0.85 * Math.PI / 2) : top * (0.5 + 0.5 * Math.cos((u - 0.85) / (D_ - 0.85) * Math.PI)), fade = u < 0.85 ? 1 : 1 - (u - 0.85) / (D_ - 0.85), l = shoreLines(vis, Te - r, 0.06, id);
        if (r >= film_) { film_ = r; fl = l; } edge.push([r, fade, id, u, top, l]);
      }
    }
    if (fl) { const p = ribbon(fl, 0, film_ * 32 + 16, 0, 0.15); fill(p, 'rgba(200,238,230,.34)'); if (rich) { foamPat.setTransform(new DOMMatrix([0.36, 0, 0, 0.3, 0, 0])); c.globalAlpha = 0.6; fill(p, foamPat); c.globalAlpha = 1; } } // the thin sheet of water on the sand
    for (const [r, fade, id, u, top, l] of edge) {
      if (u > 0.85) { const g = shoreLines(vis, Te - top, 0.06, id); fill(ribbon(g, 0, (top - r) * 32, 0, 0), 'rgba(92,72,58,' + a3(0.24 * fade) + ')'); c.strokeStyle = 'rgba(255,252,232,' + a3(0.5 * fade) + ')'; c.lineWidth = 1.1; c.stroke(trace(g)); } // wet sand left behind, with a shine along its edge
      c.strokeStyle = 'rgba(84,62,58,' + a3(0.26 * fade) + ')'; c.lineWidth = 2.6; c.stroke(trace(l, -1.6));
      fill(ribbon(l, -0.8, 2 + 5.5 * fade, u > 0.85 ? 0.42 * (1 - fade) + 0.02 : 0.02, 0.8), 'rgba(255,255,255,' + a3(0.35 + 0.6 * fade) + ')'); fill(froth(l, id, 2, 0.9 + 1.5 * fade, 0.7 * fade), 'rgba(255,255,255,' + a3(0.95 * fade) + ')');
    }
    // the standing edge of the water, and the line past which it is over your head
    c.strokeStyle = 'rgba(248,255,252,.55)'; c.lineWidth = 1.2; c.stroke(trace(shoreLines(vis, Te, 0, 0)));
    if (L > 0.1) { c.strokeStyle = 'rgba(224,250,250,.5)'; c.lineWidth = 1.7; c.stroke(trace(shoreLines(vis, T_(0.15 - L), 0, 0))); }
    // glitter, and small fish in the shallows
    const day = 1 - nightAmount() * 0.55, g1 = new Path2D(), g2 = new Path2D(), big = new Path2D();
    for (const s of vis) for (let q = 0, g = s.gl; q < g.length; q += 6) {
      if (L < g[q + 5]) continue; const hh = g[q + 2], b = Math.sin(t * (1.1 + hh * 1.3) + g[q + 3]); if (b < g[q + 4]) continue;
      const X = g[q] + Math.sin(t * 0.7 + hh * 9) * 3, Y = g[q + 1], w = (b - 0.1) * (2 + hh * 4.5), p = b > 0.88 ? g2 : g1; p.moveTo(X - w, Y); p.quadraticCurveTo(X, Y - 1.3, X + w, Y);
      if (b > 0.99 && hh > 0.7) { big.moveTo(X, Y - 3.4); big.lineTo(X + 0.7, Y - 0.7); big.lineTo(X + 3.4, Y); big.lineTo(X + 0.7, Y + 0.7); big.lineTo(X, Y + 3.4); big.lineTo(X - 0.7, Y + 0.7); big.lineTo(X - 3.4, Y); big.lineTo(X - 0.7, Y - 0.7); big.closePath(); }
    }
    for (let y = ty0; y <= Math.min(ty1, OVER_H - 1); y++) for (let x = Math.max(tx0, 134); x <= tx1; x++) {
      const g = W.ground[ti(x, y)]; if (!isS(g)) continue; const over = g === G.SEA ? 9 : tideOver(x, y); if (over < 0.2) continue; const h = hash2(x, y, 572);
      if (h < 0.045 && over > 0.25) for (let k = 0; k < 4; k++) { const a = t * 0.5 + h * 300, fx = (x + 0.5) * TILE + Math.sin(a) * 26 + (k % 2) * 7 - k * 3, fy = (y + 0.5) * TILE + Math.sin(a * 1.7 + k * 0.3) * 6 + k * 4 - 6, d = Math.cos(a) > 0 ? 1 : -1, col = ['#ffb14a', '#ffe27a', '#ff8fa8', '#cfe9ff'][Math.floor(h * 88) % 4], wg = Math.sin(t * 9 + k) * 1.2; ell(c, fx + 2, fy + 4, 3.8, 1.5, 'rgba(8,40,70,.25)'); c.globalAlpha = 0.78; ell(c, fx, fy, 3.8, 1.8, col); poly(c, [fx - d * 3, fy, fx - d * 6.4, fy - 2 + wg, fx - d * 6.4, fy + 2 + wg], col); c.globalAlpha = 1; ell(c, fx + d * 0.4, fy - 0.7, 2, 0.5, 'rgba(255,255,255,.6)'); }
    }
    c.lineWidth = 1.2; c.strokeStyle = 'rgba(214,244,255,' + 0.34 * day + ')'; c.stroke(g1); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,252,226,' + 0.85 * day + ')'; c.stroke(g2); c.fillStyle = 'rgba(255,255,240,' + 0.95 * day + ')'; c.fill(big);
    // rocks, each with its reflection and a collar of foam that heaves with the swell
    const all = []; for (const s of vis) for (const r of s.rocks) all.push(r); all.sort((a, b) => a[2] - b[2]);
    for (const [k, X, Y, h, q, R] of all) {
      const tile = gC(Math.floor(X / TILE), Math.floor(Y / TILE)), wetR = tile === G.SEA || (tile === G.TIDE && tideOver(Math.floor(X / TILE), Math.floor(Y / TILE)) > 0) || (k === 'bould' && L > 0.6), r = R * q, b = Math.sin(t * 1.5 + X * 0.03 + h * 6);
      if (wetR) { ell(c, X + 3, Y + 5 * q, r * 1.25, r * 0.55, 'rgba(8,40,82,.34)'); ell(c, X, Y + 1.5, r * (1.22 + b * 0.05), r * (0.52 + b * 0.03), 'rgba(196,240,240,.4)'); }
      put(c, k, X, Y, h, q);
      if (wetR) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); for (let m = 0; m < 4; m++) { const a0 = 0.02 + m * 0.8 + b * 0.05; c.moveTo(X + Math.cos(a0) * r * 1.08, Y + 1 + Math.sin(a0) * r * 0.44); c.ellipse(X, Y + 1, r * 1.08, r * 0.44, 0, a0, a0 + 0.62); } c.stroke(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.2; c.beginPath(); const e = (t * 0.35 + h) % 1; c.globalAlpha = 1 - e; c.ellipse(X, Y + 2, r * (1.15 + e * 0.6), r * (0.48 + e * 0.3), 0, 0.2, 2.8); c.stroke(); c.globalAlpha = 1; }
    }
  }

  // ---------- Ponds, streams and pools ----------
  function noteFresh(cx, cy, fN) { // what the moving part needs to know about this chunk
    const T = new Float32Array(CN * CN), cells = [], pts = [], bub = [], X0 = cx * CH, Y0 = cy * CH; let lo = 9, hi = -9, still = 0, cave = Y0 >= OVER_H, reg = new Path2D(), any = false;
    for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) T[j * CN + i] = fN[j * 2 * ND + i * 2];
    for (let j = 0; j < CN - 1; j++) for (let i = 0; i < CN - 1; i++) { if (kind(X0 + (i >> 2), Y0 + (j >> 2)) !== 1 && !(kind(X0 + (i >> 2), Y0 + (j >> 2)) === 2 && T[j * CN + i] > 0.5)) continue; const k = j * CN + i, a = Math.min(T[k], T[k + 1], T[k + CN], T[k + CN + 1]), b = Math.max(T[k], T[k + 1], T[k + CN], T[k + CN + 1]); if (b < 0.5) continue; cells.push(k, a, b); lo = Math.min(lo, a); hi = Math.max(hi, b); if (a > 0.55 && dMask(X0 + (i >> 2), Y0 + (j >> 2)) === 0) { reg.rect(X0 * TILE + i * 8, Y0 * TILE + j * 8, 8, 8); any = true; } }
    let warm = 0; for (let y = Y0; y < Y0 + CH; y++) for (let x = X0; x < X0 + CH; x++) if (kind(x, y) === 1) { const P_ = palAt(x, y); if (P_.still) still++; else still--; warm = Math.max(warm, P_.cau); for (let k = 0; k < 2; k++) { const X = (x + hash2(x, y, 581 + k)) * TILE, Y = (y + hash2(x, y, 583 + k)) * TILE; if (fresh(X, Y) > 0.6) pts.push([X, Y, hash2(x, y, 585 + k) * 9]); } if (P_.still && hash2(x, y, 587) < 0.16 && fresh(x * TILE + 16, y * TILE + 16) > 0.62) bub.push([x * TILE + 16, y * TILE + 16, hash2(x, y, 588)]); }
    WaterArt.fresh.set(cx + ',' + cy, { T, cells: Float32Array.from(cells), lo, hi, WX: X0 * TILE, WY: Y0 * TILE, pts, bub, still: still > 0, cave, reg: any ? reg : null, warm }); if (WaterArt.fresh.size > 120) WaterArt.fresh.delete(WaterArt.fresh.keys().next().value);
  }
  function freshFx(c, tx0, ty0, tx1, ty1, t) {
    const rip = [new Path2D(), new Path2D(), new Path2D()], g1 = new Path2D(), reg = []; let any = false, stillN = 0; const day = 1 - nightAmount() * 0.5;
    for (let cy = Math.floor(ty0 / CH); cy <= Math.floor(ty1 / CH); cy++) for (let cx = Math.floor(tx0 / CH); cx <= Math.floor(tx1 / CH); cx++) {
      const s = WaterArt.fresh.get(cx + ',' + cy); if (!s || !s.cells.length) continue; any = true; if (s.still) stillN++;
      const sp = s.still ? 0.09 : 0.16; for (let k = 0; k < 2; k++) { const ph = (t * sp + k * 0.5) % 1, id = Math.floor(t * sp + k * 0.5) * 3 + k; iso(rip[k], s, 0.83 - ph * 0.3, 0.035, id % 61, (X, Y) => vn(X * 0.03 + id * 2.3, Y * 0.03, 591) > 0.46); }
      if (s.reg && s.warm > 0.2) reg.push(s);
      for (const [X, Y, h] of s.pts) { const b = Math.sin(t * (s.still ? 0.5 : 1.1) + h * 4); if (b < 0.35) continue; const w = (b - 0.2) * 6, x = X + Math.sin(t * 0.6 + h) * 3; g1.moveTo(x - w, Y); g1.quadraticCurveTo(x, Y - 1.6, x + w, Y); }
      for (const [X, Y, h] of s.bub) { const ph = (t * 0.16 + h * 5) % 1; if (ph < 0.3) { const r = 1 + ph * 6; circ(c, X, Y, r, 'rgba(150,180,130,.35)'); c.strokeStyle = 'rgba(226,240,200,.75)'; c.lineWidth = 0.8; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.stroke(); circ(c, X - r * 0.35, Y - r * 0.4, r * 0.25, 'rgba(255,255,255,.8)'); } else if (ph < 0.62) { const e = (ph - 0.3) / 0.32; c.strokeStyle = 'rgba(214,232,196,' + 0.55 * (1 - e) + ')'; c.lineWidth = 1; for (const o of [1, 0.6]) { c.beginPath(); c.ellipse(X, Y, (3 + e * 13) * o, (2 + e * 7) * o, 0, 0, TAU); c.stroke(); } } }
    }
    if (!any) return;
    if (reg.length) { const pat = c.createPattern(caustic(), 'repeat'); for (const k of [0, 1]) { pat.setTransform(new DOMMatrix([0.4, 0, 0, 0.29, k ? -t * 2.2 : t * 2.9, Math.sin(t * 0.6 + k * 2) * 4 + k * 33])); c.fillStyle = pat; for (const s of reg) { c.globalAlpha = (k ? 0.12 : 0.17) * Math.min(1, s.warm * 1.6); c.fill(s.reg); } } c.globalAlpha = 1; }
    c.lineCap = 'round'; for (let k = 0; k < 2; k++) { const ph = (t * (stillN ? 0.09 : 0.16) + k * 0.5) % 1; c.strokeStyle = 'rgba(236,252,250,' + (0.5 * Math.sin(ph * Math.PI) * (stillN ? 0.55 : 1)).toFixed(3) + ')'; c.lineWidth = 1.2; c.stroke(rip[k]); }
    c.strokeStyle = 'rgba(244,254,255,' + (stillN ? 0.26 : 0.6) * day + ')'; c.lineWidth = 1.3; c.stroke(g1);
  }

  // ---------- Waterfalls ----------
  let fallCv = null;
  function fallTex() { // two sheets of falling water, each tiling top to bottom
    if (fallCv) return fallCv; fallCv = [0, 1].map((v) => { const cv = document.createElement('canvas'); cv.width = 84; cv.height = 192; const c = cv.getContext('2d'), R = mulberry(900 + v); c.scale(3, 3); for (let k = 0; k < (v ? 26 : 34); k++) { const x = R() * 28, y = R() * 64, l = 9 + R() * 24, w = v ? 0.6 + R() * 1.1 : 1 + R() * 2.2; for (const o of [-64, 0]) { const g = c.createLinearGradient(0, y + o, 0, y + o + l); const col = v ? '255,255,255,' : R() < 0.35 ? '34,110,170,' : '190,236,248,'; g.addColorStop(0, 'rgba(' + col + '0)'); g.addColorStop(0.6, 'rgba(' + col + (v ? 0.95 : 0.6) + ')'); g.addColorStop(1, 'rgba(' + col + '0)'); c.fillStyle = g; c.fillRect(x, y + o, w, l); } } return cv; }); return fallCv;
  }
  function fallsFx(c, tx0, ty0, tx1, ty1, t) {
    for (const [x, y] of W.falls || []) {
      if (x < tx0 - 3 || x > tx1 + 3 || y < ty0 - 5 || y > ty1 + 3) continue;
      const px = x * TILE, py = y * TILE, tex = fallTex(), H = 36;
      c.save(); c.beginPath(); c.moveTo(px + 3, py - 2); c.quadraticCurveTo(px + 4, py + 14, px + 1.5, py + 35); c.lineTo(px + 30.5, py + 35); c.quadraticCurveTo(px + 28, py + 14, px + 29, py - 2); c.closePath(); c.clip();
      const g = c.createLinearGradient(px, 0, px + 32, 0); g.addColorStop(0, '#2b7fb0'); g.addColorStop(0.25, '#7fd0e4'); g.addColorStop(0.5, '#59b4d8'); g.addColorStop(1, '#1f629c'); c.fillStyle = g; c.fillRect(px, py - 3, 32, 40);
      [[0, 58], [1, 84]].forEach(([k, v]) => { const o = (t * v) % 64; for (let q = -1; q < 2; q++) c.drawImage(tex[k], px + 2 + k, py - 3 + o + q * 64 - 0, 28, 64); });
      const sh = c.createLinearGradient(0, py - 3, 0, py + 35); sh.addColorStop(0, 'rgba(255,255,255,.55)'); sh.addColorStop(0.2, 'rgba(255,255,255,0)'); sh.addColorStop(0.65, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,.75)'); c.fillStyle = sh; c.fillRect(px, py - 3, 32, H + 3); c.restore();
      // the stream above runs to the lip, faster as it nears, and is fed from both sides at its spring
      let top = y - 1; while (top > y - 8 && kind(x, top - 1) === 1) top--;
      if (kind(x, y - 1) === 1) { const y0 = top * TILE + 8, len = py - 4 - y0, a1 = new Path2D(), a2 = new Path2D(); for (let k = 0; k < 16; k++) { const h = hash2(k, x, 592), h2 = hash2(k, y, 593), e = (t * (0.34 + h * 0.16) * 64 / Math.max(40, len) + h2) % 1, q = e * e * 0.5 + e * 0.5, X = px + 4 + h * 24 + Math.sin(q * 5 + k) * 2 * (1 - q), Y = y0 + q * len, l = 4 + q * 9; const p = k % 3 ? a1 : a2; p.moveTo(X, Y); p.lineTo(lerp(X, px + 16, 0.08), Math.min(py - 3, Y + l)); }
        for (const d of [-1, 1]) if (kind(x + d, top) === 1) for (let k = 0; k < 4; k++) { const e = (t * 0.45 + k / 4) % 1, X = px + 16 + d * (40 - e * 34), Y = y0 + 4 + k * 4 + e * e * 8; a1.moveTo(X, Y); a1.lineTo(X - d * 7, Y + e * 4); }
        c.lineCap = 'round'; c.strokeStyle = 'rgba(236,252,255,.6)'; c.lineWidth = 1.3; c.stroke(a1); c.strokeStyle = 'rgba(20,86,140,.3)'; c.lineWidth = 2; c.stroke(a2); }
      // the smooth lip where the stream bends over
      ell(c, px + 16, py - 2.4, 12.6, 3.4, '#8fdcec'); ell(c, px + 14, py - 3.2, 9, 1.7, 'rgba(255,255,255,.85)');
      put(c, 'r_wet', px + 1, py + 2, 0.003, 0.72); put(c, 'r_wet', px + 31.5, py + 3, 0.0042, 0.8);
      // rings running out over the pool
      for (let k = 0; k < 4; k++) { const e = (t * 0.32 + k / 4) % 1, r = 15 + e * 50; c.strokeStyle = 'rgba(236,252,255,' + (0.6 * (1 - e) * (1 - e)).toFixed(3) + ')'; c.lineWidth = 2.2 - e; c.beginPath(); for (let m = 0; m < 4; m++) { const a = 0.12 + m * 0.74 + k * 0.2; c.moveTo(px + 16 + Math.cos(a) * r, py + 38 + Math.sin(a) * r * 0.5); c.ellipse(px + 16, py + 38, r, r * 0.5, 0, a, a + 0.56); } c.stroke(); }
      // the boil at the foot: shaded blue below, white on top
      ell(c, px + 16, py + 39, 22, 8, 'rgba(210,244,250,.45)');
      for (const [o, col, s] of [[2.4, '#8fcbe4', 1.08], [0, '#ffffff', 1]]) for (let k = 0; k < 9; k++) { const a = t * 3.4 + k * 1.9; ell(c, px + 1 + k * 3.8 + Math.sin(a * 0.7) * 1.2, py + 35.5 + Math.sin(a) * 1.8 + o + (k % 2) * 1.6, (4 + Math.sin(a * 1.2) * 1.2) * s, (3.2 + Math.sin(a) * 0.8) * s, col); }
      for (let k = 0; k < 7; k++) { const e = (t * 1.3 + k * 0.37) % 1, d = (k - 3) * 5; circ(c, px + 16 + d * (0.7 + e), py + 33 - Math.sin(e * Math.PI) * (9 + (k % 3) * 4) + e * 6, 1.3 * (1 - e * 0.5), 'rgba(255,255,255,.9)'); }
      for (let k = 0; k < 5; k++) { const e = (t * 0.25 + k / 5) % 1; circ(c, px + 4 + k * 6 + Math.sin(k * 5 + t * 0.6) * 5, py + 32 - e * 20, 6 + e * 8, 'rgba(240,252,255,' + (0.2 * Math.sin(e * Math.PI)).toFixed(3) + ')'); }
    }
  }

  // =====================================================================
  //  Hooks
  // =====================================================================
  const sg = sagaGroundFx; sagaGroundFx = function (c, tx0, ty0, tx1, ty1, t) {
    const far = Game.mode === 'play' && FAR.has(biomeAtPx(P.x, P.y)); WaterArt.keepGlints = far;
    if (far || !WaterArt.spr) return sg(c, tx0, ty0, tx1, ty1, t);
    if (ty0 < OVER_H && tx1 >= 133) { coastFx(c, tx0, ty0, tx1, ty1, t); sg(c, 0, 0, -1, -1, t); } else sg(c, tx0, ty0, tx1, ty1, t); // the empty range keeps the strikes and tentacles, and skips the old waves
    freshFx(c, tx0, ty0, tx1, ty1, t); ahead();
  };
  const h0 = hash2; hash2 = function (x, y, s = 0) { return s === 60 && !WaterArt.keepGlints ? 1 : h0(x, y, s); }; // seed 60 is only the row of white dashes in render(); see the report
  const paint = (cv, cx, cy) => {
    if (cx * CH >= 126 - CH && cy * CH < OVER_H && some(cx, cy, 1, (x, y) => W.biome[ti(x, y)] === B.COAST)) paintCoast(cv.getContext('2d'), cx, cy);
    if (some(cx, cy, 2, (x, y) => kind(x, y) === 1)) noteFresh(cx, cy, paintFresh(cv.getContext('2d'), cx, cy)); else WaterArt.fresh.delete(cx + ',' + cy);
  };
  /** Paints one chunk ahead of the hero at a time, so that walking along the shore never stutters. */
  let tick = 0;
  function ahead() {
    if (Game.mode !== 'play' || !P.moving || ++tick % 5 || P.y >= OVER_H * TILE) return;
    const cs = CH * TILE, hw = Game.vw / Game.cam.scale / 2, hh = Game.vh / Game.cam.scale / 2, px = Game.cam.x + P.fx * 170, py = Game.cam.y + P.fy * 170;
    for (let y = Math.max(0, Math.floor((py - hh) / cs)); y <= Math.min(Math.floor((OVER_H - 1) / CH), Math.floor((py + hh) / cs)); y++) for (let x = Math.max(0, Math.floor((px - hw) / cs)); x <= Math.min(MAP_W / CH - 1, Math.floor((px + hw) / cs)); x++) { if (!chunks.has(x + ',' + y)) { getChunk(x, y); return; } if (x >= 16 && !WaterArt.sheets.has(x + ',' + y)) { sheetAt(x, y); return; } }
  }
  let hooked = false;
  const bs = buildSprites; buildSprites = function () {
    bs(); buildDecor(); WaterArt.sheets.clear(); WaterArt.fresh.clear();
    if (hooked) return; hooked = true;
    const lf = lvFinish; lvFinish = function (cv, cx, cy) { lf(cv, cx, cy); paint(cv, cx, cy); }; // art_trees.js hooks first (inside bs), so this runs after its turf and lily pads
    lvFx = function (c, tx0, ty0, tx1, ty1, t) { lvHopTick(t); fallsFx(c, tx0, ty0, tx1, ty1, t); };
  };
  const gw = genWorld; genWorld = function () { gw(); seaD = null; WaterArt.sheets.clear(); WaterArt.fresh.clear(); };
  WaterArt.reset = () => { seaD = null; WaterArt.sheets.clear(); WaterArt.fresh.clear(); };
  Object.assign(WaterArt, { shoreLines, sheetAt, paint, coastFx, freshFx, reefAt, fresh_: fresh });
}
