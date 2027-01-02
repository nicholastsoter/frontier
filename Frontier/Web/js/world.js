'use strict';
/* world.js: builds the map from data.js, and answers collision queries.
   The map is deterministic; save data only records what the player changed. */

const W = {
  ground: new Uint8Array(MAP_W * MAP_H), obj: new Uint8Array(MAP_W * MAP_H), biome: new Uint8Array(MAP_W * MAP_H),
  props: [], solids: [], pickups: [], spawns: [], blocks: [], sockets: [], plates: [], causeway: [], pillars: [],
  cutT: new Map(), // "x,y" -> original object id, for cuttable plants that regrow
  dirty: [],       // tiles whose ground art must be redrawn
};
const ti = (x, y) => y * MAP_W + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
const SOLID_G = (g) => g === G.DEEP || g === G.CLIFF || g === G.CHASM || g === G.ROCK || g === G.SEA || g === G.VOID || g === G.LWALL;
const TREE_O = (o) => o === O.TREE || o === O.PINE || o === O.MANGROVE || o === O.SNOWPINE || o === O.CACTUS;
const CUT_O = (o) => o === O.TALLGRASS || o === O.REED || o === O.FERN || o === O.DRYBUSH;
// rows and columns that terrain stamps must never touch: mountain wall, canyon, outer border
const lockedTile = (x, y) => y < 9 || (y >= 70 && y <= 72) || y >= OVER_H - 4 || x < 3 || x >= MAP_W - 3 || (x >= 93 && (x < 98 || y === 61 || y === 91)) || (x >= 133 && x < 139);

function walkable(x, y) {
  if (!inMap(x, y)) return false;
  const i = ti(x, y), o = W.obj[i];
  return !SOLID_G(W.ground[i]) && (o === O.NONE || CUT_O(o));
}
function biomeAtPx(px, py) {
  const x = clamp(Math.floor(px / TILE), 0, MAP_W - 1), y = clamp(Math.floor(py / TILE), 0, MAP_H - 1);
  return W.biome[ti(x, y)];
}
function groundAtPx(px, py) {
  const x = Math.floor(px / TILE), y = Math.floor(py / TILE);
  return inMap(x, y) ? W.ground[ti(x, y)] : G.CLIFF;
}
function markDirty(x, y) { W.dirty.push(x, y); }

function addProp(kind, tx, ty, extra) {
  const p = Object.assign({ kind, x: tx * TILE, y: ty * TILE, r: 0, id: kind + '@' + tx + ',' + ty }, extra || {});
  W.props.push(p);
  return p;
}

function genWorld() {
  const { ground, obj, biome } = W;
  W.props = []; W.pickups = []; W.spawns = []; W.pillars = []; W.pillars2 = []; W.pillars3 = []; W.pillars4 = []; W.mirrors = []; W.beam = []; W.beamHit = false; W.dirty = []; W.cutT.clear();
  // 1. Base terrain per biome. Borders between biomes are bent with noise.
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const i = ti(x, y), h = hash2(x, y, 11);
    obj[i] = O.NONE;
    if (x >= 133 && y < OVER_H) { sagaCoastTile(x, y, i, h); continue; }
    if (y >= OVER_H) { ground[i] = G.ROCK; biome[i] = B.CAVE; continue; } // solid rock; caves are cut into it below
    if (y < 9) { ground[i] = G.CLIFF; biome[i] = B.SNOW; continue; }
    if (x >= 93) { // east of the cliff wall: mountains in the north, the Deep Swamp below them, the Far Dunes in the south
      const band = y < 61 ? B.SNOW : y < 91 ? B.DEEP : B.SAND;
      biome[i] = band;
      if (x < 98 || x >= MAP_W - 3 || y === 61 || y === 91 || y >= OVER_H - 4) { ground[i] = G.CLIFF; continue; }
      if (band === B.SNOW) {
        if (fbm(x * 0.1, y * 0.1, 31) > 0.66) { ground[i] = G.CLIFF; continue; }
        ground[i] = G.SNOW;
        if (h < 0.09) obj[i] = O.SNOWPINE; else if (h < 0.115) obj[i] = O.ROCK;
      } else if (band === B.DEEP) {
        const m = fbm(x * 0.12, y * 0.12, 41);
        ground[i] = m < 0.4 ? G.DEEP : m < 0.57 ? G.SHALLOW : G.MARSH;
        if (ground[i] === G.MARSH) { if (h < 0.13) obj[i] = O.MANGROVE; else if (h < 0.36) obj[i] = O.REED; }
        else if (ground[i] === G.SHALLOW && h < 0.22) obj[i] = O.REED;
      } else {
        if (fbm(x * 0.09, y * 0.09, 21) > 0.66) { ground[i] = G.CLIFF; continue; }
        ground[i] = G.SAND;
        if (h < 0.03) obj[i] = O.CACTUS; else if (h < 0.045) obj[i] = O.ROCK; else if (hash2(x, y, 12) < 0.07) obj[i] = O.DRYBUSH;
      }
      continue;
    }
    if (y >= 70) { // canyon, then the desert
      biome[i] = B.SAND;
      if (y <= 72) { ground[i] = G.CHASM; continue; }
      if (y >= OVER_H - 4 || x < 3 || x >= MAP_W - 3) { ground[i] = G.CLIFF; continue; }
      if (fbm(x * 0.09, y * 0.09, 21) > 0.64 && y > 75) { ground[i] = G.CLIFF; continue; }
      ground[i] = G.SAND;
      if (h < 0.03) obj[i] = O.CACTUS; else if (h < 0.045) obj[i] = O.ROCK; else if (hash2(x, y, 12) < 0.07) obj[i] = O.DRYBUSH;
      continue;
    }
    const wx = x + (fbm(x * 0.07, y * 0.07, 1) - 0.5) * 14 + (hash2(x, y, 2) - 0.5) * 1.6;
    const wy = y + (fbm(x * 0.07, y * 0.07, 3) - 0.5) * 14 + (hash2(x, y, 4) - 0.5) * 1.6;
    const b = wx > 61 ? B.WET : wy < 37 ? B.FOREST : B.GRASS;
    biome[i] = b;
    if (x < 3 || x >= MAP_W - 3) { ground[i] = G.CLIFF; continue; }
    if (b === B.GRASS) {
      ground[i] = G.GRASS;
      const n = fbm(x * 0.16, y * 0.16, 5);
      if (h < 0.035) obj[i] = O.TREE;
      else if (h < 0.05) obj[i] = O.ROCK;
      else if (n > 0.54 && hash2(x, y, 12) < 0.6) obj[i] = O.TALLGRASS;
    } else if (b === B.FOREST) {
      ground[i] = G.FOREST;
      const c = fbm(x * 0.2, y * 0.2, 6);
      if (h < 0.1 + c * 0.26) obj[i] = O.PINE;
      else if (h > 0.985) obj[i] = O.ROCK;
      else if (hash2(x, y, 12) < 0.13) obj[i] = O.FERN;
    } else {
      const m = fbm(x * 0.11, y * 0.11, 8);
      ground[i] = m < 0.37 ? G.DEEP : m < 0.5 ? G.SHALLOW : G.MARSH;
      if (ground[i] === G.MARSH) { if (h < 0.07) obj[i] = O.MANGROVE; else if (h < 0.27) obj[i] = O.REED; }
      else if (ground[i] === G.SHALLOW && h < 0.16) obj[i] = O.REED;
    }
  }

  const clearCircle = (cx, cy, r, g, gr) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if (!inMap(x, y) || lockedTile(x, y)) continue;
      const d = dist(x + 0.5, y + 0.5, cx, cy), i = ti(x, y);
      if (d > r) continue;
      obj[i] = O.NONE;
      if (SOLID_G(ground[i]) || ground[i] === G.SHALLOW) ground[i] = biome[i] === B.WET ? G.MARSH : biome[i] === B.FOREST ? G.FOREST : biome[i] === B.SAND ? G.SAND : biome[i] === B.SNOW ? G.SNOW : biome[i] === B.DEEP ? G.MARSH : G.GRASS;
      if (g !== undefined && d <= (gr || r)) ground[i] = g;
    }
  };
  const carve = (pts) => {
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, ay] = pts[s], [bx, by] = pts[s + 1], n = Math.ceil(dist(ax, ay, bx, by) * 2);
      for (let k = 0; k <= n; k++) {
        const px = lerp(ax, bx, k / n) + 0.5, py = lerp(ay, by, k / n) + 0.5;
        for (let y = Math.floor(py - 1.2); y <= py + 1.2; y++) for (let x = Math.floor(px - 1.2); x <= px + 1.2; x++) {
          if (!inMap(x, y) || lockedTile(x, y)) continue;
          if (dist(x + 0.5, y + 0.5, px, py) > 1.05) continue;
          const i = ti(x, y);
          obj[i] = O.NONE;
          ground[i] = ground[i] === G.DEEP || ground[i] === G.SHALLOW || ground[i] === G.PLANK ? G.PLANK : G.PATH;
        }
      }
    }
  };

  // gaps in the eastern cliff wall: a boardwalk into the Deep Swamp and a pass into the Far Dunes
  for (let x = 93; x <= 97; x++) { [65, 66].forEach((y) => { ground[ti(x, y)] = G.PLANK; obj[ti(x, y)] = O.NONE; biome[ti(x, y)] = B.DEEP; }); [100, 101].forEach((y) => { ground[ti(x, y)] = G.PATH; obj[ti(x, y)] = O.NONE; biome[ti(x, y)] = B.SAND; }); }
  // 2. Trails
  TRAILS.forEach(carve);
  carve([[22, 26], [16, 23], [12, 22]]);
  carve([[76, 38], [81, 40], [84, 40]]);

  // 3. Landmarks
  // Base Camp: the whole village is laid out in village.js
  buildVillage(clearCircle);

  // Old Watchtower
  clearCircle(22.5, 26.5, 4.4, G.STONE, 2.7);
  addProp('tower', 22.5, 25.2, { r: 24 });
  addProp('chest', 24.7, 27.4, { r: 10, act: 'Open', reward: { tool: 'lantern', xp: 20 } });
  addProp('note', 20.2, 27.5, { r: 0, act: 'Read', lore: 'lookout' });

  // The Humming Stone
  clearCircle(45.5, 19.5, 7.2, G.STONE, 5.3);
  addProp('stone', 45.5, 19.5, { r: 22, act: 'Listen' });
  [[49.5, 19.5, 1], [41.5, 19.5, 2], [45.5, 15.5, 3], [45.5, 23.5, 4]].forEach(([x, y, n]) => W.pillars.push(addProp('pillar', x, y, { r: 11, n, set: 1, act: 'Ring', lit: false, glow: 0 })));

  // North Gate and Overlook
  for (let y = 2; y <= 5; y++) for (let x = 36; x <= 47; x++) {
    ground[ti(x, y)] = G.SNOW;
    if ((x === 36 || x === 47 || y === 2) && hash2(x, y, 20) < 0.55 && Math.abs(x - 41.5) > 2) obj[ti(x, y)] = O.SNOWPINE;
  }
  for (let y = 6; y <= 8; y++) for (let x = 41; x <= 42; x++) ground[ti(x, y)] = G.PATH;
  obj[ti(41, 8)] = O.GATE; obj[ti(42, 8)] = O.GATE;
  clearCircle(42, 10.5, 2.6);
  addProp('note', 39.9, 10.3, { act: 'Read', lore: 'gate' });
  addProp('spyglass', 41.5, 3.1, { r: 9, act: 'Look' });

  // Canyon Bridge
  [30, 31].forEach((x) => { ground[ti(x, 70)] = G.PLANK; ground[ti(x, 72)] = G.PLANK; ground[ti(x, 69)] = G.PATH; ground[ti(x, 73)] = G.PATH; obj[ti(x, 69)] = O.NONE; obj[ti(x, 73)] = O.NONE; });
  addProp('note', 31.7, 68.6, { act: 'Read', lore: 'bridge' });

  // Stone Yard: a walled yard with two blocks and two sockets
  clearCircle(15.5, 60.5, 6.2);
  for (let y = 56; y <= 63; y++) for (let x = 11; x <= 19; x++) {
    const edge = x === 11 || x === 19 || y === 56 || y === 63;
    obj[ti(x, y)] = edge && !(x === 15 && y === 63) ? O.WALL : O.NONE;
    ground[ti(x, y)] = edge ? G.GRASS : G.STONE;
  }
  ground[ti(15, 63)] = G.PATH;
  W.sockets = [{ tx: 12, ty: 57 }, { tx: 18, ty: 59 }];
  W.blockHome = [[14, 60], [16, 58]];
  W.blocks = W.blockHome.map(([tx, ty]) => ({ tx, ty, ox: 0, oy: 0, home: [tx, ty], room: 'cairn' }));
  W.sockets.forEach((q) => (q.room = 'cairn'));
  W.rooms = { cairn: { flag: 'cairnSolved', name: 'Stone Yard' }, vault: { flag: 'vaultSolved', name: 'Buried Vault' } };
  addProp('chest', 15.5, 57.5, { r: 10, act: 'Open', lock: 'cairnSolved', lockMsg: 'The lid is locked by a stone latch. The two slots in this yard are empty. Push the stone blocks into them.', reward: { tool: 'compass', xp: 20, marks: 6 } });
  addProp('lever', 17.4, 64.6, { r: 6, act: 'Reset blocks', room: 'cairn' });

  // Still Pond
  clearCircle(52.5, 62.5, 4.8);
  for (let y = 58; y <= 67; y++) for (let x = 48; x <= 57; x++) {
    const d = dist(x + 0.5, y + 0.5, 52.5, 62.8);
    if (d <= 2.3) ground[ti(x, y)] = G.DEEP; else if (d <= 3.4) ground[ti(x, y)] = G.SHALLOW;
  }
  addProp('note', 52.5, 58.6, { act: 'Read', lore: 'pond', tablet: true, r: 7 });

  // Fenwick's hut
  clearCircle(71.5, 46.5, 4.8, G.MARSH);
  addProp('hut', 71.5, 44.9, { r: 26 });
  addProp('npc', 73.6, 47.4, { r: 9, who: 'fenwick', act: 'Talk' });

  // Sunken Road
  clearCircle(80.5, 32.5, 4.3, G.MARSH);
  for (let y = 18; y <= 30; y++) for (let x = 74; x <= 87; x++) {
    const d = dist(x + 0.5, y + 0.5, 80.5, 24.5), i = ti(x, y);
    if (d <= 5.2) { obj[i] = O.NONE; ground[i] = d <= 1.7 ? G.MARSH : G.DEEP; }
    else if (d <= 6.3 && SOLID_G(ground[i])) ground[i] = G.SHALLOW;
  }
  W.causeway = [[80, 26], [80, 27], [80, 28], [80, 29]];
  W.plates = [{ x: 77.5 * TILE, y: 31.5 * TILE, down: 0 }, { x: 83.5 * TILE, y: 31.5 * TILE, down: 0 }];
  addProp('chest', 80.5, 24.2, { r: 10, act: 'Open', reward: { heart: 1, xp: 30, echo: 1 } });

  // The Sunken Bell
  clearCircle(84.5, 60.5, 3.2, G.MARSH);
  addProp('bell', 84.5, 60.3, { r: 14, act: 'Listen', lore: 'bell' });

  // ----- The Mountains -----
  // the ridge road runs east along the cliff tops from the overlook, blocked by snow until the desert Stone is fixed
  for (let x = 47; x <= 101; x++) for (let y = 3; y <= 4; y++) { ground[ti(x, y)] = G.SNOW; obj[ti(x, y)] = O.NONE; biome[ti(x, y)] = B.SNOW; }
  for (let y = 5; y <= 10; y++) for (let x = 100; x <= 101; x++) { ground[ti(x, y)] = G.SNOW; obj[ti(x, y)] = O.NONE; }
  [[51, 3], [51, 4], [52, 3], [52, 4]].forEach(([x, y]) => { obj[ti(x, y)] = O.DRIFT; });
  clearCircle(106.5, 19.5, 4.4);
  addProp('campfire', 105.5, 21.2, { r: 12, act: 'Rest', fire: 'lodge' });
  addProp('tent', 108.4, 18.4, { r: 22, hue: 1 });
  addProp('note', 104.2, 18.6, { act: 'Read', lore: 'lodge', tablet: true, r: 7 });
  addProp('chest', 108.6, 21.6, { r: 10, act: 'Open', reward: { stamina: 20, marks: 20, xp: 25 } });
  clearCircle(118.5, 40.5, 8.6, G.STONE, 7);
  addProp('stone', 118.5, 40.5, { r: 22, act: 'Touch', set: 3 });
  [[124.5, 40.5, 1], [112.5, 40.5, 2], [118.5, 34.5, 3], [118.5, 46.5, 4]].forEach(([x, y, n]) => W.pillars3.push(addProp('pillar', x, y, { r: 11, n, set: 3, act: 'Ring', lit: false, glow: 0, until: 0 })));
  clearCircle(124.5, 14.5, 4);
  for (let x = 122; x <= 127; x++) for (let y = 10; y <= 11; y++) { ground[ti(x, y)] = G.CLIFF; obj[ti(x, y)] = O.NONE; }
  addProp('door', 124.5, 12.6, { r: 26, act: 'Listen', lore: 'door' });

  // ===== Trials: each Stone is sealed until two keystones are found =====
  const guards = (id, list) => list.forEach(([type, tx, ty]) => { const [x, y] = nearestOpen(tx, ty); W.spawns.push({ type, x, y, guard: id }); });
  // Forest 1: the Hedge Maze. Cut from one seed, with a few loops so it is easy to get turned around.
  // It is pitch dark inside; the true path glows faintly in lantern light.
  {
    const x0 = 3, y0 = 28, cw = 7, ch = 10, w = cw * 2 + 1, hh = ch * 2 + 1, r = mulberry(4242);
    W.maze = { x0: x0 * TILE, y0: y0 * TILE, x1: (x0 + w) * TILE, y1: (y0 + hh) * TILE };
    for (let y = y0; y < y0 + hh; y++) for (let x = x0; x < x0 + w; x++) { obj[ti(x, y)] = O.HEDGE; ground[ti(x, y)] = G.FOREST; biome[ti(x, y)] = B.FOREST; }
    const cell = (i, j) => [x0 + 1 + 2 * i, y0 + 1 + 2 * j], key = (i, j) => i + ',' + j, par = {}, depth = {};
    const stack = [[cw - 1, 0]]; depth[key(cw - 1, 0)] = 0; obj[ti(...cell(cw - 1, 0))] = O.NONE;
    while (stack.length) {
      const [i, j] = stack[stack.length - 1];
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < cw && b < ch && depth[key(a, b)] === undefined);
      if (!opts.length) { stack.pop(); continue; }
      const [a, b] = opts[Math.floor(r() * opts.length)], [cx, cy] = cell(i, j), [nx, ny] = cell(a, b);
      obj[ti((cx + nx) / 2, (cy + ny) / 2)] = O.NONE; obj[ti(nx, ny)] = O.NONE;
      par[key(a, b)] = [i, j]; depth[key(a, b)] = depth[key(i, j)] + 1; stack.push([a, b]);
    }
    for (let k = 0; k < 7; k++) { const i = Math.floor(r() * (cw - 1)), j = 1 + Math.floor(r() * (ch - 2)), [cx, cy] = cell(i, j); if (r() < 0.5) obj[ti(cx + 1, cy)] = O.NONE; else obj[ti(cx, cy + 1)] = O.NONE; }
    obj[ti(x0 + w - 1, y0 + 1)] = O.NONE;
    let goal = [0, 0];
    Object.keys(depth).forEach((k) => { if (depth[k] > depth[key(...goal)]) goal = k.split(',').map(Number); });
    W.mazePath = [];
    for (let c = goal; c; c = par[key(...c)]) { const [cx, cy] = cell(...c), p = par[key(...c)]; W.mazePath.push([cx, cy]); if (p) { const [px, py] = cell(...p); W.mazePath.push([(cx + px) / 2, (cy + py) / 2]); } }
    const [gx, gy] = cell(...goal);
    addProp('chest', gx + 0.5, gy + 0.6, { r: 8, act: 'Open', reward: { key: 'forest', xp: 40 } });
    // maze dwellers, placed away from the entrance and the chest
    const cells = Object.keys(depth).filter((k) => depth[k] > 5 && k !== key(...goal)).map((k) => k.split(',').map(Number)), used = new Set();
    ['lurker', 'creeper', 'lurker', 'creeper', 'lurker', 'creeper', 'lurker', 'creeper', 'lurker'].forEach((type) => {
      for (let n = 0; n < 40; n++) { const c = cells[Math.floor(r() * cells.length)], k = key(...c); if (used.has(k)) continue; used.add(k); const [cx, cy] = cell(...c); W.spawns.push({ type, x: (cx + 0.5) * TILE, y: (cy + 0.5) * TILE }); break; }
    });
  }
  // Forest 2: the Moth Nest, a guarded chest
  clearCircle(32.5, 14.5, 3.6);
  addProp('chest', 32.5, 13.6, { r: 10, act: 'Open', guard: 'nest', reward: { key: 'forest', xp: 30, marks: 10 } });
  guards('nest', [['wisp', 30, 12], ['wisp', 35, 12], ['wisp', 32, 17], ['hog', 29, 15], ['hog', 36, 16]]);
  // Desert 1: the Buried Vault, a block puzzle
  clearCircle(10.5, 103.5, 7.2);
  for (let y = 98; y <= 106; y++) for (let x = 6; x <= 14; x++) {
    const ix = x - 7, iy = y - 99, inside = ix >= 0 && iy >= 0 && ix < 7 && iy < 7, ch = inside ? SOKO_ROWS[iy][ix] : '#';
    ground[ti(x, y)] = G.STONE; obj[ti(x, y)] = ch === '#' && !(x === 10 && y === 106) ? O.WALL : O.NONE;
    if (ch === 'B') W.blocks.push({ tx: x, ty: y, ox: 0, oy: 0, home: [x, y], room: 'vault' });
    if (ch === 'S') W.sockets.push({ tx: x, ty: y, room: 'vault' });
  }
  addProp('chest', 12.6, 107.8, { r: 10, act: 'Open', lock: 'vaultSolved', lockMsg: 'The lid is locked by a stone latch. Push all three blocks in the vault onto the three slots.', reward: { key: 'desert', xp: 40, marks: 15 } });
  addProp('lever', 8.4, 107.8, { r: 6, act: 'Reset blocks', room: 'vault' });
  // Desert 2: the Scorpion Pit
  clearCircle(84.5, 106.5, 3.8);
  addProp('chest', 84.5, 105.6, { r: 10, act: 'Open', guard: 'pit', reward: { echo: 1, xp: 30, marks: 35 } });
  guards('pit', [['skitter', 82, 104], ['skitter', 87, 108], ['skitter', 84, 109], ['tumble', 81, 107], ['tumble', 87, 104]]);
  // Desert 3: the Mirror Court. Turn the mirrors so the beam reaches the crystal.
  clearCircle(52.5, 105, 7.4);
  W.court = { x0: 49, y0: 101 };
  for (let y = 100; y <= 108; y++) for (let x = 48; x <= 56; x++) {
    const ix = x - 49, iy = y - 101, inside = ix >= 0 && iy >= 0 && ix < 7 && iy < 7, ch = inside ? MIRROR.rows[iy][ix] : '#';
    ground[ti(x, y)] = G.STONE; obj[ti(x, y)] = ch === '#' && !(x === 52 && y === 108) ? O.WALL : O.NONE;
    if (ch === 'M') { const m = { tx: x, ty: y, s: 0 }; W.mirrors.push(m); addProp('mirror', x + 0.5, y + 0.75, { r: 10, act: 'Turn mirror', m }); }
    if (ch === 'T') addProp('crystal', x + 0.5, y + 0.75, { r: 9 });
  }
  obj[ti(48, 101 + MIRROR.emit)] = O.NONE; ground[ti(48, 101 + MIRROR.emit)] = G.CLIFF;
  addProp('emitter', 48.5, 101 + MIRROR.emit + 0.8, { r: 0 });
  addProp('chest', 54.7, 109.7, { r: 10, act: 'Open', lock: 'mirrorSolved', lockMsg: 'The lid is locked by a stone latch. Inside the court, turn the mirrors until the beam of light reaches the crystal.', reward: { key: 'desert', xp: 40, marks: 15 } });
  // Mountains 3: the Bell Terrace, a logic riddle
  clearCircle(128.5, 28.5, 5);
  [[124.8, 28.2], [126.5, 26.6], [128.5, 26], [130.5, 26.6], [132.2, 28.2]].forEach(([x, y], i) => W.pillars4.push(addProp('pillar', x, y, { r: 11, n: BELLS[i][1], animal: BELLS[i][0], set: 4, act: 'Ring the ' + BELLS[i][0] + ' bell', lit: false, glow: 0 })));
  addProp('note', 126.4, 31.2, { act: 'Read', lore: 'bells', tablet: true, r: 7 });
  addProp('chest', 130.4, 31.2, { r: 10, act: 'Open', lock: 'bellSolved', lockMsg: 'The lid is frozen shut. Ring the five bells in the one true order. The tablet beside you gives the clues.', reward: { key: 'mount', xp: 50, marks: 20 } });
  // Mountains 1: the Frozen Pond, an ice-sliding puzzle
  clearCircle(105.5, 51, 8.2);
  for (let y = 46; y <= 55; y++) for (let x = 100; x <= 110; x++) {
    const ix = x - 101, iy = y - 47, inside = ix >= 0 && iy >= 0 && ix < 9 && iy < 8, ch = inside ? ICE_ROWS[iy][ix] : '#';
    ground[ti(x, y)] = ch === 'G' || !inside ? G.STONE : G.ICE; obj[ti(x, y)] = ch === '#' && !(x === 105 && y === 55) ? O.WALL : O.NONE;
  }
  obj[ti(110, 52)] = O.NONE; ground[ti(110, 52)] = G.CLIFF;
  addProp('chest', 110.5, 52.6, { r: 10, act: 'Open', reward: { key: 'mount', xp: 40, marks: 15 } });
  // Mountains 2: the Wolf Den
  clearCircle(128.5, 52.5, 3.8);
  addProp('chest', 128.5, 51.6, { r: 10, act: 'Open', guard: 'wden', reward: { key: 'mount', xp: 30, marks: 15 } });
  guards('wden', [['wolf', 126, 50], ['wolf', 131, 51], ['wolf', 127, 55], ['wolf', 130, 55], ['frostmoth', 128, 49], ['frostmoth', 125, 53]]);

  // ===== Caves: a mouth on the surface, a room cut into the rock below =====
  const lateStamps = [];
  CAVES.forEach((cv) => {
    const [mx, my] = cv.mouth, [x0, y0] = cv.at;
    clearCircle(mx, my, 2.6);
    // every cave is a real rock outcrop on firm ground: no mouths standing on boardwalks, mud or water
    const tx0 = Math.floor(mx), ty0 = Math.floor(my);
    if (cv.sea) { // a sea cave: a rock headland out on the tidal flats with a dry ledge at its mouth, reached when the tide is out
      const stamp = () => { for (let y = ty0 - 4; y <= ty0 + 2; y++) for (let x = tx0 - 3; x <= tx0 + 3; x++) { const i = ti(x, y), d = dist(x + 0.5, y + 0.5, mx, my - 1.6); obj[i] = O.NONE;
        if (d < 2.9 && y < ty0) obj[i] = O.ROCK; else if (Math.abs(x - tx0) <= 1 && y >= ty0) ground[i] = G.SAND; } }; // sea-worn boulders stand behind the big stack so nothing can walk through it
      stamp(); lateStamps.push(stamp); // stamped again once the coast is finished, so nothing paints the flats back over it
    } else {
      for (let y = ty0 - 3; y <= ty0 + 3; y++) for (let x = tx0 - 3; x <= tx0 + 3; x++) { const i = ti(x, y), g0 = ground[i]; if (!inMap(x, y) || lockedTile(x, y) || dist(x + 0.5, y + 0.5, mx, my) > 2.7) continue;
        if (g0 === G.PLANK || g0 === G.MARSH || g0 === G.SHALLOW || g0 === G.DEEP) ground[i] = G.GRASS; }
    }
    addProp('cave', mx, my - 0.5, { r: cv.buried ? 18 : 26, act: cv.buried ? 'Dig out' : 'Enter cave', cave: cv.id, buried: cv.buried, sea: cv.sea });
    cv.rows.forEach((row, j) => [...row].forEach((ch, i) => {
      const x = x0 + i, y = y0 + j, px = x + 0.5, py = y + 0.5;
      if (ch === '#') return;
      ground[ti(x, y)] = G.CAVE;
      if (ch === 'E') { cv.inside = [px * TILE, (py - 1) * TILE]; addProp('exit', px, py + 0.3, { r: 0, act: 'Leave cave', cave: cv.id }); }
      else if (ch === 'C') addProp('chest', px, py + 0.2, { r: 10, act: 'Open', guard: cv.boss ? cv.id : undefined, reward: cv.chest });
      else if (CAVE_CH[ch]) W.spawns.push({ type: CAVE_CH[ch], x: px * TILE, y: py * TILE, guard: cv.boss ? cv.id : undefined });
      else if (ch === 'M') W.spawns.push({ type: cv.boss, x: px * TILE, y: py * TILE, guard: cv.id });
    }));
    cv.outside = [mx * TILE, (my + 1.6) * TILE];
  });

  // Reedhaven, a second village on stilts in the Deep Swamp
  clearCircle(112.5, 72.5, 4.8, G.MARSH);
  addProp('hut', 110.4, 70.8, { r: 26 }); addProp('hut', 115.2, 70.4, { r: 26 });
  addProp('campfire', 112.5, 73.6, { r: 12, act: 'Rest', fire: 'reed' });
  addProp('npc', 114.6, 74.2, { r: 9, who: 'wren', act: 'Talk' });
  clearCircle(104.5, 84.5, 3.8, G.MARSH);
  addProp('chest', 104.5, 83.6, { r: 10, act: 'Open', guard: 'toads', reward: { heart: 1, marks: 20, xp: 30 } });
  guards('toads', [['toad', 102, 83], ['toad', 107, 84], ['toad', 104, 87], ['toad', 106, 81]]);
  // Desert: the prospector, and sandy X marks only a shovel can open
  addProp('npc', 57.4, 87.4, { r: 9, who: 'marl', act: 'Talk' });
  [[104.5, 96.5, { marks: 25, xp: 10 }], [126.5, 98.5, { marks: 30, xp: 10 }], [120.5, 108.5, { echo: 1, marks: 15, xp: 15 }], [70.5, 80.5, { marks: 20, xp: 10 }]].forEach(([x, y, r]) => { clearCircle(x, y, 1.6); addProp('dig', x, y, { act: 'Dig', reward: r }); });
  MAP_DIGS.forEach((d, n) => { clearCircle(d.at[0], d.at[1], 1.6); addProp('dig', d.at[0], d.at[1], { act: 'Dig', map: n + 1, reward: d.reward }); }); // Marl's map
  // Mountains: icicles over the Mountain Stone. Shoot one down on the White Alpha to stun it.
  [[114.5, 37.2], [122.5, 37.2], [114.5, 44.4], [122.5, 44.4]].forEach(([x, y]) => addProp('icicle', x, y, { r: 9 }));
  // arrow reeds only grow in the snow
  { const r2 = mulberry(77); let n = 0, g2 = 0; while (n < 9 && g2++ < 4000) { const x = 99 + Math.floor(r2() * 33), y = 10 + Math.floor(r2() * 50); if (ground[ti(x, y)] === G.SNOW && obj[ti(x, y)] === O.NONE && !W.props.some((p) => dist(p.x, p.y, (x + 0.5) * TILE, (y + 0.5) * TILE) < 70)) { W.pickups.push({ id: 'arrow' + n, type: 'arrows', x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }); n++; } } }

  // Meadow Arena
  clearCircle(56.5, 42.5, 5.2, G.STONE, 4.2);
  addProp('horn', 56.5, 39.6, { r: 8, act: 'Blow the horn', arena: 'meadow' });

  // ----- The Desert -----
  clearCircle(60.5, 84.5, 5.4);
  for (let y = 79; y <= 86; y++) for (let x = 57; x <= 66; x++) { const d = dist(x + 0.5, y + 0.5, 62, 82.4); if (d <= 1.5) ground[ti(x, y)] = G.DEEP; else if (d <= 2.6) ground[ti(x, y)] = G.SHALLOW; }
  [[58, 81], [65, 80], [65, 84], [59, 79]].forEach(([x, y]) => { obj[ti(x, y)] = O.TREE; });
  addProp('campfire', 59.5, 87.2, { r: 12, act: 'Rest', fire: 'oasis' });
  addProp('note', 62.8, 86.6, { act: 'Read', lore: 'oasis', tablet: true, r: 7 });
  clearCircle(30.5, 100.5, 7.4, G.STONE, 5.4);
  addProp('stone', 30.5, 100.5, { r: 22, act: 'Touch', set: 2 });
  [[34.5, 100.5, 1], [26.5, 100.5, 2], [30.5, 96.5, 3], [30.5, 104.5, 4]].forEach(([x, y, n]) => W.pillars2.push(addProp('pillar', x, y, { r: 11, n, set: 2, act: 'Ring', lit: false, glow: 0 })));
  clearCircle(14.5, 87.5, 4.2, G.STONE, 2.6);
  [[12, 85], [13, 85], [16, 85], [17, 86], [12, 88]].forEach(([x, y]) => { obj[ti(x, y)] = O.WALL; });
  addProp('chest', 14.5, 86.6, { r: 10, act: 'Open', reward: { heart: 1, xp: 30, marks: 20 } });
  addProp('note', 16.2, 88.6, { act: 'Read', lore: 'ruin', tablet: true, r: 7 });
  clearCircle(75.5, 100.5, 5.6, G.STONE, 4.4);
  addProp('horn', 75.5, 97.4, { r: 8, act: 'Blow the horn', arena: 'desert' });

  // Thorn-locked groves: seen early, opened later with the Thorn Cutter
  const grove = (cx, cy, dx, dy, g) => {
    for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 4; x++) {
      const d = dist(x, y, cx, cy), i = ti(x, y);
      if (d <= 2.5) { obj[i] = O.NONE; ground[i] = g; }
      else if (d <= 3.7) { obj[i] = O.WALL; if (SOLID_G(ground[i]) || ground[i] === G.SHALLOW) ground[i] = g; }
    }
    obj[ti(cx + 3 * dx, cy + 3 * dy)] = O.BRAMBLE;
    for (let k = 4; k <= 5; k++) {
      const i = ti(cx + k * dx, cy + k * dy);
      obj[i] = O.NONE;
      if (SOLID_G(ground[i])) ground[i] = G.PLANK;
    }
  };
  grove(47, 45, 0, 1, G.GRASS);
  addProp('chest', 47.5, 44.6, { r: 10, act: 'Open', reward: { heart: 1, xp: 25, marks: 8 } });
  grove(8, 22, 1, 0, G.FOREST);
  addProp('oak', 8.5, 21.3, { r: 20 });
  addProp('chest', 7.2, 23.6, { r: 10, act: 'Open', reward: { echo: 2, marks: 10, xp: 30 } });
  addProp('note', 9.9, 23.4, { act: 'Read', lore: 'oak' });
  grove(88, 40, -1, 0, G.MARSH);
  addProp('chest', 88.5, 39.8, { r: 10, act: 'Open', reward: { stamina: 20, xp: 25, marks: 8 } });
  addProp('note', 83.4, 41.6, { act: 'Read', lore: 'mire' });

  // Hidden glyph caches
  GLYPHS.forEach((g) => {
    const x = Math.floor(g.x), y = Math.floor(g.y), i = ti(x, y);
    obj[i] = O.NONE;
    if (SOLID_G(ground[i]) && y >= 9) ground[i] = y > 72 ? G.SAND : x > 93 ? G.SNOW : G.MARSH;
    addProp('glyph', g.x, g.y, { act: 'Dig', gid: g.id, reward: g.r, vis: 0 });
  });

  genSaga(clearCircle, carve, guards);
  lateStamps.forEach((f) => f());
  W.solids = W.props.filter((p) => p.r > 0);

  // 4. Resource nodes and creature homes, placed by a fixed seed
  // only place things where the player can eventually walk (thorn walls and the gate count as passable)
  const reach = new Uint8Array(MAP_W * MAP_H), stack = [[34, 56], [146, 77]];
  const pass = (x, y) => inMap(x, y) && ((y === 71 && (x === 30 || x === 31)) || (!SOLID_G(ground[ti(x, y)]) && obj[ti(x, y)] !== O.WALL && obj[ti(x, y)] !== O.HEDGE));
  reach[ti(34, 56)] = 1; reach[ti(146, 77)] = 1;
  while (stack.length) {
    const [x, y] = stack.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (pass(nx, ny) && !reach[ti(nx, ny)]) { reach[ti(nx, ny)] = 1; stack.push([nx, ny]); } }
  }
  W.reach = reach;
  const rng = mulberry(90210);
  const tryPlace = (ok, n, out, minGap) => {
    let guard = 0;
    while (n > 0 && guard++ < 6000) {
      const x = 4 + Math.floor(rng() * (MAP_W - 8)), y = 10 + Math.floor(rng() * (OVER_H - 16));
      if (!walkable(x, y) || !reach[ti(x, y)] || !ok(x, y)) continue;
      if (W.solids.some((p) => dist(p.x, p.y, (x + 0.5) * TILE, (y + 0.5) * TILE) < p.r + 26)) continue;
      if (out.some((q) => dist(q.tx, q.ty, x, y) < minGap)) continue;
      out.push({ tx: x, ty: y });
      n--;
    }
  };
  const farCamp = (x, y, d) => dist(x, y, CAMP.x, CAMP.y) > d;
  const res = { sunpetal: [B.GRASS, G.GRASS], resin: [B.FOREST, G.FOREST], reed: [B.WET, G.MARSH] };
  Object.keys(res).forEach((type) => {
    const list = [];
    tryPlace((x, y) => W.biome[ti(x, y)] === res[type][0] && W.ground[ti(x, y)] === res[type][1] && W.obj[ti(x, y)] === O.NONE && farCamp(x, y, 11), 13, list, 5);
    list.forEach((q, n) => W.pickups.push({ id: type + n, type, x: (q.tx + 0.5) * TILE, y: (q.ty + 0.5) * TILE }));
  });
  const all = [];
  const homeOk = (b, grounds) => (x, y) => W.biome[ti(x, y)] === b && grounds.includes(W.ground[ti(x, y)]) && W.obj[ti(x, y)] === O.NONE &&
    farCamp(x, y, 16) && !CAVES.some((cv) => dist(x, y, cv.mouth[0], cv.mouth[1]) < 9) && !(x <= 20 && y >= 26 && y <= 51) && dist(x, y, 32, 14) > 6 && dist(x, y, 56, 42) > 8 && !LANDMARKS.some((l) => (l.y > 72 || l.x > 93) && dist(x, y, l.x, l.y) < 8) && dist(x, y, 47, 45) > 5 && dist(x, y, 8, 22) > 5 && dist(x, y, 88, 40) > 5 && dist(x, y, 45, 19) > 9 && dist(x, y, 22, 26) > 6 && dist(x, y, 71, 46) > 6 && dist(x, y, 15, 60) > 6;
  [['hog', B.GRASS, [G.GRASS]], ['wisp', B.FOREST, [G.FOREST]], ['snapper', B.WET, [G.SHALLOW, G.MARSH]], ['tumble', B.SAND, [G.SAND]], ['skitter', B.SAND, [G.SAND]], ['wolf', B.SNOW, [G.SNOW]], ['frostmoth', B.SNOW, [G.SNOW]], ['snowball', B.SNOW, [G.SNOW]],
    ['toad', B.DEEP, [G.MARSH, G.SHALLOW]], ['snapper', B.DEEP, [G.SHALLOW], 4], ['hog', B.FOREST, [G.FOREST], 3], ['wisp', B.WET, [G.MARSH], 3], ['wisp', B.SAND, [G.SAND], 3],
    ['jelly', B.COAST, [G.SAND, G.TIDE], 5], ['urchin', B.COAST, [G.SAND], 4], ['chestcrab', B.COAST, [G.SAND], 3], ['deckhand', B.COAST, [G.SAND, G.TIDE], 5], ['harpooner', B.COAST, [G.SAND], 3], ['golem', B.SAND, [G.GLASS], 5], ['ray', B.SAND, [G.GLASS], 3], ['ram', B.SNOW, [G.SNOW], 4], ['icebat', B.SNOW, [G.SNOW], 4]].forEach(([type, b, gs, n]) => {
    const list = [];
    tryPlace(homeOk(b, gs), n || SPAWN_COUNTS[type], list, 6);
    list.forEach((q) => { all.push(q); W.spawns.push({ type, x: (q.tx + 0.5) * TILE, y: (q.ty + 0.5) * TILE }); });
  });
  [[75, 34], [85, 33], [69, 50]].forEach(([tx, ty]) => { const [x, y] = nearestOpen(tx, ty); W.spawns.push({ type: 'mossback', x, y }); });
  [[12, 90], [17, 89]].forEach(([tx, ty]) => { const [x, y] = nearestOpen(tx, ty); W.spawns.push({ type: 'skitter', x, y }); });
  [[31.5, 51.2], [37.2, 56.4], [29.4, 55.8]].forEach(([x, y]) => W.spawns.push({ type: 'hen', x: x * TILE, y: y * TILE }));
}

/** Nearest walkable tile centre to a tile coordinate. */
function nearestOpen(tx, ty) {
  for (let r = 0; r < 8; r++) for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++)
    if (walkable(x, y) && W.ground[ti(x, y)] !== G.SHALLOW) return [(x + 0.5) * TILE, (y + 0.5) * TILE];
  return [(tx + 0.5) * TILE, (ty + 0.5) * TILE];
}

// ---------- Collision ----------
const _rect = [0, 0, 0, 0];
function blockAt(tx, ty) { return W.blocks.find((b) => b.tx === tx && b.ty === ty); }
function solidRect(tx, ty) {
  const px = tx * TILE, py = ty * TILE;
  if (!inMap(tx, ty)) { _rect[0] = px; _rect[1] = py; _rect[2] = px + TILE; _rect[3] = py + TILE; return _rect; }
  const i = ti(tx, ty), o = W.obj[i];
  let g = W.ground[i];
  if (g === G.DEEP && W.swim) g = G.SHALLOW; else if (g > 16 && !(W.wade && g === G.TIDE) && sagaPhaseSolid(g, tx, ty)) g = G.CLIFF; // W.wade: creatures wade the flooded flats, only the explorer is stopped by the tide
  if (SOLID_G(g) || o === O.WALL || o === O.HEDGE || o === O.BRAMBLE || o === O.GATE || blockAt(tx, ty)) { _rect[0] = px; _rect[1] = py; _rect[2] = px + TILE; _rect[3] = py + TILE; return _rect; }
  if (TREE_O(o)) { _rect[0] = px + 9; _rect[1] = py + 12; _rect[2] = px + 23; _rect[3] = py + 28; return _rect; }
  if (o === O.DRIFT) { _rect[0] = px; _rect[1] = py; _rect[2] = px + TILE; _rect[3] = py + TILE; return _rect; }
  if (o === O.ROCK) { _rect[0] = px + 5; _rect[1] = py + 9; _rect[2] = px + 27; _rect[3] = py + 28; return _rect; }
  return null;
}
function pointSolid(px, py) {
  const r = solidRect(Math.floor(px / TILE), Math.floor(py / TILE));
  return !!r && px >= r[0] && px <= r[2] && py >= r[1] && py <= r[3];
}
/** Push a circle out of solid tiles and props. Returns true if it touched something. */
function resolveBody(e, r, fly) {
  let hit = false;
  W.swim = e === P && !!S.tools.flippers;
  const x0 = Math.floor((e.x - r) / TILE), x1 = Math.floor((e.x + r) / TILE), y0 = Math.floor((e.y - r) / TILE), y1 = Math.floor((e.y + r) / TILE);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const q = solidRect(tx, ty);
    if (!q) continue;
    if (fly && inMap(tx, ty) && W.ground[ti(tx, ty)] !== G.CLIFF && W.ground[ti(tx, ty)] !== G.ROCK && W.obj[ti(tx, ty)] !== O.GATE) continue;
    const cx = clamp(e.x, q[0], q[2]), cy = clamp(e.y, q[1], q[3]);
    let dx = e.x - cx, dy = e.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    hit = true;
    if (d2 > 0.0001) { const d = Math.sqrt(d2); e.x += (dx / d) * (r - d); e.y += (dy / d) * (r - d); }
    else {
      const l = e.x - q[0], rr = q[2] - e.x, t = e.y - q[1], b = q[3] - e.y, m = Math.min(l, rr, t, b);
      if (m === l) e.x = q[0] - r; else if (m === rr) e.x = q[2] + r; else if (m === t) e.y = q[1] - r; else e.y = q[3] + r;
    }
  }
  if (!fly) for (const p of W.solids) {
    if (p.gone) continue;
    const dx = e.x - p.x, dy = e.y - p.y, rr = r + p.r, d2 = dx * dx + dy * dy;
    if (d2 < rr * rr && d2 > 0.0001) { const d = Math.sqrt(d2); e.x += (dx / d) * (rr - d); e.y += (dy / d) * (rr - d); hit = true; }
  }
  return hit;
}
function moveBody(e, dx, dy, r, fly) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
  let hit = false;
  for (let k = 0; k < n; k++) { e.x += dx / n; e.y += dy / n; if (resolveBody(e, r, fly)) hit = true; }
  return hit;
}
