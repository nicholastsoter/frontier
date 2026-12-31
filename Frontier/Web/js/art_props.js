'use strict';
/* art_props.js: buildings, villagers and man-made things, redrawn in layers. Everything that does not move is
   painted once into a small sprite; only smoke, flames, flags, cloth, eyes, arms and legs are drawn each frame.
   Loaded just before levels.js, which wraps drawProp and drawNPC again for its form shading. */

const ART_PROPS = {};   // kind -> (c, p), checked before the older drawings; returning false hands the prop back to the old drawing
const ART_GLOW = {};    // kind -> (p) => [[dx, dy, radius, strength], ...]: warm light added over the dark at night

{
  const INK = '24,26,78';
  const WOOD = { hi: '#e3b67c', lt: '#c08c58', md: '#96653f', dk: '#6c4433', dp: '#452c3c' };
  const WOOD2 = { hi: '#c08c58', lt: '#96653f', md: '#6c4433', dk: '#53343a', dp: '#38233a' }; // the same timber on the shaded side
  const GREYWOOD = { hi: '#d8d0c0', lt: '#b3a696', md: '#8b7d74', dk: '#645a5e', dp: '#403a4c' };
  const IRON = { hi: '#dfe6ee', lt: '#a9b4c2', md: '#77829a', dk: '#4f5873', dp: '#333a55' };
  const STONE = { hi: '#e6e3f0', lt: '#c0bdd2', md: '#9693b0', dk: '#737093', dp: '#4a4670' };
  const cache = new Map();
  const spr = (key, w, h, ax, ay, fn) => { let s = cache.get(key); if (!s) cache.set(key, s = makeSprite(w, h, ax, ay, fn)); return s; };
  const put = (c, s, x, y) => c.drawImage(s.cv, x - s.ax, y - s.ay, s.w, s.h);
  const cast = (c, pts, a = 0.27) => poly(c, pts, 'rgba(' + INK + ',' + a + ')');
  const contact = (c, x, y, rx, ry, a = 0.34) => ell(c, x, y, rx, ry, 'rgba(' + INK + ',' + a + ')');
  const grad = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const path = (c, pts) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); };
  const curve = (c, x0, y0, qx, qy, x1, y1, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(qx, qy, x1, y1); c.stroke(); };
  const R = (i, j, s) => hash2(i, j, s);
  const nearPx = (p, r) => dist(P.x, P.y, p.x, p.y) < r;
  const WSH = [[0, 'rgba(255,240,200,.2)'], [0.48, 'rgba(38,24,92,0)'], [1, 'rgba(38,24,92,.4)']]; // lit left, shaded right

  /** A timber: dark body, mid tone, lit edge. */
  const beam = (c, x0, y0, x1, y1, w, W1 = WOOD) => {
    c.lineCap = 'butt';
    const ln = (dx, dy, col, ww) => { c.strokeStyle = col; c.lineWidth = ww; c.beginPath(); c.moveTo(x0 + dx, y0 + dy); c.lineTo(x1 + dx, y1 + dy); c.stroke(); };
    const vert = Math.abs(y1 - y0) > Math.abs(x1 - x0), o = (k) => (vert ? [k * w, 0] : [0, k * w]);
    ln(0, 0, W1.dk, w); ln(...o(-0.17), W1.md, w * 0.64); ln(...o(-0.34), W1.lt, w * 0.3);
  };
  /** Planks side by side across a rectangle. */
  const planks = (c, x, y, w, h, n, W1, seed, vertical) => {
    c.fillStyle = W1.dk; c.fillRect(x, y, w, h);
    for (let i = 0; i < n; i++) {
      const s = R(i, seed, 11), a = (vertical ? w : h) / n;
      const px = vertical ? x + i * a : x, py = vertical ? y : y + i * a, pw = vertical ? a - 0.7 : w, ph = vertical ? h : a - 0.7;
      c.fillStyle = s < 0.3 ? W1.lt : W1.md; c.fillRect(px, py, pw, ph);
      if (s > 0.3 && s < 0.7) { c.fillStyle = 'rgba(255,225,170,.14)'; c.fillRect(px, py, pw, ph); }
      c.fillStyle = 'rgba(255,232,186,.34)'; vertical ? c.fillRect(px, py, 0.7, ph) : c.fillRect(px, py, pw, 0.7);
      const g = R(i, seed, 12); c.fillStyle = 'rgba(60,32,44,.28)';
      if (vertical) c.fillRect(px + a * (0.3 + g * 0.35), py + h * g * 0.4, 0.5, h * 0.5); else c.fillRect(px + w * g * 0.5, py + a * (0.35 + g * 0.3), w * 0.35, 0.5);
    }
  };
  /** Coursed stone: each block has its own tone, a lit top edge and a dark joint. */
  const courses = (c, x, y, w, h, rh, bw, S1, seed) => {
    c.fillStyle = S1.dp; c.fillRect(x, y, w, h);
    for (let r = 0; r < Math.ceil(h / rh); r++) {
      let bx = x - (r % 2 ? bw * 0.5 : 0) - R(r, seed, 21) * 2, k = 0;
      while (bx < x + w) {
        const ww = bw * (0.75 + R(r, k, seed) * 0.6), t = R(k, r, seed + 1), x0 = Math.max(x, bx), x1 = Math.min(x + w, bx + ww - 0.8), y0 = y + r * rh, hh = Math.min(rh - 0.8, y + h - y0);
        if (x1 > x0 + 0.4 && hh > 0.5) {
          rrect(c, x0, y0, x1 - x0, hh, 0.9, t < 0.3 ? S1.dk : t < 0.75 ? S1.md : S1.lt);
          c.fillStyle = 'rgba(255,255,255,.26)'; c.fillRect(x0 + 0.3, y0 + 0.1, x1 - x0 - 0.4, 0.8);
          c.fillStyle = 'rgba(' + INK + ',.16)'; c.fillRect(x0 + 0.3, y0 + hh - 1, x1 - x0 - 0.4, 1);
        }
        bx += ww; k++;
      }
    }
  };
  /** Overlapping rows of shingles on a slope: ridge tx0..tx1 at ty, eave bx0..bx1 at by. */
  const shingles = (c, tx0, tx1, ty, bx0, bx1, by, rows, cols, seed) => {
    c.save(); path(c, [tx0, ty, tx1, ty, bx1, by + 3, bx0, by + 3]); c.clip();
    c.fillStyle = cols.dp; c.fillRect(bx0 - 4, ty - 2, bx1 - bx0 + 8, by - ty + 8);
    const rh = (by - ty) / rows;
    for (let r = rows - 1; r >= 0; r--) {
      const y0 = ty + r * rh, sw = 5.4 + r * 0.16, off = (r % 2) * sw * 0.5 + R(r, seed, 31), n = Math.ceil((bx1 - bx0) / sw) + 2;
      for (let k = -1; k < n; k++) {
        const x = bx0 - 2 + k * sw + off, t = R(k + 2, r, seed), dy = (R(k + 2, r, seed + 3) - 0.5) * 1.1;
        rrect(c, x + 0.2, y0 - 1 + dy, sw - 0.2, rh + 2.6, [0, 0, 2.2, 2.2], 'rgba(40,18,52,.5)');
        rrect(c, x + 0.1, y0 - 1 + dy, sw - 0.6, rh + 1.5, [0, 0, 2, 2], t < 0.2 ? cols.dk : t < 0.62 ? cols.md : t < 0.9 ? cols.lt : cols.hi);
        c.fillStyle = 'rgba(255,240,210,.2)'; c.fillRect(x + 0.5, y0 + 1 + dy, 0.8, rh - 1.2);
      }
    }
    c.fillStyle = grad(c, tx0 - 4, ty, bx1, by, [[0, 'rgba(255,244,206,.32)'], [0.4, 'rgba(255,244,206,0)'], [0.62, 'rgba(38,24,92,0)'], [1, 'rgba(38,24,92,.42)']]); c.fillRect(bx0 - 4, ty - 2, bx1 - bx0 + 8, by - ty + 8);
    c.restore();
  };
  /** Layered thatch inside a clip path. */
  const THATCH = { hi: '#f3dc9a', lt: '#dcbb70', md: '#bd9550', dk: '#8e683c', dp: '#5b4038' };
  const thatch = (c, pts, rows, T1, seed) => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
    const cx = (x0 + x1) / 2, rh = (y1 - y0) / rows;
    c.save(); path(c, pts); c.clip(); c.fillStyle = T1.md; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.lineCap = 'butt';
    for (let r = rows - 1; r >= 0; r--) {
      const a = y0 + r * rh, n = Math.ceil((x1 - x0) / 1.25);
      for (let pass = 0; pass < 2; pass++) for (let k = 0; k < n; k++) {
        const x = x0 + k * 1.25, t = R(k, r, seed + pass), e = a + rh * 1.12 + R(k, r, seed + 5) * 2.4, ln = (x - cx) * 0.1;
        c.strokeStyle = pass ? (t < 0.2 ? T1.dk : t < 0.55 ? T1.md : t < 0.86 ? T1.lt : T1.hi) : T1.dp; c.lineWidth = pass ? 1.35 : 1.7;
        c.beginPath(); c.moveTo(x - ln, a - 1); c.lineTo(x, e + (pass ? 0 : 1.5)); c.stroke();
      }
    }
    c.fillStyle = grad(c, x0, y0, x1, y1, [[0, 'rgba(255,248,214,.3)'], [0.42, 'rgba(255,248,214,0)'], [0.58, 'rgba(38,24,92,0)'], [1, 'rgba(38,24,92,.46)']]); c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.restore();
  };
  const fringe = (c, x0, x1, y, T1, seed, sag = 0) => { for (let x = x0; x <= x1; x += 1.2) { const k = (x - x0) / (x1 - x0), yy = y + Math.sin(k * Math.PI) * sag, q = Math.round((x + 60) * 3), l = 2.2 + R(q, seed, 41) * 3, t = R(q, seed, 42) + (k - 0.5) * 0.5; line(c, x, yy, x + (k - 0.5) * 1.5, yy + l, t < 0.35 ? T1.lt : t < 0.75 ? T1.md : T1.dk, 1.2); } };
  const moss = (c, x, y, w, seed) => { for (let k = 0; k < w * 1.5; k++) { const mx = x + (R(k, seed, 1) - 0.5) * w, my = y + (R(k, seed, 2) - 0.5) * 3.4 - Math.abs(mx - x) * 0.1; circ(c, mx + 0.4, my + 0.5, 1.2, '#3f6b3c'); circ(c, mx, my, 0.95, k % 3 ? '#6f9f4a' : '#a9cf66'); } };
  const flowers = (c, x, y, w, n, seed, cols = ['#ff7f9c', '#ffd23e', '#ffffff', '#d59cff']) => {
    for (let k = 0; k < n; k++) { const fx = x + (k + 0.5) * w / n; ell(c, fx + 0.5, y + 0.6, 2.1, 1.9, '#2c6b3c'); ell(c, fx - 0.3, y - 0.3, 1.7, 1.4, '#57a344'); }
    for (let k = 0; k < n * 1.4; k++) { const fx = x + R(k, seed, 51) * w, fy = y - 1.4 - R(k, seed, 52) * 2; circ(c, fx + 0.3, fy + 0.4, 1.25, 'rgba(60,20,60,.35)'); circ(c, fx, fy, 1.15, cols[Math.floor(R(k, seed, 53) * cols.length)]); circ(c, fx - 0.25, fy - 0.3, 0.45, 'rgba(255,255,255,.75)'); }
  };
  const lamp = (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = IRON.dp; c.lineWidth = 0.9; c.beginPath(); c.arc(0, -4.6, 1.6, Math.PI, 0); c.stroke(); poly(c, [-2.8, -3, 0, -5, 2.8, -3], IRON.dk); rrect(c, -2.2, -3, 4.4, 5.6, 0.8, '#ffcf6a'); rrect(c, -1.4, -2.4, 1.4, 4.2, 0.6, '#fff3c0'); c.fillStyle = IRON.dp; c.fillRect(-0.35, -3, 0.7, 5.6); rrect(c, -2.8, 2.2, 5.6, 1.5, 0.5, IRON.dp); c.restore(); };
  const barrel = (c, x, y, s = 1) => { // y = base
    c.save(); c.translate(x, y); c.scale(s, s); cast(c, [-5, 0, 5, 0, 13, 5, 6, 6], 0.25); c.save(); c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(-7, -7, -5, -13); c.lineTo(5, -13); c.quadraticCurveTo(7, -7, 5, 0); c.quadraticCurveTo(0, 2, -5, 0); c.closePath(); c.clip();
    planks(c, -7, -14, 14, 17, 6, WOOD, 7, true); c.fillStyle = IRON.dk; c.fillRect(-7, -11, 14, 1.8); c.fillRect(-7, -4, 14, 1.8); c.fillStyle = IRON.lt; c.fillRect(-6, -11, 4, 0.7); c.fillRect(-6, -4, 4, 0.7);
    c.fillStyle = grad(c, -7, 0, 7, 0, [[0, 'rgba(255,240,200,.2)'], [0.45, 'rgba(40,24,90,0)'], [1, 'rgba(40,24,90,.5)']]); c.fillRect(-7, -14, 14, 17); c.restore();
    ell(c, 0, -13, 5, 2, WOOD.dk); ell(c, -0.3, -13.2, 4, 1.4, WOOD.lt); c.restore(); };
  const box = (c, x, y, w, h, d = 4) => { // a slatted crate: front, lit top, shaded end. y = base
    cast(c, [x, y, x + w, y, x + w + 9, y + 5, x + 8, y + 5], 0.24); poly(c, [x + w, y, x + w + d * 0.7, y - d * 0.7, x + w + d * 0.7, y - h - d * 0.7, x + w, y - h], WOOD.dp); poly(c, [x, y - h, x + d * 0.7, y - h - d * 0.7, x + w + d * 0.7, y - h - d * 0.7, x + w, y - h], WOOD.hi);
    planks(c, x, y - h, w, h, 3, WOOD, Math.round(x + h + 60)); line(c, x + 1, y - 1, x + w - 1, y - h + 1, WOOD.dk, 1.8); line(c, x + 0.8, y - 1.6, x + w - 1.2, y - h + 0.4, WOOD.lt, 0.8); c.strokeStyle = WOOD.dk; c.lineWidth = 0.8; c.strokeRect(x + 0.4, y - h + 0.4, w - 0.8, h - 0.8); };
  const sack = (c, x, y, s = 1, col = ['#f0dfb8', '#cdb185', '#94765e']) => { c.save(); c.translate(x, y); c.scale(s, s); contact(c, 2, 0.6, 7, 2, 0.32); const sh = (k) => { c.beginPath(); c.moveTo(-2 * k, -9.6); c.bezierCurveTo(-8 * k, -8, -7 * k, 1, -3 * k, 1); c.lineTo(3 * k, 1); c.bezierCurveTo(7 * k, 1, 8 * k, -8, 2 * k, -9.6); c.closePath(); }; c.fillStyle = col[2]; sh(1); c.fill(); c.save(); sh(1); c.clip(); ell(c, -1.6, -3.6, 5.4, 6.4, col[1]); ell(c, -2.6, -4.6, 3.4, 4.6, col[0]); curve(c, 1, -9, 2.4, -5, 1.6, -1, col[2], 0.7); c.restore(); poly(c, [-2, -9.4, -3.2, -12.4, 0, -11.4, 3.2, -12.6, 2, -9.4], col[1]); line(c, -2.2, -9.4, 2.2, -9.4, '#8f5236', 1.2); c.restore(); };
  const smoke = (c, x, y, t, n, rise, col = '244,244,252') => { for (let i = 0; i < n; i++) { const k = (t * 0.22 + i / n) % 1, a = Math.min(1, k * 5) * (1 - k), xx = x + Math.sin(k * 5 + i * 2 + t * 0.3) * 2.2 * k + k * 5; circ(c, xx, y - k * rise, 1.8 + k * 4, 'rgba(120,116,160,' + a * 0.2 + ')'); circ(c, xx - 0.7, y - 0.9 - k * rise, 1.5 + k * 3.5, 'rgba(' + col + ',' + a * 0.5 + ')'); } };
  const flame = (c, x, y, w, h, t, ph, col) => { const s = Math.sin(t * 9 + ph) * w * 0.28, s2 = Math.sin(t * 13 + ph * 2) * w * 0.16, hh = h * (1 + Math.sin(t * 11 + ph) * 0.1); c.fillStyle = col; c.beginPath(); c.moveTo(x, y + 1.5); c.bezierCurveTo(x - w * 1.25, y, x - w * 0.9 + s2, y - hh * 0.45, x + s, y - hh); c.bezierCurveTo(x + w * 0.45 + s2, y - hh * 0.6, x + w * 1.35, y - hh * 0.2, x, y + 1.5); c.fill(); };

  // ---------- Houses: 0 smithy, 1 bakery, 2 herbalist, 3 storehouse ----------
  const ROOFS = [
    { hi: '#ef9a72', lt: '#d5694a', md: '#b94d3c', dk: '#943a38', dp: '#5e2438' },
    { hi: '#9cc4dc', lt: '#6b9dc0', md: '#4d7da6', dk: '#3b608a', dp: '#27385f' },
    THATCH,
    { hi: '#b3d08a', lt: '#7fae62', md: '#5c8f54', dk: '#42704a', dp: '#24463f' },
  ];
  const PLASTER = [['#efdcb4', '#d3ba8e'], ['#f3e4d2', '#d6bfac'], ['#efe6c6', '#d3c194'], ['#eadcc2', '#cdb796']];
  const SHUT = ['#4f8f86', '#c9674f', '#7a9a52', '#b8693f'];
  const WINS = [[[-25, -20, 8, 9], [-11.5, -46, 7, 7]], [[-22.5, -21, 9.5, 10], [4, -21, 9.5, 10], [-20, -50, 8, 8], [8, -50, 8, 8]], [[-23, -20, 9, 9]], [[13, -21, 9.5, 10]]]; // [x, y, w, h]; the same list lights them at night
  const DOOR = [[-7, 11], [-4.5, 12], [0, 13], [-9, 20]], LAMPX = [1.6, -14.4, -9.4, 6];
  const windowDay = (c, x, y, w, h, shut) => {
    if (shut) for (const sx of [x - 4.6, x + w + 0.8]) { rrect(c, sx, y - 0.4, 3.8, h + 0.8, 0.5, shut); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(sx, y - 0.4, 0.7, h + 0.8); c.fillStyle = 'rgba(30,20,70,.3)'; for (let k = 1; k < 5; k++) c.fillRect(sx + 0.7, y + k * h / 5, 2.6, 0.7); }
    rrect(c, x - 1.2, y - 1.2, w + 2.4, h + 2.4, 0.8, WOOD.dk); c.fillStyle = WOOD.lt; c.fillRect(x - 1.2, y - 1.2, w + 2.4, 0.9); c.fillRect(x - 1.2, y - 1.2, 0.8, h + 2.4);
    c.fillStyle = grad(c, x, y, x + w, y + h, [[0, '#cfeef2'], [0.45, '#7fb4c8'], [1, '#47708f']]); c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(30,24,80,.4)'; c.fillRect(x, y, w, 1.5); c.fillRect(x, y, 1, h);
    poly(c, [x + 1.4, y + h - 1, x + w * 0.55, y + 1.8, x + w * 0.8, y + 1.8, x + w * 0.4, y + h - 1], 'rgba(255,255,255,.33)');
    c.fillStyle = WOOD.dk; c.fillRect(x + w / 2 - 0.5, y, 1, h); c.fillRect(x, y + h * 0.48, w, 1);
    rrect(c, x - 2, y + h + 0.9, w + 4, 1.8, 0.5, WOOD.md); c.fillStyle = WOOD.hi; c.fillRect(x - 2, y + h + 0.9, w + 4, 0.6);
  };
  const windowNight = (c, x, y, w, h) => {
    c.fillStyle = grad(c, x, y, x, y + h, [[0, '#ffb648'], [0.55, '#ffd873'], [1, '#fff2bd']]); c.fillRect(x, y, w, h);
    ell(c, x + w * 0.24, y + h * 0.4, w * 0.13, h * 0.5, 'rgba(196,96,40,.35)');
    c.fillStyle = '#7a4630'; c.fillRect(x + w / 2 - 0.5, y, 1, h); c.fillRect(x, y + h * 0.48, w, 1);
  };
  const flowerBox = (c, x, y, w, seed) => { rrect(c, x, y, w, 3.6, 0.6, WOOD.dk); c.fillStyle = WOOD.lt; c.fillRect(x, y, w, 1); c.fillStyle = 'rgba(30,20,70,.3)'; c.fillRect(x + 0.6, y + 3.6, w, 1.4); flowers(c, x + 0.5, y - 0.4, w - 1, 4, seed); };
  const doorway = (c, x, top, w, col, arch, dbl) => { // x = centre; two worn steps in front
    const h = 3 - top, rr = arch ? Math.min(w / 2, 7) : 0.6;
    rrect(c, x - w / 2 - 2, top - 2, w + 4, h + 2, [rr + 2, rr + 2, 0, 0], WOOD.dp); rrect(c, x - w / 2 - 2, top - 2, w + 3, h + 2, [rr + 2, rr, 0, 0], WOOD.md);
    c.save(); c.beginPath(); c.roundRect(x - w / 2, top, w, h, [rr, rr, 0, 0]); c.clip(); c.fillStyle = '#2c1c34'; c.fillRect(x - w / 2, top, w, h);
    planks(c, x - w / 2 + 0.7, top + 0.8, w + 1, h, dbl ? 7 : 4, { hi: '#fff', lt: col[0], md: col[1], dk: col[2] }, 3, true);
    c.fillStyle = IRON.dp; for (const q of [0.24, 0.72]) { c.fillRect(x - w / 2, top + h * q, w * (dbl ? 0.36 : 0.72), 1.5); if (dbl) c.fillRect(x + w * 0.14, top + h * q, w * 0.4, 1.5); }
    if (dbl) { c.fillStyle = '#2c1c34'; c.fillRect(x - 0.5, top, 1, h); }
    c.fillStyle = 'rgba(34,22,84,.38)'; c.fillRect(x - w / 2, top, w + 1, 3); c.restore();
    for (const q of dbl ? [-2, 2] : [w * 0.28]) { circ(c, x + q + 0.2, top + h * 0.55, 1.15, '#7a5520'); circ(c, x + q, top + h * 0.53, 0.85, '#ffd76a'); }
    rrect(c, x - w / 2 - 3, 3, w + 6, 3.6, 0.8, STONE.dk); c.fillStyle = STONE.hi; c.fillRect(x - w / 2 - 2.7, 3, w + 5.4, 1.3); rrect(c, x - w / 2 - 5, 6.3, w + 10, 3.4, 1, STONE.dp); rrect(c, x - w / 2 - 5, 6.3, w + 9.4, 2.2, 0.8, STONE.lt);
  };
  const hangSign = (c, x, y, icon) => { // a painted trade sign on an iron bracket
    line(c, x - 7, y - 7, x + 7, y - 7, IRON.dp, 1.5); curve(c, x - 7, y - 3, x - 3, y - 4, x - 1, y - 7, IRON.dp, 1); for (const o of [-4, 4]) line(c, x + o, y - 7, x + o, y - 4.6, IRON.dk, 0.8);
    rrect(c, x - 5.8, y - 4.6, 12.4, 10.4, 2.4, 'rgba(30,18,60,.45)'); rrect(c, x - 6.4, y - 5, 12.4, 10, 2.4, WOOD.dk); rrect(c, x - 5.6, y - 4.3, 10.8, 8.6, 2, '#f6e8c6'); c.save(); c.translate(x - 0.2, y); icon(c); c.restore(); };
  const anvil = (c, x, y) => { contact(c, x + 2, y + 0.6, 8, 2.4, 0.36); poly(c, [x - 5, y, x - 4.4, y - 5.4, x + 4.4, y - 5.4, x + 5, y], WOOD.dk); poly(c, [x - 5, y, x - 4.4, y - 5.4, x + 0.6, y - 5.4, x + 0.8, y], WOOD.lt); ell(c, x, y - 5.4, 4.4, 1.5, WOOD.hi); poly(c, [x - 3.4, y - 5.4, x - 2, y - 8, x + 2.4, y - 8, x + 3.8, y - 5.4], IRON.dp); poly(c, [x - 9, y - 11.6, x + 6, y - 11.6, x + 5, y - 8, x - 3, y - 8], IRON.dk); poly(c, [x - 9, y - 11.8, x + 6, y - 11.8, x + 6, y - 10.4, x - 6, y - 10.4], IRON.hi); };
  const houseBody = (v) => (c) => {
    const [pl, pd] = PLASTER[v], RF = ROOFS[v];
    cast(c, [-26, 5, 28, 5, 37, -5, 63, 9, 57, 20, 5, 20], 0.24); contact(c, 5, 5, 34, 4.4, 0.26);
    poly(c, [28, 5, 36.5, -3, 36.5, -38, 28, -30], '#6d5a78'); poly(c, [28, 5, 36.5, -3, 36.5, -8, 28, -0.5], '#443c60'); line(c, 36, -4, 36, -36, '#3d2a42', 1.6); // side wall, turned from the light
    if (v === 0) { courses(c, -28, -32, 56, 36, 4.4, 8, { lt: '#c9c0c6', md: '#a69cab', dk: '#847b94', dp: '#5b5276' }, 61); c.fillStyle = grad(c, -28, 0, 28, 0, WSH); c.fillRect(-28, -32, 56, 36); }
    else {
      if (v === 3) { planks(c, -28, -32, 56, 36, 12, { lt: '#cfa06a', md: '#b28352', dk: '#7f5740' }, 19, true); c.fillStyle = grad(c, -28, 0, 28, 0, WSH); c.fillRect(-28, -32, 56, 36); }
      else { c.fillStyle = grad(c, -28, 0, 28, 0, [[0, pl], [0.5, pl], [1, pd]]); c.fillRect(-28, -32, 56, 36); for (let k = 0; k < 16; k++) ell(c, -26 + R(k, v, 61) * 52, -22 + R(k, v, 62) * 20, 1.5 + R(k, v, 63) * 3, 0.9, k % 2 ? 'rgba(255,255,240,.3)' : 'rgba(150,110,90,.16)'); }
      courses(c, -28.5, -3, 57, 8, 3.9, 7, STONE, 70 + v); c.fillStyle = 'rgba(' + INK + ',.2)'; c.fillRect(6, -3, 22.5, 8);
    }
    beam(c, -26.6, -30, -26.6, -1, 3.2); beam(c, 26.6, -30, 26.6, -1, 3.2); if (v) beam(c, -28, -3.6, 28, -3.6, 2.4);
    for (const bx of [[], [-12, 1.8, 16.4], [-10.5, 10.5], [4, 10.2]][v]) beam(c, bx, -30, bx, -3, 2.4);
    if (v === 1) beam(c, 25, -25, 17.5, -4.5, 2);
    c.fillStyle = 'rgba(38,24,92,.16)'; c.fillRect(8, -30, 20, 27);
    doorway(c, DOOR[v][0], [-18, -18, -17.5, -19][v], DOOR[v][1], [['#5fa08e', '#3f7f78', '#295a60'], ['#d98a4f', '#b4643c', '#7f4034'], ['#8fb064', '#66854a', '#40583c'], ['#c78d58', '#a06a42', '#66433a']][v], v !== 1, v === 3);
    WINS[v].forEach(([x, y, w, h], i) => { if (y > -30) { windowDay(c, x, y, w, h, v && v !== 3 && (v !== 1 || i) ? SHUT[v] : 0); if (v === 2 || (v === 1 && !i)) flowerBox(c, x - 1.5, y + h + 1.8, w + 3, v * 7 + i); } });
    if (v === 0) { // the open forge: a stone arch, a bed of coals, an anvil on its stump, tongs on the wall
      rrect(c, 6, -21, 20, 25, [9, 9, 0, 0], STONE.dp); for (let k = 0; k < 7; k++) { const a = Math.PI + (k + 0.5) * Math.PI / 7; c.save(); c.translate(16 + Math.cos(a) * 9.4, -11.6 + Math.sin(a) * 9); c.rotate(a); rrect(c, -2.2, -2, 4.4, 4, 0.8, k < 4 ? STONE.hi : STONE.md); c.restore(); }
      rrect(c, 9, -17.6, 14, 22, [7, 7, 0, 0], '#1b1024'); rrect(c, 9, -5, 14, 9, 0, STONE.dk); c.fillStyle = STONE.lt; c.fillRect(9, -5, 14, 1.4); for (let k = 0; k < 12; k++) circ(c, 10.6 + k * 0.98, -5.8 - R(k, 2, 6) * 2, 1.3, ['#d9402e', '#ff8a3c', '#5b2a34'][k % 3]);
      anvil(c, 17, 10); line(c, 24, 9, 27, -4, WOOD.md, 1.6); rrect(c, 24.6, -8, 5.4, 4, 0.6, IRON.dk); c.fillStyle = IRON.hi; c.fillRect(24.6, -8, 5, 1);
      for (let r = 0; r < 2; r++) for (let k = 0; k < 3 - r; k++) { const lx = -26 + r * 2.8 + k * 5.2, ly = 5.6 - r * 4.3; circ(c, lx, ly, 2.9, WOOD.dp); circ(c, lx - 0.3, ly - 0.3, 2.4, k % 2 ? WOOD.hi : '#d8a468'); c.strokeStyle = 'rgba(120,66,44,.6)'; c.lineWidth = 0.6; c.beginPath(); c.arc(lx - 0.3, ly - 0.3, 1.3, 0, TAU); c.stroke(); }
    }
    if (v === 1) { // bread cooling on the sill, flour by the door
      for (const q of [5.4, 9, 12.4]) { ell(c, q + 0.3, -9.6, 2.2, 1.6, '#8f5236'); ell(c, q, -10, 2, 1.3, '#e2a55c'); line(c, q - 0.8, -10.6, q, -9.8, '#ffe6b0', 0.6); }
    }
    if (v === 2) { // a rail of drying herbs, a shelf of jars, pots underneath
      line(c, 11, -23.5, 25, -23.5, WOOD.dk, 1.3); [['#86b85c', '#4f8a48'], ['#c79bd6', '#7d5a9a'], ['#e3c06c', '#a8843e'], ['#7fae62', '#3f7a4a']].forEach(([a, b], k) => { const x = 12.8 + k * 3.6; line(c, x, -23.5, x, -21.6, '#f1e4c4', 0.7); for (let m = -2; m <= 2; m++) line(c, x, -21.6, x + m * 0.85, -15.6 + Math.abs(m) * 0.7, m > 0 ? b : a, 1); line(c, x - 0.9, -21, x + 0.9, -21, '#c9563f', 0.9); });
      line(c, 11, -8, 25, -8, WOOD.dk, 2); line(c, 11, -8.7, 25, -8.7, WOOD.hi, 0.7); [['#7fd3c0', 13], ['#d59cff', 17], ['#ffb14a', 21], ['#9ad06a', 24]].forEach(([col, x], k) => { rrect(c, x - 1.5, -12.6 - (k % 2), 3, 4 + (k % 2), 0.9, col); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - 1, -12.2, 0.6, 2.6); });
    }
    if (v === 3) for (let k = 0; k < 2; k++) { sack(c, -25 + k * 1, 6.4 - k * 5, 0.75 - k * 0.1); }
    c.fillStyle = grad(c, 0, -28, 0, -15, [[0, 'rgba(34,22,84,.62)'], [0.55, 'rgba(34,22,84,.34)'], [0.6, 'rgba(34,22,84,.1)'], [1, 'rgba(34,22,84,0)']]); c.fillRect(-28, -28, 56, 13); // shade of the eaves
    if (v === 2) {
      poly(c, [33, -25, 42, -34, 30, -66, 24, -66], '#5b4038');
      thatch(c, [-38, -23, -35, -32, -29, -56, -22, -67, 22, -67, 29, -57, 34, -34, 38, -24, 20, -21, 0, -22.5, -20, -21], 5, THATCH, 9); fringe(c, -37, 37, -24, THATCH, 5, 2);
      c.save(); c.beginPath(); c.roundRect(-25, -71, 50, 9.5, 4); c.clip(); c.fillStyle = THATCH.lt; c.fillRect(-25, -72, 50, 11); for (let k = 0; k < 42; k++) line(c, -25 + k * 1.2, -72, -24 + k * 1.2, -61, R(k, 3, 9) < 0.5 ? THATCH.md : THATCH.hi, 0.8); c.fillStyle = grad(c, 0, -71, 0, -61, [[0, 'rgba(255,250,214,.35)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(60,30,60,.45)']]); c.fillRect(-25, -72, 50, 11); c.restore();
      for (let k = 0; k < 9; k++) { const x = -22 + k * 5; line(c, x, -62, x + 2.5, -69, THATCH.dp, 0.9); line(c, x + 2.5, -69, x + 5, -62, THATCH.dp, 0.9); }
      moss(c, -25, -36, 13, 2); moss(c, 15, -30, 12, 5); moss(c, -8, -58, 8, 6);
    } else {
      poly(c, [34, -25.5, 42.5, -34, 33, -67, 28, -68], RF.dp);
      shingles(c, -29, 29, -67, -37, 35, -25, 7, RF, 100 + v);
      line(c, -36.5, -23, 34.6, -23, WOOD.dp, 2); line(c, -36.5, -23.7, 34, -23.7, WOOD.md, 0.9); line(c, -37, -24, -29.4, -66.5, RF.dp, 2.6); line(c, -37.3, -24.5, -29.8, -66.5, RF.hi, 1.3);
      for (let k = 0; k < 10; k++) { const x = -30 + k * 6; rrect(c, x, -70, 6.6, 5.4, 2.2, RF.dp); rrect(c, x, -70.4, 6, 4.4, 2, k % 3 ? RF.lt : RF.md); rrect(c, x + 0.8, -70, 3.4, 1.2, 0.6, RF.hi); }
      if (v !== 1) { moss(c, 21, -29, 12, v); moss(c, -25, -36, 8, v + 4); moss(c, 8, -52, 6, v + 7); }
    }
    const gable = (x, base, hw, top) => {
      cast(c, [x + hw - 4, base + 1, x + hw + 9, base + 4, x + 6, top + 4], 0.34);
      poly(c, [x - hw + 2, base, x + hw - 2, base, x, top + 3], grad(c, x - hw, 0, x + hw, 0, [[0, pl], [0.5, pl], [1, pd]])); beam(c, x - hw + 3, base - 0.8, x + hw - 3, base - 0.8, 2);
      poly(c, [x - hw - 3, base + 1, x, top - 3, x, top + 2, x - hw + 1.5, base + 2.5], RF.lt); poly(c, [x + hw + 3, base + 1, x, top - 3, x, top + 2, x + hw - 1.5, base + 2.5], RF.dk); line(c, x - hw - 2.6, base + 0.6, x, top - 2.6, RF.hi, 1.1);
      for (const s of [-1, 1]) { line(c, x + s * (hw - 2), base + 2, x, top + 2.6, 'rgba(34,22,84,.55)', 1.2); for (let k = 1; k < 5; k++) { const q = k / 5; line(c, lerp(x + s * (hw + 2.4), x, q), lerp(base + 1, top - 2.6, q), lerp(x + s * (hw - 1), x, q), lerp(base + 2.2, top + 2, q), s < 0 ? RF.dk : RF.dp, 0.7); } }
    };
    if (v === 0) { gable(-8, -34, 14, -60); windowDay(c, -11.5, -46, 7, 7); beam(c, -8, -56, -8, -48, 1.6); }
    if (v === 3) { gable(-9, -32, 15, -60); rrect(c, -13.6, -47, 9.2, 11, 0.6, WOOD.dp); planks(c, -13, -46.4, 8, 10, 3, WOOD, 5, true); line(c, -12.6, -37, -5.4, -46, WOOD.dk, 1.2); beam(c, -9, -59, -9, -49, 3); rrect(c, -11, -60.6, 4, 3.4, 0.6, WOOD.hi); }
    if (v === 1) for (const dx of [-16, 12]) { cast(c, [dx + 6, -38, dx + 14, -35, dx + 8, -52], 0.36); rrect(c, dx - 6, -52, 12, 12, 0.5, pd); c.fillStyle = pl; c.fillRect(dx - 6, -52, 3, 12); windowDay(c, dx - 4, -50, 8, 8); poly(c, [dx - 9, -51, dx - 5, -58, dx + 5, -58, dx + 9, -51], RF.md); poly(c, [dx - 9, -51, dx - 5, -58, dx, -58, dx - 1, -51], RF.lt); line(c, dx - 8.6, -51, dx + 8.6, -51, RF.dp, 1.4); line(c, dx - 5, -58, dx + 5, -58, RF.hi, 1.2); }
    const chx = v === 3 ? 18 : v === 2 ? 13 : 18, cw = v === 0 ? 11 : 8; cast(c, [chx + cw - 4, -54, chx + cw + 7, -48, chx + cw + 7, -56, chx + cw - 3, -64], 0.3); // chimney: the forge has a broad one
    courses(c, chx - 5, -81, cw, 25, 3.4, 4.4, v === 1 ? { lt: '#c98a72', md: '#a9675a', dk: '#86504f', dp: '#55344a' } : STONE, 80 + v); poly(c, [chx - 5 + cw, -56, chx - 1.5 + cw, -60, chx - 1.5 + cw, -84, chx - 5 + cw, -81], '#4a3350');
    rrect(c, chx - 6.6, -84, cw + 3, 3.8, 0.8, STONE.md); c.fillStyle = STONE.hi; c.fillRect(chx - 6.4, -84, cw + 2.4, 1.1); poly(c, [chx - 3.6 + cw, -84, chx + cw, -87, chx + cw, -83.6, chx - 3.6 + cw, -80.2], STONE.dp); poly(c, [chx - 6.4, -84, chx - 3, -87, chx + cw, -87, chx - 3.6 + cw, -84], STONE.lt); ell(c, chx - 3.3 + cw / 2, -85.5, cw * 0.42, 1, '#241a38');
    lamp(c, LAMPX[v], -11, 0.9);
    if (v === 0) hangSign(c, 36, -22, (q) => { q.strokeStyle = IRON.dp; q.lineWidth = 1.9; q.beginPath(); q.arc(0, -0.4, 2.6, Math.PI * 0.85, Math.PI * 2.15); q.stroke(); });
    if (v === 1) { barrel(c, 24, 8, 0.86); ell(c, 24, -3.3, 3.4, 1.1, '#5fb0c8'); sack(c, 14.4, 8, 0.86, ['#ffffff', '#dfd8d0', '#9d96ac']); hangSign(c, 36, -22, (q) => { ell(q, 0.3, 0.6, 4, 2.2, '#8f5236'); ell(q, 0, 0, 3.8, 1.9, '#e2a55c'); for (const k of [-1.6, 0, 1.6]) line(q, k - 0.4, -1, k + 0.4, 0.4, '#fff0c4', 0.7); }); }
    if (v === 2) {
      for (const [px, r, a] of [[15, 3.6, '#86c255'], [23, 3, '#a6dc78'], [29.5, 2.5, '#c79bd6']]) { contact(c, px + 2, 8, r * 1.4, r * 0.5, 0.32); poly(c, [px - r, 3, px + r, 3, px + r * 0.7, 8, px - r * 0.7, 8], '#8a4738'); poly(c, [px - r, 3, px + r * 0.1, 3, px, 8, px - r * 0.7, 8], '#cf7a52'); ell(c, px, 3, r, 0.9, '#e69a70'); for (let k = 0; k < 7; k++) { const q = (k - 3) / 3; line(c, px, 3, px + q * r * 1.3, -2.4 - (1 - Math.abs(q)) * 2, k % 2 ? a : '#3f8a4a', 1.4); } }
      contact(c, -30, 6.4, 8, 2.4, 0.34); for (let k = 0; k < 6; k++) { const q = k / 5, w = 7.4 * Math.sqrt(1 - q * q * 0.9); rrect(c, -32 - w, 4.4 - k * 2.6, w * 2, 3.2, 1.5, THATCH.dk); rrect(c, -32 - w, 4 - k * 2.6, w * 1.7, 2.4, 1.2, k % 2 ? THATCH.lt : THATCH.hi); } ell(c, -32, 4, 1.8, 1.3, '#2a1a30'); // a straw beehive
      hangSign(c, 37, -20, (q) => { ell(q, -1.3, 0, 1.5, 3.2, '#66a84a', -0.6); ell(q, 1.4, -0.4, 1.4, 3, '#3f7f44', 0.7); line(q, 0, 3.4, 0, -1.6, '#3a5f3c', 0.8); });
    }
    if (v === 3) { box(c, 14, 9, 11, 9); box(c, 26, 8, 8, 7); box(c, 16, -1.6, 8, 7, 3); hangSign(c, 37, -22, (q) => { q.fillStyle = WOOD.md; q.fillRect(-3, -2.6, 6.4, 5.4); q.fillStyle = WOOD.hi; q.fillRect(-3, -2.6, 6.4, 1); line(q, -2.6, 2.4, 3, -1.8, WOOD.dk, 0.9); }); }
  };
  const houseNight = (v) => (c) => WINS[v].forEach(([x, y, w, h]) => { windowNight(c, x, y, w, h); if (y > -30) poly(c, [x - 1, 5, x + w + 1, 5, x + w + 9, 20, x - 3, 20], grad(c, 0, 5, 0, 20, [[0, 'rgba(255,206,110,.34)'], [1, 'rgba(255,206,110,0)']])); });
  ART_PROPS.house = (c, p) => {
    const { x, y } = p, t = Game.time, v = (p.v || 0) % 4, n = nightAmount();
    if (v === 1) { // washing on the line, stirring in the wind (behind the corner of the house)
      line(c, x - 57, y - 1, x - 57, y - 25, WOOD.dk, 2); line(c, x - 57.5, y - 1, x - 57.5, y - 25, WOOD.lt, 0.8); cast(c, [x - 57, y - 1, x - 45, y + 6, x - 43, y + 5.5], 0.25);
      curve(c, x - 57, y - 24, x - 42, y - 19, x - 27, y - 24, '#f3ead6', 0.9);
      [['#f7f3ea', 6, 11], ['#e8806a', 5.5, 8], ['#7fb3cc', 7, 12]].forEach(([col, w, h], k) => { const lx = x - 54 + k * 8.6, ly = y - 22.4 + (k === 1 ? 1 : 0.4), s = Math.sin(t * 1.9 + k * 1.3) * 1.6, m = Math.sin(t * 2.6 + k) * 0.8;
        c.fillStyle = col; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + w, ly); c.quadraticCurveTo(lx + w + m, ly + h * 0.5, lx + w + s, ly + h); c.quadraticCurveTo(lx + w / 2 + s, ly + h + 1.6, lx + s, ly + h - 0.5); c.quadraticCurveTo(lx + m, ly + h * 0.5, lx, ly); c.fill();
        poly(c, [lx + w * 0.62, ly, lx + w, ly, lx + w + s, ly + h, lx + w * 0.7 + s, ly + h + 0.6], 'rgba(40,30,96,.24)'); line(c, lx + 0.6, ly - 0.8, lx + 0.6, ly + 1.2, WOOD.dk, 0.9); line(c, lx + w - 0.6, ly - 0.8, lx + w - 0.6, ly + 1.2, WOOD.dk, 0.9); });
    }
    put(c, spr('house' + v, 144, 122, 72, 94, houseBody(v)), x, y);
    if (n > 0.02) { const ga = c.globalAlpha; c.globalAlpha = ga * n; put(c, spr('houseN' + v, 144, 122, 72, 94, houseNight(v)), x, y); c.globalAlpha = ga; }
    if (v === 0) { const q = 0.5 + Math.sin(t * 7) * 0.12 + Math.sin(t * 4.3) * 0.1; if (Spr.glow) { const ga = c.globalAlpha; c.globalAlpha = ga * q; c.drawImage(Spr.glow, x + 3, y - 20, 26, 26); c.globalAlpha = ga; } flame(c, x + 13, y - 6, 2.4, 6, t, 1, '#ff7a2e'); flame(c, x + 18.4, y - 6, 2.6, 7, t, 3, '#ff7a2e'); flame(c, x + 16, y - 6, 2.2, 5, t, 2, '#ffd873'); }
    if (v === 3) { const s = Math.sin(t * 0.9) * 1; line(c, x - 9, y - 57, x - 9 + s, y - 36, '#f1e4c4', 1); sack(c, x - 9 + s, y - 26, 0.62); } // a sack on the hoist
    smoke(c, x + (v === 0 ? 20 : v === 2 ? 14 : 19), y - 86, t * (v ? 1 : 1.5) + v * 3, v ? 4 : 5, 17, v ? '244,244,252' : '196,190,212');
  };
  ART_GLOW.house = (p) => { const v = (p.v || 0) % 4; return WINS[v].map(([x, y, w, h]) => [x + w / 2, y + h / 2, 15, 0.5]).concat([[LAMPX[v], -11, 20, 0.55]], v ? [] : [[16, -6, 34, 0.8]]); };

  // ---------- Stilt huts: reed in the swamp, driftwood on the coast ----------
  const REEDT = { hi: '#ead9a0', lt: '#cdb274', md: '#a98c55', dk: '#7d6343', dp: '#4d3c3c' }, COASTT = { hi: '#f0e4c4', lt: '#d3c096', md: '#ad9a78', dk: '#807060', dp: '#50465a' };
  const hutBody = (coast, v) => (c) => {
    const W1 = coast ? GREYWOOD : WOOD, T1 = coast ? COASTT : REEDT;
    cast(c, [-24, 4, 26, 4, 62, 13, 58, 22, 10, 21], 0.2);
    for (const o of [-16, 0, 18]) beam(c, o + 4, -18, o + 4, -3, 2.6, { lt: W1.md, md: W1.dk, dk: W1.dp });
    c.fillStyle = 'rgba(34,22,84,.4)'; c.fillRect(-25, -18, 52, 9); line(c, -23, 1, -8, -15, W1.dk, 1.6); line(c, 23, 1, 9, -15, W1.dp, 1.6);
    for (const o of [-24, -9, 10, 24]) { contact(c, o + 2.5, 3.6, 4, 1.5, 0.36); beam(c, o, -19, o, 3.5, 4, W1); line(c, o - 1.8, -12, o + 1.8, -11.4, T1.lt, 1.3); line(c, o - 1.8, -10.6, o + 1.8, -10, T1.md, 1.1); }
    for (const s of [-1, 1]) { line(c, s * 4.6, 5, s * 3.6, -17, W1.dp, 2.4); line(c, s * 4.6 - 0.4, 4.6, s * 3.6 - 0.4, -17, W1.lt, 1.1); } for (let k = 0; k < 5; k++) { line(c, -4.4, 2 - k * 4, 4.6, 2 - k * 4, W1.dp, 2); line(c, -4.4, 1.5 - k * 4, 4, 1.5 - k * 4, W1.hi, 0.9); }
    poly(c, [27, -19, 34, -25, 34, -50, 27, -46], coast ? '#574f68' : '#5a4450');
    if (coast) planks(c, -27, -47, 54, 29, 13, GREYWOOD, 21 + v, true);
    else for (let a = 0; a < 14; a++) for (let b = 0; b < 8; b++) { const x = -27 + a * 3.87, y = -47 + b * 3.64, o = (a + b) % 2; c.fillStyle = T1.dp; c.fillRect(x, y, 3.87, 3.64); rrect(c, x, y, 3.5, 3.3, 0.8, o ? T1.lt : T1.dk); c.fillStyle = o ? 'rgba(255,250,214,.35)' : 'rgba(255,240,200,.12)'; o ? c.fillRect(x + 0.3, y + 0.4, 3, 0.7) : c.fillRect(x + 0.4, y + 0.3, 0.7, 2.8); }
    c.fillStyle = grad(c, -27, 0, 27, 0, WSH); c.fillRect(-27, -47, 54, 29);
    for (const [bx, w] of [[-26, 2.8], [26, 2.8], [-8.4, 2], [8.4, 2]]) beam(c, bx, -46, bx, -18, w, W1);
    rrect(c, -7, -40, 14, 22, [6, 6, 0, 0], '#2a1c36'); rrect(c, -5.6, -38.5, 11.2, 20.5, [5, 5, 0, 0], '#1b1230'); c.fillStyle = coast ? '#3f7f9a' : '#a8553f'; c.beginPath(); c.moveTo(-6, -38); c.lineTo(3, -38); c.quadraticCurveTo(1, -28, -4.6, -25); c.lineTo(-4, -18); c.lineTo(-6, -18); c.fill(); curve(c, -1.5, -37.5, -3, -30, -5.4, -26.6, 'rgba(255,240,210,.55)', 0.8);
    windowDay(c, 12, -38.5, 9, 9);
    planks(c, -31, -19.5, 64, 4.6, 1, W1, 8); for (let k = 0; k < 13; k++) { c.fillStyle = W1.dp; c.fillRect(-31 + k * 4.95, -19.5, 0.6, 4.6); } c.fillStyle = W1.hi; c.fillRect(-31, -19.6, 64, 1); c.fillStyle = W1.dp; c.fillRect(-31, -15.2, 64, 1.6);
    c.fillStyle = grad(c, 0, -47, 0, -34, [[0, 'rgba(30,20,80,.66)'], [0.6, 'rgba(30,20,80,.3)'], [1, 'rgba(30,20,80,0)']]); c.fillRect(-27, -47, 54, 13);
    thatch(c, v ? [-38, -42, -30, -52, -16, -72, -5, -79, 5, -79, 17, -71, 31, -52, 39, -42, 20, -39, 0, -41, -20, -39] : [-38, -42, -31, -56, -22, -73, 22, -74, 31, -56, 39, -42, 20, -39, 0, -41, -20, -39], 5, T1, 31 + v + (coast ? 9 : 0)); fringe(c, -37, 38, -43, T1, 6 + v, 2.6);
    if (v) { ell(c, 0, -79, 6, 3.4, T1.dk); ell(c, -0.6, -80, 5, 2.4, T1.hi); line(c, 0, -80, 0, -87, W1.md, 1.6); circ(c, 0, -88, 1.9, coast ? '#f4e9cf' : '#d08a4a'); for (let k = 0; k < 7; k++) line(c, -4.5 + k * 1.5, -78, -6 + k * 2, -73.5, T1.dp, 0.8); }
    else { for (let k = 0; k < 9; k++) { const x = -23 + k * 5; line(c, x - 1, -70, x + 3.5, -78, W1.dk, 1.7); line(c, x + 3.5, -70, x - 1, -78, W1.lt, 1.3); } line(c, -25, -74, 25, -74.6, W1.md, 2.2); line(c, -25, -74.7, 24, -75.3, W1.hi, 0.8); }
    if (!coast) { moss(c, -24, -52, 12, 3); moss(c, 14, -48, 12, 8); }
    lamp(c, 27.5, -34, 1);
    if (coast) { // a net hung to dry, with floats
      c.strokeStyle = 'rgba(236,226,196,.85)'; c.lineWidth = 0.6; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(-25 + k * 3, -33); c.quadraticCurveTo(-24 + k * 2.6, -24, -21 + k * 1.8, -15 + (k % 2)); c.stroke(); c.beginPath(); c.moveTo(-25 + k * 0.6, -31 + k * 3); c.quadraticCurveTo(-17, -28 + k * 3, -10 - k * 0.5, -31 + k * 3); c.stroke(); }
      line(c, -26, -33.4, -9, -33.4, W1.dp, 1.2); [[-24, '#e8703a'], [-17, '#f4e9cf'], [-10.6, '#e8703a']].forEach(([fx, col]) => { circ(c, fx, -32, 1.8, col); circ(c, fx - 0.5, -32.5, 0.6, '#fff'); });
    } else { // fish and herbs drying under the eaves
      line(c, -25, -36, -10, -36, W1.dp, 1); [[-22, '#9fb7c0'], [-17.5, 0], [-13, '#9fb7c0']].forEach(([fx, col]) => { line(c, fx, -36, fx, -34, T1.hi, 0.6); if (!col) for (let m = -1; m <= 1; m++) line(c, fx, -34, fx + m * 1.7, -28, m ? '#4f8a48' : '#86b85c', 1.3); else { ell(c, fx, -30.5, 1.5, 3.4, col); ell(c, fx - 0.5, -31, 0.5, 2.4, '#e4eef0'); poly(c, [fx, -28, fx - 1.8, -25.6, fx + 1.8, -25.6], col); } });
      barrel(c, -29, 6, 0.75);
    }
  };
  ART_PROPS.hut = (c, p) => {
    const { x, y } = p, t = Game.time, n = nightAmount(), coast = biomeAtPx(x, y) === B.COAST, v = Math.floor(R(Math.round(x), Math.round(y), 9) * 2), ga = c.globalAlpha;
    put(c, spr('hut' + coast + v, 140, 122, 68, 96, hutBody(coast, v)), x, y);
    c.globalAlpha = ga * Math.max(n, 0.3); put(c, spr('hutN', 40, 50, 0, 50, (q) => windowNight(q, 12, -38.5, 9, 9)), x, y); c.globalAlpha = ga;
    smoke(c, x + 14, y - 74, t + x, 3, 22);
  };
  ART_GLOW.hut = () => [[16.5, -34, 18, 0.6], [27.5, -34, 24, 0.6]];

  // ---------- Tent ----------
  const tentBody = (hue) => (c) => {
    const T1 = hue ? { hi: '#a9e0e2', lt: '#6fb9c4', md: '#4a97a8', dk: '#35758f', dp: '#254f70' } : { hi: '#fdf4dc', lt: '#ecdcb8', md: '#cfb98e', dk: '#a88f78', dp: '#6f5c68' };
    cast(c, [-26, 4, 28, 4, 27, -14, 52, 2, 55, 12, 6, 14], 0.24); contact(c, 2, 4, 30, 3.4, 0.24);
    for (const [ax, ay, bx, by] of [[-25, -18, -39, -6], [-14, -16, -38, 7], [26, -18, 42, -5], [15, -16, 40, 8]]) { line(c, ax + 1.5, ay + 5, bx + 2, by + 1.5, 'rgba(' + INK + ',.16)', 1); line(c, ax, ay, bx, by, '#f1e4c4', 0.9); line(c, bx + 1.6, by - 2.8, bx - 0.6, by + 1.4, WOOD.dp, 2); line(c, bx + 1.3, by - 3, bx - 0.6, by + 0.6, WOOD.lt, 1); }
    c.fillStyle = grad(c, -28, 0, 0, -30, [[0, T1.lt], [0.5, T1.hi], [1, T1.lt]]); c.beginPath(); c.moveTo(-30, 4); c.quadraticCurveTo(-28, -10, -26, -18); c.quadraticCurveTo(-13, -30, 0, -54); c.lineTo(0, -36); c.quadraticCurveTo(-16, -12, -30, 4); c.fill();
    c.fillStyle = grad(c, 0, -30, 28, 0, [[0, T1.md], [0.5, T1.dk], [1, T1.dp]]); c.beginPath(); c.moveTo(30, 4); c.quadraticCurveTo(28, -10, 26, -18); c.quadraticCurveTo(13, -30, 0, -54); c.lineTo(0, -36); c.quadraticCurveTo(16, -12, 30, 4); c.fill();
    c.fillStyle = grad(c, 0, -34, 0, 4, [[0, '#17102a'], [0.7, '#2b2046'], [1, '#4a3a58']]); c.beginPath(); c.moveTo(-26, 4); c.quadraticCurveTo(-13, -11, 0, -36); c.quadraticCurveTo(13, -11, 26, 4); c.fill();
    ell(c, 2, 1.5, 11, 2.6, '#5c4a62'); rrect(c, -4, -4.5, 13, 5.5, 2.6, hue ? '#c9674f' : '#5f86a8'); rrect(c, -4, -4.5, 12, 2.4, 1.6, hue ? '#ee9a76' : '#9ac0d6'); ell(c, 8.6, -1.7, 1.6, 2.6, '#f1e4c4'); circ(c, 8.6, -1.7, 0.9, '#b69a74');
    const flap = (s, a, b, d) => { c.fillStyle = a; c.beginPath(); c.moveTo(0, -37); c.quadraticCurveTo(s * 14, -12, s * 30, 4.6); c.lineTo(s * 13, 4.6); c.quadraticCurveTo(s * 13, -4, s * 6.4, -9); c.quadraticCurveTo(s * 2, -20, 0, -37); c.fill(); c.fillStyle = b; c.beginPath(); c.moveTo(s * 13, 4.6); c.quadraticCurveTo(s * 13, -4, s * 6.4, -9); c.quadraticCurveTo(s * 9.6, -1, s * 8.4, 4.4); c.closePath(); c.fill(); curve(c, s * 3, -28, s * 12, -10, s * 21, 3.4, d, 0.8); line(c, s * 6, -9.6, s * 9.6, -10.4, WOOD.dk, 1.6); };
    flap(-1, T1.lt, T1.md, T1.md); flap(1, T1.md, T1.dp, T1.dk);
    curve(c, -29.6, 3.6, -15, -12, 0, -36.6, 'rgba(255,255,240,.75)', 1.1); curve(c, 29.6, 3.6, 15, -12, 0, -36.6, 'rgba(40,24,90,.35)', 1);
    for (const q of [0.35, 0.7]) { curve(c, -30 + q * 4, 4 - q * 22, -15, -18 - q * 14, -0.4, -36.5 - q * 17, 'rgba(120,90,90,.3)', 0.8); curve(c, 30 - q * 4, 4 - q * 22, 15, -18 - q * 14, 0.4, -36.5 - q * 17, 'rgba(24,18,70,.3)', 0.8); }
    line(c, 0, -36.5, 0, -54, T1.dp, 1.2); line(c, -0.8, -36.5, -0.8, -54, T1.hi, 0.8);
    c.save(); c.translate(-18, -16.4); c.rotate(-0.78); rrect(c, -3.6, -2.6, 7.2, 5.2, 0.6, hue ? '#e9c46a' : '#d08a6a'); c.setLineDash([1, 1]); c.strokeStyle = 'rgba(70,40,60,.8)'; c.lineWidth = 0.6; c.strokeRect(-3, -2, 6, 4); c.restore();
    for (let k = 0; k < 7; k++) line(c, -28 + k * 2.3, 5 + (k % 2), -28.6 + k * 2.3, 2, k % 2 ? '#5f9a44' : '#93c85a', 1);
    lamp(c, 0, -26, 0.75); line(c, 0, -53, 0, -63, WOOD.dk, 1.9); line(c, -0.5, -53, -0.5, -63, WOOD.hi, 0.7); circ(c, 0, -63.5, 1.3, '#ffd76a');
  };
  const pennant = (c, x, y, t, col, dk, w = 11, h = 6) => { const a = Math.sin(t * 5) * 1.3, b = Math.sin(t * 5 - 1.3) * 1.8; for (const [k, cl] of [[0, col], [0.55, dk]]) { c.fillStyle = cl; c.beginPath(); c.moveTo(x, y + h * k); c.quadraticCurveTo(x + w * 0.5, y + h * k + a, x + w, y + h / 2 + b); c.quadraticCurveTo(x + w * 0.5, y + h * 0.9 + a, x, y + h); c.fill(); } };
  ART_PROPS.tent = (c, p) => { put(c, spr('tent' + (p.hue ? 1 : 0), 112, 86, 48, 66, tentBody(p.hue)), p.x, p.y); pennant(c, p.x + 0.8, p.y - 62, Game.time + p.x, '#ef6a4c', '#b13a3a'); };
  ART_GLOW.tent = () => [[0, -18, 28, 0.55]];

  // ---------- Market stall ----------
  const stallBody = (c) => {
    cast(c, [-24, 4, 26, 4, 54, 14, 50, 21, 4, 19], 0.24); contact(c, 3, 4, 28, 3.4, 0.28);
    for (const o of [-18, 22]) beam(c, o + 3, -46, o + 3, -10, 2.4, WOOD2);
    c.fillStyle = 'rgba(34,22,84,.5)'; c.fillRect(-20, -40, 42, 22);
    line(c, -19, -31, 22, -31, WOOD.dk, 2); line(c, -19, -31.7, 22, -31.7, WOOD.md, 0.8);
    [['#7fd3c0', -15], ['#d59cff', -10], ['#ffb14a', -5.5], ['#ff8a96', 0], ['#9fe3ff', 5], ['#c9e27a', 10], ['#ffd76a', 15.5]].forEach(([col, bx], k) => { const h = k % 2 ? 5 : 6.6; rrect(c, bx, -31.6 - h, 3.8, h, 1.2, col); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(bx + 0.6, -31 - h, 0.8, h - 2); rrect(c, bx + 1, -33.4 - h, 1.8, 2, 0.5, WOOD.hi); });
    // counter: boards, a cloth runner, a thick top and a shaded end
    poly(c, [24, 4, 29, -1, 29, -20, 24, -16], WOOD.dp); planks(c, -24, -16, 48, 20, 9, WOOD, 13, true); c.fillStyle = grad(c, -24, 0, 24, 0, WSH); c.fillRect(-24, -16, 48, 20);
    beam(c, -24, -2, 24, -2, 2.4); c.fillStyle = 'rgba(34,22,84,.36)'; c.fillRect(-24, -14.5, 48, 4);
    c.fillStyle = '#f3e6c6'; path(c, [-9, -17, 10, -17, 10, -5, 5.2, -1.6, 0.5, -5, -4.2, -1.6, -9, -5]); c.fill(); poly(c, [-9, -8.4, 10, -8.4, 10, -6.4, -9, -6.4], '#c9563f'); poly(c, [4, -17, 10, -17, 10, -5, 5.2, -1.6, 4, -2.4], 'rgba(40,24,90,.2)');
    poly(c, [-27, -18, -23, -23, 30.5, -23, 27, -18], WOOD.lt); c.fillStyle = WOOD.hi; c.fillRect(-27, -18, 54, 1); c.fillStyle = WOOD.dk; c.fillRect(-27, -17, 54, 2.6); poly(c, [27, -18, 30.5, -23, 30.5, -20, 27, -14.4], WOOD.dp); for (let k = 0; k < 4; k++) line(c, -22 + k * 13, -22.6, -25 + k * 13.4, -18.4, 'rgba(100,56,50,.5)', 0.6);
    const crate = (x, cols, seed) => { poly(c, [x, -18.6, x + 1, -25, x + 13, -25, x + 13.4, -18.6], WOOD.dp); for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const gx = x + 2.7 + k * 2.8, gy = -25 + r * 2.6, col = cols[Math.floor(R(k, r, seed) * cols.length)]; circ(c, gx, gy, 1.9, col[1]); circ(c, gx - 0.3, gy - 0.3, 1.45, col[0]); circ(c, gx - 0.7, gy - 0.8, 0.5, '#fff'); } rrect(c, x - 0.4, -21.8, 14, 4, 0.5, WOOD.md); c.fillStyle = WOOD.hi; c.fillRect(x - 0.4, -21.8, 14, 0.8); };
    crate(-22, [['#ff7a68', '#b53a3f'], ['#f05a50', '#a0313c'], ['#b8dc5a', '#6f9a3a']], 3); crate(-8, [['#ffd552', '#cf9430'], ['#ffb14a', '#c56f2c']], 4);
    for (const [lx, ly] of [[9.5, -20.5], [13.5, -21.5], [11.4, -23.6]]) { ell(c, lx + 0.4, ly + 0.5, 3.3, 1.9, '#7f4a34', -0.2); ell(c, lx, ly, 3, 1.6, '#d9964f', -0.2); for (const q of [-1, 0.8]) line(c, lx + q - 0.4, ly - 0.8, lx + q + 0.4, ly + 0.2, '#f7d79a', 0.7); }
    line(c, 20, -19, 20, -28, '#b8862f', 1.3); line(c, 16, -27.4, 24, -26.4, '#ffd76a', 1.1); for (const [sx, sy] of [[16.2, -23.2], [23.8, -22.2]]) { line(c, sx, sy - 4, sx - 1.8, sy, '#d9b25a', 0.4); line(c, sx, sy - 4, sx + 1.8, sy, '#d9b25a', 0.4); c.fillStyle = '#e8c060'; c.beginPath(); c.ellipse(sx, sy, 2.3, 1.4, 0, 0, Math.PI); c.fill(); }
    beam(c, -23.4, -44, -23.4, 4, 3.4); beam(c, 23.4, -44, 23.4, 4, 3.4);
    // awning: cloth that sags between the poles, with a scalloped hem
    const top = -61, hem = -40, n = 8, sg = (q) => Math.sin((q + 27) / 54 * Math.PI) * 1.6;
    for (let k = 0; k < n; k++) {
      const a0 = -27 + k * 54 / n, a1 = a0 + 54 / n, t0 = -22 + k * 46 / n, t1 = t0 + 46 / n, red = k % 2 === 0, m = (a0 + a1) / 2;
      poly(c, [t0, top, t1, top, a1, hem + sg(a1), a0, hem + sg(a0)], grad(c, 0, top, 0, hem, red ? [[0, '#f5806a'], [0.35, '#e5563f'], [1, '#bd3b38']] : [[0, '#fffaea'], [0.4, '#f7ecd2'], [1, '#dbc7a8']]));
      poly(c, [t0 + 4, top, t1, top, a1, hem + sg(a1), a0 + 5, hem + sg(m)], 'rgba(60,24,80,.13)'); line(c, t0 + 0.4, top + 1, a0 + 0.5, hem + sg(a0) - 1, 'rgba(255,255,255,.35)', 0.8);
      for (const [cl, dy, r] of [[red ? '#a8323a' : '#cdb99c', 2.6, 27 / n], [red ? '#d64b41' : '#f3e6ca', 1.8, 27 / n - 0.5]]) { c.fillStyle = cl; c.beginPath(); c.moveTo(a0, hem + sg(a0) - 0.2); c.lineTo(a1, hem + sg(a1) - 0.2); c.lineTo(a1, hem + dy + sg(a1)); c.arc(m, hem + dy + sg(m), r, 0, Math.PI); c.closePath(); c.fill(); }
    }
    line(c, -22, top, 24, top, WOOD.dk, 2.4); line(c, -22, top - 0.8, 24, top - 0.8, WOOD.hi, 0.9); circ(c, -22.6, top, 1.9, '#ffd76a'); circ(c, 24.6, top, 1.9, '#c9963a');
    poly(c, [6, top, 24, top, 27, hem + 6, 8, hem + 6], 'rgba(38,24,92,.12)');
    lamp(c, -17, -28.6, 0.85); barrel(c, 34, 7, 0.72); ell(c, 34, -2.4, 3, 1.2, '#8fd06a'); circ(c, 33, -3.4, 1.4, '#6fae4a'); circ(c, 35.3, -3.2, 1.3, '#a6dc78');
  };
  ART_PROPS.stall = (c, p) => { put(c, spr('stall', 100, 92, 42, 66, stallBody), p.x, p.y); drawIcon(c, 'shard', p.x + 3, p.y - 29 + Math.sin(Game.time * 2) * 0.6, 0.45); };
  ART_GLOW.stall = () => [[-17, -28, 28, 0.6]];

  // ---------- Well ----------
  const wellBody = (c) => {
    cast(c, [-13, 2, 12, 4, 38, 11, 34, 15, 8, 12], 0.25); contact(c, 1.5, 2, 17, 5, 0.34);
    ell(c, 0, -10, 15, 6.4, STONE.dp); for (let k = 0; k < 9; k++) { const a = Math.PI + (k + 0.5) * Math.PI / 9; ell(c, Math.cos(a) * 13.6, -11 + Math.sin(a) * 5.6, 3, 2.1, k < 5 ? STONE.lt : STONE.md); }
    ell(c, 0, -9.6, 11, 4.5, '#1c1636'); ell(c, 0.6, -8, 9.4, 3, '#2a628c');
    c.save(); c.beginPath(); c.moveTo(-15, -10); c.bezierCurveTo(-15, -4, 15, -4, 15, -10); c.lineTo(14, 1); c.bezierCurveTo(11, 6, -11, 6, -14, 1); c.closePath(); c.clip(); courses(c, -16, -11, 32, 17, 4.2, 6.4, STONE, 44); c.fillStyle = grad(c, -15, 0, 15, 0, [[0, 'rgba(255,250,230,.3)'], [0.35, 'rgba(255,255,255,0)'], [0.55, 'rgba(38,24,92,.08)'], [1, 'rgba(38,24,92,.62)']]); c.fillRect(-16, -12, 32, 19); c.restore();
    for (let k = 0; k < 8; k++) { const a = Math.PI - (k + 0.5) * Math.PI / 8, x = Math.cos(a) * 13.4, y = -9.6 + Math.sin(a) * 5; ell(c, x + 0.4, y + 0.8, 3.1, 2.1, STONE.dp); ell(c, x, y, 2.9, 1.9, k < 4 ? STONE.lt : k < 6 ? STONE.md : STONE.dk); if (k < 5) ell(c, x - 0.7, y - 0.7, 1.7, 0.7, '#fff'); }
    moss(c, -10, 1.4, 9, 2); moss(c, 8, -3, 6, 6);
    beam(c, -12.6, -36, -12.6, -7, 3.2); beam(c, 12.6, -36, 12.6, -7, 3.2, WOOD2);
    beam(c, -15, -28.5, 16, -28.5, 3); for (let k = 0; k < 5; k++) line(c, -3 + k * 1.5, -30.2, -3.6 + k * 1.5, -26.8, k % 2 ? '#e8d3a0' : '#a98a5c', 1.4); line(c, 16, -28.5, 19.5, -28.5, IRON.dk, 1.6); line(c, 19.5, -28.5, 19.5, -23, IRON.dk, 1.6); line(c, 19.5, -23, 22.4, -23, WOOD.lt, 2);
    poly(c, [16, -34, 21, -38, 13, -51, 8, -50], '#4a2c44'); shingles(c, -11, 11, -50, -19, 18.5, -34, 3, ROOFS[0], 55); line(c, -18.8, -32.4, 18, -32.4, WOOD.dp, 1.8); line(c, -19, -33, -11.4, -49.6, '#f5b48c', 1.1); for (let k = 0; k < 4; k++) { rrect(c, -12 + k * 6, -52.6, 6.4, 4, 1.8, ROOFS[0].dk); rrect(c, -12 + k * 6, -52.8, 5.8, 3, 1.5, ROOFS[0].lt); rrect(c, -11 + k * 6, -52.4, 3, 0.9, 0.4, ROOFS[0].hi); }
    contact(c, -18, 5.4, 5, 1.7, 0.3); bucket(c, -19, -1.6, 1.2); ell(c, -19, -1.4, 3, 0.8, '#7cc6dc');
  };
  const bucket = (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = IRON.dk; c.lineWidth = 0.8; c.beginPath(); c.arc(0, 0, 3, Math.PI, 0); c.stroke(); poly(c, [-3.4, 0, 3.4, 0, 2.6, 6, -2.6, 6], WOOD.md); poly(c, [0.8, 0, 3.4, 0, 2.6, 6, 0.8, 6], WOOD.dk); c.fillStyle = IRON.lt; c.fillRect(-3.1, 2, 6.2, 1); ell(c, 0, 0, 3.4, 1, WOOD.hi); c.restore(); };
  ART_PROPS.well = (c, p) => { const s = Math.sin(Game.time * 1.4) * 0.9; put(c, spr('well', 84, 76, 36, 58, wellBody), p.x, p.y); line(c, p.x, p.y - 27, p.x + s, p.y - 20, '#e8d3a0', 1); bucket(c, p.x + s, p.y - 17); c.strokeStyle = 'rgba(190,236,250,.6)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(p.x - 5 + s, p.y - 8, 2.6, 0.8, 0, 0, TAU); c.stroke(); };

  // ---------- The Old Watchtower ----------
  const ivy = (c, x0, y0, x1, y1, n, spread, seed) => { curve(c, x0, y0, (x0 + x1) / 2 + spread, (y0 + y1) / 2, x1, y1, '#3a5f3c', 1.3); for (let k = 0; k < n; k++) { const q = k / n, x = lerp(x0, x1, q) + Math.sin(q * Math.PI) * spread * 0.5 + (R(k, seed, 1) - 0.5) * 7, y = lerp(y0, y1, q) + (R(k, seed, 2) - 0.5) * 4; ell(c, x + 0.6, y + 0.8, 2.5, 1.9, '#1f4f3c', k); ell(c, x, y, 2.1, 1.5, k % 3 ? '#478f48' : '#8cc65c', k); } };
  const towerBody = (c) => {
    cast(c, [-24, 5, 28, 5, 34, -2, 74, 8, 72, 19, 20, 19], 0.25); contact(c, 4, 5, 34, 5, 0.32);
    poly(c, [26, 5, 34, -3, 34, -66, 26, -62], STONE.dp); for (let k = 0; k < 8; k++) line(c, 26, -k * 8, 34, -7 - k * 7.6, 'rgba(255,255,255,.1)', 0.8);
    poly(c, [-20, -58, -20, -74, -12, -78, -4, -71, 6, -75, 16, -69, 32, -76, 34, -62, 26, -56], '#3a3560'); poly(c, [-20, -72, -12, -78, -4, -71, -4, -69, -12, -75.5, -20, -70], STONE.md); // far inside wall
    const crown = [-27, -76, -22, -85, -15, -83, -12, -72, -5, -70, -3, -62, 4, -64, 8, -58, 15, -61, 18, -71, 24, -73, 27, -66];
    c.save(); path(c, [-27, 5, ...crown, 27, 5]); c.clip(); courses(c, -28, -86, 56, 92, 6.6, 10, STONE, 90);
    c.fillStyle = grad(c, -27, -40, 27, -10, [[0, 'rgba(255,250,226,.34)'], [0.3, 'rgba(255,255,255,0)'], [0.55, 'rgba(38,24,92,.06)'], [1, 'rgba(38,24,92,.46)']]); c.fillRect(-28, -86, 56, 92); c.fillStyle = grad(c, 0, -14, 0, 5, [[0, 'rgba(38,24,92,0)'], [1, 'rgba(38,24,92,.36)']]); c.fillRect(-28, -14, 56, 20); c.restore();
    c.strokeStyle = STONE.hi; c.lineWidth = 1.5; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < crown.length; i += 2) i ? c.lineTo(crown[i], crown[i + 1]) : c.moveTo(crown[0], crown[1]); c.stroke();
    c.fillStyle = STONE.dk; c.fillRect(-28.6, -53, 57, 4.4); c.fillStyle = STONE.hi; c.fillRect(-28.6, -53, 40, 1.4); c.fillStyle = 'rgba(38,24,92,.4)'; c.fillRect(-27, -48.6, 54, 2.4);
    for (const q of [[7, -58, 10, -50, 5, -42, 9, -33, 6, -28], [5, -42, 0, -38]]) for (let i = 0; i < q.length - 2; i += 2) line(c, q[i], q[i + 1], q[i + 2], q[i + 3], 'rgba(40,30,86,.75)', 1.2);
    rrect(c, -12, -26, 24, 31, [12, 12, 0, 0], STONE.dp); for (let k = 0; k < 7; k++) { const a = Math.PI + (k + 0.5) * Math.PI / 7; c.save(); c.translate(Math.cos(a) * 11, -14 + Math.sin(a) * 11); c.rotate(a); rrect(c, -2.6, -2.2, 5.2, 4.4, 0.8, k < 4 ? STONE.lt : STONE.md); c.restore(); } for (const sx of [-13.4, 8.6]) for (let k = 0; k < 3; k++) rrect(c, sx, -13 + k * 6, 4.8, 5.4, 0.8, sx < 0 ? STONE.lt : STONE.dk);
    rrect(c, -8.6, -22, 17.2, 27, [8.6, 8.6, 0, 0], '#150f28'); poly(c, [-8.4, 5, -8.4, -14, -3.6, -11, -3.6, 5], WOOD.md); line(c, -6, 4, -6, -12, WOOD.dp, 0.8); line(c, -8, -4, -3.8, -3, IRON.dk, 1.4); poly(c, [-3, 5, 8.6, 5, 8.6, 1, 0, 1], 'rgba(120,112,170,.35)');
    for (const [sx, sy] of [[-15, -44], [14, -42]]) { rrect(c, sx - 3.6, sy - 1.6, 8, 14, 3, STONE.dp); rrect(c, sx - 3.6, sy - 1.6, 7, 13, 3, STONE.lt); rrect(c, sx - 1.8, sy, 3.8, 10, 1.6, '#150f28'); }
    ivy(c, -25, 4, -20, -52, 26, 8, 3); ivy(c, 25, -30, 21, -66, 13, -4, 5); moss(c, -8, -70, 9, 3); moss(c, 8, -51.6, 14, 4);
    for (const [bx, by, s] of [[-31, 6, 5], [-24, 9, 3.4], [22, 9, 4.6], [31, 7, 3.2]]) { contact(c, bx + s * 0.5, by + 1, s * 1.3, s * 0.5, 0.32); poly(c, [bx - s, by, bx - s, by - s, bx + s * 0.4, by - s * 1.1, bx + s, by - s * 0.6, bx + s, by + 1], STONE.dk); poly(c, [bx - s, by - s, bx - s * 0.4, by - s * 1.6, bx + s * 0.9, by - s * 1.5, bx + s * 0.4, by - s * 0.9], STONE.hi); poly(c, [bx - s, by, bx - s, by - s, bx + s * 0.4, by - s * 0.9, bx + s * 0.4, by + 0.6], STONE.md); }
    for (let k = 0; k < 8; k++) line(c, -27 + k * 7.6, 7, -28 + k * 7.6, 2.5, k % 2 ? '#3f8a3c' : '#8cc650', 1.4);
  };
  ART_PROPS.tower = (c, p) => put(c, spr('tower', 124, 118, 44, 94, towerBody), p.x, p.y);

  // ---------- Lighthouse ----------
  const lightBody = (c) => {
    cast(c, [-16, 3, 20, 4, 74, 18, 68, 26, 4, 14], 0.22); contact(c, 3, 3, 27, 7, 0.3);
    for (const [bx, by, s] of [[-20, 3, 7], [-10, 7, 5], [19, 5, 7], [9, 8, 4.6]]) { poly(c, [bx - s, by, bx - s * 0.8, by - s * 0.8, bx, by - s * 1.15, bx + s * 0.9, by - s * 0.6, bx + s, by + 1], STONE.dk); poly(c, [bx - s * 0.8, by - s * 0.8, bx, by - s * 1.15, bx + s * 0.4, by - s * 0.7, bx - s * 0.3, by - s * 0.4], STONE.hi); poly(c, [bx - s, by, bx - s * 0.8, by - s * 0.8, bx - s * 0.3, by - s * 0.4, bx - s * 0.2, by + 0.6], STONE.md); }
    c.save(); c.beginPath(); c.moveTo(-11, -96); c.lineTo(-19, 0); c.bezierCurveTo(-14, 5, 14, 5, 19, 0); c.lineTo(11, -96); c.closePath(); c.clip();
    [[-100, -82, 1], [-82, -62, 0], [-62, -44, 1], [-44, -24, 0], [-24, -10, 1], [-10, 4, 0]].forEach(([a, b, red]) => { c.fillStyle = red ? '#d9553f' : '#f8f2e2'; c.beginPath(); c.moveTo(-20, a); c.bezierCurveTo(-10, a + 4, 10, a + 4, 20, a); c.lineTo(20, b); c.bezierCurveTo(10, b + 4, -10, b + 4, -20, b); c.fill(); });
    for (let k = 0; k < 24; k++) { const y = -94 + k * 4.1; c.strokeStyle = 'rgba(90,50,80,.13)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-20, y); c.bezierCurveTo(-10, y + 4, 10, y + 4, 20, y); c.stroke(); for (let m = 0; m < 4; m++) { const x = -14 + m * 9 + (k % 2) * 4; line(c, x, y + 3, x, y + 6.4, 'rgba(90,50,80,.1)', 0.7); } }
    c.fillStyle = grad(c, -17, 0, 18, 0, [[0, 'rgba(60,40,110,.12)'], [0.16, 'rgba(255,255,255,.34)'], [0.38, 'rgba(255,255,255,0)'], [0.6, 'rgba(50,34,110,.16)'], [1, 'rgba(50,34,110,.62)']]); c.fillRect(-20, -98, 40, 106); c.restore();
    for (const [wx, wy] of [[-5, -72], [4, -52], [-3, -33]]) { rrect(c, wx - 3.4, wy - 5, 6.8, 10, [3.4, 3.4, 0.6, 0.6], '#6a5a80'); rrect(c, wx - 2.4, wy - 4, 5, 8.4, [2.4, 2.4, 0, 0], '#274a68'); poly(c, [wx - 2, wy + 3, wx + 1, wy - 3, wx + 2.2, wy - 3, wx - 0.6, wy + 3], 'rgba(190,232,244,.6)'); c.fillStyle = '#fff'; c.fillRect(wx - 3.8, wy + 4.6, 7.6, 1.2); }
    doorway(c, 0, -14, 9.6, ['#5f8fb0', '#41708f', '#2b4a6c'], true);
    c.fillStyle = 'rgba(38,24,92,.4)'; c.beginPath(); c.moveTo(-11.4, -95); c.lineTo(11.4, -95); c.lineTo(12, -89); c.bezierCurveTo(6, -86, -6, -86, -12, -89); c.fill();
    ell(c, 0, -97, 17, 4.6, IRON.dp); ell(c, 0, -98.4, 17, 4.4, IRON.md); ell(c, -2, -99, 13, 3, IRON.lt);
    c.fillStyle = grad(c, -8, 0, 8, 0, [[0, '#fff6cf'], [0.5, '#ffe28a'], [1, '#e89a48']]); c.fillRect(-7.4, -118, 14.8, 18.6); circ(c, 0, -109, 4.6, '#fffbe4'); for (const k of [-8, -3, 3, 8]) line(c, k, -119, k, -99.6, IRON.dp, 1.1); line(c, -8, -109, 8, -109, IRON.dp, 0.7);
    c.strokeStyle = IRON.dp; c.lineWidth = 1; c.beginPath(); c.ellipse(0, -104, 17, 4.6, 0, 0, Math.PI); c.stroke(); for (let k = 0; k <= 8; k++) { const a = k * Math.PI / 8; line(c, Math.cos(a) * 17, -104 + Math.sin(a) * 4.6, Math.cos(a) * 17, -98 + Math.sin(a) * 4.4, IRON.dp, 0.9); }
    const dome = (col, a, b, e) => { c.fillStyle = col; c.beginPath(); c.moveTo(-12 + a, -119); c.quadraticCurveTo(-9 + a, -131, b, -135 + a); c.quadraticCurveTo(e * 0.75, -131, e, -119); c.quadraticCurveTo(0, -115, -12 + a, -119); c.fill(); }; dome('#7f2f3a', 0, 0, 12); dome('#d9553f', 0, 0, 4); dome('#ff9a78', 2.4, -1.4, -5);
    line(c, 0, -135, 0, -143, IRON.dk, 1.3); circ(c, 0, -136, 2, '#ffd76a'); poly(c, [-6, -141.4, 5, -141.4, 5, -140, -6, -140], IRON.dk); poly(c, [5, -143, 9, -140.7, 5, -138.4], IRON.dk);
  };
  ART_PROPS.lighthouse = (c, p) => {
    const { x, y } = p, t = Game.time, a = t * 0.9, k = 0.3 + nightAmount() * 0.35; put(c, spr('light', 110, 176, 32, 146, lightBody), x, y);
    for (const s of [1, -1]) { c.save(); c.translate(x, y - 109); const ex = Math.cos(a) * s * 170, ey = Math.sin(a) * s * 60, l = Math.hypot(ex, ey), nx = -ey / l, ny = ex / l; c.globalCompositeOperation = 'lighter'; poly(c, [nx * 3, ny * 3, ex + nx * 28, ey + ny * 28, ex - nx * 28, ey - ny * 28, -nx * 3, -ny * 3], grad(c, 0, 0, ex, ey, [[0, 'rgba(255,240,170,' + k + ')'], [1, 'rgba(255,230,150,0)']])); c.restore(); } // the beam sweeps level: long to the sides, short toward you
    circ(c, x, y - 109, 13 + Math.sin(t * 3), 'rgba(255,240,170,.3)');
  };
  ART_GLOW.lighthouse = () => [[0, -109, 60, 0.9], [0, -8, 30, 0.35]];

  // ---------- Notice board, bench, signs, notes ----------
  const paper = (c, x, y, w, h, rot, col, seal) => { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = 'rgba(40,20,60,.35)'; c.fillRect(0.7, 0.9, w, h); c.fillStyle = col; c.fillRect(0, 0, w, h); poly(c, [w, h, w - 2.2, h, w, h - 2.2], '#c9b48e'); for (let k = 0; k < Math.floor((h - 3) / 1.8); k++) { c.fillStyle = 'rgba(80,60,80,.55)'; c.fillRect(1, 2.6 + k * 1.8, (w - 2) * (k % 3 === 2 ? 0.55 : 1), 0.6); } circ(c, w / 2, 0.8, 0.9, seal); circ(c, w / 2 - 0.25, 0.5, 0.35, '#fff'); c.restore(); };
  const tufts = (c, x, y, n) => { for (let k = 0; k < n; k++) line(c, x + k * 1.6, y, x - 0.8 + k * 1.9, y - 3.6 - (k % 2), k % 2 ? '#5f9a44' : '#a4d168', 1.1); };
  const boardBody = (c) => {
    cast(c, [-14, 1, 14, 2, 37, 9, 34, 12, 9, 10], 0.22); for (const o of [-13, 13]) contact(c, o + 1, 1, 4, 1.6, 0.36); beam(c, -13, -34, -13, 1.5, 3.2); beam(c, 13, -34, 13, 1.5, 3.2, WOOD2);
    rrect(c, -17, -33, 35, 23.5, 1, WOOD.dp); planks(c, -15.4, -31, 31, 19.4, 4, WOOD, 17); c.strokeStyle = WOOD.md; c.lineWidth = 2.2; c.strokeRect(-16.2, -32, 32.8, 21.4); c.fillStyle = WOOD.hi; c.fillRect(-17.2, -33, 34, 0.9); c.fillRect(-17.2, -33, 0.9, 23);
    shingles(c, -17, 17, -41.5, -21.5, 21.5, -36, 2, ROOFS[3], 66); line(c, -21, -33.4, 21, -33.4, WOOD.dp, 1.2); line(c, -17, -41.4, 17, -41.4, ROOFS[3].hi, 1.2); c.fillStyle = 'rgba(34,22,84,.42)'; c.fillRect(-15.4, -31, 31, 3.4);
    paper(c, -13.4, -28.4, 8, 10.5, -0.06, '#fbf5e3', '#d9483b'); paper(c, -3.6, -28, 7.4, 8.6, 0.05, '#f3e8cc', '#4a7fa0'); paper(c, 5.6, -28.8, 8, 12, -0.03, '#ffe9a8', '#d9483b'); paper(c, -3, -18.4, 5.4, 5.6, -0.1, '#e4eef0', '#d9b25a');
    tufts(c, -17, 2.4, 3); tufts(c, 10, 2.6, 4);
  };
  ART_PROPS.board = (c, p) => {
    const { x, y } = p, t = Game.time; put(c, spr('board', 66, 60, 26, 45, boardBody), x, y);
    if (S && bountiesReady()) { const yy = y - 49 + Math.sin(t * 5) * 1.6; circ(c, x + 0.7, yy + 1, 7, 'rgba(70,40,60,.4)'); circ(c, x, yy, 7, '#d98f28'); circ(c, x - 0.4, yy - 0.5, 6.2, PAL.gold); c.fillStyle = PAL.ink; c.font = '700 11px Fredoka,sans-serif'; c.textAlign = 'center'; c.fillText('!', x, yy + 4); c.textAlign = 'left'; }
  };
  const benchBody = (c) => {
    cast(c, [-13, 0, 14, 1, 33, 7, 28, 10, 2, 8], 0.24); for (const o of [-10, 13]) beam(c, o, -11, o, -3, 2.6, WOOD2); line(c, -12, -4, 12, -4, WOOD.dk, 1.8);
    poly(c, [-16, -11, -12.6, -16, 17, -16, 15, -11], WOOD.lt); line(c, -14, -13.6, 16, -13.6, WOOD.dk, 0.7); line(c, -12.6, -15.8, 17, -15.8, WOOD.hi, 0.8); c.fillStyle = WOOD.dk; c.fillRect(-16, -11.2, 31, 3); c.fillStyle = WOOD.hi; c.fillRect(-16, -11.4, 31, 0.8); poly(c, [15, -11.2, 17, -16, 17, -13.2, 15, -8.2], WOOD.dp);
    for (const o of [-13, 12.4]) { contact(c, o + 1.6, 1, 3.4, 1.3, 0.36); beam(c, o, -9, o, 1, 3.4); }
    rrect(c, -10, -20, 5, 6.6, 1, IRON.md); c.fillStyle = IRON.hi; c.fillRect(-9.6, -20, 1.2, 6.2); ell(c, -7.5, -20, 2.5, 0.9, '#5b3430'); c.strokeStyle = IRON.dk; c.lineWidth = 1; c.beginPath(); c.arc(-4.6, -17, 1.6, -1.4, 1.4); c.stroke();
    for (const [gx, gy, r] of [[0, -14.6, 2.7], [3.6, -13.4, 1.9]]) { for (let k = 0; k < 8; k++) circ(c, gx + Math.cos(k * 0.785) * r, gy + Math.sin(k * 0.785) * r * 0.6, 0.8, '#8f6628'); ell(c, gx, gy, r, r * 0.62, '#d9a94a'); ell(c, gx, gy, r * 0.36, r * 0.24, '#5b3a29'); }
    poly(c, [7, -18, 12.6, -18, 11.6, -13, 8, -13], '#b5603f'); poly(c, [10.4, -18, 12.6, -18, 11.6, -13, 10.4, -13], '#7f3c38'); line(c, 9.8, -18, 9.8, -22.6, '#4a9444', 1.3); ell(c, 8, -20, 1.9, 0.9, '#6fb84c', 0.6); for (let k = 0; k < 6; k++) circ(c, 9.8 + Math.cos(k * 1.047) * 2.1, -24 + Math.sin(k * 1.047) * 2.1, 1.35, k > 1 && k < 5 ? '#ffb0bc' : '#ee6f88'); circ(c, 9.8, -24, 1.2, '#ffd76a');
  };
  ART_PROPS.bench = (c, p) => put(c, spr('bench', 56, 42, 20, 29, benchBody), p.x, p.y);
  const plankSign = (c, pts, W1, mark) => { poly(c, pts.map((q, i) => q + (i % 2 ? 1.6 : 0.9)), W1.dp); poly(c, pts, W1.md); c.save(); path(c, pts); c.clip(); for (let k = 0; k < 4; k++) line(c, -20, pts[1] + 1.5 + k * 3, 20, pts[1] + 1 + k * 3.1, k % 2 ? 'rgba(70,36,48,.28)' : 'rgba(255,230,180,.35)', 0.8); c.fillStyle = grad(c, -14, 0, 16, 0, WSH); c.fillRect(-22, -60, 44, 60); c.restore(); line(c, pts[0] + 0.6, pts[1] + 0.5, pts[2] - 0.6, pts[3] + 0.5, W1.hi, 0.9); mark(); };
  const post = (c, top, w) => { cast(c, [-1.5, 0, 2, 1.4, 22, 9, 20, 11, -1, 2], 0.26); contact(c, 1, 0.8, 5, 2, 0.36); beam(c, 0, top, 0, 1, w); poly(c, [-w * 0.55, top, 0, top - 3, w * 0.55, top], WOOD.lt); };
  ART_PROPS.sign = (c, p) => { if (p.y > OVER_H * TILE) return false; put(c, spr('sign', 48, 54, 18, 40, (q) => {
    post(q, -35, 3.6);
    plankSign(q, [-13, -33, 9, -33.6, 15, -28.4, 9.6, -23.4, -12.6, -23.6], WOOD, () => { for (let k = 0; k < 2; k++) line(q, -9, -29.8 + k * 3, 5 - k * 4, -30 + k * 3, WOOD.dp, 1.2); circ(q, -10.6, -28.4, 0.7, IRON.hi); circ(q, 9.6, -28.4, 0.7, IRON.hi); });
    plankSign(q, [-9, -21.6, 11, -21, 11.4, -13.6, -9, -13.4, -14, -17.6], { hi: '#d8b088', lt: '#ae8159', md: '#875a42', dp: '#452c3c' }, () => line(q, -6, -17.4, 7, -17.2, WOOD.dp, 1.2));
    for (const [sx, sy, s] of [[-4, 1.6, 2.4], [3.6, 2, 2]]) { ell(q, sx + 0.4, sy + 0.4, s, s * 0.6, STONE.dp); ell(q, sx, sy, s * 0.9, s * 0.52, STONE.lt); } tufts(q, 5, 2.4, 4);
  }), p.x, p.y); };
  ART_PROPS.skip = (c, p) => put(c, spr('skip', 50, 54, 18, 40, (q) => { post(q, -36, 3.6); plankSign(q, [-13, -34.6, 13, -34, 13.4, -20.6, -13.4, -21], WOOD, () => { poly(q, [-4.4, -32, 5.4, -27.4, -4.4, -22.8], WOOD.dp); poly(q, [-5, -32.6, 4.6, -28, -5, -23.4], '#f7ecd2'); }); }), p.x, p.y);
  ART_PROPS.note = (c, p) => {
    if (p.tablet) return false;
    const read = !!(S && S.lore[p.lore]);
    put(c, spr('note' + read, 40, 42, 14, 31, (q) => { post(q, -20, 2.8); poly(q, [-9.6, -12, -8, -27, 9.6, -27, 8, -12], WOOD.dp); poly(q, [-9.6, -13, -8, -27.6, 8.8, -27.6, 7.6, -13], WOOD.md); q.fillStyle = WOOD.hi; q.fillRect(-8, -27.8, 16.6, 0.9); paper(q, -6.4, -25.8, 12.6, 11, 0.03, read ? '#d9cdb0' : '#fdf6e2', read ? '#8d97a3' : '#d9483b'); }), p.x, p.y);
  };

  // ---------- Campfire ----------
  const firePit = (c) => {
    ell(c, 1, 0, 19, 8, 'rgba(60,40,50,.22)'); ell(c, 0, -1, 13, 5.4, '#4a3a44'); ell(c, 0, -1.4, 10.5, 4, '#2c2234');
    const st = (front) => { for (let k = 0; k < 11; k++) { const a = Math.PI + k * TAU / 11; if (Math.sin(a) >= 0.05 !== front) continue; const x = Math.cos(a) * 14, y = Math.sin(a) * 6 - 1, s = 3.5 + R(k, 1, 7) * 1.4; contact(c, x + 1.6, y + 1.8, s * 1.1, s * 0.5, 0.36); ell(c, x + 0.4, y + 0.5, s, s * 0.78, STONE.dp); ell(c, x, y, s * 0.95, s * 0.7, k % 2 ? STONE.md : STONE.dk); ell(c, x - s * 0.2, y - s * 0.3, s * 0.62, s * 0.36, STONE.lt); ell(c, x - s * 0.35, y - s * 0.42, s * 0.28, s * 0.14, '#fff'); } };
    st(false);
    for (const [ax, ay, bx, by] of [[-10, -1, 8, -6], [10, -1, -8, -6.4], [-3, 1.5, 3, -9]]) { line(c, ax, ay, bx, by, '#33222e', 5); line(c, ax, ay - 0.7, bx, by - 0.7, WOOD.dk, 3.4); line(c, ax, ay - 1.6, bx, by - 1.6, WOOD.md, 1.2); circ(c, ax, ay, 2.1, WOOD.lt); circ(c, ax, ay, 1.1, WOOD.dk); }
    for (let k = 0; k < 9; k++) circ(c, -5 + R(k, 3, 8) * 10, -3 + R(k, 3, 9) * 3, 1 + R(k, 3, 10), k % 2 ? '#ff8a3c' : '#d9402e');
    st(true);
  };
  ART_PROPS.campfire = (c, p) => {
    const { x, y } = p, t = Game.time, ga = c.globalAlpha;
    if (Spr.glow) { c.globalAlpha = ga * 0.42 * (0.86 + Math.sin(t * 9) * 0.06 + Math.sin(t * 5.3) * 0.05); c.drawImage(Spr.glow, x - 46, y - 26, 92, 48); c.globalAlpha = ga; }
    put(c, spr('fire', 56, 30, 28, 18, firePit), x, y);
    for (const [dx, w, h, ph, col] of [[-4.5, 4.4, 14, 2.2, '#f0562e'], [4.8, 4, 12.5, 4.1, '#f0562e'], [0, 7, 23, 0, '#ff7a2e'], [-2.6, 3.4, 12, 1.4, '#ffa53a'], [1, 4.8, 16.5, 0.8, '#ffbe45'], [0.2, 2.8, 9.6, 2, '#fff3b8']]) flame(c, x + dx, y - 2.6, w, h, t, ph, col);
    for (let i = 0; i < 4; i++) { const k = (t * 0.55 + i * 0.27) % 1; circ(c, x + Math.sin(k * 7 + i * 2.4) * 5, y - 14 - k * 26, 1.1 * (1 - k) + 0.2, 'rgba(255,' + Math.round(210 - k * 90) + ',110,' + (1 - k) + ')'); }
    smoke(c, x, y - 26, t * 1.2, 3, 24, '214,210,226');
  };
  ART_GLOW.campfire = () => [[0, -6, 125, 0.24]];

  // ---------- Chest: 0 closed, 1 open, 2 locked ----------
  const chestBody = (st) => (c) => {
    const L = st === 2, M = L ? IRON : { hi: '#fff0b0', lt: '#f3c95c', md: '#d29f3c', dk: '#9a6a2e', dp: '#5f3d2c' };
    cast(c, [-11, 1.5, 12, 2, 28, 8, 25, 11, 0, 9], 0.26); contact(c, 1.5, 1.6, 14, 3, 0.36);
    poly(c, [11, 2, 15, -2, 15, -14, 11, -10.6], WOOD.dp); line(c, 13, 0, 13, -12, M.dk, 1.6);
    planks(c, -12, -11, 23.4, 13, 3, { lt: '#c98448', md: '#a9652f', dk: '#6c3a28' }, 23); c.fillStyle = grad(c, -12, 0, 12, 0, WSH); c.fillRect(-12, -11, 23.4, 13);
    for (const bx of [-12.4, 8.8]) { c.fillStyle = M.dk; c.fillRect(bx, -11, 3, 13); c.fillStyle = M.lt; c.fillRect(bx, -11, 1.8, 13); c.fillStyle = M.hi; c.fillRect(bx, -11, 0.6, 13); for (const ry of [-8, -1]) circ(c, bx + 1.3, ry, 0.7, M.dk); }
    c.fillStyle = M.dk; c.fillRect(-12.4, -0.4, 24.2, 2.4); c.fillStyle = M.md; c.fillRect(-12.4, -0.4, 24.2, 1.4);
    if (st === 1) {
      poly(c, [-12.4, -11, -8.6, -15, 15.2, -15, 11.6, -11], '#2a1a30'); poly(c, [-10, -11.6, -7.4, -14.2, 13, -14.2, 10.6, -11.6], '#150d22');
      c.fillStyle = '#54302c'; c.beginPath(); c.moveTo(-8.6, -15); c.lineTo(-9.4, -21); c.quadraticCurveTo(-8, -26.5, -4, -27); c.lineTo(11, -27); c.quadraticCurveTo(15, -26.5, 16, -21); c.lineTo(15.2, -15); c.closePath(); c.fill(); rrect(c, -7.4, -24.6, 21, 9.6, [4, 4, 0, 0], '#7f4a30'); for (let k = 0; k < 2; k++) line(c, -7, -21.6 + k * 3.2, 13.4, -21.6 + k * 3.2, '#4d2a2c', 0.8);
      c.lineWidth = 1.7; c.strokeStyle = M.lt; c.beginPath(); c.moveTo(-9, -15); c.lineTo(-9.4, -21); c.quadraticCurveTo(-8, -26.5, -4, -27); c.lineTo(11, -27); c.stroke(); c.strokeStyle = M.dk; c.beginPath(); c.moveTo(11, -27); c.quadraticCurveTo(15, -26.5, 16, -21); c.lineTo(15.2, -15); c.stroke();
      c.fillStyle = M.md; c.fillRect(-12.4, -11.6, 24, 1.6); c.fillStyle = M.hi; c.fillRect(-12.4, -11.6, 14, 0.6);
    } else {
      c.save(); c.beginPath(); c.moveTo(-13, -10.4); c.lineTo(-13, -14); c.quadraticCurveTo(-12.4, -20, -8, -21.4); c.lineTo(9.6, -21.4); c.quadraticCurveTo(14, -20.6, 15.6, -16); c.lineTo(15.6, -13.4); c.lineTo(12, -10.4); c.closePath(); c.clip();
      planks(c, -14, -22, 30, 12, 4, { lt: '#dd9a58', md: '#bd7638', dk: '#74402b' }, 29); poly(c, [12, -10, 12, -14.6, 9.6, -22, 17, -22, 17, -10], 'rgba(60,24,60,.55)');
      for (const bx of [-13, -1.6, 9.2]) { c.fillStyle = M.dk; c.fillRect(bx, -22, 3.4, 12); c.fillStyle = M.lt; c.fillRect(bx, -22, 2.2, 12); c.fillStyle = M.hi; c.fillRect(bx, -21, 2.2, 1.6); circ(c, bx + 1.4, -13, 0.7, M.dk); }
      c.fillStyle = grad(c, 0, -22, 0, -10, [[0, 'rgba(255,246,214,.4)'], [0.4, 'rgba(255,246,214,0)'], [1, 'rgba(38,24,92,.3)']]); c.fillRect(-14, -22, 30, 12); c.restore();
      c.fillStyle = '#4a2734'; c.fillRect(-12.6, -11, 24.4, 1.3); c.fillStyle = M.md; c.fillRect(-13, -12.4, 25, 1.7); c.fillStyle = M.hi; c.fillRect(-13, -12.4, 15, 0.6);
      if (L) { for (const [a, b, col, w] of [[0, 0, IRON.dp, 2.6], [-0.4, 1, IRON.lt, 1.6]]) { if (b) c.setLineDash([1.8, 2]); line(c, -11, -3 + a, 10, -18 + a, col, w); line(c, 10, -3 + a, -11, -18 + a, col, w); c.setLineDash([]); } c.strokeStyle = IRON.dp; c.lineWidth = 1.8; c.beginPath(); c.arc(-0.5, -12, 3, Math.PI, 0); c.stroke(); }
      rrect(c, -4.4, -12.2, 7.8, 8.6, 1.4, M.dp); rrect(c, -4.4, -12.4, 7, 7.8, 1.3, M.lt); rrect(c, -3.8, -12, 3, 2.4, 0.8, M.hi); circ(c, -0.9, -9, 1.3, '#2a1a30'); poly(c, [-1.4, -9, -0.4, -9, 0.1, -6, -1.9, -6], '#2a1a30');
    }
  };
  ART_PROPS.chest = (c, p) => {
    const open = !!(S && S.opened[p.id]), st = open ? 1 : p.lock && !(S && S.flags[p.lock]) ? 2 : 0, k = Math.sin(Game.time * 3 + p.x);
    put(c, spr('chest' + st, 48, 42, 17, 29, chestBody(st)), p.x, p.y);
    if (!open && k > 0.9) { const s = (k - 0.9) * 38; line(c, p.x + 8 - s, p.y - 19, p.x + 8 + s, p.y - 19, '#fff', 1); line(c, p.x + 8, p.y - 19 - s, p.x + 8, p.y - 19 + s, '#fff', 1); }
  };

  // ---------- Bell, horn, spyglass, lever, ladder ----------
  const bellFrame = (c) => {
    cast(c, [-14, 2, 16, 3, 44, 13, 40, 17, 8, 13], 0.22); ell(c, 1, 3, 23, 6, 'rgba(60,120,130,.35)'); ell(c, 0, 2.4, 20, 4.6, 'rgba(140,200,196,.45)');
    line(c, -15, -8, -8, 1, WOOD.dk, 2.2); line(c, 15, -8, 8, 1, WOOD.dp, 2.2); beam(c, -15, -40, -15, 3, 4.4); beam(c, 15, -40, 15, 3, 4.4, WOOD2); line(c, -13.6, -29, -7, -38, WOOD.md, 2.2); line(c, 13.6, -29, 7, -38, WOOD.dk, 2.2); beam(c, -21, -40.4, 21, -40.4, 5);
    shingles(c, -17, 17, -50.5, -24, 24, -44, 2, { hi: '#c9b48e', lt: '#a08a68', md: '#7f6a56', dk: '#5f4d4a', dp: '#3c2f42' }, 77); line(c, -17, -50.4, 17, -50.4, '#d8c8a4', 1.3); for (const [mx, w] of [[-14, 6], [5, 8], [16, 4]]) { moss(c, mx, -43.6, w * 1.6, w); for (let k = 0; k < 3; k++) line(c, mx - 2 + k * 2, -43, mx - 2 + k * 2, -39 + k % 2 * 3, '#5b8a50', 1); }
    for (const o of [-15, 15]) { ell(c, o, 2.4, 4.4, 1.6, 'rgba(230,250,248,.55)'); c.fillStyle = 'rgba(70,120,80,.6)'; c.fillRect(o - 2.2, -6, 4.4, 8); }
  };
  const bellCup = (c) => { c.save(); c.beginPath(); c.moveTo(-13, 27); c.quadraticCurveTo(-9.4, 20, -9, 11); c.quadraticCurveTo(-8, 2, 0, 1.6); c.quadraticCurveTo(8, 2, 9, 11); c.quadraticCurveTo(9.4, 20, 13, 27); c.quadraticCurveTo(0, 31.5, -13, 27); c.closePath(); c.fillStyle = grad(c, -12, 0, 12, 0, [[0, '#a87a34'], [0.2, '#ffe9a0'], [0.42, '#dcae4c'], [0.75, '#94662f'], [1, '#54395a']]); c.fill(); c.clip(); for (const y of [10, 12.4, 22]) curve(c, -14, y, 0, y + 3.6, 14, y, 'rgba(90,50,40,.6)', 1); ell(c, 5, 25, 4, 3, 'rgba(110,190,160,.55)'); ell(c, -6, 17, 1.6, 4, 'rgba(110,190,160,.4)'); for (let k = 0; k < 3; k++) circ(c, -4 + k * 4, 17.6, 1.2, '#7a4f30'); c.restore(); line(c, 0, 0, 0, 3, IRON.dk, 3); };
  ART_PROPS.bell = (c, p) => { const { x, y } = p, a = Math.sin(Game.time * 1.3) * 0.12; put(c, spr('bellF', 88, 76, 34, 54, bellFrame), x, y); c.save(); c.translate(x, y - 38); c.rotate(a * 1.5); line(c, 0, 18, 0, 29, IRON.dk, 1.8); circ(c, 0, 30, 2.8, IRON.dp); circ(c, -0.7, 29.3, 1.2, IRON.lt); c.rotate(-a * 0.5); put(c, spr('bellC', 32, 36, 16, 2, bellCup), 0, 0); c.restore(); };
  const hornBody = (on) => (c) => {
    cast(c, [-8, 1, 10, 2, 28, 9, 24, 11, 1, 8], 0.26); contact(c, 1.4, 1.4, 12, 3, 0.36); c.save(); path(c, [-10, 2, -8, -10, 8, -10, 10, 2]); c.clip(); courses(c, -11, -10, 22, 13, 4.2, 7, STONE, 33); c.fillStyle = grad(c, -10, 0, 10, 0, WSH); c.fillRect(-11, -10, 22, 13); c.restore(); ell(c, 0, -10, 8.4, 2.6, STONE.lt); ell(c, -1.4, -10.5, 5, 1.2, '#fff');
    beam(c, 0, -27, 0, -9, 3); line(c, -5, -28, 0, -20, WOOD.dk, 2); line(c, 5.6, -30, 0, -20, WOOD.dk, 2);
    const H = on ? ['#e6d0ff', '#b98cff', '#6d48a8'] : ['#fff9e6', '#e6d3a8', '#9c8068'], shape = (dy) => { c.beginPath(); c.moveTo(-14, -29 + dy); c.quadraticCurveTo(-4, -20 + dy, 9, -33 + dy); c.lineTo(17, -40 + dy); c.lineTo(20, -28 + dy); c.quadraticCurveTo(4, -13 + dy, -14.6, -26 + dy); c.closePath(); c.fill(); };
    c.fillStyle = H[2]; shape(0.9); c.fillStyle = grad(c, 0, -34, 5, -18, [[0, H[0]], [0.45, H[1]], [1, H[2]]]); shape(0);
    c.save(); c.translate(18.4, -34); c.rotate(-0.22); ell(c, 0, 0, 3, 6.6, H[2]); ell(c, -0.5, 0, 2.5, 6, H[0]); ell(c, 0.2, 0.2, 1.7, 4.6, '#3a2438'); c.restore();
    for (const [bx, by, r] of [[-7.6, -24.2, 0.5], [4.4, -26.2, -0.6]]) { c.save(); c.translate(bx, by); c.rotate(r); rrect(c, -1.4, -4, 2.8, 8, 0.8, '#9a6a2e'); rrect(c, -1.4, -4, 1.7, 7.4, 0.8, '#ffd76a'); c.restore(); } curve(c, -8, -21, -4, -9, 4, -21, '#c9563f', 1.3); rrect(c, -16.4, -30, 3.6, 4.6, 1, '#d29f3c');
  };
  ART_PROPS.horn = (c, p) => { const on = !!Chal; put(c, spr('horn' + on, 60, 60, 24, 45, hornBody(on)), p.x, p.y); if (!on && Math.sin(Game.time * 3) > 0.6) circ(c, p.x + 18, p.y - 43, 1.8, PAL.gold); };
  ART_PROPS.spyglass = (c, p) => put(c, spr('spy', 48, 46, 18, 34, (q) => {
    cast(q, [-7, 0, 8, 1, 24, 7, 20, 9, 0, 5], 0.22); for (const [fx, col, hi] of [[1.5, WOOD.dp, WOOD.dk], [8, WOOD.dk, WOOD.md], [-8, WOOD.md, WOOD.hi]]) { const fy = fx === 1.5 ? -2 : 1; line(q, fx, fy, 0, -20, col, 2.8); line(q, fx - 0.6, fy, -0.5, -20, hi, 0.9); } line(q, -4, -9, 4, -9, IRON.dk, 1.1); rrect(q, -2.6, -22, 5.2, 4, 1, IRON.dk);
    q.save(); q.translate(0, -23.4); q.rotate(-0.42); const tube = (x, w, h, a, b, d) => { q.fillStyle = grad(q, 0, -h / 2, 0, h / 2, [[0, b], [0.35, a], [1, d]]); q.fillRect(x, -h / 2, w, h); }; tube(-13, 6, 4, '#c9963a', '#ffe9a0', '#7a4f30'); tube(-7.4, 9, 5.4, '#8a4b38', '#d08a62', '#4a2738'); tube(1.4, 11, 7, '#c9963a', '#ffe9a0', '#7a4f30'); for (const bx of [-7.8, 1, 10.6]) tube(bx, 1.8, 7.8, '#e8bb52', '#fff6cf', '#7a4f30'); ell(q, 12.6, 0, 1.4, 3.6, '#5fb4dc'); ell(q, 12.3, -1, 0.7, 1.5, '#fff'); q.restore();
  }), p.x, p.y);
  ART_PROPS.lever = (c, p) => put(c, spr('lever', 36, 40, 14, 29, (q) => { cast(q, [-7, 1, 8, 1.4, 20, 7, 14, 8, 0, 5], 0.26); contact(q, 1, 1.2, 10, 2.8, 0.36); poly(q, [8, 1, 11, -2, 11, -7, 8, -5], STONE.dp); rrect(q, -8, -5, 16.4, 6.6, 1, STONE.dk); q.fillStyle = STONE.md; q.fillRect(-8, -5, 9, 6.2); poly(q, [-8, -5, -5, -8, 11, -8, 8.2, -5], STONE.lt); poly(q, [-3.6, -5.8, -2.4, -7.2, 6, -7.2, 4.8, -5.8], '#241a38'); line(q, 1, -6, 7, -19, WOOD.dp, 3.6); line(q, 0.6, -6.4, 6.6, -19, WOOD.lt, 1.6); circ(q, 7.2, -20.6, 4, '#8f2a34'); circ(q, 6.8, -21, 3.4, '#ea5a42'); circ(q, 5.6, -22.2, 1.2, '#ffd0b4'); }), p.x, p.y);
  ART_PROPS.exit = (c, p) => { // light falling down the shaft onto a ladder
    const { x, y } = p, t = Game.time;
    poly(c, [x - 8, y - 60, x + 8, y - 60, x + 17, y + 4, x - 17, y + 4], grad(c, x, y - 60, x, y, [[0, 'rgba(255,246,201,0)'], [1, 'rgba(255,246,201,.5)']])); ell(c, x, y + 2, 16, 5.4, 'rgba(255,246,201,.5)');
    put(c, spr('ladder', 28, 46, 14, 40, (q) => { line(q, -4, 4, 8, 2, 'rgba(' + INK + ',.3)', 3); for (let k = 0; k < 6; k++) { line(q, -5, -1.6 - k * 6, 5, -1.6 - k * 6, WOOD.dp, 2.6); line(q, -5, -2.4 - k * 6, 5, -2.4 - k * 6, WOOD.hi, 1.2); } for (const s of [-5.6, 5.6]) { beam(q, s, -38, s, 2.6, 3); for (let k = 0; k < 6; k++) line(q, s - 1.6, -1.2 - k * 6, s + 1.4, -2.8 - k * 6, '#e8d3a0', 0.8); } }), x, y);
    for (let i = 0; i < 4; i++) { const k = (t * 0.16 + i * 0.25) % 1; circ(c, x + Math.sin(i * 4 + t * 0.6) * 8, y - 54 + k * 52, 0.8, 'rgba(255,252,220,' + Math.sin(k * Math.PI) * 0.9 + ')'); }
  };

  // ---------- Shipwreck ----------
  const wreckBody = (glass) => (c) => {
    const W1 = glass ? { hi: '#e6d6c2', lt: '#bda894', md: '#94806f', dk: '#6d5d58', dp: '#443a4c' } : { hi: '#c99b72', lt: '#9a6d4e', md: '#74503f', dk: '#533735', dp: '#33233a' }, bow = (x) => x * x * -0.002;
    cast(c, [-44, 6, 50, 6, 74, 16, 60, 23, -20, 20], 0.24); c.save(); c.rotate(-0.12);
    c.fillStyle = W1.dp; c.beginPath(); c.moveTo(-44, -12); c.quadraticCurveTo(0, -20, 52, -20); c.lineTo(50, -6); c.lineTo(-44, -4); c.fill(); for (let k = 0; k < 7; k++) { const x = -32 + k * 12, e = -22 - (k % 3) * 3; curve(c, x, -4, x + 1, -16, x + 5, e, W1.dk, 3); curve(c, x - 0.8, -4, x, -16, x + 4, e, W1.lt, 0.9); } // far side, bare ribs
    line(c, 20, -8, 25, -44, W1.dp, 4.4); line(c, 19.2, -8, 24.2, -44, W1.lt, 1.6); poly(c, [22.6, -44, 24, -50, 25.4, -45.6, 27.4, -48, 27, -43], W1.lt);
    line(c, -6, -6, 4, -72, W1.dp, 5); line(c, -7, -6, 3.2, -72, W1.md, 2.6); line(c, -7.8, -6, 2.6, -72, W1.hi, 0.9); line(c, -14, -56, 27, -48, W1.dp, 3); line(c, -14, -56.8, 27, -48.8, W1.lt, 1.1);
    for (const [bx, by] of [[-36, -10], [40, -14]]) line(c, 3, -69, bx, by, 'rgba(230,214,180,.7)', 0.8);
    c.fillStyle = grad(c, -10, -50, 24, -24, [[0, '#f6efdc'], [0.5, '#eee4d0'], [1, '#b3a4a4']]); c.beginPath(); c.moveTo(-11, -54); c.lineTo(24, -47.6); c.quadraticCurveTo(29, -34, 23, -25); for (const [a, b] of [[19, -29], [16, -21], [11, -27], [7, -18], [3, -26], [-2, -20], [-6, -29], [-11, -26]]) c.lineTo(a, b); c.quadraticCurveTo(-7, -40, -11, -54); c.fill();
    for (const [a, b] of [[-3, -4], [6, 6], [15, 17]]) curve(c, a, -52, b + 4, -40, b, -27, 'rgba(90,70,110,.3)', 0.9); ell(c, 13, -38, 3.4, 4.4, 'rgba(60,46,90,.55)', 0.3); rrect(c, -4, -44, 7, 6, 0.6, glass ? '#d8c8a8' : '#cf9a78');
    c.save(); c.beginPath(); c.moveTo(-48, -10); c.quadraticCurveTo(-44, 14, -14, 17); c.quadraticCurveTo(28, 20, 44, 4); c.lineTo(54, -18); c.lineTo(36, -11); c.lineTo(28, -13); c.lineTo(22, -8); c.lineTo(-30, -7); c.closePath(); c.clip(); // near side: strakes
    c.fillStyle = W1.dp; c.fillRect(-52, -22, 110, 44); for (let r = 0; r < 9; r++) { const y0 = -14 + r * 5; for (let k = 0; k < 7; k++) { const x0 = -50 + k * 16 + (r % 2) * 7, x1 = x0 + 15.4, t = R(k, r, 88); poly(c, [x0, y0 + bow(x0), x1, y0 + bow(x1), x1, y0 + 4.4 + bow(x1), x0, y0 + 4.4 + bow(x0)], t < 0.35 ? W1.dk : t < 0.75 ? W1.md : W1.lt); line(c, x0, y0 + 0.4 + bow(x0), x1, y0 + 0.4 + bow(x1), 'rgba(255,240,210,.25)', 0.8); circ(c, x0 + 1.6, y0 + 2 + bow(x0), 0.6, W1.dp); } }
    c.fillStyle = grad(c, -30, -10, 20, 18, [[0, 'rgba(255,242,206,.26)'], [0.45, 'rgba(38,24,92,0)'], [1, 'rgba(38,24,92,.52)']]); c.fillRect(-52, -22, 110, 44); c.restore();
    poly(c, [-28, 0, -22, -3, -17, 0, -10, -2, -7, 5, -11, 11, -18, 9, -25, 11], '#160f28'); for (const x of [-22, -15]) line(c, x, -2, x + 1, 10, W1.dk, 2); line(c, -28, 0, -22, -3, W1.hi, 1.1); line(c, -17, 0, -10, -2, W1.hi, 1.1);
    for (const [a, b, d, e, w] of [[-47, -10.6, -30, -8, 3], [-30, -8, 21, -9, 3], [36, -12, 54, -19, 3], [52, -18, 66, -27, 2.6]]) { line(c, a, b, d, e, W1.dp, w); line(c, a, b - 0.8, d, e - 0.8, W1.hi, 1.1); }
    if (!glass) { for (let k = 0; k < 16; k++) { const x = -40 + R(k, 1, 91) * 78, y = 9 + R(k, 1, 92) * 6 - Math.abs(x) * 0.08; circ(c, x + 0.4, y + 0.4, 1.6, '#5a5266'); circ(c, x, y, 1.3, '#ddd8cc'); circ(c, x, y, 0.5, '#4a4258'); } for (let k = 0; k < 6; k++) curve(c, -36 + k * 13, -7, -34 + k * 13, 0, -37 + k * 13, 5 + (k % 2) * 4, k % 2 ? '#3f7a52' : '#6aa25c', 1.8); }
    c.restore();
    if (glass) { ell(c, 0, 14, 54, 10, 'rgba(180,232,228,.72)'); ell(c, -8, 12, 42, 6, 'rgba(226,250,246,.6)'); for (const [a, b] of [[-46, -26], [-10, 14], [26, 48]]) { line(c, a, 14, b, 8, 'rgba(255,255,255,.95)', 1); line(c, a + 6, 18, b - 3, 14, 'rgba(110,180,190,.6)', 0.8); } }
    else { ell(c, -2, 15, 50, 7.5, '#dccfa0'); ell(c, -10, 13.4, 36, 4.4, '#efe4ba'); ell(c, 30, 14.6, 16, 3.4, '#cbbc90'); planks(c, 30, 15, 17, 3.4, 1, W1, 3); barrel(c, -46, 17, 0.7); }
  };
  ART_PROPS.wreck = (c, p) => put(c, spr('wreck' + !!p.glass, 144, 118, 60, 88, wreckBody(p.glass)), p.x, p.y);

  // ---------- Bridges and boardwalks (painted into the ground) ----------
  const plankTile = (c, x, y) => {
    const isP = (a, b) => gAt(a, b) === G.PLANK, run = (dx, dy) => { let n = 0; for (const s of [1, -1]) for (let k = 1; k < 5 && isP(x + dx * s * k, y + dy * s * k); k++) n++; return n; };
    const px = x * TILE, py = y * TILE, bridge = y >= 69 && y <= 73 && x >= 29 && x <= 32, ns = bridge || run(0, 1) > run(1, 0) || (run(0, 1) === run(1, 0) && fam(gAt(x, y - 1)) === 2);
    const wet = (a, b) => { const g = gAt(a, b); return g === G.DEEP || g === G.SHALLOW || g === G.CHASM; }, eL = !isP(x - 1, y), eR = !isP(x + 1, y), eU = !isP(x, y - 1), eD = !isP(x, y + 1);
    const W1 = W.biome[ti(x, y)] === B.GRASS || bridge ? WOOD : { hi: '#d9c39a', lt: '#b39a74', md: '#8f7759', dk: '#665244', dp: '#3b3040' };
    const l = ns && eL ? 3 : 0, r = ns && eR ? 4 : 0, u = !ns && eU ? 2 : 0, d = !ns && eD ? 7 : 0; // whatever lies below shows at the open sides
    c.save(); c.beginPath(); c.rect(px, py, TILE + 0.5, TILE + 0.5); c.clip();
    c.fillStyle = bridge ? '#2a2038' : 'rgba(24,30,84,.42)'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
    c.fillStyle = W1.dp; c.fillRect(px + l, py + u, TILE + 0.5 - l - r, TILE + 0.5 - u - d);
    for (let k = 0; k < 5; k++) {
      const q0 = (ns ? y : x) * 5 + k, s = R(q0, ns ? 1 : 2, 14), t = R(q0, ns ? 1 : 2, 15), j = (t - 0.5) * 1.6; // one tone per board, however many tiles it spans
      const bx = ns ? px + l + (l ? j : 0) - 0.2 : px + k * 6.4 + 0.3, by = ns ? py + k * 6.4 + 0.3 : py + u + (u ? j : 0) - 0.2, bw = ns ? TILE + 0.8 - l - r + (r ? j : 0) : 5.7, bh = ns ? 5.7 : TILE + 0.8 - u - d + (d ? j : 0);
      c.fillStyle = s < 0.25 ? W1.dk : s < 0.7 ? W1.md : W1.lt; c.fillRect(bx, by, bw, bh); c.fillStyle = 'rgba(255,236,196,.42)'; ns ? c.fillRect(bx, by, bw, 1) : c.fillRect(bx, by, 1, bh); c.fillStyle = 'rgba(38,22,60,.3)'; ns ? c.fillRect(bx, by + 4.7, bw, 1) : c.fillRect(bx + 4.7, by, 1, bh);
      c.fillStyle = 'rgba(70,40,56,.26)'; for (let m = 0; m < 2; m++) { const q = 4 + ((t * 37 + m * 13) % 16); ns ? c.fillRect(bx + q, by + 2 + m * 1.5, 9, 0.6) : c.fillRect(bx + 1.8 + m * 1.6, by + q, 0.6, 8); }
      if (R(x * 5 + k, y * 7 + k, 16) > 0.94) ell(c, bx + bw * 0.5, by + bh * 0.5, ns ? 2 : 1.2, ns ? 1.2 : 2, W1.dk);
      for (const e of [0, 1]) if (ns ? (e ? eR : eL) : (e ? eD : eU)) { const nx = ns ? (e ? bx + bw - 5.5 : bx + 5.5) : bx + 2.8, ny = ns ? by + 2.8 : (e ? by + bh - 4 : by + 4.5); circ(c, nx, ny, 0.9, '#3a2c40'); circ(c, nx - 0.3, ny - 0.3, 0.4, IRON.hi); }
    }
    if (!ns && eD && wet(x, y + 1)) { const by = py + TILE - d; c.fillStyle = W1.dk; c.fillRect(px, by, TILE + 0.5, 3.6); c.fillStyle = W1.dp; c.fillRect(px, by + 2.6, TILE + 0.5, 1.6); for (const q of [6, 24]) { rrect(c, px + q - 2, by - 3.4, 4.6, 10.6, 1, W1.dp); rrect(c, px + q - 2, by - 3.4, 3, 10.6, 1, W1.md); ell(c, px + q + 0.3, by - 3.4, 2.3, 1.2, W1.hi); } }
    if (!ns && eU && wet(x, y - 1)) for (const q of [6, 24]) { ell(c, px + q, py + 3, 2.6, 1.6, W1.dp); ell(c, px + q - 0.2, py + 2.2, 2.3, 1.3, W1.hi); }
    if (ns) for (const s of [0, 1]) if (s ? eR && (bridge || wet(x + 1, y)) : eL && (bridge || wet(x - 1, y))) { const qx = s ? px + TILE - 3 : px + 3; if (bridge) for (let k = 0; k < 6; k++) line(c, qx, py + k * 5.6, qx + (k % 2 ? 1 : -1), py + k * 5.6 + 4.6, k % 2 ? '#e8d3a0' : '#c2a570', 2); for (const q of [5, 22]) { rrect(c, qx - 2.2, py + q, 5, 8, 1, W1.dp); rrect(c, qx - 2.2, py + q, 3.4, 7.4, 1, W1.md); ell(c, qx + 0.2, py + q, 2.5, 1.5, W1.hi); } }
    c.restore();
  };
  const dgt = drawGroundTile; drawGroundTile = function (c, x, y) { dgt(c, x, y); if (gAt(x, y) === G.PLANK && y < OVER_H) plankTile(c, x, y); };

  // ---------- People ----------
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
  const ramps = new Map();
  /** Five tones from one colour: warm where the sun lands, sliding to violet in the shade. */
  const ramp = (h) => { let r = ramps.get(h); if (!r) ramps.set(h, r = { hi: mix(h, '#fff4cc', 0.5), lt: mix(h, '#ffeebb', 0.22), md: h, dk: mix(h, '#561c4e', 0.34), dp: mix(h, '#241446', 0.62) }); return r; };
  /** Fill a shape as a solid thing: lit plane on the left, a firm edge, a shaded plane, light bouncing back at the rim. */
  const solid = (c, fn, K, x0, x1, edge = 0.6) => { c.fillStyle = grad(c, x0, 0, x1, 0, [[0, K.lt], [0.16, K.hi], [0.4, K.lt], [edge - 0.04, K.md], [edge + 0.03, K.dk], [0.92, K.dp], [1, K.dk]]); c.beginPath(); fn(c); c.closePath(); c.fill(); };
  const SKIN = { fair: '#f6cda6', tan: '#dfa070', brown: '#a86c48' };
  // H height without hat, sh/wa/he half-widths of shoulders, waist and hem, hem height, colours, face
  const FOLK = {
    maren: { H: 41, sh: 8.4, wa: 6.6, he: 8.6, hem: -7, s: 'fair', top: '#3f8a6c', leg: '#54465c', boot: '#6a4036', hair: '#dfe3ea', brow: 0.5, mouth: 'flat', hand: 'staff' },
    odo: { H: 34, sh: 8.4, wa: 10, he: 9.6, hem: -5, s: 'tan', top: '#e2c587', leg: '#7a5a48', boot: '#4a3438', hair: '#ea7e2c', beard: 9, brow: -0.7, mouth: 0, hand: 'wrench', bare: 1, aw: 4.8 },
    fenwick: { H: 43, sh: 6.8, wa: 5.6, he: 6.8, hem: -14, s: 'tan', top: '#4b86ab', leg: '#a58a5c', boot: 0, hair: '#c9a96a', brow: -0.8, mouth: 'smile', hand: 'sickle', bare: 1 },
    marl: { H: 36, sh: 8, wa: 7.6, he: 8, hem: -8, s: 'tan', top: '#d9c3a0', leg: '#6d5a78', boot: '#5b3a29', hair: '#f1ebdc', beard: 13, brow: 0.4, mouth: 0, hand: 'shovel', hunch: 1.4 },
    wren: { H: 38, sh: 6.6, wa: 5.2, he: 9.4, hem: -2, s: 'brown', top: '#6f9a4c', leg: '#5b4a4a', boot: '#6b4a34', hair: '#ab84c6', brow: -0.6, mouth: 'smile', hand: 'basket', long: 1 },
    mira: { H: 38, sh: 7, wa: 5.6, he: 10.4, hem: -2, s: 'brown', top: '#bc4d8c', leg: '#4a2f48', boot: '#4a2f48', hair: '#33304a', brow: -0.4, mouth: 'smirk', hand: 'coin', long: 1 },
    v1: { H: 40, sh: 9, wa: 8, he: 8.2, hem: -9, s: 'tan', top: '#d9b848', leg: '#4d6c96', boot: '#5b4030', hair: '#7a5236', brow: -0.8, mouth: 'smile', hand: 'fork', bare: 1, aw: 4.8 },
    v2: { H: 37, sh: 8.4, wa: 10.4, he: 10, hem: -6, s: 'fair', top: '#e09a70', leg: '#8a7a8c', boot: '#7a5236', hair: '#c56a35', brow: -0.8, mouth: 'grin', hand: 'loaf', bare: 1, aw: 4.8 },
    v3: { H: 27, sh: 5.4, wa: 5, he: 6, hem: -6, s: 'fair', top: '#58a9bc', leg: '#a07a52', boot: '#6b4a34', hair: '#ffcf3c', brow: -0.8, mouth: 'grin', kid: 1, hand: 'toy', aw: 3.4 },
    v4: { H: 38, sh: 7.8, wa: 7.6, he: 9, hem: -5, s: 'tan', top: '#e0a83c', leg: '#465670', boot: '#3b4654', hair: '#dfe3ea', beard: 8, brow: -0.5, mouth: 0, hand: 'rod' },
    bram: { H: 36, sh: 7.4, wa: 7.4, he: 9.2, hem: -3, s: 'fair', top: '#93683f', leg: '#4a3438', boot: '#4a3438', hair: '#e6e9ea', beard: 9.5, brow: -0.5, mouth: 0, hand: 'map', hunch: 1.8, long: 1 },
    tamsin: { H: 41, sh: 6.8, wa: 5.2, he: 6.6, hem: -13, s: 'tan', top: '#a06a42', leg: '#5a5a48', boot: '#6b432e', hair: '#8a4628', brow: 0.6, mouth: 'smirk', hand: 'spear' },
    odessa: { H: 41, sh: 9, wa: 7.6, he: 8, hem: -10, s: 'brown', top: '#dfe4e2', leg: '#36526e', boot: '#3b3340', hair: '#f0f0ea', brow: 0, mouth: 'smile', hand: 'mallet', bare: 1, aw: 4.8 },
    finn: { H: 28, sh: 5.6, wa: 5, he: 5.6, hem: -9, s: 'tan', top: '#f0f0e8', leg: '#d98a3c', boot: 0, hair: '#7a3f2a', brow: -0.7, mouth: 'grin', kid: 1, hand: 'spyglass', bare: 1, aw: 3.4 },
    nella: { H: 37, sh: 7.4, wa: 7.6, he: 10.6, hem: -2, s: 'tan', top: '#8a5aae', leg: '#4a2f48', boot: '#4a2f48', hair: '#3a3048', brow: -0.5, mouth: 'smile', hand: 'fish', long: 1 },
    cirrus: { H: 38, sh: 7, wa: 7.4, he: 10.6, hem: -1, s: 'fair', top: '#dfe9f6', leg: '#8d97a3', boot: '#8d97a3', hair: '#ffffff', beard: 15, brow: -0.6, mouth: 0, hand: 'crook', long: 1, hunch: 1 },
    garrick: { H: 42, sh: 11, wa: 9, he: 9, hem: -8, s: 'tan', top: '#5c4c50', leg: '#463a4c', boot: '#2f2838', hair: '#d06a30', beard: 7, brow: 0.8, mouth: 0, hand: 'hammer', bare: 1, aw: 6 },
  };
  const BODY = {}, BEHIND = {}, HEAD = {};
  const torso = (f, g = 0) => (c) => { const ys = 13.6 - f.H, yw = ys * 0.46; c.moveTo(-f.sh * 0.5, ys - 0.6); c.quadraticCurveTo(-f.sh - g, ys - 0.4, -f.sh - g, ys + 4); c.quadraticCurveTo(-f.wa - g, yw - 2, -f.wa - g, yw); c.quadraticCurveTo(-f.wa - g, yw + 3, -f.he - g, f.hem); c.quadraticCurveTo(0, f.hem + 2.6, f.he + g, f.hem); c.quadraticCurveTo(f.wa + g, yw + 3, f.wa + g, yw); c.quadraticCurveTo(f.wa + g, yw - 2, f.sh + g, ys + 4); c.quadraticCurveTo(f.sh + g, ys - 0.4, f.sh * 0.5, ys - 0.6); };
  const fold = (c, x0, y0, qx, qy, x1, y1, K) => { curve(c, x0 + 0.8, y0, qx + 0.8, qy, x1 + 0.8, y1, K.lt, 0.7); curve(c, x0, y0, qx, qy, x1, y1, K.dp, 0.9); };
  const belt = (c, f, col, gold = 1, y = (13.6 - f.H) * 0.46) => { const K = ramp(col); c.fillStyle = grad(c, -f.wa, 0, f.wa, 0, [[0, K.hi], [0.5, K.md], [0.62, K.dk], [1, K.dp]]); c.beginPath(); c.moveTo(-f.wa - 0.3, y - 1.4); c.quadraticCurveTo(0, y + 0.4, f.wa + 0.3, y - 1.4); c.lineTo(f.wa + 0.4, y + 1.2); c.quadraticCurveTo(0, y + 3, -f.wa - 0.4, y + 1.2); c.fill(); if (gold) { rrect(c, -1.9, y - 1.3, 3.8, 3.8, 0.7, '#9a6a2e'); rrect(c, -1.9, y - 1.4, 3.3, 3.3, 0.6, '#ffd76a'); c.fillStyle = K.dp; c.fillRect(-0.8, y - 0.2, 1.2, 1.2); } };
  const trimHem = (c, f, col, up = 1, w = 1.6) => curve(c, -f.he + 0.2, f.hem - up, 0, f.hem + 2.6 - up, f.he - 0.2, f.hem - up, col, w);
  const apron = (c, f, col, y0) => { const K = ramp(col), w = f.wa * 0.74; solid(c, (q) => { q.moveTo(-w * 0.62, y0); q.lineTo(w * 0.62, y0); q.lineTo(w * 0.7, y0 * 0.55); q.quadraticCurveTo(w * 1.1, y0 * 0.4, w * 1.06, f.hem + 2.4); q.quadraticCurveTo(0, f.hem + 5, -w * 1.06, f.hem + 2.4); q.quadraticCurveTo(-w * 1.1, y0 * 0.4, -w * 0.7, y0 * 0.55); }, K, -w, w * 1.1, 0.66); for (const s of [-1, 1]) line(c, s * w * 0.55, y0 + 0.4, s * f.sh * 0.42, 13.4 - f.H, s < 0 ? K.lt : K.dk, 1.5); c.strokeStyle = K.dp; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-w * 0.5, y0 * 0.36); c.lineTo(-w * 0.5, y0 * 0.36 + 4); c.lineTo(w * 0.5, y0 * 0.36 + 4); c.lineTo(w * 0.5, y0 * 0.36); c.closePath(); c.stroke(); fold(c, w * 0.2, y0 * 0.2, w * 0.4, y0 * 0.1, w * 0.4, f.hem + 2, K); };
  const cape = (c, f, col, y1, w) => { const K = deep(col), ys = 12.6 - f.H; solid(c, (q) => { q.moveTo(-f.sh * 0.5, ys); q.quadraticCurveTo(-f.sh - 2, ys + 1, -w, y1); q.quadraticCurveTo(0, y1 + 3.4, w, y1); q.quadraticCurveTo(f.sh + 2, ys + 1, f.sh * 0.5, ys); }, K, -w, w); return K; };
  const roll = (c, x, y, w, h, col) => { const K = ramp(col); c.fillStyle = grad(c, 0, y - h / 2, 0, y + h / 2, [[0, K.hi], [0.4, K.md], [1, K.dp]]); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fill(); ell(c, x - w / 2 + h * 0.3, y, h * 0.32, h * 0.46, K.lt); ell(c, x - w / 2 + h * 0.3, y, h * 0.14, h * 0.2, K.dp); };

  const deep = (h) => { const K = ramp(h); return { hi: K.lt, lt: K.md, md: mix(K.md, K.dk, 0.5), dk: K.dk, dp: K.dp }; }; // things worn behind sit in the wearer's shade
  Object.assign(BEHIND, {
    maren: (c, f) => { cape(c, f, '#a83c3c', -4.4, 10.6); },
    fenwick: (c) => { for (let k = 0; k < 11; k++) { const x0 = -9 + k * 0.7, x1 = -17 + k * 1.9, y1 = -46 + (k % 3) * 2.4; line(c, x0, -9, x1, y1, ['#8a9a50', '#c9cf86', '#5f7a48'][k % 3], 1.5); if (k % 2) rrect(c, x1 - 1.3, y1 - 3.4, 2.6, 6, 1.3, k % 3 ? '#7a4a34' : '#9a6442'); } line(c, -13.6, -26, -5, -22, '#c9563f', 2); },
    mira: (c) => { solid(c, (q) => q.roundRect(-13.4, -29, 26, 21, 5), deep('#8f5a38'), -13, 13); line(c, -12, -21, 11, -21, '#4a2c38', 1.4); poly(c, [-12, -28, 11, -28, 11, -20.6, 0, -17.6, -12, -20.6], '#a86c44'); circ(c, 0, -19.6, 1.3, '#ffd76a'); roll(c, 0, -31.4, 25, 6.4, '#d08a2c'); roll(c, 1, -36.6, 20, 6, '#4b9ab0'); for (const s of [-8, 8]) line(c, s, -39, s, -28, '#5b3430', 1.4); c.fillStyle = '#7cc6dc'; rrect(c, 11, -21, 4.4, 9, 1.4, '#5fa9b8'); circ(c, -13.4, -10, 2.6, '#d9a94a'); },
    tamsin: (c, f) => { cape(c, f, '#44783f', -9, 9.6); c.save(); c.translate(8, -25); c.rotate(0.3); rrect(c, -2.4, -4, 5, 15, 2, '#53343a'); rrect(c, -2.4, -4, 2.6, 15, 2, '#a9714a'); for (let k = 0; k < 3; k++) { line(c, -1.4 + k * 1.5, -4, -1.4 + k * 1.5, -8.4 - k, '#e8d3a0', 0.8); poly(c, [-2.4 + k * 1.5, -7 - k, -0.4 + k * 1.5, -7 - k, -1.4 + k * 1.5, -11.4 - k], k % 2 ? '#fff' : '#e8503a'); } c.restore(); },
    bram: (c) => { for (const [x, r, col] of [[-9, -0.42, '#e9d6a8'], [-5.4, -0.2, '#c9674f'], [8.6, 0.36, '#d9c189']]) { c.save(); c.translate(x, -24); c.rotate(r); rrect(c, -2, -12, 4.4, 20, 1.8, ramp(col).dk); rrect(c, -2, -12, 2.6, 20, 1.6, ramp(col).lt); ell(c, 0.2, -12, 2.1, 1.1, ramp(col).hi); c.restore(); } },
    v3: (c, f) => cape(c, f, '#e04e3e', -4.6, 7.8),
    wren: () => 0,
    marl: (c) => { solid(c, (q) => q.roundRect(-10, -25, 19, 17, 5), deep('#7f5a40'), -10, 10); roll(c, 0, -26.6, 21, 6.4, '#b0503a'); circ(c, 11.6, -12, 4.6, IRON.dp); circ(c, 11, -12.6, 4, IRON.md); circ(c, 10.6, -13, 2.6, IRON.dk); },
    odessa: () => 0,
  });
  Object.assign(BODY, {
    maren(c, f, K) { fold(c, 0, -24, 0.4, -14, 0.4, -6, K); trimHem(c, f, '#ffd76a'); belt(c, f, '#7a4632'); for (let k = 0; k < 3; k++) { circ(c, -2.4, -23.6 + k * 3.4, 0.9, '#ffe08a'); circ(c, 3, -23.4 + k * 3.4, 0.9, '#c9963a'); } line(c, -7.4, -25.6, 6.6, -14.4, '#c93f3f', 3); line(c, -7.6, -26.4, 6, -15.6, '#ff8a6a', 0.9); for (const s of [-1, 1]) { ell(c, s * 7.6, -26, 3.4, 2, '#9a6a2e'); ell(c, s * 7.6 - 0.4, -26.6, 2.8, 1.3, '#ffe08a'); for (let k = -1; k < 2; k++) line(c, s * 7.6 + k * 1.5, -25, s * 7.6 + k * 1.7, -23, '#e0ab44', 0.8); } solid(c, (q) => { q.moveTo(-5, -28); q.lineTo(5, -28); q.lineTo(3, -24); q.lineTo(0, -25.6); q.lineTo(-3, -24); }, ramp('#2c6a58'), -5, 5); },
    odo(c, f) { apron(c, f, '#9a5f3c', -16.6); line(c, -9.6, -8.4, 9.6, -8.2, '#5b3430', 2.2); for (const [x, a, b] of [[-7, '#d9a94a', 3.4], [-4.4, '#a9b4c2', 4.6], [6, '#e8503a', 4]]) { line(c, x, -8, x, -8 - b, a, 1.6); } rrect(c, 4, -8.6, 4.4, 4, 0.8, '#6c4433'); circ(c, 2, -14, 1.4, '#d9a94a'); circ(c, 2, -14, 0.5, '#5b3430'); },
    fenwick(c, f, K) { solid(c, (q) => { q.moveTo(-6.4, -29); q.lineTo(-2.4, -29); q.lineTo(-1.2, -14.4); q.lineTo(-6.8, -14.6); }, ramp('#c9a55e'), -7, 2, 0.8); solid(c, (q) => { q.moveTo(2.6, -29); q.lineTo(6.4, -29); q.lineTo(6.8, -14.6); q.lineTo(1.6, -14.4); }, ramp('#c9a55e'), -6, 7, 0.4); belt(c, f, '#8f6a3c', 0, -16.6); line(c, 3, -16, 4.6, -10, '#d9c189', 1.4); fold(c, 0, -25, 0.4, -21, 0, -18, K); },
    marl(c, f) { const y = -11; solid(c, (q) => { q.moveTo(-4, -23.4); q.quadraticCurveTo(-10.4, -22, -11.4, y); q.lineTo(0.4, y + 5.4); q.lineTo(11.4, y); q.quadraticCurveTo(10.4, -22, 4, -23.4); }, ramp('#c9603c'), -11, 11.4); c.save(); c.beginPath(); c.moveTo(-4, -23.4); c.quadraticCurveTo(-10.4, -22, -11.4, y); c.lineTo(0.4, y + 5.4); c.lineTo(11.4, y); c.quadraticCurveTo(10.4, -22, 4, -23.4); c.clip(); for (const [d, col, w] of [[0, '#ffe3a0', 1.6], [-3, '#3f8291', 2], [-6, '#ffe3a0', 1.2]]) { line(c, -12, y - 1.8 + d, 0.4, y + 3.4 + d, col, w); line(c, 0.4, y + 3.4 + d, 12, y - 1.8 + d, mix(col, '#2e1c66', 0.4), w); } c.restore(); for (let k = 0; k < 9; k++) { const x = -10 + k * 2.5, yy = y + 5.4 - Math.abs(x) * 0.46; line(c, x, yy, x - 0.3, yy + 2.2, k < 5 ? '#ffe3a0' : '#b98a5a', 0.8); } belt(c, { wa: 7.8, H: f.H }, '#5b3430', 1, -6.8); },
    wren(c, f, K) { for (const [a, b] of [[-3.4, -6], [0.6, 1.4], [4, 6.6]]) fold(c, a, -11, a * 1.2, -7, b, -2, K); trimHem(c, f, '#ead9a0', 1.6); trimHem(c, f, '#c9563f', 3.4, 0.8); solid(c, (q) => { q.moveTo(-3.2, -11.4); q.lineTo(3.4, -11.4); q.lineTo(4.4, -3); q.quadraticCurveTo(0, -1, -4.4, -3); }, ramp('#f0e4c8'), -4, 5, 0.66); belt(c, f, '#a8553f', 0); solid(c, (q) => { q.moveTo(-3, -24.6); q.quadraticCurveTo(-9, -24, -8.4, -18.6); q.quadraticCurveTo(-3, -17, 0.4, -13.6); q.quadraticCurveTo(4, -17, 8.4, -18.6); q.quadraticCurveTo(9, -24, 3, -24.6); }, ramp('#d8a9c8'), -8.4, 8.4); for (let k = 0; k < 7; k++) { const x = -7.4 + k * 2.5; line(c, x, -18.2 + (3.6 - Math.abs(x) * 0.46), x, -16.4 + (3.6 - Math.abs(x) * 0.46), k < 4 ? '#fff0f6' : '#9a6a9a', 0.8); } circ(c, 0, -17.4, 1.5, '#ffd76a'); },
    mira(c, f, K) { for (const [a, b] of [[-4, -7.4], [-1, -2], [2.4, 4], [5, 8.4]]) fold(c, a, -11, a * 1.3, -7, b, -2, K); trimHem(c, f, '#ffd76a', 1.4, 2); trimHem(c, f, '#ff9ec4', 4, 1); solid(c, (q) => { q.moveTo(-5.8, -13.4); q.quadraticCurveTo(0, -11.4, 5.8, -13.4); q.lineTo(6, -9.4); q.quadraticCurveTo(0, -7.2, -6, -9.4); }, ramp('#eab23c'), -6, 6); poly(c, [3, -9.6, 6.4, -9.8, 7, -3, 4.4, -4], '#b8802e'); solid(c, (q) => { q.moveTo(-6.6, -23.6); q.lineTo(-1.6, -24.4); q.lineTo(3.4, -13); q.lineTo(-1, -12.6); }, ramp('#4b9ab0'), -6, 4, 0.8); for (let k = 0; k < 6; k++) circ(c, -4 + k * 1.6, -22.6 + Math.sin(k / 5 * Math.PI) * 2.4, 1, k < 4 ? '#ffe08a' : '#d29f3c'); },
    v1(c, f) { solid(c, (q) => { q.moveTo(-5.4, -21); q.lineTo(5.4, -21); q.lineTo(6.2, -14); q.quadraticCurveTo(8.6, -12, 8.3, -8); q.quadraticCurveTo(0, -6, -8.3, -8); q.quadraticCurveTo(-8.6, -12, -6.2, -14); }, ramp('#4d76ac'), -8, 8); for (const s of [-1, 1]) { line(c, s * 4.4, -20.4, s * 5.2, -26.4, s < 0 ? '#86abd4' : '#33507e', 2); circ(c, s * 4.4, -19.6, 1, '#ffd76a'); } rrect(c, -3, -18, 6, 4.6, 1, '#33507e'); rrect(c, -3, -18, 4.6, 3.8, 1, '#7ba0cb'); line(c, 1, -18, 2.4, -22, '#f0d070', 1.1); rrect(c, 3.4, -11, 4, 4, 0.8, '#c9563f'); },
    v2(c, f) { apron(c, f, '#f4f2f6', -17.4); for (let k = 0; k < 7; k++) circ(c, -5 + R(k, 1, 2) * 10, -14 + R(k, 1, 3) * 11, 0.9, 'rgba(224,190,150,.55)'); solid(c, (q) => { q.moveTo(-6, -23.8); q.quadraticCurveTo(0, -19.4, 6, -23.8); q.lineTo(1.6, -18.4); q.lineTo(-1, -18.8); }, ramp('#d9483b'), -6, 6); line(c, 7.4, -9, 9.6, -3, '#f7dcae', 1.8); },
    v3(c, f, K) { belt(c, f, '#7a4a36'); solid(c, (q) => { q.moveTo(-4.4, -14.4); q.quadraticCurveTo(0, -10.4, 4.4, -14.4); q.lineTo(3, -11); q.lineTo(-3, -11); }, ramp('#e04e3e'), -5, 5); trimHem(c, f, '#ffe08a', 0.8, 1); fold(c, 2, -10, 2.4, -8, 2, -7, K); },
    v4(c, f, K) { fold(c, 0.6, -22, 1, -14, 0.8, -4, K); for (let k = 0; k < 4; k++) { line(c, -1.8, -20.6 + k * 3.8, 1.8, -20.4 + k * 3.8, '#6b4a34', 1.4); circ(c, -1.8, -20.6 + k * 3.8, 0.8, '#fff0c0'); } solid(c, (q) => { q.moveTo(-6, -25); q.lineTo(6, -25); q.lineTo(4.4, -21); q.lineTo(0, -22.6); q.lineTo(-4.4, -21); }, ramp('#d8843a'), -6, 6); for (const x of [-6.4, 3.2]) { rrect(c, x, -11, 4.4, 4.4, 0.8, x < 0 ? K.dk : K.dp); c.fillStyle = K.hi; c.fillRect(x, -11, 4.4, 0.9); } ell(c, -9, -7, 1.7, 4.2, '#8fb0c0', 0.1); ell(c, -9.6, -7.6, 0.6, 2.8, '#eaf6fa', 0.1); poly(c, [-9.2, -3.6, -11, -0.6, -7.4, -0.6], '#6f93a8'); trimHem(c, f, '#b57a2e', 0.6, 1.2); },
    bram(c, f, K) { fold(c, 1, -20, 2, -10, 1.6, -3, K); fold(c, -4.4, -9, -5, -6, -6, -3, K); solid(c, (q) => { q.moveTo(-3.4, -22.6); q.lineTo(3.4, -22.6); q.lineTo(2.4, -9); q.lineTo(-2.6, -9); }, ramp('#d9c69c'), -3.4, 3.4, 0.7); belt(c, f, '#5b3430', 1); solid(c, (q) => { q.moveTo(-7, -23.4); q.quadraticCurveTo(0, -17, 7, -23.4); q.quadraticCurveTo(7, -19, 0.6, -17.6); q.quadraticCurveTo(-7, -18.6, -7, -23.4); }, ramp('#c9563f'), -7, 7); poly(c, [3, -19, 6, -18.8, 6.6, -10.4, 4, -11], '#8a3440'); trimHem(c, f, '#e0b45c', 1, 1.2); rrect(c, 4, -9.4, 4.4, 5, 1, '#6c4433'); c.fillStyle = '#b98552'; c.fillRect(4, -9.4, 4.4, 1.6); },
    tamsin(c, f, K) { for (let k = 0; k < 3; k++) curve(c, -5.6, -24 + k * 3.6, 0, -22.4 + k * 3.6, 5.6, -24 + k * 3.6, K.dp, 0.8); for (let k = 0; k < 5; k++) { const x = -6 + k * 3; poly(c, [x - 1.4, -14.4, x + 1.6, -14.4, x + 1.4, -10, x - 1.2, -10], k < 3 ? K.lt : K.dp); } belt(c, f, '#4a2f34'); line(c, -6, -26, 5.4, -14, '#5b3a34', 2); line(c, -6.2, -26.6, 5, -15, '#c08a5c', 0.7); solid(c, (q) => { q.moveTo(-4, -28.6); q.quadraticCurveTo(-9.6, -27, -9, -22.6); q.quadraticCurveTo(0, -18.4, 9, -22.6); q.quadraticCurveTo(9.6, -27, 4, -28.6); }, ramp('#4e8746'), -9, 9); circ(c, 0, -21.6, 1.6, '#9a6a2e'); circ(c, -0.3, -22, 1.2, '#ffe08a'); rrect(c, -7, -14, 1.8, 7, 0.6, '#5b3430'); c.fillStyle = IRON.lt; c.fillRect(-7, -14.6, 1.8, 2); },
    odessa(c, f, K) { for (let k = 0; k < 4; k++) curve(c, -8.6, -24 + k * 3, 0, -22.2 + k * 3, 8.6, -24 + k * 3, '#3d7fa0', 1.2); solid(c, (q) => { q.moveTo(-8.6, -27); q.lineTo(-3.4, -28); q.lineTo(-2.4, -10); q.lineTo(-8, -10.4); }, ramp('#8a5236'), -8.6, 0, 0.8); solid(c, (q) => { q.moveTo(3.4, -28); q.lineTo(8.6, -27); q.lineTo(8, -10.4); q.lineTo(2.6, -10); }, ramp('#8a5236'), -8, 8.6, 0.5); belt(c, f, '#4a2f34'); c.lineCap = 'round'; for (const [w, col] of [[4, '#8a6844'], [2.6, '#d9b880'], [0.8, '#fff0c8']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(6.4, -27); c.quadraticCurveTo(1, -16, -7.4, -13); c.stroke(); } for (let k = 0; k < 6; k++) line(c, 5.4 - k * 2.2, -24.4 + k * 2.2 - (k > 3 ? (k - 3) * 0.7 : 0), 4 - k * 2.2, -23.4 + k * 2.4 - (k > 3 ? (k - 3) * 0.7 : 0), '#8a6844', 0.8); line(c, 5, -13, 5.6, -8, IRON.lt, 1.4); },
    finn(c, f) { for (let k = 0; k < 3; k++) curve(c, -5.4, -12.4 + k * 2.4, 0, -11 + k * 2.4, 5.4, -12.4 + k * 2.4, k > 2 ? '#fff' : '#d9483b', 1.2); solid(c, (q) => { q.moveTo(-4.6, -15); q.quadraticCurveTo(0, -11.4, 4.6, -15); q.lineTo(2, -9.8); q.lineTo(-0.4, -11); }, ramp('#3d7fa0'), -5, 5); line(c, -5, -7.4, 5, -7.4, '#c2a570', 1.4); line(c, 3, -7, 3.6, -3.6, '#c2a570', 1.1); },
    nella(c, f, K) { for (const [a, b] of [[-5, -8], [-1, -2], [3, 5]]) fold(c, a, -11, a * 1.2, -6, b, -2, K); trimHem(c, f, '#ffb0bc', 1.4, 1.8); apron(c, f, '#e8dcc4', -11); solid(c, (q) => { q.moveTo(-3.4, -23.8); q.quadraticCurveTo(-9, -22, -8, -17.4); q.lineTo(3, -12.4); q.lineTo(8, -17.4); q.quadraticCurveTo(9, -22, 3.4, -23.8); }, ramp('#3f9a98'), -8, 8); for (const [x, y] of [[-5.4, -18.6], [-2, -16.4], [2.6, -15.4], [-1, -20], [4.8, -18.8]]) circ(c, x, y, 0.8, '#ffe3a0'); for (let k = 0; k < 5; k++) circ(c, -3.4 + k * 1.7, -22.4 + Math.sin(k / 4 * Math.PI) * 2, 1, k % 2 ? '#fff' : '#ffb0bc'); },
    cirrus(c, f, K) { for (const [a, b] of [[-5, -8], [-2, -3], [2, 3], [5, 8]]) fold(c, a, -16, a * 1.2, -8, b, -1, K); trimHem(c, f, '#7fb0e4', 1.4, 2.2); trimHem(c, f, '#ffd76a', 3.4, 0.9); solid(c, (q) => { q.moveTo(-3.6, -24.8); q.lineTo(-7, -23); q.lineTo(-4.6, -3); q.lineTo(-1.6, -2.4); }, ramp('#7fb0e4'), -7, -1, 0.9); solid(c, (q) => { q.moveTo(3.6, -24.8); q.lineTo(7, -23); q.lineTo(6, -3); q.lineTo(2.6, -2.4); }, ramp('#5f8fc8'), -4, 7, 0.4); for (const [a, b] of [[-5, -8], [-5.4, -14], [4.6, -7]]) { circ(c, a, b, 1.1, '#fff'); circ(c, a + 1.4, b + 0.4, 0.8, '#fff'); } belt(c, f, '#d29f3c', 0, -10.6); line(c, 1.6, -9.6, 2.2, -4, '#ffe08a', 1.1); },
    garrick(c, f) { apron(c, f, '#8f5638', -19); for (const [x, y] of [[-3, -15], [2, -8], [-4, -7], [3, -14]]) circ(c, x, y, 0.8, 'rgba(40,20,40,.5)'); belt(c, f, '#33283a', 1, -13); line(c, 7, -12, 8.4, -4, IRON.dk, 2.2); line(c, 6.4, -12, 7.8, -4, IRON.hi, 0.8); solid(c, (q) => { q.moveTo(-8, -28.4); q.lineTo(8, -28.4); q.lineTo(5, -24.6); q.lineTo(-5, -24.6); }, ramp('#3f4a68'), -8, 8); },
  });
  const bodyArt = (who) => (c) => { const f = FOLK[who], K = ramp(f.top); solid(c, torso(f), K, -Math.max(f.sh, f.he), Math.max(f.sh, f.he)); BODY[who](c, f, K); ell(c, 1, 13.8 - f.H, f.sh * 0.62, 2.8, 'rgba(30,18,80,.34)'); };

  // Heads: drawn at 90%, centre at the cheeks, looking out a little from under whatever they wear
  const headArt = (who) => (c) => {
    c.scale(0.9, 0.9);
    const f = FOLK[who], K = ramp(SKIN[f.s]), Hr = ramp(f.hair);
    const hairCap = (dy = 0, side = 4) => { solid(c, (q) => { q.arc(0, dy - 0.7, 8.7, Math.PI * 0.95, Math.PI * 2.05); q.lineTo(8, dy + side); q.quadraticCurveTo(7, dy - 2, 4, dy - 4.4); q.quadraticCurveTo(-2, dy - 2.2, -6.4, dy - 1.2); q.lineTo(-8, dy + side); }, Hr, -8.7, 8.7, 0.62); for (const a of [1.14, 1.26, 1.38, 1.5]) { c.strokeStyle = a < 1.4 ? Hr.hi : Hr.lt; c.lineWidth = 0.8; c.beginPath(); c.arc(0, dy - 0.4, 6 + (a * 7 % 1.6), Math.PI * a, Math.PI * (a + 0.09)); c.stroke(); } };
    if (['wren', 'nella', 'tamsin', 'odessa'].includes(who)) solid(c, (q) => q.ellipse(0.4, 2.2, 8.9, 8.6, 0, 0, TAU), Hr, -9, 9);
    circ(c, -7.2, 0.9, 2, K.md); circ(c, -7.4, 0.7, 1.1, K.dk); circ(c, 7.2, 0.9, 2, K.dk);
    solid(c, (q) => { q.moveTo(-7.3, -2); q.quadraticCurveTo(-7.4, 5.4, -2.6, 7.6); q.quadraticCurveTo(0, 8.6, 2.6, 7.6); q.quadraticCurveTo(7.4, 5.4, 7.3, -2); q.quadraticCurveTo(6, -8.4, 0, -8.2); q.quadraticCurveTo(-6, -8.4, -7.3, -2); }, K, -7.4, 7.4, 0.74); // a face with a jaw, its far cheek in shade
    ell(c, -4.4, 3.2, 1.9, 1.2, 'rgba(236,96,84,.42)'); ell(c, 4.6, 3.2, 1.5, 1.1, 'rgba(214,80,96,.36)');
    if (f.beard) { const b = f.beard; solid(c, (q) => { q.moveTo(-7.6, 0.4); q.quadraticCurveTo(-8.6, b * 0.8, -1.6, b + 0.6); q.lineTo(0.4, b + 1.8); q.lineTo(2, b + 0.4); q.quadraticCurveTo(8.6, b * 0.8, 7.6, 0.4); q.quadraticCurveTo(4.6, 3.8, 0, 3); q.quadraticCurveTo(-4.6, 3.8, -7.6, 0.4); }, Hr, -8, 8, 0.6); for (const q of [-5, -2.6, 0, 2.6, 4.8]) curve(c, q, 4.4, q * 1.04, b * 0.6, q * 0.5, b - 0.6, q < 1 ? Hr.hi : Hr.dp, 0.7); ell(c, -2.3, 3.8, 2.9, 1.4, Hr.hi, -0.25); ell(c, 2.4, 3.8, 2.7, 1.3, Hr.md, 0.25); }
    HEAD[who](c, hairCap, Hr, K);
  };
  const strawHat = (c, r, y, cone) => { ell(c, 0.8, y + 2.2, r * 0.9, 4.2, 'rgba(48,24,76,.46)'); const K = ramp('#dcb868'); solid(c, (q) => q.ellipse(0, y + 0.7, r, 4.9, 0, 0, TAU), { ...K, lt: K.dk, hi: K.dk, md: K.dk }, -r, r); solid(c, (q) => q.ellipse(0, y - 0.4, r, 4.6, 0, 0, TAU), K, -r, r, 0.72); for (let k = 0; k < 26; k++) { const a = k * TAU / 26; line(c, Math.cos(a) * r * 0.6, y - 0.4 + Math.sin(a) * 2.6, Math.cos(a) * r * 0.95, y - 0.4 + Math.sin(a) * 4.3, 'rgba(130,86,50,.32)', 0.5); } if (cone) { solid(c, (q) => { q.moveTo(-9, y - 0.8); q.quadraticCurveTo(0, y + 2, 9, y - 0.8); q.lineTo(0.4, y - 13); }, K, -9, 9, 0.56); for (let k = 1; k < 5; k++) curve(c, -9 + k * 1.8, y - 0.8 - k * 2.3, 0, y + 1.4 - k * 2.3, 9 - k * 1.7, y - 0.8 - k * 2.3, 'rgba(130,86,50,.5)', 0.7); } };
  const hatCrown = (c, y, col, band) => { const K = ramp(col), Bn = ramp(band); solid(c, (q) => { q.moveTo(-6.6, y); q.quadraticCurveTo(-7, y - 8.4, -2.6, y - 8.8); q.quadraticCurveTo(0, y - 7.4, 2.6, y - 8.8); q.quadraticCurveTo(7, y - 8.4, 6.6, y); q.quadraticCurveTo(0, y + 2, -6.6, y); }, K, -6.6, 6.6, 0.58); curve(c, -6.5, y - 1.2, 0, y + 0.9, 6.5, y - 1.2, Bn.dk, 2.6); curve(c, -6.5, y - 1.5, -3, y - 0.4, 0.6, y - 0.4, Bn.lt, 1.1); curve(c, -1.8, y - 8, 0, y - 6, 1.8, y - 8, K.dp, 0.9); };
  Object.assign(HEAD, {
    maren(c, cap, Hr) { solid(c, (q) => q.arc(0.2, -10.4, 4.6, 0, TAU), Hr, -4.6, 5); curve(c, -3, -11.6, -0.6, -13.8, 2.4, -11.6, Hr.dk, 0.8); cap(-0.4, 3.4); line(c, -4, -8.6, 5, -8.4, '#ffd76a', 1.7); line(c, 1, -8.4, 5, -8.4, '#b8802e', 1.7); line(c, 4.6, 0.6, 6, 3.4, 'rgba(150,60,60,.6)', 0.8); },
    odo(c, cap) { cap(-0.4, 2.6); line(c, -8, -5.4, 8, -5.4, '#4a2f34', 2.8); for (const s of [-3.9, 3.9]) { circ(c, s + 0.3, -5.2, 3.8, '#6f4a28'); circ(c, s, -5.6, 3.4, '#f0c050'); circ(c, s, -5.6, 2.5, '#2f6f96'); poly(c, [s - 2, -5, s - 0.4, -8, s + 1, -7.8, s - 0.8, -4], '#c4f0fa'); } },
    fenwick(c, cap) { cap(0, 3); strawHat(c, 14.4, -4, true); },
    marl(c, cap) { cap(0, 3); ell(c, 0.8, -2, 13.4, 4, 'rgba(48,24,76,.46)'); const K = ramp('#8d6848'); ell(c, 0, -3.6, 14.4, 4.8, K.dp); solid(c, (q) => { q.moveTo(-14.6, -6.4); q.quadraticCurveTo(-8, 0.6, 0, 0); q.quadraticCurveTo(9, 0.6, 14.4, -5); q.quadraticCurveTo(8, -9, 0, -8.6); q.quadraticCurveTo(-8, -9.4, -14.6, -6.4); }, K, -14, 14); hatCrown(c, -5, '#8d6848', '#3a2a38'); poly(c, [5, -7, 9.4, -13, 7.4, -6], '#f0e6d0'); },
    wren(c, cap, Hr) { cap(-0.4, 6.2); for (let k = 0; k < 4; k++) { solid(c, (q) => q.ellipse(7.6 + (k % 2) * 0.8, 5 + k * 3.2, 2.5, 2.2, 0, 0, TAU), Hr, 5, 10.4); } circ(c, 8.2, 17, 1.3, '#e8503a'); for (let k = 0; k < 6; k++) circ(c, 5.6 + Math.cos(k * 1.047) * 2.4, -7 + Math.sin(k * 1.047) * 2.4, 1.6, k > 1 && k < 5 ? '#ffd0e2' : '#f27fae'); circ(c, 5.6, -7, 1.4, '#ffd76a'); for (const [x, y] of [[-5.4, -6.6], [-1, -8.6]]) { circ(c, x, y, 1.3, '#fff'); circ(c, x, y, 0.5, '#ffd76a'); } },
    mira(c, cap, Hr) { for (const s of [-1, 1]) { solid(c, (q) => q.arc(s * 8, -3, 4.4, 0, TAU), Hr, s * 8 - 4.4, s * 8 + 4.4); curve(c, s * 8 - 2.6, -3.6, s * 8 - 1, -6, s * 8 + 1.4, -5.6, Hr.hi, 1); line(c, s * 5.6, -5.4, s * 5.2, -2, '#ffd76a', 1.4); } cap(-0.6, 1.4); circ(c, -7.4, 4, 1.4, '#ffd76a'); circ(c, 7.4, 4, 1.4, '#c9963a'); circ(c, 0, -5.4, 1.1, '#5fd0d8'); },
    v1(c, cap) { cap(0, 3); strawHat(c, 13.6, -4); hatCrown(c, -4.6, '#dcb868', '#b0503a'); for (const [x, y] of [[-3.8, 4.6], [-1.4, 6], [2, 5.8], [4.6, 4.4]]) circ(c, x, y, 0.45, 'rgba(90,50,40,.55)'); },
    v2(c, cap) { cap(-0.2, 3); const K = ramp('#f2f2f8'); for (const [a, b, r] of [[4.8, -13, 4.2], [0.4, -15, 5], [-4.6, -13, 4.4]]) solid(c, (q) => q.arc(a, b, r, 0, TAU), K, a - r, a + r, 0.7); solid(c, (q) => q.roundRect(-6.8, -11.4, 13.6, 6.8, 1.4), K, -6.8, 6.8); for (let k = 0; k < 5; k++) line(c, -5 + k * 2.4, -10.4, -5 + k * 2.4, -13, 'rgba(110,104,160,.4)', 0.8); curve(c, -4.4, 4.6, -2, 3, 0, 4.6, '#a5522a', 1.9); curve(c, 0, 4.6, 2, 3, 4.4, 4.6, '#8a4030', 1.9); },
    v3(c, cap, Hr) { cap(0, 3.2); for (const [a, b, r] of [[4.4, -7.4, 0.7], [-3.6, -8, -0.8], [0.4, -9, 0]]) poly(c, [a - 2.8, b + 3, a + 2.6, b + 3, a + r * 4, b - 3.4], a > 2 ? Hr.dk : Hr.lt); rrect(c, 1, 4.2, 2, 1, 0.3, '#fff'); },
    v4(c, cap) { cap(0, 3); const K = ramp('#e0a83c'); ell(c, 0.8, -2.6, 10.6, 3, 'rgba(48,24,76,.44)'); solid(c, (q) => { q.moveTo(-11.4, -2.4); q.quadraticCurveTo(-8.6, -6.4, -7.4, -7); q.quadraticCurveTo(-6, -14, 0.4, -14); q.quadraticCurveTo(6.6, -14, 7.4, -7); q.quadraticCurveTo(9.4, -6, 11.6, -2); q.quadraticCurveTo(0, -5.6, -11.4, -2.4); }, K, -10, 10); curve(c, -7.2, -6.8, 0, -4.8, 7.2, -6.8, K.dp, 0.9); curve(c, -2, -13.4, -3, -10, -2.4, -6.4, K.dk, 0.8); },
    bram(c, cap) { cap(-0.4, 3.4); const K = ramp('#4c5c86'); solid(c, (q) => { q.moveTo(-9, -3.8); q.quadraticCurveTo(-10.4, -11.6, -1, -12); q.quadraticCurveTo(9, -12.4, 9.2, -5); q.quadraticCurveTo(0, -7.4, -9, -3.8); }, K, -9.4, 9.4, 0.55); circ(c, -0.6, -12, 1.4, K.lt); solid(c, (q) => { q.moveTo(-6, -5.4); q.quadraticCurveTo(2, -8, 9.6, -5.2); q.quadraticCurveTo(4, -2.4, -6, -5.4); }, ramp('#2e3858'), -6, 9); },
    tamsin(c, cap) { cap(0, 6); const K = ramp('#4e8746'); solid(c, (q) => { q.moveTo(-9.8, -1.2); q.quadraticCurveTo(-8.4, -12.4, 4, -15.6); q.quadraticCurveTo(9.4, -8, 9.8, -1.2); q.quadraticCurveTo(0, -7.6, -9.8, -1.2); }, K, -9.8, 9.8, 0.56); fold(c, -5, -5.4, -3, -10, 2.6, -13.6, K); curve(c, -9.4, -1.8, 0, -8, 9.4, -1.8, K.dp, 1.2); c.fillStyle = '#a82f2e'; c.beginPath(); c.moveTo(4.6, -6); c.quadraticCurveTo(6, -13, 13.4, -16.4); c.quadraticCurveTo(13.6, -10, 5.6, -5.6); c.fill(); curve(c, 5, -6.4, 7.4, -12, 13, -16, '#ff9a6a', 1); line(c, 3.4, 3.6, 5.2, 4.8, '#c9563f', 0.9); },
    odessa(c, cap) { cap(-0.2, 5); const K = ramp('#d0503a'); solid(c, (q) => { q.moveTo(-8.8, -2.6); q.quadraticCurveTo(-9, -11, 0, -10.8); q.quadraticCurveTo(9, -11, 8.8, -2.6); q.quadraticCurveTo(0, -7, -8.8, -2.6); }, K, -8.8, 8.8); poly(c, [8, -4.4, 13.4, -7, 12, -2.6], K.dk); poly(c, [8, -4, 12.6, 0.6, 8.4, 0], K.dp); for (const [x, y] of [[-5.6, -6.4], [-2, -8.6], [2, -7.4], [5.6, -6]]) circ(c, x, y, 0.8, '#ffe3a0'); circ(c, -7.4, 4, 1.3, '#ffd76a'); },
    finn(c, cap, Hr) { cap(0, 3); for (const [a, b] of [[4.6, -9], [0.6, -10.4], [-3.4, -9.6]]) poly(c, [a - 2.8, b + 3, a + 2.6, b + 3, a + 1.8, b - 2.6], a > 2 ? Hr.dk : Hr.lt); curve(c, -8.4, -3, 0, -7.6, 8.4, -3, '#28607e', 3); curve(c, -8.4, -3.6, -3, -6.4, 1, -6, '#6fb4d0', 1.2); poly(c, [7.6, -4, 13, -6.6, 11.4, -1.4], '#28607e'); for (const [x, y] of [[-4.2, 2.4], [-2.4, 3], [2.4, 3], [4.2, 2.4]]) circ(c, x, y, 0.5, 'rgba(150,80,40,.7)'); },
    nella(c, cap) { cap(-0.4, 6); const K = ramp('#d85a80'); solid(c, (q) => { q.moveTo(-9.2, 0); q.quadraticCurveTo(-9.6, -11.4, 0, -11); q.quadraticCurveTo(9.6, -11.4, 9.2, 0); q.quadraticCurveTo(6, -6, 0, -6.4); q.quadraticCurveTo(-6, -6, -9.2, 0); }, K, -9.2, 9.2); for (const [x, y] of [[-6.6, -5], [-3, -8.6], [1.4, -8.4], [5.6, -6]]) { circ(c, x, y, 1.1, '#ffe3a0'); circ(c, x, y, 0.4, '#d29f3c'); } fold(c, -7, -2, -6, -6, -3, -9.6, K); circ(c, -7.4, 4.2, 1.4, '#ffd76a'); circ(c, 7.4, 4.2, 1.4, '#c9963a'); },
    cirrus(c, cap, Hr) { cap(-0.2, 6); solid(c, (q) => q.arc(0.4, -10.6, 3.8, 0, TAU), Hr, -3.4, 4.2); line(c, -5.6, -12.6, 6.4, -9.4, '#9a6a2e', 1.8); line(c, -5.6, -13, 6, -9.9, '#ffe08a', 0.7); circ(c, 0, -5, 1.3, '#7fb0e4'); },
    garrick(c, cap) { cap(0, 3.4); curve(c, -8.4, -3.4, 0, -7, 8.4, -3.4, '#27304e', 3); curve(c, -8.4, -4, -3, -6.4, 1, -6.2, '#7d90b8', 1.1); line(c, 3.6, 2.6, 5.8, 1.6, 'rgba(60,30,50,.5)', 1.1); line(c, -5.4, 1.8, -3.6, 2.8, 'rgba(60,30,50,.35)', 1); },
  });
  const limb = (c, x0, y0, ex, ey, x1, y1, K, skin, w, bare) => { // shoulder, elbow, hand
    const fore = bare ? skin : K; line(c, x0 + 0.5, y0 + 0.5, ex + 0.5, ey + 0.5, K.dp, w); line(c, ex + 0.5, ey + 0.5, x1 + 0.5, y1 + 0.4, fore.dp, w * 0.88); line(c, ex, ey, x1, y1, fore.md, w * 0.76); line(c, ex - 0.5, ey - 0.4, x1 - 0.5, y1 - 0.4, fore.lt, w * 0.34); line(c, x0, y0, ex, ey, K.md, w * 0.82); line(c, x0 - w * 0.16, y0 - 0.2, ex - w * 0.16, ey - 0.4, K.hi, w * 0.36); if (bare) line(c, ex - 1.5, ey + 0.6, ex + 1.5, ey + 0.4, K.lt, 1.1);
    circ(c, x1 + 0.4, y1 + 0.5, w * 0.48, skin.dp); circ(c, x1, y1, w * 0.45, skin.md); circ(c, x1 - 0.5, y1 - 0.5, w * 0.24, skin.hi); };
  /** What each villager holds, drawn at the hand. */
  const TOOL = {
    staff(c, x, y) { line(c, x, y + 14, x, y - 24, WOOD.dp, 3.2); line(c, x - 0.6, y + 14, x - 0.6, y - 24, WOOD.lt, 1.3); circ(c, x + 0.4, y - 27, 4.4, '#8f6028'); circ(c, x, y - 27.4, 3.8, PAL.gold); circ(c, x - 1.3, y - 28.8, 1.4, '#fff6cf'); for (const s of [-1, 1]) curve(c, x, y - 22, x + s * 6, y - 23, x + s * 4.6, y - 29, s < 0 ? '#ffe08a' : '#b8802e', 1.3); },
    wrench(c, x, y, t) { c.save(); c.translate(x, y); c.rotate(-0.3 + Math.max(0, Math.sin(t * 3)) * 0.6); line(c, 0, 3, 0, -9, IRON.dp, 3); line(c, -0.6, 3, -0.6, -9, IRON.hi, 1); c.strokeStyle = IRON.dk; c.lineWidth = 2.4; c.beginPath(); c.arc(0, -11.6, 2.8, -0.7, 3.9); c.stroke(); c.strokeStyle = IRON.hi; c.lineWidth = 0.8; c.beginPath(); c.arc(-0.4, -11.8, 3, 1.8, 3.9); c.stroke(); c.restore(); },
    sickle(c, x, y) { line(c, x, y + 4, x, y - 3, WOOD.dk, 2.8); line(c, x - 0.5, y + 4, x - 0.5, y - 3, WOOD.hi, 0.9); c.strokeStyle = IRON.dk; c.lineWidth = 2.6; c.beginPath(); c.arc(x + 4.8, y - 6, 6.2, 2.7, 5.8); c.stroke(); c.strokeStyle = IRON.hi; c.lineWidth = 1; c.beginPath(); c.arc(x + 4.8, y - 6.2, 6.8, 2.9, 5.6); c.stroke(); },
    shovel(c, x, y) { line(c, x, y + 10, x, y - 16, WOOD.dp, 3); line(c, x - 0.6, y + 10, x - 0.6, y - 16, WOOD.lt, 1.2); for (const [col, w, d] of [[IRON.dp, 4.8, 0.4], [IRON.md, 4.2, 0]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - w + d, y - 16); c.lineTo(x + w + d, y - 16); c.quadraticCurveTo(x + w + d, y - 25, x + d, y - 28.4); c.quadraticCurveTo(x - w + d, y - 25, x - w + d, y - 16); c.fill(); } poly(c, [x - 3.6, y - 16.4, x + 0.2, y - 16.4, x - 0.2, y - 27, x - 3.2, y - 23], IRON.hi); },
    fork(c, x, y) { line(c, x, y + 12, x, y - 18, WOOD.dp, 3); line(c, x - 0.5, y + 12, x - 0.5, y - 18, WOOD.lt, 1.2); for (const [col, w, d] of [[IRON.dp, 2, 0], [IRON.hi, 0.7, -0.5]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - 4.4 + d, y - 27); c.lineTo(x - 4.4 + d, y - 21.6); c.quadraticCurveTo(x + d, y - 16, x + 4.4 + d, y - 21.6); c.lineTo(x + 4.4 + d, y - 27); c.moveTo(x + d, y - 18.6); c.lineTo(x + d, y - 28); c.stroke(); } for (let k = 0; k < 6; k++) line(c, x - 4 + k * 1.6, y - 22 - (k % 3), x - 6 + k * 2.4, y - 25 - (k % 2) * 2, k % 2 ? THATCH.hi : THATCH.lt, 1); },
    rod(c, x, y, t) { const s = Math.sin(t * 1.4) * 1.6; curve(c, x, y + 6, x + 2, y - 14, x + 9, y - 28, WOOD.dp, 2.4); curve(c, x - 0.5, y + 6, x + 1.5, y - 14, x + 8.5, y - 28, WOOD.hi, 0.9); circ(c, x + 1.4, y - 3, 1.8, IRON.dk); circ(c, x + 1, y - 3.4, 0.8, IRON.hi); curve(c, x + 9, y - 28, x + 13 + s, y - 18, x + 12 + s, y - 6, 'rgba(240,246,255,.9)', 0.7); circ(c, x + 12 + s, y - 5, 2, '#d9483b'); circ(c, x + 11.7 + s, y - 6, 1.1, '#fff'); },
    spear(c, x, y) { line(c, x - 1, y + 14, x + 1.4, y - 18, WOOD.dp, 2.8); line(c, x - 1.6, y + 14, x + 0.8, y - 18, WOOD.lt, 1); poly(c, [x - 1.6, y - 18, x + 2.2, y - 29.6, x + 5, y - 17.4], IRON.dk); poly(c, [x - 1.6, y - 18, x + 2.2, y - 29.6, x + 1.6, y - 17.6], IRON.hi); line(c, x + 1, y - 16.4, x + 5, y - 11, '#e8503a', 1.8); line(c, x + 0.6, y - 15.4, x + 2, y - 10, '#ffd76a', 1.2); },
    basket(c, x, y) { c.strokeStyle = WOOD.dk; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y + 3, 4.2, Math.PI, 0); c.stroke(); for (let k = 0; k < 6; k++) line(c, x - 3 + k * 1.2, y + 3.6, x - 4.6 + k * 1.8, y - 1.4 - (k % 2) * 1.6, ['#4f9a48', '#93d24a', '#c79bd6'][k % 3], 1.5); solid(c, (q) => { q.moveTo(x - 5.4, y + 3); q.lineTo(x + 5.4, y + 3); q.lineTo(x + 4, y + 9.6); q.lineTo(x - 4, y + 9.6); }, ramp('#c99f58'), x - 5, x + 5); for (let k = 0; k < 3; k++) line(c, x - 4.8 + k * 0.4, y + 4.6 + k * 1.8, x + 4.8 - k * 0.4, y + 4.6 + k * 1.8, 'rgba(90,50,50,.45)', 0.7); },
    fish(c, x, y) { for (const [dx, r, a, b] of [[-1.8, 0.25, '#9fc4d4', '#5f86a0'], [2, -0.2, '#f0a88a', '#b8604e']]) { line(c, x, y, x + dx, y + 2, '#f1e4c4', 0.8); c.save(); c.translate(x + dx, y + 6.4); c.rotate(r); ell(c, 0.4, 0, 2.2, 5, b); ell(c, -0.3, -0.2, 1.7, 4.5, a); ell(c, -0.8, -0.6, 0.5, 3, '#fff'); poly(c, [0, 4, -2.6, 7.4, 2.6, 7.4], b); circ(c, -0.4, -3, 0.6, '#1c1430'); c.restore(); } },
    coin(c, x, y, t) { const k = (t * 0.45) % 1, q = k / 0.3, w = k < 0.3 ? Math.abs(Math.cos(t * 14)) : 1, yy = y - 2.4 - (k < 0.3 ? Math.sin(q * Math.PI) * 11 : 0); ell(c, x + 0.3, yy + 0.3, 2.3 * w + 0.3, 2.3, '#a8701f'); ell(c, x, yy, 2 * w + 0.2, 2, '#ffd76a'); ell(c, x - 0.5, yy - 0.6, 0.8 * w, 0.7, '#fff6cf'); },
    loaf(c, x, y) { ell(c, x, y - 0.4, 8.4, 2.2, WOOD.dk); ell(c, x, y - 1.2, 8, 1.8, WOOD.lt); for (const [dx, dy] of [[-3.4, -2.8], [3.2, -2.8], [0, -5]]) { ell(c, x + dx + 0.3, y + dy + 0.5, 3.6, 2.3, '#7f4a34'); ell(c, x + dx, y + dy, 3.3, 1.9, '#dc9a50'); ell(c, x + dx - 0.8, y + dy - 0.8, 1.6, 0.7, '#ffe0a0'); } },
    toy(c, x, y, t) { c.save(); c.translate(x, y); c.rotate(0.5 + Math.sin(t * 5) * 0.45); line(c, 0, 1, 0, -13, WOOD.dp, 3); line(c, -0.5, 0, -0.5, -13, WOOD.hi, 1.4); line(c, -3, -2.6, 3, -2.6, WOOD.dk, 2); c.restore(); },
    map(c, x, y) { poly(c, [x - 7, y - 8, x - 2.4, y - 9.4, x + 2.4, y - 8, x + 7.4, y - 9.4, x + 7, y + 2.4, x + 2.4, y + 3.8, x - 2.4, y + 2.4, x - 6.8, y + 3.8], '#fbf1d4'); poly(c, [x - 2.4, y - 9.4, x + 2.4, y - 8, x + 2.4, y + 3.8, x - 2.4, y + 2.4], '#dac49a'); curve(c, x - 5.4, y - 3, x, y - 8, x + 5.6, y - 4, '#4a8fb8', 1.2); c.setLineDash([1.2, 1.2]); curve(c, x - 5, y + 1, x - 1, y - 1, x + 3, y - 1, '#8a5a3a', 0.9); c.setLineDash([]); for (const s of [-1, 1]) line(c, x + 3.2, y - 1 - s * 1.3, x + 5.8, y - 1 + s * 1.3, '#e8503a', 1.1); poly(c, [x - 5.6, y - 5, x - 4, y - 7.6, x - 2.8, y - 5.2], '#7fae62'); },
    mallet(c, x, y) { line(c, x, y + 5, x, y - 9, WOOD.dp, 2.8); line(c, x - 0.5, y + 5, x - 0.5, y - 9, WOOD.lt, 1); solid(c, (q) => q.roundRect(x - 5.6, y - 14.6, 11.2, 7, 1.2), WOOD, x - 5.6, x + 5.6); for (const d of [-4, 2.6]) { c.fillStyle = IRON.dk; c.fillRect(x + d, y - 14.6, 1.6, 7); } },
    spyglass(c, x, y) { c.save(); c.translate(x, y); c.rotate(-0.6); for (const [a, w, h, K] of [[-2, 6, 3.6, ramp('#8a4b38')], [3.6, 7, 5, ramp('#d9a03a')]]) { c.fillStyle = grad(c, 0, -h / 2, 0, h / 2, [[0, K.hi], [0.45, K.md], [1, K.dp]]); c.fillRect(a, -h / 2, w, h); } ell(c, 10.6, 0, 1, 2.4, '#8fdcf0'); c.restore(); },
    crook(c, x, y) { for (const [col, w, d] of [['#6b5160', 3, 0], ['#e8cfa8', 1.2, -0.6]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + d, y + 13); c.lineTo(x + d, y - 20); c.arc(x + 4.2 + d, y - 20, 4.2, Math.PI, Math.PI * 2.4); c.stroke(); } line(c, x + 4.2, y - 23, x + 4.2, y - 18, '#ffd76a', 0.7); circ(c, x + 4.2, y - 16.4, 2, '#5fa8d8'); circ(c, x + 3.6, y - 17, 0.9, '#eafaff'); },
    hammer(c, x, y, t) { c.save(); c.translate(x, y); c.rotate(0.25 - Math.max(0, Math.sin(t * 2.2)) * 0.55); line(c, 0, 5, 0, -9, WOOD.dp, 3.2); line(c, -0.6, 5, -0.6, -9, WOOD.lt, 1.1); poly(c, [-6.4, -15, 6.4, -15, 5.6, -8.4, -5.6, -8.4], IRON.dp); poly(c, [-6.4, -15, 1.4, -15, 1.2, -8.4, -5.6, -8.4], IRON.md); poly(c, [-6.4, -15, 6.4, -15, 5.8, -13, -6, -13], IRON.hi); c.restore(); },
  };
  const LEFTY = { marl: 1, v1: 1, tamsin: 1, wren: 1 }; // tools they carry on the left, as they always have
  const face = (c, x, y, look, f, bl, brow) => { // eyes, brows, nose and mouth, turned toward `look`
    const lx = x + look * 2.2;
    for (const s of [-1, 1]) { const ex = lx + s * 2.6; if (bl) curve(c, ex - 1.3, y + 0.3, ex, y + 1, ex + 1.3, y + 0.3, '#5a3040', 0.9); else { ell(c, ex, y, 1.35, 1.75, '#fff8ec'); ell(c, ex + look * 0.35, y + 0.1, 1.05, 1.6, '#2b1f3c'); circ(c, ex - 0.3 + look * 0.3, y - 0.6, 0.45, '#fff'); line(c, ex - 1.4, y - 1.5, ex + 1.4, y - 1.5, 'rgba(70,30,50,.75)', 0.7); } line(c, ex - s * 1.5, y - 2.8 + f.brow * 0.8, ex + s * 1.6, y - 3 - f.brow * 0.5, brow, 1.05); }
    ell(c, lx + 0.5, y + 2.3, 1.15, 0.95, 'rgba(120,50,60,.5)'); ell(c, lx + 0.1, y + 2, 0.95, 0.8, ramp(SKIN[f.s]).lt);
    if (f.mouth === 'grin') { c.fillStyle = '#7a2c3a'; c.beginPath(); c.arc(lx, y + 4, 1.9, 0, Math.PI); c.fill(); c.fillStyle = '#fff'; c.fillRect(lx - 1.4, y + 4, 2.8, 0.7); }
    else if (f.mouth) { const m = f.mouth === 'flat' ? 0.1 : f.mouth === 'smirk' ? 0.8 : 1.3; curve(c, lx - 1.7, y + 4.3 + (f.mouth === 'smirk' ? 0.5 : 0), lx, y + 4.3 + m, lx + 1.7, y + 4.1, '#8f3a44', 1); }
  };
  const legs = (c, x, y, gap, top, wk, look, trousers, boot, w, skin) => { for (const s of [-1, 1]) { const lift = Math.max(0, wk * s) * 2.4, bx = x + s * gap + wk * s * 1.8 * look, T1 = ramp(trousers), hi = s < 0; line(c, bx, y + top, bx, y - 4 - lift, hi ? T1.dk : T1.dp, w); line(c, bx - 0.6, y + top, bx - 0.6, y - 4 - lift, hi ? T1.lt : T1.md, w * 0.5); const Bt = boot ? ramp(boot) : skin; if (boot) { line(c, bx, y - 5.6 - lift, bx, y - 3 - lift, hi ? Bt.md : Bt.dk, w + 0.6); line(c, bx - w * 0.5, y - 6.2 - lift, bx + w * 0.5, y - 6.2 - lift, Bt.lt, 1.2); } ell(c, bx + 0.4 + look * 0.8, y - 0.9 - lift, w * 0.86, 1.9, Bt.dp); ell(c, bx + look * 0.8, y - 1.5 - lift, w * 0.8, 1.6, hi ? Bt.md : Bt.dk); ell(c, bx - 0.8 + look * 0.8, y - 2 - lift, w * 0.36, 0.6, Bt.hi); } };
  const drawFolk = (c, p) => {
    const who = p.who, f = FOLK[who], x = p.x, y = p.y, t = Game.time, sd = (p.x * 0.37 + p.y * 0.11) % 50, near = nearPx(p, 74);
    const wk = p.moving ? Math.sin(t * 8 + (p.hx || 0)) : 0, bob = p.moving ? Math.abs(wk) * -1.6 : Math.sin(t * 2 + sd) * 0.45, look = p.moving ? p.face || 0 : clamp((P.x - x) / 40, -1, 1), hop = f.kid && !p.moving && near ? Math.abs(Math.sin(t * 5)) * 2.4 : 0;
    const yy = y - hop, B1 = yy + bob, ys = 13.6 - f.H, K = ramp(SKIN[f.s]), Sl = ramp(f.top), side = LEFTY[who] ? -1 : 1, w = f.aw || 4.2;
    line(c, x + 3, y + 1.6, x + 6 + f.H * 0.42, y + 9.4, 'rgba(' + INK + ',.27)', f.he * 0.95); contact(c, x + 1.2, y + 0.4, f.he + 2, 3, 0.4);
    if (BEHIND[who]) put(c, spr('back' + who, 56, 62, 26, 56, (q) => BEHIND[who](q, f)), x, B1);
    if (f.long) legs(c, x, yy, f.he * 0.4, -5, wk * 0.7, look, f.leg, f.boot, 3.6, K); else legs(c, x, yy, f.wa * 0.46, f.hem - 1, wk, look, f.leg, f.boot, f.kid ? 3.4 : who === 'garrick' ? 5.4 : 4.4, K);
    const ay = B1 + ys + 2.8, ax = f.sh - 0.8, sw = p.moving ? wk * 2.6 : Math.sin(t * 1.3 + sd) * 0.5, wave = !p.moving && f.hand !== 'map' && f.hand !== 'loaf' && near && (t + sd) % 6 < 1.7;
    const L = f.kid ? 0.72 : 1, hx1 = x + side * (ax + 4.4 * L), hy1 = ay + 9.4 * L + sw * 0.4, both = f.hand === 'map' || f.hand === 'loaf';
    const free = () => { const s = -side; if (wave) { const q = Math.sin(t * 12) * 1.6; limb(c, x + s * ax, ay, x + s * (ax + 5 * L), ay + 0.6, x + s * (ax + 5.6 * L) + q, ay - 8 * L, Sl, K, w, f.bare); } else limb(c, x + s * ax, ay, x + s * (ax + 2.4 * L), ay + 5.4 * L, x + s * (ax + 1.4 * L) + sw * 0.5, ay + 10.6 * L - Math.abs(sw) * 0.3, Sl, K, w, f.bare); };
    if (!both && side > 0) free();
    put(c, spr('body' + who, 48, 52, 24, 46, bodyArt(who)), x, B1);
    if (!both && side < 0) free();
    if (both) { const my = ay + 9 + Math.sin(t * 1.1 + sd) * 0.4; TOOL[f.hand](c, x, my, t); for (const s of [-1, 1]) limb(c, x + s * ax, ay, x + s * (ax + 2.6), ay + 5.4, x + s * 6.4, my + 0.4, Sl, K, w, f.bare); }
    else { TOOL[f.hand](c, hx1, hy1, t + sd); limb(c, x + side * ax, ay, x + side * (ax + 3.4 * L), ay + 5 * L, hx1, hy1, Sl, K, w, f.bare); }
    const hx = x + look * 0.9 + (f.hunch || 0) * (look < 0 ? -0.6 : 0.6), hy = B1 - f.H + 7.4 + (f.hunch || 0); put(c, spr('head' + who, 44, 46, 22, 27, headArt(who)), hx, hy);
    face(c, hx, hy + 0.2, look, f, (t * 0.9 + sd) % 4 < 0.13, f.beard ? ramp(f.hair).lt : ramp(f.hair).dp);
    if (who === 'bram') { for (const s of [-1, 1]) { c.strokeStyle = '#d9a94a'; c.lineWidth = 0.8; c.beginPath(); c.arc(hx + look * 2.2 + s * 2.7, hy + 0.4, 2.3, 0, TAU); c.stroke(); } }
  };
  const dn = drawNPC; drawNPC = function (c, p) { if (!FOLK[p.who]) return dn(c, p); drawFolk(c, p); };

  // ---------- The explorer ----------
  const hatArt = (helm) => (c) => {
    const K = ramp('#f0d894'), KD = ramp('#b98f58'); solid(c, (q) => { q.moveTo(-13, 0.4); q.quadraticCurveTo(0, 10, 13.4, 1); q.quadraticCurveTo(0, 6, -13, 0.4); }, KD, -13, 13); solid(c, (q) => q.ellipse(0, 0, 13, 4.9, 0, 0, TAU), K, -13, 13, 0.74);
    for (let k = 0; k < 28; k++) { const a = k * TAU / 28; line(c, Math.cos(a) * 8, Math.sin(a) * 3, Math.cos(a) * 12.4, Math.sin(a) * 4.6, 'rgba(150,100,56,.34)', 0.5); } for (const q of [0.78, 0.96]) { c.strokeStyle = 'rgba(150,100,56,.45)'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0, 0, 13 * q, 4.8 * q, 0, 0, TAU); c.stroke(); }
    ell(c, 3.4, -0.4, 7.6, 2.6, 'rgba(70,36,90,.34)'); ell(c, -7, -1.6, 4, 1.3, '#fffbe2');
    hatCrown(c, -1.4, '#f0d894', helm ? '#a9b4c2' : '#34506e'); for (const q of [-4.6, -2.8]) curve(c, q, -9, q - 0.8, -6, q - 0.6, -3.4, 'rgba(255,255,240,.7)', 0.8);
    if (helm) { const I = ramp('#97a3b8'); solid(c, (q) => { q.moveTo(-6.7, -4.8); q.quadraticCurveTo(-6.4, -11, 0, -11.2); q.quadraticCurveTo(6.4, -11, 6.7, -4.8); q.quadraticCurveTo(0, -2.8, -6.7, -4.8); }, I, -6.7, 6.7, 0.56); line(c, 0, -11, 0, -3.8, I.dp, 0.9); for (const q of [-4.6, 0, 4.6]) circ(c, q, -4.6 + (q ? 0 : 0.8), 0.8, '#ffe08a'); }
    else { c.fillStyle = '#9c2c30'; c.beginPath(); c.moveTo(4.6, -2.6); c.quadraticCurveTo(5.4, -9, 11, -13); c.quadraticCurveTo(12, -7, 5.4, -2.4); c.fill(); c.fillStyle = '#f0634a'; c.beginPath(); c.moveTo(4.6, -2.8); c.quadraticCurveTo(5.2, -9, 11, -13); c.quadraticCurveTo(8, -8, 5, -2.8); c.fill(); curve(c, 4.8, -2.6, 6.8, -8, 11, -13, '#ffd0a0', 0.5); }
  };
  const RED = ramp('#e44a36'), REDS = ramp('#c23a36'), PSKIN = ramp('#f2c49a'), GOLD = ramp('#ffb938'), LEATH = ramp('#9a6442');
  const tunicArt = (back, coat) => (c) => { // drawn standing at the feet, y 0
    const f = { H: 37.4, sh: 8, wa: 6.8, he: 9, hem: -7 };
    solid(c, torso(f), RED, -9, 9); for (const [a, b] of [[-4, -6], [0.4, 0.8], [4, 6]]) fold(c, a, -11, a * 1.2, -9, b, -6.4, RED); trimHem(c, f, '#ffc653', 0.8, 1.4);
    if (coat) { solid(c, (q) => { q.moveTo(-5, -24.4); q.quadraticCurveTo(-9, -24, -8.6, -19); q.lineTo(-7, -12.4); q.quadraticCurveTo(0, -10.4, 7, -12.4); q.lineTo(8.6, -19); q.quadraticCurveTo(9, -24, 5, -24.4); }, ramp('#8f9cb4'), -8.6, 8.6); line(c, 0, -23, 0, -11.8, IRON.dp, 0.9); line(c, -0.9, -22, -0.9, -12, IRON.hi, 0.7); curve(c, -7.4, -16, 0, -13.6, 7.4, -16, IRON.dp, 0.8); ell(c, -4.4, -19.4, 1.4, 2.8, '#fff', 0.3); for (const q of [-6, 6]) circ(c, q, -14.2, 0.9, '#ffe08a'); }
    belt(c, f, '#7a4632', !back, -11.4);
    if (back) { solid(c, (q) => q.roundRect(-6.6, -22.6, 13.4, 13, 3), LEATH, -6.6, 6.8); solid(c, (q) => q.roundRect(-6.9, -22.8, 14, 6.4, 2.8), ramp('#b87c50'), -7, 7); for (const q of [-3.4, 3]) { line(c, q, -21, q, -13.4, '#53303a', 1.4); rrect(c, q - 1, -16.4, 2.2, 2, 0.4, '#ffd76a'); } rrect(c, -3, -13.6, 6, 3.2, 0.8, LEATH.dk); roll(c, 0, -24.8, 17, 5.4, '#4a86b0'); line(c, -4.6, -27, -4.6, -22.6, '#53303a', 1); line(c, 4.6, -27, 4.6, -22.6, '#53303a', 1); }
    else { if (!coat) { line(c, -6.6, -23, 6.4, -11.6, '#53303a', 2.4); line(c, -6.9, -23.4, 6, -12.2, LEATH.lt, 1); } for (const s of [-1, 1]) line(c, s * 5.6, -24, s * 6.4, -16, s < 0 ? LEATH.lt : LEATH.dp, 1.6); }
  };
  drawPlayer = function (c) {
    const t = Game.time, cine = Game.cine && Game.cine.icon ? Game.cine : null, x = P.x, y = P.y, fx = P.fx, fy = P.fy, back = fy < -0.45, side = Math.abs(fx) > 0.5;
    const wk = P.moving ? Math.sin(P.walk) : 0, bob = P.moving ? Math.abs(wk) * -2 : Math.sin(t * 2.5) * 0.6, A = (S && S.armor) || {}, atk = P.state === 'attack', B1 = y + bob;
    if (P.power > 0) { circ(c, x, y - 14, 22 + Math.sin(t * 12) * 2, 'rgba(255,226,122,.22)'); circ(c, x, y - 14, 16 + Math.sin(t * 12) * 2, 'rgba(255,240,170,.22)'); }
    if (P.inv > 0 && Math.floor(t * 18) % 2) c.globalAlpha = 0.45;
    line(c, x + 3, y + 2, x + 25, y + 10.4, 'rgba(' + INK + ',.27)', 9); contact(c, x + 1, y + 0.6, 10.4, 3.4, 0.42);
    c.save();
    if (P.state === 'dodge') { c.translate(x, y - 10); c.rotate((P.dvx > 0 ? 1 : -1) * (1 - P.t / 0.24) * TAU); c.scale(0.82, 0.82); c.translate(-x, -(y - 10)); }
    legs(c, x, y, 3.6, -9, wk, fx, '#5d4c6c', A.boots ? '#8f9cb4' : '#8a5034', 4.6, PSKIN);
    // scarf tails trail behind the facing direction
    const tail = (off, len, Kt) => { const sx = x - fx * 5, sy = B1 - 21.6, w1 = Math.sin(t * 7 + P.walk + off) * 2.4, w2 = Math.sin(t * 7 + P.walk + off - 1.2) * 3, hz = Math.abs(fx), ex = sx - fx * len - fy * w2 * 0.8 + (hz < 0.3 ? 5 : 0), ey = sy + len * (0.24 + (1 - hz) * 0.5) + hz * w2 * 0.7, mx = (sx + ex) / 2 - fy * w1 * 0.6, my = (sy + ey) / 2 + hz * w1 - 1; for (const [col, d, h] of [[Kt.dp, 0.8, 4.6], [Kt.md, 0, 4], [Kt.hi, -0.4, 1.4]]) { c.fillStyle = col; c.beginPath(); c.moveTo(sx, sy - 1.4 + d); c.quadraticCurveTo(mx, my - 1.6 + d, ex, ey + d); c.lineTo((ex + mx) / 2 * 0.3 + ex * 0.7 + (1 - hz) * h * 0.4, (ey + my) / 2 * 0.3 + ey * 0.7 + d + hz * h * 0.5 + 0.6); c.lineTo(ex + fx * 0.4 + (1 - hz) * h * 0.8, ey + d + hz * h * 0.9); c.quadraticCurveTo(mx + (1 - hz) * h, my + h * 0.8 + d, sx + (1 - hz) * h, sy + h * 0.7 + d); c.fill(); } };
    if (!back) { tail(1.6, 12, ramp('#e08a28')); tail(0, 16, GOLD); }
    const ay = B1 - 21, sw = wk * 3.4, HANDS = A.gloves ? ramp('#8f9cb4') : PSKIN; // the Captain's Gauntlets show as steel hands
    { const o = atk && fx >= 0 ? -1 : 1; if (!cine) limb(c, x + 7 * o, ay, x + 9.6 * o, ay + 5, x + 9 * o + (side ? fx : 0), ay + 10 - sw * 0.6, o < 0 ? RED : REDS, HANDS, 4.6); } // the free arm hangs on the side away from the sword arm
    put(c, spr('tunic' + back + !!A.coat, 36, 38, 18, 32, tunicArt(back, !!A.coat)), x, B1);
    if (!back) { const px = x + (fx >= 0 ? -7.4 : 7.4); solid(c, (q) => q.roundRect(px - 3.6, B1 - 14, 7.4, 8, 1.8), LEATH, px - 3.6, px + 3.8); solid(c, (q) => q.roundRect(px - 3.8, B1 - 14.4, 7.8, 4.4, 1.8), ramp('#b87c50'), px - 3.8, px + 4); circ(c, px, B1 - 10, 1, '#ffe08a'); }
    if (cine) for (const s of [-1, 1]) limb(c, x + s * 6.6, ay, x + s * 9.6, B1 - 25, x + s * 9, B1 - 35, s < 0 ? RED : REDS, HANDS, 4.8);
    else if (atk) { const a = Math.atan2(fy, fx) + ((1 - P.t / 0.26) * 2 - 1) * 1.35 * P.swingDir, q = fx >= 0 ? 1 : -1; limb(c, x + q * 5, ay, x + q * 6 + Math.cos(a) * 3, ay + 4 + Math.sin(a) * 2, x + Math.cos(a) * 9.4, y - 12 + Math.sin(a) * 9.4, RED, HANDS, 4.8); }
    else limb(c, x - 7, ay, x - 9.6, ay + 5, x - 9 + (side ? fx : 0), ay + 10 + sw * 0.6, RED, HANDS, 4.6);
    solid(c, (q) => q.ellipse(x, B1 - 22.4, 7.4, 3.1, 0, 0, TAU), GOLD, x - 7.4, x + 7.4); curve(c, x - 5, B1 - 22.6, x, B1 - 20.6, x + 5, B1 - 22.6, GOLD.dk, 0.8); // scarf
    const hx = x + fx * 1.5, hy = B1 - 28;
    if (!back) {
      const Hr = ramp('#8f4e32'); solid(c, (q) => q.ellipse(hx - fx * 1.2, hy - 0.6, 7.4, 7, 0, 0, TAU), Hr, hx - 7.4, hx + 7.4);
      if (!side) for (const s of [-1, 1]) circ(c, hx + s * 6.8, hy + 1, 1.8, s < 0 ? PSKIN.md : PSKIN.dk); else circ(c, hx - Math.sign(fx) * 4.6, hy + 1, 1.8, PSKIN.dk);
      solid(c, (q) => { const m = hx + fx * 0.9; q.moveTo(m - 6.4, hy - 3); q.quadraticCurveTo(m - 6.6, hy + 4.6, m - 2.2, hy + 6.4); q.quadraticCurveTo(m, hy + 7.4, m + 2.2, hy + 6.4); q.quadraticCurveTo(m + 6.6, hy + 4.6, m + 6.4, hy - 3); }, PSKIN, hx - 6.4 + fx, hx + 6.6 + fx, 0.74);
      ell(c, hx - 3.6 + fx * 2, hy + 3, 1.7, 1.1, 'rgba(240,100,84,.42)'); ell(c, hx + 4 + fx * 1.4, hy + 3, 1.4, 1, 'rgba(214,80,96,.36)'); ell(c, hx + fx * 0.6, hy - 2.6, 6.4, 1.9, 'rgba(76,34,84,.4)'); // the brim's shade across the brow
      face(c, x + fx * 3 - fx * 2.2, hy + 1.1 + Math.max(0, fy) * 0.8, fx, { s: 'fair', brow: 0.1, mouth: 0 }, !P.moving && (t * 0.8) % 4 < 0.12, '#6a3626');
      { // a face gaiter pulled up over the nose: the explorer's eyes show, the rest stays covered against dust and cold
        const m = hx + fx * 0.9, gy = hy + 3 + Math.max(0, fy) * 0.5;
        solid(c, (q) => { q.moveTo(m - 6.5, gy - 0.4); q.quadraticCurveTo(m, gy - 1.5, m + 6.5, gy - 0.4); q.quadraticCurveTo(m + 6.6, hy + 4.9, m + 2.2, hy + 6.7); q.quadraticCurveTo(m, hy + 7.7, m - 2.2, hy + 6.7); q.quadraticCurveTo(m - 6.6, hy + 4.9, m - 6.5, gy - 0.4); }, GOLD, hx - 6.6 + fx, hx + 6.8 + fx);
        curve(c, m - 6, gy, m, gy - 1.1, m + 6, gy, 'rgba(255,240,200,.55)', 0.8); curve(c, m - 4.6, gy + 2, m + fx, gy + 2.9, m + 4.8, gy + 1.8, GOLD.dk, 0.7); curve(c, m - 3, gy + 3.6, m, gy + 4.2, m + 3.2, gy + 3.5, GOLD.dk, 0.6);
      }
    } else { solid(c, (q) => q.ellipse(hx, hy + 0.4, 7, 6.8, 0, 0, TAU), ramp('#8f4e32'), hx - 7, hx + 7); for (const q of [-4, -1.4, 1.4, 4]) line(c, hx + q, hy, hx + q * 0.86, hy + 5.4, 'rgba(50,20,50,.42)', 0.9); }
    put(c, spr('hat' + !!A.helm, 34, 26, 17, 16, hatArt(!!A.helm)), x + fx, B1 - 33.4);
    if (back) { tail(1.6, 9, ramp('#e08a28')); tail(0, 12, GOLD); }
    if (P.lantern && !cine) { const lx = x + (fx >= 0 ? 11 : -11), ly = B1 - 9; circ(c, lx, ly, 8 + Math.sin(t * 8) * 0.5, 'rgba(255,226,122,.3)'); lamp(c, lx, ly + 0.6, 1.35); }
    c.restore();
    if (atk) { // same reach and timing as before, a finer blade
      const p = 1 - P.t / 0.26, a0 = Math.atan2(fy, fx), dir = P.swingDir, a = a0 + (p * 2 - 1) * 1.35 * dir, ox = x, oy = y - 12, st = a0 - 1.35 * dir;
      const gg = groundAtPx(P.x, P.y), pale = gg === G.SNOW || gg === G.SAND || gg === G.ICE || gg === G.GLASS || gg === G.CLOUD || gg === G.TIDE || gg === G.CAMP, rgb = pale ? '70,110,160,' : '255,246,201,', k = (pale ? 0.5 : 0.75) * (1 - p);
      const arc = (r0, r1, from, al) => { c.fillStyle = 'rgba(' + rgb + al + ')'; c.beginPath(); c.arc(ox, oy, r1, from, a, dir < 0); c.arc(ox, oy, r0, a, from, dir > 0); c.closePath(); c.fill(); };
      arc(20, 40, st, k * 0.62); arc(28, 40, lerp(st, a, 0.35), k * 0.5); arc(35, 40, lerp(st, a, 0.55), k * 0.7);
      c.strokeStyle = 'rgba(15,31,41,' + (0.55 * (1 - p)) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(ox, oy, 40, st, a, dir < 0); c.stroke();
      const bl = S && S.tools.dawn ? ['#ffcf8a', '#fff1d0', '#d98f4a'] : S && S.up.bog ? ['#bfe3d0', '#f0fff6', '#6fa892'] : ['#dbe6f2', '#ffffff', '#8fa3c0'];
      c.save(); c.translate(ox, oy); c.rotate(a); poly(c, [9, -3.8, 33, -3.6, 40, 0, 33, 3.6, 9, 3.8], '#0f1f29'); poly(c, [10, -2.4, 32.4, -2.2, 37.6, 0, 10, 0], bl[1]); poly(c, [10, 0, 37.6, 0, 32.4, 2.2, 10, 2.4], bl[2]); poly(c, [11, -0.9, 31, -0.7, 31, 0.7, 11, 0.9], bl[0]);
      rrect(c, 7.4, -6, 3.6, 12, 1.4, '#7a4f30'); rrect(c, 7.4, -6, 2.4, 11, 1.2, '#ffd76a'); line(c, 1.6, 0, 7.4, 0, '#5b3430', 4); line(c, 2, -0.8, 7.4, -0.8, '#a9714a', 1.4); circ(c, 1, 0, 2.1, '#d29f3c'); c.restore();
    }
    c.globalAlpha = 1;
    if (cine) {
      const iy = y - 54 + Math.sin(t * 4) * 1.5; c.save(); c.translate(x, iy); c.rotate(t);
      for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); poly(c, [-3, -14, 3, -14, 0, -26], 'rgba(255,226,122,.55)'); poly(c, [-1.4, -14, 1.4, -14, 0, -21], 'rgba(255,250,214,.7)'); }
      c.restore(); circ(c, x, iy, 14.5, 'rgba(255,226,122,.35)'); circ(c, x, iy, 13, 'rgba(255,246,201,.92)'); drawIcon(c, cine.icon, x, iy, 1.1);
    }
  };

  // ---------- Hooks ----------
  const dp = drawProp; drawProp = function (c, p) { const f = ART_PROPS[p.kind]; if (f && f(c, p) !== false) return; dp(c, p); };
  let amber = null; const dl = drawLight; drawLight = function (x0, y0, s) { // lit windows, lanterns and fires glow through the dark
    dl(x0, y0, s); const n = nightAmount(); if (n < 0.02 || Game.mode !== 'play' || P.y > OVER_H * TILE) return;
    const x1 = x0 + Game.vw / Game.cam.scale, y1 = y0 + Game.vh / Game.cam.scale; amber = amber || glowSprite(96, 0.02, '255,158,70'); ctx.globalCompositeOperation = 'lighter';
    for (const p of W.props) { const g = ART_GLOW[p.kind]; if (!g || p.x < x0 - 90 || p.x > x1 + 90 || p.y < y0 - 90 || p.y > y1 + 150 || veiled(p.x, p.y)) continue; for (const [dx, dy, r, a] of g(p)) { ctx.globalAlpha = n * a * (0.94 + Math.sin(Game.time * 6 + dx + p.x) * 0.06); ctx.drawImage(amber, p.x + dx - r, p.y + dy - r, r * 2, r * 2); } }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };
}
