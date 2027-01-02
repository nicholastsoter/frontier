'use strict';
/* render.js: camera, cached ground chunks, depth-sorted drawing, lighting and the journal map. */

const view = $('view'), ctx = view.getContext('2d', { alpha: false });
let DPR = 1;
const Perf = { quality: 1, acc: 0, n: 0 }; // quality drops by itself on slow devices
const CH = 8, CH_RES = 2, chunks = new Map();
const lightCv = document.createElement('canvas'), lctx = lightCv.getContext('2d');
let amb = [];

function resize() {
  const box = $('game').getBoundingClientRect(), w = Math.max(200, box.width), h = Math.max(200, box.height);
  DPR = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (w * h))) * Perf.quality); // a phone is drawn at full sharpness; a big laptop window is capped at about 3.4 million pixels
  view.width = Math.round(w * DPR); view.height = Math.round(h * DPR);
  Game.vw = w; Game.vh = h;
  Game.cam.scale = clamp(Math.max(Math.min(w, h) / (TILE * 12.5), Math.max(w, h) / (TILE * 26)), 1, 3.4);
  lightCv.width = Math.ceil(w / 3); lightCv.height = Math.ceil(h / 3);
}

// ---------- Ground chunks ----------
const fam = (g) => (g === G.DEEP || g === G.SHALLOW ? 1 : g === G.PATH || g === G.CAMP || g === G.STONE || g === G.PLANK ? 2 : g === G.CLIFF ? 3 : g === G.CHASM ? 4 : 0);
const gAt = (x, y) => (inMap(x, y) ? W.ground[ti(x, y)] : G.CLIFF);
function landColor(x, y) { const pal = PAL.land[W.biome[ti(x, y)]], n = vnoise(x * 0.31, y * 0.31, 3) + (hash2(x, y, 3) - 0.5) * 0.12; return pal[n < 0.4 ? 0 : n < 0.62 ? 1 : 2]; }

function drawGroundTile(c, x, y) {
  const px = x * TILE, py = y * TILE, i = ti(x, y), g = W.ground[i], b = W.biome[i], h = hash2(x, y, 31), h2 = hash2(x, y, 32);
  if (g >= 16) return sagaGround(c, x, y, g, b, px, py, h, h2);
  if (g === G.CAVE) {
    c.fillStyle = landColor(x, y); c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
    if (h < 0.3) circ(c, px + 6 + h2 * 20, py + 6 + h * 60, 1.8, 'rgba(15,20,32,.3)'); if (h > 0.8) ell(c, px + 16, py + 18, 6, 2.5, 'rgba(255,255,255,.05)');
    return;
  }
  if (g === G.ROCK) {
    c.fillStyle = '#1b1e27'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
    if (gAt(x, y + 1) === G.CAVE) { c.fillStyle = '#3a3f4c'; c.fillRect(px, py + 10, TILE + 0.5, 22.5); c.fillStyle = '#4a5060'; c.fillRect(px, py + 8, TILE + 0.5, 5); if (h < 0.5) line(c, px + 6 + h2 * 18, py + 16, px + 8 + h2 * 18, py + 27, 'rgba(15,20,32,.4)', 1.5); }
    return;
  }
  if (g === G.ICE) {
    c.fillStyle = (x + y) % 2 ? '#bfe3f2' : '#c9e9f6'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
    line(c, px + 6 + h * 8, py + 8 + h2 * 10, px + 18 + h * 8, py + 4 + h2 * 10, 'rgba(255,255,255,.7)', 1.5); if (h < 0.4) line(c, px + 12, py + 22, px + 24, py + 18, 'rgba(255,255,255,.5)', 1.2);
    return;
  }
  const red = b === B.SAND && y > 72; // desert rock is red instead of grey
  const land = g === G.CLIFF ? (red ? '#b5714a' : PAL.cliff) : g === G.CHASM ? PAL.chasm : landColor(x, y);
  c.fillStyle = land; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
  if (fam(g) === 0) {
    // soften biome borders: the darker biome rounds its outer corners over the lighter one
    const pr = (gg) => (gg === G.FOREST ? 3 : gg === G.MARSH ? 2 : gg === G.GRASS ? 1 : 0);
    const low = (dx, dy) => { const n = gAt(x + dx, y + dy); return fam(n) === 0 && pr(n) < pr(g) ? 1 : 0; };
    const L = low(-1, 0), Rt = low(1, 0), U = low(0, -1), D = low(0, 1);
    if ((L || Rt) && (U || D)) {
      const nx = L ? x - 1 : x + 1;
      c.fillStyle = landColor(nx, y); c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
      c.fillStyle = land; c.beginPath(); c.roundRect(px, py, TILE + 0.5, TILE + 0.5, [L && U ? 13 : 0, Rt && U ? 13 : 0, Rt && D ? 13 : 0, L && D ? 13 : 0]); c.fill();
    }
    if (g === G.GRASS) {
      c.strokeStyle = '#7fb24a'; c.lineWidth = 1.4; c.lineCap = 'round';
      for (let k = 0; k < 2; k++) { const tx = px + 4 + hash2(x, y, 40 + k) * 24, ty = py + 6 + hash2(x, y, 50 + k) * 22; c.beginPath(); c.moveTo(tx - 2.5, ty); c.lineTo(tx - 1, ty - 4); c.moveTo(tx + 1, ty); c.lineTo(tx + 2.5, ty - 4.5); c.stroke(); }
      if (h < 0.09) { const fx = px + 6 + h2 * 20, fy = py + 6 + hash2(x, y, 33) * 20, col = ['#ffffff', '#ffd23e', '#ff9ec4'][Math.floor(h * 33) % 3]; for (let k = 0; k < 4; k++) circ(c, fx + Math.cos(k * 1.57) * 2, fy + Math.sin(k * 1.57) * 2, 1.5, col); circ(c, fx, fy, 1.2, '#f08a2c'); }
    } else if (g === G.FOREST) {
      if (h < 0.3) ell(c, px + 6 + h2 * 20, py + 8 + h * 50, 7, 3.5, '#356b56');
      if (h > 0.93) { const mx = px + 8 + h2 * 16, my = py + 14 + h2 * 10; rrect(c, mx - 1, my, 2, 4, 1, '#f1e6d0'); c.fillStyle = '#e8503a'; c.beginPath(); c.ellipse(mx, my, 4, 3, 0, Math.PI, 0); c.fill(); }
      else if (h > 0.8) circ(c, px + 5 + h2 * 22, py + 5 + h * 20, 1.6, '#c56a35');
    } else if (g === G.MARSH) {
      if (h < 0.14) ell(c, px + 8 + h2 * 16, py + 10 + h * 80, 7, 3, '#7fbcc0');
      else if (h > 0.85) circ(c, px + 6 + h2 * 20, py + 6 + h2 * 18, 1.8, '#6f8a66');
    } else if (g === G.SNOW) { if (h < 0.3) ell(c, px + 6 + h2 * 20, py + 10 + h * 40, 6, 2.5, '#d5e3f3'); }
    else if (g === G.SAND) { c.strokeStyle = '#d6b25f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px + 4, py + 10 + h * 12); c.quadraticCurveTo(px + 16, py + 4 + h * 12, px + 28, py + 10 + h * 12); c.stroke(); }
    return;
  }
  const f = fam(g), same = (dx, dy) => { const n = gAt(x + dx, y + dy); return g === G.DEEP ? n === G.DEEP : fam(n) === f; };
  const R = f === 3 ? 6 : 11;
  const rad = [!same(-1, 0) && !same(0, -1) ? R : 0, !same(1, 0) && !same(0, -1) ? R : 0, !same(1, 0) && !same(0, 1) ? R : 0, !same(-1, 0) && !same(0, 1) ? R : 0];
  if (g === G.DEEP || g === G.SHALLOW || g === G.PLANK) {
    const wet = b === B.WET || b === B.DEEP, sh = wet ? PAL.shallowWet : PAL.shallow;
    if (g === G.DEEP || g === G.PLANK) { c.fillStyle = sh; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); }
    if (g === G.PLANK && (y === 70 || y === 72)) { c.fillStyle = PAL.chasm; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); }
    if (g !== G.PLANK) { c.fillStyle = g === G.DEEP ? (wet ? PAL.deepWet : PAL.deep) : sh; c.beginPath(); c.roundRect(px, py, TILE + 0.5, TILE + 0.5, rad); c.fill(); }
    if (g === G.SHALLOW && h < 0.25) ell(c, px + 8 + h2 * 16, py + 8 + h2 * 14, 5, 2, 'rgba(255,255,255,.18)');
    if (g === G.DEEP && h < 0.07 && b === B.WET) { circ(c, px + 16, py + 16, 6, '#5d9a6a'); poly(c, [px + 16, py + 16, px + 22, py + 13, px + 22, py + 19], PAL.deepWet); if (h < 0.03) circ(c, px + 15, py + 15, 2, '#ff9ec4'); }
    if (g === G.PLANK) {
      rrect(c, px + 1, py + 2, 30, 28, 2, PAL.plank);
      c.fillStyle = PAL.plankDark; for (let k = 0; k < 3; k++) c.fillRect(px + 1, py + 9 + k * 8, 30, 1.5);
      circ(c, px + 4, py + 5, 1.2, PAL.plankDark); circ(c, px + 28, py + 27, 1.2, PAL.plankDark);
    }
    return;
  }
  if (f === 2) {
    c.fillStyle = g === G.CAMP ? PAL.camp : g === G.STONE ? PAL.stone : PAL.path[b];
    c.beginPath(); c.roundRect(px, py, TILE + 0.5, TILE + 0.5, rad); c.fill();
    if (g === G.STONE) { c.strokeStyle = 'rgba(15,31,41,.12)'; c.lineWidth = 1; c.strokeRect(px + 2.5, py + 2.5, 27, 27); if (h < 0.2) ell(c, px + 10 + h2 * 12, py + 12, 5, 2.5, '#8fa58c'); }
    else if (h < 0.35) circ(c, px + 6 + h2 * 20, py + 6 + h * 50, 1.6, 'rgba(15,31,41,.14)');
    return;
  }
  if (g === G.CLIFF && b === B.PASS) { // canyon rock: warm layered stone with ledges and cracks, not the blue mountain cliff
    c.fillStyle = (x + y) % 2 ? '#84776a' : '#7d7064'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
    c.fillStyle = 'rgba(52,42,34,.28)'; c.fillRect(px, py + 9 + Math.floor(h * 4), TILE + 0.5, 2.5); c.fillRect(px, py + 23 + Math.floor(h2 * 4), TILE + 0.5, 2);
    c.fillStyle = 'rgba(255,240,215,.13)'; c.fillRect(px, py + 5 + Math.floor(h * 4), TILE + 0.5, 3);
    if (h < 0.35) line(c, px + 6 + h2 * 16, py + 3, px + 10 + h2 * 14, py + 29, 'rgba(40,32,26,.45)', 1.6);
    if (h2 > 0.7) { ell(c, px + 16, py + 17, 8, 4, '#93867a'); ell(c, px + 16, py + 19, 8, 2.5, 'rgba(40,32,26,.3)'); }
    if (gAt(x, y + 1) !== G.CLIFF && gAt(x, y + 1) !== G.ROCK) { c.fillStyle = '#4e443a'; c.fillRect(px, py + 16, TILE + 0.5, 16.5); c.fillStyle = '#6a5e52'; c.fillRect(px, py + 12, TILE + 0.5, 5); }
    if (gAt(x - 1, y) !== G.CLIFF && gAt(x - 1, y) !== G.ROCK) { c.fillStyle = 'rgba(30,24,20,.4)'; c.fillRect(px, py, 5, TILE + 0.5); }
    if (gAt(x + 1, y) !== G.CLIFF && gAt(x + 1, y) !== G.ROCK) { c.fillStyle = 'rgba(30,24,20,.4)'; c.fillRect(px + TILE - 5, py, 5.5, TILE + 0.5); }
    return;
  }
  if (g === G.CLIFF) {
    if (red) { c.fillStyle = landColor(x, y); c.fillRect(px, py, TILE + 0.5, TILE + 0.5); }
    c.fillStyle = red ? '#cf8a5c' : PAL.cliffTop; c.beginPath(); c.roundRect(px, py, TILE + 0.5, TILE + 0.5, red ? rad.map((r) => r * 2) : rad); c.fill();
    if (gAt(x, y + 1) !== G.CLIFF) { c.fillStyle = red ? '#8f5236' : PAL.cliffFace; c.fillRect(px, py + 18, TILE + 0.5, 14.5); c.fillStyle = red ? '#b5714a' : PAL.cliff; c.fillRect(px, py + 14, TILE + 0.5, 5); }
    if (h < 0.4) poly(c, [px + 6 + h2 * 14, py + 14, px + 12 + h2 * 14, py + 4 + h * 10, px + 19 + h2 * 14, py + 14], red ? '#b5714a' : PAL.cliff);
    if (y < 9 && h2 < 0.6) poly(c, [px + 4 + h * 10, py + 12, px + 12 + h * 10, py + 2, px + 20 + h * 10, py + 12], '#eef4fb');
    return;
  }
  // chasm
  if (gAt(x, y - 1) !== G.CHASM && gAt(x, y - 1) !== G.PLANK) { c.fillStyle = PAL.chasmRim; c.fillRect(px, py, TILE + 0.5, 12); c.fillStyle = '#7a5f62'; c.fillRect(px, py, TILE + 0.5, 4); }
  if (h < 0.3) line(c, px + 6 + h2 * 18, py + 12, px + 6 + h2 * 18, py + 28, 'rgba(255,255,255,.05)', 2);
}
function getChunk(cx, cy) {
  const key = cx + ',' + cy;
  let cv = chunks.get(key);
  if (cv) return cv;
  cv = document.createElement('canvas');
  cv.width = cv.height = CH * TILE * CH_RES;
  const c = cv.getContext('2d');
  c.scale(CH_RES, CH_RES); c.translate(-cx * CH * TILE, -cy * CH * TILE);
  for (let y = cy * CH; y < (cy + 1) * CH; y++) for (let x = cx * CH; x < (cx + 1) * CH; x++) {
    if (inMap(x, y)) drawGroundTile(c, x, y);
    else { c.fillStyle = y < 0 ? PAL.cliffTop : PAL.land[B.SAND][0]; c.fillRect(x * TILE, y * TILE, TILE + 0.5, TILE + 0.5); }
  }
  chunks.set(key, cv);
  if (chunks.size > 60) chunks.delete(chunks.keys().next().value);
  return cv;
}
function flushDirty() {
  if (!W.dirty.length) return;
  for (let i = 0; i < W.dirty.length; i += 2) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
    chunks.delete(Math.floor((W.dirty[i] + dx) / CH) + ',' + Math.floor((W.dirty[i + 1] + dy) / CH));
  W.dirty.length = 0; mapBase = null;
}

function drawNode(c, type, x, y, t) {
  shadow(c, x, y + 1, 8, 3, 0.2);
  if (type === 'sunpetal') { line(c, x, y, x, y - 12, '#5f9a3e', 2); ell(c, x - 4, y - 4, 4, 2, '#7fb24a', -0.5); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; circ(c, x + Math.cos(a) * 4.5, y - 14 + Math.sin(a) * 4.5, 3, '#ffd23e'); } circ(c, x, y - 14, 2.8, '#f08a2c'); }
  else if (type === 'resin') { rrect(c, x - 7, y - 9, 14, 10, 3, '#7a5236'); ell(c, x, y - 9, 7, 3, '#a97c50'); ell(c, x + 1, y - 7, 4, 5.5, '#f08a2c'); circ(c, x, y - 9, 1.5, '#ffd9a0'); }
  else { for (let i = -1; i <= 1; i++) { line(c, x + i * 4, y, x + i * 6, y - 18, '#c9a96a', 2.5); rrect(c, x + i * 6 - 2, y - 24, 4, 8, 2, '#7a5236'); } line(c, x - 6, y - 6, x + 6, y - 6, '#e8503a', 2); }
  if (Math.sin(t * 3 + x * 0.1) > 0.9) circ(c, x + 6, y - 18, 1.8, '#fff');
}

// ---------- Frame ----------
const sortBuf = [];
function render(dt) {
  flushDirty(); updateVeil(dt);
  const cam = Game.cam, s = cam.scale * DPR, vw = Game.vw / cam.scale, vh = Game.vh / cam.scale, t = Game.time;
  const mw = MAP_W * TILE, mh = (Game.mode !== 'play' || P.y < OVER_H * TILE ? OVER_H : MAP_H) * TILE; // on the surface the camera never dips into the rock where the caves are
  let cx = clamp(cam.x, vw / 2, Math.max(vw / 2, mw - vw / 2)), cy = clamp(cam.y, vh / 2, Math.max(vh / 2, mh - vh / 2));
  if (Game.shake > 0.1) { cx += rand(-1, 1) * Game.shake; cy += rand(-1, 1) * Game.shake; }
  const x0 = cx - vw / 2, y0 = cy - vh / 2, x1 = x0 + vw, y1 = y0 + vh;
  const view_ = { x0, y0, x1, y1 };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, view.width, view.height);
  ctx.setTransform(s, 0, 0, s, Math.round(-x0 * s), Math.round(-y0 * s));
  ctx.imageSmoothingEnabled = true;

  const cs = CH * TILE;
  for (let gy = Math.floor(y0 / cs); gy <= Math.floor(y1 / cs); gy++) for (let gx = Math.floor(x0 / cs); gx <= Math.floor(x1 / cs); gx++)
    ctx.drawImage(getChunk(gx, gy), gx * cs, gy * cs, cs + 0.3, cs + 0.3);

  // water glints
  const tx0 = Math.max(0, Math.floor(x0 / TILE) - 1), tx1 = Math.min(MAP_W - 1, Math.floor(x1 / TILE) + 1), ty0 = Math.max(0, Math.floor(y0 / TILE) - 1), ty1 = Math.min(MAP_H - 1, Math.floor(y1 / TILE) + 2);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.beginPath();
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const g = W.ground[ti(x, y)];
    if ((g !== G.DEEP && g !== G.SHALLOW) || hash2(x, y, 60) > 0.3) continue;
    const ph = t * 1.2 + hash2(x, y, 61) * 6, wx = x * TILE + 8 + Math.sin(ph) * 5, wy = y * TILE + 10 + hash2(x, y, 62) * 14;
    ctx.moveTo(wx, wy); ctx.lineTo(wx + 9, wy);
  }
  ctx.stroke();

  sagaGroundFx(ctx, tx0, ty0, tx1, ty1, t);
  drawGroundProps(ctx, view_);
  drawVeil(ctx, x0, y0, x1, y1);
  for (const e of creatures) if (!veiled(e.x, e.y) && e.x > x0 - 300 && e.x < x1 + 300 && e.y > y0 - 300 && e.y < y1 + 300) drawTelegraph(ctx, e);
  for (const r of rings) { const p = r.t / r.life; ctx.strokeStyle = r.color; ctx.globalAlpha = 1 - p; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.15 + p * 0.85), 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = 1;

  // depth-sorted things: moving things are sorted, then merged row by row with the static tile objects
  sortBuf.length = 0;
  for (const p of W.props) if (p.kind !== 'glyph' && !veiled(p.x, p.y) && p.x > x0 - (p.cull || 60) && p.x < x1 + (p.cull || 60) && p.y > y0 - 30 && p.y < y1 + (p.cull || 100)) sortBuf.push([p.y, 1, p]);
  for (const e of creatures) if (!veiled(e.x, e.y) && e.x > x0 - 60 && e.x < x1 + 60 && e.y > y0 - 60 && e.y < y1 + 80) sortBuf.push([e.y, 2, e]);
  for (const b of W.blocks) if (!veiled(b.tx * TILE, b.ty * TILE)) sortBuf.push([b.ty * TILE + 30 + b.oy, 4, b]);
  for (const d of drops) if (!veiled(d.x, d.y)) sortBuf.push([d.y, 5, d]);
  for (const n of W.pickups) if (!(S && S.taken[n.id]) && !veiled(n.x, n.y) && n.x > x0 - 30 && n.x < x1 + 30 && n.y > y0 - 30 && n.y < y1 + 40) sortBuf.push([n.y, 6, n]);
  if (Game.mode === 'play') sortBuf.push([P.y, 3, null]);
  sortBuf.sort((a, b) => a[0] - b[0]);
  const drawDyn = (it) => {
    switch (it[1]) {
      case 1: drawProp(ctx, it[2]); break;
      case 2: drawCreature(ctx, it[2]); break;
      case 3: drawPlayer(ctx); break;
      case 4: drawBlock(ctx, it[2]); break;
      case 5: drawDrop(ctx, it[2].type, it[2].x, it[2].y, it[2].t + t); break;
      case 6: drawNode(ctx, it[2].type, it[2].x, it[2].y, t); break;
    }
  };
  let si = 0;
  const playing = Game.mode === 'play';
  for (let y = ty0; y <= ty1; y++) {
    const by = y * TILE + 28;
    while (si < sortBuf.length && sortBuf[si][0] < by) drawDyn(sortBuf[si++]);
    for (let x = tx0; x <= tx1; x++) {
      const o = W.obj[ti(x, y)];
      if (!o) continue;
      const va = veilTile(x, y); // objects in a neighbouring world stay hidden behind its mountains
      if (va <= 0) continue;
      ctx.globalAlpha = va;
      const bt = Spr.bio && Spr.bio[W.biome[ti(x, y)]], arr = (bt && bt[o]) || Spr.obj[o], sp = arr[Math.floor(hash2(x, y, 70) * arr.length)], bx = x * TILE + 16;
      if (TREE_O(o)) {
        const hide = playing && Math.abs(P.x - bx) < 20 && P.y < by - 4 && P.y > by - 58;
        if (hide) ctx.globalAlpha = 0.4 * va;
        ctx.drawImage(sp.cv, bx - sp.ax, by - sp.ay, sp.w, sp.h);
      } else if (CUT_O(o)) {
        const pd = Math.abs(P.x - bx) + Math.abs(P.y - by + 4);
        if (pd < 22) { ctx.save(); ctx.translate(bx, by); ctx.rotate((P.x < bx ? 1 : -1) * 0.3 * (1 - pd / 22)); ctx.drawImage(sp.cv, -sp.ax, -sp.ay, sp.w, sp.h); ctx.restore(); }
        else ctx.drawImage(sp.cv, bx - sp.ax + Math.sin(t * 1.8 + hash2(x, y, 71) * 6) * 1.2, by - sp.ay, sp.w, sp.h);
      } else ctx.drawImage(sp.cv, bx - sp.ax, by - sp.ay, sp.w, sp.h);
      ctx.globalAlpha = 1;
    }
  }
  while (si < sortBuf.length) drawDyn(sortBuf[si++]);

  // projectiles and particles
  for (const sh of shots) {
    if (sh.kind === 'arrow') { const a = Math.atan2(sh.vy, sh.vx); ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(a); line(ctx, -12, 0, 6, 0, '#c9a96a', 2); poly(ctx, [6, -3, 12, 0, 6, 3], '#dfe7ee'); poly(ctx, [-12, 0, -16, -3, -13, 0, -16, 3], '#e8503a'); ctx.restore(); }
    else if (sh.kind === 'water') { circ(ctx, sh.x, sh.y, 7, '#74c7cc'); circ(ctx, sh.x - 2, sh.y - 2, 2.5, '#eafafc'); }
    else if (sh.kind === 'spark') { circ(ctx, sh.x, sh.y, 11, 'rgba(255,226,122,.3)'); circ(ctx, sh.x, sh.y, 6, '#ffe27a'); circ(ctx, sh.x, sh.y, 3, '#fff'); }
    else { const a = Math.atan2(sh.vy, sh.vx); ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(a); poly(ctx, [-8, -3.5, 9, 0, -8, 3.5], '#4d3a55'); poly(ctx, [-2, -2, 9, 0, -2, 2], '#e86a9a'); ctx.restore(); }
  }
  for (const p of parts) { ctx.globalAlpha = clamp(p.life / p.max, 0, 1); circ(ctx, p.x, p.y, p.size, p.color); }
  ctx.globalAlpha = 1;

  labMask(ctx, x0, y0, vw, vh);
  drawAmbient(dt, x0, y0, vw, vh);
  drawLight(x0, y0, s);

  ctx.setTransform(s, 0, 0, s, Math.round(-x0 * s), Math.round(-y0 * s));
  ctx.font = '600 11px Fredoka,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const f of texts) {
    ctx.globalAlpha = clamp(1.6 - f.t * 2, 0, 1); const fy = f.y - f.t * 26;
    ctx.strokeStyle = 'rgba(15,31,41,.85)'; ctx.lineWidth = 3; ctx.strokeText(f.str, f.x, fy); ctx.fillStyle = f.color; ctx.fillText(f.str, f.x, fy);
  }
  ctx.globalAlpha = 1;
  const tg = Game.target;
  if (tg && Game.mode === 'play' && !uiBusy()) {
    const label = tg.act, ty = tg.y - (tg.kind === 'tower' ? 96 : tg.kind === 'stone' ? 82 : tg.kind === 'glyph' ? 26 : 52) + Math.sin(t * 4) * 1.5;
    const w = ctx.measureText(label).width + (Game.touch ? 14 : 30);
    rrect(ctx, tg.x - w / 2, ty - 11, w, 17, 8, 'rgba(15,31,41,.88)');
    if (!Game.touch) { rrect(ctx, tg.x - w / 2 + 3, ty - 8.5, 13, 12, 4, PAL.gold); ctx.fillStyle = PAL.ink; ctx.fillText('E', tg.x - w / 2 + 9.5, ty + 1.5); }
    ctx.fillStyle = '#fff'; ctx.fillText(label, tg.x + (Game.touch ? 0 : 8), ty + 1.5);
    poly(ctx, [tg.x - 4, ty + 6, tg.x + 4, ty + 6, tg.x, ty + 11], 'rgba(15,31,41,.88)');
  }
  ctx.textAlign = 'left';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (Game.redFlash > 0) {
    const g = ctx.createRadialGradient(view.width / 2, view.height / 2, Math.min(view.width, view.height) * 0.3, view.width / 2, view.height / 2, Math.max(view.width, view.height) * 0.7);
    g.addColorStop(0, 'rgba(255,60,80,0)'); g.addColorStop(1, 'rgba(255,60,80,' + Game.redFlash * 1.4 + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, view.width, view.height);
  }
}

// ---------- Ambient life: butterflies, fireflies, marsh motes ----------
function drawAmbient(dt, x0, y0, vw, vh) {
  if (amb.length < 26 && Math.random() < dt * 6) {
    const x = x0 + rand(vw), y = y0 + rand(vh), b = biomeAtPx(x, y);
    if (!veiled(x, y)) amb.push({ x, y, b, life: rand(4, 8), ph: rand(TAU), max: 0 });
  }
  const t = Game.time;
  for (const a of amb) {
    a.life -= dt; a.max += dt; if (veiled(a.x, a.y)) a.life = 0;
    const al = clamp(Math.min(a.max, a.life), 0, 1);
    if (a.b === B.GRASS) { a.x += Math.cos(t * 0.7 + a.ph) * 18 * dt; a.y += Math.sin(t * 1.1 + a.ph) * 14 * dt - 3 * dt; const fl = Math.abs(Math.sin(t * 14 + a.ph)) * 3; ctx.globalAlpha = al; ell(ctx, a.x - 2, a.y, 2.2, fl + 0.6, a.ph > 3 ? '#fff' : '#ffe27a'); ell(ctx, a.x + 2, a.y, 2.2, fl + 0.6, a.ph > 3 ? '#fff' : '#ffe27a'); }
    else if (a.b === B.FOREST) { a.x += Math.cos(t * 0.5 + a.ph) * 9 * dt; a.y += Math.sin(t * 0.8 + a.ph) * 9 * dt; a.glow = al * (0.5 + Math.sin(t * 3 + a.ph) * 0.5); }
    else if (a.b === B.DEEP) { a.x += 7 * dt; a.y += Math.sin(t * 0.7 + a.ph) * 3 * dt; ctx.globalAlpha = al * 0.28; ell(ctx, a.x, a.y, 44, 11, '#dfeee6'); }
    else if (a.b === B.WET) { a.x += 10 * dt; a.y += Math.sin(t + a.ph) * 4 * dt; ctx.globalAlpha = al * 0.16; ell(ctx, a.x, a.y, 26, 7, '#eafafc'); }
    else if (a.b === B.SKY || a.b === B.HOLLOW || a.b === B.VAULT) { a.y -= 9 * dt; a.x += Math.sin(t + a.ph) * 6 * dt; ctx.globalAlpha = al * 0.8; circ(ctx, a.x, a.y, 1.8, a.b === B.SKY ? '#fff6c9' : '#d59cff'); }
    else if (a.b === B.SNOW) { a.x += Math.sin(t + a.ph) * 10 * dt; a.y += 22 * dt; ctx.globalAlpha = al * 0.9; circ(ctx, a.x, a.y, 1.6, '#fff'); }
  }
  ctx.globalAlpha = 1;
  amb = amb.filter((a) => a.life > 0);
}

// ---------- Darkness and light ----------
function drawLight(x0, y0, s) {
  const b = Game.mode === 'play' ? biomeAtPx(P.x, P.y) : B.GRASS, night = nightAmount();
  const mz = Game.mode === 'play' && inMaze(); // inside the Hedge Maze you only see a few steps
  const want = mz ? 0.96 : Math.max(BIOMES[b].dark, night * 0.6);
  Game.dark = lerp(Game.dark, want, mz ? 0.09 : 0.04);
  const k = (Game.cam.scale) / 3, lw = lightCv.width, lh = lightCv.height;
  if (Game.dark > 0.015) {
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = 'rgba(8,18,40,' + Game.dark + ')'; lctx.fillRect(0, 0, lw, lh);
    lctx.globalCompositeOperation = 'destination-out';
    const hole = (wx, wy, r, a = 1) => {
      const x = (wx - x0) * k, y = (wy - y0) * k, rr = r * k;
      if (x < -rr || y < -rr || x > lw + rr || y > lh + rr) return;
      lctx.globalAlpha = a; lctx.drawImage(Spr.hole, x - rr, y - rr, rr * 2, rr * 2);
    };
    if (Game.mode === 'play') hole(P.x, P.y - 10, P.lantern ? lanternRadius() * 1.25 : mz ? 58 : 78, P.lantern ? 1 : mz ? 0.9 : 0.75);
    if (Game.cine && Game.cine.x) hole(Game.cine.x, Game.cine.y, 170, 0.95);
    for (const p of W.props) {
      if (p.y < OVER_H * TILE && veiled(p.x, p.y)) continue;
      if (p.kind === 'campfire') hole(p.x, p.y, 190 + Math.sin(Game.time * 9) * 6);
      else if (p.kind === 'stone') hole(p.x, p.y - 26, 110, 0.8);
      else if (p.kind === 'hut') hole(p.x + 16, p.y - 30, 70, 0.8);
      else if (p.kind === 'house') hole(p.x, p.y - 16, 80, 0.75);
      else if (p.kind === 'stall') hole(p.x, p.y - 20, 70, 0.7);
      else if (p.kind === 'pillar' && (p.lit || p.glow > 0)) hole(p.x, p.y - 34, 46, 0.8);
      else if (p.kind === 'glyph' && p.vis > 0.05) hole(p.x, p.y, 40, p.vis);
    }
    for (const e of creatures) if (e.type === 'bat' && e.state !== 'idle') hole(e.x, e.y - 16, 34, 0.7);
    for (const p of W.props) if (p.kind === 'exit') hole(p.x, p.y - 20, 70, 0.8);
    for (const e of creatures) if (veiled(e.x, e.y)) continue; else if (e.type === 'wisp') hole(e.x, e.y - 16, 54, 0.8); else if (e.rare) hole(e.x, e.y - 8, 60, 0.6);
    for (const sh of shots) hole(sh.x, sh.y, 30, 0.8);
    lctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lightCv, 0, 0, view.width, view.height);
  }
  ctx.setTransform(s, 0, 0, s, Math.round(-x0 * s), Math.round(-y0 * s));
  ctx.globalCompositeOperation = 'lighter';
  for (const a of amb) if (a.b === B.FOREST && a.glow > 0.02) { circ(ctx, a.x, a.y, 5, 'rgba(180,255,150,' + a.glow * 0.25 + ')'); circ(ctx, a.x, a.y, 1.6, 'rgba(220,255,180,' + a.glow + ')'); }
  // eyes in the dark: a moving Lurker can be seen before it reaches the light
  for (const e of creatures) if (e.type === 'lurker' && !e.still && Game.dark > 0.4) { const k2 = e.r / 11; circ(ctx, e.x - 4 * k2, e.y - 14 * k2, 3, 'rgba(255,77,106,.9)'); circ(ctx, e.x + 4 * k2, e.y - 14 * k2, 3, 'rgba(255,77,106,.9)'); }
  if (P.lantern && Game.mode === 'play' && Game.dark > 0.05) {
    const r = lanternRadius(), g = ctx.createRadialGradient(P.x, P.y - 10, 4, P.x, P.y - 10, r);
    g.addColorStop(0, 'rgba(255,190,90,' + 0.22 * Math.min(1, Game.dark * 3) + ')'); g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y - 10, r, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

// ---------- Journal map ----------
let mapBase = null;
const MAP_PX = 5;
function buildMapBase() {
  mapBase = document.createElement('canvas');
  mapBase.width = MAP_W * MAP_PX; mapBase.height = OVER_H * MAP_PX;
  const c = mapBase.getContext('2d');
  for (let y = 0; y < OVER_H; y++) for (let x = 0; x < MAP_W; x++) {
    const i = ti(x, y), g = W.ground[i], o = W.obj[i], b = W.biome[i];
    let col = g === G.SEA ? '#1f6f93' : g === G.TIDE ? '#cfe0c4' : g === G.GLASS ? '#bfe9e4' : g === G.MOON ? '#8a7aa8' : g === G.DEEP ? PAL.deep : g === G.SHALLOW ? PAL.shallow : g === G.CLIFF ? (y < 9 ? '#dfe8f2' : PAL.cliff) : g === G.CHASM ? PAL.chasm : fam(g) === 2 ? '#f0dfae' : PAL.land[b][0];
    if (g === G.CLIFF && b === B.SAND && y > 72) col = '#b5714a';
    if (TREE_O(o)) col = b === B.FOREST ? '#1f5f52' : b === B.WET || b === B.DEEP ? '#4c7c6c' : b === B.SAND ? '#5f9a52' : '#3f9150';
    else if (o === O.HEDGE) col = '#17463c';
    else if (g === G.ICE) col = '#bfe3f2';
    else if (o === O.WALL || o === O.ROCK) col = '#77828f';
    else if (o === O.BRAMBLE || o === O.GATE) col = '#b98cff';
    c.fillStyle = col; c.fillRect(x * MAP_PX, y * MAP_PX, MAP_PX, MAP_PX);
  }
}
function drawMap(cv) {
  if (labMap(cv)) return;
  buildMapBase();
  cv.width = mapBase.width; cv.height = mapBase.height;
  const c = cv.getContext('2d'), k = MAP_PX / TILE;
  c.drawImage(mapBase, 0, 0);
  // fog of war
  const cell = EXP_CELL * MAP_PX;
  for (let y = 0; y < OVER_H / EXP_CELL; y++) for (let x = 0; x < EXP_W; x++) {
    if (explored[y * EXP_W + x]) continue;
    c.fillStyle = (x + y) % 2 ? '#132833' : '#152c38'; c.fillRect(x * cell, y * cell, cell, cell);
  }
  c.font = '600 11px Fredoka,system-ui,sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round';
  const label = (txt, x, y, col) => { c.strokeStyle = 'rgba(15,31,41,.9)'; c.lineWidth = 3; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y); };
  LANDMARKS.forEach((l) => {
    const x = l.x * MAP_PX, y = l.y * MAP_PX;
    if (S.found[l.id]) { circ(c, x, y, 5, PAL.ink); circ(c, x, y, 3.5, l.id === 'camp' ? '#ff7a2e' : '#fff'); label(l.name, clamp(x, 50, cv.width - 50), y - 8, '#fff'); }
    else if (S.tools.compass) { circ(c, x, y, 6, 'rgba(15,31,41,.85)'); label('?', x, y + 4, PAL.gold); }
  });
  const d = S.daily && S.daily.b[2];
  if (d && d.c < 1 && S.flags.sawBoard) { const sp = RARE_SPOTS[d.t][d.spot]; circ(c, sp[0] * MAP_PX, sp[1] * MAP_PX, 7, 'rgba(185,140,255,.5)'); circ(c, sp[0] * MAP_PX, sp[1] * MAP_PX, 3.5, PAL.gold); }
  const ob = objective();
  if (ob.x !== undefined) { c.strokeStyle = PAL.gold; c.lineWidth = 2.5; c.beginPath(); c.arc(ob.x * k, ob.y * k, 9, 0, TAU); c.stroke(); }
  const inCave = P.y > OVER_H * TILE && CAVES.concat(ZONES).find((q) => q.id === S.cave), mpx = inCave ? inCave.mouth[0] * TILE : P.x, mpy = inCave ? inCave.mouth[1] * TILE : P.y;
  c.save(); c.translate(mpx * k, mpy * k); c.rotate(Math.atan2(P.fy, P.fx) + Math.PI / 2);
  poly(c, [0, -8, 6, 7, 0, 3, -6, 7], PAL.ink); poly(c, [0, -6, 4, 5, 0, 2, -4, 5], '#e8503a'); c.restore();
}
