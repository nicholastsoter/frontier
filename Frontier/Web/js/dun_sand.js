'use strict';
/* dun_sand.js: the Sunken Halls, the dungeon under the Desert Stone. Load after every other file except hints.js and main.js.

   Not a grid of rooms. One hall, 41 by 26 tiles, with a raised causeway down the middle and a deep sand pit on each side.
   Each pit has a wheel that sets its sand to one of three heights, and the height of the sand decides where you can walk:
     2  level with the causeway: you can cross it, and step onto the ledges and the high doorways
     1  halfway: the tops of the low blocks and islands come level with the sand
     0  the bare floor: low doorways, chests, blocks and a loose boulder come to light
   Four small rooms hang off the hall.

   In this file: 1 the plan and the walking rule, 2 the proof (node js/dun_sand.js), 3 building, 4 play, 5 painting, 6 the map.

   Height on screen: a thing at height 2 is drawn where it stands. Every step lower is drawn 16 pixels further down, so the
   floor of a pit sits exactly one tile lower on screen than on the map. A low doorway is therefore cut one row higher on
   the map than in the room behind it, and crossing it moves you one row: on screen nothing jumps. */

// =====================================================================================================================
// 1. The plan
// =====================================================================================================================
const SH = {
  W: 41, H: 26, cx: 17, // width, height, and the map column of the hall's west wall
  /* . pit floor (0)   - low block or island (1)   = causeway and ledges (2)   1 2 3 stairs (half steps up)
     # standing column   p kerb, rail or rock   g gate wall, G its door   P the cracked pillar   x the broken causeway
     t trench in the east pit   o the place where the drain is plugged */
  rows: [
    '===.............p=======p================',
    '===.............p=======p================',
    '===.............p=======p...pppppppppp===',
    '===.............p=======p............p===',
    '===..#.....#....pxxxxxxxp............p===',
    '===.............pxxxxxxxp...#........p===',
    '===.............pxxxxxxxp............p===',
    '===.............pxxxxxxxp............p===',
    '................p===P===p......oo....pppp',
    '.......----.....p=======p......oo........',
    '.......----.....p=======p..........---...',
    '.......----.....p=======p..........---...',
    '................p=======p...........-....',
    '....#...........pggGGGggp................',
    '................p=======p................',
    '............#...p=======p....-.....pppppp',
    '................p=======p..........t.....',
    '................p=======p........-.t.....',
    '................p=======p........-.t..#..',
    '.............123=========321.....-.t.....',
    '.............123=========321.......t.....',
    '................p=======p........-.t.....',
    '................p=======p........-.t.....',
    '................p=======p..........t.....',
    'ppppppppppppppppp=======ppppppppppppppppp',
    'ppppppppppppppppp=======ppppppppppppppppp',
  ],
  westEnd: 15, eastStart: 25,          // columns of the two pits
  rockW: [9, 14], plate: [4, 17], rockE: [29, 12],
  lever: [8, 10], plug: [31, 8],
  doors: { // side doorways: column just inside the hall, the two rows as the hall has them, height, room behind
    A: { ix: 0, iy: [3, 4], h: 2 }, B: { ix: 0, iy: [20, 21], h: 0 }, C: { ix: 40, iy: [3, 4], h: 2 }, D: { ix: 40, iy: [20, 21], h: 0 },
  },
  start: () => ({ v: 1, w: 2, e: 1, plug: 0, pil: 0, plate: 0, fill: -1, rw: null, re: null }),
};
/** Height of the stone at a hall tile, or null where nobody can stand. q: { plug, pil, fill, gate } */
SH.stone = (ix, iy, q) => {
  if (ix < 0 || iy < 0 || ix >= SH.W || iy >= SH.H) return null;
  switch (SH.rows[iy][ix]) {
    case '.': return 0; case '-': return 1; case '=': return 2; case '1': return 0.5; case '2': return 1; case '3': return 1.5;
    case 'G': return q.gate ? 2 : null; case 'P': return q.pil ? 2 : null; case 'x': return q.pil && ix === 20 ? 2 : null;
    case 't': return q.fill === iy ? 0 : q.e >= 1 ? -1 : null; case 'o': return !q.plug ? 0 : q.e >= 1 ? -1 : null; default: return null; // sand closes over the trench and the drain
  }
};
SH.sand = (ix, q) => (ix <= SH.westEnd ? q.w : ix >= SH.eastStart ? q.e : 0);
/** What you stand on: stone, or sand if the sand is higher. */
SH.surf = (ix, iy, q) => { const h = SH.stone(ix, iy, q); return h === null ? null : Math.max(h, SH.sand(ix, q)); };
/** One step on foot: at most half a height up or down. */
SH.step = (a, b) => a !== null && b !== null && Math.abs(a - b) <= 0.5;
/** Can a boulder lie here? Only bare pit floor (or the open trench, which it fills). */
SH.rockOk = (ix, iy, q) => { const ch = ix < 0 || iy < 0 || ix >= SH.W || iy >= SH.H ? ' ' : SH.rows[iy][ix]; return ch === 't' ? true : ch === '.' && SH.sand(ix, q) === 0 && !SH.things.some((p) => p.tile[0] === ix && p.tile[1] === iy); };
SH.wheel = (side, q) => (side === 'w' ? (q.w + 1) % 3 : q.plug ? (q.e + 1) % 3 : q.e === 2 ? 1 : 2); // up one mark; from the top it all runs out (as far as it can)
SH.things = [ // what stands on the pit floors and islands
  { id: 'map', tile: [12, 4], h: 0, r: 'map' }, { id: 'comp', tile: [36, 11], h: 1, r: 'comp' }, { id: 'gold', tile: [38, 12], h: 0, r: 'gold' }, { id: 'lever', tile: [8, 10], h: 1 },
];

// =====================================================================================================================
// 2. The proof
// =====================================================================================================================
/** Walks every state the hall can be in. extra: { keys, tool, bk, off: [actions left out] }. Returns { ok, states, stuckN, path, rocks } */
function sandSolve(extra = {}) {
  const off = new Set(extra.off || []), N = [[1, 0], [-1, 0], [0, 1], [0, -1]], K = (x, y) => y * SH.W + x;
  const surfAt = (q, x, y) => { // the boulders are in the way while they show
    if (q.w < 2) { const r = q.plate ? SH.plate : q.rw || SH.rockW; if (r[0] === x && r[1] === y) return null; }
    if (q.e < 2 && q.fill < 0) { const r = q.re || SH.rockE; if (r[0] === x && r[1] === y) return null; }
    return SH.surf(x, y, q);
  };
  const flood = (q, x, y) => { const seen = new Set([K(x, y)]), l = [[x, y]]; for (let i = 0; i < l.length; i++) for (const [dx, dy] of N) { const a = l[i][0] + dx, b = l[i][1] + dy, k = K(a, b); if (!seen.has(k) && SH.step(surfAt(q, l[i][0], l[i][1]), surfAt(q, a, b))) { seen.add(k); l.push([a, b]); } } return { seen, l, id: Math.min(...seen) }; };
  // --- each boulder by itself, on a bare pit floor: every place it can be pushed to
  const rock = (home, side, isEnd) => {
    const q = Object.assign(SH.start(), { w: side === 'w' ? 0 : 2, e: side === 'e' ? 0 : 2, plug: 1, gate: 1 }), stair = side === 'w' ? [13, 19] : [27, 19], S0 = (r) => Object.assign({}, q, side === 'w' ? { rw: r } : { re: r });
    const f0 = flood(S0(home), stair[0], stair[1]), first = home + '|' + f0.id, seen = new Map([[first, { d: 0 }]]), back = new Map(), list = [[home, stair]], good = [], ends = {}, spots = new Set([home.join()]); let best = null;
    while (list.length) {
      const [r, at] = list.shift(), qq = S0(r), f = flood(qq, at[0], at[1]), key = r + '|' + f.id, d = seen.get(key).d;
      if (f.seen.has(K(stair[0], stair[1]))) good.push(key); // the player can climb out: the boulder can be put back
      for (const [dx, dy] of N) {
        const px = r[0] - dx, py = r[1] - dy, nx = r[0] + dx, ny = r[1] + dy; if (!f.seen.has(K(px, py)) || surfAt(qq, px, py) !== 0 || !SH.rockOk(nx, ny, qq)) continue;
        const end = isEnd(nx, ny); if (end) { good.push(key); ends[end === true ? 0 : end] = 1; if (best === null) best = d + 1; continue; }
        const f2 = flood(S0([nx, ny]), r[0], r[1]), k2 = [nx, ny] + '|' + f2.id; if (!back.has(k2)) back.set(k2, []); back.get(k2).push(key); spots.add([nx, ny].join());
        if (!seen.has(k2)) { seen.set(k2, { d: d + 1 }); list.push([[nx, ny], r]); }
      }
    }
    const g = new Set(good), st = good.slice(); while (st.length) for (const p of back.get(st.pop()) || []) if (!g.has(p)) { g.add(p); st.push(p); }
    // halfway up, wherever its top sticks out of the sand, it never cuts the stairs off from what stands on the islands
    let cut = 0; for (const s of spots) { const r = s.split(',').map(Number), qq = Object.assign(S0(r), { [side]: 1 }), f = flood(qq, ...stair); for (const t of side === 'w' ? [SH.lever] : [[36, 11], [30, 8]]) if (![[0, 0], ...N].some(([dx, dy]) => f.seen.has(K(t[0] + dx, t[1] + dy)))) cut++; }
    return { states: seen.size, trapped: [...seen.keys()].filter((k) => !g.has(k)).length, pushes: best, ends: Object.keys(ends).map(Number), cut };
  };
  const rocks = { west: rock(SH.rockW, 'w', (x, y) => x === SH.plate[0] && y === SH.plate[1]), east: rock(SH.rockE, 'e', (x, y) => SH.rows[y][x] === 't' && y) };
  // --- the whole dungeon
  const s0 = Object.assign(SH.start(), { gate: 0, et: 0, lev: 0, ka: 0, kb: 0, tool: extra.tool ? 1 : 0, bk: extra.bk ? 1 : 0, at: [20, 23] });
  const held = (s) => (extra.keys || 0) + s.ka + s.kb - s.gate - s.et, enc = (s, id) => [s.w, s.e, s.plug, s.pil, s.plate, s.fill, s.gate, s.et, s.lev, s.ka, s.kb, s.tool, s.bk, id].join();
  const seen = new Map(), back = new Map(), won = [], q = []; let win = null;
  const add = (s, prev, how) => { const f = flood(s, s.at[0], s.at[1]), k = enc(s, f.id); if (prev !== null) { if (!back.has(k)) back.set(k, []); back.get(k).push(prev); } if (!seen.has(k)) { seen.set(k, { prev, how }); q.push([s, f, k]); } };
  add(s0, null, '');
  while (q.length) {
    const [s, f, k] = q.shift(), has = (x, y) => f.seen.has(K(x, y)), beside = (x, y, h) => N.concat([[0, 0]]).some(([dx, dy]) => has(x + dx, y + dy) && surfAt(s, x + dx, y + dy) === h), go = (o, how) => { if (![...off].some((w) => how.startsWith(w))) add(Object.assign({}, s, { at: f.l[0] }, o), k, how); };
    if (s.bk && has(20, 0)) { won.push(k); if (!win) win = k; continue; }
    if (beside(18, 17, 2)) { const w = SH.wheel('w', s); go({ w }, 'west wheel to ' + w); }
    if (beside(22, 10, 2)) { const e = SH.wheel('e', s); go({ e }, 'east wheel to ' + e); }
    if (!s.lev && s.w === 1 && beside(8, 10, 1)) go({ lev: 1 }, 'pull the island lever');
    if (!s.gate && beside(20, 14, 2) && held(s) > 0) go({ gate: 1 }, 'unlock the causeway gate');
    if (!s.plate && s.w === 0 && has(12, 19)) go({ plate: 1 }, 'push the west boulder onto the plate');
    if (s.fill < 0 && s.e === 0 && has(28, 19)) for (const iy of rocks.east.ends) go({ fill: iy }, 'push the east boulder into the trench at row ' + iy);
    if (s.tool && !s.pil && beside(20, 9, 2)) go({ pil: 1 }, 'blast the cracked pillar');
    if (s.tool && !s.plug && s.e === 1 && beside(30, 8, 1)) go({ plug: 1, e: 0, at: [30, 8] }, 'blast the plug');
    const door = (d, h) => SH.doors[d].iy.some((iy) => has(SH.doors[d].ix, iy) && surfAt(s, SH.doors[d].ix, iy) === h);
    if (s.lev && !s.ka && door('A', 2)) go({ ka: 1 }, 'room A: small key');
    if (s.plate && !s.kb && door('B', 0)) go({ kb: 1 }, 'room B: small key');
    if (!s.et && door('C', 2) && held(s) > 0) go({ et: 1 }, 'unlock room C');
    if (s.et && !s.tool && door('C', 2)) go({ tool: 1 }, 'room C: mini-boss and Powder Satchel');
    if (!s.bk && door('D', 0)) go({ bk: 1 }, 'room D: Boss Key');
    const done = new Set(); for (const [x, y] of f.l) for (const [dx, dy] of N) { const a = surfAt(s, x, y), b = surfAt(s, x + dx, y + dy); if (b !== null && a - b > 0.5) { const id = flood(s, x + dx, y + dy).id; if (!done.has(id)) { done.add(id); go({ at: [x + dx, y + dy] }, 'drop down at ' + (x + dx) + ',' + (y + dy)); } } }
  }
  const good = new Set(won), st = won.slice(); while (st.length) for (const p of back.get(st.pop()) || []) if (!good.has(p)) { good.add(p); st.push(p); }
  const stuck = [...seen.keys()].filter((k) => !good.has(k)), path = []; for (let k = win; k && seen.get(k).prev !== null; k = seen.get(k).prev) path.unshift(seen.get(k).how);
  const rk = Object.values(rocks).every((r) => r.pushes && !r.trapped && !r.cut);
  return { ok: !!win && !stuck.length && rk, won: !!win, states: seen.size, stuckN: stuck.length, stuck: stuck.slice(0, 5), path, rocks, errs: [] };
}
/** Leaves each piece of the hall out in turn: true means the boss can still be reached without it. It never should be. */
function sandSkips() {
  const out = {}; for (const w of ['west wheel to 0', 'west wheel to 1', 'west wheel to 2', 'east wheel', 'pull', 'unlock the causeway gate', 'push the west', 'push the east', 'blast the cracked', 'blast the plug', 'room A', 'room B', 'unlock room C', 'room C', 'room D']) out[w] = sandSolve({ off: [w] }).won;
  return out;
}
if (typeof module !== 'undefined') {
  module.exports = { SH, sandSolve, sandSkips };
  if (require.main === module) {
    const r = sandSolve(); console.log(SH.rows.join('\n')); console.log(JSON.stringify({ ok: r.ok, states: r.states, stuck: r.stuckN, rocks: r.rocks })); r.path.forEach((p, i) => console.log(String(i + 1).padStart(3), p));
    console.log('older saves, brought to the entrance with what they carry:'); for (const keys of [0, 1, 2, 3]) for (const tool of [0, 1]) for (const bk of [0, 1]) { const o = sandSolve({ keys, tool, bk }); if (!o.ok) console.log('  STUCK', { keys, tool, bk }, o.stuckN); }
    console.log('can be skipped:', Object.entries(sandSkips()).filter((e) => e[1]).map((e) => e[0]).join(', ') || 'nothing');
  }
}

// =====================================================================================================================
// 3. Building
// =====================================================================================================================
if (typeof LABS !== 'undefined' && typeof document !== 'undefined') {
  const HX = SH.cx + 1, HY = LABS[1].y0 + 1, HL = LABS[1], HE = HX + SH.W, HS = HY + SH.H; // first floor column and row; the column and row just past them
  const wx = (ix) => (HX + ix) * TILE, wy = (iy) => (HY + iy) * TILE;
  const inHall = (x, y) => { const tx = x / TILE, ty = y / TILE; return tx >= HX && tx < HE && ty >= HY && ty < HS; };
  const inBand = () => Game.mode === 'play' && !!S && P.y >= (HY - 2) * TILE && P.y < (HS + 2) * TILE && P.x < 121 * TILE;
  const ROOMS = {
    H: { at: [1, 0], p: 'hall', hall: 1 },
    A: { at: [0, 0], p: 'pits', fight: 1, foes: ['dustdevil', 'scarab', 'urn', 'dustdevil'], chest: [{ r: 'key', need: { clear: 1 } }] },
    B: { at: [0, 2], p: 'pillars', foes: ['urn', 'urn', 'scarab'], chest: [{ r: 'key' }] },
    C: { at: [4, 0], p: 'open', mini: 'colossus', chest: [{ r: 'tool', need: { clear: 1 } }] },
    D: { at: [4, 2], p: 'ring', fight: 1, foes: ['golem', 'scarab', 'golem', 'dustdevil'], chest: [{ r: 'bkey', need: { clear: 1 } }] },
  };
  Object.keys(ROOMS).forEach((id, k) => { ROOMS[id].id = id; ROOMS[id].k = k + 30; });
  const DOORS = [{ a: 'A', b: 'H', t: 's', n: 40 }, { a: 'B', b: 'H', t: 's', n: 41 }, { a: 'H', b: 'H', t: 'k', n: 42 }, { a: 'H', b: 'C', t: 'k', n: 43 }, { a: 'H', b: 'D', t: 'o', n: 44 }]; // numbers from 40, so nothing an older save opened is open here
  const doorOf = (id) => HL.doors.find((d) => d.id === id);
  let installed = false;
  function install() { // the old plan stays in DUN until the world is built, because hints.js still edits its signs
    if (installed) return; installed = true; DUN[1].rooms = ROOMS; DUN[1].doors = DOORS;
    if (typeof Hints !== 'undefined' && Hints.dungeon) Hints.dungeon[1] = { sw: ['Each pit has its own wheel.', 'Things lie under the sand at every height.'], tool: ['Some of the stone in the hall is badly cracked.', 'Cracked stone would not stand up to a blast.'] };
  }
  BIOMES[B.L1].sub = 'One great hall under the Desert Stone';
  const db = dunBuild; dunBuild = function (L, h) {
    if (L !== HL) return db(L, h);
    install(); const D = DUN[1]; D.doors = []; D.rooms = { A: ROOMS.A, B: ROOMS.B, C: ROOMS.C, D: ROOMS.D }; db(L, h); D.doors = DOORS; D.rooms = ROOMS; // the four small rooms are built the way every dungeon's are
    const H = ROOMS.H, F = h.F, wall = h.wall, b = h.b; H.x0 = SH.cx; H.y0 = L.y0; H.gid = L.id + '_H'; for (let y = 0; y < 3; y++) for (let x = 1; x < 4; x++) L.grid[x + ',' + y] = H; L.cols = 5;
    for (let iy = 0; iy < SH.H; iy++) for (let ix = 0; ix < SH.W; ix++) { const ch = SH.rows[iy][ix]; h.put(HX + ix, HY + iy, ch === '#' || ch === 'p' || ch === 'g' || ch === 'P' ? wall : ch === 'x' ? G.CHASM : F, b); }
    // doorways
    const mk = (d, id, tiles, cx, cy, side, prop) => { const o = Object.assign({ id, tiles, cx, cy, side }, d); tiles.forEach(([x, y]) => h.put(x, y, F, b)); if (d.t !== 'o') o.p = addProp('ddoor', prop[0], prop[1], { r: 0, act: d.t === 'k' ? 'Unlock' : 'Look', lab: 1, n: L.doors.length, hz: id === 'B' ? 0 : 2 }); L.doors.push(o); };
    const sideDoor = (d, id) => { const r = ROOMS[id], x = id < 'C' ? SH.cx : HE, y = r.y0 + 4, q = SH.doors[id]; mk(d, id, [[x, y], [x, y + 1]], x + 0.5, y + 1, true, [x + (id < 'C' ? 1 : 0), HY + q.iy[0] + 1]); };
    L.doors = []; sideDoor(DOORS[0], 'A'); sideDoor(DOORS[1], 'B');
    mk(DOORS[2], 'G', [19, 20, 21].map((ix) => [HX + ix, HY + 13]), HX + 20.5, HY + 13.5, false, [HX + 20.5, HY + 13.85]); sideDoor(DOORS[3], 'C'); sideDoor(DOORS[4], 'D');
    // the way in and the way on
    L.start = [HX + 20.5, HY + 23.4]; addProp('zdoor', HX + 20.5, HS - 0.4, { r: 0, act: 'Climb out', look: 'path', to: null, lab: 1, out: 1 });
    L.gate = [HX + 20.5, HY + 1.2]; addProp('zdoor', HX + 20.5, HY + 0.06, { r: 0, act: 'Open the boss door', look: 'lgate', lab: 1, lgate: 1, inwall: 1, to: [L.ax, L.ay + 7], zone: L.id });
    // what stands in the hall
    for (const q of SH.things) if (q.r) { const p = addProp('chest', HX + q.tile[0] + 0.5, HY + q.tile[1] + 0.72, { r: 10, act: 'Open', hz: q.h, reward: q.r === 'map' ? { lmap: 1, marks: 5 } : q.r === 'comp' ? { lcomp: 1, marks: 5 } : { marks: 60 } }); L.chests.push({ room: H, r: q.r, p }); }
    addProp('sandlever', HX + 8.95, HY + 10.6, { r: 8, act: 'Pull', hz: 1 });
    addProp('sandwheel', HX + 18.4, HY + 17.6, { r: 11, act: 'Turn', hz: 2, side: 'w' }); addProp('sandwheel', HX + 22.6, HY + 10.6, { r: 11, act: 'Turn', hz: 2, side: 'e' });
    addProp('sandplug', HX + 32, HY + 9, { r: 0, act: 'Set a blast pod', hz: 1 }); addProp('sandpillar', HX + 20.5, HY + 8.86, { r: 0, act: 'Set a blast pod', hz: 2 });
    addProp('sandrock', 0, 0, { r: 0, side: 'w' }); addProp('sandrock', 0, 0, { r: 0, side: 'e' }); addProp('sandgate', HX + 20.5, HY + 14 - 0.06, { r: 0 });
    addProp('sign', HX + 22.6, HY + 22.4, { r: 6, act: 'Read', hz: 2, title: 'Cut into the stone', text: ['The desert was here before the hall. What it covers, it keeps.'] });
    addProp('sign', HX + 18.4, HY + 10.4, { r: 6, act: 'Read', hz: 2, title: 'Cut into the stone', text: ['The last pillar was raised in haste. The masons feared it would one day fall across the gap.'] });
    for (let iy = 0; iy < SH.H; iy++) for (let ix = 0; ix < SH.W; ix++) if (SH.rows[iy][ix] === '#') addProp('sandcol', HX + ix + 0.5, HY + iy + 0.82, { r: 0, v: (ix * 7 + iy) % 3 });
    [['scarab', 5, 10], ['scarab', 12, 9], ['dustdevil', 4, 20], ['scarab', 30, 15], ['golem', 34, 7], ['dustdevil', 30, 22]].forEach(([t, x, y]) => h.spawn(t, HX + x, HY + y, H.gid));
  };

  // =====================================================================================================================
  // 4. Play
  // =====================================================================================================================
  const Q0 = Object.assign(SH.start(), { gate: 0 }), T = { frame: '', lx: 0, ly: 0, z: 0, camZ: 0, anim: null, hop: 0, bombs: [], away: false, slide: null, fall: null, push: { w: [0, 0], e: [0, 0] }, plateT: -9 };
  /** The state of the hall, as the walking rule wants it. */
  const cur = () => { const s = S && S.sand; if (!s) return Q0; s.gate = S.flags.dd1_42 ? 1 : 0; return s; };
  const rockAt = (side) => { const q = cur(); return side === 'w' ? (q.plate ? SH.plate : q.rw || SH.rockW) : q.fill >= 0 ? null : q.re || SH.rockE; };
  const rockOn = (ix, iy) => { const q = cur(); for (const s of ['w', 'e']) if (q[s] < 2) { const r = rockAt(s); if (r && r[0] === ix && r[1] === iy) return true; } return false; };
  const surfT = (tx, ty) => (rockOn(tx - HX, ty - HY) ? null : SH.surf(tx - HX, ty - HY, cur()));
  const surfP = (x, y) => (inHall(x, y) ? SH.surf(Math.floor(x / TILE) - HX, Math.floor(y / TILE) - HY, cur()) : null);
  const box = (tx, ty) => { _rect[0] = tx * TILE; _rect[1] = ty * TILE; _rect[2] = _rect[0] + TILE; _rect[3] = _rect[1] + TILE; return _rect; };
  const dropOf = (id) => (2 - SH.doors[id].h) / 2; // rows between the hall's side of a doorway and the room's
  const sr = solidRect; solidRect = function (tx, ty) {
    if (ty < HY - 1 || ty > HS || tx < SH.cx || tx > HE || W.cb < 0) return sr(tx, ty);
    const bx = W.cb % MAP_W, by = (W.cb / MAP_W) | 0, body = bx >= HX && bx < HE && by >= HY && by < HS, here = tx >= HX && tx < HE && ty >= HY && ty < HS;
    if (body && here) { const a = SH.surf(bx - HX, by - HY, cur()), b = surfT(tx, ty); if (bx === tx && by === ty) return a === null ? box(tx, ty) : null; return b === null || (a !== null && Math.abs(a - b) > 0.5) ? box(tx, ty) : null; }
    if (body && ty >= HY && ty < HS) { // a side doorway, seen from the hall: its rows are the hall's own
      const west = tx < HX, a = SH.surf(bx - HX, by - HY, cur()); if (!W.cbP) return box(tx, ty);
      for (const id of west ? ['A', 'B'] : ['C', 'D']) { const q = SH.doors[id], d = doorOf(id); if (q.iy.includes(ty - HY)) return dunOpen(HL, d) && a === q.h ? null : box(tx, ty); }
      return box(tx, ty);
    }
    if (!body && here && (bx === SH.cx || bx === HE)) { // the same doorway, seen from inside it
      for (const id of bx < HX ? ['A', 'B'] : ['C', 'D']) { const q = SH.doors[id], iy = ty - HY - dropOf(id); if (Math.abs(by - ROOMS[id].y0 - 4.5) < 2 && q.iy.includes(iy)) return SH.surf(q.ix, iy, cur()) === q.h ? null : box(tx, ty); }
      return box(tx, ty);
    }
    return sr(tx, ty);
  };
  /** Crossing a low doorway moves you a row on the map and nothing on screen. */
  function cross() {
    if (!inBand()) { T.frame = ''; return; }
    const tx = Math.floor(P.x / TILE), now = tx >= HX && tx < HE ? 'hall' : 'room';
    if (T.frame && T.frame !== now && Math.hypot(P.x - T.lx, P.y - T.ly) < 60 && (tx <= HX || tx >= HE - 1)) {
      const mid = P.y / TILE < HY + 12, id = tx < HX + 5 ? (mid ? 'A' : 'B') : mid ? 'C' : 'D', dy = dropOf(id) * TILE * (now === 'room' ? 1 : -1);
      P.y += dy; Game.cam.y += dy; T.z -= dy; T.camZ -= dy;
    } else if (T.frame !== now || Math.hypot(P.x - T.lx, P.y - T.ly) >= 60) T.z = T.camZ = now === 'hall' ? offAt(P.x, P.y) : 0;
    T.frame = now; T.lx = P.x; T.ly = P.y;
  }
  const rb = resolveBody; resolveBody = function (e, r, fly) { if (e === P) cross(); const v = rb(e, r, fly); if (e === P) { cross(); } return v; };

  // ---------- Height on screen ----------
  const ease = (k) => k * k * (3 - 2 * k);
  /** The sand as it looks now, part way between two marks while it moves. */
  function level(side) { const a = T.anim; if (a && a.side === side) { const k = clamp((Game.time - a.t0) / a.dur, 0, 1); if (k < 1) return lerp(a.from, a.to, ease(k)); } return cur()[side]; }
  const stoneFine = (x, iy) => { const ix = Math.floor(x), ch = (SH.rows[iy] || '')[ix]; return ch === '1' || ch === '2' || ch === '3' ? (ix < 20 ? (x - 13) * 2 / 3 : (28 - x) * 2 / 3) : Math.max(0, SH.stone(ix, iy, cur()) || 0); };
  const offAt = (px, py) => { if (!inHall(px, py)) return 0; const x = px / TILE - HX, iy = Math.floor(py / TILE) - HY; return (2 - Math.max(stoneFine(x, iy), x < 16 ? level('w') : x >= 25 ? level('e') : 0)) * 16; };

  // ---------- Things you can use ----------
  const sc = sagaCan; sagaCan = function (p) {
    if (p.hz !== undefined) {
      if (T.frame !== 'hall') return false; const a = surfP(P.x, P.y); if (a === null || Math.abs(a - p.hz) > 0.5) return false;
      const q = cur(); if (p.y > HY * TILE && inHall(p.x, p.y) && p.kind !== 'ddoor' && p.kind !== 'sandpillar' && SH.sand(Math.floor(p.x / TILE) - HX, q) > p.hz) return false;
      if (p.kind === 'sandlever') return !S.flags.dd1_40; if (p.kind === 'sandwheel') return !Saga.lockin; if (p.kind === 'sandplug') return !q.plug && q.e === 1 && !p.fuse; if (p.kind === 'sandpillar') return !q.pil && !p.fuse;
    }
    return sc(p);
  };
  const look = (ix, iy, t, at, fn) => { Game.cine = { t, at, x: wx(ix), y: wy(iy), fn }; };
  function pour(side, to, dur) { const from = level(side); cur()[side] = to; T.anim = { side, from, to, t0: Game.time + 0.55, dur }; T.bake = {}; if (to === 2) { cur()[side === 'w' ? 'rw' : 're'] = null; } }
  const si = sagaInteract; sagaInteract = function (p) {
    const q = cur();
    if (p.kind === 'sandwheel') {
      const to = SH.wheel(p.side, q), far = Math.abs(to - q[p.side]); p.hit = Game.time; p.dir = to > q[p.side] ? 1 : -1; sfx('push'); shake(4); pour(p.side, to, 1.1 + far * 0.4);
      look(p.side === 'w' ? 10.5 : 30.5, 11, 2.3 + far * 0.4, 0.75 + far * 0.02, () => { sfx('bonk'); }); after(0.5, () => { sfx('push'); }); saveState(); return true;
    }
    if (p.kind === 'sandlever') { S.flags.dd1_40 = 1; p.hit = Game.time; sfx('clink'); const d = doorOf('A'); look(2.5, 5, 2.4, 1.5, () => { dunApply(); sfx('solve'); shake(5); dust(d.cx * TILE, d.cy * TILE, 14); }); saveState(); return true; }
    if (p.kind === 'sandplug' || p.kind === 'sandpillar') {
      if (!S.tools.blast) { sfx('deny'); if (p.kind === 'sandplug') say('Baked clay', ['The clay is baked as hard as brick. A dry wind comes up through the cracks.']); else say('The ninth pillar', ['Cracks run all the way round its foot. It leans toward the gap.']); return true; }
      p.fuse = 2.2; T.bombs.push({ p, x: p.kind === 'sandplug' ? p.x : P.x > p.x ? p.x + 21 : p.x - 21, y: p.kind === 'sandplug' ? p.y : p.y + 5 }); sfx('charge'); return true;
    }
    return si(p);
  };
  const dust = (x, y, n, up = 0) => { for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(20, 90); parts.push({ x: x + rand(-10, 10), y: y + rand(-6, 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - up, life: rand(0.4, 0.9), max: 0.9, color: ['rgba(244,214,150,.75)', 'rgba(214,168,104,.7)', 'rgba(255,238,196,.7)'][i % 3], size: rand(2.5, 6) }); } };
  function blast(b) {
    const p = b.p, q = cur(), hit = p.kind === 'sandplug' ? 66 : 54; p.fuse = 0; sfx('kill'); sfx('bonk'); shake(11); burst(b.x, b.y - 8, '#ffb14a', 26, 220, 5, 0.7); ringFx(b.x, b.y, 80, 'rgba(255,177,74,.9)', 0.4); dust(b.x, b.y, 18, 30);
    if (inHall(P.x, P.y) && Math.abs(surfP(P.x, P.y) - p.hz) <= 0.5 && dist(P.x, P.y, b.x, b.y) < hit) hp0(1, b.x, b.y);
    for (const c of creatures) if (!c.dead && inHall(c.x, c.y) && dist(c.x, c.y, b.x, b.y) < hit) damageCreature(c, 6, 0, -1);
    if (p.kind === 'sandplug') {
      q.plug = 1; pour('e', 0, 1.7); q.re = null; look(32, 9.5, 3.2, 1.2, () => { sfx('push'); shake(5); });
      if (inHall(P.x, P.y) && P.x > wx(SH.eastStart) && '.ot'.includes(SH.rows[Math.floor(P.y / TILE) - HY][Math.floor(P.x / TILE) - HX])) { T.slide = { x0: P.x, y0: P.y, t0: Game.time + 0.5 }; P.x = wx(30.4); P.y = wy(10.6); P.kx = P.ky = 0; P.state = 'move'; T.lx = P.x; T.ly = P.y; } // the running sand carries you toward the drain, never off behind the trench
      for (const c of creatures) if (inHall(c.x, c.y) && 'o'.includes(SH.rows[Math.floor(c.y / TILE) - HY][Math.floor(c.x / TILE) - HX])) { c.x = c.hx; c.y = c.hy; }
    } else { q.pil = 1; T.fall = Game.time + 0.25; ground(); look(20.5, 6.5, 2.5, 1.25, () => { sfx('bonk'); shake(14); dust(wx(20.5), wy(4), 26); dust(wx(20.5), wy(7), 14); }); }
    saveState();
  }
  /** Tiles whose ground changes for good. */
  function ground() { const q = cur(), f = HL.F; for (let iy = 4; iy <= 8; iy++) W.ground[ti(HX + 20, HY + iy)] = q.pil ? f : iy === 8 ? HL.wall : G.CHASM; }

  // ---------- The boulders ----------
  const tp = tryPush; tryPush = function (nx, ny, dt) {
    if (T.frame !== 'hall' || !inHall(P.x, P.y)) return tp(nx, ny, dt);
    const ax = Math.abs(nx) > Math.abs(ny) ? Math.sign(nx) : 0, ay = ax ? 0 : Math.sign(ny), tx = Math.floor((P.x + ax * (P.r + 6)) / TILE) - HX, ty = Math.floor((P.y + ay * (P.r + 6)) / TILE) - HY, q = cur(), side = tx < 20 ? 'w' : 'e', r = rockAt(side);
    if (!r || r[0] !== tx || r[1] !== ty || q[side] !== 0 || surfP(P.x, P.y) !== 0 || (side === 'w' && q.plate) || Math.max(Math.abs(nx), Math.abs(ny)) < 0.8) { P.pushT = 0; return; }
    P.pushT += dt; if (P.pushT < 0.26) return; P.pushT = 0;
    const a = tx + ax, b = ty + ay; if (!SH.rockOk(a, b, q)) { sfx('deny'); return; }
    T.push[side] = [-ax * TILE, -ay * TILE]; sfx('push'); dust(wx(a + 0.5), wy(b + 0.8), 4);
    if (side === 'w') q.rw = [a, b]; else if (SH.rows[b][a] === 't') { q.fill = b; q.re = null; T.fillT = Game.time; after(0.35, () => { sfx('bonk'); shake(8); dust(wx(a + 0.5), wy(b + 0.6), 16); }); } else q.re = [a, b];
    if (side === 'w' && a === SH.plate[0] && b === SH.plate[1]) { q.plate = 1; q.rw = null; T.plateT = Game.time + 0.25; const d = doorOf('B'); S.flags.dd1_41 = 1; after(0.3, () => { sfx('clink'); shake(3); look(2.5, 19, 2.2, 1.3, () => { dunApply(); sfx('solve'); shake(5); dust(d.cx * TILE, (d.cy - 1) * TILE, 14); }); }); }
    saveState();
  };

  // ---------- Every step ----------
  const up = updatePlayer; updatePlayer = function (dt) {
    up(dt); if (T.frame !== 'hall' || LvHop.on || P.state !== 'move' || !P.moving || !inHall(P.x, P.y)) { T.hop = 0; return; }
    const ax = Math.abs(P.fx) > Math.abs(P.fy) ? Math.sign(P.fx) : 0, ay = ax ? 0 : Math.sign(P.fy), tx = Math.floor(P.x / TILE), ty = Math.floor(P.y / TILE), a = surfT(tx, ty), nx = tx + ax, ny = ty + ay; // leaning over an edge for a moment drops you off it
    const edge = ax ? (ax > 0 ? (tx + 1) * TILE - P.x : P.x - tx * TILE) : ay > 0 ? (ty + 1) * TILE - P.y : P.y - ty * TILE, b = nx >= HX && nx < HE && ny >= HY && ny < HS ? surfT(nx, ny) : null;
    if (a === null || b === null || a - b <= 0.5 || edge > P.r + 4 || Math.max(Math.abs(P.fx), Math.abs(P.fy)) < 0.75) { T.hop = 0; return; }
    T.hop += dt; if (T.hop < 0.3) return; T.hop = 0; Object.assign(LvHop, { on: true, t: 0, x0: P.x, y0: P.y, x1: (nx + 0.5) * TILE, y1: (ny + 0.5) * TILE, hold: 0, last: performance.now() / 1000 });
  };
  const us = updateSystems; updateSystems = function (dt) {
    us(dt); if (!S || !S.sand) return; const inside = S.cave === 'lab1' && P.x < 121 * TILE, q = S.sand;
    if (!inside || T.frame === 'room') { if (q.rw || q.re) { q.rw = q.re = null; } } // leave the hall and the loose boulders are back where they lay
    for (const b of T.bombs) { b.p.fuse -= dt; if (Math.random() < dt * 30) parts.push({ x: b.x + 6, y: b.y - 17, vx: rand(-30, 30), vy: rand(-50, -10), life: 0.3, max: 0.3, color: '#ffe27a', size: 2 }); if (b.p.fuse <= 0) { b.done = 1; if (inside) blast(b); else b.p.fuse = 0; } }
    if (T.bombs.length) T.bombs = T.bombs.filter((b) => !b.done);
    if (!inside) return;
    for (const c of HL.things || (HL.things = W.props.filter((p) => p.hz !== undefined && p.r > 0 && inHall(p.x, p.y)))) c.gone = SH.sand(Math.floor(c.x / TILE) - HX, q) > c.hz; // what is buried does not stand in your way
    for (const c of creatures) if (!c.dead && inHall(c.x, c.y) && c.guard === ROOMS.H.gid && surfT(Math.floor(c.x / TILE), Math.floor(c.y / TILE)) === null) { c.x = c.hx; c.y = c.hy; }
  };
  const la = labArea; labArea = function (x, y) { return y >= (HY - 1) * TILE && y < HS * TILE + TILE && x >= SH.cx * TILE && x < HE * TILE ? '1mH' : la(x, y); };
  // a blade or a bite reaches onto a low block, but not from the pit floor to the causeway
  const apart = (ax, ay, bx, by) => { const a = surfP(ax, ay), b = surfP(bx, by); return a !== null && b !== null && Math.abs(a - b) > 1.1; };
  const ch = lvCanHit; lvCanHit = function (ax, ay, bx, by) { return ch(ax, ay, bx, by) && !apart(ax, ay, bx, by); };
  const hp0 = hurtPlayer; hurtPlayer = function (dmg, fx, fy) { if (fx !== undefined && apart(fx, fy, P.x, P.y)) return false; return hp0(dmg, fx, fy); };

  // ---------- Saves ----------
  const as = applyStateToWorld; applyStateToWorld = function () {
    as.apply(this, arguments);
    T.bombs = []; T.anim = null; T.fall = null; T.slide = null; T.frame = ''; T.bake = {}; HL.things = null; T.push = { w: [0, 0], e: [0, 0] }; W.props.forEach((p) => { if (p.kind === 'sandplug' || p.kind === 'sandpillar') p.fuse = 0; if (p.kind === 'sandplug') p.r = 36; if (p.kind === 'sandpillar') p.r = 30; }); // how far off they can be used, not how solid they are: the plug is in reach from anywhere on it and from the tiles all round it
    const old = S.sand, ok = old && old.v === 1 && [0, 1, 2].includes(old.w) && [0, 1, 2].includes(old.e), tile = (r) => (Array.isArray(r) && r.length === 2 && (SH.rows[r[1]] || '')[r[0]] === '.' ? r : null);
    if (!ok) { // a save from the old halls: keys, tool, Boss Key, map and compass are kept, and you start again at the entrance
      S.sand = SH.start(); if (S.lseen) delete S.lseen[1]; const got = (r) => { const c = HL.chests.find((q) => q.r === r); if (c) S.opened[c.p.id] = 1; };
      if (S.tools.blast) got('tool'); if (S.bk && S.bk[1]) got('bkey'); if (S.lmap && S.lmap[1]) got('map'); if (S.lcomp && S.lcomp[1]) got('comp');
      if (S.cave === 'lab1') { S.p.x = HL.start[0] * TILE; S.p.y = HL.start[1] * TILE; }
    } else { old.rw = tile(old.rw); old.re = tile(old.re); if (S.cave === 'lab1' && inHall(S.p.x, S.p.y) && surfT(Math.floor(S.p.x / TILE), Math.floor(S.p.y / TILE)) === null) { S.p.x = HL.start[0] * TILE; S.p.y = HL.start[1] * TILE; } }
    ground(); dunApply();
  };
  const ds = dunSolve; dunSolve = function (D) { return D === DUN[1] && installed ? sandSolve() : ds(D); };

  // =====================================================================================================================
  // 5. Painting
  // =====================================================================================================================
  const X0 = HX * TILE, X1 = HE * TILE, Y0 = HY * TILE, Y1 = HS * TILE, C1 = DTH[1], INK = C1.ink, LIP = 7, chAt = (ix, iy) => (ix < 0 || iy < 0 || ix >= SH.W || iy >= SH.H ? '' : SH.rows[iy][ix]);
  const TORCH = [1.4, 8.5, 14.4, 17.9, 23.1, 27, 32.5, 39.6], SPOUT = { w: [5, 11.6], e: [29.7, 35.4] }, DRAIN = { w: [3.2, 11.4], e: [32, 9] };
  /** Heights as painted (nothing solved yet). Kerbs stand a little proud of the causeway; the broken gap has no floor. */
  const look0 = { w: 0, e: 0, plug: 0, pil: 0, fill: -1, gate: 1 };
  const topOf = (ix, iy) => { const ch = chAt(ix, iy); if (ch === 'p') return 2 + LIP / 16; if (ch === '' ) return 9; if (ch === 'x' || ch === 't') return -2; if (ch === '#') return 0; if (ch === 'P' || ch === 'g' || ch === 'G') return 2; return SH.stone(ix, iy, look0); };
  const scr = (iy, h) => (HY + iy) * TILE + (2 - h) * 16; // where the north edge of a tile at height h is drawn
  const stair = (ch) => ch === '1' || ch === '2' || ch === '3';
  const runs = (iy, ok) => { const out = []; for (let ix = 0; ix < SH.W; ix++) if (ok(ix, iy)) { const l = out[out.length - 1]; if (l && l[1] === ix) l[1]++; else out.push([ix, ix + 1]); } return out; };
  const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(h); return cv; };

  function paintHall(L, r) {
    const C = DS.CAP, F = DS.FADE, H = DS.FACE, R = DS.RES, bx = X0 - C - F, by = Y0 - H - C - F, bw = X1 - X0 + (C + F) * 2, bh = Y1 - by + C + F, cv = canvas(bw * R, bh * R), c = cv.getContext('2d'), rnd = mulberry(7177), T1 = C1;
    c.scale(R, R); c.translate(-bx, -by); dRect(c, bx, by, bw, bh, T1.void);
    const G2 = { X0, X1, Y0, Y1 };
    const layer = (h, ok, big, wash) => { // one height at a time, lowest first: its paving, then the shade that taller stone throws on it
      c.save(); c.beginPath(); for (let iy = 0; iy < SH.H; iy++) for (const [a, b] of runs(iy, ok)) c.rect(wx(a), scr(iy, h), (b - a) * TILE, TILE + 0.5); c.clip();
      c.translate(0, (2 - h) * 16); dSlabs(c, 1, G2, rnd, big); for (let n = 0; n < 40; n++) lvSoft(c, X0 + rnd() * (X1 - X0), Y0 + rnd() * (Y1 - Y0), 46, 20, n % 2 ? 'rgba(255,232,172,.2)' : 'rgba(130,76,50,.16)', -0.2);
      if (wash) { c.fillStyle = wash; c.fillRect(X0, Y0 - 40, X1 - X0, Y1 - Y0 + 80); } c.restore();
      c.save(); c.beginPath(); for (let iy = 0; iy < SH.H; iy++) for (const [a, b] of runs(iy, ok)) c.rect(wx(a), scr(iy, h), (b - a) * TILE, TILE + 0.5); c.clip();
      for (let iy = 0; iy < SH.H; iy++) for (let ix = 0; ix < SH.W; ix++) { if (!ok(ix, iy)) continue; const x = wx(ix), y = scr(iy, h), w = (ix ? topOf(ix - 1, iy) : 2.9) - h, n = (iy ? topOf(ix, iy - 1) : 5) - h, nw = ix && iy ? topOf(ix - 1, iy - 1) - h : 3, e = ix < SH.W - 1 ? topOf(ix + 1, iy) - h : 2;
        if (w > 0.4) { const d = Math.min(21, 7 + w * 9); dMul(c, 1, () => { c.beginPath(); c.moveTo(x, nw > 0.4 ? y : y + d * 0.6); c.lineTo(x + d, nw > 0.4 ? y : y + d); c.lineTo(x + d, y + TILE + 1); c.lineTo(x, y + TILE + 1); c.fill(); }, 0.85); dRect(c, x, y, 10, TILE + 1, dGrad(c, x, 0, x + 10, 0, [[0, 'rgba(' + INK + ',.5)'], [1, 'rgba(' + INK + ',0)']])); }
        if (n > 0.4) { const d = 6 + Math.min(3, n) * 8; dMul(c, 1, () => c.fillRect(x, y, TILE + 1, d), 0.75); dRect(c, x, y, TILE + 0.5, d + 6, dGrad(c, 0, y, 0, y + d + 6, [[0, 'rgba(' + INK + ',.5)'], [1, 'rgba(' + INK + ',0)']])); }
        if (e > 0.4) dRect(c, x + TILE - 8, y, 8, TILE + 1, dGrad(c, x + TILE - 8, 0, x + TILE, 0, [[0, 'rgba(' + INK + ',0)'], [1, 'rgba(' + INK + ',.36)']])); }
      c.restore(); };
    const faces = (ok, hOf) => { // the south sides, down to whatever lies below
      for (let iy = 0; iy < SH.H - 1; iy++) { let a = 0; while (a < SH.W) { if (!ok(a, iy)) { a++; continue; } const h = hOf(a, iy), s = topOf(a, iy + 1); let b = a + 1; while (b < SH.W && ok(b, iy) && topOf(b, iy + 1) === s && hOf(b, iy) === h) b++;
        if (h - s > 0.3 && !stair(chAt(a, iy + 1))) { const yb = scr(iy + 1, s), hh = (h - s) * 16; dFace(c, 1, wx(a), wx(b), yb, hh, rnd, true); dRect(c, wx(a), yb - hh, (b - a) * TILE, 2, C1.capHi); if (s < 0) dRect(c, wx(a), yb - hh * 0.7, (b - a) * TILE, hh * 0.7 + 1, dGrad(c, 0, yb - hh * 0.7, 0, yb, [[0, 'rgba(18,8,10,0)'], [1, 'rgba(18,8,10,.96)']])); }
        a = b; } } };
    const trims = (ok, h) => { for (let iy = 0; iy < SH.H; iy++) for (let ix = 0; ix < SH.W; ix++) { if (!ok(ix, iy)) continue; const x = wx(ix), y = scr(iy, h), low = (a, b) => { const q = chAt(a, b); return q !== '' && !stair(q) && topOf(a, b) < h - 0.3; };
      if (low(ix, iy - 1)) { dRect(c, x, y, TILE + 0.5, 4.5, C1.cap); dRect(c, x, y, TILE + 0.5, 1.6, C1.capHi); dRect(c, x, y + 4.5, TILE + 0.5, 1.3, 'rgba(' + INK + ',.4)'); }
      if (low(ix - 1, iy)) { dRect(c, x, y, 4.5, TILE + 0.5, C1.cap); dRect(c, x, y, 1.8, TILE + 0.5, C1.capHi); dRect(c, x + 4.5, y, 1.2, TILE + 0.5, 'rgba(' + INK + ',.35)'); }
      if (low(ix + 1, iy)) { dRect(c, x + TILE - 5, y, 5, TILE + 0.5, C1.cap); dRect(c, x + TILE - 2.4, y, 2.4, TILE + 0.5, dMix(C1.capLo, C1.fLo, 0.4)); dRect(c, x + TILE - 6, y, 1.1, TILE + 0.5, 'rgba(' + INK + ',.35)'); }
      if (low(ix, iy + 1)) { dRect(c, x, y + TILE - 5, TILE + 0.5, 5, C1.cap); dRect(c, x, y + TILE - 6, TILE + 0.5, 1.1, 'rgba(' + INK + ',.35)'); dRect(c, x, y + TILE - 2, TILE + 0.5, 2, C1.capHi); } } };

    // the broken gap and the trench: nothing but dark below
    for (let iy = 0; iy < SH.H; iy++) for (const [a, b] of runs(iy, (x, y) => topOf(x, y) === -2)) dRect(c, wx(a), scr(iy, chAt(a, iy) === 't' ? 0 : 2), (b - a) * TILE, TILE + (chAt(a, iy) === 't' ? 0.5 : 18), '#150b0e');
    // --- the pit floors
    const pit = (x, y) => topOf(x, y) === 0 && !stair(chAt(x, y));
    layer(0, pit, [28, 10, 34, 48], 'rgba(120,66,58,.1)');
    for (const [mx, my] of [[8.5, 18.6], [30.6, 13.4]]) { c.save(); c.translate(wx(mx), wy(my) + 32); c.scale(1, 0.72); c.globalAlpha = 0.6; c.strokeStyle = '#3f9c9a'; for (const [q, w] of [[78, 4], [68, 1.6], [16, 3]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, q, 0, TAU); c.stroke(); } for (let k = 0; k < 12; k++) { const a = k * TAU / 12, l = k % 2 ? 48 : 63; poly(c, [Math.cos(a) * l, Math.sin(a) * l, Math.cos(a + 0.16) * 21, Math.sin(a + 0.16) * 21, Math.cos(a - 0.16) * 21, Math.sin(a - 0.16) * 21], k % 2 ? '#c99a4a' : '#3f9c9a'); } c.restore(); } // an old sun, laid in turquoise
    { const [gx, gy] = [wx(DRAIN.w[0]), wy(DRAIN.w[1]) + 32]; ell(c, gx + 2, gy + 3, 30, 20, 'rgba(' + INK + ',.5)'); ell(c, gx, gy, 29, 19, '#8a5a34'); ell(c, gx - 0.6, gy - 1, 28, 18, '#d9a650'); ell(c, gx, gy, 23.5, 14.6, '#170c10'); c.save(); c.beginPath(); c.ellipse(gx, gy, 23.5, 14.6, 0, 0, TAU); c.clip(); for (let k = -3; k <= 3; k++) { dRect(c, gx + k * 7 - 1.6, gy - 16, 3.6, 32, '#5a3a24'); dRect(c, gx + k * 7 - 1.6, gy - 16, 1.3, 32, '#e0b060'); } dRect(c, gx - 24, gy - 2, 48, 3.4, '#a87438'); c.restore(); } // the drain
    { const [px, py] = [wx(SH.plate[0]), wy(SH.plate[1]) + 32]; rrect(c, px + 0.5, py + 0.5, 32, 32, 3, 'rgba(' + INK + ',.75)'); rrect(c, px + 1.5, py + 1.5, 29, 29, 3, '#7e4c2a'); }
    for (let n = 0, t = 0; n < 46 && t < 400; t++) { const ix = Math.floor(rnd() * SH.W), iy = Math.floor(rnd() * 24); if (!pit(ix, iy) || chAt(ix, iy) === '#' || (Math.abs(ix - 4) < 2 && Math.abs(iy - 17) < 2)) continue; const near = [[1, 0], [-1, 0], [0, -1]].filter(([a, b]) => topOf(ix + a, iy + b) > 0.4)[0]; if (!near && rnd() > 0.2) continue; n++; dBit(c, 1, wx(ix) + 16 + (near ? near[0] * 8 : 0) + rnd() * 6, scr(iy, 0) + (near && near[1] ? 9 : 18) + rnd() * 5, dDk(C1.floor, 0.06), rnd); }
    for (let iy = 0; iy < 24; iy++) for (let ix = 0; ix < SH.W; ix++) if (chAt(ix, iy) === '#') { const x = wx(ix) + 16, y = scr(iy, 0) + 22; lvSoft(c, x + 16, y + 8, 30, 13, 'rgba(50,22,50,.5)', 0.4); ell(c, x + 1, y + 2, 24, 13, 'rgba(' + INK + ',.6)'); lvSoft(c, x - 12, y + 6, 17, 6, 'rgba(244,212,144,.95)'); }
    // --- islands and low blocks
    const mid = (x, y) => chAt(x, y) === '-'; layer(1, mid, [22, 8, 24, 30], 'rgba(255,226,170,.1)'); faces(mid, () => 1); trims(mid, 1);
    // --- the stairs
    for (const [a, dir] of [[13, 1], [25, -1]]) for (let k = 0; k < 8; k++) { const h = (dir > 0 ? k + 1 : 8 - k) * 0.25, x = wx(a) + k * 12, y = scr(19, h); dFace(c, 1, x, x + 12, scr(21, 0), h * 16 + 0.5, rnd, true); dRect(c, x, y, 12.4, 64.5, dMix(C1.f2, C1.cap, (k % 2) * 0.4)); dRect(c, x, y, 12.4, 1.6, C1.capHi); dRect(c, dir > 0 ? x : x + 10.4, y, 2, 64, dir > 0 ? C1.capHi : 'rgba(' + INK + ',.5)'); if (dir > 0) dRect(c, x + 9, y, 3.4, 64, 'rgba(' + INK + ',.3)'); dRect(c, x, y + 31, 12.4, 1.1, 'rgba(' + INK + ',.3)'); dRect(c, x, y + 62.6, 12.4, 2, C1.capHi); }
    // --- causeway, ledges, kerbs
    const high = (x, y) => topOf(x, y) === 2; layer(2, high, [22, 8, 24, 38], ''); faces(high, () => 2); trims(high, 2);
    c.save(); c.strokeStyle = 'rgba(63,156,154,.5)'; c.lineWidth = 3; c.strokeRect(wx(17) + 13, wy(14) + 14, 7 * TILE - 26, 11 * TILE + 30); c.strokeRect(wx(17) + 13, wy(9) + 6, 7 * TILE - 26, 3 * TILE); c.restore();
    c.save(); c.translate(wx(20.5), wy(18.4)); c.scale(1, 0.72); c.globalAlpha = 0.8; c.strokeStyle = '#3f9c9a'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 58, 0, TAU); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 50, 0, TAU); c.stroke(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8; poly(c, [Math.cos(a) * 46, Math.sin(a) * 46, Math.cos(a + 0.2) * 18, Math.sin(a + 0.2) * 18, Math.cos(a - 0.2) * 18, Math.sin(a - 0.2) * 18], '#3f9c9a'); } c.restore();
    { const jag = (iy, dn) => { c.fillStyle = '#150b0e'; for (let k = 0; k < 14; k++) { const x = wx(17) + k * 16 + rnd() * 8, d = 3 + rnd() * 7; poly(c, [x, wy(iy), x + 5 + rnd() * 7, wy(iy) + dn * d, x + 15, wy(iy)], '#150b0e'); } }; jag(8, 1); for (let k = 0; k < 7; k++) dRock(c, wx(17.3) + rnd() * 200, wy(8.3) + rnd() * 8, 3 + rnd() * 3, C1.stone, rnd); } // the causeway broke off here
    const kerb = (x, y) => chAt(x, y) === 'p'; for (const [a, b] of runs(25, kerb)) dRect(c, wx(a), Y1 - LIP - 1, (b - a) * TILE, LIP + 2, C1.face); layer(2 + LIP / 16, kerb, [20, 6, 26, 26], 'rgba(255,232,180,.2)'); faces(kerb, () => 2 + LIP / 16); trims(kerb, 2 + LIP / 16);

    // --- the outer walls
    c.save(); c.beginPath(); c.rect(X0, Y0 - H, X1 - X0, H + 33); c.clip();
    for (const [a, b] of runs(0, (x) => topOf(x, 0) === 0)) dFace(c, 1, wx(a), wx(b), Y0 + 32, 33, rnd, true);
    dFace(c, 1, X0, X1, Y0, H, rnd); c.restore();
    for (const [a, b] of runs(0, (x) => topOf(x, 0) === 0)) for (const [y, al] of [[Y0 + 15, 0.9], [Y0 - 1.6, 0.9]]) { dRect(c, wx(a), y, (b - a) * TILE, 3.2, 'rgba(70,170,164,' + al + ')'); dRect(c, wx(a), y + 3.2, (b - a) * TILE, 1.2, 'rgba(' + INK + ',.5)'); for (let x = wx(a) + 12; x < wx(b); x += 48) { poly(c, [x, y - 4, x + 5, y + 1.6, x, y + 7, x - 5, y + 1.6], '#f0c86a'); } } // the two marks the sand is set to
    { const y = scr(3, 1) - 1.6; dRect(c, wx(28), y, 9 * TILE, 3.2, 'rgba(70,170,164,.9)'); dRect(c, wx(28), y + 3.2, 9 * TILE, 1.2, 'rgba(' + INK + ',.5)'); for (let x = wx(28) + 12; x < wx(37); x += 48) poly(c, [x, y - 4, x + 5, y + 1.6, x, y + 7, x - 5, y + 1.6], '#f0c86a'); }
    dMul(c, 1, () => { c.beginPath(); c.moveTo(X0, Y0 - H); c.lineTo(X0 + 4, Y0 - H); c.lineTo(X0 + 18, Y0); c.lineTo(X0, Y0); c.fill(); }, 0.85);
    for (const ix of [3.4, 13, 28.4, 31, 37]) { const x = wx(ix), y = Y0; dRect(c, x - 12, y - 41, 28, 34, 'rgba(' + INK + ',.5)'); dRect(c, x - 15, y - 44, 30, 3, '#d9a63c'); const cl = '#2f8a88'; c.fillStyle = dGrad(c, x - 13, 0, x + 13, 0, [[0, dLt(cl, 0.25)], [0.3, cl], [0.5, dDk(cl, 0.25)], [0.7, cl], [1, dDk(cl, 0.45)]]); c.beginPath(); c.moveTo(x - 13, y - 41); c.lineTo(x + 13, y - 41); c.lineTo(x + 13, y - 12); c.lineTo(x + 5, y - 16); c.lineTo(x, y - 8); c.lineTo(x - 6, y - 15); c.lineTo(x - 13, y - 10); c.fill(); dRect(c, x - 13, y - 37, 26, 2, '#f0c86a'); circ(c, x, y - 26, 5.4, '#f0c86a'); circ(c, x, y - 26, 2.8, dDk(cl, 0.3)); }
    for (const x of SPOUT.w.concat(SPOUT.e).map(wx)) { // carved heads that pour the sand
      const y = Y0 - 16; circ(c, x + 3, y + 4, 19, 'rgba(' + INK + ',.5)'); dBall(c, x, y, 18, 17, '#d9a566'); for (let k = 0; k < 9; k++) { const a = 2.6 + k * 0.51; dBall(c, x + Math.cos(a) * 16, y + Math.sin(a) * 15, 5, 4.6, k % 2 ? '#c98a4e' : '#e0ae70'); } dBall(c, x, y + 1, 11, 10, '#ecc487'); for (const s of [-1, 1]) { ell(c, x + s * 4.6, y - 2.4, 2.6, 1.8, '#4a2418'); circ(c, x + s * 4.6, y - 2.4, 1, '#4fd0c6'); line(c, x + s * 8, y - 6.4, x + s * 2, y - 4.4, '#8a5530', 1.8); } poly(c, [x - 2, y - 1, x + 2, y - 1, x + 3, y + 3, x - 3, y + 3], '#d9a566'); ell(c, x, y + 8, 7.4, 5, '#7e4c2a'); ell(c, x, y + 8.6, 6, 3.8, '#1c0c0c'); }
    const yt = Y0 - H, T2 = C1; dCap(c, 1, X0 - C, yt - C, X1 - X0 + C * 2, C, rnd); dCap(c, 1, X0 - C, yt, C, Y1 - yt, rnd); dCap(c, 1, X1, yt, C, Y1 - yt, rnd); dCap(c, 1, X0 - C, Y1, X1 - X0 + C * 2, C, rnd);
    dRect(c, X0 - 1, yt - 3.4, X1 - X0 + 2, 3.4, T2.capHi); dRect(c, X0, yt, X1 - X0, 2, 'rgba(' + INK + ',.55)'); dRect(c, X0 - 3.4, yt - 3.4, 3.4, Y1 - yt + 6.8, T2.capHi); dRect(c, X0 - 0.4, yt, 1.4, Y1 - yt, 'rgba(' + INK + ',.45)');
    dRect(c, X1, yt - 1, 4.6, Y1 - yt + 1, dMix(T2.capLo, T2.fLo, 0.45)); dRect(c, X1 + 4.6, yt, 1.2, Y1 - yt, 'rgba(' + INK + ',.2)'); dRect(c, X0 - 3.4, Y1, X1 - X0 + 6, 3, T2.capHi);
    // --- light
    const Q = 0.125, lc = canvas(bw * Q, bh * Q), k = lc.getContext('2d'); k.scale(Q, Q); k.translate(-bx, -by); dRect(k, bx, by, bw, bh, '#b094b4'); k.globalCompositeOperation = 'lighter';
    const pool = (x, y, rx, ry, rgb, a) => { k.save(); k.translate(x, y); k.scale(1, ry / rx); const g = k.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(0.4, 'rgba(' + rgb + ',' + a * 0.62 + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); k.fillStyle = g; k.fillRect(-rx, -rx, rx * 2, rx * 2); k.restore(); };
    for (const ix of TORCH) pool(wx(ix), Y0 + 14, 170, 150, '255,196,120', 0.7); for (const [ix, iy, q, a] of [[8, 12.5, 330, 0.62], [32, 12.5, 330, 0.62], [20.5, 18, 210, 0.5], [6, 21, 200, 0.3], [36, 20, 200, 0.3]]) pool(wx(ix), wy(iy), q, q * 0.75, '190,164,124', a); pool(wx(20.5), Y1 - 8, 130, 120, '255,236,190', 0.8);
    c.save(); c.globalCompositeOperation = 'multiply'; c.imageSmoothingQuality = 'high'; c.drawImage(lc, bx, by, bw, bh); c.restore();
    // --- the wall's thickness falls away into the dark, and the doorways cut through it
    const V = C1.void, ox0 = X0 - C, ox1 = X1 + C, oy0 = yt - C, oy1 = Y1 + C, vf = [[0, dMix(C1.capLo, V, 0.45)], [0.35, dMix(C1.capLo, V, 0.75)], [1, V]], e = 20;
    dRect(c, bx, by, ox0 - bx, bh, V); dRect(c, ox1, by, F, bh, V); dRect(c, bx, by, bw, oy0 - by, V); dRect(c, bx, oy1, bw, F, V);
    const fade2 = (x0, y0, x1, y1, pts) => { c.fillStyle = dGrad(c, x0, y0, x1, y1, vf); c.beginPath(); c.moveTo(pts[0], pts[1]); for (let q = 2; q < pts.length; q += 2) c.lineTo(pts[q], pts[q + 1]); c.fill(); };
    fade2(0, oy0, 0, oy0 - e, [ox0, oy0, ox1, oy0, ox1 + e, oy0 - e, ox0 - e, oy0 - e]); fade2(0, oy1, 0, oy1 + e, [ox0, oy1, ox1, oy1, ox1 + e, oy1 + e, ox0 - e, oy1 + e]); fade2(ox0, 0, ox0 - e, 0, [ox0, oy0, ox0 - e, oy0 - e, ox0 - e, oy1 + e, ox0, oy1]); fade2(ox1, 0, ox1 + e, 0, [ox1, oy0, ox1 + e, oy0 - e, ox1 + e, oy1 + e, ox1, oy1]);
    const doors = []; for (const id of ['A', 'B', 'C', 'D']) { const d = doorOf(id), w = id < 'C', y = (ROOMS[id].y0 + 4) * TILE, x = w ? bx : X1, ww = C + F; doors.push({ d, side: w ? 'W' : 'E', n: L.doors.indexOf(d), id });
      dRect(c, x, y, ww, 64, C1.line); for (let q = 0; q < 3; q++) { rrect(c, x + q * 16 + 0.6, y + 0.5, 14.8, 63, 2, dMix(C1.floor, C1.f3, 0.25 + (q % 2) * 0.35)); dRect(c, x + q * 16 + 0.8, y + 1, 1.2, 62, 'rgba(255,250,225,.3)'); } dMul(c, 1, () => c.fillRect(x, y, ww, 14), 0.9);
      const pX = w ? X0 - C - 3 : X1 - 3; dPost(c, 1, pX, y - 16, C + 6, 11, 6); dPost(c, 1, pX, y + 64, C + 6, 9, 4); }
    c.getImageData(0, 0, 1, 1);
    return { cv, bx, by, bw, bh, L, r, G2, doors, S2: {}, light: { cv: lc, q: Q }, blk: {}, hall: 1 };
  }
  const pr = dPaintRoom; dPaintRoom = function (L, r) { return r.hall ? paintHall(L, r) : pr(L, r); };

  // ---------- The sand ----------
  const PIT = { w: { a: 0, b: 16, x: X0, ww: 16 * TILE }, e: { a: SH.eastStart, b: SH.W, x: wx(SH.eastStart), ww: 16 * TILE } }, PH = 24 * TILE + 40;
  T.bake = {}; const sheet = {};
  function sandSheet(side) { // rippled sand, one big sheet for each pit
    if (sheet[side]) return sheet[side]; const p = PIT[side], K = 1.5, cv = canvas(p.ww * K, PH * K), c = cv.getContext('2d'), rnd = mulberry(side === 'w' ? 91 : 92); c.scale(K, K); dRect(c, 0, 0, p.ww, PH, '#f2cd85');
    for (let n = 0; n < 70; n++) lvSoft(c, rnd() * p.ww, rnd() * PH, 40 + rnd() * 50, 14 + rnd() * 16, n % 2 ? 'rgba(255,228,160,.32)' : 'rgba(196,138,78,.2)', -0.25);
    const wave = (x, y) => Math.sin(x * 0.021 + y * 0.012) * 7 + Math.sin(x * 0.05 - y * 0.02) * 3; // wind ripples: a lit crest and a cool trough, broken here and there
    for (let y = -10; y < PH + 14; y += 7.5) { let on = false; for (const [o, col, w] of [[2, 'rgba(150,92,70,.34)', 2], [0, 'rgba(255,240,190,.62)', 1.5]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); on = false; for (let x = -4; x <= p.ww + 6; x += 6) { const v = vnoise(x * 0.02 + (side === 'w' ? 0 : 40), y * 0.035, 77), Y = y + o + wave(x, y); if (v < 0.42) { on = false; continue; } if (on) c.lineTo(x, Y); else c.moveTo(x, Y); on = true; } c.stroke(); } }
    for (let n = 0; n < 420; n++) { const x = rnd() * p.ww, y = rnd() * PH; circ(c, x, y, 0.5 + rnd() * 0.7, n % 3 ? 'rgba(140,86,56,.45)' : 'rgba(255,252,226,.9)'); }
    return (sheet[side] = cv);
  }
  /** Everything the sand covers at height s, as drawn. */
  function sandPath(c, side, s) { const p = PIT[side]; c.beginPath(); for (let iy = 0; iy < 24; iy++) { for (let ix = p.a; ix < p.b; ix++) { const h = topOf(ix, iy), ch = chAt(ix, iy), st = stair(ch); if (ch === 'p' || (h >= s && !st)) continue; const y = scr(iy, s);
    if (st) { for (let k = 0; k < 8; k++) { const sx = wx(ix < 20 ? 13 : 25) + k * 12, sh = (ix < 20 ? k + 1 : 8 - k) * 0.25; if (sh < s && sx >= wx(ix) - 0.1 - 11 && sx < wx(ix) + TILE) c.rect(Math.max(sx, wx(ix)), y, Math.min(sx + 12, wx(ix) + TILE) - Math.max(sx, wx(ix)) + 0.4, TILE + 0.5); } continue; }
    const hs = topOf(ix, iy + 1), end = hs > s && !stair(chAt(ix, iy + 1)) ? Math.min(y + TILE, scr(iy + 1, hs)) : y + TILE + 0.5; if (end > y) c.rect(wx(ix) - 0.2, y, TILE + 0.6, end - y); } } }
  function drifts(c, side, s) { // where stone lies level with the sand, the sand has blown a little way over its edge
    const p = PIT[side], el = (x, y, a, b) => { c.moveTo(x + a, y); c.ellipse(x, y, a, b, 0, 0, TAU); };
    for (let iy = 0; iy < 24; iy++) for (let ix = p.a; ix < p.b; ix++) { if (chAt(ix, iy) === 'p' || stair(chAt(ix, iy)) || topOf(ix, iy) !== s) continue; const x = wx(ix), y = scr(iy, s); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = chAt(ix + dx, iy + dy); if (q === '' || q === 'p' || stair(q) || topOf(ix + dx, iy + dy) >= s) continue;
      for (let k = 0; k < 4; k++) { const u = 3 + k * 8.6, h1 = hash2(ix * 9 + k, iy * 5 + dx + dy * 2, s), z = 2 + h1 * h1 * 9; if (dy) el(x + u, y + (dy > 0 ? 32 : 0), 6 + h1 * 4, z * 0.8); else el(x + (dx > 0 ? 32 : 0), y + u, z, 6 + h1 * 3); } } }
  }
  function bake(side, V) { // the sand lying still: painted once for each height, with drifts and shade along the stone
    const b = T.bake[side], s = cur()[side]; if (b && b.s === s && b.V === V) return b; const p = PIT[side], K = 1.5, cv = b ? b.cv : canvas(p.ww * K, (PH + 40) * K), c = cv.getContext('2d'), oy = Y0 - 6; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(K, 0, 0, K, -p.x * K, -oy * K);
    c.save(); sandPath(c, side, s); drifts(c, side, s); c.clip(); c.drawImage(sandSheet(side), p.x, Y0 - 4 + (2 - s) * 16, p.ww, PH); const rnd = mulberry(s * 31 + 5);
    for (let iy = 0; iy < 24; iy++) for (let ix = p.a; ix < p.b; ix++) { const h = topOf(ix, iy), ch = chAt(ix, iy); if (ch === 'p' || h >= s || stair(ch)) continue; const x = wx(ix), y = scr(iy, s), up2 = (a, b2) => { const q = chAt(a, b2); if (stair(q)) return -1; return (q === '' ? 3.4 : topOf(a, b2)) - s; }, w = up2(ix - 1, iy), n = up2(ix, iy - 1), e = up2(ix + 1, iy), so = up2(ix, iy + 1);
      if (w > 0.2) { dRect(c, x, y, 6 + w * 10, TILE + 1, dGrad(c, x, 0, x + 6 + w * 10, 0, [[0, 'rgba(96,48,66,.5)'], [1, 'rgba(96,48,66,0)']])); lvSoft(c, x, y + rnd() * 30, 5, 12, 'rgba(255,232,172,.7)'); }
      if (n > 0.2) { dRect(c, x, y, TILE + 0.5, 8 + Math.min(n, 2.4) * 8, dGrad(c, 0, y, 0, y + 8 + Math.min(n, 2.4) * 8, [[0, 'rgba(96,48,66,.5)'], [1, 'rgba(96,48,66,0)']])); lvSoft(c, x + rnd() * 30, y + 1, 13 + rnd() * 8, 3.4, 'rgba(255,230,168,.95)'); dRect(c, x, y, TILE + 0.5, 1.2, 'rgba(120,66,50,.55)'); }
      if (n === 0 || w === 0 || e === 0 || so === 0) { for (const [a, b2, q] of [[w, 0, 0], [e, 1, 0], [n, 2, 0], [so, 3, 0]]) if (a === 0) { const [mx, my] = [[x, y + 16], [x + 32, y + 16], [x + 16, y], [x + 16, y + 32]][b2]; lvSoft(c, mx, my, b2 < 2 ? 5 : 17, b2 < 2 ? 17 : 4, 'rgba(255,226,166,.3)'); } }
      if (e > 0.2) dRect(c, x + TILE - 7, y, 7.5, TILE + 1, dGrad(c, x + TILE - 7, 0, x + TILE, 0, [[0, 'rgba(96,48,66,0)'], [1, 'rgba(96,48,66,.3)']])); }
    if (side === 'e' && s === 2 && !cur().plug) { const [x, y] = [wx(32), wy(9)]; lvSoft(c, x + 6, y + 5, 26, 14, 'rgba(120,66,60,.35)'); lvSoft(c, x - 4, y - 4, 24, 11, 'rgba(255,240,196,.45)'); } // the clay below leaves a dimple
    c.globalCompositeOperation = 'multiply'; c.drawImage(V.light.cv, V.bx, V.by, V.bw, V.bh); c.restore();
    return (T.bake[side] = { cv, s, V, x: p.x, y: oy, w: p.ww, h: PH + 40 });
  }
  function drawSand(c, V, side, t) {
    const p = PIT[side], a = T.anim && T.anim.side === side && Game.time < T.anim.t0 + T.anim.dur ? T.anim : null, s = level(side); if (view0.x1 < p.x - 20 || view0.x0 > p.x + p.ww + 20) return;
    if (!a) { if (s > 0) { const b = bake(side, V); c.drawImage(b.cv, b.x, b.y, b.w, b.h); } return; }
    if (s > 0.01) {
      c.save(); sandPath(c, side, s); c.clip(); c.drawImage(sandSheet(side), p.x, Y0 - 4 + (2 - s) * 16, p.ww, PH); c.globalCompositeOperation = 'multiply'; c.drawImage(V.light.cv, V.bx, V.by, V.bw, V.bh); c.globalCompositeOperation = 'source-over';
      for (const [q, r2] of runsN(side)) { const y = scr(r2, s); dRect(c, wx(q[0]), y, (q[1] - q[0]) * TILE, 16, dGrad(c, 0, y, 0, y + 16, [[0, 'rgba(96,48,66,.45)'], [1, 'rgba(96,48,66,0)']])); dRect(c, wx(q[0]), y, (q[1] - q[0]) * TILE, 2, 'rgba(255,240,196,.8)'); }
      if (a.to < a.from) { const [dx, dy] = [wx(DRAIN[side][0]), scr(DRAIN[side][1], s)]; for (let k = 0; k < 7; k++) { const u = 1 - ((t * 0.9 + k / 7) % 1), q = 12 + u * 120; c.strokeStyle = k % 2 ? 'rgba(140,84,60,' + 0.5 * (1 - u) + ')' : 'rgba(255,240,196,' + 0.7 * (1 - u) + ')'; c.lineWidth = 2 + u * 2; c.beginPath(); c.ellipse(dx, dy, q, q * 0.62, 0, t * 5 + k, t * 5 + k + 4.2); c.stroke(); } ell(c, dx, dy, 15, 9, '#6b3c2c'); ell(c, dx, dy + 1, 10, 6, '#2a1212'); } // it runs away down the drain
      c.restore();
    }
    if (a.to > a.from) for (const ix of SPOUT[side]) stream(c, wx(ix), Y0 - 7, scr(0, s) + 16, 9, t);
    if (Math.random() < 0.7) { const rise = a.to > a.from, ix = rise ? SPOUT[side][Math.random() < 0.5 ? 0 : 1] : DRAIN[side][0], x = wx(ix) + rand(-18, 18), y = scr(rise ? 0 : DRAIN[side][1], s) + 16 + rand(-6, 8); parts.push({ x, y, vx: rand(-40, 40), vy: rand(-46, -8), life: 0.6, max: 0.7, color: 'rgba(246,218,158,.7)', size: rand(3, 7), raw: 1 }); }
    if (Game.time > a.t0 && Game.time < a.t0 + a.dur) shake(1.6);
  }
  const runsN = (side) => (runsN[side] = runsN[side] || (() => { const o = [], p = PIT[side]; for (let iy = 0; iy < 24; iy++) for (const q of runs(iy, (x, y) => x >= p.a && x < p.b && topOf(x, y) <= 0 && !stair(chAt(x, y)) && (y === 0 || topOf(x, y - 1) > 1.9))) o.push([q, iy]); return o; })());
  function stream(c, x, y0, y1, w, t) { // sand falling from a carved mouth
    c.fillStyle = dGrad(c, x - w, 0, x + w, 0, [[0, '#f6dda0'], [0.4, '#e8bf74'], [1, '#a8693e']]); c.beginPath(); c.moveTo(x - w * 0.55, y0); c.lineTo(x + w * 0.55, y0); c.lineTo(x + w, y1); c.lineTo(x - w, y1); c.fill();
    for (let k = 0; k < 6; k++) { const u = (t * 2.4 + k * 0.37) % 1, xx = x + ((k * 0.618) % 1 - 0.5) * w * 1.5; line(c, xx, lerp(y0, y1, u), xx, lerp(y0, y1, Math.min(1, u + 0.22)), k % 2 ? 'rgba(255,248,214,.8)' : 'rgba(150,92,56,.55)', 1.5); }
    lvSoft(c, x + 3, y1 + 3, w * 2.6, w * 0.9, 'rgba(120,66,50,.4)'); lvSoft(c, x, y1, w * 2.3, w * 0.9, 'rgba(255,228,164,.95)');
  }

  // ---------- Things ----------
  const SPR = {}; const spr = (k, w, h, ax, ay, fn) => SPR[k] || (SPR[k] = (() => { const cv = canvas(w * 2, h * 2), c = cv.getContext('2d'); c.scale(2, 2); c.translate(ax, ay); fn(c, mulberry(strHash(k))); return { cv, w, h, ax, ay }; })());
  const put = (c, s, x, y) => c.drawImage(s.cv, x - s.ax, y - s.ay, s.w, s.h);
  const bs = buildSprites; buildSprites = function () { for (const k in SPR) delete SPR[k]; delete sheet.w; delete sheet.e; T.bake = {}; bs(); };
  const rockSpr = () => spr('rock', 48, 48, 24, 36, (c, rnd) => { // a ball of banded sandstone, chipped, with a carved ring
    circ(c, 0.8, -13, 16.6, '#4a2a26'); const g = c.createRadialGradient(-6, -21, 2, 0, -13, 18); g.addColorStop(0, '#fff0c8'); g.addColorStop(0.35, '#e6b878'); g.addColorStop(0.75, '#b9794a'); g.addColorStop(1, '#6b3f3c'); c.fillStyle = g; c.beginPath(); c.arc(0, -13.4, 15.8, 0, TAU); c.fill(); c.save(); c.beginPath(); c.arc(0, -13.4, 15.8, 0, TAU); c.clip();
    for (const [y, a] of [[-22, 0.3], [-9, 0.45], [-3, 0.4]]) { c.strokeStyle = 'rgba(110,56,46,' + a + ')'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-18, y); c.quadraticCurveTo(0, y + 7, 18, y - 1); c.stroke(); c.strokeStyle = 'rgba(255,240,200,.4)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-18, y + 1.8); c.quadraticCurveTo(0, y + 8.8, 18, y + 0.8); c.stroke(); }
    c.strokeStyle = '#3f8f8c'; c.lineWidth = 3; c.beginPath(); c.ellipse(-1, -15, 7, 7.6, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(200,250,240,.6)'; c.lineWidth = 0.9; c.beginPath(); c.ellipse(-1.4, -15.6, 7.8, 8.4, 0, 2.6, 4.6); c.stroke(); circ(c, -1, -15, 2.4, '#f0c86a');
    for (let k = 0; k < 7; k++) { const x = (rnd() - 0.5) * 26, y = -13 + (rnd() - 0.5) * 26; poly(c, [x, y, x + 3, y - 1.6, x + 4, y + 1.6, x + 1, y + 2.4], 'rgba(84,42,40,.35)'); } c.restore(); });
  const colSpr = (v) => spr('col' + v, 56, 110, 28, 96, (c, rnd) => { // a standing column, broken off at a different height each time: foot at 0, 32 below the causeway
    const top = [-72, -64, -80][v], w = 14.5; dTube(c, -20, -8, 40, 12, 3, '#c99a64'); dRect(c, -20, -8, 40, 2, '#f2d29a'); dTube(c, -17.5, -14, 35, 7, 2, '#dcb07a'); dRect(c, -17.5, -14, 35, 1.6, '#fff0c4');
    dRect(c, -w, top, w * 2, -13 - top, dGrad(c, -w, 0, w, 0, [[0, '#d9a868'], [0.22, '#f6d9a2'], [0.5, '#d9a566'], [0.8, '#97603f'], [1, '#5e3734']])); for (let k = -2; k <= 2; k++) { dRect(c, k * 5.6 - 0.8, top + 4, 1.5, -20 - top, 'rgba(96,48,40,.35)'); dRect(c, k * 5.6 + 0.7, top + 4, 0.9, -20 - top, 'rgba(255,240,200,.3)'); }
    for (let y = -34; y > top + 6; y -= 20) { dRect(c, -w, y, w * 2, 1.6, 'rgba(84,40,36,.6)'); dRect(c, -w, y + 1.6, w * 2, 1.2, 'rgba(255,244,210,.4)'); } dRect(c, -w, -46, w * 2, 7, '#3f8f8c'); dRect(c, -w, -46, w * 2, 1.4, '#a8e6da'); for (let k = -1; k <= 1; k++) poly(c, [k * 9 - 3.4, -40, k * 9, -45, k * 9 + 3.4, -40], '#f0c86a'); dRect(c, 3, -46, w - 3, 7, 'rgba(40,16,50,.35)');
    ell(c, 0, top, w, 6, '#7a4a38'); ell(c, -0.6, top - 0.8, w - 0.8, 5.2, '#f4d8a2'); poly(c, [-w, top, -8, top - 6 - rnd() * 4, -2, top - 1, 4, top - 8 - rnd() * 3, 9, top - 1, w, top, 6, top + 4, -6, top + 4], '#e6c088'); poly(c, [4, top - 8, 9, top - 1, w, top, 6, top + 4, 2, top], '#a8704c'); line(c, -5, top + 6, -2, top + 24, 'rgba(70,30,30,.6)', 1.4); });
  const pilSpr = () => spr('pil', 64, 180, 32, 168, (c, rnd) => { // the ninth pillar: whole, tall, and cracked right round its foot
    dTube(c, -22, -9, 44, 14, 3, '#c99a64'); dRect(c, -22, -9, 44, 2, '#f6dcaa'); dRect(c, -16, -146, 32, 138, dGrad(c, -16, 0, 16, 0, [[0, '#d9a868'], [0.22, '#fae0ac'], [0.5, '#dca969'], [0.8, '#97603f'], [1, '#5e3734']]));
    for (let k = -2; k <= 2; k++) { dRect(c, k * 6 - 0.8, -140, 1.5, 112, 'rgba(96,48,40,.35)'); dRect(c, k * 6 + 0.7, -140, 0.9, 112, 'rgba(255,240,200,.3)'); } for (const y of [-118, -90, -62]) { dRect(c, -16, y, 32, 1.6, 'rgba(84,40,36,.6)'); dRect(c, -16, y + 1.6, 32, 1.2, 'rgba(255,244,210,.4)'); }
    for (const y of [-132, -40]) { dRect(c, -16, y, 32, 9, '#3f8f8c'); dRect(c, -16, y, 32, 1.4, '#a8e6da'); for (let k = -1; k <= 1; k++) poly(c, [k * 10 - 4, y + 8, k * 10, y + 2, k * 10 + 4, y + 8], '#f0c86a'); dRect(c, 3, y, 13, 9, 'rgba(40,16,50,.35)'); }
    dTube(c, -21, -156, 42, 12, 3, '#dcb07a'); dRect(c, -21, -156, 42, 2, '#fff0c4'); ell(c, 0, -156, 21, 6, '#f6dcaa'); ell(c, 0, -155.4, 16, 4, '#e0b478');
    let px = -17, py = -18; for (let k = 1; k <= 9; k++) { const nx = -17 + k * 3.8, ny = -18 + (k % 2 ? -7 : 5) + rnd() * 3; line(c, px + 0.6, py + 1.6, nx + 0.6, ny + 1.6, 'rgba(255,236,190,.8)', 1.3); line(c, px, py, nx, ny, '#2c120e', 3.2); if (k % 3 === 1) line(c, nx, ny, nx + (rnd() - 0.5) * 10, ny - 14 - rnd() * 12, '#2c120e', 1.8); px = nx; py = ny; }
    for (let k = 0; k < 6; k++) dRock(c, -22 + k * 8 + rnd() * 5, 5 + rnd() * 4, 2.4 + rnd() * 2.6, '#c08a52', rnd); });
  const lieSpr = () => spr('lie', 64, 200, 32, 188, (c, rnd) => { // the same pillar lying across the gap: a bridge of drums, worn flat on top
    dRect(c, -10, -176, 34, 176, 'rgba(20,8,14,.4)'); const D = [[0, 32], [-34, 33], [-69, 34], [-105, 35], [-142, 30]]; D.forEach(([y, l], k) => { const j = [0, 1.6, -1.4, 1, -0.6][k]; rrect(c, -17 + j, y - l, 35, l - 1, 3, '#4a2824'); rrect(c, -17 + j, y - l, 34, l - 2, 3, '#d9a566'); dRect(c, -16 + j, y - l + 1, 32, l - 4, dGrad(c, -16, 0, 17, 0, [[0, '#c08a56'], [0.2, '#ffe8b8'], [0.55, '#e6ba7e'], [0.85, '#a06a46'], [1, '#6b4038']])); for (let q = -2; q <= 2; q++) dRect(c, q * 6 + j, y - l + 3, 1.2, l - 8, 'rgba(96,48,40,.25)'); dRect(c, -16 + j, y - l + 1, 32, 1.6, 'rgba(255,246,216,.8)'); if (k === 1 || k === 4) { dRect(c, -16 + j, y - l + 12, 32, 8, '#3f8f8c'); dRect(c, -16 + j, y - l + 12, 32, 1.3, '#a8e6da'); for (let q = -1; q <= 1; q++) poly(c, [q * 10 - 4 + j, y - l + 19, q * 10 + j, y - l + 14, q * 10 + 4 + j, y - l + 19], '#f0c86a'); } });
    for (let k = 0; k < 12; k++) dRock(c, (k % 2 ? 19 : -20) + (rnd() - 0.5) * 7, k < 7 ? -2 + rnd() * 8 : -164 - rnd() * 8, 2.6 + rnd() * 3, '#c08a52', rnd); });
  const crustSpr = () => spr('crust', 84, 60, 42, 30, (c, rnd) => { // baked clay over the drain: plates that have curled and split
    ell(c, 2, 3, 33, 21, 'rgba(110,56,44,.45)'); ell(c, 0, 0, 32, 20, '#7c4630'); const P2 = []; for (let k = 0; k < 7; k++) P2.push([Math.cos(k * TAU / 7 + 0.3), Math.sin(k * TAU / 7 + 0.3)]);
    P2.forEach(([a, b], k) => { const [a2, b2] = P2[(k + 1) % 7], col = dMix('#c58a5a', '#a4663e', rnd()); for (const [i0, i1] of [[0.36, 0.95], [0, 0.3]]) { const pt = [a * 31 * i0 + a2 * 1.5, b * 19 * i0 + 1, a * 31 * i1, b * 19 * i1, (a + a2) * 16.4 * i1, (b + b2) * 10 * i1, a2 * 31 * i1 - 1.4, b2 * 19 * i1, a2 * 31 * i0, b2 * 19 * i0 + 1]; poly(c, pt.map((v, q) => v + (q % 2 ? 1.8 : 1)), '#3a1a14'); poly(c, pt, col); line(c, pt[0], pt[1], pt[2], pt[3], 'rgba(255,230,180,.6)', 1.1); } });
    let a = 0; for (let k = 0; k < 14; k++) { a = k * TAU / 14; if (k % 3) dRock(c, Math.cos(a) * 34, Math.sin(a) * 22, 1.8 + rnd() * 2, '#b87a4c', rnd); } });
  const holeSpr = () => spr('hole', 92, 70, 46, 35, (c, rnd) => { ell(c, 2, 2, 38, 25, 'rgba(' + INK + ',.5)'); ell(c, 0, 0, 37, 24, '#8a5a34'); ell(c, -0.6, -1, 36, 23, '#d9a650'); ell(c, 0, 0, 31.5, 19.4, '#4a2820'); ell(c, 0.6, 2.4, 30, 17, '#120709'); c.save(); c.beginPath(); c.ellipse(0, 0, 31.5, 19.4, 0, 0, TAU); c.clip(); for (let k = 0; k < 5; k++) { c.strokeStyle = 'rgba(214,150,90,' + (0.35 - k * 0.07) + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(0.4, 1 + k * 3, 31 - k * 3, 19 - k * 2, 0, 3.3, 6.1); c.stroke(); } c.restore(); for (let k = 0; k < 9; k++) { const a = k * 0.7; dRock(c, Math.cos(a) * 39, Math.sin(a) * 25, 2.4 + rnd() * 3, '#a4663e', rnd); } });
  const gateCv = () => spr('gate', 7 * TILE + 24, 116, 12, 106, (c, rnd) => { // a wall across the causeway with one arch in it. x 0 is its west end, y 0 its foot
    const w = 7 * TILE, H = 46; dFace(c, 1, 0, w, 0, H, rnd); dCap(c, 1, -2, -H - 13, w + 4, 13, rnd); dRect(c, -2, -H - 13, w + 4, 2, C1.capHi); dRect(c, -2, -H - 1.6, w + 4, 2.4, C1.capHi); dRect(c, 0, -H + 1, w, 2, 'rgba(' + INK + ',.5)');
    for (const x of [30, w - 30]) { rrect(c, x - 13, -27, 26, 20, 2, '#7e4c2a'); rrect(c, x - 11.5, -25.5, 23, 17, 2, '#c08a52'); circ(c, x, -17, 5.4, '#4fb3ad'); circ(c, x, -17, 2.6, '#f4d480'); }
    c.save(); dArch(c, w / 2, 0, 42, H - 3); c.clip(); c.clearRect(0, -H - 20, w, H + 21); c.restore(); dArchFrame(c, 1, w / 2, 0, 42, H - 3); });

  const drawWheel = (c, p, x, y, t) => { // a bronze wheel on a post, and beside it a glass with the sand of its pit in it
    const s = level(p.side), k = p.hit && Game.time >= p.hit ? clamp((Game.time - p.hit) / 1.1, 0, 1) : 1; dPedestal(c, x, y + 4, 17, 9, dDk(C1.stone, 0.12)); dTube(c, x - 4, y - 24, 8, 22, 2, '#8d97a8');
    c.save(); c.translate(x, y - 23); c.rotate((p.dir || 1) * ease(k) * 2.094 + 0.3); for (const [o, cc, w] of [[1.6, 'rgba(14,10,24,.55)', 6], [0, '#c08a34', 5], [-1.2, '#ffe09a', 1.5]]) { c.strokeStyle = cc; c.lineWidth = w; c.beginPath(); c.arc(0, o, 14, 0, TAU); c.stroke(); } for (let n = 0; n < 6; n++) { const a = n * 1.047; line(c, 0, 0, Math.cos(a) * 17, Math.sin(a) * 17, '#a8742a', 3.4); circ(c, Math.cos(a) * 18, Math.sin(a) * 18, 2.6, '#ffd27a'); } c.restore(); dBall(c, x, y - 23, 5, 5, '#4fb3ad');
    const gx = x + (p.side === 'w' ? -1 : 1) * 25, gy = y - 2; dShadow(c, gx, gy, 8, 7); dRect(c, gx - 7, gy - 33, 14, 33, '#5a3a24'); dRect(c, gx - 7, gy - 33, 14, 2, '#ffe09a'); dRect(c, gx - 7, gy - 3, 14, 3, '#c08a34'); dRect(c, gx - 4.4, gy - 30, 8.8, 26, '#1f3a48'); const fh = 2 + s * 11; dRect(c, gx - 4.4, gy - 4 - fh, 8.8, fh, dGrad(c, gx - 4, 0, gx + 4, 0, [[0, '#ffe7ac'], [1, '#c98f4e']])); dRect(c, gx - 4.4, gy - 4 - fh, 8.8, 1.4, '#fff6d6'); for (const m of [0, 1, 2]) dRect(c, gx - 7, gy - 6 - m * 11, 4, 1.8, '#7fe0d4'); dRect(c, gx - 3.4, gy - 29, 1.4, 24, 'rgba(255,255,255,.55)'); };
  const drawLever = (c, p, x, y, t) => { const on = S.flags.dd1_40, k = on && p.hit ? clamp((Game.time - p.hit) / 0.3, 0, 1) : on ? 1 : 0; dPedestal(c, x, y + 2, 13, 9, '#7f8aa0'); rrect(c, x - 9, y - 10, 18, 5, 2, '#1c2030'); c.save(); c.translate(x, y - 7); c.rotate(lerp(-0.6, 0.75, k)); dRect(c, -2.4, -23, 4.8, 23, dGrad(c, -2.4, 0, 2.4, 0, [[0, '#eef2fa'], [0.5, '#98a2b8'], [1, '#434a5e']])); dBall(c, 0, -25, 6.6, 6.6, on ? '#6fc94f' : '#e23b3b'); c.restore(); };
  const drawBomb = (c, b, t) => { const y = b.y, x = b.x; dShadow(c, x, y, 8, 6); dBall(c, x, y - 7, 8, 7.4, '#c9503a'); dRect(c, x - 7.6, y - 9, 15.2, 2.4, '#7a2c26'); line(c, x, y - 14, x + 5, y - 18, '#3a2a2a', 2); const f = b.p.fuse, q = f < 0.7 ? Math.sin(t * 40) > 0 : Math.sin(t * 14) > 0; circ(c, x + 5, y - 18, q ? 5 : 3, 'rgba(255,180,74,.6)'); circ(c, x + 5, y - 18, 2, '#fff4bc'); };
  const drawGate = (c, p, x, y, t) => { const d = doorOf('G'), n = HL.doors.indexOf(d), sh = dShut(HL, { d, n }), yb = wy(14); if (sh.k > 0.01) { c.save(); dArch(c, x, yb, 42, 43); c.clip(); dLeaf(c, HL, d, 'k', x, yb - (1 - sh.k) * 47, 42, 43, t); c.restore(); } put(c, gateCv(), wx(17), yb); };
  const drawPillar = (c, p, x, y, t) => { if (cur().pil && !(T.fall && t < T.fall + 0.95)) return; const u = T.fall && cur().pil ? clamp((t - T.fall) / 0.95, 0, 1) : 0, s = pilSpr(), k = 1 + Math.sin(u * u * Math.PI) * 0.36, fz = p.fuse > 0 ? Math.sin(t * 50) * 0.5 : 0; lvSoft(c, x + 14, y + 6, 34, 12, 'rgba(50,22,50,.45)', 0.4); c.save(); c.translate(x + fz + Math.sin(u * 9) * 1.5 * u, y); c.scale(1, k); put(c, s, 0, 0); c.restore(); };
  const drawRock = (c, p, x, y, t) => { const side = p.side, q = cur(), m = T.push[side], lie = side === 'w' && q.plate; if (lie && t < T.plateT) y -= 0; dShadow(c, x, y - 1, 15, 11); c.save(); c.translate(x, y - (lie ? -2 : 0)); if (Math.abs(m[0]) + Math.abs(m[1]) > 1) { c.translate(0, -13.4); c.rotate(-m[0] * 0.05); c.translate(0, 13.4); } put(c, rockSpr(), 0, 0); c.restore(); };

  // ---------- Putting it together ----------
  const view0 = { x0: 0, x1: 1e9, y0: 0, y1: 1e9 };
  const ds0 = dDrawDoorSide, rowOf = {}; dDrawDoorSide = function (c, V, o, t, k, kind, through) {
    if (!V.hall) return ds0(c, V, o, t, k, kind, through); const side = o.id < 'C' ? 'w' : 'e', V2 = rowOf[o.id] && rowOf[o.id].V === V ? rowOf[o.id].p : (rowOf[o.id] = { V, p: Object.assign({}, V, { r: { y0: ROOMS[o.id].y0 } }) }).p, bury = clamp(level(side) - SH.doors[o.id].h, 0, 1);
    if (bury > 0.01) { ds0(c, V2, o, t, k, kind, false); return ds0(c, V2, o, t, bury, 'sand', false); } return ds0(c, V2, o, t, k, kind, through);
  };
  const lv0 = dLive; dLive = function (c, V, t) {
    if (!V.hall) return lv0(c, V, t); const q = cur();
    { const [px, py] = [wx(SH.plate[0]), wy(SH.plate[1]) + 32], dn = q.plate ? 1 : 0; rrect(c, px + 3, py + 2 + dn * 2, 26, 26, 3, '#5a3a2c'); rrect(c, px + 3, py + 1 + dn * 2, 26, 24 + dn, 3, dn ? '#a8815a' : '#dcb684'); dRect(c, px + 4, py + 1.6 + dn * 2, 24, 1.5, '#fff0c4'); c.strokeStyle = dn ? '#5fd0c4' : '#3f8f8c'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(px + 16, py + 13.5 + dn * 2, 8, 7, 0, 0, TAU); c.stroke(); circ(c, px + 16, py + 13.5 + dn * 2, 2.4, '#f0c86a'); }
    if (q.fill >= 0) { const x = wx(35.5), y = wy(q.fill) + 32, u = T.fillT ? clamp((t - T.fillT) / 0.4, 0, 1) : 1; c.save(); c.beginPath(); c.rect(wx(35) - 34 * (1 - u), y - 40 * (1 - u), 32 + 34 * (1 - u), 32.5 + 40 * (1 - u)); c.clip(); put(c, rockSpr(), x - 32 * (1 - u), y + 28 + u * 3); if (u >= 1) { for (const [a, b, r2] of [[-13, 5, 6], [13, 7, 6], [-12, 27, 6], [12, 28, 6]]) dBall(c, x + a, y + b, r2, r2 * 0.8, '#b98a5a'); lvSoft(c, x, y + 30, 16, 5, 'rgba(230,190,120,.9)'); } c.restore(); }
    if (q.plug) put(c, holeSpr(), wx(32), wy(9) + 32);
    drawSand(c, V, 'w', t); drawSand(c, V, 'e', t);
    if (!q.plug && level('e') < 1.5) put(c, crustSpr(), wx(32), wy(9) + 16);
    if (q.pil && !(T.fall && t < T.fall + 0.95)) put(c, lieSpr(), wx(20.5), wy(9) - 4);
    // a thread of sand always runs from the carved mouths
    for (const s of ['w', 'e']) for (const ix of SPOUT[s]) { const x = wx(ix), y1 = scr(0, level(s)) + 15; if (x < view0.x0 - 30 || x > view0.x1 + 30) continue; dRect(c, x - 1.1, Y0 - 7, 2.2, y1 - Y0 + 7, 'rgba(246,216,150,.85)'); for (let k = 0; k < 3; k++) { const u = (t * 1.7 + k / 3) % 1; dRect(c, x - 1.1, lerp(Y0 - 7, y1 - 5, u), 1.4, 5, 'rgba(255,250,224,.95)'); } ell(c, x + 1, y1 + 1.4, 11, 4, 'rgba(130,74,50,.4)'); ell(c, x, y1, 10, 3.6, '#f0cc88'); ell(c, x - 2, y1 - 1, 5, 1.6, '#fff0c0'); }
    TORCH.forEach((ix, n) => { const x = wx(ix); if (x > view0.x0 - 90 && x < view0.x1 + 90) dTorch(c, 1, x, Y0 - 16, t + n * 3.7); });
  };
  const dv = dView; dView = function () { const v = dv(); if (v && v.L === HL && v.q === v.r) { v.q = null; v.dir = ''; } return v; };
  const da = dAhead; let aheadT = 0; dAhead = function () { // the room behind the nearest doorway, painted before you get there
    const v = DS.now; if (!v || v.L !== HL) return da(); if (v.q || Game.time < aheadT || Game.cine) return; aheadT = Game.time + 0.35;
    if (!v.r.hall) { if (!DS.rooms.has('1H')) setTimeout(() => dRoomCv(HL, ROOMS.H), 0); return; } dRoomCv(HL, ROOMS.H); // keeps the hall the last to be thrown away
    for (const id of ['A', 'B', 'C', 'D']) { const q = SH.doors[id]; if (dist(P.x, P.y, wx(q.ix), wy(q.iy[1])) < 9 * TILE && !DS.rooms.has('1' + id)) { setTimeout(() => dRoomCv(HL, ROOMS[id]), 0); return; } }
    if (S.bk && S.bk[1] && P.y < wy(12) && !(DS.arena && DS.arena.i === 1)) setTimeout(() => dArenaCv(HL), 0);
  };
  const p2 = dPost2; dPost2 = function (c, x0, y0, vw, vh, t) {
    const v = DS.now; if (!v || v.L !== HL || !v.main) return p2(c, x0, y0, vw, vh, t); const A = v.main, Q = v.other;
    for (const V of [A, Q]) if (V) dBlit(c, V, V === A && Q ? A.G2.X0 - 16 : V.bx, V.G2.Y1, V === Q ? Q.G2.X1 + 16 : V.bx + V.bw, 1e6);
    c.fillStyle = C1.void; { let t0 = 1e9, t1 = 0; for (const V of [A, Q]) if (V) { t0 = Math.min(t0, V.by); t1 = Math.max(t1, V.by + V.bh); } if (t0 > y0) c.fillRect(x0 - 2, y0 - 2, vw + 4, t0 - y0 + 2.6); if (t1 < y0 + vh) c.fillRect(x0 - 2, t1 - 0.6, vw + 4, y0 + vh - t1 + 4); }
    if (Q && v.a > 0) { const m = A.G2.X0 - 16; c.fillStyle = C1.void; c.globalAlpha = v.a * v.a * (3 - 2 * v.a); if (v.hid === Q.r) c.fillRect(Q.bx - 4, y0 - 2, m - Q.bx + 4, vh + 4); else c.fillRect(m, y0 - 2, A.bx + A.bw - m + 4, vh + 4); c.globalAlpha = 1; }
  };
  /** Stone that stands in front of somebody lower down: the strip of it that hides their feet, drawn again after them. */
  function cover() {
    const out = [], had = new Set(), who = [P].concat(creatures.filter((e) => !e.dead && inHall(e.x, e.y) && Math.abs(e.x - Game.cam.x) < 700 && Math.abs(e.y - Game.cam.y) < 700));
    for (const e of who) { if (!inHall(e.x, e.y)) continue; const ix = Math.floor(e.x / TILE) - HX, iy = Math.floor(e.y / TILE) - HY, a = 2 - offAt(e.x, e.y) / 16; if (a > 1.6) continue;
      for (let d = -1; d <= 1; d++) { const h = topOf(ix + d, iy + 1); if (h === 9 || h - a < 0.4 || stair(chAt(ix + d, iy + 1)) || had.has((ix + d) + ',' + iy)) continue; had.add((ix + d) + ',' + iy); out.push({ kind: 'sandcover', id: 'sandcover', r: 0, x: wx(ix + d) + 16, y: wy(iy + 1) + 0.2, sx: wx(ix + d), sy: scr(iy + 1, h), sh: (h - a) * 16 }); } }
    return out;
  }
  const HALLP = {
    sandcover(c, p) { const V = DS.now && (DS.now.main && DS.now.main.hall ? DS.now.main : DS.now.other); if (V && V.hall) dBlit(c, V, p.sx, p.sy, p.sx + TILE, p.sy + p.sh); },
    sandwheel: drawWheel, sandlever: drawLever, sandgate: drawGate, sandpillar: drawPillar, sandrock: drawRock, sandplug() {}, sandcol(c, p, x, y) { put(c, colSpr(p.v), x, y); }, chest: dChest, sign: dSign,
  };
  const dp = drawProp; drawProp = function (c, p) {
    const f = HALLP[p.kind]; if (!f || !inHall(p.x, p.y - 0.5)) return dp(c, p); if (!DS.now || !dSeen(p)) return; const t = Game.time, ix = Math.floor(p.x / TILE) - HX, iy = Math.floor((p.y - 0.5) / TILE) - HY;
    if (p.kind === 'sandcover' || p.kind === 'sandgate') return f(c, p, p.x, p.y, t);
    if (p.kind === 'sandrock' && p.gone2) return;
    const h = p.kind === 'sandcol' || p.kind === 'sandrock' ? 0 : p.hz === undefined ? 2 : p.hz, s = ix < 16 ? level('w') : ix >= 25 ? level('e') : 0, off = (2 - h) * 16, deep = Math.max(0, s - h) * 16;
    c.save(); c.translate(0, off); if (deep > 0.5) { const tall = p.kind === 'sandcol' ? 120 : p.kind === 'sandrock' ? 29 : p.kind === 'chest' ? (S.opened[p.id] ? 14 : 24) : 44; if (deep >= tall) { c.restore(); return; } c.beginPath(); c.rect(p.x - 60, p.y - 200, 120, 200 - deep + 1); c.clip(); }
    f(c, p, p.x, p.y, t); c.restore();
    if (deep > 0.5) { const y = p.y + off - deep, w = p.kind === 'sandcol' ? 20 : p.kind === 'sandlever' ? 6 : 14; ell(c, p.x + 3, y + 2.4, w * 1.25, w * 0.34, 'rgba(120,66,56,.35)'); ell(c, p.x, y + 1, w * 1.2, w * 0.34, '#d6a56c'); ell(c, p.x - w * 0.3, y, w * 0.7, w * 0.2, '#ecc890'); } // the sand heaps up round whatever sticks out of it
  };
  const moved = (c, y, fn) => { c.save(); c.translate(0, y); fn(); c.restore(); }, foeZ = (e) => { const o = inHall(e.x, e.y) ? offAt(e.x, e.y) : 0; if (e.zz === undefined || e.zAt === undefined || Game.time - e.zAt > 0.3) e.zz = o; if (e.zAt !== Game.time) { e.zz += (o - e.zz) * Math.min(1, (Game.time - (e.zAt === undefined ? Game.time : e.zAt)) * 16); e.zAt = Game.time; } return e.zz; };
  const dcr = drawCreature; drawCreature = function (c, e) { if (!DS.now || !inHall(e.x, e.y)) return dcr(c, e); moved(c, foeZ(e), () => dcr(c, e)); };
  const dtg = drawTelegraph; drawTelegraph = function (c, e) { if (!DS.now || !inHall(e.x, e.y)) return dtg(c, e); moved(c, foeZ(e), () => dtg(c, e)); };
  const dpl = drawPlayer; drawPlayer = function (c) { if (!T.live) return dpl(c); let sx = 0, sy = 0; if (T.slide) { const u = clamp((Game.time - T.slide.t0) / 1.1, 0, 1); sx = (T.slide.x0 - P.x) * (1 - ease(u)); sy = (T.slide.y0 - P.y) * (1 - ease(u)); if (u >= 1) T.slide = null; } c.save(); c.translate(sx, sy + T.z); dpl(c); c.restore(); };
  const ddr = drawDrop; drawDrop = function (c, type, x, y, t) { if (!T.live || !inHall(x, y)) return ddr(c, type, x, y, t); moved(c, offAt(x, y), () => ddr(c, type, x, y, t)); };
  const dfx = drawFx; drawFx = function (c) { if (!T.live || !T.z) return dfx(c); moved(c, T.z, () => dfx(c)); };
  const dlt = drawLight; drawLight = function (x0, y0, s) { if (!T.live) return dlt(x0, y0, s); const D = BIOMES[B.L1], d0 = D.dark; if (T.frame === 'hall') D.dark = 0.1; P.y += T.z; try { dlt(x0, y0, s); } finally { P.y -= T.z; D.dark = d0; } };
  const lm = labMask; labMask = function (c, x0, y0, vw, vh) { if (T.live) for (const b of T.bombs) moved(c, (2 - b.p.hz) * 16, () => drawBomb(c, b, Game.time)); lm(c, x0, y0, vw, vh); if (T.live && DS.now && DS.now.r.hall) shaft(c, x0, y0, vw, vh); };
  let beam = null; function shaft(c, x0, y0, vw, vh) { // daylight through two holes in the roof
    if (!beam) { beam = canvas(300, 420); const k = beam.getContext('2d'); for (const [a, w, al] of [[60, 70, 0.5], [92, 26, 0.5], [40, 20, 0.35]]) { k.fillStyle = dGrad(k, 0, 0, 0, 420, [[0, 'rgba(255,232,170,' + al + ')'], [0.75, 'rgba(255,226,160,' + al * 0.4 + ')'], [1, 'rgba(255,226,160,0)']]); k.beginPath(); k.moveTo(a, 0); k.lineTo(a + w, 0); k.lineTo(a + w * 1.7 + 110, 420); k.lineTo(a + 100, 420); k.fill(); } }
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.17 + Math.sin(Game.time * 0.6) * 0.025; for (const ix of [2.6, 27]) { const x = wx(ix); if (x < x0 + vw && x + 330 > x0) c.drawImage(beam, x, Y0 - 30, 330, 480); } c.restore();
  }
  const rn = render; render = function (dt) {
    cross(); T.live = inBand(); if (!T.live) return rn(dt);
    if (LvHop.on) lvHopTick(Game.time);
    // where the boulders are drawn
    for (const p of T.rocks && T.rocks[0] && W.props.includes(T.rocks[0]) ? T.rocks : (T.rocks = W.props.filter((q) => q.kind === 'sandrock'))) { const r = rockAt(p.side), m = T.push[p.side]; p.gone2 = !r; m[0] *= Math.pow(0.00002, dt); m[1] *= Math.pow(0.00002, dt); p.x = r ? wx(r[0] + 0.5) + m[0] : wx(30); p.y = r ? wy(r[1]) + 27 + m[1] : wy(3); }
    const want = T.frame === 'hall' ? offAt(P.x, P.y) : 0; T.z = Math.abs(want - T.z) < 0.2 ? want : lerp(T.z, want, 1 - Math.exp(-dt * 16)); T.camZ = lerp(T.camZ, Game.cine && Game.cine.x ? 14 : T.z, 1 - Math.exp(-dt * 7));
    const vw = Game.vw / Game.cam.scale / 2 + 40, vh = Game.vh / Game.cam.scale / 2 + 40; view0.x0 = Game.cam.x - vw; view0.x1 = Game.cam.x + vw; view0.y0 = Game.cam.y - vh; view0.y1 = Game.cam.y + vh;
    const list = [], lift = (a) => { for (const o of a) if (!o.raw && inHall(o.x, o.y)) { const d = offAt(o.x, o.y); if (d) { o.y += d; list.push([o, d]); } } }, cy = Game.cam.y, tg = Game.target; lift(parts); lift(texts); lift(rings); lift(shots); lift(Atk.haz); // what floats over the floor floats at the floor's height
    Game.cam.y += T.camZ; if (tg && tg.hz !== undefined && tg.hz < 2) Game.target = Object.assign({}, tg, { y: tg.y + (2 - tg.hz) * 16 });
    const n = DS.blk.length; if (T.frame === 'hall') DS.blk.push(...cover()); try { rn(dt); } finally { DS.blk.length = n; Game.cam.y = cy; Game.target = tg; for (const [o, d] of list) o.y -= d; }
  };

  // the steps out are where the hall's south wall is, not a room's
  const zd = SAGA_PROP.zdoor; SAGA_PROP.zdoor = function (c, p, x, y, t) {
    if (p.lab !== 1 || p.look !== 'path') return zd(c, p, x, y, t); const yb = Y1; x = wx(20.5);
    dRect(c, x - 27, yb - 31, 54, 31, '#241c2c'); for (let k = 0; k < 4; k++) { const y0 = yb - 29 + k * 7.4; dRect(c, x - 21, y0, 42, 4.8, dMix('#a59a9a', '#fff4d2', k / 3)); dRect(c, x - 21, y0, 42, 1.2, '#fffdf0'); dRect(c, x - 21, y0 + 4.8, 42, 2.6, dMix('#4d4458', '#a08a78', k / 3)); }
    for (const s of [-1, 1]) { dRect(c, s < 0 ? x - 28 : x + 22, yb - 33, 6, 33, s < 0 ? '#d5cbc0' : '#857b86'); dRect(c, s < 0 ? x - 28 : x + 22, yb - 33, 6, 2, '#fff6e2'); }
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = dGrad(c, 0, yb - 60, 0, yb, [[0, 'rgba(255,240,190,0)'], [1, 'rgba(255,240,190,' + (0.34 + Math.sin(t * 1.4) * 0.05) + ')']]); c.beginPath(); c.moveTo(x - 23, yb); c.lineTo(x + 23, yb); c.lineTo(x + 38, yb - 60); c.lineTo(x - 14, yb - 60); c.fill(); c.restore();
  };

  // =====================================================================================================================
  // 6. The map page: a plan of the hall, with the sand as it stands
  // =====================================================================================================================
  const lmap = labMap; labMap = function (cv) {
    const L = labOf(); if (L !== HL) return lmap(cv); const k = 6, pad = 14, D = DUN[1], q = cur(); cv.width = 74 * k + pad * 2; cv.height = 28 * k + pad * 2 + 56; const c = cv.getContext('2d'), has = S.lmap && S.lmap[1], comp = S.lcomp && S.lcomp[1], seen = (S.lseen && S.lseen[1]) || {}, X = (tx) => pad + (tx - 3) * k, Y = (ty) => pad + (ty - HL.y0) * k;
    dRect(c, 0, 0, cv.width, cv.height, '#16222c');
    dRect(c, X(HX) - 3, Y(HY) - 3, SH.W * k + 6, SH.H * k + 6, '#8a6a42');
    for (let iy = 0; iy < SH.H; iy++) for (let ix = 0; ix < SH.W; ix++) { const ch = chAt(ix, iy), s = SH.sand(ix, q), h = SH.stone(ix, iy, q); let col = ch === 'p' || ch === 'g' ? '#7d5c3a' : ch === '#' ? '#5b4030' : h === null || h < 0 ? '#120a0e' : h >= 2 ? '#ecd6a4' : h >= 1 ? '#c9a871' : h > 0 ? '#d9bd88' : '#8f6b52'; if (h !== null && s > h && ch !== '#') col = s === 2 ? '#f0c46c' : '#d29f4e'; dRect(c, X(HX + ix), Y(HY + iy), k + 0.4, k + 0.4, col); }
    c.strokeStyle = 'rgba(70,40,30,.55)'; c.lineWidth = 1; for (const s of ['w', 'e']) if (q[s] > 0) for (let y = 0; y < 5; y++) { c.beginPath(); for (let x = 0; x <= 12; x++) { const px = X(HX + (s === 'w' ? 2 : 26)) + x * 5.4, py = Y(HY + 4 + y * 4.4) + Math.sin(x * 1.1 + y) * 1.6; if (x) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }
    const room = (r) => { if (!has && !seen[r.id]) return; dRect(c, X(r.x0 + 1) - 3, Y(r.y0 + 1) - 3, 13 * k + 6, 8 * k + 6, '#5b4733'); dRect(c, X(r.x0 + 1), Y(r.y0 + 1), 13 * k, 8 * k, seen[r.id] ? '#d9c189' : '#6f6a58'); }; ['A', 'B', 'C', 'D'].forEach((id) => room(ROOMS[id]));
    for (const d of HL.doors) { const open = dunOpen(HL, d), bur = d.id !== 'G' && level(d.id < 'C' ? 'w' : 'e') > SH.doors[d.id].h; if (d.id !== 'G' && !has && !seen[d.id] && bur) continue; const col = !open ? (d.t === 'k' ? '#ffd23e' : '#e8503a') : bur ? '#c98f4e' : '#fff0c4'; if (d.side) dRect(c, X(d.tiles[0][0]) - 4, Y(d.tiles[0][1]), k + 8, 2 * k, col); else dRect(c, X(d.tiles[0][0]), Y(d.tiles[0][1]) + 1, 3 * k, k - 2, col); }
    const dot = (x, y, col, l) => { circ(c, x, y, 7, '#16222c'); circ(c, x, y, 6, col); c.fillStyle = '#16222c'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(l, x, y + 0.5); };
    if (comp) { HL.chests.forEach((ch) => { if (!dunTaken(ch)) dot(X(ch.p.x / TILE), Y(ch.p.y / TILE), ch.r === 'key' ? '#ffd23e' : ch.r === 'bkey' ? '#ff9a3e' : ch.r === 'tool' ? '#c58cff' : '#cfd8e6', ch.r === 'key' ? 'K' : ch.r === 'bkey' ? 'B' : ch.r === 'tool' ? 'T' : 'c'); }); dot(X(HX + 18.5), Y(HY + 17.5), '#6fc3e8', 'S'); dot(X(HX + 22.5), Y(HY + 10.5), '#6fc3e8', 'S'); dot(X(HL.gate[0]), Y(HL.gate[1]), '#ff5d6c', '!'); }
    circ(c, X(P.x / TILE), Y(P.y / TILE), 4.5, '#fff'); c.strokeStyle = '#e8503a'; c.lineWidth = 2.5; c.beginPath(); c.arc(X(P.x / TILE), Y(P.y / TILE), 4.5, 0, TAU); c.stroke();
    c.fillStyle = '#f6efd9'; c.font = '11px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(HL.name + (has ? '' : ' (no Dungeon Map: only what you have seen)'), pad, cv.height - 42); c.fillText('Doors: yellow locked, red barred, brown under the sand', pad, cv.height - 26); c.fillText(comp ? 'K key   T tool   B Boss Key   S sand wheel   ! boss door' : '(no Compass yet)', pad, cv.height - 10); return true;
  };
  if (typeof window !== 'undefined') window.SandHall = { T, cur, surfT, offAt, level, HX, HY, doorOf, inHall }; // for tests
}
