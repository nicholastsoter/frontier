'use strict';
/* village.js: Base Camp as a small working village (layout, ground painting, decoration) and the name tags over people's heads.
   Layout: buildVillage(), called from genWorld in world.js. New decoration kinds are all prefixed v_. */

// ---------- Where everything stands (tile coordinates) ----------
const VIL = {
  cx: 34.5, cy: 53.6, rx: 5.1, ry: 4.15,             // the cobbled square
  terrace: { x0: 28, x1: 32, y0: 44, fy: 48, s0: 29, s1: 31 }, // raised ground for the Captain's Hall: columns, top row, face row, stair columns
  roads: [ // the five roads out, on the same lines as the TRAILS they join
    [[34.5, 53.5], [34.5, 44.5], [28.5, 36.5]], [[34.5, 53.5], [46.5, 50.5], [58.5, 48.5]], [[34.5, 53.5], [44.5, 58.5], [52.5, 58.5]],
    [[34.5, 53.5], [32.5, 62.5], [30.5, 69.5]], [[34.5, 53.5], [24.5, 56.5], [15.5, 64.5]]],
  lanes: [ // trodden earth from the square to each door, [points, half width in px]
    [[[30.5, 52], [30.5, 49]], 30], [[[31, 53.6], [27.6, 53.2]], 17], [[[37, 51], [38.4, 49.4], [42, 50]], 18], [[[42, 50], [42, 51.8]], 22],
    [[[38, 54.4], [43.6, 56.2], [44.7, 55.8]], 26], [[[33.2, 59.2], [30.6, 59.9], [28.2, 60.2]], 24],
    [[[38.8, 56.6], [40.0, 59.6], [40.9, 62.9]], 17], [[[40.2, 60.4], [42.6, 60.5]], 13], [[[34.6, 47.4], [38.4, 46]], 13]],
};

function buildVillage(clearCircle) {
  const add = addProp, block = (x, y, r) => add('v_block', x, y, { r });
  const person = (who, x, y, act = 'Talk') => add('npc', x, y, { r: 9, who, act });
  const villager = (who, x, y) => add('npc', x, y, { r: 8, who, act: 'Talk', roam: true, hx: x * TILE, hy: y * TILE, wt: 0, said: 0 });
  const house = (x, y, v) => { clearCircle(x, y, 2.4); add('house', x, y, { r: 25, v }); add('v_tuft', x - 0.72, y + 0.16, { v: 1 }); add('v_tuft', x + 0.74, y + 0.17, { v: 2 }); };
  const sign = (x, y, icon) => add('v_shop', x, y, { r: 4, icon });
  const lamp = (x, y) => add('v_lamp', x, y, { r: 4 });
  const fenceH = (x0, x1, y) => { for (let x = x0; x < x1 - 0.01; x++) add('v_fenceh', x + 0.5, y, { r: 7, v: Math.floor(hash2(x * 7, y * 7, 3) * 3) }); for (let x = x0; x <= x1 + 0.01; x++) block(x, y, 6); };
  const fenceV = (x, y0, y1) => { for (let y = y0; y < y1 - 0.01; y++) { add('v_fencev', x, y + 1, { r: 6 }); block(x, y + 0.5, 7); } };
  const wall = (x0, n, y) => { for (let k = 0; k < n; k++) add('v_wall', x0 + k + 0.5, y, { r: 11, v: k % 3 }); };
  const { terrace: T } = VIL;

  clearCircle(34.5, 53.5, 9.8, G.CAMP, 5.2);

  // The heart of the village: the fire, the well, the notice board
  add('campfire', 34.5, 53.5, { r: 12, act: 'Rest', fire: 'camp' });
  add('well', 31.3, 52.0, { r: 11 });
  add('board', 37.0, 50.2, { r: 9, act: 'Read' });
  add('sign', 36.3, 57.8, { r: 6, act: 'Read', title: 'Camp signpost',
    text: ['North: the Pinewood, the Old Watchtower and the Humming Stone.', 'East: the Marsh and the reed-cutter\'s hut.', 'West: the Stone Yard. South: the Canyon Bridge (closed).'] });
  add('v_log', 32.75, 54.5, { r: 6, v: 0 }); add('v_log', 35.7, 51.75, { r: 6, v: 1 });
  person('maren', 36.7, 54.5);
  villager('v3', 32.9, 56.6); // Pip plays on the square
  for (const [x, y] of [[28.6, 49.75], [32.45, 49.75], [38.75, 50.95], [38.5, 57.25], [30.8, 57.0], [25.7, 54.6], [45.7, 52.6], [39.95, 57.65]]) lamp(x, y);
  [[29.55, 51.0, 0], [39.55, 56.5, 1]].forEach(([x, y, v]) => add('v_planter', x, y, { r: 8, v }));

  // North-west, up the steps: the Captain's Hall (Captain Maren)
  for (let y = T.y0 - 1; y <= T.fy + 1; y++) for (let x = T.x0 - 1; x <= T.x1; x++) { W.obj[ti(x, y)] = O.NONE; W.ground[ti(x, y)] = G.GRASS; }
  add('v_hall', 30.5, 46.85);
  [29.2, 30.5, 31.8].forEach((x) => block(x, 46.2, 20));
  add('v_brazier', 28.6, 47.65, { r: 5 }); add('v_brazier', 32.4, 47.65, { r: 5 });

  // North-east: the bakery (Ina), and the storehouse that serves the market
  house(38.3, 48.6, 0); sign(37.05, 48.9, 'bread');
  add('v_oven', 39.85, 48.9, { r: 11 }); add('v_bread', 39.6, 49.75, { r: 8 });
  villager('v2', 38.6, 49.9);
  add('v_barn', 42.1, 49.0); [41.3, 42.1, 42.9].forEach((x) => block(x, 48.45, 16));
  add('v_hay', 43.75, 49.35, { r: 9 }); add('v_barrels', 40.75, 49.35, { r: 8, v: 1 });
  add('tent', 38.9, 45.7, { r: 22, hue: 0 }); // the guest tent, where they put you to bed
  add('v_laundry', 41.3, 45.9); block(40.35, 45.9, 4); block(42.25, 45.9, 4);

  // East: the market (Mira)
  add('stall', 40.6, 54.3, { r: 17 });
  person('mira', 40.6, 55.6, 'Trade');
  add('v_crates', 41.95, 54.35, { r: 10, v: 0 }); add('v_sacks', 39.35, 54.45, { r: 7 });
  add('v_barrels', 42.0, 55.1, { r: 8, v: 0 }); add('v_cart', 42.7, 53.35, { r: 13 });
  // further east, by the marsh road: the fisher's cottage (Jory)
  house(44.7, 55.3, 1); sign(43.45, 55.55, 'fish'); add('v_fish', 46.2, 55.7, { r: 6 }); block(45.8, 55.7, 4); block(46.6, 55.7, 4);
  villager('v4', 43.6, 56.7);

  // West: the mapmaker (Bram)
  house(27.4, 52.6, 2); sign(26.2, 52.95, 'map'); add('v_maps', 28.95, 52.75, { r: 9 });
  person('bram', 29.1, 53.75);

  // South-west: the smithy and workshop (Odo)
  // (nothing here may stand below row 59: the wild plateau to the south-west needs that ground clear)
  add('v_smithy', 28.9, 59.1); [28.0, 28.9, 29.8].forEach((x) => block(x, 58.5, 16));
  sign(30.6, 58.75, 'hammer');
  person('odo', 30.85, 59.85);
  add('v_anvil', 29.75, 59.98, { r: 7 }); add('bench', 28.2, 59.97, { r: 10 });
  add('v_wood', 26.75, 58.95, { r: 13 }); add('v_chop', 26.6, 59.9, { r: 6 }); add('v_bucket', 31.25, 58.95, { r: 0, v: 1 });

  // South-east, off the marsh road and looking down at the old pass: the scout's camp (Tamsin)
  add('tent', 43.0, 60.45, { r: 22, hue: 1 }); person('tamsin', 41.75, 60.2); add('v_target', 44.25, 60.3, { r: 7 });

  // South-east: the farm (Hale): a field, a hen run and the farmhouse
  house(41.0, 63.0, 3); sign(39.85, 63.3, 'wheat');
  fenceH(35.4, 39.4, 58.85); fenceV(35.4, 58.85, 61.85); fenceV(39.4, 60.85, 61.85); fenceH(35.4, 39.4, 61.85); fenceV(35.4, 61.85, 63.85); fenceV(39.4, 61.85, 63.85); fenceH(35.4, 39.4, 63.85);
  ['cabbage', 'carrot', 'wheat'].forEach((crop, j) => { for (let k = 0; k < 6; k++) add('v_crop', 35.95 + k * 0.53, 59.75 + j * 0.72, { crop, v: (k + j) % 3 }); });
  add('v_scare', 38.95, 60.35, { r: 0 });
  add('v_coop', 36.35, 62.75, { r: 13 }); add('v_trough', 38.55, 62.6, { r: 8 });
  villager('v1', 40.2, 59.4);
  add('v_hay', 42.45, 63.1, { r: 9 }); add('v_barrow', 40.0, 61.3, { r: 8 });

  // The ways in: a gate arch on the north and south roads, with low walls beside them
  add('v_arch', 34.55, 45.4, { v: 0 }); block(33.12, 45.4, 5); block(35.98, 45.4, 5); wall(36.2, 1, 45.4);
  add('v_arch', 32.5, 64.3, { v: 1 }); block(31.07, 64.3, 5); block(33.93, 64.3, 5); wall(34.15, 1, 64.3);
  wall(24.0, 2, 53.95);
  wall(45.9, 1, 54.25);

  // Small things people have left about
  add('v_bucket', 32.1, 52.35, { r: 0, v: 0 }); add('v_stump', 27.0, 57.35, { r: 7 }); add('v_fallen', 36.9, 47.35, { r: 9 }); block(37.4, 47.3, 7);
  add('v_boat', 45.9, 57.0, { r: 14 }); add('v_basket', 38.75, 58.45, { r: 0 }); add('v_cat', 36.75, 45.42, { r: 0 }); add('v_basket', 40.5, 46.35, { r: 0, v: 1 });
  add('v_rocks', 33.75, 47.35, { r: 7, v: 0 }); add('v_rocks', 43.6, 51.15 - 0.85, { r: 8, v: 1 }); add('v_rocks', 34.75, 62.3, { r: 7, v: 1 }); add('v_rocks', 26.6, 57.2 - 3.6, { r: 6, v: 0 }); add('v_rocks', 45.4, 58.0 - 1.1, { r: 0, v: 2 });

  // Greenery against the walls, and trees to close the view and throw the outskirts into shade
  for (const [x, y, v] of [[27.7, 49.15, 0], [33.15, 49.1, 1], [36.3, 48.8, 2], [40.35, 47.6, 0], [30.2, 57.6, 1], [26.1, 58.2, 2], [40.3, 58.6, 0], [34.7, 60.5, 0], [34.8, 63.0, 2], [43.9, 53.9, 1], [26.3, 54.2, 0], [37.7, 58.4, 1], [44.9, 57.6, 2], [33.6, 46.2, 0], [36.9, 46.6, 1], [31.6, 61.6, 2], [39.9, 51.0, 0], [28.5, 53.9, 2]]) add('v_tuft', x, y, { v });
  for (const [x, y, v] of [[27.6, 57.25, 0], [35.95, 47.9, 1], [42.3, 58.75, 0], [44.6, 50.5, 1], [34.75, 59.0, 1], [27.0, 48.7, 0], [39.95, 51.35, 1]]) add('v_bush', x, y, { v });
  for (const [x, y, o] of [[26, 57], [43, 44], [41, 43], [39, 44], [37, 43], [45, 61], [27, 43], [27, 45, 1], [25, 58], [24, 56 - 4], [37, 65], [39, 65, 1], [36, 44, 1], [45, 52], [46, 60, 1], [31, 43, 1], [29, 43]]) { const i = ti(x, y); if (W.ground[i] === G.GRASS) W.obj[i] = O.TREE; }
}

{
  // hens live in the run by the farm; one of them has got out again
  const gw = genWorld; genWorld = function () {
    gw(); VSUN.shade = null; vSunCv = null;
    const home = [[37.4, 62.9], [38.2, 63.2], [33.6, 57.4]]; let n = 0;
    for (const s of W.spawns) if (s.type === 'hen' && n < 3) { s.x = home[n][0] * TILE; s.y = home[n][1] * TILE; n++; }
  };
  // things that point at people and at the board follow them to where they stand now
  const at = (r, x, y, f) => { if (r && r.x === x * TILE && r.y === y * TILE) { const p = W.props.find(f); if (p) { r.x = p.x; r.y = p.y; } } return r; };
  const ob = objective; objective = function () { const r = ob(); at(r, 31.7, 55.1, (p) => p.who === 'odo'); return at(r, 36.7, 54.5, (p) => p.who === 'maren'); };
  const td = todoList; todoList = function () { const L = td(); L.forEach((r) => at(r, 34.5, 49.4, (p) => p.kind === 'board')); return L; };
}

/** The Captain's terrace. Runs once per generated world, after levels.js has laid out its plateaus. */
let vilRaised = null;
function vilRaise() {
  if (!W.lv || vilRaised === W.lv) return;
  vilRaised = W.lv;
  const T = VIL.terrace;
  for (let x = T.x0; x <= T.x1; x++) {
    for (let y = T.y0; y < T.fy; y++) { const i = ti(x, y); W.lv[i] = 1; W.face[i] = 0; W.step[i] = 0; }
    const i = ti(x, T.fy); W.face[i] = 1; W.step[i] = x >= T.s0 && x <= T.s1 ? 1 : 0;
  }
}
{
  const as = applyStateToWorld; applyStateToWorld = function () { vilRaise(); return as.apply(this, arguments); };
}

// ---------- Drawing helpers ----------
const vRand = (seed) => mulberry(seed * 7919 + 13);
const vMix = (a, b, k) => { const h = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), A = h(a), B2 = h(b); return '#' + A.map((v, i) => Math.round(v + (B2[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const VWOOD = { hi: '#e2b678', top: '#bd8850', mid: '#96653c', dark: '#6b4331', deep: '#472d33' };
const VSTONE = { hi: '#efe9dc', top: '#cfc8bf', mid: '#a7a1a6', dark: '#7d7890', deep: '#514c70' };
const VINK = 'rgba(34,24,84,';
/** Dressed stones in uneven courses, each lit on its upper left edge. */
function vStones(c, x, y, w, h, seed, P2 = VSTONE, course = 7) {
  const R = vRand(seed); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = P2.deep; c.fillRect(x, y, w, h);
  const n = Math.max(1, Math.round(h / course)), ch = h / n;
  for (let j = 0; j < n; j++) for (let px = x - R() * 9; px < x + w;) {
    const sw = 8 + R() * 7, k = R(), yy = y + j * ch, side = (px + sw / 2 - x) / w;
    rrect(c, px + 0.5, yy + 0.5, sw - 1, ch - 1, 2, vMix(vMix(P2.top, P2.mid, k), P2.dark, clamp(side * 0.55, 0, 0.6)));
    rrect(c, px + 1.2, yy + 0.8, sw - 3, 1.3, 0.6, vMix(P2.hi, P2.mid, clamp(side, 0, 1) * 0.8));
    c.fillStyle = VINK + '.2)'; c.fillRect(px + 1, yy + ch - 2, sw - 2, 1.4);
    px += sw;
  }
  c.restore();
}
function vPlanks(c, x, y, w, h, n, seed, P2 = VWOOD) {
  const R = vRand(seed), pw = w / n;
  for (let k = 0; k < n; k++) {
    const px = x + k * pw, col = vMix(vMix(P2.top, P2.mid, R()), P2.dark, (k / n) * 0.5);
    c.fillStyle = col; c.fillRect(px, y, pw + 0.3, h);
    c.fillStyle = vMix(col, P2.hi, 0.45); c.fillRect(px + 0.3, y, 0.9, h); c.fillStyle = P2.deep; c.fillRect(px + pw - 0.7, y, 0.8, h);
    if (R() < 0.6) { const gy = y + 3 + R() * (h - 8); c.fillStyle = VINK + '.25)'; c.fillRect(px + pw * 0.45, gy, 0.7, Math.min(6, h * 0.4)); }
  }
}
/** A shingled roof slope. Corners: top left, top right, bottom right, bottom left. */
function vRoof(c, tl, tr, br, bl, rows, seed, R4) {
  const R = vRand(seed);
  c.save(); poly(c, [...tl, ...tr, ...br, ...bl], R4.dark); c.beginPath(); c.moveTo(...tl); c.lineTo(...tr); c.lineTo(...br); c.lineTo(...bl); c.closePath(); c.clip();
  for (let j = 0; j < rows; j++) {
    const k0 = j / rows, k1 = (j + 1) / rows, y0 = lerp(tl[1], bl[1], k0), y1 = lerp(tl[1], bl[1], k1), xl = lerp(tl[0], bl[0], k1), xr = lerp(tr[0], br[0], k1);
    for (let x = xl - (j % 2) * 3.5 - 1; x < xr;) {
      const w = 6 + R() * 2.5, s = clamp((x - xl) / (xr - xl), 0, 1), col = vMix(vMix(R4.top, R4.mid, clamp(s * 1.5 + (R() - 0.5) * 0.55, 0, 1)), R4.dark, clamp(s * 1.3 - 0.55, 0, 1));
      c.fillStyle = col; c.beginPath(); c.roundRect(x + 0.25, y0, w - 0.5, y1 - y0 + 0.4, [0, 0, 2.4, 2.4]); c.fill();
      c.fillStyle = vMix(col, R4.hi, 0.55 * (1 - s)); c.fillRect(x + 0.8, y1 - 2.2, w - 2.4, 0.9);
      x += w;
    }
    c.fillStyle = VINK + '.24)'; c.fillRect(xl, y1 - 0.4, xr - xl, 1.3);
  }
  c.restore();
  line(c, tl[0], tl[1], bl[0], bl[1], R4.hi, 1.6); line(c, tr[0], tr[1], br[0], br[1], R4.deep, 1.8);
}
const VSLATE = { hi: '#c9dcf2', top: '#7f9ccb', mid: '#5d7ab0', dark: '#42568c', deep: '#2b3566' };
const VTILE = { hi: '#ffd0a0', top: '#dd7a52', mid: '#bd5a44', dark: '#8d3f45', deep: '#5a2b40' };
const VTHATCH = { hi: '#fbe6a6', top: '#ddb765', mid: '#bd9050', dark: '#8a6446', deep: '#553c42' };
function vWindow(c, x, y, w, h, on) {
  rrect(c, x - 1.6, y - 1.6, w + 3.2, h + 3.2, 1.2, VWOOD.dark); c.fillStyle = VWOOD.hi; c.fillRect(x - 1.6, y - 1.6, w + 3.2, 0.9);
  c.fillStyle = on ? '#ffcf5e' : '#4e7fa6'; c.fillRect(x, y, w, h);
  if (on) { c.fillStyle = '#fff0a8'; c.fillRect(x + 1, y + h * 0.35, w - 2, h * 0.5); } else { poly(c, [x, y, x + w * 0.7, y, x, y + h * 0.8], '#a8d8ea'); }
  c.fillStyle = VWOOD.dark; c.fillRect(x + w / 2 - 0.6, y, 1.2, h); c.fillRect(x, y + h / 2 - 0.6, w, 1.2);
}
function vFlowers(c, x, y, w, seed, cols = ['#ff7f8e', '#ffd23e', '#ffffff', '#c79bff']) {
  const R = vRand(seed);
  for (let k = 0; k < w / 2.2; k++) ell(c, x + R() * w, y - R() * 2.5, 2.3, 1.8, k % 2 ? '#3f8f3c' : '#6cb944');
  for (let k = 0; k < w / 3.2; k++) { const fx = x + 1 + R() * (w - 2), fy = y - 1.5 - R() * 3; circ(c, fx + 0.4, fy + 0.5, 1.6, VINK + '.25)'); circ(c, fx, fy, 1.55, cols[Math.floor(R() * cols.length)]); circ(c, fx - 0.4, fy - 0.4, 0.55, '#fffbe0'); }
}
function vBlades(c, x, y, n, s, seed) {
  const R = vRand(seed);
  for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 1.7 * s, a = o * 0.075 + (R() - 0.5) * 0.3, l = (6 + R() * 4) * s; poly(c, [x + o - 1, y, x + o + Math.sin(a) * l, y - Math.cos(a) * l, x + o + 1.1, y], ['#3b8436', '#6fb93f', '#a4d654', '#4f9a3a'][Math.floor(R() * 4)]); }
}
const vPost = (c, x, y, h, w = 4) => { rrect(c, x - w / 2, y - h, w, h, 1, VWOOD.mid); c.fillStyle = VWOOD.hi; c.fillRect(x - w / 2 + 0.3, y - h + 0.6, 1.1, h - 1.4); c.fillStyle = VWOOD.deep; c.fillRect(x + w / 2 - 1.2, y - h + 1, 1.2, h - 1); ell(c, x, y - h, w / 2 + 0.3, 1.3, VWOOD.hi); };
function vBarrel(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = VWOOD.mid; c.beginPath(); c.moveTo(-6, -1); c.quadraticCurveTo(-8.8, -8, -6, -16); c.lineTo(6, -16); c.quadraticCurveTo(8.8, -8, 6, -1); c.quadraticCurveTo(0, 2, -6, -1); c.fill();
  c.save(); c.clip(); c.fillStyle = VWOOD.top; c.fillRect(-9, -18, 6.5, 20); c.fillStyle = VWOOD.hi; c.fillRect(-6, -18, 1.6, 20); c.fillStyle = VWOOD.dark; c.fillRect(3, -18, 7, 20); c.fillStyle = VINK + '.3)'; for (const o of [-2.6, 0.4, 3.2]) c.fillRect(o, -18, 0.7, 20);
  for (const o of [-13, -5]) { c.fillStyle = '#6d6a86'; c.fillRect(-9, o, 18, 2.4); c.fillStyle = '#c9c8de'; c.fillRect(-8, o, 5, 0.9); } c.restore();
  ell(c, 0, -16, 6, 2.5, VWOOD.deep); ell(c, -0.3, -16.3, 5.2, 1.9, VWOOD.top); ell(c, -1.5, -16.7, 2.6, 0.8, VWOOD.hi); c.restore();
}
function vCrate(c, x, y, w, h, seed, fill) {
  const d = 5; // the lid is seen from above, so a crate reads as a box
  poly(c, [x, y - h, x + 1, y - h - d, x + w - 1, y - h - d, x + w, y - h], fill ? VWOOD.deep : VWOOD.hi);
  if (fill) fill(c, x + w / 2, y - h - d / 2);
  vPlanks(c, x, y - h, w, h, 4, seed); c.fillStyle = VWOOD.top; c.fillRect(x, y - h, w, 2.4); c.fillRect(x, y - 2.6, w, 2.6); c.fillRect(x, y - h, 2.4, h); c.fillStyle = VWOOD.dark; c.fillRect(x + w - 2.4, y - h, 2.4, h); c.fillStyle = VWOOD.hi; c.fillRect(x, y - h, w, 0.8); c.fillRect(x, y - h, 0.8, h);
  line(c, x + 3.5, y - 3.6, x + w - 3.5, y - h + 3.6, VWOOD.dark, 1.6);
}
const vFruit = (cols) => (c, x, y) => { for (let k = 0; k < 7; k++) { const a = x - 6 + (k % 4) * 3.9 + (k > 3 ? 2 : 0), b = y + (k > 3 ? 1 : -1.6); circ(c, a, b, 2.4, cols[k % cols.length]); circ(c, a - 0.8, b - 0.8, 0.8, 'rgba(255,255,255,.75)'); } };

// ---------- Prop art. Each entry: width, height, anchor x, anchor y, painter(c, variant), and `sh`, the ground shadow it throws ----------
const vRect = (w, l) => [-w, 0, w, 0, w + l, l * 0.42, -w + l, l * 0.42]; // a shadow thrown down and to the right by a wall of half width w
const VART = {
  v_hall: { box: [130, 124, 65, 114], big: 1, sh: vRect(52, 26), draw(c, v, on) {
    vStones(c, -54, -9, 108, 10, 11);
    c.fillStyle = '#ecdcb8'; c.fillRect(-52, -42, 104, 33); // plaster, going into shade on the right
    { const g = c.createLinearGradient(-52, 0, 52, 0); g.addColorStop(0, 'rgba(255,250,225,.5)'); g.addColorStop(0.45, VINK + '0)'); g.addColorStop(1, VINK + '.36)'); c.fillStyle = g; c.fillRect(-52, -42, 104, 33); }
    for (const x of [-52, -39, -16, 13, 36, 48.5]) { c.fillStyle = VWOOD.dark; c.fillRect(x, -42, 3.8, 33); c.fillStyle = VWOOD.top; c.fillRect(x, -42, 1.2, 33); }
    c.fillStyle = VWOOD.dark; c.fillRect(-52, -12, 104, 3); c.fillStyle = VWOOD.top; c.fillRect(-52, -12, 104, 0.9);
    for (const [a, b] of [[-48, -39], [39, 48.5]]) line(c, a, -13, b, -36, VWOOD.dark, 2.2);
    vWindow(c, -33, -32, 14, 14, on); vWindow(c, 20, -32, 14, 14, on);
    rrect(c, -35, -16.5, 18, 4, 1, VWOOD.mid); vFlowers(c, -35, -16, 18, 4); rrect(c, 18, -16.5, 18, 4, 1, VWOOD.dark); vFlowers(c, 18, -16, 18, 5);
    c.fillStyle = VINK + '.34)'; c.fillRect(-52, -42, 104, 7);
    vRoof(c, [-45, -92], [45, -92], [62, -39], [-62, -39], 9, 21, VSLATE);
    c.fillStyle = VSLATE.deep; c.fillRect(-62, -40, 124, 2.4); c.fillStyle = VSLATE.hi; c.fillRect(-61, -40.6, 60, 0.9);
    rrect(c, -47, -95, 94, 5, 2.4, VSLATE.mid); rrect(c, -46, -95, 60, 1.8, 0.9, VSLATE.hi);
    // chimney
    vStones(c, 26, -106, 12, 22, 8); rrect(c, 24.5, -108, 15, 4, 1, VSTONE.top); c.fillStyle = VSTONE.deep; c.fillRect(28, -108.5, 8, 1.6);
    // the porch gable over the doors
    poly(c, [2, -78, 27, -34, 34, -34, 9, -84], VINK + '.25)');
    c.fillStyle = '#e4d2ab'; c.beginPath(); c.moveTo(-18, -36); c.lineTo(0, -72); c.lineTo(18, -36); c.fill(); poly(c, [0, -72, 18, -36, 3, -36], VINK + '.16)');
    poly(c, [-25, -33, 0, -80, 0, -71, -19, -33], VSLATE.top); poly(c, [25, -33, 0, -80, 0, -71, 19, -33], VSLATE.dark); line(c, -24, -34, 0, -79, VSLATE.hi, 1.5);
    circ(c, 0, -51, 7, VWOOD.dark); circ(c, 0, -51.4, 6, '#c8433f'); poly(c, [0, -57, 1.7, -53, 5.6, -51.4, 1.7, -49.8, 0, -45.8, -1.7, -49.8, -5.6, -51.4, -1.7, -53], '#ffd867');
    c.fillStyle = VWOOD.dark; c.fillRect(-19, -38, 38, 3.6); c.fillStyle = VWOOD.top; c.fillRect(-19, -38, 38, 1.1);
    // stone doorway and double doors
    vStones(c, -15, -34, 30, 34, 31, VSTONE, 6); rrect(c, -10.5, -29, 21, 30, [9, 9, 0, 0], VSTONE.deep);
    c.save(); c.beginPath(); c.roundRect(-9.5, -28, 19, 28, [8.5, 8.5, 0, 0]); c.clip(); vPlanks(c, -9.5, -28, 19, 28, 6, 7); c.fillStyle = '#4b4766'; c.fillRect(-9.5, -22, 19, 1.8); c.fillRect(-9.5, -8, 19, 1.8); c.restore();
    line(c, 0, -28, 0, 0, VWOOD.deep, 1.3); circ(c, -2.6, -14, 1.3, PAL.gold); circ(c, 2.6, -14, 1.3, PAL.gold);
    rrect(c, -14, -2, 28, 4, 1, VSTONE.top); c.fillStyle = VSTONE.hi; c.fillRect(-13, -2, 25, 1); rrect(c, -17, 1.4, 34, 4, 1, VSTONE.mid); c.fillStyle = VSTONE.hi; c.fillRect(-16, 1.4, 28, 1);
    // red banners with a gold star
    for (const x of [-46.5, 40.2]) { poly(c, [x, -37, x + 7, -37, x + 7, -15, x + 3.5, -18.5, x, -15], x < 0 ? '#d2473f' : '#a83648'); c.fillStyle = 'rgba(255,220,190,.4)'; c.fillRect(x, -37, 1.4, 20); circ(c, x + 3.5, -28, 2, '#ffd867'); }
    vBlades(c, -55, 1, 6, 0.9, 3); vBlades(c, 54, 1, 6, 0.8, 4); vFlowers(c, -51, 2, 24, 9); vFlowers(c, 28, 2, 22, 10);
  } },
  v_barn: { box: [104, 104, 52, 94], big: 1, sh: vRect(42, 24), draw(c, v, on) {
    const BR = { hi: '#ffb596', top: '#c8604d', mid: '#a94a47', dark: '#7b3548', deep: '#4d2541' };
    c.beginPath(); c.moveTo(-42, 0); c.lineTo(-42, -36); c.lineTo(-29, -60); c.lineTo(0, -75); c.lineTo(29, -60); c.lineTo(42, -36); c.lineTo(42, 0); c.closePath(); c.save(); c.clip(); vPlanks(c, -42, -78, 84, 78, 15, 51, BR); c.fillStyle = VINK + '.3)'; c.fillRect(-42, -78, 84, 0); c.restore();
    vStones(c, -43, -6, 86, 7, 52);
    // loft door, with sacks inside and a hoist
    rrect(c, -10, -58, 20, 17, 2, '#e9dcc0'); c.fillStyle = '#2b1c30'; c.fillRect(-8, -56, 16, 14); ell(c, -3, -45, 4.5, 3.8, '#c9a870'); ell(c, 4, -45, 4, 3.4, '#a98754'); ell(c, -4, -46.5, 2, 1.4, '#ecd3a0');
    line(c, 0, -70, 0, -63, VWOOD.deep, 2.6); line(c, 0, -63, 0, -50, '#e9dcc0', 0.9);
    // big doors with white cross boards
    rrect(c, -21, -33, 42, 34, 1, '#e9dcc0'); vPlanks(c, -19, -31, 18.4, 32, 4, 53, BR); vPlanks(c, 0.6, -31, 18.4, 32, 4, 54, BR);
    for (const x of [-19, 0.6]) { line(c, x + 1, -30, x + 17, 0, '#d3c3a6', 2.4); line(c, x + 17, -30, x + 1, 0, '#f3e8ce', 2.4); }
    vWindow(c, -36, -28, 9, 10, on); vWindow(c, 27, -28, 9, 10, on);
    // gambrel roof edges, seen from the front with a shingled lip
    const lip = (p, col, hi) => { poly(c, p, col); line(c, p[0], p[1], p[2], p[3], hi, 1.4); };
    c.save(); c.globalAlpha = 0.3; poly(c, [-42, -34, -29, -57, 0, -71, 29, -57, 42, -34, 42, -28, 28, -51, 0, -65, -28, -51, -42, -28], '#22185a'); c.restore();
    lip([-49, -33, -33, -65, -27, -59, -42, -30], VTHATCH.top, VTHATCH.hi); lip([-33, -65, 0, -84, 0, -74, -27, -59], VTHATCH.top, VTHATCH.hi);
    lip([0, -84, 33, -65, 27, -59, 0, -74], VTHATCH.mid, VTHATCH.top); lip([33, -65, 49, -33, 42, -30, 27, -59], VTHATCH.dark, VTHATCH.mid);
    for (let k = 0; k < 9; k++) { line(c, -46 + k * 1.7, -35 - k * 3.4, -42 + k * 1.7, -33 - k * 3.4, VTHATCH.dark, 0.9); line(c, 34 + k * 1.6, -62 + k * 3.3, 31 + k * 1.6, -59 + k * 3.3, VTHATCH.deep, 0.9); line(c, -30 + k * 3.4, -66.5 - k * 2, -28 + k * 3.4, -60 - k * 1.8, VTHATCH.mid, 0.9); line(c, 3 + k * 3.4, -82 + k * 2, 2 + k * 3.4, -74 + k * 1.8, VTHATCH.dark, 0.9); }
    circ(c, 0, -85, 2.6, VWOOD.mid);
    vBlades(c, -41, 2, 6, 0.9, 13); vBlades(c, 33, 2, 5, 0.8, 14); vBlades(c, -27, 2, 4, 0.7, 15);
  } },
  v_smithy: { box: [104, 104, 52, 92], big: 1, sh: vRect(42, 24), draw(c) {
    // back wall and stone floor
    c.fillStyle = '#3a2c45'; c.fillRect(-40, -44, 80, 40); vPlanks(c, -40, -44, 80, 36, 14, 61, { hi: '#9a6f58', top: '#7d543f', mid: '#6b4639', dark: '#4d3239', deep: '#33222f' });
    c.fillStyle = VINK + '.4)'; c.fillRect(-40, -44, 80, 14);
    vStones(c, -42, -9, 84, 10, 62);
    // the forge: a stone hearth with a hood
    vStones(c, -36, -30, 32, 30, 63); rrect(c, -31, -21, 22, 14, [8, 8, 0, 0], '#2a1626');
    ell(c, -20, -9, 10, 3.6, '#ff7a2e'); ell(c, -21, -10, 6.5, 2.4, '#ffd23e'); for (const o of [-27, -22, -16, -13]) circ(c, o, -8.4, 1.6, '#5b2a35');
    poly(c, [-38, -30, -31, -46, -9, -46, -2, -30], VSTONE.mid); poly(c, [-38, -30, -31, -46, -25, -46, -30, -30], VSTONE.top); poly(c, [-9, -46, -2, -30, -10, -30, -14, -46], VSTONE.dark); c.fillStyle = VSTONE.hi; c.fillRect(-37, -31, 34, 1.4);
    // tools on the wall
    line(c, 6, -36, 34, -36, '#4a3340', 2);
    line(c, 9, -35, 9, -22, VWOOD.top, 1.8); rrect(c, 5.6, -24, 7, 4, 1, '#b9bdd4'); line(c, 17, -35, 15, -21, '#9298b5', 1.6); line(c, 17, -35, 19, -21, '#6e7393', 1.6); line(c, 25, -35, 25, -23, '#c9cde2', 2.4); rrect(c, 22.5, -24, 5, 1.8, 0.6, PAL.gold); line(c, 32, -35, 32, -25, VWOOD.top, 1.6); poly(c, [28, -25, 36, -25, 34, -19, 30, -19], '#8a90ad');
    // quenching tub and a shelf of ingots
    vBarrel(c, 28, 0, 0.82); ell(c, 28, -13.2, 4.2, 1.5, '#4d93c0'); ell(c, 27, -13.6, 2, 0.6, '#c9efff');
    vCrate(c, 6, 0, 14, 10, 64, (d, x, y) => { for (let k = 0; k < 3; k++) { rrect(d, x - 6 + k * 4, y - 2, 3.6, 4, 0.6, k ? '#8e95b2' : '#d8a35a'); } });
    // posts and roof
    vPost(c, -40, 1, 44, 5); vPost(c, 1, 1, 42, 4.4); vPost(c, 40, 1, 44, 5);
    line(c, -38, -36, -31, -43, VWOOD.dark, 2.4); line(c, 38, -36, 31, -43, VWOOD.dark, 2.4);
    vRoof(c, [-34, -78], [34, -78], [50, -41], [-50, -41], 7, 65, VTILE);
    c.fillStyle = VTILE.deep; c.fillRect(-50, -42, 100, 2.4); c.fillStyle = VTILE.hi; c.fillRect(-49, -42.5, 50, 0.9); rrect(c, -36, -81, 72, 5, 2.4, VTILE.mid); rrect(c, -35, -81, 44, 1.7, 0.8, VTILE.hi);
    vStones(c, -28, -90, 15, 30, 66); rrect(c, -30, -92, 19, 4.4, 1, VSTONE.top); c.fillStyle = VSTONE.hi; c.fillRect(-29, -92, 13, 1);
    vBlades(c, -43, 2, 5, 0.9, 17); vBlades(c, 43, 2, 5, 0.8, 18);
  } },
  v_lamp: { box: [26, 58, 13, 52], sh: [-1, 0, 2, 0, 24, 9, 20, 10], draw(c, v, on) {
    ell(c, 0, 0, 5, 2.4, VSTONE.dark); ell(c, -0.5, -1, 4.4, 2, VSTONE.top); vPost(c, 0, 0, 36, 3.4); line(c, 0, -34, 7, -38, VWOOD.dark, 2.2);
    line(c, -5, -37.5, 5, -37.5, '#3f3a5c', 2.4); rrect(c, -4.6, -48, 9.2, 10.5, 1.6, '#3f3a5c'); rrect(c, -3.4, -47, 6.8, 8.6, 1, on ? '#ffd25e' : '#e9c98a'); rrect(c, -1.8, -45, 3.6, 5.6, 1.6, on ? '#fff8d0' : '#fff0c0'); poly(c, [-6.4, -47.5, 0, -53, 6.4, -47.5], '#5a5480'); poly(c, [-6.4, -47.5, 0, -53, -1, -47.5], '#8f8ab6');
    vBlades(c, -4, 2, 3, 0.7, 20); } },
  v_brazier: { box: [22, 30, 11, 24], sh: [-3, 0, 4, 0, 14, 5, 6, 5], draw(c) { line(c, -5, 0, -2, -11, '#45406a', 2); line(c, 5, 0, 2, -11, '#2f2b4c', 2); line(c, 0, 1, 0, -11, '#5b5684', 2); c.fillStyle = '#5b5684'; c.beginPath(); c.moveTo(-8, -15); c.quadraticCurveTo(0, -4, 8, -15); c.fill(); ell(c, 0, -15, 8, 2.6, '#8f8ab6'); ell(c, 0, -15, 6.4, 1.8, '#5b2a35'); } },
  v_arch: { box: [116, 92, 58, 84], sh: [-48, 0, -43, 0, -24, 9, -29, 9, 43, 0, 48, 0, 67, 9, 62, 9], draw(c, v) {
    for (const s of [-1, 1]) { vStones(c, s * 45.8 - 6, -13, 12, 14, 70 + s, VSTONE, 6.5); rrect(c, s * 45.8 - 7, -15, 14, 3.4, 1, VSTONE.top); c.fillStyle = VSTONE.hi; c.fillRect(s * 45.8 - 6.4, -15, 10, 1); vPost(c, s * 45.8, -14, 50, 6); }
    c.save(); // a gently curved beam, thatched along the top
    c.strokeStyle = VWOOD.dark; c.lineWidth = 6.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-54, -61); c.quadraticCurveTo(0, -72, 54, -61); c.stroke(); c.strokeStyle = VWOOD.top; c.lineWidth = 2; c.beginPath(); c.moveTo(-54, -63); c.quadraticCurveTo(0, -74, 54, -63); c.stroke(); c.restore();
    line(c, -44, -48, -34, -62, VWOOD.dark, 2.6); line(c, 44, -48, 34, -62, VWOOD.dark, 2.6);
    line(c, -20, -64, -20, -56, '#3f3a5c', 1.2); line(c, 20, -64, 20, -56, '#3f3a5c', 1.2);
    rrect(c, -29, -57, 58, 14, 2.5, VWOOD.deep); rrect(c, -28, -57, 56, 12.4, 2, '#c4935a'); c.fillStyle = '#eac58a'; c.fillRect(-27, -57, 53, 1.2); c.fillStyle = VINK + '.14)'; c.fillRect(-26, -51.5, 50, 0.8);
    c.font = '700 9px Fredoka,system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(255,235,190,.6)'; c.fillText('BASE CAMP', 0.6, -47); c.fillStyle = '#4a2c33'; c.fillText('BASE CAMP', 0, -47.6);
    if (!v) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) ell(c, s * (47 - k * 0.8 + (k % 2) * 3), -20 - k * 8, 3.4, 2.4, k % 2 ? '#4f9a3a' : '#7cc548', k);
    vBlades(c, -52, 2, 5, 0.8, 22); vBlades(c, 53, 2, 5, 0.8, 23); } },
  v_wall: { box: [40, 28, 20, 22], sh: vRect(15, 9), draw(c, v) { vStones(c, -16.5, -12, 33, 13, 80 + v, VSTONE, 6.5); for (let k = 0; k < 3; k++) { rrect(c, -17 + k * 11.4, -16, 11, 5.5, 2.2, [VSTONE.top, vMix(VSTONE.top, VSTONE.mid, 0.5), VSTONE.mid][k]); rrect(c, -16 + k * 11.4, -16, 8, 1.4, 0.7, VSTONE.hi); } ell(c, -8 + v * 7, -15.6, 4.4, 1.8, '#6cab45'); ell(c, -9 + v * 7, -16, 2, 0.8, '#a4d654'); vBlades(c, -11 + v * 5, 2.4, 4, 0.75, 90 + v); vBlades(c, 11 - v * 3, 2.4, 3, 0.7, 95 + v); } },
  v_fenceh: { box: [42, 28, 21, 23], sh: [-16, 0, 16, 0, 24, 5, -8, 5], draw(c, v) { for (const [yy, d] of [[-13, v - 1], [-6.5, 1 - v]]) { line(c, -16, yy + d * 0.5 + 0.8, 16, yy - d * 0.5 + 0.8, VWOOD.deep, 3.2); line(c, -16, yy + d * 0.5, 16, yy - d * 0.5, VWOOD.top, 2.6); line(c, -16, yy + d * 0.5 - 0.8, 16, yy - d * 0.5 - 0.8, VWOOD.hi, 0.8); } vPost(c, -16, 0, 17, 4.4); vPost(c, 16, 0, 17, 4.4); if (v) vBlades(c, -8 + v * 7, 1.6, 4, 0.7, 30 + v); } },
  v_fencev: { box: [20, 60, 10, 54], sh: [2, -32, 9, -29, 9, 3, 2, 0], draw(c) { for (const o of [-13, -6.5]) { line(c, 0.6, o - 32, 0.6, o, VWOOD.deep, 2.6); line(c, 0, o - 32, 0, o, VWOOD.top, 2); line(c, -0.7, o - 32, -0.7, o, VWOOD.hi, 0.7); } vPost(c, 0, -32, 17, 4.4); vPost(c, 0, 0, 17, 4.4); } },
  v_planter: { box: [40, 34, 20, 26], sh: vRect(13, 9), draw(c, v) { vStones(c, -14, -9, 28, 10, 100 + v, VSTONE, 5); rrect(c, -15.5, -12, 31, 4.4, 1.6, VSTONE.top); c.fillStyle = VSTONE.hi; c.fillRect(-14.5, -12, 24, 1); ell(c, 0, -11.6, 13, 2.2, '#5a3d3a'); for (const [x, y, r] of [[-7, -15, 5], [6, -15, 5], [0, -18, 6]]) { ell(c, x + 1, y + 1, r, r * 0.8, '#2f7a3c'); ell(c, x, y, r * 0.86, r * 0.68, '#5fb040'); ell(c, x - 1.4, y - 1.4, r * 0.45, r * 0.32, '#a4d654'); } vFlowers(c, -12, -13, 24, 40 + v); vFlowers(c, -6, -18, 12, 44 + v); } },
  v_tuft: { box: [26, 22, 13, 18], draw(c, v) { vBlades(c, -4, 0, 6, 0.95, 110 + v); vBlades(c, 5, 1, 4, 0.75, 120 + v); if (v !== 1) vFlowers(c, -7, 0, 13, 130 + v, v ? ['#ffffff', '#ffd23e'] : ['#ff9ec4', '#c79bff']); } },
  v_bush: { box: [44, 36, 22, 28], sh: [-10, 0, 12, -2, 24, 5, 4, 7], draw(c, v) { const bl = [[-8, -8, 8.5], [8, -8, 8.5], [0, -14, 9.5], [0, -5, 9]]; for (const [x, y, r] of bl) ell(c, x + 1.2, y + 2.2, r, r * 0.85, '#1f4a3a'); for (const [x, y, r] of bl) ell(c, x, y, r * 0.93, r * 0.78, '#2f7a3c'); for (const [x, y, r] of bl) ell(c, x - 1.4, y - 1.6, r * 0.7, r * 0.55, '#55a83c'); for (const [x, y, r] of bl.slice(0, 3)) ell(c, x - 2.6, y - 3, r * 0.4, r * 0.28, '#93d24a'); const R = vRand(140 + v); for (let k = 0; k < 7; k++) { const x = -12 + R() * 24, y = -18 + R() * 14; circ(c, x, y, 1.7, v ? '#e8503a' : '#ff9ec4'); circ(c, x - 0.5, y - 0.5, 0.6, '#fff'); } vBlades(c, -11, 1, 4, 0.7, 145); } },
  v_log: { box: [40, 22, 20, 17], sh: [-13, 0, 14, 0, 22, 4, -4, 5], draw(c, v) { rrect(c, -14, -9, 28, 9.5, 4.5, VWOOD.dark); rrect(c, -14, -9, 28, 5.5, 3, VWOOD.top); rrect(c, -11, -9, 21, 1.5, 0.7, VWOOD.hi); line(c, -6, -4, 3, -4.4, VINK + '.35)', 0.9); const e = v ? -13.4 : 13; ell(c, e, -4.4, 3.4, 4.8, VWOOD.deep); ell(c, e, -4.4, 2.7, 4, '#e2b678'); ell(c, e, -4.4, 1.3, 2, '#b07c48'); ell(c, v ? 6 : -7, -8.6, 4.4, 1.6, '#6cab45'); } },
  v_shop: { box: [34, 46, 9, 41], sh: [-1, 0, 2, 0, 16, 6, 13, 7], draw(c, v, on, p) {
    vPost(c, 0, 0, 36, 3.6); line(c, 0, -33, 18, -33, VWOOD.deep, 3); line(c, 0, -33.6, 18, -33.6, VWOOD.top, 1.6); line(c, 0, -25, 7, -32, VWOOD.dark, 1.8); line(c, 7, -32, 7, -28, '#3f3a5c', 1); line(c, 16, -32, 16, -28, '#3f3a5c', 1);
    rrect(c, 2.6, -28.5, 18, 15, 3, VWOOD.deep); rrect(c, 3.2, -28.5, 16.6, 13.8, 2.6, '#f4e6c4'); rrect(c, 3.2, -28.5, 16.6, 13.8, 2.6, 'rgba(0,0,0,0)'); c.strokeStyle = VWOOD.top; c.lineWidth = 1.2; c.stroke();
    const x = 11.5, y = -21.6;
    if (p.icon === 'bread') { ell(c, x, y + 0.6, 6, 3.7, '#a9642f'); ell(c, x - 0.3, y - 0.2, 5.5, 3, '#e0a050'); for (const o of [-3, 0, 3]) line(c, x + o - 0.8, y + 1, x + o + 0.8, y - 2, '#fbe0a0', 1); }
    else if (p.icon === 'fish') { ell(c, x - 1, y, 5, 2.9, '#4f8fb5'); ell(c, x - 1.6, y - 0.8, 3.6, 1.4, '#a5d6ea'); poly(c, [x + 3, y, x + 7, y - 3, x + 7, y + 3], '#3c7198'); circ(c, x - 4, y - 0.5, 0.8, '#1d2440'); }
    else if (p.icon === 'map') { rrect(c, x - 6, y - 4, 12, 8.4, 1, '#d9b878'); line(c, x - 2, y - 4, x - 2, y + 4, '#b08f52', 0.8); line(c, x + 2, y - 4, x + 2, y + 4, '#b08f52', 0.8); line(c, x - 4.5, y + 2, x + 1, y - 1, '#c8433f', 1.1); line(c, x + 2, y - 3, x + 5, y, '#c8433f', 1.2); line(c, x + 5, y - 3, x + 2, y, '#c8433f', 1.2); }
    else if (p.icon === 'hammer') { line(c, x - 3.5, y + 4.6, x + 2, y - 2, '#96653c', 2); c.save(); c.translate(x + 2, y - 2.4); c.rotate(0.72); rrect(c, -5, -2, 10, 4.4, 1, '#59567c'); c.fillStyle = '#b9b7d6'; c.fillRect(-4.6, -1.8, 9, 1.2); c.restore(); }
    else { for (const o of [-3, 0, 3]) { line(c, x, y + 5, x + o, y - 3, '#b98a35', 1.1); ell(c, x + o, y - 3, 1.5, 2.8, '#e8b53e', o * 0.1); } }
  } },
  v_crates: { box: [52, 48, 26, 40], sh: vRect(18, 14), draw(c) { vCrate(c, -19, 0, 18, 13, 150, vFruit(['#e8503a', '#ff8a5a'])); vCrate(c, 1, 1, 18, 13, 151, vFruit(['#ffd23e', '#f0a03a'])); vCrate(c, -10, -13, 17, 12, 152, vFruit(['#8fd05a', '#5fae4a'])); } },
  v_sacks: { box: [36, 32, 18, 26], sh: [-11, 0, 12, 0, 20, 5, -2, 6], draw(c) { for (const [x, y, s] of [[-5, -1, 1], [6, 0, 0.92]]) { ell(c, x + 0.8, y - 5.5, 7.4 * s, 7.4 * s, '#8f6b4d'); ell(c, x, y - 6, 6.9 * s, 6.9 * s, '#c9a472'); ell(c, x - 2, y - 8, 3.8 * s, 3.6 * s, '#ecd3a0'); poly(c, [x - 3, y - 12 * s, x - 4.6, y - 17 * s, x, y - 15.6 * s, x + 4.4, y - 17 * s, x + 3, y - 12 * s], '#c9a472'); line(c, x - 3, y - 12.4 * s, x + 3, y - 12.4 * s, '#8d3f45', 1.5); } } },
  v_barrels: { box: [44, 40, 22, 32], sh: vRect(13, 14), draw(c, v) { vBarrel(c, -6, -3, 0.95); vBarrel(c, 7, 0, 1); if (v) { rrect(c, -12, -22, 9, 3, 1, '#e9dcc0'); } else { for (let k = 0; k < 5; k++) { circ(c, 3 + (k % 3) * 4, -17 + (k > 2 ? 1.5 : -0.5), 2.3, '#e8503a'); circ(c, 2.4 + (k % 3) * 4, -17.8 + (k > 2 ? 1.5 : -0.5), 0.8, '#ffc0a0'); } } } },
  v_cart: { box: [72, 50, 36, 41], sh: vRect(22, 14), draw(c) {
    line(c, 20, -11, 33, -4, VWOOD.dark, 3); line(c, 20, -12, 33, -5, VWOOD.top, 1.6);
    poly(c, [-22, -20, -19, -28, 23, -28, 21, -20], VWOOD.deep); for (let k = 0; k < 6; k++) { ell(c, -14 + k * 6.4, -26 - (k % 2) * 2.6, 6, 4.8, ['#c9a472', '#b98f5e'][k % 2]); ell(c, -15.6 + k * 6.4, -28 - (k % 2) * 2.6, 3, 2, '#ecd3a0'); } ell(c, 11, -31, 5.5, 4.6, '#f08a2c'); ell(c, 9.4, -32.4, 2.4, 1.6, '#ffc67a'); line(c, 11, -35, 12, -38, '#3f8f3c', 1.8); 
    c.save(); c.translate(-22, -22); vPlanks(c, 0, 0, 43, 13, 7, 160); c.restore(); c.fillStyle = VWOOD.top; c.fillRect(-23, -23, 45, 2.8); c.fillStyle = VWOOD.hi; c.fillRect(-23, -23, 38, 0.9); c.fillStyle = VWOOD.dark; c.fillRect(-22, -11, 43, 2.4);
    for (const x of [-10]) { c.strokeStyle = VWOOD.deep; c.lineWidth = 3.4; c.beginPath(); c.arc(x, -8.6, 8.6, 0, TAU); c.stroke(); c.strokeStyle = VWOOD.top; c.lineWidth = 1.7; c.beginPath(); c.arc(x - 0.4, -9, 8.4, 0, TAU); c.stroke(); for (let k = 0; k < 4; k++) { const a = k * 0.785 + 0.3; line(c, x - Math.cos(a) * 7.4, -8.6 - Math.sin(a) * 7.4, x + Math.cos(a) * 7.4, -8.6 + Math.sin(a) * 7.4, VWOOD.mid, 1.6); } circ(c, x, -8.6, 2.4, '#5b5684'); circ(c, x - 0.6, -9.2, 0.9, '#c9c8de'); }
    line(c, 15, -9, 15, 0, VWOOD.dark, 2.6); } },
  v_wood: { box: [56, 42, 28, 35], sh: vRect(20, 12), draw(c) { c.fillStyle = VWOOD.deep; c.fillRect(-20, -20, 40, 20); const R = vRand(170); for (let j = 0; j < 4; j++) for (let k = 0; k < 7 - (j % 2); k++) { const x = -18 + k * 6 + (j % 2) * 3, y = -3 - j * 5.4, r = 2.9 + R() * 0.5; circ(c, x + 0.5, y + 0.5, r + 0.2, VWOOD.dark); circ(c, x, y, r, vMix('#edc78c', '#b98450', clamp((x + 18) / 46 + R() * 0.25, 0, 1))); c.strokeStyle = '#a56f42'; c.lineWidth = 0.7; c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.stroke(); } vPost(c, -21.6, 1, 25, 3.4); vPost(c, 21.6, 1, 25, 3.4); poly(c, [-26, -23, -22, -30, 23, -30, 27, -23], VTHATCH.mid); poly(c, [-26, -23, -22, -30, 6, -30, 4, -23], VTHATCH.top); line(c, -22, -30, 23, -30, VTHATCH.hi, 1.3); line(c, -26, -22.6, 27, -22.6, VTHATCH.deep, 1.5); for (let k = 0; k < 10; k++) line(c, -23 + k * 5, -24, -21 + k * 4.6, -29, VTHATCH.dark, 0.7); } },
  v_chop: { box: [34, 34, 17, 28], sh: [-6, 0, 7, 0, 17, 5, 5, 6], draw(c) { c.fillStyle = VWOOD.mid; c.fillRect(-7, -9, 14, 8); ell(c, 0, -1, 7, 2.8, VWOOD.dark); c.fillStyle = VWOOD.top; c.fillRect(-7, -9, 4, 8); c.fillStyle = VWOOD.dark; c.fillRect(4, -9, 3, 8); ell(c, 0, -9, 7, 3, '#edc78c'); ell(c, 0, -9, 4, 1.6, '#c99a60'); line(c, 1, -10, 9, -23, VWOOD.dark, 2.4); line(c, 0.6, -10.4, 8.4, -23, VWOOD.hi, 0.9); poly(c, [-4, -11, 1, -16, 5, -12, -0.5, -7.6], '#8a90ad'); poly(c, [-4, -11, -0.5, -7.6, -2, -7.4, -5, -10], '#e6e9f5'); for (const [x, y] of [[-11, 1], [10, 2], [-6, 4]]) rrect(c, x - 2.6, y - 1.6, 5.4, 2, 0.8, '#edc78c'); } },
  v_anvil: { box: [34, 28, 17, 23], sh: [-6, 0, 7, 0, 17, 5, 5, 6], draw(c) { c.fillStyle = VWOOD.mid; c.fillRect(-6.5, -7, 13, 7); ell(c, 0, 0, 6.5, 2.3, VWOOD.dark); c.fillStyle = VWOOD.top; c.fillRect(-6.5, -7, 4, 7); ell(c, 0, -7, 6.5, 2.3, VWOOD.hi); poly(c, [-4.5, -7, -2.6, -11, 2.6, -11, 4.5, -7], '#4b4870'); poly(c, [-13, -16, -7, -11, 7.6, -11, 8.6, -17, -8, -17], '#6a6794'); poly(c, [-13, -16, -8, -17, 8.6, -17, 8, -15], '#d3d2ea'); line(c, 2, -18, 9, -22, VWOOD.top, 1.7); rrect(c, -1.4, -20.4, 5, 3.6, 0.8, '#8a90ad'); rrect(c, -7, -18, 6, 1.4, 0.6, '#ff9a3e'); } },
  v_oven: { box: [44, 50, 22, 42], sh: [-13, 0, 14, 0, 27, 7, 2, 8], draw(c) { const CL = { hi: '#ffe2c0', top: '#dba37c', mid: '#c08468', dark: '#95605c', deep: '#5e3c50' }; vStones(c, -15, -8, 30, 9, 180); c.fillStyle = CL.mid; c.beginPath(); c.moveTo(-15, -8); c.bezierCurveTo(-16, -30, 16, -30, 15, -8); c.fill(); c.save(); c.clip(); ell(c, -6, -18, 10, 11, CL.top); ell(c, -8, -21, 5, 4, CL.hi); poly(c, [6, -30, 18, -30, 18, -6, 9, -6], CL.dark); c.restore(); rrect(c, 3, -36, 7, 13, 1.4, CL.dark); rrect(c, 3, -36, 3, 13, 1.4, CL.top); rrect(c, 1.6, -38, 10, 3.4, 1, CL.mid); rrect(c, -7.5, -18, 13, 11, [6, 6, 1, 1], CL.deep); rrect(c, -6, -16.6, 10, 9.6, [5, 5, 0, 0], '#2a1626'); ell(c, -1, -8.6, 4.6, 2, '#ff7a2e'); ell(c, -1, -9, 2.6, 1.2, '#ffd23e'); line(c, 13, 2, 17, -24, VWOOD.top, 1.8); rrect(c, 14.4, -29, 6, 7, 2, VWOOD.hi); } },
  v_bread: { box: [40, 30, 20, 24], sh: vRect(13, 8), draw(c) { line(c, -12, 0, -12, -10, VWOOD.dark, 2.6); line(c, 12, 0, 12, -10, VWOOD.dark, 2.6); poly(c, [-15, -9, -13, -15, 14, -15, 16, -9], '#f3ead6'); c.fillStyle = '#d6c6b4'; c.fillRect(-15, -9, 31, 3.2); for (let k = 0; k < 5; k++) c.fillRect(-14 + k * 6.4, -6.4, 4, 1.4); for (const [x, y] of [[-8, -13], [0, -12], [8, -13], [-3, -16], [4, -16.4]]) { ell(c, x + 0.4, y + 0.6, 4.6, 2.9, '#9a5a30'); ell(c, x, y, 4.2, 2.4, '#dd9c4e'); ell(c, x - 1, y - 0.8, 2, 0.9, '#fbdc98'); } } },
  v_maps: { box: [40, 34, 20, 27], sh: vRect(13, 8), draw(c) { line(c, -11, 0, -11, -10, VWOOD.dark, 2.6); line(c, 11, 0, 11, -10, VWOOD.dark, 2.6); poly(c, [-15, -9, -13, -17, 13, -17, 15, -9], VWOOD.top); c.fillStyle = VWOOD.dark; c.fillRect(-15, -9, 30, 2.8); line(c, -13, -17, 13, -17, VWOOD.hi, 1); poly(c, [-9, -10, -7.6, -16, 7, -16, 8.4, -10], '#f6ebcd'); c.strokeStyle = '#4f9a5a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6, -11.5); c.quadraticCurveTo(-2, -16, 1, -12.6); c.stroke(); line(c, 2, -14.8, 5, -12, '#c8433f', 1.1); line(c, 5, -14.8, 2, -12, '#c8433f', 1.1); rrect(c, -14, -13.4, 4, 3.6, 1, '#2f3f78'); line(c, -11.6, -13, -8.6, -21, '#ffffff', 1.4); for (const o of [0, 3.2]) { rrect(c, 9 + o * 0.6, -21 + o, 3, 9, 1.4, '#e9d8ae'); ell(c, 10.5 + o * 0.6, -21 + o, 1.5, 0.8, '#b08f52'); } } },
  v_fish: { box: [54, 46, 27, 40], sh: [-17, 0, -13, 0, 2, 6, -2, 7, 13, 0, 17, 0, 32, 6, 28, 7], draw(c) { vPost(c, -14, 0, 31, 3.4); vPost(c, 14, 0, 31, 3.4); line(c, -18, -29, 18, -29, VWOOD.dark, 2.8); line(c, -18, -29.7, 18, -29.7, VWOOD.hi, 1); for (let k = 0; k < 4; k++) { const x = -9.6 + k * 6.4; line(c, x, -28, x, -25, '#e9dcc0', 0.8); ell(c, x, -19.6, 2.5, 5.6, ['#5b86ad', '#d98a6a'][k % 2]); ell(c, x - 0.8, -20.4, 1.1, 4, ['#bfe0ef', '#ffd0b0'][k % 2]); poly(c, [x, -15, x - 2.6, -11, x + 2.6, -11], ['#456a92', '#b86c58'][k % 2]); } c.strokeStyle = '#d9c9a0'; c.lineWidth = 0.8; c.beginPath(); for (let k = 0; k < 5; k++) { c.moveTo(15 + k * 1.4, -28); c.quadraticCurveTo(20 + k, -14, 14 + k * 2.2, -3); } for (let k = 0; k < 5; k++) { c.moveTo(16, -24 + k * 5); c.lineTo(22, -23 + k * 5); } c.stroke(); } },
  v_target: { box: [40, 44, 20, 38], sh: [-9, 0, 10, 0, 24, 6, 6, 7], draw(c) { line(c, -9, 1, -3, -30, VWOOD.dark, 2.8); line(c, 9, 1, 3, -30, VWOOD.deep, 2.8); line(c, -9.6, 0.4, -3.6, -30, VWOOD.hi, 0.9); circ(c, 1, -18, 13, VWOOD.deep); circ(c, 0, -18.6, 12.6, '#e2bd72'); circ(c, 0, -18.6, 9.8, '#f6efd9'); circ(c, 0, -18.6, 7, '#d2473f'); circ(c, 0, -18.6, 4.2, '#f6efd9'); circ(c, 0, -18.6, 1.9, '#d2473f'); c.save(); c.globalAlpha = 0.22; poly(c, [3, -31, 13, -22, 12, -12, 4, -7], '#22185a'); c.restore(); line(c, 3, -21, 12, -27, '#c9a96a', 1.5); poly(c, [10, -27.4, 14, -30, 13, -25.4], '#ffffff'); line(c, -4, -14, 3, -20, '#8a6a4a', 0); } },
  v_hay: { box: [48, 38, 24, 31], sh: vRect(14, 12), draw(c) { const bale = (x, y) => { poly(c, [x - 13, y - 11, x - 11, y - 16, x + 13, y - 16, x + 13, y - 11], VTHATCH.hi); c.fillStyle = VTHATCH.top; c.fillRect(x - 13, y - 11, 26, 11); c.fillStyle = VTHATCH.mid; c.fillRect(x + 4, y - 11, 9, 11); const R = vRand(x + 200); for (let k = 0; k < 16; k++) { const a = x - 12 + R() * 23, b = y - 10 + R() * 9; line(c, a, b, a + 2 + R() * 2, b + (R() - 0.5) * 2, R() < 0.5 ? VTHATCH.hi : VTHATCH.dark, 0.7); } for (const o of [-6, 6]) line(c, x + o, y - 15.6, x + o, y, '#8d3f45', 1.1); }; bale(-3, -1); bale(2, 0); c.save(); c.translate(-1, -11); c.scale(0.86, 0.86); bale(0, 0); c.restore(); } },
  v_coop: { box: [56, 60, 28, 52], sh: vRect(16, 14), draw(c) { for (const x of [-14, 14]) line(c, x, 0, x, -8, VWOOD.dark, 3); vPlanks(c, -17, -26, 34, 20, 7, 210); rrect(c, -5, -21, 10, 13, [5, 5, 0, 0], '#2a1c30'); poly(c, [-4, -8, 4, -8, 10, 2, 0, 2], VWOOD.top); for (let k = 0; k < 4; k++) line(c, -3 + k * 1.6, -6 + k * 2.4, 5 + k * 1.4, -6 + k * 2.4, VWOOD.dark, 1); vRoof(c, [-13, -44], [13, -44], [22, -24], [-22, -24], 4, 211, VTHATCH); line(c, -21, -23.6, 21, -23.6, VTHATCH.deep, 1.6); rrect(c, -14, -46, 28, 3.4, 1.6, VTHATCH.top); circ(c, 11, -16, 3, '#f3ead6'); circ(c, 11, -16, 2, '#c8433f'); } },
  v_trough: { box: [36, 20, 18, 15], sh: vRect(12, 6), draw(c) { poly(c, [-14, -8, 14, -8, 12, 0, -12, 0], VWOOD.mid); poly(c, [-14, -8, -4, -8, -4, 0, -12, 0], VWOOD.top); ell(c, 0, -8, 14, 3, VWOOD.deep); ell(c, 0, -8.2, 12.4, 2.2, '#e5c063'); for (let k = 0; k < 8; k++) circ(c, -9 + k * 2.6, -8.6 + (k % 2), 0.7, '#fff0b0'); } },
  v_scare: { box: [48, 56, 24, 50], sh: [-1, 0, 2, 0, 24, 9, 20, 10], draw(c) { line(c, 0, 0, 0, -36, VWOOD.dark, 2.8); line(c, -16, -27, 16, -27, VWOOD.dark, 2.6); poly(c, [-15, -30, 15, -30, 14, -23, 6, -23, 7, -11, 3, -13, 0, -10, -4, -13, -7, -11, -6, -23, -14, -23], '#4f78a8'); poly(c, [-15, -30, -2, -30, -3, -12, -4, -13, -7, -11, -6, -23, -14, -23], '#7fa8cf'); rrect(c, 1, -19, 5, 5, 0.6, '#d9804e'); for (const s of [-1, 1]) for (let k = -1; k < 2; k++) line(c, s * 14.6, -26.6, s * 19, -26 + k * 2.4, '#e5c063', 1); circ(c, 0, -35.4, 5.4, '#ecd3a0'); circ(c, -2, -36, 0.9, '#3a2540'); circ(c, 2, -36, 0.9, '#3a2540'); line(c, -2, -33, 2, -33, '#8d3f45', 0.9); ell(c, 0, -39, 9.4, 2.6, VTHATCH.dark); ell(c, 0, -39.6, 9, 2, VTHATCH.top); poly(c, [-5, -40, -2.6, -47, 3, -46, 5, -40], VTHATCH.mid); poly(c, [-5, -40, -2.6, -47, 0, -46.6, -1, -40], VTHATCH.hi); } },
  v_stump: { box: [40, 32, 20, 24], sh: [-9, 0, 10, 0, 24, 6, 6, 7], draw(c) { for (const [x, y] of [[-12, 1.6], [11, 2], [-3, 3.4]]) poly(c, [x, y, x * 0.6 - 3, -5, x * 0.6 + 4, -5], x < 0 ? VWOOD.mid : VWOOD.deep); c.fillStyle = VWOOD.mid; c.fillRect(-8.5, -12, 17, 12); ell(c, 0, 0, 8.5, 3, VWOOD.mid); c.fillStyle = VWOOD.top; c.fillRect(-8.5, -12, 5, 11); c.fillStyle = VWOOD.deep; c.fillRect(4, -12, 4.5, 12.5); for (const x of [-5, -1, 2.4]) line(c, x, -8, x + 0.6, 0, VWOOD.dark, 1); ell(c, 0, -12, 9.4, 4.2, VWOOD.dark); ell(c, -0.3, -12.4, 8.4, 3.5, '#f0cf96'); c.strokeStyle = '#c08c54'; c.lineWidth = 0.8; for (const q of [6.2, 4, 1.8]) { c.beginPath(); c.ellipse(-0.6, -12.4, q, q * 0.42, 0, 0, TAU); c.stroke(); } line(c, 0, -12, 5, -10.6, '#9c6a40', 0.8); vBlades(c, -9, 3, 5, 0.8, 601); vBlades(c, 8, 3.4, 4, 0.7, 602); const m = (x, y, q) => { rrect(c, x - 0.9 * q, y - 4 * q, 1.8 * q, 4 * q, 0.6, '#f4e8d2'); ell(c, x, y - 4 * q, 3 * q, 1.9 * q, '#c8433f'); ell(c, x - 0.8 * q, y - 4.7 * q, 1.4 * q, 0.7 * q, '#ff9a86'); }; m(12, 3, 1); m(15, 5, 0.75); } },
  v_fallen: { box: [66, 34, 33, 26], sh: vRect(24, 11), draw(c) { poly(c, [-25, -12, 22, -15, 24, -1, -24, 1], VWOOD.dark); poly(c, [-25, -12, 22, -15, 23, -8, -25, -5], VWOOD.mid); poly(c, [-25, -12, 22, -15, 22, -12, -25, -9], VWOOD.hi); for (const [x, w] of [[-18, 12], [-2, 10], [8, 9]]) line(c, x, -5.4, x + w, -6, VWOOD.deep, 1); line(c, 6, -13, 11, -22, VWOOD.dark, 3); line(c, 5.6, -13.4, 10.4, -22, VWOOD.top, 1.2); ell(c, 23, -8, 4, 7.4, VWOOD.deep); ell(c, 23, -8, 3.1, 6.2, '#eac48a'); ell(c, 23, -8, 1.6, 3.4, '#b98450'); ell(c, -12, -11.4, 9, 2.6, '#4f9a3a'); ell(c, -14, -12.2, 5.4, 1.4, '#a4d654'); for (const x of [-24, -13, 0, 12, 21]) vBlades(c, x, 3 + (x % 2), 5, 0.8, 620 + x); vFlowers(c, -8, 3, 12, 621); } },
  v_bucket: { box: [24, 24, 12, 18], sh: [-5, 0, 6, 0, 13, 4, 4, 5], draw(c, v) { poly(c, [-6, -10, 6, -10, 4.4, 0, -4.4, 0], VWOOD.mid); poly(c, [-6, -10, -1.4, -10, -1.6, 0, -4.4, 0], VWOOD.top); poly(c, [3, -10, 6, -10, 4.4, 0, 2.4, 0], VWOOD.dark); c.fillStyle = '#6d6a86'; c.fillRect(-5.4, -4.6, 10.8, 1.6); ell(c, 0, -10, 6, 2.2, VWOOD.hi); ell(c, 0, -10, 4.9, 1.6, v ? '#5b2a35' : '#4d93c0'); ell(c, -1, -10.4, 2, 0.5, v ? '#ff9a3e' : '#d6f4ff'); c.strokeStyle = '#4b4870'; c.lineWidth = 1; c.beginPath(); c.arc(0, -10, 6, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); } },
  v_barrow: { box: [56, 36, 28, 28], sh: vRect(18, 10), draw(c) { line(c, 8, -9, 25, -12, VWOOD.dark, 2.8); line(c, 8, -9.8, 25, -12.8, VWOOD.hi, 0.9); line(c, 9, -8, 11, 0, VWOOD.dark, 2.6); for (const [x, y, q] of [[-8, -17, 5.5], [0, -19, 6.5], [7, -17, 5]]) { ell(c, x + 0.6, y + 1.4, q, q * 0.8, '#5e3c40'); ell(c, x, y, q * 0.92, q * 0.7, '#8d5d49'); ell(c, x - 1.4, y - 1.4, q * 0.45, q * 0.3, '#b98560'); } poly(c, [-17, -16, 14, -16, 10, -5, -12, -5], VWOOD.mid); poly(c, [-17, -16, -4, -16, -4, -5, -12, -5], VWOOD.top); line(c, -17, -16, 14, -16, VWOOD.hi, 1.5); circ(c, -14, -4.6, 5.4, VWOOD.deep); circ(c, -14.3, -5, 3.8, VWOOD.top); circ(c, -14, -4.6, 1.4, '#5b5684'); line(c, 3, -20, 13, -31 + 4, VWOOD.top, 1.6); poly(c, [0, -19, 5, -17, 2, -13], '#b9bdd4'); } },
  v_boat: { box: [84, 44, 42, 32], sh: vRect(30, 13), draw(c) { const B4 = '#4f86ad'; poly(c, [-34, -16, 30, -18, 24, 0, -24, 2], '#2f5479'); poly(c, [-34, -16, -4, -17, -5, 1.4, -24, 2], B4); poly(c, [-34, -16, -20, -16.4, -18, -9, -30, -9], '#8fc3dc'); line(c, -31, -8, 27, -10, '#24405f', 1); line(c, -27, -2, 25, -4, '#24405f', 1); poly(c, [-34, -16, -22, -23, 20, -24, 30, -18, 20, -14, -22, -12], VWOOD.deep); poly(c, [-28, -16.4, -20, -21, 18, -22, 24, -18, 17, -15.6, -20, -14], VWOOD.mid); line(c, -34, -16, -22, -12.4, '#ffe9c0', 1.8); line(c, -22, -12.4, 20, -14.4, '#ffe9c0', 1.8); line(c, 20, -14.4, 30, -18, '#d9c09a', 1.8); for (const x of [-10, 7]) poly(c, [x, -14, x + 5, -14.4, x + 4, -21.6, x - 1, -21.4], VWOOD.hi); line(c, -16, -20, 26, -30, VWOOD.top, 2); poly(c, [24, -30.6, 34, -32.4, 34, -29, 25, -28], VWOOD.hi); for (const x of [-22, -8, 10, 22]) vBlades(c, x, 3.4, 5, 0.8, 640 + x); } },
  v_basket: { box: [28, 26, 14, 20], sh: [-7, 0, 8, 0, 15, 4, 2, 5], draw(c, v) { const cols = v ? ['#fbf4e4', '#8fc3dc', '#e06a5a'] : ['#e8503a', '#ffb938', '#7cc46a']; poly(c, [-8, -8, 8, -8, 6, 0, -6, 0], '#b07c48'); poly(c, [-8, -8, -2, -8, -2, 0, -6, 0], '#dcae6c'); for (let k = 0; k < 5; k++) line(c, -7 + k * 3.4, -7, -5.4 + k * 2.8, -0.6, VWOOD.dark, 0.8); line(c, -7, -4, 7, -4, VWOOD.dark, 0.8); for (let k = 0; k < 5; k++) { ell(c, -5.4 + k * 2.7, -9 - (k % 2) * 1.6, 2.8, 2.3, cols[k % 3]); ell(c, -6 + k * 2.7, -10 - (k % 2) * 1.6, 1, 0.7, 'rgba(255,255,255,.7)'); } line(c, -8, -8, 8, -8, '#f0cf96', 1.6); c.strokeStyle = VWOOD.dark; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -8, 7.4, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); } },
  v_rocks: { box: [48, 36, 24, 28], sh: [-14, 0, 15, 0, 28, 7, 2, 8], draw(c, v) { const rock = (x, y, q) => { poly(c, [x - 10 * q, y, x - 9 * q, y - 8 * q, x - 3 * q, y - 14 * q, x + 5 * q, y - 13 * q, x + 10 * q, y - 6 * q, x + 10 * q, y + q], VSTONE.mid); poly(c, [x - 9 * q, y - 8 * q, x - 3 * q, y - 14 * q, x + 5 * q, y - 13 * q, x + q, y - 8 * q, x - 5 * q, y - 6 * q], VSTONE.hi); poly(c, [x + 5 * q, y - 13 * q, x + 10 * q, y - 6 * q, x + 10 * q, y + q, x + 2 * q, y + q, x + q, y - 8 * q], VSTONE.dark); poly(c, [x + 6 * q, y - 5 * q, x + 10 * q, y - 6 * q, x + 10 * q, y + q, x + 4 * q, y + q], VSTONE.deep); poly(c, [x - 10 * q, y, x - 9 * q, y - 8 * q, x - 5 * q, y - 6 * q, x - 4 * q, y], VSTONE.top); }; if (v !== 2) rock(7, -2, 0.8); rock(-4, 0, v === 2 ? 0.7 : 1); rock(v === 1 ? -14 : 12, 2, 0.45); ell(c, -7, -10, 3, 1.3, '#86b34e'); for (const x of [-15, -7, 2, 10, 16]) vBlades(c, x, 3.4, 5, 0.85, 660 + x + v * 9); vFlowers(c, -4, 4, 10, 670 + v); } },
  v_crop: { box: [24, 28, 12, 23], draw(c, v, on, p) {
    if (p.crop === 'cabbage') { for (let k = 0; k < 6; k++) { const a = k * 1.05 + v; ell(c, Math.cos(a) * 4.6, -3.4 + Math.sin(a) * 2.6, 4, 2.8, k % 2 ? '#3f8f4e' : '#5aa958', a); } ell(c, 0, -5.4, 4.8, 4, '#7cc46a'); ell(c, -1.2, -6.6, 2.9, 2, '#c4eb9c'); line(c, 0, -3, 1.4, -8, '#5aa958', 0.8); }
    else if (p.crop === 'carrot') { ell(c, 0, -1, 3, 1.8, '#e07a34'); ell(c, -0.6, -1.6, 1.6, 0.8, '#ffb878'); for (let k = -3; k <= 3; k++) { line(c, 0, -2, k * 2.1, -10 + Math.abs(k) * 1.1 - (v === k + 1 ? 2 : 0), k < 0 ? '#7cc548' : '#4a9a3e', 1.4); circ(c, k * 2.1, -10 + Math.abs(k) * 1.1, 1.4, k < 1 ? '#a4d654' : '#5fae40'); } }
    else { for (let k = -3; k <= 3; k++) { const x = k * 2.2, h = 13 + ((k * 7 + v * 3 + 21) % 4); line(c, x * 0.7, 0, x, -h, k < 1 ? '#d8b050' : '#a98238', 1.3); ell(c, x, -h - 2, 1.7, 3.8, k < 1 ? '#f0c64e' : '#c9963a', k * 0.08); ell(c, x - 0.6, -h - 3, 0.7, 2, '#fff0a8', k * 0.08); } }
  } },
};
let vCache = {};
function vSprite(p, on) {
  const key = p.kind + (p.v || 0) + (p.icon || '') + (p.crop || '') + (on ? 1 : 0);
  if (vCache[key]) return vCache[key];
  const a = VART[p.kind];
  return (vCache[key] = makeSprite(...a.box, (c) => a.draw(c, p.v || 0, on, p)));
}
const V_LIT = { v_hall: 1, v_barn: 1, v_lamp: 1 };
const vFlame = (c, x, y, s, t) => { const f = (k, col, ph) => poly(c, [x - 4.5 * k * s, y, x - 2.6 * k * s, y - 5 * k * s, x + Math.sin(t * 9 + ph) * 2 * k * s, y - (12 + Math.sin(t * 13 + ph) * 2.4) * k * s, x + 2.8 * k * s, y - 5 * k * s, x + 4.5 * k * s, y], col); f(1, '#ff7a2e', x); f(0.68, '#ffb938', x + 1); f(0.36, '#fff0a8', x + 2); };
const vSmoke = (c, x, y, t, ph) => { for (let k = 0; k < 3; k++) { const q = (t * 0.22 + ph + k / 3) % 1; circ(c, x + Math.sin(q * 5 + ph * 9) * 3 + q * 7, y - q * 26, 2.4 + q * 4.4, 'rgba(240,240,250,' + (0.42 * (1 - q)) + ')'); } };
/** The moving parts, drawn over the still sprite. */
const VLIVE = {
  v_hall(c, x, y, t) {
    vSmoke(c, x + 32, y - 110, t, 0.2);
    line(c, x - 30, y - 92, x - 30, y - 113, VWOOD.dark, 2.2); line(c, x - 30.6, y - 92, x - 30.6, y - 113, VWOOD.hi, 0.8); circ(c, x - 30, y - 113, 1.8, PAL.gold);
    c.fillStyle = '#d2473f'; c.beginPath(); c.moveTo(x - 29, y - 112); for (let k = 1; k <= 6; k++) c.lineTo(x - 29 + k * 3.4, y - 112 + Math.sin(t * 4 - k * 0.8) * k * 0.28); for (let k = 6; k >= 0; k--) c.lineTo(x - 29 + k * 3.4, y - 101 + Math.sin(t * 4 - k * 0.8) * k * 0.28 - k * 0.5); c.closePath(); c.fill(); circ(c, x - 20, y - 107 + Math.sin(t * 4 - 2) * 0.7, 2.2, '#ffd867');
  },
  v_smithy(c, x, y, t) { vSmoke(c, x - 20, y - 93, t, 0.6); const g = 0.5 + Math.sin(t * 7) * 0.2 + Math.sin(t * 11.3) * 0.14; c.globalAlpha = 0.5 + g * 0.4; c.drawImage(Spr.glow, x - 46, y - 38, 52, 46); c.globalAlpha = 1; vFlame(c, x - 21, y - 9, 0.62, t); vFlame(c, x - 16, y - 9, 0.46, t + 1); },
  v_oven(c, x, y, t) { vSmoke(c, x + 7, y - 39, t, 0.4); c.globalAlpha = 0.45 + Math.sin(t * 8) * 0.12; c.drawImage(Spr.glow, x - 13, y - 21, 24, 20); c.globalAlpha = 1; },
  v_brazier(c, x, y, t) { vFlame(c, x, y - 14, 0.9, t); },
};
function vDraw(c, p, x, y, t) {
  const on = V_LIT[p.kind] && nightAmount() > 0.3, sp = vSprite(p, on);
  const hide = VART[p.kind].big && Game.mode === 'play' && Math.abs(P.x - x) < sp.ax - 8 && P.y < y - 6 && P.y > y - sp.ay + 14; // never lose the player behind a big roof
  const ga = c.globalAlpha; if (hide) c.globalAlpha = 0.5 * ga;
  if (p.kind === 'v_crop' && p.crop === 'wheat') c.drawImage(sp.cv, x - sp.ax + Math.sin(t * 1.7 + x * 0.05) * 0.8, y - sp.ay, sp.w, sp.h); else c.drawImage(sp.cv, x - sp.ax, y - sp.ay, sp.w, sp.h);
  if (VLIVE[p.kind] && !hide) VLIVE[p.kind](c, x, y, t);
  c.globalAlpha = ga;
}
Object.keys(VART).forEach((k) => { SAGA_PROP[k] = vDraw; });
SAGA_PROP.v_block = () => {};
SAGA_PROP.v_laundry = (c, p, x, y, t) => { // washing on a line, moving in the wind
  for (const s of [-1, 1]) { vPost(c, x + s * 30, y, 34, 3.4); line(c, x + s * 30 - 5, y - 32, x + s * 30 + 5, y - 32, VWOOD.dark, 2); }
  c.strokeStyle = '#f3ead6'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 30, y - 32); c.quadraticCurveTo(x, y - 27, x + 30, y - 32); c.stroke();
  [[-23, 11, 15, '#fbf4e4', '#d8cfd8'], [-9, 9, 12, '#e06a5a', '#b04a50'], [3, 12, 17, '#8fc3dc', '#6596ba'], [18, 8, 13, '#ffe08a', '#d8ac5a']].forEach(([o, w, h, a, b], k) => {
    const sw = Math.sin(t * 1.9 + k * 0.9) * 2.4, X = x + o, Y = y - 29.6 + Math.abs(o) * -0.05;
    poly(c, [X, Y, X + w, Y, X + w + sw, Y + h, X + w * 0.5 + sw, Y + h + 1, X + sw, Y + h - 0.6], a); poly(c, [X + w * 0.62, Y, X + w, Y, X + w + sw, Y + h, X + w * 0.72 + sw, Y + h + 0.6], b); circ(c, X + 1, Y, 0.9, VWOOD.mid); circ(c, X + w - 1, Y, 0.9, VWOOD.mid); });
};
SAGA_PROP.v_cat = (c, p, x, y, t) => { // the village cat, asleep on the warm wall
  const b = Math.sin(t * 1.6) * 0.5, Y = y - 16; ell(c, x + 1.4, Y + 0.6, 8, 2, VINK + '.3)'); ell(c, x, Y - 3 - b * 0.4, 7, 4.2 + b * 0.3, '#d9833c'); ell(c, x - 1.6, Y - 4.8 - b * 0.4, 4.2, 2, '#ffb868'); for (const o of [-1, 2, 5]) line(c, x + o, Y - 6.6 - b * 0.4, x + o + 0.8, Y - 4, '#a9572c', 1);
  c.strokeStyle = '#d9833c'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 6, Y - 1.6); c.quadraticCurveTo(x + 9.6, Y + 5 + Math.sin(t * 0.9) * 1.4, x + 6.4, Y + 8); c.stroke();
  circ(c, x - 6, Y - 3.4, 3.6, '#e2924a'); poly(c, [x - 9, Y - 5, x - 8.6, Y - 9, x - 6, Y - 6.6], '#e2924a'); poly(c, [x - 5.6, Y - 6.6, x - 3.6, Y - 9, x - 3, Y - 5], '#b9632f'); line(c, x - 8.2, Y - 3, x - 6.8, Y - 3, '#4a2433', 0.8); line(c, x - 5.2, Y - 3, x - 4, Y - 3, '#4a2433', 0.8);
};
VART.v_laundry = { sh: [-32, 0, -28, 0, -10, 7, -13, 8, 28, 0, 32, 0, 50, 7, 47, 8, 46, 6, 8, 2, -16, 6, -12, 8] };
{ const bs = buildSprites; buildSprites = function () { bs(); vCache = {}; vSunCv = null; }; }

// ---------- Ground: earth roads, the cobbled square, the terrace, cast shadows ----------
/** Fills a band of trodden ground along a line, with a wandering edge. */
function vBand(c, pts, r, grow, seed) {
  c.beginPath();
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, ay] = pts[s], [bx, by] = pts[s + 1], n = Math.ceil((dist(ax, ay, bx, by) * TILE) / 9);
    for (let k = 0; k <= n; k++) { const x = lerp(ax, bx, k / n) * TILE, y = lerp(ay, by, k / n) * TILE, q = r * (0.9 + vnoise(x * 0.035, y * 0.035, seed) * 0.24) * (1 + 0.42 * clamp((dist(x / TILE, y / TILE, 34.5, 53.5) - 9.5) / 3, 0, 1)) + (grow > 0 ? grow * clamp((11.6 - dist(x / TILE, y / TILE, 34.5, 53.5)) / 1.6, -0.5, 1) : grow), ox = (vnoise(x * 0.03, y * 0.03, seed + 1) - 0.5) * 7; c.moveTo(x + ox + q, y); c.arc(x + ox, y, Math.max(1, q), 0, TAU); }
  }
  c.fill();
}
/** How far a point is outside the nearest road or lane (px); negative means on it. */
function vOffRoad(x, y) {
  let m = Math.hypot((x - VIL.cx * TILE) / VIL.rx, (y - VIL.cy * TILE) / VIL.ry) * 4.6 - TILE * 4.6 - 7;
  const seg = (p, r) => { for (let i = 0; i < p.length - 1; i++) { const ax = p[i][0] * TILE, ay = p[i][1] * TILE, dx = p[i + 1][0] * TILE - ax, dy = p[i + 1][1] * TILE - ay, k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); m = Math.min(m, Math.hypot(x - ax - dx * k, y - ay - dy * k) - r); } };
  for (const p of VIL.roads) seg(p, 33 * (1 + 0.42 * clamp((dist(x / TILE, y / TILE, 34.5, 53.5) - 9.5) / 3, 0, 1))); for (const [p, r] of VIL.lanes) seg(p, r);
  return m;
}
/** Sunlight over the village, 0 (deep shade) to 1 (full sun); 0.6 is ordinary daylight. Tile coordinates. */
const VSUN = { pools: [[34.2, 53.2, 6.2, 0.34], [40.2, 51.2, 3.4, 0.22], [37.2, 60.2, 3.6, 0.26], [30.5, 48, 2.8, 0.16], [29.6, 60.2, 2.4, 0.14]], shade: null };
function vSun(x, y) {
  if (!VSUN.shade) { // under the trees, and on the far side of every building
    VSUN.shade = [];
    for (let ty = 40; ty < 68; ty++) for (let tx = 21; tx < 50; tx++) if (TREE_O(W.obj[ti(tx, ty)])) VSUN.shade.push([tx + 1.0, ty + 0.7, 2.3, 0.34]);
    for (const p of W.props) { const q = { house: 1.7, v_hall: 2.1, v_barn: 2, v_smithy: 1.9 }[p.kind]; if (q && dist(p.x / TILE, p.y / TILE, 34.5, 53.5) < 14) VSUN.shade.push([p.x / TILE + 1.15, p.y / TILE + 0.1, q, 0.24]); }
  }
  const d = dist(x, y, 34.5, 53.5), n = vnoise(x * 0.42, y * 0.42, 77) - 0.5;
  let v = 0.6 + n * 0.16 - 0.3 * clamp((d - 8) / 3.5 + n, 0, 1);
  for (const [a, b, r, k] of VSUN.pools) { const q = 1 - dist(x, y, a, b) / r; if (q > 0) v += k * q * q * (3 - 2 * q); }
  let s = 0; for (const [a, b, r, k] of VSUN.shade) { const q = 1 - dist(x, (y - b) * 1.35 + b, a, b) / r; if (q > 0) s = Math.max(s, k * q * (2 - q)); }
  return clamp(lerp(clamp(v - s, 0.08, 1), 0.6, clamp((d - 13) / 3.5, 0, 1)), 0, 1); // and back to plain daylight before the meadow begins
}
/** Turf made of single blades: dark at the root, bright at the tip, yellow in the sun and blue-green in the shade. */
const VTURF = [['#1d5a48', '#2d7a4c', '#4a9a55', '#6fb862'], ['#3a8238', '#58a63e', '#86c94c', '#b4e264'], ['#5b9a34', '#86c23c', '#c0e252', '#f0f58c']];
function vTurf(c, x0, y0, x1, y1, mine) {
  const step = 7;
  for (let gy = Math.floor((y0 * TILE - 10) / step); gy * step < y1 * TILE + 12; gy++) {
    const lay = [[], [], []];
    for (let gx = Math.floor((x0 * TILE - 8) / step); gx * step < x1 * TILE + 8; gx++) {
      const h = hash2(gx, gy, 701), x = (gx + h) * step, y = (gy + hash2(gx, gy, 702)) * step, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      if (!mine(tx, ty)) continue;
      const off = vOffRoad(x, y); if (off < 2.5) continue;
      const lip = off < 13, d = dist(tx, ty, 34, 53), h2 = hash2(gx, gy, 703);
      const out = clamp((d - 8.6) / 3.2, 0, 1); if (h2 > (lip ? 1.01 : 0.8) * (1 - out)) continue; // full by the paths, thinning toward the open meadow
      const L = vSun(x / TILE, y / TILE) + (h - 0.5) * 0.2, k = L < 0.44 ? 0 : L < 0.72 ? 1 : 2;
      lay[k].push([x, y, (lip ? 7.6 : 5) + h2 * 4.5, h]);
    }
    for (let k = 0; k < 3; k++) if (lay[k].length) for (let m = 0; m < 4; m++) {
      c.fillStyle = VTURF[k][m]; c.beginPath();
      for (const [x, y, l, h] of lay[k]) { const o = (m - 1.5) * 1.5 * (h > 0.5 ? 1 : -1), a = o * 0.13 + (h - 0.5) * 0.5, q = l * (m === 3 ? 0.8 : 1); c.moveTo(x + o - 1, y); c.lineTo(x + o + Math.sin(a) * q, y - Math.cos(a) * q); c.lineTo(x + o + 1.1, y); }
      c.fill();
    }
    for (let k = 0; k < 3; k++) for (const [x, y, l, h] of lay[k]) if ((h * 997) % 1 < 0.03) { const col = ['#ffffff', '#ffd23e', '#ff9ec4', '#b9a0ff'][Math.floor(h * 41) % 4]; for (let q = 0; q < 4; q++) circ(c, x + Math.cos(q * 1.57) * 1.5, y - l + Math.sin(q * 1.57) * 1.5, 1.15, col); circ(c, x, y - l, 0.9, '#f08a2c'); }
  }
}
let vStonesCache = null;
/** The square's cobbles: rings of stones around the fire, thinning out into the grass at the rim. */
function vCobbles() {
  if (vStonesCache) return vStonesCache;
  const R = vRand(777), L = [], X = VIL.cx * TILE, Y = (VIL.cy - 0.05) * TILE, asp = VIL.ry / VIL.rx, max = VIL.rx * TILE;
  for (let r = 25, ring = 0; r < max + 6; r += 11.4, ring++) {
    const n = Math.round((TAU * r * 0.93) / 14.5), off = R() * TAU, band = ring === 1 || ring === 8;
    for (let k = 0; k < n; k++) {
      const a = off + ((k + (R() - 0.5) * 0.22) / n) * TAU, out = r / max, x = X + Math.cos(a) * r, y = Y + Math.sin(a) * r * asp;
      if (out > 0.93 && R() < (out - 0.9) * 5.5) continue; // gaps along the rim
      L.push({ x, y, w: 13 * (0.88 + R() * 0.16), h: 10.4 * (0.88 + R() * 0.14) * (0.86 + 0.14 * Math.abs(Math.sin(a))), a: Math.atan2(Math.cos(a) * asp, -Math.sin(a)), k: R(), m: R(), band, moss: out > 0.75 && R() < 0.16 });
    }
  }
  return (vStonesCache = L);
}
function vilPaint(cv, cx, cy) {
  const x0 = cx * CH, y0 = cy * CH, x1 = x0 + CH, y1 = y0 + CH, T = VIL.terrace;
  if (x1 < 22 || x0 > 49 || y1 < 42 || y0 > 67) return;
  const c = cv.getContext('2d'), px0 = x0 * TILE, py0 = y0 * TILE, px1 = x1 * TILE, py1 = y1 * TILE;
  c.save(); c.setTransform(CH_RES, 0, 0, CH_RES, -px0 * CH_RES, -py0 * CH_RES);
  const inT = (x, y) => x >= T.x0 && x <= T.x1 && y >= T.y0 && y <= T.fy;
  // stay off the wild plateaus, the grove walls and their shadows; those are painted by levels.js
  const mine = (x, y) => { if (!inMap(x, y) || dist(x + 0.5, y + 0.5, 34.5, 53.5) > 12.4 || W.biome[ti(x, y)] !== B.GRASS) return false; for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 0; dx++) { const X = x + dx, Y = y + dy; if ((lvOf(X, Y) || faceAt(X, Y)) && !inT(X, Y)) return false; } const g = W.ground[ti(x, y)]; return g === G.GRASS || g === G.PATH || g === G.CAMP; };
  const all = VIL.roads.map((p, i) => [p, 33, i * 5 + 3]).concat(VIL.lanes.map(([p, r], i) => [p, r, i * 7 + 60]));
  // where a road leaves the village it runs on over the first old path tiles, so the two kinds of road melt together
  c.save(); c.beginPath();
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const d = dist(x + 0.5, y + 0.5, 34.5, 53.5); if (d > 9 && d < 17.5 && inMap(x, y) && !lvOf(x, y) && !faceAt(x, y) && (W.ground[ti(x, y)] === G.PATH || W.ground[ti(x, y)] === G.GRASS)) c.rect(x * TILE, y * TILE, TILE + 0.5, TILE + 0.5); }
  c.clip();
  for (const [pts] of all.slice(0, 5)) for (let i = 0; i < pts.length - 1; i++) { // a soft worn shoulder over the stepped edge of the tiles
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(dist(ax, ay, bx, by) * 2.2);
    for (let k = 0; k <= n; k++) { const x = lerp(ax, bx, k / n), y = lerp(ay, by, k / n), d = dist(x, y, 34.5, 53.5); if (d < 11 || d > 17) continue; const q = (47 + 10 * Math.sin(clamp((d - 11) / 6, 0, 1) * Math.PI)) * (0.92 + hash2(k, i, 8) * 0.14); lvSoft(c, x * TILE, y * TILE, q, q, 'rgba(216,190,130,.55)'); }
  }
  c.restore();
  c.save(); c.beginPath(); let any = false;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (mine(x, y)) { c.rect(x * TILE, y * TILE, TILE + 0.5, TILE + 0.5); any = true; }
  if (!any) { c.restore(); c.restore(); return; }
  c.clip();
  // 1. turf where the square tiles of path were, so the roads can be laid again with soft edges
  c.fillStyle = PAL.land[B.GRASS][1];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (mine(x, y) && W.ground[ti(x, y)] !== G.GRASS) { c.fillRect(x * TILE, y * TILE, TILE + 0.5, TILE + 0.5); }
  // 2. roads and lanes: a dark lip of turf, damp earth, dry earth, then the worn middle
  for (const [grow, col] of [[3.6, '#5f9a3c'], [1.6, '#a07c48'], [-1.2, '#d6ba7c']]) { c.fillStyle = col; for (const [p, r, s] of all) vBand(c, p, r, grow, s); }
  c.globalAlpha = 0.55; c.fillStyle = PAL.path[B.GRASS]; for (const [p, r, s] of all) vBand(c, p, r * 0.62, 0, s + 2); c.globalAlpha = 1;
  { c.fillStyle = '#d2b476'; c.beginPath(); c.ellipse(VIL.cx * TILE, VIL.cy * TILE, VIL.rx * TILE + 9, VIL.ry * TILE + 9, 0, 0, TAU); c.fill(); }
  // pebbles and ruts
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let k = 0; k < 3; k++) {
    const h = hash2(x * 3 + k, y, 41), h2 = hash2(x, y * 3 + k, 42), X = (x + h) * TILE, Y = (y + h2) * TILE;
    if (!mine(x, y) || W.ground[ti(x, y)] === G.GRASS) continue;
    if (k < 2) { ell(c, X + 0.9, Y + 0.9, 2 + h2, 1.4 + h2 * 0.6, 'rgba(90,60,70,.28)'); ell(c, X, Y, 1.9 + h2, 1.3 + h2 * 0.6, h > 0.5 ? '#b9a893' : '#e9d9ae'); } else line(c, X, Y, X + 7, Y + (h - 0.5) * 3, 'rgba(140,100,60,.25)', 1.4);
  }
  vTurf(c, x0, y0, x1, y1, mine);
  // 3. the field and the hen run
  const plot = (a, b, w, h, cols, rows) => { a *= TILE; b *= TILE; w *= TILE; h *= TILE; rrect(c, a - 2, b - 2, w + 4, h + 4, 8, '#6f9f3f'); rrect(c, a, b, w, h, 7, cols[0]); if (rows) for (let j = 0; j < rows; j++) { const yy = b + 5 + (j + 0.5) * ((h - 8) / rows); rrect(c, a + 4, yy - 7, w - 8, 14, 6, cols[1]); rrect(c, a + 5, yy - 7, w - 11, 5, 2.5, cols[2]); for (let k = 0; k < 16; k++) circ(c, a + 8 + hash2(k, j, 5) * (w - 16), yy - 3 + hash2(k, j, 6) * 9, 1.3, k % 2 ? cols[3] : cols[2]); } else for (let k = 0; k < 40; k++) line(c, a + 5 + hash2(k, 1, 5) * (w - 14), b + 5 + hash2(k, 2, 5) * (h - 10), a + 9 + hash2(k, 1, 5) * (w - 14), b + 5 + hash2(k, 2, 5) * (h - 10) + hash2(k, 3, 5) * 3 - 1.5, k % 2 ? cols[2] : cols[1], 1.1); };
  plot(35.62, 59.05, 3.55, 2.62, ['#7b5145', '#94654b', '#b98560', '#5e3c40'], 3);
  plot(35.62, 62.05, 3.6, 1.68, ['#c9a96e', '#a98a56', '#ecd59a'], 0);
  // 4. the cobbled square
  {
    const X = VIL.cx * TILE, Y = VIL.cy * TILE;
    c.fillStyle = '#857266'; c.beginPath(); c.ellipse(X, Y, VIL.rx * TILE - 5, VIL.ry * TILE - 5, 0, 0, TAU); c.fill();
    for (const s of vCobbles()) {
      if (s.x < px0 - 12 || s.x > px1 + 12 || s.y < py0 - 12 || s.y > py1 + 12) continue;
      const col = s.band ? vMix('#a895a4', '#8f82a0', s.k) : vMix(s.m < 0.3 ? '#d8c3a4' : '#cdc3b8', s.m < 0.6 ? '#b3a69c' : '#c2ac90', s.k);
      c.save(); c.translate(s.x, s.y); c.rotate(s.a);
      rrect(c, -s.w / 2 + 0.7, -s.h / 2 + 0.9, s.w, s.h, 3.4, '#64566a'); rrect(c, -s.w / 2, -s.h / 2, s.w, s.h, 3.4, col); c.restore();
      ell(c, s.x - 1.6, s.y - 1.7, s.w * 0.27, s.h * 0.2, vMix(col, '#fff6e0', 0.5)); ell(c, s.x + 2.4, s.y + 2.6, s.w * 0.26, s.h * 0.14, vMix(col, '#5d5378', 0.25));
      if (s.moss) { ell(c, s.x + 4, s.y + 4, 4, 2.4, '#86b34e'); ell(c, s.x + 3.4, s.y + 3.4, 2, 1, '#b2d866'); }
    }
    // soot and warmth around the fire pit
    lvSoft(c, X, Y - 2, 24, 15, 'rgba(70,45,55,.5)');
    for (let k = 0; k < 44; k++) { const a = (k / 44) * TAU + hash2(k, 1, 9) * 0.1, q = 0.99 + hash2(k, 2, 9) * 0.07; vBlades(c, X + Math.cos(a) * VIL.rx * TILE * q, Y + Math.sin(a) * VIL.ry * TILE * q + 3, 4, 0.7, 300 + k); }
  }
  // 5. the terrace: turf on top, a dressed stone retaining wall, broad steps
  {
    const a = T.x0 * TILE, b = T.y0 * TILE, e = (T.x1 + 1) * TILE, f = T.fy * TILE, base = f + TILE, sa = T.s0 * TILE, se = (T.s1 + 1) * TILE;
    lvShadeCol = '#7f7cc4'; lvShade(c, () => { poly(c, [e, b + 6, e + 19, b + 24, e + 19, base + 14, se + 12, base + 14, se, base, e, base], lvShadeCol); poly(c, [a, base, sa, base, sa, base + 13, a + 13, base + 13], lvShadeCol); }, 0.8);
    rrect(c, a, b, e - a, f - b + 2, [10, 10, 0, 0], '#a9d564');
    for (let k = 0; k < 170; k++) { const X = a + 9 + hash2(k, 5, 3) * (e - a - 20); vBlades(c, X, b + 10 + (k / 170) * (f - b - 14), 4, 0.62, 400 + k); }
    c.fillStyle = '#a8894f'; vBand(c, [[30.5, 46.7], [30.5, 48.2]], 26, 1.6, 31); c.fillStyle = '#d2b476'; vBand(c, [[30.5, 46.7], [30.5, 48.2]], 26, -1, 31); vBand(c, [[28.8, 47.5], [32.2, 47.5]], 8, 0, 32);
    c.fillStyle = 'rgba(255,255,225,.55)'; c.fillRect(a + 8, b, e - a - 16, 2.2); // the far edge catches the light
    vStones(c, a, b + 8, 5, f - b, 501, VSTONE, 9); vStones(c, e - 6, b + 8, 6, f - b, 502, { hi: VSTONE.mid, top: VSTONE.dark, mid: '#6b6684', dark: '#5a5578', deep: VSTONE.deep }, 9);
    vStones(c, a, f, e - a, TILE, 503, VSTONE, 8);
    { const g = c.createLinearGradient(0, f, 0, base); g.addColorStop(0, 'rgba(255,244,214,.2)'); g.addColorStop(0.5, VINK + '0)'); g.addColorStop(1, VINK + '.45)'); c.fillStyle = g; c.fillRect(a, f, e - a, TILE); }
    for (let x = a; x < e; x += 10.7) { rrect(c, x + 0.4, f - 4, 10, 6.6, 2, vMix(VSTONE.top, VSTONE.mid, hash2(x, 1, 3) * 0.8)); rrect(c, x + 1, f - 4, 8, 1.6, 0.8, VSTONE.hi); } // coping stones
    for (const x of [a + 6, a + 22, e - 24, e - 9]) { ell(c, x, f + 3, 6, 3.6, '#4f9a3a'); ell(c, x - 1.4, f + 1.6, 4, 2, '#93d24a'); line(c, x + 2, f + 4, x + 3, f + 15, '#3f8f3c', 1.6); ell(c, x + 3.6, f + 11, 2.2, 1.4, '#7cc548'); ell(c, x + 2.4, f + 15, 2, 1.3, '#4f9a3a'); }
    for (let k = 0; k < 6; k++) { const y = f - 3 + k * 6.2; c.fillStyle = vMix('#efe6d2', '#cfc6bb', k / 6); c.fillRect(sa, y, se - sa, 4.4); c.fillStyle = '#fffaec'; c.fillRect(sa, y, se - sa, 1.1); c.fillStyle = '#8d86a0'; c.fillRect(sa, y + 4.2, se - sa, 2); for (let q = 0; q < 4; q++) { c.fillStyle = VINK + '.2)'; c.fillRect(sa + 12 + q * 24 + (k % 2) * 11, y + 0.6, 0.9, 3.8); } }
    for (const x of [sa - 1, se - 6]) { vStones(c, x, f - 5, 7, TILE + 8, 510 + x, VSTONE, 8); rrect(c, x - 1, f - 7, 9, 5, 1.6, VSTONE.top); rrect(c, x, f - 7, 6, 1.4, 0.7, VSTONE.hi); }
  }
  // 6. every new thing throws its shadow down and to the right; one merged shape, so shadows never pile up
  lvShadeCol = '#7f7cc4';
  lvShade(c, () => { c.beginPath(); for (const p of W.props) { const a = VART[p.kind]; if (!a || !a.sh || p.x < px0 - 130 || p.x > px1 + 80 || p.y < py0 - 90 || p.y > py1 + 60) continue; const s = a.sh; for (let q = 0; q < s.length; q += 8) { c.moveTo(p.x + s[q], p.y + s[q + 1]); for (let i = q + 2; i < q + 8; i += 2) c.lineTo(p.x + s[i], p.y + s[i + 1]); c.closePath(); } } c.fill(); }, 0.72);
  c.restore(); c.restore();
}
{ const gc = getChunk; getChunk = function (cx, cy) { const fresh = !chunks.has(cx + ',' + cy), cv = gc(cx, cy); if (fresh) { vilPaint(cv, cx, cy); vSunlight(cv, cx, cy); } return cv; }; }

// ---------- Daylight: sun pools on the square, the outskirts fall into cool shade ----------
let vSunCv = null;
// Painted into the cached ground, so it costs nothing per frame.
function vSunlight(cv, cx, cy) {
  const X0 = 17, Y0 = 36, N = 35, q = 6; // tiles covered, and cells per tile
  if (cx * CH > X0 + N || cy * CH > Y0 + N || (cx + 1) * CH < X0 || (cy + 1) * CH < Y0) return;
  if (!vSunCv) {
    vSunCv = [0, 1].map(() => { const cv = document.createElement('canvas'); cv.width = cv.height = N * q; return cv; });
    const cs = vSunCv.map((cv) => cv.getContext('2d')), im = cs.map((c) => c.createImageData(N * q, N * q));
    for (let j = 0; j < N * q; j++) for (let i = 0; i < N * q; i++) {
      const L = vSun(X0 + (i + 0.5) / q, Y0 + (j + 0.5) / q), o = (j * N * q + i) * 4, dk = clamp((0.6 - L) / 0.5, 0, 1), hi = clamp((L - 0.6) / 0.4, 0, 1);
      im[0].data.set([18, 74, 104, dk * 150], o); im[1].data.set([255, 214, 110, hi * 92], o);
    }
    cs.forEach((c, k) => c.putImageData(im[k], 0, 0));
  }
  const c = cv.getContext('2d'), k = CH_RES * TILE, a = (X0 - cx * CH) * k, b = (Y0 - cy * CH) * k;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true;
  c.globalCompositeOperation = 'multiply'; c.drawImage(vSunCv[0], a, b, N * k, N * k);
  c.globalCompositeOperation = 'soft-light'; for (let n = 0; n < 2; n++) c.drawImage(vSunCv[1], a, b, N * k, N * k);
  c.restore();
}

// ---------- Light at night ----------
const V_GLOW = { v_lamp: [-43, 74, 1], v_brazier: [-20, 60, 0.9], v_smithy: [-16, 78, 0.9], v_oven: [-12, 44, 0.7, 1], v_hall: [-24, 92, 0.7, 1], v_barn: [-22, 60, 0.4, 1] }; // height, size, strength, 1 = glow only
{
  const dl = drawLight; drawLight = function (x0, y0, s) {
    // lend the lamps to the darkness layer, which knows how to cut a pool of light around a stall
    const n = W.props.length, near = [];
    if (nightAmount() > 0.02) for (const p of W.props) { const q = V_GLOW[p.kind]; if (q && Math.abs(p.x - P.x) < 700 && Math.abs(p.y - P.y) < 700 && !veiled(p.x, p.y)) near.push([p, q]); }
    for (const [p, q] of near) if (!q[3]) W.props.push({ kind: 'stall', x: p.x, y: p.y + q[0] + 32 });
    dl(x0, y0, s);
    W.props.length = n;
    if (!near.length) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [p, q] of near) { ctx.globalAlpha = 0.19 * q[2] * nightAmount() * (0.94 + Math.sin(Game.time * 7 + p.x) * 0.06); ctx.drawImage(Spr.glow, p.x - q[1], p.y + q[0] - q[1] * 0.8, q[1] * 2, q[1] * 1.8); }
    ctx.restore();
  };
}

// ---------- Name tags ----------
const NAME_OF = { maren: 'Captain Maren', odo: 'Odo the Tinker', mira: 'Mira the Trader', bram: 'Bram the Mapmaker', tamsin: 'Tamsin the Scout', marl: 'Marl the Prospector', wren: 'Wren the Herbalist', fenwick: 'Fenwick', odessa: 'Odessa the Shipwright', garrick: 'Garrick the Bogsmith', nella: 'Nella', finn: 'Finn', cirrus: 'Old Cirrus' };
const nameOf = (p) => (p.fol !== undefined ? { bram: 'Bram', tamsin: 'Tamsin', mira: 'Mira' }[p.who] : NAME_OF[p.who] || (VILLAGERS[p.who] && VILLAGERS[p.who].name));
const TAG_R = 2.5 * TILE;
function drawNameTags(dt) {
  if (Game.mode !== 'play') return;
  const cam = Game.cam, s = cam.scale * DPR, vw = Game.vw / cam.scale, vh = Game.vh / cam.scale, t = Game.time;
  const mw = MAP_W * TILE, mh = (P.y < OVER_H * TILE ? OVER_H : MAP_H) * TILE;
  const x0 = clamp(cam.x, vw / 2, Math.max(vw / 2, mw - vw / 2)) - vw / 2, y0 = clamp(cam.y, vh / 2, Math.max(vh / 2, mh - vh / 2)) - vh / 2;
  const quiet = uiBusy() || Game.cine || Game.hold || (typeof Saga !== 'undefined' && Saga.lock);
  const list = [];
  for (const p of W.props) {
    if (p.kind !== 'npc') continue;
    const d = dist(p.x, p.y, P.x, P.y);
    let want = !quiet && d < TAG_R && !veiled(p.x, p.y) && !!nameOf(p);
    if (want && p.fol !== undefined && (P.moving || creatures.some((c) => !c.dead && dist(c.x, c.y, P.x, P.y) < 220))) want = false; // travelling friends only introduce themselves when you stop
    if (want || p.tagA > 0.01) list.push([p, d, want]);
  }
  if (!list.length) return;
  list.sort((a, b) => (b[0] === Game.target) - (a[0] === Game.target) || a[1] - b[1]);
  ctx.setTransform(s, 0, 0, s, Math.round(-x0 * s), Math.round(-y0 * s));
  const fs = Math.max(11, 13 / cam.scale), h = fs + 6; // never smaller than 13 screen pixels, so it reads on a phone
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  const boxes = [], tg = Game.target;
  // where the action prompt sits (drawn in render.js), so a tag never lies on top of it
  let pr = null; if (tg && !uiBusy()) { ctx.font = '600 11px Fredoka,system-ui,sans-serif'; const w = ctx.measureText(tg.act).width + (Game.touch ? 14 : 30), ty = tg.y - (tg.kind === 'tower' ? 96 : tg.kind === 'stone' ? 82 : tg.kind === 'glyph' ? 26 : 52); pr = [tg.x - w / 2 - 2, ty - 14, tg.x + w / 2 + 2, ty + 12]; }
  ctx.font = '600 ' + fs + 'px Fredoka,system-ui,sans-serif';
  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  for (const [p, , want0] of list) {
    const name = nameOf(p); if (!name) continue;
    const w = ctx.measureText(name).width + 16, x = clamp(p.x, x0 + w / 2 + 4, x0 + vw - w / 2 - 4);
    let rest = p.y - 51; // bottom edge of the plate
    const own = p === tg && pr; if (own) rest = pr[1];
    else if (pr && hit([x - w / 2, rest - h, x + w / 2, rest + 5], pr)) rest = pr[1] - 1;
    const box = [x - w / 2, rest - h - 5, x + w / 2, rest + 4], want = want0 && !boxes.some((b) => hit(box, b));
    if (want) boxes.push(box);
    p.tagA = clamp((p.tagA || 0) + (want ? dt / 0.22 : -dt / 0.3), 0, 1);
    if (p.tagA <= 0) continue;
    p.tagY = p.tagA < 0.05 || p.tagY === undefined ? rest - p.y : lerp(p.tagY, rest - p.y, 1 - Math.exp(-dt * 14));
    const a = p.tagA * p.tagA * (3 - 2 * p.tagA), y = p.y + p.tagY + (1 - a) * 5 + Math.sin(t * 4) * 1.5, top = y - h;
    ctx.globalAlpha = a * 0.55; ctx.drawImage(Spr.glow, x - w * 0.72, top - h * 0.75, w * 1.44, h * 2.5); // the soft light around it
    ctx.globalAlpha = a;
    rrect(ctx, x - w / 2, top, w, h, h / 2, 'rgba(15,31,41,.9)');
    ctx.strokeStyle = 'rgba(255,201,104,.85)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.roundRect(x - w / 2 + 0.6, top + 0.6, w - 1.2, h - 1.2, h / 2 - 0.6); ctx.stroke();
    if (!own) poly(ctx, [p.x - 4, y - 0.4, p.x + 4, y - 0.4, p.x, y + 4.6], 'rgba(15,31,41,.9)');
    ctx.fillStyle = '#ffeec4'; ctx.fillText(name, x, top + h / 2 + fs * 0.35);
    const q = 3.4 + Math.sin(t * 3 + p.y) * 0.9, sy = top - 1; // a little star of light on the rim
    ctx.drawImage(Spr.glow, x - 9, sy - 9, 18, 18);
    poly(ctx, [x, sy - q * 1.5, x + q * 0.34, sy - q * 0.34, x + q * 1.1, sy, x + q * 0.34, sy + q * 0.34, x, sy + q * 1.2, x - q * 0.34, sy + q * 0.34, x - q * 1.1, sy, x - q * 0.34, sy - q * 0.34], '#fffbe6');
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left'; ctx.setTransform(1, 0, 0, 1, 0, 0);
}
{ const rd = render; render = function (dt) { vilRaise(); rd(dt); drawNameTags(dt); }; }
