'use strict';
/* art_foes.js: the creatures of the overworld and caves, and their attack warnings.
   Every creature is built from layered shapes: a dark cool outline, a shaded side, a mid tone and a lit side,
   always lit from the upper left, even when the creature turns round or rolls.
   ART_FOES[type](c, e) draws one creature; a type without an entry falls back to the old drawing. */

const ART_FOES = {}, ART_GROUND = G;
{
  // ---------- The kit ----------
  const OUT = '#2a1c3c', TOOTH = ['#b9a98f', '#f4ecd8', '#ffffff'], cos = Math.cos, sin = Math.sin, abs = Math.abs, PI = Math.PI;
  const G0 = ART_GROUND;
  let L = [-1, -1]; // where the light is, in the space being drawn in right now
  const E = (x, y, rx, ry, r = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), r, 0, TAU); return p; };
  const G = (a) => { const p = new Path2D(); p.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) p.lineTo(a[i], a[i + 1]); p.closePath(); return p; };
  /** A smooth closed shape through the points [x, y, x, y, ...]. */
  const S = (a) => {
    const p = new Path2D(), n = a.length / 2, X = (i) => a[((i + n) % n) * 2], Y = (i) => a[((i + n) % n) * 2 + 1];
    p.moveTo(X(0), Y(0));
    for (let i = 0; i < n; i++) p.bezierCurveTo(X(i) + (X(i + 1) - X(i - 1)) / 6, Y(i) + (Y(i + 1) - Y(i - 1)) / 6, X(i + 1) - (X(i + 2) - X(i)) / 6, Y(i + 1) - (Y(i + 2) - Y(i)) / 6, X(i + 1), Y(i + 1));
    p.closePath(); return p;
  };
  /** An open curve. */
  const C = (a) => {
    const p = new Path2D(), n = a.length / 2, X = (i) => a[clamp(i, 0, n - 1) * 2], Y = (i) => a[clamp(i, 0, n - 1) * 2 + 1];
    p.moveTo(X(0), Y(0));
    for (let i = 0; i < n - 1; i++) p.bezierCurveTo(X(i) + (X(i + 1) - X(i - 1)) / 6, Y(i) + (Y(i + 1) - Y(i - 1)) / 6, X(i + 1) - (X(i + 2) - X(i)) / 6, Y(i + 1) - (Y(i + 2) - Y(i)) / 6, X(i + 1), Y(i + 1));
    return p;
  };
  /** The same closed shape with a shaggy edge: tufts of fur, leaning by skew. */
  const fur = (a, per, amp, skew = 0) => {
    const n = a.length / 2, X = (i) => a[((i + n) % n) * 2], Y = (i) => a[((i + n) % n) * 2 + 1], o = [];
    let ar = 0; for (let i = 0; i < n; i++) ar += X(i) * Y(i + 1) - X(i + 1) * Y(i);
    const sg = ar > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) for (let k = 0; k < per * 2; k++) {
      const u = k / (per * 2), u2 = u * u, u3 = u2 * u, q = (f) => 0.5 * (2 * f(i) + (f(i + 1) - f(i - 1)) * u + (2 * f(i - 1) - 5 * f(i) + 4 * f(i + 1) - f(i + 2)) * u2 + (3 * f(i) - f(i - 1) - 3 * f(i + 1) + f(i + 2)) * u3);
      const x = q(X), y = q(Y), tx = X(i + 1) - X(i), ty = Y(i + 1) - Y(i), m = Math.hypot(tx, ty) || 1, h = k % 2 ? amp * (0.75 + 0.5 * hash2(i, k, 5)) : 0;
      o.push(x + (ty / m) * sg * h + skew * h, y - (tx / m) * sg * h);
    }
    return G(o);
  };
  /** The outline is never black: it is the shape's own shade, taken deeper and cooler. */
  const inks = {}, ink = (col) => { if (inks[col]) return inks[col]; if (col[0] !== '#') return OUT; const n = parseInt(col.slice(1), 16), m = (v, d) => Math.round(v * 0.5 + d * 0.5); return (inks[col] = 'rgb(' + m(n >> 16, 22) + ',' + m((n >> 8) & 255, 14) + ',' + m(n & 255, 46) + ')'); };
  /** Fill a shape as a solid: outline, shaded rim on the far side, then lighter layers pushed toward the light. */
  const blob = (c, p, pal, k = 1, ol = 0.9) => {
    if (ol) { c.strokeStyle = ink(pal[0]); c.lineWidth = ol * 1.6; c.lineJoin = 'round'; c.stroke(p); }
    c.fillStyle = pal[0]; c.fill(p);
    c.save(); c.clip(p);
    for (let i = 1; i < pal.length; i++) { const m = (i === 1 ? 1.5 : 2.3) * k; c.translate(L[0] * m, L[1] * m); c.fillStyle = pal[i]; c.fill(p); }
    c.restore();
  };
  /** A limb: a thick line with an outline, a shaded side and a lit side. */
  const tube = (c, p, w, pal, ol = 0.9) => {
    c.lineCap = c.lineJoin = 'round';
    if (ol) { c.strokeStyle = ink(pal[0]); c.lineWidth = w + ol * 1.6; c.stroke(p); }
    c.strokeStyle = pal[0]; c.lineWidth = w; c.stroke(p);
    c.save(); c.translate(L[0] * w * 0.13, L[1] * w * 0.13); c.strokeStyle = pal[1]; c.lineWidth = w * 0.68; c.stroke(p);
    if (pal[2]) { c.translate(L[0] * w * 0.1, L[1] * w * 0.1); c.strokeStyle = pal[2]; c.lineWidth = w * 0.26; c.stroke(p); }
    c.restore();
  };
  const strk = (c, p, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(p); };
  /** Quills, thorns, ice spikes: each [x, y, angle, length, half width], with a lit edge and a bright tip. */
  const quills = (c, a, pal, ol = 0.8) => {
    const p = new Path2D(), l = new Path2D(), h = new Path2D();
    for (const [x, y, g, len, w] of a) {
      const cx = cos(g), sy = sin(g), nx = -sy * w, ny = cx * w, s = nx * L[0] + ny * L[1] > 0 ? 1 : -1, ex = x + cx * len, ey = y + sy * len, mx = x + cx * len * 0.55, my = y + sy * len * 0.55;
      p.moveTo(x + nx, y + ny); p.lineTo(ex, ey); p.lineTo(x - nx, y - ny); p.closePath();
      l.moveTo(x + nx * s, y + ny * s); l.lineTo(ex, ey); l.lineTo(x, y); l.closePath();
      h.moveTo(mx + nx * 0.45, my + ny * 0.45); h.lineTo(ex, ey); h.lineTo(mx - nx * 0.45, my - ny * 0.45); h.closePath();
    }
    if (ol) { c.strokeStyle = ink(pal[0]); c.lineWidth = ol * 1.6; c.lineJoin = 'round'; c.stroke(p); }
    c.fillStyle = pal[0]; c.fill(p); c.fillStyle = pal[1]; c.fill(l); if (pal[2]) { c.fillStyle = pal[2]; c.fill(h); }
  };
  /** Turn the space, and keep the light where it was. */
  const spin = (c, a, fn) => { const L0 = L; c.save(); c.rotate(a); L = [cos(a) * L0[0] + sin(a) * L0[1], -sin(a) * L0[0] + cos(a) * L0[1]]; fn(); c.restore(); L = L0; };
  const at = (c, x, y, a, fn) => { c.save(); c.translate(x, y); if (a) spin(c, a, fn); else fn(); c.restore(); };
  const mirror = (c, fn) => { const L0 = L; [-1, 1].forEach((s) => { c.save(); c.scale(s, 1); L = [L0[0] * s, L0[1]]; fn(s); c.restore(); }); L = L0; };
  /** A living eye: socket, white, iris, pupil and a glint. o: col iris, lx/ly look, lid 0..1, skin lid colour, shut, slit, angry. */
  const eye = (c, x, y, r, o = {}) => {
    if (o.shut) { c.strokeStyle = o.shutCol || OUT; c.lineWidth = r * 0.55; c.lineCap = 'round'; c.beginPath(); c.arc(x, y - r * 0.3, r * 0.85, 0.35, PI - 0.35); c.stroke(); return; }
    circ(c, x, y, r + 0.7, OUT); circ(c, x, y, r, o.white || '#f7f1ff');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
    const ix = x + (o.lx === undefined ? 0.22 : o.lx) * r, iy = y + (o.ly || 0) * r;
    circ(c, ix, iy, r * 0.72, o.col || '#8f5cf0'); circ(c, ix + 0.1, iy + r * 0.25, r * 0.45, o.col2 || '#c9a4ff');
    if (o.slit) ell(c, ix, iy, o.slit === 'h' ? r * 0.55 : r * 0.2, o.slit === 'h' ? r * 0.22 : r * 0.62, '#1a1026'); else circ(c, ix, iy, r * 0.38, '#1a1026');
    if (o.lid) { c.fillStyle = o.skin || OUT; c.fillRect(x - r - 1, y - r - 1, r * 2 + 2, 1 + r * 2 * o.lid); c.fillStyle = OUT; c.fillRect(x - r - 1, y - r + r * 2 * o.lid, r * 2 + 2, 0.7); }
    if (o.angry) { c.fillStyle = o.skin || OUT; c.beginPath(); c.moveTo(x - r * 1.4 * o.angry, y - r * 1.5); c.lineTo(x + r * 1.4 * o.angry, y - r * 1.5); c.lineTo(x + r * 1.4 * o.angry, y + r * 0.3); c.lineTo(x - r * 1.4 * o.angry, y - r * 0.75); c.fill(); }
    c.restore();
    if (!(o.lid > 0.6)) circ(c, x + L[0] * r * 0.32, y - r * 0.36, r * 0.26, '#fff');
  };
  const blink = (e, t) => e.atk !== 'windup' && e.atk !== 'strike' && (t + (e.hx || 0) * 0.13) % 3.9 < 0.13;
  /** Spinning stars over a stunned head. */
  const stars = (c, x, y, rx, t, s = 1) => {
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + i * TAU / 3, px = x + cos(a) * rx, py = y + sin(a) * rx * 0.28, k = s * (1 + sin(a) * 0.22), q = [];
      for (let j = 0; j < 10; j++) { const b = t * 2 + j * PI / 5, r = (j % 2 ? 1.5 : 3.5) * k; q.push(px + cos(b) * r, py + sin(b) * r); }
      const p = G(q); strk(c, p, '#7a3f1e', 1.6 * k); c.fillStyle = '#ffd23e'; c.fill(p); circ(c, px - 0.6 * k, py - 0.6 * k, 0.9 * k, '#fff8d0');
    }
  };
  const puff = (c, x, y, t, n, rgb, dir = 1, sp = 1) => { for (let i = 0; i < n; i++) { const p = (t * 1.6 * sp + i / n) % 1; circ(c, x + dir * p * 9, y - p * 5 + sin(i * 4) * 2, 1 + p * 2.6, 'rgba(' + rgb + ',' + 0.6 * (1 - p) + ')'); } };
  // ---------- Acting out attacks (fields from play_attacks.js: atk, atkT, atkA, air) ----------
  /** How far through its wind-up a creature is: from its attack if it has one, else from the old state timer. */
  const wnd = (e, d) => (e.atk === 'windup' ? clamp(e.atkT, 0, 1) : clamp(1 - e.t / d, 0, 1));
  const soft = (u) => 1 - (1 - u) * (1 - u), mixP = (a, b, u) => a.map((v, i) => lerp(v, b[i], u)), REST = [0, 0, 1, 1, 0];
  // Whole-body poses: [push along the aim, lean (+ is forward), width, height, lift]. w: gathering, s: the blow, r: spent. pitch: how much it tips up or down with the aim.
  const ACT = {
    hog: { w: [-2, 0, 1.03, 0.95, 0], s: [2, 0, 1.08, 0.94, 0], r: REST, pitch: 0.3 }, ram: { w: [0, 0, 1, 1, 0], s: [3, 0.12, 1.08, 0.86, 0], r: [0, 0.05, 1.02, 0.95, 0] },
    wisp: { w: [-4, 0, 1, 1, 0], s: [9, 0.16, 0.86, 1.12, 0], r: [-2, -0.06, 0.96, 0.9, -3] }, frostmoth: { w: [-5, -0.14, 1, 1, 0], s: [6, 0.3, 1.06, 0.96, 0], r: [0, 0.05, 0.96, 0.92, -4] }, sprite: { w: [-5, -0.2, 1, 1, 0], s: [9, 0.4, 1.12, 0.9, 0], r: [0, 0.1, 0.8, 0.8, -2] },
    snapper: { w: [-5, -0.14, 0.98, 1.06, 0], s: [8, 0.2, 1.06, 0.95, 0], r: REST }, toad: { w: [-4, -0.08, 1, 1, 0], s: [5, 0.12, 1.08, 0.94, 0], r: [1, 0.03, 1.02, 0.97, 0] },
    tumble: { w: [-4, 0, 1.12, 0.86, -1], s: REST, r: [0, 0, 1.05, 0.94, 0] }, snowball: { w: [-4, 0, 1.12, 0.86, -1], s: REST, r: [0, 0, 1.06, 0.92, 0] }, urchin: { w: [0, 0, 0.9, 0.9, 0], s: [0, 0, 1.16, 1.16, 0], r: [0, 0, 0.94, 0.9, -1] },
    skitter: { w: [-3, -0.08, 1.06, 0.92, 0], s: [6, 0.13, 1.03, 0.94, 0], r: [-4, -0.1, 1.02, 0.97, 0], hold: 0.7 }, wolf: { w: REST, s: [3, 0, 1.06, 0.96, 0], r: REST, pitch: 0.42 }, golem: { w: [-3, -0.1, 0.98, 1.04, 0], s: [6, 0.2, 1.05, 0.88, 0], r: [4, 0.14, 1.03, 0.93, 0] },
    lurker: { w: [-5, -0.12, 1.12, 0.82, 0], s: [6, 0.2, 1.18, 0.92, 4], r: [2, 0.06, 1.12, 0.84, 0], pitch: 0.2 }, creeper: { w: REST, s: REST, r: REST }, crab: { w: [-5, 0, 0.96, 1.04, 2], s: [4, 0, 1.05, 0.97, 0], r: [-1, 0, 1.04, 0.94, -1] }, sentry: { w: [-2, 0, 1, 1.03, 1], s: [-6, 0, 0.96, 1.02, 0], r: [-1, 0, 1.04, 0.93, -1] },
    bat: { w: [-5, 0, 1, 1, 3], s: REST, r: [0, 0, 1, 0.96, -4] }, icebat: { w: [-5, 0, 1, 1, 3], s: REST, r: [0, 0, 1, 0.96, -4] }, mimic: { w: [-4, -0.18, 1, 1, 0], s: [6, 0.2, 1.08, 0.94, 2], r: [0, 0.04, 1.03, 0.96, 0] }, chestcrab: { w: [2, 0.05, 1.05, 0.93, 0], s: [-9, -0.2, 0.96, 1.04, 2], r: [-2, -0.04, 1.03, 0.94, 0] },
    jelly: { w: [0, 0, 1, 1, 2], s: [0, 0, 1, 1, 0], r: [0, 0, 1, 0.94, -5] }, deckhand: { w: [-3, -0.06, 1, 1, 0], s: [6, 0.14, 1, 0.97, 0], r: [1, 0.03, 1, 1, 0] }, harpooner: { w: [-2, 0, 1, 1, 0], s: [6, 0.1, 1.02, 0.97, 0], r: REST },
    caller: { w: [-1, -0.05, 1, 1, 4], s: [3, 0.13, 1.05, 0.9, -2], r: [0, 0.08, 1.02, 0.94, -3] }, shade: { w: [2, 0.12, 1.14, 0.8, 0], s: [-3, -0.14, 0.9, 1.16, 2], r: [0, 0.06, 1.03, 0.9, 0] },
  };
  const ACT_DUN = { // the dungeon creatures keep the bodies drawn in style_dun.js and are posed the same way
    thornling: { w: [-5, -0.14, 1.06, 0.88, 0], s: [6, 0.1, 1.2, 0.86, 2], r: [0, 0.06, 1.06, 0.88, 0], pitch: 0.3 }, scarab: { w: [-5, -0.1, 1.04, 0.94, 0], s: [8, 0.16, 1.1, 0.92, 0], r: [0, 0.03, 1.02, 0.96, 0] }, sporecap: { w: [-2, -0.05, 1.12, 0.78, 0], s: [3, 0.1, 0.86, 1.22, 3], r: [0, 0, 1.06, 0.88, 0] }, angler: { w: [-2, -0.14, 0.98, 1.06, 0], s: [0, -0.05, 1.03, 1, 1], r: [0, 0.1, 1.04, 0.9, 0] },
    barkback: { w: [-3, -0.13, 0.98, 1.05, 0], s: [6, 0.22, 1.05, 0.88, 0], r: [4, 0.17, 1.03, 0.93, 0], hold: 0.75 }, shellback: { w: [0, -0.1, 0.94, 1.1, 7], s: [0, 0, 1.2, 0.7, 0], r: [0, 0.02, 1.1, 0.84, 0] }, talon: { w: [-5, -0.16, 0.98, 1.03, 0], s: [6, 0.2, 1.05, 0.96, 0], r: [1, 0.08, 1.02, 0.93, 0] }, urn: { w: [-3, -0.1, 0.94, 1.1, 0], s: [6, 0.24, 1.08, 0.9, 0], r: [0, 0, 1.04, 0.94, 0] },
    leech: { w: [-4, -0.1, 1.2, 0.72, 0], s: REST, r: [0, 0.06, 1.1, 0.84, 0] }, frostimp: { w: [-2, -0.08, 0.96, 1.06, 2], s: [3, 0.1, 1, 1, 2], r: [0, 0.08, 1.05, 0.9, 0] }, roller: { w: [-6, 0, 1.1, 0.88, 0], s: [2, 0, 1.05, 0.96, 0], r: [-2, 0, 1.08, 0.9, 0] }, wraith: { w: [-4, -0.12, 0.92, 1.1, 0], s: [10, 0.3, 1.12, 0.92, 0], r: [2, 0.1, 1, 0.92, 0] },
    zephyr: { w: [0, 0, 1.42, 1.38, 0], s: [0, 0, 0.72, 0.72, 0], r: [0, 0.06, 0.88, 0.8, 0] }, dustdevil: { w: [-4, -0.08, 0.8, 1.16, 0], s: [4, 0.12, 1.2, 0.96, 0], r: [0, 0, 0.86, 0.8, 0] }, thunderhead: { w: [-2, 0, 1.12, 1.12, 2], s: [0, 0, 1.18, 1.08, 0], r: [0, 0, 0.92, 0.86, -3] },
  };
  /** Put a body into the pose of its attack. lean: 1 if the drawing is mirrored by facing, else the side it aims to. */
  const actPose = (q, e, A, mir) => {
    if (!A || !e.atk || e.atk === 'idle') return;
    const u = clamp(e.atkT, 0, 1), a = e.atkA || 0, sd = cos(a) >= 0 ? 1 : -1, hold = A.hold || 0.6; let p, pt = 0;
    if (e.atk === 'windup') { p = mixP(REST, A.w, soft(Math.min(1, u * 1.25))); q.translate(sin(e.anim * 62) * 0.55 * u * u, 0); }
    else if (e.atk === 'strike') { p = mixP(A.w, A.s, soft(Math.min(1, u * 2.6))); pt = (A.pitch || 0) * sin(a); }
    else { p = u < 0.2 ? mixP(A.s, A.r, u / 0.2) : u > hold ? mixP(A.r, REST, (u - hold) / (1 - hold)) : A.r; pt = (A.pitch || 0) * sin(a) * Math.max(0, 1 - u * 6); }
    q.translate(cos(a) * p[0] * (mir ? sd : 1), sin(a) * p[0] * 0.8 - p[4]); q.rotate((p[1] + pt) * (mir ? 1 : sd)); q.scale(p[2], p[3]);
  };
  const WARN = { windup: 1, swell: 1, rise: 1, burstWind: 1, emerge: 1, crouch: 1, rear: 1 };

  /** Grass blades (or a lip of snow) in front of the feet, fixed to the ground, so a creature stands IN the land and wades through it. */
  const BLADES = { [B.GRASS]: ['#69a83f', '#bfe665'], [B.FOREST]: ['#2b6a55', '#6db585'], [B.WET]: ['#5f8558', '#aeca92'], [B.DEEP]: ['#38583e', '#83a872'], [B.SNOW]: ['#a9bfe0', '#ffffff'] };
  const rooted = (c, x, y, rx) => {
    if (typeof W === 'undefined' || !W.ground || y > OVER_H * TILE || !inMap(Math.floor(x / TILE), Math.floor(y / TILE))) return;
    const i = ti(Math.floor(x / TILE), Math.floor(y / TILE)), g = W.ground[i], K = BLADES[W.biome[i]];
    if (!K || !(g === G0.GRASS || g === G0.FOREST || g === G0.MARSH || g === G0.SNOW)) return;
    const snow = g === G0.SNOW, dk = new Path2D(), lt = new Path2D();
    for (let k = Math.floor((x - rx) / 3.2); k <= (x + rx) / 3.2; k++) {
      const row = Math.floor(y / 5), h1 = hash2(k, row, 91), h2 = hash2(k, row, 92), bx = k * 3.2 + h1 * 2.4, by = row * 5 + 3 + h2 * 3, u = (bx - x) / rx;
      if (u * u > 1 || by < y - 0.5) continue;
      if (snow) { dk.ellipse(bx, by, 3, 1.5, 0, 0, TAU); dk.closePath(); lt.ellipse(bx - 0.4, by - 0.5, 2.3, 1, 0, 0, TAU); lt.closePath(); continue; }
      const H = 4 + h2 * 3.4, l = (h1 - 0.5) * 3.4 + sin(Game.time * 1.8 + k) * 0.4;
      dk.moveTo(bx - 1, by); dk.lineTo(bx + l, by - H); dk.lineTo(bx + 1, by); dk.closePath(); lt.moveTo(bx - 0.6 + l * 0.4, by - H * 0.45); lt.lineTo(bx + l, by - H); lt.lineTo(bx + 0.5 + l * 0.4, by - H * 0.45); lt.closePath();
    }
    c.fillStyle = K[0]; c.fill(dk); c.fillStyle = K[1]; c.fill(lt);
  };
  // Each creature on screen keeps its last drawing and is redrawn about 18 times a second (at once when its state changes
  // or it is hit), like hand-drawn animation; it still moves every frame. The 28 most recent drawings are kept.
  const kept = new Map(), KEEP = 28;
  let nowT = -1, left = 0; // at most 3 routine redraws a frame, so a crowd costs no more than a few creatures
  /** Shared frame of every creature: aura, shadow, flinch and white flash on a hit, health bar and warning mark.
      o: sh [rx, ry, alpha] shadow, air height, flip false to always face the viewer, k extra scale, R half size of the drawing. */
  const frame = (c, e, o, fn) => {
    const d = CREATURES[e.type], base = CREATURES[d.look] || d, sc = (e.r / base.r) * (o.k || 1), t = e.anim, face = e.dx >= 0 ? 1 : -1, h = clamp((e.flash || 0) / 0.14, 0, 1), x = e.x, y = e.y;
    const m = o.flip === false ? 1 : face;
    c.save();
    if (e.rare) {
      const ay = y - 9 * sc; circ(c, x, ay, e.r * 1.9 + sin(t * 5) * 2, 'rgba(255,185,56,.15)'); circ(c, x, ay, e.r * 1.45, 'rgba(185,140,255,.2)');
      for (let i = 0; i < 6; i++) { const p = (t * 0.5 + i / 6) % 1, a = i * 2.4 + t * 0.6; circ(c, x + cos(a) * e.r * 1.5, y + 4 - p * e.r * 3, 1.7 * (1 - p), i % 2 ? '#ffd97a' : '#dcc8ff'); }
    }
    if (o.sh) { shadow(c, x, y, o.sh[0] * sc, o.sh[1] * sc, (o.sh[2] || 0.26) * 0.8); if (!(o.air > 0)) ell(c, x + 1.5 * sc, y + 0.6, o.sh[0] * sc * 0.86, o.sh[1] * sc * 0.55, 'rgba(18,20,66,.26)'); } // soft shadow, darker where it touches
    const body = (q) => {
      q.save(); q.translate(x, y - (o.air || 0));
      if (h) { q.rotate(clamp((e.kx || 0) / 230, -1, 1) * 0.2 * h); q.scale(1 + 0.12 * h, 1 - 0.14 * h); }
      q.scale(sc * m, sc); L = [-m, -1]; actPose(q, e, ACT[e.type], m === face && o.flip !== false); fn(q, t, h, m); L = [-1, -1]; q.restore();
    };
    {
      // Drawn to a small buffer, then lit as one body: warm sun on the upper left, deep blue shade low on the far side.
      // On a hit the whole creature flares white for a moment instead, keeping its shapes.
      const tr = c.getTransform(), s = clamp(abs(tr.a), 1, 3), dv = abs(tr.a) || 1, R = (o.R || 44) * sc, px = Math.ceil(R * 2 * s), air = o.air || 0;
      let b = kept.get(e); const hit = h > 0;
      if (b) kept.delete(e); // moved to the newest end below
      else { if (kept.size >= KEEP) { const k = kept.keys().next().value; b = kept.get(k); kept.delete(k); } else { const cv = document.createElement('canvas'); b = { cv, c: cv.getContext('2d') }; } b.st = null; }
      kept.set(e, b);
      if (Game.time !== nowT) { nowT = Game.time; left = 3; }
      const age = abs(t - b.t);
      if (b.st !== e.state || b.ty !== e.type || b.px !== px || b.m !== m || b.hit !== hit || b.aw !== e.awake || b.still !== e.still || b.mv !== e.moving || b.atk !== e.atk || b.co !== e.combo || (e.atk === 'strike' && age >= 0.03) || (hit ? age >= 0.03 : age >= 0.055 && (left-- > 0 || age > 0.25))) {
        if (b.px !== px || b.cv.width !== px) b.cv.width = b.cv.height = px;
        Object.assign(b, { st: e.state, ty: e.type, px, m, hit, aw: e.awake, still: e.still, mv: e.moving, atk: e.atk, co: e.combo, t });
        const q = b.c, x0 = x - R, y0 = y - air - R * 1.45; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, px, px); q.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
        body(q);
        q.globalCompositeOperation = 'source-atop';
        if (hit) q.fillStyle = 'rgba(255,255,255,' + 0.86 * Math.min(1, h * 1.8) + ')';
        else {
          const gy = y - air + (air > 10 && !e.air ? e.r * 1.1 : 0), g = q.createLinearGradient(x - e.r, gy - e.r * 2.3, x + e.r * 0.9, gy + e.r * 0.15);
          g.addColorStop(0, 'rgba(255,246,206,.24)'); g.addColorStop(0.4, 'rgba(255,246,206,0)'); g.addColorStop(0.52, 'rgba(16,26,92,0)'); g.addColorStop(1, 'rgba(16,26,92,.46)'); q.fillStyle = g;
        }
        q.fillRect(x0, y0, R * 2, R * 2); q.globalCompositeOperation = 'source-over';
      }
      const bx = (Math.round((x - R) * dv + tr.e) - tr.e) / dv, by = (Math.round((y - air - R * 1.45) * dv + tr.f) - tr.f) / dv; // on whole pixels, so it stays crisp
      c.drawImage(b.cv, bx, by, px / s, px / s);
    }
    if (o.sh && !(o.air > 0)) rooted(c, x, y, o.sh[0] * sc);
    if (e.state === 'dizzy') stars(c, x, y - e.r * 2.05, e.r * 0.95, t, d.boss ? 1.7 : 1);
    c.restore();
    const hi = o.top || (d.look === 'wisp' || e.type === 'wisp' ? 22 : 12);
    if (e.hp < e.maxHp && !d.boss && !d.passive) {
      const w = 22 * sc, yy = y - e.r * 2 - hi;
      rrect(c, x - w / 2 - 1, yy - 1, w + 2, 5.5, 2.7, 'rgba(20,14,40,.85)'); rrect(c, x - w / 2, yy, w, 3.5, 1.8, '#5a2a44');
      const f = w * clamp(e.hp / e.maxHp, 0, 1); if (f > 0.5) { rrect(c, x - w / 2, yy, f, 3.5, 1.8, e.rare ? PAL.gold : '#ff5d6c'); rrect(c, x - w / 2 + 0.6, yy + 0.5, Math.max(0, f - 1.2), 1, 0.5, 'rgba(255,255,255,.55)'); }
    }
    if (WARN[e.state] && !o.quiet) { // the "about to strike" mark: it beats like a pulse
      const s = (d.boss ? 1.45 : 1) * (1 + 0.14 * abs(sin(t * 13))), my = y - e.r * 2 - (d.boss ? 30 : hi + 3);
      c.save(); c.translate(x, my); c.scale(s, s); c.rotate(sin(t * 26) * 0.07);
      const p = G([-2.4, -11, 2.4, -11, 1.3, -3, -1.3, -3]);
      c.lineJoin = 'round'; c.strokeStyle = '#3a0f26'; c.lineWidth = 3.4; c.stroke(p); circ(c, 0, 0.3, 3.6, '#3a0f26'); c.strokeStyle = '#fff'; c.lineWidth = 1.3; c.stroke(p); circ(c, 0, 0.3, 2.5, '#fff');
      c.fillStyle = '#ff4560'; c.fill(p); circ(c, 0, 0.3, 1.8, '#ff4560'); c.restore();
    }
  };
  /** A leg from hip to foot with a bent knee and a hoof or paw. */
  const leg = (c, x, y, ph, on, o) => { // ph: step phase, on: how far it swings
    const fx = x + sin(ph) * o.sw * on + (o.dx || 0), fy = -Math.max(0, cos(ph)) * o.up * on - (o.lift || 0), kx = (x + fx) / 2 + o.kn, ky = (y + fy) / 2;
    tube(c, C([x, y, kx, ky, fx, fy - 1]), o.w, o.pal);
    const h = o.hoof || 1; blob(c, S([fx - 1.6 * h, fy - 2 * h, fx + 1.4 * h, fy - 2.2 * h, fx + 2.6 * h, fy + 0.3, fx - 1.8 * h, fy + 0.3]), o.foot, 0.4, 0.8);
  };

  // ---------- Spine Boar, and the Thorn King ----------
  const HOG = { skin: ['#5c2a35', '#a8583a', '#cd7f47', '#e6a261'], face: ['#7a3c3a', '#c98350', '#eab070'], snout: ['#93505a', '#e59a86', '#f8c3a4'], leg: ['#472339', '#7d4337', '#a8613f'], far: ['#33203a', '#54303a', '#6a3d3c'], hoof: ['#2a1c30', '#4a3444', '#6b5058'], q: ['#3a2338', '#7d5548', '#f3ddab'], q2: ['#4b2a38', '#a37152', '#ffeec4'] };
  const KING = { skin: ['#3c2348', '#74465f', '#9a6478', '#bd8592'], face: ['#4a2a4c', '#8d5a70', '#b98292'], snout: ['#6e3a58', '#b8708a', '#dc9cae'], leg: ['#2c1c3a', '#573650', '#7a5068'], far: ['#241a34', '#3a2844', '#4a3450'], hoof: ['#1e1628', '#3a2e44', '#584a60'], q: ['#241d38', '#5a4668', '#b9a0c8'], q2: ['#2f2340', '#6d5478', '#d8c2e2'] };
  const boar = (c, e) => {
    const king = e.type === 'briar', P2 = king ? KING : HOG, st = e.state, W = st === 'windup', B = st === 'burstWind', ch = st === 'charge', dz = st === 'dizzy', tired = st === 'recover' || st === 'rest';
    frame(c, e, { sh: [13, 5], k: king ? 2 : 1, R: 34 }, (q, t, h) => {
      const w = W ? wnd(e, king ? 0.85 : 0.62) : B ? clamp(1 - e.t / 0.85, 0, 1) : 0, sp = ch ? 26 : 11, on = e.moving ? 1 : 0, br = sin(t * (tired ? 9 : 2.6)) * (tired ? 0.5 : 0.35);
      if (W || B) q.translate(sin(t * 70) * (0.4 + w * 0.7), 0);
      const lean = ch ? 0.13 + sin(t * 26) * 0.05 : W ? -0.04 - w * 0.07 : dz ? sin(t * 5) * 0.07 : 0, hop = on ? -abs(sin(t * sp / 2)) * (ch ? 3.2 : 1.6) : 0;
      const paw = W ? { sw: 5, up: 4 } : null, LG = { w: 3.8, kn: 0.8, sw: ch ? 6 : 3.4, up: ch ? 4 : 2.4 }, sq = B ? w * 2.5 : W ? w * 1.4 : dz ? 1.4 : 0;
      leg(q, -5.5, -6 + hop, t * sp + PI, on, { ...LG, pal: P2.far, foot: P2.hoof }); leg(q, 7.5, -6 + hop, t * sp + PI * (ch ? 0.35 : 0), on, { ...LG, pal: P2.far, foot: P2.hoof, dx: dz ? 2 : 0 });
      q.save(); q.translate(-(W ? w * 2.4 : 0), hop + sq); q.rotate(lean);
      const raise = B ? w : W ? w * 0.8 : 0, flat = ch ? 0.55 : tired || dz ? 0.35 : 0;
      const row = (n, rr, a0, a1, len, wd, j) => { const o = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = PI + a0 + u * (a1 - a0), wob = sin(t * 3 + i * 1.7 + j) * 0.04; o.push([-1 + cos(a) * 12.4 * rr, -10 + sin(a) * 8.6 * rr - br * 0.5, a - 0.42 + raise * 0.34 - flat + wob, len * (0.78 + 0.34 * sin(u * PI) + 0.1 * sin(i * 5 + j)) * (1 + raise * 0.28), wd]); } return o; };
      tube(q, C([-11, -8, -14.5, -8 + sin(t * 6), -15.5, -11 + sin(t * 6) * 1.6]), 1.5, P2.leg); // tail
      quills(q, row(10, 0.94, -0.02, 2.0, 10.5, 2), P2.q);
      blob(q, S([-12, -8, -10.6, -14.2 - br, -4, -18 - br, 3, -18 - br, 9, -14, 10, -7, 5, -2.6 + br * 0.5, -3, -2.4 + br * 0.5, -10, -4]), P2.skin, 1.15);
      for (const [x, y] of [[-5, -5.4], [-1.6, -4.4], [2, -4.9], [-8, -7.4]]) strk(q, C([x, y, x + 0.8, y + 1.2, x + 0.2, y + 2.2]), P2.skin[0], 0.7); // coarse hair on the flank
      quills(q, row(8, 0.74, 0.1, 1.95, 7.6, 1.8, 2), P2.q2, 0.6);
      quills(q, row(6, 0.46, 0.2, 1.9, 5.6, 1.5, 4), P2.q2, 0.6);
      if (king) { // briar vines and blossoms grown right through his hide
        strk(q, C([-11, -7, -6, -11, -2, -7, 4, -10, 7, -5]), '#1f4a3a', 2); strk(q, C([-11, -7.3, -6, -11.3, -2, -7.3, 4, -10.3, 7, -5.3]), '#4f9a52', 0.9);
        for (const [x, y, r] of [[-7, -15, 2.1], [0.5, -17.5, 2.3], [-11, -10, 1.7], [-2, -7, 1.5]]) { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3; circ(q, x + cos(a) * r * 0.8, y + sin(a) * r * 0.8, r * 0.62, i < 3 ? '#c2447c' : '#f08ab4'); } circ(q, x, y, r * 0.42, '#ffe27a'); }
      }
      // the head, low and heavy
      at(q, 8.5, -9, (W ? 0.2 * w + sin(t * 30) * 0.03 : ch ? 0.22 : dz ? 0.3 + sin(t * 5) * 0.12 : tired ? 0.16 : sin(t * 1.3) * 0.05) - lean * 0.5, () => {
        blob(q, S([-3.4, -4, -3.8, -8.5, -1.4, -10 + (W ? 1.6 : 0), 0.8, -6]), P2.skin, 0.6); // far ear
        blob(q, S([-4, -4.6, 0, -6.4, 4, -4.6, 7.6, -1.4, 10, 0.4, 10.2, 4, 6, 5.8, 0, 5.4, -4, 2]), P2.face, 0.8);
        blob(q, E(9.9, 2.1, 1.7, 2.9, -0.12), P2.snout, 0.35, 0.8); circ(q, 10.3, 1.1, 0.55, OUT); circ(q, 10.4, 3, 0.55, OUT);
        strk(q, C([8.8, 5, 6.2, 4.6, 4.4, 5.2]), P2.face[0], 0.8);
        blob(q, S([5.2, 4.8, 6.9, 5, 8.8, 1, 9, -2.8, 7.2, 0.6]), TOOTH, 0.35, 0.7); // tusk
        blob(q, S([-3.6, -3.6, -5.6, -8.2, -3.6, -10.4 + (W || ch ? 2 : 0), -0.4, -5.2]), P2.skin, 0.6); poly(q, [-3.4, -5, -4.3, -8, -2, -5.4], P2.snout[1]);
        if (dz) { strk(q, C([1.4, -2.6, 4.2, 0]), OUT, 1); strk(q, C([4.2, -2.6, 1.4, 0]), OUT, 1); }
        else eye(q, 2.9, -1.4, king ? 1.9 : 2.1, { lx: 0.3, angry: W || ch || B ? 1 : 0, skin: P2.face[1], shut: h > 0.4 || (!W && !ch && blink(e, t)), lid: tired ? 0.45 : 0 });
        strk(q, C([0.4, -4.2, 2.8, W || ch ? -3 : -4.6, 5.2, W || ch ? -2 : -3.6]), P2.face[0], 1.1); // brow
        if (W || ch) puff(q, 11.5, 2, t, 3, '255,255,255', 1);
        if (dz) blob(q, S([6.4, 5, 8.2, 5, 8.6, 8, 7, 8.4]), ['#a8405a', '#f48aa0'], 0.4, 0.6);
      });
      q.restore();
      leg(q, -7.5, -5 + hop + sq * 0.5, t * sp, on, { ...LG, pal: P2.leg, foot: P2.hoof, dx: dz ? -2 : 0 });
      if (paw) leg(q, 5, -5 + sq * 0.5, t * 17, 1, { ...LG, ...paw, pal: P2.leg, foot: P2.hoof }); else leg(q, 5, -5 + hop + sq * 0.5, t * sp + PI * (ch ? 1.35 : 1), on, { ...LG, pal: P2.leg, foot: P2.hoof, dx: dz ? 1.5 : 0 });
      if (W) puff(q, 3, 0, t, 3, '222,205,170', -1, 1.6);
    });
  };
  ART_FOES.hog = ART_FOES.briar = boar;

  // ---------- Avalanche Ram ----------
  const RAM = { wool: ['#6f7fa6', '#b9c8de', '#e6eef8', '#ffffff'], face: ['#3a3450', '#5f5a78', '#847f9c'], horn: ['#6a4a3e', '#c49a62', '#f0d9a0'], leg: ['#332c48', '#565070', '#7a7594'], far: ['#2a2540', '#3e3856', '#4c4666'], hoof: ['#1e1a2c', '#3a3448', '#565068'] };
  ART_FOES.ram = (c, e) => {
    const st = e.state, W = st === 'windup', ch = st === 'charge', dz = st === 'dizzy', tired = st === 'recover', stamp = e.atk === 'strike';
    frame(c, e, { sh: [13, 5], R: 44 }, (q, t, h) => {
      const w = W ? wnd(e, 0.62) : 0, up = W && e.atk ? soft(Math.min(1, w * 1.3)) : 0, foreUp = up * 2.6, sp = ch ? 26 : 10, on = e.moving ? 1 : 0, hop = on ? -abs(sin(t * sp / 2)) * (ch ? 3 : 1.4) : 0, br = sin(t * (tired ? 9 : 2.4)) * 0.4, LG = { w: 3.2, kn: 0.6, sw: ch ? 6 : 3.2, up: ch ? 4 : 2.2, foot: RAM.hoof };
      if (up) { q.translate(-8, 0); q.rotate(-0.62 * up); q.translate(8, 0); } else if (W) q.translate(sin(t * 70) * (0.4 + w * 0.7) - w * 2.4, 0); // it rears up on its hind legs, then brings its whole weight down
      leg(q, -5, -7 + hop, t * sp + PI, on, { ...LG, pal: RAM.far }); leg(q, 7, -7 + hop, t * sp + PI * (ch ? 0.35 : 0), on, { ...LG, pal: RAM.far, dx: foreUp * 1.6, lift: foreUp * 1.5 });
      q.save(); q.translate(0, hop + (W ? w * 1.2 : dz ? 1 : 0)); q.rotate(ch ? 0.12 : W ? -0.06 * w : dz ? sin(t * 5) * 0.06 : 0);
      blob(q, fur([-13, -11, -11.5, -8, -13.5, -7, -15.5, -9], 2, 0.8), RAM.wool, 0.5);
      blob(q, fur([-12, -9, -11, -15, -5, -18.6 - br, 3, -18.6 - br, 9, -15, 10, -8, 5, -4, -3, -3.6, -10, -5], 3, 1.3, -0.3), RAM.wool, 1.1);
      for (const [x, y] of [[-8, -12], [-3.5, -14.5], [1.5, -13], [-5.5, -8.5], [0, -8.5], [5, -10.5], [4, -15]]) { q.strokeStyle = '#a4b6d2'; q.lineWidth = 0.9; q.beginPath(); q.arc(x, y, 1.9, 0.4, 3.6); q.stroke(); } // curls
      quills(q, [[-7, -17, -2, 4, 1.2], [-2, -18.6, -1.7, 5, 1.3], [3, -18, -1.4, 4, 1.2]], ['#5f8fc0', '#a8dcf4', '#ffffff'], 0.6); // ice frozen into the fleece
      at(q, 9.5, -12, (W ? 0.5 * w : ch ? 0.62 : dz ? 0.35 + sin(t * 5) * 0.1 : tired ? 0.25 : sin(t * 1.3) * 0.05), () => {
        blob(q, S([-2, -4, 2, -5, 5, -2, 8, 1.5, 8.2, 4.6, 5, 5.6, 1, 4.6, -2, 2]), RAM.face, 0.7);
        ell(q, 7.6, 3.2, 1.2, 1.7, '#a8a3bd'); circ(q, 8, 2.8, 0.45, OUT);
        if (dz) { strk(q, C([2.4, -1.6, 4.8, 0.8]), '#fff', 0.9); strk(q, C([4.8, -1.6, 2.4, 0.8]), '#fff', 0.9); } else eye(q, 3.7, -0.4, 1.9, { col: '#3f8fd8', col2: '#a8e4ff', slit: 'h', angry: W || ch ? 1 : 0, skin: RAM.face[1], shut: h > 0.4 || (!W && !ch && blink(e, t)), lid: tired ? 0.45 : 0 });
        const horn = C([-1.5, -4, 1.6, -8.4, -3, -11, -8, -7.6, -7.6, -1.6, -3.4, 0.6, -1, -2.2]);
        tube(q, horn, 4, RAM.horn, 0.9); for (const [x, y, a] of [[0.6, -7, 0.3], [-2.6, -10.4, 1.4], [-6, -9.4, 2.3], [-8, -5.4, 3.1], [-6.6, -1.2, 4]]) line(q, x - cos(a) * 1.8, y - sin(a) * 1.8, x + cos(a) * 1.8, y + sin(a) * 1.8, 'rgba(90,50,50,.7)', 0.7); // ridges
        if (W || ch) puff(q, 9, 3, t, 3, '255,255,255', 1);
      });
      q.restore();
      leg(q, -7, -6 + hop, t * sp, on, { ...LG, pal: RAM.leg }); if (W && !up) leg(q, 5, -6, t * 17, 1, { ...LG, sw: 5, up: 4, pal: RAM.leg }); else if (up) leg(q, 5, -7, 0, 0, { ...LG, pal: RAM.leg, dx: 5 * up, lift: 3 + sin(t * 20) * 1.2 }); else leg(q, 5, -6 + hop, t * sp + PI * (ch ? 1.35 : 1), on, { ...LG, pal: RAM.leg });
      if (W && !up) puff(q, 3, 0, t, 3, '240,248,255', -1, 1.6);
      if (stamp) for (let i = 0; i < 7; i++) { const u = e.atkT, x = 3 + i * 2; circ(q, x + (i - 3) * u * 4, -sin(Math.min(1, u) * PI) * (3 + i % 3 * 3), 2.4 * (1 - u * 0.5), i % 2 ? '#ffffff' : '#c4d8f0'); }
    });
  };

  // ---------- Spark Moth, Frost Moth ----------
  const MOTH = {
    wisp: { w: ['#8f4a2e', '#dd8f38', '#ffc95c', '#ffe9a0'], w2: ['#7c3f34', '#c0702e', '#eda544'], rim: '#6a3230', spot: ['#5a2f7a', '#b98cff', '#fff3c0'], fur: ['#a8693c', '#eec06a', '#fff0bf', '#ffffff'], ab: ['#c46a1e', '#ffb42e', '#ffe27a', '#fffbe0'], ant: '#7a4028', glow: '255,214,96' },
    frostmoth: { w: ['#4a6aa8', '#7fb4e0', '#b8e2f6', '#eefaff'], w2: ['#435c98', '#6a98cf', '#97c9ea'], rim: '#38508c', spot: ['#3a4a9a', '#8f7cf0', '#ffffff'], fur: ['#7d94c0', '#cfe0f2', '#f4faff', '#ffffff'], ab: ['#3f86c4', '#74c8ec', '#bfeefc', '#ffffff'], ant: '#46609c', glow: '150,220,255' },
  };
  const moth = (c, e) => {
    const M = MOTH[e.type], ice = e.type === 'frostmoth', sw = e.state === 'swell', hit = e.atk === 'strike', dim = e.atk === 'recover', p = sw ? wnd(e, 0.72) : hit ? (ice ? 0.35 : 1 - e.atkT) : 0, fl = Math.sin(e.anim * 3) * 3, big = 1 + p * 0.5;
    frame(c, e, { sh: [8, 3.2, 0.17], flip: false, air: 16 - fl, R: 68 }, (q, t, h) => {
      q.scale(big, big);
      const gr = 19 + sin(t * 4) * 1.5 + p * 4, g = q.createRadialGradient(0, 2, 1, 0, 2, gr); g.addColorStop(0, 'rgba(' + M.glow + ',' + (0.5 + p * 0.35) + ')'); g.addColorStop(1, 'rgba(' + M.glow + ',0)'); q.fillStyle = g; q.fillRect(-gr, 2 - gr, gr * 2, gr * 2);
      if (sw) for (let i = 0; i < 8; i++) { const u = (t * 2.2 + i / 8) % 1, a = i * 0.785 + t; circ(q, cos(a) * 19 * (1 - u), 3 + sin(a) * 19 * (1 - u), 0.6 + u, M.ab[3]); } // light drawn in before the shot
      const beat = sin(t * (sw ? 34 : hit && ice ? 46 : dim ? 12 : 22)), op = hit ? 1.06 + 0.1 * beat : 0.84 + 0.16 * beat, tilt = hit ? 0.42 + 0.3 * beat : dim ? 0.34 - 0.12 * beat : -0.16 * beat - p * 0.55, look = clamp((e.dx || 0), -1, 1);
      mirror(q, () => {
        q.save(); q.scale(op, 1); q.rotate(tilt);
        blob(q, S([1, 1, 7, 2, 12, 5.5, 11.5, 11, 8, 11.6, 5.6, 14.6, 3.6, 10, 1, 5]), M.w2, 0.8);
        circ(q, 8, 7.4, 1.7, M.spot[0]); circ(q, 8, 7.4, 0.9, M.spot[1]);
        const up = [1, -1, 5, -8, 11, -13, 16.5, -13.4, 18, -9, 16.4, -6.4, 17, -2.6, 13, 1.2, 6, 2.6];
        blob(q, S(up), M.w, 1);
        q.save(); q.clip(S(up)); strk(q, S(up), M.rim, 2.4); for (const [x, y] of [[16, -11], [15.6, -7.4], [15.4, -3.8], [12.6, -11.8]]) circ(q, x, y, 0.75, M.spot[2]); for (const [x, y] of [[14, -11], [15, -5], [10, 0]]) strk(q, C([1, 0, x * 0.5, y * 0.6 - 0.6, x, y]), 'rgba(80,40,60,.28)', 0.6); q.restore();
        circ(q, 11, -6.6, 3.1, M.w[3]); circ(q, 11, -6.6, 2.4, M.spot[0]); circ(q, 11, -6.6, 1.5, M.spot[1]); circ(q, 10.4, -7.3, 0.6, '#fff');
        if (ice) quills(q, [[15, -12.6, -0.7, 5, 1.1], [17, -6, 0.1, 4, 1], [13, 0.6, 0.8, 4, 1]], ['#6fa8dc', '#d8f4ff', '#ffffff'], 0.5);
        q.restore();
      });
      const swg = sin(t * 5) * 1.8, bw = 3.7 + p * 2.6, ab = S([-bw * 0.8, 3, bw * 0.8, 3, bw, 6.5, swg * 0.4 + bw * 0.75, 10.5, swg, 14.4 + p, swg * 0.4 - bw * 0.75, 10.5, -bw, 6.5]);
      blob(q, ab, p > 0.55 && sin(t * 40) > 0 ? ['#ffd98a', '#fff4c8', '#ffffff', '#ffffff'] : dim ? M.ab.slice(0, 2) : M.ab, 0.7); // the lamp, burnt low once it has let go
      q.save(); q.clip(ab); for (let i = 0; i < 3; i++) strk(q, C([-6, 5.4 + i * 2.9, swg * 0.3, 6.8 + i * 2.9, 6, 5.4 + i * 2.9]), M.ab[0], 0.7); q.restore();
      mirror(q, (s) => { const a = C([1.4, -6, 3.4, -11, 7.4, -14 + sin(t * 3 + s) * 0.6]); strk(q, a, OUT, 1.7); strk(q, a, M.ant, 0.9); for (let i = 0; i < 4; i++) { const x = 2.9 + i * 1.2, y = -9.8 - i * 1.2; strk(q, C([x, y, x - 1.7, y - 1.6]), M.ant, 0.6); strk(q, C([x, y, x + 1.9, y + 0.5]), M.ant, 0.6); } });
      blob(q, fur([-6, 1.4, -4.6, -2.4, 0, -4, 4.6, -2.4, 6, 1.4, 3.6, 4.6, 0, 5.8, -3.6, 4.6], 2, 1.1), M.fur, 0.7); // ruff
      blob(q, fur([-4.6, -3, -3, -6.8, 0, -7.6, 3, -6.8, 4.6, -3, 2.6, 0, 0, 0.6, -2.6, 0], 1, 0.6), M.fur, 0.6);
      for (const s of [-1, 1]) eye(q, s * 2.3, -3.2, 1.9, { lx: look * 0.3, ly: 0.1, shut: h > 0.4 || (!sw && blink(e, t)), angry: sw || hit ? -s : 0, skin: M.fur[1], lid: dim ? 0.45 : 0 });
      if (hit) { ell(q, look * 1.2, 0.6, 1.9, 2.2, OUT); ell(q, look * 1.2, 0.9, 1.1, 1.3, M.ab[3]); }
    });
  };
  ART_FOES.wisp = ART_FOES.frostmoth = moth;

  // ---------- Gale Sprite: a knot of wind with a face ----------
  ART_FOES.sprite = (c, e) => {
    const sw = e.state === 'swell', hit = e.atk === 'strike', spent = e.atk === 'recover', p = sw ? wnd(e, 0.72) : 0;
    frame(c, e, { sh: [8, 3.2, 0.16], air: 16 - sin(e.anim * 3) * 3, R: 46 }, (q, t, h) => {
      q.scale(1 + p * 0.45, 1 + p * 0.45);
      const W3 = ['#3f6fa8', '#78bede', '#bdeaf2', '#f2ffff'], turn = t * (sw ? 11 : hit ? 26 : spent ? 2 : 5);
      const ring = (a0, back) => { for (let i = 0; i < 3; i++) { const a = turn + a0 + i * TAU / 3, front = sin(a) > 0; if (front === back) continue; const p1 = new Path2D(); p1.ellipse(0, 1 + i * 2.4, 14 - i * 2, 4.6 - i * 0.6, 0.12, a, a + 1.25); strk(q, p1, 'rgba(50,80,140,.55)', 2.8); strk(q, p1, back ? '#8fc8e4' : '#f2ffff', 1.7); } };
      ring(0, true);
      const wg = sin(t * 6) * 2.4; // the tail of the gust
      blob(q, S([-6, 2, 6, 2, 5, 7, 2 + wg * 0.4, 10, wg - 1, 14.6, wg - 4.6, 15.4, wg - 2.6, 12.4, -2 + wg * 0.4, 9.4, -5.4, 6]), W3, 0.7);
      blob(q, S([-9, 0, -8.4, -6, -3.4, -9.6, 1, -9, 3.4, -13, 8.4, -13.4, 6, -10.6, 8, -6, 9, 0, 5, 5, -4, 5.4]), W3, 1); // body, with a curl of a crest
      strk(q, C([-5.6, 2.4, -1, 4, 4, 2.4, 6, -0.6]), '#5a96c4', 1); strk(q, C([-6.4, -3.6, -4, -7, 0, -7.6]), '#ffffff', 1.2);
      for (const [x, s] of [[-1.6, -1], [4.4, 1]]) eye(q, x, -2.6, 2.1, { lx: 0.25, angry: spent ? 0 : -s, lid: spent ? 0.5 : 0, skin: W3[1], shut: h > 0.4, col: '#6a55e0', col2: '#c9b8ff' });
      if (sw || hit) { ell(q, 1.8, 2.4, 1.6 + p * 1.6, 1.4 + p * 1.8, OUT); ell(q, 1.8, 2.9 + p * 0.6, 1 + p, 0.7 + p, '#fff2a8'); } else strk(q, C([0, 2, 1.8, 1.4, 3.8, 2]), OUT, 1);
      ring(0, false);
    });
  };
  // ---------- Marsh Snapper, Old Snapjaw, Old Ironjaw ----------
  const SNAP = {
    snapper: { sk: ['#1f4a44', '#3d7d4e', '#64a75c', '#98cf74'], jw: ['#1b3f40', '#336a48', '#548f54'], sc: ['#1c4038', '#6f9a4a', '#b4cf6c'], w: '190,236,238' },
    snapjaw: { sk: ['#1d3546', '#35606a', '#54867e', '#86b196'], jw: ['#182c3c', '#2c505c', '#456f70'], sc: ['#1d3040', '#6d7f62', '#b9bf86'], w: '190,236,238' },
    ironjaw: { sk: ['#3b2a34', '#74503c', '#a0744c', '#c89c66'], jw: ['#2c2c3c', '#59606f', '#8b95a4', '#c0c9d2'], sc: ['#3a2430', '#a0522f', '#dc8a4a'], w: '205,224,226' },
  };
  const snap = (c, e) => {
    const K = SNAP[e.type], old = e.type !== 'snapper', iron = e.type === 'ironjaw', st = e.state;
    frame(c, e, { flip: false, R: 40 }, (q, t, h, m) => {
      const ring = (rx, a) => { q.strokeStyle = 'rgba(240,252,255,' + a + ')'; q.lineWidth = 1; q.beginPath(); q.ellipse(0, 1, rx, rx * 0.4, 0, 0, TAU); q.stroke(); };
      if (st === 'lurk') {
        ell(q, 1, 2, 16, 6.5, 'rgba(14,40,58,.28)'); ell(q, 0, 1, 11, 4.4, 'rgba(14,40,58,.3)'); // the bulk of it under the surface
        for (let i = 0; i < 2; i++) { const p = (t * 0.45 + i / 2) % 1; ring(9 + p * 10, 0.6 * (1 - p)); }
        const b = sin(t * 2) * 0.5;
        quills(q, [[-3.4, -2.6 + b, -1.7, 3.2, 1.6], [0, -3.2 + b, -PI / 2, 3.8, 1.8], [3.4, -2.6 + b, -1.44, 3.2, 1.6]], K.sc, 0.6);
        mirror(q, (s) => { blob(q, S([2, 0.4, 2, -4 + b, 5, -6 + b, 8, -4 + b, 8, 0.4]), K.sk, 0.5, 0.8); eye(q, 5, -3 + b, 1.9, { lid: blink(e, t) ? 0.95 : 0.35, skin: K.sk[2], slit: 1, lx: clamp(e.dx, -1, 1) * 0.35 * s }); });
        blob(q, E(0, 2.6 + b * 0.4, 3.2, 1.7), K.sk, 0.4, 0.7); circ(q, -1.1, 2.2, 0.5, OUT); circ(q, 1.1, 2.2, 0.5, OUT);
        strk(q, C([-9, 1.6, -5, 2.4, -3, 4.2]), 'rgba(240,252,255,.75)', 0.9); strk(q, C([9, 1.6, 5, 2.4, 3, 4.2]), 'rgba(240,252,255,.75)', 0.9);
        return;
      }
      const spit = !!e.atk && e.atk !== 'idle', wu = st === 'rise' ? wnd(e, 0.6) : 0, gulp = spit && st === 'rise' ? clamp((wu - 0.42) / 0.4, 0, 1) : 0, blow = spit && e.atk === 'strike';
      const up = st === 'rise' ? (spit ? Math.min(1, wu * 2.4) : wu) : 1, gasp = st === 'gasp', snapd = st === 'snap', open = blow ? 1.15 - e.atkT * 0.35 : gulp ? lerp(0.95, 0.1, gulp) : snapd ? 0.06 : gasp ? 0.5 + sin(t * 9) * 0.14 : up * 0.95, dy = 9 * (1 - up), hy = -8 - open * 9 + dy;
      ell(q, 2, 4, 19, 6.5, 'rgba(14,40,58,.32)'); // dark water round it, no hard shadow
      for (let i = 0; i < 2; i++) { const p = (t * 0.8 + i / 2) % 1; ring(16 + p * 9, 0.7 * (1 - p)); }
      quills(q, [[-9, -9 + dy, -2.1, 7, 2.6], [-4.6, -12 + dy - open * 4, -1.8, 8, 2.8], [0, -13 + dy - open * 6, -PI / 2, 9, 3], [4.6, -12 + dy - open * 4, -1.34, 8, 2.8], [9, -9 + dy, -1.04, 7, 2.6]], K.sc); // back plates
      blob(q, S([-15, 1 + dy, -15.6, -8 + dy, -12, hy - 1, 12, hy - 1, 15.6, -8 + dy, 15, 1 + dy]), K.sk, 1); // cheeks and hinge
      const BILE = ['#3f6a2a', '#7fb23c', '#b4e05a', '#e6ff9c']; if (gulp) for (const s of [-1, 1]) blob(q, E(s * (12.5 + gulp * 2), -6.5 + dy, 4 + gulp * 5 + sin(t * 40) * 0.4, 4 + gulp * 4.4), gulp > 0.5 ? BILE : K.sk, 0.8); // cheeks filling with poison
      const mouth = S([-13, -4 + dy, -12.4, hy + 0.5, 0, hy - 2, 12.4, hy + 0.5, 13, -4 + dy, 0, 1 + dy]);
      q.fillStyle = '#3d1230'; q.fill(mouth); q.save(); q.clip(mouth); ell(q, 0, hy + 1, 13, 4 + open * 3, '#5e1a3c'); ell(q, 0, -1 + dy, 9.6, 5 + open * 1.5, '#c84a72'); ell(q, -0.8, -1.8 + dy, 7.8, 3.6 + open * 1.4, '#f07d98'); strk(q, C([0, -5 + dy, 0, 2 + dy]), '#b23c66', 1); if (blow) { ell(q, 0, -4 + dy, 8, 6, '#7fb23c'); ell(q, 0, -5 + dy, 5.4, 4, '#dcff8c'); } q.restore();
      const jaw = S([-16.4, -5 + dy, -14.4, 1.5 + dy, -8, 5 + dy, 0, 6 + dy, 8, 5 + dy, 14.4, 1.5 + dy, 16.4, -5 + dy, 13, -4.4 + dy, 8, -1.4 + dy, 0, -0.2 + dy, -8, -1.4 + dy, -13, -4.4 + dy]);
      const lt = []; for (let i = -2; i <= 2; i++) lt.push([i * 5 + 2.2, -0.4 + dy - abs(i) * 0.9, -PI / 2, 4.6, 1.5]);
      quills(q, lt.slice(0, 4), TOOTH, 0.6); blob(q, jaw, K.jw, 0.8);
      if (iron) for (const x of [-10, -5, 0, 5, 10]) { circ(q, x, 3 - abs(x) * 0.13 + dy, 1.1, OUT); circ(q, x - 0.2, 2.8 - abs(x) * 0.13 + dy, 0.8, '#dfe6ec'); } else for (const [x, y] of [[-8, 2], [-3, 3.6], [3, 3.6], [8, 2]]) ell(q, x, y + dy, 1.6, 0.9, K.jw[2]);
      if (gasp) { const sw = sin(t * 9) * 0.8; blob(q, S([1.5, -1 + dy, 7, -1.6 + dy, 7.6, 4 + sw, 6, 8 + sw, 3.4, 7.4 + sw, 2.4, 3]), ['#b23c66', '#f07d98', '#ffb0c0'], 0.5, 0.7); } // tongue hanging out: hit it now
      // the upper jaw, a scaled dome
      const top = S([-15.6, hy + 1.6, -15, hy - 4, -9, hy - 7.6, 0, hy - 8.6, 9, hy - 7.6, 15, hy - 4, 15.6, hy + 1.6, 9, hy + 0.9, 0, hy + 2.6, -9, hy + 0.9]), ut = []; for (let i = -2; i <= 2; i++) ut.push([i * 5.2, hy + 0.8 - (abs(i) === 2 ? 0.6 : 0), PI / 2, abs(i) === 1 ? 6.2 : 4.8, 1.8]);
      quills(q, ut, TOOTH, 0.6); blob(q, top, K.sk, 1.1);
      for (const [x, y, r] of [[-3, -6.2, 1.5], [1.4, -6.8, 1.7], [-11, -3.4, 1.4], [11, -3.2, 1.4], [-6, -3, 1.1], [6, -3, 1.1]]) { ell(q, x, hy + y, r, r * 0.7, K.sk[1]); ell(q, x - 0.3, hy + y - 0.3, r * 0.6, r * 0.4, K.sk[3]); }
      for (const s of [-1, 1]) { ell(q, s * 2.4, hy - 1.4, 1.1, 0.8, OUT); }
      if (iron) { poly(q, [-3, hy - 8.4, 3, hy - 8.4, 2.4, hy - 3.4, -2.4, hy - 3.4], '#6b7484'); poly(q, [-3, hy - 8.4, 0, hy - 8.4, 0, hy - 3.4, -2.4, hy - 3.4], '#a7b1be'); circ(q, 0, hy - 6, 0.9, '#e8eef2'); }
      if (old && !iron) { strk(q, C([-12.4, hy - 6, -9.4, hy - 1.4]), '#d8a6a0', 1); for (const [x, y] of [[9, -5.4], [11.4, -4.4], [-1, -8]]) { circ(q, x, hy + y, 1.5, OUT); circ(q, x, hy + y, 1.1, '#e8e2cf'); circ(q, x, hy + y, 0.45, '#6d6a72'); } strk(q, C([4, hy - 8.4, 5, hy - 5, 3.6, hy - 2.6, 4.6, hy]), '#6fa35a', 1.6); } // scar, barnacles, weed
      mirror(q, (s) => {
        blob(q, S([3, hy - 5.6, 3, hy - 9.6, 7, hy - 11.6, 11, hy - 9.4, 11, hy - 5]), K.sk, 0.7);
        eye(q, 7, hy - 7.6, 2.5, { slit: 1, lx: clamp(e.dx, -1, 1) * 0.3 * s, lid: gasp ? 0.42 : 0, skin: K.sk[2], shut: h > 0.4, angry: st === 'rise' || snapd ? -1 : 0 });
      });
      // the water it broke through: foam and drops in front
      q.fillStyle = 'rgba(' + K.w + ',.55)'; q.fill(S([-18, 3, -10, 5.4, 0, 6.6, 10, 5.4, 18, 3, 13, 8, 0, 10, -13, 8]));
      for (let i = 0; i < 8; i++) { const a = 0.25 + i * 0.38; circ(q, cos(a) * 16.5, 3 + sin(a) * 4.4 + sin(t * 5 + i) * 0.4, 1.5 + sin(t * 4 + i * 2) * 0.5, '#f4fdff'); }
      if (st === 'rise') for (let i = 0; i < 6; i++) { const p = (t * 2 + i / 6) % 1, x = -13 + i * 5.2; line(q, x, hy + 2 + p * 8, x, hy + 4 + p * 9, 'rgba(225,248,255,' + 0.85 * (1 - p) + ')', 1.1); }
      if (blow) { const sx = cos(e.atkA), sy = sin(e.atkA); for (let i = 0; i < 9; i++) { const u = (i / 9 + e.atkT) % 1, o = (i % 3 - 1) * 5; circ(q, sx * (8 + u * 22) - sy * o * u, -9 + sy * (4 + u * 18) + sx * o * u - sin(u * PI) * 6, 2.6 * (1 - u * 0.6), i % 2 ? '#8bcf46' : '#dcff8c'); } }
      else if (spit && gasp) { const u = (t * 1.1) % 1; circ(q, 6, 7 + u * 5, 1.5 * (1 - u * 0.5), '#a6dc50'); circ(q, -9, 2 + u * 7, 1.2 * (1 - u * 0.5), '#a6dc50'); } // it still drips
      if (snapd && !spit) for (let i = 0; i < 9; i++) { const a = PI + (i + 0.5) * PI / 9; line(q, cos(a) * 19, -2 + sin(a) * 15, cos(a) * 24, -2 + sin(a) * 20, '#eafcff', 1.6); }
    });
  };
  ART_FOES.snapper = ART_FOES.snapjaw = ART_FOES.ironjaw = snap;

  // ---------- Bog Toad ----------
  const TOAD = { sk: ['#2f4a34', '#5d8440', '#86ad4c', '#b5d068'], far: ['#25392f', '#456238', '#5d7e42'], belly: ['#9a9a62', '#d6d79a', '#f2efc4'], wart: '#4a6a34' };
  ART_FOES.toad = (c, e) => {
    const air = e.air || 0, W = e.state === 'windup', hopU = air > 0.4 && e.atk !== 'strike', lp = e.state === 'leap' || hopU, lash = e.atk === 'strike' || (e.atk === 'recover' && e.lick > 4), sated = e.atk === 'recover' && !lash;
    if (lp) e.artLand = e.anim; // remembers the landing, so it can squash
    const since = lp ? 9 : e.anim - (e.artLand === undefined ? -9 : e.artLand), land = since < 0.28 ? 1 - since / 0.28 : 0, k = hopU && e.hopT !== undefined ? clamp(1 - e.hopT / 0.32, 0, 1) : lp ? clamp(1 - e.t / 0.42, 0, 1) : 0, w = W ? wnd(e, 0.6) : 0;
    frame(c, e, { sh: [13 - air * 0.15, 5 - air * 0.06], air, R: 40 }, (q, t, h) => {
      const aimK = e.atk === 'windup' ? clamp((e.atkT || 0) * 2.5, 0, 1) : lash ? 1 : 0, aimT = aimK && e.atkA !== undefined ? clamp(Math.atan2(Math.sin(e.atkA), Math.abs(Math.cos(e.atkA)) + 0.25), -0.85, 0.85) * aimK : 0; e.aimT = aimT; // it rears up or dips to point its mouth along the shot
      const br = sin(t * 3.4), tilt = lp ? lerp(-0.5, 0.45, k) * (hopU ? 0.6 : 1) : aimT, sx = lp ? 1.06 : 1 + w * 0.1 + land * 0.22, sy = lp ? 0.96 : 1 - w * 0.2 - land * 0.32;
      if (W) q.translate(sin(t * 60) * 0.5 * w, 0);
      q.scale(sx, sy); q.translate(0, -7); q.rotate(tilt); q.translate(0, 7);
      const foot = (x, y, pal, a = 0) => at(q, x, y, a, () => blob(q, S([-3, -1.6, 0, -2.2, 3.4, -1.6, 6.4, -0.4, 4.4, 0.4, 6, 1.6, 3, 1.3, 2.6, 2.4, 0, 1.2, -3, 0.8]), pal, 0.35, 0.8));
      if (lp) { tube(q, C([-7, -5, -14, -3, -17, 1]), 3.6, TOAD.far); foot(-19, 1.4, TOAD.far, 2.4); tube(q, C([7, -5, 13, -4]), 2.8, TOAD.far); foot(14, -4, TOAD.far, 0.3); }
      else { foot(9.4, -1.8, TOAD.far); tube(q, C([6, -6, 9, -2.6]), 3, TOAD.far); }
      blob(q, S([-12, -5, -10.6, -11, -5, -15.4, 2, -17 - br * 0.3, 10, -14.6, 14.4, -10, 13.4, -5.4, 7, -2, -2, -1.4, -9, -2]), TOAD.sk, 1.2);
      const sac = 1 + (sated && e.got ? 0.6 + 0.3 * sin(t * 9) : W ? w * 0.75 : 0.12 + 0.12 * br); // the throat swells before it jumps
      const bl = S([-3, -4.6, 4, -7.4, 12.6, -8.6, 13.2 + sac * 0.6, -5, 9 + sac, -1.8 + sac * 0.8, 2, -1.6, -3, -2.2]); q.fillStyle = OUT; blob(q, bl, TOAD.belly, 0.7, 0.5);
      if (W) { ell(q, 8.4, -3.8, 2.4, 1.6, '#fffbe0'); }
      if (lash) { // jaws thrown open: the tongue itself comes from play_attacks.js
        blob(q, S([1, -5, 6, -1, 14, 0.4, 19.6, -2, 17, -4.4, 9, -4]), TOAD.belly, 0.5, 0.8); // lower jaw, dropped
        blob(q, S([2.6, -7, 7, -13, 14, -16.4, 19.4, -13.6, 19, -6, 16, -2, 8, -2.6]), ['#2e0c28', '#6a1f44'], 0.7, 0.9); ell(q, 11.6, -4.4, 5.4, 2.2, '#e0607e');
        blob(q, S([1, -10, 5, -15.4, 13, -18.6, 20.4, -15.4, 19.4, -12.8, 13, -14.6, 7, -11.6]), TOAD.sk, 0.6, 0.8); // upper jaw, thrown back
      } else strk(q, C([2.6, -7.4, 7, -8.6, 13.6, sated && e.got ? -8.4 + sin(t * 9) * 0.5 : -9.6]), OUT, 1.1); // the wide mouth
      strk(q, C([-9.6, -10, -4, -13.8, 1.6, -14.8]), TOAD.sk[0], 1.4);
      for (const [x, y, r] of [[-7, -11.4, 1.8], [-3, -13.4, 1.4], [-9, -7.4, 1.4], [-2, -9.4, 1.6], [1.4, -12.4, 1.2], [-5.6, -8.4, 1]]) { circ(q, x + 0.3, y + 0.4, r, TOAD.sk[0]); circ(q, x, y, r * 0.86, TOAD.sk[1]); circ(q, x + L[0] * r * 0.3, y - r * 0.32, r * 0.45, TOAD.sk[3]); }
      for (const [x, y] of lash ? [[8.4, -19], [2.4, -18]] : [[9.4, -15], [3.4, -16.4]]) { blob(q, E(x, y, 3.9, 3.7), TOAD.sk, 0.7, 0.9); eye(q, x + 0.5, y - 0.3, 2.5, { slit: 'h', lx: 0.18, shut: h > 0.4 || (!W && !lp && blink(e, t)), lid: W ? 0.3 : sated ? 0.5 : lash ? 0 : 0.14, skin: TOAD.sk[2] }); }
      circ(q, 12.8, -11.6, 0.5, OUT);
      if (lp) { tube(q, C([-5, -5, -11, -1.4, -14.6, 3.4]), 4.4, TOAD.sk); foot(-16.6, 4, TOAD.sk, 2.2); tube(q, C([4, -5, 10, -1, 12, 0.6]), 3, TOAD.sk); foot(12.6, 1, TOAD.sk, 0.5); }
      else {
        foot(-9, -1.2, TOAD.sk); blob(q, S([-13.4, -4, -11.4, -9, -6.4, -9.6, -2.6, -6, -4, -1.6, -9, -0.8, -12.6, -1.4]), TOAD.sk, 0.9); // the coiled thigh
        ell(q, -8, -6, 1.6, 1, TOAD.wart); ell(q, -10.6, -4.4, 1, 0.8, TOAD.wart);
        tube(q, C([4.4, -5.4, 5.6, -2]), 3.4, TOAD.sk); foot(5.4, -1, TOAD.sk);
      }
      if (h < 0.1 && !lp) { ell(q, -4.6 * -L[0], -15.2, 2.6, 0.8, 'rgba(255,255,230,.55)', -0.35); } // wet shine
    });
  };

  // ---------- Dune Scorpion, Scorpion Queen ----------
  const SCO = {
    skitter: { sk: ['#6e2f35', '#b8602f', '#dd8e42', '#f6c26c'], leg: ['#5a2834', '#93492e', '#bf7038'], tip: ['#4a2a7a', '#9a6cf0', '#e0ccff'] },
    queen: { sk: ['#4a1838', '#94283f', '#c8483f', '#ee8656'], leg: ['#3a1430', '#702036', '#a03a3c'], tip: ['#4a2a7a', '#b074ff', '#f0e0ff'] },
  };
  const scorp = (c, e) => {
    const K = SCO[e.type], Q = e.type === 'queen', st = e.state, dug = st === 'burrow' || st === 'intro' || st === 'home', up = st === 'emerge' ? (e.atk ? Math.min(1, e.atkT * 1.8) : clamp(1 - e.t / (Q ? 0.75 : 0.55), 0, 1)) : 1;
    frame(c, e, { sh: dug ? null : [14.5, 5], R: 46 }, (q, t, h) => {
      const mound = (k) => {
        q.fillStyle = 'rgba(120,70,60,.3)'; q.fill(E(3, 2.4, 16 * k, 5));
        blob(q, S([-15 * k, 2, -9 * k, -2.6, -3, -6.6 * k - sin(t * 10) * 0.5, 3, -6 * k, 9 * k, -2.4, 15 * k, 2, 7, 4, -7, 4]), ['#b0803e', '#d8ab58', '#ecca7e', '#fbe5a8'], 1, 0);
        strk(q, C([-6, -1.4, -2, -3.6, 1, -1.6, 5, -2.4]), '#9a6a3c', 0.9); strk(q, C([-1.4, -5.4, 0.6, -3.2, 0, -0.4]), '#9a6a3c', 0.9);
        for (let i = 0; i < 5; i++) { const p = (t * 1.7 + i / 5) % 1, a = i * 2.4; circ(q, cos(a) * (6 + p * 9) * k, -3 - sin(p * PI) * 6, 1.3 * (1 - p * 0.6), i % 2 ? '#f3d796' : '#c9964c'); }
      };
      if (dug) { mound(1.02); if (Q) quills(q, [[-3, -5, -1.9, 4, 1.4], [0, -6, -PI / 2, 5.4, 1.6], [3, -5, -1.24, 4, 1.4]], ['#7a4a1e', '#ffc83e', '#fff2b0'], 0.7); return; } // the queen's crest cuts the sand
      q.save(); if (up < 1) { q.beginPath(); q.rect(-46, -60, 92, 63); q.clip(); } q.translate(0, 9 * (1 - up));
      const sway = sin(t * 2.6) * 1.4, ck = st === 'emerge' ? up : 0;
      // jointed legs
      mirror(q, (s) => { for (let i = 0; i < 3; i++) { const w = sin(t * 7 + i * 1.8 + s) * 0.8; tube(q, C([5, -4 - i, 10.4 + i * 0.6, -8 - i * 1.6 + w, 14 - i * 1.4, 1.6 - i * 2.6]), 1.7, K.leg, 0.7); } });
      // the tail, bead by bead, arched over the head
      const pts = [[-1, -9, 4.4], [-6, -12.6, 4], [-9.4, -17, 3.7], [-9.8 - ck * 1.5, -21.8, 3.4], [-6.6 - ck * 3 + sway * 0.6, -26 - ck, 3.1], [-1.6 - ck * 4.5 + sway, -28 - ck * 1.6, 3]];
      const whip = !!e.atk && e.atk !== 'idle'; // play_attacks.js draws the long stinging tail then: only its root shows here
      pts.forEach(([x, y, r], i) => { if (whip && i) return; blob(q, E(x, y, r, r * 0.92), K.sk, 0.6, 0.9); if (Q || i % 2) quills(q, [[x - r * 0.7, y - r * 0.5, -2.5 + i * 0.25, 2.6, 0.9]], K.sk.slice(1), 0.5); });
      if (!whip) { const [tx, ty] = pts[5], glow = 0.35 + ck * 0.5 + sin(t * 9) * 0.08;
      circ(q, tx + 3.4, ty + 0.6, 6 + ck * 3, 'rgba(176,130,255,' + glow * 0.5 + ')');
      blob(q, S([tx - 0.6, ty - 2.8, tx + 3.4, ty - 4, tx + 7, ty - 1.2, tx + 8.4, ty + 4.6, tx + 5, ty + 1.8, tx + 1, ty + 1.8]), K.tip, 0.6); }
      // body plates
      blob(q, S([-11, -5, -9, -10, 0, -12.4, 9, -10, 11, -5, 7, -0.6, 0, 1, -7, -0.6]), K.sk, 1.1);
      for (let i = 0; i < 2; i++) strk(q, C([-8 + i, -8.6 - i * 1.6, 0, -9.6 - i * 1.6 + 1.6, 8 - i, -8.6 - i * 1.6]), K.sk[0], 0.9);
      ell(q, L[0] * 4, -9.9, 2.6, 0.8, 'rgba(255,240,200,.65)', L[0] * 0.3);
      if (Q) quills(q, [[-5, -10.6, -2.1, 4.6, 1.3], [-2.4, -11.6, -1.8, 5.6, 1.4], [0.4, -12, -1.5, 6.6, 1.5], [3.2, -11.6, -1.3, 5.6, 1.4], [5.8, -10.6, -1, 4.6, 1.3]], ['#7a4a1e', '#ffc83e', '#fff2b0'], 0.7); // a crown of horn
      // claws
      const stuck = e.atk === 'recover' && e.atkT < 0.7, cl = e.atk === 'strike' ? 1.1 : 0.35 + abs(sin(t * (st === 'emerge' ? 14 : stuck ? 11 : 3))) * 0.4; if (stuck) q.translate(sin(t * 34) * 0.7, 0); // heaving to pull the stinger free
      mirror(q, (s) => {
        const by = sin(t * 4 + s) * 0.7; tube(q, C([6.6, -4, 11.6, -3, 13.6, -6.4 + by]), 2.8, K.leg);
        at(q, 14.4, -8 + by, -0.35, () => {
          spin(q, -cl * 0.6, () => blob(q, S([-2.6, 1, -4.2, -2.6, -2.6, -7.4, 0.4, -9.4, -0.4, -5.4, 0.6, -2]), K.sk, 0.6));
          spin(q, cl * 0.6, () => blob(q, S([-2.4, 2.4, 0, -2.4, 1.6, -7.8, 4.4, -5, 4.8, -0.6, 2.4, 2.8]), K.sk, 0.7));
        });
      });
      for (const s of [-1, 1]) { eye(q, s * 3.1, -4.6, 1.9, { lx: 0.2, angry: -s, skin: K.sk[1], shut: h > 0.4 }); circ(q, s * 6.4, -6, 0.8, OUT); circ(q, s * 6.4 - 0.2, -6.2, 0.4, '#d8c0ff'); }
      for (const s of [-1, 1]) quills(q, [[s * 1.3, -1.4, PI / 2 - s * 0.3, 2.8, 0.9]], TOOTH, 0.5);
      q.restore();
      if (up < 1) { q.fillStyle = '#d8ab58'; q.fill(E(0, 3, 15, 4)); q.fillStyle = '#f0d088'; q.fill(E(-2, 2.2, 11, 2.4)); for (let i = 0; i < 9; i++) { const p = (t * 2.4 + i / 9) % 1, a = PI + (i + 0.5) * PI / 9; circ(q, cos(a) * (9 + p * 12), 1 - sin(p * PI) * 13, 1.7 * (1 - p * 0.5), i % 2 ? '#f3d796' : '#c08a48'); } }
      else for (const [x, y, r] of [[-12, 3, 2.4], [-5, 4, 2.8], [4, 4, 3], [12, 3, 2.2]]) { ell(q, x, y - 0.4, r * 1.3, r * 0.6, '#cf9f50'); ell(q, x - 0.4, y - 0.8, r * 0.9, r * 0.36, '#f3d796'); }
    });
  };
  ART_FOES.skitter = ART_FOES.queen = scorp;

  // ---------- Tumble Thorn, Snow Roller, Urchin Roller ----------
  const roller = (c, e) => {
    const ty = e.type, near = e.atk === 'windup' || e.atk === 'strike' || (typeof P !== 'undefined' && dist(e.x, e.y, P.x, P.y) < 230 && e.moving && e.atk !== 'recover'), dz = e.state === 'dizzy', hopY = dz ? 0 : abs(sin(e.anim * 9)) * 2;
    const wu = e.atk === 'windup' ? soft(e.atkT) : 0, qk = !e.atk ? 1 : ty === 'urchin' ? (wu ? 1 + wu * 0.5 : e.atk === 'strike' ? lerp(1.5, 0.3, Math.min(1, e.atkT * 2)) : e.atk === 'recover' ? lerp(0.3, 1, e.atkT * e.atkT) : 1) : e.atk === 'windup' ? 1 + wu * 0.22 : 1; // spines stand up, fly off, and grow back
    frame(c, e, { sh: [12.5, 4.6], flip: false, air: 11 + hopY, R: 42 }, (q, t, h) => {
      const sp = e.spin || 0;
      if (ty === 'tumble') {
        const TP = ['#4e2f34', '#98683c', '#e6c37e'];
        spin(q, sp, () => { const o = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; o.push([cos(a) * 8.6, sin(a) * 8.6, a + (i % 2 ? 0.35 : -0.25), (7.6 + (i * 7 % 4) * 0.7) * qk, 1.7]); } quills(q, o, TP); });
        circ(q, 0, 0, 11.4, OUT); circ(q, 0, 0, 10.6, '#5c3a36');
        spin(q, sp, () => { // a cage of dry stems, going round
          for (let i = 0; i < 11; i++) { const a = i * 2.4, b = a + 1.9 + (i % 3) * 0.5, r = 10, k = 2.5 + (i % 4) * 1.6, m = (a + b) / 2, p = C([cos(a) * r, sin(a) * r, cos(m) * k, sin(m) * k, cos(b) * r, sin(b) * r]); strk(q, p, '#432836', 2.5); strk(q, p, ['#8a5a38', '#b08048', '#d0a562'][i % 3], 1.5); }
          for (const [a, r] of [[0.6, 7], [2.8, 6.4], [4.6, 7.6]]) at(q, cos(a) * r, sin(a) * r, a, () => blob(q, S([-2.6, 0, 0, -1.4, 2.8, 0, 0, 1.4]), ['#5a6b30', '#93a047', '#c8cc72'], 0.3, 0.5)); // leaves it picked up
        });
      } else if (ty === 'snowball') {
        spin(q, sp, () => { const o = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; o.push([cos(a) * 8.6, sin(a) * 8.6, a + (i % 2 ? 0.2 : -0.2), (7.4 + (i % 3)) * qk, 2]); } quills(q, o, ['#5f86c4', '#a8dcf6', '#ffffff']); });
        blob(q, E(0, 0, 11, 11), ['#8fa8d4', '#c9daf0', '#eaf3fc', '#ffffff'], 1.3);
        spin(q, sp, () => { for (const [a, r, s] of [[0.4, 7, 2.2], [1.9, 5, 1.6], [3.1, 7.4, 2.4], [4.4, 6, 1.8], [5.5, 7.6, 1.5]]) { const x = cos(a) * r, y = sin(a) * r; ell(q, x, y, s, s * 0.75, 'rgba(120,150,205,.55)', a); ell(q, x - 0.4 * L[0] * -1, y + 0.5 * L[1], s * 0.7, s * 0.45, 'rgba(255,255,255,.75)', a); } const tw = C([-8, 4, -4, 7, 1, 7.4]); strk(q, tw, '#4a3340', 1.8); strk(q, tw, '#9a7048', 0.9); });
      } else {
        const UP = ['#38215c', '#7a4aa8', '#e0a8e8'], ring = (n, r, len, w, j) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + j; o.push([cos(a) * r, sin(a) * r, a + sin(t * 4 + i * 2) * 0.08, (len + (i * 5 % 3) * 0.8) * qk, w]); } return o; };
        spin(q, sp, () => quills(q, ring(20, 7, 8.6, 1.25, 0), UP, 0.7));
        blob(q, E(0, 0, 9.4, 9.4), ['#2c1a4a', '#54307e', '#7c4aa4', '#a56cc4'], 1.1);
        spin(q, sp, () => { quills(q, ring(11, 4.4, 7, 1.15, 0.2), ['#472a74', '#9a62c4', '#f6c8f0'], 0.5); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; circ(q, cos(a) * 7.4, sin(a) * 7.4, 0.8, '#ffb0c8'); } });
      }
      // shade that does not turn with the ball
      if (ty !== 'snowball') { q.save(); q.beginPath(); q.arc(0, 0, 11.3, 0, TAU); q.clip(); const g = q.createRadialGradient(-4, -5, 3, -1, -2, 14); g.addColorStop(0, 'rgba(255,240,196,.26)'); g.addColorStop(0.45, 'rgba(255,240,196,0)'); g.addColorStop(1, 'rgba(34,18,74,.62)'); q.fillStyle = g; q.fillRect(-12, -12, 24, 24); q.restore(); }
      const lx = clamp(e.dx || 0, -1, 1), ly = clamp(e.dy || 0, -1, 1), ex = lx * 1.6, ey = -0.6 + ly * 1.4;
      ell(q, ex, ey, 7.6, 4.4, ty === 'snowball' ? 'rgba(46,58,112,.85)' : 'rgba(28,14,42,.86)'); // the dark hollow the eyes look out of
      if (dz) for (const s of [-1, 1]) { const X = ex + s * 3.3, a = t * 7 * s, sp2 = []; for (let i = 0; i < 9; i++) sp2.push(X + cos(a + i * 0.9) * i * 0.3, ey + sin(a + i * 0.9) * i * 0.3); strk(q, C(sp2), '#e6d8ff', 0.8); } // eyes going round
      else for (const s of [-1, 1]) eye(q, ex + s * 3.3, ey, 2.5, { lx: lx * 0.4, ly: ly * 0.35, angry: near ? -s : 0, skin: ty === 'snowball' ? '#46568e' : '#2a1636', shut: h > 0.4 || blink(e, t), lid: near ? 0 : 0.22, shutCol: '#c9a4ff' });
    });
  };
  ART_FOES.tumble = ART_FOES.snowball = ART_FOES.urchin = roller;

  // ---------- Frost Wolf, White Alpha ----------
  const WOLF = {
    wolf: { f: ['#5b6a94', '#93a5c4', '#c3d0e2', '#eaf2fa'], dk: ['#414c74', '#6b7a9e', '#93a4c2'], far: ['#38426a', '#56638a', '#7384a8'], ruff: ['#8b9cc0', '#d2deec', '#f6fafe', '#ffffff'], eye: ['#8f5cf0', '#c9a4ff'] },
    alpha: { f: ['#8296c0', '#c6d6ea', '#eef5fc', '#ffffff'], dk: ['#6478a8', '#9fb4d2', '#cfdef0'], far: ['#5a6a9a', '#8296bc', '#a8bcd8'], ruff: ['#9db0d2', '#e4eef8', '#ffffff', '#ffffff'], eye: ['#7a3cf0', '#d8b0ff'] },
  };
  const wolf = (c, e) => {
    const K = WOLF[e.type], A = e.type === 'alpha', st = e.state, cr = st === 'crouch', lu = st === 'lunge', rc = st === 'recover', dz = st === 'dizzy', stalk = st === 'stalk';
    frame(c, e, { sh: [lu ? 15 : 14, 5], R: 42 }, (q, t, h) => {
      const w = cr ? wnd(e, 0.45) : 0, on = e.moving && !lu ? 1 : 0, sp = stalk ? 13 : 8, br = sin(t * (rc ? 10 : 2.4)) * 0.4, LG = { w: 3.1, kn: 1, sw: 4.6, up: 3, foot: K.dk, hoof: 0.9 };
      if (cr) q.translate(sin(t * 60) * 0.35 * w - w * 2, 0);
      if (lu) q.translate(0, -4);
      const fd = cr ? 1.5 + w * 2.6 : rc ? 1 : dz ? 2 : stalk ? 0.6 : 0, bob = on ? -abs(sin(t * sp)) * 1.2 : 0, tilt = cr ? 0.06 + w * 0.08 : lu ? -0.13 : rc ? 0.05 : dz ? sin(t * 5) * 0.05 : 0;
      const hind = (x, y, ph, pal) => { if (lu) { tube(q, C([x, y, x - 6, y + 2, x - 10, y + 6]), 3.1, pal); blob(q, E(x - 11, y + 6.6, 2, 1.2, 0.5), K.dk, 0.3, 0.7); } else leg(q, x, y, ph, on, { ...LG, pal, kn: -1.4, lift: 0 }); };
      const fore = (x, y, ph, pal) => { if (lu) { tube(q, C([x, y, x + 5, y + 1, x + 10, y - 0.6]), 2.9, pal); blob(q, E(x + 11, y - 0.8, 2, 1.2, -0.1), K.dk, 0.3, 0.7); } else leg(q, x, y + fd * 0.6, ph, on, { ...LG, pal, dx: cr ? 3.4 : rc ? 2.6 : dz ? 2.4 : 0, kn: cr ? -0.6 : 0.8 }); };
      hind(-6.4, -8, t * sp + PI, K.far); fore(8, -8, t * sp, K.far);
      q.save(); q.translate(0, bob); q.translate(-8, -6); q.rotate(tilt); q.translate(8, 6);
      // tail: a brush that lifts when it is about to spring
      const tw = sin(t * (on ? 9 : 2.4)) * 1.2, tu = cr ? -5 - w * 2 : lu ? -2 : dz || rc ? 4 : 0;
      blob(q, fur([-10, -13, -15, -16 + tu * 0.6 + tw * 0.4, -21, -17 + tu + tw, -25, -14.4 + tu * 1.2 + tw * 1.4, -21, -11.4 + tu + tw, -15, -9.6 + tu * 0.5, -10.4, -9], 2, 0.9, -0.5), K.f, 0.9);
      // body: deep chest, tucked waist
      blob(q, fur([-12.4, -8, -11, -14.4, -5, -16 - br, 2, -15.6 - br, 8, -17.4, 11.4, -12, 9, -6, 3, -5 + br, -4, -8, -9, -4.8], 1, 0.65, -0.2), K.f, 1.1);
      const sd = fur([-10, -13.4, -4, -15.2 - br, 4, -15.4 - br, 9, -16.4, 6, -13, -2, -12.6, -8, -11.6], 2, 0.8, -0.4); q.save(); q.globalAlpha = 0.8; q.fillStyle = K.dk[1]; q.fill(sd); q.restore(); // dark saddle
      const hk = []; for (let i = 0; i < (A ? 5 : 3); i++) hk.push([(A ? -4 : 0) + i * 2.6, -15 - br - i * 0.35, -2.1 - (lu ? 0.4 : 0) + w * 0.4, (A ? 5 : 2.8 + (i === 1 ? 1 : 0)) * (1 + w * 0.6), A ? 1.5 : 1.2]); quills(q, hk, ['#5f8fc8', '#b4e2f8', '#ffffff'], 0.6); // frost standing on its spine
      // head
      at(q, 10.6, -14.4, (cr ? 0.12 : lu ? 0.1 : stalk ? 0.12 : rc || dz ? 0.28 : sin(t * 1.4) * 0.05) + (dz ? sin(t * 5) * 0.12 : 0) - tilt, () => {
        q.translate(0, fd * 0.5 + (stalk ? 1.6 : 0));
        const er = cr || lu ? -0.75 : rc || dz ? -0.5 : 0;
        at(q, 0.6, -4.4, er, () => { blob(q, G([-2.4, 0.6, -0.6, -7.6, 2.8, 0.4]), K.dk, 0.6); });
        blob(q, fur([-7, 0, -6, -5.6, -1, -6.4, 3, -2, 3.4, 4, 0, 8, -4.6, 6.6], 2, 1.05, 0.1), K.ruff, 0.9);
        blob(q, S([-3.4, -2, -1, -5.6, 3.4, -5.4, 6.4, -2.8, 11.4, -1, 12, 1.4, 7.6, 2.4, 3, 3, -1.6, 3]), K.f, 0.7);
        const jo = cr || lu ? 2.4 : rc ? 1.8 + sin(t * 10) * 0.6 : dz ? 1.4 : 0;
        if (jo) { q.fillStyle = '#5e1a3c'; q.fill(G([3.6, 2, 11, 1.4, 9.8, 2.6 + jo, 4, 3.6])); blob(q, S([2, 2.8, 4.4, 3 + jo * 0.4, 9.6, 2.6 + jo, 9, 4 + jo, 4, 4.6 + jo * 0.4, 1, 4]), K.f, 0.4, 0.7); quills(q, [[6, 2, PI / 2, 2, 0.6], [8.2, 1.8, PI / 2, 1.7, 0.5], [10.4, 1.4, PI / 2, 2.5, 0.7]], TOOTH, 0.35); if (rc || dz) blob(q, S([6, 3.6, 8, 3.4, 8.8, 7, 7.2, 7.6]), ['#b23c66', '#f48aa0'], 0.3, 0.5); }
        else strk(q, C([4.6, 2.2, 8, 1.8, 11, 1.6]), K.f[0], 0.8);
        poly(q, [2.4, 0.4, 7, 0, 11, 0.8, 7, 2.2, 3, 2.6], K.ruff[2]); // pale cheek
        ell(q, 11.8, -0.4, 1.4, 1.1, OUT); circ(q, 11.6 + L[0] * 0.3, -0.8, 0.35, '#cfd8ee');
        at(q, -1.6, -4.2, er, () => { blob(q, G([-2.4, 0.8, -1.4, -8.2, 2.8, 0]), K.f, 0.6); poly(q, [-1.2, -0.4, -1, -5.6, 1.2, -0.6], '#d99aae'); });
        eye(q, 4, -1.8, 1.7, { col: K.eye[0], col2: K.eye[1], lx: 0.3, angry: cr || lu || stalk ? 1 : 0, skin: K.f[1], shut: h > 0.4 || dz || (!cr && !lu && blink(e, t)), lid: rc ? 0.4 : 0 });
        if (A) { strk(q, C([2.4, -5, 4, -2.6, 5, 0.8]), '#c06a8a', 0.8); quills(q, [[-0.4, -5.6, -1.9, 4.4, 1], [1.8, -5.8, -1.5, 5.4, 1.1], [4, -4.8, -1.1, 3.8, 0.9]], ['#5f8fc8', '#c4ecfc', '#ffffff'], 0.5); } // old scar, crown of ice
        if (cr) puff(q, 13, 2, t, 3, '235,246,255', 1);
      });
      q.restore();
      hind(-9, -7 + bob, t * sp, K.f); blob(q, S([-13, -8.6 + bob, -10.6, -12.4 + bob, -6, -11 + bob, -5, -7 + bob, -8, -4 + bob, -11.4, -4.6 + bob]), K.f, 0.8, 0); fore(5.4, -7 + bob, t * sp + PI, K.f);
      if (lu) for (let i = 0; i < 3; i++) line(q, -14 - i * 3, -4 - i * 4, -24 - i * 3, -3 - i * 4, 'rgba(255,255,255,.65)', 1.3);
      if (cr) puff(q, -8, 0, t, 3, '255,255,255', -1, 1.6);
    });
  };
  ART_FOES.wolf = ART_FOES.alpha = wolf;

  // ---------- Jelly Drifter ----------
  ART_FOES.jelly = (c, e) => frame(c, e, { sh: [9, 3, 0.17], flip: false, air: 18 - sin(e.anim * 3) * 3, R: 40, top: 14 }, (q, t, h) => {
    const jw = e.atk === 'windup' ? soft(e.atkT) : 0, jf = e.atk === 'strike' ? 1 - e.atkT * 0.4 : 0, limp = e.atk === 'recover' ? 1 - e.atkT : 0, pu = sin(t * (jw ? 26 : 5)), k = 1 + pu * (jw ? 0.03 : 0.09) - jw * 0.24 + jf * 0.42 + limp * 0.1, sprd = 1 - jw * 0.45 + jf * 1.5, reach = 1 + jw * 0.15 - jf * 0.45 + limp * 0.1; // draws itself in, then flares wide
    if (jw || jf) { const g1 = q.createRadialGradient(0, 0, 2, 0, 0, 17 + jw * 3); g1.addColorStop(0, 'rgba(255,246,170,' + 0.8 * Math.max(jw, jf) + ')'); g1.addColorStop(1, 'rgba(255,246,170,0)'); q.fillStyle = g1; q.fillRect(-20, -20, 40, 40); }
    const g0 = q.createRadialGradient(0, -1, 2, 0, 0, 17); g0.addColorStop(0, 'rgba(255,190,230,.4)'); g0.addColorStop(1, 'rgba(255,190,230,0)'); q.fillStyle = g0; q.fillRect(-18, -18, 36, 36);
    for (let i = 0; i < 7; i++) { const x = -8 + i * 2.7, s = (j) => sin(t * 4 - j * 1.1 + i) * (1 + j * 0.7), X3 = x * 0.85 * sprd + s(3), Y3 = (15 + (i % 2) * 2.6) * reach, p = C([x * k, 2, x * 0.95 * lerp(1, sprd, 0.5) + s(1), 7 * reach, x * 0.9 * sprd + s(2), 12 * reach, X3, Y3]); strk(q, p, 'rgba(120,40,110,.6)', 1.9); strk(q, p, i % 2 ? '#ff9ec8' : '#ffd0e4', 0.95); if (i % 2) circ(q, X3, Y3, 1 + jw + jf, '#fff0a8'); }
    for (const x of [-3.4, 0, 3.4]) { const p = C([x, 2, x + sin(t * 3 + x) * 1.6, 6, x + sin(t * 3 + x - 1) * 2.4, 10.4]); strk(q, p, '#a8407c', 3.6); strk(q, p, '#f58abb', 2.4); strk(q, p, '#ffd0e4', 0.8); } // frilled arms
    const rx = 11 * k, ry = 9.6 / k, bell = S([-rx, 1.6, -rx * 0.92, -ry * 0.55, -rx * 0.5, -ry * 0.96, 0, -ry * 1.08, rx * 0.5, -ry * 0.96, rx * 0.92, -ry * 0.55, rx, 1.6, rx * 0.55, 3.8, 0, 2.6, -rx * 0.55, 3.8]);
    q.save(); q.globalAlpha *= 0.93; blob(q, bell, ['#a8407c', '#ea74ae', '#ffa6d0', '#ffcfe6'], 1.1); q.restore();
    q.save(); q.clip(bell); for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) strk(q, C([0, -ry, sin(a) * rx * 0.75, -ry * 0.35, sin(a) * rx * 1.15, 4]), 'rgba(168,64,124,.35)', 0.8); for (const [x, y] of [[-3, -5.4], [2.6, -5.8], [0, -3.4]]) { circ(q, x, y, 1.9, 'rgba(255,236,170,.55)'); circ(q, x, y, 1, 'rgba(255,250,220,.8)'); } q.restore(); // the light inside
    for (let i = 0; i < 6; i++) { const x = (-0.84 + i * 0.336) * rx; q.beginPath(); q.arc(x, 2.6, 2.1, 0, PI); q.fillStyle = '#ffd6ea'; q.fill(); q.strokeStyle = '#a8407c'; q.lineWidth = 0.7; q.stroke(); }
    ell(q, -5, -6, 3.4, 1.7, 'rgba(255,255,255,.85)', -0.6); circ(q, -8, -2.6, 0.9, 'rgba(255,255,255,.8)');
    for (const s of [-1, 1]) eye(q, s * 3.4, -0.6, 1.8, { lx: clamp(e.dx || 0, -1, 1) * 0.35, ly: 0.1, shut: h > 0.4 || blink(e, t), lid: limp > 0.15 ? 0.52 : 0.16, angry: jw || jf ? -s : 0, skin: '#ea74ae' });
    strk(q, C([-1, 1.7, 0, 2.1, 1, 1.7]), '#8a2f68', 0.7);
  });

  // ---------- The drowned crew: deckhands, harpooners, their captain and the admiral ----------
  const BONE = ['#7d7f92', '#c9cdb8', '#f0f0dc', '#ffffff'];
  const CREW = {
    deckhand: { co: ['#1d3a5c', '#346a8f', '#5b9ab8'], tr: '#e9efe2', hat: ['#1d3a5c', '#3a7aa0', '#7ab8cc'] }, harpooner: { co: ['#43283a', '#7a4c34', '#a87448'], tr: '#d9b98a', hat: ['#6a1e34', '#c0432f', '#ee7a4e'] },
    captain: { co: ['#161c3a', '#2c4470', '#4a6c9c'], tr: '#ffcf4a', hat: ['#10142a', '#25304e', '#455478'] }, admiral: { co: ['#3a1230', '#7a2440', '#b04650'], tr: '#ffe08a', hat: ['#1a1026', '#3a2244', '#5e3a64'] },
  };
  const BOSS_CREW_SCALE = 1; // the captain and admiral have a 20 px hit radius but were always drawn at crew size; 1.6 would fit their hit area
  const crew = (c, e) => {
    const K = CREW[e.type], boss = e.type === 'captain' || e.type === 'admiral', harp = e.type === 'harpooner', st = e.state, W = st === 'windup', rc = st === 'recover', sw = st === 'swell', lp = st === 'leap', air = e.air || 0;
    frame(c, e, { sh: [11 - air * 0.08, 4 - air * 0.03], air, k: boss ? BOSS_CREW_SCALE : 1, R: 46 }, (q, t, h) => {
      const act = !boss && !!e.atk && e.atk !== 'idle', bone = act && !harp, away = harp && act && e.atk !== 'windup' && e.tip > 12, haul = away && e.atk === 'recover';
      const w = W ? wnd(e, harp ? 0.5 : boss ? 0.8 : 0.42) : 0, on = e.moving ? 1 : 0, ph = t * 9, bob = on ? -abs(sin(ph)) * 1.8 : sin(t * 2.4) * 0.4, lean = haul ? -0.2 + sin(t * 13) * 0.07 : bone && rc ? 0.05 : W ? -0.1 - w * 0.08 : rc ? 0.2 : on ? 0.05 : 0;
      const bl = (x, p, pal) => { const fx = x + sin(p) * 4 * on + (lp ? -3 : 0), fy = -Math.max(0, cos(p)) * 2.6 * on, kx = (x + fx) / 2 + 1; tube(q, C([x, -9 + bob, kx, -4.6 + bob * 0.5, fx, fy - 1]), 2, pal, 0.8); circ(q, kx, -4.7 + bob * 0.5, 1.5, OUT); circ(q, kx, -4.8 + bob * 0.5, 1.05, pal[2]); blob(q, S([fx - 1.6, fy - 1.8, fx + 1.4, fy - 2, fx + 3.6, fy + 0.3, fx - 1.8, fy + 0.3]), boss ? K.hat : BONE, 0.4, 0.8); };
      const BD = ['#5d5f78', '#9a9d9c', '#c4c7b8'];
      // far arm
      q.save(); q.translate(0, bob); q.translate(0, -8); q.rotate(lean); q.translate(0, 8);
      if (boss) { const fl = sin(t * 5) * 1.4 + on * 1.5; blob(q, S([-6, -19, 6, -19, 7.4, -9, 6, -2.4, 1, -3.6, -5, -1.6 + fl * 0.3, -11 - fl, -2.6, -8, -10]), K.co, 0.9); } // long coat tails
      const ax = sw ? [6, -18, 11, -24, 12, -31] : harp && W ? [5, -17, 10, -18, 14, -21] : [5, -17, 8, -13, 9 + sin(ph) * 2 * on, -9]; if (!away && (!harp || !W)) { tube(q, C(ax), 1.9, BD, 0.8); if (boss) { const p = new Path2D(); p.arc(ax[4] + 1.2, ax[5] + (sw ? -2.4 : 2.4), 2.2, sw ? 2 : -1.6, sw ? 5.4 : 2.4); strk(q, p, OUT, 2.6); strk(q, p, '#dfe7ee', 1.3); } }
      q.restore();
      bl(3, ph + PI, BD); bl(-3, ph, BONE);
      q.save(); q.translate(0, bob); q.translate(0, -8); q.rotate(lean); q.translate(0, 8);
      if (!boss) { // ribs behind a torn shirt
        blob(q, S([-5, -18, 5, -18, 5.4, -10, 4, -7.6, -4, -7.6, -5.4, -10]), ['#241a36', '#352a4a'], 0.6); for (let i = 0; i < 3; i++) { strk(q, C([-3.8, -13.4 + i * 2, 0, -12.4 + i * 2, 3.8, -13.4 + i * 2]), BONE[1], 1.2); strk(q, C([-3.8, -13.7 + i * 2, 0, -12.7 + i * 2, 1, -12.8 + i * 2]), BONE[3], 0.6); }
        const sh = S([-6.4, -18, -3, -19.6, 3, -19.6, 6.4, -18, 6.8, -11, 5, -8, 4, -10.6, 2.4, -9.8, 1.6, -13.4, -1.4, -14.6, -3, -10.6, -4.2, -11.6, -5, -7.4, -6.8, -9.6]); blob(q, sh, K.co, 0.7); q.save(); q.clip(sh); for (let i = 0; i < 4; i++) strk(q, C([-7, -17 + i * 2.8, 0, -16.4 + i * 2.8, 7, -17 + i * 2.8]), K.tr, 1); q.restore(); strk(q, sh, OUT, 0.5);
        if (harp) { const r = C([-5.4, -18, 0, -13, 5.6, -8.6]); strk(q, r, OUT, 2.8); strk(q, r, '#d9b98a', 1.6); }
        strk(q, C([-6, -15, -7.4, -11, -6, -7.6 + sin(t * 3) * 0.6]), '#4f8a58', 1.5); // weed
      } else {
        blob(q, S([-7, -17.6, -4, -20, 4, -20, 7, -17.6, 6.8, -8, 0, -6.6, -6.8, -8]), K.co, 0.9); poly(q, [-2, -19.6, 2.6, -19.6, 0.8, -9, -0.4, -9], '#e9e2cc'); poly(q, [0.4, -19.6, 2.6, -19.6, 0.8, -9], '#b9b3a8'); strk(q, C([-2.4, -19.6, -0.8, -8]), K.tr, 0.9); strk(q, C([3, -19.6, 1.2, -8]), K.tr, 0.9); for (const y of [-16, -13, -10]) { circ(q, -3.6, y, 0.8, K.tr); circ(q, 4, y, 0.8, K.tr); }
        rrect(q, -7, -10.4, 14, 2.4, 0.6, '#4a2c2e'); rrect(q, -1.6, -11, 3.4, 3.4, 0.6, K.tr);
        for (const x of [-6.6, 6.6]) { blob(q, E(x, -18.4, 3, 1.7), ['#8a5a1e', K.tr, '#fff6c8'], 0.4, 0.8); for (let i = -1; i <= 1; i++) line(q, x + i * 1.5, -17.4, x + i * 1.6, -15.6, K.tr, 0.8); }
      }
      // skull
      at(q, 0.4, -25, (on ? sin(ph) * 0.05 : sin(t * 1.7) * 0.05) + (rc ? 0.15 : 0), () => {
        const jw = W || sw ? 1.4 + sin(t * 30) * 0.4 : 0.4 + (rc ? 0.8 : 0);
        blob(q, S([-3.4, 3.6 + jw, 4.6, 3.4 + jw, 4.2, 6 + jw, 0.6, 7 + jw, -2.8, 6 + jw]), BONE, 0.4, 0.8);
        if (boss) blob(q, S([-3.6, 4.4, 5, 4.2, 5.8, 9, 3, 12.6 + sin(t * 3) * 0.6, 1, 10.4, -1.4, 13 + sin(t * 3 + 1) * 0.6, -3.8, 9]), ['#1f4a44', '#3f7f5a', '#6fae6c'], 0.5, 0.8); // a beard of weed
        blob(q, S([-6.6, -1, -5.6, -5.6, 0, -7.4, 5.4, -5.8, 6.8, -1, 5.2, 3, 4.6, 4.8, -2.8, 4.8, -4.4, 2.6]), BONE, 0.9);
        ell(q, -1.8, -0.4, 2.1, 2.3, '#1d1230'); ell(q, 3.5, -0.4, 1.9, 2.3, '#1d1230'); poly(q, [0.4, 2.6, 1.9, 2.6, 1.2, 0.9], '#1d1230');
        const gl = h > 0.4 ? 0 : W || sw ? 1.35 : 0.95; circ(q, -1.4, -0.2, 1.9 * gl, 'rgba(185,140,255,.4)'); circ(q, 3.9, -0.2, 1.9 * gl, 'rgba(185,140,255,.4)'); circ(q, -1.4, -0.2, gl, '#d8b8ff'); circ(q, 3.9, -0.2, gl, '#d8b8ff'); circ(q, -1.5, -0.4, 0.4 * gl, '#fff'); circ(q, 3.8, -0.4, 0.4 * gl, '#fff');
        for (const x of [-1.6, 0.2, 2, 3.6]) line(q, x, 3.6, x, 4.7, '#6d6a80', 0.6);
        strk(q, C([-4.6, -4, -3.4, -2.4, -4.2, -1.4]), '#8a8a98', 0.6);
        if (boss) { blob(q, S([-10.6, -5.4, -6, -6.6, -4, -11, 1, -13.4, 5.6, -11, 7, -6.6, 11, -5.8, 6, -3.6, 0, -4.4, -6, -3.4]), K.hat, 0.9); strk(q, C([-9.4, -5, -4, -5.4, 0, -5.9, 5, -5.5, 9.8, -5.3]), K.tr, 1); circ(q, 0.8, -9, 1.9, OUT); circ(q, 0.8, -9, 1.4, K.tr); circ(q, 0.4, -9.4, 0.5, '#fff'); if (e.type === 'admiral') blob(q, S([-5, -10, -9.6, -13 + sin(t * 4), -14, -11.6 + sin(t * 4), -10, -9]), ['#a8a0c0', '#ffffff'], 0.5, 0.7); }
        else { blob(q, S([-6.8, -2.8, -6.2, -6, 0, -8.4, 6, -6.2, 7, -2.8, 0, -4.4]), K.hat, 0.6); blob(q, S([-6.4, -3.6, -10.4, -4 + sin(t * 5), -11, -1.4 + sin(t * 5), -7, -2]), K.hat, 0.4, 0.7); for (const x of [-3, 1, 4.4]) circ(q, x, -5.4, 0.6, K.tr); }
      });
      if (bone) at(q, -5, -9, 2.2, () => { blob(q, S([0, -1.4, 8, -2.4, 15, -5, 16.6, -5, 14, -0.4, 8, 1.6, 0, 1.4]), ['#5d6a88', '#b4c2d2', '#f2f8fc'], 0.4, 0.8); circ(q, 0, 0, 2, OUT); circ(q, 0, 0, 1.4, '#c9a14a'); }); // the cutlass goes in its belt while it throws
      // the weapon arm: drawn back, then thrown through
      const a = harp ? (W ? -0.25 - w * 0.2 : rc ? 0.5 : -0.75) : W ? lerp(0.1, -2.1, Math.min(1, w * 1.6)) : rc ? 0.95 : sw ? -1.7 : 0.05 + sin(t * 2.4) * 0.06;
      if (bone) { // it pulls a bone out, winds right back and lets fly
        const wa = W ? lerp(0.3, -2.45, soft(Math.min(1, w * 1.4))) : e.atk === 'strike' ? lerp(-2.45, 0.7, Math.min(1, e.atkT * 2)) : lerp(0.7, 0.3, e.atkT);
        at(q, -3.4, -16.6, wa, () => { tube(q, C([0, 0, 4.4, 1.6, 9, 0]), 2.1, BONE, 0.8); if (W) at(q, 10, 0, 1.2 + sin(t * 24) * 0.12 * w, () => { tube(q, C([-6, 0, 6, 0]), 2.6, BONE, 0.9); for (const s of [-1, 1]) for (const v of [-1.5, 1.5]) { circ(q, s * 7, v, 2.2, OUT); circ(q, s * 7, v, 1.6, BONE[2]); } }); circ(q, 9.4, 0, 2.1, OUT); circ(q, 9.4, 0, 1.5, BONE[2]); });
      } else if (away) { // the harpoon is out on its rope: both hands on the line
        const pl = haul ? sin(t * 13) * 2.4 : 0, hx = cos(e.atkA) * 8 * (cos(e.atkA) >= 0 ? 1 : -1), hy = -15; tube(q, C([4.6, -17, 7, -13, hx + 1 + pl, hy + 1]), 2, BONE, 0.8); tube(q, C([-4.6, -17, 0, -11, hx - 3 - pl, hy + 1.6]), 2.1, BONE, 0.8); for (const x of [hx + 1 + pl, hx - 3 - pl]) { circ(q, x, hy + 1, 2, OUT); circ(q, x, hy + 1, 1.5, BONE[2]); } const cl = new Path2D(); cl.ellipse(-6, -2, 5, 2, 0, 0, TAU); strk(q, cl, '#4a3524', 2.6); strk(q, cl, '#d9bd86', 1.4);
      } else if (harp) {
        const hx = W ? -2 - w * 5 : 8, hy = W ? -22 : -13; tube(q, C([-4.6, -17, W ? -8 : 1, W ? -19 : -12, hx, hy]), 2.1, BONE, 0.8);
        at(q, hx, hy, a, () => { strk(q, C([-10, 0, 17, 0]), OUT, 3.2); strk(q, C([-10, 0, 17, 0]), '#7a4c34', 1.9); strk(q, C([-10, -0.5, 17, -0.5]), '#c08a54', 0.7); blob(q, G([16, -1.4, 18, -3.8, 25, 0, 18, 3.8, 16, 1.4]), ['#66718c', '#b9c6d6', '#ffffff'], 0.4, 0.8); strk(q, C([14, -1.4, 15, 1.6]), '#e9dcbd', 1); if (w > 0.4) circ(q, 25, 0, 1.6 + sin(t * 30), '#fff'); });
        circ(q, hx, hy, 2, OUT); circ(q, hx, hy, 1.5, BONE[2]);
      } else at(q, -4.4 + (W ? 1 : 3), -16.6, a, () => {
        tube(q, C([0, 0, 4, 2, 8, 0]), 2.1, BONE, 0.8);
        at(q, 9, -0.6, -0.5, () => { blob(q, S([1, -1.5, 9, -2.8, 17, -6.4, 19, -7, 16.6, -1.4, 9, 2, 1, 1.6]), ['#5d6a88', '#b4c2d2', '#f2f8fc'], 0.5, 0.8); strk(q, C([4, 0.6, 9, 0.8, 13, -0.8]), '#a0533a', 0.7); const gd = new Path2D(); gd.arc(-0.6, 0.4, 2.9, -1.2, 2.6); strk(q, gd, OUT, 2.4); strk(q, gd, boss ? K.tr : '#c9a14a', 1.3); circ(q, -0.8, 0, 1.5, BONE[2]); if (w > 0.5) { const g = 1 + sin(t * 30) * 0.4; poly(q, [18, -7 - 4 * g, 18.7, -7.6, 18 + 4 * g, -7, 18.7, -6.4, 18, -7 + 4 * g, 17.3, -6.4, 18 - 4 * g, -7, 17.3, -7.6], '#fff'); } });
        if (rc) { q.strokeStyle = 'rgba(255,255,255,.6)'; q.lineWidth = 2; q.beginPath(); q.arc(0, 0, 25, -1.9, -0.6); q.stroke(); }
      });
      q.restore();
      if (sw) { q.strokeStyle = 'rgba(185,140,255,.8)'; q.lineWidth = 1.6; q.beginPath(); q.arc(0, -16, 15 + sin(t * 20) * 1.5, 0, TAU); q.stroke(); }
    });
    if (boss && typeof creatures !== 'undefined' && creatures.some((o) => o.of === e && !o.dead)) { const r = 27 + sin(e.anim * 4), g = c.createRadialGradient(e.x, e.y - 17, r * 0.6, e.x, e.y - 17, r); g.addColorStop(0, 'rgba(159,227,255,0)'); g.addColorStop(1, 'rgba(159,227,255,.4)'); circ(c, e.x, e.y - 17, r, g); c.strokeStyle = 'rgba(214,244,255,.8)'; c.lineWidth = 1.4; c.beginPath(); c.arc(e.x, e.y - 17, r, 2.6, 5); c.stroke(); } // his crew shields him
  };
  ART_FOES.deckhand = ART_FOES.harpooner = ART_FOES.captain = ART_FOES.admiral = crew;
  ART_FOES.bones = (c, e) => {
    const soon = e.t < 1.2 && e.state !== undefined;
    frame(c, e, { sh: [11, 4, 0.2], flip: false }, (q, t) => {
      const p = soon ? clamp(1 - e.t / 1.2, 0, 1) : 0; if (soon) { q.translate(sin(t * 40) * 1.2, 0); const g = q.createRadialGradient(0, -5, 1, 0, -5, 17); g.addColorStop(0, 'rgba(185,140,255,.6)'); g.addColorStop(1, 'rgba(185,140,255,0)'); q.fillStyle = g; q.fillRect(-17, -22, 34, 34); }
      const b = (x, y, a, l) => at(q, x, y - p * 3 * (1 + sin(x * 9 + t * 8) * 0.5), a + p * sin(x + t * 9) * 0.4, () => { tube(q, C([-l, 0, l, 0]), 1.9, BONE, 0.8); for (const s of [-1, 1]) for (const v of [-0.9, 0.9]) circ(q, s * l + s * 0.6, v, 1.2, s < 0 ? BONE[3] : BONE[1]); });
      b(-4, -1.4, 0.18, 5.4); b(3, -1.2, -0.3, 5); b(-3, -4, -0.5, 4.6); b(0.4, -3.6, 0.9, 3.4);
      for (let i = 0; i < 3; i++) { const a = new Path2D(); a.arc(-6 + i * 2.4, -3 - p * 3, 3, PI * 1.05, PI * 1.9); strk(q, a, OUT, 2); strk(q, a, BONE[2], 1.1); }
      at(q, 6, -5.4 - p * 5, 0.35 - p * 0.35, () => { blob(q, S([-5, 0, -4, -4.4, 0, -5.6, 4.4, -4, 5, 0, 3.4, 3.2, -2, 3.4]), BONE, 0.8); ell(q, -1, 0, 1.6, 1.8, '#1d1230'); ell(q, 2.9, 0, 1.4, 1.8, '#1d1230'); poly(q, [0.7, 2.2, 1.7, 2.2, 1.2, 1], '#1d1230'); if (soon) { circ(q, -0.8, 0, 0.6 + p * 0.5, '#d8b8ff'); circ(q, 3, 0, 0.6 + p * 0.5, '#d8b8ff'); } });
      blob(q, S([-9, 0.6, -6, -1, -2, 0.2, -4, 1.8]), CREW.deckhand.hat, 0.4, 0.6);
    });
  };
  // ---------- Hens ----------
  ART_FOES.hen = (c, e) => {
    const fl = e.state === 'flee';
    frame(c, e, { sh: [6, 2.2, 0.2], R: 24 }, (q, t, h) => {
      const on = e.moving ? 1 : 0, sp = fl ? 24 : 14, hop = on ? -abs(sin(t * sp / 2)) * (fl ? 3 : 1.4) : 0, peck = !on && (t * 0.45 + (e.hx || 0) * 0.01) % 1 > 0.78 ? abs(sin(t * 12)) : 0;
      const F = ['#a79ab8', '#e9e0dc', '#fffaf0', '#ffffff'], OR = ['#a8502a', '#f0922e', '#ffc05c'];
      for (const [x, p] of [[1.6, PI], [-0.6, 0]]) { const fx = x + sin(t * sp / 2 + p) * 2.2 * on, fy = -Math.max(0, cos(t * sp / 2 + p)) * 1.6 * on; strk(q, C([x, -3 + hop, fx, fy - 0.4]), OUT, 1.9); strk(q, C([x, -3 + hop, fx, fy - 0.4]), OR[1], 1); strk(q, C([fx - 0.8, fy, fx + 1.6, fy]), OR[1], 0.9); }
      q.translate(0, hop);
      for (let i = 0; i < 3; i++) blob(q, S([-3.6, -7, -8 - i * 0.6, -12.6 + i * 2.2, -10.6 + i * 0.3, -11.6 + i * 2.6, -5, -4.4]), i ? F : ['#8f6a78', '#c49a86', '#e6c8a8'], 0.4, 0.7); // tail feathers
      blob(q, S([-6.2, -7, -4, -9.6, 1, -9.4, 4.6, -12, 7, -9, 5.6, -4.4, 1, -1.8, -4, -2.6]), F, 0.7);
      at(q, 5, -10, peck * 0.9, () => {
        q.translate(peck * 1.5, peck * 2.6);
        blob(q, S([-1.6, -2.6, -1.8, -4.8, -0.4, -4, 0.2, -5.6, 1.3, -4.2, 2.6, -4.6, 2.2, -2.4]), ['#8a1f3c', '#e0433f', '#ff8a6c'], 0.3, 0.6);
        blob(q, E(0.4, -0.4, 3, 3), F, 0.5, 0.8); blob(q, G([2.8, -1.2, 6, 0, 2.8, 1]), OR, 0.3, 0.6); blob(q, E(2.6, 2.2, 0.9, 1.4), ['#8a1f3c', '#e0433f'], 0.3, 0.5);
        circ(q, 1.4, -0.9, 0.85, OUT); circ(q, 1.1, -1.2, 0.3, '#fff');
      });
      const wf = fl ? sin(t * 34) * 1.1 - 0.6 : sin(t * 2) * 0.04; at(q, -0.6, -7.4, wf, () => { blob(q, S([1.8, -0.8, -2, -1.4, -5.6, 1, -4.4, 2.6, -2.6, 2.4, -1, 3.4, 1.6, 2]), F, 0.5, 0.7); strk(q, C([-3.6, 1.4, -0.8, 1.2]), F[0], 0.6); });
      if (fl) for (let i = 0; i < 3; i++) { const p = (t * 1.4 + i / 3) % 1; ell(q, -7 - p * 9, -8 - sin(p * PI) * 5 + p * 4, 1.8, 0.7, 'rgba(255,255,255,' + (1 - p) + ')', p * 6); }
    });
  };

  // ---------- Moss Turtle, Reef Turtle ----------
  const TURT = {
    mossback: { sk: ['#5d6a4a', '#9aa868', '#c6cf92', '#e6ebbc'], sh: ['#3d4a3a', '#65794a', '#8c9e5c', '#b2c07a'], pl: ['#4a5638', '#7a8a50', '#a9b86e'], rim: ['#4a4a34', '#8a8452', '#bdb67c'] },
    seaturtle: { sk: ['#2f5f72', '#5aa09c', '#92ccb4', '#cdeed4'], sh: ['#5a3a3e', '#94623e', '#c08c50', '#e2b974'], pl: ['#6a4238', '#ac7844', '#dcab64'], rim: ['#5f4a38', '#b08a54', '#ecd08e'] },
  };
  const turtle = (c, e) => {
    const K = TURT[e.type], sea = e.type === 'seaturtle', shut = e.state === 'shell', sit = e.state === 'sit';
    frame(c, e, { sh: [16, 5], R: 40 }, (q, t) => {
      const on = e.moving ? 1 : 0, br = sin(t * 1.8) * 0.3, ph = t * 6, dy = shut ? 1.6 : sit ? 1.2 : -2.2 - abs(sin(ph)) * 0.8 * on;
      if (shut) q.translate(sin(t * 34) * Math.max(0, (e.t || 0) - 1.2) * 2, 0);
      if (!shut) {
        const ft = (x, p, far) => { const fx = x + sin(p) * 2.6 * on, fy = -Math.max(0, cos(p)) * 1.8 * on, pal = far ? [K.sk[0], K.sk[0], K.sk[1]] : K.sk; if (sea) blob(q, S([x - 1, -5, fx + 5, -3 + fy, fx + 8, 0.6 + fy, fx + 2, 0.4 + fy, x - 3, -2]), pal, 0.6); else blob(q, S([x - 3, -6, x + 3, -6, fx + 3.4, -1 + fy, fx + 3.6, 0.6 + fy, fx - 3, 0.6 + fy, x - 3.4, -2]), pal, 0.6); if (!sea && !far) for (let i = 0; i < 3; i++) circ(q, fx - 0.4 + i * 1.6, 0.1 + fy, 0.6, '#f0ecc8'); };
        ft(-6, ph + PI, true); ft(11, ph, true);
        blob(q, S([-13, -4, -18.6, -2 + sin(t * 3) * 0.6, -13, -1.4]), K.sk, 0.4, 0.8);
        at(q, 12, -6 + dy, sit ? 0.35 : sin(t * 1.2) * 0.06, () => {
          blob(q, S([-3, -3, 2, -5.6, 7, -5.8, 9.6, -2.6, 9, 1, 5, 2.6, -2, 3]), K.sk, 0.8);
          if (sit) eye(q, 5, -2.2, 1.7, { shut: 1 }); else eye(q, 5, -2.4, 1.8, { col: '#4a3a2a', col2: '#8a6a44', lx: 0.3, shut: blink(e, t), lid: 0.2, skin: K.sk[2] });
          strk(q, C([5.4, 0.8, 8, 0.4, 9.2, -0.6]), K.sk[0], 0.8); circ(q, 8.6, -2.2, 0.4, OUT); for (const [x, y] of [[0, -1], [1.6, 1], [0.6, -3]]) circ(q, x, y, 0.7, K.sk[0]);
        });
      } else { ell(q, 13, -3.6, 3, 2.2, OUT); circ(q, 12.8, -3.8, 0.7, '#f7f1ff'); } // two eyes back in the dark
      const y = dy - br, dome = S([-15.4, -5 + dy, -13.4, -12 + y, -6, -17.4 + y, 2, -18.2 + y, 10, -14.6 + y, 15, -7.6 + y, 15.4, -4.4 + dy, 0, -2.4 + dy]);
      blob(q, dome, K.sh, 1.3); q.save(); q.clip(dome);
      for (const [a, k] of [[[-3.4, -17, 3.6, -17.4, 6, -11.6, 1, -8.2, -5, -11.2], 1], [[-12, -13, -5, -16.4, -6, -11, -10, -8, -14, -9], 0.8], [[5, -16.4, 11, -13, 13.4, -8.6, 9.6, -7.8, 7, -11], 0.8]]) blob(q, G(a.map((v, i) => (i % 2 ? v + y : v))), K.pl, 0.6 * k, 0.6); // scutes
      q.restore();
      blob(q, S([-16, -6 + dy, -8, -4.4 + dy, 0, -4 + dy, 8, -4.2 + dy, 16, -5.6 + dy, 15, -2.4 + dy, 6, -0.8 + dy, -6, -0.8 + dy, -15, -2.6 + dy]), K.rim, 0.6); for (let i = -3; i <= 3; i++) line(q, i * 4.2, -4 + dy, i * 4, -1.6 + dy, K.rim[0], 0.7);
      if (!sea) { // a small garden
        for (const [mx, my, r] of [[-7, -15, 4], [-1, -17.4, 4.6], [6, -15.4, 3.6], [-11, -10.6, 2.8]]) { ell(q, mx + 0.4, my + y + 0.7, r, r * 0.6, '#2f5a3a'); ell(q, mx, my + y, r * 0.94, r * 0.52, '#5a9440'); ell(q, mx + L[0] * r * 0.25, my + y - 0.5, r * 0.6, r * 0.28, '#9acb54'); }
        const s = sin(t * 1.6) * 0.8; strk(q, C([-2, -18 + y, -2.4, -21 + y, -2 + s, -24 + y]), '#3f7a3a', 1.2); at(q, -2 + s, -24.6 + y, s * 0.1, () => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; circ(q, cos(a) * 2, sin(a) * 1.8, 1.5, OUT); } for (let i = 0; i < 6; i++) { const a = i * TAU / 6; circ(q, cos(a) * 1.9, sin(a) * 1.7, 1.15, i < 3 ? '#f0a82e' : '#ffdc5a'); } circ(q, 0, 0, 1.2, '#fff6c8'); });
        for (const [x, yy, k] of [[6, -17, 1], [8.6, -15, 0.7]]) { rrect(q, x - 0.7 * k, yy + y - 1.6 * k, 1.5 * k, 3 * k, 0.6, '#efe3c8'); blob(q, S([x - 2.4 * k, yy + y - 1.4 * k, x, yy + y - 4 * k, x + 2.6 * k, yy + y - 1.4 * k]), ['#8a2f3a', '#d8584a', '#ff9a7a'], 0.3, 0.6); }
      } else for (const [x, yy, col] of [[-5, -17, '#ff8aa0'], [5.6, -16.4, '#ffb45c']]) { for (let i = -1; i <= 1; i++) { const p = C([x, yy + y + 1, x + i * 1.4, yy + y - 2, x + i * 2.4 + sin(t * 2 + i) * 0.3, yy + y - 4.4]); strk(q, p, OUT, 2.4); strk(q, p, col, 1.3); } } // coral
      if (sit) for (let i = 0; i < 2; i++) { const p = (t * 0.5 + i / 2) % 1; q.save(); q.translate(17 + p * 4, -16 - p * 11); q.scale(L[0] < 0 ? 1 : -1, 1); const z = C([-1.8, -2, 1.8, -2]), z2 = G([1.8, -2, -1.8, 2]); q.globalAlpha = 1 - p; const s = 0.7 + p * 0.5; q.scale(s, s); for (const [col, w] of [['#2a1c3c', 2.4], ['#ffffff', 1.1]]) { strk(q, z, col, w); strk(q, z2, col, w); strk(q, C([-1.8, 2, 1.8, 2]), col, w); } q.restore(); }
    });
  };
  ART_FOES.mossback = ART_FOES.seaturtle = turtle;

  // ---------- Hedge Lurker ----------
  ART_FOES.lurker = (c, e) => frame(c, e, { sh: [12, 4, 0.3], flip: false, R: 40 }, (q, t, h) => {
    const lw = e.atk === 'windup' ? soft(e.atkT) : 0, ls = e.atk === 'strike', lr = e.atk === 'recover', open = !e.still || lw > 0 || ls || lr, on = e.moving && !ls ? 1 : 0, bob = on ? -abs(sin(t * 14)) * 1.6 : open ? sin(t * 3) * 0.5 : 0, WD = ['#2a1a2c', '#54363a', '#80584a'], LF = ['#12383a', '#1f5f4c', '#33805a', '#5cab62'];
    [-8, -3, 3, 8].forEach((x, i) => { const s = on * sin(t * 14 + i * PI / 2) * 2.6; tube(q, C([x * 0.8, -6, x * 1.25, -3, x + s, 1 - Math.max(0, -s) * 0.6]), 1.9, WD, 0.8); });
    q.translate(0, bob); const r = lw ? lw * 5 + sin(t * 40) * 0.5 : open ? sin(t * 8) * 0.5 : 0; // every leaf stands on end
    if (open) mirror(q, (s) => { const u = lw ? -11 * lw : ls ? -3 : lr ? 5 : on ? sin(t * 9 + s) * 2 : 0; tube(q, C([8, -12, 13, -14 + u * 0.6, 15, -9 + u]), 2, WD, 0.8); for (const a of [0.9, 1.5, 2.1]) line(q, 15, -9 + u, 15 + cos(a) * 3.4, -9 + u + sin(a) * 3.4, OUT, 1.5); }); // twig arms only when it comes for you
    for (const [x, y, k] of [[-7.5, -9, 7], [7.5, -9, 7], [0, -7.4, 8], [-7, -17, 7], [7, -17.4, 7], [0, -20.6, 8]]) blob(q, fur([x - k, y, x - k * 0.7, y - k * 0.7 - r * 0.3, x, y - k, x + k * 0.7, y - k * 0.7, x + k, y, x + k * 0.6, y + k * 0.7, x, y + k * 0.9, x - k * 0.6, y + k * 0.7], 1, 1.4 + r * 0.3), LF, 0.9, 0.9);
    for (const [x, y, a] of [[-9, -20, -0.6], [-2, -26, 0.1], [5, -23, 0.6], [-10, -11, -1], [-3, -20.4, -0.2], [9, -13, 1]]) { ell(q, x, y, 1.1, 2.2, '#86cc66', a); ell(q, x - 0.3, y - 0.4, 0.4, 1.2, '#cdeb94', a); }
    for (const [x, y] of [[8.6, -20], [-5, -7]]) { circ(q, x, y, 1.3, '#7a1f3a'); circ(q, x - 0.3, y - 0.3, 0.7, '#ef6a7a'); }
    ell(q, 0, -13.6, 9, 4.6, '#0c1f28');
    if (open && h < 0.4) { for (const s of [-1, 1]) { circ(q, s * 4, -14, 4.6, 'rgba(255,77,106,.35)'); eye(q, s * 4, -14, 2.7, { white: '#ff4d6a', col: '#ffb0a0', col2: '#fff0d0', slit: 1, lx: clamp(e.dx || 0, -1, 1) * 0.3, angry: lr ? 0 : -s, lid: lr ? 0.5 : 0, skin: '#12383a' }); } if (ls || lw > 0.5) { ell(q, 0, -8.4, 6, ls ? 4.4 : 2.6, '#3d0f2c'); quills(q, [-4, -2, 0, 2, 4].map((x) => [x, ls ? -4.6 : -6.2, -PI / 2, 2.8, 0.8]), TOOTH, 0); } quills(q, [[-3, -11, 1.5, 2.2, 0.8], [-1, -10.6, 1.57, 2.6, 0.8], [1, -10.6, 1.57, 2.6, 0.8], [3, -11, 1.64, 2.2, 0.8]], TOOTH, 0); }
    else for (const s of [-1, 1]) { strk(q, C([s * 6, -14.4, s * 4, -13.2, s * 2, -14.4]), '#05121a', 2); strk(q, C([s * 6, -13.8, s * 4, -12.6, s * 2, -13.8]), '#33805a', 0.8); }
  });

  // ---------- Thorn Creeper ----------
  ART_FOES.creeper = (c, e) => frame(c, e, { sh: [11, 4, 0.3], flip: false, R: 40 }, (q, t, h) => {
    const act = !!e.atk && e.atk !== 'idle', w = e.state === 'windup' ? wnd(e, 0.6) : 0, slam = e.atk === 'strike' ? soft(Math.min(1, e.atkT * 2)) : e.atk === 'recover' ? clamp((1 - e.atkT) * 1.6, 0, 1) : 0, a = Math.atan2(e.dy, e.dx), GR = ['#143c3e', '#276a4c', '#479458', '#83c468'], RD = ['#5a1a38', '#a83040', '#dc5848', '#ff9a72'], sw = sin(t * 1.8) * 0.8;
    const lf = (x, y, r, k) => at(q, x, y, r, () => { blob(q, S([-1, 0, 3 * k, -3.4 * k, 8 * k, -2.6 * k, 12 * k, 0.6, 8 * k, 2.6 * k, 3 * k, 2.2 * k]), GR, 0.7, 0.8); strk(q, C([0.6, 0, 6 * k, -0.2, 10.4 * k, 0.5]), GR[0], 0.6); });
    lf(-2, -2, PI - 0.35, 0.95); lf(2, -2, -0.35, 0.95); lf(-1, -1, PI + 0.25, 1.05); lf(1, -1, 0.25 - 0.4, 1.05); lf(0, -1, PI / 2 - 0.9, 0.7); lf(0, -1, PI / 2 + 0.9, 0.7);
    const hx = cos(a) * (3 - w * 7 + slam * 9) + sw * 0.5, hy = -18 + sin(a) * (1.5 + slam * 4) - w * (act ? 5 : 1) + slam * 8.5; // rears up, then drives its weight down into the root
    tube(q, C([0, -1, -4.6 + sw, -7, -3 + sw, -13, hx, hy + 1]), 3.8, GR); quills(q, [[-5, -6, PI + 0.3, 3.4, 1], [-1.4, -8.4, -0.4, 3.2, 1], [-4.2, -12, PI + 0.5, 3, 0.9]], ['#4a2440', '#c07a78', '#ffe0c0'], 0.5);
    if (act && w) for (let i = 0; i < 3; i++) { const u = (t * 1.8 + i / 3) % 1, X = lerp(hx, 0, u) - sin(u * PI) * 4.4, Y = lerp(hy, 0, u); blob(q, E(X, Y, 3.4 * w + 1, 2.8 * w + 0.8), GR, 0.5, 0.8); } // a swelling runs down the stem to the root
    if (slam) for (let i = 0; i < 6; i++) { const v = i * 1.05; ell(q, cos(v) * (9 + slam * 4), 2 + sin(v) * 4, 2.8 * slam, 1.9 * slam, i % 2 ? '#8d6a48' : '#5a4230'); }
    if (w) q.translate(sin(t * 60) * 0.6 * w, 0);
    at(q, hx, hy, a, () => {
      for (const g of [2.2, 2.7, PI, -2.7, -2.2]) at(q, -3, 0, g, () => blob(q, S([2, 0, 5, -2.4, 9.4 + w * 1.4, 0, 5, 2.4]), GR, 0.4, 0.7)); // sepals
      q.scale(1 + w * 0.2, 1 + w * 0.2);
      const o = 0.32 + w * 0.42 + sin(t * 3) * 0.05; ell(q, 2, 0, 6.6, 5 + w * 2, '#3d0f2c'); circ(q, 2.4, 0, 3 + w * 1.6, w > 0.4 && sin(t * 40) > 0 ? '#fff6d0' : '#ffc84a'); circ(q, 2, -0.6, 1.6 + w, '#fff2b0');
      if (w && !act) quills(q, [[1, 0, 0, 4 + w * 6, 1.8]], ['#4d3a55', '#e86a9a', '#ffd6e6'], 0.6); // the thorn it is about to spit
      for (const s of [-1, 1]) spin(q, s * o, () => {
        const tt = []; for (let i = 0; i < 4; i++) tt.push([3.4 + i * 2.8, s * (0.8 - i * 0.1), -s * PI / 2 + 0.25 * s, 3.2, 0.9]); quills(q, tt, TOOTH, 0.5);
        blob(q, S([-6, 0, -4.4, s * 6, 1, s * 8, 8, s * 6.4, 13.6, s * 1, 7, s * 1.4, 0, s * 1.6]), RD, 0.9); for (const [x, y, r] of [[-1.6, 5, 1], [2.6, 5.6, 1.2], [6.4, 4.4, 0.9]]) circ(q, x, s * y, r, '#ffd08a');
        eye(q, -0.8, s * 3.4, 1.7, { lx: 0.3, shut: h > 0.4 || (e.atk === 'recover' && e.atkT < 0.7), slit: 1 });
      });
    });
  });

  // ---------- Shell Crab, Crab King, Crystal Sentry ----------
  const CRAB = {
    crab: { ar: ['#3c4266', '#717c98', '#a5b0c4', '#dde5ee'], sf: ['#8a3f3c', '#dc8450', '#f6b476', '#ffdca4'], lg: ['#5a2838', '#a4523c', '#d07c4e'] },
    crabking: { ar: ['#302c58', '#5f6490', '#939cc4', '#d0d8f0'], sf: ['#8a2f3c', '#d86a48', '#f6a06c', '#ffd09a'], lg: ['#4a1c38', '#94383c', '#c8604a'] },
    sentry: { ar: ['#35589c', '#5fa6d6', '#a4e0ee', '#f0ffff'], sf: ['#5a3a8c', '#a678d8', '#d6b0f4', '#f6e6ff'], lg: ['#33407c', '#5f86c0', '#9accE4'] },
  };
  const crab = (c, e) => {
    const K = CRAB[e.type], king = e.type === 'crabking', gem = e.type === 'sentry', st = e.state, fa = e.fa === undefined ? 0 : e.fa, rear = st === 'rear' ? clamp(1 - e.t / 0.85, 0, 1) : 0, w = st === 'windup' ? wnd(e, 0.5) : 0, rec = st === 'recover', froth = e.type === 'crab' && (e.atk === 'windup' ? e.atkT : e.atk === 'strike' ? 1 : 0), beam = gem && e.atk === 'strike' ? 1 : gem && e.atk ? w : 0;
    frame(c, e, { sh: [13.8, 5.4, 0.28], flip: false, R: 40 }, (q, t, h) => {
      q.translate(rear ? sin(t * 50) * 0.5 : 0, -7 - rear * 6 + (e.moving ? abs(sin(t * 12)) * -0.8 : sin(t * 2.4) * 0.25)); q.scale(1, 0.82);
      spin(q, fa, () => {
        const stp = e.moving ? sin(t * 12) * 2 : 0;
        for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) tube(q, C([k * 5 - 1, s * 7, k * 7.4 - 1, s * 12.4, k * 8.6 + (k ? -stp : stp) * 0.7 + 1, s * 16.6]), 2.4, K.lg, 0.8);
        blob(q, S([-13, 0, -11, -7, -4, -9.6, 3, -8, 3, 8, -4, 9.6, -11, 7]), K.sf, 1); // the soft back: the place to hit
        for (const [x, y] of [[-8, -4], [-9.4, 0], [-8, 4], [-5, -2.4], [-5, 2.4]]) { ell(q, x + 0.3, y + 0.3, 1.2, 1, K.sf[0]); ell(q, x, y, 0.9, 0.7, K.sf[3]); }
        for (const s of [-1, 1]) { // claws
          const gx = 14.4 + (beam ? beam * 2 : froth ? -froth * 4 : w * 4) - rear * 2 + (rec ? 2 : 0), gy = s * (9.4 + (beam ? beam * 4 : froth ? froth * 3.4 : -w * 3.4) + rear * 5 + (rec ? -4 : 0) + sin(t * 3 + s) * 0.4), op = 0.28 + w * 0.5 + rear * 0.4 - (rec ? 0.2 : 0); tube(q, C([7, s * 6, 11, s * 9.6, gx - 1, gy]), 3.4, K.lg, 0.9);
          at(q, gx, gy, -s * (0.4 - w * 0.3), () => { spin(q, -op * s, () => blob(q, gem ? G([-2.4, -s * 0.4, 0.6, -s * 3.6, 8.4, -s * 1.6, 3, s * 0.4]) : S([-2.6, 0, 0, -s * 3.8, 5, -s * 3.6, 9, -s * 0.8, 4, s * 0.2]), K.ar, 0.6)); spin(q, op * s * 0.8, () => blob(q, gem ? G([-2.4, s, 1, s * 3.6, 7, s * 1.4, 2.4, -s * 0.2]) : S([-2.4, 0, 0.6, s * 3.4, 5, s * 2.8, 7.4, s * 0.6, 3, -s * 0.2]), K.ar, 0.5)); });
        }
        if (gem) { blob(q, G([-3, -10.6, 5, -10.4, 11, -5.6, 12.4, 0, 11, 5.6, 5, 10.4, -3, 10.6, -1, 0]), K.ar, 1.2); poly(q, [-1, 0, 5, -10.4, 7, -2], 'rgba(255,255,255,.4)'); poly(q, [-1, 0, 7, -2, 11, 5.6], 'rgba(60,70,170,.28)'); quills(q, [[1, -5, fa ? -fa - PI / 2 : -PI / 2, 7, 2], [2, 4, fa ? -fa - PI / 2 + 0.2 : -PI / 2 + 0.2, 6, 1.8], [3, 0, fa ? -fa - PI / 2 : -PI / 2, 9, 2.2]], beam ? ['#7ac0f0', '#eaffff', '#ffffff'] : rec ? ['#3a5a94', '#7fb0cc', '#bcd8e4'] : ['#4a78c0', '#c4f0fa', '#ffffff'], 0.7); } // crystals: lit while it fires, dull after
        else {
          const sh = S([-3, -10.8, 3, -11.4, 9, -8.4, 12.4, -3, 12.4, 3, 9, 8.4, 3, 11.4, -3, 10.8, -1.6, 5, -1, 0, -1.6, -5]); blob(q, sh, K.ar, 1.2); // plate over the front
          q.save(); q.clip(sh); for (const k of [0.45, 0.74]) { const p = new Path2D(); p.ellipse(-2, 0, 13 * k, 11.4 * k, 0, -1.4, 1.4); strk(q, p, K.ar[0], 1); } q.restore();
          for (const [x, y] of [[8.6, -5.6], [10.4, 0], [8.6, 5.6], [0.6, -8.6], [0.6, 8.6]]) { circ(q, x, y, 1.2, OUT); circ(q, x + L[0] * 0.25, y + L[1] * 0.25, 0.8, K.ar[3]); }
          if (king) quills(q, [-0.9, -0.45, 0, 0.45, 0.9].map((v) => [2 + cos(v) * 3, sin(v) * 8, v * 0.4 + PI + 0.0, 5.4, 1.7]), ['#8a4a1e', '#ffc83e', '#fff2b0'], 0.7);
        }
        for (const s of [-1, 1]) { tube(q, C([9.6, s * 2.6, 12.4, s * 3.4]), 1.5, K.lg, 0.7); eye(q, 13.2, s * 3.6, 1.9, { lx: 0.35, shut: h > 0.4, slit: 0, lid: rec && e.atk ? 0.45 : 0 }); }
        if (froth) for (let i = 0; i < 9; i++) { const b = 1.2 + (i % 3) * 0.9 + sin(t * 9 + i * 2) * 0.5, X = 13.6 + (i % 3) * 2.2 * froth, Y = (i - 4) * 1.5; circ(q, X, Y, b * froth + 0.6, '#6f9cc0'); circ(q, X, Y, b * froth, '#e8fbff'); circ(q, X + L[0] * b * 0.3, Y + L[1] * b * 0.3, b * 0.3, '#ffffff'); } // foam at the mouth
      });
    });
  };
  ART_FOES.crab = ART_FOES.crabking = crab; ART_FOES.frame = frame; // the Crystal Sentry is drawn in style_sky.js with this frame

  // ---------- Bats ----------
  const BAT = {
    bat: { b: ['#2a1f40', '#4d3a68', '#735a92', '#a08abc'], w: ['#3a2a52', '#6d4f84', '#9874a8'], bone: '#2a1f40', ey: ['#2fc4a8', '#b0fff0'] },
    icebat: { b: ['#34508c', '#6b94c8', '#a8d0ea', '#eefaff'], w: ['#3f5fa0', '#74a8d8', '#b4def2'], bone: '#34508c', ey: ['#7a4cf0', '#d0b4ff'] },
    batqueen: { b: ['#3a4a80', '#7a94c4', '#bcd2ea', '#ffffff'], w: ['#3c4c8c', '#6f8cc8', '#a8c8ea'], bone: '#2c3a70', ey: ['#2fc4a8', '#b0fff0'] },
    rootbat: { b: ['#2a2a34', '#54503f', '#7f7752', '#aea676'], w: ['#2c3a34', '#4a6a44', '#7a9a54'], bone: '#2a2a2c', ey: ['#d8902a', '#ffe89a'] },
  };
  const bat = (c, e) => {
    const K = BAT[e.type], st = e.state, hang = st === 'idle', dive = st === 'dive', W = st === 'windup', Q = e.type === 'batqueen', RT = e.type === 'rootbat', ice = e.type === 'icebat', w = W ? wnd(e, 0.45) : 0, k = e.r / 8, spent = e.atk === 'recover';
    if (dive && e.artX !== undefined && Math.hypot(e.x - e.artX, e.y - e.artY) > 1) { e.artA = Math.atan2(e.y - e.artY, e.x - e.artX); e.artX = e.x; e.artY = e.y; } else if (!dive || e.artX === undefined) { e.artX = e.x; e.artY = e.y; e.artA = e.atkA; } // which way it is really flying along its curve
    frame(c, e, { sh: hang ? [4, 1.8, 0.14] : [7, 2.5, 0.18], flip: false, air: hang ? 22 : 16 + sin(e.anim * 5) * 2, R: 40, top: hang ? 12 : 24 }, (q, t, h) => {
      if (hang) { // folded up in its own wings, head down
        const s = sin(t * 1.6) * 0.05; q.translate(0, -8); q.rotate(s); q.translate(0, 8);
        for (const x of [-1.4, 1.4]) strk(q, C([x, -7, x * 1.2, -9.4, x * 0.6, -10.8]), OUT, 1.4);
        const hd = E(0, 6.2, 3, 2.8); blob(q, G([-2.8, 6.4, -4, 11, -0.6, 8.4]), K.b, 0.4, 0.7); blob(q, G([2.8, 6.4, 4, 11, 0.6, 8.4]), K.b, 0.4, 0.7); blob(q, hd, K.b, 0.5, 0.8); for (const x of [-1.2, 1.2]) line(q, x - 0.6, 6.6, x + 0.6, 6.6, K.ey[0], 0.8);
        blob(q, S([-3.6, -7.4, 0, -8.6, 3.6, -7.4, 4.9, -1, 3.4, 5, 0.4, 7, -3.4, 5, -4.9, -1]), K.w, 0.8, 0.9); strk(q, C([0.8, -8, -0.4, -2, 0.6, 6]), K.bone, 0.9); strk(q, C([-2.4, -6.8, -2.8, 0, -1.8, 4.6]), K.bone, 0.6); strk(q, C([3, -6.6, 3, 0, 2, 4.4]), K.bone, 0.6);
        if (ice || Q) quills(q, [[-2.4, 3.6, PI / 2 + 0.1, 7, 1.4], [1.8, 4, PI / 2 - 0.05, 8.6, 1.5], [0, 5.4, PI / 2, ice ? 9.6 : 6, 1.4]], ['#5f93d0', '#c4eefa', '#ffffff'], 0.5); // passes for an icicle
        return;
      }
      const ang = dive ? (e.atk ? e.artA || 0 : Math.atan2(e.vy || 0, e.vx || 1)) : 0, fl = dive ? -0.15 + sin(t * 40) * 0.08 : W ? -0.85 - w * 0.25 : spent ? 0.25 + sin(t * 13) * 0.6 : sin(t * 24) * 0.75;
      if (W) q.translate(sin(t * 60) * 0.5, -w * 2);
      if (dive) { for (let i = -1; i <= 1; i++) { const x = -cos(ang), y = -sin(ang); line(q, x * 9 - y * i * 6, y * 9 + x * i * 6, x * 20 - y * i * 6, y * 20 + x * i * 6, 'rgba(255,255,255,.4)', 1.1); } q.rotate(clamp(ang > PI / 2 ? ang - PI : ang < -PI / 2 ? ang + PI : ang, -0.7, 0.7) * 0.6); }
      mirror(q, () => spin(q, 0, () => {
        const u = fl * 9, tipx = dive ? 13 : 16, wing = new Path2D(); wing.moveTo(2, -2.6); wing.quadraticCurveTo(6, -8 + u * 0.6, 9, -7.4 + u * 0.8); wing.quadraticCurveTo(13, -7 + u, tipx, -2.4 + u * 1.1 + (dive ? 6 : 0)); wing.quadraticCurveTo(12.6, -1.4 + u * 0.8, 11.6, 3 + u * 0.7); wing.quadraticCurveTo(9.4, 0.4 + u * 0.5, 7.4, 4 + u * 0.4); wing.quadraticCurveTo(5.6, 1.6, 2, 3.4); wing.closePath();
        blob(q, wing, K.w, 0.8, 0.9); for (const [x, y] of [[tipx, -2.4 + u * 1.1 + (dive ? 6 : 0)], [11.6, 3 + u * 0.7], [7.4, 4 + u * 0.4]]) strk(q, C([9, -7.4 + u * 0.8, (9 + x) / 2 + 0.6, (-7.4 + u * 0.8 + y) / 2, x, y]), K.bone, 0.75);
        strk(q, C([2, -2.6, 6, -7 + u * 0.6, 9, -7.4 + u * 0.8]), K.b[2], 1.1); line(q, 9, -7.4 + u * 0.8, 9.6, -9.6 + u * 0.8, TOOTH[1], 0.9);
        if (ice || Q) quills(q, [[tipx - 1, -3 + u * 1.1 + (dive ? 6 : 0), 0.7, 3.6, 0.8], [11.4, 2 + u * 0.7, 1.4, 3.4, 0.8]], ['#5f93d0', '#c4eefa', '#ffffff'], 0.4);
        if (RT) { strk(q, C([4, -4 + u * 0.4, 8, -2 + u * 0.6, 12, -3 + u * 0.9]), '#7f5a3a', 0.9); circ(q, 8, -2 + u * 0.6, 1, '#a8d060'); }
      }));
      for (const s of [-1, 1]) { strk(q, C([s * 1.4, 5, s * 2, 7.6]), OUT, 1.4); }
      blob(q, fur([-4.2, 1, -3.4, -3, 0, -4.4, 3.4, -3, 4.2, 1, 2.6, 5, 0, 6.4, -2.6, 5], 2, 0.8), K.b, 0.8);
      at(q, 0, -3, dive ? 0 : sin(t * 4) * 0.05, () => {
        for (const s of [-1, 1]) { blob(q, G([s * 0.8, -2, s * 3.4, -8.6, s * 4.4, -1]), K.b, 0.5, 0.8); poly(q, [s * 1.8, -2, s * 3.3, -6.4, s * 3.6, -1.6], '#c47a98'); }
        blob(q, fur([-4.2, 0, -3, -3, 0, -3.8, 3, -3, 4.2, 0, 2.4, 2.8, 0, 3.4, -2.4, 2.8], 1, 0.5), K.b, 0.7, 0.8);
        for (const s of [-1, 1]) eye(q, s * 1.9, -0.6, 1.45, { col: K.ey[0], col2: K.ey[1], lx: clamp(e.dx || 0, -1, 1) * 0.3, angry: W || dive ? -s : 0, lid: spent ? 0.5 : 0, skin: K.b[1], shut: h > 0.4 });
        const jo = W || dive ? 1.7 : spent ? 1.2 : 0.7; ell(q, 0, 2, 1.7, jo, '#4a1230'); quills(q, [[-0.9, 1.3, PI / 2, 1.8, 0.45], [0.9, 1.3, PI / 2, 1.8, 0.45]], TOOTH, 0);
        if (Q) quills(q, [[-2, -3, -2, 3.4, 0.9], [0, -3.6, -PI / 2, 5, 1], [2, -3, -1.14, 3.4, 0.9]], ['#5f93d0', '#c4eefa', '#ffffff'], 0.5);
        if (RT) { for (const s of [-1, 1]) { const p = C([s, -3, s * 1.8, -6.4, s * 0.8, -8.4]); strk(q, p, OUT, 1.7); strk(q, p, '#9a7048', 0.9); strk(q, C([s * 1.7, -5.8, s * 3, -7.4]), '#9a7048', 0.8); } circ(q, -0.6, -4, 1.2, '#7ab84a'); }
      });
    });
  };
  ART_FOES.bat = ART_FOES.icebat = ART_FOES.batqueen = ART_FOES.rootbat = bat;

  // ---------- Slimes ----------
  const SLIME = { slime: ['#1f6a74', '#4fb79c', '#8adfb8', '#c8f8da'], slimelet: ['#3f7a4a', '#7cc262', '#b4e582', '#e4fbb8'], slimemom: ['#1c5066', '#3a9690', '#6cc8ac', '#b0eecb'] };
  const slime = (c, e) => {
    const K = SLIME[e.type], mom = e.type === 'slimemom', air = e.air || 0, W = e.state === 'windup', lp = e.state === 'leap', w = W ? wnd(e, 0.7) : 0, sp = e.atk === 'recover' ? Math.exp(-e.atkT * 4) : 0;
    frame(c, e, { sh: [13 - air * 0.09, 4.8 - air * 0.035], air, flip: false, R: 34 }, (q, t, h) => {
      const hop = Math.max(0, sin(t * 8)) * (e.moving && !lp ? 1 : 0.25), sq = sp ? 1.04 + sp * 0.42 * cos(e.atkT * 20) : lp ? (e.atk ? lerp(0.78, 1.06, e.atkT) : 0.86) : W ? 1 + w * 0.3 : 1.05 - hop * 0.14 + sin(t * 8) * 0.02, sx = 12 * sq, top = 17 / sq, lift = e.moving && !lp && !W ? hop * 2.4 : 0, lx = clamp(e.dx || 0, -1, 1);
      if (W) q.translate(sin(t * 60) * 0.7 * w, 0);
      q.translate(0, -lift);
      const wb = sin(t * 5) * 0.7, bd = S([-sx, -4, -sx * 0.86, -top * 0.66, -sx * 0.4 + wb, -top * 0.98, sx * 0.4 + wb, -top * 0.98, sx * 0.86, -top * 0.66, sx, -4, sx * 0.96, 0, sx * 0.5, 1.8, 0, 1.1, -sx * 0.5, 1.8, -sx * 0.96, 0]);
      q.save(); q.globalAlpha *= 0.93; blob(q, bd, K, 1.15); q.restore();
      q.save(); q.clip(bd);
      ell(q, sx * 0.1, -4.4, sx * 0.62, 4, 'rgba(12,54,74,.3)'); // the deep middle
      for (const [x, y, r] of [[-6, -4, 1.3], [5.6, -10, 1.6], [7, -4.6, 1], [-3, -12, 0.9]]) { const yy = y - (t * 2.4 + x) % 3; circ(q, x, yy, r, 'rgba(255,255,255,.35)'); circ(q, x + L[0] * 0.3, yy - 0.3, r * 0.4, 'rgba(255,255,255,.8)'); }
      if (mom) for (const [x, y] of [[-6.6, -2.4], [6.8, -2.8], [0.4, -1.6]]) { const yy = y + sin(t * 3 + x) * 0.5; ell(q, x, yy, 2.2, 1.9, '#8adfb8'); ell(q, x - 0.5, yy - 0.6, 1, 0.6, '#e4fff0'); circ(q, x - 0.6, yy + 0.2, 0.35, OUT); circ(q, x + 0.7, yy + 0.2, 0.35, OUT); } // little ones waiting inside
      else { line(q, -8, -2.2, -4.6, -1, '#e9efe2', 1.1); circ(q, -8.3, -2.8, 0.75, '#e9efe2'); circ(q, -8.6, -1.8, 0.75, '#e9efe2'); } // something it ate
      q.restore();
      ell(q, -sx * 0.44, -top * 0.78, 3.6, 1.9, 'rgba(255,255,255,.85)', -0.5); circ(q, -sx * 0.76, -top * 0.46, 0.95, 'rgba(255,255,255,.8)');
      const ey = -top * 0.5; for (const s of [-1, 1]) eye(q, lx * 1.8 + s * 3.6, ey, 2.2, { col: '#14404a', col2: '#2f8a80', lx: lx * 0.4, shut: h > 0.4 || blink(e, t), angry: W || lp || mom ? -s : 0, lid: e.atk === 'recover' ? 0.45 : 0, skin: K[1] });
      if (W || lp) ell(q, lx * 1.8, ey + 4, 2.4, 1 + w * 1.6, '#0f3a44'); else strk(q, C([lx * 1.8 - 1.6, ey + 3.6, lx * 1.8, ey + 4.4, lx * 1.8 + 1.6, ey + 3.6]), '#0f3a44', 0.9);
      if (mom) quills(q, [[-3.4 + wb, -top * 0.93, -1.9, 4, 1.5], [0 + wb, -top * 0.98, -PI / 2, 5.4, 1.7], [3.4 + wb, -top * 0.93, -1.24, 4, 1.5]], [K[0], K[2], '#e4fff0'], 0.7);
      if (!mom && !lp) { const p = (t * 0.7) % 1; ell(q, sx * 0.7, 1 - (1 - p) * 5, 1.1, 1.5, K[2]); }
    });
  };
  ART_FOES.slime = ART_FOES.slimelet = ART_FOES.slimemom = slime;

  // ---------- Mimic, Tomb Mimic, Chest Crab ----------
  const WOOD = ['#5a2f30', '#a05f32', '#c98444', '#eab46c'], GOLD = ['#8a5a1e', '#d9a83a', '#ffd768', '#fff6c0'], TOMB = ['#33304e', '#646084', '#9490b0', '#c6c4da'];
  const mimic = (c, e) => {
    if (!e.awake) return frame(c, e, { flip: false, R: 34 }, (q) => { q.translate(-e.x, -e.y); drawProp(q, { kind: 'chest', id: '~mimic', x: e.x, y: e.y }); }); // the real chest drawing, so nothing gives it away
    const cb = e.type === 'chestcrab', tomb = e.type === 'mimicking', B2 = tomb ? TOMB : WOOD, st = e.state, W = st === 'windup', hp = st === 'hop', w = W ? wnd(e, 0.4) : 0, fire = e.atk === 'strike', spent = e.atk === 'recover', gun = cb && !!e.atk && e.atk !== 'idle', open = fire ? 1.5 : spent ? lerp(1.2, 0.2, Math.min(1, e.atkT * 3)) : W ? (e.atk ? 0.1 + w * w * 0.95 : 0.5 + w * 0.6) : hp ? 1.15 : 0.35 + sin(e.anim * 7) * 0.12;
    frame(c, e, { sh: [13, 4], air: hp ? 8 * sin(clamp(e.t / 0.32, 0, 1) * PI) + 2 : 0, R: 44 }, (q, t, h, m) => {
      if (W) q.translate(sin(t * 60) * 0.6 * w - w * 1.6, 0);
      const CL = ['#7a2436', '#d2503c', '#f08a5c', '#ffc890'];
      if (cb) { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const u = e.moving ? sin(t * 22 + i * 2) * 1.6 : 0; tube(q, C([s * (4 + i * 2), -2, s * (10 + i * 2.6), -5 + i, s * (12 + i * 2.4) + u, 2 - i * 0.6]), 2, CL, 0.8); } q.translate(0, -2.4); }
      else if (hp) for (const x of [-7, 7]) tube(q, C([x, 0, x * 1.1, 4]), 2.6, B2, 0.8); // stubby feet
      const ty = -12 - open * 9;
      if (cb) { ell(q, 0, -14, 11, 3 + open * 4, '#2a1030'); blob(q, S([-8, -10, -7, -15 - open * 5, 0, -17 - open * 6, 7, -15 - open * 5, 8, -10]), CL, 0.8); for (const [x, y] of [[-4, -14], [4, -14.4], [0, -15.6]]) circ(q, x, y - open * 4, 0.8, CL[3]); strk(q, C([-2.4, -11.8, 0, -11, 2.4, -11.8]), CL[0], 1); }
      else { // the throat, a tongue, two rows of teeth
        const mth = S([-10.6, -10, -10.4, ty + 0.6, 0, ty - 1.6, 10.4, ty + 0.6, 10.6, -10, 0, -7]); q.fillStyle = '#3d1230'; q.fill(mth); strk(q, mth, OUT, 1); q.save(); q.clip(mth); ell(q, 0, -11, 8, 4 + open * 3, '#6a1c40'); if (W || fire) for (let i = 0; i < 9; i++) { const X = -8 + (i * 5 % 17), Y = -9.6 - (i % 3) * 2.4 - (e.atk ? w * 2 : 0) + sin(t * 30 + i) * 0.7; circ(q, X, Y, 2.3, GOLD[0]); circ(q, X - 0.2, Y - 0.2, 1.8, GOLD[2]); circ(q, X - 0.6, Y - 0.6, 0.7, GOLD[3]); } q.restore(); // a mouthful of coins
        quills(q, [-2, -1, 0, 1, 2].map((i) => [i * 4.3, ty + 1, PI / 2, 4.4 + (i % 2 ? 1.6 : 0), 1.7]), TOOTH, 0.6); 
      }
      const box = new Path2D(); box.roundRect(-11.4, -11, 22.8, 12.4, 2); quills(q, cb ? [] : [-1.5, -0.5, 0.5, 1.5].map((i) => [i * 4.6, -10.4, -PI / 2, 4.6, 1.6]), TOOTH, 0.6);
      if (!cb) { const l = sin(t * 9) * 1.2, tg = S([-2, -10, 4, -10.6, 7 + open * 2, -8, 8.4 + open * 3, -2 + l, 6 + open * 2, 0.6 + l, 4, -4, 0, -7]); blob(q, box, B2, 1); blob(q, tg, ['#8a2450', '#e0608a', '#ffa0bc'], 0.6, 0.8); } else blob(q, box, B2, 1);
      if (cb || true) { for (const x of [-4, 4]) line(q, x, -5, x, 0.6, B2[0], 0.8); if (!cb) blob(q, S([-2, -10, 4, -10.6, 7 + open * 2, -8, 8.4 + open * 3, -2, 6 + open * 2, 0.6, 4, -4, 0, -7]), ['#8a2450', '#e0608a', '#ffa0bc'], 0.6, 0.7); const bd = new Path2D(); bd.roundRect(-11.6, -7.6, cb ? 23.2 : 13, 2.8, 0.8); blob(q, bd, GOLD, 0.35, 0.5); if (!cb) { const b3 = new Path2D(); b3.roundRect(8.6, -7.6, 3, 2.8, 0.8); blob(q, b3, GOLD, 0.35, 0.5); } for (const x of [-10.4, 10.4]) { rrect(q, x - 1.6, -11, 3.2, 12.4, 1, GOLD[0]); rrect(q, x - 1.3, -10.7, 2, 11.8, 0.8, GOLD[1 + (x * L[0] > 0)]); } }
      // the lid, thrown back
      at(q, 0, ty + 1.4, (W ? -0.1 * w : 0) + sin(t * 9) * 0.02, () => {
        const lid = new Path2D(); lid.moveTo(-12.4, 0); lid.lineTo(-12.4, -4); lid.quadraticCurveTo(-12, -9.6, -6, -9.8); lid.lineTo(6, -9.8); lid.quadraticCurveTo(12, -9.6, 12.4, -4); lid.lineTo(12.4, 0); lid.closePath(); blob(q, lid, B2, 1.1);
        strk(q, C([-11, -4.6, 0, -5, 11, -4.6]), B2[0], 0.8); const rim = new Path2D(); rim.roundRect(-12.6, -2, 25.2, 2.4, 0.8); blob(q, rim, GOLD, 0.3, 0.5); for (const x of [-9, 9]) { rrect(q, x - 1.6, -9.6, 3.2, 9, 1, GOLD[0]); rrect(q, x - 1.3, -9.4, 2, 8.4, 0.8, GOLD[1]); }
        const pl = new Path2D(); pl.roundRect(-2.6, -3.2, 5.2, 4.6, 1); blob(q, pl, GOLD, 0.4, 0.7); circ(q, 0, -1.4, 0.9, OUT);
        if (tomb) { strk(q, C([-6, -8, -3, -5.6, -4.4, -3]), '#33304e', 0.9); for (const x of [-5.6, 5.6]) circ(q, x, -6.6, 1.1, '#b98cff'); }
        if (!cb) for (const s of [-1, 1]) eye(q, s * 4.8, -5.6, 2.6, { lx: 0.3, angry: -s * (m || 1) * 1, skin: B2[1], shut: h > 0.4, slit: 1, lid: spent ? 0.5 : 0 });
      });
      if (gun) { // a ship's gun hauled up out of the hold
        const ga = Math.atan2(sin(e.atkA), abs(cos(e.atkA))), up = W ? soft(w) : 1; at(q, 1, -15 - up * 3, ga * 0.8 - (1 - up) * 0.9, () => { const IR = ['#1c2034', '#3f4660', '#6d7794', '#aab4cc']; blob(q, S([-6, -4, 2, -4.4, 12, -3.4, 12, 3.4, 2, 4.4, -6, 4]), IR, 0.8); blob(q, S([10.6, -4.6, 14, -4.8, 14, 4.8, 10.6, 4.6]), IR, 0.4); ell(q, 14, 0, 1.6, 3.4, '#0c0e18'); strk(q, C([1, -4.2, 1.6, 0, 1, 4.2]), GOLD[1], 1.2);
          if (W) { const f = 1 - w; strk(q, C([-4, -4, -5, -7 - f * 3, -3, -8 - f * 4]), '#d9bd86', 1); circ(q, -3, -8 - f * 4, 2.4 + sin(t * 40), 'rgba(255,190,80,.6)'); circ(q, -3, -8 - f * 4, 1.2, '#fff6c0'); }
          if (fire) { const f = 1 - e.atkT; poly(q, [14, -5, 24 + f * 6, -9 * f, 21, -1, 30 + f * 6, 0, 21, 2, 24 + f * 6, 9 * f, 14, 5], '#ff9a3a'); poly(q, [14, -3, 22 + f * 4, 0, 14, 3], '#fff6c0'); }
          if (spent) for (let i = 0; i < 4; i++) { const u = (t * 0.8 + i / 4) % 1; circ(q, 15 + u * 5, -u * 13, 1.6 + u * 3, 'rgba(228,232,240,' + 0.7 * (1 - u) * (1 - e.atkT) + ')'); } });
      }
      if (cb) { for (const s of [-1, 1]) { const x = s * 3.6 + 1, y = -20 - open * 5 + sin(t * 4 + s) * 0.6; tube(q, C([s * 2.6, -13 - open * 3, x, y + 2]), 1.6, CL, 0.8); eye(q, x, y, 2.3, { lx: 0.35, shut: h > 0.4 || fire || (gun && W && w > 0.7), lid: spent ? 0.5 : 0, angry: W || hp ? -s : 0, skin: CL[1] }); } for (const s of [-1, 1]) at(q, s * 13.4 + (W ? -w * 2 : hp ? 3 : 0), -6 - (W ? w * 7 : sin(t * 4 + s)), s * 0.3, () => { const o = 0.3 + open * 0.25; tube(q, C([-s * 5, 4, -s, 2]), 2.6, CL, 0.8); spin(q, -o, () => blob(q, S([-2.4, 2, -4.4, -2, -2.4, -7, 0.4, -8, -0.6, -3]), CL, 0.6)); spin(q, o, () => blob(q, S([-1.4, 3, 0, -3, 2, -7.6, 4.8, -4, 4, 1.4]), CL, 0.6)); }); }
    });
  };
  ART_FOES.mimic = ART_FOES.mimicking = ART_FOES.chestcrab = mimic;

  // ---------- Reef Eel, Dune Ray ----------
  const RSK = ['#6a3a3a', '#b87844', '#dfa863', '#f8d79a'];
  /** The Dune Ray swims under the glass, breaks out, sails over in an arc and lands flat on its belly. */
  const dray = (c, e) => {
    const x = e.x, y = e.y, t = e.anim, T = clamp(e.atkT || 0, 0, 1), air = e.air || 0, wu = e.atk === 'windup', fly = e.atk === 'strike', flop = e.atk === 'recover', sink = flop ? clamp((T - 0.8) / 0.2, 0, 1) : 0, sc = e.r / 14;
    if (!wu && !fly && !flop) { // only its shape shows, under the surface; play_attacks.js draws the fin when it swims
      const f = sin(t * 5) * 2; c.save(); c.translate(x, y); c.scale(sc * (e.dx >= 0 ? 1 : -1), sc); c.fillStyle = 'rgba(40,60,96,.34)'; c.fill(S([15, 0, 7, -4, -3, -9 - f, -7, -3, -12, 0, -7, 3, -3, 9 + f, 7, 4])); strk(c, C([-11, 0, -17, f * 0.5, -23, -f * 0.6]), 'rgba(40,60,96,.3)', 1.6); c.restore();
      for (let i = 0; i < 2; i++) { const p = (t * 0.6 + i / 2) % 1; c.strokeStyle = 'rgba(255,255,255,' + 0.5 * (1 - p) + ')'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, 10 + p * 12, 4 + p * 5, 0, 0, TAU); c.stroke(); }
      return;
    }
    if (wu || sink) { const k = wu ? T : 1 - sink; for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3, r0 = 9 + k * 4; ell(c, x + cos(a) * r0 + 0.8, y + sin(a) * r0 * 0.45 + 0.9, 4, 2.4, '#4a88a4', a); ell(c, x + cos(a) * r0, y + sin(a) * r0 * 0.45, 3.8, 2.2, i % 2 ? '#bfeae6' : '#8fd4d2', a); } ell(c, x, y, 9 + k * 3, 4 + k * 1.4, '#23405e'); } // plates of glass pushed up
    else { const g = 1 - air / 90; shadow(c, x, y, 17 * sc * g, 6 * sc * g, 0.3 * g + 0.04); } // the shadow stays on the ground and shrinks as it climbs
    frame(c, e, { air, R: 48, flip: !wu }, (q, t2, h) => {
      const flap = fly ? lerp(-9, 7, T) : flop ? (T < 0.75 ? sin(t * 17) * 3.4 : 0) : 0, up = wu ? 0.35 + soft(T) * 0.4 : 1;
      if (wu) { q.beginPath(); q.rect(-50, -60, 100, 60); q.ellipse(0, 0, 12, 5, 0, 0, PI); q.clip(); q.translate(sin(t * 50) * 0.6 * T, 0);
        blob(q, S([-10 * up, 6, -9 * up, -10 * up, -4, -17 * up, 4, -17 * up, 9 * up, -10 * up, 10 * up, 6]), RSK, 0.9); blob(q, S([-5, 5, -5, -7 * up, 0, -10 * up, 5, -7 * up, 5, 5]), ['#c49a72', '#ecd2a0', '#fff2d0'], 0.5, 0.4); ell(q, 0, -4 * up, 3, 1 + T * 1.6, '#4a1838');
        for (const s of [-1, 1]) { blob(q, S([s * 2.4, -14 * up, s * 5.4, -22 * up, s * 6.6, -13 * up]), RSK, 0.4, 0.8); eye(q, s * 4.6, -10.5 * up, 2.1, { angry: -s, skin: RSK[1], slit: 1, shut: h > 0.4 }); } return; }
      q.translate(0, fly ? -5 : -3 + sink * 3); if (sink) { q.globalAlpha = 1 - sink * 0.85; q.scale(1 - sink * 0.2, 1 - sink * 0.5); }
      q.rotate(fly ? lerp(-0.6, 0.55, T) : 0); const fw = fly ? 1 : 0.94;
      tube(q, C([-9, 0, -16, -1 + flap * 0.4, -23, 2 - flap * 0.5, -28, -2 - flap * 0.3]), 2, RSK, 0.8); quills(q, [[-24, 1.4 - flap * 0.4, PI + 0.5, 5, 1.1]], TOOTH, 0.5);
      blob(q, S([4, -3, -1, -12 + flap, -8, -17 + flap * 1.5, -9, -9 + flap, -8, -1]), [RSK[0], RSK[0], RSK[1]], 0.8); // far wing
      blob(q, S([16 * fw, -1, 9, -5.4, 0, -6.4, -10, -2, -12, 1, -6, 4.4, 6, 4.6, 14 * fw, 2.6]), RSK, 1);
      blob(q, S([6, 1, 0, 9 - flap, -8, 15 - flap * 1.5, -10, 8 - flap, -8, 1, 0, -1.6]), RSK, 1); for (const [a, b] of [[-3, 3], [-6, 7], [1, 3.4], [-7, 2]]) circ(q, a, b - flap * (b / 14), 1, RSK[3]); strk(q, C([4, 1.4, -1, 5 - flap * 0.5, -6, 11 - flap]), RSK[0], 0.7);
      blob(q, S([13, -4, 18, -6.6, 16, -2]), RSK, 0.4, 0.8); blob(q, S([13, 3, 19, 4.6, 15, 0.6]), RSK, 0.4, 0.8); // horns
      eye(q, 9.6, -3, 2.1, { lx: 0.3, slit: 1, angry: fly ? 1 : 0, skin: RSK[1], lid: flop ? 0.5 : 0, shut: h > 0.4 }); strk(q, C([12.4, 2.4, 14.6, 2, 15.4, 0.8]), OUT, 0.8);
      if (fly) for (let i = 0; i < 6; i++) { const u = (t * 3 + i / 6) % 1; circ(q, -10 - u * 14, -4 + i * 2.4, 1.5 * (1 - u), '#e6fffb'); } // splinters of glass
    });
  };
  const ambusher = (c, e) => {
    const ray = false, x = e.x, y = e.y, t = e.anim, st = e.state;
    const HO = ray ? ['#5a9cb0', '#8fd4d2', '#d6f6ee'] : ['#22384c', '#4a6e7c', '#86a8a4'];
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.2, r = 2.6 + (i * 7 % 3) * 0.5; ell(c, x + cos(a) * 12.4, y + sin(a) * 5.4 + 0.5, r + 0.6, r * 0.75 + 0.4, OUT); ell(c, x + cos(a) * 12.4, y + sin(a) * 5.4, r, r * 0.72, HO[sin(a) > 0.2 ? 0 : 1]); ell(c, x + cos(a) * 12.4 - 0.6, y + sin(a) * 5.4 - 0.7, r * 0.55, r * 0.34, HO[2]); } // a ring of broken rock, or glass
    ell(c, x, y, 11, 4.8, ray ? '#2c4a68' : '#0e1c2c'); ell(c, x + 1, y + 1, 8, 3, ray ? '#1c2f4c' : '#060d18');
    if (e.atk === 'strike') { ell(c, x, y, 13, 5.6, 'rgba(214,244,250,.5)'); for (let i = 0; i < 7; i++) { const a = i * 0.9 + t * 9; circ(c, x + cos(a) * 11, y + sin(a) * 4.6 - 2, 1.8, '#f4fdff'); } return; } // its whole body is out sweeping (drawn by play_attacks.js)
    if (st === 'idle' || st === 'down') {
      if (sin(t * 0.9) > -0.5) for (const s of [-1, 1]) circ(c, x + s * 2.2, y + 0.4, 0.8, 'rgba(201,164,255,.85)'); // eyes in the dark
      for (let i = 0; i < 2; i++) { const p = (t * 0.7 + i / 2) % 1; c.strokeStyle = 'rgba(240,252,255,' + 0.8 * (1 - p) + ')'; c.lineWidth = 0.8; c.beginPath(); c.arc(x + sin(t * 3 + i * 3) * 4, y - 2 - p * 15, 1 + p * 1.4, 0, TAU); c.stroke(); }
      return;
    }
    const spent = e.atk === 'recover' ? clamp((1 - e.atkT) * 3, 0, 1) : 0, up = st === 'rise' ? wnd(e, 0.6) * 0.5 : 1 - spent * 0.24;
    frame(c, e, { R: 44 }, (q, t2, h) => {
      const ri = st === 'rise'; if (ri) q.translate(sin(t * 50) * 0.6, 0);
      q.save(); q.beginPath(); q.rect(-50, -80, 100, 80); q.ellipse(0, 0, 11, 4.6, 0, 0, PI); q.clip();
      if (ray) {
        const f = sin(t * 6) * 3, SK = ['#6a3a3a', '#b87844', '#dfa863', '#f8d79a'], b = -13 * up;
        tube(q, C([0, b + 6, 2 + f * 0.6, 0, -1, 8]), 2.2, SK, 0.8);
        blob(q, S([0, b - 10 * up, 7 * up, b - 6 * up, 15 * up, b - 3 * up - f, 23 * up, b + 4 * up - f, 13 * up, b + 5 * up, 5 * up, b + 9 * up, 0, b + 10 * up, -5 * up, b + 9 * up, -13 * up, b + 5 * up, -23 * up, b + 4 * up - f, -15 * up, b - 3 * up - f, -7 * up, b - 6 * up]), SK, 1.1);
        blob(q, S([0, b - 6 * up, 6 * up, b - 1, 4 * up, b + 6 * up, 0, b + 8 * up, -4 * up, b + 6 * up, -6 * up, b - 1]), ['#c49a72', '#ecd2a0', '#fff2d0'], 0.7, 0.4);
        for (const s of [-1, 1]) { strk(q, C([s * 7 * up, b - 2, s * 14 * up, b + 1 - f * 0.6]), SK[0], 0.8); for (const [px, py] of [[10, 0], [13.6, 2], [9, 3.4]]) circ(q, s * px * up, b + py * up - f * 0.4, 0.9, SK[3]); blob(q, S([s * 2, b - 8 * up, s * 5, b - 13 * up, s * 5.6, b - 7 * up]), SK, 0.4, 0.8); eye(q, s * 4.4, b - 4 * up, 2, { lx: 0.25, angry: -s, skin: SK[1], shut: h > 0.4, slit: 1 }); }
        ell(q, 0, b + 1.6, 3, ri ? 0.8 : 1.6, '#4a1838'); for (let i = 0; i < 3; i++) line(q, -2.4 + i * 2.4 - 0.4, b + 4.6, -2.4 + i * 2.4 + 0.4, b + 5.6, '#a4704c', 0.8);
      } else {
        const SK = ['#1a4c54', '#2f8a72', '#5cba82', '#a4e4a0'], H = -30 * up, sw = sin(t * 3) * 2.2 * up, nk = C([0, 6, -4 - sw * 0.4, H * 0.3, 3 + sw, H * 0.65, 1 + sw * 0.6, H]);
        for (let i = 0; i < 4; i++) { const v = 0.25 + i * 0.2; quills(q, [[-3 - sin(v * 5) * 2 + sw * v, H * v, PI + 0.5, 6.4, 2.4]], ['#7a2f5a', '#d8607e', '#ffb0a8'], 0.7); } // back fin
        tube(q, nk, 11, SK, 0.9); q.save(); q.translate(2.4, 0); strk(q, nk, '#d8efb4', 3.6); for (let i = 0; i < 6; i++) { const v = i / 6; line(q, -0.6 + sw * v, H * v - 1, 2.4 + sw * v, H * v - 1.4, '#8abf84', 0.7); } q.restore();
        for (const [px, v] of [[-3.4, 0.2], [-2.6, 0.45], [-1, 0.72]]) circ(q, px + sw * v, H * v, 1.1, '#ffe08a');
        at(q, 2 + sw * 0.6, H - 1, ri ? -0.5 - wnd(e, 0.6) * 0.25 : spent * 0.35 + sin(t * 3) * 0.08, () => {
          const jo = ri ? 0.55 : 0.2 + abs(sin(t * 4)) * 0.22;
          blob(q, S([-5, -4, -9, -8, -8, -2, -10, 2, -4, 3]), ['#7a2f5a', '#d8607e', '#ffb0a8'], 0.5, 0.8); // gill frill
          spin(q, jo, () => { blob(q, S([-3, 1, 4, 1, 13.6, 1.6, 12, 4, 4, 5, -3, 4]), SK, 0.5, 0.8); quills(q, [[6, 1.4, -PI / 2, 2.6, 0.8], [9, 1.5, -PI / 2, 3, 0.8], [12, 1.6, -PI / 2, 2.4, 0.7]], TOOTH, 0.4); });
          q.fillStyle = '#4a1230'; q.fill(G([0, 0, 12, 0.6, 9 , 1.4 + jo * 8, 1, 3])); quills(q, [[5, 0.8, PI / 2, 3, 0.8], [8.4, 0.8, PI / 2, 3.6, 0.9], [11.8, 0.4, PI / 2, 2.8, 0.8]], TOOTH, 0.4);
          blob(q, S([-6, 0, -5, -5, 0, -6.6, 6, -4.6, 13, -2.4, 14.6, 0, 12, 1.4, 4, 1.4, -4, 3]), SK, 0.8); circ(q, 12.6, -1.2, 0.5, OUT);
          eye(q, 3, -2.4, 2, { slit: 1, lx: 0.3, angry: spent ? 0 : 1, lid: spent ? 0.5 : 0, skin: SK[1], shut: h > 0.4 });
        });
      }
      q.restore();
    });
    c.save(); c.beginPath(); c.rect(x - 24, y + 1.5, 48, 14); c.clip(); for (let i = 1; i < 5; i++) { const a = i * TAU / 9 + 0.2, r = 2.6 + (i * 7 % 3) * 0.5; ell(c, x + cos(a) * 12.4, y + sin(a) * 5.4, r, r * 0.72, HO[1]); ell(c, x + cos(a) * 12.4 - 0.6, y + sin(a) * 5.4 - 0.7, r * 0.55, r * 0.34, HO[2]); } c.restore(); // the near lip hides its foot
  };
  ART_FOES.eel = ambusher; ART_FOES.ray = dray;

  // ---------- Glass Golem, Glass Colossus ----------
  const golem = (c, e) => {
    const big = e.type === 'colossus', st = e.state, W = st === 'windup' || st === 'swell', air = e.air || 0, w = W ? wnd(e, 0.7) : 0, slam = e.atk === 'strike' ? soft(Math.min(1, e.atkT * 3)) : e.atk === 'recover' ? clamp((1 - e.atkT) * 1.7, 0, 1) : 0;
    frame(c, e, { sh: [12.6, 4.4], air, R: 44 }, (q, t, h) => {
      const on = e.moving ? 1 : 0, ph = t * 7, hop = on ? -abs(sin(ph)) * 1.8 : sin(t * 2) * 0.3, D = '#3f7f9c', M = '#74bfc8', B1 = '#a4e0dc', H = '#dcfaf4', X = '#ffffff', sand = '#e0b878';
      if (W) q.translate(sin(t * 60) * 0.6, w * 1.4);
      const fac = (a) => { const all = new Path2D(); for (const [p] of a) all.addPath(G(p)); strk(q, all, OUT, 1.9); for (const [p, col] of a) { q.fillStyle = col; const g = G(p); q.fill(g); strk(q, g, col, 0.25); } }; // cut-glass planes
      const li = L[0] < 0, a1 = li ? H : M, a2 = li ? M : H; // which side catches the light
      for (const [x, p] of [[5, PI], [-5, 0]]) { const fx = sin(ph + p) * 2.4 * on, fy = -Math.max(0, cos(ph + p)) * 2 * on; at(q, x + fx, fy, 0, () => fac([[[-3.6, 0, -3, -6, 0, -7, 0, 0.6], a1 === H ? B1 : D], [[0, 0.6, 0, -7, 3.2, -6, 4, 0], a1 === H ? D : B1]])); }
      q.translate(0, hop);
      const arm = (s, far) => at(q, s * 11 + slam * 3, -17 + slam * 6, slam ? lerp(-s * 2.4, -0.55, slam) : W ? -s * (e.atk ? 2.7 * soft(w) : 1.9 + w * 0.5) : s * -0.15 + sin(ph + (far ? 0 : PI)) * 0.3 * on, () => fac([[[-2.4, -1, 1.6, -2, 2.6, 5, -1.6, 6], M], [[-3.4, 5, 0, 4, 0.4, 13, -3, 11.6], s < 0 === li ? H : B1], [[0, 4, 3.6, 5.4, 3.4, 11, 0.4, 13], s < 0 === li ? M : D]]));
      arm(1, true);
      fac([[[-11, -6, -12.6, -15, -4, -12, -2.6, -3.6], a1 === H ? B1 : D], [[-12.6, -15, -6, -23, 1, -22, -4, -12], a1], [[1, -22, 8.4, -22.4, 12.6, -14, 4.4, -12.6], a2 === H ? H : B1], [[-4, -12, 1, -22, 4.4, -12.6, 2, -8], B1], [[-4, -12, 2, -8, 3, -3, -2.6, -3.6], M], [[2, -8, 4.4, -12.6, 12.6, -14, 10.6, -5.4, 3, -3], a2 === H ? B1 : D]]);
      poly(q, li ? [-10.8, -15.4, -6.4, -21.4, -3, -21.4, -7.4, -14.6] : [10.8, -14.6, 7.6, -20.8, 4.6, -20.6, 7, -14], 'rgba(255,255,255,.75)');
      circ(q, 0, -12, 4.4 + sin(t * 4) * 0.5 + w * 2, 'rgba(185,140,255,.4)'); poly(q, [0, -16, 2.6, -12, 0, -8, -2.6, -12], '#8f5cf0'); poly(q, [0, -16, 0, -12, -2.6, -12], '#dcc8ff'); // the crystal heart
      for (const [x, y] of [[-7, -7], [6, -8], [8, -17]]) circ(q, x, y, 0.9, sand); strk(q, C([5, -20, 7, -17, 6, -15, 8, -12.6]), 'rgba(255,255,255,.7)', 0.7);
      at(q, 1, -23, sin(t * 1.5) * 0.05, () => {
        fac([[[-6, 0, -6.6, -5, -1, -3.4, -1, 1.4], a1 === H ? B1 : D], [[-6.6, -5, -2, -9, 4, -8.4, -1, -3.4], a1 === H ? X : B1], [[-1, -3.4, 4, -8.4, 7, -4, 5.6, 0.4, -1, 1.4], a2 === H ? H : M]]);
        for (const x of [-2.2, 3]) { ell(q, x, -2.6, 1.9, 1.5, '#2c3f78'); const g = h > 0.4 ? 0.2 : 1; ell(q, x + 0.2, -2.6, 1.2 * g, 1, '#d8b8ff'); circ(q, x, -3, 0.45, '#fff'); } strk(q, C([-4.4, -4.8, -0.8, -3.6]), OUT, 0.9); strk(q, C([1.6, -3.8, 5, -4.8]), OUT, 0.9);
        if (big) for (const [x, y, p] of [[-4, -7.4, -2], [0, -9, -1.6], [3.4, -8.2, -1.2]]) fac([[[x - 1.4, y + 1, x + cos(p) * 7, y + sin(p) * 7, x, y + 1.2], H], [[x, y + 1.2, x + cos(p) * 7, y + sin(p) * 7, x + 1.6, y + 1], D]]);
      });
      arm(-1, false);
      const g = (t * 0.6) % 2.4; if (g < 0.5) { const s = sin(g / 0.5 * PI) * 4; poly(q, [-6, -19 - s, -5.3, -19.7, -6 + s, -19, -5.3, -18.3, -6, -19 + s, -6.7, -18.3, -6 - s, -19, -6.7, -19.7], '#fff'); }
    });
  };
  ART_FOES.golem = ART_FOES.colossus = golem;

  // ---------- Stormcaller ----------
  ART_FOES.caller = (c, e) => frame(c, e, { sh: [10, 4, 0.2], air: 6 - sin(e.anim * 2.4) * 2, R: 56, top: 30 }, (q, t, h) => {
    const W = e.state === 'windup', w = W ? wnd(e, 0.95) : 0, hit = e.atk === 'strike', dim = e.atk === 'recover', RB = ['#231f4e', '#43488c', '#6a74bc', '#a0acdf'], wv = sin(t * 2.6) * 1.4;
    for (let i = 0; i < 4; i++) ell(q, -7 + i * 4.6 + sin(t * 2 + i) * 1.2, 1.6 + sin(t * 3 + i) * 0.8, 4.4, 2.4, i % 2 ? 'rgba(206,214,246,.85)' : 'rgba(160,172,224,.85)'); // it rides a scrap of cloud
    blob(q, S([-4.6, -24, 4.6, -24, 7, -14, 10.6 + wv * 0.4, -2, 7, 0.6, 3 + wv, -1.6, -1, 1.4, -5 + wv, -1.4, -10.4, 1 + wv * 0.4, -7, -13]), RB, 1.1);
    strk(q, C([-2, -20, -3.6, -10, -5 + wv, -2.6]), RB[0], 0.9); strk(q, C([2, -20, 3.4, -10, 3 + wv, -3]), RB[0], 0.9); strk(q, C([-9, -2.4 + wv * 0.4, -5 + wv, -3.6, -1, -1.4, 3 + wv, -4, 7, -1.8, 9.6, -4]), '#ffe27a', 0.9); rrect(q, -5.6, -14.6, 11.4, 2.2, 1, '#c9a14a');
    const top = W ? -47 : hit ? -30 : dim ? -33 : -36, sx = 12.4; strk(q, C([9.6, -2, 11, -20, sx, top + 4]), OUT, 3.4); strk(q, C([9.6, -2, 11, -20, sx, top + 4]), '#8a5a3e', 2); strk(q, C([9.1, -2, 10.5, -20, sx - 0.4, top + 4]), '#d09a5e', 0.7);
    tube(q, C([4.6, -21, 8, W ? -24 : -17, 11.2, W ? -28 : -17]), 3.6, RB, 0.9); circ(q, 11.4, W ? -28 : -17, 2, OUT); circ(q, 11.4, W ? -28 : -17, 1.4, '#c0a8d8');
    if (W) { tube(q, C([-4.6, -21, -9, -25, -12, -31]), 3.6, RB, 0.9); circ(q, -12.2, -31.6, 2, OUT); circ(q, -12.2, -31.6, 1.4, '#c0a8d8'); } else tube(q, C([-4.6, -21, -8, -15, -5, -11.6]), 3.4, RB, 0.9);
    const p = new Path2D(); p.arc(sx, top, 4.6, 0.9, PI * 1.9); strk(q, p, OUT, 3); strk(q, p, '#c9a14a', 1.6);
    const r = W ? 4 + w * 3 + sin(t * 30) * 1.2 : hit ? 9 * (1 - e.atkT * 0.5) : dim ? 1.4 : 2.6; circ(q, sx, top, r * 2.2, 'rgba(255,246,160,.28)'); circ(q, sx, top, r, '#ffe968'); circ(q, sx, top, r * 0.55, '#ffffff');
    for (let i = 0; i < (W ? 5 : 2); i++) { const a = Math.floor(t * 16) * 1.9 + i * 1.7, k = r + (W ? 9 : 4); strk(q, G([sx + cos(a) * r, top + sin(a) * r, sx + cos(a + 0.35) * k * 0.7, top + sin(a + 0.35) * k * 0.7, sx + cos(a) * k, top + sin(a) * k]), '#fffbd0', 0.8); }
    blob(q, S([-7, -25, -7.4, -31, -3, -36.4, 3 + wv * 0.3, -39, 5, -35, 7.4, -30, 6.8, -25, 3, -23, -3, -23]), RB, 0.9); ell(q, 1, -29, 4.9, 4.7, '#120d2a');
    for (const x of [-1.2, 3.2]) { circ(q, x, -29.4, W ? 2.8 : 2.1, 'rgba(255,246,160,.35)'); if (h < 0.4) { ell(q, x, -29.4, 1.3, W ? 1.7 : 1.2, '#fff6a0'); circ(q, x - 0.2, -29.8, 0.5, '#fff'); } }
  });

  // ---------- The Great Owl, the Snow Owl, the Gale Tyrant ----------
  const OWL = {
    owl: { b: ['#4a3040', '#8a6248', '#b88c62', '#e0bc8a'], w: ['#3f2a3c', '#745040', '#a0785a'], tip: ['#5a3a40', '#c49a70', '#f0d8ac'], f: ['#b89878', '#ecd6b0', '#fff4d8'], ey: ['#e8742a', '#ffc84a'], bar: '#6a4640' },
    snowowl: { b: ['#7a88b4', '#c4d2ea', '#eef4fc', '#ffffff'], w: ['#6a7aac', '#b0c2e2', '#e4eefa'], tip: ['#5a6aa0', '#94aad4', '#d0def2'], f: ['#b4c2de', '#f0f6fd', '#ffffff'], ey: ['#e8a42a', '#ffe88a'], bar: '#7a88b4' },
    tyrant: { b: ['#26244e', '#474c8c', '#6c76c0', '#a4b0ea'], w: ['#2c2a5c', '#5660ac', '#8c98e0'], tip: ['#3a7ab8', '#8adcf4', '#e4fcff'], f: ['#8088c4', '#c4ccf4', '#f0f4ff'], ey: ['#8a3cf0', '#dcb0ff'], bar: '#3a3e7c' },
  };
  const owl = (c, e) => {
    const K = OWL[e.type], T = e.type === 'tyrant', st = e.state, dive = st === 'dive' || st === 'leap', W = st === 'windup', sw = st === 'swell', idle = st === 'idle';
    if (st === 'hide') { ell(c, e.x, e.y + 6, e.r * 1.6, e.r * 0.6, 'rgba(24,26,78,.22)'); return; } // too high to reach: only its shadow shows
    frame(c, e, { sh: idle ? [14, 5, 0.2] : null, flip: false, air: (e.air || 0) + (idle ? 6 : 22), R: 62 }, (q, t, h) => {
      const w = W ? clamp(1 - e.t / 0.45, 0, 1) : sw ? 1 : 0, fl = dive ? 0.55 : W || sw ? -0.55 - 0.15 * w : sin(t * 8) * 0.42, lx = clamp(e.dx || 0, -1, 1);
      if (W || sw) q.translate(sin(t * 50) * 0.7, 0);
      q.translate(0, sin(t * 8) * -1.4);
      mirror(q, () => {
        q.save(); q.translate(9, -13); const L1 = L; q.rotate(fl); L = [cos(fl) * L1[0] + sin(fl) * L1[1], -sin(fl) * L1[0] + cos(fl) * L1[1]];
        for (let i = 0; i < 6; i++) at(q, 13 + i * 3.4, 1 - i * 1.5, 1.25 - i * 0.27, () => { blob(q, S([0, -2.4, 9, -2.8, 15 - abs(i - 3) * 0.8, 0, 9, 2.6, 0, 2.2]), K.tip, 0.6, 0.8); strk(q, C([7, -2.4, 7.6, 0, 7, 2.2]), K.bar, 1); strk(q, C([10.6, -2, 11.2, 0, 10.6, 1.8]), K.bar, 1); }); // flight feathers
        for (let i = 0; i < 4; i++) at(q, 3 + i * 3.6, 2, 1.5 - i * 0.12, () => blob(q, S([0, -2.4, 7, -2.6, 11, 0, 7, 2.6, 0, 2.4]), K.w, 0.6, 0.8));
        blob(q, S([-3, -3, 6, -7.4, 18, -8.6, 31, -7.6, 33, -4.4, 24, 0, 12, 4, 0, 6]), K.w, 1);
        for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const x = 4 + i * 4.8 + r * 2, y = -3 + r * 3 - i * 0.6, p = new Path2D(); p.arc(x, y, 2.2, 0.2, PI - 0.4); strk(q, p, K.w[0], 0.8); }
        q.restore(); L = L1;
      });
      blob(q, S([-6, 6, -8, 14, -3, 12.6, 0, 15.6, 3, 12.6, 8, 14, 6, 6]), K.w, 0.7);
      blob(q, S([-13.4, -8, -11, -20, 0, -24, 11, -20, 13.4, -8, 10, 6, 0, 12, -10, 6]), K.b, 1.4);
      const bl = S([-8.6, -5, -5, -9, 0, -8, 5, -9, 8.6, -5, 7, 5, 0, 10, -7, 5]); blob(q, bl, K.f, 0.8, 0); q.save(); q.clip(bl); for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) { const p = new Path2D(); p.arc(i * 3.6 + (r % 2) * 1.8, -4 + r * 3.4, 1.7, 0.3, PI - 0.3); strk(q, p, K.bar, 0.9); } q.restore();
      mirror(q, () => { const dn = dive ? 6 : W ? 3 : 0; for (const x of [3, 5.4, 7.8]) { const p = C([5.4, 8 + dn * 0.6, x, 10.6 + dn, x + 0.4, 13 + dn]); strk(q, p, OUT, 2.6); strk(q, p, '#f0b04a', 1.4); } }); // talons
      at(q, lx * 1.4, -15 + (dive ? 2 : 0), idle ? sin(t * 0.8) * 0.12 : lx * 0.06, () => {
        for (const s of [-1, 1]) blob(q, S([s * 4, -8, s * 9.6, -16 + w * 2, s * 12, -7, s * 8, -4]), K.b, 0.7);
        blob(q, S([-12.4, -1, -10, -8.4, 0, -11, 10, -8.4, 12.4, -1, 8, 5.6, 0, 7.6, -8, 5.6]), K.b, 1);
        for (const s of [-1, 1]) { blob(q, fur([s * 5.6 - 5.6, 0, s * 5.6 - 4, -4.6, s * 5.6, -5.8, s * 5.6 + 4, -4.6, s * 5.6 + 5.6, 0, s * 5.6 + 3.6, 4.4, s * 5.6, 5.4, s * 5.6 - 3.6, 4.4], 2, 0.8), K.f, 0.7, 0.4); eye(q, s * 5.4, -0.4, 4, { white: K.ey[1], col: K.ey[0], col2: K.ey[1], lx: lx * 0.18, ly: 0.05, shut: h > 0.4 || (idle && blink(e, t)), angry: W || dive || sw || T ? -s : 0, skin: K.b[1] }); }
        blob(q, S([-2.2, 1, 0, -1.6, 2.2, 1, 0.2, 6]), ['#8a5a1e', '#e8a83a', '#ffe08a'], 0.5, 0.8);
        if (sw) ell(q, 0, 6, 2, 2.4, '#4a1230');
        if (T) { quills(q, [[-3, -9.6, -2, 7, 1.6], [0, -10.6, -PI / 2, 9.4, 1.8], [3, -9.6, -1.14, 7, 1.6]], ['#3a7ab8', '#a4ecfa', '#ffffff'], 0.7); }
      });
      if (T || sw) for (let i = 0; i < 4; i++) { const a = Math.floor(t * 12) * 2.3 + i * 1.6, x = cos(a) * 17, y = -6 + sin(a) * 17; strk(q, G([x, y, x + cos(a + 0.5) * 5, y + sin(a + 0.5) * 5, x + cos(a) * 9, y + sin(a) * 9]), 'rgba(190,240,255,.9)', 0.9); }
      if (dive) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) line(q, s * (12 + i * 9), -24 - i * 3, s * (12 + i * 9), -40 - i * 3, 'rgba(255,255,255,.5)', 1.5);
    });
  };
  ART_FOES.owl = ART_FOES.snowowl = ART_FOES.tyrant = owl;

  // ---------- Hollow Shade ----------
  ART_FOES.shade = (c, e) => frame(c, e, { sh: [11, 4, 0.3], R: 46 }, (q, t, h) => {
    const W = e.state === 'windup', rc = e.state === 'recover', w = W ? wnd(e, 0.42) : 0, act = !!e.atk && e.atk !== 'idle', v = sin(t * 5) * 1.5, CK = ['#140c26', '#2c1f48', '#4a366e', '#75599c'], fly = sin(t * 2.6) * 1;
    for (let i = 0; i < 6; i++) { const p = (t * 0.6 + i / 6) % 1; circ(q, -9 + i * 3.4 - p * 5, -2 - p * 10, 2.6 * (1 - p), 'rgba(110,70,170,' + 0.5 * (1 - p) + ')'); }
    q.translate(0, -2 + fly); q.rotate(W ? -0.1 * w : rc ? 0.2 : e.moving ? 0.08 : 0);
    const edge = []; for (let i = 0; i <= 6; i++) edge.push(9 - i * 3.2, (i % 2 ? -4 : 1.6) + sin(t * 6 + i * 1.3) * 1.4);
    const cl = S([-9 + v * 0.3, -14, -7, -24, -1, -32.6, 3, -31, 7.4, -24, 9, -13, ...edge]); blob(q, cl, CK, 1.2);
    for (const [a, b] of [[-3, -7], [1, 0], [5, 6]]) strk(q, C([a, -18, (a + b) / 2 + v * 0.3, -10, b, -3.6]), CK[0], 0.9);
    const co = q.createRadialGradient(1, -14, 0.5, 1, -14, 6); co.addColorStop(0, 'rgba(200,140,255,.75)'); co.addColorStop(1, 'rgba(200,140,255,0)'); q.fillStyle = co; q.fillRect(-6, -21, 14, 14); poly(q, [1, -17, 2.6, -14, 1, -11, -0.6, -14], '#e8ccff');
    if (act && W) { ell(q, 9, 2, 5 + w * 5, 2 + w * 2, 'rgba(42,26,68,.9)'); ell(q, 9, 2, 3 + w * 3, 1 + w, 'rgba(180,108,255,.55)'); } // the blade goes into its own shadow
    ell(q, 1.6, -23, 5.2, 5.6, '#07040f'); for (const [x, s] of [[-0.6, -1], [4, 1]]) { if (h > 0.4) { line(q, x - 1.2, -23, x + 1.2, -23, '#d59cff', 1); continue; } circ(q, x, -23, 3, 'rgba(213,156,255,.3)'); poly(q, [x - 1.8, -23 + (s < 0 ? -1.6 : -0.2), x + 1.8, -23 + (s < 0 ? -0.2 : -1.6), x + 1, -21.4, x - 1, -21.4], '#d59cff'); circ(q, x, -22.4, 0.6, '#fff'); }
    at(q, 6, -17, act ? (W ? lerp(0.5, 1.75, soft(Math.min(1, w * 2))) : e.atk === 'strike' ? lerp(1.75, -1.7, Math.min(1, e.atkT * 2)) : lerp(-1.7, 0.5, soft(e.atkT))) : W ? lerp(0.2, -2, Math.min(1, w * 1.6)) : rc ? 1.1 : 0.5 + sin(t * 2.6) * 0.06, () => { // a blade of the same dark
      blob(q, S([-2, -2.4, 4, -2.6, 8.4, 0, 4, 2.6, -2, 2.6]), CK, 0.6, 0.8); for (const y of [-1.3, 0, 1.3]) line(q, 7.6, y, 10, y * 1.2, '#a88ad0', 0.9);
      strk(q, C([9, 0, 24, -2]), 'rgba(180,108,255,.4)', 6); blob(q, S([8.6, -1.6, 16, -3, 25.4, -4.6, 18, 0.8, 9, 1.6]), ['#5a2ca0', '#b46cff', '#ecd2ff'], 0.5, 0.7);
      if (rc && !act) { q.strokeStyle = 'rgba(200,140,255,.55)'; q.lineWidth = 2.6; q.beginPath(); q.arc(0, 0, 24, -2, -0.4); q.stroke(); }
    });
  });

  // ---------- The Kraken ----------
  /** A tapering arm along a curve, with suckers down one side. */
  const arm = (q, a, w0, pal, side) => {
    const n = 14, k = a.length / 2 - 1, p = [], l = [], r = [];
    for (let i = 0; i <= n; i++) { const u = i / n * k, j = Math.min(k - 1, Math.floor(u)), f = u - j, g = (o, d) => { const v = a[clamp(o, 0, k) * 2 + d]; return v; }, cr = (d) => 0.5 * (2 * g(j, d) + (g(j + 1, d) - g(j - 1, d)) * f + (2 * g(j - 1, d) - 5 * g(j, d) + 4 * g(j + 1, d) - g(j + 2, d)) * f * f + (3 * g(j, d) - g(j - 1, d) - 3 * g(j + 1, d) + g(j + 2, d)) * f * f * f); p.push([cr(0), cr(1)]); }
    for (let i = 0; i <= n; i++) { const A = p[Math.max(0, i - 1)], B1 = p[Math.min(n, i + 1)], dx = B1[0] - A[0], dy = B1[1] - A[1], m = Math.hypot(dx, dy) || 1, w = w0 * (1 - 0.86 * (i / n)); l.push(p[i][0] - dy / m * w, p[i][1] + dx / m * w); r.unshift([p[i][0] + dy / m * w, p[i][1] - dx / m * w]); }
    blob(q, G(l.concat(r.flat())), pal, w0 * 0.17, 1);
    for (let i = 2; i < n; i += 1) { const w = w0 * (1 - 0.86 * (i / n)), A = p[i - 1], B1 = p[i + 1], dx = B1[0] - A[0], dy = B1[1] - A[1], m = Math.hypot(dx, dy) || 1, x = p[i][0] - side * dy / m * w * 0.6, y = p[i][1] + side * dx / m * w * 0.6; circ(q, x, y, w * 0.34, pal[0]); circ(q, x - w * 0.05, y - w * 0.05, w * 0.24, '#f6b8d0'); }
  };
  ART_FOES.kraken = (c, e) => {
    const x = e.x, y = e.y, t = e.anim, K = ['#43204e', '#7e3c74', '#a95a90', '#d488b0'];
    if (e.state === 'hide') { // under the water: a dark mass, a trail of bubbles
      ell(c, x + 2, y - 3, 44, 18, 'rgba(14,30,62,.3)'); ell(c, x, y - 4, 32, 12, 'rgba(14,20,50,.34)'); const lim = new Path2D(); for (let i = 0; i < 5; i++) { const a = i * 1.26 + sin(t + i) * 0.2; lim.addPath(C([x + cos(a) * 20, y - 4 + sin(a) * 8, x + cos(a) * 38, y - 4 + sin(a) * 15, x + cos(a + 0.4) * 54, y - 4 + sin(a + 0.4) * 21])); } strk(c, lim, 'rgba(14,30,62,.24)', 7);
      for (let i = 0; i < 7; i++) { const p = (t * 0.9 + i / 7) % 1, bx = x - 24 + i * 8 + sin(t * 3 + i) * 3, by = y - 2 - p * 20; c.strokeStyle = 'rgba(240,252,255,' + 0.9 * (1 - p) + ')'; c.lineWidth = 1.1; c.beginPath(); c.arc(bx, by, 1.6 + p * 2.4, 0, TAU); c.stroke(); }
      return;
    }
    const W = e.state === 'windup' || e.state === 'leap', sw = e.state === 'swell', w = W ? 1 : 0;
    frame(c, e, { flip: false, R: 92 }, (q, t2, h) => {
      ell(q, 2, 2, 52, 15, 'rgba(14,30,62,.3)'); q.strokeStyle = 'rgba(240,252,255,.45)'; q.lineWidth = 1.8; for (let i = 0; i < 2; i++) { const p = (t * 0.35 + i / 2) % 1; q.globalAlpha = 1 - p; q.beginPath(); q.ellipse(0, 0, 40 + p * 24, 11 + p * 7, 0, 0, TAU); q.stroke(); } q.globalAlpha = 1;
      const arms = [[-2.75, 60, 1], [-2.3, 68, 1], [-0.84, 68, -1], [-0.39, 60, -1]]; // four arms behind, curling
      for (let i = 0; i < 4; i++) { const [a0, len, s] = arms[i], a = a0 + sin(t * 1.3 + i) * 0.1, cx = cos(a), sy = sin(a) * 0.75, u = sin(t * 1.7 + i * 2) * 5, cu = -s; arm(q, [cx * 10, 2, cx * len * 0.45, sy * len * 0.45 - 8 + u, cx * len * 0.85, sy * len * 0.8 - 6 - w * 12, cx * len + cu * -2, sy * len - 14 + u - w * 16, cx * len * 0.84, sy * len - 21 - w * 14], 6.6, K, s); }
      const by = sin(t * 1.6) * 3;
      q.save(); q.beginPath(); q.rect(-90, -130, 180, 130); q.ellipse(0, 0, 31, 6, 0, 0, PI); q.clip(); q.translate(0, by - 8);
      blob(q, S([-24, 12, -26, -4, -24, -14, -30, -28, -24, -48, -9, -60, 6, -61, 22, -50, 30, -30, 25, -14, 26, -4, 24, 12]), K, 2);
      for (const [a, b, r] of [[-14, -44, 4.4], [-3, -51, 3.2], [9, -47, 4.8], [19, -36, 3.4], [-20, -32, 2.8], [2, -39, 2.6], [12, -56, 2.2]]) { ell(q, a + 0.7, b + 0.8, r, r * 0.84, K[0]); ell(q, a, b, r * 0.9, r * 0.74, '#e07aa8'); ell(q, a - r * 0.25, b - r * 0.28, r * 0.42, r * 0.3, '#ffd0e0'); }
      ell(q, -15, -50, 6, 2.8, 'rgba(255,255,255,.55)', -0.7); strk(q, C([12, -40, 17, -30, 14, -22]), '#d8a0b4', 1.6); strk(q, C([12.6, -34, 18, -35]), '#d8a0b4', 1.1); // old harpoon scar
      for (const s of [-1, 1]) { blob(q, S([s * 11 - 11, -14, s * 11 - 8, -25, s * 11, -28, s * 11 + 8, -25, s * 11 + 11, -14, s * 11, -4]), K, 1, 0); circ(q, s * 11, -15, 9, OUT); eye(q, s * 11, -15, 8, { white: '#ffe9a0', col: '#d88a2a', col2: '#ffcf5a', slit: 1, lx: clamp(e.dx || 0, -1, 1) * 0.3, ly: 0.1, angry: -s * (W || sw ? 1.05 : 0.7), skin: K[1], shut: h > 0.4 }); }
      if (sw || W) { const o = sw ? 7 + sin(t * 20) : 4; ell(q, 0, 0, 7.6, o + 1, OUT); ell(q, 0, 0.6, 6.4, o, '#4a1230'); quills(q, [[-3, -o + 1.4, PI / 2, 4, 1.6], [3, -o + 1.4, PI / 2, 4, 1.6]], ['#8a7a4a', '#e8d08a', '#fff6d0'], 0.6); } else { blob(q, S([-4.4, -3, 0, -5.4, 4.4, -3, 0.4, 5]), ['#6a5030', '#c8a45a', '#f4dc98'], 0.7); }
      q.restore();
      for (const s of [-1, 1]) { const u = sin(t * 2 + s) * 3; arm(q, [s * 24, 6, s * 38, -6 + u, s * 47, -20 - w * 14 + u, s * 41, -32 - w * 18, s * 34, -27 - w * 14], 6.4, K, s); } // two in front
      q.fillStyle = 'rgba(214,244,250,.6)'; q.fill(S([-36, 0, -20, 4.6, 0, 6.4, 20, 4.6, 36, 0, 27, 7.4, 0, 10.4, -27, 7.4]));
      for (let i = 0; i < 13; i++) { const a = 0.1 + i * 0.245; circ(q, cos(a) * 33, 1 + sin(a) * 6 + sin(t * 4 + i) * 0.7, 2.3 + sin(t * 3 + i * 2) * 0.8, '#f4fdff'); }
      for (let i = 0; i < 5; i++) circ(q, -30 + i * 15 + sin(t * 3 + i * 2) * 3, -2 - abs(sin(t * 2.2 + i)) * 9, 1.7, 'rgba(255,255,255,.85)');
    });
  };

  // ---------- Warnings on the ground: same places and sizes as before, clearer edges and a filling timer ----------
  const RED = '255,72,96';
  const zone = (c, x, y, r, p, rgb = RED) => {
    p = clamp(p, 0, 1); const g = c.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',.08)'); g.addColorStop(1, 'rgba(' + rgb + ',.26)'); circ(c, x, y, r, g);
    circ(c, x, y, r * p, 'rgba(' + rgb + ',.18)'); if (p > 0.05) { c.strokeStyle = 'rgba(255,220,220,.55)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r * p, 0, TAU); c.stroke(); }
    c.strokeStyle = 'rgba(70,8,40,.5)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(' + rgb + ',.95)'; c.lineWidth = 2.2; c.stroke();
    c.lineWidth = 2.4; c.strokeStyle = 'rgba(255,214,214,.9)'; c.lineCap = 'round'; const n = 4, o = Game.time * 1.6; for (let i = 0; i < n; i++) { const a = o + i * TAU / n; c.beginPath(); c.arc(x, y, r - 4.5, a, a + 0.42); c.stroke(); } // turning marks
  };
  const lane = (c, e, len, w, p) => {
    c.save(); c.translate(e.x, e.y - 4); c.rotate(Math.atan2(e.dy, e.dx)); const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(' + RED + ',.42)'); g.addColorStop(0.7, 'rgba(' + RED + ',.24)'); g.addColorStop(1, 'rgba(' + RED + ',0)');
    c.fillStyle = g; c.fillRect(0, -w / 2, len, w); const g2 = c.createLinearGradient(0, 0, len, 0); g2.addColorStop(0, 'rgba(' + RED + ',.95)'); g2.addColorStop(1, 'rgba(' + RED + ',0)'); c.fillStyle = g2; c.fillRect(0, -w / 2 - 1, len, 2); c.fillRect(0, w / 2 - 1, len, 2);
    c.lineJoin = c.lineCap = 'round'; const h = w * 0.27; for (let i = 0; i < 4; i++) { const u = (Game.time * (0.9 + p) + i / 4) % 1, x = 14 + u * (len - 26); c.strokeStyle = 'rgba(255,226,220,' + 0.9 * sin(u * PI) + ')'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - h * 0.8, -h); c.lineTo(x, 0); c.lineTo(x - h * 0.8, h); c.stroke(); } // arrows running the way it will go
    c.restore();
  };
  const dtg = drawTelegraph; drawTelegraph = function (c, e) {
    if (!ART_FOES[e.type]) return dtg(c, e);
    const d = CREATURES[e.type], ty = e.type, st = e.state, look = d.look || ty;
    if (d.ai === 'ambush') { if (st === 'rise') zone(c, e.x, e.y, 50, 1 - e.t / 0.6); }
    else if (d.ai === 'caller') { if (st === 'windup') { const p = clamp(1 - e.t / 0.95, 0, 1); zone(c, e.tx, e.ty, 40, p); c.save(); c.translate(e.tx, e.ty); c.scale(1 + p * 0.3, 1 + p * 0.3); const b = G([2, -13, -7, 2, -1, 2, -3, 13, 7, -3, 1, -3, 5, -13]); strk(c, b, 'rgba(70,8,40,.6)', 3); c.fillStyle = 'rgba(255,240,150,' + (0.55 + 0.45 * abs(sin(Game.time * 14))) + ')'; c.fill(b); c.restore(); } }
    else if (d.ai === 'warden') { if (st === 'windup' || st === 'leap') zone(c, e.tx, e.ty, d.w.slam, st === 'leap' ? 1 : (1 - e.t / 0.8) * 0.8); }
    else if (d.ai === 'brute') { if (st === 'windup') zone(c, e.x + e.dx * 14, e.y + e.dy * 14, e.r + 22, 1 - e.t / 0.42); }
    else if ((ty === 'toad' || ty === 'slimemom') && (st === 'windup' || st === 'leap')) { const t1 = ty === 'toad' ? 0.6 : 0.7, t2 = ty === 'toad' ? 0.42 : 0.5; zone(c, e.tx, e.ty, ty === 'toad' ? 38 : 54, (st === 'leap' ? t1 + t2 - e.t : t1 - e.t) / (t1 + t2)); }
    else if (ty === 'queen') { if (st === 'emerge') zone(c, e.x, e.y, 92, 1 - e.t / 0.75); }
    else if (look === 'snapper') { if (st === 'rise') zone(c, e.x, e.y, e.r * 4, 1 - e.t / 0.6); }
    else if ((look === 'hog' || ty === 'briar') && st === 'windup') lane(c, e, ty === 'briar' ? 250 : 170, e.r * 1.5, 1 - e.t / 0.7);
    else if (look === 'wolf' && st === 'crouch') lane(c, e, 140, e.r * 1.5, 1 - e.t / 0.45);
    else if (ty === 'briar' && st === 'burstWind') zone(c, e.x, e.y - 6, 20 + clamp(1 - e.t / 0.85, 0, 1) * 50, 1 - e.t / 0.85, '176,118,255');
    if (look === 'owl' || ty === 'snowowl') if (st !== 'idle') { ell(c, e.x, e.y + 6, e.r * 1.5, e.r * 0.58, 'rgba(24,26,78,.16)'); ell(c, e.x, e.y + 6, e.r * 1.25, e.r * 0.46, 'rgba(24,26,78,.3)'); }
  };

  // ---------- Hook-up ----------
  // The chain, from the outside in: style_dun.js (hides what is in unseen rooms), levels.js (the lit() buffer), play_attacks.js
  // (fading), then this. The creatures here carry their own light, so lit() is asked to stand aside while one of them is drawn;
  // every other wrapper still has its say, and each creature is drawn once.
  let realQ = null;
  const dcOld = drawCreature; drawCreature = function (c, e) { const f = ART_FOES[e.type]; if (!f) return dcOld(c, e); if (realQ !== null) Perf.quality = realQ; f(c, e); };
  const bs = buildSprites; let done = false; buildSprites = function () { bs(); if (done) return; done = true;
    const chain = drawCreature; drawCreature = function (c, e) {
      if (!ART_FOES[e.type]) return chain(c, e);
      realQ = Perf.quality; Perf.quality = 0.5; try { chain(c, e); } finally { Perf.quality = realQ; realQ = null; }
    };
    if (typeof DF !== 'undefined') dungeonActing();
  };
  /** The dungeon creatures: same bodies as in style_dun.js, posed for their attacks. The shadow is laid down before this, so it stays put. */
  const dungeonActing = () => {
    if (typeof ATK !== 'undefined' && ATK.ray) { const u = ATK.ray.under; ATK.ray.under = (g, e) => u(g, e.atk === 'windup' || e.atk === 'strike' ? Object.assign({}, e, { x: -1e5 }) : e); } // its flat, unchanging shadow gives way to the one drawn with the body
    DF.barkback = barkback;
    for (const k in ACT_DUN) { const f = DF[k]; if (!f) continue; DF[k] = (c, e, t, a, b, hi, up, mv) => { c.save(); actPose(c, e, ACT_DUN[k], true); f(c, e, t, a, b, hi, up, mv); c.restore(); }; }
    const db = SAGA_DRAW.d_blob; SAGA_DRAW.d_blob = (c, e, x, y, t, sc, face, W1) => { // the leech in the air: out of its pool, mouth first, its shadow shrinking below it
      if (e.type !== 'leech' || !(e.air > 0.5)) return db(c, e, x, y, t, sc, face, W1);
      const g = 1 - e.air / 70, K = e.flash > 0 ? ['#ffffff', '#ffffff'] : ['#4a8f8a', '#2f6a66'], u = clamp(e.atkT, 0, 1); ell(c, x + 4, y + 2, 14 * sc * g, 5 * sc * g, 'rgba(20,14,48,' + 0.34 * g + ')');
      c.translate(x, y - 8 - e.air); c.scale(sc * face, sc); c.rotate(lerp(-0.75, 0.85, u));
      for (let k = 6; k >= 0; k--) dBall(c, 7 - k * 4.6, sin(t * 16 - k * 0.8) * 1.8, 8.6 - k * 0.95, 6.8 - k * 0.7, k % 2 ? K[0] : K[1]);
      dBall(c, 9, 0, 8, 9, K[1]); ell(c, 12, 0, 5, 7.4, '#3c0a1c'); ell(c, 12.4, 0, 3, 4.6, '#ff8a96'); for (let k = 0; k < 9; k++) { const q = k * TAU / 9; poly(c, [12.4 + cos(q - 0.2) * 5, sin(q - 0.2) * 7.2, 12.4 + cos(q) * 2.4, sin(q) * 3.6, 12.4 + cos(q + 0.2) * 5, sin(q + 0.2) * 7.2], '#ffffff'); }
      for (let i = 0; i < 4; i++) { const v = (t * 2.4 + i / 4) % 1; circ(c, -20 - v * 9, (i - 1.5) * 3, 1.8 * (1 - v), '#bfe9ee'); }
    };
  };
  /** Barkback, with one weapon: the log. It is heaved overhead here; while it comes down and lies there, play_attacks.js draws it. */
  const barkback = (c, e, t, a, b, hi, up, mv) => {
    const q = mv ? sin(t * 9) * 2.4 : 0, act = !!e.atk && e.atk !== 'idle', w = e.atk === 'windup' ? soft(Math.min(1, e.atkT * 1.4)) : 0, down = act && !w && e.atk !== 'windup';
    dBall(c, -6, -1 - Math.max(0, q), 6, 4.4, b); dBall(c, 6, -1 + Math.min(0, q), 6, 4.4, b);
    dLimb(c, -9, -20, w ? -14 : -17, lerp(-15, -30, w), lerp(-15, -3, w) + (down ? 18 : 0), lerp(-5, -40, w) - q - (down ? 5 : 0), a, 6.4);
    dTube(c, -11.5, -30, 23, 28, 7, a); for (const x of [-7, -2, 4, 8]) line(c, x, -26, x + sin(x) * 2, -5, 'rgba(34,16,8,.5)', 1.3); ell(c, 0, -30, 11, 4.4, dLt(a, 0.5)); for (const r of [7.4, 4.4, 1.8]) { c.strokeStyle = 'rgba(100,60,30,.6)'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, -30, r, r * 0.4, 0, 0, TAU); c.stroke(); }
    const tired = e.atk === 'recover', ey = tired ? -20 : -20.8; rrect(c, -7, -24, 15, 6.4, 3, '#1c0e08'); for (const x of [-2.4, 4.4]) ell(c, x, ey, 2, tired ? 1 : 2, up || down ? (tired ? '#ffb04a' : '#ff6a3e') : '#ffd65a');
    const mo = act && !tired ? 3 : 0; poly(c, [-4, -12, 6, -12, 4, -9.4 + mo, -2, -9.4 + mo], '#1c0e08'); for (const [x, y, r] of [[-9, -28, 6], [9, -27.6, 5], [-3, -32, 4]]) dBall(c, x, y, r, r * 0.6, hi);
    const log = (len) => { for (const [ww, col, o] of [[12, '#3a2618', 1.4], [9.4, '#7a5a3a', 0], [3.6, '#b08a5c', -2.4]]) line(c, -len * 0.4, o, len * 0.6, o, col, ww); circ(c, len * 0.62, 0, 6.2, '#3a2618'); circ(c, len * 0.62, 0, 4.9, '#d9b98a'); c.strokeStyle = '#8f6a44'; c.lineWidth = 1; for (const r of [1.8, 3.4]) { c.beginPath(); c.arc(len * 0.62, 0, r, 0, TAU); c.stroke(); } ell(c, -len * 0.1, -3.6, 5, 1.8, '#8fc46a'); };
    if (w) { c.save(); c.translate(lerp(14, -1, w), lerp(-12, -46, w)); c.rotate(lerp(-1.2, -0.22, w) + sin(t * 40) * 0.03 * w); log(34); c.restore(); dLimb(c, 10, -20, 16, lerp(-16, -32, w), lerp(14, 6, w), lerp(-8, -41, w), a, 6.4); }
    else if (down) dLimb(c, 10, -20, 15, -17, 17, -11, a, 6.4);
    else { c.save(); c.translate(16, -13 - q * 0.4); c.rotate(-1.25); log(30); c.restore(); dLimb(c, 10, -20, 15, -15, 15, -9 - q * 0.4, a, 6.4); }
  };
}
