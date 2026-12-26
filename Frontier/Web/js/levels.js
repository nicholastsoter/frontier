'use strict';
/* levels.js: raised ground (plateaus with cliff faces, stairs, ladders, vines and waterfalls),
   one-direction shadows, shore depth and the light hand-drawn blend over the ground. */

const lvOf = (x, y) => (W.lv && inMap(x, y) ? W.lv[ti(x, y)] : 0);
const faceAt = (x, y) => !!(W.lv && inMap(x, y) && W.face[ti(x, y)]);
const stepAt = (x, y) => (W.lv && inMap(x, y) ? W.step[ti(x, y)] : 0);
const lvClimb = (s) => s >= 1 && s <= 3;

// ---------- Generation ----------
function genLevels() {
  const n = MAP_W * MAP_H;
  W.lv = new Uint8Array(n); W.face = new Uint8Array(n); W.step = new Uint8Array(n); W.falls = []; W.cb = -1;
  const LAND = (g) => g === G.GRASS || g === G.FOREST || g === G.SAND || g === G.MARSH || g === G.SNOW;
  const BIO = (b) => b === B.GRASS || b === B.FOREST || b === B.SAND || b === B.WET || b === B.DEEP || b === B.SNOW || b === B.COAST;
  const busy = new Uint8Array(n);
  const mark = (tx, ty, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (inMap(tx + dx, ty + dy)) busy[ti(tx + dx, ty + dy)] = 1; };
  for (const p of W.props) mark(Math.floor(p.x / TILE), Math.floor(p.y / TILE), 2);
  if (W.maze) for (let y = Math.floor(W.maze.y0 / TILE) - 2; y <= W.maze.y1 / TILE + 2; y++) for (let x = Math.floor(W.maze.x0 / TILE) - 2; x <= W.maze.x1 / TILE + 2; x++) if (inMap(x, y)) busy[ti(x, y)] = 1;
  for (const b of W.blocks || []) mark(b.tx, b.ty, 4);
  if (typeof CAVES !== 'undefined') for (const cv of CAVES) mark(Math.floor(cv.mouth[0]), Math.floor(cv.mouth[1]), 5);
  const plain = (x, y) => {
    if (!inMap(x, y) || y >= OVER_H) return false;
    const i = ti(x, y), o = W.obj[i];
    return LAND(W.ground[i]) && BIO(W.biome[i]) && !busy[i] && o !== O.WALL && o !== O.HEDGE && o !== O.BRAMBLE && o !== O.GATE;
  };
  const open = new Uint8Array(n);
  for (let y = 0; y < OVER_H; y++) for (let x = 0; x < MAP_W; x++) {
    let ok = 1;
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (!plain(x + dx, y + dy)) { ok = 0; break; }
    open[ti(x, y)] = ok;
  }
  // Plateaus are laid out as blocks with a straight southern face, so the cliff line reads cleanly.
  const lv = W.lv, taken = new Uint8Array(n);
  const sum = new Int32Array((MAP_W + 1) * (OVER_H + 1)), SI = (x, y) => y * (MAP_W + 1) + x;
  for (let y = 0; y < OVER_H; y++) for (let x = 0; x < MAP_W; x++) sum[SI(x + 1, y + 1)] = (plain(x, y) ? 1 : 0) + sum[SI(x, y + 1)] + sum[SI(x + 1, y)] - sum[SI(x, y)];
  const allPlain = (x0, y0, x1, y1) => x0 >= 0 && y0 >= 0 && x1 < MAP_W && y1 < OVER_H && sum[SI(x1 + 1, y1 + 1)] - sum[SI(x0, y1 + 1)] - sum[SI(x1 + 1, y0)] + sum[SI(x0, y0)] === (x1 - x0 + 1) * (y1 - y0 + 1);
  const free = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (taken[ti(x, y)]) return false; return true; };
  const clear = (x, y) => { const i = ti(x, y); if (W.obj[i]) W.obj[i] = O.NONE; };
  const step = (x, y, k) => { W.step[ti(x, y)] = k; clear(x, y); clear(x, y - 1); clear(x, y + 1); };
  // Cave mouths are set into a cliff: a block of high ground is raised behind each one that has room for it.
  for (const p of W.props) {
    if (p.kind !== 'cave' || p.sea || p.buried || p.y >= OVER_H * TILE) continue;
    const tx = Math.floor(p.x / TILE), fy = Math.round(p.y / TILE) - 1;
    const okT = (x, y) => { if (!inMap(x, y) || y < 2) return false; const i = ti(x, y), o = W.obj[i]; return LAND(W.ground[i]) && BIO(W.biome[i]) && !taken[i] && o !== O.WALL && o !== O.HEDGE && o !== O.BRAMBLE && o !== O.GATE; };
    let best = null;
    const foot = (x, y) => okT(x, y) || (inMap(x, y) && W.ground[ti(x, y)] === G.PATH && !taken[ti(x, y)]);
    for (const [w, h] of [[7, 4], [7, 3], [5, 4], [5, 3], [5, 2]]) {
      for (const off of [w >> 1, (w >> 1) + 1, (w >> 1) - 1, w - 2, 1]) {
        const x0 = tx - off, y0 = fy - h; let ok = true;
        for (let y = y0; y <= fy && ok; y++) for (let x = x0; x < x0 + w; x++) if (!okT(x, y)) { ok = false; break; }
        for (let x = x0; x < x0 + w && ok; x++) if (!foot(x, fy + 1)) ok = false;
        if (ok) ok = !W.props.some((q) => q !== p && q.x / TILE > x0 - 0.2 && q.x / TILE < x0 + w + 0.2 && q.y / TILE > y0 - 0.2 && q.y / TILE <= fy + 2);
        if (ok) { best = [x0, y0, w, h]; break; }
      }
      if (best) break;
    }
    if (!best) continue;
    const [x0, y0, w, h] = best;
    for (let y = y0; y < fy; y++) for (let x = x0; x < x0 + w; x++) { lv[ti(x, y)] = 1; }
    if (w >= 7) { lv[ti(x0, y0)] = 0; lv[ti(x0 + w - 1, y0)] = 0; }
    for (let x = x0; x < x0 + w; x++) { clear(x, fy); clear(x, fy + 1); }
    for (let dx = -1; dx <= 1; dx++) W.step[ti(tx + dx, fy)] = 8; // the mouth and its frame: solid rock, drawn with the cave
    if (w >= 7 && tx + 1 < x0 + w - 2) { step(x0 + w - 1, fy, 3); const j = ti(x0 + 1, y0 + 1); W.obj[j] = O.NONE; W.pickups.push({ id: 'lvcave' + tx, type: 'sunpetal', x: (x0 + 1.5) * TILE, y: (y0 + 1.5) * TILE }); }
    p.cliff = 1; p.r = 12;
    for (let y = y0 - 3; y <= fy + 3; y++) for (let x = x0 - 3; x <= x0 + w + 2; x++) if (inMap(x, y)) taken[ti(x, y)] = 1;
  }
  const sizes = [];
  for (let w = 12; w >= 5; w--) for (let h = 8; h >= 4; h--) sizes.push([w, h]);
  sizes.sort((a, b) => b[0] * b[1] - a[0] * a[1]);
  sizes.push([5, 3], [4, 4], [4, 3]); // small hummocks: only used in the swamp, where firm ground comes in scraps
  const rects = [];
  for (const [w, h] of sizes) for (let y0 = 2; y0 < OVER_H - h - 4; y0++) for (let x0 = 2; x0 < MAP_W - w - 2; x0++) {
    if (w * h < 20 && W.biome[ti(x0, y0)] !== B.WET && W.biome[ti(x0, y0)] !== B.DEEP) continue;
    if (!allPlain(x0 - 1, y0 - 1, x0 + w, y0 + h + 2) || !free(x0 - 3, y0 - 3, x0 + w + 2, y0 + h + 4)) continue;
    rects.push([x0, y0, w, h]);
    for (let y = y0 - 1; y <= y0 + h + 2; y++) for (let x = x0 - 1; x <= x0 + w; x++) taken[ti(x, y)] = 1;
  }
  let falls = 0;
  for (const [x0, y0, w, h] of rects) {
    const hs = hash2(x0, y0, 5), fy = y0 + h;
    for (let y = y0; y < fy; y++) for (let x = x0; x < x0 + w; x++) lv[ti(x, y)] = 1;
    if (w >= 6) { lv[ti(x0, y0)] = 0; lv[ti(x0 + w - 1, y0)] = 0; }
    // the way up: stairs, and on wide ones a ladder or a vine at the far end
    const sx = x0 + 1 + Math.floor(hs * (w - 4));
    step(sx, fy, 1); step(sx + 1, fy, 1);
    let used = [sx, sx + 1];
    if (w >= 8) { const ex = sx - x0 > w / 2 ? x0 + 1 : x0 + w - 2; step(ex, fy, W.biome[ti(ex, fy)] === B.FOREST || W.biome[ti(ex, fy)] === B.WET || W.biome[ti(ex, fy)] === B.DEEP ? 3 : 2); used.push(ex); }
    // a second tier on the big ones, with its own stairs
    if (w >= 9 && h >= 7) {
      const ix = x0 + 2, iw = w - 4, iy = y0 + 1, ify = y0 + h - 3;
      for (let y = iy; y < ify; y++) for (let x = ix; x < ix + iw; x++) lv[ti(x, y)] = 2;
      const s2 = ix + (hs > 0.5 ? 0 : iw - 2);
      step(s2, ify, 1); step(s2 + 1, ify, 1);
    }
    if (w >= 7 && falls < 6 && W.biome[ti(x0, y0)] !== B.SAND && W.biome[ti(x0, y0)] !== B.SNOW && W.biome[ti(x0, y0)] !== B.COAST) { // the desert is dry: no springs there
      // a spring on top, a fall down the face, a pond at its foot
      const cand = []; for (let x = x0 + 2; x <= x0 + w - 3; x++) if (used.every((u) => Math.abs(u - x) >= 2) && allPlain(x - 1, fy + 1, x + 1, fy + 3) && allPlain(x - 2, fy + 2, x + 2, fy + 2)) cand.push(x);
      if (cand.length) {
        const x = cand[Math.floor(hs * 7.3) % cand.length], wet = (X, Y) => { const j = ti(X, Y); W.ground[j] = G.SHALLOW; W.obj[j] = O.NONE; };
        W.step[ti(x, fy)] = 9; W.falls.push([x, fy]); falls++;
        // the pond is deep water: it cannot be crossed until the flippers are found (the stream above it is only ankle-deep)
        const deep = (X, Y) => { const j = ti(X, Y); W.ground[j] = G.DEEP; W.obj[j] = O.NONE; };
        for (let dy = 1; dy <= 3; dy++) for (let dx = -1; dx <= 1; dx++) deep(x + dx, fy + dy);
        deep(x - 2, fy + 2); deep(x + 2, fy + 2);
        let top = fy; for (let y = fy - 1; y >= Math.max(y0 + 1, fy - 4) && lv[ti(x, y)] === 1; y--) { wet(x, y); top = y; }
        for (const dx of [-1, 1]) if (lv[ti(x + dx, top)] === 1 && lv[ti(x + dx * 2, top)] === 1 && top < fy - 1) wet(x + dx, top);
      }
    }
  }
  // a reason to climb: a chest on every top, a better one (with guards) on every second tier, herbs by the springs
  let nh = 0; const heartIn = {};
  for (const [x0, y0, w, h] of rects) {
    const tier = w >= 9 && h >= 7, stairsLeft = stepAt(x0 + 1, y0 + h) === 1 || stepAt(x0 + 2, y0 + h) === 1 || stepAt(x0 + 3, y0 + h) === 1;
    const spot = (cx, cy) => { for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [0, -1]]) { const j = ti(cx + dx, cy + dy); if (W.ground[j] !== G.SHALLOW && lv[j] === lv[ti(cx, cy)] && lv[ti(cx + dx, cy + dy + 1)] === lv[j]) return [cx + dx, cy + dy]; } return null; };
    const put = (cx, cy, reward) => { const q = spot(cx, cy); if (!q) return null; clear(q[0], q[1]); clear(q[0], q[1] + 1); const p = addProp('chest', q[0] + 0.5, q[1] + 0.6, { r: 10, act: 'Open', reward }); if (W.solids) W.solids.push(p); return q; };
    if (tier) {
      const bm = W.biome[ti(x0, y0)], first = !heartIn[bm]; heartIn[bm] = 1;
      const q = put(x0 + Math.floor(w / 2), y0 + 1, first ? { heart: 1, marks: 20, xp: 30 } : { marks: 45, xp: 30 }); // the best prize sits on the highest ledge, in plain sight
      if (q) for (const dx of [-2, 2]) W.spawns.push({ type: W.biome[ti(x0, y0)] === B.SAND ? 'skitter' : W.biome[ti(x0, y0)] === B.WET || W.biome[ti(x0, y0)] === B.DEEP ? 'toad' : W.biome[ti(x0, y0)] === B.SNOW ? 'wolf' : W.biome[ti(x0, y0)] === B.COAST ? 'urchin' : 'hog', x: (q[0] + dx + 0.5) * TILE, y: (q[1] + 1.5) * TILE });
      put(stairsLeft ? x0 + w - 2 : x0 + 1, y0 + h - 2, { marks: 10, xp: 10 });
    } else put(stairsLeft ? x0 + w - 2 : x0 + 1, y0 + 1, { marks: 12, xp: 12 });
  }
  for (const [fx, fy] of W.falls) for (const dx of [-2, 2]) { const j = ti(fx + dx, fy - 2); if (lv[j] === 1 && W.ground[j] !== G.SHALLOW) { W.obj[j] = O.NONE; W.pickups.push({ id: 'lvherb' + nh++, type: 'sunpetal', x: (fx + dx + 0.5) * TILE, y: (fy - 1.5) * TILE }); } }
  for (let y = 1; y < OVER_H; y++) for (let x = 0; x < MAP_W; x++) { const i = ti(x, y); if (lv[ti(x, y - 1)] > lv[i]) { W.face[i] = 1; if (!W.step[i]) clear(x, y); } else W.step[i] = 0; }
  // herbs and creature homes that ended up on a cliff face step down to its foot
  for (const p of W.pickups.concat(W.spawns)) { const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE); if (inMap(tx, ty) && W.face[ti(tx, ty)]) p.y += TILE; }
}

// ---------- Collision ----------
function lvSolid(i) {
  const b = W.cb;
  if (b < 0) return false; // shots and other point checks are handled by lvShots
  const f = W.face[i], s = W.step[i], climb = W.cbP && lvClimb(s); // as in Zelda, only the hero changes level: creatures keep to the ground they live on
  if (f && !climb) return true;
  if (b === i) return false;
  const lo = W.lv[i], hi = lo + (f ? 1 : 0), blo = W.lv[b], bhi = blo + (W.face[b] && lvClimb(W.step[b]) ? 1 : 0);
  return hi < blo || lo > bhi;
}
/** Walking speed factor: ladders and vines are climbed, not run. */
function lvSpeed() {
  if (LvHop.on) return 0;
  const tx = Math.floor(P.x / TILE), ty = Math.floor(P.y / TILE), s = stepAt(tx, ty);
  const now = performance.now() / 1000; if (now - (LvHop.seen || 0) > 0.6) LvHop.since = 0; LvHop.seen = now; // a fresh push starts the count again
  // pushing down against a ledge for a moment hops off it
  if (W.lv && P.fy > 0.75 && !faceAt(tx, ty) && faceAt(tx, ty + 1) && !lvClimb(stepAt(tx, ty + 1)) && stepAt(tx, ty + 1) !== 9 && P.y - ty * TILE > 17) {
    if (!LvHop.since) LvHop.since = now; // counted on the real clock, so a slow phone hops after the same push
    if (now - LvHop.since > 0.24) { LvHop.since = 0;
      const land = [[0, 2], [-1, 2], [1, 2], [0, 3]].map(([dx, dy]) => [tx + dx, ty + dy]).find(([x, y]) => walkable(x, y) && !faceAt(x, y) && lvOf(x, y) === lvOf(tx, ty) - 1);
      if (land) Object.assign(LvHop, { on: true, t: 0, x0: P.x, y0: P.y, x1: land[0] * TILE + 16, y1: land[1] * TILE + 14, hold: 0 });
    }
  } else LvHop.since = 0;
  return s === 2 || s === 3 ? 0.55 : 1;
}
const LvHop = { on: false, t: 0, hold: 0, last: 0 };
function lvHopTick(t) {
  const rt = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, rt - LvHop.last)); LvHop.last = rt;
  if (!LvHop.on) return;
  LvHop.t += dt / 0.3;
  const k = Math.min(1, LvHop.t);
  P.x = lerp(LvHop.x0, LvHop.x1, k); P.y = lerp(LvHop.y0, LvHop.y1, k * k) - Math.sin(k * Math.PI) * 9;
  if (k >= 1) { LvHop.on = false; P.x = LvHop.x1; P.y = LvHop.y1; burst(P.x, P.y + 4, '#e9e2c8', 8, 60, 2.5); shake(2); }
}
/** Height in combat: can a blow or a shot coming from (ax, ay) reach someone standing at (bx, by)? Not from below. */
function lvCanHit(ax, ay, bx, by) {
  if (!W.lv || ay >= OVER_H * TILE || by >= OVER_H * TILE) return true;
  const A = ti(Math.floor(ax / TILE), Math.floor(ay / TILE)), Bq = ti(Math.floor(bx / TILE), Math.floor(by / TILE));
  const alo = W.lv[A], ahi = alo + (W.face[A] ? 1 : 0), blo = W.lv[Bq], bhi = blo + (W.face[Bq] ? 1 : 0);
  return ahi >= blo && alo <= bhi;
}
/** Shots keep the height they were loosed at: they fly over lower ground and stop against a higher cliff. */
function lvShots() {
  if (!W.lv) return;
  for (const s of shots) {
    const tx = Math.floor(s.x / TILE), ty = Math.floor(s.y / TILE);
    if (!inMap(tx, ty) || ty >= OVER_H) continue;
    const i = ti(tx, ty), top = W.lv[i] + (W.face[i] ? 1 : 0);
    if (s.lv === undefined) s.lv = top;
    else if (top > s.lv) { s.life = 0; burst(s.x, s.y, '#c2bed8', 3, 40); }
  }
}

{
  const gw = genWorld; genWorld = function () { gw(); genLevels(); };
  const sr = solidRect; solidRect = function (tx, ty) {
    // land creatures stay out of water; ones that live in it (swamp, coast, or born in water) are free to wade
    if (W.cbLand && ty < OVER_H && inMap(tx, ty) && W.ground[ti(tx, ty)] === G.SHALLOW && ti(tx, ty) !== W.cb) { const px = tx * TILE, py = ty * TILE; _rect[0] = px; _rect[1] = py; _rect[2] = px + TILE; _rect[3] = py + TILE; return _rect; }
    if (W.lv && inMap(tx, ty) && lvSolid(ti(tx, ty))) { const px = tx * TILE, py = ty * TILE; _rect[0] = px; _rect[1] = py; _rect[2] = px + TILE; _rect[3] = py + TILE; return _rect; }
    return sr(tx, ty);
  };
  const rb = resolveBody; resolveBody = function (e, r, fly) {
    const tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE);
    if (e === P && LvHop.on) return false; // in the air
    W.cb = W.lv && !fly && inMap(tx, ty) ? ti(tx, ty) : -1; W.cbP = e === P;
    W.cbLand = false;
    if (e !== P && !fly && e.type && W.cb >= 0 && ty < OVER_H) {
      if (e.amph === undefined) { const g = W.ground[W.cb], bm = W.biome[W.cb]; e.amph = bm === B.WET || bm === B.DEEP || bm === B.COAST || g === G.MARSH || ((g === G.SHALLOW || g === G.DEEP) && bm !== B.GRASS && bm !== B.FOREST); }
      W.cbLand = !e.amph && W.ground[W.cb] !== G.SHALLOW;
    }
    const hit = rb(e, r, fly); W.cb = -1; W.cbLand = false; return hit;
  };
  const us = updateShots; updateShots = function (dt) { lvShots(); us(dt); };
  const hp = hurtPlayer; hurtPlayer = function (dmg, fx, fy) { if (fx !== undefined && lvOf(Math.floor(fx / TILE), Math.floor(fy / TILE)) + (faceAt(Math.floor(fx / TILE), Math.floor(fy / TILE)) ? 1 : 0) < lvOf(Math.floor(P.x / TILE), Math.floor(P.y / TILE)) && fy < OVER_H * TILE) return false; return hp(dmg, fx, fy); };
  const wk = walkable; walkable = function (x, y) { return wk(x, y) && !(faceAt(x, y) && !lvClimb(stepAt(x, y))); };
}

// ---------- Painting ----------
const ROCKPAL = { hi: '#dcd9ea', top: '#c2bed8', mid: '#9792b8', dark: '#77729c', deep: '#4d4873', ink: '45,40,90' };
const MESAPAL = { hi: '#f8dcae', top: '#eab982', mid: '#d08c5e', dark: '#b46d47', deep: '#7e412e', ink: '96,40,28' };
const PASSPAL = { hi: '#ead8bc', top: '#c9b294', mid: '#9c866e', dark: '#7e6a56', deep: '#4c3d31', ink: '52,38,28' };
const SHOREPAL = { hi: '#f6efdc', top: '#d9cfb6', mid: '#ad a28c'.replace(' ', ''), dark: '#8e8370', deep: '#5c5446', ink: '62,50,38' };
const ICEPAL = { hi: '#f6fbff', top: '#d2dfee', mid: '#a2b5cf', dark: '#8196b4', deep: '#506488', ink: '40,62,104' };
const SWAMPPAL = { hi: '#d3dcc4', top: '#aebb9f', mid: '#82937a', dark: '#647661', deep: '#3a4840', ink: '28,48,44' };
const lvPal = (x, y) => { if (!inMap(x, y)) return ROCKPAL; const b = W.biome[ti(x, y)]; return b === B.SAND ? MESAPAL : b === B.WET || b === B.DEEP ? SWAMPPAL : b === B.SNOW ? ICEPAL : b === B.COAST ? SHOREPAL : b === B.PASS ? PASSPAL : ROCKPAL; };
const LV_ZONES = {}; // lands below the overworld that are painted in the same style
const lvZone = (x, y) => y < OVER_H || (inMap(x, y) && !!LV_ZONES[W.biome[ti(x, y)]]);
const mesaAt = (x, y) => inMap(x, y) && W.ground[ti(x, y)] === G.CLIFF && (W.biome[ti(x, y)] === B.SAND || W.biome[ti(x, y)] === B.SNOW || W.biome[ti(x, y)] === B.PASS);
let lvShadeCol = '#7f7cc4';
function lvShade(c, fn, a = 0.55) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = a; c.fillStyle = lvShadeCol; fn(); c.restore(); }
function lvFaceRock(c, x, y, px, py) {
  const R = lvPal(x, y), h = hash2(x, y, 81), h2 = hash2(x, y, 82);
  c.fillStyle = R.mid; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
  // facets: uneven columns of lit and shaded stone
  const cut = 9 + Math.floor(h * 6), cut2 = 21 + Math.floor(h2 * 5);
  poly(c, [px + cut, py, px + cut2, py, px + cut2 - 2, py + 32, px + cut + 2, py + 32], R.dark);
  poly(c, [px, py + 4, px + cut, py + 2, px + cut + 2, py + 13 + h * 5, px, py + 15], R.top);
  poly(c, [px + cut2, py + 3, px + 32.5, py + 5, px + 32.5, py + 16 + h2 * 4, px + cut2 - 1, py + 14], R.top);
  c.fillStyle = 'rgba(' + R.ink + ',.35)'; c.fillRect(px, py + 17 + Math.floor(h * 5), TILE + 0.5, 1.6);
  line(c, px + cut + 1, py + 6, px + cut + 3, py + 28, 'rgba(' + R.ink + ',.5)', 1.3);
  if (h2 > 0.5) line(c, px + cut2 - 1, py + 10, px + cut2 - 3, py + 30, 'rgba(' + R.ink + ',.4)', 1.2);
  // the foot of the wall sits in shade
  const g = c.createLinearGradient(0, py + 18, 0, py + 32); g.addColorStop(0, 'rgba(' + R.ink + ',0)'); g.addColorStop(1, 'rgba(' + R.ink + ',.6)');
  c.fillStyle = g; c.fillRect(px, py + 18, TILE + 0.5, 14.5);
  if (!faceAt(x - 1, y) && !mesaAt(x - 1, y)) { c.fillStyle = R.hi; c.fillRect(px, py + 3, 3, 29.5); }
  if (!faceAt(x + 1, y) && !mesaAt(x + 1, y)) { c.fillStyle = R.deep; c.fillRect(px + TILE - 4, py + 3, 4.5, 29.5); }
}
function lvLip(c, x, y, px, py) { // the turf of the top hangs over the rock
  const col = landColor(x, y - 1);
  c.fillStyle = 'rgba(30,50,40,.55)'; c.beginPath(); for (let k = 0; k < 3; k++) c.ellipse(px + 5.5 + k * 10.7, py + 7.5, 6.2, 4.6, 0, 0, TAU); c.fill();
  c.fillStyle = col; c.fillRect(px, py - 0.5, TILE + 0.5, 5); c.beginPath(); for (let k = 0; k < 3; k++) c.ellipse(px + 5.5 + k * 10.7, py + 4.5, 6, 4.6, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,210,.28)'; c.beginPath(); for (let k = 0; k < 3; k++) c.ellipse(px + 4.5 + k * 10.7, py + 2.8, 3.6, 2, 0, 0, TAU); c.fill();
}
function lvPaint(c, x, y) {
  const i = ti(x, y), px = x * TILE, py = y * TILE, g = W.ground[i], h = hash2(x, y, 83), h2 = hash2(x, y, 84);
  lvShadeCol = W.biome[i] === B.SAND || W.biome[i] === B.COAST ? '#c79a8e' : W.biome[i] === B.PASS ? '#8f86b4' : W.biome[i] === B.SNOW ? '#b9c6ee' : '#7f7cc4'; // shade on sand is warm, not grey
  if (g === G.MARSH && lvZone(x, y) && gAt(x - 1, y) === G.MARSH && gAt(x + 1, y) === G.MARSH && gAt(x, y - 1) === G.MARSH && gAt(x, y + 1) === G.MARSH) { // one even tone inside the marsh, so no squares show
    c.fillStyle = PAL.land[W.biome[i]][1]; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
    if (h < 0.14) ell(c, px + 8 + h2 * 16, py + 10 + h * 80, 7, 3, '#7fbcc0'); else if (h > 0.85) circ(c, px + 6 + h2 * 20, py + 6 + h2 * 18, 1.8, '#6f8a66');
  }
  const water = (gg) => gg === G.SHALLOW || gg === G.DEEP;
  // ground texture: broad lighter and darker drifts, then clumps of blades
  if (g === G.GRASS || g === G.FOREST || g === G.MARSH) {
    const gr = g === G.GRASS;
    if (h < 0.32) {
      const bx = px + 5 + h2 * 22, by = py + 12 + h * 50;
      for (let k = -2; k <= 2; k++) { const a = k * 0.3, l = 7.5 - Math.abs(k) * 1.2; c.fillStyle = g === G.MARSH ? (k < 0 ? '#b5cf9a' : '#4f6f58') : k < 0 ? (gr ? '#c7e86a' : '#5fa878') : (gr ? '#4f9a3a' : '#22564a'); c.beginPath(); c.moveTo(bx + k * 1.6 - 1.2, by); c.lineTo(bx + k * 1.6 + Math.sin(a) * l, by - Math.cos(a) * l); c.lineTo(bx + k * 1.6 + 1.2, by); c.fill(); }
    }
  }
  if (g === G.SNOW && lvZone(x, y) && gAt(x - 1, y) === G.SNOW && gAt(x + 1, y) === G.SNOW && gAt(x, y - 1) === G.SNOW && gAt(x, y + 1) === G.SNOW) { // even snow, with soft blue hollows and the odd sparkle
    c.fillStyle = PAL.land[W.biome[i]][1]; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
    if (h < 0.3) { ell(c, px + 6 + h2 * 20, py + 11 + h * 40, 7, 2.8, '#c9d9ee'); ell(c, px + 5 + h2 * 20, py + 9.6 + h * 40, 6, 1.6, '#ffffff'); }
    else if (h > 0.93) { line(c, px + 14, py + 12, px + 18, py + 12, '#ffffff', 1); line(c, px + 16, py + 10, px + 16, py + 14, '#ffffff', 1); }
  }
  if (g === G.SAND && lvZone(x, y)) { // pebbles and dry tufts
    if (gAt(x - 1, y) === G.SAND && gAt(x + 1, y) === G.SAND && gAt(x, y - 1) === G.SAND && gAt(x, y + 1) === G.SAND) { // one even tone, so no squares show; the drifts laid on later give the variety
      c.fillStyle = PAL.land[W.biome[i]][1]; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
      c.strokeStyle = '#d6b25f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px + 4, py + 10 + h * 12); c.quadraticCurveTo(px + 16, py + 4 + h * 12, px + 28, py + 10 + h * 12); c.stroke();
    }
    if (h < 0.16) { const bx = px + 6 + h2 * 20, by = py + 10 + h * 100; ell(c, bx + 1.5, by + 1.5, 3.4, 2.2, 'rgba(120,70,40,.3)'); ell(c, bx, by, 3.2, 2.2, '#c9a56e'); ell(c, bx - 0.8, by - 0.7, 1.6, 1, '#f1dcae'); }
    else if (h > 0.9) { const bx = px + 8 + h2 * 16, by = py + 24; for (let k = -1; k <= 1; k++) line(c, bx + k * 2, by, bx + k * 4.5, by - 7 + Math.abs(k) * 1.5, k < 0 ? '#d8c070' : '#a8914a', 1.3); }
  }
  if (mesaAt(x, y)) { // desert mesas and mountain walls: a flat lit cap, a tall banded face to the south, thin walls on the sides
    const R = lvPal(x, y), ice = R === ICEPAL, south = !mesaAt(x, y + 1) && gAt(x, y + 1) !== G.CLIFF;
    if (south) { lvFaceRock(c, x, y, px, py); c.fillStyle = ice ? '#f4f8fd' : R.top; c.fillRect(px, py, TILE + 0.5, 6); if (ice) { c.beginPath(); for (let k = 0; k < 3; k++) c.ellipse(px + 5.5 + k * 10.7, py + 6, 6, 3.6, 0, 0, TAU); c.fill(); } c.fillStyle = R.hi; c.fillRect(px, py + 4.5, TILE + 0.5, 1.6); c.fillStyle = 'rgba(' + R.ink + ',.4)'; c.fillRect(px, py + (ice ? 9.5 : 6), TILE + 0.5, 2.2); }
    else {
      c.fillStyle = ice ? '#99acc8' : R === PASSPAL ? '#ab957c' : '#e7b178'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
      if (ice) { // bare rock under drifts of snow, with the odd ridge catching the light
        if (h < 0.55) { ell(c, px + 8 + h2 * 16, py + 10 + h * 22, 11, 5.5, '#f4f8fd'); ell(c, px + 9 + h2 * 16, py + 13 + h * 22, 9, 2.4, 'rgba(120,150,200,.3)'); }
        if (h2 > 0.72) { const ax = px + 16, ay = py + 6; poly(c, [ax - 9, ay + 18, ax, ay, ax + 2, ay + 18], '#e9f0f9'); poly(c, [ax, ay, ax + 10, ay + 18, ax + 2, ay + 18], '#8196b4'); }
      } else {
        if (h2 < 0.35) line(c, px + 5 + h * 14, py + 8 + h2 * 30, px + 16 + h * 12, py + 11 + h2 * 30, 'rgba(' + R.ink + ',.3)', 1.3);
        if (h > 0.8) ell(c, px + 16, py + 16, 7, 4, R === PASSPAL ? 'rgba(236,216,186,.3)' : 'rgba(255,236,190,.4)');
      }
    }
    if (!mesaAt(x, y - 1) && gAt(x, y - 1) !== G.CLIFF) { c.fillStyle = R.hi; c.fillRect(px, py, TILE + 0.5, 2.6); }
    if (!mesaAt(x - 1, y) && gAt(x - 1, y) !== G.CLIFF) { c.fillStyle = R.hi; c.fillRect(px, py, 4.5, TILE + 0.5); }
    if (!mesaAt(x + 1, y) && gAt(x + 1, y) !== G.CLIFF) { c.fillStyle = R.deep; c.fillRect(px + TILE - 6, py, 6.5, TILE + 0.5); }
    return;
  }
  // water sits below its banks: a shaded bank on the near sides, a bright line of foam on the far ones
  if (water(g) && lvZone(x, y)) {
    const N = !water(gAt(x, y - 1)) && gAt(x, y - 1) !== G.PLANK, Wt = !water(gAt(x - 1, y)) && gAt(x - 1, y) !== G.PLANK, S_ = !water(gAt(x, y + 1)) && gAt(x, y + 1) !== G.PLANK, E = !water(gAt(x + 1, y)) && gAt(x + 1, y) !== G.PLANK;
    if (N && !faceAt(x, y - 1)) { c.fillStyle = '#6a5340'; c.fillRect(px, py, TILE + 0.5, 4.5); c.fillStyle = '#8a6e52'; c.fillRect(px, py, TILE + 0.5, 1.8); lvShade(c, () => c.fillRect(px, py + 4.5, TILE + 0.5, 6), 0.7); line(c, px + 2 + h * 6, py + 12, px + 20 + h * 8, py + 12, 'rgba(255,255,255,.5)', 1.3); }
    if (Wt) { c.fillStyle = '#6a5340'; c.fillRect(px, py, 3, TILE + 0.5); lvShade(c, () => c.fillRect(px + 3, py, 5, TILE + 0.5), 0.6); }
    if (S_) { c.fillStyle = 'rgba(200,245,250,.3)'; c.fillRect(px, py + 23, TILE + 0.5, 9.5); }
    if (E) { c.fillStyle = 'rgba(200,245,250,.25)'; c.fillRect(px + 24, py, 8.5, TILE + 0.5); }
    if (h < 0.3) { c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(px + 16, py + 17, 8, 3, 0, 3.4, 5.9); c.stroke(); }
  }
  if (!W.lv || !lvZone(x, y)) return;
  const L = W.lv[i], f = W.face[i], s = W.step[i];
  if (L > 0 && !f && !water(g)) { c.fillStyle = g === G.SAND ? 'rgba(255,244,205,' + (0.2 + 0.1 * L) + ')' : g === G.MARSH ? 'rgba(200,232,160,' + (0.22 + 0.1 * L) + ')' : g === G.SNOW ? 'rgba(255,255,255,' + (0.35 + 0.15 * L) + ')' : g === G.FOREST ? 'rgba(150,215,120,' + (0.2 + 0.1 * L) + ')' : 'rgba(252,250,150,' + (0.17 + 0.08 * L) + ')'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); }
  if (f) {
    lvFaceRock(c, x, y, px, py);
    if (s === 1) { // stone stairs: block-built treads catching the light, shaded risers, low side walls with caps
      const SR = lvPal(x, y), ink = SR.ink, L = stepAt(x - 1, y) !== 1, Rr = stepAt(x + 1, y) !== 1;
      const tread = SR === MESAPAL ? [246, 226, 184] : SR === ICEPAL ? [244, 248, 253] : SR === SWAMPPAL ? [214, 222, 198] : SR === SHOREPAL ? [241, 232, 210] : [233, 228, 214];
      c.fillStyle = SR.deep; c.fillRect(px, py - 1, TILE + 0.5, 33.5);
      for (let k = 0; k < 4; k++) {
        const yy = py - 1 + k * 8.3, f = 1 - k * 0.05; // lower steps sit a little deeper in shade
        c.fillStyle = 'rgb(' + tread.map((v) => Math.round(v * f)).join(',') + ')'; c.fillRect(px, yy, TILE + 0.5, 5.2);
        c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(px, yy, TILE + 0.5, 0.9); // the nosing catches the light
        // each tread is a row of fitted blocks; the joints shift from step to step
        c.fillStyle = 'rgba(' + ink + ',.28)'; for (let m = 0; m < 3; m++) { const jx = px + ((m * 12 + (k % 2) * 6 + (x % 2) * 3) % 32); c.fillRect(jx, yy + 1, 1, 4.2); }
        if (hash2(x, y * 7 + k, 221) < 0.3) { c.fillStyle = 'rgba(' + ink + ',.16)'; c.fillRect(px + 4 + hash2(x, k, 222) * 20, yy + 1.4, 5, 1.6); } // a worn or chipped block
        const g = c.createLinearGradient(0, yy + 5.2, 0, yy + 8.3); g.addColorStop(0, SR.dark); g.addColorStop(1, SR.deep); c.fillStyle = g; c.fillRect(px, yy + 5.2, TILE + 0.5, 3.1); // the riser
        if (k < 3) { c.fillStyle = 'rgba(' + ink + ',.25)'; c.fillRect(px, yy + 8.3, TILE + 0.5, 1.6); } // its shadow on the tread below
      }
      if (L) { // left wall: lit cap, and it shades the treads beside it
        const g = c.createLinearGradient(px + 5, 0, px + 12, 0); g.addColorStop(0, 'rgba(' + ink + ',.3)'); g.addColorStop(1, 'rgba(' + ink + ',0)'); c.fillStyle = g; c.fillRect(px + 5, py - 1, 7, 33.5);
        c.fillStyle = SR.mid; c.fillRect(px, py - 2, 5.5, 34.5); c.fillStyle = SR.hi; c.fillRect(px, py - 2, 3.2, 34.5); c.fillStyle = SR.deep; c.fillRect(px + 5, py - 2, 0.9, 34.5);
        for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(' + ink + ',.3)'; c.fillRect(px, py + 5 + k * 8, 5.5, 0.9); }
        rrect(c, px - 1, py - 4, 7.5, 4.5, 1.5, SR.hi); rrect(c, px - 1, py + 28.5, 7.5, 4.5, 1.5, SR.top);
      }
      if (Rr) { // right wall: its face toward us is in shade
        c.fillStyle = SR.dark; c.fillRect(px + TILE - 5.5, py - 2, 6, 34.5); c.fillStyle = SR.top; c.fillRect(px + TILE - 5.5, py - 2, 2.2, 34.5); c.fillStyle = SR.deep; c.fillRect(px + TILE - 1.4, py - 2, 1.9, 34.5);
        for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(' + ink + ',.35)'; c.fillRect(px + TILE - 5.5, py + 5 + k * 8, 6, 0.9); }
        rrect(c, px + TILE - 6.5, py - 4, 7.5, 4.5, 1.5, SR.top); rrect(c, px + TILE - 6.5, py + 28.5, 7.5, 4.5, 1.5, SR.mid);
      }
      if (SR === ROCKPAL || SR === SWAMPPAL) { if (L) { ell(c, px + 7, py + 31, 3.6, 1.8, '#55a83c'); ell(c, px + 6, py + 12, 2.6, 1.4, '#3f8a35'); } if (Rr) ell(c, px + TILE - 8, py + 24, 3, 1.5, '#55a83c'); } // moss in the corners
    } else {
      if (lvPal(x, y) === MESAPAL || lvPal(x, y) === SHOREPAL) { const R = lvPal(x, y); c.fillStyle = landColor(x, y - 1); c.fillRect(px, py - 0.5, TILE + 0.5, 5); c.fillStyle = R.hi; c.fillRect(px, py + 4, TILE + 0.5, 1.8); c.fillStyle = 'rgba(' + R.ink + ',.4)'; c.fillRect(px, py + 5.8, TILE + 0.5, 2.2); } // a clean sandstone edge, no turf
      else lvLip(c, x, y, px, py);
      if (s === 2) { // a wooden ladder leaning on the rock
        c.fillStyle = 'rgba(40,30,70,.4)'; c.fillRect(px + 11, py - 2, 3, 34); c.fillRect(px + 24, py - 2, 3, 34);
        for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(40,30,70,.35)'; c.fillRect(px + 9, py + 2.5 + k * 5.6, 17, 2); c.fillStyle = '#c9965a'; c.fillRect(px + 8, py + 1 + k * 5.6, 16, 2.4); }
        c.fillStyle = '#8f5f38'; c.fillRect(px + 7, py - 5, 3.4, 37.5); c.fillRect(px + 21.5, py - 5, 3.4, 37.5);
        c.fillStyle = '#d9aa6c'; c.fillRect(px + 7, py - 5, 1.2, 37.5); c.fillRect(px + 21.5, py - 5, 1.2, 37.5);
      } else if (s === 3) { // thick climbing vines
        for (let k = 0; k < 3; k++) {
          const vx = px + 7 + k * 9;
          c.strokeStyle = 'rgba(30,40,60,.4)'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(vx + 2, py - 4); c.bezierCurveTo(vx + 6, py + 8, vx - 2, py + 20, vx + 3, py + 33); c.stroke();
          c.strokeStyle = k === 1 ? '#3f8f4a' : '#2f7a3c'; c.lineWidth = 3; c.beginPath(); c.moveTo(vx, py - 5); c.bezierCurveTo(vx + 4, py + 8, vx - 4, py + 20, vx + 1, py + 32); c.stroke();
          for (let m = 0; m < 4; m++) { const ly = py + 1 + m * 8 + k * 2, lx = vx + (m % 2 ? 3.5 : -3.5); ell(c, lx, ly, 3.6, 2.2, m % 2 ? '#55a83c' : '#93d24a', m % 2 ? 0.6 : -0.6); }
        }
      } else if (s === 9) { // the wet notch a waterfall runs down; the moving water is drawn each frame
        c.fillStyle = '#3d3a6b'; c.fillRect(px + 2, py - 1, 28, 33.5);
        c.fillStyle = '#62b9ea'; c.fillRect(px + 4, py - 1, 24, 33.5);
        c.fillStyle = '#8fd4f5'; c.fillRect(px + 6, py - 1, 9, 33.5);
        c.fillStyle = '#d6f1fd'; c.fillRect(px + 4, py - 3, 24, 5);
      }
    }
    return;
  }
  // rims of a top: lit on the north and west, a thin band of rock on the sides
  if (L > 0) {
    if (lvOf(x, y - 1) < L) { c.fillStyle = 'rgba(255,255,220,.4)'; c.fillRect(px, py, TILE + 0.5, 2.5); c.fillStyle = 'rgba(30,60,40,.3)'; c.fillRect(px, py - 0.2, TILE + 0.5, 1); }
    if (lvOf(x - 1, y) < L) { c.fillStyle = lvPal(x, y).top; c.fillRect(px, py, 5, TILE + 0.5); c.fillStyle = 'rgba(255,255,230,.5)'; c.fillRect(px + 5, py, 1.6, TILE + 0.5); }
    if (lvOf(x + 1, y) < L) { c.fillStyle = lvPal(x, y).deep; c.fillRect(px + TILE - 6, py, 6.5, TILE + 0.5); c.fillStyle = 'rgba(30,60,40,.35)'; c.fillRect(px + TILE - 8, py, 2, TILE + 0.5); }
  }
  // shadows a higher neighbour throws down and to the right
  const hiW = lvOf(x - 1, y) > L || (faceAt(x - 1, y) && !f) || mesaAt(x - 1, y), // a cliff face is a wall too: it shades the ground to its right for its full height
        hiN = faceAt(x, y - 1) || mesaAt(x, y - 1), hiNW = (lvOf(x - 1, y - 1) > L || faceAt(x - 1, y - 1) || mesaAt(x - 1, y - 1)) && !hiW && !hiN;
  const stairN = stepAt(x, y - 1) === 1; // stairs run down to the ground in the light: no cliff shadow at their foot
  if (hiN && !stairN) lvShade(c, () => { c.beginPath(); c.moveTo(px, py); c.lineTo(px + 32.5, py); c.lineTo(px + 32.5, py + 15); c.lineTo(px, py + 15); c.fill(); }, 0.8);
  if (hiW) lvShade(c, () => { c.fillRect(px, py, 16, TILE + 0.5); }, 0.8);
  if (hiNW) lvShade(c, () => { c.beginPath(); c.moveTo(px, py); c.lineTo(px + 16, py); c.lineTo(px + 16, py + 15); c.lineTo(px, py + 15); c.fill(); }, 0.8);
  if (hiN && lvClimb(stepAt(x, y - 1)) && stepAt(x, y - 1) === 1) { c.fillStyle = lvPal(x, y) === MESAPAL ? 'rgba(246,226,184,.9)' : lvPal(x, y) === ICEPAL ? 'rgba(244,248,253,.9)' : 'rgba(228,223,207,.9)'; c.fillRect(px + (stepAt(x - 1, y - 1) === 1 ? 0 : 4), py, 28.5, 3); }
}

/** A soft-edged patch of colour: full strength in the middle, fading to nothing at the rim. */
function lvSoft(c, x, y, rx, ry, col, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx * 1.25); g.addColorStop(0, col); g.addColorStop(0.45, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx * 1.25, 0, TAU); c.fill(); c.restore();
}
/** After a chunk's tiles: tree and rock shadows laid over whatever is under them, then the light blend. */
function lvFinish(cv, cx, cy) {
  if (cy * CH >= OVER_H && !lvZone(cx * CH + 4, cy * CH + 4) && !lvZone(cx * CH, cy * CH) && !lvZone(cx * CH + 7, cy * CH + 7)) return;
  const c = cv.getContext('2d');
  c.setTransform(CH_RES, 0, 0, CH_RES, -cx * CH * TILE * CH_RES, -cy * CH * TILE * CH_RES);
  // broad drifts of lighter and darker ground, laid across tiles so no square edges show
  for (let y = cy * CH - 1; y <= (cy + 1) * CH; y++) for (let x = cx * CH - 1; x <= (cx + 1) * CH; x++) {
    if (!inMap(x, y)) continue;
    const g = W.ground[ti(x, y)]; if ((g !== G.GRASS && g !== G.FOREST && g !== G.SAND && g !== G.MARSH && g !== G.SNOW) || faceAt(x, y)) continue;
    const v = vnoise(x * 0.23, y * 0.23, 91), h = hash2(x, y, 83), h2 = hash2(x, y, 84), gr = g === G.GRASS;
    if (g === G.SNOW) { if (v > 0.62) lvSoft(c, x * TILE + 16 + (h - 0.5) * 14, y * TILE + 16 + (h2 - 0.5) * 14, 24, 14, 'rgba(255,255,255,.4)', -0.2); else if (v < 0.36) lvSoft(c, x * TILE + 16 + (h - 0.5) * 14, y * TILE + 16 + (h2 - 0.5) * 14, 24, 14, 'rgba(150,180,220,.2)', -0.2); continue; }
    if (g === G.MARSH) { if (v > 0.6) lvSoft(c, x * TILE + 16 + (h - 0.5) * 14, y * TILE + 16 + (h2 - 0.5) * 14, 22, 15, 'rgba(176,212,150,.24)', h * 3); else if (v < 0.38) lvSoft(c, x * TILE + 16 + (h - 0.5) * 14, y * TILE + 16 + (h2 - 0.5) * 14, 22, 15, 'rgba(36,66,58,.2)', h2 * 3); continue; }
    if (g === G.SAND) { if (v > 0.6) lvSoft(c, x * TILE + 16 + (h - 0.5) * 14, y * TILE + 16 + (h2 - 0.5) * 14, 24, 13, 'rgba(255,240,180,.26)', -0.3); else if (v < 0.38) lvSoft(c, x * TILE + 16 + (h - 0.5) * 14, y * TILE + 16 + (h2 - 0.5) * 14, 24, 13, 'rgba(196,140,70,.16)', -0.3); continue; }
    if (v > 0.6) lvSoft(c, x * TILE + 16 + (h - 0.5) * 14, y * TILE + 16 + (h2 - 0.5) * 14, 22, 15, gr ? 'rgba(206,238,120,.22)' : 'rgba(110,175,120,.2)', h * 3);
    else if (v < 0.38) lvSoft(c, x * TILE + 16 + (h - 0.5) * 14, y * TILE + 16 + (h2 - 0.5) * 14, 22, 15, gr ? 'rgba(70,140,60,.18)' : 'rgba(20,50,50,.2)', h2 * 3);
  }
  // Roads and trails: worn earth with wheel ruts, stones, damp edges and grass creeping in, so they are not flat bands.
  {
    const road = (x, y) => { if (!inMap(x, y)) return false; const g = W.ground[ti(x, y)]; return g === G.PATH || g === G.CAMP; };
    const soil = (x, y) => { if (!inMap(x, y)) return -1; const g = W.ground[ti(x, y)]; return g === G.GRASS || g === G.FOREST || g === G.MARSH || g === G.SAND || g === G.SNOW ? g : -1; };
    for (let y = cy * CH - 1; y <= (cy + 1) * CH; y++) for (let x = cx * CH - 1; x <= (cx + 1) * CH; x++) {
      if (!road(x, y) || !lvZone(x, y)) continue;
      const px = x * TILE, py = y * TILE, h = hash2(x, y, 101), h2 = hash2(x, y, 102), h3 = hash2(x, y, 103), v = vnoise(x * 0.31, y * 0.31, 97);
      const snow = W.biome[ti(x, y)] === B.SNOW, ink = snow ? '70,90,130' : '86,58,30';
      // packed light earth in the middle of the way, darker loose earth in patches
      if (v > 0.55) lvSoft(c, px + 16 + (h - 0.5) * 12, py + 16 + (h2 - 0.5) * 12, 22, 14, 'rgba(255,240,205,.2)', h * 3);
      else if (v < 0.4) lvSoft(c, px + 16 + (h - 0.5) * 12, py + 16 + (h2 - 0.5) * 12, 20, 13, 'rgba(' + ink + ',.14)', h2 * 3);
      // wheel ruts run along the road and carry on from tile to tile
      const ns = road(x, y - 1) && road(x, y + 1), ew = road(x - 1, y) && road(x + 1, y);
      c.lineCap = 'round';
      if (ns && !ew) for (const o of [-6.5, 6.5]) { c.strokeStyle = 'rgba(' + ink + ',.2)'; c.lineWidth = 2.6; c.beginPath(); for (let k = 0; k <= 4; k++) { const yy = py + k * 8, xx = px + 16 + o + Math.sin((y * 4 + k) * 0.55 + o) * 1.6; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); c.strokeStyle = 'rgba(255,244,214,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px + 16 + o - 2.4, py); c.lineTo(px + 16 + o - 2.4, py + 32); c.stroke(); }
      else if (ew && !ns) for (const o of [-6.5, 6.5]) { c.strokeStyle = 'rgba(' + ink + ',.2)'; c.lineWidth = 2.6; c.beginPath(); for (let k = 0; k <= 4; k++) { const xx = px + k * 8, yy = py + 17 + o + Math.sin((x * 4 + k) * 0.55 + o) * 1.6; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); c.strokeStyle = 'rgba(255,244,214,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px, py + 17 + o - 2.4); c.lineTo(px + 32, py + 17 + o - 2.4); c.stroke(); }
      else if (h3 < 0.5) { // open ground: scuffs and footprints going every way
        for (let k = 0; k < 3; k++) { const fx = px + 5 + hash2(x, y, 110 + k) * 22, fy = py + 5 + hash2(x, y, 120 + k) * 22, a = hash2(x, y, 130 + k) * 3.1; c.fillStyle = 'rgba(' + ink + ',.16)'; c.beginPath(); c.ellipse(fx, fy, 3.4, 1.7, a, 0, TAU); c.fill(); }
      }
      // stones: a shadow, a body, a lit top
      const ns_ = h < 0.2 ? 2 : h < 0.7 ? 1 : 0;
      for (let k = 0; k < ns_; k++) { const sx = px + 3 + hash2(x, y, 140 + k) * 26, sy = py + 4 + hash2(x, y, 150 + k) * 24, r = 1.3 + hash2(x, y, 160 + k) * 2.2; ell(c, sx + r * 0.5, sy + r * 0.45, r * 1.1, r * 0.7, 'rgba(60,40,60,.3)'); ell(c, sx, sy, r, r * 0.72, snow ? '#9fb0c9' : '#a89478'); ell(c, sx - r * 0.25, sy - r * 0.25, r * 0.55, r * 0.36, snow ? '#f4f8fd' : '#e9dcc0'); }
      if (h3 > 0.965 && !snow) { ell(c, px + 16, py + 18, 9, 4.5, 'rgba(' + ink + ',.3)'); ell(c, px + 16, py + 18, 7.5, 3.4, 'rgba(120,170,200,.55)'); ell(c, px + 13.5, py + 17, 3, 1, 'rgba(255,255,255,.6)'); } // a puddle now and then
      else if (h3 > 0.86) { line(c, px + 8 + h * 12, py + 9 + h2 * 12, px + 15 + h * 12, py + 12 + h2 * 12, '#7a5a3c', 1.4); line(c, px + 12 + h * 12, py + 10.5 + h2 * 12, px + 14 + h * 12, py + 7.5 + h2 * 12, '#7a5a3c', 1.1); } // a twig
      // edges: a damp darker margin, then the land breaking the straight edge in lumps, then blades growing over it
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const g = soil(x + dx, y + dy); if (g < 0) continue;
        const col = landColor(x + dx, y + dy), ex = px + 16 + dx * 16, ey = py + 16 + dy * 16;
        c.fillStyle = 'rgba(' + ink + ',.2)'; if (dx) c.fillRect(dx > 0 ? px + 25 : px, py, 7.5, TILE + 0.5); else c.fillRect(px, dy > 0 ? py + 25 : py, TILE + 0.5, 7.5);
        for (let k = 0; k < 4; k++) { const t = (k + hash2(x + dx, y + dy, 170 + k + dx * 3 + dy * 7) * 0.8) / 4 - 0.5, r = 3.5 + hash2(x, y, 180 + k + dx + dy * 5) * 4.5; ell(c, ex + (dx ? -dx * (r * 0.3) : t * 32), ey + (dy ? -dy * (r * 0.3) : t * 32), dx ? r * 0.8 : r * 1.25, dx ? r * 1.25 : r * 0.8, col); }
        if (g === G.GRASS || g === G.FOREST || g === G.MARSH) for (let k = 0; k < 5; k++) {
          const t = hash2(x, y, 190 + k + dx * 11 + dy * 13) - 0.5, bx = ex + (dx ? -dx * (2 + hash2(x, y, 200 + k) * 6) : t * 30), by = ey + (dy ? -dy * (2 + hash2(x, y, 200 + k) * 6) : t * 30) + 3, l = 5 + hash2(x, y, 210 + k) * 4;
          const dk = g === G.GRASS ? '#4f9a3a' : g === G.FOREST ? '#22564a' : '#4f6f58', lt = g === G.GRASS ? '#b9e060' : g === G.FOREST ? '#5fa878' : '#b5cf9a';
          for (let m = -1; m <= 1; m++) { c.fillStyle = m < 0 ? lt : dk; c.beginPath(); c.moveTo(bx + m * 1.7 - 1.1, by); c.lineTo(bx + m * 2.6, by - l + Math.abs(m) * 1.5); c.lineTo(bx + m * 1.7 + 1.1, by); c.fill(); }
        }
      }
    }
  }
  // the pond under a fall: one smooth pool set into the ground, deepest where the water lands
  for (const [fx, fy] of W.falls || []) {
    const ox = fx * TILE + 16, oy = (fy + 2.62) * TILE, rx = 2.62 * TILE, ry = 1.72 * TILE;
    if (ox + rx < cx * CH * TILE || ox - rx > (cx + 1) * CH * TILE || oy + ry < cy * CH * TILE || oy - ry > (cy + 1) * CH * TILE) continue;
    c.save(); c.beginPath(); c.rect(fx * TILE - 96, (fy + 1) * TILE - 6, 224, 140); c.clip();
    // set into the ground: an even rim of wet earth all the way round, and the bank's shade only on the water inside it
    ell(c, ox, oy, rx + 2.5, ry + 2.5, '#5f8f3a'); ell(c, ox, oy, rx + 1, ry + 1, '#7a6248');
    ell(c, ox, oy, rx, ry, PAL.shallow);
    c.save(); c.beginPath(); c.ellipse(ox, oy, rx, ry, 0, 0, TAU); c.clip();
    lvShade(c, () => { c.beginPath(); c.rect(ox - rx - 4, oy - ry - 4, rx * 2 + 8, ry * 2 + 8); c.ellipse(ox + 5, oy + 6, rx, ry, 0, 0, TAU); c.fill('evenodd'); }, 0.55);
    c.restore();
    const g = c.createRadialGradient(ox, oy - 18, 6, ox, oy - 8, rx * 0.95); g.addColorStop(0, 'rgba(24,92,170,.62)'); g.addColorStop(0.6, 'rgba(40,130,200,.3)'); g.addColorStop(1, 'rgba(40,130,200,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(ox, oy, rx - 3, ry - 3, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(ox, oy, rx - 5, ry - 5, 0, 0.25, 1.9); c.stroke();
    c.restore();
  }
  lvShade(c, () => {
    c.beginPath();
    for (let y = cy * CH - 2; y < (cy + 1) * CH + 1; y++) for (let x = cx * CH - 3; x < (cx + 1) * CH + 1; x++) {
      if (!inMap(x, y)) continue;
      const o = W.obj[ti(x, y)], bx = x * TILE + 16, by = y * TILE + 27;
      if (inMap(x + 1, y) && (W.ground[ti(x + 1, y)] === G.SHALLOW || W.ground[ti(x + 1, y)] === G.DEEP)) continue; // no shadow laid on water beside a bank
      if (o === O.TREE || o === O.MANGROVE) { c.moveTo(bx + 32, by + 6); c.ellipse(bx + 13, by + 4, 19, 8.5, 0.24, 0, TAU); }
      else if (o === O.PINE || o === O.SNOWPINE) { c.moveTo(bx - 4, by); c.lineTo(bx + 10, by - 4); c.lineTo(bx + 32, by + 9); c.lineTo(bx + 12, by + 9); c.lineTo(bx - 2, by + 3); c.closePath(); }
      else if (o === O.CACTUS) { c.moveTo(bx - 2, by); c.lineTo(bx + 22, by + 6); c.lineTo(bx + 20, by + 10); c.lineTo(bx - 2, by + 4); c.closePath(); }
    }
    c.fill();
  }, 0.45);
  // blend: short strokes of the colour already there soften every edge without losing the shapes
  c.setTransform(1, 0, 0, 1, 0, 0);
  const Wd = cv.width, img = c.getImageData(0, 0, Wd, Wd).data, nS = Math.round(Wd * Wd * 0.012 * Math.min(1, Perf.quality + 0.2));
  let sd = (cx * 7349 + cy * 9151 + 17) | 0;
  const R = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
  c.lineCap = 'round';
  for (let k = 0; k < nS; k++) {
    const x = Math.floor(R() * Wd), y = Math.floor(R() * Wd), i = (y * Wd + x) * 4, len = 3 + R() * 5, a = -0.6 + (R() - 0.5) * 1.4;
    c.strokeStyle = 'rgba(' + img[i] + ',' + img[i + 1] + ',' + img[i + 2] + ',.6)'; c.lineWidth = 2.5 + R() * 2;
    c.beginPath(); c.moveTo(x - Math.cos(a) * len / 2, y - Math.sin(a) * len / 2); c.lineTo(x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2); c.stroke();
  }
}

/** Last pass over a chunk, after every other painter (turf, stones, village): make height readable again.
    Grass and decoration must never hide where a wall is, so cliff faces and stairs are redrawn on top, every raised edge
    gets a stone kerb, and the low ground beside any wall is darkened so you can see it before you walk into it. */
function lvEdges(cv, cx, cy) {
  if (!W.lv) return;
  const c = cv.getContext('2d');
  c.setTransform(CH_RES, 0, 0, CH_RES, -cx * CH * TILE * CH_RES, -cy * CH * TILE * CH_RES);
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  const walls = typeof RockArt !== 'undefined' && RockArt.walls; // the face (or its stairs, ladder, vine) goes back on top of anything that grew over it
  if (walls) { walls(cv, cx, cy); c.setTransform(CH_RES, 0, 0, CH_RES, -cx * CH * TILE * CH_RES, -cy * CH * TILE * CH_RES); }
  const band = (x0, y0, x1, y1, ax, ay, bx, by, a) => { const g = c.createLinearGradient(ax, ay, bx, by); g.addColorStop(0, 'rgba(26,22,70,' + a + ')'); g.addColorStop(1, 'rgba(26,22,70,0)'); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
  for (let y = cy * CH; y < (cy + 1) * CH; y++) for (let x = cx * CH; x < (cx + 1) * CH; x++) {
    if (!inMap(x, y) || !lvZone(x, y)) continue;
    const i = ti(x, y), L = W.lv[i], f = W.face[i], px = x * TILE, py = y * TILE, R = lvPal(x, y);
    if (f) { if (!walls) lvPaint(c, x, y); continue; }
    const g = W.ground[i]; if (g === G.CLIFF || g === G.ROCK) continue;
    const hN = lvOf(x, y - 1), hS = lvOf(x, y + 1), hW = lvOf(x - 1, y), hE = lvOf(x + 1, y);
    // low ground beside a wall: shade hugging the wall on every side, strongest to the wall's right and below its face
    if (faceAt(x, y - 1) && stepAt(x, y - 1) !== 1) band(px, py, px + 32.5, py + 16, 0, py, 0, py + 16, 0.5);
    if (hS > L && !faceAt(x, y + 1)) band(px, py + 20, px + 32.5, py + 32.5, 0, py + 32.5, 0, py + 20, 0.42); // a wall ahead to the south: its back edge
    if (hW > L || (faceAt(x - 1, y) && L <= lvOf(x - 1, y))) band(px, py, px + 16, py + 32.5, px, 0, px + 16, 0, 0.5);
    if (hE > L && !faceAt(x + 1, y)) band(px + 21, py, px + 32.5, py + 32.5, px + 32.5, 0, px + 21, 0, 0.4);
    if (L <= 0) continue;
    // the top's own edges: a kerb of fitted stone, lit on the north and west, dark on the east
    if (hN < L) { c.fillStyle = R.top; c.fillRect(px, py, 32.5, 5.5); c.fillStyle = R.hi; c.fillRect(px, py, 32.5, 1.6); c.fillStyle = 'rgba(' + R.ink + ',.55)'; c.fillRect(px, py + 5.5, 32.5, 1.5); for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(' + R.ink + ',.35)'; c.fillRect(px + ((k * 12 + (y % 2) * 5 + 3) % 32), py + 1.6, 1, 3.9); } }
    if (hW < L) { c.fillStyle = R.top; c.fillRect(px, py, 5.5, 32.5); c.fillStyle = R.hi; c.fillRect(px, py, 1.8, 32.5); c.fillStyle = 'rgba(' + R.ink + ',.5)'; c.fillRect(px + 5.5, py, 1.4, 32.5); for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(' + R.ink + ',.35)'; c.fillRect(px + 1.8, py + ((k * 12 + (x % 2) * 5 + 4) % 32), 3.7, 1); } }
    if (hE < L && !faceAt(x + 1, y)) { c.fillStyle = R.dark; c.fillRect(px + 26, py, 6.5, 32.5); c.fillStyle = R.deep; c.fillRect(px + 30, py, 2.5, 32.5); c.fillStyle = R.top; c.fillRect(px + 26, py, 1.4, 32.5); for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(' + R.ink + ',.4)'; c.fillRect(px + 27.4, py + ((k * 12 + (x % 2) * 5 + 7) % 32), 2.6, 1); } }
    if (hS < L && faceAt(x, y + 1) && stepAt(x, y + 1) !== 1) { c.fillStyle = 'rgba(255,255,230,.5)'; c.fillRect(px, py + 30.6, 32.5, 1.9); } // the lip above a face catches the light
  }
}

/** Moving water on the falls: streaks down the face, white water and rings where it lands. */
function lvFx(c, tx0, ty0, tx1, ty1, t) {
  lvHopTick(t);
  if (!W.falls) return;
  for (const [x, y] of W.falls) {
    if (x < tx0 - 2 || x > tx1 + 2 || y < ty0 - 3 || y > ty1 + 2) continue;
    const px = x * TILE, py = y * TILE;
    c.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      const sx = px + 6 + k * 3.4 + Math.sin(k * 9.1) * 1.2, ph = (t * (1.5 + (k % 3) * 0.35) + k * 0.37) % 1, yy = py - 2 + ph * 30;
      line(c, sx, yy, sx, Math.min(py + 31, yy + 9), 'rgba(255,255,255,' + (0.75 - ph * 0.3) + ')', 1.8);
    }
    // the lip, where the stream bends over the edge
    c.fillStyle = 'rgba(235,250,255,.9)'; c.beginPath(); c.ellipse(px + 16, py - 1, 12.5, 3.2, 0, 0, TAU); c.fill();
    // where it lands
    for (let k = 0; k < 3; k++) { const ph = (t * 0.5 + k / 3) % 1; c.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - ph)) + ')'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(px + 16, py + 40, 10 + ph * 26, 4 + ph * 10, 0, 0, TAU); c.stroke(); }
    for (let k = 0; k < 7; k++) { const a = t * 3 + k * 1.9, r = 3.2 + Math.sin(a) * 1.4; circ(c, px + 6 + k * 3.4, py + 33 + Math.sin(a * 1.3) * 2.2, r, 'rgba(255,255,255,.92)'); }
    for (let k = 0; k < 4; k++) { const ph = (t * 0.35 + k / 4) % 1; circ(c, px + 8 + k * 6 + Math.sin(k * 5 + t) * 3, py + 30 - ph * 16, 5 + ph * 5, 'rgba(255,255,255,' + (0.22 * (1 - ph)) + ')'); }
  }
}

{
  // desert rocks are sandstone: the same shapes, warmed
  const bs = buildSprites; buildSprites = function () {
    bs(); Spr.bio = {};
    const tint = (col) => { const t = {}; for (const o of [O.ROCK, O.WALL]) t[o] = Spr.obj[o].map((sp) => { const cv = document.createElement('canvas'); cv.width = sp.cv.width; cv.height = sp.cv.height; const c = cv.getContext('2d'); c.drawImage(sp.cv, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height); return { cv, w: sp.w, h: sp.h, ax: sp.ax, ay: sp.ay }; }); return t; };
    Spr.bio[B.SAND] = tint('rgba(226,140,80,.5)'); Spr.bio[B.WET] = Spr.bio[B.DEEP] = tint('rgba(96,130,100,.5)'); Spr.bio[B.SNOW] = tint('rgba(170,195,230,.45)'); Spr.bio[B.COAST] = tint('rgba(190,170,140,.45)'); // sandstone in the desert, mossy stone in the swamp
  };
  // Form shading for creatures and buildings: each is drawn to a small buffer, then lit from the upper left and
  // shaded toward the lower right, so flat shapes read as solid. The buffer keeps the original drawing untouched.
  const bufs = {};
  const lit = (c, cx, cy, R, top, draw) => {
    const m = c.getTransform(), sc = Math.min(3, Math.max(1, m.a)), px = Math.ceil(R * 2 * sc);
    let b = bufs[px]; if (!b) { const cv = document.createElement('canvas'); cv.width = cv.height = px; b = bufs[px] = { cv, c: cv.getContext('2d') }; }
    const o = b.c, x0 = cx - R, y0 = cy - top;
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.clearRect(0, 0, px, px);
    o.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc);
    draw(o);
    o.globalCompositeOperation = 'source-atop'; o.globalAlpha = 1;
    const g = o.createLinearGradient(cx - R * 0.5, cy - top * 0.75, cx + R * 0.45, cy + 4);
    g.addColorStop(0, 'rgba(255,248,214,.2)'); g.addColorStop(0.42, 'rgba(255,248,214,0)'); g.addColorStop(0.6, 'rgba(34,24,84,0)'); g.addColorStop(1, 'rgba(34,24,84,.34)');
    o.fillStyle = g; o.fillRect(x0, y0, R * 2, R * 2);
    o.globalCompositeOperation = 'source-over';
    const ga = c.globalAlpha; c.drawImage(b.cv, x0, y0, R * 2, R * 2); c.globalAlpha = ga;
  };
  const dcr = drawCreature; drawCreature = function (c, e) {
    const d = CREATURES[e.type];
    if (!d || d.boss || e.r > 22 || Perf.quality < 0.8) return dcr(c, e);
    lit(c, e.x, e.y, 56, 84, (o) => dcr(o, e));
  };
  // buildings, villagers and the explorer are now drawn with their own light and shade (art_props.js), so they skip this pass
  // the way out of Hollow Pass is not shown until the prologue is over: during the opening walk it is only a distraction at the edge
  { const dp0 = drawProp; drawProp = function (c, p) { if (p.kind === 'zdoor' && p.need === 'prologue' && !(S && S.flags.prologue)) return; return dp0(c, p); }; }
  // one even base tone per land, so no tile squares show; the soft drifts laid over the chunk give the variety
  landColor = function (x, y) { return PAL.land[W.biome[ti(x, y)]][1]; };
  LV_ZONES[B.PASS] = 1;
  const dg = drawGroundTile; drawGroundTile = function (c, x, y) { dg(c, x, y); if (lvZone(x, y)) lvPaint(c, x, y); };
  const gc = getChunk; getChunk = function (cx, cy) { const fresh = !chunks.has(cx + ',' + cy), cv = gc(cx, cy); if (fresh) { lvFinish(cv, cx, cy); lvEdges(cv, cx, cy); } return cv; };
  const sg = sagaGroundFx; sagaGroundFx = function (c, tx0, ty0, tx1, ty1, t) { sg(c, tx0, ty0, tx1, ty1, t); lvFx(c, tx0, ty0, tx1, ty1, t); };
}
