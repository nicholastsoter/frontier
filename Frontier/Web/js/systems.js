'use strict';
/* systems.js: quests, puzzles, interactions, discovery, rest and respawn.
   Story beats are keyed on flags in S.flags, so the player can reach them in any order. */

const timers = [];
function after(t, fn) { timers.push({ t, fn }); }
function tipOnce(id, msg) { if (S.tips[id]) return; S.tips[id] = 1; toast(msg, 6500); }
const lanternRadius = () => (inMaze() ? 96 : 150) * S.p.lanternR; // the maze swallows most of the light
const landmark = (id) => LANDMARKS.find((l) => l.id === id);

// ---------- Objective shown on the HUD ----------
function objective() {
  if (!S.flags.prologue) return sagaObjective(0);
  const f = S.flags, at = (id) => { const l = landmark(id); return { x: l.x * TILE, y: l.y * TILE }; };
  const maren = { x: 36.7 * TILE, y: 54.5 * TILE };
  if (f.bossDead) {
    if (!f.reported) return Object.assign({ text: 'Tell Captain Maren the forest Stone is fixed' }, maren);
    if (!f.overlook) return Object.assign({ text: 'The North Gate is open. Go through it, north of the Humming Stone' }, at('overlook'));
  } else {
    if (f.lab0) return labGoal(0);
    if (f.stoneSolved) return Object.assign({ text: 'Defeat the Thorn King, the giant boar at the Humming Stone' }, at('stone'));
    if (S.tools.lantern && sealLeft('forest')) return keyGoal('forest');
    if (!f.metMaren && !S.tools.lantern) return Object.assign({ text: 'Talk to Captain Maren by the campfire' }, maren);
    if (!S.tools.lantern) return Object.assign({ text: 'Take the north trail into the forest and search the Old Watchtower' }, at('lookout'));
    return Object.assign({ text: S.found.stone ? 'Turn on your lantern at the Humming Stone, read the dots on the pillars, and ring them 1 to 4' : 'Find the Humming Stone, east of the Old Watchtower' }, at('stone'));
  }
  if (f.reported && f.overlook) {
    if (!f.bridgeFixed) return { text: 'Odo can rebuild the Canyon Bridge to the desert. Bring him 6 pine resin, 6 marsh reeds and 25 coins', x: 31.7 * TILE, y: 55.1 * TILE };
    if (!f.desertSolved && sealLeft('desert')) return keyGoal('desert');
    if (!f.desertSolved) return Object.assign({ text: S.found.dstone ? 'Touch the Desert Stone, watch its pillars, then ring them in the same order' : 'Cross the Canyon Bridge south of camp and find the Desert Stone' }, at('dstone'));
    if (!f.desertDone && f.lab1) return labGoal(1);
    if (!f.desertDone) return Object.assign({ text: 'Defeat the Scorpion Queen at the Desert Stone' }, at('dstone'));
    const so = sagaObjective(1); if (so) return so;
    if (!f.mountSolved && S.found.lodge && sealLeft('mount')) return keyGoal('mount');
    if (!f.mountSolved) return Object.assign({ text: S.found.mstone ? 'Ring all four pillars of the Mountain Stone so they sound together. Be quick' : 'The sea wind has melted the snow on the mountain road. Go through the North Gate and follow the ridge road east' }, at(S.found.lodge || S.found.mstone ? 'mstone' : 'overlook'));
    if (!f.mountDone && f.lab3) return labGoal(3);
    if (!f.mountDone) return Object.assign({ text: 'Defeat the White Alpha at the Mountain Stone' }, at('mstone'));
    const so2 = sagaObjective(2); if (so2) return so2;
  }
  const todo = todoList()[0];
  if (todo) return { text: todo.t + '. ' + todo.s, x: todo.x, y: todo.y };
  return { text: 'Everything on the frontier is done for now. New bounties are posted every day' };
}
const sealLeft = (id) => Math.max(0, SEALS[id].need - (S.keys[id] || 0));
function keyGoal(id) {
  const c = W.props.filter((p) => p.kind === 'chest' && p.reward.key === id && !S.opened[p.id]).sort((a, b) => dist(a.x, a.y, P.x, P.y) - dist(b.x, b.y, P.x, P.y))[0];
  return { text: 'A seal holds ' + SEALS[id].stone + ' shut. Find ' + sealLeft(id) + ' more keystone' + (sealLeft(id) === 1 ? '' : 's') + '. ' + SEALS[id].where, x: c && c.x, y: c && c.y };
}
function sealed(id, solvedFlag) {
  if (S.flags[solvedFlag] || !sealLeft(id)) return false;
  sfx('deny'); toast('A seal holds the pillars still. You need ' + sealLeft(id) + ' more keystone' + (sealLeft(id) === 1 ? '' : 's') + '. ' + SEALS[id].where + '.', 5000);
  return true;
}
/** Everything still open, most useful first. The HUD shows the first entry; the journal shows them all. */
function todoList() {
  const f = S.flags, L = [];
  const at = (id) => { const l = landmark(id); return [l.x * TILE, l.y * TILE]; };
  const add = (t, s, pos) => L.push({ t, s, x: pos ? pos[0] : undefined, y: pos ? pos[1] : undefined });
  const nearest = (list) => list.sort((a, b) => dist(a[0], a[1], P.x, P.y) - dist(b[0], b[1], P.x, P.y))[0];
  if (bountiesReady()) add('Collect your bounty reward', 'At the board in Base Camp', [34.5 * TILE, 49.4 * TILE]);
  if (!S.tools.whistle) add(f.fenwickMet ? 'Bring Fenwick 3 marsh reeds' : 'Visit Fenwick the reed-cutter in the Marsh', f.fenwickMet ? 'You have ' + S.inv.reed + '. Cut tall reeds in the Marsh' : 'Follow the east trail from camp', at('hut'));
  else if (!f.causewaySolved) add('Raise the Sunken Road', 'Stand on one plate and whistle a Moss Turtle onto the other', at('causeway'));
  Object.keys(VILLAGERS).forEach((w) => { const q = VILLAGERS[w].quest; if (q && f['q_' + w] === 1) add(q.label, 'Then talk to them in Base Camp', [W.props.find((p) => p.who === w).x, W.props.find((p) => p.who === w).y]); });
  if (!f.cairnSolved) add('Solve the Stone Yard', 'West of camp. Push both stone blocks into the slots', at('cairn'));
  if (S.tools.hook) [['thorn', '47,48'], ['oak', '11,22'], ['mire', '85,40']].forEach(([id, k]) => { if (!S.cut[k]) add('Cut the thorn wall at the ' + landmark(id).name, 'Swing at the thorns with your Thorn Cutter', at(id)); });
  if (f.askedBog && !S.up.bog) add(f.ore ? 'Bring the bog iron and 4 marsh reeds to Garrick' : "Fetch the bog iron from Ironjaw's Island for Garrick", f.ore ? 'He will forge a Bogsteel Blade in Reedhaven' : 'Optional. Swim out north-east of Reedhaven. Old Ironjaw is lying on it', f.ore ? [110 * TILE, 75.2 * TILE] : [126.5 * TILE, 67.5 * TILE]);
  if (f.bridgeFixed && !S.tools.shovel) add(f.metMarl ? 'Clear the Scorpion Pit for Marl' : 'Talk to Marl the prospector at the Palm Oasis', 'He has a shovel, and the desert is full of buried things', [57.4 * TILE, 87.4 * TILE]);
  if (f.marlMap && (f.mapStep || 0) < MAP_DIGS.length) { const d = MAP_DIGS[f.mapStep || 0]; add("Follow Marl's map", d.clue, [d.at[0] * TILE, d.at[1] * TILE]); }
  if (!f.snapjawDead) add('Defeat Old Snapjaw', 'A huge snapper under the Sunken Bell, in the south-east Marsh', at('bell'));
  CAVES.forEach((cv) => { const ch = W.props.find((p) => p.kind === 'chest' && p.reward === cv.chest); if (S.found[cv.id] && ch && !S.opened[ch.id]) add('Explore ' + cv.name, cv.boss ? 'A cave with something big in it, and a chest worth the fight' : 'A cave with a chest at the back', [cv.mouth[0] * TILE, cv.mouth[1] * TILE]); });
  if (!S.chal.meadow) add('Beat the Meadow Arena', 'Blow the horn in the stone ring north-east of camp, off the marsh road', at('den'));
  if (f.bridgeFixed && !S.chal.desert) add('Beat the Desert Arena', 'Blow the horn in the far south-east of the desert', at('arena2'));
  const open = (y, x) => (y > MT.zy * TILE && y < (MT.zy + MT.zh) * TILE ? f.coastDone : x > 93 * TILE ? (y < 61 * TILE ? f.coastDone : y < 91 * TILE ? true : f.bridgeFixed) : y < 9 * TILE ? f.bossDead : y > 72 * TILE ? f.bridgeFixed : true);
  const chests = W.props.filter((p) => p.kind === 'chest' && !S.opened[p.id] && !(p.lock && !f[p.lock]) && open(p.y, p.x) && W.reach[ti(Math.floor(p.x / TILE), Math.floor(p.y / TILE))]).map((p) => [p.x, p.y]);
  const places = LANDMARKS.filter((l) => !S.found[l.id] && open(l.y * TILE, l.x * TILE)).map((l) => [l.x * TILE, l.y * TILE]);
  if (places.length) add(places.length + (places.length === 1 ? ' place' : ' places') + ' not found yet', 'Follow the arrow to the nearest one', nearest(places));
  if (S.tools.lantern) { const g = W.props.filter((p) => p.kind === 'glyph' && !S.opened[p.id] && open(p.y)).map((p) => [p.x, p.y]); if (g.length) add(g.length + ' hidden ' + (g.length === 1 ? 'mark' : 'marks') + ' left to dig up', 'Turn your lantern on. The arrow points to the nearest one', nearest(g)); }
  if (UPGRADES.some((u) => (S.up[u.id] || 0) < u.levels.length)) add('Odo still has upgrades to make', 'Bring him supplies, coins and crystal shards', [31.7 * TILE, 55.1 * TILE]);
  return L;
}

// ---------- Dialogue ----------
// Villagers explain the story in plain words. Each has topics the player can ask about.
const TOPICS = {
  maren: () => [
    { q: 'What should I do now?', a: [marenHint()] },
    { q: 'Why are the animals wild?', a: [
      'About a month ago the animals changed. Boars that used to run from people started charging them. Their eyes glow purple, and when they are not fighting they all wander north.',
      'They are not evil. They are hearing something that hurts them, and it is making them wild.'] },
    { q: 'What is the Humming Stone?', a: [
      'A tall standing stone in the forest north of here. It has hummed one steady note for as long as anyone remembers.',
      'A month ago the note went sour. That was the same week the animals changed. Old Bram, our mapmaker, knows the history. Ask him.'] },
    { q: 'What are bounties?', a: [
      'Jobs I pin to the board behind me. Three new ones every morning: thin out the wild animals, gather supplies, or track down that day\'s Elder.',
      'Finish one, collect your coins at the board, and spend them with Odo.'] },
  ],
  bram: () => {
    const t = [
      { q: 'Who built the Stones?', a: [
        'A people called the Stonekeepers, long before this camp. My grandmother was one of the last.',
        'They set five Humming Stones, one in each land: forest, desert, coast, mountain and sky. Their tablet still stands at the Still Pond, south-east of camp.'] },
      { q: 'What are the Stones for?', a: [
        'Together the five hum one steady note, like a lullaby. It keeps something asleep under the northern mountains. The Stonekeepers called it the Sleeper.',
        'If even one Stone goes out of tune, the lullaby breaks. The Sleeper stirs, and its call reaches the animals first. That is why they walk north.'] },
      { q: 'What is the Sleeper?', a: [
        'Nobody alive has seen it. The old songs say it is as big as a hill, and that the mountains grew over it while it slept.',
        'The songs agree on one thing. It does not hate us. It simply would not notice us, and that is worse.'] },
    ];
    if (S.flags.bossDead) t.push({ q: 'I fixed the forest Stone. What now?', a: [
      'Then you have done what my family could not. That is one Stone of five.',
      'The animals are still heading north, so the other Stones must be off too. The desert first, once the bridge is rebuilt. Then the coast, then the mountains when the snow clears.'] });
    return t;
  },
  tamsin: () => [
    { q: 'Where should I explore?', a: [scoutHint()] },
    { q: 'Any tips for fighting?', a: [
      'Every animal warns you before it attacks. Boars shake. Moths puff up. Snappers blow bubbles.',
      'See the warning, dodge, then hit back while it recovers. Do not stand there trading blows.',
      'Low on hearts? Drink a tonic or come back to the fire. Animals you beat return when you rest.'] },
    { q: 'What is blocking the paths?', a: [
      'Thorn walls. Too thick for a normal blade. The captain has a cutter she lends to people who have earned it.',
      'The North Gate is sealed until the Humming Stone is fixed. And the Canyon Bridge south is broken, so nobody reaches the desert yet.'] },
    { q: 'What are Elders?', a: [
      'The oldest animal of each kind. They have heard the sour note the longest, so they are bigger and meaner.',
      'One turns up somewhere new each day, and I mark it on the bounty board. Beat it and it drops a crystal shard. Odo needs those for his best work.'] },
  ],
  fenwick: () => [
    { q: 'Why is the marsh dangerous?', a: [
      'The snappers used to stay in the deep water. Since the hum went sour they come right up to the boardwalks.',
      'Go and listen to the old bell south-east of here. It is tuned to the Stone. While it rings flat, the marsh is not safe.'] },
    { q: 'Tell me about Moss Turtles', a: [
      'Gentle as cows and heavy as boulders. The sour note does not seem to bother them. Too slow to care, maybe.',
      'Hit one and it only hides in its shell. Blow a reed whistle and it walks over and sits down right where you stood.'] },
  ],
};
function marenHint() {
  const f = S.flags;
  return !S.tools.lantern ? 'Take the north trail into the forest. The Old Watchtower is at the end of it, and the lantern is in a chest there.'
    : !f.stoneSolved ? 'The Humming Stone is east of the Watchtower. Turn your lantern on near its four pillars to see the numbers, then ring them one to four.'
    : !f.bossDead ? 'That giant boar by the Stone has heard the sour note longer than any animal. Beat it and the Stone can be set right.'
    : !f.reported ? 'You have something to show me, I think.'
    : !f.overlook ? 'The North Gate is open. Go through it, north of the Humming Stone, and tell me what you see from the overlook.'
    : !f.bridgeFixed ? 'One Stone fixed, four to go. The desert Stone is next. Odo can rebuild the Canyon Bridge if you bring him 6 pine resin, 6 marsh reeds and 25 coins.'
    : !f.desertDone ? 'The bridge is up. The Desert Stone is south-west, past the red rocks. Rest at the oasis fire on the way.'
    : !S.tools.flippers ? 'Two Stones fixed. The third is on the Drowned Coast, far to the east, and deep water is in the way. Go through the marsh into the Deep Swamp and ask Wren in Reedhaven how her people cross it. Leave the mountains for later: the high road is still snowed in.'
    : !f.coastDone ? 'You have your flippers. Swim the channel east of Reedhaven to the Drowned Coast and find its Stone at the lighthouse. The mountains can wait until the snow clears.'
    : !f.mountDone ? 'Three Stones fixed, and the sea wind has melted the snow on the mountain road. Now go through the North Gate and follow the ridge east to the Mountain Stone.'
    : !f.skyDone ? "Four Stones. They say the Sleeper's Door has opened, in the far north-east of the mountains, and that a stair behind it climbs into the clouds. The last Stone must be up there."
    : !f.won ? 'He took them. All five. Then we take them back. The pass where we found you is open again, south-east of camp. Whatever that voice told you to do, do it.'
    : 'All five Stones hum true again, and the Sleeper is gone for good. You did that. The frontier still needs looking after: bounties, arenas, and whatever you have not found yet.';
}
function scoutHint() {
  let best = null, bd = 1e9;
  for (const l of LANDMARKS) {
    if (S.found[l.id] || (l.id === 'overlook' && !S.flags.bossDead)) continue;
    // never point at somewhere the story has not opened yet, so the scout and the objective always agree
    if (l.y >= OVER_H || (l.x > 93 && l.y < 61 && !S.flags.coastDone) || (l.x >= 138 && !S.tools.flippers) || (l.y > 72 && !S.flags.bridgeFixed) || (l.y < 9 && !S.flags.bossDead) || (l.id === 'trail' && !S.flags.stolen)) continue;
    const d = dist(l.x, l.y, CAMP.x, CAMP.y);
    if (d < bd) { bd = d; best = l; }
  }
  if (!best) return 'You have found every place I know of. Check the bounty board, or light your lantern and look for hidden marks in the ground.';
  const dirs = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const dir = dirs[Math.round(Math.atan2(best.y - CAMP.y, best.x - CAMP.x) / (Math.PI / 4) + 8) % 8];
  return 'Head ' + dir + ' from camp. There is a place out there you have not found yet. What I saw: ' + best.sub.charAt(0).toLowerCase() + best.sub.slice(1) + '.';
}
function talk(who) {
  const f = S.flags;
  if (sagaTalk(who)) return;
  if (who === 'maren') {
    if (f.bossDead && !f.reported) {
      f.reported = 1; f.metMaren = 1;
      return say('Captain Maren', [
        'You fixed it. I can hear it from here: one clean note.',
        'And the North Gate opened by itself? Then Bram is right. The Stone is not just a sound. It is one part of a lock.',
        'There are four more Stones, and the animals are still heading north, so this is not over. Take my thorn cutter. It will get you through the thorn walls you have walked past.',
      ], () => { S.tools.hook = 1; gainXP(50, P.x, P.y); itemGet('Thorn Cutter', TOOLS.hook.desc, 'hook'); saveState(); });
    }
    if (!f.metMaren) {
      f.metMaren = 1;
      return say('Captain Maren', [
        'Good, you made it. I am Maren, captain of this camp. Rest at the fire whenever you like: it heals you and saves your progress.',
        'Here is the trouble. The animals around here have turned wild. Their eyes glow purple and they attack on sight.',
        'It started when the Humming Stone in the forest began to sound wrong. I need you to go and fix it.',
        'First take the north trail to the Old Watchtower. The people who built the Stone left a lantern there, and you will need it. Ask me anything before you go.',
      ], () => { gainXP(10, P.x, P.y); saveState(); }, TOPICS.maren());
    }
    return say('Captain Maren', [marenHint()], null, TOPICS.maren());
  }
  if (who === 'odo') {
    if (!f.metOdo) {
      f.metOdo = 1;
      return say('Odo the Tinker', [
        'I am Odo. I make things. Bring me healing herbs and I will brew tonics that restore your hearts.',
        'Bring me pine resin, reeds, coins from bounties and crystal shards, and I will improve your blade, boots, coat and lantern.',
      ], openWorkshop);
    }
    return openWorkshop();
  }
  if (who === 'mira') {
    if (!f.metMira) { f.metMira = 1; return say('Mira the Trader', ['Welcome to the trading post. I buy herbs, resin and reeds, and I sell tonics and supplies.', 'I also get one crystal shard a day, and now and then something special. Have a look.'], openShop); }
    return openShop();
  }
  if (VILLAGERS[who]) {
    const v = VILLAGERS[who], p = W.props.find((q) => q.who === who), q = v.quest, qk = 'q_' + who;
    if (q && f[qk] !== 2 && p.said >= 1) {
      const ready = q.need ? canAfford(q.need) : !!q.flag();
      if (f[qk] === 1 && ready) { if (q.need) pay(q.need); f[qk] = 2; return say(v.name, [q.thanks], () => { giveReward(q.reward, P.x, P.y); saveState(); }); }
      if (!f[qk]) { f[qk] = 1; refreshHUD(); return say(v.name, [q.ask]); }
      if (p.said % 2 === 0) { p.said++; return say(v.name, [q.ask]); }
    }
    let line = v.lines[p.said % v.lines.length];
    if (who === 'v4' && f.snapjawDead && p.said % 3 === 1) line = 'You beat Old Snapjaw? Then I owe you a fish. The whole marsh owes you one.';
    if (f.desertDone && p.said % v.lines.length === 0) line = 'Two Stones fixed, they say. The boars near my fence have been calmer all week. Thank you.';
    p.said++;
    return say(v.name, [line]);
  }
  if (who === 'marl') {
    if (S.tools.shovel && !f.marlMap) return say('Marl the Prospector', ['One more thing. I found this map years ago, in a dead explorer\'s pack. Three marks, and I only ever worked out the first.', 'They say he buried his kit before the desert took him. Good armor, if the story is true. You have the shovel now. It is yours to find.', MAP_DIGS[0].clue], () => { f.marlMap = 1; f.mapStep = 0; itemGet("Marl's map", 'Three marks across the desert. Dig them up in order.', 'compass'); saveState(); });
    if (S.tools.shovel && (f.mapStep || 0) < MAP_DIGS.length) return say('Marl the Prospector', ['Still chasing that map? Here is what it says next.', MAP_DIGS[f.mapStep || 0].clue]);
    if (S.tools.shovel) return say('Marl the Prospector', ['Dig wherever you see a sandy X. And there is a big hollow mound out in the Far Dunes, east through the gap in the cliffs. I never dared open it.']);
    const pit = W.props.find((q) => q.guard === 'pit');
    if (S.opened[pit.id]) return say('Marl the Prospector', ['You cleared the Scorpion Pit? Then you have earned this. It has dug up half this desert.'], () => { S.tools.shovel = 1; gainXP(25, P.x, P.y); itemGet('Shovel', TOOLS.shovel.desc, 'shovel'); saveState(); });
    f.metMarl = 1;
    return say('Marl the Prospector', ['Marl. I dig for a living. This desert is full of buried things, each marked with a sandy X.', 'My claim is the Scorpion Pit, south-east of here, and the scorpions took it. Clear them out and open the chest, and my spare shovel is yours.']);
  }
  if (who === 'wren') {
    if (S.inv.reed >= 3 && S.p.tonics < S.p.maxTonics) return say('Wren the Herbalist', ['Three reeds? I will boil you a tonic for those. There.'], () => { S.inv.reed -= 3; S.p.tonics++; sfx('pick'); refreshHUD(); });
    const line = ['Welcome to Reedhaven. Few come this deep. Rest at our fire; you can travel between fires you have rested at.', 'Mind the Bog Toads. Watch for the ring on the ground and step out of it before they land.', 'South-east of here the ground drips into a hole we call the Slime Den. Whatever you cut down there comes back as two.', 'Bring me 3 marsh reeds and I will boil you a tonic, any time your pouch has room.'];
    f.wren = (f.wren || 0) + 1;
    return say('Wren the Herbalist', [line[(f.wren - 1) % line.length]]);
  }
  if (who === 'bram') return say('Bram the Mapmaker', [f.metBram ? 'Back for more old stories?' : 'I am Bram. I draw the maps. My family looked after the Humming Stone for six generations, before people forgot what it was for.'], () => { f.metBram = 1; }, TOPICS.bram());
  if (who === 'tamsin') return say('Tamsin the Scout', [f.metTamsin ? 'Where to next?' : 'Tamsin, camp scout. I know what is out there and what bites.'], () => { f.metTamsin = 1; }, TOPICS.tamsin());
  if (who === 'fenwick') {
    const give = () => { S.inv.reed -= 3; S.tools.whistle = 1; gainXP(25, P.x, P.y); itemGet('Reed Whistle', TOOLS.whistle.desc, 'whistle'); saveState(); };
    if (S.tools.whistle) {
      return say('Fenwick', [f.causewaySolved ? 'You raised the Sunken Road! My grandmother always said a turtle could do it.'
        : 'North of here are two stone plates in front of a road under the water. Both must be pressed at the same time. You are one person. A Moss Turtle is very heavy.'], null, TOPICS.fenwick());
    }
    if (!f.fenwickMet) {
      f.fenwickMet = 1;
      return say('Fenwick', [
        'Careful near the water, friend. See bubbles? That is a Marsh Snapper waiting for you.',
        'I am Fenwick. I cut reeds and carve whistles. Bring me 3 marsh reeds and I will carve you one. Moss Turtles will follow it anywhere.',
      ], () => { if (S.inv.reed >= 3) say('Fenwick', ['Oh, you have three already. One moment... there. Blow it where you want a Moss Turtle to sit.'], give); });
    }
    if (S.inv.reed >= 3) return say('Fenwick', ['Three good reeds. One moment... there. Blow it where you want a Moss Turtle to sit.'], give);
    return say('Fenwick', ['I need 3 marsh reeds to carve a whistle. You have ' + S.inv.reed + '. Cut the tall reeds with your blade, or take them from snappers.'], null, TOPICS.fenwick());
  }
}

// ---------- Interactions ----------
function canInteract(p) {
  if (!p.act || p.gone) return false;
  const sc = sagaCan(p); if (sc !== undefined) return sc;
  if (p.kind === 'chest') return !S.opened[p.id];
  if (p.kind === 'glyph') return !S.opened[p.id] && p.vis > 0.5;
  if (p.kind === 'lever') return !S.flags[W.rooms[p.room].flag];
  if (p.kind === 'mirror') return !S.flags.mirrorSolved;
  if (p.kind === 'dig') return !S.opened[p.id] && mapDigOn(p);
  if (p.kind === 'pillar') return p.set === 4 ? !S.flags.bellSolved : p.set === 3 ? !S.flags.mountSolved : p.set === 2 ? !S.flags.desertSolved : !S.flags.stoneSolved;
  if (p.kind === 'horn') return !Chal;
  return true;
}
function findTarget() {
  let best = null, bd = 1e9;
  for (const p of W.props) {
    if (!canInteract(p)) continue;
    const d = dist(P.x, P.y, p.x, p.y) - p.r;
    if (d < 30 && d < bd) { bd = d; best = p; }
  }
  Game.target = best;
}
function interact() {
  const p = Game.target;
  if (!p) return;
  if (sagaInteract(p)) return;
  switch (p.kind) {
    case 'campfire': return openFire(p);
    case 'board': return openBoard();
    case 'npc': sfx('talk'); return talk(p.who);
    case 'sign': sfx('talk'); return say(p.title, p.text);
    case 'note': case 'bell': case 'door': {
      const l = LORE[p.lore];
      sfx(p.kind === 'bell' ? 'bell' : 'talk');
      return say(l.title, l.text, () => { if (!S.lore[p.lore]) { S.lore[p.lore] = 1; gainXP(8, P.x, P.y); toast('Note added to your journal'); saveState(); } });
    }
    case 'chest':
      if (p.lock && !S.flags[p.lock]) { sfx('deny'); return say('Sealed chest', [p.lockMsg]); }
      if (p.guard && creatures.some((c) => c.guard === p.guard && !c.dead)) { sfx('deny'); return say('Guarded chest', ['The animals guarding this chest will not let you near it. Defeat all of them first.']); }
      S.opened[p.id] = 1; sfx('open'); burst(p.x, p.y - 10, '#ffe27a', 14, 90);
      giveReward(p.reward, p.x, p.y); saveState();
      return;
    case 'glyph':
      S.opened[p.id] = 1; sfx('open'); burst(p.x, p.y, PAL.res, 16, 100); ringFx(p.x, p.y, 50, 'rgba(185,140,255,.8)');
      toast('You dig at the hidden mark.'); giveReward(p.reward, p.x, p.y); saveState();
      return;
    case 'horn': return startChallenge(p.arena);
    case 'dig':
      if (!S.tools.shovel) { sfx('deny'); return say('Sandy X', ['Something is buried here, too deep to scrape out by hand. Marl the prospector at the Palm Oasis has a shovel.']); }
      if (p.map) return mapDig(p);
      S.opened[p.id] = 1; sfx('open'); burst(p.x, p.y, '#d6b25f', 18, 110); toast('You dig up a buried box.'); giveReward(p.reward, p.x, p.y); saveState();
      return;
    case 'cave': case 'exit': {
      if (p.buried && !S.flags.tombDug) {
        if (!S.tools.shovel) { sfx('deny'); return say('Mound of sand', ['The sand here sounds hollow. There is a cave under it, but you need a shovel. Marl the prospector at the Palm Oasis has one.']); }
        S.flags.tombDug = 1; p.act = 'Enter cave'; sfx('open'); shake(4); burst(p.x, p.y, '#d6b25f', 30, 140, 4); banner('Sunken Tomb uncovered', 'A stair leads down'); saveState();
        return;
      }
      const cv = CAVES.find((q) => q.id === p.cave), to = p.kind === 'cave' ? cv.inside : cv.outside;
      fade(true); sfx('push');
      after(0.45, () => { P.x = to[0]; P.y = to[1]; P.slide = null; Game.cam.x = P.x; Game.cam.y = P.y; S.cave = p.kind === 'cave' ? cv.id : null; fade(false); if (p.kind === 'cave') { banner(cv.name, 'Underground'); if (!S.tools.lantern) tipOnce('cavedark', 'It is very dark down here. A lantern would let you see much farther.'); } saveState(); });
      return;
    }
    case 'mirror':
      p.m.s ^= 1; sfx('clink'); traceBeam();
      if (W.beamHit) { S.flags.mirrorSolved = 1; sfx('solve'); shake(4); gainXP(50, P.x, P.y); banner('Mirror Court solved', 'The chest outside unlocks'); saveState(); }
      return;
    case 'stone':
      if (p.set === 3) {
        sfx('bell');
        return say('The Mountain Stone', [S.flags.mountDone ? 'The Mountain Stone hums one clean, steady note. Four Stones are in tune now.' : S.flags.mountSolved ? 'The Stone is ringing loudly. Wolves are howling.' : 'This Stone is frozen silent. Ring all four pillars around it so they sound together. Each one stops ringing after a few seconds, so run.']);
      }
      if (p.set === 2) {
        if (!S.flags.desertSolved) return simonPlay();
        sfx('bell');
        return say('The Desert Stone', [S.flags.desertDone ? 'The Desert Stone hums one clean, steady note. Two Stones are fixed now.' : 'The Stone is ringing loudly. The sand is moving.']);
      }
      sfx('bell');
      if (!S.flags.stoneSolved) return say('The Humming Stone', ['The Stone hums a flat, sour note. This is what is driving the animals wild.',
        P.lantern ? 'In your lantern light, glowing dots show on each of the four pillars: one, two, three and four.' : 'Four pillars stand around it. They look blank. Maybe a lantern would show more.']);
      return say('The Humming Stone', [S.flags.bossDead ? 'The Stone hums one clean, steady note now. This one is fixed.' : S.flags.lab0 ? 'The Stone is still sour. Its note is coming from the cave that opened beside it.' : 'The Stone is ringing loudly. Something is coming.']);
    case 'pillar': return ringPillar(p);
    case 'lever':
      W.blocks.forEach((b) => { if (b.room === p.room) { b.tx = b.home[0]; b.ty = b.home[1]; b.ox = 0; b.oy = 0; } });
      sfx('push'); toast('The blocks slide back to where they started.');
      return;
    case 'spyglass': return overlookScene();
  }
}
/** Marl's map: a mark only shows once the one before it has been dug up. */
function mapDigOn(p) { return !p.map || (S.flags.marlMap && (S.flags.mapStep || 0) === p.map - 1); }
function mapDig(p) {
  const d = MAP_DIGS[p.map - 1], last = p.map === MAP_DIGS.length, f = S.flags;
  S.opened[p.id] = 1; f.mapStep = p.map; sfx('open'); shake(3); burst(p.x, p.y, '#d6b25f', 22, 120);
  const r = last && S.armor.boots ? { marks: 60, xp: 40 } : p.reward; // an old save may already wear the greaves from the tomb
  if (last) { toast("You dig up the lost explorer's kit."); giveReward(r, p.x, p.y); after(2.6, () => banner("Marl's map is finished", 'The last of the buried kit is yours')); }
  else { toast('You dig up a buried box.'); giveReward(r, p.x, p.y); after(0.6, () => say(d.found[0], [d.found[1]], () => banner("Marl's map", MAP_DIGS[p.map].clue))); }
  saveState();
}
function giveReward(r, x, y) {
  const got = [];
  Object.keys(ITEMS).forEach((k) => { if (r[k]) { addItem(k, r[k], true); got.push(r[k] + ' ' + ITEMS[k].name); } });
  if (r.xp) gainXP(r.xp, x, y);
  if (r.key) { S.keys[r.key] = (S.keys[r.key] || 0) + 1; const left = sealLeft(r.key); itemGet('Keystone', left ? left + ' more to unseal ' + SEALS[r.key].stone + '.' : 'The seal on ' + SEALS[r.key].stone + ' is broken. Go to it.', 'charm'); }
  if (r.pouch) { S.p.maxTonics += r.pouch; S.p.tonics = Math.min(S.p.maxTonics, S.p.tonics + 1); }
  if (r.armor) { S.armor[r.armor] = 1; itemGet(ARMOR[r.armor].name, ARMOR[r.armor].desc, 'charm'); }
  if (r.heart) { S.p.maxHp += r.heart; S.p.hp = S.p.maxHp; itemGet('Heart Fruit', 'You gain one more heart, and you are fully healed.', 'heart'); }
  if (r.stamina) { S.p.maxSt += r.stamina; P.st = S.p.maxSt; itemGet("Runner's Charm", 'You gain more stamina, so you can dodge more often.', 'charm'); }
  if (r.tool) { S.tools[r.tool] = 1; itemGet(TOOLS[r.tool].name, TOOLS[r.tool].desc, r.tool); if (r.tool === 'lantern') P.lantern = true; }
  sagaReward(r, got);
  if (got.length) toast('Found <b>' + got.join('</b>, <b>') + '</b>');
  refreshHUD();
}
/** A short beat where play stops and the explorer holds the find up. */
function itemGet(title, desc, icon) {
  Game.cine = { t: 2.0, icon };
  banner(title, desc, 2600); sfx('item');
  burst(P.x, P.y - 34, '#ffe27a', 18, 80, 3, 0.8);
  if (icon === 'lantern') after(2.2, () => tipOnce('lantern', 'Lantern on. Turn it on and off with L or the lantern button. It shows hidden marks on stones and in the ground.'));
  if (icon === 'bow') after(2.2, () => tipOnce('bow', 'Shoot with U or the bow button. Arrows fly the way you face and bend a little toward what you are aiming at.'));
  if (icon === 'shovel') after(2.2, () => tipOnce('shovel', 'Dig at any sandy X. Some hide treasure, and one hides a cave.'));
  if (icon === 'hook') after(2.2, () => tipOnce('hook', 'Thorn walls marked on your map can now be cut with a normal swing.'));
  if (icon === 'compass') after(2.2, () => tipOnce('compass', 'Open your map: places you have not found yet now show as question marks.'));
  if (icon === 'whistle') after(2.2, () => tipOnce('whistle', 'Blow the whistle with F or its button. Moss Turtles walk to where you are standing.'));
}

// ---------- Puzzle 1: the pillars of the Humming Stone ----------
let pillarSeq = [];
function ringPillar(p) {
  if (p.set === 4) return ringBell(p);
  if (p.set === 3) return ringPillar3(p);
  if (p.set === 2) return ringPillar2(p);
  if (sealed('forest', 'stoneSolved')) return;
  if (S.flags.stoneSolved || (p.cool || 0) > Game.time) return;
  p.cool = Game.time + 0.4; p.glow = 1; sfx('chime', p.n);
  ringFx(p.x, p.y - 14, 34, 'rgba(255,226,122,.9)', 0.4);
  if (p.n === pillarSeq.length + 1) {
    pillarSeq.push(p.n); p.lit = true;
    if (pillarSeq.length === 4) solveStone();
    return;
  }
  W.pillars.forEach((q) => (q.lit = false));
  pillarSeq = [];
  if (p.n === 1) { pillarSeq.push(1); p.lit = true; return; }
  after(0.35, () => sfx('buzz'));
  toast(P.lantern ? 'Wrong order. The pillars go quiet. Ring them by their dots: 1, 2, 3, 4.' : 'Wrong order. The pillars go quiet. Their numbers only show by lantern light.');
}
function solveStone() {
  S.flags.stoneSolved = 1; pillarSeq = []; Game.hold = true;
  sfx('solve'); gainXP(40, 45.5 * TILE, 19.5 * TILE); shake(6);
  banner('The Humming Stone rings out', 'Something big heard it');
  ringFx(45.5 * TILE, 19.5 * TILE, 180, 'rgba(185,140,255,.9)', 1);
  after(1.6, () => { Game.hold = false; sfx('roar'); shake(9); spawnBoss(true); burst(45.5 * TILE, 22.2 * TILE, '#6b4a6b', 30, 160, 5, 0.8); });
  saveState();
}
function onBossDead(c) {
  shots = [];
  if (sagaBossDead(c)) return;
  if (c.type === 'snapjaw') {
    S.flags.snapjawDead = 1;
    banner('Old Snapjaw defeated', 'The marsh is safer now');
    after(1.0, () => { giveReward({ heart: 1, marks: 25, echo: 1 }, c.x, c.y); saveState(); });
    return;
  }
  if (['crabking', 'slimemom', 'mimicking', 'batqueen'].includes(c.type)) { S.flags['dead_' + c.type] = 1; banner(CREATURES[c.type].name + ' defeated', c.type === 'slimemom' ? 'Clear what is left and the chest is yours' : 'The chest behind it is yours'); saveState(); return; }
  if (c.type === 'wolf' || c.type === 'alpha' || c.type === 'queen') creatures.forEach((w) => { if (w.pack) w.dead = true; });
  Game.hold = true;
  if (c.type === 'alpha') {
    S.flags.mountDone = 1;
    after(1.2, () => {
      itemGet('Singing Shard', 'A piece of the Mountain Stone that still rings true.', 'shard');
      after(2.3, () => say('The Mountain Stone', [
        'You hold the shard to the Stone. The ice cracks off it, and it rings one clean note.',
        'From the forest and the desert, far away, two more notes answer. Then the meadow and the marsh. Five Stones, one steady hum.',
        'The purple light on the peak fades. Behind the great door, the breathing slows and evens out. The Sleeper is asleep again.',
        'The animals will come home now. Go and tell Captain Maren.',
      ], () => { Game.hold = false; giveReward({ heart: 1, marks: 60, echo: 2 }, P.x, P.y); banner('The frontier is safe', 'All five Stones hum true. Thank you for playing'); saveState(); }));
    });
    return;
  }
  if (c.type === 'queen') {
    S.flags.desertDone = 1;
    after(1.2, () => {
      itemGet('Singing Shard', 'A piece of the Desert Stone that still rings true.', 'shard');
      after(2.3, () => say('The Desert Stone', [
        'You hold the shard to the Stone. It rings one clean note, and the sour hum is gone.',
        'Two Stones are fixed. Across the desert, the dust piles stop moving and the Tumble Thorns slow down.',
        'Far to the east, past the Deep Swamp, you hear the sea answer. The next Stone is on the Drowned Coast, across deep water.',
      ], () => { Game.hold = false; giveReward({ heart: 1, marks: 40 }, P.x, P.y); banner('Chapter two complete', 'Two of five Stones fixed'); saveState(); }));
    });
    return;
  }
  S.flags.bossDead = 1;
  after(1.2, () => {
    itemGet('Singing Shard', 'A piece of the Stone that still rings true.', 'shard');
    after(2.3, () => say('The Humming Stone', [
      'You hold the shard to the Stone. It rings one clean note, the Stone picks it up, and the sour hum is gone.',
      'The purple glow fades from the trees around you. This Stone is fixed.',
      'Far to the north, stone grinds on stone. The North Gate is opening.',
    ], () => { Game.hold = false; openGate(false); saveState(); }));
  });
}

// ---------- Puzzle 4: the Desert Stone plays a tune you must repeat ----------
const Simon = { seq: [], pos: 0, round: 0, playing: false, ready: false };
function simonPlay() {
  if (S.flags.desertSolved || Simon.playing || sealed('desert', 'desertSolved')) return;
  const len = 3 + Simon.round;
  Simon.seq = []; for (let i = 0; i < len; i++) Simon.seq.push(1 + Math.floor(Math.random() * 4));
  Simon.pos = 0; Simon.playing = true; Simon.ready = false;
  sfx('bell');
  toast('Round ' + (Simon.round + 1) + ' of 3. Watch which pillars light up, then ring them in the same order.', 4500);
  Simon.seq.forEach((n, i) => after(1 + i * 0.7, () => { const p = W.pillars2[n - 1]; p.glow = 1; sfx('chime', n); ringFx(p.x, p.y - 14, 40, 'rgba(255,226,122,.9)', 0.45); }));
  after(1 + len * 0.7, () => { Simon.playing = false; Simon.ready = true; toast('Your turn.'); });
}
function ringPillar2(p) {
  if (S.flags.desertSolved || Simon.playing || (p.cool || 0) > Game.time) return;
  p.cool = Game.time + 0.35; p.glow = 1; sfx('chime', p.n); ringFx(p.x, p.y - 14, 34, 'rgba(255,226,122,.9)', 0.4);
  if (!Simon.ready) { toast('Touch the Desert Stone first to hear its tune.'); return; }
  if (p.n !== Simon.seq[Simon.pos]) { Simon.ready = false; after(0.3, () => sfx('buzz')); toast('Wrong pillar. Touch the Stone to hear a new tune.'); return; }
  if (++Simon.pos < Simon.seq.length) return;
  Simon.ready = false; Simon.round++;
  if (Simon.round < 3) { sfx('open'); toast('Correct! Touch the Stone again for a longer tune.'); return; }
  S.flags.desertSolved = 1; Simon.round = 0; Game.hold = true;
  W.pillars2.forEach((q) => (q.lit = true));
  sfx('solve'); gainXP(50, 30.5 * TILE, 100.5 * TILE); shake(6);
  banner('The Desert Stone rings out', 'The sand starts to move');
  after(1.6, () => { Game.hold = false; sfx('roar'); shake(9); spawnQueen(true); burst(30.5 * TILE, 103.4 * TILE, '#d6b25f', 36, 170, 5, 0.8); });
  saveState();
}

// ---------- Puzzle 5: the Mountain Stone, four pillars that must ring at the same time ----------
function ringPillar3(p) {
  if (S.flags.mountSolved || (p.cool || 0) > Game.time || sealed('mount', 'mountSolved')) return;
  p.cool = Game.time + 0.4; p.glow = 1; p.lit = true; p.until = Game.time + 8; sfx('chime', p.n);
  ringFx(p.x, p.y - 14, 40, 'rgba(255,226,122,.9)', 0.45);
  if (!W.pillars3.every((q) => q.lit)) { tipOnce('timed', 'Each pillar only rings for a few seconds. Get all four ringing at once. Dodging is faster than walking.'); return; }
  S.flags.mountSolved = 1; Game.hold = true;
  sfx('solve'); gainXP(60, 118.5 * TILE, 40.5 * TILE); shake(6);
  banner('The Mountain Stone rings out', 'Something is howling');
  after(1.6, () => { Game.hold = false; sfx('roar'); shake(9); spawnAlpha(true); burst(118.5 * TILE, 43.6 * TILE, '#ffffff', 36, 170, 5, 0.8); });
  saveState();
}
function openRoad(silent) {
  [[51, 3], [51, 4], [52, 3], [52, 4]].forEach(([x, y]) => { W.obj[ti(x, y)] = O.NONE; });
  if (!silent) after(3.2, () => banner('The mountain road is clear', 'Through the North Gate, then east along the ridge'));
}

// ---------- Puzzle 6: the Mirror Court ----------
function traceBeam() {
  if (!W.court) return;
  const C = W.court, pt = (x, y) => [(C.x0 + x + 0.5) * TILE, (C.y0 + y + 0.5) * TILE - 6];
  let x = -1, y = MIRROR.emit, dx = 1, dy = 0;
  W.beam = [pt(x, y)]; W.beamHit = false;
  for (let n = 0; n < 80; n++) {
    x += dx; y += dy;
    if (x < 0 || y < 0 || x > 6 || y > 6) { W.beam.push(pt(x - dx * 0.5, y - dy * 0.5)); return; }
    const ch = MIRROR.rows[y][x];
    if (ch === '#') { W.beam.push(pt(x - dx * 0.5, y - dy * 0.5)); return; }
    if (ch === 'T') { W.beam.push(pt(x, y)); W.beamHit = true; return; }
    if (ch === 'M') {
      W.beam.push(pt(x, y));
      const m = W.mirrors.find((q) => q.tx === C.x0 + x && q.ty === C.y0 + y);
      if (m.s === 0) [dx, dy] = [-dy, -dx]; else [dx, dy] = [dy, dx];
    }
  }
}

// ---------- Puzzle 7: the Bell Terrace ----------
let bellSeq = 0;
function ringBell(p) {
  if (S.flags.bellSolved || (p.cool || 0) > Game.time) return;
  p.cool = Game.time + 0.45; p.glow = 1; sfx('chime', ((p.n - 1) % 4) + 1); ringFx(p.x, p.y - 14, 40, 'rgba(255,226,122,.9)', 0.45);
  if (p.lit) return;
  if (p.n === bellSeq + 1) {
    bellSeq++; p.lit = true;
    if (bellSeq < 5) return;
    S.flags.bellSolved = 1; bellSeq = 0; sfx('solve'); shake(4); gainXP(60, P.x, P.y);
    banner('Bell Terrace solved', 'The frozen chest cracks open'); saveState();
    return;
  }
  bellSeq = 0; W.pillars4.forEach((q) => (q.lit = false));
  after(0.3, () => sfx('buzz'));
  toast('Wrong bell. The bells fall silent, and something howls. Read the riddle again.', 4500);
  for (let i = 0; i < 2; i++) { const a = rand(TAU), [x, y] = nearestOpen(Math.floor(128.5 + Math.cos(a) * 6), Math.floor(31 + Math.abs(Math.sin(a)) * 5)), w = makeCreature('wolf', x, y); w.state = 'stalk'; w.cd = 1.2; w.seen = true; creatures.push(w); burst(x, y, '#ffffff', 12, 100); }
}

// ---------- Arena challenges: three waves, started by blowing the horn ----------
function startChallenge(id) {
  if (Chal) return;
  Chal = { id, wave: -1, t: 1.2 };
  sfx('roar'); banner(ARENAS[id].name, 'Beat three waves. Leaving the arena ends it');
}
function endChallenge() { creatures.forEach((c) => { if (c.wave) c.dead = true; }); Chal = null; }
function updateChallenge(dt) {
  if (!Chal) return;
  const A = ARENAS[Chal.id], ax = A.x * TILE, ay = A.y * TILE;
  if (dist(P.x, P.y, ax, ay) > 13 * TILE) { endChallenge(); toast('You left the arena. The challenge is over.'); return; }
  if (creatures.some((c) => c.wave && !c.dead)) return;
  Chal.t -= dt;
  if (Chal.t > 0) return;
  Chal.wave++; Chal.t = 1.5;
  if (Chal.wave < A.waves.length) {
    toast('Wave ' + (Chal.wave + 1) + ' of ' + A.waves.length);
    A.waves[Chal.wave].forEach((w, i, arr) => {
      const a = (i / arr.length) * TAU + Chal.wave, x = ax + Math.cos(a) * 118, y = ay + Math.sin(a) * 118;
      const c = makeCreature(w.replace('*', ''), x, y, w.endsWith('*'));
      c.wave = true; c.hx = ax; c.hy = ay; c.seen = true; creatures.push(c);
      burst(x, y, PAL.res, 14, 110); ringFx(x, y, 40, 'rgba(185,140,255,.8)');
    });
    sfx('charge');
    return;
  }
  const id = Chal.id, first = !S.chal[id], today = S.chalDay[id] === todayStr();
  Chal = null; S.chal[id] = 1; S.chalDay[id] = todayStr();
  sfx('solve'); banner(A.name + ' beaten', first ? 'First win: a big reward' : today ? 'Already rewarded today' : 'Daily reward collected');
  if (first) giveReward({ echo: 1, marks: 25, xp: 60 }, P.x, P.y); else if (!today) giveReward({ marks: 12, xp: 20 }, P.x, P.y);
  saveState();
}

// ---------- The Canyon Bridge ----------
function fixBridge(silent) {
  S.flags.bridgeFixed = 1;
  [30, 31].forEach((x) => { W.ground[ti(x, 71)] = G.PLANK; markDirty(x, 71); });
  if (!silent) { sfx('solve'); banner('Canyon Bridge rebuilt', 'The desert is open, south of camp'); saveState(); }
}
function openGate(silent) {
  [[41, 8], [42, 8]].forEach(([x, y]) => { W.obj[ti(x, y)] = O.NONE; });
  if (!silent) { sfx('solve'); banner('North Gate opened', 'The way to the mountains is clear'); }
}

// ---------- Puzzle 2: Stone Yard ----------
function checkCairn() {
  Object.keys(W.rooms).forEach((id) => {
    const room = W.rooms[id];
    if (S.flags[room.flag] || !W.sockets.filter((q) => q.room === id).every((q) => blockAt(q.tx, q.ty))) return;
    S.flags[room.flag] = 1; sfx('solve'); shake(4);
    gainXP(40, P.x, P.y);
    banner(room.name + ' solved', 'The chest unlocks');
    saveState();
  });
}

// ---------- Puzzle 3: the Sunken Road ----------
function updatePlates(dt) {
  let all = true;
  for (const pl of W.plates) {
    let on = dist(P.x, P.y, pl.x, pl.y) < 16;
    if (!on) for (const c of creatures) if (c.type === 'mossback' && dist(c.x, c.y, pl.x, pl.y) < 18) { on = true; break; }
    if (on && pl.down < 0.5) sfx('push');
    pl.down = on ? 1 : 0;
    if (!on) all = false;
  }
  if (all && !S.flags.causewaySolved) {
    raiseCauseway(false);
    gainXP(40, 80.5 * TILE, 30 * TILE); saveState();
  } else if (!S.flags.causewaySolved && W.plates.some((p) => p.down) && dist(P.x, P.y, 80.5 * TILE, 31.5 * TILE) < 200) {
    tipOnce('plates', 'This plate goes down when you stand on it, but the other one stays up. Something heavy has to stand on that one.');
  }
}
function raiseCauseway(silent) {
  S.flags.causewaySolved = 1;
  W.causeway.forEach(([x, y]) => { W.ground[ti(x, y)] = G.STONE; markDirty(x, y); });
  if (!silent) { sfx('solve'); shake(5); banner('The Sunken Road rises', 'You can reach the island now'); W.causeway.forEach(([x, y]) => burst((x + 0.5) * TILE, (y + 0.5) * TILE, '#bfe9ee', 12, 110)); }
}

// ---------- Finale of the first chapter ----------
function overlookScene() {
  sfx('discover');
  say('Spyglass', [
    'Through the spyglass you see the northern mountains. On the highest peak a purple light pulses slowly, like something breathing.',
    'Far below, lines of animals are walking toward it. The Sleeper is stirring.',
    'Fixing the forest Stone slowed it down, but the other Stones are still out of tune. The mountain road is snowed in for now, and there is plenty left to do behind you.',
  ], () => {
    if (!S.flags.overlook) { S.flags.overlook = 1; gainXP(60, P.x, P.y); banner('Chapter one complete', 'The mountain road opens later'); sfx('solve'); saveState(); }
  });
}

// ---------- Rest, death, time away ----------
function regrow(all) {
  W.cutT.forEach((o, key) => { const [x, y] = key.split(',').map(Number); if (W.obj[ti(x, y)] === O.NONE && dist((x + 0.5) * TILE, (y + 0.5) * TILE, P.x, P.y) > 60) W.obj[ti(x, y)] = o; });
  W.cutT.clear();
  const now = Date.now();
  Object.keys(S.taken).forEach((id) => { if (all || now - S.taken[id] > 8 * 60000) delete S.taken[id]; });
}
function travel(id) {
  const p = W.props.find((q) => q.fire === id);
  fade(true); sfx('rest');
  after(0.5, () => { P.x = p.x; P.y = p.y + 66; P.slide = null; Game.cam.x = P.x; Game.cam.y = P.y; S.home = id; S.cave = p.zone || null; saveState(); fade(false); banner(FIRES[id], 'You follow the old road between the fires'); });
}
function rest() {
  fade(true);
  sfx('rest');
  after(0.5, () => {
    S.p.hp = S.p.maxHp; P.st = S.p.maxSt; S.rests = (S.rests || 0) + 1;
    if (S.p.tonics < 1) S.p.tonics = 1;
    regrow(false); spawnCreatures();
    const n = nightAmount();
    if (n > 0.3) Game.clock = 0.22;
    if (ensureDaily()) toast('A new day. New bounties are on the board.');
    saveState(); refreshHUD(); fade(false);
    toast('Rested. Hearts restored and progress saved.');
  });
}
function respawn() {
  const home = W.props.find((p) => p.fire === (S.home || 'camp'));
  if (sagaRespawn()) return;
  P.x = home.x; P.y = home.y + 66; P.kx = P.ky = 0; P.inv = 1.5; P.slide = null; S.cave = home.zone || null;
  S.p.hp = S.p.maxHp; P.st = S.p.maxSt;
  if (S.p.tonics < 1) S.p.tonics = 1;
  spawnCreatures(); regrow(false);
  Game.cam.x = P.x; Game.cam.y = P.y;
  refreshHUD(); saveState(); fade(false);
  toast('You wake up by the fire at ' + FIRES[S.home || 'camp'] + '. Nothing was lost.');
}
function welcomeBack(awayMs) {
  const hours = awayMs / 3600000;
  const fresh = ensureDaily();
  if (hours >= 3) regrow(true);
  if (hours >= 8) S.rested = 80;
  if (hours >= 3 || fresh) {
    banner('Welcome back', fresh ? 'New bounties are on the camp board' : 'Herbs and reeds have grown back');
    if (hours >= 8) after(3, () => toast('Well rested: <b>+50% xp</b> for a while.'));
  }
}
const nightAmount = () => { const c = Game.clock; return c > 0.68 && c < 0.96 ? Math.min(1, Math.min(c - 0.68, 0.96 - c) / 0.06) : 0; };

// ---------- Per-frame world bookkeeping ----------
let sysT = 0;
function updateSystems(dt) {
  for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const fn = timers[i].fn; timers.splice(i, 1); fn(); } }
  updatePlates(dt);
  updateChallenge(dt);
  sagaUpdate(dt);
  // villagers stroll around the village and stop when you come close
  for (const p of W.props) {
    if (!p.roam) continue;
    p.wt -= dt; p.moving = false;
    if (dist(P.x, P.y, p.x, p.y) < 52) continue;
    if (p.wt <= 0) { p.wt = rand(3, 7); const a = rand(TAU), r = rand(20, 90); p.wx = p.hx + Math.cos(a) * r; p.wy = p.hy + Math.sin(a) * r; p.pause = rand(0, 2.5); }
    if (p.pause > 0) { p.pause -= dt; continue; }
    const d = dist(p.x, p.y, p.wx, p.wy);
    if (d > 4) { p.face = p.wx > p.x ? 1 : -1; moveBody(p, ((p.wx - p.x) / d) * 26 * dt, ((p.wy - p.y) / d) * 26 * dt, 8); p.moving = true; }
  }
  const lr = lanternRadius();
  for (const p of W.props) {
    if (p.kind === 'glyph') {
      const want = P.lantern && !S.opened[p.id] && dist(P.x, P.y, p.x, p.y) < lr ? 1 : 0;
      if (want && p.vis < 0.1) { sfx('discover'); tipOnce('glyph', 'Your lantern shows a hidden mark on the ground. Stand on it and dig.'); }
      p.vis = lerp(p.vis, want, Math.min(1, dt * 5));
      if (!want && !S.opened[p.id] && Math.random() < dt * (0.25 + nightAmount() * 0.6) && dist(P.x, P.y, p.x, p.y) < 300)
        parts.push({ x: p.x + rand(-8, 8), y: p.y + rand(-8, 8), vx: 0, vy: -12, life: 0.7, max: 0.7, color: 'rgba(200,170,255,.9)', size: 2.2 });
    } else if (p.kind === 'pillar') {
      if (p.set === 3 && p.lit && !S.flags.mountSolved && Game.time > p.until) { p.lit = false; sfx('buzz'); }
      p.glow = Math.max(0, p.glow - dt * 1.6);
      p.ink = lerp(p.ink || 0, P.lantern && p.set === 1 && dist(P.x, P.y, p.x, p.y) < lr ? 1 : 0, Math.min(1, dt * 5));
    }
  }
  findTarget();
  if (Input.take('act')) interact();

  sysT -= dt;
  if (sysT > 0) return;
  sysT = 0.2;
  // fog of war
  const cx = Math.floor(P.x / TILE / EXP_CELL), cy = Math.floor(P.y / TILE / EXP_CELL);
  for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 4; x++)
    if (x >= 0 && y >= 0 && x < EXP_W && y < EXP_H && dist(x, y, cx, cy) < 4.4) explored[y * EXP_W + x] = 1;
  // landmarks and biomes
  for (const l of LANDMARKS) {
    if (S.found[l.id] || dist(P.x, P.y, l.x * TILE, l.y * TILE) > l.r * TILE) continue;
    S.found[l.id] = 1;
    if (l.id !== 'camp') { banner(l.name, l.id === 'bridge' && S.flags.bridgeFixed ? 'The new bridge crosses the canyon to the desert' : l.sub); sfx('discover'); gainXP(15, P.x, P.y); }
    saveState();
  }
  const b = biomeAtPx(P.x, P.y);
  if (!S.biomes[b]) { S.biomes[b] = 1; if (b !== B.GRASS) { banner(BIOMES[b].name, BIOMES[b].sub); sfx('discover'); gainXP(10, P.x, P.y); } }
  if (Game.pendingLevels > 0 && !uiBusy() && !Game.cine && !Game.hold && !Game.boss && !creatures.some((c) => !CREATURES[c.type].passive && dist(c.x, c.y, P.x, P.y) < 210)) showLevelUp();
}
