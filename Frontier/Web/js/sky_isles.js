'use strict';
/* sky_isles.js: where everything in the Sky Islands is.
   The whole zone is one rectangle, x 0-175, y 520-679 (SKY_BOX). Every island, bridge, terrace, chest and creature is a row in a table here;
   style_sky.js paints it and sky_fall.js lets you fall off it.
   Heights: the south is level 0. The grand stair in Skyhold goes up to level 1, and everything north, west and east of it is built on level 1,
   so those islands have a "base" of 1 and only what stands above their base is drawn as raised. */

const SKY_BOX = { x0: 0, y0: 520, x1: 176, y1: 680 };
const SKY_AT = { arrive: [20.5, 661.0], well: [20.5, 663.0], fire: [83.5, 658.0], stone: [92.5, 548.5] };
const TH = { MEADOW: 0, GARDEN: 1, CITY: 2, GOLD: 3, STORM: 4, HIGH: 5 };
const SKY_TALL = [O.TALLGRASS, O.FERN, O.TALLGRASS, O.REED, O.DRYBUSH, O.TALLGRASS]; // what grows tall there (all of it can be cut)
// id, look, middle x, y, half width, half height, base level, shape seed
const SKY_ISLES = [
  ['arrival', TH.MEADOW, 20.5, 660.5, 6.6, 6.7, 0, 1], ['field', TH.MEADOW, 39, 662, 9.2, 6.4, 0, 2], ['lookout', TH.MEADOW, 38.5, 641, 6.8, 5.8, 0, 3], ['arch', TH.MEADOW, 60, 656, 7.2, 6.2, 0, 4], ['cloudrest', TH.MEADOW, 83.5, 657, 9.2, 7.6, 0, 5], ['west', TH.MEADOW, 7.5, 648, 3.7, 3.4, 0, 6],
  ['gate', TH.GARDEN, 106.5, 661, 6, 5.4, 0, 7], ['prisms', TH.GARDEN, 122.5, 649, 7.6, 6.2, 0, 8], ['shards', TH.GARDEN, 123.5, 670, 6.6, 4.5, 0, 9], ['garden', TH.GARDEN, 143.5, 660, 11.2, 8.8, 0, 10], ['chimeisle', TH.GARDEN, 106.5, 641.5, 3.7, 3.4, 0, 11], ['loose', TH.GARDEN, 165, 667.5, 3.8, 3.4, 0, 12],
  ['crag1', TH.GOLD, 60.5, 611, 5.8, 5.2, 1, 13], ['nest', TH.GOLD, 30.5, 580.5, 9.4, 7.6, 3, 14],
  ['front', TH.STORM, 118.5, 613, 6, 5.4, 1, 15], ['spire', TH.STORM, 142.5, 603.5, 10.8, 8.6, 1, 16], ['landing', TH.STORM, 146.5, 629.5, 8.6, 7.4, 0, 17], ['eye', TH.STORM, 163.5, 606, 3.8, 3.5, 1, 18],
  ['balcony', TH.HIGH, 89, 591, 5.6, 4.8, 1, 19], ['stillness', TH.HIGH, 68, 583, 6.6, 5, 1, 20], ['cairns', TH.HIGH, 66, 561, 7, 5.6, 1, 21], ['far', TH.HIGH, 46.5, 566.5, 4.6, 4, 1, 22], ['glide1', TH.HIGH, 112.5, 546.5, 4.4, 3.9, 1, 23], ['glide2', TH.HIGH, 134.5, 556.5, 7.4, 5.9, 1, 24],
  ['lamp', TH.CITY, 60, 634, 3.8, 3.5, 0, 25], ['tower', TH.CITY, 119, 630.5, 4.2, 3.8, 0, 26],
];
// rocks in the air that no bridge reaches: the Stormcallers' and the targets'
const SKY_PERCH = [[130.5, 594.5, TH.STORM], [154.5, 593.5, TH.STORM], [143.5, 588.5, TH.STORM], [114.5, 637.5, TH.GARDEN], [123.5, 635.5, TH.GARDEN], [132.5, 638.5, TH.GARDEN]];
// solid cloud bridges: width in tiles, level, corners
const SKY_BRIDGES = [
  [3, 0, [25, 661], [32, 662]], [3, 0, [38, 657], [38, 645]], [3, 0, [47, 661], [54, 657]], [3, 0, [66, 656], [76, 657]], [2, 0, [16, 655], [12, 651], [9, 649]],
  [3, 0, [91, 658], [102, 661]], [3, 0, [110, 658], [116, 652]], [3, 0, [110, 664], [118, 669]], [3, 0, [128, 651], [135, 656]], [3, 0, [129, 670], [136, 666]],
  [3, 0, [146, 653], [146, 635]],
  [3, 1, [73, 614], [65, 612]], [3, 1, [55, 611], [46, 611]], [3, 3, [31, 599], [31, 586]],
  [3, 1, [103, 614], [114, 613]], [3, 1, [123, 612], [134, 606]], [3, 1, [146, 624], [146, 610]],
  [3, 1, [84, 590], [73, 584]], [3, 1, [67, 580], [67, 565]], [3, 1, [71, 560], [80, 555], [87, 551]], [2, 1, [89, 587], [91, 554]], [2, 1, [62, 583], [55, 577], [49, 568]],
];
// stone causeways: width, level, corners
const SKY_CAUSE = [[5, 0, [88, 653], [88, 632]], [4, 1, [88, 604], [88, 594]]];
// raised ground: level, x, y, width, depth, flights of steps [x, width], and what is under your feet there (default: the island's own)
const SKY_TIERS = [
  [1, 16, 653, 9, 4, [[18, 4]]], [1, 33, 657, 6, 3, [[34, 3]]], [1, 33, 634, 11, 6, [[40, 2]]], [1, 77, 650, 8, 4, [[79, 4]]],
  [1, 118, 642, 8, 5, [[120, 3]]], [1, 135, 652, 9, 7, [[137, 4]]], [2, 136, 652, 7, 3, [[139, 3]]],
  [1, 72, 602, 33, 16, [[85, 7], [98, 3]]], [2, 73, 602, 12, 10, [[78, 4]]], [3, 74, 602, 10, 6, [[80, 3]]], [2, 94, 602, 9, 8, [[97, 3]]],
  [2, 27, 597, 18, 11, [[38, 4]]], [3, 27, 597, 11, 6, [[33, 3]]],
  [1, 138, 621, 18, 7, [[145, 4]]], [2, 137, 597, 8, 4, [[138, 3], [143, 1]]], [2, 62, 554, 8, 5, [[64, 3]]],
];
/* Bridges that are not always there. They are not map tiles: sky_fall.js asks SkyB.holds() before it lets you drop.
   trail  gathers ahead of you when you come to its near end, and stays for good once you have crossed
   breath comes and goes on its own, thinning before it goes
   crumb  each pad sinks a moment after you step on it, and slowly comes back
   chime  gathers for good when its chime is struck by an arrow
   lamp   is only there in lantern light */
const SKY_LIVE = [
  { id: 'home', t: 'trail', w: 2, pts: [[29, 613], [29, 630], [33, 642]], near: [29.5, 612] },
  { id: 'eye', t: 'breath', w: 2, pts: [[152, 605], [161, 606]], on: 4.6, off: 2.6 },
  { id: 'loose', t: 'crumb', w: 2, pts: [[153, 663], [162, 667]] },
  { id: 'prism', t: 'chime', w: 2, pts: [[116, 647], [109, 643]] },
  { id: 'lamp', t: 'lamp', w: 3, pts: [[73, 629], [63, 634]] },
];
// where the glider can be used: [x, y] of the lip and where it carries you
const SKY_GLIDES = [
  [[98.7, 548.4], [109.6, 546.6]], [[109.0, 547.8], [97.4, 549.6]], [[115.8, 547.4], [128.6, 556.0]], [[128.2, 557.6], [115.2, 546.0]], [[137.0, 561.2], [141.4, 603.4]],
  [[103.4, 627.0], [116.4, 630.6]], [[116.2, 632.0], [101.8, 626.4]],
];
// chests: place, reward, then how it is shut and the name it had when the sky was smaller (so what an old save opened stays open)
const SKY_CHESTS = [
  [[20.5, 655.4], { marks: 25, xp: 15 }, { id: 'chest@16.5,194.6' }], [[37.5, 658.4], { marks: 25, xp: 15 }, { id: 'chest@44.5,192.6' }], [[83.4, 651.6], { marks: 25, xp: 15 }, { id: 'chest@25.5,191.6' }],
  [[147.5, 662.8], { key: 'sky', quiver: 10, xp: 30 }, { guard: 'garden', id: 'chest@30.5,179.4' }], [[137.6, 653.4], { heart: 1, marks: 30, xp: 30 }, { id: 'chest@29.5,172' }], [[143.2, 657.0], { marks: 20, xp: 10 }, { id: 'chest@33.5,175' }],
  [[30.5, 577.8], { key: 'sky', heart: 1, xp: 30 }, { guard: 'roost', id: 'chest@58.5,189' }], [[28.6, 599.0], { marks: 30, xp: 15 }, { id: 'chest@52.5,185.6' }],
  [[142.5, 605.6], { key: 'sky', marks: 60, xp: 30 }, { lock: 'stormDown', id: 'chest@46.5,177.6', lockMsg: 'Lightning crawls over the lid. The three Stormcallers on the rocks around this island are holding it shut. Only an arrow can reach them.' }], [[141.6, 598.4], { arrows: 5, marks: 20, xp: 15 }, { id: 'chest@45.5,174' }],
  // new
  [[38.6, 637.0], { marks: 35, echo: 1, xp: 20 }], [[6.8, 647.4], { marks: 20, xp: 10 }], [[122.4, 644.6], { echo: 1, marks: 40, xp: 30 }, { lock: 'sktargets', lockMsg: 'The lid will not move. Three glowing targets float out over the open air, far beyond a sword.' }],
  [[106.0, 640.6], { marks: 45, xp: 20 }], [[165.8, 666.8], { echo: 1, marks: 25, xp: 20 }], [[28.6, 610.4], { echo: 1, marks: 40, xp: 25 }], [[164.2, 604.8], { echo: 1, marks: 45, xp: 30 }],
  [[59.4, 633.0], { echo: 1, marks: 40, xp: 25 }], [[82.6, 606.0], { marks: 40, xp: 20 }], [[100.8, 604.8], { arrows: 8, marks: 25, xp: 15 }], [[67.4, 557.4], { marks: 30, xp: 15 }], [[45.4, 565.4], { marks: 35, arrows: 5, xp: 20 }],
  [[136.6, 554.6], { heart: 1, marks: 60, xp: 40 }], [[119.6, 629.2], { echo: 1, marks: 40, xp: 25 }],
];
// creatures in ones and twos, about half as thick on the ground as before
const SKY_FOES = [
  ['sprite', 41, 664], ['sprite', 61, 659], ['sentry', 108, 662], ['sprite', 121, 652], ['sprite', 125, 670], ['sentry', 144, 664, 'garden'], ['sentry', 151, 662, 'garden'], ['sentry', 146, 666, 'garden'],
  ['sprite', 79, 626], ['sentry', 88, 608], ['sprite', 98, 616], ['sprite', 61, 612], ['sprite', 42, 604], ['owl', 30, 583, 'roost'],
  ['sentry', 119, 614], ['thunderhead', 148, 624], ['thunderhead', 138, 606], ['caller', 130, 594, 'spire'], ['caller', 154, 593, 'spire'], ['caller', 143, 588, 'spire'],
  ['sentry', 67, 584], ['sprite', 64, 563], ['sprite', 134, 558],
  ['sprite', 45, 661], ['sprite', 22, 657], ['sprite', 110, 660], ['sentry', 128, 647], ['sprite', 141, 657], ['sprite', 75, 628], ['sentry', 100, 622], ['sprite', 90, 615], ['sentry', 44, 611], ['sprite', 34, 606], ['sprite', 58, 610], ['sentry', 146, 633], ['sprite', 116, 610], ['sentry', 136, 603], ['sprite', 69, 560], ['sprite', 47, 567],
];
const SKY_HERBS = [[14.6, 662.6], [45.6, 664.4], [62.6, 660.4], [105.0, 664.0], [126.8, 653.0], [140.6, 666.4], [76.0, 621.6], [63.0, 608.4], [44.4, 613.0], [142.0, 634.0], [92.0, 592.6], [71.4, 562.6], [136.0, 559.6]];
const SKY_SPRINGS = [[66, 657], [98, 625], [25, 583], [71, 584]];
// worn paths, in tiles
const SKY_PATHS = [
  [[20.5, 662], [20.4, 659.4], [23, 660.8], [26, 661.6]], [[31.6, 662.4], [36, 663.6], [39.4, 661.6], [39.4, 657.6]], [[39.4, 661.6], [44, 662], [48, 661.4]], [[36, 663.6], [35.4, 661.4]], [[39.4, 645.4], [38.6, 642.4], [36, 641.8]],
  [[54, 657.8], [59, 657.2], [66.6, 657]], [[75.6, 657.8], [80.4, 657.4], [84, 659.8], [88.4, 657.6], [90.4, 653]], [[88.4, 657.6], [92.4, 659.4]], [[80.4, 657.4], [81, 655.4]],
  [[102, 661.8], [106.8, 660.6], [110.4, 658.4]], [[106.8, 660.6], [110.6, 664.6]], [[116.6, 652.6], [122, 650.4], [128.4, 652]], [[122, 650.4], [121.6, 648.4]], [[118.6, 670], [124, 670.6], [129, 670.8]], [[135.4, 656.8], [137.6, 661.6], [143, 663.4], [147.4, 658.4], [147.4, 652.8]], [[136.4, 667], [143, 663.4]], [[143, 663.4], [138.6, 660.6]],
  [[64.6, 612.8], [60.6, 611.4], [55.6, 611.8]], [[46, 612], [41.6, 611.2], [40, 609.2]], [[40, 607], [37.4, 605.4], [34.6, 604.2]], [[32.6, 599], [31.8, 601], [34.4, 602]], [[32, 586.4], [31, 583], [30.6, 579.4]],
  [[114, 613.8], [118.6, 612.6], [123.4, 612.6]], [[134.4, 606.8], [138.6, 604.6], [142.4, 606.8], [147, 610]], [[138.6, 604.6], [139.4, 602.4]], [[147, 624], [147, 627.4]], [[147, 629.4], [147, 635]],
  [[90, 594], [89, 591], [84.6, 590.8]], [[89, 591], [90, 587.4]], [[73.4, 584.8], [68.4, 583.4], [68, 580]], [[68, 565.4], [66.8, 562.4], [71.4, 560.8]], [[66.8, 562.4], [65.4, 560.4]], [[128.8, 556], [134, 557.2], [137, 560.6]],
];
// standing things: kind, x, y, extras
const SKY_THINGS = [
  ['skarch', 60, 655.2, { r: 0, cull: 260 }], ['skbig', 150.4, 657.4, { r: 24, cull: 220 }], ['skstatue', 78.0, 605.4, { r: 25, cull: 240 }], ['sktreeold', 25.8, 578.4, { r: 20, cull: 260 }], ['skrod', 147.4, 599.4, { r: 14, cull: 260 }],
  ...[[108.8, 658.4], [103.6, 659.0], [126.6, 646.6], [117.4, 652.4], [120.0, 672.0], [127.0, 667.6], [150.6, 666.8], [140.6, 663.0], [135.6, 663.6], [148.6, 666.6], [107.6, 643.4], [163.6, 668.8], [151.8, 661.6]].map(([x, y], n) => ['crystal', x, y, { r: 9, v: n }]),
  ...[[84.8, 630.8, 1], [92.2, 630.8, 0.55], [84.2, 616.8, 1], [92.8, 616.8, 1], [86.4, 611.6, 0.7], [93.4, 611.6, 1], [86.4, 605.6, 1], [93.4, 605.6, 0.5], [75.6, 621.8, 1], [101.8, 621.8, 0.6], [96.4, 604.6, 0.8], [101.6, 608.4, 0.45], [61.8, 636.0, 0.5], [117.0, 628.6, 0.8]].map(([x, y, hh]) => ['skpillar', x, y, { r: 9, hh }]),
  ...[[78.2, 624.6, 0], [81.8, 629.4, 1], [96.6, 624.4, 1], [100.2, 630.2, 0], [74.8, 615.6, 1], [80.6, 615.4, 2], [96.4, 615.4, 2], [101.6, 616.0, 0], [120.8, 632.4, 2]].map(([x, y, v]) => ['skruin', x, y, { r: 0, v }]),
  ...[[-3.6, -4.3, 1], [3.5, -4.3, 0.62], [5.3, -0.9, 1], [-5.3, -0.9, 0.5], [4.8, 3.5, 0.8], [1.7, 5.4, 0.45]].map(([x, y, hh]) => ['skpillar', 92.5 + x, 548.5 + y, { r: 9, hh }]),
  ['skfall', 36.0, 641, { r: 0, w: 1.3, seed: 1 }], ['skfall', 38.4, 641, { r: 0, w: 1.0, seed: 2 }], ['skfall', 41.0, 641, { r: 0, w: 2.2, seed: 3 }], ['skfall', 74.4, 619, { r: 0, w: 1.6, seed: 4 }], ['skfall', 95.4, 619, { r: 0, w: 1.4, seed: 5 }], ['skfall', 42.9, 609, { r: 0, w: 1.4, seed: 6 }],
  ['target', 114.5, 637.6, { r: 0, n: 0, set: 'sktargets' }], ['target', 123.5, 635.6, { r: 0, n: 1, set: 'sktargets' }], ['target', 132.5, 638.6, { r: 0, n: 2, set: 'sktargets' }],
  ['skchime', 108.4, 641.4, { r: 6, br: 'prism' }], ['spyglass', 34.6, 643.0, { r: 9, act: 'Look down', skview: 1 }],
  ...[[62.4, 580.6, 3], [66.4, 586.0, 2], [70.6, 580.6, 2], [62.2, 564.0, 3], [69.6, 564.6, 2], [48.6, 568.4, 3], [131.0, 559.6, 2], [85.4, 588.4, 2]].map(([x, y, n]) => ['skcairn', x, y, { r: 7, n }]),
];

// ---------- Building it ----------
const skT = (x, y) => (W.skTh && inMap(x, y) ? W.skTh[ti(x, y)] : 0);
/** Height above the island's own base: what is drawn as raised. */
const skRel = (x, y) => { if (!inMap(x, y) || !W.lv) return 0; const i = ti(x, y), g = W.ground[i]; return g === G.VOID || g === G.CLOUD || W.skCw[i] ? 0 : Math.max(0, W.lv[i] - W.skBase[i]); };
/** The ground, laid while the rest of the world is laid (called from genSaga). */
function skyGround() {
  const n = MAP_W * MAP_H; W.skTh = new Uint8Array(n); W.skBase = new Uint8Array(n); W.skCw = new Uint8Array(n); W.skLv = new Uint8Array(n);
  const put = (x, y, g, th, lv, o) => { if (!inMap(x, y)) return; const i = ti(x, y); W.ground[i] = g; W.biome[i] = B.SKY; W.obj[i] = o || O.NONE; if (th !== undefined) W.skTh[i] = th; if (lv !== undefined) { W.skLv[i] = lv; W.skBase[i] = lv; } };
  for (let y = 164; y <= 207; y++) for (let x = 6; x <= 77; x++) put(x, y, G.VOID); // the old, small sky: empty now
  for (let y = SKY_BOX.y0; y < SKY_BOX.y1; y++) for (let x = SKY_BOX.x0; x < SKY_BOX.x1; x++) put(x, y, G.VOID);
  const sweep = (w, pts, fn) => { const a = Math.floor((w - 1) / 2); for (let s = 0; s < pts.length - 1; s++) { const [ax, ay] = pts[s], [bx, by] = pts[s + 1], m = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))); for (let k = 0; k <= m; k++) { const x = Math.round(lerp(ax, bx, k / m)), y = Math.round(lerp(ay, by, k / m)); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) fn(x - a + i, y - a + j); } } };
  const VOIDAT = (x, y) => inMap(x, y) && W.ground[ti(x, y)] === G.VOID;
  for (const [id, th, cx, cy, rx, ry, lv, sd] of SKY_ISLES) for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, a = Math.atan2(dy, dx), r = 1 + 0.075 * Math.sin(a * 3 + sd * 1.7) + 0.06 * Math.sin(a * 5 + sd * 2.9); // no island is a plain oval
    if (Math.hypot(dx, dy) > r) continue; const st = th === TH.CITY && hash2(x, y, 9) < 0.7;
    put(x, y, st ? G.STONE : G.GRASS, th, lv, !st && hash2(x, y, 9) < (th === TH.STORM ? 0.07 : 0.11) && Math.hypot(dx, dy) > 0.4 ? SKY_TALL[th] : O.NONE);
  }
  // Skyhold: a walled town cut into the rock, with grass coming back through the paving
  for (let y = 602; y <= 632; y++) for (let x = 72; x <= 104; x++) { const c = Math.min(x - 72, 104 - x) + Math.min(y - 602, 632 - y); if (c < 3) continue; const grass = vnoise(x * 0.21, y * 0.24, 731) > 0.6 && !(x > 84 && x < 93) && !(y > 612 && y < 618); put(x, y, grass ? G.GRASS : G.STONE, TH.CITY, 0, grass && hash2(x, y, 9) < 0.16 ? O.TALLGRASS : O.NONE); }
  for (let y = 597; y <= 616; y++) for (let x = 24; x <= 48; x++) { // Owl Crag
    const L = Math.min(x - 24, 48 - x) + Math.min(y - 597, 616 - y); if (L < 3 && !(x < 38 && y < 603)) continue; if (x < 26 + Math.floor(vnoise(y * 0.55, 3, 733) * 2.9) || (y < 597 + Math.floor(vnoise(x * 0.5, 7, 734) * 3) && (x < 29 || x > 33)) || (y > 608 && (x === 33 || x === 34 || (x < 33 && (y > 613 || x < 27))))) continue; put(x, y, G.GRASS, TH.GOLD, 1, hash2(x, y, 9) < 0.09 ? SKY_TALL[TH.GOLD] : O.NONE); }
  for (let y = 540; y <= 557; y++) for (let x = 84; x <= 101; x++) if (dist(x + 0.5, y + 0.5, ...SKY_AT.stone) <= 6.7) put(x, y, G.STONE, TH.HIGH, 1);
  for (const [x, y, th] of SKY_PERCH) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (dist(a, b, 0, 0) <= 1.2) put(Math.floor(x) + a, Math.floor(y) + b, G.STONE, th, th === TH.STORM ? 1 : 0);
  for (const [w, lv, ...pts] of SKY_CAUSE) sweep(w, pts, (x, y) => { if (VOIDAT(x, y)) { put(x, y, G.STONE, TH.CITY, lv); W.skCw[ti(x, y)] = 1; } });
  for (const [w, lv, ...pts] of SKY_BRIDGES) sweep(w, pts, (x, y) => { if (VOIDAT(x, y)) put(x, y, G.CLOUD, 0, lv); });
  // doors, people, Stones
  addProp('zdoor', ...SKY_AT.well, { r: 0, act: 'Climb down', look: 'stair', well: 1, to: [124.5, 16.4], zone: null });
  addProp('campfire', ...SKY_AT.fire, { r: 12, act: 'Rest', fire: 'sky', zone: 'sky' });
  addProp('npc', SKY_AT.fire[0] + 2.9, SKY_AT.fire[1] + 1.4, { r: 9, who: 'cirrus', act: 'Talk' });
  for (const [t, x, y, guard] of SKY_FOES) W.spawns.push({ type: t, x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, guard });
  addProp('sstone', SKY_AT.stone[0], SKY_AT.stone[1] - 1.9, { r: 14, act: 'Touch', sid: 'sky' });
  // live bridges, as lists of tiles in the order you would cross them
  SkyB.list = SKY_LIVE.map((d) => { const seen = new Set(), t = []; sweep(d.w, d.pts, (x, y) => { const k = ti(x, y); if (VOIDAT(x, y) && !seen.has(k)) { seen.add(k); t.push([x, y]); } }); const [ax, ay] = d.pts[0]; const len = (q) => { let best = 1e9, run = 0, at = 0; for (let s = 0; s < d.pts.length - 1; s++) { const [px, py] = d.pts[s], [qx, qy] = d.pts[s + 1], l = dist(px, py, qx, qy), u = clamp(((q[0] - px) * (qx - px) + (q[1] - py) * (qy - py)) / (l * l), 0, 1), e = dist(q[0], q[1], lerp(px, qx, u), lerp(py, qy, u)); if (e < best) { best = e; at = run + u * l; } run += l; } return at; };
    t.forEach((q) => { q[2] = len(q); }); t.sort((a, b) => a[2] - b[2]); return Object.assign({}, d, { tiles: t, len: Math.max(...t.map((q) => q[2])), grow: 0, k: t.map(() => 0), sink: t.map(() => 0), at: new Map(t.map((q, i) => [ti(q[0], q[1]), i])) }); });
  SkyB.map = new Map(); SkyB.list.forEach((b) => b.at.forEach((i, k) => SkyB.map.set(k, [b, i])));
}
/** Heights, steps and everything that stands on them (called from style_sky.js once the overworld's cliffs are built). */
function skTiers() {
  if (!W.lv || !W.skLv) return;
  const clear = (x, y) => { W.obj[ti(x, y)] = O.NONE; }, solid = (y, x) => W.ground[ti(x, y)] !== G.VOID && W.ground[ti(x, y)] !== G.CLOUD && !W.skCw[ti(x, y)];
  for (let y = SKY_BOX.y0; y < SKY_BOX.y1; y++) for (let x = SKY_BOX.x0; x < SKY_BOX.x1; x++) { const i = ti(x, y); W.lv[i] = W.skLv[i]; W.face[i] = 0; W.step[i] = 0; }
  for (const [L, x0, y0, w, h, st] of SKY_TIERS) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (solid(y, x)) W.lv[ti(x, y)] = L;
    for (let x = x0; x < x0 + w; x++) if (solid(y0 + h, x) && W.lv[ti(x, y0 + h - 1)] === L) { const i = ti(x, y0 + h); W.lv[i] = L - 1; W.face[i] = 1; clear(x, y0 + h); clear(x, y0 + h - 1); if (inMap(x, y0 + h + 1)) clear(x, y0 + h + 1); }
    for (const [a, b] of st) for (let x = a; x < a + b; x++) if (W.face[ti(x, y0 + h)]) W.step[ti(x, y0 + h)] = 1;
  }
  // open air takes the height of the ground beside it, so the lip of a high terrace gives the same second chance as any other
  { let ring = []; const lv = W.lv, seen = new Uint8Array(MAP_W * MAP_H); for (let y = SKY_BOX.y0; y < SKY_BOX.y1; y++) for (let x = SKY_BOX.x0; x < SKY_BOX.x1; x++) if (W.ground[ti(x, y)] !== G.VOID) { seen[ti(x, y)] = 1; ring.push([x, y]); }
    for (let d = 0; d < 3; d++) { const nx = []; for (const [x, y] of ring) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (!inMap(X, Y) || seen[ti(X, Y)] || Y < SKY_BOX.y0) continue; seen[ti(X, Y)] = 1; lv[ti(X, Y)] = lv[ti(x, y)]; nx.push([X, Y]); } ring = nx; } }
  const place = (kind, x, y, o) => { const p = addProp(kind, x, y, o); clear(Math.floor(x), Math.floor(y)); if (p.r > 0) W.solids.push(p); return p; };
  for (const [[x, y], reward, o] of SKY_CHESTS) place('chest', x, y, Object.assign({ r: 10, act: 'Open', reward }, o));
  for (const [kind, x, y, o] of SKY_THINGS) { const p = place(kind, x, y, o); if (kind === 'skarch') for (const s of [-1, 1]) W.solids.push({ x: p.x + s * 74, y: p.y - 4, r: 15 }); if (kind === 'skruin') for (const s of p.v === 2 ? [-1, 0, 1] : [-0.6, 0.6]) W.solids.push({ x: p.x + s * 18, y: p.y - 3, r: 11 }); }
  SKY_GLIDES.forEach(([a, b]) => place('sklip', a[0], a[1], { r: 8, act: 'Glide', to: b }));
  SKY_HERBS.forEach(([x, y], n) => { clear(Math.floor(x), Math.floor(y)); W.pickups.push({ id: 'skherb' + n, type: 'sunpetal', x: x * TILE, y: y * TILE }); });
  SkY.falls = []; for (const [x, y] of SKY_SPRINGS) { let e = y; while (skG(x, e + 1) !== G.VOID && e < y + 12) e++; for (let k = y; k <= e; k++) { W.ground[ti(x, k)] = G.SHALLOW; clear(x, k); clear(x - 1, k); clear(x + 1, k); } SkY.falls.push([x, y, e]); }
  // trees along the rims and here and there inland, clear of paths, chests, steps and bridges
  SkY.trees = []; SkY.pp = null; const near = (x, y, l, d) => l.some((p) => dist(p[0], p[1], x, y) < d), busy = W.props.concat(W.spawns, W.pickups).filter((p) => skInSky(p.x / TILE, p.y / TILE)).map((p) => [p.x, p.y, p.kind]), pts = skPathPts();
  for (let y = SKY_BOX.y0 + 2; y < SKY_BOX.y1 - 2; y++) for (let x = 2; x < 174; x++) {
    const i = ti(x, y); if (W.ground[i] !== G.GRASS || W.face[i] || W.step[i] || faceAt(x, y + 1) || faceAt(x, y - 1)) continue; const v = (a, b) => skG(x + a, y + b) === G.VOID, cl = (a, b) => skG(x + a, y + b) === G.CLOUD || skG(x + a, y + b) === G.SHALLOW || (inMap(x + a, y + b) && (W.skCw[ti(x + a, y + b)] || SkyB.map.has(ti(x + a, y + b))));
    if (v(0, 1) || v(1, 1) && v(-1, 1)) continue; const th = skT(x, y), rim = v(-1, 0) || v(1, 0) || v(0, -1), h = hash2(x, y, 651); if (h > (rim ? 0.55 : 0.09) * (th === TH.STORM ? 0.5 : 1)) continue;
    let bad = false; for (let b = -2; b <= 2 && !bad; b++) for (let a = -2; a <= 2; a++) if (cl(a, b)) bad = true; for (let b = 0; b <= 4 && !bad; b++) for (let a = -2; a <= 2; a++) if (stepAt(x + a, y - b)) bad = true; if (bad) continue; // never on a landing, never in front of a flight of steps
    const X = x * TILE + 16, Y = y * TILE + 20; if (near(X, Y, SkY.trees, 108) || busy.some((p) => Math.abs(p[0] - X) < 62 && p[1] > Y - 118 && p[1] < Y + 62) || near(X, Y, pts, 40)) continue;
    SkY.trees.push([X, Y]); W.obj[i] = O.NONE; const k = SkY.trees.length, vs = [[0, 1, 0, 1, 2], [2, 2, 0, 2, 2], [1, 1, 5, 1, 1], [3, 3, 3, 1, 3], [4, 4, 4, 4, 4], [5, 5, 1, 5, 5]][th]; W.solids.push(addProp('sktree', X / TILE, Y / TILE, { r: 9, v: vs[k % 5] }));
  }
}

// ---------- Live bridges ----------
const SkyB = {
  list: [], map: new Map(), t: 0,
  /** Is there cloud here to stand on just now? */
  holds(tx, ty) { const q = this.map.get(ti(tx, ty)); return !!q && q[0].k[q[1]] > 0.4; },
  is(tx, ty) { return this.map.has(ti(tx, ty)); },
  open(b) { return !!(S && S.flags['skb_' + b.id]); },
  tick(dt) { // sky_fall.js calls this while the game is running and nothing is being said
    if (!skInSky(Math.floor(P.x / TILE), Math.floor(P.y / TILE))) return; this.t += dt; const px = Math.floor(P.x / TILE), py = Math.floor(P.y / TILE), here = this.map.get(ti(px, py));
    for (const b of this.list) {
      const T = b.tiles, last = T[T.length - 1], on = here && here[0] === b ? here[1] : -1; if (Math.min(dist(P.x, P.y, T[0][0] * TILE, T[0][1] * TILE), dist(P.x, P.y, last[0] * TILE, last[1] * TILE)) > 1500 && on < 0) continue;
      let want;
      if (b.t === 'trail' || b.t === 'chime') {
        if (b.t === 'trail' && !b.go && !this.open(b) && dist(P.x, P.y, b.near[0] * TILE, b.near[1] * TILE) < 50 && !faceAt(px, py)) { b.go = 1; sfx('solve'); }
        if (this.open(b)) b.go = 1; b.grow = b.go ? Math.min(b.len + 3, b.grow + dt * (b.t === 'chime' ? 9 : 11)) : 0;
        if (b.t === 'trail' && !this.open(b) && on >= 0 && T[on][2] > b.len - 1.5) { S.flags['skb_' + b.id] = 1; saveState(); }
        want = (q) => (b.grow > q[2] ? 1 : 0);
      } else if (b.t === 'breath') { const P0 = b.on + b.off, u = this.t % P0; b.warn = u > b.on - 1.1 && u < b.on ? 1 : 0; want = () => (u < b.on ? 1 : 0); }
      else if (b.t === 'lamp') { const R = lanternRadius(); want = (q) => (P.lantern && dist(P.x, P.y, q[0] * TILE + 16, q[1] * TILE + 16) < R * 0.86 ? 1 : 0); }
      else { // crumb: pads of two rows share a fate
        T.forEach((q, i) => { if (on >= 0 && Math.abs(q[2] - T[on][2]) < 1.05 && b.sink[i] <= 0) b.sink[i] = 0.001; if (b.sink[i] > 0) { b.sink[i] += dt; if (b.sink[i] > 4.4) b.sink[i] = 0; } }); want = (q, i) => (b.sink[i] > 0.62 && b.sink[i] < 3.9 ? 0 : 1); }
      T.forEach((q, i) => { const w = want(q, i), v = b.k[i]; b.k[i] = w > v ? Math.min(1, v + dt * 4) : Math.max(0, v - dt * (b.t === 'lamp' ? 5 : 3)); });
    }
  },
  /** Drawn on the ground, under everything that stands. */
  draw(c, see, t) {
    for (const b of this.list) {
      const on = [];
      for (let i = 0; i < b.tiles.length; i++) {
        const [x, y] = b.tiles[i], k = b.k[i], X = x * TILE + 16, Y = y * TILE + 16; if (!see(X, Y, 60)) continue; const h = hash2(x, y, 741), h2 = hash2(x, y, 742);
        if (b.t === 'lamp') { if (h < 0.5) { const u = (t * 0.35 + h2) % 1; circ(c, X + (h - 0.25) * 40, Y + 8 - u * 16, 1.7, 'rgba(255,232,150,' + (0.75 * Math.sin(u * Math.PI)).toFixed(2) + ')'); } } // motes that hang where the bridge would be
        else if (k < 0.05 && b.t !== 'chime' && !(b.t === 'trail' && !b.go) && h < 0.4) { const u = (t * 0.5 + h2) % 1; circ(c, X + (h - 0.2) * 60, Y + 10 - u * 14, 2.2, 'rgba(255,255,255,' + (0.5 * Math.sin(u * Math.PI)).toFixed(2) + ')'); }
        if (k > 0.02) { const sh = b.warn || (b.t === 'crumb' && b.sink[i] > 0 && b.sink[i] < 0.62) ? Math.sin(t * 42 + i) * 1.6 : 0; on.push([X + sh + (h - 0.5) * 9, Y + (h2 - 0.5) * 8 + (1 - k) * 12, (17.5 + h * 5) * (0.5 + 0.5 * k) * (1 + 0.035 * Math.sin(t * 2 + h * 6)), k, h]); }
      }
      if (!on.length) continue; const g = b.t === 'lamp', K = g ? ['#b07c34', '#d8a850', '#ffe49a', '#fffbe4'] : ['#7f8fd0', '#a9bbe8', '#dbe6fa', '#ffffff']; c.save(); c.globalAlpha = b.warn ? 0.6 + 0.3 * Math.sin(t * 16) : g ? 0.94 : 1;
      for (const [dx, dy, s, col] of [[4, 19, 0.92, K[0]], [2, 11, 1.02, K[1]], [1, 4, 1.02, K[2]], [0, 0, 0.94, K[3]]]) { c.fillStyle = col; c.beginPath(); for (const [X, Y, r] of on) { c.moveTo(X + dx + r * s, Y + dy); c.arc(X + dx, Y + dy, r * s, 0, TAU); } c.fill(); } // laid down layer by layer, so the puffs run together into one bridge
      c.strokeStyle = g ? 'rgba(214,166,80,.6)' : 'rgba(150,174,226,.5)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); for (const [X, Y, r, k, h] of on) if (h > 0.45) { c.moveTo(X + Math.cos(0.3) * 7, Y + Math.sin(0.3) * 7); c.arc(X, Y, 7, 0.3, 1.7); } c.stroke(); c.restore();
    }
  },
};

// ---------- Tables that point at the sky ----------
{
  const at = { skrest: [83.5, 658.5, 6], skgarden: [143.5, 660.5, 8], skroost: [30.5, 580.5, 7], skspire: [142.5, 603.5, 8], skstone: [...SKY_AT.stone, 6] };
  for (const l of LANDMARKS) if (at[l.id]) { l.x = at[l.id][0]; l.y = at[l.id][1]; l.r = at[l.id][2]; }
  LANDMARKS.push({ id: 'skhold', name: 'Skyhold', x: 88.5, y: 620.5, r: 9, sub: 'A town the clouds kept. Nobody has lived here for a very long time' });
}
/** A save made in the old, smaller sky wakes at the same place in this one. */
const SKY_OLD = [[16.5, 200.5, 'arrive'], [30.5, 196.5, 'fire'], [30.5, 180.5, 'garden'], [46.5, 198.5, 'arch'], [58.5, 190.5, 'roost'], [46.5, 178.5, 'spire'], [64.5, 174.5, 'stone']];
const SKY_NEW = { arrive: SKY_AT.arrive, fire: [83.5, 660.2], garden: [139.5, 662.5], arch: [60.5, 658], roost: [31.5, 584.5], spire: [139.5, 605.5], stone: [92.5, 551.5] };
function skyOldSpot(px, py) { const x = px / TILE, y = py / TILE; if (x >= 84 || y < 160 || y >= 218) return null; const o = SKY_OLD.slice().sort((a, b) => dist(a[0], a[1], x, y) - dist(b[0], b[1], x, y))[0]; return SKY_NEW[o[2]].map((v) => v * TILE); }
{ const dg = drawGroundTile; drawGroundTile = function (c, x, y) { if (y >= 160 && y < 218 && x < 84 && inMap(x, y) && W.ground[ti(x, y)] === G.VOID) { c.fillStyle = '#1b1e27'; c.fillRect(x * TILE, y * TILE, TILE + 0.5, TILE + 0.5); return; } dg(c, x, y); }; } // the emptied rows look like the rock round the caves beside them

// ---------- The big sights, and the small things that stand about ----------
{
  const K = { deep: '#5a5490', dark: '#8a85b4', mid: '#b4b0d2', top: '#dedbee', hi: '#fbf9ff' }, spr = {}, SP = SAGA_PROP;
  /** A picture made once: w, h, where its foot is, and what draws it. */
  const pic = (key, w, h, fx, fy, fn) => { let q = spr[key]; if (!q) { const [cv, c] = skCv(w * 2, h * 2); c.scale(2, 2); c.translate(fx, fy); fn(c, mulberry(strHash(key))); q = spr[key] = { cv, w, h, fx, fy }; } return q; };
  const put = (c, q, x, y, sc = 1) => c.drawImage(q.cv, x - q.fx * sc, y - q.fy * sc, q.w * sc, q.h * sc);
  /** One fitted block, lit from the upper left. */
  const blk = (c, x, y, w, h, k = 0.5, r = 1.6) => { rrect(c, x - 0.8, y - 0.8, w + 1.6, h + 1.6, r, K.deep); rrect(c, x, y, w, h, r, skRGB([134, 128, 176], [214, 211, 232], k)); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x + 1, y + 0.4, w - 2, 1.5); c.fillRect(x + 0.3, y + 1, 1.2, h - 2.4); c.fillStyle = 'rgba(52,44,108,.32)'; c.fillRect(x + 1, y + h - 2, w - 1.4, 1.8); c.fillRect(x + w - 1.9, y + 1.4, 1.7, h - 2.6); };
  const moss = (c, x, y, w) => { ell(c, x, y, w, w * 0.42, '#5a9c7c'); ell(c, x - w * 0.15, y - w * 0.14, w * 0.66, w * 0.24, '#a4dc9c'); };
  const cast = (c, pts, a = 0.6) => { c.save(); c.globalCompositeOperation = 'multiply'; poly(c, pts, 'rgba(112,108,196,' + a + ')'); c.restore(); };
  const thru = (x, y, w, h) => (Game.mode === 'play' && Math.abs(P.x - x) < w && P.y < y - 4 && P.y > y - h ? 0.45 : 1);
  const wind = () => (Saga.gust ? Saga.windDir * (Saga.gustK || 0.6) : 0) + Math.sin(Game.time * 1.3) * 0.18;
  Object.assign(SP, {
    skarch(c, p, x, y, t) { // the Wind Arch: it sings when a gust is coming
      cast(c, [x - 88, y + 4, x - 58, y - 2, x - 20, y + 22, x - 44, y + 28]); cast(c, [x + 60, y + 4, x + 90, y - 2, x + 130, y + 22, x + 104, y + 28]);
      const q = pic('arch', 230, 200, 115, 186, (g, r) => {
        for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const w = 32 - k * 0.8, yy = -k * 15 - 15, li = s < 0 ? 0.92 : 0.5; blk(g, s * 74 - w / 2 + (r() - 0.5) * 2, yy, w * 0.56, 14, li); blk(g, s * 74 - w / 2 + w * 0.58, yy, w * 0.42, 14, li - 0.3); }
        const n = 15; for (let i = 0; i < n; i++) { const a = Math.PI + (i + 0.5) / n * Math.PI, R = 74, cx2 = Math.cos(a) * R, cy2 = -104 + Math.sin(a) * 54; g.save(); g.translate(cx2, cy2); g.rotate(Math.atan2(Math.sin(a) * 54 / 0.73, Math.cos(a) * R) + Math.PI / 2); if (i === 11) { g.rotate(0.12); g.translate(0, 3); } blk(g, -8.6, -15, 17, 30, 0.95 - i * 0.045, 2); g.restore(); }
        g.save(); g.translate(0, -166); poly(g, [-13, 22, -9, -14, 9, -14, 13, 22], K.deep); poly(g, [-11.6, 20, -8, -12.6, 1, -12.6, 1, 20], K.top); poly(g, [1, 20, 1, -12.6, 8, -12.6, 11.6, 20], K.dark); circ(g, 0, 3, 6.4, '#a8762c'); circ(g, -0.5, 2.4, 5.4, '#ffdc84'); circ(g, 0, 3, 3.4, '#4a78c8'); circ(g, -1, 2, 1.3, '#fff'); g.restore();
        for (const [a, b, w] of [[-88, -4, 9], [-62, -2, 6], [86, -3, 9], [-72, -105, 8], [44, -152, 8], [70, -60, 6]]) moss(g, a, b, w); for (const [a, b, l] of [[-60, -118, 34], [52, -128, 26], [-84, -76, 30]]) for (let k = 0; k < l / 6; k++) ell(g, a + Math.sin(k) * 2, b + k * 6, 3, 2, k % 2 ? '#7fcf95' : '#58ab84', k % 2 ? 0.5 : -0.5); });
      const a = thru(x, y, 92, 170); c.globalAlpha = a; put(c, q, x, y);
      const w = wind(); for (let i = -2; i <= 2; i++) { const X = x + i * 23, Y0 = y - 142 + Math.abs(i) * 11, sw = Math.sin(t * (2.2 + i * 0.2) + i) * (0.05 + Math.abs(w) * 0.16) - w * 0.4, L = 40 - Math.abs(i) * 4; c.save(); c.translate(X, Y0); c.rotate(sw); line(c, 0, 0, 0, L - 16, '#6a5a3a', 1.4); rrect(c, -3.6, L - 17, 7.2, 23, 3, '#7a4f1c'); rrect(c, -3, L - 17, 6, 22, 2.6, '#d9a63c'); rrect(c, -2.4, L - 16, 2, 20, 1, '#fff0b8'); c.restore(); }
      c.globalAlpha = 1; if (Saga.gust && Math.random() < 0.012 && dist(P.x, P.y, x, y) < 420) sfx('chime', 1 + Math.floor(Math.random() * 4));
    },
    skbig(c, p, x, y, t) { // the Heart Crystal
      cast(c, [x - 34, y + 6, x + 34, y - 6, x + 128, y + 34, x + 70, y + 44], 0.55); skGlow(c, x, y - 70, 130 + Math.sin(t * 1.4) * 6, '#a4b4ff', 0.5);
      put(c, pic('big', 190, 230, 95, 214, (g) => { ell(g, 4, 0, 60, 17, '#4c3c86'); for (const [a, b, w, h, l, i] of [[-34, -4, 13, 82, -26, 1], [36, -2, 12, 74, 25, 2], [-14, -8, 15, 132, -14, 0], [20, -8, 14, 112, 14, 1], [2, 0, 19, 188, 2, 0], [-26, 8, 10, 46, -13, 2], [28, 9, 9, 42, 12, 0], [6, 13, 8, 30, 3, 1]]) { const [m, d, hi] = [['#a4b8f8', '#4c5cc0', '#f0f6ff'], ['#c8a0f8', '#6a48b8', '#f8ecff'], ['#f8b4e8', '#a85cae', '#fff0fb']][i]; skShard(g, a, b, w, h, l, m, d, hi); line(g, a - w * 0.5, b - h * 0.2, a - w * 0.62 + l * 0.3, b - h * 0.5, 'rgba(255,255,255,.55)', 1.6); } for (const [a, b, s2] of [[-52, 6, 7], [50, 8, 8], [-8, 14, 5]]) skRock(g, a, b, s2, '#f0ecf6', '#a9a3c6', '#605a92'); }), x, y);
      for (let i = 0; i < 6; i++) { const u = (t * 0.16 + i / 6) % 1, a = i * 1.9 + t * 0.4; circ(c, x + Math.cos(a) * (30 + i * 5), y - 10 - u * 160, 1.8, 'rgba(230,240,255,' + Math.sin(u * Math.PI).toFixed(2) + ')'); }
      if (Math.sin(t * 1.1) > 0.8) { line(c, x + 2, y - 194, x + 2, y - 176, '#fff', 1.6); line(c, x - 7, y - 185, x + 11, y - 185, '#fff', 1.6); }
    },
    skstatue(c, p, x, y) { // the Stone Whale, last guardian of the town
      cast(c, [x - 50, y + 8, x + 52, y - 4, x + 122, y + 30, x + 34, y + 38]); const a = thru(x, y, 84, 130); c.globalAlpha = a;
      put(c, pic('whale', 240, 190, 120, 172, (g) => {
        for (let k = 0; k < 3; k++) { const w = 104 - k * 14, yy = 8 - k * 13; for (let i = 0; i < 4; i++) blk(g, -w / 2 + i * w / 4 + 0.4, yy - 13, w / 4 - 0.8, 12, 0.95 - i * 0.17); }
        const body = new Path2D('M-22 -30 C-66 -44 -92 -78 -84 -112 C-79 -132 -52 -140 -28 -130 C6 -116 34 -84 62 -82 C82 -80 92 -96 88 -118 C98 -118 106 -128 108 -142 C94 -146 82 -140 78 -130 C70 -140 58 -142 46 -136 C52 -122 62 -114 74 -114 C72 -100 62 -98 52 -102 C36 -110 20 -132 -4 -144 C-44 -162 -92 -148 -100 -112 C-108 -72 -74 -36 -22 -22 Z');
        const full = new Path2D('M-26 -24 C-78 -36 -110 -74 -102 -114 C-94 -150 -46 -162 -4 -144 C22 -132 38 -110 54 -102 C64 -98 73 -101 74 -114 C62 -114 52 -122 46 -136 C58 -142 70 -140 78 -130 C82 -140 94 -146 108 -142 C106 -128 98 -118 88 -118 C92 -94 80 -72 58 -68 C40 -66 34 -44 14 -30 C2 -22 -12 -21 -26 -24 Z');
        g.lineWidth = 3; g.strokeStyle = K.deep; g.stroke(full); const gr = g.createLinearGradient(-90, -150, 60, -20); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#d8d5ea'); gr.addColorStop(0.7, '#a29dc8'); gr.addColorStop(1, '#6a649c'); g.fillStyle = gr; g.fill(full);
        g.save(); g.clip(full); g.fillStyle = 'rgba(70,62,130,.28)'; g.beginPath(); g.ellipse(-30, -22, 74, 40, 0.5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(84,76,140,.5)'; g.lineWidth = 1.6; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-98 + i * 6, -92 + i * 7); g.quadraticCurveTo(-62 + i * 5, -52 + i * 3, -8 + i * 5, -36 + i * 1.4); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-96, -118); g.quadraticCurveTo(-70, -154, -6, -138); g.stroke();
        g.strokeStyle = 'rgba(60,52,112,.6)'; g.lineWidth = 1.3; for (const l of [[-20, -140, -14, -122, -22, -108, -12, -96], [20, -112, 12, -98, 20, -84], [-60, -140, -56, -124, -64, -112]]) { g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); } g.restore();
        poly(g, [-44, -60, -28, -22, -58, -10, -64, -34], K.deep); poly(g, [-46, -58, -32, -24, -58, -13, -62, -34], '#c6c2de'); poly(g, [-46, -58, -56, -34, -58, -13, -62, -34], '#f4f2fb');
        circ(g, -76, -100, 5.6, K.deep); circ(g, -76, -100, 4.4, '#ffdc84'); circ(g, -75.4, -99.4, 2.6, '#2c4a9c'); circ(g, -77, -101, 1.2, '#fff');
        moss(g, -40, -146, 14); moss(g, 30, -104, 8); moss(g, -34, -9, 10); moss(g, 34, 6, 9); moss(g, 84, -128, 6); for (const [a0, b, l] of [[-30, -136, 46], [44, -8, 14], [-52, -4, 12]]) for (let k = 0; k < l / 6; k++) ell(g, a0 + Math.sin(k * 0.9) * 2.4, b + k * 6, 3.2, 2, k % 2 ? '#7fcf95' : '#58ab84', k % 2 ? 0.5 : -0.5); }), x, y); c.globalAlpha = 1;
    },
    sktreeold(c, p, x, y, t) { // the Great Nest, in a tree that died before the town was built
      cast(c, [x - 24, y + 5, x + 24, y - 4, x + 138, y + 38, x + 80, y + 50], 0.55); const a = thru(x, y, 80, 190); c.globalAlpha = a;
      put(c, pic('nest', 240, 250, 120, 232, (g, r) => {
        const bough = (x0, y0, x1, y1, x2, y2, w) => { for (const [o, col, m] of [[1.4, '#33203c', 1.24], [0, '#7c5a5c', 1], [-1.2, '#c09a82', 0.5], [-2, '#ecd0aa', 0.16]]) { g.strokeStyle = col; g.lineCap = 'round'; const n = 14; for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, q = (k) => [(1 - k) * (1 - k) * x0 + 2 * k * (1 - k) * x1 + k * k * x2 + o, (1 - k) * (1 - k) * y0 + 2 * k * (1 - k) * y1 + k * k * y2 + o]; g.lineWidth = Math.max(0.8, w * m * (1 - u * 0.8)); g.beginPath(); g.moveTo(...q(u)); g.lineTo(...q(v)); g.stroke(); } } };
        for (const [a0, b] of [[-34, 6], [30, 8], [-14, 11], [14, 10], [44, 2]]) bough(0, -14, a0 * 0.5, -2, a0, b, 11);
        bough(0, 2, -14, -60, 2, -128, 34); bough(0, -84, -44, -110, -84, -168, 17); bough(2, -96, 46, -112, 88, -150, 16); bough(-58, -134, -66, -160, -52, -196, 7); bough(60, -128, 74, -166, 60, -190, 7); bough(-76, -156, -98, -160, -108, -180, 5); bough(80, -146, 100, -146, 110, -166, 5); bough(0, -70, 30, -74, 52, -92, 8);
        for (let k = 0; k < 170; k++) { const u = r() * 2 - 1, v = r(), X = u * (66 - v * 10), Y = -118 - v * 28 + (1 - u * u) * 22 * (1 - v), l = 14 + r() * 18, an = u * 0.5 + (r() - 0.5) * 0.7; line(g, X - Math.cos(an) * l / 2, Y - Math.sin(an) * l / 2, X + Math.cos(an) * l / 2, Y + Math.sin(an) * l / 2, ['#4a2f3c', '#8a6248', '#c8965c', '#f0cc88'][Math.min(3, Math.floor(r() * 2.2 + v * 1.6 - u * 0.4))], 1.8 + r()); }
        ell(g, 0, -146, 54, 10, '#3c2638'); ell(g, 0, -143, 48, 7, '#6a4644'); for (const [a0, b, q] of [[-18, -150, 0.2], [4, -153, -0.1], [22, -149, 0.25]]) { ell(g, a0 + 1, b + 1, 10, 13, '#6a6a94', q); ell(g, a0, b, 9.4, 12.4, '#dfe6f4', q); ell(g, a0 - 2.4, b - 4, 4, 5.6, '#ffffff', q); for (let k = 0; k < 6; k++) circ(g, a0 + (r() - 0.5) * 12, b + (r() - 0.5) * 16, 0.9, '#8a94bc'); }
        for (let k = 0; k < 40; k++) { const u = r() * 2 - 1, X = u * 62, Y = -138 + (1 - u * u) * 12 + r() * 5, l = 16 + r() * 14, an = u * 0.6 + (r() - 0.5) * 0.4; line(g, X - Math.cos(an) * l / 2, Y - Math.sin(an) * l / 2, X + Math.cos(an) * l / 2, Y + Math.sin(an) * l / 2, r() < 0.5 ? '#d8a868' : '#f6dca0', 1.8); }
        for (const [a0, b, q] of [[-50, -132, 0.7], [44, -128, -0.8], [12, -122, 1.3], [-22, 6, 0.3], [34, 10, -0.4]]) { g.save(); g.translate(a0, b); g.rotate(q); ell(g, 0.8, 11, 4, 14, '#6e6a94'); ell(g, 0, 10, 3.6, 13.4, '#ffffff'); poly(g, [0, -3, 3.4, 10, 0, 23], '#c4cce4'); line(g, 0, -4, 0, 26, '#8a90b4', 1); g.restore(); } }), x, y); c.globalAlpha = 1;
      const u = (t * 0.1) % 1; ell(c, x + 40 + Math.sin(u * 14) * 16 + u * 30, y - 130 + u * 126, 2.4, 6, 'rgba(255,255,255,' + Math.sin(u * Math.PI).toFixed(2) + ')', Math.sin(u * 14) * 0.9);
    },
    skrod(c, p, x, y, t) { // the Storm Spire itself: lightning always finds it
      cast(c, [x - 18, y + 4, x + 18, y - 4, x + 110, y + 34, x + 76, y + 42], 0.55); const u = t % 5.3, hit = u < 0.3 ? 1 - u / 0.3 : 0, a = thru(x, y, 34, 190); c.globalAlpha = a; if (hit) skGlow(c, x, y - 190, 150 * hit + 30, '#d8e4ff', hit);
      put(c, pic('rod', 100, 250, 50, 236, (g) => { for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) blk(g, -30 + k * 5 + i * (60 - k * 10) / 3, -10 - k * 11, (60 - k * 10) / 3 - 1, 10.4, 0.62 - i * 0.18); skShard(g, -14, -34, 6, 44, -8, '#6c74b0', '#2c2c62', '#b4bce8'); skShard(g, 14, -34, 6, 38, 8, '#565c98', '#22224e', '#98a0d4'); skShard(g, 0, -34, 14, 166, 0, '#7c84c0', '#2c2e68', '#d0d8fa'); for (const [yy, w] of [[-62, 15], [-94, 13], [-126, 10], [-154, 7]]) { rrect(g, -w - 1, yy - 1, w * 2 + 2, 7, 2.4, '#5a2c1c'); rrect(g, -w, yy, w * 2, 5, 2, '#b4683a'); rrect(g, -w, yy, w * 1.1, 1.8, 1, '#ffc890'); } line(g, 0, -198, 0, -226, '#5a2c1c', 4); line(g, -0.5, -198, -0.5, -226, '#e89a5c', 2); circ(g, 0, -228, 5, '#5a2c1c'); circ(g, -0.5, -228.5, 4, '#e89a5c'); circ(g, -1.6, -229.8, 1.5, '#fff'); }), x, y); c.globalAlpha = 1;
      for (let i = 0; i < 4; i++) { const f = (t * 3 + i * 0.7) % 1; if (Math.sin(t * 13 + i * 5) > 0.2) line(c, x + Math.sin(i * 9 + Math.floor(t * 14)) * 9, y - 60 - i * 32, x + Math.sin(i * 5 + Math.floor(t * 14)) * 15, y - 70 - i * 32 - f * 8, 'rgba(210,226,255,.85)', 1.2); }
      if (hit) { const n = Math.floor(t / 5.3); c.lineJoin = 'round'; for (const [w, col] of [[9, 'rgba(150,170,255,' + 0.4 * hit + ')'], [2.6, 'rgba(255,255,255,' + hit + ')']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y - 228); for (let i = 1; i < 9; i++) c.lineTo(x + (hash2(i, n, 751) - 0.5) * 44, y - 228 - i * 42); c.stroke(); } if (hit > 0.75 && !p.boom) { p.boom = 1; if (dist(P.x, P.y, x, y) < 380) { sfx('bonk'); shake(2); } } } else p.boom = 0;
    },
    skruin(c, p, x, y) { // what is left of a house
      cast(c, [x - 30, y + 3, x + 30, y - 3, x + 60, y + 16, x + 4, y + 20]); const v = p.v, a = thru(x, y, 34, 58);
      c.globalAlpha = a; put(c, pic('ruin' + v, 110, 96, 55, 84, (g, r) => { const H = [[4, 5, 3, 2], [2, 3, 4, 3], [5, 3, 1, 3, 5]][v], n = H.length, w = v === 2 ? 15 : 14, x0 = -n * w / 2; for (let q = 0; q < 6; q++) for (let i = 0; i < n; i++) if (q < H[i]) blk(g, x0 + i * w + (q % 2 ? 2 : -1) + (r() - 0.5), -q * 11 - 11, w - 0.8, 10.4, 0.92 - i / n * 0.45 - (q === 0 ? 0.12 : 0)); if (v === 2) { rrect(g, -9, -62, 18, 8, 2, K.deep); blk(g, -26, -66, 52, 9, 0.9); }
        for (let i = 0; i < 5; i++) { const a0 = (r() - 0.5) * 70, b = 2 + r() * 8; skRock(g, a0, b, 3.4 + r() * 4, '#f4f2fb', '#b4b0d2', '#6a649c'); } moss(g, x0 + 6, -H[0] * 11 - 11, 7); moss(g, -x0 - 8, 1, 8); for (let k = 0; k < 4; k++) ell(g, x0 + w * 1.4 + Math.sin(k) * 2, -H[1] * 11 - 4 + k * 6, 3, 2, k % 2 ? '#7fcf95' : '#58ab84'); }), x, y); c.globalAlpha = 1;
    },
    skfall(c, p, x, y, t) { // cloud spilling over a wall and down its face
      const w = p.w * TILE, near = Math.abs(P.x - x) < w * 0.55 && P.y < y + 26 && P.y > y - 74, X0 = x - w / 2, Y0 = y - 40; p.thin = lerp(p.thin === undefined ? 1 : p.thin, near ? 0.3 : 1, 0.08); c.save(); c.globalAlpha = p.thin;
      const g = c.createLinearGradient(0, Y0 - 8, 0, y + 4); g.addColorStop(0, 'rgba(255,255,255,.96)'); g.addColorStop(0.35, 'rgba(222,232,252,.94)'); g.addColorStop(1, 'rgba(244,248,255,.97)'); c.fillStyle = g; c.beginPath(); c.moveTo(X0 + 3, Y0 - 6); c.quadraticCurveTo(x, Y0 - 14, X0 + w - 3, Y0 - 6); c.lineTo(X0 + w + 2, y + 2); c.lineTo(X0 - 2, y + 2); c.closePath(); c.fill();
      c.save(); c.clip(); const n = Math.round(w / 6); for (let i = 0; i < n; i++) { const u = (t * (0.5 + hash2(i, p.seed, 752) * 0.35) + hash2(i, p.seed, 753)) % 1, X = X0 + 3 + i * 6 + Math.sin(i * 3) * 2; line(c, X, Y0 - 20 + u * 66, X, Y0 - 2 + u * 66, i % 3 ? 'rgba(255,255,255,.95)' : 'rgba(150,170,226,.5)', 3); } c.restore();
      for (let i = 0; i <= w / 11; i++) { const h = hash2(i, p.seed, 754), X = X0 + i * 11, b = Math.sin(t * 1.6 + i * 1.9) * 1.6; circ(c, X + 1, y + 4 + b, 9 + h * 4, 'rgba(160,178,230,.55)'); circ(c, X, y + 1 + b, 8.4 + h * 4, '#ffffff'); if (i % 2) circ(c, X, Y0 - 7 - b * 0.4, 6 + h * 3, '#ffffff'); } c.restore();
      for (let i = 0; i < 3; i++) { const u = (t * 0.3 + i / 3) % 1; circ(c, x + (i - 1) * w * 0.4 + Math.sin(t + i) * 5, y + 6 + u * 12, 6 + u * 8, 'rgba(255,255,255,' + (0.4 * (1 - u)).toFixed(2) + ')'); }
    },
    skchime(c, p, x, y, t) { // a crystal bell on a post: an arrow wakes it
      const on = S && S.flags['skb_' + p.br], k = p.rung ? clamp(1 - (Game.time - p.rung) / 1.6, 0, 1) : 0; cast(c, [x - 8, y + 2, x + 8, y - 2, x + 44, y + 12, x + 30, y + 16]); skGlow(c, x, y - 22, 30 + k * 30 + Math.sin(t * 2.4) * 3, on ? '#ffe49a' : '#a4e4ff', 0.6 + k * 0.4);
      blk(c, x - 9, y - 6, 18, 9, 0.7); for (const s of [-1, 1]) { line(c, x + s * 11, y - 4, x + s * 11, y - 38, K.deep, 5.4); line(c, x + s * 11, y - 4, x + s * 11, y - 38, s < 0 ? K.top : K.dark, 3.8); } blk(c, x - 16, y - 45, 32, 8, 0.85); c.save(); c.translate(x, y - 37); c.rotate(Math.sin(t * (k ? 16 : 1.7)) * (0.07 + k * 0.4)); line(c, 0, 0, 0, 6, '#8a6a34', 1.6); poly(c, [-3, 5, 3, 5, 8.4, 24, -8.4, 24], '#26407e'); poly(c, [-2.2, 6, 0.4, 6, 0.4, 23, -7, 23], on ? '#fff2c4' : '#c4f2ff'); poly(c, [0.4, 6, 2.2, 6, 7, 23, 0.4, 23], on ? '#e0aa4a' : '#5aa4dc'); circ(c, 0, 26, 2.6, '#ffdc84'); c.restore();
    },
    skcairn(c, p, x, y) { cast(c, [x - 8, y + 3, x + 9, y - 3, x + 30, y + 10, x + 12, y + 14]); let yy = y + 2; for (let i = 0; i < p.n + 1; i++) { const w = 13 - i * 2.9, h = 8.4 - i, o = (hash2(i, Math.round(x), 755) - 0.5) * 3; ell(c, x + o + 0.8, yy - h / 2 + 0.8, w + 0.9, h * 0.66, K.deep); ell(c, x + o, yy - h / 2, w, h * 0.6, K.dark); ell(c, x + o - 1, yy - h / 2 - 1, w * 0.84, h * 0.42, K.mid); ell(c, x + o - 2, yy - h / 2 - 2, w * 0.5, h * 0.22, K.hi); yy -= h * 1.02; } },
    sklip(c, p, x, y, t) { // a stone lip built out over nothing, with a streamer to show the wind
      const a = Math.atan2(p.to[1] * TILE - y, p.to[0] * TILE - x), s = Math.cos(a) < 0 ? -1 : 1; ell(c, x + 3, y + 5, 24, 10, 'rgba(60,54,130,.4)'); for (const [r, col, d] of [[21, K.deep, 3], [20, K.top, 0], [15, K.mid, 0]]) ell(c, x, y + d, r, r * 0.46, col); for (let i = 0; i < 3; i++) { const u = 5 + i * 5; line(c, x + Math.cos(a) * u - Math.sin(a) * 5, y + (Math.sin(a) * u + Math.cos(a) * 5) * 0.46, x + Math.cos(a) * (u + 4), y + Math.sin(a) * (u + 4) * 0.46, '#d9ab4e', 1.8); line(c, x + Math.cos(a) * u + Math.sin(a) * 5, y + (Math.sin(a) * u - Math.cos(a) * 5) * 0.46, x + Math.cos(a) * (u + 4), y + Math.sin(a) * (u + 4) * 0.46, '#d9ab4e', 1.8); }
      const X = x - s * 18; line(c, X, y + 1, X, y - 44, '#4a3350', 3.6); line(c, X - 0.6, y + 1, X - 0.6, y - 44, '#b98a5a', 1.8); circ(c, X, y - 46, 2.6, '#ffdc84'); const w = wind(), d = w < 0 ? -1 : 1; c.beginPath(); c.moveTo(X, y - 43); for (let i = 1; i <= 8; i++) c.lineTo(X + d * i * 4.4, y - 43 + (1 - Math.min(1, Math.abs(w) + 0.25)) * i * 2 + Math.sin(t * 7 - i * 0.9) * i * 0.4); for (let i = 7; i >= 0; i--) c.lineTo(X + d * i * 4.4, y - 34 + i * 0.7 + (1 - Math.min(1, Math.abs(w) + 0.25)) * i * 2 + Math.sin(t * 7 - i * 0.9) * i * 0.4); c.closePath(); c.fillStyle = '#4a6cae'; c.fill(); c.strokeStyle = '#d6e6ff'; c.lineWidth = 1; c.stroke();
    },
  });
}
