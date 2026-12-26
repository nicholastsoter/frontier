'use strict';
/* saga_world.js: data and map building for the story expansion.
   Prologue canyon, the Drowned Coast, the Sky Islands, the Guardians' Vault and the Hollow. */

const Saga = { level: 0, strikes: [], lock: false, tide: 0, wind: 0, windDir: 1, trail: [], t: 0, script: null };

// Places that sit below the overworld rows and are reached through doors, like caves.
const ZONES = [
  { id: 'pass', name: 'Hollow Pass', mouth: [44.5, 64.5] },
  { id: 'sky', name: 'The Sky Islands', mouth: [124.5, 13.5] },
  { id: 'vault', name: "The Guardians' Vault", mouth: [44.5, 64.5] },
  { id: 'hollow', name: 'The Hollow', mouth: [44.5, 64.5] },
];

ITEMS.hide = { name: 'Toad hide', color: '#6f9a4a' };
CREATURES.toad.drop = 'hide'; CREATURES.toad.dropP = 0.6;
Object.assign(CAVE_CH, { d: 'deckhand', h: 'harpooner', j: 'jelly', k: 'chestcrab' });
Object.assign(TOOLS, {
  flippers: { name: 'Toad-hide Flippers', desc: 'Swim across calm deep water. You cannot fight while swimming, and the open sea is too rough.' },
  dawn: { name: 'Dawnblade', desc: 'The key the guardians forged against their own seals. It opens the way to the Hollow, and it cuts deeper than any sword.' },
});
ARMOR.gloves = { name: "Captain's Gauntlets", desc: 'Armor from the Drowned Captain. Every hit hurts half a heart less.' };
Object.assign(FIRES, { salt: 'Saltmere', sky: 'Cloudrest' });
SEALS.coast = { need: 3, stone: 'the Coast Stone', where: 'Search the Wreck of the Gull, the Sunken City, and the sandy X on the south beach' };
SEALS.sky = { need: 3, stone: 'the Sky Stone', where: 'Search the Crystal Garden, the Owl Roost and the Storm Spire' };
SHOP_BUY.forEach((it) => { if (it.id === 'arrows') it.desc = 'For the Hunting Bow'; });

LANDMARKS.push(
  { id: 'trail', name: 'Hollow Pass Trailhead', x: 44.5, y: 64.5, r: 3, sub: 'The canyon where it all began' },
  { id: 'ironjaw', name: "Ironjaw's Island", x: 126.5, y: 67.5, r: 5, sub: 'A lump of black iron on a rock in deep water, and something lying on it' },
  { id: 'salt', name: 'Saltmere', x: 150.5, y: 70.5, r: 6, sub: 'A fishing village that outlived its fleet' },
  { id: 'gull', name: 'Wreck of the Gull', x: 160.5, y: 92.5, r: 5, sub: 'A ship on the tidal flats. Its crew never left' },
  { id: 'city', name: 'The Sunken City', x: 161.5, y: 46.5, r: 6, sub: 'Old streets behind a ring of deep water' },
  { id: 'cstone', name: 'The Coast Stone', x: 166.5, y: 22.5, r: 6, sub: 'On the lighthouse rock. The causeway only shows at low tide' },
  { id: 'reef', name: 'The Painted Reef', x: 164.5, y: 70.5, r: 6, sub: 'Coral heads, giant clams and a chest you can only reach when the sea is out' },
  { id: 'cave7', name: "Smuggler's Grotto", x: 164.5, y: 83.5, r: 3, sub: 'A sea cave you can only walk to at low tide' },
  { id: 'cave8', name: 'Coral Crypt', x: 149.5, y: 40.5, r: 3, sub: 'A cave that smells of salt and old rope' },
  { id: 'glass', name: 'The Glass Sea', x: 117.5, y: 101.5, r: 6, sub: 'Sand fused to glass, with ships stuck in it' },
  { id: 'moon', name: 'Moon Road', x: 103.5, y: 107.5, r: 4, sub: 'A bridge that is only there at night' },
  { id: 'skrest', name: 'Cloudrest', x: 30.5, y: 196.5, r: 5, sub: 'A fire above the clouds' },
  { id: 'skgarden', name: 'Crystal Garden', x: 30.5, y: 180.5, r: 5, sub: 'Sentries that turn every blow from the front' },
  { id: 'skroost', name: 'Owl Roost', x: 58.5, y: 190.5, r: 5, sub: 'Watch the ground for a growing shadow' },
  { id: 'skspire', name: 'Storm Spire', x: 46.5, y: 178.5, r: 5, sub: 'Stormcallers stand where no sword can reach' },
  { id: 'skstone', name: 'The Sky Stone', x: 64.5, y: 174.5, r: 6, sub: 'The last Humming Stone' },
);
CAVES.push(
  { id: 'cave7', name: "Smuggler's Grotto", mouth: [164.5, 83.5], sea: 1, at: [26, 140], chest: { stamina: 20, marks: 45, xp: 30 }, rows: [
    '###############', '#.....#.......#', '#..k..#...j...#', '#.....#.......#', '#.....##.###..#', '#.........#..C#', '###.###...#...#', '#.....#...d...#', '#..E..#.......#', '#.....#########', '###############'] },
  { id: 'cave8', name: 'Coral Crypt', mouth: [149.5, 40.5], at: [46, 140], boss: 'captain', chest: { armor: 'gloves', marks: 50, xp: 50 }, rows: lair('d', 'h') },
);

// w: settings for the shared boss brain in saga_play.js
Object.assign(CREATURES, {
  ironjaw: { dmg: 2, name: 'Old Ironjaw', look: 'snapper', ai: 'snapper', r: 20, hp: 44, xp: 110, boss: true,
    note: 'A snapper grown huge on an island of bog iron. Its bite ring is wide. Step out, then strike while it is up.' },
  seaturtle: { name: 'Reef Turtle', look: 'mossback', ai: 'mossback', r: 13, hp: 999, xp: 0, passive: true, note: 'A gentle old turtle that grazes the flats at low tide.' },
  slimelet: { dmg: 0.5, name: 'Canyon Slime', look: 'slime', ai: 'slime', r: 9, hp: 2, xp: 4, minor: true, note: 'Small, slow and soft. Good practice.' },
  jelly: { dmg: 1.5, name: 'Jelly Drifter', ai: 'drift', r: 11, hp: 6, xp: 14, biome: B.COAST, fly: true, drop: 'marks', dropP: 0.4,
    note: 'It drifts toward you and stings on touch. Slow, so hit it and step back.' },
  urchin: { dmg: 1.5, name: 'Urchin Roller', look: 'tumble', ai: 'tumble', r: 12, hp: 10, xp: 14, biome: B.COAST, drop: 'marks', dropP: 0.5,
    note: 'A ball of spines the waves throw up the beach. Hit it to knock it back.' },
  chestcrab: { dmg: 1.5, name: 'Chest Crab', look: 'mimic', ai: 'mimic', r: 12, hp: 10, xp: 18, biome: B.COAST, drop: 'marks', dropP: 1,
    note: 'A hermit crab living in a treasure chest. Some chests on the beach get up and bite.' },
  eel: { dmg: 2, name: 'Reef Eel', ai: 'ambush', r: 12, hp: 10, xp: 16, drop: 'marks', dropP: 0.5,
    note: 'It waits in a hole and lunges when you pass. Step out of the ring, then hit it before it pulls back.' },
  deckhand: { dmg: 1.5, name: 'Drowned Deckhand', look: 'skel', ai: 'brute', r: 12, hp: 9, xp: 16, biome: B.COAST, drop: 'marks', dropP: 0.5,
    note: 'A skeleton sailor. Beat it and its bones pull back together unless you smash the pile first.' },
  bones: { name: 'Pile of bones', ai: 'bones', r: 10, hp: 3, xp: 4, minor: true, note: '' },
  harpooner: { dmg: 1.5, name: 'Drowned Harpooner', look: 'skel', ai: 'shooter', r: 12, hp: 7, xp: 16, biome: B.COAST, drop: 'marks', dropP: 0.5,
    note: 'It throws from a distance and backs away. Close in between throws.' },
  captain: { dmg: 2, name: 'The Drowned Captain', look: 'skel', ai: 'warden', r: 20, hp: 95, xp: 160, boss: true, w: { speed: 74, slam: 62, volley: 8, summon: 'deckhand', shield: 1 },
    note: 'Master of the lost fleet. He leaps, throws a ring of harpoons and calls his crew.' },
  kraken: { dmg: 2, name: 'The Kraken', ai: 'warden', r: 30, hp: 110, xp: 200, boss: true, fly: true, w: { still: 1, slam: 70, volley: 8, summon: 'jelly', shot: 'water', hide: 'dives under the water' },
    note: 'It coils around the lighthouse rock. When it dives you cannot hurt it, and its arms come down one after another where you stand. Strike the head when it surfaces.' },
  golem: { dmg: 1.5, name: 'Glass Golem', ai: 'slime', r: 13, hp: 8, xp: 14, biome: B.SAND, drop: 'echo', dropP: 0.08,
    note: 'Fused sand that walks. Break it and it shatters into smaller shards that keep coming.' },
  ray: { dmg: 2, name: 'Dune Ray', look: 'eel', ai: 'ambush', r: 14, hp: 12, xp: 18, drop: 'marks', dropP: 0.6,
    note: 'It swims under the glass and bursts up beneath you. Step out of the ring.' },
  ram: { dmg: 2, name: 'Avalanche Ram', look: 'hog', ai: 'hog', r: 13, hp: 12, xp: 16, biome: B.SNOW, drop: 'marks', dropP: 0.5,
    note: 'A mountain ram. It charges hard and far. Step aside and it cannot turn.' },
  icebat: { dmg: 1.5, name: 'Icicle Bat', look: 'bat', ai: 'bat', r: 8, hp: 5, xp: 12, biome: B.SNOW, fly: true, drop: 'resin', dropP: 0.3,
    note: 'It hangs still like an icicle until you walk close, then dives.' },
  sprite: { dmg: 1.5, name: 'Gale Sprite', look: 'wisp', ai: 'wisp', r: 10, hp: 8, xp: 18, fly: true, drop: 'resin', dropP: 0.4,
    note: 'A knot of wind with a temper. It keeps its distance and spits sparks.' },
  sentry: { dmg: 2, name: 'Crystal Sentry', look: 'crab', ai: 'crab', r: 13, hp: 12, xp: 20, drop: 'echo', dropP: 0.1,
    note: 'Living crystal. Blows and arrows from the front bounce off. Get behind it.' },
  caller: { dmg: 2, name: 'Stormcaller', ai: 'caller', r: 12, hp: 4, xp: 24, fly: true,
    note: 'It stands where no sword can reach and calls lightning onto marked ground. Shoot it.' },
  owl: { dmg: 2, name: 'The Great Owl', ai: 'bat', r: 20, hp: 46, xp: 150, boss: true, fly: true,
    note: 'Silent in the air. You see its shadow before you see it. Sidestep the dive and hit it while it hovers.' },
  tyrant: { dmg: 2.5, name: 'The Gale Tyrant', look: 'owl', ai: 'warden', r: 26, hp: 120, xp: 220, boss: true, fly: true, w: { speed: 80, slam: 66, volley: 10, summon: 'sprite', hide: 'climbs out of reach' },
    note: 'A storm bird twisted to guard the Sky Stone. It dives where you stand and throws rings of feathers.' },
  shade: { dmg: 2, name: 'Hollow Shade', ai: 'brute', r: 12, hp: 12, xp: 20, drop: 'marks', dropP: 0.5,
    note: 'One of the things he made. It walks straight at you and swings.' },
  vane0: { dmg: 9, name: '???', look: 'vane', ai: 'vane0', r: 14, hp: 9999, xp: 0, boss: true, note: '' },
  vane: { dmg: 2.5, name: 'Vane, the Sleeper', ai: 'warden', r: 16, hp: 170, xp: 400, boss: true, w: { speed: 86, slam: 62, volley: 12, summon: 'shade', tele: 1, hide: 'vanishes' },
    note: 'The thief of the Stones. He vanishes, strikes where you stand and fills the air with dark fire.' },
});

const NPCS2 = { odessa: ['#3d6f8f', '#2b5069', 23, 16, '#f2f2ea'], finn: ['#e8a24a', '#b0702c', 15, 12, '#7a3f2a'], nella: ['#8a5aa8', '#623f7a', 21, 16, '#2b2a33'], cirrus: ['#eef4fb', '#b9c7d9', 20, 17, '#ffffff'], garrick: ['#5a4a3a', '#3a2f25', 22, 19, '#c56a35'] };
Object.keys(NPCS2).forEach((k) => { const [coat, trim, h, w, hair] = NPCS2[k]; NPC_LOOK[k] = { coat, trim, h, w, hair }; });

// ---------- Base terrain of the coast (called for every tile with x >= 133) ----------
function sagaCoastTile(x, y, i, h) {
  W.biome[i] = B.COAST; W.obj[i] = O.NONE;
  if (x < 138 || y < 10 || y >= OVER_H - 4) { W.ground[i] = G.CLIFF; return; }
  if (x >= MAP_W - 3) { W.ground[i] = G.SEA; return; }
  const s = (x - 138) / 34 + (fbm(x * 0.09, y * 0.09, 51) - 0.5) * 0.5 + (y > 82 && y < 104 ? 0.1 : 0);
  if (s > 0.86) { W.ground[i] = G.SEA; return; }
  if (s > 0.6) { W.ground[i] = G.TIDE; return; }
  const grassy = fbm(x * 0.15, y * 0.15, 52) > 0.6;
  W.ground[i] = grassy ? G.GRASS : G.SAND;
  if (grassy) W.obj[i] = h < 0.05 ? O.TREE : h < 0.3 ? O.TALLGRASS : O.NONE; else if (h < 0.03) W.obj[i] = O.ROCK;
}

// ---------- Everything else ----------
function genSaga(clearCircle, carve, guards) {
  const put = (x, y, g, b, o) => { if (!inMap(x, y)) return; const i = ti(x, y); W.ground[i] = g; if (b !== undefined) W.biome[i] = b; W.obj[i] = o || O.NONE; };
  const rect = (x0, y0, x1, y1, g, b, o) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, g, b, o); };
  const disc = (cx, cy, r, g, b, rough) => { for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) if (dist(x + 0.5, y + 0.5, cx, cy) <= r + (rough ? (hash2(x, y, 81) - 0.5) * rough : 0)) put(x, y, g, b); };
  const road = (ax, ay, bx, by, g, b, wide) => { const n = Math.ceil(dist(ax, ay, bx, by) * 2); for (let k = 0; k <= n; k++) { const x = Math.floor(lerp(ax, bx, k / n)), y = Math.floor(lerp(ay, by, k / n)); put(x, y, g, b); if (wide !== 1) { put(x + 1, y, g, b); put(x, y + 1, g, b); put(x + 1, y + 1, g, b); } } };
  const spawn = (type, x, y, guard) => W.spawns.push({ type, x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, guard });
  const chest = (x, y, reward, extra) => addProp('chest', x, y, Object.assign({ r: 10, act: 'Open', reward }, extra));
  const door = (x, y, o) => addProp('zdoor', x, y, Object.assign({ r: 0, act: 'Go' }, o));
  const rnd = mulberry(4242);

  // ===== The Drowned Coast =====
  for (let x = 126; x <= 143; x++) for (let y = 76; y <= 78; y++) put(x, y, G.DEEP, x < 138 ? B.DEEP : B.COAST); // the channel: calm deep water you can only cross with flippers
  rect(123, 77, 125, 77, G.PLANK, B.DEEP);
  carve([[114, 74], [119, 76], [122, 77]]);
  clearCircle(146, 77, 3.2, G.SAND);
  clearCircle(150.5, 70.5, 5.6, G.SAND);
  addProp('hut', 147.4, 68.2, { r: 26 }); addProp('hut', 153.6, 68.2, { r: 26 }); addProp('hut', 150.6, 66.2, { r: 26 });
  addProp('campfire', 150.5, 71.6, { r: 12, act: 'Rest', fire: 'salt' });
  addProp('npc', 153.6, 72.6, { r: 9, who: 'odessa', act: 'Talk' });
  addProp('npc', 147.2, 72.8, { r: 9, who: 'finn', act: 'Talk' });
  addProp('npc', 150.4, 74.6, { r: 9, who: 'nella', act: 'Trade' });
  carve([[146, 77], [150, 73]]); carve([[150, 69], [151, 58], [150, 44]]); carve([[150, 73], [150, 88], [147, 96]]); carve([[151, 58], [152, 30], [152, 24]]);
  addProp('ribs', 152.5, 56.2, { r: 0 });
  addProp('npc', 110.0, 75.2, { r: 9, who: 'garrick', act: 'Talk' });
  // Ironjaw's Island: the best bog iron in the swamp, across deep water. An optional quest for a better sword.
  disc(126.5, 67.5, 4.6, G.DEEP, B.DEEP); disc(126.5, 67.5, 2.7, G.SHALLOW, B.DEEP); disc(126.5, 67.2, 1.3, G.MARSH, B.DEEP);
  chest(126.5, 67.0, { ore: 1, xp: 30 }, { guard: 'ironjaw' });
  spawn('ironjaw', 128, 68, 'ironjaw');
  // Wreck of the Gull, on the flats
  disc(160.5, 92.5, 4.6, G.TIDE, B.COAST);
  addProp('wreck', 160.5, 91.2, { r: 24 });
  chest(160.5, 95.0, { key: 'coast', marks: 30, xp: 30 }, { guard: 'gull' });
  [['deckhand', 157, 94], ['deckhand', 164, 94], ['harpooner', 160, 96]].forEach(([t, x, y]) => spawn(t, x, y, 'gull'));
  clearCircle(144.5, 104.5, 1.8, G.SAND);
  addProp('dig', 144.5, 104.5, { act: 'Dig', reward: { key: 'coast', marks: 20, xp: 20 } });
  // The Sunken City: old streets inside a ring of calm deep water
  disc(161.5, 46.5, 7.6, G.DEEP, B.COAST); disc(161.5, 46.5, 4.8, G.STONE, B.COAST);
  [[158, 44], [165, 44], [158, 49], [165, 49], [161, 43]].forEach(([x, y]) => put(x, y, G.STONE, B.COAST, O.WALL));
  chest(161.5, 45.4, { key: 'coast', echo: 1, xp: 30 }, { guard: 'city' });
  [['eel', 159, 47], ['eel', 164, 47], ['deckhand', 161, 49]].forEach(([t, x, y]) => spawn(t, x, y, 'city'));
  // The lighthouse rock and its tidal causeway
  clearCircle(152.5, 23.5, 3, G.SAND);
  rect(154, 22, 163, 24, G.TIDE, B.COAST);
  disc(166.5, 22.5, 4.7, G.STONE, B.COAST);
  for (let x = 160; x <= 172; x++) for (let y = 27; y <= 31; y++) if (W.ground[ti(x, y)] !== G.STONE) put(x, y, G.SEA, B.COAST);
  addProp('lighthouse', 169.0, 20.6, { r: 20 });
  addProp('sstone', 166.5, 21.4, { r: 14, act: 'Touch', sid: 'coast' });
  // The Painted Reef: a garden of coral that the sea covers and uncovers
  disc(164.5, 70.5, 6.6, G.TIDE, B.COAST, 1.5);
  const far = (x, y, d) => !W.props.some((p) => dist(p.x, p.y, (x + 0.5) * TILE, (y + 0.5) * TILE) < d);
  chest(164.5, 70.4, { marks: 35, echo: 1, xp: 25 });
  for (let n = 0, g = 0; n < 26 && g < 1500; g++) { const x = 158 + Math.floor(rnd() * 14), y = 64 + Math.floor(rnd() * 14); if (W.ground[ti(x, y)] === G.TIDE && dist(x, y, 164, 70) < 6.4 && far(x, y, 52)) { addProp('coral', x + 0.5, y + 0.6, { r: 9, v: n }); n++; } }
  for (let n = 0, g = 0; n < 16 && g < 900; g++) { const x = 140 + Math.floor(rnd() * 32), y = 14 + Math.floor(rnd() * 94); if (W.ground[ti(x, y)] === G.TIDE && far(x, y, 80)) { addProp('coral', x + 0.5, y + 0.6, { r: 9, v: n + 30 }); n++; } }
  for (let n = 0, g = 0; n < 6 && g < 900; g++) { const x = 142 + Math.floor(rnd() * 30), y = 16 + Math.floor(rnd() * 90); if (W.ground[ti(x, y)] === G.TIDE && far(x, y, 60)) { addProp('clam', x + 0.5, y + 0.6, { r: 10, act: 'Pry open', reward: { marks: 10 + n * 2 } }); n++; } }
  for (let n = 0, g = 0; n < 40 && g < 1500; g++) { const x = 140 + Math.floor(rnd() * 32), y = 14 + Math.floor(rnd() * 94); if (W.ground[ti(x, y)] === G.TIDE && far(x, y, 34)) { addProp('anemone', x + 0.5, y + 0.6, { r: 0, v: n }); n++; } }
  [[156, 82], [166, 62], [158, 34]].forEach(([x, y]) => { if (W.ground[ti(x, y)] === G.TIDE || W.ground[ti(x, y)] === G.SAND) spawn('seaturtle', x, y); });
  // how early each tidal tile floods: 255 = right at the sea's edge (first to go under), 0 = the top of the beach (last)
  W.tideD = new Uint8Array(MAP_W * MAP_H);
  { const flood = (src) => { const d = new Int16Array(MAP_W * MAP_H).fill(999), q = []; for (let y = 9; y < OVER_H; y++) for (let x = 136; x < MAP_W; x++) if (src(W.ground[ti(x, y)])) { d[ti(x, y)] = 0; q.push(x, y); }
      for (let h = 0; h < q.length; h += 2) { const x = q[h], y = q[h + 1], v = d[ti(x, y)]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 136 || nx >= MAP_W || ny < 9 || ny >= OVER_H || W.ground[ti(nx, ny)] !== G.TIDE || d[ti(nx, ny)] <= v + 1) continue; d[ti(nx, ny)] = v + 1; q.push(nx, ny); } } return d; };
    const dl = flood((g) => g !== G.TIDE && g !== G.SEA && g !== G.DEEP), ds = flood((g) => g === G.SEA || g === G.DEEP);
    for (let i = 0; i < W.tideD.length; i++) if (W.ground[i] === G.TIDE) W.tideD[i] = ds[i] > 900 ? 20 : Math.round(255 * dl[i] / (dl[i] + ds[i])); }

  // ===== Desert: the Glass Sea and the Moon Road =====
  for (let y = 93; y <= 110; y++) for (let x = 99; x <= 131; x++) { const i = ti(x, y); if (W.ground[i] === G.SAND && fbm(x * 0.13, y * 0.13, 61) > 0.48) { W.ground[i] = G.GLASS; W.obj[i] = O.NONE; } }
  addProp('wreck', 110.5, 99.6, { r: 24, glass: 1 }); addProp('wreck', 124.5, 103.6, { r: 24, glass: 1 }); addProp('ribs', 118.5, 96.6, { r: 0 });
  disc(106.5, 107.5, 4.2, G.CHASM, B.SAND); disc(106.5, 107.5, 2.1, G.SAND, B.SAND);
  [102, 103, 104].forEach((x) => put(x, 107, G.MOON, B.SAND)); put(101, 107, G.SAND, B.SAND); put(100, 107, G.SAND, B.SAND);
  chest(106.5, 107.2, { heart: 1, marks: 40, xp: 30 });
  addProp('sign', 100.5, 106.4, { r: 6, act: 'Read', title: 'Weathered sign', text: ['THE MOON ROAD. It only holds a traveller at night. Be off it before dawn.'] });

  // ===== Hollow Pass: the prologue canyon and the shrine =====
  rect(150, 118, 165, 197, G.CLIFF, B.PASS);
  for (let y = 131; y <= 193; y++) { const cx = 157 + Math.round(Math.sin(y * 0.35) * 1.2); for (let x = cx - 2; x <= cx + 2; x++) { const edge = Math.abs(x - cx) === 2; put(x, y, G.GRASS, B.PASS, edge ? (hash2(x, y, 5) < 0.62 ? O.TREE : O.NONE) : hash2(x, y, 6) < 0.16 ? O.TALLGRASS : O.NONE); } }
  disc(157.5, 127.5, 5.2, G.STONE, B.PASS); rect(156, 130, 158, 132, G.STONE, B.PASS);
  [-160, -125, -90, -55, -20].forEach((a, n) => addProp('rune', 157.5 + Math.cos(a * Math.PI / 180) * 4, 127.5 + Math.sin(a * Math.PI / 180) * 4, { r: 9, act: 'Read', n }));
  rect(156, 120, 158, 122, G.STONE, B.PASS); // a three-wide alcove, so the doorway sits dead centre behind the middle rune
  door(157.5, 120.7, { look: 'cliff', act: 'Enter', to: [110.5, 200.6], zone: 'vault', need: 'revealed', title: "The Guardians' Vault", sub: 'Five halls, five tests' });
  door(157.5, 194.2, { look: 'path', act: 'Leave the pass', to: [44.5, 66.2], zone: null, need: 'prologue' });
  clearCircle(44.5, 64.5, 2.3);
  door(44.5, 64.0, { look: 'cliff', r: 26, crag: 1, act: 'Enter the pass', to: [157.5, 192.4], zone: 'pass', need: 'stolen', deny: ['Fresh rockfall blocks Hollow Pass. Your friends must have carried you out just before it came down.'], title: 'Hollow Pass', sub: 'Where it began' });

  // ===== The Sky Islands =====
  rect(6, 164, 77, 207, G.VOID, B.SKY);
  const isle = (cx, cy, r) => { disc(cx, cy, r, G.GRASS, B.SKY, 1.4); for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const i = ti(x, y); if (W.ground[i] === G.GRASS && W.biome[i] === B.SKY && hash2(x, y, 9) < 0.14 && dist(x + 0.5, y + 0.5, cx, cy) > 2.2) W.obj[i] = O.TALLGRASS; } };
  const span = (a, b) => road(a[0], a[1], b[0], b[1], G.CLOUD, B.SKY);
  const I = { a: [16, 200], rest: [30, 196], garden: [30, 180], step: [46, 198], roost: [58, 190], spire: [46, 178], stone: [64, 174] };
  [[I.a, I.rest], [I.rest, I.garden], [I.rest, I.step], [I.step, I.roost], [I.garden, I.spire], [I.spire, I.stone], [I.roost, I.stone]].forEach(([a, b]) => span(a, b));
  isle(16.5, 200.5, 4.3); isle(30.5, 196.5, 5.4); isle(30.5, 180.5, 5.4); isle(46.5, 198.5, 4.4); isle(58.5, 190.5, 5.8); isle(46.5, 178.5, 4.8); disc(64.5, 174.5, 6.6, G.STONE, B.SKY);
  door(16.5, 203.0, { look: 'stair', act: 'Climb down', to: [124.5, 16.4], zone: null });
  addProp('campfire', 30.5, 196.0, { r: 12, act: 'Rest', fire: 'sky', zone: 'sky' });
  addProp('npc', 33.4, 197.6, { r: 9, who: 'cirrus', act: 'Talk' });
  [[27, 199], [34, 193], [28, 183], [33, 178], [61, 188], [44, 181], [49, 200]].forEach(([x, y], n) => addProp('crystal', x + 0.5, y + 0.6, { r: 9, v: n }));
  chest(30.5, 179.4, { key: 'sky', quiver: 10, xp: 30 }, { guard: 'garden' });
  [[28, 181], [33, 181], [30, 183]].forEach(([x, y]) => spawn('sentry', x, y, 'garden'));
  chest(58.5, 189.0, { key: 'sky', heart: 1, xp: 30 }, { guard: 'roost' });
  spawn('owl', 58, 192, 'roost');
  chest(46.5, 177.6, { key: 'sky', marks: 60, xp: 30 }, { lock: 'stormDown', lockMsg: 'Lightning crawls over the lid. The three Stormcallers on the rocks around this island are holding it shut. Only an arrow can reach them.' });
  [[40, 172], [53, 172], [46, 170]].forEach(([x, y]) => { disc(x + 0.5, y + 0.5, 1.2, G.STONE, B.SKY); spawn('caller', x, y, 'spire'); });
  [[46, 196], [48, 199], [38, 197], [24, 198], [38, 179]].forEach(([x, y]) => spawn('sprite', x, y));
  spawn('sentry', 53, 194); spawn('sentry', 56, 181);
  addProp('sstone', 64.5, 172.6, { r: 14, act: 'Touch', sid: 'sky' });

  // ===== The Guardians' Vault: a hub and five halls, one for each tool =====
  rect(84, 164, 135, 205, G.ROCK, B.VAULT);
  const V = B.VAULT, F = G.CAVE;
  disc(110.5, 198.5, 4.4, F, V);
  rect(98, 197, 106, 198, F, V); rect(88, 192, 97, 200, F, V);            // A: the Dark Hall (lantern)
  rect(104, 182, 105, 197, F, V); rect(98, 182, 104, 183, F, V); rect(88, 178, 97, 186, F, V); // B: the Buried Hall (shovel)
  rect(110, 179, 111, 194, F, V); rect(104, 168, 117, 178, F, V); rect(104, 171, 117, 172, G.CHASM, V); // C: the Archer's Hall (bow)
  rect(116, 182, 117, 197, F, V); rect(117, 182, 123, 183, F, V); rect(123, 178, 133, 186, F, V); rect(124, 179, 132, 185, G.DEEP, V); rect(127, 181, 129, 183, F, V); // D: the Flooded Hall (flippers)
  rect(115, 197, 122, 198, F, V); rect(123, 192, 133, 200, F, V);        // E: the Warden's Hall (sword)
  door(110.5, 202.4, { look: 'path', act: 'Leave the Vault', to: [157.5, 122.4], zone: 'pass' });
  addProp('altar', 110.5, 197.6, { r: 12, act: 'Look' });
  door(110.5, 195.2, { look: 'gate', act: 'Enter the Hollow', to: [92.5, 252.5], zone: 'hollow', need: 'dawn', deny: ['A gate of black glass. It does not open to hands.'], title: 'The Hollow', sub: 'Everything here was stolen' });
  addProp('glyph', 90.5, 196.5, { act: 'Dig', gid: 'vA', reward: { frag: 1, xp: 20 }, vis: 0 });
  [[92, 194], [95, 199], [90, 199]].forEach(([x, y]) => spawn('lurker', x, y));
  addProp('sign', 99.5, 196.2, { r: 6, act: 'Read', title: 'Carved wall', text: ['THE DARK HALL. What you seek is written on the floor, and only light will show it.'] });
  [[90, 180, 0], [95, 180, 0], [92.5, 182.5, 1], [90, 185, 0], [95, 185, 0]].forEach(([x, y, real]) => addProp('dig', x + 0.5, y + 0.5, { act: 'Dig', trap: !real, reward: real ? { frag: 1, xp: 20 } : { marks: 5 } }));
  addProp('sign', 99.5, 181.2, { r: 6, act: 'Read', title: 'Carved wall', text: ['THE BURIED HALL. Five marks. Four are empty graves, and the dead in them do not like company. The true one lies in the middle of the others.'] });
  [[106.5, 169.6], [110.5, 169.6], [114.5, 169.6]].forEach(([x, y], n) => addProp('target', x, y, { r: 0, n, set: 'targets' }));
  chest(110.5, 176.4, { frag: 1, xp: 20 }, { lock: 'targets', lockMsg: 'The lid will not move. Three glowing targets hang on the far wall, across a gap no one could jump.' });
  chest(128.5, 182.4, { frag: 1, xp: 20 });
  spawn('jelly', 125, 180); spawn('jelly', 131, 184);
  chest(128.5, 194.0, { frag: 1, xp: 20 }, { guard: 'vE' });
  [['sentry', 126, 196], ['sentry', 131, 196], ['shade', 128, 198], ['shade', 125, 193]].forEach(([t, x, y]) => spawn(t, x, y, 'vE'));

  // ===== The Hollow: pieces of every world, stitched together wrong =====
  rect(84, 208, 167, 259, G.VOID, B.HOLLOW);
  const H = B.HOLLOW, hr = (a, b) => road(a[0], a[1], b[0], b[1], G.HOLLOW, H);
  const N = { in: [92, 252], f: [104, 244], d: [118, 236], c: [132, 246], w: [144, 234], s: [132, 222], t: [154, 220] };
  [[N.in, N.f], [N.f, N.d], [N.d, N.c], [N.c, N.w], [N.w, N.s], [N.s, N.t], [N.d, N.s]].forEach(([a, b]) => hr(a, b));
  disc(92.5, 252.5, 3.6, G.HOLLOW, H);
  door(92.5, 254.8, { look: 'gate', act: 'Back to the Vault', to: [110.5, 199.6], zone: 'vault' });
  // forest piece (lantern)
  disc(104.5, 244.5, 5, G.FOREST, B.FOREST, 1.2); [[101, 242], [107, 242], [102, 247], [108, 246]].forEach(([x, y]) => put(x, y, G.FOREST, B.FOREST, O.PINE));
  addProp('glyph', 104.5, 243.5, { act: 'Dig', gid: 'h1', reward: { stone: 1, xp: 30 }, vis: 0 });
  [[103, 246], [106, 242]].forEach(([x, y]) => spawn('lurker', x, y)); spawn('shade', 105, 247);
  // desert piece (shovel)
  disc(118.5, 236.5, 5, G.SAND, B.SAND, 1.2); put(115, 234, G.SAND, B.SAND, O.CACTUS); put(121, 239, G.SAND, B.SAND, O.CACTUS);
  addProp('dig', 118.5, 235.5, { act: 'Dig', reward: { stone: 1, xp: 30 } });
  [[116, 238], [121, 235]].forEach(([x, y]) => spawn('golem', x, y)); spawn('shade', 118, 239);
  // coast piece (flippers)
  disc(132.5, 246.5, 6, G.SAND, B.COAST, 1); disc(132.5, 246.5, 4.2, G.DEEP, B.COAST); disc(132.5, 246.5, 1.7, G.SAND, B.COAST);
  chest(132.5, 246.2, { stone: 1, xp: 30 });
  [[128, 249], [137, 244]].forEach(([x, y]) => spawn('deckhand', x, y)); spawn('jelly', 135, 249);
  // winter piece (bow)
  disc(144.5, 234.5, 5, G.SNOW, B.SNOW, 1.2); put(141, 232, G.SNOW, B.SNOW, O.SNOWPINE); put(147, 237, G.SNOW, B.SNOW, O.SNOWPINE);
  [[139.5, 228.6], [149.5, 228.6]].forEach(([x, y], n) => { disc(x, y, 0.9, G.STONE, H); addProp('target', x, y, { r: 0, n, set: 'targets2' }); });
  chest(144.5, 233.6, { stone: 1, xp: 30 }, { lock: 'targets2', lockMsg: 'Frozen shut. Two glowing targets float out over the dark, far beyond a sword.' });
  [[142, 236], [147, 233]].forEach(([x, y]) => spawn('wolf', x, y));
  // sky piece (sword)
  disc(132.5, 222.5, 5, G.GRASS, B.SKY, 1.2);
  chest(132.5, 221.6, { stone: 1, xp: 30 }, { guard: 'h5' });
  [['sentry', 130, 224], ['sentry', 135, 224], ['shade', 132, 225]].forEach(([t, x, y]) => spawn(t, x, y, 'h5'));
  // the throne
  disc(154.5, 220.5, 7.2, G.HOLLOW, H);
  addProp('throne', 154.5, 216.4, { r: 16, act: 'Approach' });
  [[98, 248], [111, 240], [125, 241], [138, 240], [138, 228], [143, 221]].forEach(([x, y]) => spawn('shade', x, y));

  // The Sleeper's Door in the mountains: behind it, a stair into the sky
  door(124.5, 15.4, { look: 'stair', act: 'Climb the stair', to: [16.5, 201.0], zone: 'sky', need: 'mountDone', deny: ["The Sleeper's Door is shut. Whatever the White Alpha guards, it guards this too."], title: 'The Sky Islands', sub: 'Above the clouds' });
  genLabs(); // the five labyrinths under the Stones (saga_labs.js). Added last so older saves keep their chest ids.
}
