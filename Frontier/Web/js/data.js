'use strict';
/* data.js: every tunable table lives here. Add a biome, creature, tool, upgrade,
   landmark or lore note by adding a row; the systems read these tables. */

// The overworld is the first OVER_H rows. Below it is solid rock that caves are cut into; you reach them through cave mouths.
const TILE = 32, MAP_W = 176, OVER_H = 116, MAP_H = 420;
const SAVE_KEY = 'frontier.save.v3';
const CAMP = { x: 34, y: 53, safe: 11 }; // tile coords, safe radius in tiles

// Ground, object and biome ids
const G = { GRASS: 0, FOREST: 1, MARSH: 2, PATH: 3, SHALLOW: 4, DEEP: 5, CLIFF: 6, SNOW: 7, SAND: 8, PLANK: 9, CAMP: 10, STONE: 11, CHASM: 12, ICE: 13, ROCK: 14, CAVE: 15, SEA: 16, TIDE: 17, VOID: 18, GLASS: 19, CLOUD: 20, HOLLOW: 21, MOON: 22, LWALL: 23, EDGE: 24 };
const CAVE_CH = { c: 'crab', b: 'bat', s: 'slime', m: 'mimic' };
const O = { NONE: 0, TREE: 1, PINE: 2, MANGROVE: 3, ROCK: 4, WALL: 5, TALLGRASS: 6, REED: 7, FERN: 8, BRAMBLE: 9, GATE: 10, SNOWPINE: 11, CACTUS: 12, DRYBUSH: 13, DRIFT: 14, HEDGE: 15 };
const B = { GRASS: 0, FOREST: 1, WET: 2, SNOW: 3, SAND: 4, CAVE: 5, DEEP: 6, COAST: 7, SKY: 8, HOLLOW: 9, PASS: 10, VAULT: 11, L0: 12, L1: 13, L2: 14, L3: 15, L4: 16 };

const BIOMES = [
  { id: 'grass', name: 'The Meadow', sub: 'Open grassland around Base Camp', dark: 0 },
  { id: 'forest', name: 'The Pinewood', sub: 'A dark forest. A lantern helps here', dark: 0.3 },
  { id: 'wet', name: 'The Marsh', sub: 'Reeds, boardwalks and deep water', dark: 0.08 },
  { id: 'snow', name: 'The Northern Mountains', sub: 'Snow, wolves and the fourth Humming Stone', dark: 0 },
  { id: 'sand', name: 'The Desert', sub: 'Hot sand, red rock and things that dig', dark: 0 },
  { id: 'cave', name: 'Underground', sub: 'Dark and close. A lantern helps a lot', dark: 0.93 },
  { id: 'deep', name: 'The Deep Swamp', sub: 'Black water, fog and things that jump', dark: 0.24 },
  { id: 'coast', name: 'The Drowned Coast', sub: 'Wrecks, coral and a tide that comes and goes', dark: 0 },
  { id: 'sky', name: 'The Sky Islands', sub: 'Floating land above the clouds. Mind the wind', dark: 0 },
  { id: 'hollow', name: 'The Hollow', sub: 'Stolen land with the colour drained out', dark: 0.3 },
  { id: 'pass', name: 'Hollow Pass', sub: 'A narrow canyon south of the meadow', dark: 0 },
  { id: 'vault', name: "The Guardians' Vault", sub: 'Five halls, five tests', dark: 0.5 },
  { id: 'lab0', name: 'The Rootways', sub: 'A labyrinth of roots under the Humming Stone', dark: 0.5 },
  { id: 'lab1', name: 'The Sunken Halls', sub: 'A sandstone labyrinth under the Desert Stone', dark: 0.34 },
  { id: 'lab2', name: 'The Drowned Warren', sub: 'A labyrinth of wet rock under the Coast Stone', dark: 0.3 },
  { id: 'lab3', name: 'The Frozen Deep', sub: 'A labyrinth of ice under the Mountain Stone', dark: 0.22 },
  { id: 'lab4', name: 'The Cloud Maze', sub: 'A labyrinth of cloud paths around the Sky Stone', dark: 0 },
];

const PAL = {
  land: [
    ['#9ccb5b', '#97c758', '#a2cf60'],
    ['#3f7a63', '#3b755e', '#437f66'],
    ['#8aa67c', '#85a278', '#90ab81'],
    ['#eef4fb', '#e4edf7', '#f6fafd'],
    ['#e9c877', '#e3c06c', '#efd085'],
    ['#565b68', '#525764', '#5b606d'],
    ['#5f7f5a', '#587855', '#668761'],
    ['#f3e2b0', '#eedba6', '#f7e8bb'],
    ['#b9e6c9', '#b0dfc3', '#c3ecd2'],
    ['#4a3b63', '#45365d', '#51416b'],
    ['#9ccb5b', '#97c758', '#a2cf60'],
    ['#4b5a78', '#465573', '#516080'],
    ['#6b5a3c', '#655537', '#726142'],
    ['#d9b877', '#d3b170', '#dfc080'],
    ['#4f8f95', '#4a888e', '#56989e'],
    ['#cfe3f2', '#c6dcee', '#d8eaf6'],
    ['#eef8ff', '#e6f3fd', '#f6fbff'],
  ],
  path: ['#dcc58c', '#b6a87e', '#b9a67c', '#d3dbe6', '#d9b868', '#6a6f7c', '#8a7f5c', '#e8d6a0', '#e6f2ee', '#6a5a86', '#dcc58c', '#7483a3', '#8a7450', '#e8cf95', '#6fb0b5', '#e6f2ee', '#ffffff'],
  camp: '#cfae78', stone: '#aab6b3', plank: '#b08f61', plankDark: '#8c6f49',
  shallow: '#74c7cc', deep: '#2f86a6', deepWet: '#2c6f8a', shallowWet: '#63b2b6',
  cliff: '#6c7c97', cliffTop: '#8c9db7', cliffFace: '#4f5d76', chasm: '#33293a', chasmRim: '#5a4650',
  res: '#b98cff', gold: '#ffb938', ink: '#0f1f29',
};

// Discoverable places. x,y in tiles; r is the discovery radius in tiles.
const LANDMARKS = [
  { id: 'camp', name: 'Base Camp', x: 34, y: 53, r: 6, sub: 'Your home village. Rest at the fire to heal and save' },
  { id: 'thorn', name: 'Thorn Ring', x: 47, y: 45, r: 5, sub: 'Boulders around something, shut with thorns' },
  { id: 'cairn', name: 'Stone Yard', x: 15, y: 60, r: 6, sub: 'Two stone blocks, two empty slots' },
  { id: 'pond', name: 'Still Pond', x: 52, y: 62, r: 5, sub: 'A quiet pond with an old stone tablet' },
  { id: 'bridge', name: 'Canyon Bridge', x: 30, y: 68, r: 4, sub: 'The bridge to the desert is broken' },
  { id: 'lookout', name: 'Old Watchtower', x: 22, y: 26, r: 5, sub: 'An abandoned tower. Someone left supplies' },
  { id: 'stone', name: 'The Humming Stone', x: 45, y: 19, r: 6, sub: 'The source of the sour hum' },
  { id: 'oak', name: 'Hollow Oak', x: 8, y: 22, r: 5, sub: 'A giant tree behind a wall of thorns' },
  { id: 'gate', name: 'North Gate', x: 41.5, y: 10.5, r: 4, sub: 'A sealed stone door to the mountains' },
  { id: 'overlook', name: 'Mountain Overlook', x: 41.5, y: 4, r: 3, sub: 'A lookout over the mountains' },
  { id: 'hut', name: "Fenwick's Hut", x: 71, y: 46, r: 5, sub: 'Home of the marsh reed-cutter' },
  { id: 'causeway', name: 'Sunken Road', x: 80, y: 31, r: 5, sub: 'Two pressure plates and a road under water' },
  { id: 'mire', name: 'Marsh Hollow', x: 88, y: 40, r: 5, sub: 'A dry spot shut in by thorns' },
  { id: 'bell', name: 'The Sunken Bell', x: 84, y: 60, r: 5, sub: 'An old bell that rings by itself' },
  { id: 'den', name: 'Meadow Arena', x: 56.5, y: 42.5, r: 5, sub: 'A stone ring with a challenge horn' },
  { id: 'oasis', name: 'Palm Oasis', x: 60.5, y: 84.5, r: 5, sub: 'Water, shade and a second campfire' },
  { id: 'ruin', name: 'Buried Ruin', x: 14.5, y: 87.5, r: 5, sub: 'Old walls half under the sand' },
  { id: 'arena2', name: 'Desert Arena', x: 75.5, y: 100.5, r: 5, sub: 'A harder challenge horn' },
  { id: 'dstone', name: 'The Desert Stone', x: 30.5, y: 100.5, r: 6, sub: 'The second Humming Stone' },
  { id: 'maze', name: 'Hedge Maze', x: 15.5, y: 31.5, r: 5, sub: 'Pitch dark inside. Something in there only moves when you look away' },
  { id: 'nest', name: 'Moth Nest', x: 32.5, y: 14.5, r: 4, sub: 'A guarded chest in a clearing' },
  { id: 'vault', name: 'Buried Vault', x: 10.5, y: 102.5, r: 6, sub: 'A walled room with three stone blocks' },
  { id: 'pit', name: 'Scorpion Pit', x: 84.5, y: 106.5, r: 4, sub: 'A guarded chest in the sand' },
  { id: 'icecave', name: 'Frozen Pond', x: 105.5, y: 51.5, r: 6, sub: 'Sheer ice. Once you start sliding you cannot stop' },
  { id: 'wden', name: 'Wolf Den', x: 128.5, y: 52.5, r: 4, sub: 'A guarded chest among the rocks' },
  { id: 'court', name: 'Mirror Court', x: 52.5, y: 105.5, r: 6, sub: 'A beam of light, seven mirrors and one crystal' },
  { id: 'bells', name: 'Bell Terrace', x: 128.5, y: 28.5, r: 5, sub: 'Five bells and a riddle about their order' },
  { id: 'cave1', name: 'Root Cellar', x: 22.5, y: 51.5, r: 3, sub: 'A cave mouth in the meadow' },
  { id: 'cave2', name: 'Crab Hollow', x: 26.5, y: 12.5, r: 3, sub: 'A cave mouth in the forest. Something big lives below' },
  { id: 'cave3', name: 'Reed Burrow', x: 66.5, y: 57.5, r: 3, sub: 'A cave mouth in the marsh' },
  { id: 'cave4', name: 'Sunken Tomb', x: 114.5, y: 104.5, r: 3, sub: 'A mound of sand over something hollow' },
  { id: 'cave5', name: "Hunter's Rest", x: 114.5, y: 26.5, r: 3, sub: 'A cave in the snow. Old arrows lie outside' },
  { id: 'cave6', name: 'Slime Den', x: 124.5, y: 82.5, r: 3, sub: 'A dripping hole in the Deep Swamp' },
  { id: 'reed', name: 'Reedhaven', x: 112.5, y: 72.5, r: 5, sub: 'Stilt huts and a fire in the Deep Swamp' },
  { id: 'toads', name: 'Toad Hollow', x: 104.5, y: 84.5, r: 4, sub: 'A chest ringed by very large toads' },
  { id: 'lodge', name: 'Snow Lodge', x: 106.5, y: 19.5, r: 5, sub: 'A shelter with a fire, at the end of the ridge road' },
  { id: 'mstone', name: 'The Mountain Stone', x: 118.5, y: 40.5, r: 7, sub: 'The fourth Humming Stone, frozen silent' },
  { id: 'door', name: "The Sleeper's Door", x: 124.5, y: 13.5, r: 5, sub: 'A huge stone door in the mountainside' },
];

// Trails between landmarks (tile coords). Paths become boardwalk over water.
const TRAILS = [
  [[34, 53], [34, 44], [28, 36], [22, 27]],
  [[22, 26], [32, 22], [41, 19]],
  [[45, 16], [43, 13], [41.5, 9]],
  [[34, 53], [46, 50], [58, 48], [71, 47]],
  [[71, 47], [76, 38], [80, 32]],
  [[71, 47], [78, 54], [84, 59]],
  [[34, 53], [24, 56], [15, 64]],
  [[34, 53], [32, 62], [30, 69]],
  [[34, 53], [44, 58], [52, 58]],
  [[55, 48], [56, 46]],
  [[30, 73], [30, 78], [45, 82], [58, 85]],
  [[58, 85], [72, 92], [75, 97]],
  [[30, 78], [28, 90], [30, 96]],
  [[30, 78], [18, 84], [14, 89]],
  [[20, 28], [18, 29]],
  [[32, 22], [32, 15]],
  [[24, 104], [12, 108], [10, 108]],
  [[75, 101], [84, 105]],
  [[112, 42], [108, 57], [105, 57]],
  [[118, 47], [127, 52]],
  [[37, 104], [46, 110], [52, 110]],
  [[118, 16], [126, 24], [128, 31]],
  [[32, 15], [27, 13]],
  [[71, 48], [67, 56]],
  [[84, 60], [90, 65], [92, 65]],
  [[98, 65], [104, 68], [112, 72]],
  [[112, 72], [120, 78], [124, 81]],
  [[112, 72], [106, 80], [104, 83]],
  [[84, 105], [90, 101], [92, 100]],
  [[98, 100], [106, 102], [114, 103]],
  [[112, 30], [114, 27]],
  [[100, 10], [104, 16], [106, 20]],
  [[106, 20], [112, 30], [118, 34]],
  [[106, 20], [116, 15], [124, 15]],
];

const ITEMS = {
  arrows: { name: 'Arrows', color: '#dfe7ee' },
  sunpetal: { name: 'Healing herb', color: '#ffd23e' },
  resin: { name: 'Pine resin', color: '#f08a2c' },
  reed: { name: 'Marsh reed', color: '#c9a96a' },
  marks: { name: 'Coins', color: '#9fe3ff' },
  echo: { name: 'Crystal shard', color: '#b98cff' },
};

const TOOLS = {
  lantern: { name: 'Lantern', desc: 'Lights dark places and shows hidden marks on stones and in the ground. Turn it on and off any time.' },
  whistle: { name: 'Reed Whistle', desc: 'Moss Turtles walk to wherever you blow it. Marsh Snappers pop up, startled.' },
  hook: { name: 'Thorn Cutter', desc: 'Your swing now cuts through thorn walls.' },
  shovel: { name: 'Shovel', desc: 'Digs up buried chests and buried cave mouths, wherever you see a sandy X.' },
  bow: { name: 'Hunting Bow', desc: 'Shoots arrows in the direction you face. Arrows only grow in the mountains, or buy them from Mira.' },
  compass: { name: 'Compass', desc: 'Shows every place you have not found yet on your map.' },
};

// Creature stats. Behaviour lives in entities.js under the same key.
const CREATURES = {
  hog: { dmg: 1, name: 'Spine Boar', r: 12, hp: 6, xp: 8, biome: B.GRASS, drop: 'sunpetal', dropP: 0.45,
    note: 'A wild boar covered in spines. It shakes, then charges in a straight line. Step aside and hit it while it is dizzy.' },
  wisp: { dmg: 1, name: 'Spark Moth', r: 10, hp: 4, xp: 10, biome: B.FOREST, drop: 'resin', dropP: 0.5, fly: true,
    note: 'A glowing forest moth. It keeps away from you and puffs up before spitting a spark. Run in between shots, or hit the spark back.' },
  snapper: { dmg: 1.5, name: 'Marsh Snapper', r: 13, hp: 8, xp: 12, biome: B.WET, drop: 'reed', dropP: 0.55,
    note: 'It hides under water, where you cannot hurt it. Watch for bubbles, step out of the red ring when it rises, then hit it.' },
  mossback: { name: 'Moss Turtle', r: 14, hp: 999, xp: 0, biome: B.WET, passive: true,
    note: 'A friendly, very heavy turtle. It walks to the sound of a reed whistle and sits down there.' },
  tumble: { dmg: 1.5, name: 'Tumble Thorn', r: 12, hp: 8, xp: 12, biome: B.SAND, drop: 'marks', dropP: 0.5,
    note: 'A ball of thorns that never stops rolling. It bounces off rocks and turns toward you. Hit it to knock it away.' },
  skitter: { dmg: 1.5, name: 'Dune Scorpion', r: 13, hp: 10, xp: 14, biome: B.SAND, drop: 'resin', dropP: 0.4,
    note: 'It digs under the sand, where you cannot hurt it. When the dust pile stops next to you it pops up and throws three stingers. Dodge, then hit it.' },
  wolf: { dmg: 2, name: 'Frost Wolf', r: 13, hp: 12, xp: 16, biome: B.SNOW, drop: 'marks', dropP: 0.5,
    note: 'It circles you, crouches, then leaps in a straight line. Dodge sideways when it crouches and hit it as it lands.' },
  alpha: { dmg: 2.5, name: 'White Alpha', look: 'wolf', ai: 'alpha', r: 25, hp: 90, xp: 160, boss: true,
    note: 'The pack leader at the Mountain Stone. It leaps three times in a row and howls for more wolves when it is hurt.' },
  frostmoth: { dmg: 2, name: 'Frost Moth', look: 'wisp', ai: 'wisp', r: 10, hp: 8, xp: 16, biome: B.SNOW, drop: 'resin', dropP: 0.4, fly: true,
    note: 'A Spark Moth of the high snow. Its ice shards hit twice as hard. Close the gap between shots.' },
  snowball: { dmg: 2, name: 'Snow Roller', look: 'tumble', ai: 'tumble', r: 12, hp: 12, xp: 16, biome: B.SNOW, drop: 'marks', dropP: 0.5,
    note: 'A Tumble Thorn packed in ice. Faster and heavier than its desert cousin.' },
  lurker: { dmg: 1, name: 'Hedge Lurker', r: 11, hp: 6, xp: 14, drop: 'resin', dropP: 0.5,
    note: 'It lives in the Hedge Maze and only moves while your back is turned. Face it and it freezes. Its eyes show in the dark.' },
  creeper: { dmg: 1, name: 'Thorn Creeper', r: 11, hp: 5, xp: 12, drop: 'sunpetal', dropP: 0.6,
    note: 'A rooted plant that spits thorns down the maze corridors. It cannot move, so get around the corner or get close and cut it.' },
  crab: { dmg: 1.5, name: 'Shell Crab', r: 12, hp: 8, xp: 16, drop: 'marks', dropP: 0.6,
    note: 'A cave crab with an armored front. Hits from the front bounce off. It turns slowly, so dodge past it and strike its soft back.' },
  bat: { dmg: 1, name: 'Glow Bat', r: 8, hp: 3, xp: 8, drop: 'resin', dropP: 0.3, fly: true,
    note: 'It hangs still in the dark until you come close, then dives in a straight line. Sidestep the dive and hit it while it hovers.' },
  crabking: { dmg: 2, name: 'Crab King', look: 'crab', ai: 'crabking', r: 22, hp: 44, xp: 120, boss: true,
    note: 'The huge crab of Crab Hollow. Armored in front like its kin, and it throws a ring of stones when it rears up.' },
  slime: { dmg: 1, name: 'Split Slime', r: 12, hp: 6, xp: 8, drop: 'marks', dropP: 0.3,
    note: 'A cave slime. Cut it and it splits into two smaller ones, so clear space before you swing.' },
  slimemom: { dmg: 1.5, name: 'Slime Mother', look: 'slime', ai: 'slime', r: 24, hp: 48, xp: 120, boss: true,
    note: 'The huge slime of the Slime Den. It splits, and its children split again. Fight near the door so you are not surrounded.' },
  mimic: { dmg: 1.5, name: 'Mimic', r: 12, hp: 10, xp: 18, drop: 'marks', dropP: 1,
    note: 'It looks exactly like a chest until you step close. Then it bites and hops after you.' },
  mimicking: { dmg: 2, name: 'Tomb Mimic', look: 'mimic', ai: 'mimic', r: 21, hp: 52, xp: 120, boss: true,
    note: 'A chest the size of a cart, buried with whoever built the tomb. It leaps a long way.' },
  batqueen: { dmg: 2, name: 'Frost Matriarch', look: 'bat', ai: 'bat', r: 17, hp: 44, xp: 120, boss: true, fly: true,
    note: 'Queen of the mountain bats. She dives again and again with barely a pause.' },
  toad: { dmg: 1.5, name: 'Bog Toad', r: 13, hp: 9, xp: 14, biome: B.DEEP, drop: 'reed', dropP: 0.5,
    note: 'It leaps to where you are standing. A ring shows where it will land. Step out, then hit it while it recovers.' },
  hen: { name: 'Hen', r: 6, hp: 999, xp: 0, passive: true, minor: true, note: '' },
  snapjaw: { dmg: 2, name: 'Old Snapjaw', look: 'snapper', ai: 'snapper', r: 22, hp: 46, xp: 90, boss: true,
    note: 'A huge Marsh Snapper living under the Sunken Bell. Its bite reaches far, and it sprays water when it snaps.' },
  queen: { dmg: 2, name: 'Scorpion Queen', look: 'skitter', ai: 'queen', r: 26, hp: 100, xp: 120, boss: true,
    note: 'She guards the Desert Stone. She bursts out of the sand with a ring of stingers, then fires aimed volleys while she is out.' },
  briar: { dmg: 1.5, name: 'Thorn King', r: 24, hp: 36, xp: 80, boss: true,
    note: 'A giant boar that lived beside the Humming Stone and took the worst of its sour note. It charges, then throws a ring of thorns.' },
};
const SPAWN_COUNTS = { hog: 7, wisp: 6, snapper: 6, tumble: 6, skitter: 5, wolf: 5, frostmoth: 4, snowball: 3, toad: 6 };
const RARE_SPOTS = {
  hog: [[20, 44, 'north of the Stone Yard'], [57, 56, 'near the Still Pond'], [42, 65, 'by the canyon rim']],
  wisp: [[32, 15, 'west of the North Gate'], [14, 31, 'near the Old Watchtower'], [54, 28, 'east of the Humming Stone']],
  snapper: [[66, 33, "north of Fenwick's Hut"], [77, 53, 'on the boardwalk to the Sunken Bell'], [86, 47, 'south of the Marsh Hollow']],
};

// Odo's workshop. Each level lists its cost.
const UPGRADES = [
  { id: 'edge', name: 'Sharper Blade', desc: '+1 attack damage', levels: [{ resin: 3, marks: 8 }, { resin: 5, marks: 18, echo: 1 }, { resin: 8, marks: 30, echo: 2 }] },
  { id: 'boots', name: 'Trail Boots', desc: 'Move 8% faster', levels: [{ reed: 3, marks: 8 }, { reed: 6, marks: 20, echo: 1 }] },
  { id: 'pouch', name: 'Tonic Pouch', desc: 'Carry one more tonic', levels: [{ sunpetal: 4, marks: 6 }, { sunpetal: 8, marks: 16 }] },
  { id: 'wick', name: 'Brighter Lantern', desc: 'Lantern light reaches much farther', levels: [{ resin: 4, marks: 12, echo: 1 }] },
  { id: 'coat', name: 'Padded Coat', desc: '+1 heart', levels: [{ reed: 4, sunpetal: 4, marks: 14 }, { reed: 6, resin: 6, marks: 28, echo: 2 }] },
];

const LORE = {
  lookout: { title: "Stonekeeper's note", text: [
    'To whoever keeps the Stone after us: if its hum ever turns sour, ring the four pillars around it in order, one to four.',
    'We painted the numbers on the pillars in ink that only shows under lantern light. Take the lantern from the chest.',
    'Stand back once you have rung them. The animals living near the Stone will not be themselves.'] },
  pond: { title: 'Stone tablet', text: [
    'The Stonekeepers set five Humming Stones: one in the forest, one in the desert, one on the coast, one in the mountains, and one in the sky above them.',
    'Together the five hum a single steady note. While that note holds, the Sleeper under the northern mountains stays asleep.'] },
  bridge: { title: 'Weathered sign', text: [
    'CANYON BRIDGE. Closed by order of the camp captain until it is rebuilt.',
    'Scratched underneath with a knife: the animals in the desert have gone strange too.'] },
  bell: { title: 'The Sunken Bell', text: [
    'A plate on the frame reads: this bell is tuned to the forest Stone. When the Stone hums true, the bell rings sweet.',
    'Right now it rings flat and sour. The reeds all lean toward the north.'] },
  oak: { title: "Hermit's letter", text: [
    'I lived in this tree for thirty years. The moths were shy then. Now their eyes glow purple and they fly north every evening.',
    'It started the week the Stone began to sound wrong. I am too old to fix it. I have left my crystal shards for someone who can.'] },
  gate: { title: 'Words on the gate', text: [
    'NORTH PASS. This door is locked by the hum of the forest Stone.',
    'It will open when the Stone hums true again.'] },
  oasis: { title: 'Oasis tablet', text: [
    'Stonekeeper rest stop. The Desert Stone stands south-west of here, past the red rocks.',
    'This Stone does not use numbers. Touch it and it plays a tune on its four pillars. Ring the pillars back in the same order.'] },
  ruin: { title: 'Wall carving', text: [
    'A carving of five tall stones in a ring, and under them a huge sleeping shape.',
    'Someone has scratched a line through two of the stones: the forest one and the desert one.'] },
  lodge: { title: 'Lodge tablet', text: [
    'Stonekeeper lodge. The Mountain Stone stands south-east of here. It is the oldest of the five, and the closest to the Sleeper.',
    'If it ever freezes silent, ring all four of its pillars so that they sound together. Each one only rings for a few seconds, so be quick.'] },
  door: { title: "The Sleeper's Door", text: [
    'A stone door as tall as a house, set into the mountain. Purple light leaks around its edges.',
    'You put your ear to it. Far inside, something enormous is breathing.'] },
  bells: { title: 'Bell-ringer\'s riddle', text: [
    'Ring all five bells, each once, in the one true order. A wrong bell wakes the wolves.',
    'The Owl rings before the Wolf. The Hare rings right after the Bear.',
    'The Wolf does not ring last. The Bear does not ring first.',
    'The Fox never rings right beside the Owl. The Fox does not ring first, and it rings before the Bear.'] },
  mire: { title: 'Carved post', text: [
    'Fenwick says the snappers used to stay in the deep water and bother nobody.',
    'Since the hum went sour they come right up to the boardwalks.'] },
};

// Hidden marks with buried supplies, visible only by lantern light.
const GLYPHS = [
  { id: 'g1', x: 38.5, y: 57.5, r: { marks: 5, xp: 10 } },
  { id: 'g2', x: 20.5, y: 48.5, r: { sunpetal: 3, marks: 4, xp: 10 } },
  { id: 'g3', x: 57.5, y: 53.5, r: { marks: 8, xp: 10 } },
  { id: 'g4', x: 30.5, y: 30.5, r: { resin: 3, marks: 4, xp: 10 } },
  { id: 'g5', x: 52.5, y: 24.5, r: { echo: 1, xp: 15 } },
  { id: 'g6', x: 66.5, y: 39.5, r: { reed: 3, marks: 5, xp: 10 } },
  { id: 'g7', x: 80.5, y: 57.5, r: { marks: 10, xp: 10 } },
  { id: 'g8', x: 44.5, y: 5.5, r: { echo: 1, marks: 6, xp: 15 } },
  { id: 'g9', x: 45.5, y: 80.5, r: { marks: 14, xp: 12 } },
  { id: 'g10', x: 20.5, y: 96.5, r: { echo: 1, marks: 8, xp: 15 } },
  { id: 'g11', x: 80.5, y: 86.5, r: { marks: 16, resin: 2, xp: 12 } },
];

const LEVEL_CHOICES = [
  { id: 'vigor', name: 'Health', desc: '+1 heart, fully healed', icon: 'heart' },
  { id: 'endurance', name: 'Stamina', desc: '+20 stamina, so you can dodge more', icon: 'dash' },
  { id: 'might', name: 'Strength', desc: '+1 attack damage', icon: 'sword' },
];
// Puzzle rooms, checked by a solver. # wall, B block, S slot, G goal, . floor
const SOKO_ROWS = ['#......', '.....B#', '.....BS', '.SB.#..', '..#....', 'S......', '.....##'];
// Checked by a solver: no cell on the ice is a trap, the chest stone is 9 slides in, and from that stone it is 2 slides back out (west, then south).
const ICE_ROWS = ['..##...#.', '#........', '....#....', '....#.#..', '#..#...##', '...#....G', '.........', '.#.....#.'];
const SEALS = { forest: { need: 2, stone: 'the Humming Stone', where: 'Search the Hedge Maze and the Moth Nest in the forest' }, desert: { need: 3, stone: 'the Desert Stone', where: 'Search the Buried Vault, the Mirror Court and the Sunken Tomb under the Glass Sea' }, mount: { need: 3, stone: 'the Mountain Stone', where: 'Search the Frozen Pond, the Wolf Den and the Bell Terrace' } };
// Mirror Court: a beam enters from the west on row `emit`. M mirror, T crystal, # pillar. Exactly one of 128 mirror settings works.
const MIRROR = { rows: ['#......', '....MM.', '....T..', 'M.M....', '..M..M.', 'M......', '#...#..'], emit: 5 };
// Bell Terrace: left to right as they stand, with the place each holds in the one true order
const BELLS = [['Wolf', 2], ['Hare', 5], ['Owl', 1], ['Bear', 4], ['Fox', 3]];
const FIRES = { camp: 'Base Camp', oasis: 'Palm Oasis', lodge: 'Snow Lodge', reed: 'Reedhaven' };
// Caves. Each is cut into the rock below the overworld at `at`, and entered from a mouth at `mouth`.
// # rock, . floor, E way out, C chest, c Shell Crab, b Glow Bat, M mini-boss
const CAVES = [
  { id: 'cave1', name: 'Root Cellar', mouth: [22.5, 51.5], at: [6, 120], chest: { marks: 30, echo: 1, xp: 30 }, rows: [
    '###############', '#.....#.......#', '#..b..#...c...#', '#.....#.......#', '#.....##.###..#', '#.........#..C#',
    '###.###...#...#', '#.....#...b...#', '#..E..#.......#', '#.....#########', '###############'] },
  { id: 'cave2', name: 'Crab Hollow', mouth: [26.5, 12.5], at: [30, 120], boss: 'crabking', chest: { armor: 'coat', marks: 40, xp: 40 }, rows: [
    '###################', '#########C#########', '#######.....#######', '#####.........#####', '####.....M.....####', '####...........####',
    '#####.........#####', '#######.....#######', '#########.#########', '####.....c....#####', '###..b........b.###', '###......#......###',
    '####.....#.....####', '######...E...######', '###################'] },
];
const lair = (a, b) => ['#################', '#######.C.#######', '#####.......#####', '####....M....####', '####.........####', '#####.......#####', '#######...#######', '########.########',
  '###.....' + a + '....####', '###..' + a + '......' + b + '.###', '####.........####', '######..E..######', '#################'];
CAVES.push(
  { id: 'cave3', name: 'Reed Burrow', mouth: [66.5, 57.5], at: [56, 120], chest: { marks: 35, reed: 3, xp: 30 }, rows: [
    '###############', '#.....#.......#', '#..s..#...m...#', '#.....#.......#', '#.....##.###..#', '#.........#..C#', '###.###...#...#', '#.....#...s...#', '#..E..#.......#', '#.....#########', '###############'] },
  { id: 'cave4', name: 'Sunken Tomb', mouth: [114.5, 104.5], at: [78, 120], buried: true, boss: 'mimicking', chest: { key: 'desert', marks: 40, xp: 40 }, rows: lair('c', 'm') },
  { id: 'cave5', name: "Hunter's Rest", mouth: [114.5, 26.5], at: [102, 120], boss: 'batqueen', chest: { tool: 'bow', arrows: 12, xp: 40 }, rows: lair('b', 'c') },
  { id: 'cave6', name: 'Slime Den', mouth: [124.5, 82.5], at: [6, 140], boss: 'slimemom', chest: { armor: 'helm', marks: 40, xp: 40 }, rows: lair('s', 'b') },
);
// Armor pieces, won from mini-bosses. Each takes half a heart off every hit.
const ARMOR = {
  coat: { name: 'Stoneshell Coat', desc: 'Armor from the Crab King. Every hit hurts half a heart less.' },
  boots: { name: "Wayfarer's Greaves", desc: "Armor from a lost explorer's buried kit. Every hit hurts half a heart less." },
  helm: { name: 'Bogiron Helm', desc: 'Armor from the Slime Den. Every hit hurts half a heart less.' },
};
// Where each piece of armor is found, shown beside the explorer in the pack until you have it.
const ARMOR_HINT = { helm: 'Guarded in the Slime Den, in the Deep Swamp.', coat: 'Guarded in Crab Hollow, a cave in the forest.', gloves: 'Guarded in the Coral Crypt, on the Drowned Coast.', boots: "Buried somewhere in the desert. Marl the prospector has an old map." };
// Marl's map: three marks across the desert, dug up in order. The last one holds the armor.
const MAP_DIGS = [
  { at: [64.5, 87.5], near: 'oasis', clue: 'First mark: at the Palm Oasis, a few steps east of Marl.', found: ['A brass compass', 'The needle still swings. Scratched on the back: "Next, under the ribs of the ship in the Glass Sea."'], reward: { marks: 25, xp: 15 } },
  { at: [118.5, 98.6], near: 'glass', clue: 'Second mark: under the ribs of the wrecked ship in the Glass Sea, far to the east.', found: ["An explorer's journal", 'The last page reads: "I buried the rest of my kit by the west wall of the Buried Ruin."'], reward: { marks: 30, xp: 20 } },
  { at: [17.5, 90.5], near: 'ruin', clue: 'Third mark: by the Buried Ruin, in the far west of the desert.', reward: { armor: 'boots', xp: 40 } },
];
// Trading post. Prices in coins.
const SHOP_SELL = { sunpetal: 2, resin: 3, reed: 3 };
const SHOP_BUY = [
  { id: 'tonic', name: 'Healing tonic', desc: 'Restores 3 hearts', price: 8 },
  { id: 'sunpetal', name: 'Healing herb', desc: 'Odo brews tonics from these', price: 4 },
  { id: 'resin', name: 'Pine resin', desc: 'Used in upgrades', price: 6 },
  { id: 'reed', name: 'Marsh reed', desc: 'Used in upgrades', price: 6 },
  { id: 'arrows', name: 'Arrows (5)', desc: 'For the Hunting Bow. Your quiver holds 20', price: 10 },
  { id: 'echo', name: 'Crystal shard', desc: 'Rare. One for sale each day', price: 45, daily: 1 },
  { id: 'heart', name: 'Heart Fruit', desc: '+1 heart for good. Only two exist', price: 90, max: 2 },
  { id: 'charm', name: "Runner's Charm", desc: '+20 stamina for good. Only two exist', price: 70, max: 2 },
];
// Wave challenges started at a horn. A star marks an Elder.
const ARENAS = {
  meadow: { name: 'Meadow Arena', x: 56.5, y: 42.5, waves: [['hog', 'hog', 'hog'], ['hog', 'hog', 'wisp', 'wisp'], ['hog*', 'hog', 'wisp']] },
  desert: { name: 'Desert Arena', x: 75.5, y: 100.5, waves: [['tumble', 'tumble', 'tumble'], ['skitter', 'skitter', 'tumble', 'tumble'], ['skitter*', 'skitter', 'tumble', 'tumble']] },
};
// Villagers who walk around Base Camp. Lines are said in turn.
const VILLAGERS = {
  v1: { name: 'Hale the Farmer', quest: { need: { sunpetal: 6 }, ask: 'Wild or not, my boars are hurting. Could you bring me 6 healing herbs for them? I will pay.', thanks: 'Bless you. Here, 20 coins, and my thanks.', reward: { marks: 20, xp: 20 }, label: 'Bring Hale 6 healing herbs' }, lines: ['My boars used to eat out of my hand. Now their eyes glow and they charge anything that moves.', 'Cut the tall grass and you will find healing herbs. Odo turns two of them into a tonic.', 'If you have spare herbs or resin, Mira at the trading post pays coins for them.'] },
  v2: { name: 'Ina the Baker', quest: { need: { resin: 4 }, ask: 'My oven fire keeps dying. Bring me 4 pine resin and I will bake you travel bread, so you can carry one more tonic.', thanks: 'Lovely. Here is your travel bread. You can carry one more tonic now.', reward: { pouch: 1, xp: 20 }, label: 'Bring Ina 4 pine resin' }, lines: ['Bread is in the oven. Fix that Stone and I will bake you a whole pie.', 'At night you can see little sparkles in the ground out there. Bram says the Stonekeepers buried supplies under hidden marks.', 'Rest at the fire before a long walk. You wake up healed, and your progress is saved.'] },
  v3: { name: 'Pip', quest: { flag: () => S.chal.meadow, ask: 'If you win at the stone ring with the horn, I will give you my lucky crystal. Promise!', thanks: 'You WON? Wow. Here. A promise is a promise.', reward: { echo: 1, xp: 20 }, label: 'Win the Meadow Arena for Pip' }, lines: ['I saw a turtle THIS big in the marsh!', 'Tamsin says if you dodge when a boar charges, it runs into a tree. Bonk!', 'Is it true there is a giant asleep under the mountains? Bram says yes. Mum says do not ask Bram things.', 'There is a stone ring a long way north-east of here, off the marsh road, with a horn in it. Tamsin says blowing it starts a fight. I am not allowed.'] },
  v4: { name: 'Jory the Fisher', quest: { flag: () => S.flags.snapjawDead, ask: 'Get rid of Old Snapjaw under the Sunken Bell and my savings are yours. I mean it.', thanks: 'Old Snapjaw, gone! Here, 40 coins. I can fish again.', reward: { marks: 40, xp: 30 }, label: 'Defeat Old Snapjaw for Jory' }, lines: ['The bell in the marsh used to ring sweet. Now it sounds like a cracked pot.', 'Something huge lives under that bell. It took my whole net in one bite. We call it Old Snapjaw.', 'Carry a reed whistle in the marsh. Snappers hate the sound, and it makes them pop up.'] },
};
// Levels get steadily more expensive: 60, 111, 174, 249, 336 ...
const xpNeed = (lvl) => Math.round(60 + 45 * (lvl - 1) + 6 * (lvl - 1) * (lvl - 1));

// Inline icons for DOM buttons.
const ICONS = {
  sword: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l5-5M7 13l4 4M9 15L20 4v0l-1 5L11 17"/></svg>',
  dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 5l7 7-7 7M4 8h6M2 12h9M4 16h6"/></svg>',
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12V5.5a1.5 1.5 0 013 0V11m0-1.5a1.5 1.5 0 013 0V11m0-.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1a6 6 0 01-5-3l-2.3-4a1.5 1.5 0 012.5-1.6L8 14"/></svg>',
  lantern: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M12 3v3M8 6h8l1 3v9l-1 3H8l-1-3V9zM12 11v5"/></svg>',
  whistle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h11a5 5 0 110 10 5 5 0 01-5-5v-1H3zM19 4l2-1M19.5 7H22"/></svg>',
  flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7.5 15h9"/></svg>',
  bow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3c8 2 12 8 12 18M6 3l12 18M3 21L20 4M20 4h-5M20 4v5"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9h12l1.5 10a2 2 0 01-2 2h-11a2 2 0 01-2-2zM9 9V7a3 3 0 016 0v2M10 14h4"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l7 18-7-4-7 4z"/></svg>',
  heart: '<svg viewBox="0 0 24 22" fill="#ff5d6c"><path d="M12 21C5 15.5 1 11.5 1 7a5.5 5.5 0 0111-1.5A5.5 5.5 0 0123 7c0 4.5-4 8.500-11 14z"/></svg>',
  heartHalf: '<svg viewBox="0 0 24 22"><path fill="rgba(255,255,255,.16)" d="M12 21C5 15.5 1 11.5 1 7a5.5 5.5 0 0111-1.5A5.5 5.5 0 0123 7c0 4.5-4 8.500-11 14z"/><path fill="#ff5d6c" style="clip-path:inset(0 50% 0 0)" d="M12 21C5 15.5 1 11.5 1 7a5.5 5.5 0 0111-1.5A5.5 5.5 0 0123 7c0 4.5-4 8.500-11 14z"/></svg>',
  heartEmpty: '<svg viewBox="0 0 24 22" fill="rgba(255,255,255,.16)"><path d="M12 21C5 15.5 1 11.5 1 7a5.5 5.5 0 0111-1.5A5.5 5.5 0 0123 7c0 4.5-4 8.500-11 14z"/></svg>',
};
