'use strict';
/* hints.js: how much the game tells the player. Loaded last, just before main.js.

   The rule: say what happened, never what to do next. Bosses and puzzles are learned by watching. A player who is
   clearly stuck gets an observation, and a player who is lost can ask someone.

   Everything is in tables, in this order:
     1. HINT_TIMES   how long "stuck" is. Tune here.
     2. BOSS_HINTS, PUZZLES, DUN_HINTS, FOE_HINTS   what a stuck player sees
     3. TIP, BANNER, TOAST, FLOAT, PAGE   what the old messages became.  null = cut,  text = shown instead
     4. NOTES        the Journal, before and after you have beaten something
     5. the goal line, the arrow and the Quests list
     6. ASK          who can point a lost player the right way
     7. the wrappers
   A message that is in none of the tables is shown unchanged.
   Lines spoken by '???' or 'Vane' never go through these tables.
   The Iron Centipede: how its armor breaks is left for the player to find. Do not write it down anywhere. */

const HINT_TIMES = {
  boss: {
    first: 75,        // seconds in a fight without real progress before the first hint
    second: 180,      // and before the plainer one
    progress: 0.08,   // taking this share of the boss's health counts as progress and starts the clock again
    deaths: [2, 4],   // losing to it this many times also brings the first / second hint...
    deathWait: 20,    // ...this many seconds into the next try
  },
  puzzle: [90, 240],     // seconds spent at an unsolved puzzle: first hint, second hint
  dark: [45, 120],       // in a dungeon room whose prize is under the floor
  dungeon: [240, 480],   // seconds in a dungeon with nothing new found or opened
  foeMisses: 8,          // blows that do nothing to one kind of creature
  show: 6500,            // how long a hint stays up, in milliseconds
};

const Hints = { log: [], fight: null, tick: 0 };
{
  const mark = (id) => LANDMARKS.find((l) => l.id === id);
  const near = (id, r) => { const l = mark(id); return !!l && P.y < OVER_H * TILE && dist(P.x, P.y, l.x * TILE, l.y * TILE) < r * TILE; };
  const store = () => { const h = S.hint || (S.hint = {}); h.deaths = h.deaths || {}; h.pz = h.pz || {}; h.n = h.n || {}; return h; };
  const hint = (id, text) => { Hints.log.push([id, text]); toast(text, HINT_TIMES.show); };

  // =================================================================================================================
  // 2. What a stuck player sees. Observations, never orders.
  // =================================================================================================================
  const SHADOW = ['Its shadow is on the ground before it dives.', 'It hovers low for a moment after each dive.'];
  const BITE = ['It cannot be reached while it is under the water.', 'After it bites, it stays up for a moment to breathe.'];
  const CREW = ['Blows slide off him while his crew is standing.', 'The crew get back up unless their bones are broken.'];
  const LAND = ['It is slow to move again after it lands.', 'It gathers itself before every leap and every throw.'];
  const BOSS_HINTS = Hints.boss = {
    briar: ['It charges in a straight line and cannot stop.', 'When it hits something solid, it is dizzy for a while.'],
    queen: ['She cannot be reached while she is under the sand.', 'She stays above ground for a moment after she bursts out.'],
    alpha: ['Its thick fur takes the weight out of every blow.', 'Icicles hang over this place, too high for a sword.'],
    snapjaw: BITE, ironjaw: BITE,
    crabking: ['Its shell is hard in front.', 'It turns slowly for its size.'],
    slimemom: ['She always comes down where you were standing.', 'She sits still for a moment before she jumps.'],
    mimicking: ['It stops for a moment after each leap.', 'After every third leap it needs longer to get going again.'],
    batqueen: SHADOW.slice(1).concat('She dives in a line and cannot turn.'), rootbat: SHADOW.slice(1).concat('She dives in a line and cannot turn.'),
    owl: SHADOW, snowowl: SHADOW,
    captain: CREW, admiral: CREW, colossus: LAND, tyrant: LAND,
    treant: ['The roots around the edge glow like its eyes.', 'Whatever the tree is drinking comes up through those roots.'],
    centi: ['The pods by the wall look ready to burst.', 'A blade does nothing to that armor. A blast is another matter.'],
    abyss: ['Old drains are set into the floor of the island.', 'It is only safe while the pool is full.'],
    yeti: ['It has to catch its breath after a run of swings.', 'There are cold braziers around the edge. The Yeti is covered in ice.'],
    hawk: ['It has to land and rest sometimes.', 'White sails stand around the edge, full of wind.'],
    vane: ['Nothing touches him while he is gone.', 'The guardians can hold him still, but never for long.'],
  };

  const DUN_HINTS = Hints.dungeon = [ // [first, second] while something the big switch moves is in the way; then the same for the dungeon's tool
    { sw: ['The roots across the doorways all grow from one place.', 'When the root heart was struck, roots moved all over the dungeon.'], tool: ['Some doorways here are blocked by roots too thick for a sword.', 'The hatchet is made for thick roots.'] },
    { sw: ['The sand stands at the same height in every room.', 'The sluice wheel sets the height of the sand.'], tool: ['Some of the walls here are badly cracked.', 'Cracked stone would not stand up to a blast.'] },
    { sw: ['The water stands at the same height in every room.', 'The valves set the height of the water.'], tool: ['Some of the passages here go down under the water.', 'The helm holds enough air for a flooded passage.'] },
    { sw: ['The ice in here comes and goes with the heat.', 'The furnaces set how cold this place is.'], tool: ['Some doorways are filled with old blue ice.', 'The ember lamp is hot enough for old ice.'] },
    { sw: ['The cloud bridges all come and go together.', 'The bridges move when the sky bell rings.'], tool: ['Some of the bridges here broke long ago.', 'The cloak could carry you a long way from a high edge.'] },
  ];
  const canSwitch = (L) => L.doors.some((d) => /^[0-9]$/.test(d.t) && !dunOpen(L, d));
  const dunWords = (L) => {
    const D = DUN[L.i], H = DUN_HINTS[L.i], seen = (S.lseen && S.lseen[L.i]) || {};
    if (S.bk && S.bk[L.i]) return ['You are carrying a very large key.', 'The great door has one keyhole, the size of your fist.'];
    if (S.tools[D.tool] && L.doors.some((d) => d.t === 't' && !dunOpen(L, d) && (seen[d.a] || seen[d.b]))) return H.tool;
    if (canSwitch(L)) return H.sw;
    return ['There are still rooms in here you have not seen.', 'Some doorways only open from one side.'];
  };
  /** Changes whenever the player gets somewhere: a new room, a chest, a key, a door. */
  const dunMark = (L) => [Object.keys((S.lseen && S.lseen[L.i]) || {}).length, dkeys(L.i), L.chests.filter((c) => S.opened[c.p.id]).length, L.doors.filter((d) => S.flags['dd' + L.i + '_' + d.n]).length].join();
  const dunRoom = () => { const L = labOf(); return L && P.x < 121 * TILE ? dunRoomAt(L, P.x, P.y) : null; };

  const lockChest = (f) => () => !S.flags[f] && W.props.some((p) => p.kind === 'chest' && p.lock === f && dist(P.x, P.y, p.x, p.y) < 9 * TILE);
  const PUZZLES = Hints.puzzles = [
    { id: 'pillars', on: () => !S.flags.stoneSolved && S.tools.lantern && !sealLeft('forest') && near('stone', 7), say: ['The pillars look blank by daylight.', 'The marks on the pillars only show by lantern light.'] },
    { id: 'tune', on: () => !S.flags.desertSolved && !sealLeft('desert') && near('dstone', 8), say: ['The Desert Stone plays a tune when you touch it.', 'Each pillar has its own note, and the tune is made of those notes.'] },
    { id: 'ring', on: () => !S.flags.mountSolved && !sealLeft('mount') && near('mstone', 9), say: ['A pillar goes quiet a few seconds after it rings.', 'Rolling is faster than walking. The four pillars are not far apart.'] },
    { id: 'bells', on: () => !S.flags.bellSolved && near('bells', 7), say: ['The names on the bells are the names in the riddle.', 'Nothing in the riddle rings before the Owl.'] },
    { id: 'plates', on: () => !S.flags.causewaySolved && near('causeway', 7), say: ['One plate goes down when you stand on it. The other one stays up.', 'The turtles here weigh at least as much as a person.'] },
    { id: 'court', on: () => !S.flags.mirrorSolved && near('court', 6), say: ['The mirrors with a gold ring turn. The one on the stone block slides.', 'The top mirror already faces the crystal. No light reaches it yet.'] },
    { id: 'cairn', on: () => !S.flags.cairnSolved && near('cairn', 6), say: ['The slots are the same size as the stone blocks.', 'A block in a corner is stuck there. The lever puts them all back.'] },
    { id: 'vault', on: () => !S.flags.vaultSolved && near('vault', 6), say: ['The slots are the same size as the stone blocks.', 'A block in a corner is stuck there. The lever puts them all back.'] },
    { id: 'moon', on: () => nightAmount() < 0.5 && near('moon', 5), say: ['There is no road here by day.', 'The dial at the top shows how far off the night is.'] },
    { id: 'targets', on: lockChest('targets'), say: ['The targets hang too far away for a sword.', 'An arrow would cross that gap.'] },
    { id: 'targets2', on: lockChest('targets2'), say: ['The targets float too far away for a sword.', 'An arrow would cross that gap.'] },
    { id: 'spire', on: () => !S.flags.stormDown && lockChest('stormDown')(), say: ['No bridge reaches the rocks the Stormcallers stand on.', 'An arrow would cross that gap.'] },
    { id: () => { const r = dunRoom(); return 'dark_' + (r ? r.gid : ''); }, times: 'dark', on: () => { const L = labOf(), r = dunRoom(); return !!r && L.chests.some((c) => c.room === r && c.p.kind === 'glyph' && !S.opened[c.p.id]); }, say: ['The floor sounds hollow in here.', 'Some marks only show by lantern light.'] },
    { id: () => 'dun' + labOf().i, times: 'dungeon', on: () => { const L = labOf(); return !!L && !!dunRoom() && !Saga.lockin && !S.flags[L.done]; }, mark: () => dunMark(labOf()), say: () => dunWords(labOf()) },
  ];

  // creatures that shrug off blows: shown after HINT_TIMES.foeMisses blows that did nothing
  const FOE_HINTS = Hints.foes = {
    crab: 'Its shell is hard in front.', sentry: 'It is solid crystal in front, and slow to turn.',
    snapper: 'Nothing reaches it while it is under the water.', skitter: 'Nothing reaches it while it is under the sand.',
  };

  // =================================================================================================================
  // 3. The old messages
  // =================================================================================================================
  // ---------- One-time tips. [n, text] = shown only the nth time it comes up ----------
  const touch = (a, b) => () => (Game.touch ? a : b);
  const TIP = Hints.tip = {
    // controls stay, without the directions that came with them
    move: touch('Drag on the left side of the screen to walk.', 'Walk with WASD or the arrow keys.'),
    s_slimelet: touch('Tap the big Attack button to swing your sword.', 'Press J or Space to swing your sword.'),
    proDodge: touch('Dodge with the Dodge button. You cannot be hurt while you roll.', 'Dodge with K or Shift. You cannot be hurt while you roll.'),
    act: touch('The hand button does whatever is written on it.', 'Press E to use, open, read or talk.'),
    bag: touch('The bag button at the top shows what you carry.', 'Press B to see what you carry.'),
    lantern: touch('The lantern button turns it on and off.', 'L turns the lantern on and off.'),
    bow: touch('The bow button shoots the way you face.', 'U shoots the way you face.'),
    whistle: touch('The whistle button blows it.', 'F blows the whistle.'),
    lmap: 'The Dungeon Map shows every room. The map button is at the top.',
    lcomp: 'The Compass shows chests, switches and the boss door on the Dungeon Map.',
    tonic: touch('You are low on hearts. The flask button drinks a tonic.', 'You are low on hearts. H drinks a tonic.'),
    perfect: 'Perfect dodge. Your next hit is stronger.',
    swim: 'You cannot use your sword or bow in the water.',
    // facts
    thorns: 'These thorns are too thick for your blade.',
    cavedark: 'It is very dark down here.',
    glyph: 'Something shows on the ground in the lantern light.',
    // only after it has happened several times
    bones: [3, 'The bones pull themselves together again.'],
    caller: [5, 'The lightning always lands on the mark.'],
    qtail: [3, 'Her tail comes round when anyone stays close.'],
    // gone: solutions, and directions
    grass: null, proShrine: null, dkey: null, dtool: null, shovel: null, hook: null, compass: null,
    alpha: null, crab: null, armor: null, pod: null, abyss: null, yeti: null, hawk: null, dive: null, shield: null, aid: null,
    plates: null, timed: null, court1: null, court2: null, tide: null, rough: null, gust: null,
    hog: null, wisp: null, snapper: null, tumble: null, skitter: null, snapjaw: null, wolf: null, lurker: null, creeper: null, bat: null, toad: null,
    slimemom: null, slime: null, mimic: null, mossback: null, s_jelly: null, s_eel: null, s_deckhand: null, s_harpooner: null, s_golem: null,
    s_ray: null, s_sentry: null, s_shade: null, s_chestcrab: null,
  };
  const TIP_LIKE = [[/^hide_/, null], [/^rare/, 'An Elder: the oldest and toughest of its kind.']];

  // ---------- Big titles. Key: title|subtitle, or the title alone. null = cut ----------
  const BANNER = Hints.banner = {
    'The Boss Key': ['Boss Key'],
    'The pool drains': null, 'The bars drop': null, 'Room cleared': null, 'A gate opens': null,
    'North Gate opened': null, 'The mountain road is clear': null,
    'Mirror Court solved': ['Mirror Court solved'], 'Bell Terrace solved': ['Bell Terrace solved'], 'Targets cleared': ['Targets cleared'],
    'Stormcallers defeated': ['Stormcallers defeated'], 'Sunken Tomb uncovered': ['Sunken Tomb uncovered'],
    'Canyon Bridge rebuilt': ['Canyon Bridge rebuilt'], 'The Sunken Road rises': ['The Sunken Road rises'],
    'Chapter one complete|The mountain road opens later': ['Mountain Overlook', 'Something is awake up there'],
    'All 5 fragments found': ['All 5 pieces found'], 'All 5 Stones recovered': ['All 5 Stones recovered'], 'All 4 keys found': ['All 4 keys found'],
    'New area unlocked': ['The shrine opens'],
    "Marl's map is finished": ["Marl's map is finished"],
    'Meadow Arena|Beat three waves. Leaving the arena ends it': ['Meadow Arena', 'Three waves'],
    'Desert Arena|Beat three waves. Leaving the arena ends it': ['Desert Arena', 'Three waves'],
  };
  // the big switch in each dungeon: what moved, and nothing about what that opens
  const SWITCH = {
    'The roots pull back from some doorways and knot across others.': 'The roots move', 'The roots shift again, back the way they were.': 'The roots move back',
    'Sand pours in. It buries the low doorways and lifts you to the high ones.': 'The sand rises', 'The sand drains away. Low doorways are clear again.': 'The sand drains away',
    'The water rises to the middle mark.': 'The water rises to the middle', 'The water rises to the top mark.': 'The water rises to the top', 'The water drains to the floor.': 'The water drains away',
    'The furnace roars. Ice walls run to water, and the ice bridges with them.': 'The furnace is lit', 'The furnace dies down. The cold comes back, and the ice with it.': 'The furnace goes out',
    'The bell rings. Some cloud bridges thin to nothing, and new ones gather.': 'The cloud bridges move', 'The bell rings again, and the bridges change back.': 'The cloud bridges move back',
  };
  const BANNER_LIKE = [ // a win is a win: no line about which chest that unlocks
    [/ defeated$/, (t, s) => (/marsh is safer/.test(s) ? [t, s] : [t])],
    [/ solved$/, (t) => [t]],
  ];

  // ---------- Small messages at the edge of the screen ----------
  const TOAST = Hints.toast = {
    'Talk to Captain Maren by the campfire.': null,
    'He is right there. Hit him!': null,
    'Your friends have run. Draw your sword: tap Attack.': 'Your friends have run.', 'Your friends have run. Draw your sword: press J or Space.': 'Your friends have run.',
    'Take the bog iron to Garrick the smith in Reedhaven.': null,
    'The tide is coming in. Watch the water line.': 'The tide is coming in.',
    'The Moon Road only holds at night. Night falls every few minutes: watch the dial at the top.': null,
    'No arrows. They grow in the mountains, and the shops sell them.': 'No arrows left.',
    'No tonics left. Odo brews them from healing herbs.': 'No tonics left.',
    'Touch the Desert Stone first to hear its tune.': 'The pillar rings, but nothing answers.',
    'Wrong pillar. Touch the Stone to hear a new tune.': 'Wrong note. The Stone goes quiet.',
    'Wrong order. The pillars go quiet. Ring them by their dots: 1, 2, 3, 4.': 'The pillars go quiet.', 'Wrong order. The pillars go quiet. Their numbers only show by lantern light.': 'The pillars go quiet.',
    'Wrong bell. The bells fall silent, and something howls. Read the riddle again.': 'The bells fall silent, and something howls.',
    'Correct! Touch the Stone again for a longer tune.': 'The Stone hums. It wants more.',
  };
  const TOAST_LIKE = [
    [/^A seal holds the pillars still\. You need (\d+) more keystones?\..*$/, 'A seal holds the pillars still. Keystones missing: $1.'],
    [/^(Round \d of 3)\. Watch which.*$/, '$1'],
    [/^(Bounty done: <b>.*<\/b>)\. Collect it at the camp board\.$/, '$1'],
  ];

  // ---------- Words over things in a fight. Cut where the picture already shows it ----------
  const FLOAT = Hints.float = { 'Lit!': null, 'Armor broken!': null, 'The plates close': null, slick: null, 'Stranded!': null, 'Its roots are cut!': null, 'Its ice armor melts!': null, 'You knock it out of the air!': null, 'Stunned!': null };
  const floatCut = (s, x, y) => s === 'winded' && Game.boss && Game.boss.type === 'yeti' && Math.abs(x - Game.boss.x) < 2; // the explorer's own "winded" (out of stamina) stays

  // ---------- Pages in the talking box: signs, locks, doors, people. Keys are the words as story_text.js leaves them. null = page cut ----------
  const PAGE = Hints.page = {
    // locks and doors
    'The animals guarding this chest will not let you near it. Defeat all of them first.': 'The animals here will not let you near it.',
    'The lid is locked by a stone latch. The two slots in this yard are empty. Push the stone blocks into them.': 'The lid is locked by a stone latch.',
    'The lid is locked by a stone latch. Push all three blocks in the vault onto the three slots.': 'The lid is locked by a stone latch.',
    'The lid is locked by a stone latch. Inside the court, turn and push the mirrors until the beam of light reaches the crystal.': 'The lid is locked by a stone latch. A crystal is carved on it.',
    'The lid is frozen shut. Ring the five bells in the one true order. The tablet beside you gives the clues.': 'The lid is frozen shut. Five small bells are carved on it.',
    'Lightning crawls over the lid. The three Stormcallers on the rocks around this island are holding it shut. Only an arrow can reach them.': 'Lightning crawls over the lid. It comes from the three Stormcallers on the rocks around this island.',
    'The lid will not move. Three glowing targets hang on the far wall. Shoot them with your bow.': 'The lid will not move. Three glowing targets hang on the far wall.',
    'The chest is frozen shut. Two glowing targets float nearby. Shoot them with your bow.': 'The chest is frozen shut. Two glowing targets float nearby.',
    'The chest is sealed in a way your sword cannot break. Something else in this dungeon will open it.': 'The chest is sealed. Your sword does not leave a mark on it.',
    'Something is buried here, too deep to scrape out by hand. Marl the prospector at the Palm Oasis has a shovel.': 'Something is buried here, too deep to dig out by hand.',
    'The sand here sounds hollow. There is a cave under it, but you need a shovel. Marl the prospector at the Palm Oasis has one.': 'The sand here sounds hollow, but there is too much of it to move by hand.',
    'It will not light from a spark. You need a proper fuse.': 'It will not light from a spark.',
    'A great door with one keyhole the size of your fist. A small key will not turn it. You need the Boss Key.': 'A great door with one keyhole, the size of your fist.',
    'Locked. You need a small key.': 'Locked. It has a small keyhole.',
    'Iron bars, with no lever on this side. Whatever opens them is in the next room.': 'Iron bars, with no lever on this side.',
    "The Sleeper's Door is shut. It will not open until the Mountain Stone is fixed.": "The Sleeper's Door is shut.",
    'A gate of black glass. You cannot open it with your hands. You need the blade from the altar.': 'A gate of black glass. It does not move when you push it.',
    'The gate stands open. The arena beyond is quiet now.': 'The gate stands open. It is quiet in there now.',
    // the dungeons
    'Living roots block the way. Find the root heart in this dungeon and hit it to move them.': 'Living roots have grown across the way.',
    'The sand is at the wrong height to get through here. Find the sluice wheel and turn it to move the sand.': 'The sand is at the wrong height to get through here.',
    'The water is at the wrong height to get through here. Find a valve and turn it to move the water.': 'The water is at the wrong height to get through here.',
    'The way is blocked. Ice walls stand when it is cold, and ice bridges melt when it is hot. Use a furnace to change it.': 'You cannot get through here. The ice is wrong for it.',
    'There is no bridge here, only open sky. Find the sky bell and ring it to move the cloud bridges.': 'There is no bridge here, only open sky.',
    'A wall of cracked stone. Something that explodes would break it.': 'A wall of cracked stone. Sand trickles out of the cracks.',
    'A knot of roots as thick as your arm. A sword will not cut it.': 'A knot of roots as thick as your arm. Your sword only scratches it.',
    'There is no chest in this room. The treasure is buried under the floor. Turn on your lantern to see where to dig.': 'There is no chest in this room. Someone wants you to know that.',
    'Some rooms have treasure buried under the floor. Turn on your lantern to see where to dig.': 'Not every treasure in here is in a chest.',
    'Something in there is making the Stone sour. Go in and stop it.': 'Something in there is making the Stone sour.',
    // the Stones
    'In your lantern light, glowing dots show on each of the four pillars: one, two, three and four.': 'In your lantern light, dots show on the four pillars around it.',
    'Four pillars stand around it. They look blank. Maybe a lantern would show more.': 'Four pillars stand around it. They look blank.',
    'This Stone is frozen silent. Ring all four pillars around it so they sound together. Each one stops ringing after a few seconds, so run.': 'This Stone is frozen silent. Four pillars stand around it.',
    'The next Stone is on the Drowned Coast, far to the east. It is past the Deep Swamp, across deep water.': 'Far away, you can hear the sea.',
    'Far to the north, you hear stone grinding on stone. The North Gate is opening.': 'Far to the north, you hear stone grinding on stone.',
    'A warm wind blows from the sea toward the mountains. It will melt the snow on the mountain road.': 'A warm wind blows from the sea toward the mountains.',
    'But the Sleeper is not inside. There is only a stair, going up into the clouds.': null,
    'Fixing the forest Stone helped, but the other four are still sour. Snow blocks the mountain road for now. The desert, south of camp, comes next.': 'Fixing the forest Stone helped, but the other four are still sour. Deep snow blocks the mountain road.',
    // the voice
    'The people of Reedhaven, in the Deep Swamp, know how to cross it.': null,
    'You have fixed three Stones. The mountain road is open now. Go north through the gate beyond the forest.': 'You have fixed three Stones. The snow in the mountains is melting.',
    "It is above you. Go through the Sleeper's Door and climb.": 'It is high above you. It was mine to look after.',
    'You can still stop him. Behind this shrine is our Vault, and inside it is a blade that can open his gate. It is in five pieces, one in each hall.': 'You can still stop him. Behind this shrine is our Vault. We left a blade there that can open his gate.',
    'You already have every tool you need. Find the blade. Go through his gate. Bring the Stones home.': 'Bring the Stones home.',
    'That is the blade. Only this blade can open the black gate behind the altar.': 'That is the blade. We made it for this.',
    'The gate leads to the Hollow, where Vane is hiding. He has put each Stone in a piece of land that he stole. Take them back.': 'Vane is hiding in the Hollow. He has put each Stone in a piece of land that he stole.',
    // the Vault and the Hollow
    'THE DARK HALL. A piece of the blade is buried in here. Turn on your lantern to see where to dig.': 'THE DARK HALL. A piece of the blade is buried in here.',
    'THE BURIED HALL. There are five places to dig. Dig in the middle one. Monsters are waiting under the other four.': 'THE BURIED HALL. Five marks. Four of them are graves. The true one has a grave on every side.',
    'Five halls lead off this room, and each one hides a piece of the blade. Their signs are a lantern, a spade, a bow, a wave and a sword.': 'Five halls lead off this room. Their signs are a lantern, a spade, a bow, a wave and a sword.',
    'You have the blade now. It will open the black gate behind the altar.': 'The altar is empty. You have the blade now.',
    'Every Stone he took is in a different piece of stolen land here in the Hollow. Go and find them.': 'Every Stone he took is in a different piece of stolen land here in the Hollow.',
    // people, where they gave an order or a full solution
    'There are still slimes behind us. Beat them all first, then we can look at the stones.': 'There are still slimes behind us. I am not turning my back on them.',
    'First take the north trail to the Old Watchtower. There is a lantern in a chest there, and you will need it. Ask me anything before you go.': 'The people who looked after that Stone used the Old Watchtower, at the end of the north trail. They may have left something behind. Ask me anything before you go.',
    'The black gate is behind the altar in the Vault. Go through it when you are ready.': 'So he is hiding behind a black gate. Take your time. Rest first.',
    'Hollow Pass is open again, south-east of camp. The Vault is behind the shrine at the far end. Go there next.': 'Hollow Pass is open again, south-east of camp. If the guardians left anything behind, it is in there.',
    'North of here are two stone plates in front of a road under the water. Both must be pressed at the same time. You are one person. A Moss Turtle is very heavy.': 'North of here, two stone plates sit in front of a road under the water. One person can only stand on one of them.',
    'Oh, you have three already. One moment... there. Blow it where you want a Moss Turtle to sit.': 'Oh, you have three already. One moment... there. Moss Turtles love that sound.',
    'Three good reeds. One moment... there. Blow it where you want a Moss Turtle to sit.': 'Three good reeds. One moment... there. Moss Turtles love that sound.',
    'Crystal sentries block every hit from the front, so get behind them. Stormcallers stand on rocks you cannot reach, so shoot them with your bow.': 'Crystal sentries are hard in front, but slow to turn. Stormcallers stand on rocks nobody can walk to.',
    'The drowned sailors still walk the beach at low tide. When you beat one, smash its bones, or it will get up again.': 'The drowned sailors still walk the beach at low tide. They do not stay down while their bones are whole.',
    'If you see a dark shadow on the ground, move. The great owl is diving at you, and it makes no sound at all.': 'The great owl makes no sound at all. You see its shadow on the ground first.',
    // the Mirror Court tablet
    'Send the beam of light to the crystal.': 'The crystal sleeps until the light finds it.',
    'A mirror on a gold ring can be turned. The mirror on the stone block cannot turn, but you can push it.': 'Gold rings turn. Stone blocks slide.',
    'Look at the row of the top mirror. The light must come along that row.': null,
    'If the block gets stuck, pull the lever next to this stone. It puts everything back.': 'The lever next to this stone puts everything back.',
    'The crystal is lit. The chest outside is open to you.': 'The crystal is lit.',
  };
  const PAGE_LIKE = [
    [/^A seal of pale light holds the Stone shut\. You need (\d+) more keystones?\..*$/, 'A seal of pale light holds the Stone shut. Keystones missing: $1.'],
    [/^(Vane is not here\. .*?) You cannot hurt him until you free (?:it|them all)\.$/, '$1'],
  ];
  const cutPage = (t) => { if (typeof t !== 'string') return t; if (t in PAGE) return PAGE[t]; for (const [re, to] of PAGE_LIKE) if (re.test(t)) return t.replace(re, to); return t; };
  const fixPages = (pages) => { const out = pages.map(cutPage).filter((t) => t !== null); return out.length ? out : pages; };

  // ---------- Tables that hold text ----------
  const set = (o, k, f, v) => { if (o && o[k]) o[k][f] = v; };
  const tool = {
    lantern: 'A steady light for dark places. Turn it on and off any time.', whistle: 'Carved from a marsh reed. It carries a long way over water.', hook: 'A heavy hooked blade, made for thorns.',
    shovel: 'Old and worn, but the edge is good.', bow: 'Shoots arrows in the direction you face.', compass: 'Shows places you have not found yet as question marks on your map.',
    hatchet: 'A short axe for thick roots.', blast: 'Blast pods, with proper fuses.', helm: 'An old bronze helmet that holds air.', ember: 'A coal that never goes out. It is very hot.', glider: 'A cloak that catches the wind.',
    dawn: 'The guardians made this blade. It hits harder than your old sword.',
  };
  Object.keys(tool).forEach((k) => { set(TOOLS, k, 'desc', tool[k]); set(DUN_TOOLS, k, 'desc', tool[k]); });
  if (typeof ARMOR_HINT !== 'undefined') Object.assign(ARMOR_HINT, { helm: 'Somewhere in the Deep Swamp.', coat: 'Somewhere under the forest.', gloves: 'Somewhere on the Drowned Coast.', boots: 'Somewhere in the desert.' });
  const place = {
    cairn: 'A yard with two stone blocks and two empty slots', lookout: 'An abandoned tower', maze: 'Pitch dark inside. Something rustles in there', icecave: 'A pond of sheer ice', court: 'A beam of light, some mirrors and a dark crystal',
    cave4: 'A mound of sand that sounds hollow', cstone: 'A Humming Stone on the lighthouse rock', reef: 'Coral heads and giant clams', cave7: 'A sea cave, out on the flats', moon: 'An old road that goes out over nothing',
    skspire: 'Stormcallers stand on the rocks around it', skgarden: 'Crystal sentries guard this island', skroost: 'Big feathers everywhere, and no sound at all',
  };
  Object.keys(place).forEach((k) => { const l = mark(k); if (l) l.sub = place[k]; });
  const biome = { forest: 'A dark forest', cave: 'Dark and close', sky: 'Floating land above the clouds' };
  BIOMES.forEach((b) => { if (biome[b.id]) b.sub = biome[b.id]; });
  // signs cut into the dungeon walls. The dungeons are built after this file loads, so changing the plan is enough
  delete DUN[1].rooms.O.sign; delete DUN[2].rooms.R.sign;
  DUN[0].rooms.E.sign = ['A small key opens one locked door, and is used up.'];
  DUN[1].rooms.L.sign = ['High sand buries the low doorways. Low sand leaves the high ones out of reach.'];
  DUN[2].rooms.L.sign = ['Three marks are cut into the wall: floor, middle and top.'];
  DUN[4].rooms.L.sign = ['One ring moves the bridges. The next ring moves them back.'];
  // the label over a thing in a boss arena says what your hands do, not what it is for
  const gw0 = genWorld; genWorld = function () { gw0(); W.props.forEach((p) => { if (p.kind === 'banchor') p.act = ['Cut', '', 'Turn', 'Light', 'Climb'][p.lab]; else if (p.kind === 'pod') p.act = 'Light'; }); };
  if (INTRO[3]) INTRO[3].text = INTRO[3].text.replace('Go and talk to Captain Maren. She needs someone brave.', 'Captain Maren has been looking for someone brave.');

  // =================================================================================================================
  // 4. The Journal. [what it is and what it does to you, what worked: added once you have beaten one]
  // =================================================================================================================
  const NOTES = Hints.notes = {
    hog: ['A wild boar covered in spines. It shakes, then charges.', 'It cannot turn while it charges, and hitting a wall leaves it dizzy.'],
    wisp: ['A glowing forest moth. It puffs up, then lets go a spark that drifts after you.', 'A blade can swat the spark away.'],
    snapper: ['It hides under the water and spits poison. The puddle stays poisonous for a while.', 'It comes up to breathe after it spits. That is when a blade can reach it.'],
    mossback: ['A friendly turtle, and a very heavy one.', 'It walks to the sound of a reed whistle and sits down there.'],
    tumble: ['A ball of thorns. It spins on the spot, then bounces from wall to wall.', 'It is dizzy when it runs out of speed.'],
    skitter: ['It digs under the sand, then pops up and whips its long tail at you.', 'When the tail misses, the stinger is stuck for a moment.'],
    wolf: ['It circles you, crouches, then leaps.', 'It leaps in a straight line and needs a moment after it lands.'],
    alpha: ['The leader of the pack at the Mountain Stone. It leaps three times in a row and howls for more wolves.', 'A falling icicle stunned it. Blows hit much harder then.'],
    frostmoth: ['It breathes out frost powder that slows you to a crawl.', 'The powder only goes forward. Its sides are safe.'],
    snowball: ['It rolls at you and grows as it goes.', 'It bursts when it hits a wall, and sits there dazed.'],
    lurker: ['It lives in dark places and pounces from behind.', 'It never moves while you are looking at it.'],
    creeper: ['A rooted plant. It sends a root through the ground after you.', 'The mound of earth shows where the root is. The plant itself cannot move.'],
    crab: ['A cave crab with an armored front. It froths slow bubbles that hang in the air.', 'It turns slowly, and its back is soft.'],
    bat: ['It hangs still in the dark, then swoops through you in a curve.', 'It hovers for a while after each swoop.'],
    crabking: ['The huge crab of Crab Hollow. Its front is armored, and it throws a ring of stones when it rears up.', 'It was too slow to guard its back.'],
    slime: ['A cave slime. It hops onto you and leaves sticky goo.', 'Cut one and it splits into two smaller ones.'],
    slimemom: ['The huge slime of the Slime Den. She jumps on people.', 'She always landed where you had been standing. She split, and her children split again.'],
    mimic: ['It looks exactly like a chest. It is not a chest.', 'It spits three coins in a fan, with gaps between them.'],
    mimicking: ['It looks like a chest the size of a cart, but it is a monster. It leaps a long way.', 'It had to stop for a moment after each leap.'],
    batqueen: ['Queen of the mountain bats. She dives again and again with barely a pause.', 'She could not turn during a dive.'],
    rootbat: ['Mother of the bats under the forest. She dives again and again.', 'She could not turn during a dive.'],
    toad: ['It shoots out its tongue in a straight line and reels you in.', 'When it misses, the tongue lies there for a moment.'],
    snapjaw: ['A huge Marsh Snapper living under the Sunken Bell. Its bite reaches far, and it sprays water when it snaps.', 'It stayed up for a moment after every bite.'],
    queen: ['She guards the Desert Stone. She bursts out of the sand with a ring of stingers.', 'She stayed above ground for a moment each time. Her tail swept anyone who stayed close.'],
    briar: ['A giant boar with a notch in its left ear. The sour sound hurt it more than any other animal. It charges, then throws a ring of thorns.', 'It was dizzy whenever it ran into something solid.'],
    ironjaw: ['A giant snapper that lives on an island of iron. Its bite reaches a long way.', 'It stayed up for a moment after every bite.'],
    seaturtle: ['A gentle old turtle that grazes the flats at low tide.'],
    jelly: ['It drifts close, glows, then lets off a ring of lightning.', 'The glow comes first, and the ring is small.'],
    urchin: ['A ball of spines from the sea. It fires them in every direction.', 'It fires when it is hit, too. One blow at a time worked best.'],
    chestcrab: ['A hermit crab living in a treasure chest. It fires a cannonball that skips.', 'The ball skips three times, always in one line.'],
    eel: ['It waits in a hole, then sweeps its whole body round.', 'It is slow to pull back into the hole.'],
    deckhand: ['A skeleton sailor. It throws its own bones at you.', 'It pulls itself back together unless the pile of bones is smashed.'],
    harpooner: ['It throws a harpoon on a rope, then hauls it back.', 'It is helpless while it hauls the rope in.'],
    captain: ['The captain of Saltmere\'s lost ships. He leaps, throws a ring of harpoons and calls his crew.', 'Nothing hurt him while his crew was standing.'],
    admiral: ['He led the lost ships of Saltmere. He leaps, throws a ring of harpoons and calls his crew.', 'Nothing hurt him while his crew was standing.'],
    kraken: ['It coils around the lighthouse rock. Its arms come down one after another where you stand.', 'It had to come up sooner or later.'],
    golem: ['Fused sand that walks. It stamps, and glass spikes run along the ground.', 'It shatters into smaller ones.'],
    ray: ['It swims under the glass with only its fin showing, then leaps and crashes down on you.', 'It lies still for a moment after it lands.'],
    ram: ['A mountain ram. It stamps and sends three snow boulders rolling.', 'There is a gap between the boulders.'],
    icebat: ['It flies over you and drops a row of icicles.', 'The row is narrow.'],
    sprite: ['A knot of wind. It throws a blade of air that curves.', 'The blade comes back again from behind.'],
    sentry: ['Living crystal. It gathers light, then fires a beam as long as the room.', 'Nothing gets through its front, but it turns slowly.'],
    caller: ['It stands on far rocks and calls lightning down.', 'Arrows reached it. The lightning always lands on the mark.'],
    owl: ['A giant owl, and completely silent.', 'Its shadow showed where it would dive, and it hovered low afterwards.'],
    snowowl: ['A giant white owl, and completely silent.', 'Its shadow showed where it would dive, and it hovered low afterwards.'],
    tyrant: ['A storm bird twisted to guard the sky. It dives where you stand and throws rings of feathers.', 'It was slow to move again after it landed.'],
    shade: ['A monster made by Vane. Its shadow crawls to you across the floor.', 'It strikes when the shadow stops, and only where the shadow is.'],
    colossus: ['A golem the size of a cart. It leaps where you stand and throws rings of shards.', 'It was slow to move again after it landed.'],
    treant: ['A giant living tree. Its roots come up where you stand, and it throws rings of thorns.', 'Cutting the roots that fed it hurt it badly.'],
    centi: ['A giant centipede in iron plates. Blades slide off it, and it runs you down.', 'A blast broke its armor open. The plates closed again after a while.'],
    abyss: ['A giant kraken in a deep pool. Its arms come down where you stand, and where you are going.', 'It was stranded when the pool drained. Out of the water, a sword bites deep.'],
    yeti: ['A giant of the ice with a club. It swings again and again.', 'It ran out of breath after each run of swings, and it hated the heat of the braziers.'],
    hawk: ['A giant hawk. It dives across the whole arena, and it can carry you over the edge.', 'It had to land and rest. A jump from the perches brought it down too.'],
    vane: ['The Sleeper, and the thief of the Stones. He vanishes, strikes where you stand and fills the air with dark fire.', 'He was only a man in the end. The guardians held him still.'],
    thornling: ['A knot of thorns on six legs. It dashes at you three times in a row.', 'It is dizzy after the third dash.'],
    sporecap: ['A mushroom that puffs out clouds of poison.', 'The cloud is slow, and so is the mushroom.'],
    barkback: ['Slow, heavy and hard to stop. It brings a log down on you.', 'The log gets stuck, and it has to pull it free.'],
    scarab: ['A beetle of living brass. It rolls a brass ball that bounces off walls.', 'The ball can be swatted away.'],
    dustdevil: ['A twist of sand. It whirls at you and flings you sideways.', 'It is light. One good hit scatters it.'],
    urn: ['It sits still as a clay jar, then throws pots that shatter.', 'It is the jar with eyes.'],
    leech: ['It lies flat in a puddle, then leaps at you and drinks your health.', 'It rears up before it leaps.'],
    angler: ['The light on its stalk is not a lamp. It lets go three lights that spiral outward.', 'There is room between the lights.'],
    shellback: ['A crab the size of a door, walking upright. Its slam shakes the whole floor.', 'A roll goes through the ring it sends out.'],
    frostimp: ['Small, quick and spiteful. It throws three shards of ice.', 'It aims where you are, not where you are going.'],
    roller: ['A ball of packed ice with something angry inside. It brings icicles down from the roof.', 'It is dizzy after it hits a wall.'],
    wraith: ['A ghost made of cold air. It fades out and comes back behind you.', 'A swirl on the floor shows where it will appear.'],
    zephyr: ['A scrap of wind with eyes. It breathes in and drags you toward it, then bursts.', 'The burst does not reach far.'],
    talon: ["One of the Storm Hawk's guard. It slashes, then thrusts.", 'Slash, slash, thrust, always in that order. It is slow after the thrust.'],
    thunderhead: ['A small dark cloud with a temper. It drops three bolts.', 'Each bolt lands where you were a moment before.'],
    slimelet: ['Small, slow and soft.'],
  };
  /** Have you beaten one? (For animals you do not fight: have you studied it?) */
  const beaten = (k) => { const b = S && S.best && S.best[k]; return !!b && (CREATURES[k].passive ? !!b.called : (b.kills || 0) > 0); };
  Object.keys(CREATURES).forEach((k) => {
    const n = NOTES[k]; if (!n) return;
    Object.defineProperty(CREATURES[k], 'note', { configurable: true, enumerable: true, get: () => (n[1] && beaten(k) ? n[0] + ' ' + n[1] : n[0]), set() { /* the words live in NOTES */ } });
  });

  // =================================================================================================================
  // 5. The goal line, the arrow and the Quests list
  // =================================================================================================================
  // A place is known once you have found it, or once somebody (or a sign) has named it and said which way it is.
  const NAMES = LANDMARKS.filter((l) => l.id !== 'camp').map((l) => [l.id, new RegExp(l.name.replace(/^The /, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i')])
    .concat([['trail', /Hollow Pass\b/], ['salt', /Drowned Coast\b/], ['cstone', /lighthouse\b/], ['overlook', /North Gate\b/], ['hut', /reed-cutter/]]);
  const WAY = /\b(north|south|east|west)|\b(behind|past|beyond|at the end of|on top of)\b/i;
  const NOT_TOLD = /blocked|cannot get|nobody reaches/i;
  const hear = (text) => { if (!S || typeof text !== 'string' || !WAY.test(text) || NOT_TOLD.test(text)) return; S.told = S.told || {}; for (const [id, re] of NAMES) if (re.test(text)) S.told[id] = 1; };
  const known = Hints.known = (id) => !!(S.found[id] || (S.told && S.told[id]));
  const who = (id) => { const p = W.props.find((q) => q.who === id && q.fol === undefined); return p ? { x: p.x, y: p.y } : {}; };
  const spot = (id, at) => { if (!known(id)) return {}; const l = mark(id); return at || { x: l.x * TILE, y: l.y * TILE }; };
  const G2 = (text, pos) => Object.assign({ text }, pos || {});

  /** The nearest keystone chest that is still shut, but only if its place is known. */
  function keySpot(id) {
    const list = [];
    for (const p of W.props) {
      if ((p.kind !== 'chest' && p.kind !== 'dig') || !p.reward || p.reward.key !== id || S.opened[p.id]) continue;
      const cv = CAVES.find((c) => { const x = p.x / TILE, y = p.y / TILE; return x >= c.at[0] && x < c.at[0] + c.rows[0].length && y >= c.at[1] && y < c.at[1] + c.rows.length; });
      if (cv) { if (known(cv.id)) list.push({ x: cv.mouth[0] * TILE, y: cv.mouth[1] * TILE }); continue; }
      const l = LANDMARKS.slice().sort((a, b) => dist(a.x * TILE, a.y * TILE, p.x, p.y) - dist(b.x * TILE, b.y * TILE, p.x, p.y))[0];
      if (l && known(l.id) && dist(l.x * TILE, l.y * TILE, p.x, p.y) < 14 * TILE) list.push({ x: l.x * TILE, y: l.y * TILE });
    }
    return list.sort((a, b) => dist(a.x, a.y, P.x, P.y) - dist(b.x, b.y, P.x, P.y))[0] || {};
  }
  const sealGoal = (id) => G2('A seal holds ' + SEALS[id].stone + ' shut. Keystones: ' + Math.min(SEALS[id].need, S.keys[id] || 0) + ' of ' + SEALS[id].need, keySpot(id));
  function dunGoal(i) {
    const L = LABS[i];
    if (S.cave !== L.id) return G2(L.sname + ' is still sour. The sound comes from ' + (i === 4 ? 'the clouds around it' : 'below it'), { x: L.mouth[0] * TILE, y: L.mouth[1] * TILE });
    if (inArena(L)) return G2(L.bname.charAt(0).toUpperCase() + L.bname.slice(1));
    const k = dkeys(i);
    return G2(L.name + '. Small keys: ' + k + (S.bk && S.bk[i] ? '. You have the Boss Key' : ''));
  }
  const have = (cost) => Object.keys(cost).map((k) => ({ resin: 'resin ', reed: 'reeds ', marks: 'coins ' }[k]) + Math.min(cost[k], S.inv[k] || 0) + '/' + cost[k]).join(', ');

  function goal() {
    const f = S.flags, court = mark('court');
    if (!f.prologue) return G2(f.pstage >= 2 ? 'Something came down off the cliffs' : 'Find the treasure at the end of Hollow Pass');
    if (!f.mirrorSolved && court && near('court', 5)) return G2('The Mirror Court. Its crystal is dark');
    if (!f.bossDead) {
      if (f.lab0) return dunGoal(0);
      if (f.stoneSolved) return G2('Something is loose at the Humming Stone', spot('stone'));
      if (!f.metMaren && !S.tools.lantern) return G2('Captain Maren wants to talk to you', who('maren'));
      if (!S.tools.lantern) return G2('See what was left behind at the Old Watchtower', spot('lookout'));
      if (!S.found.stone) return G2('The Humming Stone in the forest has turned sour. Find it', spot('stone'));
      if (sealLeft('forest')) return sealGoal('forest');
      return G2('The seal is broken, but the Humming Stone is still sour', spot('stone'));
    }
    if (!f.reported) return G2('The forest Stone is fixed. Captain Maren will want to know', who('maren'));
    if (!f.overlook) return G2('Something opened in the north. Find out why the animals go there', spot('overlook'));
    if (!f.bridgeFixed) return f.st_odo_bridge ? G2('Odo needs supplies for the Canyon Bridge: ' + have({ resin: 6, reed: 6, marks: 25 }), who('odo')) : G2('The next Stone is in the desert, across the broken Canyon Bridge', spot('bridge'));
    if (!f.desertDone) {
      if (f.lab1) return dunGoal(1);
      if (f.desertSolved) return G2('Something is loose at the Desert Stone', spot('dstone'));
      if (!S.found.dstone) return G2('Find the Desert Stone', spot('dstone'));
      return sealLeft('desert') ? sealGoal('desert') : G2('The seal is broken, but the Desert Stone is still sour', spot('dstone'));
    }
    if (!f.coastDone) {
      if (!S.tools.flippers) {
        const hides = S.inv.hide || 0, wren = spot('reed', who('wren'));
        if (!f.askedFlip) return G2('The next Stone is on the Drowned Coast, across deep water', wren);
        if (f.flipWait !== undefined) return (S.rests || 0) > f.flipWait ? G2('The flippers should be dry by now', wren) : G2('Wren is drying your flippers. It takes a night');
        if (hides >= 4 && f.dead_slimemom) return G2('You have everything Wren asked for', wren);
        return G2('Wren needs toad hides (' + Math.min(4, hides) + ' of 4) and slime wax (' + (f.dead_slimemom ? 1 : 0) + ' of 1)', hides >= 4 ? spot('cave6') : {});
      }
      if (f.lab2 || f.coastSolved) return dunGoal(2);
      if (!S.found.salt && !S.found.cstone) return G2('Find the Drowned Coast, across the water in the east', spot('salt'));
      if (!S.found.cstone) return G2('Find the Coast Stone', spot('cstone'));
      return sealLeft('coast') ? sealGoal('coast') : G2('The seal is broken, but the Coast Stone is still sour', spot('cstone'));
    }
    if (!f.mountDone) {
      if (f.lab3) return dunGoal(3);
      if (f.mountSolved) return G2('Something is loose at the Mountain Stone', spot('mstone'));
      if (!S.found.mstone) return G2('The next Stone is somewhere in the mountains', known('mstone') ? spot('mstone') : spot('overlook'));
      return sealLeft('mount') ? sealGoal('mount') : G2('The seal is broken, but the Mountain Stone is still silent', spot('mstone'));
    }
    if (!f.skyDone) {
      if (f.lab4 || f.skySolved) return dunGoal(4);
      if (!S.found.skstone) return G2('The last Stone is somewhere above the clouds', S.cave === 'sky' ? {} : spot('door'));
      return sealLeft('sky') ? sealGoal('sky') : G2('The seal is broken, but the Sky Stone is still sour', spot('skstone'));
    }
    if (!f.stolen) return G2('The man from the canyon is back');
    if (!f.revealed) return G2('Vane has taken all five Stones');
    const out = S.cave ? {} : spot('trail');
    if (!S.tools.dawn) return frags() < 5 ? G2("A blade that can stop Vane lies in the Guardians' Vault. Pieces: " + frags() + ' of 5', out) : G2('You have all five pieces of the blade', out);
    if (stones() < 5) return G2('Vane has hidden the five Stones in the Hollow. Freed: ' + stones() + ' of 5', out);
    if (!f.won) return G2('All five Stones are free. Only Vane is left', out);
    const todo = todoList()[0];
    return todo ? { text: todo.t, x: todo.x, y: todo.y } : G2('Everything on the frontier is done for now. New bounties are posted every day');
  }
  // Which world a point is in, so the arrow never points through one map into another
  const inside = (y) => y > OVER_H * TILE;
  objective = function () {
    const o = goal();
    if (o.x !== undefined && inside(o.y) !== inside(P.y)) { delete o.x; delete o.y; }
    if (o.x === undefined) { delete o.x; delete o.y; }
    return o;
  };

  /* The rest of the Quests list. The entries still come from todoList() in systems.js; each one is reworded here, and one
     about a place or a person you have not come across yet is left out. [what it starts with, new entry or null] */
  const TODO = [
    [/^Collect your bounty reward/, (e) => ({ t: 'A bounty reward is waiting', s: 'At the board in Base Camp', x: e.x, y: e.y })],
    [/^Bring Fenwick/, () => ({ t: 'Fenwick wants 3 marsh reeds', s: 'You have ' + S.inv.reed })],
    [/^Visit Fenwick/, (e) => (known('hut') ? { t: 'Someone lives by the water in the Marsh', s: '', x: e.x, y: e.y } : null)],
    [/^Raise the Sunken Road/, () => (S.found.causeway ? { t: 'The Sunken Road is still under water', s: '' } : null)],
    [/^Solve the Stone Yard/, () => (S.found.cairn ? { t: 'The chest in the Stone Yard is still locked', s: '' } : null)],
    [/^Cut the thorn wall at the (.*)$/, (e, m) => { const l = LANDMARKS.find((q) => q.name === m[1]); return l && S.found[l.id] ? { t: 'Thorns still block the ' + m[1].replace(/^The /, ''), s: '' } : null; }],
    [/^Bring the bog iron/, () => ({ t: 'You have the bog iron Garrick wanted', s: 'He also asked for 4 marsh reeds' })],
    [/^Fetch the bog iron/, () => ({ t: 'Garrick wants a lump of bog iron', s: 'Old Ironjaw is sleeping on it' })],
    [/^Clear the Scorpion Pit/, () => ({ t: 'Marl wants his claim back', s: 'Scorpions took the Scorpion Pit' })],
    [/^Talk to Marl/, () => (known('oasis') ? { t: 'Someone is digging at the Palm Oasis', s: '' } : null)],
    [/^Follow Marl's map/, (e) => ({ t: "Marl's map", s: e.s })],
    [/^Defeat Old Snapjaw$/, () => (known('bell') ? { t: 'Something huge lives under the Sunken Bell', s: '' } : null)],
    [/^Explore (.*)$/, (e, m) => ({ t: m[1], s: 'You have not seen all of it yet' })],
    [/^Beat the Meadow Arena/, () => (S.found.den ? { t: 'The Meadow Arena is unbeaten', s: '' } : null)],
    [/^Beat the Desert Arena/, () => (S.found.arena2 ? { t: 'The Desert Arena is unbeaten', s: '' } : null)],
    [/ not found yet$/, (e) => ({ t: e.t, s: '' })],
    [/ left to dig up$/, (e) => (S.tips.glyph ? { t: e.t.replace(' to dig up', ''), s: '' } : null)],
    [/^Odo still has upgrades/, () => ({ t: 'Odo still has upgrades to make', s: '' })],
  ];
  const td0 = todoList;
  todoList = function () {
    return td0().map((e) => { for (const [re, fn] of TODO) { const m = re.exec(e.t); if (m) return fn(e, m); } return e.s === 'Then talk to them in Base Camp' ? { t: e.t, s: '' } : e; }).filter(Boolean);
  };

  // =================================================================================================================
  // 6. People. This is how a lost player gets going again: a short pointer, but only if they ask.
  // =================================================================================================================
  marenHint = function () {
    const f = S.flags;
    return !S.tools.lantern ? 'The Old Watchtower, at the end of the north trail. Nobody has been up there since the trouble started.'
      : !f.stoneSolved ? (sealLeft('forest') && S.found.stone ? 'Sealed? Bram says the old keepers hid keystones in the forest. Tamsin knows those woods better than I do.' : 'The Humming Stone is east of the Old Watchtower. The old keepers left a note in that tower. It might be worth reading.')
      : !f.bossDead ? (f.lab0 ? 'So the trouble is under the Stone. Take tonics with you, and come back if you run out.' : 'That giant boar by the Humming Stone? It has gone mad with the noise. The Stone cannot be fixed while it is there.')
      : !f.reported ? 'You look like you have news.'
      : !f.overlook ? 'If the North Gate is open, nobody has been through it in my lifetime. It is north of the Humming Stone.'
      : !f.bridgeFixed ? 'The desert has a Stone too, but the Canyon Bridge is down. Odo built the first one. Ask him.'
      : !f.desertDone ? 'The Desert Stone is south of the bridge, past the red rocks. Marl knows the desert, if you can find him at the Palm Oasis, east of there.'
      : !S.tools.flippers ? 'The next one is on the coast, and there is deep water in the way. The people of Reedhaven swim it. Their village is east of the marsh, in the Deep Swamp.'
      : !f.coastDone ? 'The Drowned Coast is east of Reedhaven, over the channel. There is a fishing village there. They must know their own Stone.'
      : !f.mountDone && !f.mountSolved && S.found.mstone && sealLeft('mount') ? 'Sealed, like the others? Tamsin climbed up there once. Ask her what she saw.'
      : !f.mountDone ? 'Have you felt that warm wind? The snow must be melting. The mountains are north, through the North Gate.'
      : !f.skyDone ? "Bram heard stone moving at the Sleeper's Door, north in the mountains. Someone should see what is behind it."
      : !S.tools.dawn ? 'Hollow Pass is open again, south-east of camp. That is where all this began.'
      : !f.won ? 'You have the blade. He has the Stones. Hollow Pass is still open, south-east of camp.'
      : 'All five Stones are humming again. You did that. There are still bounties on the board, if you are bored.';
  };
  const scout0 = scoutHint;
  scoutHint = function () { return scout0().replace(/^Head (\S+) from camp\. There is a place out there you have not found yet\. What I saw: /, 'I saw something $1 of camp once: '); };

  const KEYS = {
    forest: ['The Hedge Maze, south-west of the Old Watchtower. It is black as night in there.', 'And the Moth Nest, north-east of the tower. Too many moths for me.'],
    mount: ['I climbed up there once. There is a Frozen Pond in the west, at the foot of the mountain, and a Wolf Den in the east.', 'I heard bells too, from a Bell Terrace a little north of the den. If anyone hid something, it was in places like those.'],
  };
  const ASK = Hints.ask = {
    'Tamsin the Scout': () => {
      const f = S.flags, t = [];
      if (S.found.stone && !f.stoneSolved && !f.bossDead && sealLeft('forest')) t.push({ q: 'Have you seen any keystones?', a: KEYS.forest });
      if (f.lab0 && !f.bossDead) t.push({ q: 'What lives under the forest?', a: ['Bram says a tree walked down there, long ago. It still drinks through its roots.'] });
      if (S.found.mstone && !f.mountSolved && sealLeft('mount')) t.push({ q: 'Have you seen any keystones?', a: KEYS.mount });
      if (f.mountSolved && !f.lab3) t.push({ q: 'What do you know about the White Alpha?', a: ['Arrows do nothing to it. But I saw it jump once, when an icicle came down.'] });
      if (f.lab3 && !f.mountDone) t.push({ q: 'What lives under the mountain?', a: ['I heard it roar through the ice. Then it went quiet for a bit, like someone out of breath.'] });
      return t;
    },
    'Marl the Prospector': () => {
      const f = S.flags, t = [];
      if (!f.desertSolved && !f.lab1 && sealLeft('desert')) t.push({ q: 'What do you know about the Desert Stone?', a: ['It is south of the bridge, past the red rocks. People say it is sealed with keystones.', 'I have seen old carvings of them in three places: a Buried Vault in the far west, a Mirror Court south of here, and a Sunken Tomb out east, past the Glass Sea.'] });
      else if (f.lab1 && !f.desertDone) t.push({ q: 'What is under the Desert Stone?', a: ['Old halls. Something with iron plates lives down there. A friend of mine broke a good sword on it.', 'He said the only thing it ever ran from was a loud bang.'] });
      return t;
    },
    'Odessa the Shipwright': () => {
      const f = S.flags, t = [];
      if (!f.coastSolved && !f.lab2) t.push({ q: 'What do you know about the Coast Stone?', a: ['It is on the lighthouse rock, in the north. There is a way out to it, but the tide covers it.'].concat(sealLeft('coast') ? ['It is sealed with three keystones. One went down with the Wreck of the Gull, south of here. One is in the Sunken City, to the north. One is buried on the south beach.'] : []) });
      else if (!f.coastDone) t.push({ q: 'What is under the Coast Stone?', a: ['My grandfather saw it once. Arms as long as a ship, in a deep pool.', 'The builders put drains in that place. He never knew why nobody used them.'] });
      return t;
    },
    'Old Cirrus': () => {
      const f = S.flags, t = [];
      if (!f.skySolved && !f.lab4 && sealLeft('sky')) t.push({ q: 'What do you know about the Sky Stone?', a: ['It is sealed with keystones. They were carried off to the islands: the Crystal Garden to the north, the Owl Roost to the east, and the Storm Spire, north-east.'] });
      else if (!f.skyDone) t.push({ q: 'What lives around the Sky Stone?', a: ['A hawk as big as a house. I watch it fly. Even that one has to land sometime.'] });
      return t;
    },
    'Wren the Herbalist': () => {
      const f = S.flags; return S.tools.flippers && !f.coastDone ? [{ q: 'Where is the coast from here?', a: ['East, over the channel. The water is calm there. Saltmere is on the other side, on the Drowned Coast.'] }] : [];
    },
  };

  // =================================================================================================================
  // 7. The wrappers
  // =================================================================================================================
  const count = (id) => { const n = store().n; n[id] = (n[id] || 0) + 1; return n[id]; };
  const tip0 = tipOnce;
  tipOnce = function (id, msg) {
    if (S.tips[id]) return;
    let v = TIP[id];
    if (v === undefined) { const m = TIP_LIKE.find(([re]) => re.test(id)); if (m) v = m[1]; }
    if (v === undefined) return tip0(id, msg);
    if (v === null) { S.tips[id] = 1; return; }
    if (Array.isArray(v)) { if (count('tip_' + id) < v[0]) return; v = v[1]; }
    S.tips[id] = 1; toast(typeof v === 'function' ? v() : v, HINT_TIMES.show);
  };

  const banner0 = banner;
  banner = function (title, sub, ms) {
    if (SWITCH[sub]) return banner0(SWITCH[sub], '', ms);
    const key = title + '|' + sub, v = key in BANNER ? BANNER[key] : BANNER[title];
    if (v === null) return;
    if (v) return banner0(v[0], v[1] || '', ms);
    for (const [re, fn] of BANNER_LIKE) if (re.test(title)) { const w = fn(title, sub || ''); return banner0(w[0], w[1] || '', ms); }
    return banner0(title, sub, ms);
  };

  const toast0 = toast;
  toast = function (html, ms) {
    if (html in TOAST) { if (TOAST[html] === null) return; return toast0(TOAST[html], ms); }
    for (const [re, to] of TOAST_LIKE) if (re.test(html)) return toast0(String(html).replace(re, to), ms);
    return toast0(html, ms);
  };

  const float0 = floatText;
  floatText = function (str, x, y, color) { if (FLOAT[str] === null || floatCut(str, x, y)) return; return float0(str, x, y, color); };

  const item0 = itemGet;
  itemGet = function (title, desc, icon) {
    if (title === 'Keystone') desc = desc.replace(/ Go to it\.$/, '').replace(/^(\d+) more to unseal .*$/, 'Keystones still missing: $1.');
    if (title === "Marl's map") desc = 'Three marks across the desert.';
    return item0(title, desc, icon);
  };

  // The box is opened by the wrapped say(), so by then story_text.js has had its turn, and what is on screen is final.
  const villain = (name) => name === '???' || name === 'Vane';
  const say0 = say;
  say = function (name, pages, done, topics) {
    if (villain(name)) return say0(name, pages, done, topics);
    const ask = ASK[name] ? ASK[name]() : [];
    if (ask.length && (topics || !done)) topics = ask.concat(topics || []); // someone who is handing something over is not asked questions at the same time
    say0(name, pages, done, topics);
    if (!Dlg.pages) return;
    const now = fixPages(Dlg.pages);
    if (now.join('\n') !== Dlg.pages.join('\n')) { Dlg.pages = now; fitDialog(now); setPage(now[0]); }
    now.forEach(hear);
  };
  const pick0 = pickTopic;
  pickTopic = function (i) {
    const t = Dlg.menu && i >= 0 && Dlg.topics && Dlg.topics[i];
    if (t) { t.a = fixPages(t.a); t.a.forEach(hear); }
    return pick0(i);
  };
  const tm0 = TOPICS.maren; TOPICS.maren = () => tm0().map((t) => (t.q === 'What should I do now?' ? { q: 'Where would you look next?', a: t.a } : t));

  // words on the Quests and Journal panels
  const PANEL = [
    ['Five Stones went sour. Set them right one at a time, in this order. Each one opens the road to the next.', 'Five Stones went sour, one in each land.'],
    ['Vane holds all five Stones. Take them back.', 'Vane holds all five Stones.'],
    ['Each one you meet is drawn here, with notes on how to handle it.', 'Each one you meet is drawn here.'],
    ['None yet. Read signs and tablets, and ask Bram at camp about the Stones.', 'None yet.'],
  ];
  const panel0 = openPanel;
  openPanel = function (kind, html, locked) { for (const [a, b] of PANEL) if (html.indexOf(a) >= 0) html = html.replace(a, b); return panel0(kind, html, locked); };

  // With nowhere to point, the arrow on the goal line becomes a plain gold mark
  const DOT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5l6 7-6 7z" fill="#d98a1a"/><path d="M12 5l-6 7 6 7z" fill="#ffd75e"/></svg>';
  let dot = null;
  const hud0 = hudFrame;
  hudFrame = function () {
    hud0();
    const no = !objCache || objCache.x === undefined;
    if (objCache && objShown !== null && objCache.text !== objShown) refreshHUD(); // a new aim shows at once, not at the next heart or coin
    if (no !== dot) { dot = no; $('objArrow').innerHTML = no ? DOT : ICONS.arrow; }
  };

  // ---------- Noticing that someone is stuck ----------
  const dc0 = damageCreature;
  damageCreature = function (c, dmg, dx, dy) {
    const hp = c.hp; dc0(c, dmg, dx, dy);
    if (!FOE_HINTS[c.type] || c.dead) return;
    const h = store(); if (h.n['foe_' + c.type] < 0) return;
    if (c.hp < hp) { h.n['foe_' + c.type] = 0; return; }
    if (count('foe_' + c.type) >= HINT_TIMES.foeMisses) { h.n['foe_' + c.type] = -1; hint('foe_' + c.type, FOE_HINTS[c.type]); }
  };
  const hurt0 = hurtPlayer;
  hurtPlayer = function (dmg, x, y) {
    const was = Game.dead > 0, r = hurt0(dmg, x, y);
    if (!was && Game.dead > 0 && Game.boss) { const d = store().deaths; d[Game.boss.type] = (d[Game.boss.type] || 0) + 1; Hints.fight = null; }
    return r;
  };
  function watchBoss(dt) {
    const L = labOf(), c = (L && inArena(L) && creatures.find((q) => q.type === L.boss && !q.dead)) || Game.boss, T = HINT_TIMES.boss, say2 = c && BOSS_HINTS[c.type]; // in an arena the fight goes on while the boss is out of sight
    if (!c) return;
    let F = Hints.fight;
    if (!F || F.c !== c) F = Hints.fight = { c, type: c.type, t: 0, quiet: 0, mark: c.hp, shown: 0 };
    if (!say2) return;
    F.t += dt; F.quiet += dt;
    if (c.hp > F.mark) F.mark = c.hp; // it healed
    if (F.mark - c.hp >= c.maxHp * T.progress) { F.mark = c.hp; F.quiet = 0; }
    const lost = store().deaths[c.type] || 0, want = F.shown === 0 ? F.quiet >= T.first || (lost >= T.deaths[0] && F.t >= T.deathWait) : F.shown === 1 ? F.quiet >= T.second || (lost >= T.deaths[1] && F.t >= T.deathWait * 2) : false;
    if (want) { hint('boss_' + c.type + '_' + (F.shown + 1), say2[F.shown]); F.shown++; }
  }
  function watchPuzzles(dt) {
    if (Game.boss || !S.flags.prologue) return;
    for (const q of PUZZLES) {
      if (!q.on()) continue;
      const id = typeof q.id === 'function' ? q.id() : q.id, all = store().pz, z = all[id] || (all[id] = { t: 0, n: 0 }), T = HINT_TIMES[q.times || 'puzzle'];
      if (q.mark) { const m = q.mark(); if (z.m !== m) { z.m = m; z.t = 0; z.n = 0; } }
      z.t += dt;
      if (z.n < 2 && z.t >= T[z.n]) { const words = typeof q.say === 'function' ? q.say() : q.say; hint('puzzle_' + id + '_' + (z.n + 1), words[z.n]); z.n++; }
      return; // one puzzle at a time
    }
  }
  /* The controls, each the first time it is needed. (The attack and dodge tips existed, but never showed: they hang on
     firstSight(), and that skips the small canyon slimes.) */
  function teach() {
    if (Saga.lock || Game.cine) return;
    if (!S.flags.prologue) {
      const left = creatures.filter((c) => c.pro && !c.dead);
      if (left.some((c) => dist(c.x, c.y, P.x, P.y) < 190)) { if (!S.tips.s_slimelet) tipOnce('s_slimelet', ''); else if (left.length < 3) tipOnce('proDodge', ''); }
    } else if (!S.tips.bag && (Object.keys(S.tools).length || S.inv.sunpetal + S.inv.resin + S.inv.reed > 0)) tipOnce('bag', '');
    if (Game.target) tipOnce('act', '');
  }
  const us0 = updateSystems;
  updateSystems = function (dt) {
    us0(dt); teach();
    watchBoss(dt);
    Hints.tick += dt; if (Hints.tick < 0.5) return;
    watchPuzzles(Hints.tick); Hints.tick = 0;
  };
}
