'use strict';
/* quest_coat.js: the warm cloak. The mountain is too cold, Odo can sew a cloak, and the feathers for it are in a nest at
   the end of Windcut Canyon, behind a crag in the far west corner of the desert.
   Load this file last, just before main.js. It adds to the finished world and never moves anything already in it.
   Parts: 1 layout, 2 rules and saves, 3 the bird, 4 painting the canyon, 5 props and creatures art, 6 the cloak.

   For the mountain: call coldOK() at its one way in. If it is false, call coldRefuse() (calling it every frame is fine). */

const WC = {
  x0: 153, x1: 174, y0: 263, y1: 418, zone: 'windcut', name: 'Windcut Canyon',
  crag: [5.5, 109.6], out: [5.5, 111.2], start: [163.5, 412.9], exit: [163.5, 415.1],
  tree: [163.6, 272.2], bowl: [163.6, 277.4, 9.2, 9.4], fire: [167.2, 300.9],
  // the way through, south to north: x, y, half width
  lanes: [
    [[163.5, 414, 2.3], [163.2, 408.5, 2.7], [158.6, 404.5, 2.5], [157.8, 399.5, 2.3], [163, 396, 2.4], [169.4, 394, 2.7], [170, 388.5, 2.4], [165.5, 385, 2.2], [159, 383, 3], [157.3, 377.5, 2.2], [160.5, 373.5, 2.3], [168, 371.5, 2.8], [170, 365.5, 2.4], [165.5, 361.5, 2.2], [160, 358.5, 2.4], [160, 355, 2.4]],
    [[169, 347, 2.4], [170.2, 341, 2.3], [166, 337.5, 2.3], [159.5, 335.5, 2.9], [157.2, 329.5, 2.2], [161, 325.5, 2.3], [168, 323.5, 2.8], [170, 317.5, 2.3], [165, 314, 2.3], [160, 311, 2.6], [160, 308, 2.4]],
    [[158.5, 300, 2.4], [157.4, 294, 2.2], [161.2, 290.4, 2.2], [163.6, 288, 2.1], [163.6, 285, 2.4]],
    [[169.6, 395, 2], [170.4, 401.2, 1.9]], [[169, 324, 2], [170.6, 329.6, 1.9]], // two dead ends with a chest
  ],
  rooms: [[156, 345, 171, 357], [156, 297, 171, 310]], // the two wide places, each with a ledge across it
  ledges: [[350, 167], [303, 168]], // last row of the high side, and the column of the ladder
  falls: [161.5, 162.5],
  stream: [[159.2, 276.5], [160.4, 281], [163, 285], [163.4, 288.4], [160.8, 290.8], [157.6, 294], [157.8, 298], [161.4, 300.6], [162.5, 303.9], [162.5, 306], [160.4, 310.6], [165, 314.4], [169.4, 317.6], [167.4, 323.2], [161, 325.2], [157.6, 329.6], [159.8, 334.8], [166, 337.2], [169.7, 341], [168, 346.4], [163, 347.6], [161.5, 350.9], [161.5, 353], [160.6, 358.4], [165.5, 361.2], [169.6, 365.6], [167.4, 371], [160.6, 373.2], [157.6, 377.6], [159.8, 383.4], [165.4, 384.8], [169.6, 388.6], [168.8, 393.6], [163, 395.6], [158.2, 399.6], [159.2, 404.6], [163, 408.6], [162.6, 414.4]],
  on: false, shakes: 0, shT: -9, leaf: [], obj: null, orig: null,
};
const wcIn = (px, py) => px >= WC.x0 * TILE && px < (WC.x1 + 1) * TILE && py >= WC.y0 * TILE && py < (WC.y1 + 1) * TILE;
const wcBowl = (px, py, m = 1.1) => ((px / TILE - WC.bowl[0]) / WC.bowl[2]) ** 2 + ((py / TILE - WC.bowl[1]) / WC.bowl[3]) ** 2 < m * m;
const wcT = (py) => clamp((414 - py / TILE) / 128, 0, 1); // 0 in the desert, 1 in the green bowl

// ---------- 1. Layout ----------
ZONES.push({ id: WC.zone, name: WC.name, mouth: WC.crag });
FIRES.windcut = 'Canyon Camp';
{
  const inR = (x, y) => x >= WC.x0 && x <= WC.x1 && y >= WC.y0 && y <= WC.y1;
  const buildCanyon = () => {
    const w = WC.x1 - WC.x0 + 1, h = WC.y1 - WC.y0 + 1;
    WC.orig = { g: new Uint8Array(w * h), b: new Uint8Array(w * h), o: new Uint8Array(w * h) }; // what the dungeon next door shows in this place
    WC.obj = new Uint8Array(w * h);
    const k = (x, y) => (y - WC.y0) * w + x - WC.x0, floor = (x, y) => inR(x, y) && W.ground[ti(x, y)] !== G.CLIFF;
    for (let y = WC.y0; y <= WC.y1; y++) for (let x = WC.x0; x <= WC.x1; x++) { const i = ti(x, y), q = k(x, y); WC.orig.g[q] = W.ground[i]; WC.orig.b[q] = W.biome[i]; WC.orig.o[q] = W.obj[i]; W.ground[i] = G.CLIFF; W.biome[i] = y < 314 ? B.GRASS : B.PASS; W.obj[i] = O.NONE; W.lv[i] = W.face[i] = W.step[i] = 0; }
    const dig = (x, y) => { if (x >= WC.x0 + 2 && x <= WC.x1 - 2 && y >= WC.y0 + 3 && y <= WC.y1 - 2) W.ground[ti(x, y)] = y < 330 ? G.GRASS : G.SAND; };
    for (const ln of WC.lanes) for (let s = 0; s < ln.length - 1; s++) {
      const [ax, ay, ar] = ln[s], [bx, by, br] = ln[s + 1], n = Math.ceil(dist(ax, ay, bx, by) * 3);
      for (let j = 0; j <= n; j++) { const cx = lerp(ax, bx, j / n), cy = lerp(ay, by, j / n), r = lerp(ar, br, j / n); for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) if (dist(x + 0.5, y + 0.5, cx, cy) <= r + (hash2(x, y, 701) - 0.5) * 0.5) dig(x, y); }
    }
    for (const [x0, y0, x1, y1] of WC.rooms) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = Math.min(x - x0, x1 - x) + Math.min(y - y0, y1 - y); if (c > 1) dig(x, y); }
    for (let y = 262; y < 290; y++) for (let x = WC.x0; x <= WC.x1; x++) if (((x + 0.5 - WC.bowl[0]) / WC.bowl[2]) ** 2 + ((y + 0.5 - WC.bowl[1]) / WC.bowl[3]) ** 2 <= 1) dig(x, y);
    // a one-tile spur of rock with floor on both sides reads as a mistake: open it up
    for (let n = 0; n < 2; n++) for (let y = WC.y0 + 4; y < WC.y1 - 2; y++) for (let x = WC.x0 + 3; x < WC.x1 - 2; x++) if (!floor(x, y) && ((floor(x - 1, y) && floor(x + 1, y)) || (floor(x, y - 1) && (floor(x, y + 1) || floor(x, y + 2))))) dig(x, y);
    // heights: the floor climbs north in two steps
    for (let y = WC.y0; y <= WC.y1; y++) for (let x = WC.x0; x <= WC.x1; x++) if (floor(x, y)) W.lv[ti(x, y)] = y <= WC.ledges[1][0] ? 2 : y <= WC.ledges[0][0] ? 1 : 0;
    for (const [ly, lx] of WC.ledges) { for (let x = WC.x0; x <= WC.x1; x++) if (floor(x, ly) && floor(x, ly + 1)) W.face[ti(x, ly + 1)] = 1; W.step[ti(lx, ly + 1)] = 2; }
    for (let y = WC.y0; y <= WC.y1; y++) for (let x = WC.x0; x <= WC.x1; x++) W.reach[ti(x, y)] = 0;

    // --- things ---
    const add = (kind, x, y, o) => { const p = addProp(kind, x, y, o); if (p.r > 0) W.solids.push(p); return p; };
    const solid = (x, y, r) => add('wc_block', x, y, { r });
    for (const [x, y] of [[5, 110], [5, 109], [4, 109], [6, 109], [4, 110], [6, 110]]) W.obj[ti(x, y)] = O.NONE; // the crag's own small footprint
    WC.door = add('zdoor', WC.crag[0], WC.crag[1], { r: 26, act: 'Look', look: 'cliff', crag: 1, wc: 'in', to: WC.start, zone: WC.zone, need: 'coastDone', deny: ['Fallen rock fills the gap from side to side.'], title: 'The split crag', sub: 'Red rock, and a dry stream bed' });
    solid(WC.crag[0] - 1.25, WC.crag[1] - 0.35, 17); solid(WC.crag[0] + 1.25, WC.crag[1] - 0.35, 17);
    add('wc_out', WC.exit[0], WC.exit[1], { r: 0, act: 'Leave' });
    add('campfire', WC.fire[0], WC.fire[1], { r: 12, act: 'Rest', fire: 'windcut', zone: WC.zone }); add('wc_bed', WC.fire[0] + 1.7, WC.fire[1] - 0.3, { r: 9 });
    add('chest', 170.9, 401.9, { r: 10, act: 'Open', reward: { marks: 35, arrows: 6, xp: 20 } });
    add('chest', 171, 330.4, { r: 10, act: 'Open', reward: { echo: 1, marks: 20, xp: 25 } });
    for (const [x, y, w2, v] of [[158, 401.6, 2.75, 0], [157.35, 378.8, 2.65, 1], [157.3, 331.4, 2.6, 2], [163.6, 288.6, 2.55, 3]]) { add('wc_arch', x, y, { w: w2, v }); solid(x - w2, y - 0.1, 12); solid(x + w2, y - 0.1, 12); }
    for (const [x, y, v] of [[160.8, 407, 0], [167.6, 392.9, 1], [161, 384.9, 2], [165.6, 373, 0], [171.4, 366.8, 1], [157.2, 355.2, 2], [170.6, 354.6, 0], [157.6, 346.6, 1], [161.8, 336.6, 4], [157.2, 306.4, 3], [170.4, 308.4, 4], [156.8, 281.6, 3], [170.8, 278.4, 4], [169.2, 284.2, 3]]) add('wc_rock', x, y, { r: 10, v });
    for (const [x, y, v] of [[166, 408.6, 0], [171.4, 390.4, 1], [156.8, 385.2, 0], [170.6, 372.6, 1], [156.4, 352.8, 2], [171.4, 345.6, 2], [157, 337.6, 2], [165.8, 322, 3], [171.6, 319.4, 3], [156.8, 309.2, 3], [170.8, 298.6, 3], [156.6, 297.6, 4], [155.6, 276.4, 4], [171.7, 274.8, 4], [157.4, 271.4, 4], [169.9, 270.9, 4]]) add('wc_shrub', x, y, { r: 7, v });
    for (const [x, y, s, a] of [[156.4, 398.6, 0.5, 0.4], [171.6, 387.4, 0.5, 2.2], [163.6, 384.2, 0.55, 1.1], [159.2, 375.4, 0.6, 2.6], [168.4, 363.2, 0.6, 0.2], [165.4, 354.4, 0.7, 1.9], [160.4, 346.4, 0.7, 0.7], [168.2, 338.8, 0.75, 2.9], [156.6, 332.8, 0.8, 1.4], [163.6, 325.8, 0.85, 0.3], [167.6, 315.4, 0.9, 2.2], [161.2, 299.2, 1, 0.8], [156.8, 293.2, 1, 2.4], [162.6, 290.9, 1.1, 0.2], [159, 284.4, 1.1, 1.7], [168.4, 276.2, 1.15, 2.7]]) add('wc_feather', x, y, { s, a });
    for (const [x, y, v] of [[164.9, 370.2, 0], [162.8, 347.2, 0], [159.4, 328.2, 1], [168.8, 298.2, 1], [157.8, 278.8, 2]]) add('wc_nest', x, y, { v });
    for (const [x, y, v] of [[170.6, 393.2, 0], [159.6, 357.2, 1], [164.4, 338.7, 0], [170.4, 316.4, 1], [160.4, 288.9, 0], [166.4, 283.6, 1]]) add('wc_bones', x, y, { v });
    WC.trunk = add('wc_tree', WC.tree[0], WC.tree[1], { r: 34, act: 'Shake' });
    WC.feathers = [[159.6, 280.4], [167.7, 281.4], [163.3, 283.6]].map(([x, y], n) => add('wc_gfeather', x, y, { n, a: [0.5, 2.5, 1.3][n] }));
    [['tumble', 158.5, 402.6], ['tumble', 165, 395.6], ['skitter', 159.4, 382.6], ['skitter', 161.8, 383.6], ['hog', 168.4, 370.8], ['hog', 165.4, 371.6], ['skitter', 165, 355.4], ['tumble', 159.4, 354.6], ['hog', 158.8, 335.4], ['wisp', 161.6, 334.6], ['toad', 168.6, 322.8], ['toad', 166.4, 324.4], ['wisp', 165.8, 307.6]].forEach(([type, x, y]) => W.spawns.push({ type, x: x * TILE, y: y * TILE }));
    // --- what grows ---
    for (let y = WC.y0; y <= WC.y1; y++) for (let x = WC.x0; x <= WC.x1; x++) {
      const i = ti(x, y), t = wcT(y * TILE), hh = hash2(x, y, 711), n = vnoise(x * 0.42, y * 0.42, 712); if (!floor(x, y) || W.face[i] || W.face[ti(x, y - 1)] || !floor(x, y - 1)) continue;
      if (W.props.some((p) => dist(p.x, p.y, x * TILE + 16, y * TILE + 20) < Math.max(p.r, 12) + 22) || wcStreamD(x * TILE + 16, y * TILE + 22) < 20) continue;
      WC.obj[k(x, y)] = t < 0.5 ? (hh < 0.05 ? O.DRYBUSH : 0) : n > 0.62 - t * 0.06 && hh < 0.62 && dist(x + 0.5, y + 0.5, WC.tree[0], WC.tree[1] + 2) > 3.6 ? O.TALLGRASS : 0;
    }
  };
  const gw = genWorld; genWorld = function () { gw(); WC.on = false; buildCanyon(); WC.paint && WC.paint.reset(); };
}
/** The stream as a smooth line, in pixels. */
const wcStream = (() => { const P0 = WC.stream, out = []; for (let i = 0; i < P0.length - 1; i++) { const a = P0[Math.max(0, i - 1)], b = P0[i], c = P0[i + 1], d = P0[Math.min(P0.length - 1, i + 2)], n = Math.ceil(dist(b[0], b[1], c[0], c[1]) * 4); for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0) * TILE, f(1) * TILE]); } } return out; })();
function wcStreamD(px, py) { let m = 1e9; for (const [x, y] of wcStream) { const d = Math.abs(x - px) + Math.abs(y - py) > 200 ? 200 : dist(x, y, px, py); if (d < m) m = d; } return m; }

// ---------- 2. Rules and saves ----------
TOOLS.cloak = { name: 'Featherdown Cloak', desc: 'Thick down, with great brown feathers over the shoulders. It keeps the mountain cold out.' };
/** True when the explorer may go up the mountain. */
function coldOK() { return !!(S && S.tools && S.tools.cloak); }
const WCold = { t: 0, x0: 0, y0: 0, x1: 0, y1: 0, hist: [], ht: 0, shiver: 0 };
/** The cold turns the explorer back: a shiver, one line, a few steps the way they came. Pass a tile (x, y) to choose where they end up. */
function coldRefuse(tx, ty) {
  if (!S || WCold.t > 0 || Game.dead > 0) return;
  let to = tx === undefined ? null : [tx * TILE, ty * TILE];
  if (!to) for (let i = WCold.hist.length - 1; i >= 0 && !to; i--) if (dist(WCold.hist[i][0], WCold.hist[i][1], P.x, P.y) > 52) to = WCold.hist[i];
  if (!to) to = [P.x - P.fx * 52, P.y - P.fy * 52];
  Object.assign(WCold, { t: 1.5, x0: P.x, y0: P.y, x1: to[0], y1: to[1], shiver: 1.9 });
  P.kx = P.ky = 0; P.state = 'move'; Saga.lock = true; sfx('wcCold');
  toast('The cold cuts straight through your coat.', 3800);
  if (!S.flags.coldSeen) { S.flags.coldSeen = 1; refreshHUD(); saveState(); }
}
{
  const f = () => S.flags;
  SFX.wcCold = () => { noise(0.9, 0.09, 700, 0, 900, 3); for (let i = 0; i < 5; i++) tone(520 + (i % 2) * 40, 0.05, 'triangle', 0.05, -60, 0.15 + i * 0.09); };
  /** Saves from before this quest that had already reached the mountain keep going there. */
  const beenUp = (s) => {
    const q = s.flags, at = (x, y) => x >= 95.5 * TILE && x < 135.5 * TILE && y < 61 * TILE;
    return !!(q.mountSolved || q.mountDone || q.lab3 || q.skyDone || q.stolen || q.won || q.bellSolved || (s.keys && s.keys.mount > 0) || (s.bk && s.bk[3]) || (s.lk && s.lk[3]) || (s.fires && (s.fires.lodge || s.fires.sky)) || s.home === 'lodge' || s.home === 'sky' ||
      ['lab3', 'lab4', 'sky', 'cave5', 'mtunnel', 'mtunnel2'].includes(s.cave) || (!s.cave && at(s.p.x, s.p.y)) || ['mstone', 'bells', 'wden', 'lodge', 'door', 'icecave', 'mball'].some((id) => s.found && s.found[id]) || (typeof MT !== 'undefined' && s.p.y >= MT.zy * TILE && s.p.y < (MT.zy + MT.zh) * TILE) || LANDMARKS.some((l) => s.found[l.id] && l.id !== 'overlook' && at(l.x * TILE, l.y * TILE)));
  };
  const markCrag = () => { if (!LANDMARKS.some((l) => l.id === 'wccrag')) LANDMARKS.push({ id: 'wccrag', name: 'The Split Crag', x: WC.crag[0], y: WC.crag[1], r: 4, sub: 'A gap in the last rock of the desert' }); }; // only on the map once it has been seen
  const as = applyStateToWorld; applyStateToWorld = function () {
    as.apply(this, arguments);
    if (!S.coatV) { if (S.flags.prologue && beenUp(S)) S.tools.cloak = 1; S.coatV = 1; }
    const i = LANDMARKS.findIndex((l) => l.id === 'wccrag'); if (S.found.wccrag) markCrag(); else if (i >= 0) LANDMARKS.splice(i, 1);
    Object.assign(WCold, { t: 0, hist: [], shiver: 0 }); WC.shakes = 0; WC.shT = -9; WC.leaf = []; WC.fall = null; WC.drops = null;
    WC.open = !!S.flags.coastDone; WC.door.act = WC.open ? 'Enter' : 'Look'; WC.door.title = WC.open ? WC.name : 'The split crag';
    if (S.cave === WC.zone && (!wcIn(S.p.x, S.p.y) || !walkable(Math.floor(S.p.x / TILE), Math.floor(S.p.y / TILE)))) { S.p.x = WC.start[0] * TILE; S.p.y = WC.start[1] * TILE; }
  };
  /** The rockfall settles and slides away. Seen only by someone who is standing near it. */
  const openCrag = () => {
    WC.open = true; WC.door.act = 'Enter'; WC.door.title = WC.name;
    const x = WC.door.x, y = WC.door.y; if (dist(P.x, P.y, x, y) > 11 * TILE || P.y > OVER_H * TILE) return;
    WC.fall = Game.time; shake(8); sfx('push'); after(0.5, () => { sfx('bonk'); shake(6); burst(x, y - 6, '#d6a56a', 26, 150, 5, 0.8); }); after(1.1, () => { sfx('bonk'); shake(4); burst(x, y, '#e8c890', 16, 110, 4, 0.8); });
  };
  const us = updateSystems; updateSystems = function (dt) {
    us(dt);
    if (!WC.open && f().coastDone) openCrag();
    if (!S.found.wccrag && P.y < OVER_H * TILE && dist(P.x, P.y, WC.door.x, WC.door.y) < 4 * TILE) markCrag();
    // the cold
    const c = WCold; c.shiver = Math.max(0, c.shiver - dt);
    if (c.t > 0) {
      const a = c.t; c.t -= dt; const k = clamp((1 - c.t) / 0.8, 0, 1), l = dist(c.x0, c.y0, c.x1, c.y1) || 1;
      if (a <= 1 && k < 1) { P.x = lerp(c.x0, c.x1, k); P.y = lerp(c.y0, c.y1, k); P.fx = (c.x0 - c.x1) / l; P.fy = (c.y0 - c.y1) / l; P.moving = true; P.walk += dt * 9; } else P.moving = false;
      if (c.t <= 0) { c.hist = []; Saga.lock = false; }
    } else { c.ht -= dt; const h = c.hist, q = h[h.length - 1]; if (q && dist(q[0], q[1], P.x, P.y) > 90) h.length = 0; if (c.ht <= 0) { c.ht = 0.08; if (!q || dist(q[0], q[1], P.x, P.y) > 5) { h.push([P.x, P.y]); if (h.length > 40) h.shift(); } } }
    WC.tick(dt);
  };
  const sc = sagaCan; sagaCan = function (p) {
    if (p.kind === 'wc_out') return true;
    if (p.kind === 'wc_tree') return !f().eagleGone && !WC.bird() && Game.time - WC.shT > 1.15;
    return sc(p);
  };
  const si = sagaInteract; sagaInteract = function (p) {
    if (p.kind === 'wc_out') { goTo({ to: WC.out, zone: null }); return true; }
    if (p.kind === 'wc_tree') { WC.shake(); return true; }
    return si(p);
  };
  const la = labArea; labArea = function (x, y) { return wcIn(x, y) ? null : la(x, y); }; // the dungeons share these rows of the map, but not this part
  const ch = lvCanHit; lvCanHit = function (ax, ay, bx, by) { // height counts in the canyon too
    if (!wcIn(ax, ay) || !wcIn(bx, by)) return ch(ax, ay, bx, by);
    const h = (x, y) => { const i = ti(Math.floor(x / TILE), Math.floor(y / TILE)); return [W.lv[i], W.lv[i] + (W.face[i] ? 1 : 0)]; }, A = h(ax, ay), Q = h(bx, by); return A[1] >= Q[0] && A[0] <= Q[1];
  };
  // ----- the aim in the Quests list: what is wrong, never where to go -----
  const ob = objective; objective = function () {
    const o = ob(), q = f();
    if (!q.prologue || !q.coastDone || q.mountSolved || !q.reported || !q.overlook || coldOK() || !(q.coldSeen || q.coatTold)) return o;
    if (q.feathers3) return { text: 'Three great feathers, enough for a warm cloak' };
    if (!q.coatTold) return { text: 'The mountain is too cold to climb' };
    const r = { text: 'A warm coat needs great feathers' }; if (S.found.wccrag && P.y < OVER_H * TILE) { r.x = WC.door.x; r.y = WC.door.y; } return r;
  };
  // ----- Odo, who already pads coats and makes everything else the camp wears -----
  const tk = talk; talk = function (who) {
    const q = f(), O2 = 'Odo the Tinker';
    if (who !== 'odo' || !q.metOdo || !q.coastDone || coldOK()) return tk(who);
    if (q.feathers3) return say(O2, ['Let me see those. Each one is as long as my arm!', 'Sit down by the fire. This will take a lot of stitches.'], () => {
      Saga.lock = true; fade(true); sfx('rest');
      after(1.7, () => { fade(false); after(0.5, () => { Saga.lock = false; say(O2, ['There. Down on the inside, feathers over the shoulders.', 'It is the warmest thing I have ever made. Try it on.'], () => { S.tools.cloak = 1; gainXP(40, P.x, P.y); itemGet(TOOLS.cloak.name, 'It keeps the mountain cold out.', 'cloak'); refreshHUD(); saveState(); }); }); });
    });
    if (!q.coatTold) return say(O2, (q.coldSeen ? ['You are shaking! Did the mountain turn you back?', 'I have padded a lot of coats, but none of them would be warm enough up there.'] : ['So the mountain road is open. That is a cold place. The coldest there is.', 'I have padded a lot of coats, but none of them would be warm enough up there.']).concat(
      ['For that you need down feathers from a great bird. I have only heard of one. People say it nests past the far west of the desert.', 'I have never seen it, and I never met anyone who has. But if you find feathers like that, I can sew.']), () => { q.coatTold = 1; refreshHUD(); saveState(); });
    WC.odo = (WC.odo || 0) + 1; if (WC.odo % 2) return say(O2, ['A great bird, past the far west of the desert. That is all I ever heard about it.'], openWorkshop);
    return tk(who);
  };
}

// ---------- 3. The tree and the bird ----------
CREATURES.greateagle = { dmg: 1.5, name: 'The Great Eagle', r: 25, hp: 140, xp: 0, boss: true, fly: true, minor: true, note: '' }; // minor: no journal entry and no regional toughness, both are set by hand here
Object.assign(SFX, {
  wcScreech: () => { tone(1150, 0.55, 'sawtooth', 0.09, -560, 0, 0.5); tone(1720, 0.4, 'square', 0.035, -820, 0.02, 0.4); noise(0.45, 0.05, 2600, 0, -1200, 3); },
  wcCry: () => { tone(1500, 0.7, 'sawtooth', 0.05, -700, 0, 0.7); tone(1480, 0.8, 'triangle', 0.05, -760, 0.5, 0.8); },
  wcFlap: () => noise(0.16, 0.12, 320, 0, 260, 1.4),
  wcGust: () => { noise(1, 0.16, 420, 0, 900, 1.2); noise(0.8, 0.08, 1500, 0.1, 700, 2); },
  wcRattle: () => { for (let i = 0; i < 6; i++) noise(0.07, 0.09, 2600 + (i % 3) * 700, i * 0.07, -900, 1.5); noise(0.4, 0.09, 260, 0, 60, 2); },
});
{
  const CX = WC.bowl[0] * TILE, CY = 279.2 * TILE, TX = WC.tree[0] * TILE, TY = WC.tree[1] * TILE;
  WC.nestAt = [TX + 8, TY + 6, 206]; // where it sits: ground point and height
  WC.bird = () => creatures.find((c) => c.type === 'greateagle' && !c.dead);
  const phase = (c) => (c.hp > c.maxHp * 0.66 ? 1 : c.hp > c.maxHp * 0.33 ? 2 : 3);
  const SEQ = { 1: ['dive', 'pounce', 'dive', 'gust'], 2: ['pounce', 'dive', 'dive', 'gust'], 3: ['gust', 'dive', 'pounce'] }; // what it does next, in order; gust = land and beat its wings
  const inside = (x, y, m = 0.9) => { const a = (x / TILE - WC.bowl[0]) / WC.bowl[2], b = (y / TILE - WC.bowl[1]) / WC.bowl[3], l = Math.hypot(a, b); if (l > m) { x = (WC.bowl[0] + a / l * m * WC.bowl[2]) * TILE; y = (WC.bowl[1] + b / l * m * WC.bowl[3]) * TILE; } const d = dist(x, y, TX, TY); if (d < 66) { const u = d || 1; x = TX + (x - TX) / u * 66; y = TY + Math.abs(y - TY) / u * 66 + (d < 1 ? 66 : 0); } return [x, y]; };
  const to = (c, state, t) => { c.state = state; c.t = c.T = t; c.k = 0; };
  const fly = (c, x, y, sp, dt) => { const d = dist(c.x, c.y, x, y) || 1, s = Math.min(d, sp * dt); c.x += (x - c.x) / d * s; c.y += (y - c.y) / d * s; c.head = c.head === undefined ? 0 : c.head + clamp(angDiff(Math.atan2(y - c.y, x - c.x), c.head), -7 * dt, 7 * dt); };
  const rise = (c, h, sp, dt) => { c.air += clamp(h - c.air, -sp * dt, sp * dt); };
  const dust = (x, y, n = 10) => burst(x, y, 'rgba(206,196,140,.9)', n, 120, 4, 0.5);

  /** One pull at the trunk. The third brings it out. */
  WC.shake = () => {
    WC.shakes++; WC.shT = Game.time; sfx('wcRattle'); shake(3 + WC.shakes * 1.5); P.fx = Math.abs(TX - P.x) > 12 ? Math.sign(TX - P.x) : 0; P.fy = P.fx ? 0 : -1;
    Saga.lock = true; after(0.75, () => { if (!Game.cine) Saga.lock = false; });
    for (let i = 0; i < 26 + WC.shakes * 8; i++) WC.leaf.push({ x: TX + rand(-150, 150), y: TY + rand(-20, 74), h: rand(90, 230), v: rand(26, 58), w: rand(9), s: rand(2.4, 4.4), c: Math.floor(rand(5)), a: -rand(0, 0.6), k: 0 });
    for (let i = 0; i < 5; i++) WC.leaf.push({ x: TX + rand(-60, 70), y: TY + rand(26, 60), h: rand(150, 215), v: rand(120, 170), w: rand(9), s: rand(7, 12), c: 0, a: -rand(0, 0.25), k: 1 });
    if (WC.shakes === 2) after(0.55, () => sfx('wcCry'));
    if (WC.shakes >= 3) after(0.6, burstOut);
  };
  const burstOut = () => {
    if (WC.bird() || S.flags.eagleGone || !wcBowl(P.x, P.y)) { WC.shakes = 0; Saga.lock = false; return; }
    const c = makeCreature('greateagle', WC.nestAt[0], WC.nestAt[1]); c.hx = CX; c.hy = CY; c.air = WC.nestAt[2]; c.r = -60; c.head = Math.PI / 2; c.seen = false; c.n = 0; to(c, 'burst', 1.7); creatures.push(c);
    Saga.lock = false; Game.cine = { t: 1.7, at: 0, x: TX, y: TY - 120 }; sfx('wcScreech'); sfx('roar'); shake(9);
    for (let i = 0; i < 34; i++) WC.leaf.push({ x: WC.nestAt[0] + rand(-46, 46), y: WC.nestAt[1] + rand(0, 26), h: WC.nestAt[2] + rand(-14, 24), v: rand(40, 150), vx: rand(-90, 90), w: rand(9), s: i % 3 ? rand(6, 12) : rand(3, 5), c: Math.floor(rand(5)), a: 0, k: i % 3 ? 1 : 0 });
    banner(CREATURES.greateagle.name, 'It is not pleased', 2200);
  };

  const strikeHit = (c, x, y, r, push) => { if (dist(x, y, P.x, P.y) > r || !hurtPlayer(dmgOf(c), x, y)) return false; if (push) { P.kx = push[0]; P.ky = push[1]; } return true; };
  const next = (c) => { // choose the next pass
    const p = phase(c), q = SEQ[p]; c.act = q[c.n++ % q.length]; c.more = c.act === 'dive' ? p - 1 : 0;
    if (c.act === 'dive') aim(c); else { to(c, 'hover', p === 1 ? 1.15 : 1); sfx('wcFlap'); }
  };
  const aim = (c) => { to(c, 'aim', [0, 0.95, 0.85, 0.75][phase(c)] - (c.again ? 0.12 : 0)); c.sx = c.x; c.sy = c.y; c.hit = 0; sfx('wcScreech'); };
  AI.greateagle = (c, dt, d, dx, dy) => {
    const p = phase(c); c.kx = c.ky = 0; c.t -= dt; c.k = clamp(1 - c.t / c.T, 0, 1); c.moving = false; c.dx = dx || c.dx;
    if (c.hp <= 0.02 && !['stagger', 'lift', 'away'].includes(c.state)) { // beaten, not killed
      S.flags.eagleGone = 1; WC.drops = [-1, -1, -1]; to(c, 'stagger', 1.5); c.hp = 0.01; c.air = 0; shots = shots.filter((s) => s.friendly); sfx('wcCry'); shake(5); dust(c.x, c.y, 14); saveState();
    }
    // walking out of the bowl ends it: the bird goes back to its nest and forgets
    if (!['stagger', 'lift', 'away', 'home', 'burst'].includes(c.state)) { c.gone = wcBowl(P.x, P.y, 1.14) ? 0 : (c.gone || 0) + dt; if (c.gone > 0.5) { to(c, 'home', 3); shots = shots.filter((s) => s.friendly); } }
    c.r = ['land', 'flap', 'gust', 'skid'].includes(c.state) ? 25 : -60; // nothing reaches it in the air
    const flap = (n) => { c.fl = (c.fl || 0) + dt * n; if (c.fl > 1) { c.fl = 0; sfx('wcFlap'); } };
    switch (c.state) {
      case 'burst': if (c.k < 0.3) c.air += 90 * dt; else { fly(c, CX, CY - 30, 150, dt); rise(c, 130, 60, dt); } flap(3); if (c.t <= 0) { to(c, 'circle', 1.5); c.a = Math.atan2(c.y - CY, c.x - CX); } break;
      case 'circle': {
        c.a = (c.a || 0) + (p === 3 ? 1.35 : 1.75) * dt * c.side; const x = CX + Math.cos(c.a) * 165, y = CY + 8 + Math.sin(c.a) * 112; fly(c, x, y, 330, dt); rise(c, 118, 170, dt); flap(p === 3 ? 2.6 : 1.4);
        if (c.t <= 0) { c.again = 0; next(c); } break; }
      case 'aim': { // hangs in the air while its shadow line settles on you, then commits
        rise(c, 86, 120, dt); flap(4);
        if (c.k < 0.62) { const u = Math.hypot(P.x - c.x, P.y - c.y) || 1, ux = (P.x - c.x) / u, uy = (P.y - c.y) / u, e = inside(P.x + ux * 150, P.y + uy * 150); c.sx = c.x; c.sy = c.y; c.ex = e[0]; c.ey = e[1]; }
        c.head = Math.atan2(c.ey - c.sy, c.ex - c.sx); if (c.t <= 0) { to(c, 'dive', Math.max(0.42, dist(c.sx, c.sy, c.ex, c.ey) / (p === 3 ? 500 : 540))); sfx('swing'); sfx('wcFlap'); } break; }
      case 'dive': {
        const k = c.k; c.x = lerp(c.sx, c.ex, k); c.y = lerp(c.sy, c.ey, k); c.air = k < 0.42 ? lerp(86, 9, k / 0.42) : 9;
        const ux = Math.cos(c.head), uy = Math.sin(c.head);
        if (!c.hit && c.air < 36 && strikeHit(c, c.x, c.y, 33, [ux * 330, uy * 330])) c.hit = 1;
        if (c.air < 12 && Math.random() < 0.7) parts.push({ x: c.x + rand(-14, 14), y: c.y + 4, vx: -ux * 60, vy: -20, life: 0.4, max: 0.4, color: 'rgba(214,206,150,.8)', size: rand(3, 6) });
        if (c.t <= 0) { if (c.more > 0) { c.more--; c.again = 1; to(c, 'climb', 0.42); } else if (c.hit) to(c, 'climb', 0.7); else { to(c, 'skid', p === 3 ? 2 : 1.6); sfx('bonk'); shake(4); dust(c.x, c.y, 12); c.vx = ux; c.vy = uy; } } break; }
      case 'skid': { c.air = 0; const s = Math.max(0, 1 - c.k * 4) * 170 * dt, e = inside(c.x + c.vx * s, c.y + c.vy * s, 0.94); c.x = e[0]; c.y = e[1]; if (c.t <= 0) lift(c); break; }
      case 'climb': rise(c, 92, 230, dt); { const e = [c.x + Math.cos(c.head) * 90, c.y + Math.sin(c.head) * 90]; const q = wcBowl(...e, 0.95) ? e : [CX, CY]; fly(c, q[0], q[1], 210, dt); } flap(5); if (c.t <= 0) { if (c.again) aim(c); else to(c, 'circle', p === 1 ? 1.9 : 1.5); } break;
      case 'hover': { // over your head: the shadow follows, then stops
        rise(c, 104, 160, dt); flap(4.5); if (c.k < 0.66) { fly(c, P.x, P.y, 300, dt); c.ex = c.x; c.ey = c.y; } const e = inside(c.x, c.y); c.ex = e[0]; c.ey = e[1];
        if (c.t <= 0) { c.sx = c.x; c.sy = c.y; to(c, 'drop', 0.24); sfx('wcScreech'); } break; }
      case 'drop': c.x = lerp(c.sx, c.ex, c.k); c.y = lerp(c.sy, c.ey, c.k); c.air = 104 * (1 - c.k * c.k); if (c.t <= 0) { c.air = 0; sfx('bonk'); shake(7); dust(c.x, c.y, 18); ringFx(c.x, c.y, 50, 'rgba(255,255,255,.7)', 0.3); strikeHit(c, c.x, c.y, 47); c.claw = [c.x, c.y, Game.time]; to(c, 'land', c.act === 'gust' ? 0.65 : [0, 2.1, 2, 2.5][p]); } break;
      case 'land': c.air = 0; c.head = Math.PI / 2; if (c.act === 'gust' && c.t <= 0) { to(c, 'flap', 0.75); sfx('wcScreech'); } else if (c.t <= 0) lift(c); break;
      case 'flap': c.air = 0; c.dx0 = dx; c.dy0 = dy; if (c.t <= 0) { to(c, 'gust', 1.15); c.shot = 0; sfx('wcGust'); shake(4); } break;
      case 'gust': {
        const near = clamp(1.25 - d / 330, 0.35, 1); if (P.state !== 'dodge' && wcBowl(P.x, P.y, 1.3)) moveBody(P, dx * 150 * near * dt, dy * 150 * near * dt, P.r);
        c.fl = (c.fl || 0) + dt * 5; if (c.fl > 1) { c.fl = 0; sfx('wcFlap'); }
        if (p === 3 && c.shot < 2 && c.k > 0.2 + c.shot * 0.4) { c.shot++; const a = Math.atan2(dy, dx); for (let i = -2; i <= 2; i++) atkShot(c, c.x, c.y - 26, a + i * 0.3 + (c.shot - 1) * 0.15, 205, 'feather', { dmg: 1 }); }
        for (let i = 0; i < 2; i++) { const a = Math.atan2(dy, dx) + rand(-0.9, 0.9), r = rand(20, 60); parts.push({ x: c.x + Math.cos(a) * r, y: c.y - 14 + Math.sin(a) * r, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: 0.4, max: 0.4, color: 'rgba(255,255,255,.55)', size: 1.8 }); }
        if (c.t <= 0) { c.act = 'rest'; to(c, 'land', p === 3 ? 2.1 : 1.5); } break; }
      case 'home': fly(c, WC.nestAt[0], WC.nestAt[1], 420, dt); rise(c, WC.nestAt[2], 150, dt); c.hp = Math.min(c.maxHp, c.hp + 90 * dt); if (dist(c.x, c.y, WC.nestAt[0], WC.nestAt[1]) < 8 && c.air > WC.nestAt[2] - 6 || c.t <= 0) { c.dead = true; WC.shakes = 0; } break;
      case 'stagger': if (c.t <= 0) { to(c, 'lift', 3.7); c.a = Math.atan2(c.y - CY, c.x - CX); c.a0 = c.a; sfx('wcFlap'); dust(c.x, c.y, 16); } break;
      case 'lift': { // up, once round the bowl, letting go of three feathers
        c.a = c.a0 + c.k * TAU * 1.02 * c.side; const g = Math.min(1, c.k * 4), x = CX + Math.cos(c.a) * 178, y = CY - 6 + Math.sin(c.a) * 118; fly(c, x, y, 120 + g * 260, dt); rise(c, 60 + c.k * 110, 90, dt); flap(2.2);
        WC.drops.forEach((q, n) => { if (q < 0 && c.k > 0.28 + n * 0.2) { WC.drops[n] = Game.time; WC.feathers[n].from = [c.x, c.y, c.air]; } });
        if (c.t <= 0) { to(c, 'away', 3); sfx('wcCry'); } break; }
      case 'away': fly(c, CX - 420, CY - 900, 330 + c.k * 160, dt); rise(c, 330, 80, dt); flap(1.6); if (c.t <= 0) { c.dead = true; saveState(); } break;
    }
    if (c.dead) c.r = -60;
  };
  const lift = (c) => { to(c, 'climb', 0.75); c.again = 0; c.act = ''; c.head = Math.atan2(CY - c.y, CX - c.x); sfx('wcFlap'); dust(c.x, c.y, 8); };
  // its last breath of fight is not its last breath: whatever hits it can never take it to zero
  const sb = sagaBlock; sagaBlock = function (c, dmg) { if (c.type !== 'greateagle') return sb(c, dmg); if (c.r < 0 || c.hp <= 0.02) return true; if (c.hp - dmg < 0.01) c.hp = dmg + 0.01; return false; };
  const kc = killCreature; killCreature = function (c) { if (c.type === 'greateagle') { c.hp = 0.01; return; } kc(c); };
  // boss_guard.js (three blows in a row and a boss breaks away), when it is there: this one breaks away upward
  if (typeof GUARD !== 'undefined' && typeof bossBreak === 'function') {
    GUARD.stay.greateagle = 1;
    const bb = bossBreak; bossBreak = function (c) { if (c.type === 'greateagle' && c.hp <= 0.02) return; bb(c); if (c.type === 'greateagle' && c.r > 0) lift(c); };
  }
  // the boss bar belongs to the fight only
  const uc = updateCreatures; updateCreatures = function (dt) { uc(dt); const b = WC.bird(); if (b && !Game.boss && !['burst', 'stagger', 'lift', 'away', 'home'].includes(b.state)) Game.boss = b; };

  /** Everything else that ticks in the canyon: falling leaves and the feathers on the ground. */
  WC.tick = (dt) => {
    for (const l of WC.leaf) { l.a += dt; if (l.a < 0 || l.h <= 0) continue; l.h -= l.v * dt; l.x += ((l.vx || 0) + (l.k ? 0 : Math.sin(l.a * 3 + l.w) * 34)) * dt; if (l.vx) l.vx *= Math.pow(0.2, dt); if (l.h <= 0) { l.h = 0; l.a = 0.001; l.down = Game.time; } }
    if (WC.leaf.length) WC.leaf = WC.leaf.filter((l) => !l.down || Game.time - l.down < 6);
    if (!wcIn(P.x, P.y)) { if (WC.shakes || WC.leaf.length) { WC.shakes = 0; WC.leaf = []; } const b = WC.bird(); if (b) { b.dead = true; if (S.flags.eagleGone) WC.drops = null; } return; }
    { const b = WC.bird(); if (b && dist(b.x, b.y, P.x, P.y) > 700) { b.dead = true; WC.shakes = 0; if (S.flags.eagleGone) saveState(); } } // creatures this far off are put to sleep, so it is taken away here
    if (!WC.bird() && !wcBowl(P.x, P.y, 1.2)) WC.shakes = 0;
    if (!S.flags.eagleGone || Game.dead > 0) return;
    const bits = S.feathers || 0;
    WC.feathers.forEach((p, n) => {
      if (bits & (1 << n) || !WC.landed(n) || dist(P.x, P.y, p.x, p.y) > 25) return;
      S.feathers = (S.feathers || 0) | (1 << n); const got = [0, 1, 2].filter((k) => S.feathers & (1 << k)).length;
      burst(p.x, p.y - 6, '#f0c878', 12, 80, 3, 0.6);
      if (got < 3) { sfx('pick'); toast('Great feather, ' + got + ' of 3'); } else { S.flags.feathers3 = 1; itemGet('Three Great Feathers', 'Each one is as long as your arm, with thick down at the root.', 'gfeather'); refreshHUD(); }
      saveState();
    });
  };
  /** Has this feather reached the ground? After a reload they simply lie there. */
  WC.landed = (n) => { const b = WC.bird(); if (b && (!WC.drops || WC.drops[n] < 0)) return false; return !WC.drops || Game.time - WC.drops[n] > 2.6 || WC.drops[n] < 0; };
}

// ---------- 4. Painting the canyon ----------
{
  const X0 = 134, Y0 = 257, CW = 44, CHH = 166, Q = 4, w = CW * Q, h = CHH * Q; // the distance field: four cells to a tile, a little wider than the zone
  const isFloor = (x, y) => x >= WC.x0 && x <= WC.x1 && y >= WC.y0 && y <= WC.y1 && W.ground[ti(x, y)] !== G.CLIFF;
  let sd = null; const cache = new Map();
  const field = () => { // signed distance to the canyon wall in pixels: above 0 in the rock, below 0 on the floor
    const big = 1e4, a = new Float32Array(w * h), b = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const fl = isFloor(X0 + (i >> 2), Y0 + (j >> 2)); a[j * w + i] = fl ? 0 : big; b[j * w + i] = fl ? big : 0; }
    for (const d of [a, b]) {
      const rl = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c; };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) rl(i, i - 1, 8); if (y) { rl(i, i - w, 8); if (x) rl(i, i - w - 1, 11.3); if (x < w - 1) rl(i, i - w + 1, 11.3); } }
      for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) rl(i, i + 1, 8); if (y < h - 1) { rl(i, i + w, 8); if (x) rl(i, i + w - 1, 11.3); if (x < w - 1) rl(i, i + w + 1, 11.3); } }
    }
    let s = new Float32Array(w * h); for (let i = 0; i < s.length; i++) s[i] = a[i] > 0 ? a[i] - 4 : 4 - b[i];
    for (let n = 0; n < 2; n++) { const o = s.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; o[i] = (s[i] * 4 + (s[i - 1] + s[i + 1] + s[i - w] + s[i + w]) * 2 + s[i - w - 1] + s[i - w + 1] + s[i + w - 1] + s[i + w + 1]) / 16; } s = o; }
    sd = s;
  };
  const sdAt = (px, py) => { let u = (px / TILE - X0) * Q - 0.5, v = (py / TILE - Y0) * Q - 0.5; u = u < 0 ? 0 : u > w - 1.01 ? w - 1.01 : u; v = v < 0 ? 0 : v > h - 1.01 ? h - 1.01 : v; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * w + i; return (sd[k] * (1 - a) + sd[k + 1] * a) * (1 - b) + (sd[k + w] * (1 - a) + sd[k + w + 1] * a) * b; };
  // noise that tiles, looked up instead of worked out: this runs for every pixel
  const N = 256, noiseTile = (cells, seed) => { const o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * cells, v = y / N * cells, i = Math.floor(u), j = Math.floor(v), s = (q) => q * q * (3 - 2 * q), a = s(u - i), b = s(v - j), H = (p, q) => hash2(p % cells, q % cells, seed); o[y * N + x] = (H(i, j) * (1 - a) + H(i + 1, j) * a) * (1 - b) + (H(i, j + 1) * (1 - a) + H(i + 1, j + 1) * a) * b; } return o; };
  let A = null, Bn = null, Cn = null, LUT = null;
  const nz = (T, x, y) => T[((y | 0) & 255) * N + ((x | 0) & 255)];
  // colours along the way: desert, dusty rock, first green, the bowl
  const KEYS = [
    { t: 0, fl: [229, 191, 120], fd: [204, 152, 92], cap: [214, 150, 98], hi: [250, 216, 164], md: [198, 122, 78], dk: [142, 74, 56], ink: [70, 30, 40] },
    { t: 0.42, fl: [212, 180, 118], fd: [178, 140, 88], cap: [188, 142, 104], hi: [234, 200, 158], md: [170, 118, 88], dk: [116, 74, 66], ink: [54, 34, 48] },
    { t: 0.72, fl: [160, 170, 88], fd: [116, 128, 68], cap: [142, 134, 108], hi: [212, 208, 168], md: [142, 132, 108], dk: [90, 86, 88], ink: [38, 38, 58] },
    { t: 1, fl: [120, 180, 70], fd: [78, 138, 60], cap: [112, 128, 108], hi: [206, 214, 188], md: [124, 138, 122], dk: [72, 88, 94], ink: [26, 38, 56] },
  ];
  const mixA = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const pal = (t) => { let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++; const a = KEYS[i], b = KEYS[i + 1], k = clamp((t - a.t) / (b.t - a.t), 0, 1), o = {}; for (const q of ['fl', 'fd', 'cap', 'hi', 'md', 'dk', 'ink']) o[q] = mixA(a[q], b[q], k); return o; };
  const css = (a, al) => 'rgba(' + a.map(Math.round).join(',') + ',' + (al === undefined ? 1 : al) + ')';
  WC.pal = pal; WC.css = css;
  const strata = () => { // one stack of rock layers, thick and thin, repeated up the wall
    LUT = new Float32Array(192); let y = 0, k = 0;
    while (y < 192) { const th = 5 + Math.floor(hash2(k, 1, 731) * 13), tone = hash2(k, 2, 731); for (let j = 0; j < th && y < 192; j++, y++) LUT[y] = j === 0 ? 1.42 : j === 1 ? 1.16 : j >= th - 2 ? 0.55 : 0.72 + tone * 0.46; k++; }
  };
  const FH = 74, S2 = 2, PX = CH * TILE, SZ = PX * S2;
  /** The rock and the ground of one chunk, pixel by pixel. */
  const relief = (c, cx, cy) => {
    const M = 92, bx = cx * PX, by = cy * PX, im = c.createImageData(SZ, SZ), D = im.data, H2 = SZ + M * S2, dep = new Float32Array(SZ * H2), pals = [];
    for (let j = 0; j < H2; j++) for (let i = 0; i < SZ; i++) { const x = bx + i / S2, y = by + j / S2; dep[j * SZ + i] = sdAt(x, y) + (nz(A, x * 1.3, y * 1.3) - 0.5) * 11 + (nz(Bn, x * 2, y * 2) - 0.5) * 4; }
    for (let j = 0; j < SZ; j++) pals.push(pal(wcT(by + j / S2)));
    for (let i = 0; i < SZ; i++) {
      let foot = 1e9; const x = bx + i / S2, fhx = FH + (nz(A, x * 0.9, 40) - 0.5) * 26;
      const but = nz(A, x * 1.7, 90) + (nz(Bn, x * 2.2, 17) - 0.5) * 0.5, slope = clamp((nz(A, (x + 3) * 1.7, 90) - nz(A, (x - 3) * 1.7, 90)) * 5.5, -1, 1);
      for (let j = H2 - 1; j >= 0; j--) {
        const d = dep[j * SZ + i]; if (d <= 0) foot = j; if (j >= SZ) continue;
        const y = by + j / S2, P1 = pals[j], o = (j * SZ + i) * 4, n1 = nz(A, x, y), n2 = nz(Bn, x * 2, y * 2), n3 = nz(Cn, x * 2, y * 2); let r, g, b2;
        const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), lface = d <= 0 && inMap(tx, ty) && tx >= WC.x0 && tx <= WC.x1 && W.face[ti(tx, ty)];
        const s = d > 0 ? (foot - j) / S2 : lface ? (ty + 1) * TILE - y : 0, top = lface ? 32 : fhx;
        if ((d > 0 && s < top) || lface) { // a wall that faces us
          const wob = (nz(A, x * 0.55, y * 0.2) - 0.5) * 20 + (n2 - 0.5) * 3, L = LUT[(((y + wob + but * 7) | 0) % 192 + 192) % 192];
          const crack = nz(Cn, x * 3.1, y * 0.32), kk = clamp(0.5 + slope * -0.42 + (L - 0.9) * 0.85 + (n3 - 0.5) * 0.24 - (crack < 0.17 ? 0.3 : 0), 0, 1.25);
          const q = kk < 0.5 ? mixA(P1.dk, P1.md, kk * 2) : mixA(P1.md, P1.hi, Math.min(1, (kk - 0.5) * 1.5)); [r, g, b2] = q;
          const shade = 1 - 0.5 * Math.exp(-s / 9) - 0.1 * (1 - s / top); r *= shade; g *= shade; b2 = b2 * shade + 8 * (1 - shade);
          const e = top - s; if (e < 3.4) { r = lerp(r, P1.hi[0], 0.8); g = lerp(g, P1.hi[1], 0.8); b2 = lerp(b2, P1.hi[2], 0.8); } else if (e < 8) { const z = 1 - 0.36 * (1 - (e - 3.4) / 4.6); r *= z; g *= z; b2 *= z; }
          const wet = wcT(y); if (wet > 0.6 && n1 > 0.72 - wet * 0.1 && e < 30 + n2 * 20) { const z = 0.62 * clamp((n1 - 0.6) * 5, 0, 1); r = lerp(r, 70, z); g = lerp(g, 122, z); b2 = lerp(b2, 58, z); } // moss creeping down from the top
        } else if (d > 0) { // the top of the rock, stepped back in layers like a map of heights
          const hh = d + (n1 - 0.5) * 34, st = hh / 23, f = st - Math.floor(st), lay = Math.floor(st), up = dep[Math.max(0, j - 3) * SZ + Math.max(0, i - 3)] - dep[Math.min(H2 - 1, j + 3) * SZ + Math.min(SZ - 1, i + 3)]; // up > 0: the step faces down and right, away from the light
          const tone = 0.92 + (hash2(lay, 3, 741) - 0.5) * 0.2 + (n2 - 0.5) * 0.1 + (n3 - 0.5) * 0.09; r = P1.cap[0] * tone; g = P1.cap[1] * tone; b2 = P1.cap[2] * tone;
          const edge = f < 0.2 ? 1 - f / 0.2 : 0; if (edge) { const z = clamp(-up / 5, -1, 1); if (z > 0) { const q = P1.hi, m = edge * z * 0.75; r = lerp(r, q[0], m); g = lerp(g, q[1], m); b2 = lerp(b2, q[2], m); } else { const q = P1.dk, m = edge * -z * 0.8; r = lerp(r, q[0], m); g = lerp(g, q[1], m); b2 = lerp(b2, q[2], m); } }
          const gt = wcT(y); if (gt > 0.55 && d > 15 + n2 * 9 && n1 + (n2 - 0.5) * 0.3 > 0.86 - gt * 0.34) { const z = clamp((gt - 0.5) * 1.6, 0, 0.6); r = lerp(r, 88, z); g = lerp(g, 142 + n3 * 24, z); b2 = lerp(b2, 62, z); }
          if (d < 13) { const lit = -up / 5, z = 1 - d / 13, q = lit > 0.1 ? P1.hi : lit < -0.1 ? P1.dk : P1.md; r = lerp(r, q[0], 0.72 * z + 0.12); g = lerp(g, q[1], 0.72 * z + 0.12); b2 = lerp(b2, q[2], 0.72 * z + 0.12); if (d < 1.7) { r *= 0.62; g *= 0.62; b2 *= 0.7; } } // a bare stone rim, so the edge of the path is always clear
          const deep = clamp((d - 30) / 120, 0, 0.62); r = lerp(r, P1.ink[0], deep); g = lerp(g, P1.ink[1], deep); b2 = lerp(b2, P1.ink[2] + 6, deep);
        } else { // the ground
          const v = nz(A, x * 0.45, y * 0.45), m = clamp((v - 0.3) * 1.4 + (n2 - 0.5) * 0.5, 0, 1), lv = inMap(tx, ty) ? W.lv[ti(tx, ty)] : 0; [r, g, b2] = mixA(P1.fd, P1.fl, 0.48 + m * 0.5);
          const grit = 1 + (n3 - 0.5) * 0.12 + lv * 0.012; r *= grit; g *= grit; b2 *= grit;
          const cast = sdAt(x - 15, y - 13) + (n1 - 0.5) * 8, near = Math.exp(d / 7), sh = Math.max(clamp((cast + 9) / 18, 0, 1) * 0.42, near * 0.34); r = lerp(r, P1.ink[0], sh); g = lerp(g, P1.ink[1], sh * 0.96); b2 = lerp(b2, P1.ink[2] + 34, sh * 0.9);
        }
        D[o] = r; D[o + 1] = g; D[o + 2] = b2; D[o + 3] = 255;
      }
    }
    c.putImageData(im, 0, 0);
  };
  const blade = (c, x, y, l, a, col, ww = 1.3) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - ww, y); c.quadraticCurveTo(x - ww * 0.4 + Math.sin(a) * l * 0.4, y - l * 0.6, x + Math.sin(a) * l, y - Math.cos(a) * l); c.quadraticCurveTo(x + ww * 0.6 + Math.sin(a) * l * 0.4, y - l * 0.5, x + ww, y); c.fill(); };
  const tuft = (c, x, y, l, K, n = 5) => { ell(c, x + 2, y + 0.6, l * 0.55, 1.8, 'rgba(30,34,60,.26)'); for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) / n; blade(c, x + u * 6, y + Math.abs(u), l * (1 - Math.abs(u) * 0.7), u * 1.7, K[u < -0.1 ? 2 : k % 2 ? 1 : 0]); } };
  WC.tuft = tuft;
  const GR = [['#a98848', '#c9a65a', '#ecd08a'], ['#7f8a40', '#a5ab54', '#d6d07c'], ['#3f8a38', '#5fae42', '#a9dc5a'], ['#2f7f38', '#4ea33e', '#9fdc54']];
  const stone = (c, x, y, s, P1) => { ell(c, x + s * 0.5, y + s * 0.3, s * 1.15, s * 0.5, css(P1.ink, 0.34)); poly(c, [x - s, y, x - s * 0.7, y - s * 0.62, x, y - s * 0.95, x + s * 0.8, y - s * 0.5, x + s, y + s * 0.05, x + s * 0.2, y + s * 0.25, x - s * 0.6, y + s * 0.2], css(P1.dk)); poly(c, [x - s, y, x - s * 0.7, y - s * 0.62, x, y - s * 0.95, x + s * 0.1, y - s * 0.3, x - s * 0.25, y + s * 0.2, x - s * 0.6, y + s * 0.2], css(P1.md)); poly(c, [x - s * 0.7, y - s * 0.62, x, y - s * 0.95, x + s * 0.8, y - s * 0.5, x + s * 0.1, y - s * 0.3], css(P1.hi)); };
  WC.stone = stone;
  /** The stream bed: cracked mud in the desert, damp in the middle, running water near the bowl. */
  const stream = (c, x0, y0, x1, y1) => {
    const pts = []; wcStream.forEach((p, k) => { if (p[0] > x0 - 40 && p[0] < x1 + 40 && p[1] > y0 - 40 && p[1] < y1 + 40) pts.push([k, p[0], p[1]]); }); if (!pts.length) return;
    c.save(); c.beginPath(); for (let y = Math.floor(y0 / TILE) - 1; y <= y1 / TILE + 1; y++) for (let x = Math.floor(x0 / TILE) - 1; x <= x1 / TILE + 1; x++) if (isFloor(x, y) && !W.face[ti(x, y)]) c.rect(x * TILE - 0.3, y * TILE - 0.3, TILE + 0.6, TILE + 0.6); c.clip();
    const wd = (k) => 11.5 + Math.sin(k * 0.31) * 2.2 + Math.sin(k * 0.83) * 1.2;
    const lay = (off, grow, col) => { for (const [k, x, y] of pts) { c.fillStyle = typeof col === 'function' ? col(y, k) : col; c.beginPath(); c.ellipse(x + off, y + off * 0.8, Math.max(0.5, wd(k) + grow), Math.max(0.5, (wd(k) + grow) * 0.86), 0, 0, TAU); c.fill(); } };
    lay(0, 5.5, (y) => css(pal(wcT(y)).hi)); lay(-1.4, 3.4, (y) => css(mixA(pal(wcT(y)).dk, pal(wcT(y)).ink, 0.2))); lay(0.6, 1.6, (y) => css(mixA(pal(wcT(y)).fl, [150, 116, 96], 0.42)));
    lay(1.6, -2.4, (y) => css(mixA(pal(wcT(y)).fl, [206, 178, 146], 0.62)));
    const wet = (y) => clamp((348 - y / TILE) / 34, 0, 1);
    lay(1, -4, (y) => 'rgba(116,92,82,' + 0.5 * wet(y) + ')');
    for (const [k, x, y] of pts) { const q = wet(y); if (q < 0.14) continue; const r = (wd(k) - 1.5) * (0.24 + q * 0.72); ell(c, x + 0.6, y + 0.6, r + 1.2, r * 0.84 + 0.8, q > 0.5 ? '#3c7f94' : '#5f8f94'); }
    for (const [k, x, y] of pts) { const q = wet(y); if (q < 0.14) continue; const r = (wd(k) - 1.5) * (0.24 + q * 0.72); ell(c, x + 0.4, y + 1, r, r * 0.8, '#58b2c8'); }
    for (const [k, x, y] of pts) { const q = wet(y); if (q < 0.14) continue; const r = (wd(k) - 1.5) * (0.24 + q * 0.72); ell(c, x - r * 0.12, y + 1.6, r * 0.6, r * 0.44, '#86d2dc'); }
    for (const [k, x, y] of pts) { // cracks in the dry mud, pebbles along the banks
      const P1 = pal(wcT(y)), q = wet(y), a = hash2(k, 1, 751), b = hash2(k, 2, 751);
      if (q < 0.3 && k % 2 === 0) { const X = x + (a - 0.5) * 15, Yy = y + (b - 0.5) * 9; for (let j = 0; j < 3; j++) { const an = j * 2.1 + a * 6; line(c, X, Yy, X + Math.cos(an) * 5.5, Yy + Math.sin(an) * 3.6, css(P1.dk, 0.55), 0.9); line(c, X + 0.6, Yy + 0.8, X + Math.cos(an) * 5.5 + 0.6, Yy + Math.sin(an) * 3.6 + 0.8, 'rgba(255,246,220,.4)', 0.6); } }
      if (k % 2) { const sgn = a > 0.5 ? 1 : -1, nx = wcStream[Math.min(wcStream.length - 1, k + 1)], l = dist(nx[0], nx[1], x, y) || 1, ox = -(nx[1] - y) / l, oy = (nx[0] - x) / l, r = wd(k) + 2 + b * 4; stone(c, x + ox * r * sgn, y + oy * r * sgn, 1.5 + b * 2.6, P1); }
      if (q > 0.5 && k % 3 === 0) { const sgn = b > 0.5 ? 1 : -1, r = wd(k) + 6; tuft(c, x + r * sgn, y + 2 + a * 4, 8 + a * 5, GR[3], 4); }
    }
    c.restore();
  };
  const detail = (c, cx, cy) => {
    const x0 = cx * PX, y0 = cy * PX, x1 = x0 + PX, y1 = y0 + PX;
    for (let y = cy * CH - 1; y <= (cy + 1) * CH; y++) for (let x = cx * CH - 1; x <= (cx + 1) * CH; x++) {
      const px = x * TILE, py = y * TILE, t = wcT(py), P1 = pal(t), H = (n) => hash2(x * 7 + n, y * 5, 761); if (!isFloor(x, y) || W.face[ti(x, y)]) continue;
      const open = sdAt(px + 16, py + 16) < -17;
      if (t < 0.55) { // sand: ripples, pebbles, splits in the ground
        if (H(1) < 0.55 && open) for (let k = 0; k < 3; k++) { const X = px + H(k + 10) * 22, Yy = py + 6 + H(k + 14) * 22, l = 7 + H(k + 18) * 11; c.lineCap = 'round'; c.lineWidth = 1.1; c.strokeStyle = css(P1.fd, 0.55); c.beginPath(); c.moveTo(X, Yy); c.quadraticCurveTo(X + l * 0.5, Yy - 3.4, X + l, Yy); c.stroke(); c.strokeStyle = 'rgba(255,240,200,.45)'; c.beginPath(); c.moveTo(X, Yy + 1.2); c.quadraticCurveTo(X + l * 0.5, Yy - 2.2, X + l, Yy + 1.2); c.stroke(); }
        if (H(2) < 0.18 && open) { const X = px + 8, Yy = py + 10 + H(3) * 12; let a = Yy, b = X; for (let k = 0; k < 4; k++) { const X2 = b + 4 + H(k + 22) * 4, Y2 = a + (H(k + 26) - 0.5) * 9; line(c, b, a, X2, Y2, css(P1.dk, 0.6), 1.5 - k * 0.2); line(c, b, a + 1.2, X2, Y2 + 1.2, 'rgba(255,240,205,.5)', 0.7); if (k === 1) line(c, X2, Y2, X2 + 3, Y2 + 6, css(P1.dk, 0.5), 0.9); b = X2; a = Y2; } }
      }
      for (let k = 0; k < 3; k++) if (H(k + 30) < 0.4) stone(c, px + H(k + 33) * 32, py + H(k + 36) * 32, 1.1 + H(k + 39) * H(k + 42) * 4.6, P1);
      // grass: a few dry blades at first, a thick turf at the end
      const kind = t < 0.36 ? 0 : t < 0.62 ? 1 : t < 0.8 ? 2 : 3, n = t < 0.36 ? (H(50) < 0.13 ? 1 : 0) : Math.round((t - 0.3) * 11 * (0.5 + vnoise(x * 0.5, y * 0.5, 762)));
      const spots = []; for (let k = 0; k < n; k++) spots.push([px + H(k + 60) * 32, py + 4 + H(k + 80) * 30, H(k + 100)]); spots.sort((a, b) => a[1] - b[1]);
      for (const [X, Yy, a] of spots) { if (wcStreamD(X, Yy) < 14) continue; tuft(c, X, Yy, 4.5 + a * (kind === 3 ? 6 : 5), GR[kind], 3 + (a > 0.6 ? 2 : 0)); }
      if (t > 0.6) { for (let k = 0; k < 2; k++) if (H(k + 120) < 0.12 + (t - 0.6) * 0.3) { const X = px + H(k + 122) * 28 + 2, Yy = py + H(k + 124) * 26 + 5, col = ['#ffffff', '#ffd84a', '#f6a6cc', '#b9a4f0'][Math.floor(H(k + 126) * 4)]; line(c, X, Yy + 4, X, Yy, '#3f8a38', 0.9); for (let j = 0; j < 5; j++) circ(c, X + Math.cos(j * 1.257) * 1.9, Yy + Math.sin(j * 1.257) * 1.7, 1.15, col); circ(c, X, Yy, 0.95, '#f08a2c'); }
        if (H(130) < 0.3) for (let k = 0; k < 4; k++) ell(c, px + H(k + 131) * 32, py + H(k + 135) * 32, 2.2, 1.4, k % 2 ? 'rgba(170,226,110,.55)' : 'rgba(50,110,50,.4)', H(k + 139) * 3); }
    }
    // along the foot of the walls: rubble in the dry part, ferns and moss in the green part; roots and vines on the face
    for (let px = Math.floor(x0 / 11) * 11; px < x1 + 11; px += 11) for (let ty = cy * CH - 2; ty <= (cy + 1) * CH + 2; ty++) {
      const tx = Math.floor(px / TILE); if (!isFloor(tx, ty) || isFloor(tx, ty - 1)) continue; let y = ty * TILE - 14; while (sdAt(px, y) > 0 && y < ty * TILE + 24) y += 2; const t = wcT(y), P1 = pal(t), a = hash2(px, ty, 771), b = hash2(px, ty, 772);
      if (a < 0.5 - t * 0.2) stone(c, px + b * 7, y + 5 + b * 7, 2.4 + a * 7, P1);
      if (t > 0.5 && b < t * 0.7) { const X = px, Yy = y + 5; for (let k = -2; k <= 2; k++) { c.strokeStyle = k < 0 ? '#8fd04e' : '#3c8a3c'; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Yy); c.quadraticCurveTo(X + k * 3.4, Yy - 9 - a * 4, X + k * 6, Yy - 5 + Math.abs(k)); c.stroke(); for (let j = 1; j < 4; j++) line(c, X + k * j * 1.6, Yy - 3 * j + Math.abs(k), X + k * j * 1.6 + 1.6, Yy - 3 * j + 2.2 + Math.abs(k), k < 0 ? '#a9dc5a' : '#4ea33e', 1); } }
      if (t > 0.45 && a > 0.72) { const top = y - 66 + b * 14, len = 22 + b * 34; c.strokeStyle = '#2f6a36'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(px, top); c.quadraticCurveTo(px + 5, top + len * 0.5, px - 1 + b * 4, top + len); c.stroke(); for (let k = 0; k < len / 5; k++) { const v = k * 5, u = Math.sin(v / len * Math.PI) * 4; ell(c, px + u + (k % 2 ? 3 : -3), top + v, 3, 1.9, k % 2 ? '#3f8f3f' : '#8fd04e', k % 2 ? 0.6 : -0.6); } }
      else if (t < 0.5 && a > 0.9) { const top = y - 60; line(c, px, top, px + 3, top + 14, css(P1.ink, 0.7), 1.6); line(c, px + 3, top + 14, px - 1, top + 27, css(P1.ink, 0.6), 1.2); line(c, px + 3, top + 14, px + 8, top + 22, css(P1.ink, 0.5), 1); line(c, px + 1.4, top, px + 4.4, top + 14, css(P1.hi, 0.6), 0.8); }
      else if (a > 0.62 && a < 0.66) { const X = px, Yy = y - 34; for (let k = 0; k < 3; k++) { line(c, X + k * 5, Yy, X + k * 5 + 4, Yy + 19, css(P1.ink, 0.75), 2); line(c, X + k * 5 + 1.3, Yy + 0.6, X + k * 5 + 5.3, Yy + 19, css(P1.hi, 0.7), 0.9); } } // old talon marks
    }
    // scrub and loose stones on top of the rock
    for (let y = cy * CH - 1; y <= (cy + 1) * CH + 1; y++) for (let x = cx * CH - 1; x <= (cx + 1) * CH; x++) {
      const px = x * TILE + hash2(x, y, 781) * 24, py = y * TILE + hash2(x, y, 782) * 24, d = sdAt(px, py), below = sdAt(px, py + 84), a = hash2(x, y, 783); if (d < 16 || d > 110 || below < 6) continue; const t = wcT(py), P1 = pal(t), s = 4 + hash2(x, y, 784) * 7;
      if (a < 0.24) { stone(c, px, py, s, P1); if (a < 0.1) stone(c, px + s * 1.2, py + 3, s * 0.5, P1); } else if (a < 0.24 + t * 0.4) { for (let k = 0; k < 7; k++) { const r = 3.6 + hash2(x + k, y, 785) * 3, X = px + Math.cos(k * 0.9) * 7, Yy = py + Math.sin(k * 0.9) * 4; ell(c, X + 1.4, Yy + 2, r, r * 0.8, '#1f4f3a'); } for (let k = 0; k < 7; k++) { const r = 3 + hash2(x + k, y, 785) * 2.6, X = px + Math.cos(k * 0.9) * 7, Yy = py + Math.sin(k * 0.9) * 4; ell(c, X, Yy, r, r * 0.76, t > 0.7 ? '#3f8f3f' : '#7f8a40'); ell(c, X - 1.1, Yy - 1.1, r * 0.5, r * 0.36, t > 0.7 ? '#98d850' : '#c4c060'); } } else if (a > 0.86) tuft(c, px, py, 8, GR[t < 0.36 ? 0 : t < 0.62 ? 1 : 3]);
    }
  };
  const ledges = (c, cx, cy) => { // the ladders, the dry fall and the running one
    WC.ledges.forEach(([ly, lx], n) => {
      const Y = (ly + 1) * TILE; if (Y > (cy + 1) * PX + 60 || Y < cy * PX - 90) return; const P1 = pal(wcT(Y)), fx = WC.falls[n] * TILE + 0.5;
      for (let x = WC.x0; x <= WC.x1; x++) { if (!W.face[ti(x, ly + 1)]) continue; const px = x * TILE; // a worn stone lip along the edge
        c.fillStyle = css(P1.hi); c.beginPath(); c.moveTo(px - 0.5, Y - 3); for (let k = 0; k <= 4; k++) c.lineTo(px + k * 8.1, Y + 1.5 + hash2(x * 4 + k, ly, 791) * 4.5); c.lineTo(px + 32.5, Y - 3); c.fill();
        for (let k = 0; k < 3; k++) stone(c, px + hash2(x, k, 792) * 30, Y + 34 + hash2(x, k, 793) * 9, 2 + hash2(x, k, 794) * 4, P1); if (n) for (let k = 0; k < 3; k++) tuft(c, px + 5 + k * 10, Y + 2, 6, GR[2], 4); }
      if (!n) { for (const [d, wq, col] of [[0, 13, css(P1.dk, 0.6)], [-1, 9, 'rgba(236,214,180,.55)'], [2, 3.4, css(P1.ink, 0.35)]]) { c.fillStyle = col; c.beginPath(); c.moveTo(fx - wq + d, Y - 3); c.quadraticCurveTo(fx - wq * 0.7 + d, Y + 16, fx - wq * 1.1 + d, Y + 36); c.lineTo(fx + wq * 1.1 + d, Y + 36); c.quadraticCurveTo(fx + wq * 0.7 + d, Y + 16, fx + wq + d, Y - 3); c.fill(); } } // smooth pale rock where water used to fall
      else { ell(c, fx, Y + 46, 34, 17, css(P1.dk)); ell(c, fx + 1, Y + 47, 31, 14.5, '#3c7f94'); ell(c, fx + 1, Y + 48, 28, 12, '#58b2c8'); rrect(c, fx - 13, Y - 4, 26, 40, 5, css(P1.ink, 0.8)); rrect(c, fx - 11, Y - 5, 22, 42, 4, '#5fb6d0'); for (let k = 0; k < 5; k++) rrect(c, fx - 10 + k * 4.4, Y - 4, 2, 38 - (k % 2) * 6, 1, k % 2 ? '#c8f0f6' : '#8fd6e4'); for (const s of [-1, 1]) { stone(c, fx + s * 16, Y + 5, 6.5, P1); stone(c, fx + s * 19, Y + 36, 7.5, P1); } }
      const x = lx * TILE + 16; c.fillStyle = css(P1.ink, 0.4); c.fillRect(x - 5, Y + 2, 4, 36); c.fillRect(x + 11, Y + 2, 4, 36);
      for (let k = 0; k < 7; k++) { c.fillStyle = css(P1.ink, 0.4); c.fillRect(x - 6, Y - 3 + k * 5.9, 20, 2.2); rrect(c, x - 9 + (k % 2) * 0.6, Y - 6 + k * 5.9, 18, 3.2, 1, '#9a683c'); c.fillStyle = '#dcab6c'; c.fillRect(x - 8, Y - 6 + k * 5.9, 16, 1.1); }
      for (const s of [-10, 7]) { rrect(c, x + s, Y - 13, 4, 51, 1.6, '#74492e'); c.fillStyle = '#d2a066'; c.fillRect(x + s + 0.4, Y - 12, 1.3, 49); } for (const s of [-8, 9]) for (let k = 0; k < 2; k++) line(c, x + s - 3, Y - 1 + k * 29, x + s + 3, Y - 3 + k * 29, '#f0e2c0', 1.6);
    });
  };
  const bowlArt = (c, cx, cy) => { // the shade of the great tree, with light coming through it
    const X = WC.tree[0] * TILE, Yy = WC.tree[1] * TILE; if (X + 260 < cx * PX || X - 260 > (cx + 1) * PX || Yy + 190 < cy * PX || Yy - 60 > (cy + 1) * PX) return;
    c.save(); c.globalCompositeOperation = 'multiply'; for (let k = 0; k < 54; k++) { const a = hash2(k, 1, 801) * TAU, r = Math.sqrt(hash2(k, 2, 801)), x = X + 34 + Math.cos(a) * r * 158, y = Yy + 34 + Math.sin(a) * r * 66; c.fillStyle = 'rgba(120,140,196,.2)'; c.beginPath(); c.ellipse(x, y, 32 + hash2(k, 3, 801) * 22, 16 + hash2(k, 4, 801) * 9, a, 0, TAU); c.fill(); } c.restore();
    for (let k = 0; k < 46; k++) { const x = X + 30 + (hash2(k, 5, 801) - 0.5) * 290, y = Yy + 36 + (hash2(k, 6, 801) - 0.5) * 100; ell(c, x, y, 3 + hash2(k, 7, 801) * 8, 2 + hash2(k, 8, 801) * 3.4, 'rgba(238,248,150,.2)'); }
    for (let k = 0; k < 90; k++) { const a = hash2(k, 9, 801) * TAU, r = Math.sqrt(hash2(k, 10, 801)), x = X + Math.cos(a) * r * 190, y = Yy + 40 + Math.sin(a) * r * 84; ell(c, x + 0.8, y + 0.9, 3, 1.5, 'rgba(24,50,50,.35)', a); ell(c, x, y, 2.9, 1.5, ['#d8c050', '#a9b848', '#c98a3c', '#7fae3c'][k % 4], a); }
  };
  const chunk = (cx, cy) => {
    const key = cx + ',' + cy, had = cache.get(key); if (had) { cache.delete(key); cache.set(key, had); return had; }
    if (!sd) { field(); A = noiseTile(8, 721); Bn = noiseTile(32, 722); Cn = noiseTile(80, 723); strata(); }
    const cv = document.createElement('canvas'); cv.width = cv.height = SZ; const c = cv.getContext('2d'); relief(c, cx, cy);
    c.setTransform(S2, 0, 0, S2, -cx * PX * S2, -cy * PX * S2); bowlArt(c, cx, cy); stream(c, cx * PX, cy * PX, (cx + 1) * PX, (cy + 1) * PX); detail(c, cx, cy); ledges(c, cx, cy);
    cache.set(key, cv); if (cache.size > 26) cache.delete(cache.keys().next().value); return cv;
  };
  WC.paint = { reset() { sd = null; cache.clear(); }, chunk, cache, sdAt };
  const bs = buildSprites; buildSprites = function () { cache.clear(); WC.spr = {}; bs(); };

  // Seen from outside, this corner of the map still looks like the dungeon next door. Seen from inside, the dungeon is not there.
  const swapIn = (fn) => { const o = WC.orig, ww = WC.x1 - WC.x0 + 1, n = o.g.length, a = new Uint8Array(n), b = new Uint8Array(n); for (let q = 0; q < n; q++) { const i = ti(WC.x0 + q % ww, WC.y0 + Math.floor(q / ww)); a[q] = W.ground[i]; b[q] = W.biome[i]; W.ground[i] = o.g[q]; W.biome[i] = o.b[q]; } try { return fn(); } finally { for (let q = 0; q < n; q++) { const i = ti(WC.x0 + q % ww, WC.y0 + Math.floor(q / ww)); W.ground[i] = a[q]; W.biome[i] = b[q]; } } };
  const gc = getChunk; getChunk = function (cx, cy) {
    if (WC.on) return chunk(cx, cy);
    if (WC.orig && !chunks.has(cx + ',' + cy) && (cx + 1) * CH > WC.x0 && cx * CH <= WC.x1 && (cy + 1) * CH > WC.y0 && cy * CH <= WC.y1) return swapIn(() => gc(cx, cy));
    return gc(cx, cy);
  };
  const stock = (on) => { // grass and brush stand in the canyon only while you are in it, for the same reason
    const ww = WC.x1 - WC.x0 + 1; for (let q = 0; q < WC.obj.length; q++) { const x = WC.x0 + q % ww, y = WC.y0 + Math.floor(q / ww); W.obj[ti(x, y)] = on ? (W.cutT.has(x + ',' + y) ? O.NONE : WC.obj[q]) : O.NONE; }
  };
  let ahead = 0, view0 = 0;
  const rd = render; render = function (dt) {
    const on = Game.mode === 'play' && !!WC.orig && wcIn(P.x, P.y); if (on !== WC.on) { WC.on = on; stock(on); }
    if (!on) { view0 = 0; return rd(dt); }
    // under the tree the view lifts, so the crown and the nest are in it
    const near = !WC.bird() && !S.flags.eagleGone ? clamp(1 - (dist(P.x, P.y, WC.tree[0] * TILE, WC.tree[1] * TILE + 30) - 60) / 170, 0, 1) : 0, want = near * clamp(342 - Game.vh / Game.cam.scale / 2, 0, 142); view0 += (want - view0) * Math.min(1, dt * 2.4);
    const cy = Game.cam.y; Game.cam.y -= view0; try { rd(dt); } finally { Game.cam.y = cy; }
    if (++ahead % 6 === 0) { // paint what is coming into view before it gets there, one piece at a time
      const hw = Game.vw / Game.cam.scale / 2 + 150, hh = Game.vh / Game.cam.scale / 2 + 190, px = Game.cam.x, py = Game.cam.y;
      out: for (let gy = Math.floor(Math.max(WC.y0 * TILE - 60, py - hh) / PX); gy <= Math.floor(Math.min(WC.y1 * TILE + 60, py + hh) / PX); gy++) for (let gx = Math.floor((px - hw) / PX); gx <= Math.floor((px + hw) / PX); gx++) if (gx >= 0 && !cache.has(gx + ',' + gy)) { chunk(gx, gy); break out; }
    }
  };
}

// ---------- 5. Props, the tree and the bird, drawn ----------
{
  WC.spr = {};
  const spr = (k, w, h, ax, ay, fn) => WC.spr[k] || (WC.spr[k] = makeSprite(w, h, ax, ay, fn));
  const put = (c, s, x, y) => c.drawImage(s.cv, x - s.ax, y - s.ay, s.w, s.h);
  const R = (a, b, s = 811) => hash2(a, b, s), pick = (a, n) => a[Math.floor(n * a.length) % a.length];
  const curve = (c, a, b, p, q, x, y, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(p, q, x, y); c.stroke(); };
  /** One feather from its root at (x, y), pointing along a, length l. */
  const feather = (c, x, y, a, l, w, K) => { // K: edge, body, light, tip
    c.save(); c.translate(x, y); c.rotate(a);
    const sh = (g) => { c.beginPath(); c.moveTo(0, -w * 0.3 - g); c.quadraticCurveTo(l * 0.45, -w - g, l * 0.88, -w * 0.62 - g); c.quadraticCurveTo(l + g, -w * 0.1, l * 0.97 + g, w * 0.12); c.quadraticCurveTo(l * 0.6, w * 1.05 + g, 0, w * 0.35 + g); c.closePath(); };
    c.fillStyle = K[0]; sh(0.9); c.fill(); c.fillStyle = K[1]; sh(0); c.fill(); if (K[3]) { c.save(); sh(0); c.clip(); c.fillStyle = K[3]; c.beginPath(); c.moveTo(l * 0.7, -w * 2); c.lineTo(l * 1.2, -w * 2); c.lineTo(l * 1.2, w * 2); c.lineTo(l * 0.76, w * 2); c.fill(); c.restore(); }
    c.fillStyle = K[2]; c.beginPath(); c.moveTo(l * 0.04, -w * 0.2); c.quadraticCurveTo(l * 0.45, -w * 0.84, l * 0.84, -w * 0.5); c.quadraticCurveTo(l * 0.5, -w * 0.3, l * 0.04, 0); c.fill(); c.restore();
  };
  const F = { dark: ['#2a1826', '#5a3a30', '#80563c'], mid: ['#321c26', '#7b4f34', '#a87446'], warm: ['#3c2226', '#a56c38', '#d49a52'], gold: ['#4c2c24', '#d29a44', '#f6cf7c'], tail: ['#2a1826', '#e6dcc6', '#fffaf0', '#3f2a2c'] };
  const bigFeather = (c, s = 1) => { // lying down or in the air: a long quill with down at the root
    c.save(); c.scale(s, s); for (let k = 0; k < 9; k++) { const u = k / 8; curve(c, -20 + u * 7, 0, -22 + u * 6, (k % 2 ? 5 : -5), -25 + u * 7, (k % 2 ? 8 : -8), k % 3 ? '#efe4cd' : '#c9b79c', 1.5); }
    feather(c, -19, 0, 0, 46, 7.4, ['#3a2226', '#8a5a36', '#c08a50', '#3f2a30']); for (let k = 0; k < 7; k++) { const x = -10 + k * 5; line(c, x, 0.4, x + 5, -5 + k * 0.24, 'rgba(60,34,34,.45)', 0.7); line(c, x, 0.4, x + 5, 5.2 - k * 0.3, 'rgba(60,34,34,.55)', 0.7); } line(c, -27, 0.6, 21, 0, '#4c3230', 1.8); line(c, -27, 0.1, 18, -0.4, '#f3e6c6', 0.9); c.restore();
  };
  const twigs = (c, w, h, n, seed, K = ['#5a3c30', '#7c573c', '#a8794e', '#d0a26a']) => { for (let k = 0; k < n; k++) { const u = R(k, 1, seed) * 2 - 1, v = R(k, 2, seed), x = u * w * (1 - v * 0.16), y = -v * h, a = (R(k, 3, seed) - 0.5) * 1.1 + u * 0.35, l = w * (0.2 + R(k, 4, seed) * 0.28); line(c, x - Math.cos(a) * l + 0.8, y - Math.sin(a) * l + 1.2, x + Math.cos(a) * l + 0.8, y + Math.sin(a) * l + 1.2, '#33202a', 2.4); line(c, x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l, pick(K, v * 0.6 + R(k, 5, seed) * 0.4), 1.8); } };

  const ART = {
    wc_block() {},
    wc_out(c, p, x, y, t) { const a = 0.3 + Math.sin(t * 2.2) * 0.08; for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(255,238,190,' + a * (1 - k * 0.28) + ')'; c.beginPath(); c.ellipse(x, y + 6 - k * 4, 46 - k * 9, 17 - k * 4, 0, 0, TAU); c.fill(); } for (let k = 0; k < 2; k++) { const v = y - 4 + ((t * 9 + k * 10) % 20); c.globalAlpha = 0.6; poly(c, [x - 8, v, x, v + 6, x + 8, v, x, v + 3], '#fff4cf'); c.globalAlpha = 1; } },
    wc_rock(c, p, x, y) { const P1 = WC.pal(wcT(y)); put(c, spr('rock' + p.v + Math.round(wcT(y) * 6), 60, 52, 28, 40, (q) => { const s = 13 + p.v * 1.2, K = (a, al) => WC.css(a, al); poly(q, [-s, 2, s * 0.9, 3, s * 1.8, 9, s * 0.8, 11, -s * 0.6, 7], K(P1.ink, 0.32));
      const top = -s * 1.6 - p.v; poly(q, [-s, 3, -s * 1.02, -s * 0.5, -s * 0.5, top * 0.86, s * 0.2, top, s * 0.86, top * 0.6, s * 1.05, -s * 0.1, s * 0.8, 5, -s * 0.5, 6], K(P1.dk)); poly(q, [-s, 3, -s * 1.02, -s * 0.5, -s * 0.5, top * 0.62, s * 0.1, top * 0.5, s * 0.02, 6, -s * 0.5, 6], K(P1.md)); poly(q, [-s * 1.02, -s * 0.5, -s * 0.5, top * 0.86, s * 0.2, top, s * 0.86, top * 0.6, s * 0.1, top * 0.46, -s * 0.5, top * 0.6], K(P1.hi)); for (let k = 0; k < 4; k++) line(q, -s + 1, -2 - k * 5, s * 0.9 - k, -k * 5, K(P1.ink, 0.28), 1.1); line(q, s * 0.1, top * 0.46, s * 0.03, 4, K(P1.ink, 0.4), 1); for (const [a, b, r] of [[-s - 2, 5, 3.4], [s * 0.7, 7, 4.4]]) WC.stone(q, a, b, r, P1); if (wcT(y) > 0.6) for (let k = 0; k < 9; k++) ell(q, -s * 0.6 + R(k, 1) * s * 1.3, top * 0.8 + R(k, 2) * 6, 3.4, 2, k % 2 ? '#4ea33e' : '#98d850'); }), x, y); },
    wc_shrub(c, p, x, y, t) { const v = p.v, sw = Math.sin(t * 1.3 + x) * 0.02; c.save(); c.translate(x, y); c.transform(1, 0, sw, 1, 0, 0); put(c, spr('shrub' + v, 72, 70, 34, 60, (q) => {
      const K = [['#5a3b3a', '#8a7a3c', '#b4a350', '#e2d07a'], ['#5a3b3a', '#7a7a3c', '#a4a44a', '#d8cc74'], ['#4a3a34', '#5f7a3a', '#88a548', '#c6d468'], ['#2a4a34', '#3a7a3c', '#5ca644', '#a4dc58'], ['#1f4a3a', '#2f7a40', '#4ea33e', '#a0de56']][v]; ell(q, 5, 1, 22, 6, 'rgba(30,26,60,.3)');
      if (v < 2) { for (let k = 0; k < 9; k++) { const a = -1.5 + (k - 4) * 0.24, l = 20 + R(k, v) * 14, mx = Math.cos(a) * l * 0.5, my = Math.sin(a) * l * 0.5; curve(q, 0, 0, mx + 2, my, Math.cos(a) * l, Math.sin(a) * l, K[0], 2.2); for (let j = 0; j < 7; j++) { const f = 0.45 + j * 0.09, X = Math.cos(a) * l * f, Yy = Math.sin(a) * l * f; ell(q, X + (j % 2 ? 3 : -3), Yy, 3, 1.4, K[1 + (j + k) % 3], a + (j % 2 ? 0.8 : -0.8)); } } }
      else { line(q, 0, 1, 0, -16, '#5a3b34', 5); line(q, -1, 1, -1, -16, '#94664a', 1.8); const B0 = [[0, -22, 16], [-13, -16, 11], [13, -15, 11], [-6, -32, 10], [8, -30, 9.5]]; for (const [a, b, r] of B0) ell(q, a + 1.6, b + 3, r, r * 0.86, K[0]); for (const [a, b, r] of B0) ell(q, a, b, r * 0.94, r * 0.8, K[1]); for (const [a, b, r] of B0) for (let k = 0; k < 22; k++) { const an = R(k, a + 40) * TAU, rr = Math.sqrt(R(k, b + 60)) * r * 0.92, X = a + Math.cos(an) * rr, Yy = b + Math.sin(an) * rr * 0.86, li = (-Math.cos(an) - Math.sin(an)) * rr / r; ell(q, X, Yy, 2.5, 1.5, K[li > 0.45 ? 3 : li > -0.25 ? 2 : 1], an); } if (v > 2) for (let k = 0; k < 6; k++) circ(q, -12 + R(k, 7) * 24, -30 + R(k, 8) * 18, 1.5, k % 2 ? '#fff' : '#f27a6a'); } }), 0, 0); c.restore(); },
    wc_feather(c, p, x, y) { ell(c, x + 2, y + 2.5, 20 * p.s, 5 * p.s, 'rgba(30,26,60,.25)', p.a * 0.3); c.save(); c.translate(x, y); c.scale(1, 0.72); c.rotate(p.a); const s = spr('bf', 60, 26, 30, 13, (q) => bigFeather(q)); c.scale(p.s, p.s); put(c, s, 0, 0); c.restore(); },
    wc_nest(c, p, x, y) { put(c, spr('nest' + p.v, 70, 44, 35, 30, (q) => { const w = [15, 19, 24][p.v]; ell(q, 4, 3, w * 1.2, 7, 'rgba(30,26,60,.3)'); twigs(q, w, 11, 40, 821 + p.v); ell(q, 0, -10, w * 0.86, 5.4, '#33202a'); ell(q, 0, -9, w * 0.74, 4.2, '#7a5a44'); for (let k = 0; k < 8; k++) ell(q, (R(k, 3) - 0.5) * w * 1.2, -9 + (R(k, 4) - 0.5) * 4, 3, 1.2, '#efe4cd', R(k, 5) * 3); if (p.v < 2) for (const [a, b] of [[-4, 0], [4, -1]]) { ell(q, a, -11 + b, 3.6, 3, '#b9a58a'); ell(q, a - 0.8, -12 + b, 2.6, 2, '#f1e6cf'); } else { poly(q, [-6, -8, -4, -13, -1, -10, 1, -13, 2, -8], '#f1e6cf'); poly(q, [5, -7, 7, -11, 9, -9, 11, -7], '#d9c8a8'); } }), x, y); },
    wc_bones(c, p, x, y) { put(c, spr('bones' + p.v, 60, 36, 28, 22, (q) => { ell(q, 3, 4, 20, 5, 'rgba(30,26,60,.24)'); const b = (x0, y0, x1, y1, w) => { line(q, x0 + 0.8, y0 + 1.2, x1 + 0.8, y1 + 1.2, '#7a6458', w + 1); line(q, x0, y0, x1, y1, '#efe3c8', w); for (const [a, e] of [[x0, y0], [x1, y1]]) { circ(q, a, e, w * 0.8, '#efe3c8'); circ(q, a - 0.5, e - 0.6, w * 0.4, '#fffaf0'); } }; for (let k = 0; k < 5; k++) { curve(q, -10 + k * 5, 3, -13 + k * 5.4, -9, -5 + k * 5, -12 + k, '#7a6458', 2.8); curve(q, -10.6 + k * 5, 2.4, -13.6 + k * 5.4, -9.6, -5.6 + k * 5, -12.6 + k, '#efe3c8', 1.8); } b(-20, 5, -8, 8, 2.6); b(10, 7, 21, 3, 2.4); if (p.v) { ell(q, -18, -2, 6, 5, '#7a6458'); ell(q, -18.6, -3, 5.6, 4.6, '#efe3c8'); circ(q, -20.4, -3, 1.4, '#3a2a34'); circ(q, -16.4, -3, 1.4, '#3a2a34'); } }), x, y); },
    wc_bed(c, p, x, y) { put(c, spr('bed', 64, 44, 32, 30, (q) => { ell(q, 5, 5, 26, 8, 'rgba(24,40,60,.35)'); rrect(q, -24, -13, 46, 19, 7, '#33304e'); rrect(q, -24, -15, 46, 18, 7, '#5a6f9a'); rrect(q, -24, -15, 46, 7, 5, '#7d95bf'); for (let k = 0; k < 4; k++) line(q, -10 + k * 8, -14, -10 + k * 8, 2, '#46587e', 1); rrect(q, -26, -17, 13, 21, 6, '#8d5a3e'); rrect(q, -26, -17, 11, 9, 5, '#c08a58'); for (const a of [-20, 14]) rrect(q, a, -15, 2.4, 18, 0.6, '#4a2f34'); rrect(q, 22, -4, 7, 9, 1.6, '#39415a'); rrect(q, 22, -4, 3, 9, 1.4, '#9fb0c9'); }), x, y); },
    wc_arch(c, p, x, y) { // wind-cut rock across the path: you walk under it
      const P1 = WC.pal(wcT(y)), gt = wcT(y), wd = p.w * TILE, s = spr('arch' + p.v, wd * 2 + 90, 158, wd + 45, 138, (q) => {
        const K = (a, al) => WC.css(a, al), up = [], lo = [], N = 22; for (let k = 0; k <= N; k++) { const u = k / N * 2 - 1, n = R(k, p.v, 831); up.push([u * (wd + 22), -84 - (1 - u * u) * 26 - n * 6 + (Math.abs(u) > 0.93 ? 24 : 0)]); lo.push([u * (wd - 13 + n * 3), -8 - Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6))) * 66 + n * 4]); }
        q.save(); q.beginPath(); q.moveTo(-wd - 25, 7); up.forEach(([a, b]) => q.lineTo(a, b)); q.lineTo(wd + 25, 7); q.lineTo(wd - 13, 9); lo.slice().reverse().forEach(([a, b]) => q.lineTo(a, b)); q.lineTo(-wd + 13, 9); q.closePath(); q.fillStyle = K(P1.md); q.fill(); q.clip();
        for (let k = 0; k < 22; k++) { const b = -118 + k * 6 + R(k, p.v, 832) * 4, h = 2 + R(k, p.v, 833) * 5, tn = R(k, p.v, 834); q.fillStyle = tn > 0.62 ? K(P1.hi, 0.75) : tn < 0.35 ? K(P1.dk, 0.8) : K(P1.md); q.beginPath(); q.moveTo(-wd - 40, b); for (let j = 0; j <= 14; j++) q.lineTo(-wd - 40 + j * (wd + 40) / 7, b + Math.sin(j * 0.9 + k * 0.3 + p.v) * 3); for (let j = 14; j >= 0; j--) q.lineTo(-wd - 40 + j * (wd + 40) / 7, b + h + Math.sin(j * 0.9 + k * 0.3 + p.v) * 3); q.fill(); }
        for (let k = 0; k < 16; k++) { const a = (R(k, 1, 835) * 2 - 1) * (wd + 20), b = -100 + R(k, 2, 835) * 90; line(q, a, b, a + 3, b + 14 + R(k, 3, 835) * 16, K(P1.ink, 0.4), 1.4); line(q, a + 1.4, b, a + 4.2, b + 14, K(P1.hi, 0.35), 0.7); }
        const g = q.createLinearGradient(-wd, 0, wd, 0); g.addColorStop(0, 'rgba(255,240,205,.26)'); g.addColorStop(0.5, 'rgba(255,240,205,0)'); g.addColorStop(1, K(P1.ink, 0.5)); q.fillStyle = g; q.fillRect(-wd - 40, -130, wd * 2 + 80, 150);
        q.strokeStyle = K(P1.ink, 0.6); q.lineWidth = 15; q.beginPath(); q.moveTo(-wd + 10, 8); lo.forEach(([a, b]) => q.lineTo(a, b - 3)); q.lineTo(wd - 10, 8); q.stroke(); q.strokeStyle = K(P1.hi); q.lineWidth = 6; q.beginPath(); up.forEach(([a, b], k) => (k ? q.lineTo(a, b) : q.moveTo(a, b))); q.stroke(); q.restore();
        for (const m of [-1, 1]) { WC.stone(q, m * (wd + 8), 9, 9, P1); WC.stone(q, m * (wd - 8), 11, 5, P1); WC.stone(q, m * (wd + 21), 5, 6, P1); }
        if (gt > 0.5) for (let k = 0; k < 30; k++) { const a = (R(k, 4, 836) * 2 - 1) * wd, n = Math.round((a / (wd + 22) + 1) / 2 * N), b = up[clamp(n, 0, N)][1] + 2 + R(k, 5, 836) * 5; ell(q, a, b, 5.5, 3, k % 3 ? '#4ea33e' : '#9fdc54'); if (k % 5 === 0) for (let j = 0; j < 5; j++) ell(q, a + Math.sin(j) * 2.4, b + 5 + j * 6, 2.8, 1.8, j % 2 ? '#3f8f3f' : '#8fd04e'); } else for (let k = 0; k < 6; k++) WC.tuft(q, (R(k, 6, 836) * 2 - 1) * wd * 0.8, up[11][1] + 6 + Math.abs(k - 3) * 2, 7, ['#a98848', '#c9a65a', '#ecd08a'], 4); });
      const under = Math.abs(P.x - x) < wd + 6 && P.y < y + 2 && P.y > y - 128, al = p.al = lerp(p.al === undefined ? 1 : p.al, under ? 0.42 : 1, 0.16); const ga = c.globalAlpha; c.globalAlpha = ga * al; put(c, s, x, y); c.globalAlpha = ga;
    },
    wc_gfeather(c, p, x, y, t) {
      if (!S || !S.flags.eagleGone || (S.feathers || 0) & (1 << p.n)) return; const at = WC.drops && WC.drops[p.n]; if (WC.drops && at < 0 && WC.bird()) return;
      const k = WC.drops && at >= 0 ? clamp((Game.time - at) / 2.6, 0, 1) : 1, s = spr('bf', 60, 26, 30, 13, (q) => bigFeather(q)); let X = x, Yy = y, h = 0, a = p.a;
      if (k < 1 && p.from) { const e = k * k * (3 - 2 * k); X = lerp(p.from[0], x, e) + Math.sin(k * 12) * 30 * (1 - k); Yy = lerp(p.from[1], y, e); h = p.from[2] * (1 - k); a = p.a + Math.sin(k * 12 + 1) * 0.8 * (1 - k); }
      ell(c, X + 3, Yy + 3, 22 * (1 - h / 400), 5, 'rgba(24,40,50,' + 0.3 * (1 - h / 300) + ')'); if (k >= 1) { const g = 0.5 + Math.sin(t * 3 + p.n) * 0.25; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = g * 0.5; c.drawImage(Spr.glow, X - 34, Yy - 34, 68, 68); c.restore(); }
      c.save(); c.translate(X, Yy - h - (k >= 1 ? 2 : 0)); c.scale(1.15, k < 1 ? 0.95 : 0.8); c.rotate(a); put(c, s, 0, 0); c.restore(); if (k >= 1 && Math.sin(t * 2.4 + p.n * 2) > 0.86) { const q = 3; line(c, X + 12 - q, Yy - 8, X + 12 + q, Yy - 8, '#fff', 1.2); line(c, X + 12, Yy - 8 - q, X + 12, Yy - 8 + q, '#fff', 1.2); }
    },
    wc_tree(c, p, x, y, t) {
      const age = Game.time - WC.shT, k = age < 1.1 ? (1 - age / 1.1) * (0.6 + WC.shakes * 0.25) : 0, j = Math.sin(age * 46) * k, sw = Math.sin(t * 0.8) * 0.006;
      c.save(); c.translate(x, y);
      c.save(); c.transform(1, 0, j * 0.012, 1, 0, 0); put(c, spr('trunk', 190, 210, 95, 184, trunkArt), 0, 0); c.restore();
      const under = P.y < y - 6 && Math.abs(P.x - x) < 150 && P.y > y - 260; p.al = lerp(p.al === undefined ? 1 : p.al, under ? 0.5 : 1, 0.12); c.globalAlpha *= p.al;
      c.transform(1, 0, sw + j * 0.035, 1, j * 3, Math.abs(j) * -1.6); put(c, spr('crownB', 390, 290, 195, 288, crownArt(0)), 0, 0);
      nest(c, 8, -196, t, j); put(c, spr('crownF', 390, 290, 195, 288, crownArt(1)), j * 1.6, 0); c.restore();
    },
  };
  const trunkArt = (q) => {
    ell(q, 14, 5, 74, 15, 'rgba(20,36,50,.42)');
    const root = (a, b, w, d) => { q.fillStyle = d > 0 ? '#4a3038' : '#6a4838'; q.beginPath(); q.moveTo(a * 0.3 - 9, -30); q.quadraticCurveTo(a * 0.55, -8, a, b); q.quadraticCurveTo(a * 0.7, b + w, a * 0.3, 6); q.lineTo(a * 0.3 + 12, -26); q.fill(); curve(q, a * 0.32 - 2, -22, a * 0.58, -7, a * 0.94, b + 0.6, d > 0 ? '#7a5644' : '#b98658', 2.4); };
    root(-72, 3, 9, -1); root(74, 5, 8, 1); root(-46, 13, 8, -1); root(48, 15, 8, 1); root(4, 19, 8, 0);
    q.save(); q.beginPath(); q.moveTo(-36, 6); q.quadraticCurveTo(-24, -30, -25, -70); q.quadraticCurveTo(-28, -104, -66, -140); q.lineTo(-50, -150); q.quadraticCurveTo(-24, -124, -12, -112); q.quadraticCurveTo(-10, -140, -16, -176); q.lineTo(4, -180); q.quadraticCurveTo(6, -140, 12, -112); q.quadraticCurveTo(30, -128, 52, -154); q.lineTo(68, -142); q.quadraticCurveTo(32, -104, 27, -72); q.quadraticCurveTo(24, -30, 40, 7); q.quadraticCurveTo(0, 18, -36, 6); q.closePath(); q.fillStyle = '#6f4a3a'; q.fill(); q.clip();
    const g = q.createLinearGradient(-34, 0, 36, 0); g.addColorStop(0, '#a87650'); g.addColorStop(0.32, '#85593f'); g.addColorStop(0.62, '#5c3c38'); g.addColorStop(1, '#37243a'); q.fillStyle = g; q.fillRect(-90, -190, 180, 210);
    for (let k = 0; k < 120; k++) { const u = R(k, 1, 841) * 2 - 1, y0 = -178 + R(k, 2, 841) * 176, l = 12 + R(k, 3, 841) * 26, b = Math.max(0, (-y0 - 100) / 80), X = u * 32 * (1 + b * u * u); curve(q, X, y0, X + (R(k, 4, 841) - 0.5) * 5, y0 + l * 0.5, X + u * 2.4, y0 + l, u < -0.15 ? pick(['#d29c68', '#5a3a34', '#b98658'], R(k, 5, 841)) : pick(['#3a2632', '#7a5442', '#2e1e30'], R(k, 5, 841)), 1 + R(k, 6, 841) * 1.7); }
    for (const [a, b, r] of [[-6, -62, 6.4], [13, -34, 4.6]]) { ell(q, a, b, r, r * 1.3, '#a07050'); ell(q, a + 0.8, b + 0.8, r * 0.7, r, '#2e1e30'); curve(q, a - r, b + 3, a, b + r * 1.7, a + r, b + 2, '#c08e60', 1.2); }
    for (let k = 0; k < 3; k++) { line(q, -17 + k * 7, -92, -12 + k * 7, -68, '#2e1e30', 2.8); line(q, -15.4 + k * 7, -91, -10.4 + k * 7, -68, '#e0b07c', 1.1); } // it sharpens its talons here
    for (let k = 0; k < 40; k++) { const a = -34 + R(k, 7, 841) * 26, b = 6 - R(k, 8, 841) * 54; ell(q, a, b, 3.6, 2.2, pick(['#3f8f3f', '#6fba42', '#a4dc58'], R(k, 9, 841))); } q.restore();
    for (const a of [-52, -28, 24, 52]) WC.tuft(q, a, 12 + (a % 3), 11, ['#2f7f38', '#4ea33e', '#9fdc54'], 6); for (const [a, b] of [[36, 14], [42, 12], [38, 9]]) { rrect(q, a - 1, b - 4, 2.4, 5, 1, '#f3e6cc'); q.fillStyle = '#d9604a'; q.beginPath(); q.ellipse(a, b - 4, 4, 3, 0, Math.PI, TAU); q.fill(); circ(q, a - 1, b - 5.6, 0.8, '#fff'); }
  };
  const crownArt = (front) => (q) => { // clump behind clump, each one built of its own leaves
    const B0 = []; if (!front) for (let k = 0; k < 64; k++) { const a = R(k, 1, 851) * TAU, r = Math.sqrt(R(k, 2, 851)), X = Math.cos(a) * r * 142, Yy = -164 + Math.sin(a) * r * 78 + Math.abs(X) * 0.1; B0.push([X, Yy, 24 + R(k, 3, 851) * 13]); }
    else for (let k = 0; k < 26; k++) { const u = (k + 0.5) / 26 * 2 - 1, r2 = R(k, 4, 851); B0.push([u * 150 + (r2 - 0.5) * 16, -122 - (1 - u * u) * 8 + (R(k, 5, 851) - 0.5) * 44 - (Math.abs(u) > 0.75 ? 14 : 0), 18 + r2 * 10]); if (k % 2) B0.push([u * 92, -160 + (r2 - 0.5) * 26, 16 + r2 * 9]); }
    B0.sort((a, b) => a[1] - b[1]);
    for (const [X, Yy, r] of B0) {
      const hgt = clamp((-Yy - 90) / 150, 0, 1), lt = clamp(0.5 - X / 330 + (hgt - 0.5) * 0.7, 0, 1);
      ell(q, X + 3, Yy + 6, r * 1.03, r * 0.88, 'rgba(18,48,48,.8)'); ell(q, X, Yy, r, r * 0.84, lt > 0.55 ? '#2f7038' : '#25603a');
      const n = Math.round(r * 3.1); for (let k = 0; k < n; k++) { const a = R(k, X * 3 + 500, 852) * TAU, rr = Math.sqrt(R(k, Yy * 3 + 900, 853)), dx = Math.cos(a) * rr, dy = Math.sin(a) * rr, li = -dx * 0.55 - dy * 0.8 + (lt - 0.5) * 0.9 + (R(k, 9, 854) - 0.5) * 0.5; ell(q, X + dx * r * 1.04, Yy + dy * r * 0.9, 3.7, 1.95, li > 0.85 ? '#d4f07a' : li > 0.5 ? '#a0da50' : li > 0.15 ? '#69b440' : li > -0.25 ? '#418f3c' : li > -0.6 ? '#2d7040' : '#1f5440', a + 0.7); }
    }
    if (front) for (let k = 0; k < 40; k++) { const u = R(k, 6, 855) * 2 - 1, X = u * 150, Yy = -100 + R(k, 7, 855) * 14 - Math.abs(u) * 18; ell(q, X, Yy, 3.4, 1.8, R(k, 8, 855) > 0.5 ? '#2d7040' : '#418f3c', 1.4); }
  };
  const nest = (c, x, y, t, j) => {
    c.save(); c.translate(x + j * 2, y); put(c, spr('nestB', 150, 80, 75, 60, (q) => { ell(q, 0, -20, 50, 15, '#2a1a26'); twigs(q, 52, 30, 60, 861); ell(q, 0, -24, 45, 13, '#241722'); ell(q, 0, -20, 40, 9, '#5a4038'); for (let k = 0; k < 22; k++) ell(q, (R(k, 1, 862) - 0.5) * 68, -21 + (R(k, 2, 862) - 0.5) * 9, 5, 2, k % 3 ? '#d9cbb0' : '#f6efdf', R(k, 3, 862) * 3); }), 0, 0);
    if (S && !S.flags.eagleGone && !WC.bird()) { // the owner, at home: asleep, then not
      const up = WC.shakes >= 2 ? Math.min(1, (Game.time - WC.shT) * 2.4) : 0, br = Math.sin(t * 1.6) * 0.8; c.save(); c.translate(0, -16 - br - up * 9);
      for (let k = -4; k <= 4; k++) feather(c, k * 7, -6 - Math.abs(k) * -0.6, Math.PI / 2 - k * 0.1, 24, 6, Math.abs(k) > 2 ? F.dark : F.mid); for (let k = -3; k <= 3; k++) feather(c, k * 7, -13, Math.PI / 2 - k * 0.12, 18, 5.6, F.warm);
      c.translate(-4 + up * 4, up * -13); head(c, up > 0.5 ? 1 : 0, 0.92, WC.shakes >= 2 ? clamp((P.x - WC.nestAt[0]) / 60, -1, 1) : -0.7); c.restore(); }
    put(c, spr('nestF', 150, 80, 75, 60, (q) => { q.save(); q.beginPath(); q.moveTo(-70, -16); q.quadraticCurveTo(0, 2, 70, -16); q.lineTo(70, 30); q.lineTo(-70, 30); q.clip(); twigs(q, 54, 22, 120, 863); q.restore(); for (const [a, b, r] of [[-46, 2, 0.4], [40, 4, 2.4], [6, 9, 1.2]]) { q.save(); q.translate(a, b); q.rotate(r); bigFeather(q, 0.42); q.restore(); } }), 0, 0); c.restore();
  };

  // ----- the eagle -----
  /** Its head from the front. awake 0..1, look -1..1. */
  const head = (c, awake, s, look = 0, open = 0) => {
    c.save(); c.scale(s, s); for (let k = -5; k <= 5; k++) feather(c, k * 3.2, 4, Math.PI / 2 - k * 0.15, 17, 4.6, F.gold); ell(c, 0, -4.6, 13.2, 12.6, '#4c2c24'); ell(c, 0, -5, 12.2, 11.6, '#c98f40'); ell(c, 0, -11.4, 9.4, 5.6, '#4c2c24'); ell(c, 0, -10.8, 8.8, 5.4, '#d9a24a'); ell(c, -3, -9.4, 7, 5, '#f3cc7a'); for (let k = 0; k < 5; k++) feather(c, -6 + k * 3, -14 + Math.abs(k - 2) * 0.8, Math.PI / 2, 7, 2.2, F.gold);
    const lx = look * 3.4; for (const m of [-1, 1]) { const X = lx + m * 6.4; poly(c, [lx + m * 1.6, -6.6, X + m * 5.8, -11, X + m * 6.6, -4, X, -2.4], '#3a2028'); if (awake) { ell(c, X, -5, 3.3, 3, '#ffcf3a'); circ(c, X + look * 0.8, -4.9, 1.6, '#1a1024'); circ(c, X - 0.8, -6, 0.8, '#fff'); } else curve(c, X - 2.6, -4.6, X, -3.4, X + 2.6, -4.6, '#e0b060', 1.3); line(c, lx + m * 1.4, -6.4, X + m * 6, -11.6, '#6b3f28', 3); line(c, lx + m * 1.4, -7.2, X + m * 6, -12.4, '#ffe09a', 1.2); }
    if (open) { c.fillStyle = '#7a2436'; c.beginPath(); c.moveTo(lx - 4.4, 0); c.lineTo(lx + 4.4, 0); c.lineTo(lx, 7 + open * 7); c.fill(); poly(c, [lx - 4, 3 + open * 3, lx + 4, 3 + open * 3, lx, 8 + open * 7], '#c98420'); }
    for (const [o, col] of [[1.1, '#5a2f18'], [0, '#f2a92e']]) { c.fillStyle = col; c.beginPath(); c.moveTo(lx - 6 - o, -3.4); c.quadraticCurveTo(lx, -9.4 - o, lx + 6 + o, -3.4); c.quadraticCurveTo(lx + 6.6 + o, 4.4, lx + 3.4, 8.6); c.quadraticCurveTo(lx + 2.6, 12, lx + 0.4, 15.4 + o); c.quadraticCurveTo(lx - 1.8, 12, lx - 3, 8.6); c.quadraticCurveTo(lx - 6.6 - o, 4.4, lx - 6 - o, -3.4); c.fill(); } poly(c, [lx - 2.4, 9, lx + 2.8, 9, lx + 0.4, 15], '#4a2a24'); ell(c, lx, -4.2, 5.2, 2.2, '#ffd35e'); ell(c, lx - 1.6, -1.2, 2.2, 2, '#ffe08a'); for (const m of [-1, 1]) circ(c, lx + m * 2.2, 0.6, 0.7, '#6a3a18'); c.restore();
  };
  /** A wing opened to the right of the body. sp: 1 spread, 0 folded back. top: seen from above. */
  const wing = (c, sp, K = F) => {
    const n = 10, tipA = lerp(1.42, -0.12, sp), base = 1.5; for (let k = n; k >= 0; k--) { const u = k / n, a = lerp(base, tipA, Math.pow(u, 1.25)), X = 8 + u * 52 * (0.4 + sp * 0.6), Yy = -2 - Math.sin(u * 2.3) * 14 * sp; feather(c, X, Yy, a, 34 + u * 12, 6.2, k > 5 ? K.dark : K.mid); }
    for (let k = 9; k >= 0; k--) { const u = k / 9, a = lerp(base, tipA + 0.2, Math.pow(u, 1.3)); feather(c, 6 + u * 49 * (0.4 + sp * 0.6), -5 - Math.sin(u * 2.3) * 14 * sp, a, 23, 5.6, K.warm); }
    for (let k = 8; k >= 0; k--) { const u = k / 8, a = lerp(1.35, tipA + 0.3, Math.pow(u, 1.3)); feather(c, 4 + u * 46 * (0.4 + sp * 0.6), -8 - Math.sin(u * 2.3) * 14 * sp, a, 13, 5, k % 2 ? K.warm : K.gold); }
    curve(c, 0, -7, 26 * (0.4 + sp * 0.6), -28 * sp - 4, 58 * (0.4 + sp * 0.6), -14 * sp - 4, '#4c2c24', 9); curve(c, 0, -8, 26 * (0.4 + sp * 0.6), -29 * sp - 4, 58 * (0.4 + sp * 0.6), -15 * sp - 4, '#b5793e', 6.4); curve(c, 0, -9.6, 26 * (0.4 + sp * 0.6), -31 * sp - 4, 54 * (0.4 + sp * 0.6), -17 * sp - 4, '#efc070', 2);
  };
  const AIR = ['burst', 'circle', 'aim', 'dive', 'climb', 'hover', 'drop', 'home', 'lift', 'away'];
  const tailFan = (c, y, l, w = 0.17) => { for (const k of [-3, 3, -2, 2, -1, 1, 0]) { feather(c, k * 3, y, Math.PI / 2 - k * w, l - Math.abs(k) * 2, 6, F.tail); } };
  const flying = (c, e, t) => { // from above, turned the way it flies
    const dive = e.state === 'dive', drop = e.state === 'drop', hov = e.state === 'aim' || e.state === 'hover' || e.state === 'climb', sp = dive ? clamp(1 - e.k * 5, 0.12, 1) + (e.k > 0.42 ? 0.5 : 0) : drop ? 0.7 : 1, fl = dive ? 0 : Math.sin(t * (hov ? 15 : 5.5)) * (hov ? 0.34 : 0.14);
    c.rotate((e.head === undefined ? Math.PI / 2 : e.head) + Math.PI / 2); const z = 1.12 + Math.min(0.2, (e.air || 0) / 900); c.scale(z, z); tailFan(c, 16, dive ? 40 : 36, dive ? 0.07 : 0.17);
    if (drop) for (const m of [-1, 1]) talons(c, m * 9, 10, 1); for (const m of [-1, 1]) { c.save(); c.scale(m, 1); c.translate(7, -8); c.rotate(-fl * 0.5); c.scale(1 - Math.abs(fl) * 0.5, 1); wing(c, clamp(sp, 0, 1)); c.restore(); }
    ell(c, 0, 1, 15, 27, '#3c2226'); ell(c, 0, 0, 13.8, 26, '#7b4f34'); for (let r = 5; r >= 0; r--) for (let k = -2; k <= 2; k++) feather(c, k * 5 + (r % 2 ? 2.4 : 0), -17 + r * 6.4, Math.PI / 2 - k * 0.1, 13, 4.6, r < 2 ? F.gold : (r + k) % 2 ? F.mid : F.warm);
    c.translate(0, -29); for (let k = -4; k <= 4; k++) feather(c, k * 2.8, 1, Math.PI / 2 - k * 0.18, 13, 4, F.gold); ell(c, 0, -2, 11.4, 12.6, '#4c2c24'); ell(c, 0, -2.4, 10.4, 11.6, '#d29a44'); ell(c, -2.6, -4.6, 6, 7, '#f6d488'); for (let k = -2; k <= 2; k++) feather(c, k * 3.6, -6 + Math.abs(k), Math.PI / 2, 8, 2.6, F.gold);
    for (const m of [-1, 1]) { ell(c, m * 7.6, -7, 3, 2.6, '#3a2028'); circ(c, m * 7.8, -7.4, 1.7, '#ffcf3a'); circ(c, m * 8, -7.8, 0.8, '#1a1024'); line(c, m * 3.4, -11.4, m * 9.4, -9.6, '#ffe09a', 1.6); } c.fillStyle = '#6a3a18'; c.beginPath(); c.moveTo(-5.6, -11); c.quadraticCurveTo(-4.4, -21, 0.4, -24.6); c.quadraticCurveTo(5, -20, 5.6, -11); c.fill(); c.fillStyle = '#f2a92e'; c.beginPath(); c.moveTo(-4.6, -11.4); c.quadraticCurveTo(-3.6, -19.6, 0.3, -23); c.quadraticCurveTo(4, -19, 4.6, -11.4); c.fill(); line(c, -1, -13, -0.4, -20, '#ffe08a', 1.6);
  };
  const talons = (c, x, y, open) => { line(c, x, y - 10, x, y, '#4c2c24', 8.4); line(c, x - 0.6, y - 10, x - 0.6, y - 1, '#e0a03a', 5.4); for (const o of [-1, 0, 1]) { const X = x + o * (6 + open * 4), Yy = y + 4 + (o ? 0 : 2.4); line(c, x, y, X, Yy, '#6a3a18', 5); line(c, x, y - 0.5, X, Yy - 0.5, '#f2b23e', 3.2); poly(c, [X - 2, Yy - 1, X + 2, Yy - 1, X + o * 2.4, Yy + 6 + open * 2], '#2a1826'); line(c, X - 0.8, Yy, X + o * 1.6, Yy + 4, '#8a7a90', 0.8); } };
  const standing = (c, e, t) => { // on the ground, facing you
    const st = e.state, stag = st === 'stagger', skid = st === 'skid', up = st === 'flap' ? Math.min(1, e.k * 1.5) : st === 'gust' ? 0.75 + Math.sin(t * 22) * 0.25 : 0, tired = e.hp < e.maxHp * 0.34, br = Math.sin(t * (tired ? 7 : 3)) * (tired ? 2 : 1), low = skid ? 7 * (1 - e.k * 0.5) : stag ? 9 + Math.sin(t * 9) * 1.4 : tired ? 3 : 0, screech = (st === 'land' && e.T - e.t < 0.6) || st === 'flap' || st === 'gust', look = clamp((P.x - e.x) / 70, -1, 1);
    if (stag) c.rotate(Math.sin(t * 7) * 0.06); if (skid) c.rotate((e.vx || 0) * -0.1 * (1 - e.k));
    c.save(); c.translate(0, -34 + low); tailFan(c, 14, 30, 0.12); c.restore(); for (const m of [-1, 1]) talons(c, m * 11, -5, 0.4);
    const wg = (m) => { c.save(); c.scale(m, 1); c.translate(13, -58 + low + br * 0.4); if (up) { c.rotate(-0.95 * up + 0.2); c.scale(1.08, 1.08); wing(c, 1); } else if (skid || stag) { c.rotate(0.5 + Math.sin(t * 8 + m) * 0.05); c.scale(0.86, 0.86); wing(c, 0.72); } else { c.rotate(0.42 + br * 0.012 + (tired ? 0.14 : 0)); c.scale(0.8, 0.86); wing(c, 0.34); } c.restore(); };
    wg(-1); wg(1);
    c.translate(0, low + br * -0.5); ell(c, 0, -38, 22, 32, '#33202a'); ell(c, 0, -38.6, 20.6, 30.4, '#6b442f'); for (let r = 6; r >= 0; r--) for (let k = -3; k <= 3; k++) { const X = k * 5.8 + (r % 2 ? 2.9 : 0); if (Math.abs(X) > 18.5 - Math.abs(r - 3) * 1.8) continue; feather(c, X, -60 + r * 7.2, Math.PI / 2 - k * 0.07, 13.6, 5.2, r < 2 ? F.gold : (r * 3 + k + 9) % 4 === 0 ? F.warm : r > 4 ? F.warm : F.mid); }
    for (const m of [-1, 1]) for (let k = 0; k < 3; k++) feather(c, m * (6 + k * 4), -16 + k * -1.4, Math.PI / 2, 13, 5, F.gold); // feathered legs
    c.translate(look * 2, -68 + (stag ? 5 : 0)); if (stag) c.rotate(Math.sin(t * 6) * 0.22); head(c, 1, 1.18, look, screech ? 0.7 + Math.sin(t * 40) * 0.15 : tired ? 0.35 + Math.sin(t * 7) * 0.2 : 0);
  };
  DBOSS.greateagle = { h: 96, ground: (c, e) => { if ((e.air || 0) > 26 && !WC.top) return false; }, draw(c, e, t) { if (AIR.includes(e.state)) { c.translate(0, -(e.air || 0) - 22); flying(c, e, t); } else standing(c, e, t); } };
  // on the ground, under everything: its shadow, and where it is about to strike
  const dt0 = drawTelegraph; drawTelegraph = function (c, e) {
    if (e.type !== 'greateagle') return dt0(c, e); const a = e.air || 0, k = clamp(1 - a / 300, 0.2, 1), t = e.anim, RED = (q) => 'rgba(255,93,108,' + q + ')';
    if (e.claw && Game.time - e.claw[2] < 7) { c.globalAlpha = clamp(7 - (Game.time - e.claw[2]), 0, 1) * 0.7; for (const m of [-1, 0, 1]) { line(c, e.claw[0] + m * 13 - 4, e.claw[1] - 6, e.claw[0] + m * 13 + 4, e.claw[1] + 14, '#5a4030', 4); line(c, e.claw[0] + m * 13 - 2, e.claw[1] - 6, e.claw[0] + m * 13 + 6, e.claw[1] + 14, 'rgba(190,150,90,.8)', 1.4); } c.globalAlpha = 1; }
    if (e.state === 'aim' && e.ex !== undefined) { // the line it will come down
      const A0 = Math.atan2(e.ey - e.sy, e.ex - e.sx), len = dist(e.sx, e.sy, e.ex, e.ey), lock = e.k > 0.62; c.save(); c.translate(e.sx, e.sy); c.rotate(A0); const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, RED(0.03)); g.addColorStop(0.45, RED(lock ? 0.55 : 0.34)); g.addColorStop(1, RED(lock ? 0.5 : 0.26)); c.fillStyle = g; c.beginPath(); c.roundRect(len * 0.3, -27, len * 0.7, 54, 27); c.fill(); c.strokeStyle = RED(lock ? 0.95 : 0.5); c.lineWidth = lock ? 2.6 : 1.6; c.stroke();
      for (let i = 0; i < 3; i++) { const u = lerp(0.36, 0.94, (t * 1.5 + i / 3) % 1) * len; c.strokeStyle = RED(0.7); c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(u - 7, -12); c.lineTo(u + 5, 0); c.lineTo(u - 7, 12); c.stroke(); } c.restore(); }
    if (e.state === 'hover' || e.state === 'drop') { const q = e.state === 'drop' ? 1 : e.k, lock = q > 0.66, X = lock ? e.ex : e.x, Yy = lock ? e.ey : e.y; circ(c, X, Yy, 47, RED(0.2 + q * 0.16)); circ(c, X, Yy, 47 * q, RED(0.28)); c.strokeStyle = RED(lock ? 1 : 0.6); c.lineWidth = lock ? 3 : 1.8; c.beginPath(); c.arc(X, Yy, 47, 0, TAU); c.stroke(); }
    if (e.state === 'flap') { c.strokeStyle = 'rgba(255,255,255,' + 0.6 * e.k + ')'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const r = 50 + i * 22 - e.k * 14; c.beginPath(); c.arc(e.x, e.y - 8, r, 0.4 + i, 1.5 + i); c.stroke(); c.beginPath(); c.arc(e.x, e.y - 8, r, 3.4 + i, 4.5 + i); c.stroke(); } }
    if (e.state === 'away' && e.k > 0.8) return; const s = k * 1.05, al = 0.16 + k * 0.24; c.save(); c.translate(e.x + 5 + a * 0.12, e.y + 5); c.fillStyle = 'rgba(20,30,60,' + al + ')';
    if (AIR.includes(e.state)) { c.scale(s, s * 0.74); c.rotate((e.head === undefined ? Math.PI / 2 : e.head) + Math.PI / 2); const w2 = e.state === 'dive' ? 0.6 : 1; c.beginPath(); c.ellipse(0, 4, 14, 38, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(50 * w2, -38, 98 * w2, -2); c.quadraticCurveTo(60 * w2, 22, 0, 16); c.quadraticCurveTo(-60 * w2, 22, -98 * w2, -2); c.quadraticCurveTo(-50 * w2, -38, 0, -20); c.fill(); }
    else { c.beginPath(); c.ellipse(6, 2, 46, 13, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(2, 0, 28, 8, 0, 0, TAU); c.fill(); } c.restore();
  };

  // ----- hooks -----
  const dp = drawProp; drawProp = function (c, p) {
    if (WC.on && p.y > WC.y0 * TILE && !wcIn(p.x, p.y)) return; if (!WC.on && Game.mode === 'play' && p.y > WC.y0 * TILE && wcIn(p.x, p.y)) return;
    if (ART[p.kind]) return ART[p.kind](c, p, p.x, p.y, Game.time);
    if (WC.on && p.kind === 'chest') { c.save(); c.translate(0, 300 * TILE); dp(c, Object.assign({}, p, { y: p.y - 300 * TILE })); c.restore(); return; } // a plain chest, not the dungeon kind
    if (p.wc === 'in' && WC.fall && Game.time - WC.fall < 1.2) return crumble(c, p);
    dp(c, p);
  };
  const crumble = (c, p) => { // the rockfall sinking and rolling out of the gap
    const k = (Game.time - WC.fall) / 1.2, j = Math.sin(Game.time * 60) * 2 * (1 - k); c.save(); c.translate(j, 0); dp(c, p); const P1 = WC.pal(0); [[-9, -16, 11], [8, -12, 11], [0, -2, 13], [-12, 4, 8], [12, 5, 9], [2, 8, 9], [-3, -26, 9]].forEach(([a, b, s], n) => { const q = clamp(k * 1.5 - R(n, 1) * 0.5, 0, 1), m = a < 0 ? -1 : 1; if (q >= 1) return; WC.stone(c, p.x + a + m * q * q * 34, p.y + b + q * q * (18 - b), s * (1 - q * 0.45), P1); }); c.restore(); };
  const dc = drawCreature; drawCreature = function (c, e) { if (e.y > WC.y0 * TILE && Game.mode === 'play' && e.hx > 0 && wcIn(e.hx, e.hy) !== WC.on) return; dc(c, e); };
  const sg = sagaGroundFx; sagaGroundFx = function (c, tx0, ty0, tx1, ty1, t) {
    if (!WC.on) return sg(c, tx0, ty0, tx1, ty1, t); lvHopTick(t); // the hop off a ledge is timed in the ground pass
    c.lineCap = 'round'; for (let n = 0; n < 60; n++) { const u = ((n / 60 + t * 0.012) % 1) * (wcStream.length * 0.52), k = u | 0, a = wcStream[k], b = wcStream[k + 1]; if (!b || a[1] < ty0 * TILE || a[1] > ty1 * TILE || faceAt(Math.floor(a[0] / TILE), Math.floor(a[1] / TILE))) continue; const q = clamp((342 - a[1] / TILE) / 30, 0, 1); if (q < 0.2) continue; const f = u - k, x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), l = dist(a[0], a[1], b[0], b[1]) || 1, o = (R(n, 1) - 0.5) * 11 * q, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; line(c, x - dy * o, y + dx * o, x - dy * o + dx * 7, y + dx * o + dy * 7, 'rgba(240,252,255,' + 0.55 * q + ')', 1.3); }
    const [ly] = WC.ledges[1], fx = WC.falls[1] * TILE + 0.5, Y = (ly + 1) * TILE; if (ty0 <= ly + 3 && ty1 >= ly - 1) { for (let k = 0; k < 6; k++) { const ph = (t * (1.5 + (k % 3) * 0.3) + k * 0.37) % 1, X = fx - 8 + k * 3.3; line(c, X, Y - 2 + ph * 28, X, Y + 6 + ph * 28, 'rgba(255,255,255,' + (0.8 - ph * 0.3) + ')', 1.6); } for (let k = 0; k < 7; k++) circ(c, fx - 10 + k * 3.4, Y + 37 + Math.sin(t * 4 + k * 1.7) * 2, 2.6 + Math.sin(t * 5 + k) * 1.1, 'rgba(255,255,255,.9)'); for (let k = 0; k < 2; k++) { const ph = (t * 0.5 + k / 2) % 1; c.strokeStyle = 'rgba(255,255,255,' + 0.5 * (1 - ph) + ')'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(fx, Y + 45, 8 + ph * 18, 3 + ph * 8, 0, 0, TAU); c.stroke(); } }
    // the spring under the bank of the bowl
    const [sx, sy] = [WC.stream[0][0] * TILE, WC.stream[0][1] * TILE]; if (sy > ty0 * TILE - 60 && sy < ty1 * TILE + 60) { const P1 = WC.pal(0.95); put(c, spr('spring', 100, 70, 50, 35, (q) => { ell(q, 0, 0, 36, 21, '#7a6a58'); ell(q, 1, 1, 33, 18.5, '#2f7086'); ell(q, 1, 2.6, 30, 16, '#4aa4bc'); ell(q, -3, 4, 21, 10, '#7fcfdb'); for (let k = 0; k < 13; k++) { const a = k * TAU / 13 + 0.2; if (Math.sin(a) > 0.75) continue; WC.stone(q, Math.cos(a) * 36, Math.sin(a) * 21, 4 + R(k, 3) * 5, P1); } for (const a of [-40, 38, 26, -30]) WC.tuft(q, a, a > 0 ? 12 : -8, 13, ['#2f7f38', '#4ea33e', '#9fdc54'], 6); }), sx, sy); for (let k = 0; k < 3; k++) { const ph = (t * 0.4 + k / 3) % 1; c.strokeStyle = 'rgba(255,255,255,' + 0.5 * (1 - ph) + ')'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(sx - 4, sy + 1, 3 + ph * 22, 1.5 + ph * 11, 0, 0, TAU); c.stroke(); } }
  };
  const lm = labMask; labMask = function (c, x0, y0, vw, vh) {
    lm(c, x0, y0, vw, vh); if (!WC.on) return; const t = Game.time;
    for (const l of WC.leaf) { if (l.a < 0) continue; const f = l.down ? clamp(1 - (t - l.down) / 6, 0, 1) : 1; c.globalAlpha = f; const y = l.y - l.h, a = l.w + l.a * (l.down ? 0 : 2.4); if (l.k) { line(c, l.x - Math.cos(a) * l.s, y - Math.sin(a) * l.s * 0.6, l.x + Math.cos(a) * l.s, y + Math.sin(a) * l.s * 0.6, '#5a3c30', 2.2); line(c, l.x - Math.cos(a) * l.s, y - Math.sin(a) * l.s * 0.6 - 0.6, l.x + Math.cos(a) * l.s, y + Math.sin(a) * l.s * 0.6 - 0.6, '#b98658', 0.9); } else ell(c, l.x, y, l.s, l.s * (l.down ? 0.5 : 0.25 + Math.abs(Math.sin(l.a * 5 + l.w)) * 0.45), ['#a0da50', '#69b440', '#418f3c', '#d8c050', '#c98a3c'][l.c], a); } c.globalAlpha = 1;
    const b = WC.bird(); if (b && (b.air || 0) > 26) { WC.top = true; try { drawCreature(c, b); } finally { WC.top = false; } } // in the air it is over everything
    for (const p of WC.feathers) if (WC.drops && WC.drops[p.n] >= 0 && t - WC.drops[p.n] < 2.6) ART.wc_gfeather(c, p, p.x, p.y, t);
    const tt = wcT(P.y); for (let k = 0; k < 16; k++) { const s = R(k, 1, 871), x = x0 + (((s * vw * 3 + t * (tt < 0.5 ? 34 : 9) * (0.5 + s)) % (vw + 40)) + vw + 40) % (vw + 40) - 20, y = y0 + (R(k, 2, 871) * vh + Math.sin(t * 0.7 + k) * 16 + vh) % vh; c.globalAlpha = 0.3 + 0.25 * Math.sin(t * 1.6 + k); if (tt < 0.5) line(c, x, y, x + 9, y + 1, '#ffe9b8', 1); else circ(c, x, y, 1.4, '#f4ffb0'); } c.globalAlpha = 1;
  };

  // ---------- 6. The cloak on the explorer, and in the Bag ----------
  const CL = { out: ['#2c1a28', '#6a442f', '#94643c', '#c08c50'], down: ['#a8947e', '#e9dcc2', '#fffaf0'] };
  const cloakArt = (back) => (q) => { // standing at the feet, y 0: worn over the tunic, longer behind than in front
    const w = 12.4, body = (g) => { q.beginPath(); q.moveTo(-6, -25); q.quadraticCurveTo(-11.4 - g, -23, -w - g, -8); if (back) { q.quadraticCurveTo(0, -2.6 + g, w + g, -8); } else { q.quadraticCurveTo(-8, -4 + g, -3.6, -6.4 + g); q.lineTo(-2.4, -21); q.lineTo(2.4, -21); q.lineTo(3.6, -6.4 + g); q.quadraticCurveTo(8, -4 + g, w + g, -8); } q.quadraticCurveTo(11.4 + g, -23, 6, -25); q.closePath(); };
    q.fillStyle = CL.out[0]; body(1); q.fill(); q.fillStyle = CL.out[1]; body(0); q.fill(); q.save(); body(0); q.clip();
    for (let r = 4; r >= 0; r--) for (let k = -3; k <= 3; k++) { const X = k * 4.2 + (r % 2 ? 2.1 : 0); feather(q, X * (0.72 + r * 0.09), -24 + r * 3.8, Math.PI / 2 - k * 0.12, 7.6, 3, X < -3 ? ['#3a2226', '#a06c40', '#d8a666'] : X < 4 ? ['#33202a', '#7f5436', '#ae7a48'] : ['#2a1826', '#5a3a30', '#7f583c']); } q.restore();
    for (let k = 0; k <= 10; k++) { const u = k / 10 * 2 - 1; if (!back && Math.abs(u) < 0.26) continue; const X = u * w, Yy = -7.4 + (1 - u * u) * (back ? 2.8 : 1.2); circ(q, X + 0.3, Yy + 0.6, 1.9, CL.down[0]); circ(q, X, Yy, 1.6, CL.down[1]); circ(q, X - 0.5, Yy - 0.5, 0.8, CL.down[2]); } // the down shows at the hem
    if (!back) for (const m of [-1, 1]) for (let k = 0; k < 5; k++) circ(q, m * (2.8 + k * 0.14), -19 + k * 2.7, 1.3, m < 0 ? CL.down[1] : CL.down[0]);
  };
  const collarArt = (back) => (q) => { for (let k = 0; k < 13; k++) { const a = Math.PI * k / 12, X = -Math.cos(a) * 10.2, Yy = -21.8 + Math.sin(a) * (back ? 1.4 : 3); circ(q, X + 0.4, Yy + 0.9, 3.1, '#8f7a68'); } for (let k = 0; k < 13; k++) { const a = Math.PI * k / 12, X = -Math.cos(a) * 10.2, Yy = -21.8 + Math.sin(a) * (back ? 1.4 : 3); circ(q, X, Yy, 2.8, X > 4 ? '#cdbda4' : CL.down[1]); circ(q, X - 0.7, Yy - 0.9, 1.5, CL.down[2]); } for (const m of [-1, 1]) for (let k = 0; k < 4; k++) feather(q, m * (6.4 + k * 1.3), -21.4 + k * 0.7, Math.PI / 2 - m * (0.5 + k * 0.12), 8, 2.7, m < 0 ? ['#3a2226', '#b47c46', '#ecc07c'] : ['#2a1826', '#6d4632', '#9a6c44']); if (!back) { circ(q, 0, -18.4, 1.9, '#7a4a18'); circ(q, -0.3, -18.7, 1.3, '#ffd76a'); } };
  const pl = drawPlayer; drawPlayer = function (c) {
    const sh = Game.mode === 'play' && WCold.shiver > 0, px = P.x; if (sh) P.x += Math.sin(Game.time * 62) * 1.1;
    const wear = coldOK(); if (wear) { // slipped in right after the body is drawn, so arms, scarf, face and hat stay on top
      let n = 0; const back = P.fy < -0.45, wk = P.moving ? Math.sin(P.walk) : 0, y = P.y + (P.moving ? Math.abs(wk) * -2 : Math.sin(Game.time * 2.5) * 0.6), x = P.x, di = CanvasRenderingContext2D.prototype.drawImage;
      c.drawImage = function (...a) { di.apply(c, a); if (n++) return; c.save(); c.translate(x, y); c.transform(1, 0, wk * 0.05 - P.fx * (P.moving ? 0.1 : 0) * -1, 1, 0, 0); for (const s of [spr('cloak' + back, 34, 32, 17, 28, cloakArt(back)), spr('collar' + back, 34, 32, 17, 28, collarArt(back))]) di.call(c, s.cv, -s.ax, -s.ay, s.w, s.h); c.restore(); };
    }
    try { pl(c); } finally { if (wear) delete c.drawImage; P.x = px; }
    if (sh) for (let k = 0; k < 2; k++) { const u = (Game.time * 0.9 + k / 2) % 1; circ(c, P.x + (P.fx || 0.4) * (10 + u * 14), P.y - 26 - u * 8, 2 + u * 4.5, 'rgba(255,255,255,' + 0.6 * (1 - u) + ')'); }
  };
  const di0 = drawIcon; drawIcon = function (c, kind, x, y, s = 1) {
    if (kind !== 'cloak' && kind !== 'gfeather') return di0(c, kind, x, y, s); c.save(); c.translate(x, y); c.scale(s, s);
    if (kind === 'cloak') { c.scale(0.86, 0.86); c.translate(0, 15); cloakArt(false)(c); collarArt(false)(c); } else for (const [a, b] of [[-0.95, -3.4], [-1.57, 0], [-2.2, 3.4]].reverse()) { c.save(); c.translate(-b * 0.6, 4); c.rotate(a); bigFeather(c, 0.36); c.restore(); } c.restore();
  };
  const op = openPanel; openPanel = function (kind, html, locked) {
    if (kind === 'journal' && html.includes('<h3>Other gear</h3>')) {
      html = html.replace(ico('icon:charm') + '<div><div class="t">' + TOOLS.cloak.name, ico('icon:cloak') + '<div><div class="t">' + TOOLS.cloak.name);
      const n = [0, 1, 2].filter((k) => (S.feathers || 0) & (1 << k)).length; if (n && !coldOK()) html = html.replace('<h3>Other gear</h3>', '<h3>Other gear</h3><div class="row">' + ico('icon:gfeather') + '<div><div class="t">Great Feathers <span class="tag">' + n + ' of 3</span></div><div class="s">Each one is as long as your arm, with thick down at the root.</div></div></div>');
    }
    return op(kind, html, locked);
  };
}
