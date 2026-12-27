'use strict';
/* dungeons.js: the five dungeons under the Humming Stones, as rooms joined by doorways.
   Each dungeon is a grid of rooms (up to 8 across, 3 down). You only ever see the room you are standing in.
   The shape of every dungeon is the same idea told five ways:
     small keys and locked doors, a Dungeon Map and a Compass, one big switch that changes which doorways are open,
     a mini-boss guarding a new tool, a second half that the tool opens up, a Boss Key, and the guardian.
   The tables below are the whole design. dunSolve() proves each one can always be finished: whatever order the
   player spends keys in, there is still a way to the boss.

   Door types between two rooms:
     o  open            k  locked, takes one small key      s  barred, opened by a lever on the first room's side
     t  blocked until you own this dungeon's tool           0 1 2  open only while the big switch is in that state */

const DUN = [
  { // ---------- 1. The Rootways: a root heart that draws the living roots from one set of doorways to another
    tool: 'hatchet', sw: 'Strike the root heart', stMsg: ['The roots pull back from some doorways and knot across others.', 'The roots shift again, back the way they were.'],
    block: 'Living roots have grown across this doorway. Something in this dungeon moves them.', tblock: 'A knot of roots as thick as your arm. A sword will not cut it.', tact: 'Cut the roots',
    rooms: {
      E: { at: [2, 2], start: 1, p: 'pillars', sign: ['Small keys open locked doors. Any key fits any lock, and a key is used up.', 'The big chest holds the Boss Key.'] },
      H: { at: [2, 1], p: 'open', foes: ['thornling', 'thornling'] },
      G: { at: [1, 1], p: 'dots', foes: ['sporecap', 'thornling'], chest: [{ r: 'map' }] },
      F: { at: [0, 1], p: 'pillars', fight: 1, foes: ['thornling', 'thornling', 'barkback'], chest: [{ r: 'key', need: { clear: 1 } }] },
      I: { at: [3, 1], p: 'ring', sw: 1, chest: [{ r: 'comp' }] },
      M: { at: [3, 2], p: 'pits', fight: 1, foes: ['sporecap', 'sporecap', 'wisp'], chest: [{ r: 'key', need: { clear: 1 } }] },
      D: { at: [3, 0], p: 'halls', trap: 1, foes: ['barkback'], chest: [{ r: 'gold', n: 20 }] },
      C: { at: [2, 0], p: 'pillars', foes: ['thornling', 'sporecap', 'wisp'] },
      B: { at: [1, 0], p: 'open', mini: 'rootbat', chest: [{ r: 'tool', need: { clear: 1 } }] },
      A: { at: [0, 0], p: 'dots', foes: ['barkback', 'barkback'], chest: [{ r: 'bkey', need: { tool: 1 } }] },
      L: { at: [1, 2], p: 'open', foes: ['lurker', 'lurker'], sign: ['Some rooms keep their prize under the floor. Lantern light shows the mark.'] },
      K: { at: [0, 2], p: 'pillars', foes: ['lurker'], chest: [{ r: 'key', need: { dark: 1 } }] },
      J: { at: [4, 1], p: 'pits', fight: 1, foes: ['barkback', 'sporecap', 'thornling', 'thornling'], chest: [{ r: 'gold', n: 30, need: { clear: 1 } }] },
      Z: { at: [4, 0], p: 'open', boss: 1 },
    },
    doors: ['EHo', 'HGo', 'GFo', 'HIk', 'EM1', 'ID0', 'DCo', 'CBk', 'BAo', 'CHs', 'BGs', 'ELo', 'LKt', 'IJt', 'JZk'],
  },
  { // ---------- 2. The Sunken Halls: a sluice that lets the sand run out or pour back in
    tool: 'blast', sw: 'Turn the sluice wheel', stMsg: ['Sand pours in. It buries the low doorways and lifts you to the high ones.', 'The sand drains away. Low doorways are clear again.'],
    block: 'This doorway is on a different level from the sand. Somewhere a sluice controls it.', tblock: 'A wall of cracked stone. It would not take much to bring it down.', tact: 'Set a blast pod',
    rooms: {
      E: { at: [2, 2], start: 1, p: 'pillars' },
      H: { at: [2, 1], p: 'open', foes: ['scarab', 'scarab'] },
      G: { at: [1, 1], p: 'dots', foes: ['dustdevil', 'scarab'], chest: [{ r: 'map' }] },
      F: { at: [0, 1], p: 'pillars', fight: 1, foes: ['scarab', 'scarab', 'urn', 'dustdevil'], chest: [{ r: 'key', need: { clear: 1 } }] },
      L: { at: [1, 2], p: 'halls', foes: ['urn', 'urn'], sign: ['The sluice wheel is past the first locked door. High sand opens the way north. Low sand opens the way west.'] },
      I: { at: [3, 1], p: 'ring', sw: 1, foes: ['skitter'] },
      M: { at: [3, 2], p: 'dots', foes: ['dustdevil', 'dustdevil'], chest: [{ r: 'comp' }] },
      Q: { at: [4, 2], p: 'pits', fight: 1, foes: ['scarab', 'scarab', 'golem', 'urn'], chest: [{ r: 'key', need: { clear: 1 } }] },
      C: { at: [2, 0], p: 'halls', trap: 1, foes: ['scarab'] },
      D: { at: [3, 0], p: 'pillars', foes: ['golem', 'dustdevil', 'urn'] },
      N: { at: [4, 0], p: 'open', mini: 'colossus', chest: [{ r: 'tool', need: { clear: 1 } }] },
      J: { at: [4, 1], p: 'pits', trap: 1, foes: ['urn', 'scarab'], chest: [{ r: 'gold', n: 30 }] },
      O: { at: [5, 1], p: 'dots', foes: ['golem', 'scarab', 'scarab'], chest: [{ r: 'gold', n: 40, need: { st: 1 } }], sign: ['The last door is ahead. Its key and the Boss Key are not kept near it.', 'Go back east. Cracked walls hide the old vaults.'] },
      Z: { at: [5, 0], p: 'open', boss: 1 },
      B: { at: [1, 0], p: 'pillars', foes: ['dustdevil', 'urn'], chest: [{ r: 'gold', n: 30 }] },
      A: { at: [0, 0], p: 'pits', fight: 1, foes: ['golem', 'golem', 'scarab', 'dustdevil'], chest: [{ r: 'bkey', need: { clear: 1 } }] },
      K: { at: [0, 2], p: 'open', foes: ['lurker', 'lurker', 'lurker'], chest: [{ r: 'key', need: { dark: 1 } }] },
    },
    doors: ['EHo', 'HGo', 'GFo', 'GLo', 'LEo', 'HIk', 'IMo', 'HC1', 'MQ0', 'CDo', 'DNk', 'NJs', 'IJt', 'JOo', 'OZk', 'CBt', 'BAo', 'FKt'],
  },
  { // ---------- 3. The Drowned Warren: valves that set the water to three heights
    tool: 'helm', states: 3, sw: 'Turn the valve', stMsg: ['The water rises to the middle mark.', 'The water rises to the top mark.', 'The water drains to the floor.'],
    block: 'The water here is at the wrong height for this doorway. Valves set the level.', tblock: 'The passage dips under black water. You could not hold your breath that long.', tact: 'Dive through',
    rooms: {
      E: { at: [2, 2], start: 1, p: 'pillars' },
      H: { at: [2, 1], p: 'open', foes: ['leech', 'leech'] },
      G: { at: [1, 1], p: 'pool', foes: ['angler', 'leech'], chest: [{ r: 'map' }] },
      F: { at: [0, 1], p: 'pillars', fight: 1, foes: ['shellback', 'leech', 'leech', 'angler'], chest: [{ r: 'key', need: { clear: 1 } }] },
      L: { at: [1, 2], p: 'dots', foes: ['chestcrab'], sign: ['Three marks are cut by every valve: floor, middle and top. Each doorway in here is cut for one of them.'] },
      I: { at: [3, 1], p: 'ring', sw: 1, foes: ['jelly'] },
      M: { at: [3, 2], p: 'dots', foes: ['angler', 'angler'], chest: [{ r: 'comp' }] },
      J: { at: [4, 1], p: 'pits', fight: 1, foes: ['shellback', 'shellback', 'angler'], chest: [{ r: 'key', need: { clear: 1 } }] },
      Q: { at: [4, 2], p: 'ring', sw: 1, chest: [{ r: 'gold', n: 30 }] },
      C: { at: [2, 0], p: 'pool', foes: ['jelly', 'jelly', 'leech'] },
      D: { at: [3, 0], p: 'halls', trap: 1, foes: ['deckhand', 'harpooner'] },
      N: { at: [4, 0], p: 'open', mini: 'admiral', chest: [{ r: 'tool', need: { clear: 1 } }] },
      P: { at: [5, 0], p: 'pits', fight: 1, foes: ['deckhand', 'deckhand', 'harpooner', 'shellback'], chest: [{ r: 'gold', n: 40, need: { clear: 1 } }] },
      O: { at: [5, 1], p: 'pool', foes: ['leech', 'leech', 'angler'], chest: [{ r: 'gold', n: 35, need: { st: 2 } }] },
      R: { at: [6, 1], p: 'dots', foes: ['shellback', 'angler', 'jelly'], chest: [{ r: 'gold', n: 40 }], sign: ['The last door is ahead. Its key and the Boss Key are not kept near it.', 'Go back west. The flooded passages lead to the old vaults.'] },
      Z: { at: [6, 0], p: 'open', boss: 1 },
      B: { at: [1, 0], p: 'pillars', foes: ['chestcrab', 'jelly'], chest: [{ r: 'gold', n: 35 }] },
      A: { at: [0, 0], p: 'pool', fight: 1, foes: ['leech', 'leech', 'shellback', 'angler'], chest: [{ r: 'bkey', need: { clear: 1 } }] },
      K: { at: [0, 2], p: 'pillars', foes: ['lurker', 'lurker', 'chestcrab'], chest: [{ r: 'key', need: { dark: 1 } }] },
    },
    doors: ['EHo', 'HGo', 'GFo', 'GLo', 'LEo', 'HIk', 'IMo', 'HC2', 'IJ0', 'MQ1', 'CDo', 'DNk', 'NPo', 'POs', 'JOt', 'ORo', 'RZk', 'CBt', 'BAo', 'LKt'],
  },
  { // ---------- 4. The Frozen Deep: furnaces that melt ice walls, and ice bridges that only hold while it is cold
    tool: 'ember', sw: 'Work the furnace', stMsg: ['The furnace roars. Ice walls run to water, and the ice bridges with them.', 'The furnace dies down. The cold comes back, and the ice with it.'],
    block: 'Ice. Either a wall of it is in the way, or a bridge of it has melted. The furnaces decide which.', tblock: 'A block of blue ice fills the doorway, too old and too hard to chip.', tact: 'Melt the ice',
    rooms: {
      E: { at: [2, 2], start: 1, p: 'pillars' },
      H: { at: [2, 1], p: 'open', foes: ['frostimp', 'roller'] },
      G: { at: [1, 1], p: 'ice', foes: ['frostimp', 'frostimp'], chest: [{ r: 'map', at: 'n' }] },
      F: { at: [0, 1], p: 'pillars', fight: 1, foes: ['roller', 'roller', 'wraith', 'frostimp'], chest: [{ r: 'key', need: { clear: 1 } }] },
      A: { at: [0, 0], p: 'ice', foes: ['wraith', 'frostimp'], chest: [{ r: 'key', at: 'n' }] },
      L: { at: [1, 2], p: 'dots', foes: ['icebat', 'icebat'], sign: ['Cold: the ice bridges hold and the ice walls stand. Hot: both are gone.'] },
      I: { at: [3, 1], p: 'ring', sw: 1, foes: ['wolf'] },
      M: { at: [3, 2], p: 'dots', foes: ['wraith', 'frostimp'], chest: [{ r: 'comp' }] },
      Q: { at: [4, 2], p: 'pits', fight: 1, foes: ['wolf', 'wolf', 'roller', 'frostimp'], chest: [{ r: 'key', need: { clear: 1 } }] },
      C: { at: [2, 0], p: 'ice', foes: ['roller', 'wraith'] },
      D: { at: [3, 0], p: 'halls', trap: 1, foes: ['ram', 'frostimp'] },
      N: { at: [4, 0], p: 'open', mini: 'snowowl', chest: [{ r: 'tool', need: { clear: 1 } }] },
      J: { at: [4, 1], p: 'pits', fight: 1, foes: ['ram', 'wraith', 'wraith', 'frostimp'], chest: [{ r: 'gold', n: 40, need: { clear: 1 } }] },
      O: { at: [5, 1], p: 'pillars', foes: ['roller', 'frostimp'], chest: [{ r: 'gold', n: 40 }] },
      P: { at: [5, 0], p: 'ring', sw: 1, foes: ['wraith'] },
      R: { at: [6, 1], p: 'halls', trap: 1, foes: ['roller', 'frostimp', 'frostimp'] },
      Z: { at: [6, 0], p: 'open', boss: 1 },
      S: { at: [5, 2], p: 'ice', foes: ['icebat', 'icebat', 'wraith'], chest: [{ r: 'gold', n: 40, at: 'n' }] },
      T: { at: [6, 2], p: 'pits', fight: 1, foes: ['ram', 'ram', 'wolf', 'wolf'], chest: [{ r: 'bkey', need: { clear: 1 } }] },
      B: { at: [1, 0], p: 'pillars', foes: ['frostimp', 'roller'] },
      K: { at: [0, 2], p: 'open', foes: ['lurker', 'lurker'], chest: [{ r: 'key', need: { dark: 1 } }] },
    },
    doors: ['EHo', 'HGo', 'GFo', 'BAo', 'GLo', 'LEo', 'HIk', 'IMo', 'MQ0', 'HC1', 'CDo', 'DNk', 'NJs', 'IJt', 'JO0', 'OPk', 'ORk', 'RZ1', 'QSt', 'STo', 'CBt', 'LKt'],
  },
  { // ---------- 5. The Cloud Maze: bells that call cloud bridges into being and send others away
    tool: 'glider', sw: 'Ring the sky bell', stMsg: ['The bell rings. Some cloud bridges thin to nothing, and new ones gather.', 'The bell rings again, and the bridges change back.'],
    block: 'There is no bridge here, only open sky. A bell somewhere calls the clouds.', tblock: 'The bridge is long gone. The gap is far too wide to jump.', tact: 'Glide across',
    rooms: {
      E: { at: [2, 2], start: 1, p: 'pillars' },
      H: { at: [2, 1], p: 'open', foes: ['zephyr', 'zephyr'] },
      G: { at: [1, 1], p: 'dots', foes: ['talon', 'zephyr'], chest: [{ r: 'map' }] },
      F: { at: [0, 1], p: 'pillars', fight: 1, foes: ['talon', 'talon', 'zephyr', 'thunderhead'], chest: [{ r: 'key', need: { clear: 1 } }] },
      A: { at: [0, 0], p: 'pits', foes: ['sentry', 'zephyr'], chest: [{ r: 'gold', n: 50 }] },
      L: { at: [1, 2], p: 'dots', foes: ['sprite', 'sprite'], sign: ['One ring: the bridge north of the first hall. Two rings: the bridge west of the map room. The bell is behind the first lock.'] },
      I: { at: [3, 1], p: 'ring', sw: 1, foes: ['sentry'] },
      M: { at: [3, 2], p: 'dots', foes: ['thunderhead', 'zephyr'], chest: [{ r: 'comp' }] },
      Q: { at: [4, 2], p: 'pits', fight: 1, foes: ['talon', 'talon', 'thunderhead', 'sentry'], chest: [{ r: 'key', need: { clear: 1 } }] },
      S: { at: [5, 2], p: 'halls', trap: 1, foes: ['zephyr', 'zephyr'], chest: [{ r: 'gold', n: 50 }] },
      C: { at: [2, 0], p: 'pillars', foes: ['talon', 'shade', 'zephyr'] },
      D: { at: [3, 0], p: 'halls', trap: 1, foes: ['sentry', 'thunderhead'] },
      N: { at: [4, 0], p: 'open', mini: 'tyrant', chest: [{ r: 'tool', need: { clear: 1 } }] },
      J: { at: [4, 1], p: 'pits', fight: 1, foes: ['shade', 'shade', 'talon', 'thunderhead'], chest: [{ r: 'gold', n: 50, need: { clear: 1 } }] },
      O: { at: [5, 1], p: 'ring', sw: 1, foes: ['talon', 'zephyr'] },
      P: { at: [5, 0], p: 'pits', fight: 1, foes: ['talon', 'talon', 'shade', 'sentry', 'thunderhead'], chest: [{ r: 'key', need: { clear: 1 } }] },
      U: { at: [6, 0], p: 'dots', foes: ['shade', 'shade'], chest: [{ r: 'bkey', need: { tool: 1 } }] },
      R: { at: [6, 1], p: 'halls', trap: 1, foes: ['thunderhead', 'thunderhead', 'zephyr'] },
      V: { at: [7, 1], p: 'pillars', fight: 1, foes: ['talon', 'talon', 'talon', 'shade', 'shade'] },
      Z: { at: [7, 0], p: 'open', boss: 1 },
      T: { at: [6, 2], p: 'pillars', foes: ['sentry', 'sentry'], chest: [{ r: 'gold', n: 70, need: { dark: 1 } }] },
      B: { at: [1, 0], p: 'pits', foes: ['sprite', 'talon'], chest: [{ r: 'gold', n: 50 }] },
      K: { at: [0, 2], p: 'open', foes: ['lurker', 'lurker', 'shade'], chest: [{ r: 'gold', n: 50, need: { dark: 1 } }] },
    },
    doors: ['EHo', 'HGo', 'GFo', 'FAo', 'GLo', 'LEo', 'HIk', 'IMo', 'MQ0', 'QSo', 'HC1', 'CDo', 'DNk', 'NJs', 'IJt', 'JOo', 'OP1', 'PUo', 'ORo', 'RVo', 'VZk', 'STt', 'CBt', 'LKt'],
  },
];
// Each dungeon is laid out facing a different way, so the entrance, the furnace or valve room and the boss are never in the same corner twice.
const DUN_FLIP = ['', 'x', 'y', 'xy', 'x'];
DUN.forEach((D, n) => { const f = DUN_FLIP[n] || '', ids = Object.keys(D.rooms), mx = Math.max(...ids.map((k) => D.rooms[k].at[0])), my = Math.max(...ids.map((k) => D.rooms[k].at[1]));
  ids.forEach((k) => { const at = D.rooms[k].at; D.rooms[k].at = [f.includes('x') ? mx - at[0] : at[0], f.includes('y') ? my - at[1] : at[1]]; }); });
DUN.forEach((D) => { D.states = D.states || 2; D.doors = D.doors.map((s, n) => ({ a: s[0], b: s[1], t: s[2], n })); Object.keys(D.rooms).forEach((id, k) => { D.rooms[id].id = id; D.rooms[id].k = k; }); });

/* The proof. Walks every state the player can get the dungeon into (which locked doors they chose to open, what they
   have picked up, where the switch stands) and checks that the boss door can still be reached from each one.
   Returns { ok, states, stuck, path } where path is the shortest list of steps from the entrance to the boss door. */
function dunSolve(D) {
  const ids = Object.keys(D.rooms), start = ids.find((id) => D.rooms[id].start), boss = ids.find((id) => D.rooms[id].boss), errs = [];
  D.doors.forEach((d) => { const A = D.rooms[d.a], B2 = D.rooms[d.b]; if (!A || !B2 || Math.abs(A.at[0] - B2.at[0]) + Math.abs(A.at[1] - B2.at[1]) !== 1) errs.push('door ' + d.a + d.b + ' joins rooms that are not side by side'); });
  const items = []; ids.forEach((id) => (D.rooms[id].chest || []).forEach((ch, n) => { if (ch.r === 'key' || ch.r === 'tool' || ch.r === 'bkey') items.push({ room: id, r: ch.r, need: ch.need || {} }); }));
  const flagDoors = D.doors.filter((d) => d.t === 'k' || d.t === 's');
  // state: room | switch | bitmask of opened k/s doors | bitmask of items taken
  const enc = (s) => s.at + '|' + s.st + '|' + s.od + '|' + s.it;
  const keysHeld = (s) => items.reduce((n, it, i) => n + (it.r === 'key' && (s.it >> i) & 1 ? 1 : 0), 0) - flagDoors.reduce((n, d, i) => n + (d.t === 'k' && (s.od >> i) & 1 ? 1 : 0), 0);
  const has = (s, r) => items.some((it, i) => it.r === r && (s.it >> i) & 1);
  const passable = (s, d) => d.t === 'o' ? true : d.t === 'k' || d.t === 's' ? !!((s.od >> flagDoors.indexOf(d)) & 1) : d.t === 't' ? has(s, 'tool') : s.st === +d.t;
  const moves = (s) => {
    const out = [];
    D.doors.forEach((d) => {
      const here = d.a === s.at || d.b === s.at; if (!here) return;
      if (passable(s, d)) out.push([Object.assign({}, s, { at: d.a === s.at ? d.b : d.a }), 'go ' + (d.a === s.at ? d.b : d.a)]);
      else if (d.t === 'k' && keysHeld(s) > 0) out.push([Object.assign({}, s, { od: s.od | (1 << flagDoors.indexOf(d)) }), 'unlock ' + d.a + d.b]);
      else if (d.t === 's' && d.a === s.at) out.push([Object.assign({}, s, { od: s.od | (1 << flagDoors.indexOf(d)) }), 'lever ' + d.a + d.b]);
    });
    if (D.rooms[s.at].sw) out.push([Object.assign({}, s, { st: (s.st + 1) % D.states }), 'switch ' + s.at]);
    items.forEach((it, i) => { if (it.room === s.at && !((s.it >> i) & 1) && (it.need.st === undefined || it.need.st === s.st) && (!it.need.tool || has(s, 'tool'))) out.push([Object.assign({}, s, { it: s.it | (1 << i) }), 'take ' + it.r + ' in ' + s.at]); });
    return out;
  };
  const s0 = { at: start, st: 0, od: 0, it: 0 }, seen = new Map([[enc(s0), { prev: null, how: '' }]]), q = [s0], back = new Map(), won = [];
  const isWin = (s) => s.at === boss && has(s, 'bkey');
  let first = null;
  while (q.length) {
    const s = q.shift(), k = enc(s);
    if (isWin(s)) { won.push(k); if (!first) first = k; continue; }
    for (const [n, how] of moves(s)) { const nk = enc(n); if (!back.has(nk)) back.set(nk, []); back.get(nk).push(k); if (!seen.has(nk)) { seen.set(nk, { prev: k, how }); q.push(n); } }
  }
  const good = new Set(won), st = won.slice(); while (st.length) { const k = st.pop(); for (const p of back.get(k) || []) if (!good.has(p)) { good.add(p); st.push(p); } }
  const stuck = [...seen.keys()].filter((k) => !good.has(k));
  const path = []; for (let k = first; k && seen.get(k).prev !== null; k = seen.get(k).prev) path.unshift(seen.get(k).how);
  const rooms = new Set([...seen.keys()].map((k) => k.split('|')[0]));
  ids.forEach((id) => { if (!rooms.has(id)) errs.push('room ' + id + ' can never be reached'); });
  return { ok: !!first && !stuck.length && !errs.length, states: seen.size, stuck: stuck.slice(0, 5), stuckN: stuck.length, path, errs, rooms: ids.length };
}
if (typeof module !== 'undefined') module.exports = { DUN, dunSolve };

// =====================================================================================================================
// Everything below runs in the game.

const DUN_TOOLS = {
  hatchet: { name: "Woodsman's Hatchet", desc: 'Cuts through root knots that turn a sword. In a fight, cut the roots that feed a rooted enemy.' },
  blast: { name: 'Powder Satchel', desc: 'Blast pods. Set one against cracked stone and stand clear. It can also light the wild pods that grow underground.' },
  helm: { name: "Diver's Helm", desc: 'A bell of old bronze that holds air. With it you can follow a flooded passage to the other side.' },
  ember: { name: 'Ember Lamp', desc: 'A coal that never goes out. It melts old ice and lights cold braziers.' },
  glider: { name: 'Glider Cloak', desc: 'A cloak that fills like a sail. From the lip of a broken bridge it will carry you to the far side.' },
};
const DUN_FOES = {
  thornling: { dmg: 1, name: 'Thornling', look: 'd_beetle', tint: ['#5f9a4a', '#3f6f3a', '#c94f6a'], ai: 'hog', r: 11, hp: 8, xp: 12, drop: 'sunpetal', dropP: 0.3, note: 'A knot of thorns on six legs. It lowers its head and runs straight at you. Step aside and hit it as it passes.' },
  sporecap: { dmg: 1, name: 'Sporecap', look: 'd_cap', tint: ['#b06acb', '#e9d9c0', '#ffe27a'], ai: 'shooter', r: 12, hp: 7, xp: 14, drop: 'resin', dropP: 0.4, note: 'A mushroom that spits spores from across the room. Close the distance: it backs away slowly.' },
  barkback: { dmg: 1.5, name: 'Barkback', look: 'd_knight', tint: ['#7a5a3a', '#5a4028', '#8fc46a'], ai: 'brute', r: 14, hp: 16, xp: 20, drop: 'marks', dropP: 0.5, note: 'Slow, heavy and hard to stop. It winds up before it swings. Get out of reach, then punish it.' },
  scarab: { dmg: 1.5, name: 'Brass Scarab', look: 'd_beetle', tint: ['#d9a441', '#9a6a22', '#5ad1c9'], ai: 'hog', r: 12, hp: 11, xp: 16, drop: 'marks', dropP: 0.4, note: 'A beetle of living brass. It charges in a straight line and cannot turn.' },
  dustdevil: { dmg: 1, name: 'Dust Devil', look: 'd_ghost', tint: ['#e0bd82', '#c9a064', '#fff'], ai: 'drift', fly: true, r: 11, hp: 7, xp: 16, drop: 'resin', dropP: 0.3, note: 'A twist of sand that drifts at you in a weaving line. It is light. One good hit scatters it.' },
  urn: { dmg: 2, name: 'Urn Lurker', look: 'd_urn', tint: ['#b5714a', '#8f5236', '#ffe27a'], ai: 'ambush', r: 12, hp: 12, xp: 18, drop: 'marks', dropP: 0.6, note: 'It sits still as a clay jar until you walk past. Watch for the jar with eyes.' },
  leech: { dmg: 1.5, name: 'Brine Leech', look: 'd_blob', tint: ['#4a8f8a', '#2f6a66', '#ff8a96'], ai: 'ambush', r: 11, hp: 10, xp: 18, drop: 'resin', dropP: 0.4, note: 'It lies flat in a puddle and rears up when you come close. Back off as it rises, then strike.' },
  angler: { dmg: 1.5, name: 'Lantern Angler', look: 'd_cap', tint: ['#3f6f9a', '#9fe3ff', '#ffe27a'], ai: 'shooter', r: 12, hp: 10, xp: 20, drop: 'marks', dropP: 0.5, note: 'The light on its stalk is not a lamp. It spits from range and edges away from you.' },
  shellback: { dmg: 2, name: 'Shellback', look: 'd_knight', tint: ['#5a7f8f', '#3a5a6a', '#ffd23e'], ai: 'brute', r: 15, hp: 22, xp: 26, drop: 'marks', dropP: 0.6, note: 'A crab the size of a door, walking upright. Its claw comes down hard and slow.' },
  frostimp: { dmg: 1.5, name: 'Frost Imp', look: 'd_imp', tint: ['#9fd8ee', '#5f9fbf', '#fff'], ai: 'shooter', r: 10, hp: 9, xp: 20, drop: 'resin', dropP: 0.4, note: 'Small, quick and spiteful. It throws shards of ice and keeps its distance.' },
  roller: { dmg: 2, name: 'Glacier Roller', look: 'd_roller', tint: ['#cfe8f4', '#8fb8d0', '#3b4654'], ai: 'hog', r: 14, hp: 16, xp: 22, drop: 'marks', dropP: 0.5, note: 'A ball of packed ice with something angry inside. It rolls in a straight line until it hits a wall.' },
  wraith: { dmg: 1.5, name: 'Rime Wraith', look: 'd_ghost', tint: ['#bfe3f2', '#8fb8d0', '#3b4654'], ai: 'drift', fly: true, r: 12, hp: 10, xp: 24, drop: 'echo', dropP: 0.06, note: 'Cold given a shape. It drifts through the air toward you and never hurries.' },
  zephyr: { dmg: 1.5, name: 'Zephyr', look: 'd_ghost', tint: ['#ffffff', '#cfe0f4', '#5a78b0'], ai: 'drift', fly: true, r: 10, hp: 9, xp: 22, drop: 'resin', dropP: 0.3, note: 'A scrap of wind with eyes. It weaves as it comes, so wait for it to straighten before you swing.' },
  talon: { dmg: 2.5, name: 'Talon Knight', look: 'd_knight', tint: ['#e8d9a8', '#b89a52', '#e8503a'], ai: 'brute', r: 14, hp: 24, xp: 32, drop: 'marks', dropP: 0.7, note: "One of the Storm Hawk's guard. It hits harder than anything else up here, but it tells you first." },
  thunderhead: { dmg: 2, name: 'Thunderhead', look: 'd_cloud', tint: ['#6a7896', '#4a5878', '#ffe27a'], ai: 'shooter', fly: true, r: 13, hp: 12, xp: 28, drop: 'echo', dropP: 0.06, note: 'A small dark cloud with a temper. It throws sparks from the far side of the room.' },
};
if (typeof CREATURES !== 'undefined') { Object.assign(CREATURES, DUN_FOES); Object.assign(TOOLS, DUN_TOOLS); }

const DW = 14, DH = 9, DX0 = 3;
const dunOf = (L) => DUN[L.i];
const dunState = (i) => (S && S.dst && S.dst[i]) || 0;
const dkeys = (i) => (S && S.dk && S.dk[i]) || 0;
const dunFlag = (L, d) => 'dd' + L.i + '_' + d.n;
const dunOpen = (L, d) => d.t === 'o' ? true : d.t === 'k' || d.t === 's' || d.t === 't' ? !!S.flags[dunFlag(L, d)] : dunState(L.i) === +d.t;
const dunRoomAt = (L, px, py) => { const cx = Math.floor((px / TILE - DX0) / DW), cy = Math.floor((py / TILE - L.y0) / DH); return px < 121 * TILE ? L.grid[cx + ',' + cy] : null; };

// ---------- Building ----------
const DUN_PAT = {
  open: () => null,
  pillars: (x, y) => ((x === 3 || x === 9) && (y === 2 || y === 5) ? 'w' : null),
  dots: (x, y) => ((x === 2 && y === 2) || (x === 6 && y === 1) || (x === 10 && y === 2) || (x === 4 && y === 5) || (x === 8 && y === 5) ? 'w' : null),
  ring: (x, y) => (((x === 4 || x === 8) && y >= 2 && y <= 5) || (y === 2 && x > 4 && x < 8 && x !== 6) ? 'w' : null),
  pits: (x, y) => ((y === 2 || y === 5) && x >= 2 && x <= 10 && x !== 6 ? 'p' : null),
  halls: (x, y) => ((x === 3 && y >= 1 && y <= 5) || (x === 9 && y >= 2 && y <= 6) ? 'w' : null),
  pool: (x, y) => (x >= 3 && x <= 9 && y >= 2 && y <= 5 && !(x >= 5 && x <= 7 && y >= 3 && y <= 4) ? 'd' : null),
  ice: (x, y) => (x >= 2 && x <= 10 && y >= 1 && y <= 6 ? 'i' : null),
};
function dunBuild(L, h) {
  const D = dunOf(L), F = h.F, wall = h.wall, sky = L.i === 4;
  L.F = F; L.wall = wall; L.doors = []; L.grid = {}; L.chests = []; L.cols = 0;
  const X = (r) => DX0 + r.at[0] * DW, Y = (r) => L.y0 + r.at[1] * DH;
  Object.values(D.rooms).forEach((r) => {
    const x0 = X(r), y0 = Y(r), gid = L.id + '_' + r.id, at = (ix, iy) => [x0 + 1 + ix, y0 + 1 + iy];
    L.grid[r.at[0] + ',' + r.at[1]] = r; L.cols = Math.max(L.cols, r.at[0] + 1); r.x0 = x0; r.y0 = y0; r.gid = gid;
    const pat = DUN_PAT[r.p] || DUN_PAT.open;
    for (let iy = 0; iy < 8; iy++) for (let ix = 0; ix < 13; ix++) {
      const k = pat(ix, iy), g = k === 'w' ? wall : k === 'p' ? (sky ? G.VOID : G.CHASM) : k === 'd' ? (sky ? G.VOID : G.DEEP) : k === 'i' ? (sky ? F : G.ICE) : F;
      h.put(x0 + 1 + ix, y0 + 1 + iy, g, h.b);
    }
    const cxp = x0 + 7.5; // the middle of the room, in tiles
    // prizes
    (r.chest || []).forEach((ch) => {
      const need = ch.need || {}, rew = ch.r === 'map' ? { lmap: L.i, marks: 5 } : ch.r === 'comp' ? { lcomp: L.i, marks: 5 } : ch.r === 'key' ? { dkey: L.i } : ch.r === 'bkey' ? { bkey: L.i } : ch.r === 'tool' ? { tool: D.tool } : { marks: ch.n };
      let p;
      if (need.dark) p = addProp('glyph', x0 + 11.5, y0 + 7.5, { act: 'Dig', gid: gid + 'g', reward: rew, vis: 0 });
      else {
        const pos = r.mini ? [cxp, y0 + 7.4] : ch.at === 'n' ? [x0 + 2.5, y0 + 1.9] : [cxp, y0 + 4.7];
        p = addProp('chest', pos[0], pos[1], { r: 10, act: 'Open', reward: rew, big: ch.r === 'bkey' || ch.r === 'tool' });
        if (need.clear) p.guard = gid;
        if (need.st !== undefined) { p.lock = 'dst' + L.i + 's' + need.st; p.lockMsg = D.block; p.stNeed = need.st; }
        if (need.tool) { p.lock2 = 'tool_' + D.tool; p.lockMsg2 = 'The chest is sealed in a way your sword cannot break. Something else in this dungeon will open it.'; }
      }
      L.chests.push({ room: r, r: ch.r, p });
    });
    if (r.sw) addProp('dswitch', x0 + 3.5, y0 + 4.9, { r: 9, act: D.sw, lab: L.i });
    if (r.sign) addProp('sign', x0 + 11.5, y0 + 1.8, { r: 6, act: 'Read', title: 'Cut into the wall', text: r.sign });
    if (r.dark || (r.chest || []).some((c2) => c2.need && c2.need.dark)) addProp('sign', x0 + 11.5, y0 + 1.8, { r: 6, act: 'Read', title: 'Scratched on the wall', text: ['There is no chest in this room. What you want is under the floor, and only lantern light shows the mark.'] });
    [[2, 1], [10, 1], [2, 6], [10, 6], [6, 6], [11, 3], [1, 4]].forEach(([ix, iy], n) => { if (r.foes && r.foes[n]) h.spawn(r.foes[n], x0 + 1 + ix, y0 + 1 + iy, gid); });
    if (r.mini) h.spawn(r.mini, x0 + 7, y0 + 3, gid);
    if (r.start) { L.start = [cxp, y0 + 6.5]; addProp('zdoor', cxp, y0 + 8.6, { r: 0, act: 'Climb out', look: 'path', to: null, lab: L.i, out: 1 }); }
    if (r.boss) { L.gate = [cxp, y0 + 2.2]; addProp('zdoor', cxp, y0 + 1.06, { r: 0, act: 'Open the boss door', look: 'lgate', lab: L.i, lgate: 1, inwall: 1, to: [L.ax, L.ay + 7], zone: L.id }); }
  });
  D.doors.forEach((d) => {
    const A = D.rooms[d.a], B2 = D.rooms[d.b], side = A.at[1] === B2.at[1], lo = side ? (A.at[0] < B2.at[0] ? A : B2) : (A.at[1] < B2.at[1] ? A : B2), hi = lo === A ? B2 : A;
    const tiles = side ? [[X(hi), Y(hi) + 4], [X(hi), Y(hi) + 5]] : [[X(hi) + 6, Y(hi)], [X(hi) + 7, Y(hi)], [X(hi) + 8, Y(hi)]];
    const cx = side ? X(hi) + 0.5 : X(hi) + 7.5, cy = side ? Y(hi) + 5 : Y(hi) + 0.5, o = { a: d.a, b: d.b, t: d.t, n: d.n, tiles, cx, cy, side };
    tiles.forEach(([x, y]) => h.put(x, y, F, h.b));
    if (d.t !== 'o') o.p = addProp('ddoor', cx, cy, { r: 0, act: d.t === 'k' ? 'Unlock' : d.t === 't' ? D.tact : 'Look', lab: L.i, n: L.doors.length });
    if (d.t === 's') { // the lever stands inside the first room, beside the bars
      const ux = side ? Math.sign(X(A) - X(hi) + 0.1) : 0, uy = side ? 0 : Math.sign(Y(A) - Y(hi) + 0.1);
      addProp('dlever', cx + ux * 1.4 + (side ? 0 : 2.5), cy + uy * 1.4 + (side ? -2.5 : 0), { r: 8, act: 'Pull', lab: L.i, n: L.doors.length });
    }
    L.doors.push(o);
  });
  L.marks = [];
}

/** Sets every doorway to match the save: bars, blocked or clear. Call after anything that changes a dungeon. */
function dunApply() {
  if (!S) return;
  LABS.forEach((L) => {
    if (!L.doors) return;
    const D = dunOf(L), lock = Saga.lockin && Saga.lockin.lab === L.i ? Saga.lockin.room : null;
    L.doors.forEach((d) => {
      const open = dunOpen(L, d), bars = !open && (d.t === 'k' || d.t === 's'), shut = open && lock && (d.a === lock || d.b === lock);
      d.tiles.forEach(([x, y]) => {
        const i = ti(x, y), g = open || bars ? L.F : L.wall, o = bars || shut ? O.GATE : O.NONE;
        if (W.ground[i] !== g) { W.ground[i] = g; markDirty(x, y); }
        W.obj[i] = o;
        if (!open || shut) for (const c of creatures) if (Math.floor(c.x / TILE) === x && Math.floor(c.y / TILE) === y) { c.x = c.hx; c.y = c.hy; } // nothing gets shut inside a doorway
      });
    });
    for (let n = 0; n < D.states; n++) { const k = 'dst' + L.i + 's' + n; if (dunState(L.i) === n) S.flags[k] = 1; else delete S.flags[k]; }
  });
}
function labBars() { dunApply(); }

// ---------- Play ----------
function dunCan(p) {
  if (p.kind === 'ddoor') { const L = LABS[p.lab]; return !dunOpen(L, L.doors[p.n]); }
  if (p.kind === 'dlever') return !S.flags[dunFlag(LABS[p.lab], LABS[p.lab].doors[p.n])];
  if (p.kind === 'dswitch') return !Saga.lockin;
  if (p.kind === 'banchor') return !(p.until > Game.time) && creatures.some((c) => c.type === LABS[p.lab].boss && !c.dead);
  if (p.kind === 'chest' && p.lock2 && !S.opened[p.id] && !S.flags[p.lock2]) return true;
  return undefined;
}
function dunInteract(p) {
  if (p.kind === 'chest' && p.lock2 && !S.flags[p.lock2]) { sfx('deny'); say('Sealed chest', [p.lockMsg2]); return true; }
  if (p.kind !== 'ddoor' && p.kind !== 'dlever' && p.kind !== 'dswitch' && p.kind !== 'banchor') return false;
  const L = LABS[p.lab], D = dunOf(L);
  if (p.kind === 'dswitch') {
    S.dst = S.dst || {}; const st = (dunState(L.i) + 1) % D.states; S.dst[L.i] = st; p.hit = Game.time;
    sfx('solve'); shake(6); dunApply(); banner(['One', 'Two', 'Three'][st] + (D.states === 3 ? ' of three' : ' of two'), D.stMsg[(st - 1 + D.states) % D.states], 3200); saveState(); return true;
  }
  if (p.kind === 'banchor') {
    if (!S.tools[D.tool]) { sfx('deny'); return true; }
    const c = creatures.find((q) => q.type === L.boss && !q.dead); if (!c) return true;
    p.until = Game.time + 14; sfx('solve'); shake(7); burst(p.x, p.y - 10, '#ffe27a', 22, 170, 4); ringFx(p.x, p.y, 70, 'rgba(255,226,122,.8)', 0.4);
    if (L.i === 0) { damageCreature(c, 12, 0, -1); floatText('Its roots are cut!', c.x, c.y - 50, '#ffe27a'); }
    else if (L.i === 2) { // the pool drops and leaves the head stranded on the rocks beside this drain: the only time a sword bites deep
      const cx = L.ax * TILE, cy = L.ay * TILE, a = Math.atan2(p.y - cy, p.x - cx);
      Saga.strikes.forEach((q) => { q.t = Math.min(q.t, 0); }); burst(c.x, c.y, '#74c7cc', 24, 150, 4);
      c.x = cx + Math.cos(a) * 6.3 * TILE; c.y = cy + Math.sin(a) * 6.3 * TILE; c.state = 'up'; c.t = 5.5; c.strand = 5.5; c.wasStrand = 1; c.fired = 1; p.until = Game.time + 22;
      burst(c.x, c.y, '#74c7cc', 30, 170, 5); banner('The pool drains', 'The kraken is stranded. Strike its head!', 2600); floatText('Stranded!', c.x, c.y - 60, '#ffe27a'); }
    else if (L.i === 3) { c.state = 'tired'; c.t = 4.5; floatText('Its ice armor melts!', c.x, c.y - 60, '#ffe27a'); }
    else if (L.i === 4) { c.state = 'perch'; c.air = 0; c.x = L.ax * TILE; c.y = L.ay * TILE - 40; c.t = 5; floatText('You knock it out of the air!', c.x, c.y - 60, '#ffe27a'); }
    return true;
  }
  const d = L.doors[p.n], flag = dunFlag(L, d), gx = d.cx * TILE, gy = d.cy * TILE;
  if (p.kind === 'dlever') { S.flags[flag] = 1; sfx('solve'); shake(5); dunApply(); burst(gx, gy, '#cfd8e6', 16, 140, 4); banner('The bars drop', 'A way back is open'); saveState(); return true; }
  if (d.t === 'k') {
    if (dkeys(L.i) < 1) { sfx('deny'); say('Locked door', ['Locked. You need a small key.']); return true; }
    S.dk[L.i]--; S.flags[flag] = 1; sfx('open'); shake(4); dunApply(); burst(gx, gy, '#ffd23e', 16, 120, 4); floatText('Unlocked', gx, gy - 30, '#ffd23e'); saveState(); return true;
  }
  if (d.t === 't') {
    if (!S.tools[D.tool]) { sfx('deny'); say('Blocked', [D.tblock]); return true; }
    S.flags[flag] = 1; sfx('solve'); shake(L.i === 1 ? 10 : 5); dunApply(); burst(gx, gy, L.i === 1 ? '#ffb14a' : '#fff', 24, 180, 5); floatText(['The roots part', 'The wall comes down', 'You swim through, and tie a line behind you', 'The ice runs to water', 'You glide across, and anchor a line'][L.i], gx, gy - 30, '#ffe27a'); saveState(); return true;
  }
  if (d.t === 's') { sfx('deny'); say('Barred', ['Iron bars, with no lever on this side. Whatever opens them is in the next room.']); return true; }
  sfx('deny'); say('Blocked', [D.block]); return true;
}
function dunReward(r, got) {
  if (r.dkey !== undefined) { S.dk = S.dk || {}; S.dk[r.dkey] = (S.dk[r.dkey] || 0) + 1; got.push('a small key'); after(1.2, () => tipOnce('dkey', 'A small key opens one locked door in this dungeon, and is used up. Any key fits any lock.')); }
  if (r.bkey !== undefined) { S.bk = S.bk || {}; S.bk[r.bkey] = 1; got.push('the Boss Key'); after(0.4, () => banner('The Boss Key', 'It opens the boss door')); }
  if (r.tool && DUN_TOOLS[r.tool]) { S.flags['tool_' + r.tool] = 1; after(2.4, () => tipOnce('dtool', 'New tool. Go back to anything in this dungeon that was blocked in a way your sword could not solve.')); }
}
function dunTick(dt, L) {
  const D = dunOf(L), r = dunRoomAt(L, P.x, P.y);
  if (!r) { Saga.lockin = null; return; }
  S.lseen = S.lseen || {}; const v = S.lseen[L.i] = S.lseen[L.i] || {}; if (!v[r.id]) v[r.id] = 1;
  // a fight room bars its doors behind you until everything in it is dead
  const inside = P.x > (r.x0 + 2.2) * TILE && P.x < (r.x0 + 12.8) * TILE && P.y > (r.y0 + 2.2) * TILE && P.y < (r.y0 + 7.8) * TILE;
  const alive = creatures.filter((c) => c.guard === r.gid && !c.dead), ck = 'dc' + L.i + '_' + r.id;
  if (Saga.lockin && (Saga.lockin.lab !== L.i || Saga.lockin.room !== r.id)) { Saga.lockin = null; dunApply(); }
  if ((r.fight || r.mini) && !S.flags[ck]) {
    if (!alive.length) { S.flags[ck] = 1; if (Saga.lockin) { Saga.lockin = null; dunApply(); sfx('solve'); shake(5); banner('Room cleared', 'The doors open'); } saveState(); }
    else if (inside && !Saga.lockin) { Saga.lockin = { lab: L.i, room: r.id }; dunApply(); sfx('bonk'); shake(5); toast('The doors slam shut.', 2200); }
    if (Saga.lockin) for (const c of alive) if (dunRoomAt(L, c.x, c.y) !== r) { c.x = c.hx; c.y = c.hy; }
  }
  // trap rooms: the floor strikes where you stand, and somewhere you might run to
  if (r.trap) {
    Saga.trapT = (Saga.trapT || 1.2) - dt;
    if (Saga.trapT <= 0) { Saga.trapT = Math.max(1.0, 1.9 - L.i * 0.15); const dmg = 1 + L.i * 0.25;
      strike(P.x, P.y, 30, 0.95, 'trap', dmg);
      for (let n = 0; n < 2 + Math.floor(L.i / 2); n++) strike((r.x0 + 2 + Math.random() * 11) * TILE, (r.y0 + 2 + Math.random() * 6) * TILE, 30, 0.95, 'trap', dmg); }
  }
}

// ---------- What you can see ----------
function labArea(x, y) {
  const ty = y / TILE, tx = x / TILE; if (ty < 266 || ty >= 420) return null;
  const band = Math.floor((ty - 267) / 30); if (tx >= 121) return band + 'a';
  return band + 'm' + Math.floor((tx - DX0) / DW) + '_' + Math.floor((ty - (268 + band * 30)) / DH);
}
function labMask(c, x0, y0, vw, vh) {
  if (Game.mode !== 'play') return; const a = labArea(P.x, P.y); if (a === null) return;
  const band = parseInt(a, 10), by = 268 + band * 30; let xa, xb, ya, yb;
  if (a.indexOf('a') > 0) { xa = 126; xb = MAP_W; ya = by - 1; yb = by + 29; }
  else { // only the room you are in; while you stand in a doorway, the rooms on both sides of it
    const tx = P.x / TILE, ty = P.y / TILE, cx = Math.floor((tx - DX0) / DW), cy = Math.floor((ty - by) / DH), inW = tx - DX0 - cx * DW < 1, inN = ty - by - cy * DH < 1;
    xa = DX0 + (cx - (inW ? 1 : 0)) * DW; xb = DX0 + (cx + 1) * DW + 1; ya = by + (cy - (inN ? 1 : 0)) * DH; yb = by + (cy + 1) * DH + 1;
  }
  c.fillStyle = band === 4 ? 'rgb(196,150,204)' : '#0b0d14';
  xa *= TILE; xb *= TILE; ya *= TILE; yb *= TILE;
  if (ya > y0) c.fillRect(x0 - 2, y0 - 2, vw + 4, ya - y0 + 2); if (yb < y0 + vh) c.fillRect(x0 - 2, yb, vw + 4, y0 + vh - yb + 2);
  if (xa > x0) c.fillRect(x0 - 2, y0 - 2, xa - x0 + 2, vh + 4); if (xb < x0 + vw) c.fillRect(xb, y0 - 2, x0 + vw - xb + 2, vh + 4);
}
const dunTaken = (ch) => !!(S.opened[ch.p.id]);
function labNext(L) {
  if (S.bk && S.bk[L.i]) return { x: L.gate[0], y: L.gate[1] };
  const todo = L.chests.filter((ch) => (ch.r === 'key' || ch.r === 'tool' || ch.r === 'bkey') && !dunTaken(ch));
  const best = todo.sort((a, c) => dist(a.p.x, a.p.y, P.x, P.y) - dist(c.p.x, c.p.y, P.x, P.y))[0];
  return best ? { x: best.p.x / TILE, y: best.p.y / TILE } : null;
}
function labGoal(i) {
  const L = LABS[i], D = dunOf(L), here = S.cave === L.id;
  if (!here) return { text: 'Enter ' + L.name + ', the dungeon that opened beside ' + L.sname.replace('The', 'the'), x: L.mouth[0] * TILE, y: L.mouth[1] * TILE };
  if (inArena(L)) return { text: 'Defeat ' + L.bname };
  const bk = S.bk && S.bk[i], tool = S.tools[D.tool], k = dkeys(i);
  const o = { text: L.name + ' (small keys: ' + k + (bk ? ', Boss Key' : '') + '). ' + (bk ? 'Take the Boss Key to the boss door' : !(S.lmap && S.lmap[i]) ? 'Explore. A Dungeon Map is somewhere near the entrance' : !tool ? 'Somewhere in here is a tool that opens new ways' : 'Find the Boss Key. Try the places that were blocked before') };
  if (S.lcomp && S.lcomp[i]) { const n = labNext(L); if (n) { o.x = n.x * TILE; o.y = n.y * TILE; } }
  return o;
}
// The journal's map page, inside a dungeon: one box per room
function labMap(cv) {
  const L = labOf(); if (!L || !L.doors) return false;
  const D = dunOf(L), sw = 44, sh = 30, pad = 18; cv.width = Math.max(L.cols * sw + pad * 2, 470); cv.height = 3 * sh + pad * 2 + 60;
  const c = cv.getContext('2d'), has = S.lmap && S.lmap[L.i], comp = S.lcomp && S.lcomp[L.i], seen = (S.lseen && S.lseen[L.i]) || {};
  const X = (r) => pad + r.at[0] * sw, Y = (r) => pad + r.at[1] * sh, show = (r) => has || seen[r.id];
  c.fillStyle = '#16222c'; c.fillRect(0, 0, cv.width, cv.height);
  Object.values(D.rooms).forEach((r) => { if (!show(r)) return; c.fillStyle = seen[r.id] ? '#d9c189' : '#6f6a58'; c.fillRect(X(r) + 3, Y(r) + 3, sw - 6, sh - 6); });
  L.doors.forEach((d) => {
    const A = D.rooms[d.a], B2 = D.rooms[d.b]; if (!show(A) && !show(B2)) return;
    const open = dunOpen(L, d), col = open ? (seen[A.id] && seen[B2.id] ? '#d9c189' : '#6f6a58') : d.t === 'k' ? '#ffd23e' : d.t === 's' ? '#e8503a' : d.t === 't' ? '#c58cff' : '#6fc3e8';
    const mx = (X(A) + X(B2)) / 2 + sw / 2, my = (Y(A) + Y(B2)) / 2 + sh / 2; c.fillStyle = col;
    if (A.at[1] === B2.at[1]) c.fillRect(mx - 4, my - 5, 8, 10); else c.fillRect(mx - 6, my - 4, 12, 8);
  });
  const dot = (r, col, label, dx) => { const mx = X(r) + sw / 2 + (dx || 0), my = Y(r) + sh / 2; c.fillStyle = col; c.beginPath(); c.arc(mx, my, 7, 0, TAU); c.fill(); c.fillStyle = '#16222c'; c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, mx, my + 0.5); };
  if (comp) {
    L.chests.forEach((ch) => { if (!dunTaken(ch)) dot(ch.room, ch.r === 'key' ? '#ffd23e' : ch.r === 'bkey' ? '#ff9a3e' : ch.r === 'tool' ? '#c58cff' : '#cfd8e6', ch.r === 'key' ? 'K' : ch.r === 'bkey' ? 'B' : ch.r === 'tool' ? 'T' : 'c', -9); });
    Object.values(D.rooms).forEach((r) => { if (r.boss) dot(r, '#ff5d6c', '!'); if (r.sw) dot(r, '#6fc3e8', 'S', 9); });
  }
  const me = dunRoomAt(L, P.x, P.y); if (me) { const mx = X(me) + (P.x / TILE - me.x0) / DW * sw, my = Y(me) + (P.y / TILE - me.y0) / DH * sh; c.fillStyle = '#fff'; c.beginPath(); c.arc(mx, my, 4.5, 0, TAU); c.fill(); c.strokeStyle = '#e8503a'; c.lineWidth = 2.5; c.stroke(); }
  c.fillStyle = '#f6efd9'; c.font = '11px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText(L.name + (has ? '' : ' (no Dungeon Map: only rooms you have seen)'), pad, cv.height - 44);
  c.fillText('Doors: yellow locked, blue switch, purple tool, red barred', pad, cv.height - 27);
  c.fillText(comp ? 'K key   T tool   B Boss Key   S switch   ! boss door' : '(no Compass yet)', pad, cv.height - 10);
  return true;
}

// ---------- How it all looks ----------
function dunDrawFoe(shape) {
  return (c, e, x, y, t, sc, face, W1) => {
    const T = CREATURES[e.type].tint, a = W1(T[0]), b2 = W1(T[1]), hi = T[2], bob = e.moving ? Math.abs(Math.sin(t * 9)) * -2.5 : Math.sin(t * 2.5) * 1, up = e.state === 'windup' || e.state === 'rise' || e.state === 'charge';
    if (shape === 'ghost' || shape === 'cloud') { shadow(c, x, y + 2, 9, 3, 0.15); c.translate(x, y - 20 + Math.sin(t * 3 + e.anim) * 3); c.scale(sc * face, sc);
      if (shape === 'cloud') { circ(c, -8, 0, 8, b2); circ(c, 7, 1, 9, b2); circ(c, 0, -5, 10, a); if (up || Math.sin(t * 6 + e.anim) > 0.86) poly(c, [-2, 6, 4, 6, 0, 13, 5, 13, -3, 22, 0, 14, -5, 14], hi); circ(c, -3, -4, 1.8, '#fff'); circ(c, 4, -4, 1.8, '#fff'); }
      else { c.globalAlpha *= 0.85; poly(c, [-10, 2, -9, -10, 0, -16, 9, -10, 10, 2, 6, 10 + Math.sin(t * 5) * 2, 2, 5, -2, 11 + Math.cos(t * 5) * 2, -6, 5], a); c.globalAlpha /= 0.85; ell(c, 0, -6, 7, 6, b2); circ(c, -3, -7, 2, hi); circ(c, 3, -7, 2, hi); }
      return; }
    shadow(c, x, y + 2, 11, 4, 0.22); c.translate(x, y + bob); c.scale(sc * face, sc);
    if (shape === 'beetle') { for (let i = -1; i <= 1; i++) { line(c, -6 + i * 4, -3, -12 + i * 4, 1 + Math.sin(t * 14 + i) * (e.moving ? 2 : 0), b2, 2); line(c, 6 + i * 4, -3, 12 + i * 4, 1 - Math.sin(t * 14 + i) * (e.moving ? 2 : 0), b2, 2); }
      ell(c, 0, -8, 11, 8, a); ell(c, 0, -10, 8, 5, b2); line(c, 0, -15, 0, -2, b2, 1.5); poly(c, [7, -12, 14, -17 - (up ? 3 : 0), 11, -9], hi); poly(c, [7, -6, 15, -6, 9, -3], hi); circ(c, 8, -9, 1.6, '#fff'); }
    else if (shape === 'cap') { rrect(c, -5, -10, 10, 11, 3, b2); circ(c, -2, -5, 1.4, '#16222c'); circ(c, 3, -5, 1.4, '#16222c'); ell(c, 0, -13, 13, 7 + (up ? 2 : 0), a); circ(c, -5, -15, 2, hi); circ(c, 4, -14, 2.4, hi); circ(c, 0, -18, 1.6, hi); if (up) circ(c, 0, -22, 4 + Math.sin(t * 30), hi); }
    else if (shape === 'knight') { rrect(c, -9, -4, 7, 6, 2, b2); rrect(c, 2, -4, 7, 6, 2, b2); rrect(c, -10, -22, 20, 20, 6, a); rrect(c, -7, -30, 14, 11, 4, b2); c.fillStyle = hi; c.fillRect(-4, -26, 9, 2.5); rrect(c, -15, -20, 6, 13, 3, b2); c.save(); c.translate(11, -16); c.rotate(up ? -1.5 : 0.5); rrect(c, -2, -3, 5, 22, 2, '#cfd8e6'); c.restore(); }
    else if (shape === 'urn') { const hid = e.state === 'idle' || e.state === 'down'; rrect(c, -8, -18, 16, 18, [4, 4, 7, 7], a); rrect(c, -6, -22, 12, 5, 2, b2); c.fillStyle = b2; c.fillRect(-8, -9, 16, 2.5); if (!hid) { circ(c, -3, -13, 2.2, hi); circ(c, 3, -13, 2.2, hi); line(c, -8, -6, -15, -12 + Math.sin(t * 12) * 3, b2, 3); line(c, 8, -6, 15, -12 - Math.sin(t * 12) * 3, b2, 3); } else if (Math.sin(t * 1.3 + e.anim) > 0.93) { circ(c, -3, -13, 1.2, hi); circ(c, 3, -13, 1.2, hi); } }
    else if (shape === 'blob') { const hid = e.state === 'idle' || e.state === 'down'; if (hid) { ell(c, 0, -2, 12, 4, a); circ(c, -3, -3, 1.2, hi); circ(c, 3, -3, 1.2, hi); } else { poly(c, [-9, 0, -7, -16, 0, -24, 7, -16, 9, 0], a); ell(c, 0, -17, 5, 4, b2); circ(c, 0, -17, 3, hi); for (let i = 0; i < 6; i++) circ(c, Math.cos(i * 1.05) * 3, -17 + Math.sin(i * 1.05) * 3, 0.8, '#fff'); } }
    else if (shape === 'imp') { poly(c, [-7, -16, -11, -24, -4, -19], b2); poly(c, [7, -16, 11, -24, 4, -19], b2); circ(c, 0, -12, 8, a); rrect(c, -5, -6, 10, 8, 3, b2); circ(c, -3, -13, 1.8, '#16222c'); circ(c, 3, -13, 1.8, '#16222c'); line(c, -3, -8, 3, -8, '#16222c', 1.5); if (up) poly(c, [9, -20, 13, -12, 9, -8, 6, -13], hi); }
    else if (shape === 'roller') { c.save(); c.translate(0, -12); c.rotate(e.moving ? t * 8 : 0); circ(c, 0, 0, 13, a); for (let i = 0; i < 6; i++) poly(c, [Math.cos(i * 1.05) * 12, Math.sin(i * 1.05) * 12, Math.cos(i * 1.05 + 0.25) * 17, Math.sin(i * 1.05 + 0.25) * 17, Math.cos(i * 1.05 + 0.5) * 12, Math.sin(i * 1.05 + 0.5) * 12], b2); c.restore(); circ(c, -4, -13, 2.2, hi); circ(c, 4, -13, 2.2, hi); poly(c, [-7, -17, -1, -15, -7, -14], hi); poly(c, [7, -17, 1, -15, 7, -14], hi); }
  };
}
const DUN_ICON = {
  hatchet(c) { line(c, -4, 9, 3, -7, '#7a5236', 3); poly(c, [1, -9, 9, -7, 9, 1, 3, -2], '#cfd8e6'); },
  blast(c) { circ(c, 0, 2, 7, '#c9503a'); circ(c, -2, 0, 2, 'rgba(255,255,255,.5)'); line(c, 0, -5, 4, -10, '#3a2a2a', 2); circ(c, 5, -11, 2.5, '#ffe27a'); },
  helm(c) { circ(c, 0, -1, 8, '#b08a4a'); circ(c, 0, -1, 4.5, '#9fe3ff'); rrect(c, -9, 5, 18, 4, 2, '#8a6a34'); },
  ember(c) { rrect(c, -5, -3, 10, 11, 2, '#3b4654'); circ(c, 0, 2, 3.5, '#ff7f4a'); circ(c, 0, 1, 1.8, '#ffe27a'); line(c, -4, -3, 0, -9, '#3b4654', 1.6); line(c, 4, -3, 0, -9, '#3b4654', 1.6); },
  glider(c) { poly(c, [-10, -4, 0, -9, 10, -4, 6, 5, 0, 1, -6, 5], '#5a78b0'); line(c, 0, -9, 0, 8, '#e8d9a8', 1.6); },
};
function dunDrawDoor(c, p, x, y, t) {
  const L = LABS[p.lab], d = L.doors[p.n], w = d.side ? 32 : 96, hh = d.side ? 64 : 32;
  if (dunOpen(L, d)) return;
  if (d.t === 'k') { rrect(c, x - 8, y - 22, 16, 15, 3, '#ffd23e'); c.strokeStyle = '#b8902a'; c.lineWidth = 3; c.beginPath(); c.arc(x, y - 23, 5, Math.PI, 0); c.stroke(); circ(c, x, y - 16, 2.2, '#3b4654'); c.fillStyle = '#3b4654'; c.fillRect(x - 1, y - 15, 2, 5); return; }
  if (d.t === 's') { circ(c, x, y - 14, 4, '#e8503a'); return; }
  c.save(); c.translate(x - w / 2, y - hh / 2 - (d.side ? 0 : 0));
  const tool = d.t === 't';
  if (L.i === 0) { c.fillStyle = tool ? '#4a3524' : '#3f5a34'; c.fillRect(0, 0, w, hh); for (let i = 0; i < 9; i++) { const a = i * 2.4; line(c, (i * 37) % w, 0, ((i * 53) % w), hh, tool ? '#7a5a3a' : '#6f9a5a', tool ? 5 : 3); line(c, 0, (i * 29) % hh, w, (i * 41) % hh, tool ? '#5a4028' : '#4f7a44', 2.5); } if (tool) { circ(c, w / 2, hh / 2, 9, '#8a6a44'); circ(c, w / 2, hh / 2, 5, '#5a4028'); } }
  else if (L.i === 1) { if (tool) { c.fillStyle = '#9a8a76'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#3a3026'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.2, 0); c.lineTo(w * 0.45, hh * 0.4); c.lineTo(w * 0.3, hh * 0.7); c.lineTo(w * 0.6, hh); c.moveTo(w * 0.45, hh * 0.4); c.lineTo(w * 0.85, hh * 0.55); c.stroke(); } else { c.fillStyle = '#d9b877'; c.fillRect(0, 0, w, hh); for (let i = 0; i < 14; i++) circ(c, (i * 37) % w, (i * 23) % hh, 1.6, '#b8975a'); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, 0, w, 5); } }
  else if (L.i === 2) { c.fillStyle = tool ? '#16405a' : '#2f7fa8'; c.fillRect(0, 0, w, hh); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const yy = (hh / 4) * (i + 0.5) + Math.sin(t * 2 + i) * 2; c.beginPath(); c.moveTo(4, yy); c.quadraticCurveTo(w / 2, yy - 4, w - 4, yy); c.stroke(); } if (tool) for (let i = 0; i < 3; i++) circ(c, w * (0.3 + i * 0.2), hh - ((t * 20 + i * 17) % hh), 2, 'rgba(255,255,255,.6)'); }
  else if (L.i === 3) { c.fillStyle = tool ? '#6fa8d0' : '#bfe3f2'; c.fillRect(0, 0, w, hh); c.fillStyle = 'rgba(255,255,255,.5)'; poly(c, [4, 4, w * 0.4, 4, w * 0.2, hh * 0.5], 'rgba(255,255,255,.45)'); line(c, w * 0.6, hh * 0.2, w * 0.8, hh * 0.8, 'rgba(255,255,255,.6)', 2); if (tool) line(c, w * 0.2, hh * 0.8, w * 0.5, hh * 0.3, '#3f6f9a', 2); }
  else if (tool) { for (const sx of [3, w - 3]) for (const sy of [3, hh - 3]) circ(c, sx, sy, 4, '#8a6a44'); line(c, 3, 3, w * 0.3, hh * 0.3, '#8a6a44', 2); line(c, w - 3, hh - 3, w * 0.7, hh * 0.7, '#8a6a44', 2); }
  c.restore();
}
if (typeof SAGA_PROP !== 'undefined') {
  ['beetle', 'cap', 'knight', 'urn', 'blob', 'imp', 'roller', 'ghost', 'cloud'].forEach((s) => { SAGA_DRAW['d_' + s] = dunDrawFoe(s); });
  Object.assign(SAGA_PROP, {
    ddoor: dunDrawDoor,
    dlever(c, p, x, y, t) { const on = S && S.flags[dunFlag(LABS[p.lab], LABS[p.lab].doors[p.n])]; shadow(c, x, y + 2, 12, 4, 0.25); rrect(c, x - 11, y - 7, 22, 9, 3, '#5a6470'); rrect(c, x - 8, y - 9, 16, 4, 2, '#8d97a3'); c.save(); c.translate(x, y - 7); c.rotate(on ? 0.7 : -0.7); line(c, 0, 0, 0, -20, '#7a5236', 4); circ(c, 0, -22, 5, on ? '#7fae62' : '#e8503a'); c.restore(); },
    dswitch(c, p, x, y, t) {
      const i = p.lab, st = dunState(i), k = p.hit ? clamp((Game.time - p.hit) / 0.5, 0, 1) : 1, col = ['#7fc46a', '#ffd23e', '#6fc3e8'][st];
      shadow(c, x, y + 3, 16, 5, 0.3);
      if (i === 0) { for (let n = 0; n < 5; n++) line(c, x, y - 8, x + Math.cos(n * 1.25 + 0.3) * 17, y + 2 + Math.sin(n * 1.25) * 3, '#6a4a2e', 4); circ(c, x, y - 14, 12 + Math.sin(t * 3) * 1, '#7a5236'); circ(c, x, y - 14, 7 * k + 1, col); }
      else if (i === 1 || i === 2) { rrect(c, x - 5, y - 26, 10, 28, 3, '#8d97a3'); c.save(); c.translate(x, y - 22); c.rotate(st * 1.05 + (1 - k)); c.strokeStyle = '#5a6470'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.stroke(); for (let n = 0; n < 4; n++) line(c, 0, 0, Math.cos(n * 1.57) * 12, Math.sin(n * 1.57) * 12, '#5a6470', 3); c.restore(); circ(c, x, y - 22, 4, col); }
      else if (i === 3) { rrect(c, x - 13, y - 16, 26, 18, 4, '#5a6470'); rrect(c, x - 9, y - 12, 18, 11, 2, st ? '#ff7f4a' : '#243240'); if (st) circ(c, x, y - 22 - Math.sin(t * 9) * 2, 6, 'rgba(255,177,74,.7)'); rrect(c, x - 3, y - 30, 6, 15, 2, '#5a6470'); }
      else { line(c, x - 12, y, x - 12, y - 30, '#b89a52', 3); line(c, x + 12, y, x + 12, y - 30, '#b89a52', 3); line(c, x - 14, y - 30, x + 14, y - 30, '#b89a52', 3); c.save(); c.translate(x, y - 28); c.rotate(Math.sin(t * 10) * 0.5 * (1 - k)); poly(c, [-8, 16, -6, 2, 0, -1, 6, 2, 8, 16], '#ffd23e'); circ(c, 0, 18, 2.5, '#b8902a'); c.restore(); }
      c.fillStyle = col; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.fillText(['I', 'II', 'III'][st], x, y - 38);
    },
    banchor(c, p, x, y, t) {
      const off = p.until > Game.time, i = p.lab; shadow(c, x, y + 2, 12, 4, 0.25);
      if (i === 0) { for (let n = 0; n < 3; n++) line(c, x + (n - 1) * 5, y, x + (n - 1) * 9 + Math.sin(t * 2 + n) * 2, y - (off ? 6 : 26), off ? '#5a4028' : '#8a5a34', 5); if (!off) circ(c, x, y - 24, 5, '#b46cff'); }
      else if (i === 2) { rrect(c, x - 9, y - 8, 18, 10, 3, '#5a6470'); c.save(); c.translate(x, y - 12); c.rotate(off ? t * 6 : 0); for (let n = 0; n < 4; n++) line(c, 0, 0, Math.cos(n * 1.57) * 10, Math.sin(n * 1.57) * 10, '#b08a4a', 3); c.restore(); }
      else if (i === 3) { rrect(c, x - 10, y - 12, 20, 14, 3, '#5a6470'); if (off) { circ(c, x, y - 18 - Math.sin(t * 9) * 2, 8, 'rgba(255,127,74,.85)'); circ(c, x, y - 17, 4, '#ffe27a'); } else ell(c, x, y - 12, 8, 3, '#243240'); }
      else { rrect(c, x - 12, y - 4, 24, 6, 3, '#b89a52'); if (!off) { poly(c, [x - 12, y - 6, x, y - 22 - Math.sin(t * 3) * 2, x + 12, y - 6], 'rgba(255,255,255,.75)'); } }
      if (!off) circ(c, x, y - 14, 15 + Math.sin(t * 3) * 2, 'rgba(255,226,122,.12)');
    },
  });
  const di0 = drawIcon; drawIcon = function (c, kind, x, y, s = 1) { if (!DUN_ICON[kind]) return di0(c, kind, x, y, s); c.save(); c.translate(x, y); c.scale(s, s); DUN_ICON[kind](c); c.restore(); };
}
