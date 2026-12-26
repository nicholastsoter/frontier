'use strict';
/* mountain.js: the Northern Mountains as a real climb.
   The ridge road drops down a gully to the foothills, and from there the way goes up seven heights: ledges, ladders,
   stairs, a tunnel through the rock and a narrow shelf, to the Sleeper's Door on the summit.
   Part 1 lays the mountain out (it runs right after genLevels), part 2 keeps the story pointed at the new places,
   part 3 paints it, part 4 is what moves. Nothing here touches the land outside x 93-132, y 0-60. */

// ---------- 1. Layout ----------
const MT = {
  x0: 98, x1: 132, y0: 9, y1: 60, on: false, runs: [], paths: [], falls: [], stairs: [], ladders: [],
  stone: [118.5, 21.5], bells: [125.5, 39.3], den: [127.5, 50.5], lodge: [106.5, 38.5], door: [118.5, 6.5], cave: [117.5, 36.5],
  low: [131.5, 36.5], high: [130.5, 31.5], // the two mouths of the tunnel
  at: [70, 142],
  rows: ['#################', '#######.X.#######', '#####.....#######', '####..b..########', '####...#####..###', '#####...###...C##', '#######.....c..##', '#########.....###', '####......#######', '###....b.########', '###.......#######', '#####..E..#######', '#################'],
};
const mtSaved = { lm: null };
/** The world generator reads these tables, so they are put back before each run and moved again after it. */
function mtTables(moved) {
  const ids = { mstone: MT.stone, bells: MT.bells, wden: MT.den, lodge: MT.lodge, door: MT.door, cave5: MT.cave };
  if (!mtSaved.lm) { mtSaved.lm = {}; for (const id in ids) { const l = LANDMARKS.find((q) => q.id === id); mtSaved.lm[id] = [l.x, l.y]; } mtSaved.cave = CAVES.find((c) => c.id === 'cave5').mouth; mtSaved.sky = ZONES.find((z) => z.id === 'sky').mouth; }
  for (const id in ids) { const l = LANDMARKS.find((q) => q.id === id), p = moved ? ids[id] : mtSaved.lm[id]; l.x = p[0]; l.y = p[1]; }
  const cv = CAVES.find((c) => c.id === 'cave5'); cv.mouth = moved ? MT.cave : mtSaved.cave;
  ZONES.find((z) => z.id === 'sky').mouth = moved ? MT.door : mtSaved.sky;
  for (let i = CAVES.length - 1; i >= 0; i--) if (CAVES[i].id.startsWith('mtunnel')) CAVES.splice(i, 1);
  if (!moved) return;
  cv.outside = [MT.cave[0] * TILE, (MT.cave[1] + 1.6) * TILE];
  ZONES.find((z) => z.id === 'lab4').mouth = MT.door;
  const [ax, ay] = MT.at, put = (id, m, inn) => CAVES.push({ id, name: 'Windworn Tunnel', mouth: m, at: MT.at, rows: MT.rows, chest: { mt: 1 }, inside: [inn[0] * TILE, inn[1] * TILE], outside: [m[0] * TILE, (m[1] + 1.6) * TILE] });
  put('mtunnel', MT.low, [ax + 7.5, ay + 10.5]); put('mtunnel2', MT.high, [ax + 8.5, ay + 2.6]);
}
function buildMountain() {
  const IN = (x, y) => x >= MT.x0 && x <= MT.x1 && y >= 2 && y <= MT.y1;
  const inPx = (q) => IN(Math.floor(q.x / TILE), Math.floor(q.y / TILE));
  const pond = (x, y) => x >= 100 && x <= 110 && y >= 46 && y <= 55;
  const ridge = (x, y) => y >= 2 && y <= 8 && x <= 101;
  // --- wipe the old hills, and whatever genLevels put on them ---
  const old = (p) => p.kind === 'chest' && p.y < OVER_H * TILE && inPx(p) && ['chest@103.5,28.6', 'chest@106.5,33.6', 'chest@121.5,53.6'].includes(p.id);
  W.props = W.props.filter((p) => !old(p));
  W.pickups = W.pickups.filter((p) => !(inPx(p) && p.id.startsWith('lv')));
  W.spawns = W.spawns.filter((s) => !(inPx(s) && s.guard !== 'wden'));
  for (let y = 0; y <= MT.y1; y++) for (let x = 93; x <= MT.x1; x++) {
    const i = ti(x, y); W.lv[i] = 0; W.face[i] = 0; W.step[i] = 0;
    if (x < MT.x0 || pond(x, y) || ridge(x, y)) continue;
    W.ground[i] = G.CLIFF; W.obj[i] = O.NONE; W.biome[i] = B.SNOW;
  }
  // --- cut the terraces out of the rock. L is the height; cliff rows are cut one height per tile, so they can be stacked ---
  const cut = (L, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!pond(x, y)) { const i = ti(x, y); W.ground[i] = G.SNOW; W.lv[i] = L; } };
  const drop = (hi, x0, x1, edge, n) => { for (let k = 1; k <= n; k++) cut(hi - k, x0, edge + k, x1, edge + k); }; // n cliff rows under a terrace whose last row is `edge`
  // height 0: Windfall Gully, down from the ridge road, and the foothills
  cut(0, 98, 9, 101, 13); cut(0, 98, 14, 100, 45); cut(0, 101, 16, 101, 20); cut(0, 101, 31, 102, 35); cut(0, 98, 46, 99, 55); cut(0, 98, 56, 132, 59); cut(0, 104, 60, 126, 60); cut(0, 112, 54, 132, 55);
  // height 1: the Den Terrace
  cut(1, 112, 46, 132, 53); drop(1, 112, 117, 53, 1); drop(1, 118, 124, 52, 1); drop(1, 125, 131, 53, 1);
  // height 3: the Lodge Terrace, two cliffs up, with a shelf (height 2) hanging under its east end
  cut(3, 103, 35, 132, 41); cut(3, 103, 42, 111, 42); drop(3, 103, 111, 42, 3);
  cut(3, 112, 42, 120, 44); drop(3, 112, 120, 44, 2); cut(3, 121, 42, 127, 43); drop(3, 121, 127, 43, 2);
  cut(3, 128, 42, 131, 42); cut(2, 128, 43, 131, 45); cut(1, 128, 46, 131, 46);
  // height 4: the Forecourt
  cut(4, 104, 29, 107, 33); cut(4, 104, 31, 132, 33); cut(4, 112, 34, 132, 34); drop(4, 103, 111, 33, 1); drop(4, 112, 132, 34, 1);
  // height 6: the court of the Mountain Stone, and a lobe on its west side
  cut(6, 109, 14, 129, 27); cut(6, 113, 28, 128, 28); drop(6, 113, 128, 28, 2); cut(4, 109, 30, 112, 30); drop(6, 109, 112, 27, 2);
  cut(6, 104, 18, 108, 23); cut(5, 104, 24, 107, 27); cut(4, 104, 28, 107, 28); // the lobe, and the ledge below it that you can only drop to
  // height 7: the Narrow Shelf
  cut(7, 109, 11, 129, 12); drop(7, 109, 129, 12, 1);
  // height 8: the summit
  cut(8, 109, 4, 126, 9); drop(8, 109, 126, 9, 1); cut(8, 115, 10, 122, 10); drop(8, 115, 122, 10, 1);
  const rock = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = ti(x, y); W.ground[i] = G.CLIFF; W.lv[i] = 0; } };
  rock(116, 4, 121, 4); rock(109, 4, 110, 5); rock(125, 4, 126, 5); rock(132, 41, 132, 47); rock(132, 53, 132, 54); rock(103, 34, 103, 36); rock(132, 31, 132, 34); rock(129, 24, 129, 27); rock(98, 58, 100, 59); rock(130, 58, 132, 59); rock(104, 18, 104, 19); rock(98, 9, 98, 11);
  for (let y = 1; y <= MT.y1; y++) for (let x = MT.x0; x <= MT.x1; x++) { const i = ti(x, y); if (W.ground[i] !== G.CLIFF && W.ground[ti(x, y - 1)] !== G.CLIFF && W.lv[ti(x, y - 1)] > W.lv[i]) W.face[i] = 1; }
  // --- ways up ---
  const st = (x, y, k) => { W.step[ti(x, y)] = k; };
  MT.stairs = [[120, 121, 53, 1], [116, 120, 29, 2, 1], [126, 127, 13, 1]]; MT.ladders = [[114, 45, 2], [113, 10, 1]]; // [x0, x1, top row, rows, grand], [x, top row, rows]
  MT.falls = [[109, 110, 10, 1], [109, 110, 13, 1], [109, 110, 28, 2], [106, 107, 43, 3], [109, 110, 34, 1], [124, 125, 44, 2]];
  for (const [x0, x1, y, n] of MT.stairs) for (let k = 0; k < n; k++) for (let x = x0; x <= x1; x++) st(x, y + k, 1);
  for (const [x, y, n] of MT.ladders) for (let k = 0; k < n; k++) st(x, y + k, 2);
  for (const [x0, x1, y, n] of MT.falls) for (let k = 0; k < n; k++) for (let x = x0; x <= x1; x++) st(x, y + k, 9);
  for (let x = 116; x <= 118; x++) st(x, 35, 8); for (let x = 130; x <= 131; x++) st(x, 35, 8);
  // --- the frozen river, one reach per terrace: pools [x, y, rx, ry in pixels], the channel out of them, and the fall it goes over [centre x, first cliff row, rows] ---
  MT.river = [
    { pools: [[110.15, 7.45, 29, 19]], ch: [[110.15, 7.6], [110.3, 8.6], [110.02, 9.4], [110, 10.1]], fall: [110, 10, 1] },
    { pools: [[110, 11.34, 25, 9.5]], ch: [[110, 11.4], [110.08, 12.2], [110, 13.1]], fall: [110, 13, 1] },
    { pools: [[110, 14.42, 27, 12]], ch: [[110, 14.5], [110.15, 16], [109.85, 17.8], [110.35, 19.9], [109.95, 22.2], [109.8, 24.2], [110.15, 26.2], [110, 28.1]], fall: [110, 28, 2] },
    { pools: [[110, 30.44, 29, 12.5]], ch: [[110, 30.6], [109.85, 31.8], [110.12, 32.9], [110, 34.1]], fall: [110, 34, 1] },
    { pools: [[110, 35.4, 26, 11.5]], ch: [[110, 35.5], [110.75, 36.4], [111.1, 37.5], [110.55, 38.7], [109, 39.25], [107.5, 39.75], [106.95, 41], [107, 42], [107, 43.1]], fall: [107, 43, 3], pond: 1 },
    { pools: [[122.5, 42.74, 27, 11.5]], ch: [[122.7, 42.8], [123.5, 43.02], [124.3, 42.98], [124.92, 43.4], [125, 44.1]], fall: [125, 44, 2], side: 1 },
    { pools: [[125, 46.62, 35, 15]] },
  ];
  MT.bridges = [[110.24, 20.6], [109.98, 32.42], [106.95, 41.35]];
  // --- trodden paths ---
  MT.paths = [
    [[100.9, 4], [101, 8], [100.4, 11], [99.6, 15], [100.1, 22], [99.3, 29], [100.2, 34], [99.5, 41], [99, 46], [99.1, 53], [100.4, 56.8], [105.5, 57.3], [112, 57.4], [118, 56.6], [121, 55.4], [121, 54]],
    [[105.5, 57.3], [105.5, 56]], [[121, 53], [120.6, 51.6], [117.6, 50.2], [115, 49], [114.5, 47]], [[120.6, 51.4], [124, 51.2], [127.4, 51]],
    [[114.5, 45], [114.4, 43], [112.6, 41.8], [109.4, 41.7], [107, 41.35], [105.6, 41.3]], [[114.4, 43], [117, 41], [119.4, 40.4], [122.4, 41.2], [126.4, 40.8], [130, 39.6], [131.4, 38], [131.5, 36.4]], [[118.4, 40.6], [117.5, 38.6], [117.5, 36.4]],
    [[130.5, 31.4], [130, 32.4], [126, 33], [121.4, 32.4], [118.5, 31.2]], [[121.4, 32.4], [117, 32.7], [113, 32.4], [106.4, 31.2], [105.6, 29.6]],
    [[123.6, 17.6], [126, 15.6], [127, 14.2]], [[127, 13], [126.6, 12.2], [122, 12.5], [115.4, 12.4], [113.6, 11.4]], [[113.5, 10], [113.8, 8.9], [116.4, 8.8], [118.5, 9.4]], [[118.5, 9.4], [121, 8.8], [124.6, 8.2]], [[112, 20.6], [108, 20.6], [106, 21]],
  ];
  for (const pl of MT.paths) for (let s = 0; s < pl.length - 1; s++) { const [ax, ay] = pl[s], [bx, by] = pl[s + 1], n = Math.ceil(dist(ax, ay, bx, by) * 3); for (let k = 0; k <= n; k++) { const x = Math.floor(lerp(ax, bx, k / n)), y = Math.floor(lerp(ay, by, k / n)); if (IN(x, y) && !pond(x, y) && y > 8 && !W.face[ti(x, y)] && W.ground[ti(x, y)] === G.SNOW) W.ground[ti(x, y)] = G.PATH; } }
  // the court is paved
  for (let y = 14; y <= 28; y++) for (let x = 109; x <= 129; x++) { const i = ti(x, y); if (dist(x + 0.5, y + 0.5, ...MT.stone) <= 6.9 && !W.face[i] && W.ground[i] !== G.CLIFF) W.ground[i] = G.STONE; }
  // --- move what was already here. Ids stay as they were, so opened chests stay opened in old saves ---
  const shift = (p, dx, dy) => { p.x += dx * TILE; p.y += dy * TILE; };
  const near = (p, x, y, r) => dist(p.x / TILE, p.y / TILE, x, y) < r;
  for (const p of W.props) {
    if (p.y > OVER_H * TILE) { if (p.kind === 'zdoor' && p.look === 'stair' && p.zone === null && p.to && p.to[0] === 124.5) p.to = [118.5, 9.5]; continue; }
    if (!inPx(p)) continue;
    if (p.kind === 'cave' && p.cave === 'cave5') { p.x = MT.cave[0] * TILE; p.y = 36 * TILE; p.cliff = 1; p.r = 12; }
    else if (p.kind === 'door' || (p.kind === 'zdoor' && p.zone === 'sky')) { shift(p, -6, -7); }
    else if (near(p, 118.5, 40.5, 8)) shift(p, 0, -19);
    else if (near(p, 128.5, 28.5, 6)) { shift(p, -3, 10.8); if (p.kind === 'note' || p.kind === 'chest') p.y -= 0.6 * TILE; }
    else if (p.id === 'chest@128.5,51.6') shift(p, -1, -2);
    else if (near(p, 106.5, 19.5, 5)) shift(p, 0, 19);
  }
  const lab = LABS[3]; if (lab.mouth[1] > 30) { lab.mouth = [lab.mouth[0], lab.mouth[1] - 19]; lab.out = [lab.out[0], lab.out[1] - 19]; ZONES.find((z) => z.id === lab.id).mouth = lab.mouth; }
  for (const s of W.spawns) if (s.guard === 'wden') shift(s, -1, -2);
  const arrows = [[101.6, 34.4], [123.5, 58.6], [131.4, 47.6], [104.5, 36.6], [122.5, 37.4], [104.6, 32.6], [127.6, 26.6], [128.5, 11.6], [113.3, 6.9]]; let na = 0;
  for (const p of W.pickups) if (p.type === 'arrows' && inPx(p) && na < arrows.length) { p.x = arrows[na][0] * TILE; p.y = arrows[na++][1] * TILE; }
  [[129.4, 57.4], [116.6, 47.6], [113.4, 36.7], [114.6, 33.6], [105.6, 22.6], [124.6, 5.6]].forEach(([x, y], n) => W.pickups.push({ id: 'mtherb' + n, type: 'sunpetal', x: x * TILE, y: y * TILE }));
  // --- what is new: prizes on the side ledges, signs, and the tunnel ---
  mtTables(true);
  const chest = (x, y, id, reward) => W.props.push({ kind: 'chest', x: x * TILE, y: y * TILE, r: 10, id, act: 'Open', reward });
  chest(105.6, 26.2, 'chest@103.5,28.6', { heart: 1, marks: 20, xp: 30 });  // the ledge under the court's west lobe: seen from the Forecourt, reached by dropping from above
  chest(129.6, 44.4, 'chest@106.5,33.6', { marks: 25, arrows: 6, xp: 10 });  // the shelf under the Bell Terrace: drop from above
  chest(105.4, 30.2, 'chest@121.5,53.6', { marks: 12, xp: 12 });            // west end of the Forecourt
  chest(111.6, 7.2, 'chest@mtsummit', { echo: 1, marks: 40, xp: 30 });
  const sign = (x, y, title, text) => addProp('sign', x, y, { r: 6, act: 'Read', title, text });
  sign(102.4, 56.2, 'Climbers\' post', ['UP: the Snow Lodge, two cliffs above you. Take the stairs east of here, then the long ladder at the west end of the terrace.', 'DOWN: jump. Push against the edge of any ledge and you will land in the snow below. There is no jumping back up.']);
  sign(128.4, 32.2, 'Carved post', ['THE FORECOURT. The grand stair goes up to the court of the Mountain Stone.', 'The high shelf above the court leads to the Sleeper\'s Door. Hold on to your hat.']);
  sign(126.0, 38.0 + 3.6, 'Climbers\' post', ['The cliff above is sheer. The wind has worn a tunnel through it, at the east end of this terrace.']);
  addProp('spyglass', 125.4, 8.6, { r: 9, act: 'Look down', mview: 1 });
  addProp('cave', MT.low[0], 36, { r: 12, act: 'Enter tunnel', cave: 'mtunnel', cliff: 1 }); addProp('cave', MT.high[0], 31, { r: 12, act: 'Enter tunnel', cave: 'mtunnel2', cliff: 1 });
  const [ax, ay] = MT.at;
  MT.rows.forEach((row, j) => [...row].forEach((ch, i) => {
    const x = ax + i, y = ay + j, k = ti(x, y); W.obj[k] = O.NONE; W.biome[k] = B.CAVE; W.ground[k] = ch === '#' ? G.ROCK : G.CAVE;
    if (ch === 'E' || ch === 'X') addProp('exit', x + 0.5, y + 0.8, { r: 0, act: ch === 'E' ? 'Go down' : 'Climb out', cave: ch === 'E' ? 'mtunnel' : 'mtunnel2' });
    else if (ch === 'C') W.props.push({ kind: 'chest', x: (x + 0.5) * TILE, y: (y + 0.7) * TILE, r: 10, id: 'chest@mtunnel', act: 'Open', reward: { arrows: 8, marks: 15, xp: 15 } });
    else if (CAVE_CH[ch]) W.spawns.push({ type: ch === 'b' ? 'icebat' : 'frostmoth', x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });
  }));
  // small things that tell the climb's story: none of them block the way
  const deco = (kind, x, y, o) => addProp(kind, x, y, Object.assign({ r: 0 }, o));
  [[102.2, 12.4], [98.6, 28.4], [101.6, 58.6], [118.6, 55.6], [112.7, 47.6], [116.2, 43.6], [115.2, 32.0], [122.4, 31.8], [124.6, 14.6], [111.9, 9.3]].forEach(([x, y], n) => deco('mcairn', x, y, { v: n }));
  [[119.3, 52.6, 0], [122.8, 52.6, 1], [113.4, 44.2, 2], [115.3, 31.6, 3], [121.8, 31.6, 1], [125.6, 14.8, 2], [128.6, 14.8, 0], [115.0, 7.2, 3], [122.0, 7.2, 1], [112.4, 8.6, 0]].forEach(([x, y, v]) => deco('mflag', x, y, { v }));
  deco('mwood', 104.4, 40.2); deco('mlog', 110.2, 58.8); deco('mlog', 122.4, 48.0, { v: 1 }); deco('msled', 113.2, 40.6); deco('mbones', 124.8, 48.6); deco('mbones', 130.6, 52.2);
  deco('micefall', 107, 46.97);
  for (const x of [111.9, 114.6, 118.5, 122.4, 125]) deco('mpost', x, 12.96, { v: 1 });
  // --- a fight or two on every terrace ---
  [['snowball', 99.5, 24.5], ['icebat', 101.5, 33.5], ['ram', 99.5, 38.5],
    ['wolf', 113.5, 58.5], ['ram', 126.5, 56.5], ['frostmoth', 107.5, 58.5],
    ['snowball', 115.5, 51.5],
    ['wolf', 121.5, 39.5], ['icebat', 112.5, 37.5], ['ram', 118.5, 43.5],
    ['wolf', 124.5, 32.5], ['frostmoth', 113.5, 31.5], ['snowball', 108.5, 32.5],
    ['wolf', 106.5, 19.5], ['icebat', 110.5, 24.5], ['frostmoth', 127.5, 23.5], ['wolf', 110.5, 16.5],
    ['icebat', 124.5, 11.6], ['wolf', 113.5, 6.5], ['frostmoth', 121.5, 6.8], ['ram', 123.5, 9.4]].forEach(([type, x, y]) => W.spawns.push({ type, x: x * TILE, y: y * TILE }));
  // --- pines and boulders, thinning out as the air does ---
  const TREE = [0.27, 0.2, 0, 0.15, 0.15, 0, 0.1, 0, 0.03], hard = (x, y) => { const i = ti(x, y); return W.ground[i] === G.PATH || W.ground[i] === G.STONE || W.step[i] === 1 || W.step[i] === 2; };
  for (let y = 9; y <= 60; y++) for (let x = MT.x0; x <= MT.x1; x++) {
    const i = ti(x, y); if (W.ground[i] !== G.SNOW || W.face[i] || pond(x, y)) continue;
    const L = W.lv[i], h = hash2(x, y, 401); if (mtNearIce(x * TILE + 16, y * TILE + 22) < 34 || (y < 14 && x > 102)) continue; // nothing grows on the ice; the shelf and the summit are set by hand
    let ok = L !== 2 && L !== 5; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) { const j = ti(x + dx, y + dy); if (hard(x + dx, y + dy) || W.obj[j] || W.face[j] || pond(x + dx, y + dy)) { ok = false; break; } }
    if (!ok || W.props.concat(W.pickups, W.spawns).some((p) => dist(p.x, p.y, x * TILE + 16, y * TILE + 20) < (p.r || 0) + 40)) continue;
    if (h < TREE[L]) W.obj[i] = O.SNOWPINE; else if (h > 0.93) W.obj[i] = O.ROCK;
  }
  [[112, 14], [103, 41], [112, 32]].forEach(([x, y]) => { if (W.ground[ti(x, y)] === G.SNOW && !W.face[ti(x, y)]) W.obj[ti(x, y)] = O.SNOWPINE; });
  [[111, 6], [123, 5], [114, 5]].forEach(([x, y]) => { W.obj[ti(x, y)] = O.SNOWPINE; }); W.obj[ti(124, 6)] = O.ROCK;
  W.solids = W.props.filter((p) => p.r > 0);
  for (let y = 2; y <= MT.y1; y++) for (let x = MT.x0; x <= MT.x1; x++) { const i = ti(x, y); W.reach[i] = W.ground[i] !== G.CLIFF && !(W.face[i] && !lvClimb(W.step[i])) ? 1 : 0; }
  // --- what the painter needs: runs of cliff face, joined sideways and stacked downward ---
  const run = (x0, x1, y0, n, rockWall) => MT.runs.push({ x0, x1, y0, n, rock: rockWall }); MT.runs = [];
  const rk = (x, y) => gAt(x, y) === G.CLIFF && x >= 93, stack = (x, y) => { if (!W.face[ti(x, y)] || W.face[ti(x, y - 1)]) return 0; let n = 0; while (W.face[ti(x, y + n)]) n++; return n; };
  const wall = (x, y) => (rk(x, y) && y < 60 && !rk(x, y + 1) ? (rk(x, y - 1) && rk(x, y - 2) ? 2 : 1) : 0);
  for (let y = 1; y <= 60; y++) for (let x = 93; x <= 133;) {
    const n = x <= MT.x1 ? stack(x, y) : 0; if (n) { let e = x; while (e < MT.x1 && stack(e + 1, y) === n) e++; run(x, e, y, n, 0); x = e + 1; continue; }
    const m = x <= MT.x1 ? wall(x, y) : 0; if (m) { let e = x; while (e < MT.x1 && wall(e + 1, y) === m) e++; run(x, e, y - m + 1, m, 1); x = e + 1; continue; }
    x++;
  }
  MT.on = true;
}
{
  const gl = genLevels; genLevels = function () { gl(); buildMountain(); };
  const gw = genWorld; genWorld = function () { mtTables(false); gw(); };
}

// ---------- 2. Story and rules that have to follow the mountain ----------
{
  const reword = (o, k, a, b) => { if (o && o[k]) o[k] = o[k].replace(a, b); }, lmk = (id) => LANDMARKS.find((l) => l.id === id); // only the directions change; the rest of the wording belongs to data.js or story_text.js
  reword(lmk('lodge'), 'sub', 'at the end of the ridge road', 'two cliffs up the mountain'); reword(lmk('door'), 'sub', 'in the mountainside', 'at the top of the mountain');
  reword(LORE.lodge.text, 0, 'stands south-east of here', 'stands high above here, through the tunnel and up the grand stair');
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
  const sa = spawnAlpha; spawnAlpha = function (intro) { const c = sa(intro); relocate(c, MT.stone[0], MT.stone[1] + 3.1); if (intro) burst(c.x, c.y, '#ffffff', 36, 170, 5, 0.8); return c; };
  const r3 = ringPillar3; ringPillar3 = function (p) { const n = texts.length; r3(p); for (let i = n; i < texts.length; i++) if (Math.abs(texts[i].x - 118.5 * TILE) < 2) texts[i].y = MT.stone[1] * TILE - 18; };
  const rb = ringBell; ringBell = function (p) { // a wrong bell wakes two wolves: on this terrace, not where the bells used to stand
    const n = creatures.length; rb(p);
    for (let i = n; i < creatures.length; i++) { const a = rand(TAU); let best = null; for (let k = 0; k < 12 && !best; k++) { const x = Math.floor(MT.bells[0] + Math.cos(a + k) * 4), y = Math.floor(MT.bells[1] + 0.6 + Math.sin(a + k) * 2.4); if (walkable(x, y) && lvOf(x, y) === 3) best = [x + 0.5, y + 0.5]; } relocate(creatures[i], ...(best || [122.5, 41.5])); burst(creatures[i].x, creatures[i].y, '#ffffff', 12, 100); }
  };
  // until the lodge is found, the marker used to point back at the overlook: once you are on the mountain it points up
  const ob = objective; objective = function () { const o = ob(); if (o.x === 124.5 * TILE && o.y < 20 * TILE) { o.x = MT.door[0] * TILE; o.y = (MT.door[1] + 2.4) * TILE; o.text = o.text.replace('in the far north-east of the mountains', 'on the summit of the mountain'); } if (S.flags.coastDone && !S.flags.mountSolved && !S.found.lodge && !S.found.mstone && P.y < 61 * TILE && regionAt(P.x, P.y) === 'mount') return { text: 'Follow the gully down to the foothills, then climb. The Snow Lodge is two cliffs up', x: MT.lodge[0] * TILE, y: MT.lodge[1] * TILE }; return o; };
  // the lookout: the view slides down the mountain you have just climbed
  const si = sagaInteract; sagaInteract = function (p) {
    if (!p.mview) return si(p);
    sfx('discover'); Game.cine = { t: 5.2, at: 2.7, x: 117 * TILE, y: 33 * TILE, fn: () => { if (Game.cine) { Game.cine.x = 112 * TILE; Game.cine.y = 54 * TILE; } } };
    banner('The way you came', 'Court, forecourt, lodge, den, and the foothills far below'); return true;
  };
  // old saves may have stopped on ground that is rock now
  const as = applyStateToWorld; applyStateToWorld = function () { as(); const x = Math.floor(S.p.x / TILE), y = Math.floor(S.p.y / TILE); if (x >= MT.x0 && x <= MT.x1 && y >= 2 && y <= MT.y1 && !W.reach[ti(x, y)]) { S.p.x = 105.5 * TILE; S.p.y = 42.2 * TILE; } };
  // stacked cliffs can be jumped down too, up to three heights at once
  const big = { since: 0, seen: 0 }, ls = lvSpeed; lvSpeed = function () {
    const v = ls(), now = performance.now() / 1000; if (now - big.seen > 0.2) big.since = now; big.seen = now; if (LvHop.on || !W.lv || P.y >= OVER_H * TILE) return v;
    const tx = Math.floor(P.x / TILE), ty = Math.floor(P.y / TILE); let n = 0;
    while (n < 4 && faceAt(tx, ty + 1 + n)) { const s = stepAt(tx, ty + 1 + n); if (lvClimb(s) || s === 9) { big.since = now; return v; } n++; }
    if (n < 2 || n > 3 || P.fy <= 0.75 || faceAt(tx, ty) || P.y - ty * TILE <= 17) { big.since = now; return v; }
    if (now - big.since <= 0.24) return v;
    const land = [[0, 0], [-1, 0], [1, 0]].map(([dx, dy]) => [tx + dx, ty + n + 1 + dy]).find(([x, y]) => walkable(x, y) && !faceAt(x, y) && lvOf(x, y) === lvOf(tx, ty) - n);
    big.since = now; if (land) Object.assign(LvHop, { on: true, t: 0, x0: P.x, y0: P.y, x1: land[0] * TILE + 16, y1: land[1] * TILE + 14, hold: 0, since: 0 });
    return LvHop.on ? 0 : v;
  };
}

// ---------- 3. Painting ----------
const mtIn = (x, y) => MT.on && x >= 93 && x <= 137 && y >= 0 && y <= MT.y1 && (x > MT.x1 ? W.ground[ti(x, y)] === G.CLIFF : W.biome[ti(x, y)] === B.SNOW); // the wall toward the coast (x 133-137) is the same mountain
const mtRock = (x, y) => gAt(x, y) === G.CLIFF;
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
function mtNearIce(x, y) { let d = 1e9; for (const r of MT.river) { for (const [X, Y, w] of mtFlow(r)) d = Math.min(d, dist(x, y, X, Y) - w); for (const [X, Y, a, b] of r.pools) d = Math.min(d, (Math.hypot((x - X * TILE) / a, (y - Y * TILE) / b) - 1) * Math.min(a, b)); } return d; }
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
  c.save(); c.beginPath(); c.rect(r.pools[0][0] * TILE - 200, foot, 400, lipY - foot); c.clip(); // a terrace's ice never strays onto a wall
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
  c.save(); c.beginPath(); for (let y = 14; y <= 28; y++) for (let x = 109; x <= 129; x++) if (!mtRock(x, y) && !faceAt(x, y)) c.rect(x * TILE, y * TILE, TILE + 0.5, TILE + 0.5); c.clip();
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
  const pondT = (x, y) => gAt(x, y) === G.ICE || (gAt(x, y) === G.STONE && y > 45);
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
    if (!mtRock(x + 1, y) && x < MT.x1) for (let k = 0; k < 2; k++) { const Y = py + k * 16, a = 20 - j(k, 494) * 9, b = 20 - j(k + 1, 494) * 9, e = 31 + j(k, 497) * 5, e2 = 31 + j(k + 1, 497) * 5; poly(c, [px + a, Y, px + e, Y, px + e2, Y + 16.5, px + b, Y + 16.5], j(k, 498) > 0.5 ? MTR.dark : '#53669a'); poly(c, [px + a, Y, px + (a + e) / 2, Y, px + (b + e2) / 2 - 3, Y + 16.5, px + b, Y + 16.5], j(k, 498) > 0.5 ? MTR.mid : '#6c80ad'); if (j(k, 489) > 0.45) line(c, px + b + 2, Y + 16, px + e2, Y + 13 + j(k, 487) * 6, 'rgba(' + MTR.ink + ',.4)', 1.2); poly(c, [px + a - 9 - j(k, 487) * 5, Y - 0.5, px + a + 1, Y - 0.5, px + a + 3 - j(k, 488) * 6, Y + 8, px + b + 1, Y + 17, px + b - 9 - j(k + 1, 487) * 5, Y + 17], '#eaf1fb'); }
    if (!mtRock(x - 1, y) && x > 93) for (let k = 0; k < 2; k++) { const Y = py + k * 16, a = 9 + j(k, 495) * 8, b = 9 + j(k + 1, 495) * 8, e = -j(k, 499) * 4, e2 = -j(k + 1, 499) * 4; poly(c, [px + e, Y, px + a, Y, px + b, Y + 16.5, px + e2, Y + 16.5], j(k, 498) > 0.5 ? MTR.lit : '#bccbe6'); poly(c, [px + a * 0.5, Y, px + a, Y, px + b, Y + 16.5, px + b * 0.6, Y + 16.5], '#8ea2c8'); if (j(k, 489) > 0.45) line(c, px + e2 + 1, Y + 13 + j(k, 487) * 6, px + b, Y + 16.4, 'rgba(' + MTR.ink + ',.35)', 1.2); poly(c, [px + a + 9 + j(k, 487) * 5, Y - 0.5, px + a, Y - 0.5, px + a - 3 + j(k, 488) * 6, Y + 8, px + b, Y + 17, px + b + 9 + j(k + 1, 487) * 5, Y + 17], '#f8fbff'); }
    if (!mtRock(x, y - 1) && y > 1) for (let k = 0; k < 3; k++) ell(c, px + 5 + k * 11, py + 2, 7, 4.5 + hash2(x * 3 + k, y, 496) * 2, '#f6faff');
  }
  for (let y = y0 - 1; y <= y1 + 3; y++) for (let x = x0 - 2; x <= x1 + 2; x++) {
    if (x < 93 || x > 137 || y < 0 || y > 61 || !inner(x, y)) continue; const h = hash2(x, y, 492), h2 = hash2(x, y, 493), k = x * 97 + y, all = (r) => { for (let b = -r; b <= 0; b++) for (let a = -r; a <= r; a++) if (y + b >= 0 && !mtRock(x + a, y + b)) return false; return true; };
    const up = y < 2 || (mtRock(x, y - 1) && mtRock(x, y - 2)), mid = x * TILE + 16;
    if (h > 0.86 && all(2)) { mtPeak(c, mid - 26, y * TILE + 26, 24, 34, k + 1); mtPeak(c, mid + (h2 - 0.5) * 8, y * TILE + 30, 38 + h2 * 9, 66 + h2 * 22, k); mtPeak(c, mid + 27, y * TILE + 33, 20, 26, k + 2); } // a massif with its two shoulders
    else if (all(1)) { if (h < 0.55) mtPeak(c, mid + (h2 - 0.5) * 22, y * TILE + 22 + h * 16, 14 + h2 * 15, 22 + h2 * 26, k); }
    else if (h < 0.62) { const L = mtRock(x - 1, y), R = mtRock(x + 1, y); mtPeak(c, mid + (L && !R ? -9 : R && !L ? 9 : 0) + (h2 - 0.5) * 5, y * TILE + 26 + h * 8, 12 + h2 * 6, up ? 18 + h2 * 18 : 13, k); }
  }
}
/** Fine work, laid on after the brush pass so it stays crisp. */
function mtDetail(c, cx, cy) {
  const x0 = cx * CH - 2, y0 = cy * CH - 2, x1 = x0 + CH + 3, y1 = y0 + CH + 3, bx0 = cx * CH * TILE, by0 = cy * CH * TILE, bx1 = bx0 + CH * TILE, by1 = by0 + CH * TILE;
  const vis = (X0, Y0, X1, Y1) => X1 > bx0 && X0 < bx1 && Y1 > by0 && Y0 < by1;
  for (const r of MT.runs) if (!r.rock && r.x1 >= x0 - 1 && r.x0 <= x1 + 1 && r.y0 >= y0 - 1 && r.y0 <= y1 + 1) mtLip(c, r, bx0 - 30, bx1 + 30);
  const each = (fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (mtIn(x, y)) fn(x, y, x * TILE, y * TILE); };
  const river = MT.river.filter((r) => { const f = r.fall ? (r.fall[1] + r.fall[2]) * TILE + 24 : (r.pools[0][1] + 1) * TILE; return vis(104 * TILE, r.pools[0][1] * TILE - 30, 113 * TILE, f) || vis(123 * TILE, r.pools[0][1] * TILE - 30, 127 * TILE, f); });
  for (const r of river) mtIce(c, r, () => mtShade(c, each)); for (const r of river) if (r.fall && !r.pond) mtFall(c, r.fall, r); // ice first, then falls from the top down: each fall's mound lands in the pool below it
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
  // boot prints down the middle of the paths
  for (const pl of MT.paths) { let n = 0; for (let s = 0; s < pl.length - 1; s++) { const ax = pl[s][0] * TILE, ay = pl[s][1] * TILE, qx = pl[s + 1][0] * TILE, qy = pl[s + 1][1] * TILE, d = dist(ax, ay, qx, qy), a = Math.atan2(qy - ay, qx - ax);
    for (let t = 0; t < d; t += 10, n++) { const sd = n % 2 ? 4 : -4, x = ax + Math.cos(a) * t - Math.sin(a) * sd, y = ay + Math.sin(a) * t + Math.cos(a) * sd, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (!vis(x - 5, y - 5, x + 5, y + 5) || faceAt(tx, ty) || mtRock(tx, ty) || gAt(tx, ty) === G.STONE || hash2(n, s, 521) < 0.2 || mtNearIce(x, y) < 14) continue; ell(c, x + 0.7, y + 0.8, 3.7, 2.1, 'rgba(255,255,255,.75)', a); ell(c, x, y, 3.5, 1.9, 'rgba(92,114,172,.75)', a); } } }
}
{
  // The mountain is painted last, over whatever other ground passes did to its tiles, so it does not matter which art files are loaded or in what order.
  const lf0 = lvFinish; // the brush pass of levels.js: drifts, tree shadows, the hand-drawn blend
  const count = (cx, cy) => { let n = 0; if (MT.on && (cx + 1) * CH > 93 && cx * CH <= 137 && cy * CH <= MT.y1) for (let y = cy * CH; y < (cy + 1) * CH; y++) for (let x = cx * CH; x < (cx + 1) * CH; x++) if (mtIn(x, y)) n++; return n; };
  lvFinish = function (cv, cx, cy) { if (count(cx, cy) < CH * CH) lf0(cv, cx, cy); }; // no need to finish what is about to be painted over
  const gc = getChunk; getChunk = function (cx, cy) {
    const fresh = !chunks.has(cx + ',' + cy), cv = gc(cx, cy); if (!fresh || !count(cx, cy)) return cv;
    const c = cv.getContext('2d'), view = () => c.setTransform(CH_RES, 0, 0, CH_RES, -cx * CH * TILE * CH_RES, -cy * CH * TILE * CH_RES), hid = [];
    c.save(); view(); c.beginPath(); for (let y = cy * CH; y < (cy + 1) * CH; y++) for (let x = cx * CH; x < (cx + 1) * CH; x++) if (mtIn(x, y)) c.rect(x * TILE, y * TILE, TILE + (x % CH === CH - 1 || !mtIn(x + 1, y) ? 0 : 0.5), TILE + (y % CH === CH - 1 || !mtIn(x, y + 1) ? 0 : 0.5)); c.clip();
    mtBase(c, cx, cy);
    // path tiles pass as snow for a moment: the mountain draws its own trodden ways, bending freely across the tiles
    for (let y = cy * CH - 2; y <= (cy + 1) * CH + 1; y++) for (let x = cx * CH - 2; x <= (cx + 1) * CH + 1; x++) if (inMap(x, y) && mtIn(x, y) && gAt(x, y) === G.PATH) { hid.push(ti(x, y)); W.ground[ti(x, y)] = G.SNOW; }
    try { lf0(cv, cx, cy); } finally { for (const i of hid) W.ground[i] = G.PATH; }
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
  micefall(c, p, x, y) { // the last fall is one piece from the lodge terrace down over the boulders to the Frozen Pond, so it is drawn in front of them
    const s = MT.spill || (MT.spill = makeSprite(76, 162, 38, 134, (q) => { q.translate(-107 * TILE, -47 * TILE); mtFall(q, [107, 43, 4], {}); }));
    c.drawImage(s.cv, x - s.ax, 47 * TILE - s.ay, s.w, s.h); },
  mbones(c, p, x, y) { line(c, x - 9, y, x + 6, y - 3, '#8fa2c8', 3.4); line(c, x - 9, y - 1, x + 6, y - 4, '#f1ede0', 2.6); for (let k = 0; k < 4; k++) { c.strokeStyle = '#e6e0d0'; c.lineWidth = 1.8; c.beginPath(); c.arc(x - 6 + k * 3.8, y - 2, 6 - k * 0.6, Math.PI * 1.05, Math.PI * 1.6); c.stroke(); } ell(c, x + 10, y - 5, 4.6, 3.6, '#f6f2e6'); circ(c, x + 11, y - 5.4, 1, '#3a3550'); ell(c, x, y + 1.6, 9, 1.9, '#fbfdff'); },
});
{
  // a cave in the snow wears snow and icicles, not leaves
  const dp = drawProp; drawProp = function (c, p) {
    dp(c, p); const base = { sign: [[-3, 2.4, 8, 3], [7, 1.8, 8, 4]], tent: [[-24, 4.4, 9, 3.6], [-30, 3, 5, 3], [27, 4.6, 8, 3]], board: [[-15, 1.6, 7, 4], [14, 1.8, 8, 4]] }[p.kind];
    if (base && p.y < 61 * TILE && mtIn(Math.floor(p.x / TILE), Math.floor(p.y / TILE))) for (const [dx, dy, w, h] of base) { ell(c, p.x + dx + 1, p.y + dy + 1, w, h, '#b9cbe9'); ell(c, p.x + dx, p.y + dy, w, h, '#fbfdff'); } // snow against its foot, where the meadow version has grass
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
    sg(c, tx0, ty0, tx1, ty1, t); if (!MT.on || tx1 < 93 || tx0 > MT.x1 || ty0 > MT.y1) return;
    c.lineCap = 'round';
    for (const r of MT.runs) { if (r.rock || r.y0 < ty0 - 1 || r.y0 > ty1 + 1 || r.x1 < tx0 || r.x0 > tx1) continue; const L = lvOf(r.x0, r.y0 - 1); if (L < 3) continue;
      for (let x = Math.max(r.x0, tx0); x <= Math.min(r.x1, tx1); x++) { const h = hash2(x, r.y0, 551); if (h > 0.12 + L * 0.035) continue; const ph = (t * (0.35 + h) + h * 40) % 1, X = x * TILE + 8 + ph * 40, Y = r.y0 * TILE + 2 + ph * ph * 20; c.strokeStyle = 'rgba(255,255,255,' + 0.6 * Math.sin(ph * Math.PI) + ')'; c.lineWidth = 2.5 + ph * 3; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + 10, Y - 3, X + 20, Y + 3); c.stroke(); } }
    for (let k = 0; k < 7; k++) { const cyc = t * (0.09 + k * 0.012) + k * 0.37, n = Math.floor(cyc), ph = cyc - n, y = ty0 + hash2(k, n, 552) * (ty1 - ty0), x = tx0 + (ph * 1.3 - 0.15) * (tx1 - tx0), i = [Math.floor(x), Math.floor(y)]; if (!mtIn(...i) || mtRock(...i) || faceAt(...i)) continue; const L = lvOf(...i), X = x * TILE, Y = y * TILE; c.strokeStyle = 'rgba(255,255,255,' + (0.2 + L * 0.05) + ')'; c.lineWidth = 2; for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(X - 30 - j * 12, Y + j * 7); c.bezierCurveTo(X - 10, Y - 5 + j * 7, X + 10, Y + 6 + j * 7, X + 34 - j * 8, Y + j * 7); c.stroke(); } }
    // the rope along the Narrow Shelf
    if (ty0 <= 13 && ty1 >= 12) { const ps = W.props.filter((p) => p.kind === 'mpost'); c.strokeStyle = '#d9c9a2'; c.lineWidth = 1.8; for (let k = 0; k < ps.length - 1; k++) { c.beginPath(); c.moveTo(ps[k].x, ps[k].y - 11); c.quadraticCurveTo((ps[k].x + ps[k + 1].x) / 2 + Math.sin(t * 2 + k) * 2, ps[k].y - 3, ps[k + 1].x, ps[k + 1].y - 11); c.stroke(); } }
  };
}
