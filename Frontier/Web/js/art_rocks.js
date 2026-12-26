'use strict';
/* art_rocks.js: rock and stone in every land.
   Loose stone and stone props are solid bodies (cut from flat planes) that are lit once, from the upper left, and baked into
   sprites: every facet gets its true light, edges are chipped, tops carry moss, sand or snow, and the cast shadow is the real one.
   Cliff faces, mesas and mountain tops are painted into the ground chunks from one continuous pattern of facets that runs on
   from tile to tile, so a long cliff never repeats. Nothing here is computed per frame. */

const RockArt = { on: { rocks: 1, props: 1, cave: 1, well: 0, cliffs: 1, stairs: 1 }, spr: {}, cache: new Map() }; // switch a part off here if another file draws it

{
  const RA = RockArt;
  // ---------- Colour ----------
  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rampOf = (cols, at) => { // 128 steps from the deepest shade to the brightest light
    const q = cols.map(rgb), L = new Uint8Array(128 * 3);
    for (let i = 0; i < 128; i++) { const s = i / 127; let k = 0; while (k < at.length - 2 && s > at[k + 1]) k++; const f = clamp((s - at[k]) / (at[k + 1] - at[k]), 0, 1); for (let j = 0; j < 3; j++) L[i * 3 + j] = Math.round(lerp(q[k][j], q[k + 1][j], f)); }
    return L;
  };
  const AT = [0, 0.26, 0.48, 0.76, 1], R5 = (...c) => rampOf(c, AT);
  const MOSS = R5('#1d4a35', '#2f6e36', '#46933a', '#6fba42', '#b0e060'), BOGMOSS = R5('#1c3d30', '#33593a', '#4f7c42', '#7ba552', '#bcd478');
  const SNOWR = R5('#8398c6', '#a9bde0', '#cfdff2', '#f1f7fd', '#ffffff'), SANDR = R5('#a9743c', '#c4934f', '#dcb365', '#efcf85', '#fbe7b0');
  const WEED = R5('#2c3d2c', '#44573a', '#5f7446', '#84975a', '#aebc7c');
  // Each land's stone. strata: layered bands; cover: what gathers on top; thr: how readily it gathers.
  const LAND = {
    stone: { r: R5('#38335f', '#5c5783', '#8882a8', '#c8c2d6', '#fbf4e8'), alt: R5('#3e3759', '#695f80', '#978ba3', '#d3c7d0', '#fff6e6'), cover: MOSS, thr: 1.1, cn: 0.7, drip: [0.4, 2.6], lich: ['#b9cf74', '#e2dfae', '#86a872'], tuft: ['#246b33', '#4fa23a', '#b2e35c'], sh: '24,26,78' },
    sand: { r: R5('#74382b', '#a85f3f', '#cd8a5b', '#edbd86', '#fde6bb'), alt: R5('#8a4030', '#bd6b43', '#dd9b62', '#f5cc92', '#fff0cc'), strata: 5.4, cover: SANDR, thr: 0.97, cn: 0.42, drip: [0, 1.2], tuft: ['#8f7a3a', '#b9a04c', '#e0cb7c'], bank: SANDR, sh: '92,48,62' },
    wet: { r: R5('#2f3d3a', '#546556', '#788a70', '#a4b294', '#d2dcc0'), alt: R5('#33423a', '#5d6a50', '#878f69', '#b0b88c', '#dce2ba'), cover: BOGMOSS, thr: 0.9, cn: 0.75, drip: [1.5, 7], lich: ['#c4d08a', '#8fb58a'], tuft: ['#2f5a3a', '#4f7c42', '#8fb060'], damp: 6, sh: '18,34,52' },
    deep: { r: R5('#22302f', '#40524a', '#627565', '#8c9d85', '#bccaae'), alt: R5('#26342e', '#4a5842', '#707b58', '#99a37a', '#c8d0a4'), cover: BOGMOSS, thr: 0.85, cn: 0.8, drip: [2, 8], lich: ['#a9bd72', '#79a58a'], tuft: ['#274a36', '#42693c', '#789a56'], damp: 7, sh: '14,24,44' },
    snow: { r: R5('#3a4874', '#5f739e', '#879dc0', '#bccde2', '#f3f8fd'), alt: R5('#4c5486', '#7a86b2', '#a8b4d4', '#d8e0f0', '#ffffff'), cover: SNOWR, thr: 0.68, cn: 0.6, drip: [1.4, 3.6], tuft: null, bank: SNOWR, sh: '58,78,140' },
    coast: { r: R5('#5a5044', '#877a67', '#ada18a', '#d6ccb4', '#f8f2e2'), alt: R5('#5f4f44', '#917c66', '#bba68a', '#e2d2b4', '#fdf5e0'), strata: 7.5, pits: 1, cover: WEED, thr: 0.99, cn: 0.5, drip: [0, 1.5], tuft: null, bank: SANDR, damp: 5, barn: 1, sh: '74,56,84' },
    pass: { r: R5('#483a30', '#786553', '#9f8970', '#cbb596', '#efdfc4'), alt: R5('#503e30', '#86694e', '#b0906c', '#d8bd96', '#f8e6c8'), strata: 8, cover: MOSS, thr: 1.0, cn: 0.5, drip: [0, 1.6], tuft: ['#5a6a38', '#86944e', '#b8c078'], sh: '44,34,64' },
    ash: { r: R5('#1e1a2e', '#38324c', '#575070', '#827b9c', '#b8b2cc'), alt: R5('#221c34', '#403654', '#62567a', '#9084a6', '#c4bad4'), cover: R5('#241a38', '#3a2552', '#573a78', '#7d56a4', '#b48cd8'), thr: 1.02, cn: 0.5, drip: [0, 2], tuft: null, sh: '10,8,30' },
  };
  LAND.vault = Object.assign({}, LAND.stone, { r: R5('#2c3352', '#4c5878', '#75839f', '#a9b6cc', '#e2eaf4'), alt: R5('#30365a', '#545c80', '#8088a8', '#b2b8d0', '#e8ecf6'), cover: null, lich: null, tuft: null }); // cut stone kept indoors: nothing grows on it
  RA.LAND = LAND;
  const landOf = (b) => (b === B.SAND ? 'sand' : b === B.WET ? 'wet' : b === B.DEEP ? 'deep' : b === B.SNOW ? 'snow' : b === B.COAST ? 'coast' : b === B.PASS ? 'pass' : b === B.HOLLOW ? 'ash' : b === B.VAULT || b >= B.L0 ? 'vault' : 'stone');

  // ---------- Solid bodies, each the space inside a set of planes [nx, ny, nz, d]; y is up, z comes toward the viewer ----------
  const nrm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const boulder = (seed, cx, cz, a, h, b, o = {}) => { // a rock worn from an ellipsoid: a ring of steep faces, a ring of shoulders, a tilted top
    const R = mulberry(seed * 7919 + 13), pl = [], cy = h * 0.34, ry = h * 0.66, n1 = o.n || 7, n2 = o.n2 || 5;
    const add = (x, y, z, j) => { const n = nrm(x, y, z); pl.push([n[0], n[1], n[2], n[0] * cx + n[1] * cy + n[2] * cz + Math.hypot(a * n[0], ry * n[1], b * n[2]) * j]); };
    const a0 = R() * TAU;
    for (let i = 0; i < n1; i++) { const t = a0 + (i + (R() - 0.5) * 0.55) / n1 * TAU; add(Math.cos(t), 0.05 + R() * 0.32 + (o.steep ? -0.08 : 0), Math.sin(t), 0.86 + R() * 0.12); }
    for (let i = 0; i < n2; i++) { const t = a0 + 0.4 + (i + (R() - 0.5) * 0.6) / n2 * TAU; add(Math.cos(t), 0.95 + R() * 0.8, Math.sin(t), 0.82 + R() * 0.12); }
    add((R() - 0.7) * 0.42, 1, (R() - 0.2) * 0.42, o.flat || 0.8);
    return { pl, x0: cx - a - 1, x1: cx + a + 1, top: h, z0: cz - b, z1: cz + b, seed, mat: o.mat, sx: o.sx };
  };
  const slab = (cx, cz, w, d, y0, y1, o = {}) => { // a dressed block: w wide, d deep, edges bevelled, sides leaning in by taper, turned by rot
    const pl = [], bv = o.bv === undefined ? 1.2 : o.bv, tp = o.taper || 0, cs = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), hw = w / 2, hd = d / 2;
    const add = (x, y, z, D) => { const n = nrm(x, y, z), k = Math.hypot(x, y, z), rx = n[0] * cs - n[2] * sn, rz = n[0] * sn + n[2] * cs; pl.push([rx, n[1], rz, D / k + rx * cx + rz * cz]); };
    for (const s of [-1, 1]) { add(s, tp, 0, hw + tp * y0); add(0, tp, s, hd + tp * y0); add(s, 1, 0, hw + y1 - bv - tp * (y1 - y0)); add(0, 1, s, hd + y1 - bv - tp * (y1 - y0)); for (const q of [-1, 1]) add(s, 0, q, hw + hd - bv); }
    add(0, 1, 0, y1); if (y0 > 0) { add(0, -1, 0, -y0); if (bv) for (const s of [-1, 1]) add(s, -1, 0, hw - y0 - bv * 0.7); }
    const e = Math.hypot(hw, hd); return { pl, x0: cx - (o.rot ? e : hw) - 1, x1: cx + (o.rot ? e : hw) + 1, top: y1, z0: cz - (o.rot ? e : hd), z1: cz + (o.rot ? e : hd), seed: o.seed || 1, mat: o.mat, sx: 1 };
  };
  const drum = (cx, cz, r, y0, y1, o = {}) => { // a round column
    const n = o.n || 22, pl = [], tp = o.taper || 0, bv = o.bv || 0;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU, x = Math.cos(t), z = Math.sin(t), q = nrm(x, tp, z), k = Math.hypot(1, tp); pl.push([q[0], q[1], q[2], (r + tp * y0) / k + q[0] * cx + q[2] * cz]); if (bv) { const m = nrm(x, 1, z); pl.push([m[0], m[1], m[2], (r - tp * (y1 - y0) + y1 - bv) / Math.SQRT2 + m[0] * cx + m[2] * cz]); } }
    pl.push([0, 1, 0, y1]); if (y0 > 0) pl.push([0, -1, 0, -y0]);
    return { pl, x0: cx - r - 1, x1: cx + r + 1, top: y1, z0: cz - r, z1: cz + r, round: n > 12 ? [cx, cz, r] : null, seed: o.seed || 1, mat: o.mat, sx: 1 };
  };
  const dome = (cx, cy, cz, rx, ry, rz, o = {}) => ({ el: [cx, cy, cz, rx, ry, rz], x0: cx - rx, x1: cx + rx, top: cy + ry, z0: cz - rz, z1: cz + rz, seed: o.seed || 1, mat: o.mat, sx: 1 });

  // ---------- The light ----------
  const LX = -0.58, LY = 0.75, LZ = 0.32;
  /** Bake bodies to a sprite. o: { w, h, ax, ay, land, bodies, cy, cz (how steeply we look down), shadow, cover, after(c) } */
  const cast = (o) => {
    const R = SPR_RES, Wp = Math.round(o.w * R), Hp = Math.round(o.h * R), N = Wp * Hp, K = LAND[o.land], CYv = o.cy || 0.92, CZv = o.cz || 0.42;
    const id = new Int32Array(N).fill(-1), sh = new Float32Array(N), dep = new Float32Array(N).fill(1e9), up = new Float32Array(N), hy = new Float32Array(N), mat = new Uint8Array(N), hue = new Float32Array(N);
    const mats = [K.r, K.alt].concat(o.mats || []);
    o.bodies.forEach((b, bi) => {
      const bx0 = Math.max(0, Math.floor((b.x0 + o.ax) * R)), bx1 = Math.min(Wp - 1, Math.ceil((b.x1 + o.ax) * R)), by0 = Math.max(0, Math.floor((-b.top * CYv + b.z0 * CZv + o.ay - 1) * R)), by1 = Math.min(Hp - 1, Math.ceil((b.z1 * CZv + o.ay + 1) * R));
      const pl = b.pl, np = pl ? pl.length : 0, sd = b.seed * 13.7, nd = pl ? pl.map((q) => -q[1] * CZv - q[2] * CYv) : null;
      for (let py = by0; py <= by1; py++) for (let px = bx0; px <= bx1; px++) {
        const X = (px + 0.5) / R - o.ax, sy = (py + 0.5) / R - o.ay, Z0 = sy / CZv, i = py * Wp + px;
        let t0 = -1e9, t1 = 0, f = -1;
        if (pl) {
          let miss = false;
          for (let k = 0; k < np; k++) { const q = pl[k], no = q[0] * X + q[2] * Z0, v = nd[k]; if (v > -1e-6 && v < 1e-6) { if (no > q[3]) { miss = true; break; } continue; } const t = (q[3] - no) / v; if (v < 0) { if (t > t0) { t0 = t; f = k; } } else if (t < t1) t1 = t; if (t0 > t1) { miss = true; break; } }
          if (miss || f < 0) continue;
        } else { // ellipsoid
          const e = b.el, ox = (X - e[0]) / e[3], oy = -e[1] / e[4], oz = (Z0 - e[2]) / e[5], dy = -CZv / e[4], dz = -CYv / e[5], A = dy * dy + dz * dz, Bq = oy * dy + oz * dz, C = ox * ox + oy * oy + oz * oz - 1, D = Bq * Bq - A * C;
          if (D < 0) continue; t0 = (-Bq - Math.sqrt(D)) / A; if (t0 > 0) continue; f = 0;
        }
        if (t0 >= dep[i]) continue;
        const Y = -CZv * t0, Z = Z0 - CYv * t0; let nx, ny, nz;
        if (pl) { const q = pl[f]; nx = q[0]; ny = q[1]; nz = q[2]; if (b.round && ny < 0.5) { const a = Math.atan2(Z - b.round[1], X - b.round[0]); nx = Math.cos(a) * 0.99; nz = Math.sin(a) * 0.99; } } else { const e = b.el; [nx, ny, nz] = nrm((X - e[0]) / (e[3] * e[3]), (Y - e[1]) / (e[4] * e[4]), (Z - e[2]) / (e[5] * e[5])); }
        let s = 0.21 + 0.79 * Math.max(-0.2, nx * LX + ny * LY + nz * LZ);
        // grain: patches of tone, then the odd pit
        const u = X + Z * 0.8 + sd, v = Y * 1.1 - Z * 0.5 + sd * 0.7;
        s += (Math.round(vnoise(u * 0.21, v * 0.24, 5) * 4) / 4 - 0.5) * (b.soft ? 0.03 : 0.075);
        let hu = 0;
        if (!b.soft) {
          const g = hash2(px >> 1, py >> 1, 9 + b.seed); if (g < 0.016) s -= 0.09; else if (g > 0.988) s += 0.07;
          if (K.pits && vnoise(u * 0.55, v * 0.62, 21) < 0.2) s -= 0.17;
          if (K.strata && !b.sx && ny < 0.62) { const yy = (Y + X * 0.07 + (vnoise(X * 0.12 + sd, Z * 0.1, 8) - 0.5) * 3.2) / K.strata, k = Math.floor(yy), fr = yy - k; s += (hash2(k, b.seed & 3, 44) - 0.5) * 0.17; hu = hash2(k, 3, 45) > 0.55 ? 0.75 : 0; if (fr < 0.13) s -= 0.17; else if (fr > 0.84) s += 0.1; }
          const cp = b.sx ? 23 : 16, cw0 = u / cp + v * 0.016 + (vnoise(v * 0.2, sd, 31) - 0.5) * 0.5 + (vnoise(v * 0.75, sd, 32) - 0.5) * 0.14, ci = Math.floor(cw0), cq = (cw0 - ci - 0.5) * cp; // cracks wander down the stone: a dark hairline with a lit lip on its far side
          if (cq > -0.3 && cq < 0.95 && vnoise(v * 0.085, ci * 7.3 + sd, 33) > (b.sx ? 0.62 : 0.52)) s += cq < 0.32 ? -0.27 : 0.1;
          if (b.brick) { // laid stone: rows of blocks with dark joints, each block bevelled and toned a little differently
            const [cw, ch] = b.brick, al = b.round ? Math.atan2(X - b.round[0], Z - b.round[1]) * b.round[2] : Math.abs(nx) > Math.abs(nz) ? Z : X, rw = Math.floor(Y / ch), fv = Y / ch - rw, cu = al / cw + (rw % 2 ? 0.5 : 0) + hash2(rw, b.seed, 3) * 0.3, cl = Math.floor(cu), fu = cu - cl;
            if (ny < 0.6) { s += (hash2(cl, rw, 61) - 0.5) * 0.18; hu = hash2(cl, rw, 62) > 0.7 ? 0.8 : 0; const jx = Math.min(fu, 1 - fu) * cw, jy = Math.min(fv, 1 - fv) * ch; if (jx < 0.42 || jy < 0.42) s -= 0.26; else if (fv > 0.5 && jy < 1.1) s += 0.13; else if (fu < 0.5 && jx < 1) s += 0.07; else if (fv < 0.5 && jy < 1.1) s -= 0.08; }
          }
        }
        if (b.dim) s *= b.dim;
        if (K.damp && !b.dry && Y < K.damp + vnoise(X * 0.3, 1, 4) * 3) s -= 0.12; // wet foot
        if (Y < 7) s -= 0.2 * (1 - Y / 7) * (1 - Y / 7);
        dep[i] = t0; id[i] = bi * 64 + f; sh[i] = s; up[i] = b.bare ? -1 : ny; hy[i] = Y; mat[i] = b.mat || 0; hue[i] = b.mat ? 0 : hu;
      }
    });
    // edges: the bright side of every ridge is chipped and catches the light; whatever stands behind something else is shaded next to it
    const E = new Float32Array(N);
    for (let py = 2; py < Hp - 2; py++) for (let px = 2; px < Wp - 2; px++) {
      const i = py * Wp + px, a = id[i]; if (a < 0) continue;
      let e = 0; const ba = a >> 6;
      for (const j of [i + 2, i - 2, i + 2 * Wp, i - 2 * Wp]) {
        const q = id[j];
        if (q === a) continue;
        if (q < 0) { if (j < i) e = Math.max(e, 0.1); else e = Math.min(e, -0.05); continue; }
        const dd = dep[i] - dep[j];
        if (q >> 6 !== ba && dd > 1.2) e = Math.min(e, -0.24);
        else if (q >> 6 === ba && !o.bodies[ba].round && sh[i] > sh[j] + 0.03) e = Math.max(e, hash2(px >> 2, py >> 2, 77) < 0.78 ? 0.15 : -0.02);
      }
      E[i] = e;
    }
    // what lies on top hangs a little over the edge, and shades the stone just under it
    const cov = new Uint8Array(N), cvOn = o.cover !== 0 && K.cover;
    if (cvOn) {
      const thr = K.thr + (o.thr || 0);
      for (let px = 0; px < Wp; px++) {
        let run = 0, dk = 0, ld = 0; const X = px / R - o.ax, dl = (K.drip[0] + K.drip[1] * Math.pow(vnoise(X * 0.42 + o.seed, 3, 12), 2) * 1.6) * R;
        for (let py = 0; py < Hp; py++) {
          const i = py * Wp + px; if (id[i] < 0) { run = 0; dk = 0; continue; }
          const Yy = py / R - o.ay;
          if (up[i] > 0.5 && up[i] + (vnoise(X * 0.19 + o.seed * 3, Yy * 0.3, 14) - 0.5) * 2 * K.cn > thr) { cov[i] = 1; run = dl; ld = dep[i]; dk = 0; continue; }
          if (run > 0 && up[i] >= 0) { if (dep[i] - ld > 5) { run = 0; continue; } ld = dep[i]; run--; cov[i] = run < 2.5 ? 3 : 2; dk = 4; continue; }
          if (dk > 0) { sh[i] -= 0.05 * dk; dk--; }
        }
      }
    }
    // colour
    const cv = document.createElement('canvas'); cv.width = Wp; cv.height = Hp;
    const c = cv.getContext('2d'), im = c.createImageData(Wp, Hp), D = im.data, sc = K.sh.split(',').map(Number), SL = o.shadow === undefined ? 0.4 : o.shadow, soft = K.cover === SNOWR || K.cover === SANDR;
    for (let py = 0; py < Hp; py++) for (let px = 0; px < Wp; px++) {
      const i = py * Wp + px, j = i * 4;
      if (id[i] < 0) {
        if (!SL) continue;
        const X = (px + 0.5) / R - o.ax, Z = ((py + 0.5) / R - o.ay) / CZv; let hit = 1e9; // does anything stand between this bit of ground and the sun?
        for (const b of o.bodies) {
          if (b.noshade) continue;
          if (b.el) { const e = b.el, ox = (X - e[0]) / e[3], oy = -e[1] / e[4], oz = (Z - e[2]) / e[5], dx = -0.78 / e[3], dy = 1 / e[4], dz = -0.5 / e[5], A = dx * dx + dy * dy + dz * dz, Bq = ox * dx + oy * dy + oz * dz, C = ox * ox + oy * oy + oz * oz - 1, q = Bq * Bq - A * C; if (q > 0 && -Bq + Math.sqrt(q) > 0) hit = Math.min(hit, Math.max(0, (-Bq - Math.sqrt(q)) / A)); continue; }
          let t0 = 0, t1 = 1e9; for (const q of b.pl) { const v = -0.78 * q[0] + q[1] - 0.5 * q[2], no = q[0] * X + q[2] * Z; if (Math.abs(v) < 1e-6) { if (no > q[3]) { t1 = -1; break; } continue; } const t = (q[3] - no) / v; if (v < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); if (t0 > t1) break; }
          if (t0 <= t1) hit = Math.min(hit, t0);
        }
        if (hit < 1e9) { D[j] = sc[0]; D[j + 1] = sc[1]; D[j + 2] = sc[2]; D[j + 3] = 255 * (SL + 0.14 * Math.max(0, 1 - hit / 5)); }
        continue;
      }
      let s = sh[i] + E[i], L = mats[mat[i]], h2 = hue[i];
      if (cov[i]) {
        L = K.cover; h2 = 0; const X = px / R, Yy = py / R;
        if (soft) s = (cov[i] === 1 ? Math.max(0.62, sh[i]) + (vnoise(X * 0.2, Yy * 0.3, 71) - 0.5) * 0.1 : cov[i] === 2 ? 0.52 + sh[i] * 0.35 : 0.22) + Math.max(0, E[i]) * 0.6;
        else s = (cov[i] === 1 ? sh[i] * 0.86 : cov[i] === 2 ? 0.16 + sh[i] * 0.55 : 0.1) + (Math.round(vnoise(X * 0.75, Yy * 0.9, 72) * 3) / 3 - 0.5) * 0.36;
      }
      const k = clamp(Math.round(s * 127), 0, 127) * 3;
      for (let q = 0; q < 3; q++) D[j + q] = h2 ? lerp(L[k + q], K.alt[k + q], h2) : L[k + q];
      D[j + 3] = 255;
    }
    // smooth the outline
    const S2 = new Uint8ClampedArray(D);
    for (let py = 1; py < Hp - 1; py++) for (let px = 1; px < Wp - 1; px++) {
      const j = (py * Wp + px) * 4, a = S2[j + 3];
      if (S2[j + 7] === a && S2[j - 1] === a && S2[j + 3 + Wp * 4] === a && S2[j + 3 - Wp * 4] === a) continue;
      let r = 0, g = 0, b = 0, al = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = j + (dy * Wp + dx) * 4, w = S2[q + 3] * (dx || dy ? 1 : 2); r += S2[q] * w; g += S2[q + 1] * w; b += S2[q + 2] * w; al += w; }
      if (al) { D[j] = r / al; D[j + 1] = g / al; D[j + 2] = b / al; D[j + 3] = al / 10; }
    }
    c.putImageData(im, 0, 0);
    c.scale(R, R); c.translate(o.ax, o.ay);
    if (o.after) o.after(c, K);
    return { cv, w: o.w, h: o.h, ax: o.ax, ay: o.ay };
  };
  /** Bake once, keep the pixels: when a phone throws the canvases away they are laid out again without redoing the light. */
  const baked = (key, make) => {
    const h = RA.cache.get(key);
    if (h) { const cv = document.createElement('canvas'); cv.width = h.im.width; cv.height = h.im.height; cv.getContext('2d').putImageData(h.im, 0, 0); return { cv, w: h.w, h: h.h, ax: h.ax, ay: h.ay }; }
    const s = cast(make()); RA.cache.set(key, { im: s.cv.getContext('2d').getImageData(0, 0, s.cv.width, s.cv.height), w: s.w, h: s.h, ax: s.ax, ay: s.ay });
    return s;
  };
  RA.kit = () => ({ PROP, flat, baked });
  Object.assign(RA, { sprite: (k, l, v = 0) => spr(k + l + v, PROP[k](l, v)), boulder, slab, drum, dome, cast, baked, landOf });

  // ---------- Little things at the foot of a stone ----------
  const tuft = (c, x, y, T, s = 1, n = 5) => { for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) * 0.32, l = (6.5 - Math.abs(k - (n - 1) / 2) * 1.1) * s, bx = x + (k - (n - 1) / 2) * 1.3 * s; c.fillStyle = T[k % 3 === 0 ? 0 : k < n / 2 ? 2 : 1]; c.beginPath(); c.moveTo(bx - 0.9 * s, y); c.quadraticCurveTo(bx - 0.3 * s, y - l * 0.6, bx + Math.sin(a) * l, y - Math.cos(a) * l); c.quadraticCurveTo(bx + 0.7 * s, y - l * 0.4, bx + 0.9 * s, y); c.fill(); } };
  const pebble = (c, x, y, r, land) => { const L = LAND[land].r, q = (k) => { const j = Math.round(k * 127) * 3; return 'rgb(' + L[j] + ',' + L[j + 1] + ',' + L[j + 2] + ')'; }; ell(c, x + r * 0.5, y + r * 0.35, r * 1.15, r * 0.6, 'rgba(' + LAND[land].sh + ',.34)'); poly(c, [x - r, y + r * 0.3, x - r * 0.75, y - r * 0.45, x - r * 0.1, y - r * 0.8, x + r * 0.7, y - r * 0.5, x + r, y + r * 0.2, x + r * 0.4, y + r * 0.5, x - r * 0.6, y + r * 0.5], q(0.18)); poly(c, [x - r, y + r * 0.3, x - r * 0.75, y - r * 0.45, x - r * 0.1, y - r * 0.8, x + r * 0.15, y - r * 0.1, x - r * 0.1, y + r * 0.45, x - r * 0.6, y + r * 0.5], q(0.52)); poly(c, [x - r * 0.75, y - r * 0.45, x - r * 0.1, y - r * 0.8, x + r * 0.7, y - r * 0.5, x + r * 0.15, y - r * 0.12], q(0.88)); };
  const bank = (c, x0, x1, y, h, L, seed) => { // sand or snow blown against the foot
    const q = (k) => { const j = Math.round(k * 127) * 3; return 'rgb(' + L[j] + ',' + L[j + 1] + ',' + L[j + 2] + ')'; };
    const pts = (dy) => { c.beginPath(); c.moveTo(x0, y); const n = 5; for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n, hh = h * (0.55 + hash2(k, seed, 7) * 0.7) * Math.sin((k + 0.5) / n * Math.PI); c.quadraticCurveTo((a + b) / 2, y - hh * 1.5 + dy, b, y - (k < n - 1 ? h * 0.35 * Math.sin((k + 1) / n * Math.PI) : 0) + dy * (k < n - 1 ? 1 : 0)); } c.quadraticCurveTo((x0 + x1) / 2, y + h * 0.7, x0, y); c.fill(); };
    c.fillStyle = q(0.5); pts(0); c.fillStyle = q(0.8); c.save(); c.translate(-0.8, -0.2); pts(1.1); c.restore();
  };
  const lichen = (c, x, y, r, col) => { c.globalAlpha = 0.72; ell(c, x, y, r * 0.75, r * 0.55, col); for (let k = 0; k < 6; k++) { const a = k * 1.05 + x, q = r * (0.5 + hash2(k, Math.round(x * 9), 5) * 0.6); ell(c, x + Math.cos(a) * q, y + Math.sin(a) * q * 0.75, r * 0.42, r * 0.32, col); } c.globalAlpha = 1; };
  /** Grass and small plants crowding up against a stone: dark roots, light tips, a taller row behind a shorter one. */
  const skirt = (c, w, y0, f, T, R, o = {}) => {
    const n = Math.round(w * (o.dense || 1.5)), H = o.h || 1; c.lineCap = 'round';
    for (const rowN of [0, 1]) for (let k = 0; k < n; k++) {
      const a = (k + R()) / n * 2 - 1, gap = vnoise(a * 3.4 + o.seed, rowN, 6); if (gap < (o.gap || 0.34)) continue;
      const x = a * w, y = y0 + f * Math.sqrt(Math.max(0, 1 - a * a)) + rowN * 1.5 + R() * 0.8, l = (rowN ? 3.6 : 5.2) * (0.65 + gap * 0.9) * (0.75 + R() * 0.5) * H, lean = (R() - 0.42) * 3 + a * 1.2, b = 0.75 + R() * 0.35;
      c.fillStyle = T[0]; c.beginPath(); c.moveTo(x - b, y); c.quadraticCurveTo(x - b * 0.6 + lean * 0.2, y - l * 0.6, x + lean, y - l); c.quadraticCurveTo(x + b * 0.9 + lean * 0.2, y - l * 0.5, x + b, y); c.fill();
      c.fillStyle = T[a < 0.45 && R() < 0.7 ? 2 : 1]; c.beginPath(); c.moveTo(x - b * 0.5 + lean * 0.25, y - l * 0.34); c.quadraticCurveTo(x - b * 0.4 + lean * 0.4, y - l * 0.7, x + lean, y - l); c.quadraticCurveTo(x + b * 0.7 + lean * 0.35, y - l * 0.6, x + b * 0.5 + lean * 0.25, y - l * 0.34); c.fill();
    }
    if (o.fl) for (let k = 0; k < o.fl; k++) { const a = R() * 1.8 - 0.9, x = a * w, y = y0 + f * Math.sqrt(1 - a * a) - 2.4 - R() * 2.4, col = ['#ffffff', '#ffd23e', '#ff9ec4', '#b7a4ff'][Math.floor(R() * 4)]; line(c, x, y + 3.4, x, y, '#2f7a35', 0.8); for (let q = 0; q < 5; q++) circ(c, x + Math.cos(q * 1.257) * 1.15, y + Math.sin(q * 1.257) * 1, 0.8, col); circ(c, x, y, 0.65, '#f08a2c'); }
  };
  const dress = (land, seed, w, small, f = small ? 1.2 : 2.6) => (c, K) => { // per land: what grows, blows or washes up around a stone
    const R = mulberry(seed * 31 + 5);
    if (K.lich && !small) for (let k = 0; k < 3; k++) lichen(c, -w * 0.55 + R() * w, -6 - R() * 12, 1.2 + R() * 1.1, K.lich[Math.floor(R() * K.lich.length)]);
    if (K.bank) bank(c, -w - 2 + R() * 3, w * (0.1 + R() * 0.7), 3.4 + f, small ? 3 : 4.6, K.bank, seed);
    if (K.barn) for (let k = 0; k < (small ? 4 : 9); k++) { const x = -w * 0.8 + R() * w * 1.4, y = -1.5 - R() * 5; circ(c, x, y, 1.05, '#6b6156'); circ(c, x - 0.15, y - 0.2, 0.8, '#f0eadb'); circ(c, x, y, 0.3, '#5a5046'); }
    if (K.tuft) skirt(c, w * 1.04, 3, f, K.tuft, R, { seed, dense: land === 'sand' ? 0.8 : small ? 1.6 : 1.7, gap: land === 'sand' ? 0.52 : 0.3, h: small ? 0.85 : 1.15, fl: land === 'stone' ? seed % 3 : 0 });
    for (let k = 0; k < (small ? 1 : 2); k++) pebble(c, (R() < 0.5 ? -1 : 1) * w * (0.75 + R() * 0.3), 3 + f * 0.6 + R() * 1.5, 1.5 + R() * 1.1, land);
    if ((land === 'wet' || land === 'deep') && !small && seed % 2) for (const [mx, my, r] of [[w * 0.62, 1.5, 2.2], [w * 0.62 + 3.4, 2.6, 1.6]]) { line(c, mx, my, mx, my - r * 1.8, '#e6dcc0', 1.1); c.fillStyle = '#b8683e'; c.beginPath(); c.ellipse(mx, my - r * 1.7, r, r * 0.8, 0, Math.PI, 0); c.fill(); c.fillStyle = '#eba66c'; c.beginPath(); c.ellipse(mx - r * 0.3, my - r * 1.9, r * 0.45, r * 0.35, 0, Math.PI, 0); c.fill(); }
    if (land === 'snow' && !small) for (let k = 0; k < 3; k++) { const x = -w * 0.5 + R() * w, y = -13 - R() * 5, l = 2 + R() * 3; poly(c, [x - 0.8, y, x + 0.8, y, x, y + l], '#e4f2fc'); }
  };

  // ---------- Loose rock ----------
  const smallRock = (land, v) => () => {
    const s = v * 17 + strHash(land) % 97, o = { mat: v % 2 };
    const shape = [
      () => [boulder(s, -2, -1, 12, 15, 9, o), boulder(s + 5, 10.5, 4, 5.4, 6.5, 4.6), boulder(s + 8, 4, 8, 3.4, 3.6, 3, { mat: 1 })],
      () => [boulder(s, 2, -2, 11.5, 12.5, 9), boulder(s + 5, -9.5, 3.5, 6, 8.5, 5, { mat: 1 }), boulder(s + 9, -2, 8, 3.8, 4.4, 3.2)],
      () => [boulder(s, 3, -3, 10, 17, 8.5, { n: 6 }), boulder(s + 5, -7, 2, 7.5, 9.5, 6.4, { mat: 1 }), boulder(s + 7, 12.5, 6, 3.6, 4.2, 3.2)],
      () => [boulder(s, -4, -3, 9.5, 14, 8), boulder(s + 7, 7, -1, 7.5, 10, 6.6, { mat: 1 }), boulder(s + 3, 1, 7, 4.8, 5.6, 4), boulder(s + 4, 13, 6, 3, 3.4, 2.8)],
    ][v % 4]();
    return { w: 50, h: 36, ax: 20, ay: 28, land, seed: s, bodies: shape, thr: land === 'snow' ? -0.06 : land === 'wet' || land === 'deep' ? 0 : 0.06, after: dress(land, s, 12, true) };
  };
  const bigRock = (land, v) => () => {
    const s = v * 29 + strHash(land + 'w') % 97, m = v % 2, sh = land === 'snow' || land === 'pass' ? 1 : 0;
    const shape = [
      () => [boulder(s, 0, 0, 18.5, 31, 14, { mat: m, steep: sh }), boulder(s + 3, 11, 9, 8, 11, 7), boulder(s + 12, -11, 13, 4, 5, 3.6, { mat: 1 })],
      () => [boulder(s, -4.5, -2, 14.5, 32, 13, { n: 6, steep: 1 }), boulder(s + 3, 9, 2, 10.5, 21, 11, { mat: 1 }), boulder(s + 13, 1, 13, 5, 7, 4)],
      () => [boulder(s, 1, -1, 18, 26, 14, { flat: 0.8, n: 8 }), boulder(s + 4, -10.5, 8, 8, 12.5, 7, { mat: 1 }), boulder(s + 8, 9, -4, 9, 31, 8, { n: 6 })],
      () => [boulder(s, 4, -3, 14, 34, 12, { n: 6, steep: 1, mat: m }), boulder(s + 6, -8.5, 3, 11, 19, 11), boulder(s + 9, 12.5, 11, 5.5, 7, 5, { mat: 1 })],
      () => [boulder(s, -1, -3, 17.5, 21, 13, { flat: 0.76 }), boulder(s + 2, -4, -2, 13, 32, 10, { n: 6 }), boulder(s + 6, 12, 7, 6.5, 9, 6)],
    ];
    if (land === 'sand' && v % 5 === 1) shape[1] = () => [boulder(s, 0, 0, 15, 18, 12, { flat: 0.9 }), Object.assign(boulder(s + 1, 0, 0, 10, 26, 9, { steep: 1 }), {}), (() => { const b = slab(-1, 0, 32, 23, 21, 30, { bv: 3.4, rot: 0.2, seed: s }); b.sx = 0; return b; })()]; // a hoodoo: hard cap left standing on a worn neck
    return { w: 68, h: 60, ax: 25, ay: 46, land, seed: s, bodies: shape[v % 5](), after: dress(land, s, 17, false) };
  };
  const drift = (v) => () => { // a snow drift: wind-cut mounds, with the stone it buried just showing
    const m = (cx, cy, cz, rx, ry, rz) => Object.assign(dome(cx, cy, cz, rx, ry, rz, { mat: 2 }), { soft: 1, bare: 1 }), s = 40 + v;
    const bd = v ? [m(2, 0, 0, 20, 22, 15), m(-9, 0, 6, 12, 14, 12), m(10, 0, 9, 9, 9, 8)] : [m(-3, 0, -1, 18, 25, 15), m(9, 0, 4, 12, 15, 12), m(-11, 0, 10, 9, 8, 7)];
    bd.push(boulder(s, v ? -7 : 8, 2, 7, v ? 19 : 20, 7));
    return { w: 56, h: 46, ax: 24, ay: 36, land: 'snow', seed: s, bodies: bd, mats: [SNOWR], shadow: 0.3, after: (c) => {
      c.lineCap = 'round'; for (const [x, y, w] of [[-9, -11, 12], [3, -5, 15]]) { c.strokeStyle = 'rgba(120,146,200,.35)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y - 2.6, x + w / 2, y + 0.6); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.moveTo(x - w / 2, y - 1.1); c.quadraticCurveTo(x, y - 3.7, x + w / 2, y - 0.5); c.stroke(); }
      bank(c, -21, 20, 4, 4, SNOWR, s); for (const [x, y] of [[-6, -18], [6, -12], [-13, -8]]) { line(c, x - 1.4, y, x + 1.4, y, '#fff', 0.7); line(c, x, y - 1.4, x, y + 1.4, '#fff', 0.7); }
    } };
  };
  const gate = () => { // the sealed gate: one heavy slab between two posts, the seal cut into it and still alight
    const bd = [slab(0, 0, 26, 9, 0, 45, { bv: 1.4 }), slab(-13.5, 1, 7, 12, 0, 48, { bv: 1.4, seed: 2, mat: 1 }), slab(13.5, 1, 7, 12, 0, 48, { bv: 1.4, seed: 3, mat: 1 }), slab(0, 1, 34, 13, 44, 52, { bv: 1.6, seed: 4 }), slab(0, 2, 34, 14, 0, 4, { bv: 1, seed: 5 })];
    bd[1].brick = [20, 9.5]; bd[2].brick = [20, 11];
    return { w: 92, h: 84, ax: 20, ay: 54, land: 'stone', seed: 3, bodies: bd, thr: 0.5, shadow: 0.36, after: (c) => {
      const seal = (col, w, dy) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(0, -21 + dy, 7.4, 0, TAU); c.moveTo(0, -33 + dy); c.lineTo(0, -9 + dy); c.moveTo(-5.6, -27 + dy); c.lineTo(5.6, -15 + dy); c.stroke(); };
      ell(c, 0, -21, 10.5, 13, 'rgba(150,100,240,.2)'); seal('rgba(255,255,255,.35)', 2.6, 0.9); seal('#3a2c66', 3.4, 0); seal(PAL.res, 1.8, 0); seal('rgba(240,226,255,.75)', 0.7, 0);
      for (const y of [-38, -6]) { line(c, -9, y, 9, y, 'rgba(45,40,90,.5)', 1); line(c, -9, y + 0.9, 9, y + 0.9, 'rgba(240,238,250,.35)', 0.7); }
    } };
  };
  const looseSprites = () => {
    const set = (land) => ({ [O.ROCK]: [0, 1, 2, 3, 4, 5].map((v) => baked('rock' + land + v, smallRock(land, v))), [O.WALL]: [0, 1, 2, 3, 4, 5, 6, 7].map((v) => baked('wall' + land + v, bigRock(land, v))) });
    const g = set('stone'); Spr.obj[O.ROCK] = g[O.ROCK]; Spr.obj[O.WALL] = g[O.WALL];
    const late = (land) => { let got = null; const r = {}; for (const o of [O.ROCK, O.WALL]) Object.defineProperty(r, o, { enumerable: true, configurable: true, get: () => (got || (got = set(land)))[o] }); return r; }; // each land's stone is baked when that land first comes into view, or in quiet moments before
    Spr.obj[O.DRIFT] = [0, 1].map((v) => baked('drift' + v, drift(v))); Spr.obj[O.GATE] = [baked('gate', gate)];
    Spr.bio = Spr.bio || {};
    for (const [b, l] of [[B.SAND, 'sand'], [B.WET, 'wet'], [B.DEEP, 'deep'], [B.SNOW, 'snow'], [B.COAST, 'coast']]) { const keep = Object.assign({}, Spr.bio[b]); delete keep[O.ROCK]; delete keep[O.WALL]; const r = late(l); for (const k in keep) r[k] = keep[k]; Spr.bio[b] = r; }
  };

  // ---------- Stone props ----------
  const inLand = (p) => (p.set === 9 || !W.biome ? 'stone' : landOf(biomeAtPx(p.x, p.y)));
  const spr = (key, make) => RA.spr[key] || (RA.spr[key] = baked(key, make));
  const put = (c, s, x, y) => c.drawImage(s.cv, x - s.ax, y - s.ay, s.w, s.h);
  const cut = (c, path, col, w = 1.6) => { c.lineCap = 'round'; c.lineJoin = 'round'; c.save(); c.translate(0.5, 0.8); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = w; path(); c.stroke(); c.restore(); c.strokeStyle = col; c.lineWidth = w; path(); c.stroke(); }; // a carved line: dark groove, lit lower lip
  const foot = (land, seed, w, f = 2) => dress(land, seed, w, true, f);
  const inkOf = (land) => 'rgba(' + LAND[land].sh + ',.62)';
  const PROP = {
    pillar: (land, v) => () => { // a humming stone: stepped plinth, a squared shaft worn at the corners, a collar and a cupped cap
      const bd = [slab(0, 0, 25, 17, 0, 5, { bv: 1.4, seed: v + 1, mat: 1 }), slab(0, 0, 18.5, 12.5, 4, 29, { bv: 2, taper: 0.03, seed: v + 5 }), slab(0, 0, 22, 15, 28, 33.5, { bv: 1.5, seed: v + 9 }), slab(0, 0, 16, 10.5, 33, 35.5, { bv: 1, seed: v + 12, mat: 1 })];
      if (v % 2) bd.push(boulder(v + 3, 11, 7, 4, 5, 4));
      return { w: 66, h: 58, ax: 20, ay: 44, land, seed: v + 2, bodies: bd, thr: 0.12, after: (c, K) => {
        const ink = inkOf(land); cut(c, () => { c.beginPath(); c.rect(-6.6, -24.5, 13.2, 20); }, ink, 0.9);
        for (const y of [-29.6]) cut(c, () => { c.beginPath(); for (let k = -4; k <= 4; k++) { c.moveTo(k * 2.3 - 0.6, y); c.lineTo(k * 2.3 + 0.6, y + 1.8); } }, ink, 0.7);
        ell(c, 0, -32.7, 5.2, 1.9, ink); ell(c, 0, -32.4, 3.8, 1.1, 'rgba(12,10,28,.55)');
        foot(land, v + 3, 12, 2)(c, K);
      } };
    },
    stone: (land) => () => { // the great Resonance Stone: a leaning monolith split from the bedrock, on a broken ring of kerbs
      const bd = [boulder(51, 1, 0, 19, 70, 13, { n: 7, n2: 6, steep: 1 }), boulder(56, -11, 2, 11, 40, 10, { mat: 1, n: 6, steep: 1 }), boulder(58, 13, 3, 9, 29, 9, { n: 6, steep: 1 }), boulder(61, -20, 9, 6, 8, 5), boulder(63, 20, 10, 6, 7, 5, { mat: 1 }), boulder(66, 2, 14, 5.5, 5, 4)];
      return { w: 104, h: 90, ax: 32, ay: 74, land, seed: 7, bodies: bd, thr: 0.1, after: (c, K) => { foot(land, 11, 21, 4)(c, K); if (K.lich) { lichen(c, -10, -32, 2, K.lich[0]); lichen(c, 9, -18, 1.7, K.lich[1]); } } };
    },
    sstone: (land) => () => ({ w: 84, h: 82, ax: 26, ay: 68, land, seed: 4, thr: 0.1, bodies: [boulder(74, 0, -1, 14.5, 64, 11, { n: 6, steep: 1 }), boulder(77, -9, 4, 7.5, 21, 7, { mat: 1, steep: 1 }), boulder(79, 11, 6, 6.5, 13, 6), boulder(80, -14, 9, 4, 5, 4)], after: foot(land, 5, 16, 3) }),
    rune: (land, v) => () => ({ w: 68, h: 66, ax: 18, ay: 47, land, seed: v + 3, thr: 0.12, bodies: [slab(0, 0, 18, 9, 0, 43, { bv: 4.2, taper: 0.02, seed: v + 21, mat: v % 2 }), slab(0, 0, 23, 14, 0, 4, { bv: 1.4, seed: v + 30 }), boulder(v + 90, v % 2 ? 11 : -11, 5, 4, 5, 4)], after: foot(land, v + 9, 11, 2) }),
    tablet: (land) => () => ({ w: 46, h: 40, ax: 16, ay: 30, land, seed: 6, thr: 0.12, bodies: [slab(0, 0, 18, 7, 0, 26, { bv: 3.6, taper: 0.02, seed: 14 }), slab(0, 0, 23, 12, 0, 3.4, { bv: 1.2, seed: 15, mat: 1 })], after: (c, K) => {
      const R = mulberry(9); cut(c, () => { c.beginPath(); for (let r = 0; r < 4; r++) { let x = -6; while (x < 5.4) { const w = 1 + R() * 2.4; c.moveTo(x, -19 + r * 4); c.lineTo(Math.min(6, x + w), -19 + r * 4); x += w + 1.7; } } }, inkOf(land), 1.1); foot(land, 8, 10, 2)(c, K); } }),
    tower: (land) => () => { // the fallen watchtower: a drum of laid blocks, its crown broken away on one side, rubble where it came down
      const br = (b, w = 9, h = 7) => { b.brick = [w, h]; return b; }, bd = [br(drum(0, 0, 25, 0, 50, { taper: 0.035, seed: 3 })), br(drum(0, 0, 28, 0, 6, { bv: 1.5, seed: 4, mat: 1 }), 11, 6), drum(0, 0, 25.6, 44, 47.5, { bv: 1, seed: 6, mat: 1 })];
      const hs = [26, 33, 30, 22, 13, 5, 3, 8, 6, 2, 9, 17, 24, 15]; // the height of what is left of the crown, going round
      hs.forEach((h, k) => { const a = k / hs.length * TAU + Math.PI * 0.95, q = br(slab(Math.cos(a) * 20.4, Math.sin(a) * 20.4, 6, 10.4, 48, 50 + h, { bv: 0.9, rot: a, seed: k + 10, mat: k % 3 === 0 ? 1 : 0 }), 8, 7); bd.push(q); });
      bd.push(boulder(21, 29, 12, 8, 10, 7), boulder(23, 36, 5, 5.5, 6, 5, { mat: 1 }), slab(20, 22, 11, 7, 0, 6, { bv: 1.2, rot: 0.5, seed: 31 }), boulder(27, -27, 15, 5, 6, 5, { mat: 1 }));
      return { w: 156, h: 144, ax: 44, ay: 104, land, seed: 12, bodies: bd, thr: 0.12, after: (c, K) => {
        const arch = (x, y, w, h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w, y - h); c.arc(x, y - h, w, Math.PI, 0); c.lineTo(x + w, y); c.closePath(); c.fill(); };
        const L = K.r, q = (k) => { const j = Math.round(k * 127) * 3; return 'rgb(' + L[j] + ',' + L[j + 1] + ',' + L[j + 2] + ')'; };
        // the doorway: wedge stones round the arch, worn step, darkness inside
        for (let k = 0; k <= 8; k++) { const a = Math.PI + k / 8 * Math.PI, a1 = a - 0.19, a2 = a + 0.19, cx = 0, cy = -9; poly(c, [cx + Math.cos(a1) * 8, cy + Math.sin(a1) * 8, cx + Math.cos(a1) * 12.4, cy + Math.sin(a1) * 12.4, cx + Math.cos(a2) * 12.4, cy + Math.sin(a2) * 12.4, cx + Math.cos(a2) * 8, cy + Math.sin(a2) * 8], q(k < 3 ? 0.86 : k < 6 ? 0.7 : 0.4)); }
        for (let k = 0; k < 3; k++) { rrect(c, -12.4, -9 + k * 6.2, 4.6, 5.7, 0.8, q(0.74 - k * 0.06)); rrect(c, 7.8, -9 + k * 6.2, 4.6, 5.7, 0.8, q(0.36)); }
        arch(0, 10, 8, 19, '#131022'); arch(-1.2, 10, 6.4, 18.4, '#0a0816'); const g = c.createLinearGradient(0, -6, 0, 10); g.addColorStop(0, 'rgba(90,82,140,0)'); g.addColorStop(1, 'rgba(90,82,140,.5)'); arch(0.5, 10, 7, 14, g);
        rrect(c, -11, 9, 22, 4, 1, q(0.84)); rrect(c, -11, 11.4, 22, 2, 1, q(0.3));
        for (const [x, y] of [[-15, -28], [13, -25]]) { arch(x, y + 9, 4.6, 8, q(x < 0 ? 0.88 : 0.55)); arch(x + 0.4, y + 9, 3.2, 7.6, '#141124'); line(c, x - 4.8, y + 9.6, x + 5, y + 9.6, q(0.92), 1.4); line(c, x + 0.4, y - 1, x + 0.4, y + 8, 'rgba(90,84,130,.8)', 0.9); }
        // ivy up the shaded side
        const R = mulberry(77); for (let v = 0; v < 4; v++) { let x = 15 + v * 3.1, y = 10 - v * 2.2; c.strokeStyle = '#24523a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); const pts = []; for (let k = 0; k < 7 - v; k++) { x += (R() - 0.55) * 4; y -= 5; x = Math.min(x, 24.5); c.lineTo(x, y); pts.push([x, y]); } c.stroke(); for (const [a, b] of pts) for (let m = 0; m < 3; m++) { const lx = a + (R() - 0.5) * 6, ly = b + (R() - 0.5) * 5; ell(c, lx + 0.4, ly + 0.5, 2.1, 1.5, '#1f4a35', R() * 3); ell(c, lx, ly, 1.9, 1.3, R() < 0.45 ? '#8ccc4c' : '#46933a', R() * 3); } }
        lichen(c, -19, -12, 2, '#b9cf74'); lichen(c, -8, -38, 1.7, '#e2dfae'); foot(land, 31, 27, 8)(c, K);
      } };
    },
    block: (land) => () => { // the push block, seen as steeply as the floor it stands on: a dressed cube with a cut ring to grip
      return { w: 52, h: 52, ax: 16, ay: 36, land, seed: 3, cy: 0.62, cz: 0.74, thr: land === 'snow' ? 0.3 : 0.4, shadow: 0.36, bodies: [slab(0, -14.6, 28.4, 27.6, 0, 17.6, { bv: 1.9, seed: 8 })], after: (c) => {
        const ink = inkOf(land), Y = -21; c.save(); c.translate(0, Y); c.scale(1, 0.82); cut(c, () => { c.beginPath(); c.rect(-10, -9.4, 20, 18.8); }, ink, 1.1); cut(c, () => { c.beginPath(); c.arc(0, 0, 6, 0.6, TAU - 0.1); }, ink, 2); cut(c, () => { c.beginPath(); c.arc(0, 0, 2.2, 0, TAU); }, ink, 1.1); c.restore();
        for (const [a, b] of [[-14, -9], [14, 9]]) line(c, a, -2, b, -7, 'rgba(255,255,255,.12)', 0.8);
        cut(c, () => { c.beginPath(); c.moveTo(-9, -4.6); c.lineTo(-4, -4.6); c.moveTo(4, -4.6); c.lineTo(9, -4.6); }, ink, 1);
      } };
    },
    base: (land, v) => () => ({ w: 40, h: 26, ax: 14, ay: 17, land, seed: v, thr: 0.14, bodies: [slab(0, 0, 18, 12, 0, 4, { bv: 1.2, seed: v + 3, mat: 1 }), slab(0, 0, 13.5, 8.5, 3.6, 8, { bv: 1.3, seed: v + 6 })], after: foot(land, v + 2, 9, 1.4) }), // a small foot of stone for levers, horns, crystals
    hook: (land) => () => ({ w: 30, h: 16, ax: 13, ay: 10, land, seed: 2, thr: -0.1, shadow: 0, bodies: [slab(0, 0, 21, 10, 0, 6.5, { bv: 1.6, seed: 7 })] }),
    well: (land) => () => { // laid stones round the shaft, a worn kerb on top
      const b = drum(0, 0, 14, 0, 7, { taper: -0.03, seed: 9 }); b.brick = [6.2, 3.6]; const k = []; for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; k.push(slab(Math.cos(a) * 12.9, Math.sin(a) * 12.9, 5, 6.5, 6.4, 9.6, { bv: 0.9, rot: a, seed: i + 3, mat: i % 3 === 1 ? 1 : 0 })); }
      return { w: 58, h: 32, ax: 20, ay: 19, land, seed: 5, bodies: [b, ...k], thr: 0.14, after: (c, K) => { ell(c, 0, -8.6, 9.6, 3.9, '#1c1a3a'); c.save(); c.beginPath(); c.ellipse(0, -8.6, 9.6, 3.9, 0, 0, TAU); c.clip(); ell(c, 0.8, -6.4, 9, 3.4, '#1f6f96'); ell(c, -2, -6.4, 4.6, 1.4, '#6cc4de'); c.restore(); foot(land, 6, 14, 5)(c, K); } };
    },
    altar: (land) => () => { const a = slab(0, 0, 44, 18, 0, 16, { bv: 1.2, seed: 3, taper: 0.05 }); a.brick = [11, 8]; return { w: 100, h: 58, ax: 34, ay: 36, land, seed: 5, thr: 0.2, bodies: [slab(0, 1, 54, 27, 0, 3.6, { bv: 1, seed: 2, mat: 1 }), a, slab(0, 0, 52, 23, 15.5, 21.5, { bv: 1.7, seed: 6 })] }; },
    cave: (land, v) => () => { // a rock outcrop big enough to hold a cave
      const s = strHash(land + 'c' + v) % 90, bd = [boulder(s, -26, -2, 25, 52, 20, { n: 7, steep: 1 }), boulder(s + 2, 25, -3, 25, 47, 20, { mat: 1, steep: 1 }), boulder(s + 5, -3, -9, 32, 71, 20, { n: 8, n2: 6 }), slab(0, 5, 47, 22, 0, 40, { bv: 8, taper: 0.07, seed: s + 9 }), boulder(s + 11, -40, 9, 11, 17, 9), boulder(s + 12, 42, 9, 10, 13, 9, { mat: 1 }), boulder(s + 14, 27, 15, 8, 9, 6), boulder(s + 15, -26, 16, 6, 6, 5, { mat: 1 })];
      return { w: 160, h: 104, ax: 58, ay: 84, land, seed: s, bodies: bd, thr: 0.05, after: (c, K) => { mouth(c, K); if (K.bank) { bank(c, -50, -19, 12, 6, K.bank, 3); bank(c, 20, 48, 12, 5, K.bank, 4); } if (K.lich) { lichen(c, -34, -26, 2.4, K.lich[0]); lichen(c, 32, -22, 2, K.lich[1]); } if (K.tuft) for (const [x, y, z] of [[-46, 11, 1.2], [-36, 13, 1], [-22, 14, 1.1], [22, 13, 1], [36, 14, 1.2], [47, 11, 1]]) tuft(c, x, y, K.tuft, z); if (K.barn) for (let k = 0; k < 16; k++) { const x = (k % 2 ? 1 : -1) * (20 + hash2(k, 1) * 25), y = 4 - hash2(k, 2) * 9; circ(c, x, y, 1.3, '#6b6156'); circ(c, x - 0.2, y - 0.2, 1, '#f0eadb'); circ(c, x, y, 0.4, '#5a5046'); } for (const [x, y, r] of [[-19, 13, 2.2], [24, 15, 2], [31, 15, 1.5]]) pebble(c, x, y, r, land); } };
    },
    jamb: (land) => () => { // the doorway cut into a cliff: rough jamb stones and a heavy lintel, darkness between
      const bd = [slab(-21.5, 0, 11, 13, 0, 17, { bv: 1.8, seed: 3 }), slab(-20.8, -0.5, 10, 12, 16.6, 34, { bv: 1.8, seed: 4, mat: 1 }), slab(21.5, 0, 11, 13, 0, 14, { bv: 1.8, seed: 5, mat: 1 }), slab(20.8, -0.5, 10, 12, 13.6, 34, { bv: 1.8, seed: 6 }), slab(0, 0, 58, 15, 33.5, 44.5, { bv: 2.6, seed: 8 }), boulder(9, -27, 5, 5, 6, 4), boulder(12, 27.5, 6, 5.5, 8, 5, { mat: 1 }), slab(0, -4, 34, 3, 0, 36, { bv: 0, seed: 1 })];
      return { w: 104, h: 74, ax: 36, ay: 51, land, seed: 8, bodies: bd, shadow: 0.3, thr: -0.02, after: (c, K) => { mouth(c, K, 1); if (K.tuft) for (const [x, z] of [[-29, 0.8], [-19, 0.7], [24, 0.8]]) tuft(c, x, 4.5, K.tuft, z); if (K.bank) { bank(c, -33, -13, 5, 3.6, K.bank, 6); bank(c, 14, 33, 5, 3, K.bank, 7); } } };
    },
  };
  const mouth = (c, K, inCliff) => { // the dark itself, with the first worn steps going down into it
    const b = inCliff ? 2 : 10, w = 15.6, h = inCliff ? 34 : 38, L = K.r, q = (k) => { const j = Math.round(k * 127) * 3; return 'rgb(' + L[j] + ',' + L[j + 1] + ',' + L[j + 2] + ')'; };
    const hole = (d) => { c.beginPath(); c.moveTo(-w + d, b); c.lineTo(-w + d + 0.6, b - h * 0.55); c.quadraticCurveTo(-w * 0.7 + d * 0.6, b - h + d, 0.5, b - h + d); c.quadraticCurveTo(w * 0.75 - d * 0.6, b - h + 1 + d, w - d - 0.4, b - h * 0.52); c.lineTo(w - d, b); c.closePath(); };
    if (!inCliff) { // rough stones wedged round the opening, each one a little different
      const pt = (f) => { if (f < 0.3) return [-w, b - h * 0.5 * (f / 0.3), -1, 0]; if (f > 0.7) return [w, b - h * 0.5 * ((1 - f) / 0.3), 1, 0]; const a = Math.PI + (f - 0.3) / 0.4 * Math.PI; return [Math.cos(a) * w, b - h * 0.5 + Math.sin(a) * h * 0.5, Math.cos(a), Math.sin(a)]; };
      for (const pass of [0, 1]) { let f = 0, k = 0; while (f < 0.995) { const g = Math.min(1, f + 0.068 + hash2(k, 5, 3) * 0.05), g2 = g > 0.96 ? 1 : g, A = pt(f), Q = pt(g2), M = pt((f + g2) / 2), o = 4.6 + hash2(k, 6, 3) * 3, lite = clamp(0.56 - M[2] * 0.26 - M[3] * 0.22 + (hash2(k, 7, 3) - 0.5) * 0.14, 0.1, 0.95), P1 = [A[0] + A[2] * o, A[1] + A[3] * o], P2 = [Q[0] + Q[2] * (o - 0.8), Q[1] + Q[3] * (o - 0.8)];
        if (!pass) { c.lineJoin = 'round'; c.lineWidth = 1.8; c.strokeStyle = q(0.08); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(...P1); c.lineTo(...P2); c.lineTo(Q[0], Q[1]); c.closePath(); c.stroke(); }
        else { poly(c, [A[0], A[1], ...P1, ...P2, Q[0], Q[1]], q(lite)); line(c, A[0] + A[2] * o * 0.92, A[1] + A[3] * o * 0.92, Q[0] + Q[2] * (o - 0.8) * 0.92, Q[1] + Q[3] * (o - 0.8) * 0.92, q(Math.min(1, lite + 0.2)), 0.9); poly(c, [A[0], A[1], A[0] + A[2] * 1.7, A[1] + A[3] * 1.7, Q[0] + Q[2] * 1.7, Q[1] + Q[3] * 1.7, Q[0], Q[1]], q(lite * 0.45)); }
        f = g2; k++; } }
    }
    c.fillStyle = '#161230'; hole(0); c.fill(); c.fillStyle = '#0b0819'; c.save(); c.translate(1.2, 1.4); hole(1.8); c.fill(); c.restore();
    c.save(); hole(0); c.clip(); for (let k = 0; k < 4; k++) { const y = b - 0.4 - k * 4.6, ww = w - 1 - k * 2.2, f = 0.62 - k * 0.15; c.globalAlpha = Math.max(0.1, f); rrect(c, -ww, y - 3, ww * 2, 2.2, 0.6, q(0.62)); rrect(c, -ww, y - 0.9, ww * 2, 1.6, 0.4, q(0.12)); } c.globalAlpha = 1; c.restore();
  };
  /** Draw a stone prop, or say that it is not one of ours. */
  const stoneProp = (c, p) => {
    const x = p.x, y = p.y, t = Game.time, k = p.kind, vv = Math.floor(hash2(Math.round(x), Math.round(y), 7) * 4), land = inLand(p);
    switch (k) {
      case 'pillar': {
        put(c, spr('pillar' + land + vv, PROP.pillar(land, vv)), x, y);
        if (p.lit || p.glow > 0) { const g = 6 + p.glow * 6; circ(c, x, y - 38, g + 3, 'rgba(255,226,122,' + (0.18 + p.glow * 0.2) + ')'); circ(c, x, y - 38, g, 'rgba(255,226,122,' + (0.32 + p.glow * 0.4) + ')'); circ(c, x, y - 38, 3.6, '#fff6c9'); ell(c, x, y - 34.8, 9, 2.4, 'rgba(255,236,160,.45)'); }
        if (p.animal) { c.font = '600 9px Fredoka,system-ui,sans-serif'; c.textAlign = 'center'; c.strokeStyle = 'rgba(15,31,41,.85)'; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeText(p.animal, x, y - 46); c.fillStyle = p.lit ? '#ffe27a' : '#fff'; c.fillText(p.animal, x, y - 46); c.textAlign = 'left'; }
        if (p.ink > 0.02) { c.globalAlpha = p.ink; const pos = [[0, 0], [-4, 0, 4, 0], [-4, 3, 4, 3, 0, -4], [-4, -4, 4, -4, -4, 4, 4, 4]][p.n - 1]; for (let i = 0; i < pos.length; i += 2) { circ(c, x + pos[i], y - 14.5 + pos[i + 1], 4.5, 'rgba(185,140,255,.4)'); circ(c, x + pos[i], y - 14.5 + pos[i + 1], 2.4, '#f0e6ff'); } c.globalAlpha = 1; }
        return true; }
      case 'stone': {
        const calm = p.set === 9 || S && (p.set === 3 ? S.flags.mountDone : p.set === 2 ? S.flags.desertDone : S.flags.bossDead), pulse = 0.5 + Math.sin(t * (calm ? 1.5 : 4)) * 0.5, col = calm ? '#fff6c9' : PAL.res;
        circ(c, x, y - 28, 46 + pulse * 6, calm ? 'rgba(255,246,201,.12)' : 'rgba(185,140,255,.14)');
        put(c, spr('stone' + land, PROP.stone(land)), x, y);
        const vein = () => { c.beginPath(); c.moveTo(x - 1, y - 58); c.lineTo(x + 4, y - 45); c.lineTo(x - 2, y - 33); c.lineTo(x + 6, y - 13); c.moveTo(x + 4, y - 45); c.lineTo(x + 11, y - 38); c.moveTo(x - 2, y - 33); c.lineTo(x - 8, y - 26); };
        c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(30,22,64,.7)'; c.lineWidth = 3.6; vein(); c.stroke(); c.globalAlpha = 0.2 + pulse * 0.25; c.strokeStyle = col; c.lineWidth = 6.5; vein(); c.stroke(); c.globalAlpha = 0.6 + pulse * 0.4; c.lineWidth = 2; vein(); c.stroke(); c.globalAlpha = pulse * 0.8; c.strokeStyle = '#fff'; c.lineWidth = 0.7; vein(); c.stroke(); c.globalAlpha = 1;
        if (p.set !== 9) { const id = p.set === 3 ? 'mount' : p.set === 2 ? 'desert' : 'forest', have = (S && S.keys[id]) || 0, need = SEALS[id].need; for (let i = 0; i < need; i++) { const sx = x - (need - 1) * 6 + i * 12, on = have > i || calm; circ(c, sx + 0.4, y - 3.3, 4.9, 'rgba(255,255,255,.35)'); circ(c, sx, y - 4, 4.8, '#2a2546'); circ(c, sx, y - 4, 3.4, on ? '#6fe0a8' : '#191530'); if (on) circ(c, sx - 1, y - 5, 1.1, '#eafff4'); } }
        return true; }
      case 'sstone': {
        const f = S ? S.flags : {}, calm = f[p.sid + 'Done'] && !(f.stolen && !f.won), dead = f.stolen && !f.won, col = dead ? '#3b4654' : calm ? (p.sid === 'coast' ? '#74c7cc' : '#d59cff') : '#b98cff';
        put(c, spr('sstone' + land, PROP.sstone(land)), x, y); if (!dead) circ(c, x, y - 34, 20 + Math.sin(t * (calm ? 1.5 : 5)) * 3, calm ? 'rgba(255,255,255,.14)' : 'rgba(185,140,255,.2)');
        const vein = () => { c.beginPath(); c.moveTo(x - 2, y - 50); c.lineTo(x + 2, y - 36); c.lineTo(x - 4, y - 23); c.lineTo(x + 3, y - 9); c.moveTo(x + 2, y - 36); c.lineTo(x + 7, y - 31); }; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(30,22,64,.7)'; c.lineWidth = 3.8; vein(); c.stroke(); c.strokeStyle = col; c.lineWidth = 2.1; vein(); c.stroke();
        return true; }
      case 'rune': {
        const f = S ? S.flags : {}, lit = f.revealed || [f.bossDead, f.desertDone, f.coastDone, f.mountDone, f.skyDone][p.n], col = ['#7fd38a', '#ffd23e', '#74c7cc', '#eaf6ff', '#d59cff'][p.n], o = y - 23;
        put(c, spr('rune' + land + (p.n % 5), PROP.rune(land, p.n % 5)), x, y); if (lit) circ(c, x, o, 14 + Math.sin(t * 2 + p.n) * 2, 'rgba(255,255,255,.18)');
        const mark = () => { c.beginPath(); if (p.n === 0) { c.moveTo(x, o + 9); c.lineTo(x, o - 9); c.moveTo(x, o + 1); c.lineTo(x - 5, o - 4); c.moveTo(x, o + 1); c.lineTo(x + 5, o - 4); } else if (p.n === 1) { c.arc(x, o, 3.6, 0, TAU); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; c.moveTo(x + Math.cos(a) * 5.4, o + Math.sin(a) * 5.4); c.lineTo(x + Math.cos(a) * 7.8, o + Math.sin(a) * 7.8); } } else if (p.n === 2) for (const d of [-2.5, 4.5]) { c.moveTo(x - 6, o + d); c.quadraticCurveTo(x - 3, o + d - 5, x, o + d); c.quadraticCurveTo(x + 3, o + d + 5, x + 6, o + d); } else if (p.n === 3) for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(x - Math.cos(a) * 6.6, o - Math.sin(a) * 6.6); c.lineTo(x + Math.cos(a) * 6.6, o + Math.sin(a) * 6.6); } else { c.moveTo(x - 6.5, o + 4); c.quadraticCurveTo(x - 2, o - 8, x + 6.5, o - 6); c.moveTo(x - 6.5, o + 4); c.quadraticCurveTo(x, o, x + 5, o + 2); } };
        cut(c, mark, 'rgba(24,18,40,.85)', 2.6); if (lit) { c.strokeStyle = col; c.lineWidth = 1.7; mark(); c.stroke(); } return true; }
      case 'note': if (!p.tablet) return false; put(c, spr('tablet' + land, PROP.tablet(land)), x, y); return true;
      case 'tower': put(c, spr('tower' + land, PROP.tower(land)), x, y); return true;
      case 'zdoor': { // a story doorway standing alone in the open (the way into Hollow Pass): the same rock as every other cave
        if (p.look === 'cliff' && p.zone === 'vault') { // the Vault door at the standing stones: nothing there until the Stones are stolen, then a real doorway in the rock
          if (!(S && S.flags.stolen)) return true;
          const l2 = landOf(W.biome[ti(Math.floor(p.x / TILE), Math.round(p.y / TILE) - 1)]); put(c, spr('jamb' + l2, PROP.jamb(l2)), x, y);
          if (S.flags.revealed) { c.fillStyle = 'rgba(159,227,255,' + (0.28 + Math.sin(t * 3) * 0.08) + ')'; c.beginPath(); c.ellipse(x, y - 16, 9, 13, 0, 0, TAU); c.fill(); }
          else for (const [dx, dy, v] of [[-6, -3, 1], [6, -2, 3], [0, -12, 5], [-4, -20, 2], [5, -19, 0]]) { const r = spr('rock' + l2 + v, smallRock(l2, v)); c.drawImage(r.cv, x + dx - r.ax, y + dy - r.ay, r.w, r.h); }
          return true; }
        if (!p.crag || p.look !== 'cliff') return false;
        const s = spr('cave' + land + 0, PROP.cave(land, 0)), z = 1.3; shadow(c, x, y + 6, 50, 11, 0.26); c.drawImage(s.cv, x - s.ax * z, y + 6 - s.ay * z, s.w * z, s.h * z);
        const open = S && (p.zone === 'vault' ? S.flags.revealed : S.flags[p.need] || !p.need);
        if (!open) { // a fresh rockfall chokes the mouth
          for (const [dx, dy, v, big] of [[-9, -16, 1, 1], [8, -12, 3, 1], [0, -2, 5, 1], [-12, 2, 0, 0], [12, 3, 2, 0], [2, 6, 4, 0], [-3, -24, 3, 0]]) { const r = big ? spr('wall' + land + v, bigRock(land, v)) : spr('rock' + land + v, smallRock(land, v)), k = big ? 0.62 : 1; c.drawImage(r.cv, x + dx - r.ax * k, y + dy - r.ay * k, r.w * k, r.h * k); }
        }
        return true; }
      case 'cave': {
        if (p.buried && !(S && S.flags.tombDug)) return false;
        if (p.cliff) { const l2 = landOf(W.biome[ti(Math.floor(p.x / TILE), Math.round(p.y / TILE) - 1)]); put(c, spr('jamb' + l2, PROP.jamb(l2)), x, y); return true; }
        if (p.sea) { const s = spr('cavesea', PROP.cave('coast', 7)), z = 1.75; c.drawImage(s.cv, x - s.ax * z, y + 6 - s.ay * z, s.w * z, s.h * z); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2.4; c.lineCap = 'round'; for (const sx of [-72, -50, 52, 76]) { c.beginPath(); c.ellipse(x + sx, y + 26, 13 + Math.sin(t * 2 + sx) * 2.5, 5, 0, Math.PI * 1.05, TAU * 0.98); c.stroke(); } return true; }
        put(c, spr('cave' + land + (vv & 1), PROP.cave(land, vv & 1)), x, y); return true; }
      case 'horn': RA.inner(c, p); put(c, spr('base' + land + 1, PROP.base(land, 1)), x, y); return true;
      case 'altar': {
        const n = S ? (S.frags || 0) : 0, has = S && S.tools.dawn; put(c, spr('altar' + land, PROP.altar(land)), x, y);
        for (let i = 0; i < 5; i++) { const sx = x - 18 + i * 9; ell(c, sx, y - 19.6, 3.6, 2.4, 'rgba(255,255,255,.4)'); ell(c, sx, y - 20.2, 3.5, 2.3, '#241d44'); if (i < n) { ell(c, sx, y - 20.4, 2.6, 1.8, '#ffd9a0'); circ(c, sx - 0.6, y - 20.9, 0.7, '#fff'); } }
        if (n >= 5 && !has) { circ(c, x, y - 44, 16 + Math.sin(t * 3) * 3, 'rgba(255,200,120,.3)'); poly(c, [x - 3, y - 26, x, y - 62, x + 3, y - 26], '#ffcf8a'); rrect(c, x - 7, y - 28, 14, 3, 1, '#ffe9c4'); } return true; }
      case 'lever': put(c, spr('base' + land + 1, PROP.base(land, 1)), x, y); line(c, x, y - 7, x + 6, y - 20, '#4a2f38', 4); line(c, x - 0.5, y - 7.4, x + 5.4, y - 20.4, '#9a6a44', 2); circ(c, x + 6, y - 21, 3.8, '#a8322a'); circ(c, x + 5.4, y - 21.6, 2.9, '#e8503a'); circ(c, x + 4.6, y - 22.6, 1.1, '#ffb0a0'); return true;
      case 'icicle': {
        put(c, spr('base' + land + 2, PROP.base(land, 2)), x, y); if (p.gone) return true;
        poly(c, [x - 8, y - 44, x + 8, y - 44, x + 3, y - 22, x, y - 5], '#8fbfe0'); poly(c, [x - 8, y - 44, x + 2, y - 44, x + 0.6, y - 20, x, y - 5], '#cdeaf8'); poly(c, [x - 6.4, y - 44, x - 2.8, y - 44, x - 1.2, y - 18], '#ffffff'); poly(c, [x + 5, y - 44, x + 10, y - 44, x + 7.4, y - 30], '#a9d2ea'); poly(c, [x - 10.5, y - 44, x - 6, y - 44, x - 8.6, y - 33], '#e6f6fd');
        put(c, spr('hook' + land, PROP.hook(land)), x, y - 43); return true; }
    }
    return false;
  };
  /** Sockets and pressure plates: flat dressed stone let into the floor. */
  const flat = {
    socket: () => ({ w: 34, h: 34, ax: 17, ay: 17, land: 'stone', seed: 1, bodies: [], shadow: 0, after: (c) => {
      const q = (k) => { const j = Math.round(k * 127) * 3, L = LAND.stone.r; return 'rgb(' + L[j] + ',' + L[j + 1] + ',' + L[j + 2] + ')'; };
      rrect(c, -15, -15, 30, 30, 3, q(0.2)); for (let k = 0; k < 4; k++) { c.save(); c.rotate(k * Math.PI / 2); poly(c, [-14.4, -14.4, 14.4, -14.4, 10.4, -10.4, -10.4, -10.4], q([0.8, 0.42, 0.55, 0.68][k])); line(c, -3 + k, -14, -2.6 + k, -10.8, 'rgba(45,40,90,.5)', 0.8); c.restore(); }
      rrect(c, -10.6, -10.6, 21.2, 21.2, 1.5, q(0.1)); rrect(c, -9.4, -8.2, 19.4, 18.2, 1.2, q(0.36)); c.fillStyle = 'rgba(30,24,70,.4)'; c.fillRect(-9.4, -8.2, 19.4, 3); c.fillRect(-9.4, -8.2, 2.6, 18.2); line(c, -8, 9.4, 9.4, 9.4, q(0.75), 0.9);
      cut(c, () => { c.beginPath(); c.arc(0.4, 1.2, 5.6, 0.6, TAU - 0.1); }, q(0.05), 1.9);
      ell(c, -12.6, 12.4, 2.6, 1.6, '#46933a'); ell(c, -13, 11.8, 1.3, 0.8, '#9ad650'); ell(c, 13, -12.6, 2, 1.3, '#6fba42'); } }),
    plate: (dn) => () => ({ w: 36, h: 32, ax: 18, ay: 15, land: 'stone', seed: 1, bodies: [], shadow: 0, after: (c) => {
      const q = (k) => { const j = Math.round(k * 127) * 3, L = LAND.stone.r; return 'rgb(' + L[j] + ',' + L[j + 1] + ',' + L[j + 2] + ')'; }, d = dn ? 2 : -1.4;
      rrect(c, -15, -13, 30, 26, 4, q(0.28)); rrect(c, -15, -13, 29, 25, 4, q(0.62)); rrect(c, -13, -11, 27, 23.4, 3, '#1d1836');
      if (!dn) rrect(c, -12, -9, 24, 20, 2.6, q(0.16)); rrect(c, -12, -11 + d + 1, 24, 19, 2.6, dn ? '#f2c65a' : q(0.68)); rrect(c, -12, -11 + d + 1, 24, 2, 1, dn ? '#fff0b8' : q(0.98)); c.fillStyle = dn ? '#fff0b8' : q(0.86); c.fillRect(-12, -9 + d, 1.5, 15); c.fillStyle = dn ? '#c08a30' : q(0.4); c.fillRect(10.5, -8 + d, 1.5, 15);
      cut(c, () => { c.beginPath(); c.moveTo(-5.4, 1.4 + d); c.lineTo(0, -4.2 + d); c.lineTo(5.4, 1.4 + d); c.moveTo(-5.4, 5.4 + d); c.lineTo(0, -0.2 + d); c.lineTo(5.4, 5.4 + d); }, dn ? '#8a5a1c' : q(0.12), 1.5); if (!dn) { line(c, 7, -8, 9.6, -4.6, 'rgba(45,40,90,.5)', 0.8); ell(c, -13, 11.4, 2.4, 1.4, '#46933a'); ell(c, -13.4, 11, 1.1, 0.7, '#9ad650'); } } }),
  };

  // ---------- Cliffs, mesas and mountains, painted into the ground chunks ----------
  const N2 = 64, tcv = document.createElement('canvas'); tcv.width = tcv.height = N2; const tcx = tcv.getContext('2d', { willReadFrequently: true }); let tim = null;
  const vT = new Float32Array(N2 * N2), vE = new Float32Array(N2 * N2), vA = new Float32Array(N2 * N2), vB = new Float32Array(N2 * N2), vH = new Float32Array(N2 * N2);
  /** Split a tile's worth of the world into flat facets. vT: the facet's tone, vE: distance to its edge, vA: > 0 if that edge faces down-right, vB: how far it faces up. */
  const facets = (px, py, cw, ch, sd, tone) => {
    const S0 = [], a0 = Math.floor(px / cw) - 2, a1 = Math.floor((px + 32) / cw) + 2, b0 = Math.floor(py / ch) - 2, b1 = Math.floor((py + 32) / ch) + 2, k0 = (cw + ch) / 2;
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const u = (a + 0.5 + (hash2(a, b, sd) - 0.5) * 0.86) * cw, v = (b + 0.5 + (hash2(a, b, sd + 1) - 0.5) * 0.86) * ch; S0.push([u / cw, v / ch, tone(u, v, hash2(a, b, sd + 2), hash2(a, b, sd + 3)), hash2(a, b, sd + 4)]); }
    for (let by = 0; by < N2; by += 8) for (let bx = 0; bx < N2; bx += 8) {
      const cu = (px + (bx + 4) / 2) / cw, cv = (py + (by + 4) / 2) / ch, rad = Math.hypot(2 / cw, 2 / ch); let m1 = 1e9, m2 = 1e9;
      for (const s of S0) { const d = Math.hypot(s[0] - cu, s[1] - cv); if (d < m1) { m2 = m1; m1 = d; } else if (d < m2) m2 = d; }
      const C = S0.filter((s) => Math.hypot(s[0] - cu, s[1] - cv) < m2 + rad * 2);
      for (let j = by; j < by + 8; j++) for (let i = bx; i < bx + 8; i++) {
        const u = (px + (i + 0.5) / 2) / cw, v = (py + (j + 0.5) / 2) / ch; let d1 = 1e9, d2 = 1e9, s1 = null, s2 = null;
        for (const s of C) { const dx = s[0] - u, dy = s[1] - v, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; s2 = s1; d1 = d; s1 = s; } else if (d < d2) { d2 = d; s2 = s; } }
        const q = j * N2 + i, ex = (s2[0] - s1[0]) * ch, ey = (s2[1] - s1[1]) * cw, el = Math.hypot(ex, ey) || 1; // an edge's normal, back in world units
        vT[q] = s1[2]; vH[q] = s1[3]; vE[q] = (d2 - d1) / (2 * Math.hypot(s2[0] - s1[0], s2[1] - s1[1])) * k0; vA[q] = (ex * 0.6 + ey * 0.8) / el; vB[q] = -ey / el;
      }
    }
  };
  const field = (px, py, st, fn) => { // smooth noise, sampled coarsely and blended in between
    const n = 32 / st + 1, g = new Float32Array(n * n); for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) g[b * n + a] = fn(px + a * st, py + b * st);
    return (i, j) => { const x = (i + 0.5) / 2 / st, y = (j + 0.5) / 2 / st, a = Math.floor(x), b = Math.floor(y), fx = x - a, fy = y - b, o = b * n + a; return (g[o] * (1 - fx) + g[o + 1] * fx) * (1 - fy) + (g[o + n] * (1 - fx) + g[o + n + 1] * fx) * fy; };
  };
  const row = (px, fn) => { const r = new Float32Array(N2); for (let i = 0; i < N2; i++) r[i] = fn(px + (i + 0.5) / 2); return r; };
  const isRock = (x, y) => gAt(x, y) === G.CLIFF, isWater = (g) => g === G.SHALLOW || g === G.DEEP || g === G.SEA || g === G.TIDE;
  const at = (x, y) => (inMap(x, y) ? W.biome[ti(x, y)] : B.GRASS);
  const buttress = (u, r) => { const w = 44, k = Math.floor(u / w + (hash2(Math.floor(u / w), r, 201) - 0.5) * 0.001), a = u / w - k, c0 = hash2(k, r, 202) * 0.3 + 0.12, c1 = 0.62 + hash2(k, r, 203) * 0.25; return a < c0 ? 0.13 : a > c1 ? -0.17 : 0.01; }; // the wall bulges and falls back in long waves
  const STYLE = { stone: [11, 13], sand: [19, 7], wet: [13, 12], deep: [13, 12], snow: [9.5, 17], coast: [16, 8.5], pass: [14, 10], ash: [10, 14] };
  /** The colour of the ground on top of a cliff, as levels.js tints it for its height. */
  const topColor = (x, y) => { const g = gAt(x, y), a = rgb(landColor(x, y)), L = lvOf(x, y), t = g === G.SAND ? [255, 244, 205, 0.2] : g === G.MARSH ? [200, 232, 160, 0.22] : g === G.SNOW ? [255, 255, 255, 0.35] : g === G.FOREST ? [150, 215, 120, 0.2] : [252, 250, 150, 0.17], k = L > 0 ? t[3] + (g === G.SNOW ? 0.15 : g === G.GRASS ? 0.08 : 0.1) * L : 0; return a.map((v, i) => lerp(v, t[i], k)); };
  const groundTone = (x, y) => { const g = gAt(x, y); return g === G.STONE ? PAL.stone : g === G.CAMP ? PAL.camp : g === G.PATH ? PAL.path[at(x, y)] : landColor(x, y); };
  const hardEdge = (g) => isWater(g) || g >= 14 || g === G.PLANK || g === G.CHASM; // no worn edge where something other than open ground lies beside the rock
  const blit = (c, px, py) => { tcx.putImageData(tim, 0, 0); c.drawImage(tcv, px, py, 32, 32); };
  const paintFace = (c, x, y, px, py, land, mesa) => {
    if (!tim) tim = tcx.createImageData(N2, N2);
    const D = tim.data, K = LAND[land], [cw, ch] = STYLE[land], L = K.r, A = K.alt, sd = 210, solidW = mesa ? isRock(x - 1, y) : faceAt(x - 1, y) || lvOf(x - 1, y) > lvOf(x, y) || isRock(x - 1, y), solidE = mesa ? isRock(x + 1, y) : faceAt(x + 1, y) || lvOf(x + 1, y) > lvOf(x, y) || isRock(x + 1, y);
    { const e = !solidE && inMap(x + 1, y) ? [x + 1, y] : !solidW && inMap(x - 1, y) ? [x - 1, y] : [x, mesa && inMap(x, y + 1) ? y + 1 : y]; c.fillStyle = groundTone(...e); } c.fillRect(px, py, TILE, TILE);
    facets(px, py, cw, ch, sd, (u, v, h1) => { const w = v - py; return 0.5 + buttress(u, y) + (h1 - 0.5) * 0.3 + (w < 13 ? 0.07 : w > 24 ? -0.07 : 0); });
    const n1 = field(px, py, 4, (u, v) => vnoise(u * 0.19, v * 0.22, 221)), warp = row(px, (u) => (vnoise(u * 0.05, y, 222) - 0.5) * 7 + (vnoise(u * 0.17, y, 223) - 0.5) * 2.4), strata = K.strata, turf = !mesa && land !== 'sand' && land !== 'coast', snowy = land === 'snow';
    // where the top ends and the rock begins: turf and snow hang over raggedly, bare stone breaks in ledges
    const lip = row(px, (u) => (turf ? 5.2 + vnoise(u * 0.11, y, 224) * 4.5 + vnoise(u * 0.5, y, 225) * 2.4 : 4.4 + (Math.round(vnoise(u * 0.13, y, 226) * 4) / 4) * 3.2) + (snowy ? 0.8 : 0));
    const drip = row(px, (u) => Math.pow(vnoise(u * 0.36, y, 227), 3) * (land === 'wet' || land === 'deep' ? 26 : snowy ? 9 : turf ? 11 : 0)), rub = row(px, (u) => 34 - Math.max(0, vnoise(u * 0.045, y, 228) - 0.38) * 21 - vnoise(u * 0.4, y, 229) * 2.4), hL = hardEdge(gAt(x - 1, y)) ? 0 : 1, hR = hardEdge(gAt(x + 1, y)) ? 0 : 1, wobL = row(py, (v) => hL * (0.4 + vnoise(v * 0.3, x, 230) * 2.2)), wobR = row(py, (v) => hR * (0.4 + vnoise(v * 0.3, x, 231) * 2.4));
    const top = mesa ? null : topColor(x, y - 1), cvr = K.cover, tone = (s, R) => clamp(Math.round(s * 127), 0, 127) * 3;
    for (let j = 0; j < N2; j++) for (let i = 0; i < N2; i++) {
      const q = j * N2 + i, o = q * 4, v = (j + 0.5) / 2, a = (i + 0.5) / 2; D[o + 3] = 255;
      if ((!solidW && a < wobL[j]) || (!solidE && 32 - a < wobR[j])) { D[o + 3] = 0; continue; }
      const lp = lip[i], below = v - lp; let s, R = L, r2 = 0;
      if (below < 0) { // the top itself
        if (mesa) { s = (snowy ? 0.86 : 0.76) + (n1(i, j) - 0.5) * 0.1; R = snowy ? SNOWR : L; if (below > -1.5) s = 1; }
        else if (turf && !snowy) { const k = below > -1.3 ? 0.66 : below > -3 ? 0.88 : 1 + (hash2(i >> 2, j >> 2, y) < 0.2 ? 0.025 : 0), lt = below < -3 && below > -5.5 && hash2(Math.floor((px + a) / 2.2), y, 233) < 0.45 ? 1.06 : k; D[o] = Math.min(255, top[0] * lt); D[o + 1] = Math.min(255, top[1] * lt); D[o + 2] = Math.min(255, top[2] * lt * (lt < 0.9 ? 1.1 : 1)); continue; }
        else if (snowy) { R = SNOWR; s = below > -1.6 ? 0.42 : below > -3 ? 0.7 : 0.97; }
        else { if (below > -1.6) s = 0.98; else { D[o] = top[0]; D[o + 1] = top[1]; D[o + 2] = top[2]; continue; } }
      } else if (below < drip[i] - 2.4) { R = cvr; const e = drip[i] - 2.4 - below; s = snowy ? (e < 1 ? 0.35 : 0.62) : (e < 1.2 ? 0.14 : 0.3 + (hash2(i >> 1, j >> 1, 3) - 0.5) * 0.3) + (a % 7 < 2 ? 0.12 : 0); }
      else {
        s = vT[q] + (Math.round(n1(i, j) * 4) / 4 - 0.5) * 0.1; const e = vE[q];
        if (strata) { const yy = (v + warp[i]) / strata, k = Math.floor(yy), fr = yy - k, hb = hash2(k + 50, 7, 240); s += (hb - 0.5) * 0.2; if (hb > 0.6) r2 = 0.8; if (fr < 0.16) s -= 0.2; else if (fr > 0.82) s += 0.12; if (e < 0.55 && Math.abs(vB[q]) < 0.75) s += vA[q] > 0 ? -0.24 : 0.1; }
        else { if (vH[q] > 0.68) r2 = 0.7; if (vA[q] > 0) { if (e < 0.75) s -= 0.3; else if (e < 1.7) s -= 0.07; } else if (e < 1.05) s += 0.2 * (vB[q] > 0.3 || vH[q] > 0.4 ? 1 : 0.3); }
        const hs = hash2((px * 2 + i) >> 1, (py * 2 + j) >> 1, 241); if (hs < 0.025) s -= 0.12; else if (hs > 0.98) s += 0.09; if (K.pits && n1((i * 1.7) % 62, (j * 2.3) % 62) < 0.25) s -= 0.1;
        // moss or snow lodged on the ledges
        if (!strata && vB[q] > 0.55 && vA[q] < 0 && e < (snowy ? 2.3 : 2) && vH[q] > (snowy ? 0.36 : land === 'stone' ? 0.72 : 0.45) && v < 27) { R = cvr; r2 = 0; s = snowy ? 0.88 - e * 0.12 : 0.62 - e * 0.18 + (hash2(i >> 1, j >> 1, 5) - 0.5) * 0.25; }
        if (below < 4.5) s -= 0.26 * (1 - below / 4.5); // the lip's shadow
        // broken stone heaped along the foot
        if (v > rub[i]) { const w = 4.6, ru = (px + a) / w, rv = (v - rub[i]) / 3.6, rk = Math.floor(ru + (Math.floor(rv) % 2) * 0.5), fu = ru + (Math.floor(rv) % 2) * 0.5 - rk, fv = rv - Math.floor(rv), ht = hash2(rk, Math.floor(rv) + y * 5, 242); R = L; r2 = ht > 0.6 ? 0.7 : 0; s = 0.42 + ht * 0.2 + (fu + fv < 0.75 ? 0.2 : fu + fv > 1.35 ? -0.2 : 0); if (fu < 0.1 || fv < 0.14 * (1 + ht)) s = 0.12; }
        else if (rub[i] - v < 2.6) s -= 0.12;
        if (!solidW) { const d = a - wobL[j]; if (d < 3) s = Math.max(s + 0.26, 0.74); }
        if (!solidE) { const d = 32 - a - wobR[j]; if (d < 5.5) s = Math.min(s - 0.26, 0.24); }
        s -= v > 21 ? 0.17 * (v - 21) / 11 : 0;
      }
      const k = tone(s); D[o] = r2 ? lerp(R[k], A[k], r2) : R[k]; D[o + 1] = r2 ? lerp(R[k + 1], A[k + 1], r2) : R[k + 1]; D[o + 2] = r2 ? lerp(R[k + 2], A[k + 2], r2) : R[k + 2];
    }
    blit(c, px, py);
    // small things on the wall
    const h = hash2(x, y, 250), h2 = hash2(x, y, 251);
    c.save(); c.beginPath(); c.rect(px, py - 3, 32.4, 35.4); c.clip();
    if (turf && !snowy) { for (let k = 0; k < 9; k++) { const u = px + 1.5 + k * 3.6 + hash2(x * 9 + k, y, 252) * 2, yy = py + lip[clamp(Math.floor((u - px) * 2), 0, 63)], l = 2.4 + hash2(x * 9 + k, y, 253) * 3; c.fillStyle = 'rgb(' + top.map((v, i) => Math.round(v * (k % 3 === 0 ? 0.66 : k % 3 === 1 ? 0.88 : i === 2 ? 1 : 1.1))).join(',') + ')'; c.beginPath(); c.moveTo(u - 1.3, yy - 1.6); c.quadraticCurveTo(u - 0.6, yy + l * 0.6, u + 0.6 + h * 1.4, yy + l); c.quadraticCurveTo(u + 0.9, yy + l * 0.3, u + 1.3, yy - 1.6); c.fill(); }
      if (h < 0.3) { const u = px + 6 + h2 * 18; c.strokeStyle = 'rgba(74,47,56,.8)'; c.lineWidth = 1.1; c.lineCap = 'round'; for (const [d, l] of [[0, 9], [2.6, 6]]) { c.beginPath(); c.moveTo(u + d, py + 8); c.bezierCurveTo(u + d + 2.4, py + 11, u + d - 1.6, py + 12 + l * 0.4, u + d + 1.2, py + 9 + l); c.stroke(); } } }
    if (snowy) for (let k = 0; k < 6; k++) { const u = px + 2 + k * 5.2 + hash2(x * 7 + k, y, 254) * 3, l = Math.pow(hash2(x * 7 + k, y, 255), 2) * 10; if (l < 2) continue; const yy = py + lip[clamp(Math.floor((u - px) * 2), 0, 63)] - 0.6; poly(c, [u - 1.2, yy, u + 1.2, yy, u + 0.1, yy + l], '#a9cbea'); poly(c, [u - 1.2, yy, u + 0.1, yy, u, yy + l], '#f4fbff'); }
    if (land === 'coast' && h < 0.5) for (let k = 0; k < 5; k++) { const u = px + 3 + hash2(x + k, y, 256) * 26, yy = py + 22 + hash2(x + k, y, 257) * 7; circ(c, u, yy, 1.1, '#6b6156'); circ(c, u - 0.2, yy - 0.2, 0.85, '#f0eadb'); }
    c.restore();
  };
  /** Mountains from above: a mesh of real slopes, each triangle lit by the way it leans. Snow or moss lies where it is not too steep. */
  const HM = (u, v) => { const a = 1 - Math.abs(2 * vnoise(u / 104, v / 86, 261) - 1), b = 1 - Math.abs(2 * vnoise(u / 47 + 9, v / 41, 262) - 1); return a * a * 40 + b * 15 + vnoise(u / 17, v / 17, 263) * 7; };
  const mesh = (c, px, py, land) => {
    const K = LAND[land], gw = 21, gh = 17, snowy = land === 'snow', V = {}, vert = (a, b) => V[a + ',' + b] || (V[a + ',' + b] = (() => { const u = (a + (hash2(a, b, 310) - 0.5) * 0.8) * gw, v = (b + (hash2(a, b, 311) - 0.5) * 0.8) * gh; return [u, v, HM(u, v)]; })());
    const col = (s, L) => { const j = clamp(Math.round(s * 127), 0, 127) * 3; return 'rgb(' + L[j] + ',' + L[j + 1] + ',' + L[j + 2] + ')'; };
    c.lineJoin = 'round';
    const tri = (A, Bq, C, h) => {
      const ax = Bq[0] - A[0], ay = Bq[1] - A[1], az = Bq[2] - A[2], bx = C[0] - A[0], by = C[1] - A[1], bz = C[2] - A[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; } const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const d = nx * -0.6 + ny * -0.5 + nz * 0.62, s = 0.1 + 0.86 * Math.max(0, d) + (h - 0.5) * 0.08, cover = snowy ? nz + (h - 0.5) * 0.3 > 0.63 : nz > 0.82 && vnoise(A[0] / 60, A[1] / 50, 312) > 0.54;
      const mx = (a, b, t) => { const j = clamp(Math.round(s * 127), 0, 127) * 3; return 'rgb(' + [0, 1, 2].map((q) => Math.round(lerp(a[j + q], b[j + q], t))).join(',') + ')'; }, f = !cover ? col(s, h > 0.6 ? K.alt : K.r) : snowy ? col(0.3 + s * 0.8, K.cover) : mx(K.r, BOGMOSS, 0.32 + h * 0.3); /* thin moss: the stone still shows through */ c.fillStyle = f; c.strokeStyle = f; c.lineWidth = 0.7; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(Bq[0], Bq[1]); c.lineTo(C[0], C[1]); c.closePath(); c.fill(); c.stroke(); return s;
    };
    const ridges = [];
    for (let b = Math.floor(py / gh) - 1; b <= Math.floor((py + 32) / gh) + 1; b++) for (let a = Math.floor(px / gw) - 1; a <= Math.floor((px + 32) / gw) + 1; a++) {
      const A = vert(a, b), Bq = vert(a + 1, b), C = vert(a, b + 1), E = vert(a + 1, b + 1), h = hash2(a, b, 313), h2 = hash2(a, b, 314);
      if (Math.abs(A[2] - E[2]) < Math.abs(Bq[2] - C[2])) { const s1 = tri(A, C, E, h), s2 = tri(A, Bq, E, h2); if (Math.abs(s1 - s2) > 0.2) ridges.push([A, E]); } else { const s1 = tri(A, Bq, C, h), s2 = tri(Bq, E, C, h2); if (s1 - s2 > 0.16) ridges.push([Bq, C]); }
    }
    for (const [A, E] of ridges) line(c, A[0], A[1], E[0], E[1], snowy ? 'rgba(255,255,255,.75)' : 'rgba(255,248,236,.4)', 0.9);
  };
  /** The top of a mesa or a mountain, seen from above. */
  const TER = (u, v) => (vnoise(u / 150, v / 105, 263) * 0.84 + vnoise(u / 44, v / 36, 264) * 0.16) * 4.6;
  const paintCap = (c, x, y, px, py, land) => {
    if (!tim) tim = tcx.createImageData(N2, N2);
    const D = tim.data, K = LAND[land], L = K.r, A = K.alt, snowy = land === 'snow', flatTop = land === 'sand' || land === 'pass';
    const oN = !isRock(x, y - 1), oS = !isRock(x, y + 1), oW = !isRock(x - 1, y), oE = !isRock(x + 1, y), any = oN || oW || oE;
    if (any) { { const o = [[oE, x + 1, y], [oW, x - 1, y], [oN, x, y - 1]].find((e) => e[0] && inMap(e[1], e[2]) && !hardEdge(gAt(e[1], e[2]))) || [0, x, y]; c.fillStyle = groundTone(o[1], o[2]); } c.fillRect(px, py, TILE + 0.5, TILE + 0.5); if (oE && !hardEdge(gAt(x + 1, y))) lvShade(c, () => c.fillRect(px + 24, py, 8.5, TILE + 0.5), 0.8); }
    let M = null;
    if (flatTop) facets(px, py, 34, 25, 270, (u, v, h1) => 0.72 + (h1 - 0.5) * 0.09);
    else if (!any) { c.save(); c.beginPath(); c.rect(px, py, 32.5, 32.5); c.clip(); mesh(c, px, py, land); if (hash2(x, y, 315) < 0.3) { const u = px + hash2(x, y, 316) * 24, v = py + hash2(x, y, 317) * 22; line(c, u, v, u + 5, v + 7, 'rgba(' + K.sh + ',.35)', 0.9); line(c, u + 5, v + 7, u + 4, v + 12, 'rgba(' + K.sh + ',.35)', 0.8); } c.restore(); return; }
    else { tcx.setTransform(2, 0, 0, 2, -px * 2, -py * 2); mesh(tcx, px, py, land); tcx.setTransform(1, 0, 0, 1, 0, 0); M = tcx.getImageData(0, 0, N2, N2).data; }
    const T = field(px, py, 4, (u, v) => TER(u, v)), T0 = field(px, py - 4.5, 4, (u, v) => TER(u, v)), T1 = field(px - 1, py - 1, 4, (u, v) => TER(u, v)), P0 = field(px, py, 4, (u, v) => vnoise(u / 27, v / 19, 265)), n1 = field(px, py, 4, (u, v) => vnoise(u * 0.2, v * 0.23, 266));
    const wob = field(px, py, 4, (u, v) => vnoise(u * 0.28, v * 0.28, 267) * 2.6), wW = oW && !hardEdge(gAt(x - 1, y)), wE = oE && !hardEdge(gAt(x + 1, y)), wN = oN && !hardEdge(gAt(x, y - 1)), RR = 9;
    for (let j = 0; j < N2; j++) for (let i = 0; i < N2; i++) {
      const q = j * N2 + i, o = q * 4, v = (j + 0.5) / 2, a = (i + 0.5) / 2; D[o + 3] = 255; let dW = oW ? a : 99, dE = oE ? 32 - a : 99, dN = oN ? v : 99;
      if (any) { // the outline wavers and the corners are worn round
        const wb = wob(i, j); let cut0 = false;
        if (oN && oW && wN && wW) { const d = RR - Math.hypot(Math.max(0, RR - a), Math.max(0, RR - v)); if (a < RR && v < RR) { dW = Math.min(dW, d); dN = Math.min(dN, d); } } else if (oN && oE && wN && wE && 32 - a < RR && v < RR) { const d = RR - Math.hypot(RR - 32 + a, RR - v); dE = Math.min(dE, d); dN = Math.min(dN, d); }
        if (wW) { dW -= wb; cut0 = cut0 || dW < 0; } if (wE) { dE -= wb; cut0 = cut0 || dE < 0; } if (wN) { dN -= wb * 0.8; cut0 = cut0 || dN < 0; }
        if (cut0) { D[o + 3] = 0; continue; }
      }
      if (M && dE >= 6.5 && dW >= 3.2 && dN >= 2.4) { D[o] = M[o]; D[o + 1] = M[o + 1]; D[o + 2] = M[o + 2]; continue; }
      let s = vT[q] + (Math.round(n1(i, j) * 4) / 4 - 0.5) * 0.07, R = L, r2 = vH[q] > 0.66 ? 0.5 : 0; const e = vE[q];
      if (flatTop) { // terraces: each step down shows a thin shaded face under a bright edge
        const l0 = Math.floor(T(i, j)), lu = Math.floor(T0(i, j)), l1 = Math.floor(T1(i, j)); s += (l0 - 2) * 0.055;
        if (lu > l0) s = (Math.floor(T(i, j) * 40) % 2 ? 0.44 : 0.36) + (hash2((px * 2 + i) >> 3, l0, 268) - 0.5) * 0.14; else if (l1 < l0) s += 0.07; else if (l1 > l0) s -= 0.05;
        else if (vH[q] > 0.55 && e < 0.5) s -= vA[q] > 0 ? 0.24 : -0.09;
        else if (P0(i, j) > 0.7) { R = land === 'sand' ? SANDR : BOGMOSS; s = land === 'sand' ? 0.8 + (n1(i, j) - 0.5) * 0.1 : 0.42 + (Math.round(vnoise((px + a) * 0.8, (py + v) * 0.9, 269) * 3) / 3 - 0.5) * 0.35; r2 = 0; }
      }
      const hs = hash2((px * 2 + i) >> 1, (py * 2 + j) >> 1, 241); if (hs < 0.012) s -= 0.12; else if (hs > 0.99) s += 0.08;
      if (dE < 6.5) { R = dE < 6 ? L : R; s = dE > 5.4 ? 0.9 : 0.2 + (hash2(Math.floor((py + v) / 5.5), x, 271) - 0.5) * 0.2 - (Math.floor((py + v) * 2) % 11 === 0 ? 0.12 : 0); }
      else if (dW < 3.2 || dN < 2.4) { R = snowy ? SNOWR : L; s = 0.98; } else if (dW < 4.4) s -= 0.1;
      const k = clamp(Math.round(s * 127), 0, 127) * 3; D[o] = r2 ? lerp(R[k], A[k], r2) : R[k]; D[o + 1] = r2 ? lerp(R[k + 1], A[k + 1], r2) : R[k + 1]; D[o + 2] = r2 ? lerp(R[k + 2], A[k + 2], r2) : R[k + 2];
    }
    blit(c, px, py);
  };
  const paintStairs = (c, x, y, px, py, land) => { // worn steps of laid slabs between two kerbs
    const K = LAND[land], q = (k, L = K.r) => { const j = Math.round(clamp(k, 0, 1) * 127) * 3; return 'rgb(' + L[j] + ',' + L[j + 1] + ',' + L[j + 2] + ')'; }, L0 = stepAt(x - 1, y) !== 1, R0 = stepAt(x + 1, y) !== 1;
    c.fillStyle = q(0.2); c.fillRect(px, py - 0.5, TILE + 0.5, 33);
    for (let k = 0; k < 5; k++) {
      const yy = py + k * 6.4; c.fillStyle = q(0.2 - k * 0.02); c.fillRect(px, yy + 3.6, TILE + 0.5, 3); c.fillStyle = q(0.34); c.fillRect(px, yy + 5.4, TILE + 0.5, 1);
      let u = px - hash2(x, y * 5 + k, 280) * 14; while (u < px + 32) { const w = 19 + hash2(Math.floor(u), k, 281) * 12, a = Math.max(px, u), b = Math.min(px + 32.5, u + w - 0.5), t = 0.8 + (hash2(Math.floor(u), k, 282) - 0.5) * 0.14 - k * 0.02; if (b > a) { c.fillStyle = q(t); c.fillRect(a, yy, b - a, 4.1); c.fillStyle = q(t + 0.18); c.fillRect(a, yy, b - a, 1); c.fillStyle = q(t - 0.2); c.fillRect(a, yy + 3.4, b - a, 0.9); if (hash2(Math.floor(u), k, 283) < 0.35) poly(c, [b - 3, yy + 4.4, b - 1.2, yy + 2, b, yy + 4.4], q(0.3)); } u += w; }
      if (K.cover && land !== 'coast' && hash2(x, y * 5 + k, 284) < (land === 'snow' ? 0.8 : 0.4)) { const u0 = px + 5 + hash2(x, y * 5 + k, 285) * 20; ell(c, u0, yy + 1.6, land === 'snow' ? 6 : 3, 1.5, q(land === 'snow' ? 0.95 : 0.45, K.cover)); ell(c, u0 - 0.8, yy + 1.1, land === 'snow' ? 4 : 1.6, 0.7, q(land === 'snow' ? 1 : 0.8, K.cover)); }
    }
    const kerb = (kx, dark) => { for (let k = 0; k < 4; k++) { const yy = py - 2 + k * 8.6, h = 8.2; rrect(c, kx, yy, 5.4, h + 1, 1, q(0.08)); rrect(c, kx, yy, 5.2, h, 1, q(dark ? 0.34 : 0.7)); rrect(c, kx, yy, 5.2, 3.2, 1, q(dark ? 0.7 : 0.96)); if (land === 'snow') rrect(c, kx, yy - 0.6, 5.2, 2.4, 1, '#fff'); } };
    if (L0) kerb(px, false); if (R0) kerb(px + 26.9, true);
  };
  /** Stone that has come down from the wall, and what has gathered against its foot. */
  const scree = (c, x, y, px, py, land) => {
    const K = LAND[land], g = gAt(x, y); if (isWater(g) || g === G.PLANK || g === G.CHASM || isRock(x, y)) return;
    const gr = c.createLinearGradient(0, py, 0, py + 7); gr.addColorStop(0, 'rgba(' + K.sh + ',.34)'); gr.addColorStop(1, 'rgba(' + K.sh + ',0)'); c.fillStyle = gr; c.fillRect(px, py, TILE + 0.5, 7);
    const n = Math.floor(hash2(x, y, 290) * 5); if (K.bank && hash2(x, y, 291) < 0.3) { c.save(); c.beginPath(); c.rect(px, py - 3, 32, 12); c.clip(); bank(c, px + 1 + hash2(x, y, 292) * 6, px + 14 + hash2(x, y, 293) * 17, py + 3.4, 2.6 + hash2(x, y, 298) * 2, K.bank, x * 7 + y); c.restore(); }
    for (let k = 0; k < n; k++) { const h = hash2(x * 11 + k, y, 294); pebble(c, px + 4 + hash2(x * 11 + k, y, 295) * 24, py + 1.5 + h * h * 8, 1.3 + (1 - h) * 2.3, land); }
    if (K.tuft && (g === G.GRASS || g === G.FOREST || g === G.MARSH || g === G.SAND)) for (let k = 0; k < 2; k++) if (hash2(x * 5 + k, y, 296) < 0.55) tuft(c, px + 5 + hash2(x * 5 + k, y, 297) * 22, py + 3.4 + k, K.tuft, 0.8);
  };
  const paintRims = (c, x, y, px, py, land) => { // the sides of raised ground: a strip of broken stone, lit on the west and dark on the east
    const K = LAND[land], L = lvOf(x, y), q = (k) => { const j = Math.round(clamp(k, 0, 1) * 127) * 3; return 'rgb(' + K.r[j] + ',' + K.r[j + 1] + ',' + K.r[j + 2] + ')'; };
    const side = (east) => { let v = py - hash2(x, y, 300) * 5; for (let k = 0; v < py + 32 && k < 9; k++) { const h = hash2(x * 3 + (east ? 1 : 0), Math.floor(v), 301), l = 5.5 + h * 5, a = Math.max(py, v), b = Math.min(py + 32.4, v + l), w = 5 + hash2(x, Math.floor(v), 302) * 2.6; if (b > a) { if (east) { c.fillStyle = q(0.02); c.fillRect(px + 32.4 - w - 0.8, a, w + 0.8, b - a); c.fillStyle = q(0.13 + h * 0.16); c.fillRect(px + 32.4 - w, a, w, b - a - 0.7); c.fillStyle = q(0.42 + h * 0.2); c.fillRect(px + 32.4 - w, a, 1, b - a - 0.7); c.fillStyle = q(0.34 + h * 0.16); c.fillRect(px + 32.4 - w, a, w - 1, 1); } else { c.fillStyle = q(0.44); c.fillRect(px, a, w - 0.6, b - a); c.fillStyle = q(0.66 + h * 0.1); c.fillRect(px, a, w - 1.2, b - a - 0.5); c.fillStyle = q(0.84); c.fillRect(px, a, 1.4, b - a); } } v += l; } };
    if (lvOf(x - 1, y) < L && !faceAt(x - 1, y)) side(false); if (lvOf(x + 1, y) < L && !faceAt(x + 1, y)) side(true);
    const col = topColor(x, y), g = gAt(x, y), blade = K.tuft && g !== G.SAND ? K.tuft : null;
    if (lvOf(x, y - 1) < L) for (let k = 0; k < 5; k++) { const u = px + 2 + k * 6.4 + hash2(x * 5 + k, y, 303) * 4, h = hash2(x * 5 + k, y, 304); if (h < 0.4) pebble(c, u, py + 1.2, 1.4 + h * 3, land); else if (blade && h < 0.8) tuft(c, u, py + 3, blade, 0.6, 3); }
    for (const [d, sx] of [[-1, 6.4], [1, 25]]) if (lvOf(x + d, y) < L && !faceAt(x + d, y) && !isWater(g)) for (let k = 0; k < 6; k++) { const v = py + 2 + k * 5.6 + hash2(x + k, y * 7, 305) * 3; ell(c, px + sx + (d < 0 ? -1.6 : 1.2) * hash2(x + k, y * 7, 306) - (d < 0 ? 0.6 : 0), v, 2.6, 3.4, 'rgb(' + col.map((z) => Math.round(z * (d > 0 ? 0.94 : 1.03) > 255 ? 255 : z * (d > 0 ? 0.94 : 1.03))).join(',') + ')'); }
  };
  /** The shade a wall throws down and to the right: wavering edge, darkest against the rock, fading out. */
  const castShade = (c, x, y, px, py) => {
    const L = lvOf(x, y), wall = (a, b) => faceAt(a, b) || isRock(a, b), hiN = wall(x, y - 1), hiW = (lvOf(x - 1, y) > L && !faceAt(x - 1, y)) || isRock(x - 1, y), hiNW = (lvOf(x - 1, y - 1) > L || wall(x - 1, y - 1)) && !hiW && !hiN; if (!hiN && !hiW && !hiNW) return;
    const throwsN = (a) => wall(a, y - 1) && stepAt(a, y - 1) !== 1, tl = hiN && !throwsN(x - 1) && !hiW, tr = hiN && !throwsN(x + 1) && stepAt(x + 1, y - 1) === 1; // the shade tapers in where the wall starts, or gives way to stairs
    const dn = (u, k) => ((k ? 7 : 14.5) + (vnoise(u * 0.1, y, 320) - 0.5) * (k ? 3 : 6)) * (tl ? Math.min(1, Math.sqrt((u - px) / 13)) : 1) * (tr ? Math.min(1, Math.sqrt(Math.max(0, px + 32 - u) / 7)) : 1), dw = (v, k) => (k ? 6 : 14) + (vnoise(v * 0.1, x, 321) - 0.5) * (k ? 3 : 6), open = hiN && stepAt(x, y - 1) !== 1;
    for (const [k, a] of [[0, 0.42], [2, 0.26], [1, 0.4]]) lvShade(c, () => {
      const g = k === 2 ? 1.22 : 1, kk = k === 1 ? 1 : 0; c.beginPath();
      if (open || hiNW) { const w = hiNW ? dw(py, kk) * g : 32.5; c.moveTo(px, py); c.lineTo(px + w, py); for (let u = 32; u >= 0; u -= 4) if (u <= w) c.lineTo(px + Math.min(u, w), py + dn(px + u, kk) * g * (hiNW ? Math.sqrt(Math.max(0, 1 - (u / w) * (u / w) * 0.8)) : 1)); c.closePath(); }
      if (hiW) { const y0 = open ? py + dn(px, kk) * g : py; c.moveTo(px, y0); for (let v = y0 - py; v < 32.5; v += 4) c.lineTo(px + dw(py + v, kk) * g, py + v); c.lineTo(px + dw(py + 32, kk) * g, py + 32.5); c.lineTo(px, py + 32.5); c.closePath(); }
      c.fill();
    }, a);
  };
  const stoneBit = (land, v, wet) => () => { // a few low stones for the ground and for the water's edge: too small to stand in anyone's way
    const s = 400 + v * 7, z = [[6.4, 6, 5], [4.6, 4.4, 3.8], [3.2, 3, 2.6]][v % 3], bd = [boulder(s, 0, 0, z[0], z[1], z[2], { mat: v % 2 })]; if (v === 0) bd.push(boulder(s + 2, 6.8, 2.4, 3, 2.9, 2.6, { mat: 1 }));
    return { w: 28, h: 18, ax: 11, ay: 11, land, seed: s, bodies: bd, thr: land === 'snow' ? 0 : 0.1, shadow: wet ? 0.2 : 0.36, after: (c, K) => {
      const R = mulberry(s); if (wet) { c.lineCap = 'round'; c.lineWidth = 0.9; c.strokeStyle = 'rgba(255,255,255,.8)'; const rx = z[0] + (v === 0 ? 3.4 : 1), cx = v === 0 ? 2.4 : 0; for (const [a, b] of [[0.1, 1.2], [1.5, 2.7], [3.0, 3.5]]) { c.beginPath(); c.ellipse(cx, 0.9, rx, z[2] * 0.5 + 1.1, 0, a, b); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(cx, 1.4, rx + 2.2, z[2] * 0.5 + 2.5, 0, 0.3, 2.5); c.stroke(); } else if (K.tuft) skirt(c, z[0] * 1.15, 1, z[2] * 0.42, K.tuft, R, { seed: s, dense: 1.6, h: 0.6, gap: 0.36 });
    } };
  };
  /** Laid over a finished chunk, crisp: loose stones gathered round bigger ones, and stones along the water's edge. */
  const scatter = (cv, cx, cy) => {
    if (cy * CH >= OVER_H) return; const c = cv.getContext('2d'); c.save(); c.setTransform(CH_RES, 0, 0, CH_RES, -cx * CH * TILE * CH_RES, -cy * CH * TILE * CH_RES);
    const bit = (land, k, wet, u, v) => put(c, spr('bit' + land + k + (wet ? 'w' : ''), stoneBit(land, k, wet)), u, v), falls = W.falls || [];
    const poolAt = (x, y) => falls.some(([a, b]) => Math.abs(a - x) <= 3 && y >= b && y <= b + 4), dry = (x, y) => { const g = gAt(x, y); return inMap(x, y) && y < OVER_H && !isWater(g) && !isRock(x, y) && !faceAt(x, y) && !W.obj[ti(x, y)] && g !== G.PLANK && g !== G.CHASM && g !== G.STONE && g !== G.CAMP && g !== G.PATH && g < 16; };
    for (let y = cy * CH - 1; y <= (cy + 1) * CH; y++) for (let x = cx * CH - 1; x <= (cx + 1) * CH; x++) {
      if (!inMap(x, y) || y >= OVER_H) continue; const g = gAt(x, y), land = landOf(at(x, y)), h = hash2(x, y, 330), X = x * TILE, Y = y * TILE;
      if (g === G.SHALLOW && !poolAt(x, y)) {
        const sides = [[-1, 0], [1, 0], [0, 1], [0, -1]].filter(([a, b]) => { const q = gAt(x + a, y + b); return !isWater(q) && q !== G.PLANK && inMap(x + a, y + b); }); if (!sides.length || h > 0.42) continue;
        const [a, b] = sides[Math.floor(h * 97) % sides.length], u = X + 16 + a * 8 + (a ? 0 : (hash2(x, y, 331) - 0.5) * 16), v = Y + 16 + b * 8 + (b ? 0 : (hash2(x, y, 332) - 0.5) * 14); bit(land, 0, true, u, v); if (h < 0.28) bit(land, 1, true, u - a * 9 + (a ? 2 : 11), v - b * 8 + (b ? -3 : 9)); if (h < 0.15) bit(land, 2, true, u + (a ? -3 : -11), v + (a ? -9 : -b * 5));
      } else if (dry(x, y)) {
        let near = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (inMap(x + a, y + b)) { const o = W.obj[ti(x + a, y + b)]; if (o === O.ROCK || o === O.WALL) near = o === O.ROCK ? 2 : Math.max(near, 1); }
        if (h < (near === 2 ? 0.36 : near ? 0.24 : 0.02)) { const n = 1 + Math.floor(hash2(x, y, 333) * 2.9); for (let k = 0; k < n; k++) bit(land, (k + Math.floor(h * 40)) % 3, false, X + 9 + hash2(x + k * 31, y, 334) * 14 + k * 3, Y + 10 + k * 6 + hash2(x + k * 31, y, 335) * 5); }
      }
    }
    for (const [fx, fy] of falls) { // stones round a pool, never in front of the fall itself
      const ox = fx * TILE + 16, oy = (fy + 2.62) * TILE; if (ox + 130 < cx * CH * TILE || ox - 130 > (cx + 1) * CH * TILE || oy + 90 < cy * CH * TILE || oy - 90 > (cy + 1) * CH * TILE) continue; const land = landOf(at(fx - 3, fy + 3));
      for (let k = 0; k < 15; k++) { const a = -0.35 + k / 14 * (Math.PI + 0.7) + (hash2(fx + k, fy, 336) - 0.5) * 0.2, r = 0.93 + hash2(fx + k, fy, 337) * 0.1; if (hash2(fx + k, fy, 338) > 0.24) bit(land, Math.floor(hash2(fx + k, fy, 339) * 3), true, ox + Math.cos(a) * 2.62 * TILE * r, oy + Math.sin(a) * 1.72 * TILE * r); }
    }
    c.restore();
  };
  const installCliffs = () => {
    const isWall = (x, y) => (isRock(x, y) ? inMap(x, y + 1) && !isRock(x, y + 1) : faceAt(x, y));
    /** Cliff faces and stairs, laid over the blended ground so that stone stays crisp against soft turf. */
    const paintWalls = (cv, cx, cy) => {
      const c = cv.getContext('2d'); c.save(); c.setTransform(CH_RES, 0, 0, CH_RES, -cx * CH * TILE * CH_RES, -cy * CH * TILE * CH_RES);
      for (let y = cy * CH; y < (cy + 1) * CH; y++) for (let x = cx * CH; x < (cx + 1) * CH; x++) {
        if (!inMap(x, y) || !lvZone(x, y) || !isWall(x, y)) continue; const px = x * TILE, py = y * TILE, land = landOf(at(x, y)), s = stepAt(x, y);
        if (isRock(x, y)) paintFace(c, x, y, px, py, land, true); else if (s === 1 && RA.on.stairs) paintStairs(c, x, y, px, py, land);
        else if (s === 1 || s === 2 || s === 3 || s === 9) { quiet = true; lp(c, x, y); quiet = false; } else paintFace(c, x, y, px, py, land, false);
      }
      c.restore();
    };
    const lf = lvFinish; lvFinish = function (cv, cx, cy) { lf(cv, cx, cy); paintWalls(cv, cx, cy); scatter(cv, cx, cy); };
    RA.walls = paintWalls; // levels.js lays the walls once more at the very end, over anything that grew across them
    const lp = lvPaint; let quiet = false;
    const fr = lvFaceRock, ll = lvLip; // the original still draws ladders, vines and falls; the wall behind them is ours
    lvFaceRock = function (c, x, y, px, py) { if (quiet) paintFace(c, x, y, px, py, landOf(at(x, y)), false); else fr(c, x, y, px, py); }; lvLip = function (c, x, y, px, py) { if (!quiet) ll(c, x, y, px, py); };
    lvPaint = function (c, x, y) {
      const px = x * TILE, py = y * TILE, land = landOf(at(x, y));
      if (isWall(x, y)) { c.fillStyle = isRock(x, y) ? 'rgb(' + LAND[land].r.slice(288, 291).join(',') + ')' : 'rgb(' + topColor(x, y - 1).map(Math.round).join(',') + ')'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); return; } // only a ground tone for the blend to work with: the wall itself is painted in paintWalls
      if (isRock(x, y)) { lvShadeCol = land === 'sand' || land === 'coast' ? '#c79a8e' : land === 'pass' ? '#8f86b4' : land === 'snow' ? '#b9c6ee' : '#7f7cc4'; paintCap(c, x, y, px, py, land); return; }
      const wt = isWater(gAt(x, y)), sh0 = lvShade; if (!wt) lvShade = () => {}; lp(c, x, y); lvShade = sh0; if (!wt) castShade(c, x, y, px, py); // our own softer shade in place of the square one
      if (lvOf(x, y) > 0 && !isWater(gAt(x, y))) paintRims(c, x, y, px, py, land);
      if (inMap(x, y - 1) && (isRock(x, y - 1) || (faceAt(x, y - 1) && (stepAt(x, y - 1) === 0 || stepAt(x, y - 1) === 2 || stepAt(x, y - 1) === 3)))) scree(c, x, y, px, py, landOf(at(x, y - 1)));
    };
  };

  /** One sprite at a time between frames, so that no land costs a pause when you first walk into it. */
  const warm = () => { const q = []; for (const l of ['sand', 'wet', 'deep', 'snow', 'coast']) { for (let v = 0; v < 6; v++) q.push(['rock' + l + v, smallRock(l, v)]); for (let v = 0; v < 8; v++) q.push(['wall' + l + v, bigRock(l, v)]); } const next = () => { const e = q.shift(); if (!e) return; if (!RA.cache.has(e[0])) baked(e[0], e[1]); setTimeout(next, 90); }; setTimeout(next, 1500); };

  // ---------- Installing: done from the first genWorld() call, when every other file has loaded but nothing is drawn yet ----------
  const install = () => {
    const bs = buildSprites; buildSprites = function () { bs(); if (RA.on.rocks) looseSprites(); RA.spr = {}; };
    if (RA.on.rocks) warm();
    if (RA.on.cliffs) installCliffs();
    if (RA.on.props) {
      const dp = RA.inner = drawProp; drawProp = function (c, p) { if ((p.kind !== 'cave' || RA.on.cave) && stoneProp(c, p)) return; dp(c, p); };
      drawBlock = function (c, b) { const land = landOf(W.biome[ti(b.tx, b.ty)]); put(c, spr('block' + land, PROP.block(land)), b.tx * TILE + b.ox + 16, b.ty * TILE + b.oy + 30); };
      const gp = drawGroundProps; drawGroundProps = function (c, v) {
        gp(c, v);
        for (const s of W.sockets) { const x = s.tx * TILE + 16, y = s.ty * TILE + 16; if (x < v.x0 - 40 || x > v.x1 + 40 || y < v.y0 - 40 || y > v.y1 + 40) continue; put(c, spr('socket', flat.socket), x, y); if (blockAt(s.tx, s.ty)) { c.strokeStyle = 'rgba(255,226,122,.9)'; c.lineWidth = 2; c.strokeRect(x - 12.4, y - 12.4, 24.8, 24.8); } }
        for (const q of W.plates) { if (q.x < v.x0 - 40 || q.x > v.x1 + 40 || q.y < v.y0 - 40 || q.y > v.y1 + 40) continue; put(c, spr('plate' + (q.down ? 1 : 0), flat.plate(q.down)), q.x, q.y); }
      };
    }
  };
  if (RA.on.well) { const dw = drawProp; drawProp = function (c, p) { // new stonework under the old roof; the rope and bucket hang in front of it
    dw(c, p); if (p.kind !== 'well') return; const x = p.x, y = p.y, land = inLand(p); put(c, spr('well' + land, PROP.well(land)), x, y);
    line(c, x, y - 34, x, y - 20, '#4a2f38', 1.4); rrect(c, x - 3.6, y - 21, 7.2, 7.4, 1.4, '#6b4634'); rrect(c, x - 3.6, y - 21, 3.6, 7.4, 1.4, '#b58450'); c.fillStyle = '#5f6880'; c.fillRect(x - 3.6, y - 19.4, 7.2, 1.2); c.fillRect(x - 3.6, y - 15.8, 7.2, 1.2); }; }
  let done = false; const gw = genWorld; genWorld = function () { if (!done) { done = true; install(); } return gw(); };
}
