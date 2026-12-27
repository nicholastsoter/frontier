'use strict';
/* mountain.js: the Northern Mountains.
   The overworld keeps only the approach: the ridge road, the gully, the foothills and one gate in the cliff (MT.gate).
   Behind the gate the mountain is a land of its own, below the other maps (MT.zx, MT.zy, 96 x 80 tiles), climbed over ten heights:
     0 the Foot, 1 the Frozen Pond, 2 the Lodge Terrace, 4 the Shoulder, 5 the Forecourt, 6 the two flanks (Snowball Field in the
     west, Wolf Den in the east), 7 the court of the Mountain Stone, 8 the Narrow Shelf, 9 the summit. 3 and 7 are also small ledges.
   Inside this file positions in the zone are written as local tiles (0..95, 0..79); mz() turns them into map tiles.
   Part 1 lays the mountain out (it runs right after genLevels), part 2 is rules, saves and story, part 3 paints it, part 4 is what moves. */

// ---------- 0. The gate ----------
/** May the player go through the gate at the foot of the mountain? This is the only way in, so anything that should keep
    somebody out belongs here. It is asked each time the gate is used. Return false and MT_GATE_SHUT is shown instead. */
function mtColdGate() { return typeof coldOK !== 'function' || coldOK(); } // quest_coat.js: no Featherdown Cloak, no mountain
const MT_GATE_SHUT = { title: 'The Mountain Gate', text: ['You cannot go up yet.'] }; // the refusal, in the same form as say(title, lines)

// ---------- 1. Layout ----------
const MT = {
  x0: 98, x1: 132, y0: 9, y1: 60,                 // the footprint on the overworld
  zx: 8, zy: 424, zw: 96, zh: 80,                 // the zone
  on: false, runs: [], paths: [], falls: [], stairs: [], ladders: [], river: [], bridges: [],
  gate: [116.5, 54.0],                            // in the overworld
  at: [70, 142],
  rows: ['#################', '#######.X.#######', '#####.....#######', '####..b..########', '####...#####..###', '#####...###...C##', '#######.....c..##', '#########.....###', '####......#######', '###....b.########', '###.......#######', '#####..E..#######', '#################'],
  perch: [[65, 66, 30], [62, 66, 22], [30, 31, 28]], // zone tiles [x0, x1, y]: ledges two heights above the court where a frost moth sits
  gorges: [[55, 35, 58, 39], [19, 15, 21, 17]],   // zone tiles
  gat: [92, 142],                                 // the Ice Grotto, behind the frozen fall
  grows: ['#############', '####.....####', '###.......###', '###.......###', '####.....####', '#####...#####', '#####.E.#####', '#############'],
};
const mz = (x, y) => [x + MT.zx, y + MT.zy];
/** Places inside the zone. */
Object.assign(MT, { stone: mz(48.5, 25.5), bells: mz(26.5, 36.6), den: mz(77.5, 28), lodge: mz(22.5, 52.5), door: mz(48.5, 10), cave: mz(24.5, 40.4), pond: mz(69.5, 53.5),
  low: mz(82.5, 41.4), high: mz(85.5, 34.4), grot: mz(61.5, 41.4), arrive: mz(44.5, 66.2), ball: mz(19.5, 26.5), pondBox: mz(64, 48), field: mz(15, 23) });
const mtZone = (x, y) => x >= MT.zx && x < MT.zx + MT.zw && y >= MT.zy && y < MT.zy + MT.zh;
const mtZonePx = (x, y) => mtZone(Math.floor(x / TILE), Math.floor(y / TILE));
const mtPondAt = (x, y) => { const [a, b] = MT.pondBox; return x >= a && x < a + 11 && y >= b && y < b + 10; };
const mtSaved = { lm: null };
SEALS.mount.need = 4; SEALS.mount.where = 'Search the Frozen Pond, the Wolf Den, the Bell Terrace and the Snowball Field';
/** The world generator reads these tables, so they are put back before each run and moved again after it. */
function mtTables(moved) {
  const ids = { mstone: MT.stone, bells: MT.bells, wden: MT.den, lodge: MT.lodge, door: MT.door, cave5: MT.cave, icecave: MT.pond }, lm = (id) => LANDMARKS.find((q) => q.id === id), zn = (id) => ZONES.find((z) => z.id === id);
  if (!mtSaved.lm) { mtSaved.lm = {}; for (const id in ids) mtSaved.lm[id] = [lm(id).x, lm(id).y]; mtSaved.cave = CAVES.find((c) => c.id === 'cave5').mouth; mtSaved.sky = zn('sky').mouth; }
  for (const id in ids) { const l = lm(id), p = moved ? ids[id] : mtSaved.lm[id]; l.x = p[0]; l.y = p[1]; }
  const cv = CAVES.find((c) => c.id === 'cave5'); cv.mouth = moved ? MT.gate : mtSaved.cave; zn('sky').mouth = moved ? MT.gate : mtSaved.sky; // `mouth` is where the overworld map shows you: at the gate
  for (let i = CAVES.length - 1; i >= 0; i--) if (CAVES[i].id.startsWith('mt')) CAVES.splice(i, 1);
  for (let i = LANDMARKS.length - 1; i >= 0; i--) if (LANDMARKS[i].id === 'mgate' || LANDMARKS[i].id === 'mball') LANDMARKS.splice(i, 1);
  if (!moved) return;
  LANDMARKS.push({ id: 'mgate', name: 'The Mountain Gate', x: MT.gate[0], y: MT.gate[1] + 1, r: 4, sub: 'The way up the mountain starts here' }, { id: 'mball', name: 'The Snowball Field', x: MT.ball[0], y: MT.ball[1], r: 6, sub: 'Someone left a big snowball here' });
  if (!zn('mount')) ZONES.push({ id: 'mount', name: 'The Northern Mountains', mouth: MT.gate });
  zn('lab3').mouth = zn('lab4').mouth = MT.gate;
  cv.outside = [MT.cave[0] * TILE, (MT.cave[1] + 1.2) * TILE];
  const [ax, ay] = MT.at, [gx, gy] = MT.gat, put = (id, name, m, at, rows, inn) => CAVES.push({ id, name, mouth: MT.gate, at, rows, chest: { mt: 1 }, inside: [inn[0] * TILE, inn[1] * TILE], outside: [m[0] * TILE, (m[1] + 1.2) * TILE] });
  put('mtunnel', 'Windworn Tunnel', MT.low, MT.at, MT.rows, [ax + 7.5, ay + 10.5]); put('mtunnel2', 'Windworn Tunnel', MT.high, MT.at, MT.rows, [ax + 8.5, ay + 2.6]);
  put('mtgrotto', 'The Ice Grotto', MT.grot, MT.gat, MT.grows, [gx + 6.5, gy + 5.4]);
}
/** What stands where: the height map of the zone. Digits are heights; a cliff is cut one height per row, so it can be read off directly. */
function mtCarve() {
  const T = (x, y) => ti(x + MT.zx, y + MT.zy), set = (x, y, g, L) => { const i = T(x, y); W.ground[i] = g; W.lv[i] = L; };
  // the outline of the mountain, row by row: [row, left, right], joined by straight lines and roughened
  const out = [[1, 47, 50], [3, 42, 55], [6, 34, 63], [9, 25, 69], [12, 13, 80], [15, 10, 87], [20, 9, 89], [33, 8, 90], [46, 7, 90], [60, 6, 89], [68, 9, 87]];
  const edge = (y, k) => { for (let i = 0; i < out.length - 1; i++) if (y >= out[i][0] && y <= out[i + 1][0]) return lerp(out[i][k], out[i + 1][k], (y - out[i][0]) / (out[i + 1][0] - out[i][0])); return k === 1 ? 99 : -1; };
  for (let y = 0; y < MT.zh; y++) for (let x = 0; x < MT.zw; x++) {
    const i = T(x, y), j = Math.round((hash2(x >> 1, y >> 1, 601) - 0.5) * 2.2), inn = x >= edge(y, 1) + j && x <= edge(y, 2) + j;
    W.biome[i] = B.SNOW; W.obj[i] = O.NONE; W.face[i] = 0; W.step[i] = 0; W.lv[i] = 0; W.ground[i] = inn && y < 60 ? G.CLIFF : G.VOID;
  }
  const cut = (L, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, G.SNOW, L); };
  /** A terrace x0..x1 whose last row is `edge`, then the cliff down to height `lo`: one row per height. */
  const drop = (hi, lo, x0, x1, last) => { for (let k = 1; k <= hi - lo; k++) cut(hi - k, x0, last + k, x1, last + k); };
  const rock = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, G.CLIFF, 0); };
  // 0: the Foot
  cut(0, 8, 60, 52, 66); cut(0, 53, 61, 87, 65); for (let x = 8; x <= 87; x++) { if (x > 52) set(x, 66, G.VOID, 0); if (x > 52 && x < 84 && vnoise(x * 0.21, 9, 603) > 0.42) set(x, 65, G.VOID, 0); const h = Math.round((vnoise(x * 0.3, 3, 602) - 0.5) * 4); if (x > 52) continue; if (h > 0) for (let k = 0; k < h; k++) set(x, 67 + k, G.SNOW, 0); else for (let k = 0; k < -h; k++) set(x, 66 - k, G.VOID, 0); }
  cut(0, 41, 60, 48, 68);
  // 1: the pond terrace, shut in by rock except for a ladder at its far end
  cut(1, 59, 48, 87, 59); drop(1, 0, 59, 87, 59);
  // 2: the Lodge Terrace
  cut(2, 7, 49, 52, 57); drop(2, 0, 7, 52, 57); cut(2, 7, 56, 15, 56); cut(1, 7, 57, 15, 57); cut(0, 7, 58, 15, 59);
  // 4: the Shoulder. In the west it breaks into a ledge (3) that hangs over the lodge; in the east it looks down on the pond
  cut(4, 9, 41, 88, 46); drop(4, 2, 9, 52, 46); cut(4, 30, 41, 40, 44); cut(3, 30, 45, 40, 47); cut(2, 30, 48, 40, 48);
  rock(53, 47, 88, 47); rock(56, 46, 88, 46); rock(53, 48, 58, 60); rock(41, 47, 41, 48); rock(29, 47, 29, 48);
  // 5: the Forecourt
  cut(5, 9, 34, 88, 39); drop(5, 4, 9, 88, 39);
  cut(4, 9, 39, 27, 40); cut(4, 63, 39, 77, 40); // the edge steps back and forth, so it is not one long wall
  // 6: the flanks
  cut(6, 10, 20, 29, 32); drop(6, 5, 10, 29, 32); cut(6, 68, 20, 88, 32); drop(6, 5, 68, 88, 32);
  // 7: the court, with a ledge (6) under its west side
  cut(7, 32, 18, 64, 32); drop(7, 5, 32, 64, 32); cut(5, 32, 34, 64, 34); cut(6, 33, 28, 38, 31); cut(5, 33, 32, 38, 33);
  for (let y = 33; y <= 34; y++) for (let x = 39; x <= 64; x++) set(x, y, G.SNOW, 39 - y); // two rows of cliff: 6, then 5
  cut(7, 80, 17, 88, 21); drop(7, 6, 80, 88, 21); // a knob above the den
  // 8: the Narrow Shelf, and the Owl's Perch at the far west end
  cut(8, 38, 15, 64, 16); drop(8, 7, 38, 64, 16); cut(8, 11, 15, 35, 17); cut(8, 11, 13, 18, 14); drop(8, 6, 11, 31, 17); cut(7, 32, 18, 35, 18);
  // 9: the summit
  cut(9, 32, 10, 62, 13); cut(9, 37, 8, 60, 9); drop(9, 8, 32, 62, 13);
  // rock that stands between and on the terraces, so no terrace is one open field
  rock(36, 14, 37, 18); rock(30, 18, 31, 33); rock(65, 14, 67, 33); rock(63, 14, 64, 14); rock(32, 32, 32, 33); rock(63, 32, 64, 34);
  rock(44, 8, 53, 8); rock(37, 8, 38, 8); rock(59, 8, 60, 9); rock(9, 34, 9, 34); rock(88, 34, 88, 40); rock(68, 18, 79, 19); rock(79, 20, 79, 21); rock(88, 20, 88, 24);
  // two crevasses. The Forecourt's cuts the way to the grand stair; the one on the Shelf shuts off the Owl's Perch
  for (const [x0, y0, x1, y1] of [[55, 35, 58, 39], [19, 15, 21, 17]]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, G.CHASM, y0 === 35 ? 5 : 8);
  for (const [a, b, y] of MT.perch) for (let x = a; x <= b; x++) { set(x, y, G.SNOW, 9); set(x, y - 1, G.SNOW, 9); } // high in the rock, out of any sword's reach
  rock(18, 20, 20, 20); rock(18, 21, 18, 21); rock(20, 21, 20, 21);  // the shut niche behind the ice wall
  rock(30, 35, 33, 37); rock(31, 38, 32, 38); rock(74, 36, 76, 37); rock(10, 38, 10, 38); rock(18, 43, 21, 44); rock(66, 43, 68, 44); rock(47, 43, 47, 43); rock(33, 51, 36, 54); rock(38, 51, 38, 52); rock(8, 49, 8, 50); rock(20, 62, 22, 63); rock(60, 63, 63, 63); rock(76, 62, 79, 63); rock(37, 62, 38, 64); rock(53, 61, 55, 63);
  rock(38, 36, 40, 37); rock(18, 35, 19, 36); rock(77, 34, 80, 35); rock(9, 41, 9, 43); rock(74, 44, 79, 45); rock(56, 45, 60, 45);
  rock(41, 49, 44, 51); rock(49, 55, 52, 57); rock(7, 53, 7, 57); rock(49, 58, 52, 59); rock(27, 62, 27, 63); rock(48, 63, 50, 64); rock(66, 61, 69, 61); rock(70, 63, 71, 64);
  rock(85, 48, 87, 51); rock(59, 48, 61, 51); rock(87, 52, 87, 60); rock(76, 48, 80, 49); rock(59, 57, 62, 58); rock(59, 59, 59, 60);
  rock(68, 22, 69, 26); rock(68, 20, 71, 21); rock(83, 26, 85, 28); rock(76, 32, 80, 32); rock(76, 33, 80, 33);  rock(87, 29, 88, 33); rock(26, 24, 29, 26); rock(28, 27, 29, 29); rock(10, 20, 11, 22); rock(28, 20, 29, 21);
  rock(32, 19, 34, 26); rock(35, 19, 35, 22); rock(62, 21, 64, 26); rock(63, 27, 64, 28); rock(86, 17, 88, 18); rock(32, 10, 33, 10); rock(60, 10, 62, 10);
}
function buildMountain() {
  const IN = (x, y) => x >= MT.x0 && x <= MT.x1 && y >= 2 && y <= MT.y1, inPx = (q) => IN(Math.floor(q.x / TILE), Math.floor(q.y / TILE)), ridge = (x, y) => y >= 2 && y <= 8 && x <= 101;
  const [px0, py0] = MT.pondBox, pond = []; for (let y = 0; y < 10; y++) for (let x = 0; x < 11; x++) { const i = ti(100 + x, 46 + y); pond.push([px0 + x, py0 + y, W.ground[i], W.obj[i]]); } // the ice puzzle moves tile by tile
  // --- wipe the old hills, and whatever genLevels put on them ---
  W.props = W.props.filter((p) => !(p.y < OVER_H * TILE && inPx(p) && ['chest@103.5,28.6', 'chest@106.5,33.6', 'chest@121.5,53.6'].includes(p.id)));
  W.pickups = W.pickups.filter((p) => !(inPx(p) && p.id.startsWith('lv'))); W.spawns = W.spawns.filter((s) => !inPx(s));
  for (let y = 0; y <= MT.y1; y++) for (let x = 93; x <= MT.x1; x++) { const i = ti(x, y); W.lv[i] = 0; W.face[i] = 0; W.step[i] = 0; if (x < MT.x0 || ridge(x, y)) continue; W.ground[i] = G.CLIFF; W.obj[i] = O.NONE; W.biome[i] = B.SNOW; }
  // --- the approach: Windfall Gully, down from the ridge road, and the foothills ---
  const cut = (L, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = ti(x, y); W.ground[i] = G.SNOW; W.lv[i] = L; } }, rock = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) W.ground[ti(x, y)] = G.CLIFF; };
  cut(0, 98, 9, 101, 13); cut(0, 98, 14, 100, 45); cut(0, 101, 16, 101, 20); cut(0, 101, 31, 102, 35); cut(0, 98, 46, 99, 55); cut(0, 98, 56, 132, 59); cut(0, 104, 60, 126, 60); cut(0, 112, 54, 132, 55);
  rock(98, 58, 100, 59); rock(130, 58, 132, 59); rock(98, 9, 98, 11); rock(132, 54, 132, 55);
  // ledges of the mountain above, only there to be looked at: no stair or ladder touches them
  cut(3, 121, 47, 130, 50); for (let k = 0; k < 3; k++) cut(2 - k, 121, 51 + k, 130, 51 + k); cut(2, 104, 47, 110, 49); cut(1, 104, 50, 110, 50); cut(0, 104, 51, 110, 51);
  cut(5, 108, 33, 118, 36); cut(4, 108, 37, 118, 37); cut(3, 108, 38, 118, 38); cut(4, 104, 20, 111, 23); cut(3, 104, 24, 111, 24); cut(2, 104, 25, 111, 25);
  // --- the zone ---
  mtCarve(); for (const [x, y, g, o] of pond) { const i = ti(x, y); W.ground[i] = g; W.obj[i] = o; W.lv[i] = 1; W.face[i] = 0; }
  const Y0_ = MT.zy, boxes = [[MT.x0, 1, MT.x1, MT.y1], [MT.zx, MT.zy + 1, MT.zx + MT.zw - 1, MT.zy + MT.zh - 1]], hardG = (g) => g === G.CLIFF || g === G.VOID || g === G.CHASM;
  for (const [x0, y0, x1, y1] of boxes) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = ti(x, y), n = ti(x, y - 1); if (!hardG(W.ground[i]) && (!hardG(W.ground[n]) || W.ground[n] === G.CHASM) && !mtPondAt(x, y) && W.lv[n] > W.lv[i]) W.face[i] = 1; }
  // small outcrops that stand free on a terrace are drawn as crags, not as walls: [tiles], by the level they stand on
  MT.crag = new Set(); MT.crags = []; { const seen = new Set(); for (let y = Y0_ + 1; y < Y0_ + MT.zh; y++) for (let x = MT.zx; x < MT.zx + MT.zw; x++) {
    if (W.ground[ti(x, y)] !== G.CLIFF || seen.has(ti(x, y))) continue; const q = [[x, y]], all = [], lvl = new Set(); seen.add(ti(x, y)); let free = true;
    while (q.length) { const [a, b] = q.pop(); all.push([a, b]); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = ti(a + dx, b + dy), g = W.ground[i]; if (g === G.CLIFF) { if (!seen.has(i)) { seen.add(i); q.push([a + dx, b + dy]); } } else if (g === G.VOID || W.face[i]) free = false; else lvl.add(W.lv[i]); } }
    if (!free || lvl.size !== 1 || all.length > 24 || all.some((t) => mtPondAt(...t))) continue; /* the pond's chest stands on a rock tile of its own */ for (const [a, b] of all) { MT.crag.add(ti(a, b)); W.lv[ti(a, b)] = [...lvl][0]; } MT.crags.push(all);
  } }
  // --- ways up. In map tiles: stairs [x0, x1, top row, rows, grand], ladders [x, top row, rows] ---
  const X = MT.zx, Y = MT.zy, st = (x, y, k) => { W.step[ti(x, y)] = k; };
  MT.stairs = [[30, 31, 58, 2], [46, 50, 33, 2, 1], [61, 62, 17, 1]].map(([a, b, y, n, g]) => [a + X, b + X, y + Y, n, g]);
  MT.ladders = [[11, 47, 2], [41, 14, 1], [12, 33, 1], [84, 60, 1]].map(([x, y, n]) => [x + X, y + Y, n]);
  MT.falls = [[56, 57, 14, 1], [56, 57, 17, 1], [56, 57, 33, 2], [56, 57, 40, 1], [47, 48, 47, 2], [45, 46, 58, 2]].map(([a, b, y, n]) => [a + X, b + X, y + Y, n]).concat([[125, 126, 51, 3]]);
  for (const [x0, x1, y, n] of MT.stairs) for (let k = 0; k < n; k++) for (let x = x0; x <= x1; x++) st(x, y + k, 1);
  for (const [x, y, n] of MT.ladders) for (let k = 0; k < n; k++) st(x, y + k, 2);
  for (const [x0, x1, y, n] of MT.falls) for (let k = 0; k < n; k++) for (let x = x0; x <= x1; x++) st(x, y + k, 9);
  for (const [cx, cy] of [MT.low, MT.high, MT.grot, MT.cave]) for (let d = -1; d <= 1; d++) st(Math.floor(cx) + d, Math.floor(cy) - 1, 8);
  // --- the frozen river, one reach per terrace: pools [x, y, rx, ry in pixels], the channel out of them, and the fall it goes over [centre x, first cliff row, rows] ---
  const zp = (l) => l.map(([x, y, ...r]) => [x + X, y + Y, ...r]);
  MT.river = [
    { pools: [[57.1, 11.5, 33, 20]], ch: [[57.1, 11.6], [57.3, 12.6], [57.02, 13.4], [57, 14.1]], fall: [57, 14, 1] },
    { pools: [[57, 15.36, 26, 9.5]], ch: [[57, 15.4], [57.08, 16.2], [57, 17.1]], fall: [57, 17, 1] },
    { pools: [[57, 18.44, 28, 12.5]], ch: [[57, 18.5], [57.5, 20.1], [58.2, 22], [58, 24], [58.6, 26.2], [58.1, 28.4], [57.3, 30.4], [57, 33.1]], fall: [57, 33, 2] },
    { gorge: 1, pools: [[57, 35.5, 32, 14]], ch: [[57, 35.6], [56.7, 36.9], [57.2, 38.3], [57, 40.1]], fall: [57, 40, 1] }, // here it lies at the bottom of the crevasse
    { pools: [[57, 41.5, 29, 12.5]], ch: [[57, 41.6], [56.3, 42.7], [54.2, 43.5], [51.6, 43.8], [49.2, 44.5], [48.2, 45.8], [48, 47.1]], fall: [48, 47, 2] },
    { pools: [[48, 49.5, 32, 14]], ch: [[48, 49.6], [48.4, 51], [47.6, 52.8], [47.9, 54.8], [46.6, 56.4], [46, 58.1]], fall: [46, 58, 2] },
    { pools: [[46, 60.7, 44, 19]] },
  ].map((r) => ({ gorge: r.gorge, pools: zp(r.pools), ch: r.ch && zp(r.ch), fall: r.fall && [r.fall[0] + X, r.fall[1] + Y, r.fall[2]] })).concat([{ pools: [[126.4, 48.7, 34, 17]], ch: [[126.4, 48.8], [126.1, 49.8], [126, 51.1]], fall: [126, 51, 3] }, { pools: [[126, 54.6, 36, 15]] }]);
  MT.bridges = zp([[58.15, 24.2], [52.4, 43.75], [47.75, 53.6]]);
  // --- trodden paths ---
  MT.paths = [
    [[44.5, 68], [44.2, 65], [42, 63.8], [36, 61.6], [31.2, 60.8], [31, 60]], [[31, 57], [30.6, 56], [27, 55.4], [23.5, 55]], [[23, 55], [18, 54.6], [13, 52.6], [11.5, 50.4], [11.5, 49.2]], [[31, 56.4], [38, 56], [44, 54.2], [47.7, 53.6], [50.6, 53.4]],
    [[11.5, 46.8], [12.6, 45.2], [16, 45.6], [24, 45.6], [28, 43.4], [35, 42.6], [43, 43], [46, 42.2], [50.6, 42.9], [55, 44.6], [61.6, 45], [70, 45.1], [77, 43.4], [82.3, 42.6], [82.5, 41.4]], [[61.6, 45], [61.5, 41.6]],
    [[85.5, 34.4], [85, 36], [80, 37.6], [74, 38.6], [66, 38], [59.4, 37.9]], [[54.6, 37.9], [51, 37], [48.5, 35.2]], [[49, 36.2], [42, 37.8], [36, 38.2], [29, 38.8], [26.6, 38]],
    [[54, 28.4], [57.8, 24.4], [60, 23.6], [61.8, 20.6], [62, 18.2]], [[62, 16.6], [60.4, 16.2], [52, 16.3], [43.6, 16.3], [41.7, 15.6]], [[41.5, 13.6], [42.6, 12.4], [46.4, 12.2], [48.5, 10.9]],
  ].map(zp).concat([[[100.9, 4], [101, 8], [100.4, 11], [99.6, 15], [100.1, 22], [99.3, 29], [100.2, 34], [99.5, 41], [99, 46], [99.1, 53], [100.4, 56.8], [105.5, 57.3], [111, 57.5], [115.4, 56.6], [116.5, 55.2], [116.5, 54.1]]]);
  for (const pl of MT.paths) for (let s = 0; s < pl.length - 1; s++) { const [ax, ay] = pl[s], [bx, by] = pl[s + 1], n = Math.ceil(dist(ax, ay, bx, by) * 3); for (let k = 0; k <= n; k++) { const x = Math.floor(lerp(ax, bx, k / n)), y = Math.floor(lerp(ay, by, k / n)); if (y > 8 && !W.face[ti(x, y)] && W.ground[ti(x, y)] === G.SNOW) W.ground[ti(x, y)] = G.PATH; } }
  // the court is paved
  MT.courtBox = [32 + X, 18 + Y, 64 + X, 32 + Y];
  for (let y = MT.courtBox[1]; y <= MT.courtBox[3]; y++) for (let x = MT.courtBox[0]; x <= MT.courtBox[2]; x++) { const i = ti(x, y); if (dist(x + 0.5, y + 0.5, ...MT.stone) <= 6.9 && !W.face[i] && W.ground[i] !== G.CLIFF) W.ground[i] = G.STONE; }
  // the Snowball Field and its ring of boulders
  const [fx, fy] = MT.field; for (let y = -1; y <= 7; y++) for (let x = -1; x <= 9; x++) { const i = ti(fx + x, fy + y), edge = x < 0 || y < 0 || x > 8 || y > 6; W.ground[i] = G.SNOW; W.obj[i] = (edge && !(x === 4 && y === -1) && !(y === 7 && (x === 3 || x === 4))) || (!edge && BALL.rows[y][x] === '#') ? O.WALL : O.NONE; }
  // --- move what was already here. Ids stay as they were, so what an old save has opened stays opened ---
  const byId = {}; for (const p of W.props) if (inPx(p)) byId[p.id] = p;
  const move = (id, x, y, more) => { const p = byId[id]; if (p) { p.x = (x + X) * TILE; p.y = (y + Y) * TILE; Object.assign(p, more); p.moved = 1; } return p; }, rel = (id, ox, oy, nx, ny) => { const p = byId[id]; if (p) move(id, p.x / TILE - ox + nx, p.y / TILE - oy + ny); };
  move('campfire@105.5,21.2', 21.5, 54.2, { zone: 'mount' }); move('tent@108.4,18.4', 24.6, 51.6); move('note@104.2,18.6', 18.6, 51.4); move('chest@108.6,21.6', 26.4, 53.6);
  for (const id in byId) { const p = byId[id]; if ((p.kind === 'stone' || p.kind === 'icicle' || (p.kind === 'pillar' && p.set === 3)) && dist(p.x / TILE, p.y / TILE, 118.5, 40.5) < 9) rel(id, 118.5, 40.5, 48.5, 25.5); }
  move('door@124.5,12.6', 48.5, 10.1, { r: 0 }); move('zdoor@124.5,15.4', 48.5, 10.1, { look: 'mstair' }); // one doorway, cut into the back wall of the summit
  move('chest@110.5,52.6', 74.5, 54.6); move('chest@128.5,51.6', 77.5, 25.2);
  const cv = Object.values(byId).find((p) => p.kind === 'cave' && p.cave === 'cave5'); if (cv) move(cv.id, 24.5, 40, { cliff: 1, r: 12 });
  // the five bells, far apart. The pile of flat stones beside each one says when it rings
  const bell = { Hare: [1, 11.5, 62.6], Fox: [2], Bear: [3, 34.5, 46.8], Wolf: [4, 82.4, 20.7], Owl: [5, 17.6, 15.5] }, count = (n, x, y) => addProp('mcount', x, y, { r: 0, v: n });
  for (const p of W.pillars4) { const [n, x, y] = bell[p.animal]; p.n = n; p.r = 9; if (x) { p.x = (x + X) * TILE; p.y = (y + Y) * TILE; } else { p.x = (MT.gat[0] + 6.5) * TILE; p.y = (MT.gat[1] + 2.7) * TILE; } p.moved = 1; count(n, p.x / TILE + (n === 5 ? -0.5 : 1.25), p.y / TILE + (n === 5 ? 1.3 : 0.12)); }
  move('note@126.4,31.2', 24.6, 36.8); const bc = move('chest@130.4,31.2', 27.4, 36.6); if (bc) bc.lockMsg = 'The lid is frozen shut. It opens when all five bells have been rung in order. The tablet beside it says how.';
  { const q = Object.values(byId).find((p) => p.kind === 'zdoor' && p.lab === 3); if (q) q.moved = 1; }
  W.props = W.props.filter((p) => !(byId[p.id] === p && !p.moved && p.y > 9 * TILE)); // nothing of the old mountain is left behind in the rock
  for (const p of W.props) if (p.kind === 'zdoor' && p.look === 'stair' && p.zone === null && p.to && p.to[0] === 124.5) { p.to = mz(48.5, 11.5); p.zone = 'mount'; }
  const lab = LABS[3], ld = W.props.find((p) => p.kind === 'zdoor' && p.lab === 3 && p.look === 'mouth'); lab.mouth = [MT.stone[0] + 3, MT.stone[1] + 2.6]; lab.out = [MT.stone[0] + 4.2, MT.stone[1] + 2.6]; if (ld) { ld.x = lab.mouth[0] * TILE; ld.y = lab.mouth[1] * TILE; }
  // quivers: three on the whole mountain, each beside something, and each near a thing that wants an arrow. They fill up again when you run low (part 2)
  const arrows = [mz(63.2, 38.4), mz(80.8, 23.8), mz(25.2, 15.7)]; let na = 0;
  W.pickups = W.pickups.filter((p) => { if (p.type !== 'arrows' || !inPx(p)) return true; if (na >= arrows.length) return false; p.x = arrows[na][0] * TILE; p.y = arrows[na++][1] * TILE; return true; });
  [[68.6, 62.7], [39.6, 50.4], [52.4, 45.4], [40.6, 38.6], [27.6, 30.6], [61.6, 11.6]].forEach(([x, y], n) => { const q = mz(x, y); W.pickups.push({ id: 'mtherb' + n, type: 'sunpetal', x: q[0] * TILE, y: q[1] * TILE }); });
  // --- what is new: the gate, prizes on the side ledges, the tunnel, the grotto ---
  mtTables(true);
  const zprop = (kind, x, y, o) => addProp(kind, x + X, y + Y, o), chest = (x, y, id, reward) => W.props.push({ kind: 'chest', x: (x + X) * TILE, y: (y + Y) * TILE, r: 10, id, act: 'Open', reward });
  addProp('zdoor', MT.gate[0], MT.gate[1], { r: 0, act: 'Go up', look: 'mgate', to: MT.arrive, zone: 'mount', mgate: 1 });
  zprop('zdoor', 44.5, 68.3, { r: 0, act: 'Go down', look: 'mdown', to: [MT.gate[0], MT.gate[1] + 1.4], zone: null });
  chest(35.6, 30.6, 'chest@103.5,28.6', { heart: 1, marks: 20, xp: 30 });  // the ledge under the court: seen from the Forecourt, reached by dropping from above
  chest(86.6, 44.4, 'chest@106.5,33.6', { marks: 25, arrows: 6, xp: 10 }); // the blind end of the Shoulder, past the tunnel
  chest(85.6, 64.4, 'chest@121.5,53.6', { marks: 12, xp: 12 });            // behind the pines at the east end of the Foot
  chest(34.4, 11.6, 'chest@mtsummit', { echo: 1, marks: 40, xp: 30 });
  chest(19.5, 21.6, 'chest@mtball', { key: 'mount', marks: 20, xp: 40 });  // behind the ice wall
  zprop('sign', 33.4, 61.4, { r: 6, act: 'Read', title: 'Climbers\' post', text: ['UP: the Snow Lodge. Take the stairs.', 'DOWN: jump. Push against the edge of a ledge and you land in the snow below. You cannot jump back up.'] });
  zprop('spyglass', 53.6, 12.8, { r: 9, act: 'Look down', mview: 1 });
  zprop('lever', 21.6, 31.7, { r: 6, act: 'Roll a new snowball', room: 'ball' });
  for (const [m, id, act] of [[MT.low, 'mtunnel', 'Enter tunnel'], [MT.high, 'mtunnel2', 'Enter tunnel'], [MT.grot, 'mtgrotto', 'Enter cave']]) addProp('cave', m[0], Math.floor(m[1]), { r: 12, act, cave: id, cliff: 1 });
  zprop('mdrape', 61.5, 41.02, { r: 0 });
  const dig = ([ax, ay], rows, exits) => rows.forEach((row, j) => [...row].forEach((ch, i) => {
    const x = ax + i, y = ay + j, k = ti(x, y); W.obj[k] = O.NONE; W.biome[k] = B.CAVE; W.ground[k] = ch === '#' ? G.ROCK : G.CAVE;
    if (exits[ch]) addProp('exit', x + 0.5, y + 0.8, { r: 0, act: exits[ch][0], cave: exits[ch][1] });
    else if (ch === 'C') W.props.push({ kind: 'chest', x: (x + 0.5) * TILE, y: (y + 0.7) * TILE, r: 10, id: 'chest@mtunnel', act: 'Open', reward: { arrows: 8, marks: 15, xp: 15 } });
    else if (CAVE_CH[ch]) W.spawns.push({ type: ch === 'b' ? 'icebat' : 'frostmoth', x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });
  }));
  dig(MT.at, MT.rows, { E: ['Go down', 'mtunnel'], X: ['Climb out', 'mtunnel2'] }); dig(MT.gat, MT.grows, { E: ['Leave cave', 'mtgrotto'] });
  mtBallProps();
  // what an arrow can do: a frayed rope holds the bridge up, and an icicle hangs under the lip where a climber could use a step
  MT.bridge = zprop('mbridge', 54.9, 37, { r: 0, k: 0 }); MT.rope = zprop('mrope', 54.5, 38.7, { r: 0, hang: 34 }); MT.spike = zprop('mspike', 70.5, 34.02, { r: 0, hang: 20, k: 0 });
  for (const t of MT.crags) { const xs = t.map((q) => q[0]), ys = t.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y1 = Math.max(...ys) + 1; addProp('mcrag', (x0 + x1) / 2, y1 - 0.12, { r: 0, tiles: t.map(([a, b]) => [a - (x0 + x1) / 2, b + 1 - y1]) }); }
  // small things that tell the climb's story: none of them block the way
  const deco = (kind, x, y, o) => zprop(kind, x, y, Object.assign({ r: 0 }, o));
  [[29.4, 60.6, 0], [32.6, 60.6, 1], [12.8, 49.4, 2], [12.7, 46.5, 0], [45.2, 35.5, 3], [51.8, 35.5, 1], [60.4, 18.6, 2], [63.6, 18.6, 0], [42.8, 13.5, 1], [45.2, 11.3, 3], [51.8, 11.3, 1], [43.0, 67.4, 0], [46.0, 67.4, 1]].forEach(([x, y, v]) => deco('mflag', x, y, { v }));
  deco('mwood', 17.2, 53.6); deco('mlog', 28.2, 64.6);  deco('msled', 28.6, 55.8); deco('mbones', 74.6, 27.2); deco('mbones', 81.4, 29.6); deco('mbones', 71.6, 23.4); deco('mlog', 58.6, 64.8, { v: 1 });
  addProp('mlog', 110.2, 58.8, { r: 0 }); for (const [x, y, v] of [[114.2, 55.2, 0], [118.8, 55.2, 1]]) addProp('mflag', x, y, { r: 0, v });
  for (const x of [38.6, 44, 48.6, 53, 60.4, 64]) deco('mpost', x, 16.94, { v: 1 });
  MT.tracks = [[[73, 38.2], [71.4, 36.6], [70.6, 34.6]], [[70.6, 32], [71.6, 29.6], [75, 27.4]], [[70.6, 38.4], [70.5, 35]], [[12.4, 64.2], [16, 64.6], [21, 65.2], [27, 64.4]], [[84.6, 61.6], [83, 63.2], [78, 64.4], [71, 65]], [[13.4, 34.6], [15, 36], [21, 38.4]]].map(zp); // paw and hare prints: they lead to the things that are out of sight
  // --- creatures: ones and twos with quiet ground between them. The Wolf Den is the one crowd ---
  [['ram', 24.5, 65], ['icebat', 65.5, 64.3], ['wolf', 74, 64], ['snowball', 80.5, 57.5],
    ['icebat', 39.5, 53.5], ['ram', 43.5, 56],
    ['snowball', 25.5, 43], ['wolf', 44.5, 45], ['frostmoth', 64.5, 43], ['wolf', 73.5, 42.5],
    ['ram', 80, 38], ['icebat', 36.5, 37.5], ['wolf', 18.5, 38],
    ['wolf', 75.5, 29, 'wden'], ['wolf', 80.5, 27.5, 'wden'], ['wolf', 78.5, 30.5, 'wden'], ['frostmoth', 74.5, 23.5, 'wden'], ['frostmoth', 65.6, 30.3, 'mtperch'], ['frostmoth', 62.7, 22.3, 'mtperch'], ['frostmoth', 31.4, 28.3, 'mtperch'],
    ['icebat', 50.5, 15.8], ['icebat', 27.5, 16.4], ['ram', 39.5, 11.5]].forEach(([type, x, y, guard]) => W.spawns.push({ type, x: (x + X) * TILE, y: (y + Y) * TILE, guard }));
  [['snowball', 99.5, 24.5], ['ram', 99.5, 40.5], ['wolf', 121.5, 57.5]].forEach(([type, x, y]) => W.spawns.push({ type, x: x * TILE, y: y * TILE }));
  // --- pines and boulders, thinning out as the air does ---
  const TREE = [0.25, 0.2, 0.17, 0.05, 0.17, 0.12, 0.1, 0.03, 0, 0.03], hard = (x, y) => { const i = ti(x, y); return W.ground[i] === G.PATH || W.ground[i] === G.STONE || W.step[i] === 1 || W.step[i] === 2; };
  const things = W.props.concat(W.pickups, W.spawns).filter((p) => inPx(p) || mtZonePx(p.x, p.y));
  const plant = (x, y, o) => { const i = ti(x + X, y + Y); if (W.ground[i] === G.SNOW && !W.face[i]) W.obj[i] = o; };
  // groves set by hand: the ones that half hide something
  [[15, 61], [16, 62], [15, 64], [17, 64], [14, 65], [68, 35], [73, 34], [10, 35], [14, 34], [15, 35], [81, 61], [81, 64], [82, 65], [80, 65], [82, 45], [85, 43], [84, 42], [29, 43], [31, 43], [40, 43], [59, 42], [64, 41], [80, 58], [33, 9 + 2], [36, 12], [46, 11], [55, 9], [23, 50], [16, 50], [15, 55], [27, 50]].forEach(([x, y]) => plant(x, y, O.SNOWPINE));
  [[14, 61], [87, 42], [84, 45], [83, 64], [44, 9], [30, 51]].forEach(([x, y]) => plant(x, y, O.ROCK));
  const clear = (x, y) => (x >= 69 && x <= 72 && y >= 34 && y <= 39) || (x >= 80 && x <= 85 && y >= 23 && y <= 26) || (x >= 59 && x <= 62 && y >= 35) && y <= 39 || (x >= 23 && x <= 27 && y >= 41 && y <= 43); // clear sight to what wants an arrow, and to the mouth of Hunter's Rest
  for (const [x0, y0, x1, y1] of [[MT.x0, 9, MT.x1, 60], [X, Y, X + MT.zw - 1, Y + MT.zh - 2]]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = ti(x, y); if (W.ground[i] !== G.SNOW || W.face[i] || W.obj[i] || mtPondAt(x, y) || mtFieldAt(x, y, 1) || clear(x - X, y - Y)) continue;
    const L = W.lv[i], h = hash2(x, y, 401); if (mtNearIce(x * TILE + 16, y * TILE + 22) < 34 || (y < Y + 18 && y > 100)) continue; // nothing grows on the ice; the shelf and the summit are set by hand
    let ok = true, open = 0; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) { const j = ti(x + dx, y + dy); if (hard(x + dx, y + dy) || (W.obj[j] && (dx === 0 || dy === 0)) || W.face[j] || mtPondAt(x + dx, y + dy)) { ok = false; break; } if (!hardG(W.ground[j]) && !W.obj[j]) open++; }
    if (!ok || open < 7 || things.some((p) => dist(p.x, p.y, x * TILE + 16, y * TILE + 20) < (p.r || 0) + 42)) continue;
    if (h < TREE[L]) W.obj[i] = O.SNOWPINE; else if (h > 0.94) W.obj[i] = O.ROCK;
  }
  mtOpen(true); W.solids = W.props.filter((p) => p.r > 0);
  for (const [x0, y0, x1, y1] of boxes) for (let y = y0 + 1; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = ti(x, y); W.reach[i] = !hardG(W.ground[i]) && !(W.face[i] && !lvClimb(W.step[i])) ? 1 : 0; }
  for (const [x0, y0, x1, y1] of [[11, 13, 18, 17], [80, 17, 88, 21]]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) W.reach[ti(x + X, y + Y)] = 0; // the two bell ledges: only an arrow gets there
  for (const [a, b, y] of MT.perch) for (let x = a; x <= b; x++) for (let k = 0; k < 2; k++) W.reach[ti(x + X, y + Y - k)] = 0;
  for (let y = 9; y < 54; y++) for (let x = 103; x <= MT.x1; x++) W.reach[ti(x, y)] = 0; // the ledges over the foothills are scenery
  // --- what the painter needs: runs of cliff face, joined sideways and stacked downward ---
  const run = (x0, x1, y0, n, rockWall) => MT.runs.push({ x0, x1, y0, n, rock: rockWall }); MT.runs = [];
  for (const [bx0, by0, bx1, by1] of [[93, 1, MT.x1, 60], [X, Y + 1, X + MT.zw - 1, Y + MT.zh - 2]]) {
    const rk = (x, y) => mtRock(x, y) && x >= bx0, stack = (x, y) => { if (!W.face[ti(x, y)] || W.face[ti(x, y - 1)]) return 0; let n = 0; while (W.face[ti(x, y + n)]) n++; return n; };
    const wall = (x, y) => (rk(x, y) && y < by1 && !rk(x, y + 1) ? (rk(x, y - 1) && rk(x, y - 2) ? 2 : 1) : 0);
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1;) {
      const n = stack(x, y); if (n) { let e = x; while (e < bx1 && stack(e + 1, y) === n) e++; run(x, e, y, n, 0); x = e + 1; continue; }
      const m = wall(x, y); if (m) { let e = x; while (e < bx1 && wall(e + 1, y) === m) e++; run(x, e, y - m + 1, m, 1); x = e + 1; continue; }
      x++;
    }
  }
  MT.on = true; Bdz.key = null;
}
{
  const gl = genLevels; genLevels = function () { gl(); buildMountain(); };
  const gw = genWorld; genWorld = function () { mtTables(false); gw(); };
}

// ---------- 1b. The Snowball Field: push the ball, it rolls until something stops it, and grows on every drift it rolls over ----------
// Checked by a solver: 7 pushes at best (up, right, up, left, up, left, up). # boulder, B the ball, * a drift of loose snow. The ice wall is above the fifth column. The way in is two tiles wide, so the ball can never shut you in (checked for every state it can reach).
const BALL = { rows: ['...#.....', '.....*.#.', '....#....', '.....**.#', '.#..B....', '.........', '.....#..#'], ice: [4, -1], full: 3,
  tx: 0, ty: 0, px: 0, py: 0, size: 0, spin: 0, took: {}, roll: null, bump: 0, on: false };
const mtFieldAt = (x, y, m = 0) => { const [a, b] = MT.field; return x >= a - m && x < a + 9 + m && y >= b - m && y < b + 7 + m; };
const ballCell = (x, y) => (x < 0 || y < 0 || x > 8 || y > 6 ? '#' : BALL.rows[y][x]);
function mtBallProps() {
  const [a, b] = MT.field;
  BALL.rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '*') addProp('mheap', a + x + 0.5, b + y + 0.75, { r: 0, cell: x + ',' + y }); }));
  BALL.prop = addProp('mball', 0, 0, { r: 0 }); BALL.wall = addProp('micewall', a + BALL.ice[0] + 0.5, b + BALL.ice[1] + 0.96, { r: 0 }); mtBallReset();
}
function mtBallReset() {
  const y = BALL.rows.findIndex((r) => r.includes('B')), x = BALL.rows[y].indexOf('B'), done = !!(S && S.flags.ballSolved);
  Object.assign(BALL, { tx: x, ty: y, size: 0, took: {}, roll: null, on: !done }); mtBallPlace();
}
function mtBallPlace() { const [a, b] = MT.field; if (!BALL.roll) { BALL.px = (a + BALL.tx + 0.5) * TILE; BALL.py = (b + BALL.ty + 0.72) * TILE; } if (BALL.prop) { BALL.prop.x = BALL.px; BALL.prop.y = BALL.py; } }
function mtBallPush(dx, dy) {
  if (BALL.roll || !BALL.on) return;
  const cells = []; let x = BALL.tx, y = BALL.ty, ice = false;
  for (;;) { const X = x + dx, Y = y + dy; if (X === BALL.ice[0] && Y === BALL.ice[1]) { ice = true; break; } if (ballCell(X, Y) === '#') break; x = X; y = Y; cells.push([x, y]); }
  if (!cells.length && !ice) { sfx('deny'); return; }
  BALL.roll = { dx, dy, cells, ice, v: 90 }; sfx('push');
}
function mtBallTick(dt) {
  BALL.bump = Math.max(0, BALL.bump - dt * 3); const r = BALL.roll; if (!r) return;
  const [a, b] = MT.field; r.v = Math.min(270, r.v + 420 * dt); BALL.spin += r.v * dt * 0.05;
  const c = r.cells[0];
  if (c) {
    const gx = (a + c[0] + 0.5) * TILE, gy = (b + c[1] + 0.72) * TILE, d = Math.abs(gx - BALL.px) + Math.abs(gy - BALL.py), s = Math.min(d, r.v * dt); BALL.px += r.dx * s; BALL.py += r.dy * s;
    if (d < TILE * 0.55 && (BALL.tx !== c[0] || BALL.ty !== c[1])) { BALL.tx = c[0]; BALL.ty = c[1]; const k = c.join(); if (ballCell(...c) === '*' && !BALL.took[k]) { BALL.took[k] = 1; BALL.size++; sfx('pick'); burst(gx, gy, '#ffffff', 14, 90); } }
    if (d - s < 0.5) r.cells.shift(); if (Math.random() < 0.5) parts.push({ x: BALL.px, y: BALL.py, vx: rand(-20, 20), vy: -10, life: 0.35, max: 0.35, color: 'rgba(255,255,255,.8)', size: 3 });
    mtBallPlace(); return;
  }
  BALL.roll = null; mtBallPlace(); sfx('bonk'); shake(2);
  if (!r.ice) return;
  BALL.bump = 1; const w = BALL.wall;
  if (BALL.size < BALL.full) { floatText('The ice holds', w.x, w.y - 44, '#d8effb'); tipOnce('ballsmall', 'The snowball was too small.'); return; }
  S.flags.ballSolved = 1; BALL.on = false; sfx('solve'); shake(7); burst(w.x, w.y - 16, '#dff3fd', 34, 190, 5, 0.8); burst(BALL.px, BALL.py - 12, '#ffffff', 26, 150, 5, 0.7); gainXP(50, P.x, P.y); banner('The ice wall breaks', 'There is a chest behind it'); saveState();
}
{
  const hit = (tx, ty) => { if (!MT.on || ty < MT.zy || !BALL.on || !S || S.flags.ballSolved) return null; const [a, b] = MT.field, x = tx - a, y = ty - b; return x === BALL.tx && y === BALL.ty ? BALL : x === BALL.ice[0] && y === BALL.ice[1] ? BALL.wall : null; };
  const ba = blockAt; blockAt = function (tx, ty) { return hit(tx, ty) || ba(tx, ty); };
  const tp = tryPush; tryPush = function (nx, ny, dt) {
    if (!mtZonePx(P.x, P.y)) return tp(nx, ny, dt);
    const ax = Math.abs(nx) > Math.abs(ny) ? Math.sign(nx) : 0, ay = ax ? 0 : Math.sign(ny), b = hit(Math.floor((P.x + ax * (P.r + 6)) / TILE), Math.floor((P.y + ay * (P.r + 6)) / TILE));
    if (b !== BALL || Math.max(Math.abs(nx), Math.abs(ny)) < 0.8) { P.pushT = 0; return; }
    P.pushT += dt; if (P.pushT < 0.2) return; P.pushT = 0; mtBallPush(ax, ay);
  };
}

// ---------- 2. Rules, saves and story that have to follow the mountain ----------
/** Once per save: carry a game started on the old, smaller mountain over to this one. */
function mtMigrate() {
  if (!S || S.mtv === 3) return;
  S.mtv = 3;
  if (!S.flags.mountSolved && (S.keys.mount || 0) >= 3) S.keys.mount = Math.max(S.keys.mount, SEALS.mount.need); // three keystones used to open the seal: if you had them, it stays open
  if (S.flags.mountSolved || S.flags.mountDone) S.flags.mtBridge = S.flags.mtStep = 1; // they have climbed this mountain already
}
/** The bridge over the crevasse and the ice step, as the save has them. */
function mtOpen(fresh) {
  const f = (!fresh && S && S.flags) || {}, dn = !!f.mtBridge, st = !!f.mtStep;
  for (let y = 37; y <= 38; y++) for (let x = 55; x <= 58; x++) W.ground[ti(x + MT.zx, y + MT.zy)] = dn ? G.PLANK : G.CHASM;
  W.step[ti(70 + MT.zx, 33 + MT.zy)] = st ? 2 : 0; MT.bridge.k = dn ? 1 : 0; MT.spike.k = st ? 1 : 0; MT.rope.gone = dn;
}
/** An old save may have stopped on ground that is rock now: those wake up beside the lodge fire. */
function mtRescue() {
  const x = Math.floor(S.p.x / TILE), y = Math.floor(S.p.y / TILE), onOld = x >= MT.x0 && x <= MT.x1 && y >= 2 && y <= MT.y1, inZ = mtZone(x, y);
  if ((onOld || inZ) && (!W.reach[ti(x, y)] && !(onOld && y <= 8 && x <= 101) || (W.obj[ti(x, y)] && !CUT_O(W.obj[ti(x, y)])))) { const q = mz(21.5, 55.8); S.p.x = q[0] * TILE; S.p.y = q[1] * TILE; S.cave = 'mount'; }
}
{
  const reword = (o, k, a, b) => { if (o && o[k]) o[k] = o[k].replace(a, b); }, lmk = (id) => LANDMARKS.find((l) => l.id === id); // only the directions change; the rest of the wording belongs to data.js or story_text.js
  reword(lmk('lodge'), 'sub', 'at the end of the ridge road', 'just above the foot of the mountain'); reword(lmk('door'), 'sub', 'in the mountainside', 'at the top of the mountain'); lmk('bells').sub = 'A frozen chest, and a tablet about five bells';
  reword(LORE.lodge.text, 0, 'stands south-east of here', 'stands high above here. Climb the long ladder, go through the tunnel, cross the crevasse and take the grand stair');
  LORE.bells.title = 'Bell-ringer\'s tablet'; LORE.bells.text = ['Five bells hang on this mountain, far apart. Ring them in order and the chest opens.', 'Beside each bell is a pile of flat stones. Count the stones. The bell with one stone rings first. The bell with five stones rings last.', 'If you ring a wrong bell they all go quiet, and the wolves wake up.'];

  // ----- height counts here as it does on the overworld (levels.js stops at the bottom row of the overworld) -----
  const zt = (y) => y >= MT.zy * TILE && y < (MT.zy + MT.zh) * TILE, topAt = (x, y) => { const a = Math.floor(x / TILE), b = Math.floor(y / TILE); return lvOf(a, b) + (faceAt(a, b) ? 1 : 0); };
  const ch = lvCanHit; lvCanHit = function (ax, ay, bx, by) { if (!zt(ay) || !zt(by)) return ch(ax, ay, bx, by); return topAt(ax, ay) >= lvOf(Math.floor(bx / TILE), Math.floor(by / TILE)) && lvOf(Math.floor(ax / TILE), Math.floor(ay / TILE)) <= topAt(bx, by); };
  const ls0 = lvShots; lvShots = function () { ls0(); if (!zt(P.y)) return; for (const s of shots) { if (!mtZonePx(s.x, s.y)) continue; const top = topAt(s.x, s.y); if (s.lv === undefined) s.lv = top; else if (top > s.lv) { s.life = 0; burst(s.x, s.y, '#c2bed8', 3, 40); } } };
  const hp = hurtPlayer; hurtPlayer = function (dmg, fx, fy) { if (fx !== undefined && zt(P.y) && mtZonePx(fx, fy) && topAt(fx, fy) < lvOf(Math.floor(P.x / TILE), Math.floor(P.y / TILE))) return false; return hp(dmg, fx, fy); };
  const la = labArea; labArea = function (x, y) { return y >= MT.zy * TILE ? null : la(x, y); }; // the dungeons end above this land

  // The White Alpha keeps to the court. This is AI.alpha from entities.js with the court's new centre (there it is a fixed 118.5, 40.5).
  AI.alpha = function (c, dt, d, dx, dy, hidden) {
    const ax = MT.stone[0] * TILE, ay = MT.stone[1] * TILE;
    if (c.state === 'dizzy') { c.t -= dt; c.moving = false; if (c.t <= 0) { c.state = 'stalk'; c.cd = 1; } return; }
    if ((hidden || dist(P.x, P.y, ax, ay) > 16 * TILE) && c.state !== 'home') c.state = 'home';
    if (c.state === 'home') {
      stepTo(c, ax, ay + 96, 110, dt); c.hp = Math.min(c.maxHp, c.hp + 8 * dt);
      if (!hidden && dist(P.x, P.y, ax, ay) < 10 * TILE) { c.state = 'stalk'; c.cd = 1; }
      return;
    }
    if (c.state === 'intro') { c.t -= dt; if (c.t <= 0) { c.state = 'stalk'; c.cd = 0.8; } return; }
    const howl = (flag, limit) => {
      if (c[flag] || c.hp > c.maxHp * limit || c.state !== 'stalk') return;
      c[flag] = 1; sfx('roar'); shake(5); ringFx(c.x, c.y - 10, 160, 'rgba(255,255,255,.8)', 0.7);
      for (let i = 0; i < 2; i++) { const a = rand(TAU), w = makeCreature('wolf', ax + Math.cos(a) * 180, ay + Math.sin(a) * 180); w.hx = ax; w.hy = ay; w.pack = true; w.seen = true; w.state = 'stalk'; creatures.push(w); burst(w.x, w.y, '#ffffff', 12, 100); }
    };
    howl('h1', 0.66); howl('h2', 0.33);
    AI.wolf(c, dt, d, dx, dy, hidden);
  };
  const relocate = (c, x, y) => { c.x = c.hx = c.tx = c.wx = x * TILE; c.y = c.hy = c.ty = c.wy = y * TILE; };
  const sa = spawnAlpha; spawnAlpha = function (intro) { const c = sa(intro); for (const q of creatures) if (q.guard === 'mtperch') { q.dead = true; if (intro) burst(q.x, q.y - 10, '#dff3fd', 10, 90); } // the moths on the ledges leave when it comes: this fight is between you and the pack
    relocate(c, MT.stone[0], MT.stone[1] + 3.1); if (intro) burst(c.x, c.y, '#ffffff', 36, 170, 5, 0.8); return c; };
  const r3 = ringPillar3; ringPillar3 = function (p) { const n = texts.length; r3(p); for (let i = n; i < texts.length; i++) if (Math.abs(texts[i].x - 118.5 * TILE) < 2) { texts[i].x = MT.stone[0] * TILE; texts[i].y = MT.stone[1] * TILE - 18; } };

  // ----- the five bells. Same rule as before (a wrong bell starts the count again), but the count is kept in the save -----
  ringBell = function (p) {
    if (S.flags.bellSolved || (p.cool || 0) > Game.time) return;
    if (P.state === 'attack' && creatures.some((c) => !c.dead && !CREATURES[c.type].passive && dist(c.x, c.y, P.x, P.y) < 220)) return; // a sword swung at a wolf does not ring a bell by accident
    p.cool = Game.time + 0.6; p.glow = 1; sfx('chime', ((p.n - 1) % 4) + 1); ringFx(p.x, p.y - 20, 46, 'rgba(255,226,122,.9)', 0.5);
    if (p.lit) return;
    if (p.n === bellSeq + 1) {
      bellSeq++; S.bellSeq = bellSeq; p.lit = true; floatText(bellSeq + ' of 5', p.x, p.y - 52, '#ffe27a');
      if (bellSeq < 5) { toast('The bell keeps ringing.'); saveState(); return; }
      S.flags.bellSolved = 1; bellSeq = 0; S.bellSeq = 0; sfx('solve'); shake(4); gainXP(60, P.x, P.y);
      banner('All five bells are ringing', 'The frozen chest on the Bell Terrace is open'); saveState(); return;
    }
    bellSeq = 0; S.bellSeq = 0; W.pillars4.forEach((q) => (q.lit = false)); after(0.3, () => sfx('buzz'));
    toast('The bells fall silent, and something howls.', 4500);
    const L = lvOf(Math.floor(p.x / TILE), Math.floor(p.y / TILE)), at = [];
    for (let k = 0; k < 60 && at.length < 2; k++) { const a = rand(TAU), r = rand(2.2, 4.5), x = Math.floor(p.x / TILE + Math.cos(a) * r), y = Math.floor(p.y / TILE + Math.sin(a) * r); if (walkable(x, y) && !faceAt(x, y) && lvOf(x, y) === L) at.push([x + 0.5, y + 0.5]); }
    for (const q of at) { const w = makeCreature('wolf', q[0] * TILE, q[1] * TILE); relocate(w, ...q); w.state = 'stalk'; w.cd = 1.2; w.seen = true; creatures.push(w); burst(w.x, w.y, '#ffffff', 12, 100); }
    saveState();
  };

  // ----- where to go: the goal line and its arrow -----
  let last = false; const gwo = genWorld; genWorld = function () { gwo(); if (last) return; last = true; // on the first genWorld, so that this has the last word whatever file writes the goal line
  const ob = objective; objective = function () {
    let o = ob(); const z = mtZonePx(P.x, P.y), over = P.y < OVER_H * TILE, px = (p, dy) => ({ x: p[0] * TILE, y: (p[1] + (dy || 0)) * TILE });
    if (S.flags.coastDone && S.flags.prologue && !S.flags.mountSolved && !S.found.lodge && !S.found.mstone && (z || ['cave5', 'mtunnel', 'mtunnel2', 'mtgrotto'].includes(S.cave) || (over && regionAt(P.x, P.y) === 'mount'))) return z ? Object.assign({ text: 'Climb the mountain' }, px(MT.lodge)) : !over ? { text: 'Climb the mountain' } : Object.assign({ text: 'Find a way up the mountain' }, px(MT.gate));
    if (o.x === 124.5 * TILE && o.y < 20 * TILE) o = Object.assign({}, o, px(MT.door, 1), { text: o.text.replace('in the far north-east of the mountains', 'at the top of the mountain') });
    if (o.x === undefined) return o;
    if (z && !S.flags.mountSolved && sealLeft('mount') && o.text.includes(SEALS.mount.where)) return { text: o.text }; // on the mountain the keystones are yours to find: no arrow, and no ring on the map
    const tz = mtZonePx(o.x, o.y);
    if (tz && over) return Object.assign({}, o, px(MT.gate));
    if (tz && !z) return { text: o.text }; // in one of its caves, or in the sky
    if (z && !tz && o.y < OVER_H * TILE) return Object.assign({}, o, Math.abs(o.x - MT.gate[0] * TILE) < 2 && Math.abs(o.y - MT.gate[1] * TILE) < 2 && o.text.includes('Hunter') ? px(MT.cave) : px(MT.arrive, 2));
    return o;
  }; };

  // ----- things to use -----
  const gt = goTo; goTo = function (p) { if (p.zone === null && p.to && p.to[0] === 124.5 && p.to[1] === 16.4) p = Object.assign({}, p, { to: mz(48.5, 11.5), zone: 'mount' }); else if (p.zone === null && p.to === LABS[3].out) p = Object.assign({}, p, { zone: 'mount' }); return gt(p); }; // the stair down from the sky, whichever file builds it, comes out at the summit
  const sc = sagaCan; sagaCan = function (p) { if (p.look === 'mstair') return !!S.flags.mountDone; if (p.kind === 'door' && mtZonePx(p.x, p.y)) return !S.flags.mountDone; // one doorway: you listen at it while it is shut, and climb once it is open
    if (p.kind === 'lever' && p.room === 'ball') return !S.flags.ballSolved; return sc(p); };
  const si = sagaInteract; sagaInteract = function (p) {
    if (p.mgate) { if (!mtColdGate()) { if (typeof coldRefuse === 'function') coldRefuse(); else { sfx('deny'); say(MT_GATE_SHUT.title, MT_GATE_SHUT.text); } return true; } return si(p); }
    if (p.look === 'mstair' && S.flags.mountDone && !S.lore.door) S.lore.door = 1; // climbed before ever listening: the note is not lost
    if (p.kind === 'lever' && p.room === 'ball') { mtBallReset(); sfx('push'); burst(BALL.px, BALL.py - 8, '#ffffff', 16, 90); return true; }
    if (!p.mview) return si(p);
    const a = mz(48, 38), b = mz(44, 66); // the lookout: the view slides down the mountain you have just climbed
    sfx('discover'); Game.cine = { t: 5.2, at: 2.7, x: a[0] * TILE, y: a[1] * TILE, fn: () => { if (Game.cine) { Game.cine.x = b[0] * TILE; Game.cine.y = b[1] * TILE; } } };
    banner('The way you came', 'The court, the lodge, and the foot of the mountain far below'); return true;
  };
  const as = applyStateToWorld; applyStateToWorld = function () {
    mtMigrate(); as(); mtOpen(); mtRescue(); mtBallReset();
    bellSeq = S.flags.bellSolved ? 0 : clamp(S.bellSeq || 0, 0, 4); W.pillars4.forEach((p) => { p.lit = !!S.flags.bellSolved || p.n <= bellSeq; });
  };
  // stacked cliffs can be jumped down too, up to three heights at once
  const big = { since: 0, seen: 0 }, ls = lvSpeed; lvSpeed = function () {
    const v = ls(), now = performance.now() / 1000; if (now - big.seen > 0.2) big.since = now; big.seen = now; if (LvHop.on || !W.lv || (P.y >= OVER_H * TILE && !zt(P.y))) return v;
    const tx = Math.floor(P.x / TILE), ty = Math.floor(P.y / TILE); let n = 0;
    while (n < 4 && faceAt(tx, ty + 1 + n)) { const s = stepAt(tx, ty + 1 + n); if (lvClimb(s) || s === 9) { big.since = now; return v; } n++; }
    if (n < 2 || n > 3 || P.fy <= 0.75 || faceAt(tx, ty) || P.y - ty * TILE <= 17) { big.since = now; return v; }
    if (now - big.since <= 0.24) return v;
    const land = [[0, 0], [-1, 0], [1, 0]].map(([dx, dy]) => [tx + dx, ty + n + 1 + dy]).find(([x, y]) => walkable(x, y) && !faceAt(x, y) && lvOf(x, y) === lvOf(tx, ty) - n);
    big.since = now; if (land) Object.assign(LvHop, { on: true, t: 0, x0: P.x, y0: P.y, x1: land[0] * TILE + 16, y1: land[1] * TILE + 14, hold: 0, since: 0 });
    return LvHop.on ? 0 : v;
  };
  // ----- the bow. Arrows fly between ledges here: up or down to anything in a clear line that you are facing -----
  const lineClear = (x0, y0, x1, y1, top, perch) => { const n = Math.ceil(dist(x0, y0, x1, y1) / 8); for (let k = 0; k <= n; k++) { const x = lerp(x0, x1, k / n), y = lerp(y0, y1, k / n), g = groundAtPx(x, y); if (topAt(x, y) > top || (g === G.CLIFF && !(perch && dist(x, y, x1, y1) < 78))) return false; } return true; };
  const marks = () => { const L = []; if (!MT.rope.gone) L.push([MT.rope.x, MT.rope.y - MT.rope.hang + 8, MT.rope.y, 'rope']); if (!MT.spike.k) L.push([MT.spike.x, MT.spike.y - MT.spike.hang, MT.spike.y - 40, 'spike']); if (!S.flags.bellSolved) for (const p of W.pillars4) if (!p.lit && mtZonePx(p.x, p.y)) L.push([p.x, p.y - 32, p.y, 'bell', p]); return L; };
  const ub = useBow; useBow = function () {
    const n = shots.length, a0 = Math.atan2(P.fy, P.fx); ub(); const s = shots[n]; if (!s || !s.friendly || !mtZonePx(P.x, P.y)) return;
    const from = topAt(P.x, P.y); let best = null, bs = 1e9; // nearest to where you are facing wins; hanging things count for a little more than creatures
    const add = (x, y, lv, perch, w, max) => { const d = dist(P.x, P.y - 8, x, y), off = Math.abs(angDiff(Math.atan2(y - P.y + 8, x - P.x), a0)); if (d > max || off > 0.55) return; const top = Math.max(from, lv); if (!lineClear(P.x, P.y, x, y, top + (w < 0 ? 1 : 0), perch)) return; const q = d * (1 + off * 2) + w; if (q < bs) { bs = q; best = [x, y, top + (w < 0 ? 1 : 0)]; } };
    for (const c of creatures) if (!c.dead && !CREATURES[c.type].passive && vulnerable(c)) add(c.x, c.y - 6, topAt(c.x, c.y), c.guard === 'mtperch', 0, 320);
    for (const m of marks()) add(m[0], m[1], topAt(m[0], m[2]), false, -40, 330);
    s.lv = from; if (!best) return; const d = Math.hypot(best[0] - P.x, best[1] - P.y + 8) || 1; s.x = P.x + (best[0] - P.x) / d * 12; s.y = P.y - 8 + (best[1] - P.y + 8) / d * 12; s.vx = (best[0] - P.x) / d * 430; s.vy = (best[1] - P.y + 8) / d * 430; s.lv = best[2];
  };
  const ab = arrowBlocked; arrowBlocked = function (x, y) { if (mtZonePx(x, y)) for (const [a, b, h] of MT.perch) if (x > (a + MT.zx) * TILE - 40 && x < (b + 1 + MT.zx) * TILE + 40 && Math.abs(y - (h + MT.zy) * TILE) < 60) return false; return ab(x, y); };
  const sar = sagaArrow; sagaArrow = function (s, dt) {
    sar(s, dt); if (s.dead || !mtZonePx(s.x, s.y)) return;
    for (const m of marks()) if (dist(s.x, s.y, m[0], m[1]) < 19) {
      s.dead = true; burst(m[0], m[1], '#ffffff', 12, 110);
      if (m[3] === 'bell') ringBell(m[4]);
      else if (m[3] === 'rope') { S.flags.mtBridge = 1; MT.rope.gone = true; MT.bridge.fall = 0.55; sfx('snap'); saveState(); }
      else { S.flags.mtStep = 1; MT.spike.fall = 0.3; sfx('snap'); saveState(); }
      return;
    }
  };
  const perched = (dt) => { for (const c of creatures) if (c.guard === 'mtperch') { const d = dist(c.x, c.y, c.hx, c.hy); if (d > 7) { c.x = c.hx + (c.x - c.hx) / d * 7; c.y = c.hy + (c.y - c.hy) / d * 7; } }
    const b = MT.bridge, q = MT.spike; if (b.fall > 0) { b.fall -= dt; b.k = clamp(1 - b.fall / 0.55, 0, 1) ** 2; if (b.fall <= 0) { mtOpen(); sfx('bonk'); shake(7); for (let k = 0; k < 4; k++) burst((55.5 + k + MT.zx) * TILE, (38.4 + MT.zy) * TILE, '#ffffff', 8, 90); after(0.25, () => sfx('solve')); } }
    if (q.fall > 0) { q.fall -= dt; if (q.fall <= 0) { mtOpen(); sfx('bonk'); shake(5); burst(q.x, q.y, '#dff3fd', 22, 150); after(0.25, () => sfx('solve')); } }
    if (S.tools.bow && S.inv.arrows < 3) for (const p of W.pickups) if (p.type === 'arrows' && S.taken[p.id] && mtZonePx(p.x, p.y) && Date.now() - S.taken[p.id] > 5000) delete S.taken[p.id]; // never stuck without an arrow
  };
  // Wolves sleep in the snow until you come close, one of them is hurt, or the pack wakes. So you see them first
  const uc = updateCreatures; updateCreatures = function (dt) {
    if (!mtZonePx(P.x, P.y)) return uc(dt);
    const doz = []; for (const c of creatures) { if (c.type !== 'wolf' || c.awake || c.dead || c.seen) continue; const d = dist(c.x, c.y, P.x, P.y), same = topAt(c.x, c.y) === topAt(P.x, P.y);
      if ((same && d < 128) || c.hp < c.maxHp || (c.guard && creatures.some((q) => q !== c && q.guard === c.guard && q.awake && !q.dead && dist(q.x, q.y, c.x, c.y) < 190))) { c.awake = 1; if (d < 400) floatText('!', c.x, c.y - 26, '#ffe27a'); continue; }
      c.moving = false; c.state = 'idle'; c.anim += dt * 0.4; if (d < 420 && Math.random() < dt * 0.7) floatText('z', c.x + 10, c.y - 20, '#cfe0ff'); doz.push(c); }
    if (!doz.length) return uc(dt); creatures = creatures.filter((c) => !doz.includes(c)); uc(dt); creatures = creatures.concat(doz.filter((c) => !c.dead));
  };
  // ----- the doorway on the summit is masonry: two jambs and a back wall (and, while it is shut, the slabs). Only its steps are open, from the south -----
  const rb0 = resolveBody; resolveBody = function (e, r, fly) {
    let hit = rb0(e, r, fly); if (fly || !MT.on || e.y < MT.zy * TILE) return hit; const x = MT.door[0] * TILE, y = MT.door[1] * TILE; if (Math.abs(e.x - x) > 80 || Math.abs(e.y - y) > 80) return hit;
    for (const q of [[x - 46, y - 40, x - 21, y + 16], [x + 21, y - 40, x + 46, y + 16], [x - 46, y - 60, x + 46, S && S.flags.mountDone ? y - 14 : y + 3]]) {
      const px = clamp(e.x, q[0], q[2]), py = clamp(e.y, q[1], q[3]), dx = e.x - px, dy = e.y - py, d2 = dx * dx + dy * dy; if (d2 >= r * r) continue; hit = true;
      if (d2 > 0.0001) { const d = Math.sqrt(d2); e.x += dx / d * (r - d); e.y += dy / d * (r - d); } else { const l = e.x - q[0], rr = q[2] - e.x, b = q[3] - e.y, k = Math.min(l, rr, b); if (k === b) e.y = q[3] + r; else if (k === l) e.x = q[0] - r; else e.x = q[2] + r; }
    }
    return hit;
  };
  // ----- every frame -----
  let chimeT = 4;
  const us = updateSystems; updateSystems = function (dt) {
    us(dt); if (!mtZonePx(P.x, P.y)) { if (biomeAtPx(P.x, P.y) === B.CAVE && S.cave === 'mtgrotto') mtChime(dt); return; }
    S.cave = 'mount'; perched(dt); mtBallTick(dt); mtChime(dt); // doors and caves that lead back here do not know which land they open on
  };
  /** A bell you have not rung yet stirs in the wind now and then: a soft note, louder the nearer you are. */
  function mtChime(dt) {
    if (S.flags.bellSolved || (chimeT -= dt) > 0) return; chimeT = rand(4.5, 7);
    const b = W.pillars4.filter((p) => !p.lit).map((p) => [dist(p.x, p.y, P.x, P.y), p]).sort((q, r) => q[0] - r[0])[0]; if (!b || b[0] > 13 * TILE) return;
    b[1].glow = Math.max(b[1].glow, 0.55); if (!Sound.muted && typeof tone === 'function') tone(PILLAR_NOTES[((b[1].n - 1) % 4) + 1] || 440, 1.1, 'sine', 0.012 + 0.07 * (1 - b[0] / (13 * TILE)), 0, 0, 0.5);
  }
  // the view never leaves the mountain, so its neighbours in the map are never seen
  const rn = render; render = function (dt) {
    if (Game.mode === 'play' && MT.on && mtZonePx(P.x, P.y)) { const s = Game.cam.scale, w = Game.vw / s / 2 + 8, h = Game.vh / s / 2 + 8, X = MT.zx * TILE, Y = MT.zy * TILE; Game.cam.x = clamp(Game.cam.x, X + w, X + MT.zw * TILE - w); Game.cam.y = clamp(Game.cam.y, Y + h, Y + MT.zh * TILE - h); }
    return rn(dt);
  };
}

// ---------- 2b. The journal map of the mountain ----------
{
  const dm = drawMap; drawMap = function (cv) {
    const z = mtZonePx(P.x, P.y); if (!z && !(['cave5', 'mtunnel', 'mtunnel2', 'mtgrotto'].includes(S.cave) && P.y > OVER_H * TILE)) return dm(cv);
    const k = 7, X = MT.zx, Y = MT.zy; cv.width = MT.zw * k; cv.height = MT.zh * k; const c = cv.getContext('2d');
    c.fillStyle = '#2a3070'; c.fillRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < MT.zh; y++) for (let x = 0; x < MT.zw; x++) {
      const i = ti(x + X, y + Y), g = W.ground[i], o = W.obj[i]; if (g === G.VOID) continue;
      const L = W.lv[i], sh = Math.round(lerp(186, 252, L / 9)); let col = g === G.CLIFF ? '#7c8db4' : W.face[i] ? (lvClimb(W.step[i]) ? '#e0a860' : W.step[i] === 9 ? '#8fd0f0' : '#566a9c') : g === G.CHASM ? '#2f4687' : g === G.PLANK ? '#b98558' : g === G.ICE ? '#a9d8f2' : g === G.STONE ? '#b7bfd8' : 'rgb(' + (sh - 14) + ',' + (sh - 5) + ',' + Math.min(255, sh + 8) + ')';
      if (o === O.SNOWPINE) col = '#4b8790'; else if (o === O.ROCK || o === O.WALL) col = '#8a94ae';
      c.fillStyle = col; c.fillRect(x * k, y * k, k + 0.4, k + 0.4);
      if (g === G.CLIFF && hash2(x, y, 611) > 0.8) poly(c, [x * k - 3, y * k + 7, x * k + 3, y * k - 3, x * k + 9, y * k + 7], '#dfe7f5');
    }
    c.strokeStyle = 'rgba(150,205,236,.95)'; c.lineWidth = 6; c.lineCap = 'round'; for (const r of MT.river) if (r.ch && r.pools[0][1] > Y) { c.beginPath(); r.ch.forEach(([x, y], n) => c[n ? 'lineTo' : 'moveTo']((x - X) * k, (y - Y) * k)); c.stroke(); }
    c.setLineDash([5, 5]); c.strokeStyle = 'rgba(120,84,60,.75)'; c.lineWidth = 2; for (const p of MT.paths) if (p[0][1] > Y) { c.beginPath(); p.forEach(([x, y], n) => c[n ? 'lineTo' : 'moveTo']((x - X) * k, (y - Y) * k)); c.stroke(); } c.setLineDash([]);
    for (let y = 0; y < MT.zh; y += EXP_CELL) for (let x = 0; x < MT.zw; x += EXP_CELL) if (!explored[(y + Y) / EXP_CELL * EXP_W + (x + X) / EXP_CELL]) { c.fillStyle = (x + y) % 4 ? '#2a3070' : '#2d3478'; c.fillRect(x * k - 0.5, y * k - 0.5, k * EXP_CELL + 1, k * EXP_CELL + 1); }
    c.font = '600 21px Fredoka,system-ui,sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round';
    const label = (t, x, y, col) => { c.strokeStyle = 'rgba(15,31,41,.9)'; c.lineWidth = 5; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
    for (const l of LANDMARKS) { if (!mtZone(Math.floor(l.x), Math.floor(l.y))) continue; const x = (l.x - X) * k, y = (l.y - Y) * k;
      if (S.found[l.id]) { circ(c, x, y, 7.5, PAL.ink); circ(c, x, y, 5.5, l.id === 'lodge' ? '#ff7a2e' : '#fff'); const w = c.measureText(l.name).width / 2 + 6; label(l.name, clamp(x, w, cv.width - w), l.id === 'cave5' ? y + 26 : y - 13, '#fff'); } else if (S.tools.compass) { circ(c, x, y, 13, 'rgba(15,31,41,.85)'); label('?', x, y + 7, PAL.gold); } }
    for (const b of W.pillars4) if (b.lit && mtZonePx(b.x, b.y)) circ(c, (b.x / TILE - X) * k, (b.y / TILE - Y) * k, 4, PAL.gold); // bells that are ringing
    const ob = objective(); if (ob.x !== undefined && mtZonePx(ob.x, ob.y)) { c.strokeStyle = PAL.gold; c.lineWidth = 2.5; c.beginPath(); c.arc((ob.x / TILE - X) * k, (ob.y / TILE - Y) * k, 16, 0, TAU); c.stroke(); }
    const at = z ? [P.x / TILE, P.y / TILE] : { cave5: MT.cave, mtunnel: MT.low, mtunnel2: MT.high, mtgrotto: MT.grot }[S.cave]; c.save(); c.translate((at[0] - X) * k, (at[1] - Y) * k); c.rotate(Math.atan2(P.fy, P.fx) + Math.PI / 2); c.scale(1.7, 1.7); poly(c, [0, -10, 7.5, 9, 0, 4, -7.5, 9], PAL.ink); poly(c, [0, -7.5, 5, 6.5, 0, 2.5, -5, 6.5], '#e8503a'); c.restore();
  };
}
// ---------- 2c. The land far below, seen past the mountain's edges ----------
// style_bg.js already paints it for the overworld. The zone borrows it: for the few milliseconds a piece is painted, the map is
// swapped for a stand-in where the mountain's outline lies in the middle of an overworld (offset BDX, BDY), so forest, desert, swamp and coast come out below it.
const Bdz = { key: null, ground: null, field: {}, sees: null, dx: 64, dy: 408, pieces: new Map() }; // fake tile = zone tile + dx (east), - dy (north)
function mtFake(fn) {
  const D = Bdz; if (D.key !== W.ground || !D.ground) {
    D.key = W.ground; D.ground = new Uint8Array(MAP_W * MAP_H).fill(G.VOID); D.biome = new Uint8Array(MAP_W * MAP_H).fill(B.SNOW); D.flat = new Uint8Array(MAP_W * MAP_H); D.pieces.clear(); D.sees = []; D.field = {};
    for (let y = 0; y < MT.zh; y++) for (let x = 0, a = -1; x <= MT.zw; x++) { const open = x < MT.zw && W.ground[ti(x + MT.zx, y + MT.zy)] !== G.VOID, fx = x + MT.zx + D.dx, fy = y + MT.zy - D.dy; if (open) { D.ground[ti(fx, fy)] = G.SNOW; if (a < 0) a = fx; } else if (a >= 0) { D.sees.push([a, fy, fx - 1, fy]); a = -1; } }
  }
  const g = W.ground, s = REGIONS.mount.sees, x = REGIONS.mount.exits, b = Bd.src, d = Bd.d, more = ['biome', 'lv', 'face', 'step', 'obj'].map((k) => [k, W[k]]); for (const [k] of more) W[k] = k === 'biome' ? D.biome : D.flat; W.ground = D.ground; REGIONS.mount.sees = D.sees; REGIONS.mount.exits = []; Bd.src = D.ground; Bd.d = D.field;
  try { return fn(); } finally { W.ground = g; for (const [k, v] of more) W[k] = v; REGIONS.mount.sees = s; REGIONS.mount.exits = x; Bd.src = b; Bd.d = d; }
}
/** One finished or half-finished piece (in real chunk coordinates), or null where there is only mountain. */
function mtFar(cx, cy, budget) {
  const D = Bdz, key = cx + ',' + cy, fx = cx + D.dx / CH, fy = cy - D.dy / CH; let q = D.key === W.ground ? D.pieces.get(key) : undefined;
  if (q === undefined) q = mtFake(() => { let r = null; if (bdHas('mount', fx, fy)) { const cv = document.createElement('canvas'); cv.width = cv.height = CH * TILE * CH_RES; const c = cv.getContext('2d'); c.scale(CH_RES, CH_RES); c.translate(-fx * CH * TILE, -fy * CH * TILE); r = { cv, job: bdPaint(c, 'mount', fx, fy), done: false }; } D.pieces.set(key, r); return r; });
  if (q && !q.done) mtFake(() => { const t = performance.now(); while (!(q.done = q.job.next().done)) if (budget && performance.now() - t > budget) break; if (q.done) q.job = null; });
  D.pieces.delete(key); D.pieces.set(key, q); let n = 0; for (const v of D.pieces.values()) if (v) n++; if (n > 40) for (const [k, v] of D.pieces) if (v) { D.pieces.delete(k); break; }
  return q;
}
{
  const dv = drawVeil; drawVeil = function (c, x0, y0, x1, y1) {
    if (!MT.on || Game.mode !== 'play' || !mtZonePx(P.x, P.y)) return dv(c, x0, y0, x1, y1);
    const cs = CH * TILE, t0 = performance.now(), D = Bdz, a0 = MT.zx / CH, b0 = MT.zy / CH, a1 = a0 + MT.zw / CH - 1, b1 = b0 + MT.zh / CH - 1;
    for (let gy = Math.max(b0, Math.floor(y0 / cs)); gy <= Math.min(b1, Math.floor(y1 / cs)); gy++) for (let gx = Math.max(a0, Math.floor(x0 / cs)); gx <= Math.min(a1, Math.floor(x1 / cs)); gx++) {
      const had = D.pieces.get(gx + ',' + gy), left = 12 - (performance.now() - t0), q = had === null || (had && had.done) || left > 0 ? mtFar(gx, gy, Math.max(1, left)) : had;
      if (q && q.done) c.drawImage(q.cv, gx * cs, gy * cs, cs + 0.3, cs + 0.3);
      else if (q !== null) { c.fillStyle = VEIL_MIST.mount; for (let y = gy * CH; y < (gy + 1) * CH; y++) for (let x = gx * CH; x < (gx + 1) * CH; x++) if (gAt(x, y) === G.VOID) c.fillRect(x * TILE - 0.3, y * TILE - 0.3, TILE + 0.6, TILE + 0.6); }
    }
    if (Perf.quality >= 0.7) { const ox = D.dx * TILE, oy = -D.dy * TILE; c.save(); c.translate(-ox, -oy); mtFake(() => bdDrift(c, 'mount', x0 + ox, y0 + oy, x1 + ox, y1 + oy, 1)); c.restore(); }
    // paint what is about to come into view, a few milliseconds at a time
    const m = 5 * TILE; if (performance.now() - t0 < 6) for (let gy = Math.max(b0, Math.floor((y0 - m) / cs)); gy <= Math.min(b1, Math.floor((y1 + m) / cs)); gy++) for (let gx = Math.max(a0, Math.floor((x0 - m) / cs)); gx <= Math.min(a1, Math.floor((x1 + m) / cs)); gx++) { const q = D.pieces.get(gx + ',' + gy); if (q === undefined || (q && !q.done)) { mtFar(gx, gy, 3); return; } }
  };
}

// ---------- 3. Painting ----------
const mtIn = (x, y) => MT.on && (y > MT.y1 ? mtZone(x, y) && W.ground[ti(x, y)] !== G.VOID : x >= 93 && x <= 137 && y >= 0 && (x > MT.x1 ? W.ground[ti(x, y)] === G.CLIFF : W.biome[ti(x, y)] === B.SNOW)); // the wall toward the coast (x 133-137) is the same mountain
const mtRock = (x, y) => gAt(x, y) === G.CLIFF && !(MT.crag && MT.crag.has(ti(x, y)));
/** How high the ground stands, for shadows: rock is always the tallest thing beside you. */
const mtH = (x, y) => (mtRock(x, y) ? 12 : lvOf(x, y));
const MTSNOW = ['#d6e2f3', '#dce7f6', '#e1ebf8', '#e5eef9', '#e9f1fb', '#edf4fc', '#f0f6fd', '#f4f9fe', '#f8fbff'];
const MTR = { hi: '#dbe6f6', lit: '#a9bcdb', mid: '#7f94bb', dark: '#5d719c', deep: '#3b4a78', ink: '30,42,92' };
const mtr = (a, b, s) => hash2(a, b, s);

/** One wall of rock, as faceted columns broken into ledges. x0..x1 and y0.. are tiles, n is its height in tiles. */
function mtFace(c, r, vx0, vx1) {
  const X0 = r.x0 * TILE, X1 = (r.x1 + 1) * TILE, Y = r.y0 * TILE, H = r.n * TILE;
  c.save(); c.beginPath(); c.rect(X0, Y - 1, X1 - X0, H + 1); c.clip();
  const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#8ea3c8'); g.addColorStop(1, '#4e618f'); c.fillStyle = g; c.fillRect(X0, Y - 1, X1 - X0, H + 1);
  const W0 = 19, bx = (k) => k * W0 + (mtr(k, r.y0, 411) - 0.5) * 13;
  for (let k = Math.floor(Math.max(X0, vx0) / W0) - 2; k * W0 < Math.min(X1, vx1) + W0 * 2; k++) {
    const a = bx(k), b = bx(k + 1), ka = mtr(k, r.y0, 412); let y = Y - 2, s = 0, sl = (mtr(k, r.y0, 413) - 0.5) * 5;
    while (y < Y + H) {
      const h = 13 + mtr(k * 7 + s, r.y0, 414) * 17, e = y + h, t = mtr(k * 5 + s, r.y0, 415), m = a + (b - a) * (0.3 + t * 0.3), dx = (t - 0.5) * 4;
      poly(c, [a + sl, y, m, y + 1, m + dx, e, a + dx, e], ka + t * 0.5 > 0.62 ? MTR.lit : '#93a8cc');   // the plane that looks at the light
      poly(c, [m, y + 1, b + sl, y, b + dx, e, m + dx, e], ka + t * 0.5 > 0.85 ? MTR.mid : MTR.dark);      // and the one that looks away
      if (t > 0.35) poly(c, [a + sl, y, m, y + 1, m + dx * 0.5, y + h * 0.42, a + sl, y + h * 0.26], 'rgba(226,236,250,.6)');
      line(c, a + dx, e - 0.6, b + dx, e - 0.2, 'rgba(' + MTR.ink + ',.55)', 1.5); line(c, a + dx + 1, e + 1.1, m + dx, e + 1.4, 'rgba(236,244,255,.65)', 1.1);
      if (t > 0.6 && e < Y + H - 7) { ell(c, m + dx - 1, e + 0.4, 5.5 + t * 3, 2.6, 'rgba(52,70,124,.5)'); ell(c, m + dx - 1.5, e - 1.2, 5 + t * 3, 2.4, '#f6faff'); } // snow caught on a ledge
      line(c, b + sl, y, b + dx, e, 'rgba(' + MTR.ink + ',.6)', 1.6);
      y = e; s++;
    }
  }
  const f = c.createLinearGradient(0, Y, 0, Y + H); f.addColorStop(0, 'rgba(' + MTR.ink + ',.34)'); f.addColorStop(0.28, 'rgba(' + MTR.ink + ',.04)'); f.addColorStop(0.55, 'rgba(' + MTR.ink + ',.06)'); f.addColorStop(1, 'rgba(' + MTR.ink + ',.62)'); c.fillStyle = f; c.fillRect(X0, Y - 1, X1 - X0, H + 1);
  c.restore();
}
/** The snow that hangs over the top of a wall, with its blue underside and icicles. */
function mtLip(c, r, vx0, vx1) {
  const Y = r.y0 * TILE, X0 = r.x0 * TILE, X1 = (r.x1 + 1) * TILE, top = r.rock ? '#eaf1fb' : MTSNOW[Math.min(8, lvOf(r.x0, r.y0 - 1))], open = (x) => { const s = stepAt(Math.floor(x / TILE), r.y0); return s === 1 || (s === 8 && !r.rock); };
  const bumps = []; for (let k = Math.floor(Math.max(X0, vx0) / 10) - 2; k * 10 < Math.min(X1, vx1) + 24; k++) { const x = k * 10 + (mtr(k, r.y0, 421) - 0.5) * 7; if (x < X0 + 1 || x > X1 - 1 || open(x)) continue; bumps.push([x, 6.5 + mtr(k, r.y0, 422) * 5, 3.5 + mtr(k, r.y0, 423) * 6.5, k]); }
  c.save(); c.beginPath(); c.rect(X0, Y - 6, X1 - X0, r.n * TILE); c.clip();
  for (const [x, , d, k] of bumps) if (mtr(k, r.y0, 424) > 0.55 && stepAt(Math.floor(x / TILE), r.y0) !== 9) { const l = 6 + mtr(k, r.y0, 425) * 13, y = Y + d + 1; poly(c, [x - 2.4, y, x + 2.4, y, x + 0.3, y + l], '#9cc4e8'); poly(c, [x - 2.4, y, x - 0.2, y, x + 0.3, y + l], '#f2fbff'); }
  c.fillStyle = 'rgba(44,60,124,.5)'; c.beginPath(); for (const [x, w, d] of bumps) { c.moveTo(x + w + 1, Y + d - 1); c.ellipse(x + 1, Y + d - 1, w + 0.6, 6.4, 0, 0, TAU); } c.fill();
  c.fillStyle = '#b4c9ea'; c.beginPath(); for (const [x, w, d] of bumps) { c.moveTo(x + w, Y + d - 3); c.ellipse(x, Y + d - 3, w, 5.6, 0, 0, TAU); } c.fill();
  c.fillStyle = top; for (let x = r.x0; x <= r.x1; x++) if (!open(x * TILE + 16)) c.fillRect(x * TILE, Y - 2, TILE + 0.5, 6);
  c.beginPath(); for (const [x, w, d] of bumps) { c.moveTo(x + w, Y + d - 5); c.ellipse(x, Y + d - 5, w, 5, 0, 0, TAU); } c.fill();
  c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); for (const [x, w, d] of bumps) { c.moveTo(x + w * 0.5, Y + d - 6.6); c.ellipse(x - 1.5, Y + d - 6.6, w * 0.6, 2, 0, 0, TAU); } c.fill();
  c.restore();
}
/** A small faceted stone with a cap of snow. */
function mtStone(c, x, y, s, cap = true) {
  ell(c, x + s * 0.5, y + s * 0.16, s * 1.25, s * 0.42, 'rgba(52,72,140,.4)');
  poly(c, [x - s, y, x - s * 0.7, y - s * 0.7, x, y - s * 1.05, x + s * 0.75, y - s * 0.6, x + s, y, x + s * 0.3, y + s * 0.2, x - s * 0.6, y + s * 0.18], MTR.dark);
  poly(c, [x - s, y, x - s * 0.7, y - s * 0.7, x, y - s * 1.05, x + s * 0.05, y - s * 0.3, x - s * 0.3, y + s * 0.18, x - s * 0.6, y + s * 0.18], MTR.lit);
  if (cap) poly(c, [x - s * 0.85, y - s * 0.52, x - s * 0.66, y - s * 0.82, x, y - s * 1.2, x + s * 0.72, y - s * 0.72, x + s * 0.4, y - s * 0.55, x + s * 0.05, y - s * 0.7, x - s * 0.35, y - s * 0.42], '#f8fbff');
}
/** A crag of the mountain wall: snow on the lit side, bare blue rock on the other. */
function mtPeak(c, x, y, w, h, k) {
  const l = (mtr(k, 1, 431) - 0.5) * w * 0.3, X = x + l;
  poly(c, [x - w, y, x - w * 0.55, y - h * 0.5, X, y - h, x + w * 0.5, y - h * 0.55, x + w, y, x + w * 0.2, y + 4, x - w * 0.5, y + 3], '#6b80ad');
  poly(c, [x - w, y, x - w * 0.55, y - h * 0.5, X, y - h, X + w * 0.1, y - h * 0.52, x - w * 0.08, y - h * 0.2, x + w * 0.02, y + 3, x - w * 0.5, y + 3], '#dce7f6');
  poly(c, [x - w * 0.55, y - h * 0.5, X, y - h, X + w * 0.1, y - h * 0.52, x - w * 0.2, y - h * 0.34], '#ffffff');
  poly(c, [X, y - h, x + w * 0.5, y - h * 0.55, x + w * 0.3, y - h * 0.5, X + w * 0.22, y - h * 0.62], '#b9cbe8');
  poly(c, [x + w * 0.5, y - h * 0.55, x + w, y, x + w * 0.5, y + 2, x + w * 0.34, y - h * 0.3], '#53669a');
  line(c, X + w * 0.1, y - h * 0.5, x + w * 0.04, y, 'rgba(' + MTR.ink + ',.3)', 1.2);
  line(c, x - w * 0.6, y - h * 0.2, x - w * 0.3, y - h * 0.08, 'rgba(110,134,184,.7)', 1.6);
}
function mtPathStroke(c, w, col, dx, dy) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; for (const pl of MT.paths) { c.beginPath(); c.moveTo(pl[0][0] * TILE + dx, pl[0][1] * TILE + dy); for (let k = 1; k < pl.length - 1; k++) c.quadraticCurveTo(pl[k][0] * TILE + dx, pl[k][1] * TILE + dy, (pl[k][0] + pl[k + 1][0]) / 2 * TILE + dx, (pl[k][1] + pl[k + 1][1]) / 2 * TILE + dy); const e = pl[pl.length - 1]; c.lineTo(e[0] * TILE + dx, e[1] * TILE + dy); c.stroke(); } }
// The river is one body of ice per terrace: pool and channel are joined into a single outline before anything is painted, then
// cut into the snow (bank, dark near wall, ice, lit far wall). A fall hangs off the lip and ends in a mound that sits in the next pool.
/** Samples along a channel: [x, y, half width], in pixels. */
function mtFlow(r) {
  if (r.pts || !r.ch) return r.pts || (r.pts = []); const P = r.ch.map(([x, y]) => [x * TILE, y * TILE]), out = [], n = P.length;
  for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(n - 1, i + 2)], m = Math.ceil(dist(...b, ...d) / 5);
    for (let k = 0; k < m + (i === n - 2 ? 1 : 0); k++) { const t = k / m, q = (o) => 0.5 * (2 * b[o] + (d[o] - a[o]) * t + (2 * a[o] - 5 * b[o] + 4 * d[o] - e[o]) * t * t + (3 * b[o] - a[o] - 3 * d[o] + e[o]) * t * t * t); out.push([q(0), q(1), 12]); } }
  const L = out.length; out.forEach((p, k) => { const near = Math.min(1, (L - 1 - k) / 6); p[2] = lerp(14, 11.5 + (vnoise(p[1] * 0.045, p[0] * 0.02, 561) - 0.5) * 6, near); if (r.side) p[2] = Math.min(p[2], 6.5 + k * 0.55); else if (k < 4) p[2] += (4 - k) * 1.6; }); // it flares where it leaves the pool and squares up at the lip
  return (r.pts = out);
}
function mtNearIce(x, y) { let d = 1e9; for (const r of MT.river) { if (Math.abs(r.pools[0][1] * TILE - y) > 520) continue; for (const [X, Y, w] of mtFlow(r)) d = Math.min(d, dist(x, y, X, Y) - w); for (const [X, Y, a, b] of r.pools) d = Math.min(d, (Math.hypot((x - X * TILE) / a, (y - Y * TILE) / b) - 1) * Math.min(a, b)); } return d; }
function mtIcePath(r, g) { // the outline of pool and channel together, grown by g
  const p = new Path2D(), F = mtFlow(r), G = (x, y) => (g < 3 ? g : g * (0.45 + vnoise(x * 0.07, y * 0.07, 560) * 1.25)); // the bank is wider here, thinner there
  for (const [X, Y, a, b] of r.pools) { const q = new Path2D(); for (let k = 0; k <= 40; k++) { const t = k / 40 * TAU, g = G(X * TILE + Math.cos(t) * a, Y * TILE + Math.sin(t) * b), w = 1 + (vnoise(Math.cos(t) * 2 + X, Math.sin(t) * 2 + Y, 562) - 0.5) * 0.16; q[k ? 'lineTo' : 'moveTo'](X * TILE + Math.cos(t) * (a + g) * w, Y * TILE + Math.sin(t) * (b + g) * w); } q.closePath(); p.addPath(q); }
  if (F.length) { const nrm = (k) => { const a = F[Math.max(0, k - 1)], b = F[Math.min(F.length - 1, k + 1)], l = dist(a[0], a[1], b[0], b[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, q = new Path2D();
    F.forEach(([x, y, w], k) => { const [u, v] = nrm(k), g = G(x + u * w, y + v * w); q[k ? 'lineTo' : 'moveTo'](x + u * (w + g), y + v * (w + g)); }); for (let k = F.length - 1; k >= 0; k--) { const [x, y, w] = F[k], [u, v] = nrm(k), g = G(x - u * w, y - v * w); q.lineTo(x - u * (w + g), y - v * (w + g)); } q.closePath(); p.addPath(q); }
  return p;
}
function mtIce(c, r, shade) {
  const F = mtFlow(r), lipY = r.fall ? r.fall[1] * TILE + 1 : 1e6, under = MT.river.some((q) => q.fall && q.fall[1] + q.fall[2] === Math.floor(r.pools[0][1])), foot = under ? Math.floor(r.pools[0][1]) * TILE : r.pools[0][1] * TILE - 60, P = mtIcePath(r, 0), id = Math.round(r.pools[0][0] * 7 + r.pools[0][1] * 13), spots = [];
  for (const [X, Y, a, b] of r.pools) for (let k = 0; k < 22; k++) { const t = k / 22 * TAU + mtr(k, id, 563) * 0.28; if (mtr(k, id, 569) > 0.42) spots.push([X * TILE + Math.cos(t) * (a + 5), Y * TILE + Math.sin(t) * (b + 4), k]); }
  F.forEach(([x, y, w], k) => { if (k % 2 === 0) for (const s of [-1, 1]) { if (mtr(k * 2 + s, id, 569) < 0.5) continue; const b = F[Math.min(F.length - 1, k + 1)], a = F[Math.max(0, k - 1)], l = dist(a[0], a[1], b[0], b[1]) || 1; spots.push([x + s * (b[1] - a[1]) / l * (w + 4.5), y - s * (b[0] - a[0]) / l * (w + 4.5), k * 2 + (s > 0 ? 1 : 0) + 40]); } });
  c.save(); c.beginPath(); c.rect(r.pools[0][0] * TILE - 420, foot, 840, lipY - foot); c.clip(); // a terrace's ice never strays onto a wall
  // the bank: heaped snow all round, solid, uneven, with its own shade on the far side
  const bank = mtIcePath(r, 7); for (const [x, y, k] of spots) { const h = mtr(k, id, 564), w = 3.5 + h * h * 8.5; bank.moveTo(x + w, y); bank.ellipse(x, y, w, w * 0.56, 0, 0, TAU); }
  const laid = new Path2D(); laid.addPath(bank); laid.addPath(bank, new DOMMatrix([1, 0, 0, 1, 1.6, 2.6]));
  c.fillStyle = '#b4c8e8'; c.fill(laid); c.fillStyle = '#fbfdff'; c.fill(bank);
  // the cut: a wall of blue snow, dark on the side the light cannot reach
  c.fillStyle = '#87a4d6'; c.fill(mtIcePath(r, 1.6)); c.fillStyle = '#3f6cae'; c.fill(P);
  c.save(); c.clip(P);
  c.translate(2.6, 4.6); c.fillStyle = '#6ba9d9'; c.fill(P); c.translate(1.4, 2); c.fillStyle = '#93cbec'; c.fill(P); c.setTransform(c.getTransform().translate(-4, -6.6));
  c.save(); c.translate(-1.6, -2.2); c.strokeStyle = '#e9f6fd'; c.lineWidth = 2.4; c.stroke(mtIcePath(r, 0.6)); c.restore();
  c.fillStyle = '#93cbec'; for (const [X, Y, a, b] of r.pools) { ell(c, X * TILE + 1, Y * TILE + 3.4, a * 0.8, b * 0.68, '#93cbec'); ell(c, X * TILE + 3, Y * TILE + 4.6, a * 0.62, b * 0.46, '#aedcf4'); }
  // the frozen current: long pale streaks that follow the bends out of the pool and over the edge
  c.lineCap = 'round'; if (F.length) for (const [o, w, col] of [[0.3, 7, '#93cbec'], [0.34, 4.6, '#b4dff5'], [-0.12, 1.6, '#c9e9f9'], [0.62, 1.3, '#e2f4fd']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); F.forEach(([x, y, hw], k) => { const b = F[Math.min(F.length - 1, k + 1)], a = F[Math.max(0, k - 1)], l = dist(a[0], a[1], b[0], b[1]) || 1, X = x - o * hw * -(b[1] - a[1]) / l, Y = y - o * hw * (b[0] - a[0]) / l; k > 2 && !(Math.abs(o) < 0.2 && k % 9 < 3) ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); }
  for (const [X, Y, a, b] of r.pools) { const x = X * TILE + 2, y = Y * TILE + 2; for (let k = 0; k < (a > 27 ? 5 : 2); k++) { const t = 0.5 + k * 1.25 + mtr(k, id, 565) * 0.8, m = 0.45 + mtr(k, id, 566) * 0.25, mx = x + Math.cos(t) * a * m, my = y + Math.sin(t) * b * m; line(c, x, y, mx, my, '#f4fbff', 1.1); line(c, mx, my, mx + Math.cos(t + 0.5) * a * 0.32, my + Math.sin(t + 0.5) * b * 0.32, '#d8effb', 0.9); } line(c, x - a * 0.5, y + b * 0.36, x - a * 0.16, y + b * 0.14, '#ffffff', 1.8); line(c, x - a * 0.36, y + b * 0.46, x - a * 0.16, y + b * 0.33, '#ffffff', 1.1); }
  F.forEach(([x, y, w], k) => { const h = mtr(k, id, 567); if (k > 5 && k < F.length - 5 && h > 0.86) { const u = h > 0.93 ? 1 : -1; line(c, x - u * w, y - 3, x - u * 2, y + 1, '#f4fbff', 1); line(c, x - u * 2, y + 1, x + u * w * 0.5, y - 2, '#d8effb', 0.9); } else if (k > 4 && h < 0.13) { ell(c, x + (h - 0.06) * 90, y, 4.5, 1.9, '#f3f9fe'); } });
  c.restore();
  // the same shade that lies on the snow lies on the ice in it
  c.clip(laid); shade(); c.restore();
}
function mtFall(c, [fx, y0, n], r) { // the river stopped dead as it went over: it bends at the lip, hangs on the wall in ribs, and has frozen fast to the ground
  const X = fx * TILE, Y = y0 * TILE, H = n * TILE, id = y0 * 31 + fx, foot = Y + H + 3, hw = (y) => { const t = clamp((y - Y) / H, 0, 1); return 13.5 + 3 * Math.sin(t * 5 + id) * t + 6.5 * t * t; }, N = 9;
  c.save(); c.beginPath(); c.rect(X - TILE, Y - 3, TILE * 2, H + 24); c.clip();
  // side icicles, hanging from the snow lip next to the fall with bare rock between them
  for (const [d, l] of [[-19.5, 0.42], [-24.5, 0.26], [19.5, 0.5], [25, 0.3]]) { const L = 8 + H * l * (0.7 + mtr(d * 2, id, 571) * 0.5); poly(c, [X + d - 2.4 + 2, Y + 7, X + d + 2.8 + 2, Y + 7, X + d + 2.4, Y + 7 + L], 'rgba(26,36,86,.55)'); poly(c, [X + d - 2.6, Y + 5, X + d + 2.6, Y + 5, X + d + 0.3, Y + 5 + L], '#86bfe4'); poly(c, [X + d - 2.6, Y + 5, X + d - 0.2, Y + 5, X + d + 0.3, Y + 5 + L], '#effaff'); }
  const side = (s, g) => { const out = []; for (let k = 0; k <= 12; k++) { const y = Y - 3 + (H + 7) * k / 12; out.push([X + s * (hw(y) + g + (mtr(k, id + s, 572) - 0.5) * (k ? 3 : 0)), y]); } return out; };
  const shape = (g, dx, dy) => { c.beginPath(); side(-1, g).forEach(([x, y], k) => c[k ? 'lineTo' : 'moveTo'](x + dx, y + dy)); side(1, g).reverse().forEach(([x, y]) => c.lineTo(x + dx, y + dy)); c.closePath(); };
  c.fillStyle = 'rgba(26,36,86,.6)'; shape(1.5, 4, 2); c.fill(); // its shadow, close on the rock behind it
  const g = c.createLinearGradient(0, Y - 3, 0, foot); g.addColorStop(0, '#93cbec'); g.addColorStop(6 / (H + 6), '#dff3fd'); g.addColorStop(13 / (H + 6), '#a9d8f2'); g.addColorStop(0.7, '#6fadda'); g.addColorStop(1, '#5b98cb'); c.fillStyle = g; shape(0, 0, 0); c.fill();
  c.save(); shape(0, 0, 0); c.clip();
  for (let k = 0; k < N; k++) { // ribs: each a hanging column, lit on its left, with a blue gap beside it
    const u = (k + 0.5) / N * 2 - 1, a = mtr(k, id, 573), top = Y + 4 + a * 4, end = Y + H * (0.8 + a * 0.32), at = (y) => X + u * hw(y), w = 2.1 + mtr(k, id, 574) * 1.5;
    const col = (o, ww, cl) => { c.fillStyle = cl; c.beginPath(); c.moveTo(at(top) + o - ww, top); c.quadraticCurveTo(at((top + end) / 2) + o - ww * 1.1, (top + end) / 2, at(end) + o, end); c.quadraticCurveTo(at((top + end) / 2) + o + ww * 1.1, (top + end) / 2, at(top) + o + ww, top); c.closePath(); c.fill(); };
    col(1.5, w, u > 0.2 ? '#3f79b6' : '#4c89c3'); col(0, w * 0.92, u > 0.4 ? '#92c7e9' : '#b2ddf5'); col(-w * 0.34, w * 0.42, '#ffffff');
  }
  for (let q = 1; q < n * 2; q++) for (let k = 0; k < 4; k++) { const a = mtr(k + q * 5, id, 575), y = Y + q * 16 + a * 8; if (a > 0.5) { ell(c, X + (k - 1.5) * hw(y) * 0.52 + 0.8, y + 1.6, 4.4, 1.9, '#5a93c8'); ell(c, X + (k - 1.5) * hw(y) * 0.52, y, 4.4, 1.9, '#f6fcff'); } } // bulges where it froze in stages
  c.restore();
  // the bend at the lip: the channel's own ice rolling over, brightest where it turns
  c.fillStyle = '#eefaff'; c.beginPath(); c.ellipse(X, Y + 3.6, 13.6, 2.5, 0, 0, TAU); c.fill(); for (const d of [-9, -3.5, 2, 7.5]) line(c, X + d, Y - 2, X + d * 1.04, Y + 7, '#ffffff', 1.1);
  for (const s of [-1, 1]) { ell(c, X + s * 17.5 + 1, Y + 4.6, 6.4, 5, '#9fb8e2'); ell(c, X + s * 17.5, Y + 2, 6.6, 5, '#fbfdff'); } // snow shoulders on either side of the notch
  c.restore();
  mtMound(c, X, foot, id, hw(Y + H));
}
/** The foot of a fall: spray frozen in lumps, sitting in the plunge pool. */
function mtMound(c, X, y, id, w) {
  const b = []; for (const [m, yy, rr] of [[7, -1.5, 5.4], [8, 3.4, 4.2]]) for (let k = 0; k < m; k++) { const u = (k + 0.5) / m * 2 - 1, a = mtr(k + m * 9, id, 576); b.push([X + u * (w + (m > 7 ? 4 : 0)) + (a - 0.5) * 4, y + yy + (1 - u * u) * 2.6 + a * 2, rr * (0.6 + a * 0.75)]); }
  for (const [x, yy, s] of b) ell(c, x + 1.4, yy + 2.2, s * 1.1, s * 0.86, '#4c86bf');
  for (const [x, yy, s] of b) ell(c, x, yy, s, s * 0.8, '#84bfe4'); // one mass of ice, not a string of balls: tone by tone across the whole heap
  for (const [x, yy, s] of b) ell(c, x - 0.8, yy - 1.2, s * 0.86, s * 0.62, '#aedaf2');
  b.forEach(([x, yy, s], k) => { if (mtr(k, id, 578) > 0.35) ell(c, x - 1.4, yy - 2.2, s * 0.85, s * 0.36, '#dcf1fb'); }); b.forEach(([x, yy, s], k) => { if (mtr(k, id, 579) > 0.6) ell(c, x - 1.8, yy - 2.6, s * 0.62, s * 0.2, '#ffffff'); });
  for (let k = 0; k < 6; k++) { const u = k / 2.5 - 1, h = mtr(k, id, 580); poly(c, [X + u * w * 0.86 - 2, y - 9 - h * 5, X + u * w * 0.86 + 1.6, y - 9, X + u * w * 0.95 + 0.6, y + 1 + h * 3], h > 0.5 ? '#eefaff' : '#c6e7f8'); } // the last ribs run down into it
}
/** A crevasse in the ice of a terrace: broken blue walls going down in steps, darkest in the middle, with the frozen river far below. */
function mtGorge(c, [gx0, gy0, gx1, gy1], vis) {
  const x0 = (gx0 + MT.zx) * TILE, y0 = (gy0 + MT.zy) * TILE, x1 = (gx1 + 1 + MT.zx) * TILE, y1 = (gy1 + 1 + MT.zy) * TILE; if (!vis(x0 - 14, y0 - 14, x1 + 14, y1 + 14)) return;
  const rim = (g, sd, k0) => { const p = [], H = y1 - y0, n = Math.round(H / 11), j = (k) => (mtr(k, gx0 * 7 + sd, 641) - 0.5) * 11; for (let k = 0; k <= n; k++) p.push([x0 + g + j(k) * (k0 || 1), y0 + H * k / n]); for (let k = n; k >= 0; k--) p.push([x1 - g + j(k + 50) * (k0 || 1), y0 + H * k / n]); return p; };
  const fill = (p, col) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], k) => c[k ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fill(); };
  c.save(); c.beginPath(); c.rect(x0 - 9, y0, x1 - x0 + 18, y1 - y0); c.clip();
  fill(rim(-3, 1), '#fbfdff'); fill(rim(1.5, 1), '#a9c2e8'); fill(rim(4, 1), '#6f9bd2'); fill(rim(11, 2), '#4470b4'); fill(rim(19, 3, 1.2), '#2b4b90'); fill(rim(28, 4, 1.2), '#1a2d66'); const mid = (x0 + x1) / 2;
  if (x1 - x0 > 100) { c.strokeStyle = 'rgba(110,176,226,.5)'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(mid, y0); c.quadraticCurveTo(mid - 9, (y0 + y1) / 2, mid, y1); c.stroke(); c.strokeStyle = 'rgba(190,228,248,.45)'; c.lineWidth = 4; c.stroke(); } else fill(rim(38, 5), '#111f4c');
  for (let y = y0, k = 0; y < y1; y += 9, k++) for (const s of [-1, 1]) { // slabs of ice standing off the walls: the east wall looks at the light
    const h = mtr(k, s * 3 + gx0, 642), h2 = mtr(k, s * 5 + gx0, 643), X = s < 0 ? x0 + 5 : x1 - 5, w = (9 + h * 13) * -s, col = s > 0 ? ['#cfe9f8', '#93c6e8', '#5f9ad2'] : ['#5f8cc8', '#40699f', '#2c4c8c'];
    if (h2 < 0.25) continue; poly(c, [X, y, X + w * 0.55, y + 2, X + w, y + 9 + h2 * 7, X + w * 0.3, y + 13], col[h > 0.6 ? 0 : 1]); poly(c, [X + w * 0.55, y + 2, X + w, y + 9 + h2 * 7, X + w * 0.86, y + 17, X + w * 0.36, y + 12], col[2]); if (h2 > 0.7) line(c, X, y, X + w * 0.55, y + 2, '#ffffff', 1.1); }
  for (let y = y0 + 4, k = 0; y < y1 + 8; y += 8, k++) for (const s of [-1, 1]) { const h = mtr(k, s + gx0, 644), X = (s < 0 ? x0 - 3 : x1 + 3) + (h - 0.5) * 7; ell(c, X - s * 1.5, y + 2, 7 + h * 3, 6, '#9fb8e2'); ell(c, X, y, 7 + h * 4, 6, '#fbfdff'); } // the snow lip
  if (x1 - x0 > 100) { const g = c.createLinearGradient(0, y0, 0, y0 + 40); g.addColorStop(0, 'rgba(20,32,84,.5)'); g.addColorStop(1, 'rgba(20,32,84,0)'); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, 40); }
  c.restore();
}
/** Planks laid over the channel where a path crosses it. */
function mtPlanks(c, bx, by) {
  const x = bx * TILE, y = by * TILE; rrect(c, x - 21, y - 6, 45, 19, 2, '#4f76b4');
  for (const o of [-8.5, 6]) { rrect(c, x - 23, y + o + 1.4, 46, 3.4, 1.4, '#4a3040'); rrect(c, x - 23, y + o, 46, 3.2, 1.4, '#8a5a40'); }
  for (let k = 0; k < 7; k++) { const X = x - 20 + k * 6, h = mtr(k, bx * 10 | 0, 577), t = -10 + h * 2.4; rrect(c, X, y + t + 1.6, 5.2, 20, 1, '#5a3a34'); rrect(c, X, y + t, 5.2, 19.4, 1, k % 2 ? '#a8754c' : '#b98558'); c.fillStyle = '#dfb283'; c.fillRect(X, y + t, 1.1, 19.4); if (h > 0.35) ell(c, X + 2.6, y + t + (h > 0.7 ? 3 : 16), 3.6, 2.4, '#ffffff'); }
  for (const s of [-1, 1]) { ell(c, x + s * 24 + 1, y + 2.4, 5.5, 10, '#b9cbe9'); ell(c, x + s * 24, y, 5.5, 10, '#fbfdff'); }
}
function mtStairs(c, [x0, x1, y0, n, grand]) {
  const X0 = x0 * TILE, X1 = (x1 + 1) * TILE, Y = y0 * TILE, H = n * TILE, N = n * 5, sh = (H + 5) / N;
  for (let k = 0; k < N; k++) { const y = Y - 3 + k * sh;
    c.fillStyle = '#5b6f9e'; c.fillRect(X0, y, X1 - X0, sh + 0.6); c.fillStyle = k % 2 ? '#c3d0e6' : '#cedaec'; c.fillRect(X0, y, X1 - X0, sh * 0.62); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(X0, y, X1 - X0, 1.2);
    for (let x = X0 + 6; x < X1; x += 13) { const a = mtr(x, y0 * 9 + k, 444); if (a > 0.5) line(c, x + a * 8, y + 1, x + a * 8, y + sh * 0.6, 'rgba(70,88,138,.35)', 1); if (a < 0.3) ell(c, x + 5, y + sh * 0.3, 7 + a * 9, 2.1, '#f8fbff'); }
    for (const [ex, d] of [[X0, 1], [X1, -1]]) ell(c, ex + d * 4, y + sh * 0.4, 8 + mtr(k, ex, 445) * 5, 2.6, '#f8fbff'); }
  const wd = grand ? 13 : 7;
  for (const [x, right] of [[X0 - wd + 3, 0], [X1 - 3, 1]]) { // the walls the steps run between
    c.fillStyle = 'rgba(36,50,110,.4)'; c.fillRect(x + 4, Y, wd + 6, H + 6); c.fillStyle = MTR.dark; c.fillRect(x, Y - 4, wd, H + 8); c.fillStyle = right ? MTR.mid : MTR.lit; c.fillRect(x, Y - 4, wd * 0.6, H + 8);
    for (let y = Y + 8; y < Y + H; y += 12) line(c, x + 1, y, x + wd - 1, y, 'rgba(' + MTR.ink + ',.35)', 1.2);
    if (grand) for (const y of [Y - 2, Y + H + 2]) { rrect(c, x - 3, y - 15, wd + 6, 19, 2, MTR.dark); rrect(c, x - 3, y - 15, wd * 0.7, 19, 2, MTR.lit); ell(c, x + wd / 2, y - 16, wd * 0.72, 5, '#ffffff'); ell(c, x + wd / 2 + 1, y - 13, wd * 0.6, 2, '#b4c9ea'); }
    else ell(c, x + wd / 2, Y - 4, wd * 0.7, 3.4, '#ffffff'); }
}
function mtLadder(c, [tx, y0, n]) {
  const x = tx * TILE + 16, Y = y0 * TILE - 9, E = (y0 + n) * TILE + 3; c.fillStyle = 'rgba(28,38,90,.42)'; c.fillRect(x - 4, Y + 6, 4, E - Y - 6); c.fillRect(x + 12, Y + 6, 4, E - Y - 6);
  for (let y = Y + 9, k = 0; y < E - 2; y += 6.4, k++) { c.fillStyle = 'rgba(28,38,90,.42)'; c.fillRect(x - 6, y + 2, 20, 2.2); c.fillStyle = '#a8703f'; c.fillRect(x - 9, y, 18, 3); c.fillStyle = '#dba869'; c.fillRect(x - 9, y, 18, 1.2); if (mtr(tx, k, 446) > 0.55) ell(c, x - 3 + mtr(tx, k, 447) * 7, y - 0.4, 4, 1.4, '#fbfdff'); }
  for (const s of [-10, 7]) { c.fillStyle = '#7d5233'; c.fillRect(x + s, Y, 4, E - Y); c.fillStyle = '#d7a466'; c.fillRect(x + s, Y, 1.4, E - Y); ell(c, x + s + 2, Y, 3.6, 2, '#ffffff'); }
  line(c, x - 10, Y + 13, x - 5, Y + 11, '#efe2c4', 1.8); line(c, x + 7, Y + 12, x + 12, Y + 14, '#efe2c4', 1.8);
}
/** The court: rings of dressed stone around the Humming Stone, half buried by the drifts. */
function mtCourt(c, bx0, by0, bx1, by1) {
  const [sx, sy] = [MT.stone[0] * TILE, MT.stone[1] * TILE], R = 7.05 * TILE; if (bx1 < sx - R - 9 || bx0 > sx + R + 9 || by1 < sy - R - 9 || by0 > sy + R + 9) return;
  c.save(); c.beginPath(); const [qx0, qy0, qx1, qy1] = MT.courtBox; for (let y = qy0; y <= qy1; y++) for (let x = qx0; x <= qx1; x++) if (!mtRock(x, y) && !faceAt(x, y)) c.rect(x * TILE, y * TILE, TILE + 0.5, TILE + 0.5); c.clip();
  circ(c, sx + 2, sy + 4, R + 3, 'rgba(70,92,160,.5)'); circ(c, sx, sy, R, '#6c7ea8');
  const rings = [R - 2, 190, 152, 118, 84, 54];
  rings.forEach((ro, q) => { const ri = q < rings.length - 1 ? rings[q + 1] + 2.5 : 0, n = [34, 30, 24, 18, 13, 8][q], tw = mtr(q, 3, 451) * 0.4;
    for (let k = 0; k < n; k++) { const a0 = tw + k * TAU / n + 1.6 / ro, a1 = tw + (k + 1) * TAU / n - 1.6 / ro, t = mtr(q, k, 452), col = q % 2 ? ['#b3bfd9', '#a6b3d0', '#c0cbe0'] : ['#9caac9', '#a7b4d0', '#92a1c2'];
      c.fillStyle = col[Math.floor(t * 3)]; c.beginPath(); c.arc(sx, sy, ro, a0, a1); c.arc(sx, sy, ri, a1, a0, true); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.3; c.beginPath(); const m = (a0 + a1) / 2; if (Math.sin(m) + Math.cos(m) < 0) c.arc(sx, sy, ro - 1, a0, a1); else c.arc(sx, sy, ri + 1, a0, a1); c.stroke();
      if (t > 0.8) { const r = (ro + ri) / 2, px = sx + Math.cos(m) * r, py = sy + Math.sin(m) * r; line(c, px - 7, py - 4, px, py, 'rgba(50,66,120,.5)', 1.2); line(c, px, py, px + 3, py + 7, 'rgba(50,66,120,.5)', 1.2); }
      if (t < [0.5, 0.2, 0.1, 0.08, 0.05][q] && q < 5) { const r = ro - 4, px = sx + Math.cos(m) * r, py = sy + Math.sin(m) * r; for (const [u, v, w] of [[0, 0, 1], [9, 2, 0.6], [-8, 2.5, 0.7]]) ell(c, px + u + 1, py + v + 1.8, (8 + mtr(k, q, 454) * 9) * w, 4.6 * w, 'rgba(96,120,180,.35)'); for (const [u, v, w] of [[0, 0, 1], [9, 2, 0.6], [-8, 2.5, 0.7]]) ell(c, px + u, py + v, (8 + mtr(k, q, 454) * 9) * w, 4.6 * w, '#f3f8fe'); } } });
  for (const [o, col] of [[-2, 'rgba(104,128,190,.32)'], [1, MTSNOW[6]]]) for (let k = 0; k < 120; k++) { const a = k * TAU / 120 + mtr(k, 1, 453) * 0.05, r = R + o - mtr(k >> 2, 2, 453) * 12 - mtr(k, 3, 453) * 7, s = 5 + mtr(k, 4, 453) * 8; ell(c, sx + Math.cos(a) * r, sy + Math.sin(a) * r - o, s * 1.4, s * 0.8, col); ell(c, sx + Math.cos(a) * (r + 10), sy + Math.sin(a) * (r + 10), 11, 9, o > 0 ? col : 'rgba(0,0,0,0)'); }
  c.strokeStyle = 'rgba(190,170,255,.55)'; c.lineWidth = 2.4; for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.26; c.beginPath(); c.moveTo(sx + Math.cos(a) * 60, sy + Math.sin(a) * 60); c.lineTo(sx + Math.cos(a) * 78, sy + Math.sin(a) * 78); c.moveTo(sx + Math.cos(a - 0.06) * 73, sy + Math.sin(a - 0.06) * 73); c.lineTo(sx + Math.cos(a) * 66, sy + Math.sin(a) * 66); c.lineTo(sx + Math.cos(a + 0.06) * 73, sy + Math.sin(a + 0.06) * 73); c.stroke(); } // cut snowflake arms
  c.restore();
}
/** Deep blue shade: below every wall, and to the right of every higher thing. The taller the wall, the longer it reaches.
    Each layer is one path, so neighbouring tiles never darken each other; six thin layers make the soft edge. */
function mtShade(c, each) {
  const top = (x, y) => (mtRock(x, y) ? 99 : lvOf(x, y) + (faceAt(x, y) ? 1 : 0)); // the height of whatever stands on a tile
  c.save(); c.globalCompositeOperation = 'multiply';
  for (const [f, col] of [[1, 'rgba(128,158,230,.26)'], [0.88, 'rgba(128,158,230,.28)'], [0.76, 'rgba(124,152,226,.3)'], [0.62, 'rgba(120,146,220,.3)'], [0.46, 'rgba(116,140,212,.34)'], [0.26, 'rgba(112,134,208,.3)']]) {
    c.fillStyle = col; c.beginPath();
    each((x, y, px, py) => {
      if (mtRock(x, y) || faceAt(x, y)) return; const L = lvOf(x, y); if (stepAt(x, y - 1) === 1) return;
      let n = 0; if (mtRock(x, y - 1)) n = 2; else while (n < 3 && faceAt(x, y - 1 - n)) n++;
      const west = top(x - 1, y) > L, d = mtRock(x - 1, y) ? 2.4 : top(x - 1, y) - L, w = west ? Math.round(Math.min(24, 8 + d * 6) * f * 2) / 2 : 0, len = n ? Math.round((13 + n * 6) * f * 2) / 2 : 0;
      const nw = !n && !west && top(x - 1, y - 1) > L && stepAt(x - 1, y - 1) !== 1, slope = n && !west && top(x - 1, y - 1) <= L ? 12 * f : 0;
      if (n) { c.moveTo(px, py); c.lineTo(px + 32, py); c.lineTo(px + 32, py + len); c.lineTo(px + Math.max(w, slope), py + len); if (w) { c.lineTo(px + w, py + 32); c.lineTo(px, py + 32); } c.closePath(); }
      else if (w) { const cut = top(x - 1, y - 1) <= L ? w * 0.9 : 0; c.moveTo(px, py); c.lineTo(px + w, py + cut); c.lineTo(px + w, py + 32); c.lineTo(px, py + 32); c.closePath(); }
      else if (nw) { c.moveTo(px, py); c.lineTo(px + 20 * f, py + 24 * f); c.lineTo(px, py + 24 * f); c.closePath(); }
    });
    c.fill();
  }
  c.restore();
}
/** Base coat of one chunk: everything the brush pass of levels.js may soften. */
function mtBase(c, cx, cy) {
  const x0 = cx * CH - 2, y0 = cy * CH - 2, x1 = x0 + CH + 3, y1 = y0 + CH + 3, bx0 = cx * CH * TILE, by0 = cy * CH * TILE, bx1 = bx0 + CH * TILE, by1 = by0 + CH * TILE;
  const each = (fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (mtIn(x, y)) fn(x, y, x * TILE, y * TILE); };
  const pondT = (x, y) => gAt(x, y) === G.ICE || (gAt(x, y) === G.STONE && mtPondAt(x, y));
  // snow, height by height: cooler in the valley, whiter toward the top
  each((x, y, px, py) => { c.fillStyle = mtRock(x, y) ? '#a9bbdb' : MTSNOW[Math.min(8, lvOf(x, y))]; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); });
  each((x, y, px, py) => { if (mtRock(x, y) || faceAt(x, y)) return; const v = vnoise(x * 0.17, y * 0.17, 461), h = hash2(x, y, 462), h2 = hash2(x, y, 463);
    if (v > 0.58) lvSoft(c, px + 16 + (h - 0.5) * 16, py + 16 + (h2 - 0.5) * 16, 30, 19, 'rgba(255,252,240,.6)', -0.2); else if (v < 0.42) lvSoft(c, px + 16 + (h - 0.5) * 16, py + 16 + (h2 - 0.5) * 16, 30, 19, 'rgba(128,156,220,.26)', -0.2); });
  // wind ridges: each a crest of light with its own blue shade under it
  each((x, y, px, py) => { if (mtRock(x, y) || faceAt(x, y) || pondT(x, y) || gAt(x, y) === G.STONE) return; const v = vnoise(x * 0.3, y * 0.3, 464);
    for (let k = 0; k < 3; k++) { const h = hash2(x * 3 + k, y, 465); if (h > v * 0.95) continue; const X = px + hash2(x * 3 + k, y, 466) * 32, Yy = py + hash2(x * 3 + k, y, 467) * 32, l = 6 + h * 20, b = 2 + h * 3;
      c.fillStyle = 'rgba(116,146,214,.42)'; c.beginPath(); c.moveTo(X - l, Yy + 1.6); c.quadraticCurveTo(X - l * 0.1, Yy - b + 1.4, X + l, Yy + 1.8); c.quadraticCurveTo(X, Yy + b * 1.15, X - l, Yy + 1.6); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(X - l, Yy + 0.6); c.quadraticCurveTo(X - l * 0.1, Yy - b, X + l, Yy + 0.8); c.stroke(); } });
  // the trodden way: pressed snow, blue in the rut, a soft bank on each side. Drawn per height so it never climbs a wall
  c.save(); c.beginPath(); each((x, y, px, py) => { if (!mtRock(x, y) && !faceAt(x, y) && gAt(x, y) !== G.STONE && !pondT(x, y)) c.rect(px, py, TILE + 0.5, TILE + 0.5); }); c.clip();
  mtPathStroke(c, 30, 'rgba(255,255,255,.6)', 1, 2); mtPathStroke(c, 24, 'rgba(120,146,206,.45)', -0.8, -1.2); mtPathStroke(c, 21.5, '#ccd8ec', 0.8, 1);
  for (const pl of MT.paths) for (let s = 0; s < pl.length - 1; s++) { const [ax, ay] = pl[s], [ex, ey] = pl[s + 1], d = dist(ax, ay, ex, ey); for (let t = 0, k = 0; t < d; t += 0.22, k++) { const h = mtr(k, s * 31 + (ax * 10 | 0), 456), h2 = mtr(k, s * 31 + (ay * 10 | 0), 457), X = lerp(ax, ex, t / d) * TILE, Yy = lerp(ay, ey, t / d) * TILE; if (X < bx0 - 40 || X > bx1 + 40 || Yy < by0 - 40 || Yy > by1 + 40) continue; ell(c, X + (h - 0.5) * 17, Yy + (h2 - 0.5) * 17, 3 + h * 5, 1.6 + h2 * 1.8, h > 0.5 ? 'rgba(150,170,212,.5)' : 'rgba(238,244,252,.7)', h2); ell(c, X + (h2 > 0.5 ? 1 : -1) * (12 + h * 4), Yy + (h - 0.5) * 24, 4 + h2 * 5, 2.6 + h * 2, 'rgba(249,252,255,.9)'); } } c.restore();
  mtCourt(c, bx0, by0, bx1, by1);
  // the pond's ice: one sheet, scratched and cracked, dusted at the edges
  each((x, y, px, py) => { if (!pondT(x, y)) return; const h = hash2(x, y, 471), h2 = hash2(x, y, 472);
    if (gAt(x, y) === G.STONE) { c.fillStyle = '#a7b4d0'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); c.fillStyle = '#bfcade'; c.fillRect(px + 1.5, py + 1.5, 28, 27); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(px + 1.5, py + 1.5, 28, 2); if (h < 0.6) ell(c, px + 8 + h2 * 16, py + 26, 12, 5, '#f3f8fe'); return; }
    c.fillStyle = (x + y) % 2 ? '#a5d3ef' : '#aed9f1'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); ell(c, px + 16, py + 16, 15, 11, 'rgba(210,239,252,.5)'); line(c, px + 5 + h * 9, py + 12 + h2 * 8, px + 17 + h * 9, py + 5 + h2 * 8, 'rgba(255,255,255,.85)', 1.8); line(c, px + 11 + h * 9, py + 14 + h2 * 8, px + 18 + h * 9, py + 10 + h2 * 8, 'rgba(255,255,255,.55)', 1.2);
    if (h < 0.4) { line(c, px + 4, py + 24, px + 14, py + 19, 'rgba(66,124,186,.55)', 1); line(c, px + 14, py + 19, px + 27, py + 25, 'rgba(66,124,186,.55)', 1); line(c, px + 14, py + 19, px + 17, py + 8, 'rgba(66,124,186,.4)', 1); } });
  mtShade(c, each);
  // side walls: the drop to a lower neighbour, seen edge on
  each((x, y, px, py) => {
    if (mtRock(x, y) || faceAt(x, y)) return; const L = lvOf(x, y), e = mtRock(x + 1, y) ? L : lvOf(x + 1, y) + (faceAt(x + 1, y) ? 1 : 0), w = mtRock(x - 1, y) ? L : lvOf(x - 1, y) + (faceAt(x - 1, y) ? 1 : 0);
    if (e < L) { c.fillStyle = MTR.deep; c.fillRect(px + 26, py - 0.5, 6.5, TILE + 1); for (let k = 0; k < 3; k++) { const h = hash2(x, y * 3 + k, 481); c.fillStyle = h > 0.5 ? MTR.dark : '#4a5d8d'; c.fillRect(px + 27, py + k * 11 + h * 3, 5, 6 + h * 3); ell(c, px + 25.5, py + 5 + k * 11, 3 + h * 2, 6.4, MTSNOW[Math.min(8, L)]); } }
    if (w < L) { c.fillStyle = MTR.lit; c.fillRect(px, py - 0.5, 5.5, TILE + 1); for (let k = 0; k < 3; k++) { const h = hash2(x, y * 3 + k, 482); c.fillStyle = h > 0.5 ? MTR.hi : MTR.mid; c.fillRect(px + 0.5, py + k * 11 + h * 4, 4, 5 + h * 3); ell(c, px + 7, py + 5 + k * 11, 3 + h * 2, 6.4, '#ffffff'); } }
  });
  for (const r of MT.runs) if (!r.rock && r.x1 >= x0 - 1 && r.x0 <= x1 + 1 && r.y0 + r.n >= y0 && r.y0 <= y1 + 1) mtFace(c, r, bx0 - 40, bx1 + 40);
  // the ends of a wall that stands proud of its neighbours: a lit corner on the left, a dark one on the right
  for (const r of MT.runs) if (r.x1 >= x0 - 1 && r.x0 <= x1 + 1) for (let k = 0; k < r.n; k++) { const y = r.y0 + k; if (y < y0 || y > y1) continue; const wallish = (x) => mtRock(x, y) || faceAt(x, y) || (!r.rock && lvOf(x, y) > lvOf(r.x0, y)); if (r.rock) continue;
    if (!wallish(r.x0 - 1)) { c.fillStyle = MTR.hi; c.fillRect(r.x0 * TILE, y * TILE + 2, 3, TILE - 1); } if (!wallish(r.x1 + 1)) { c.fillStyle = MTR.deep; c.fillRect((r.x1 + 1) * TILE - 4, y * TILE + 2, 4, TILE - 1); } }
  // the mountain itself: crags packed together, back to front
  const inner = (x, y) => mtRock(x, y) && !MT.runs.some((r) => r.rock && x >= r.x0 && x <= r.x1 && y >= r.y0 && y < r.y0 + r.n);
  each((x, y, px, py) => { if (mtRock(x, y) && hash2(x, y, 491) > 0.4) ell(c, px + 6 + hash2(x, y, 484) * 20, py + 8 + hash2(x, y, 485) * 18, 6 + hash2(x, y, 486) * 13, 3 + hash2(x, y, 483) * 6, 'rgba(232,240,251,.7)', (hash2(x, y, 482) - 0.5) * 0.7); });
  for (const r of MT.runs) if (r.rock && r.x1 >= x0 - 1 && r.x0 <= x1 + 1 && r.y0 + r.n >= y0 && r.y0 <= y1 + 1) { mtFace(c, r, bx0 - 40, bx1 + 40); mtLip(c, r, bx0 - 40, bx1 + 40); }
  // edges of the rock where it meets open snow: broken planes, dark on the right side, sunlit on the left
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!mtIn(x, y) || !mtRock(x, y)) continue; const px = x * TILE, py = y * TILE, j = (k, s) => hash2(x, y * 2 + k, s); // j(2) of a tile is j(0) of the one below, so the edge runs on without a break
    if (!mtRock(x + 1, y) && (x < MT.x1 || y > 99)) for (let k = 0; k < 2; k++) { const Y = py + k * 16, a = 20 - j(k, 494) * 9, b = 20 - j(k + 1, 494) * 9, e = 31 + j(k, 497) * 5, e2 = 31 + j(k + 1, 497) * 5; poly(c, [px + a, Y, px + e, Y, px + e2, Y + 16.5, px + b, Y + 16.5], j(k, 498) > 0.5 ? MTR.dark : '#53669a'); poly(c, [px + a, Y, px + (a + e) / 2, Y, px + (b + e2) / 2 - 3, Y + 16.5, px + b, Y + 16.5], j(k, 498) > 0.5 ? MTR.mid : '#6c80ad'); if (j(k, 489) > 0.45) line(c, px + b + 2, Y + 16, px + e2, Y + 13 + j(k, 487) * 6, 'rgba(' + MTR.ink + ',.4)', 1.2); poly(c, [px + a - 9 - j(k, 487) * 5, Y - 0.5, px + a + 1, Y - 0.5, px + a + 3 - j(k, 488) * 6, Y + 8, px + b + 1, Y + 17, px + b - 9 - j(k + 1, 487) * 5, Y + 17], '#eaf1fb'); }
    if (!mtRock(x - 1, y) && (x > 93 || y > 99)) for (let k = 0; k < 2; k++) { const Y = py + k * 16, a = 9 + j(k, 495) * 8, b = 9 + j(k + 1, 495) * 8, e = -j(k, 499) * 4, e2 = -j(k + 1, 499) * 4; poly(c, [px + e, Y, px + a, Y, px + b, Y + 16.5, px + e2, Y + 16.5], j(k, 498) > 0.5 ? MTR.lit : '#bccbe6'); poly(c, [px + a * 0.5, Y, px + a, Y, px + b, Y + 16.5, px + b * 0.6, Y + 16.5], '#8ea2c8'); if (j(k, 489) > 0.45) line(c, px + e2 + 1, Y + 13 + j(k, 487) * 6, px + b, Y + 16.4, 'rgba(' + MTR.ink + ',.35)', 1.2); poly(c, [px + a + 9 + j(k, 487) * 5, Y - 0.5, px + a, Y - 0.5, px + a - 3 + j(k, 488) * 6, Y + 8, px + b, Y + 17, px + b + 9 + j(k + 1, 487) * 5, Y + 17], '#f8fbff'); }
    if (!mtRock(x, y - 1) && y > 1) for (let k = 0; k < 3; k++) ell(c, px + 5 + k * 11, py + 2, 7, 4.5 + hash2(x * 3 + k, y, 496) * 2, '#f6faff');
  }
  for (let y = y0 - 1; y <= y1 + 3; y++) for (let x = x0 - 2; x <= x1 + 2; x++) {
    if (!mtIn(x, y) || !inner(x, y)) continue; const h = hash2(x, y, 492), h2 = hash2(x, y, 493), k = x * 97 + y, all = (r) => { for (let b = -r; b <= 0; b++) for (let a = -r; a <= r; a++) if (y + b >= 0 && !mtRock(x + a, y + b)) return false; return true; };
    const up = y < 2 || (mtRock(x, y - 1) && mtRock(x, y - 2)), mid = x * TILE + 16;
    if (h > 0.86 && all(2)) { mtPeak(c, mid - 26, y * TILE + 26, 24, 34, k + 1); mtPeak(c, mid + (h2 - 0.5) * 8, y * TILE + 30, 38 + h2 * 9, 66 + h2 * 22, k); mtPeak(c, mid + 27, y * TILE + 33, 20, 26, k + 2); } // a massif with its two shoulders
    else if (all(1)) { if (h < 0.55) mtPeak(c, mid + (h2 - 0.5) * 22, y * TILE + 22 + h * 16, 14 + h2 * 15, 22 + h2 * 26, k); }
    else if (h < 0.62) { const L = mtRock(x - 1, y), R = mtRock(x + 1, y); mtPeak(c, mid + (L && !R ? -9 : R && !L ? 9 : 0) + (h2 - 0.5) * 5, y * TILE + 26 + h * 8, 12 + h2 * 6, up ? 18 + h2 * 18 : 13, k); }
    else if (y > 99) { mtPeak(c, mid + (h2 - 0.5) * 12, y * TILE + 25 + h2 * 5, 11 + h2 * 6, 14 + h2 * 9, k); if (h2 > 0.5) mtPeak(c, mid + 11, y * TILE + 29, 7, 9, k + 3); }
  }
}
/** Fine work, laid on after the brush pass so it stays crisp. */
function mtDetail(c, cx, cy) {
  const x0 = cx * CH - 2, y0 = cy * CH - 2, x1 = x0 + CH + 3, y1 = y0 + CH + 3, bx0 = cx * CH * TILE, by0 = cy * CH * TILE, bx1 = bx0 + CH * TILE, by1 = by0 + CH * TILE;
  const vis = (X0, Y0, X1, Y1) => X1 > bx0 && X0 < bx1 && Y1 > by0 && Y0 < by1;
  for (const r of MT.runs) if (!r.rock && r.x1 >= x0 - 1 && r.x0 <= x1 + 1 && r.y0 >= y0 - 1 && r.y0 <= y1 + 1) mtLip(c, r, bx0 - 30, bx1 + 30);
  const each = (fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (mtIn(x, y)) fn(x, y, x * TILE, y * TILE); };
  const river = MT.river.filter((r) => { const [X, Y, a] = r.pools[0], xs = (r.ch || []).map((q) => q[0] * TILE); return vis(Math.min(X * TILE - a, ...xs) - 40, Y * TILE - 40, Math.max(X * TILE + a, ...xs) + 40, r.fall ? (r.fall[1] + r.fall[2]) * TILE + 24 : (Y + 1) * TILE); });
  for (const g of MT.gorges) mtGorge(c, g, vis); for (const r of river) if (!r.gorge) mtIce(c, r, () => mtShade(c, each)); for (const r of river) if (r.fall && !r.pond) mtFall(c, r.fall, r); // ice first, then falls from the top down: each fall's mound lands in the pool below it
  for (const s of MT.stairs) if (vis(s[0] * TILE - 20, s[2] * TILE - 24, (s[1] + 1) * TILE + 20, (s[2] + s[3]) * TILE + 12)) mtStairs(c, s);
  for (const l of MT.ladders) if (vis(l[0] * TILE, l[1] * TILE - 12, l[0] * TILE + 40, (l[1] + l[2]) * TILE + 6)) mtLadder(c, l);
  for (const [x, y] of MT.bridges) if (vis(x * TILE - 32, y * TILE - 16, x * TILE + 34, y * TILE + 18)) mtPlanks(c, x, y);
  // scree at the foot of the walls
  for (const r of MT.runs) { const Y = (r.y0 + r.n) * TILE; if (!vis(r.x0 * TILE - 14, Y - 14, (r.x1 + 1) * TILE + 14, Y + 26)) continue;
    for (let k = Math.floor(r.x0 * TILE / 13); k * 13 < (r.x1 + 1) * TILE; k++) { const h = mtr(k, r.y0, 501); if (h > 0.62) continue; const x = k * 13 + h * 9, tx = Math.floor(x / TILE), ty = r.y0 + r.n; if (tx < r.x0 || tx > r.x1 || stepAt(tx, ty - 1) || gAt(tx, ty) === G.PATH || gAt(tx, ty) === G.STONE || mtRock(tx, ty)) continue; const s = 2 + mtr(k, r.y0, 502) * 5; if (mtNearIce(x, Y + 8) < 12) continue; mtStone(c, x, Y + 2 + mtr(k, r.y0, 503) * (s > 5 ? 6 : 17), s, s > 3); } }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!mtIn(x, y) || mtRock(x, y) || faceAt(x, y)) continue; const g = gAt(x, y), px = x * TILE, py = y * TILE, h = hash2(x, y, 511), h2 = hash2(x, y, 512); if (g !== G.SNOW || mtNearIce(px + 16, py + 16) < 24) continue;
    if (h < 0.055) { const X = px + 7 + h2 * 18, Yy = py + 14 + h * 100; ell(c, X + 3, Yy + 1, 7, 2.4, 'rgba(96,124,196,.38)'); for (const [dx, dy, m] of [[-6, -8, 0.5], [-1.5, -12, 0.45], [4, -10, 0.55], [8, -5.5, 0.6]]) { const e = [X + dx, Yy + dy - h2 * 2], q = [lerp(X, e[0], m), lerp(Yy, e[1], m)]; line(c, X, Yy, e[0], e[1], '#5d4a68', 1.5); line(c, q[0], q[1], q[0] + (dx < 0 ? -3.4 : 3.6), q[1] - 3.4, '#6f5b78', 1.1); line(c, X - 0.4, Yy - 0.6, e[0] - 0.4, e[1], '#a99bb8', 0.6); line(c, lerp(X, e[0], 0.55), lerp(Yy, e[1], 0.55) - 0.7, e[0], e[1] - 0.6, '#ffffff', 1.1); } ell(c, X, Yy + 0.6, 6, 2.1, '#fbfdff'); } // bare twigs of a buried bush, rimed with frost
    else if (h > 0.9) { mtStone(c, px + 8 + h2 * 14, py + 14 + h2 * 10, 2.6 + h2 * 3); if (h > 0.95) mtStone(c, px + 17 + h2 * 9, py + 18 + h2 * 9, 2.2, false); }
    else if (h > 0.84) { const X = px + 6 + h2 * 12, Yy = py + 8 + h2 * 14; for (let k = 0; k < 4; k++) { circ(c, X + k * 5, Yy + k * 3.2 + (k % 2) * 3, 1.25, 'rgba(98,126,200,.65)'); circ(c, X + k * 5 + 1.8, Yy + k * 3.2 + (k % 2) * 3 - 0.8, 0.8, 'rgba(98,126,200,.5)'); } } // a hare's tracks
    if (h2 > 0.8) for (let k = 0; k < 2; k++) { const X = px + hash2(x, y + k * 7, 514) * 32, Yy = py + hash2(x, y + k * 7, 515) * 32; line(c, X - 1.8, Yy, X + 1.8, Yy, '#ffffff', 0.9); line(c, X, Yy - 1.8, X, Yy + 1.8, '#ffffff', 0.9); }
  }
  // animal prints that lead somewhere
  for (const pl of MT.tracks) for (let s = 0; s < pl.length - 1; s++) { const [ax, ay] = pl[s], [ex, ey] = pl[s + 1], d = dist(ax, ay, ex, ey), a = Math.atan2(ey - ay, ex - ax);
    for (let t = 0, n = 0; t < d; t += 0.62, n++) { const sd = n % 2 ? 0.13 : -0.13, x = (lerp(ax, ex, t / d) - Math.sin(a) * sd) * TILE, y = (lerp(ay, ey, t / d) + Math.cos(a) * sd) * TILE, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (!vis(x - 7, y - 7, x + 7, y + 7) || faceAt(tx, ty) || mtRock(tx, ty)) continue; ell(c, x, y, 3.1, 2.4, 'rgba(76,102,176,.8)', a); for (const o of [-0.6, 0, 0.6]) circ(c, x + Math.cos(a + o) * 5, y + Math.sin(a + o) * 4.2, 1.25, 'rgba(76,102,176,.8)'); } }
  // boot prints down the middle of the paths
  for (const pl of MT.paths) { let n = 0; for (let s = 0; s < pl.length - 1; s++) { const ax = pl[s][0] * TILE, ay = pl[s][1] * TILE, qx = pl[s + 1][0] * TILE, qy = pl[s + 1][1] * TILE, d = dist(ax, ay, qx, qy), a = Math.atan2(qy - ay, qx - ax);
    for (let t = 0; t < d; t += 10, n++) { const sd = n % 2 ? 4 : -4, x = ax + Math.cos(a) * t - Math.sin(a) * sd, y = ay + Math.sin(a) * t + Math.cos(a) * sd, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (!vis(x - 5, y - 5, x + 5, y + 5) || faceAt(tx, ty) || mtRock(tx, ty) || gAt(tx, ty) === G.STONE || hash2(n, s, 521) < 0.2 || mtNearIce(x, y) < 14) continue; ell(c, x + 0.7, y + 0.8, 3.7, 2.1, 'rgba(255,255,255,.75)', a); ell(c, x, y, 3.5, 1.9, 'rgba(92,114,172,.75)', a); } } }
}
{
  // The mountain is painted last, over whatever other ground passes did to its tiles, so it does not matter which art files are loaded or in what order.
  const lf0 = lvFinish; // the brush pass of levels.js: drifts, tree shadows, the hand-drawn blend
  const count = (cx, cy) => { let n = 0; if (MT.on && (cy * CH > MT.y1 ? mtZone(cx * CH, cy * CH) : (cx + 1) * CH > 93 && cx * CH <= 137)) for (let y = cy * CH; y < (cy + 1) * CH; y++) for (let x = cx * CH; x < (cx + 1) * CH; x++) if (mtIn(x, y)) n++; return n; };
  lvFinish = function (cv, cx, cy) { if (count(cx, cy) < CH * CH) lf0(cv, cx, cy); }; // no need to finish what is about to be painted over
  const gc = getChunk; getChunk = function (cx, cy) {
    const fresh = !chunks.has(cx + ',' + cy), cv = gc(cx, cy); if (!fresh || !count(cx, cy)) return cv;
    const c = cv.getContext('2d'), view = () => c.setTransform(CH_RES, 0, 0, CH_RES, -cx * CH * TILE * CH_RES, -cy * CH * TILE * CH_RES), hid = [];
    c.save(); view(); c.beginPath(); for (let y = cy * CH; y < (cy + 1) * CH; y++) for (let x = cx * CH; x < (cx + 1) * CH; x++) if (mtIn(x, y)) c.rect(x * TILE, y * TILE, TILE + (x % CH === CH - 1 || !mtIn(x + 1, y) ? 0 : 0.5), TILE + (y % CH === CH - 1 || !mtIn(x, y + 1) ? 0 : 0.5)); c.clip();
    mtBase(c, cx, cy);
    // path tiles pass as snow for a moment: the mountain draws its own trodden ways, bending freely across the tiles
    for (let y = cy * CH - 2; y <= (cy + 1) * CH + 1; y++) for (let x = cx * CH - 2; x <= (cx + 1) * CH + 1; x++) if (inMap(x, y) && mtIn(x, y) && gAt(x, y) === G.PATH) { hid.push(ti(x, y)); W.ground[ti(x, y)] = G.SNOW; }
    const z0 = LV_ZONES[B.SNOW]; LV_ZONES[B.SNOW] = 1; try { lf0(cv, cx, cy); } finally { if (z0) LV_ZONES[B.SNOW] = z0; else delete LV_ZONES[B.SNOW]; for (const i of hid) W.ground[i] = G.PATH; }
    view(); mtDetail(c, cx, cy); c.restore();
    return cv;
  };
  // snow-laden pines and boulders. (Self-contained: delete this block if another file supplies better ones.)
  const pine = (sd, sc, thin) => makeSprite(56, 88, 27, 79, (c) => {
    const q = (k) => hash2(sd, k, 531); ell(c, 5, 0, 15 * sc, 4.6, 'rgba(56,78,156,.42)');
    poly(c, [-3.4, 1, -2.6, -20, 2.6, -20, 3.8, 1], '#6b4540'); poly(c, [0.6, 1, 0.6, -20, 2.6, -20, 3.8, 1], '#3b2a48'); ell(c, -1, 1, 8, 2.8, '#fbfdff');
    const T = 5; for (let k = 0; k < T; k++) {
      const w = (21 - k * 3.7) * sc * thin, y = (-9 - k * 12.2) * sc, top = y - 21 * sc, n = 6;
      const edge = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; edge.push([u * w, y + (1 - u * u) * 5 + (i % 2 ? 3.6 : -0.6) + q(k * 9 + i) * 1.8]); }
      c.fillStyle = '#16314e'; c.beginPath(); c.moveTo(0, top); edge.forEach(([a, b]) => c.lineTo(a, b + 2)); c.fill();
      for (let i = 0; i < n; i++) { const [a, b] = edge[i], [a2, b2] = edge[i + 1], u = (i + 0.5) / n; poly(c, [0, top, a, b, a2, b2], ['#5d9a9c', '#4b888f', '#3a737f', '#2d5f70', '#234d63', '#1c3f57'][i]); }
      for (let i = 0; i < n; i++) { const [a, b] = edge[i], [a2, b2] = edge[i + 1], mx = (a + a2) / 2, my = (b + b2) / 2, s = i < 3 ? '#ffffff' : i < 4 ? '#d9e5f6' : '#a7bde0', f = 0.3 + q(k * 7 + i) * 0.22; if (q(k * 5 + i + 60) < 0.12) continue; // a load of snow on each bough
        poly(c, [lerp(0, a, f), lerp(top, b, f), lerp(0, a2, f), lerp(top, b2, f), lerp(0, a2, 0.86), lerp(top, b2, 0.86) - 1, mx * 0.94, my - 1, lerp(0, a, 0.84), lerp(top, b, 0.84) - 1], s); }
    }
    poly(c, [0, -80 * sc, -3.4, -70 * sc, 0, -68 * sc, 3, -70 * sc], '#ffffff'); poly(c, [0, -80 * sc, 0.4, -68 * sc, 3, -70 * sc], '#a7bde0');
  });
  const boulder = (sd, sc = 1) => makeSprite(56, 48, 25, 38, (c) => {
    const q = (k) => hash2(sd, k, 541), s = (14 + q(1) * 1.5) * sc, y = 0; ell(c, 5, 1, s * 1.25, 5.4, 'rgba(56,78,156,.45)');
    const p = [[-s, y - 1], [-s * 0.86, y - s * 0.72], [-s * 0.25, y - s * (1.15 + q(2) * 0.2)], [s * 0.5, y - s * (1.0 + q(3) * 0.15)], [s, y - s * 0.4], [s * 0.86, y + 2], [0, y + 3.4], [-s * 0.6, y + 2.6]], m = [s * (0.02 + q(4) * 0.16), y - s * 0.55], f = (i, j, col) => poly(c, [...p[i], ...p[j], ...m], col);
    f(0, 1, '#b2c3df'); f(1, 2, '#c8d6ec'); f(2, 3, '#93a6c9'); f(3, 4, '#6e82ae'); f(4, 5, '#4f6194'); f(5, 6, '#5a6da0'); f(6, 7, '#7c90b8'); f(7, 0, '#9aacce');
    poly(c, [-s * 0.96, y - s * 0.56, -s * 0.86, y - s * 0.84, -s * 0.25, y - s * 1.42, s * 0.5, y - s * 1.24, s * 0.98, y - s * 0.5, s * 0.62, y - s * 0.62, s * 0.34, y - s * 0.8, s * 0.05, y - s * 0.62, -s * 0.26, y - s * 0.86, -s * 0.55, y - s * 0.56], '#8ea8d4');
    poly(c, [-s * 0.96, y - s * 0.62, -s * 0.86, y - s * 0.9, -s * 0.25, y - s * 1.46, s * 0.5, y - s * 1.28, s * 0.94, y - s * 0.58, s * 0.6, y - s * 0.76, s * 0.34, y - s * 0.92, s * 0.05, y - s * 0.74, -s * 0.26, y - s * 0.98, -s * 0.55, y - s * 0.68], '#ffffff');
    line(c, m[0], m[1] + 2, m[0] + 3, y + 1, 'rgba(36,50,104,.4)', 1.2); for (const [x, r] of [[-s * 0.9, 5], [-s * 0.2, 7], [s * 0.6, 5]]) ell(c, x, y + 3, r, 2.3, '#f6faff');
    mtStone(c, s * 1.05, y + 4, 3.4);
  });
  const bs = buildSprites; buildSprites = function () { bs(); Spr.bio = Spr.bio || {}; Spr.bio[B.SNOW] = Object.assign({}, Spr.bio[B.SNOW], { [O.SNOWPINE]: [pine(1, 1, 1), pine(2, 0.9, 1.06), pine(3, 1, 0.86), pine(4, 0.78, 1.05)], [O.ROCK]: [boulder(1), boulder(2), boulder(3)], [O.WALL]: [boulder(4, 1.2), boulder(5, 1.2), boulder(6, 1.2), boulder(7, 1.2)] }); };
}

// ---------- 4. Props and moving things ----------
const MTFLAG = ['#e8503a', '#ffb938', '#4aa3d8', '#8a5ad0'];
Object.assign(SAGA_PROP, {
  mcairn(c, p, x, y) { // flat stones stacked by other climbers
    shadow(c, x, y, 11, 3.4, 0.28); [[9.5, 3.6, 0], [7.6, 3.2, 0.8], [6, 2.9, -0.8], [4.2, 2.5, 0.4], [2.6, 2, -0.2]].reduce((yy, [w, h, o], k) => { ell(c, x + o, yy, w, h, '#4b4763'); ell(c, x + o - 0.4, yy - 1, w - 0.6, h - 0.7, ['#8d8798', '#a39b9e', '#8b8496', '#b0a7a3', '#9b93a0'][k]); ell(c, x + o - w * 0.25, yy - h * 0.62, w * 0.55, h * 0.34, '#d8d0cc'); return yy - h * 1.55; }, y - 2); ell(c, x - 0.4, y - 23.4, 2.6, 1.4, '#ffffff'); ell(c, x - 8, y + 1, 4, 1.6, '#fbfdff'); },
  mflag(c, p, x, y, t) { // a climber's marker: a pole with a pennant that shows the wind
    shadow(c, x, y, 5, 2, 0.25); line(c, x, y, x, y - 40, '#6b4734', 3); line(c, x - 0.8, y, x - 0.8, y - 39, '#c08a56', 1); ell(c, x, y + 0.5, 5.5, 2.2, '#fbfdff'); const w = (k) => Math.sin(t * 5.5 + p.x - k * 0.8) * (0.6 + k * 0.7);
    c.fillStyle = MTFLAG[p.v]; c.beginPath(); c.moveTo(x + 1, y - 39); for (let k = 1; k <= 5; k++) c.lineTo(x + 1 + k * 5, y - 38 + k * 0.8 + w(k)); for (let k = 5; k >= 0; k--) c.lineTo(x + 1 + k * 5, y - 29 - k * 1.1 + w(k)); c.fill();
    c.fillStyle = 'rgba(24,26,78,.25)'; c.beginPath(); c.moveTo(x + 1, y - 33); for (let k = 1; k <= 5; k++) c.lineTo(x + 1 + k * 5, y - 34 + w(k)); for (let k = 5; k >= 0; k--) c.lineTo(x + 1 + k * 5, y - 29 - k * 1.1 + w(k)); c.fill(); circ(c, x, y - 41, 2.2, '#ffd98a'); },
  mpost(c, p, x, y) { rrect(c, x - 2, y - 17, 4.5, 18, 1, '#6b4734'); c.fillStyle = '#c08a56'; c.fillRect(x - 2, y - 17, 1.6, 17); ell(c, x, y - 17, 3.6, 2, '#ffffff'); line(c, x - 2.4, y - 11, x + 2.8, y - 10, '#efe2c4', 2); },
  mwood(c, p, x, y) { shadow(c, x, y, 15, 4, 0.25); for (const [i, j] of [[-10, 0], [-3.4, 0], [3.2, 0], [9.8, 0], [-6.6, 1], [0, 1], [6.6, 1], [-3.2, 2], [3.4, 2]]) { circ(c, x + i, y - 3 - j * 5.6, 3.5, '#5f3d2e'); circ(c, x + i - 0.4, y - 3.4 - j * 5.6, 2.8, '#d9a768'); circ(c, x + i - 0.4, y - 3.4 - j * 5.6, 1.3, '#a87443'); } ell(c, x, y - 18.4, 8, 2.8, '#ffffff'); ell(c, x + 10, y - 7.6, 4, 1.8, '#ffffff'); },
  mlog(c, p, x, y) { shadow(c, x, y, 22, 5, 0.25); c.save(); c.translate(x, y); c.rotate(p.v ? 0.14 : -0.12); rrect(c, -22, -11, 42, 11, 5, '#4a3040'); rrect(c, -22, -11, 42, 7, 4, '#8a5a40'); for (let k = 0; k < 5; k++) line(c, -17 + k * 8, -4, -12 + k * 8, -4.4, '#5f3d38', 1.2); ell(c, 20, -5.5, 3.8, 5.5, '#d9a768'); ell(c, 20, -5.5, 2, 3.2, '#a87443'); poly(c, [-6, -10, -10, -19, -7, -18, -2, -10], '#6b4538'); ell(c, -6, -11, 14, 3, '#ffffff'); ell(c, 9, -11, 6, 2, '#ffffff'); c.restore(); },
  msled(c, p, x, y) { shadow(c, x, y, 16, 4, 0.25); for (const o of [0, 6]) { c.strokeStyle = o ? '#5f3d2e' : '#8a5a40'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 17, y - 1 - o); c.lineTo(x + 12, y - 1 - o); c.quadraticCurveTo(x + 19, y - 2 - o, x + 17, y - 9 - o); c.stroke(); } for (let k = 0; k < 5; k++) rrect(c, x - 15 + k * 5.6, y - 13, 4.6, 9, 1, k % 2 ? '#c99560' : '#dba869'); rrect(c, x - 12, y - 23, 14, 12, 3, '#a8503a'); rrect(c, x - 12, y - 23, 5, 12, 3, '#d2704e'); line(c, x - 12, y - 17, x + 2, y - 17, '#efe2c4', 1.5); ell(c, x - 5, y - 23.4, 7, 2.4, '#ffffff'); },
  mbones(c, p, x, y) { line(c, x - 9, y, x + 6, y - 3, '#8fa2c8', 3.4); line(c, x - 9, y - 1, x + 6, y - 4, '#f1ede0', 2.6); for (let k = 0; k < 4; k++) { c.strokeStyle = '#e6e0d0'; c.lineWidth = 1.8; c.beginPath(); c.arc(x - 6 + k * 3.8, y - 2, 6 - k * 0.6, Math.PI * 1.05, Math.PI * 1.6); c.stroke(); } ell(c, x + 10, y - 5, 4.6, 3.6, '#f6f2e6'); circ(c, x + 11, y - 5.4, 1, '#3a3550'); ell(c, x, y + 1.6, 9, 1.9, '#fbfdff'); },
});
{
  // a cave in the snow wears snow and icicles, not leaves
  const dp = drawProp; drawProp = function (c, p) {
    dp(c, p); const base = { sign: [[-3, 2.4, 8, 3], [7, 1.8, 8, 4]], tent: [[-24, 4.4, 9, 3.6], [-30, 3, 5, 3], [27, 4.6, 8, 3]], board: [[-15, 1.6, 7, 4], [14, 1.8, 8, 4]] }[p.kind];
    if (base && mtIn(Math.floor(p.x / TILE), Math.floor(p.y / TILE))) for (const [dx, dy, w, h] of base) { ell(c, p.x + dx + 1, p.y + dy + 1, w, h, '#b9cbe9'); ell(c, p.x + dx, p.y + dy, w, h, '#fbfdff'); } // snow against its foot, where the meadow version has grass
    if (p.kind !== 'cave' || !p.cliff || !mtIn(Math.floor(p.x / TILE), Math.floor(p.y / TILE))) return; const { x, y } = p;
    for (const [dx, dy, w, h] of [[-23, -42, 11, 5], [22, -42, 11, 5], [-24, -34, 5, 4], [0, -47, 17, 4.6], [-22, -27, 4, 3]]) { ell(c, x + dx + 1, y + dy + 2, w, h, '#a7bde0'); ell(c, x + dx, y + dy, w, h, '#fbfdff'); }
    for (const [dx, l] of [[-11, 9], [-6, 14], [0, 8], [5, 12], [10, 7]]) { poly(c, [x + dx - 2, y - 38, x + dx + 2, y - 38, x + dx, y - 38 + l], '#9cc4e8'); poly(c, [x + dx - 2, y - 38, x + dx, y - 38, x + dx, y - 38 + l], '#f2fbff'); }
    ell(c, x - 25, y + 2, 8, 3, '#fbfdff'); ell(c, x + 25, y + 2, 8, 3, '#dfe9f7');
  };
  // ---------- things to pick up, as they would grow or lie up here ----------
  let herb = null, quiver = null;
  const herbArt = () => herb || (herb = makeSprite(38, 40, 19, 33, (c) => { // Winterberry: dark evergreen leaves and scarlet berries in a ring of thawed ground
    ell(c, 1.4, 1.4, 16, 6.2, '#b3c6e6'); ell(c, 0, 0.4, 15.4, 5.8, '#ffffff'); ell(c, 0.3, 0.8, 12, 4.1, '#7f8fb4'); ell(c, 0.6, 1.3, 11, 3.4, '#5b4a4c'); ell(c, -1.4, 0.7, 7.5, 1.9, '#7c6458');
    for (const [a, b, d] of [[-8, -20, -1], [1, -26, 0], [9, -18, 1]]) { c.strokeStyle = '#3a2a3c'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(d, 0); c.quadraticCurveTo(d * 2, -11, a, b); c.stroke(); c.strokeStyle = '#8a5f58'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(d - 0.5, 0); c.quadraticCurveTo(d * 2 - 0.5, -11, a - 0.4, b); c.stroke(); }
    const leaf = (x, y, r, l, lit) => { c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = '#173f46'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -3.8, l, 0); c.quadraticCurveTo(l * 0.5, 3.8, 0, 0); c.fill(); c.fillStyle = lit ? '#4d9488' : '#2c6a6b'; c.beginPath(); c.moveTo(0.6, -0.2); c.quadraticCurveTo(l * 0.5, -3.1, l - 0.8, 0); c.closePath(); c.fill(); line(c, 1, 0, l - 1.4, 0, '#0f3038', 0.5); line(c, l * 0.35, -1.9, l * 0.86, -0.9, '#eaf6ff', 0.9); c.restore(); };
    for (const q of [[0, -0.5, 2.75, 12, 1], [0, -0.5, 0.35, 12, 0], [-1, -2, 3.55, 11, 1], [1, -2, -0.42, 11, 0], [-3.4, -10, 3.5, 8, 1], [4, -9, -0.5, 8, 0], [0.4, -15, 3.9, 7, 1], [1, -16, -0.7, 7, 0]]) leaf(...q);
    const berry = (x, y, r) => { circ(c, x + 0.5, y + 0.7, r + 0.5, '#5d1230'); circ(c, x, y, r, '#c81f38'); circ(c, x - 0.4, y - 0.4, r * 0.72, '#ee4148'); circ(c, x - r * 0.36, y - r * 0.4, r * 0.3, '#ffe3dc'); };
    for (const q of [[-10, -18.4, 2.7], [-6.2, -19.2, 2.7], [-8.4, -22.4, 2.8], [-0.8, -24.2, 2.7], [3, -24.6, 2.7], [1, -28, 2.9], [7.2, -16.4, 2.6], [11, -17, 2.6], [9, -20, 2.7]]) berry(...q);
    ell(c, 1, -30.4, 2.6, 1.1, '#ffffff'); ell(c, -8.8, -24.8, 2.4, 1, '#ffffff'); ell(c, 9, -22.3, 2.2, 0.9, '#ffffff');
  }));
  const arrow = (c, x, y, a, l, nock) => { c.save(); c.translate(x, y); c.rotate(a); line(c, 0.8, 0, 0.8, -l, '#5b3b33', 1.9); line(c, 0, 0, 0, -l, '#d9ae72', 1.5); for (const s of [-1, 1]) { poly(c, [0, -l + 9, s * 3.6, -l + 5.6, s * 3.6, -l - 1.4, 0, -l + 1.6], s < 0 ? nock[0] : nock[1]); line(c, s * 0.6, -l + 7, s * 3.2, -l + 4.4, 'rgba(255,255,255,.55)', 0.6); } rrect(c, -1, -l - 1.6, 2, 2.6, 0.6, '#fdf4dc'); c.restore(); };
  const quiverArt = () => quiver || (quiver = makeSprite(44, 46, 21, 38, (c) => { // a hunter's quiver, stuck in the snow with two loose shafts beside it
    ell(c, 5, 1.8, 17, 5.2, '#a9bee2'); const R = ['#f0564a', '#a82a3a'], W1 = ['#ffffff', '#b8c8e4'], G1 = ['#ffd057', '#c98a2c'];
    arrow(c, -12.4, 0, -0.24, 22, R); arrow(c, 14.6, 0.6, 0.32, 20, W1);
    c.save(); c.rotate(0.13); arrow(c, -4, -14, -0.16, 19, W1); arrow(c, 0.4, -14, 0.02, 22.4, R); arrow(c, 4.8, -14, 0.2, 18.6, G1);
    poly(c, [-6.6, -21, 7.2, -21, 5.4, 1.5, -4.6, 1.5], '#3f2434'); poly(c, [-6.2, -20.6, 6.6, -20.6, 4.9, 1, -4.2, 1], '#8d5238'); poly(c, [-6.2, -20.6, -1.4, -20.6, -1.6, 1, -4.2, 1], '#c07a4c'); poly(c, [3.6, -20.6, 6.6, -20.6, 4.9, 1, 2.8, 1], '#633646');
    rrect(c, -7.4, -22.6, 15, 4.4, 1.6, '#4a2a34'); rrect(c, -7.4, -22.8, 14.6, 3.2, 1.4, '#e2b578'); rrect(c, -5.6, -9, 11.2, 2.8, 1, '#e2b578'); poly(c, [-1.6, -17, 1.4, -15, 0.2, -11.4, -2.6, -13.2], '#f0d9a4'); c.strokeStyle = '#4a2a34'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(6.6, -18); c.quadraticCurveTo(13, -10, 5, -3); c.stroke(); c.restore();
    for (const [x, y, w, h] of [[-12, 1.2, 5, 2.4], [0, 2, 9, 3.2], [13.6, 1.8, 5.4, 2.4]]) { ell(c, x + 0.8, y + 1, w, h, '#b9cbe9'); ell(c, x, y, w, h, '#ffffff'); } ell(c, -1.6, -22.8, 4, 1.4, '#ffffff');
  }));
  const twinkle = (c, x, y, t) => { const k = Math.sin(t * 3 + x * 0.1); if (k > 0.6) { const r = (k - 0.6) * 9; line(c, x - r, y, x + r, y, '#fff', 1.1); line(c, x, y - r, x, y + r, '#fff', 1.1); } };
  const cold = (x, y) => biomeAtPx(x, y) === B.SNOW, stamp = (c, s, x, y, k = 1) => c.drawImage(s.cv, x - s.ax * k, y - s.ay * k, s.w * k, s.h * k);
  const dn = drawNode; drawNode = function (c, type, x, y, t) {
    if (type === 'arrows') { stamp(c, quiverArt(), x, y); return twinkle(c, x + 12, y - 28, t); } // in every land: these used to be drawn as marsh reeds
    if (type === 'sunpetal' && cold(x, y)) { c.save(); c.translate(x, y); c.transform(1, 0, Math.sin(t * 1.7 + x) * 0.03, 1, 0, 0); stamp(c, herbArt(), 0, 0); c.restore(); return twinkle(c, x + 10, y - 27, t); }
    return dn(c, type, x, y, t);
  };
  const dd = drawDrop; drawDrop = function (c, type, x, y, t) { // the same things when a creature drops them
    if (type !== 'arrows' && !(type === 'sunpetal' && cold(x, y))) return dd(c, type, x, y, t);
    const by = y - Math.abs(Math.sin(t * 4)) * 3; shadow(c, x, y, 5, 2, 0.2);
    if (type === 'arrows') { arrow(c, x - 3, by + 1, -0.35, 15, ['#f0564a', '#a82a3a']); arrow(c, x + 3, by + 1, 0.35, 15, ['#ffffff', '#b8c8e4']); return; }
    for (const [dx, dy] of [[-3, -4], [3, -4.4], [0, -8.4]]) { circ(c, x + dx + 0.4, by + dy + 0.6, 3.1, '#5d1230'); circ(c, x + dx, by + dy, 2.7, '#e4353f'); circ(c, x + dx - 0.9, by + dy - 1, 0.8, '#ffe3dc'); } ell(c, x + 3, by - 9.6, 3.2, 1.4, '#2c6a6b', -0.5);
  };
  // blown snow: plumes curling off the high edges, and gusts that cross the open terraces. The higher, the stronger
  const sg = sagaGroundFx; sagaGroundFx = function (c, tx0, ty0, tx1, ty1, t) {
    sg(c, tx0, ty0, tx1, ty1, t); if (!MT.on || (ty0 > MT.y1 ? ty1 < MT.zy || tx0 > MT.zx + MT.zw : tx1 < 93 || tx0 > MT.x1)) return;
    c.lineCap = 'round';
    for (const r of MT.runs) { if (r.rock || r.y0 < ty0 - 1 || r.y0 > ty1 + 1 || r.x1 < tx0 || r.x0 > tx1) continue; const L = lvOf(r.x0, r.y0 - 1); if (L < 3) continue;
      for (let x = Math.max(r.x0, tx0); x <= Math.min(r.x1, tx1); x++) { const h = hash2(x, r.y0, 551); if (h > 0.12 + L * 0.035) continue; const ph = (t * (0.35 + h) + h * 40) % 1, X = x * TILE + 8 + ph * 40, Y = r.y0 * TILE + 2 + ph * ph * 20; c.strokeStyle = 'rgba(255,255,255,' + 0.6 * Math.sin(ph * Math.PI) + ')'; c.lineWidth = 2.5 + ph * 3; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + 10, Y - 3, X + 20, Y + 3); c.stroke(); } }
    for (let k = 0; k < 7; k++) { const cyc = t * (0.09 + k * 0.012) + k * 0.37, n = Math.floor(cyc), ph = cyc - n, y = ty0 + hash2(k, n, 552) * (ty1 - ty0), x = tx0 + (ph * 1.3 - 0.15) * (tx1 - tx0), i = [Math.floor(x), Math.floor(y)]; if (!mtIn(...i) || mtRock(...i) || faceAt(...i)) continue; const L = lvOf(...i), X = x * TILE, Y = y * TILE; c.strokeStyle = 'rgba(255,255,255,' + (0.2 + L * 0.05) + ')'; c.lineWidth = 2; for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(X - 30 - j * 12, Y + j * 7); c.bezierCurveTo(X - 10, Y - 5 + j * 7, X + 10, Y + 6 + j * 7, X + 34 - j * 8, Y + j * 7); c.stroke(); } }
    // the rope along the Narrow Shelf
    if (ty0 <= MT.zy + 17 && ty1 >= MT.zy + 15) { const ps = W.props.filter((p) => p.kind === 'mpost'); c.strokeStyle = '#d9c9a2'; c.lineWidth = 1.8; for (let k = 0; k < ps.length - 1; k++) { c.beginPath(); c.moveTo(ps[k].x, ps[k].y - 11); c.quadraticCurveTo((ps[k].x + ps[k + 1].x) / 2 + Math.sin(t * 2 + k) * 2, ps[k].y - 3, ps[k + 1].x, ps[k + 1].y - 11); c.stroke(); } }
  };
}

// ---------- 5. New things on the mountain ----------
{
  const cache = new Map(), spr = (k, ...a) => { let s = cache.get(k); if (!s) cache.set(k, s = makeSprite(...a)); return s; }, put = (c, s, x, y) => c.drawImage(s.cv, x - s.ax, y - s.ay, s.w, s.h);
  const bs = buildSprites; buildSprites = function () { cache.clear(); for (const p of W.props) if (p.spr) p.spr = null; if (typeof MT !== 'undefined') MT.spill = null; bs(); };
  const cap = (c, x, y, w, h) => { ell(c, x + 1, y + 1.4, w, h, '#aec3e6'); ell(c, x, y, w, h, '#fbfdff'); };
  // the gate: two pillars of dressed stone and a lintel, set in the cliff, with the first steps going up into the dark behind it
  const gateArt = (c) => {
    ell(c, 6, 3, 66, 9, 'rgba(48,64,132,.35)');
    rrect(c, -34, -76, 68, 78, [26, 26, 0, 0], '#1c2350'); // the opening
    for (let k = 0; k < 6; k++) { const y = -3 - k * 9, w = 31 - k * 2.6, f = 1 - k * 0.16; rrect(c, -w, y - 7, w * 2, 9, 1.5, 'rgb(' + [92, 110, 158].map((v) => Math.round(v * f)).join() + ')'); c.fillStyle = 'rgba(' + [226, 236, 252].map((v) => Math.round(v * f)).join() + ',1)'; c.fillRect(-w, y - 7, w * 2, 4.2); if (k < 4) for (const s of [-1, 1]) ell(c, s * (w - 5), y - 5, 7, 2.4, '#f8fbff'); }
    const g = c.createLinearGradient(0, -76, 0, -20); g.addColorStop(0, 'rgba(18,22,60,.95)'); g.addColorStop(1, 'rgba(18,22,60,0)'); c.fillStyle = g; rrect(c, -34, -76, 68, 60, [26, 26, 0, 0], g);
    for (const s of [-1, 1]) { const x = s * 45; // the pillars, block on block
      for (let k = 0; k < 5; k++) { const y = -k * 18, o = (k % 2) * 1.5, w = 15 - k * 0.6; rrect(c, x - w, y - 18, w * 2, 18.6, 2, MTR.deep); poly(c, [x - w + 1, y - 17, x + 2 + o, y - 17, x + o, y - 1, x - w + 1, y - 1], s < 0 ? MTR.lit : '#9db1d4'); poly(c, [x + 2 + o, y - 17, x + w - 1, y - 17, x + w - 1, y - 1, x + o, y - 1], MTR.dark); line(c, x - w + 1.5, y - 16.6, x + w - 2, y - 16.6, 'rgba(255,255,255,.65)', 1.2); if (k === 1 || k === 3) line(c, x - 6 + k, y - 12, x - 2 + k, y - 5, 'rgba(30,42,92,.4)', 1.1); }
      cap(c, x - s * 1, 1, 19, 5); }
    poly(c, [-68, -88, -60, -104, 60, -104, 68, -88, 60, -80, -60, -80], MTR.deep); poly(c, [-66, -88, -59, -102, 59, -102, 65, -89], '#b7c7e2'); poly(c, [-66, -88, 65, -89, 59, -82, -59, -82], '#66799f');
    for (const x of [-38, -13, 13, 38]) line(c, x, -101, x + 1, -83, 'rgba(30,42,92,.45)', 1.3);
    c.strokeStyle = '#eaf4ff'; c.lineWidth = 2; c.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.26; line(c, 0, -92, Math.cos(a) * 8, -92 + Math.sin(a) * 6.4, '#f4faff', 1.8); } // the mountain's sign, a snowflake
    for (const [x, w] of [[-48, 17], [-22, 15], [4, 18], [30, 15], [52, 13]]) cap(c, x, -104.5, w, 5.4);
    for (const [x, l] of [[-54, 13], [-30, 9], [-24, 15], [-8, 7], [10, 12], [24, 8], [34, 16], [56, 10]]) { poly(c, [x - 2.6, -81, x + 2.6, -81, x + 0.4, -81 + l], '#8fc3e6'); poly(c, [x - 2.6, -81, x - 0.3, -81, x + 0.4, -81 + l], '#f2fbff'); }
  };
  const lamp = (c, x, y, t) => { c.save(); c.globalCompositeOperation = 'lighter'; const r = 17 + Math.sin(t * 7 + x) * 1.6, g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(255,196,96,.6)'); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); line(c, x, y - 11, x, y - 6, '#3a2f52', 1.6); rrect(c, x - 4.5, y - 7, 9, 13, 2, '#3a2f52'); rrect(c, x - 3, y - 4.5, 6, 8.5, 1, '#ffd777'); circ(c, x, y + 0.5, 1.9, '#fff6d4'); poly(c, [x - 6, y - 6.5, x, y - 11, x + 6, y - 6.5], '#53476e'); ell(c, x - 1, y - 9.4, 3.8, 1.4, '#ffffff'); };
  const bellArt = (c) => { // a frame of two leaning timbers with a snowy beam. The bell itself swings, so it is drawn apart
    ell(c, 6, 2, 25, 6, 'rgba(56,78,156,.36)');
    for (const s of [-1, 1]) { poly(c, [s * 19 - 3, 2, s * 14 - 2.6, -49, s * 14 + 2.6, -49, s * 19 + 3.4, 2], '#4a3040'); poly(c, [s * 19 - 3, 2, s * 14 - 2.6, -49, s * 14 + 0.4, -49, s * 19 + 0.2, 2], s < 0 ? '#b27b4e' : '#96643f'); line(c, s * 17, -14, s * 16, -30, 'rgba(60,34,40,.5)', 1); cap(c, s * 19, 2.4, 8, 3); }
    rrect(c, -24, -56, 48, 9, 2.5, '#4a3040'); rrect(c, -24, -56, 48, 5.6, 2.5, '#b27b4e'); line(c, -20, -53.4, 20, -53.2, '#d9a768', 1.1); for (const x of [-14, 14]) rrect(c, x - 3.4, -57.4, 6.8, 11, 1.4, '#7f8fb4');
    cap(c, -10, -56.6, 14, 3.8); cap(c, 12, -57, 11, 3.4);
  };
  const cup = (c, lit) => { rrect(c, -3, -2, 6, 5, 2, '#5b3b33'); poly(c, [-6, 3, 6, 3, 9, 14, 14, 23, -14, 23, -9, 14], '#5a3322'); const g = c.createLinearGradient(-13, 0, 13, 0); (lit ? ['#fff0b0', '#ffd057', '#d8922c'] : ['#e9c078', '#c08a3e', '#7c5030']).forEach((k, i) => g.addColorStop(i / 2, k)); poly(c, [-5, 3.6, 5, 3.6, 8, 14, 12.6, 21.6, -12.6, 21.6, -8, 14], g); ell(c, 0, 22, 13.4, 3.4, lit ? '#c07a24' : '#6a4228'); ell(c, 0, 21.4, 12.6, 2.4, lit ? '#ffe79a' : '#d9a85e'); line(c, -4, 6, -6.6, 16, 'rgba(255,255,255,.65)', 1.6); circ(c, 0, 25.4, 2.8, '#4a3040'); };
  const ballArt = (r) => (c) => { ell(c, r * 0.4, 2, r * 1.12, r * 0.4, 'rgba(56,78,156,.42)'); circ(c, 0, -r * 0.82, r, '#8fa9d8'); circ(c, -r * 0.05, -r * 0.88, r * 0.94, '#c6d7f0'); circ(c, -r * 0.13, -r * 0.98, r * 0.8, '#eaf2fc'); circ(c, -r * 0.24, -r * 1.12, r * 0.52, '#ffffff'); };
  const old = Object.assign({}, SAGA_PROP);
  Object.assign(SAGA_PROP, {
    zdoor(c, p, x, y, t) {
      if (p.look === 'mgate') { put(c, spr('gate', 156, 128, 74, 114, gateArt), x, y); for (const s of [-1, 1]) lamp(c, x + s * 45, y - 52, t + s); return; }
      if (p.look === 'mdown') { for (const s of [-1, 1]) { shadow(c, x + s * 26, y, 5, 2, 0.25); rrect(c, x + s * 26 - 2.6, y - 26, 5.2, 27, 1.4, '#6b4734'); c.fillStyle = '#c08a56'; c.fillRect(x + s * 26 - 2.6, y - 26, 1.7, 26); cap(c, x + s * 26, y - 26, 4.6, 2.2); } const b = Math.sin(t * 2.4) * 1.5; poly(c, [x - 11, y - 9 + b, x, y + 1 + b, x + 11, y - 9 + b, x, y - 4 + b], '#8a5a40'); return; }
      if (p.look === 'mstair') return SAGA_PROP.mstair(c, p, x, y, t);
      return old.zdoor && old.zdoor(c, p, x, y, t);
    },
    mcount(c, p, x, y) { // flat stones in a pile, easy to count: one shade each, a dark gap between them
      const n = p.v, w = 14 - n * 0.4; shadow(c, x, y, w + 2, 4, 0.3);
      for (let k = 0; k < n; k++) { const W0 = w - k * 1.5, Yy = y - 3 - k * 7.6, o = [0, 1, -1.2, 0.8, -0.4][k]; ell(c, x + o, Yy + 1.6, W0, 4.6, '#2f3358'); ell(c, x + o, Yy, W0, 4.3, ['#8f94ad', '#b7a79a', '#8490ae', '#b9b0a6', '#9aa3bd'][k]); ell(c, x + o - W0 * 0.16, Yy - 1.3, W0 * 0.72, 2.3, ['#c3c9de', '#e2d3c4', '#bac6de', '#e6dfd4', '#cfd8ea'][k]); }
      ell(c, x - 0.6, y - 3 - (n - 1) * 7.6 - 3.6, (w - n * 1.5) * 0.7, 1.7, '#ffffff'); cap(c, x - w * 0.8, y + 2, 5, 2); cap(c, x + w * 0.8, y + 2.4, 4.4, 1.8);
    },
    mheap(c, p, x, y) { if (BALL.took[p.cell] || S && S.flags.ballSolved) return; ell(c, x + 3, y + 1, 15, 5, 'rgba(70,96,170,.35)'); for (const [dx, dy, w, h] of [[-6, -1, 8, 5], [6, -0.5, 7.6, 4.6], [0, -4, 9, 6.4]]) { ell(c, x + dx + 1, y + dy + 1.6, w, h, '#9db7e2'); ell(c, x + dx, y + dy, w, h, '#ffffff'); } for (const [dx, dy] of [[-9, -6], [2, -11], [9, -5]]) { line(c, x + dx - 2.4, y + dy, x + dx + 2.4, y + dy, '#7fb4e2', 1); line(c, x + dx, y + dy - 2.4, x + dx, y + dy + 2.4, '#7fb4e2', 1); } },
    mball(c, p, x, y) {
      if (!BALL.on) return; const r = [10, 12.5, 15, 18][BALL.size]; put(c, spr('ball' + BALL.size, 64, 60, 28, 46, ballArt(r)), x, y);
      c.save(); c.beginPath(); c.arc(x, y - r * 0.82, r * 0.92, 0, TAU); c.clip(); const f = BALL.roll || { dx: 1, dy: 0 }; for (let k = 0; k < 4; k++) { const a = BALL.spin + k * TAU / 4, s = Math.sin(a) * r * 0.9; if (Math.cos(a) < 0) continue; ell(c, x + f.dx * s + f.dy * (k - 1.5) * r * 0.4, y - r * 0.82 + f.dy * s + f.dx * (k - 1.5) * r * 0.4, r * 0.2, r * 0.13, 'rgba(110,140,205,.55)'); } c.restore();
    },
    micewall(c, p, x, y, t) { // a plug of clear blue ice between two boulders, with the chest a shadow behind it
      if (S && S.flags.ballSolved) { for (const [dx, h] of [[-15, 7], [-9, 4], [12, 5], [16, 8]]) { poly(c, [x + dx - 4, y, x + dx, y - h, x + dx + 4, y], '#7fb9e0'); poly(c, [x + dx - 4, y, x + dx, y - h, x + dx, y], '#e6f7ff'); } return; }
      const j = BALL.bump > 0 ? Math.sin(BALL.bump * 40) * 1.6 * BALL.bump : 0; x += j;
      put(c, spr('icewall', 56, 66, 25, 56, (q) => { ell(q, 5, 1, 22, 5, 'rgba(56,78,156,.4)'); poly(q, [-20, 1, -21, -34, -13, -46, -3, -41, 5, -50, 15, -40, 20, -28, 19, 1], '#3f7ab8'); poly(q, [-18, 0, -19, -33, -12.5, -43, -4, -38, -5, 0], '#a5dbf5'); poly(q, [-5, 0, -4, -38, 5, -47, 7, 0], '#74b4e2'); poly(q, [7, 0, 5, -47, 14, -38, 18, -27, 17, 0], '#5595cc'); poly(q, [-18, 0, -19, -33, -12.5, -43, -13, -12], '#def4fd'); rrect(q, -8, -17, 15, 12, 3, 'rgba(70,52,66,.45)'); ell(q, -0.5, -16, 7.5, 4, 'rgba(120,84,60,.4)'); line(q, -10, -8, -6, -30, 'rgba(255,255,255,.75)', 1.8); line(q, 9, -10, 11, -26, 'rgba(255,255,255,.45)', 1.4); cap(q, -12, -43, 6.5, 2.6); cap(q, 6, -47.4, 6, 2.6); cap(q, -14, 1, 9, 3); cap(q, 13, 1.4, 9, 3); }), x, y);
      if (BALL.bump > 0) for (const [a, b, d, e] of [[-4, -36, 2, -22], [2, -22, -3, -10], [2, -22, 10, -16]]) line(c, x + a, y + b, x + d, y + e, 'rgba(255,255,255,' + BALL.bump + ')', 1.4);
      const k = Math.sin(t * 2 + 1); if (k > 0.85) { line(c, x + 7, y - 34, x + 13, y - 34, '#fff', 1.1); line(c, x + 10, y - 37, x + 10, y - 31, '#fff', 1.1); }
    },
    mstair(c, p, x, y, t) { // the Sleeper's Door: a doorway cut into the mountain. Shut, it is two slabs with a seam of light; open, steps climb into the rock
      const open = S && S.flags.mountDone, pulse = 0.5 + Math.sin(t * (open ? 0.9 : 1.6)) * 0.5;
      put(c, spr('mdoor' + (open ? 1 : 0), 128, 134, 62, 112, (q) => {
        ell(q, 5, 17, 56, 7, 'rgba(56,78,156,.32)');
        rrect(q, -30, -82, 60, 92, [28, 28, 0, 0], '#141a44');
        if (open) { for (let k = 8; k >= 0; k--) { const Y = 13 - k * 8.6, w = 22 - k * 1.05, f = 1 - k * 0.065, cc = (v) => 'rgb(' + v.map((n, i) => Math.round(lerp([255, 244, 214][i], n, f) * (0.86 + 0.14 * f))).join() + ')'; q.fillStyle = cc([88, 106, 156]); q.fillRect(-w, Y - 4, w * 2, 9); q.fillStyle = cc([206, 219, 238]); q.fillRect(-w, Y - 6.6, w * 2, 5.2); q.fillStyle = cc([255, 255, 255]); q.fillRect(-w, Y - 6.6, w * 2, 1.3); if (k < 3) for (const s of [-1, 1]) ell(q, s * (w - 4), Y - 5, 5.5, 2, '#f8fbff'); }
          const g = q.createRadialGradient(0, -62, 2, 0, -62, 40); g.addColorStop(0, 'rgba(255,248,220,.95)'); g.addColorStop(1, 'rgba(190,220,255,0)'); q.save(); q.beginPath(); q.roundRect(-24, -76, 48, 90, [22, 22, 0, 0]); q.clip(); q.fillStyle = g; q.fillRect(-30, -100, 60, 90); q.restore(); }
        else { for (const s of [-1, 1]) { q.save(); q.beginPath(); q.roundRect(-24, -76, 48, 80, [22, 22, 0, 0]); q.clip(); q.fillStyle = s < 0 ? '#8296be' : '#66799f'; q.fillRect(s < 0 ? -24 : 0.6, -80, 23.4, 86); for (const Y of [-54, -30, -8]) line(q, s * 2, Y, s * 24, Y, 'rgba(30,42,92,.45)', 1.6); line(q, s < 0 ? -22.6 : 1.4, -60, s < 0 ? -22.6 : 1.4, 2, 'rgba(255,255,255,.5)', 1.2); q.restore(); } line(q, 0, -76, 0, 3, '#20285a', 2.2); }
        for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const Y = 14 - k * 17, X = s * 34, w = 12.5; rrect(q, X - w, Y - 17, w * 2, 17.6, 2, MTR.deep); poly(q, [X - w + 1, Y - 16, X + 2, Y - 16, X + 1, Y - 1, X - w + 1, Y - 1], s < 0 ? MTR.lit : '#9db1d4'); poly(q, [X + 2, Y - 16, X + w - 1, Y - 16, X + w - 1, Y - 1, X + 1, Y - 1], MTR.dark); line(q, X - w + 1.5, Y - 15.6, X + w - 2, Y - 15.6, 'rgba(255,255,255,.6)', 1.1); }
        for (let k = 0; k < 7; k++) { const a = Math.PI + (k + 0.5) * Math.PI / 7, a0 = Math.PI + k * Math.PI / 7 + 0.02, a1 = Math.PI + (k + 1) * Math.PI / 7 - 0.02; q.fillStyle = k < 4 ? ['#b7c7e2', '#c6d4ea', '#b9c8e3', '#aebfdd'][k] : ['#8ea2c8', '#7a8eb8', '#66799f'][k - 4]; q.beginPath(); q.arc(0, -68, k === 3 ? 48 : 45, a0, a1); q.arc(0, -68, 25, a1, a0, true); q.closePath(); q.fill(); q.strokeStyle = 'rgba(30,42,92,.55)'; q.lineWidth = 1.2; q.stroke(); }
        for (const [X, Y, w, h] of [[-32, -98, 11, 4.6], [-14, -109, 13, 5], [8, -112, 12, 5], [28, -101, 10, 4.4]]) cap(q, X, Y, w, h);
        for (const [X, l] of [[-20, 9], [-12, 13], [-3, 8], [7, 12], [15, 7]]) { poly(q, [X - 2, -88, X + 2, -88, X + 0.3, -88 + l], '#8fc3e6'); poly(q, [X - 2, -88, X - 0.3, -88, X + 0.3, -88 + l], '#f2fbff'); }
        cap(q, -38, 16, 13, 4.4); cap(q, 38, 16.6, 13, 4.4); }), x, y);
      c.save(); c.globalAlpha = 0.4 + pulse * 0.6; c.strokeStyle = open ? '#fff6c9' : PAL.res; c.lineWidth = 2; if (!open) { c.beginPath(); c.arc(x, y - 40, 11, 0, TAU); c.moveTo(x - 11, y - 40); c.lineTo(x + 11, y - 40); c.stroke(); line(c, x, y - 70, x, y + 2, 'rgba(214,180,255,.8)', 1.2); } circ(c, x, y - 101, 3.2, open ? '#fff6c9' : PAL.res); c.restore();
    },
    mbridge(c, p, x, y) { // hinged on the west lip, held upright by the rope. k: 0 up, 1 down over the crevasse
      const k = p.k, L = 4 * TILE + 14, a = (1 - k) * 1.34, dx = Math.cos(a) * L, dy = -Math.sin(a) * L * 0.72, W2 = 46, X = x - 1, n = 15, Y = y + 9;
      if (k >= 1) { rrect(c, X, Y + W2 - 2, L, 6, 2, 'rgba(20,28,72,.5)'); }
      for (const o of [2, W2 - 5]) poly(c, [X, Y + o, X + dx, Y + o + dy, X + dx, Y + o + 5 + dy, X, Y + o + 5], '#4a3040');
      for (let i = 0; i < n; i++) { const u = i / n, v = (i + 0.84) / n, h = mtr(i, 5, 651); poly(c, [X + dx * u, Y + dy * u + h * 2, X + dx * v, Y + dy * v + h * 2, X + dx * v, Y + dy * v + W2 - h * 1.5, X + dx * u, Y + dy * u + W2 - h * 1.5], i % 2 ? '#a8754c' : '#bb8759'); line(c, X + dx * u, Y + dy * u + h * 2, X + dx * u, Y + dy * u + W2 - h * 2, '#e0b383', 1.1); if (h > 0.55) ell(c, X + dx * (u + v) / 2, Y + dy * (u + v) / 2 + (h > 0.78 ? 5 : W2 - 6), 4, 2.4, '#ffffff'); }
      for (const o of [0, W2]) { const Yp = Y + o; rrect(c, X - 7, Yp - 27, 7, 30, 1.6, '#4a3040'); c.fillStyle = '#b27b4e'; c.fillRect(X - 7, Yp - 27, 3, 29); cap(c, X - 3.5, Yp - 27, 5, 2.3); }
      if (k < 1 && !(p.fall > 0)) { c.strokeStyle = '#d9c9a2'; c.lineWidth = 2; for (const o of [0, W2]) { c.beginPath(); c.moveTo(X - 3.5, Y + o - 22); c.lineTo(X + dx * 0.96, Y + dy * 0.96 + o * 0.98 + 2); c.stroke(); } }
      if (k >= 1) { c.strokeStyle = '#d9c9a2'; c.lineWidth = 1.7; for (const o of [0, W2]) { c.beginPath(); c.moveTo(X - 3.5, Y + o - 20); c.quadraticCurveTo(X + L / 2, Y + o + 4, X + L + 2, Y + o - 16); c.stroke(); rrect(c, X + L, Y + o - 21, 5, 23, 1.4, '#8a5a40'); cap(c, X + L + 2.5, Y + o - 21, 4, 2); } }
    },
    mrope(c, p, x, y, t) { // the counterweight: a net of stones on a frayed rope, swinging over the crevasse
      if (p.gone) return; const s = Math.sin(t * 1.5) * 2.4, tx = x + 1, ty = y - 58, bx = x + 9 + s, by = y - p.hang + 8;
      line(c, x - 7, y - 1, x - 7, ty - 3, '#4a3040', 6); line(c, x - 8, y - 1, x - 8, ty - 3, '#b27b4e', 2.4); line(c, x - 9, ty, x + 14, ty - 2, '#8a5a40', 4.4); cap(c, x - 4, ty - 4, 8, 2.6);
      line(c, x + 10, ty, bx, by - 9, '#8f7a58', 3); line(c, x + 10, ty, bx, by - 9, '#efe2c4', 1.4); const my = (ty + by) / 2 - 4, mx = (x + 10 + bx) / 2; for (const [a, b] of [[-5, -3], [5, -2], [-4, 3], [5, 4]]) line(c, mx, my, mx + a, my + b, '#efe2c4', 1); // where it has frayed
      ell(c, bx + 1, by + 1.5, 11, 10.5, '#2f3358'); for (const [a, b, r0, k] of [[-4, 3, 5.6, 0], [4.6, 3.4, 5.4, 1], [0, -3.4, 5.6, 2]]) { circ(c, bx + a, by + b, r0, ['#8f94ad', '#7f89a8', '#a3a9c0'][k]); circ(c, bx + a - 1.4, by + b - 1.6, r0 * 0.5, '#d5dcec'); } c.strokeStyle = '#e8503a'; c.lineWidth = 1.8; c.beginPath(); c.arc(bx, by, 10.6, 0, TAU); c.moveTo(bx - 8, by - 6); c.lineTo(bx + 8, by + 6); c.moveTo(bx + 8, by - 6); c.lineTo(bx - 8, by + 6); c.stroke();
      if (Math.sin(t * 2.6) > 0.8) { line(c, bx - 9, by - 8, bx - 3, by - 8, '#fff', 1.2); line(c, bx - 6, by - 11, bx - 6, by - 5, '#fff', 1.2); }
    },
    mspike(c, p, x, y, t) { // a great icicle under the lip. Shot down, it breaks and wedges against the wall: a step up
      if (p.k >= 1) { put(c, spr('icestep', 56, 62, 27, 50, (q) => { ell(q, 4, 5, 25, 6, 'rgba(56,78,156,.4)'); for (const [Y, w, h] of [[-32, 13, 13], [-20, 17, 14], [-8, 21, 14]]) { poly(q, [-w, Y, w, Y, w + 1.6, Y + h, -w - 1.6, Y + h], '#4f8cc4'); poly(q, [-w, Y, -w * 0.1, Y, -w * 0.3, Y + h, -w - 1.6, Y + h], '#8cc6ea'); poly(q, [-w, Y, -w + 5, Y - 7, w - 3, Y - 7, w, Y], '#e6f7ff'); line(q, -w + 4, Y - 1.4, w - 6, Y - 1.4, '#ffffff', 1.3); } cap(q, -20, 7, 9, 3); cap(q, 19, 7.6, 8, 3); }), x, y); return; }
      const f = p.fall > 0 ? (1 - p.fall / 0.3) ** 2 * 18 : 0, Y = y - 38 + f;
      ell(c, x + 1, y + 6, 12, 3.6, 'rgba(40,58,130,.35)');
      put(c, spr('spike', 36, 52, 17, 8, (q) => { poly(q, [-13, 0, 13, 0, 9, 12, 5, 26, 0, 41, -5, 25, -10, 12], '#3f7ab8'); poly(q, [-12, 0, 1, 0, 0, 38, -4.6, 24, -9, 12], '#b4e0f6'); poly(q, [-12, 0, -5, 0, -3, 28, -8, 12], '#f4fcff'); poly(q, [1, 0, 7, 0, 4, 22, 0, 36], '#7dbde6'); cap(q, 0, -1, 15, 4.6); }), x, Y);
      const g = (t * 0.55) % 1; if (g < 0.4) line(c, x - 7 + g * 16, Y + 4, x - 10 + g * 16, Y + 18, 'rgba(255,255,255,' + (0.9 - g * 2) + ')', 2.2); if (Math.random() < 0.012) parts.push({ x, y: Y + 40, vx: 0, vy: 40, life: 0.35, max: 0.35, color: '#bfe6fa', size: 1.8 });
    },
    mcrag(c, p, x, y) { // an outcrop: a huddle of broken peaks standing in a drift, back to front
      const s = p.spr && p.spr.of === cache ? p.spr.s : null; if (s) return put(c, s, x, y);
      const xs = p.tiles.map((t) => t[0]), top = Math.min(...p.tiles.map((t) => t[1])), w = Math.max(...xs) - Math.min(...xs) + 1, id = Math.round(x * 3 + y), W2 = (w / 2 + 1) * TILE, H = (-top + 2.6) * TILE;
      const art = makeSprite(Math.ceil(W2 * 2), Math.ceil(H + 22), Math.ceil(W2), Math.ceil(H), (q) => {
        const T = p.tiles.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]), has = (a, b) => T.some((t) => Math.abs(t[0] - a) < 0.1 && t[1] === b);
        for (const [a, b] of T) ell(q, (a + 0.5) * TILE + 9, b * TILE - 2, 25, 9, 'rgba(70,96,170,.3)');
        for (const [a, b] of T) ell(q, (a + 0.5) * TILE, (b) * TILE - 5, 23, 11, '#c9d8ef');
        T.forEach(([a, b], n) => { const h = mtr(n, id, 631), h2 = mtr(n, id, 632), X = (a + 0.5) * TILE, Y = b * TILE - 3, mid = has(a - 1, b) && has(a + 1, b), front = !has(a, b + 1);
          mtPeak(q, X + (h - 0.5) * 9, Y - 2, 17 + h2 * 6, (mid ? 46 : 31) + h * 17 - (front && has(a, b - 1) ? 9 : 0), id + n); if (h2 > 0.45) mtPeak(q, X + (h2 > 0.7 ? 13 : -13), Y + 1, 9 + h * 4, 15 + h2 * 8, id + n + 40); });
        T.forEach(([a, b], n) => { if (has(a, b + 1)) return; const h = mtr(a * 2, id, 633); for (let k = 0; k < 6; k++) { const u = mtr(n * 7 + k, id, 634), v = mtr(n * 7 + k, id, 635); ell(q, (a - 0.05 + k * 0.2) * TILE + 1.5, b * TILE + 1.4 - v * 4, 5 + u * 5, 2.6 + u * 2.4, '#b6caea'); } for (let k = 0; k < 6; k++) { const u = mtr(n * 7 + k, id, 634), v = mtr(n * 7 + k, id, 635); ell(q, (a - 0.05 + k * 0.2) * TILE, b * TILE - v * 4, 5 + u * 5, 2.4 + u * 2.4, '#f8fbff'); } if (h > 0.4) mtStone(q, (a + 0.8) * TILE, b * TILE + 2, 3 + h * 2.6); });
      }); p.spr = { of: cache, s: art }; put(c, art, x, y);
    },
    mdrape(c, p, x, y) { // the frozen fall beside it has spread: a curtain of ice hangs over most of the cave mouth, with drifts at its foot
      put(c, spr('drape', 112, 92, 58, 70, (q) => { for (let k = 0; k < 15; k++) { const h = mtr(k, 7, 621), X = -46 + k * 4.9, l = k < 9 ? 44 + h * 16 : 14 + h * 22 - (k - 9) * 1.5, w = 3 + h * 1.6; poly(q, [X - w, -46, X + w, -46, X + w * 0.5, -46 + l * 0.7, X + 0.5, -46 + l], '#4f8cc4'); poly(q, [X - w, -46, X + w * 0.5, -46, X + w * 0.1, -46 + l * 0.66, X + 0.2, -48 + l], h > 0.5 ? '#a9d8f2' : '#8cc6ea'); poly(q, [X - w, -46, X - w * 0.2, -46, X, -50 + l * 0.8], '#f0fbff'); }
        for (const [X, w] of [[-42, 12], [-24, 13], [-4, 12], [14, 12]]) cap(q, X, -47, w, 5); for (const [X, Y, w, h] of [[-40, 4, 15, 7], [-22, 7, 14, 6], [-31, -2, 11, 6], [-8, 9, 9, 3.6]]) cap(q, X, Y, w, h); }), x, y);
    },
  });
  let hooked = false; const gw = genWorld; genWorld = function () { gw(); if (hooked) return; hooked = true; // art_rocks.js takes over the pillars on the first genWorld, so the bells wait for it
  const dp = drawProp; drawProp = function (c, p) {
    if (p.kind === 'door' && mtZonePx(p.x, p.y)) return; // drawn with the stair
    if (p.kind !== 'pillar' || p.set !== 4) return dp(c, p);
    const { x, y } = p, t = Game.time, sw = Math.sin(t * (p.lit ? 3.2 : 1.2) + p.n) * (p.lit ? 0.16 : 0.03) + (p.glow > 0 ? Math.sin(t * 13) * 0.34 * p.glow : 0);
    if (p.lit || p.glow > 0.05) { const a = p.lit ? 0.5 : p.glow * 0.5; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y - 32, 2, x, y - 32, 38); g.addColorStop(0, 'rgba(255,214,110,' + a + ')'); g.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = g; c.fillRect(x - 38, y - 70, 76, 76); c.restore(); }
    put(c, spr('bellframe', 64, 76, 30, 66, bellArt), x, y); c.save(); c.translate(x, y - 47); c.rotate(sw); put(c, spr('cup' + (p.lit ? 1 : 0), 34, 34, 17, 3, (q) => cup(q, p.lit)), 0, 0); c.restore();
  };
  };
}
