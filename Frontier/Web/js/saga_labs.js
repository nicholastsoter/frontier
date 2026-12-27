'use strict';
/* saga_labs.js: the five labyrinths under the Humming Stones.
   This file holds the guardians, their arenas and the way in and out. The dungeons themselves, room by room,
   are in dungeons.js. */

const LABS = [
  { i: 0, name: 'The Rootways', stone: 'stone', sname: 'The Humming Stone', done: 'bossDead', cols: 7, rows: 5, gates: 2, loops: 1, floor: G.CAVE, boss: 'treant', bname: 'the Elder Rootwood',
    foes: ['hog', 'wisp', 'lurker'], rooms: ['boss:rootbat', 'pack:hog,hog,wisp,wisp', 'dark', 'mimic'] },
  { i: 1, name: 'The Sunken Halls', stone: 'dstone', sname: 'The Desert Stone', done: 'desertDone', cols: 8, rows: 5, gates: 3, loops: 1, floor: G.CAVE, boss: 'centi', bname: 'the Iron Centipede',
    foes: ['skitter', 'tumble', 'golem'], rooms: ['boss:colossus', 'dig:skitter', 'pack:skitter,skitter,tumble,golem,golem', 'mimic'] },
  { i: 2, name: 'The Drowned Warren', stone: 'cstone', sname: 'The Coast Stone', done: 'coastDone', cols: 8, rows: 5, gates: 3, loops: 2, floor: G.CAVE, boss: 'abyss', bname: 'the Abyssal Kraken',
    foes: ['deckhand', 'jelly', 'chestcrab'], rooms: ['boss:admiral', 'swim', 'pack:deckhand,deckhand,harpooner,harpooner,jelly', 'dig:deckhand'] },
  { i: 3, name: 'The Frozen Deep', stone: 'mstone', sname: 'The Mountain Stone', done: 'mountDone', cols: 9, rows: 5, gates: 4, loops: 2, floor: G.CAVE, boss: 'yeti', bname: 'the Yeti',
    foes: ['wolf', 'icebat', 'ram'], rooms: ['boss:snowowl', 'bow', 'pack:wolf,wolf,wolf,ram,icebat,icebat', 'dark'] },
  { i: 4, name: 'The Cloud Maze', stone: 'skstone', sname: 'The Sky Stone', done: 'skyDone', cols: 9, rows: 5, gates: 4, loops: 1, floor: G.CLOUD, boss: 'hawk', bname: 'the Storm Hawk',
    foes: ['sentry', 'sprite', 'shade'], rooms: ['boss:tyrant', 'bow', 'pack:sentry,sentry,sprite,sprite,shade,shade', 'mimic'] },
];
LABS.forEach((L) => { L.id = 'lab' + L.i; L.y0 = 268 + L.i * 30; L.ax = 140.5; L.ay = L.y0 + 13.5; ZONES.push({ id: L.id, name: L.name, mouth: [0, 0] }); });

Object.assign(CREATURES, {
  rootbat: Object.assign({}, CREATURES.batqueen, { name: 'The Hollow Matriarch', mini: 1, note: 'Mother of the bats under the forest. Sidestep the dive and hit her as she passes.' }),
  colossus: { dmg: 2, name: 'The Glass Colossus', look: 'golem', ai: 'warden', r: 24, hp: 60, xp: 120, boss: true, mini: 1, w: { speed: 58, slam: 60, volley: 8, summon: 'golem' }, note: 'A golem the size of a cart. It leaps where you stand and throws rings of shards.' },
  admiral: Object.assign({}, CREATURES.captain, { name: 'The Drowned Admiral', mini: 1 }),
  snowowl: Object.assign({}, CREATURES.owl, { name: 'The Snow Owl', mini: 1, hp: 110 }), // the fourth dungeon's mini-boss: far tougher than the owl it is modelled on
  treant: { dmg: 2, name: 'The Elder Rootwood', ai: 'warden', r: 30, hp: 130, xp: 160, boss: true, lab: 0, w: { walk: 1, speed: 46, slam: 74, volley: 10, summon: 'wisp' },
    note: 'A tree that walked down here a very long time ago. Its roots come up where you stand, and it throws rings of thorns.' },
  centi: { dmg: 2, name: 'The Iron Centipede', ai: 'centi', r: 18, hp: 110, xp: 200, boss: true, lab: 1,
    note: 'Its plates turn any blade. Light a bomb pod and lure it over the blast, then strike while the armor is off.' },
  abyss: { dmg: 2.5, name: 'The Abyssal Kraken', look: 'kraken', ai: 'abyss', r: 38, hp: 170, xp: 260, boss: true, lab: 2, fly: true,
    note: 'Its wet hide turns most of a sword blow. Open one of the three drains: the pool drops and the head is stranded beside that drain. Strike it then.' },
  yeti: { dmg: 2.5, name: 'The Yeti', ai: 'yeti', r: 26, hp: 170, xp: 300, boss: true, lab: 3,
    note: 'It swings its club in threes. Roll out of each ring, then punish it while it catches its breath.' },
  hawk: { dmg: 2, name: 'The Storm Hawk', ai: 'hawk', r: 30, hp: 170, xp: 340, boss: true, lab: 4, fly: true,
    note: 'It dives across the whole arena. Step off the line, or it will carry you over the edge. Strike when it lands to rest.' },
});
['tyrant'].forEach((t) => { CREATURES[t].mini = 1; });

// ---------- Building ----------
function genLabs() {
  const put = (x, y, g, b, o) => { if (!inMap(x, y)) return; const i = ti(x, y); W.ground[i] = g; W.biome[i] = b; W.obj[i] = o || O.NONE; };
  const rect = (x0, y0, x1, y1, g, b) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, g, b); };
  const disc = (cx, cy, r, g, b) => { for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) if (dist(x + 0.5, y + 0.5, cx, cy) <= r) put(x, y, g, b); };
  const spawn = (type, x, y, guard) => W.spawns.push({ type, x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, guard });
  LABS.forEach((L) => {
    const b = B.L0 + L.i, F = L.floor, wall = L.i === 4 ? G.VOID : G.LWALL, y0 = L.y0, rnd = mulberry(900 + L.i * 37);
    rect(2, y0 - 1, 158, y0 + 28, wall, b);
    // --- the dungeon itself: rooms and doorways, built from the tables in dungeons.js ---
    dunBuild(L, { put, rect, spawn, b, F, wall });
    // --- the arena: a round floor with a wall, water or open sky around it ---
    const ax = L.ax, ay = L.ay;
    if (L.i === 4) { disc(ax, ay, 11.6, G.EDGE, b); disc(ax, ay, 8.2, G.STONE, b); }
    else if (L.i === 2) { disc(ax, ay, 10.4, G.SEA, b); disc(ax, ay, 7.2, F, b); }
    else disc(ax, ay, 9.2, F, b);
    addProp('zdoor', ax, ay + (L.i === 4 ? 7.4 : L.i === 2 ? 6.4 : 8.4), { r: 0, act: 'Leave', look: 'opening', lab: L.i, out: 1, need: L.done, hid: 1 });
    if (L.i === 1) [[-5.5, -3], [5.5, -3], [-5.5, 4], [5.5, 4], [0, -6.5]].forEach(([dx, dy]) => addProp('pod', ax + dx, ay + dy, { r: 8, act: 'Light the fuse' }));
    else [[-5, -2.5], [5, -2.5], [0, 5]].forEach(([dx, dy]) => addProp('banchor', ax + dx * (L.i === 2 ? 0.8 : 1), ay + dy * (L.i === 2 ? 0.8 : 1), { r: 8, lab: L.i, act: ['Cut the feeding root', '', 'Open the drain', 'Light the brazier', 'Launch from the perch'][L.i] })); // the dungeon's tool gives you an opening in the boss fight
    // --- the way down, beside the Stone ---
    const s = LANDMARKS.find((l) => l.id === L.stone), mx = s.x + (L.i === 2 ? -2.6 : 3.0), my = s.y + (L.i === 2 ? 2.4 : 2.6);
    const mi = ti(Math.floor(mx), Math.floor(my)); if (SOLID_G(W.ground[mi])) W.ground[mi] = L.i === 4 ? G.STONE : W.ground[ti(Math.floor(s.x), Math.floor(s.y) + 1)]; W.obj[mi] = O.NONE;
    // where you stand when you come back up: dry, solid ground next to the opening
    L.out = [[0, 1.2], [1.2, 0], [-1.2, 0], [0, -1.2], [1.2, 1.2], [-1.2, -1.2]].map(([dx, dy]) => [mx + dx, my + dy]).find(([x, y]) => { const g = W.ground[ti(Math.floor(x), Math.floor(y))]; return walkable(Math.floor(x), Math.floor(y)) && g !== G.TIDE && g !== G.SHALLOW; }) || [mx, my];
    L.mouth = [mx, my]; ZONES.find((z) => z.id === L.id).mouth = L.i === 4 ? [124.5, 13.5] : [mx, my];
    addProp('zdoor', mx, my, { r: 0, act: 'Go down', look: 'mouth', lab: L.i, need: L.id, hid: 1, to: [L.start[0], L.start[1]], zone: L.id, title: L.name, sub: 'Dungeon of ' + L.sname.replace('The', 'the') });
  });
}

// ---------- Flow ----------
const labOf = () => LABS.find((L) => L.id === S.cave);
const inArena = (L) => dist(P.x, P.y, L.ax * TILE, L.ay * TILE) < 13 * TILE;
function openLab(i) {
  const L = LABS[i]; S.flags[L.id] = 1; Game.hold = true; sfx('solve'); shake(9);
  after(1.0, () => say(L.sname, [i === 2 || i === 4 ? 'The seal breaks, but the Stone does not clear. Its sour note is not coming from the Stone at all. It is coming from underneath.' : 'The beast is down, but the Stone does not clear. Its sour note is not coming from the Stone at all. It is coming from underneath.',
    ['The ground beside it splits along a seam of old roots, and a stair goes down into the dark.', 'The sand beside it pours away into a square shaft lined with cut stone.', 'The rock beside it cracks open. Sea water drains down a stair that was not there before.', 'The ice beside it shears off, and blue light comes up from a tunnel below.', 'The clouds beside it part, and a path of mist leads away into the open sky.'][i],
    'Whatever is souring this Stone is at the bottom of that.'], () => { Game.hold = false; banner(L.name, 'Dungeon of ' + L.sname.replace('The', 'the')); saveState(); }));
}
function startArena(L) {
  creatures = creatures.filter((c) => c.type !== L.boss); Saga.strikes = [];
  W.props.forEach((p) => { if (p.kind === 'pod') { p.fuse = 0; p.gone = 0; } });
  banner(CREATURES[L.boss].name, 'Guardian of ' + L.sname.replace('The', 'the'));
  after(1.4, () => { if (S.cave !== L.id || !inArena(L)) return; sfx('roar'); shake(10); const c = makeCreature(L.boss, L.ax * TILE, (L.ay - 3) * TILE); c.hx = L.ax * TILE; c.hy = L.ay * TILE; c.seen = true; c.cd = 2; creatures.push(c); burst(c.x, c.y - 10, PAL.res, 30, 170, 5, 0.8); });
}
function labInteract(p) {
  if (dunInteract(p)) return true;
  if (p.kind === 'pod') { if (!S.tools.blast) { sfx('deny'); say('Wild pod', ['It will not light from a spark. You need a proper fuse.']); return true; } p.fuse = 2.0; sfx('charge'); floatText('Lit!', p.x, p.y - 30, '#ffb14a'); tipOnce('pod', 'The pod is lit. Get clear, and get the centipede next to it.'); return true; }
  if (p.kind === 'lever' && p.lab !== undefined) {
    const L2 = LABS[p.lab], t2 = L2.bars[p.n][1], gx = (t2 % MAP_W + 0.5) * TILE, gy = (Math.floor(t2 / MAP_W) + 0.5) * TILE, ang = Math.atan2(gy - P.y, gx - P.x);
    const way = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8];
    S.flags['lv' + p.lab + '_' + p.n] = 1; p.pulled = Game.time; sfx('solve'); saveState();
    // the view slides over to the gate so you watch its bars drop, then comes back
    Game.cine = { t: 2.6, at: 1.5, x: gx, y: gy, fn: () => { labBars(); sfx('bonk'); shake(7); burst(gx, gy, '#cfd8e6', 18, 150, 4); ringFx(gx, gy, 46, 'rgba(255,255,255,.7)', 0.4); } };
    banner('A gate opens', 'Bars drop into the floor to the ' + way); return true;
  }
  if (p.kind !== 'zdoor' || p.lab === undefined) return false;
  const L = LABS[p.lab];
  if (p.need && !S.flags[p.need]) { sfx('deny'); return true; }
  if (p.out) { goTo({ to: L.out, zone: L.i === 4 ? 'sky' : null }); return true; }
  if (p.lgate) {
    if (S.flags[L.done]) { say('The gate', ['The gate stands open. The arena beyond is quiet now.']); return true; }
    if (!(S.bk && S.bk[L.i])) { sfx('deny'); say('Boss door', ['A great door with one keyhole the size of your fist. A small key will not turn it. You need the Boss Key.']); return true; }
    goTo(p); after(0.7, () => startArena(L)); return true;
  }
  goTo(p); return true;
}
// what used to happen when the old bosses fell now happens when the labyrinth's guardian falls
function stoneDone(L) {
  const f = S.flags; f[L.done] = 1; Game.hold = true; Saga.strikes = [];
  creatures.forEach((c) => { if (dist(c.x, c.y, L.ax * TILE, L.ay * TILE) < 14 * TILE && !CREATURES[c.type].boss) c.dead = true; });
  const lines = [
    ['The Rootwood sags and goes still. Far above you, the Humming Stone rings one clean note, and the sour hum is gone.', 'The purple glow drains out of the roots. This Stone is fixed.', 'Far to the north, stone grinds on stone. The North Gate is opening.'],
    ['The last plate stops rattling. Above you the Desert Stone rings one clean note.', 'Two Stones are fixed. Across the desert the dust piles stop moving and the Tumble Thorns slow down.', 'Far to the east, past the Deep Swamp, you hear the sea answer. The next Stone is on the Drowned Coast, across deep water.'],
    ['The great arms slide back into the dark water. Above you the Coast Stone rings one clean note, and the lighthouse lamp steadies.', 'Along the flats, the drowned crews lie down at last.', 'A cold, clean wind comes off the sea and heads inland, toward the mountains. The snow on the high road will not last.'],
    ['The Yeti sits down in the snow, puzzled, as if it has just woken up. Above you the Mountain Stone rings one clean note.', "North of here, stone grinds on stone. The Sleeper's Door is opening.", 'Whatever slept behind it is not there now. But the wind coming out of that doorway smells of rain, and it is blowing from above.'],
    ['The Storm Hawk folds its wings and drops away through the clouds. The Sky Stone rings, and four notes answer from far below: forest, desert, coast and mountain.', 'Five Stones, one steady hum. For a moment the whole sky is still.'],
  ][L.i];
  after(1.6, () => say(L.sname, lines, () => {
    fade(true);
    after(0.5, () => {
      P.x = L.out[0] * TILE; P.y = L.out[1] * TILE; Saga.safe = [P.x, P.y]; S.cave = L.i === 4 ? 'sky' : null; Game.cam.x = P.x; Game.cam.y = P.y; S.p.hp = S.p.maxHp; fade(false); Game.hold = false; refreshHUD();
      giveReward({ heart: 1, marks: 30 + L.i * 15, echo: L.i > 1 ? 1 : 0 }, P.x, P.y);
      if (L.i === 0) openGate(false);
      if (L.i < 4) banner('Chapter ' + ['one', 'two', 'three', 'four'][L.i] + ' complete', ['1', '2', '3', '4'][L.i] + ' of 5 Stones restored');
      if (L.i === 2) { openRoad(false); after(2, () => voice(['Three. The mountain road is open now. Go north through the gate beyond the forest.'])); }
      if (L.i === 3) after(2, () => voice(['Four. Only mine is left.', "It is above you. Go through the Sleeper's Door and climb."]));
      if (L.i === 4) after(1.2, theftStart);
      saveState();
    });
  }));
}
function labBossDead(c) {
  const d = CREATURES[c.type];
  if (c.type === 'briar') { openLab(0); return true; }
  if (c.type === 'queen' || c.type === 'alpha') { creatures.forEach((w) => { if (w.pack) w.dead = true; }); openLab(c.type === 'queen' ? 1 : 3); return true; }
  if (d.lab !== undefined) { stoneDone(LABS[d.lab]); return true; }
  if (d.mini) { banner(d.name + ' defeated', 'Whatever it was guarding is yours'); saveState(); return true; }
  return false;
}
function labReward(r, got) {
  dunReward(r, got);
  if (r.lmap !== undefined) { S.lmap = S.lmap || {}; S.lmap[r.lmap] = 1; got.push('the Dungeon Map'); after(1.4, () => tipOnce('lmap', 'The Dungeon Map shows every room here. Open the map from the top bar.')); }
  if (r.lcomp !== undefined) { S.lcomp = S.lcomp || {}; S.lcomp[r.lcomp] = 1; got.push('the Compass'); after(1.4, () => tipOnce('lcomp', 'The Compass marks chests, switches and the boss door on the map, and points you at the nearest key you have not found.')); }
}
function labBlock(c) {
  if (c.type === 'centi' && c.armor > 0) { tipOnce('armor', 'Its plates turn your sword. Light one of the bomb pods and lure it over the blast.'); floatText('armored', c.x, c.y - 30, '#cfd9e2'); return true; }
  if (c.type === 'hawk' && c.state !== 'perch') return true;
  if (c.type === 'abyss' && c.state !== 'up') return true;
  if (c.type === 'yeti' && c.state === 'tired') c.hp -= 3; // extra while it is winded
  return false;
}
function labTick(dt, g) {
  const L = labOf();
  if (!L) return;
  if (P.x < 121 * TILE) dunTick(dt, L); else if (Saga.lockin) { Saga.lockin = null; dunApply(); }
  // the open edge of the sky arena
  if (g === G.EDGE && !Game.dead && P.state !== 'dodge') {
    sfx('hurt'); Game.redFlash = 0.4; S.p.hp = Math.max(0.5, S.p.hp - 1.5); P.x = L.ax * TILE; P.y = (L.ay + 4) * TILE; P.kx = P.ky = 0; P.inv = 1.2; Game.cam.x = P.x; Game.cam.y = P.y; refreshHUD();
    toast('You fall, and the wind throws you back onto the stone.', 3500);
  }
  // bomb pods
  for (const p of W.props) {
    if (p.kind !== 'pod') continue;
    if (p.gone > 0) { p.gone -= dt; continue; }
    if (!(p.fuse > 0)) continue;
    p.fuse -= dt;
    if (p.fuse > 0) continue;
    p.gone = 7; sfx('kill'); shake(10); burst(p.x, p.y - 6, '#ffb14a', 30, 220, 5, 0.7); ringFx(p.x, p.y, 84, 'rgba(255,177,74,.9)', 0.4);
    if (dist(P.x, P.y, p.x, p.y) < 70) hurtPlayer(1, p.x, p.y);
    for (const c of creatures) if (c.type === 'centi' && !c.dead) { // only a blast at the head cracks the plates; along the body it does nothing
      if (dist(c.x, c.y, p.x, p.y) < 78) { c.armor = 0; c.bare = 7; c.stun = 2; c.woke = 0; floatText('Armor broken!', c.x, c.y - 40, '#ffe27a'); sfx('solve'); }
      else { const hit = (c.trail || []).find((s) => dist(s[0], s[1], p.x, p.y) < 84); if (hit) { burst(hit[0], hit[1], '#cfd9e2', 10, 120); floatText('armored', hit[0], hit[1] - 30, '#cfd9e2'); sfx('clink'); } }
    }
    for (const c of creatures) if (c.type !== 'centi' && !c.dead && dist(c.x, c.y, p.x, p.y) < 70) damageCreature(c, 6, 0, -1);
  }
}
const strike = (x, y, r, t, k, dmg) => Saga.strikes.push({ x, y, t, t0: t, r, k, dmg });

// ---------- The five guardians ----------
// Desert: a long armored body that only bombs can open
AI.centi = (c, dt, d, dx, dy) => {
  const rage = c.hp < c.maxHp / 2;
  if (c.armor === undefined) { c.armor = 1; c.a = Math.PI / 2; c.trail = []; }
  if (c.bare > 0) { c.bare -= dt; if (c.bare <= 0) { c.armor = 1; floatText('The plates close', c.x, c.y - 40, '#cfd9e2'); sfx('clink'); } }
  c.hitCd -= dt;
  if (c.stun > 0) { c.stun -= dt; c.moving = false; if (c.stun <= 0 && c.woke === 0) { c.woke = 1; c.frenzy = 2.6; sfx('roar'); shake(4); } return; } // it comes round from a blast in a fury
  if (c.frenzy > 0) c.frenzy -= dt;
  let want = Math.atan2(dy, dx);
  if (dist(c.x, c.y, c.hx, c.hy) > 8 * TILE) want = Math.atan2(c.hy - c.y, c.hx - c.x);
  c.a += clamp(angDiff(want, c.a), -1, 1) * (rage ? 2.2 : 1.6) * dt;
  const sp = c.frenzy > 0 ? (rage ? 300 : 244) : (c.armor ? (rage ? 150 : 122) : 70); // twice its usual speed for a moment after waking
  moveBody(c, Math.cos(c.a) * sp * dt, Math.sin(c.a) * sp * dt, 12); c.dx = Math.cos(c.a); c.dy = Math.sin(c.a); c.moving = true;
  const t = c.trail, last = t[0]; if (!last || dist(last[0], last[1], c.x, c.y) > 7) { t.unshift([c.x, c.y]); if (t.length > 44) t.pop(); }
  if (c.hitCd <= 0 && (touching(c) || t.some((s, n) => n % 4 === 3 && dist(s[0], s[1], P.x, P.y) < 22)) && hurtPlayer(dmgOf(c), c.x, c.y)) c.hitCd = 1.0;
};
// Coast: arms from below that are hard to read, and a head that rises somewhere new each time
AI.abyss = (c, dt, d, dx, dy) => {
  const rage = c.hp < c.maxHp / 2, L = LABS[2], cx = L.ax * TILE, cy = L.ay * TILE;
  c.moving = false; c.kx = c.ky = 0; c.t -= dt; if (c.strand > 0) c.strand -= dt;
  if (c.state === 'up') {
    c.dx = dx;
    if (!c.fired && c.t < 2.6) { c.fired = 1; for (let i = 0; i < 12; i++) fireShot(c.x, c.y - 10, Math.cos(i * TAU / 12), Math.sin(i * TAU / 12), 150, 'water'); sfx('swing'); }
    if (c.t <= 0) { const was = c.wasStrand; c.wasStrand = 0; c.strand = 0; c.state = 'hide'; c.n = (rage ? 9 : 6) + (was ? 3 : 0); c.t = 0.8; burst(c.x, c.y, '#74c7cc', 24, 150, 4); c.x = cx; c.y = cy; }
    return;
  }
  c.state = 'hide';
  if (c.t > 0) return;
  if (c.n > 0) {
    c.n--; const k = Math.floor(rand(4)), vx = P.moving ? P.fx * 170 : 0, vy = P.moving ? P.fy * 170 : 0;
    let tx = P.x, ty = P.y;                                    // where you are
    if (k === 1) { tx += vx * 0.7; ty += vy * 0.7; }            // where you are going
    else if (k === 2) { const a = rand(TAU); tx += Math.cos(a) * 80; ty += Math.sin(a) * 80; } // near you
    if (k === 3) { const a = rand(TAU); for (let j = -2; j <= 2; j++) strike(P.x + Math.cos(a) * j * 60, P.y + Math.sin(a) * j * 60, 40, 0.75 + Math.abs(j) * 0.12, 'kraken', dmgOf(c)); } // a whole row
    else { const dd2 = dist(tx, ty, cx, cy), m = 6.6 * TILE; if (dd2 > m) { tx = cx + (tx - cx) * m / dd2; ty = cy + (ty - cy) * m / dd2; } strike(tx, ty, 50, rand(0.55, 0.95), 'kraken', dmgOf(c)); }
    c.t = rand(rage ? 0.25 : 0.4, rage ? 0.7 : 0.95); sfx('charge'); return;
  }
  if (Saga.strikes.some((s) => s.t > 0)) return;
  const a = rand(TAU); c.x = cx + Math.cos(a) * 8.3 * TILE; c.y = cy + Math.sin(a) * 8.3 * TILE; c.state = 'up'; c.t = rage ? 3.4 : 4.2; c.fired = 0; sfx('roar'); shake(6); burst(c.x, c.y, '#74c7cc', 30, 170, 5);
  tipOnce('abyss', 'The head is up at the edge of the island, but its wet hide turns your sword. The drains on the island lower the pool.');
};
// Mountain: three club swings in a row, then it has to breathe
AI.yeti = (c, dt, d, dx, dy) => {
  const rage = c.hp < c.maxHp / 2;
  c.t -= dt; c.hitCd -= dt;
  if (c.state === 'tired') { c.moving = false; if (c.t <= 0) { c.state = 'idle'; c.cd = 0.6; } return; }
  if (c.state === 'swing') {
    c.moving = false;
    if (c.t <= 0) {
      if (c.n > 0) { c.n--; c.t = rage ? 0.55 : 0.75; c.dx = dx; c.dy = dy; c.sw = Game.time; strike(P.x, P.y, 62, c.t, 'yeti', dmgOf(c)); sfx('charge'); }
      else if (!Saga.strikes.some((s) => s.t > 0)) { c.state = 'tired'; c.t = rage ? 1.7 : 2.3; floatText('winded', c.x, c.y - 60, '#ffe27a'); tipOnce('yeti', 'The Yeti is winded after its swings. This is your opening.'); if (rage) for (let i = 0; i < 10; i++) fireShot(c.x, c.y - 10, Math.cos(i * TAU / 10), Math.sin(i * TAU / 10), 150, 'thorn'); }
    }
    return;
  }
  c.state = 'idle'; c.cd -= dt;
  if (d > c.r + 40) stepTo(c, P.x, P.y, rage ? 96 : 78, dt); else c.moving = false;
  if (c.hitCd <= 0 && touching(c) && hurtPlayer(dmgOf(c) - 1, c.x, c.y)) c.hitCd = 1.2;
  if (c.cd <= 0 && d < 150) { c.state = 'swing'; c.n = rage ? 4 : 3; c.t = 0.2; sfx('roar'); }
};
// Sky: it leaves, then crosses the whole arena along a marked line
AI.hawk = (c, dt, d, dx, dy) => {
  const rage = c.hp < c.maxHp / 2, L = LABS[4], cx = L.ax * TILE, cy = L.ay * TILE;
  c.moving = false; c.kx = c.ky = 0; c.t -= dt;
  switch (c.state) {
    case 'perch': c.air = 0; c.dx = dx; if (c.t <= 0) { c.state = 'away'; c.t = 1.0; c.n = rage ? 5 : 3; burst(c.x, c.y - 10, '#fff6a0', 20, 150, 4); sfx('roar'); } break;
    case 'aim': if (c.t <= 0) { c.state = 'dive'; c.x = c.sx; c.y = c.sy; c.hit = 0; sfx('swing'); } break;
    case 'dive': {
      const len = dist(c.sx, c.sy, c.ex, c.ey), ux = (c.ex - c.sx) / len, uy = (c.ey - c.sy) / len, sp = rage ? 760 : 640;
      c.x += ux * sp * dt; c.y += uy * sp * dt; c.dx = ux; c.air = 14;
      if (!c.hit && dist(c.x, c.y, P.x, P.y) < 40 && hurtPlayer(dmgOf(c), c.x - ux * 20, c.y - uy * 20)) { c.hit = 1; P.kx = ux * 420; P.ky = uy * 420; }
      if (dist(c.x, c.y, c.sx, c.sy) >= len) { c.n--; if (c.n > 0) { c.state = 'away'; c.t = rage ? 0.25 : 0.5; } else { c.state = 'perch'; c.x = cx; c.y = cy - 40; c.t = rage ? 3.0 : 3.8; shake(6); burst(c.x, c.y, '#fff6a0', 20, 150, 4); tipOnce('hawk', 'The Storm Hawk has landed to rest. Hit it now.'); } }
      break; }
    default: // away: pick the next line, through where you are standing
      c.state = 'away';
      if (c.t <= 0) { const a = rand(TAU), far = 15 * TILE; c.sx = P.x - Math.cos(a) * far; c.sy = P.y - Math.sin(a) * far; c.ex = P.x + Math.cos(a) * far; c.ey = P.y + Math.sin(a) * far; c.state = 'aim'; c.t = rage ? 0.7 : 0.95; sfx('charge'); }
  }
};

// ---------- Art ----------
function labGround(c, x, y, g, b, px, py, h, h2) {
  const F = (col) => { c.fillStyle = col; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); }, face = gAt(x, y + 1) !== G.LWALL && g === G.LWALL;
  if (g === G.EDGE) { const k = clamp((y - 388) / 30, 0, 1); F('rgb(' + Math.round(lerp(150, 240, k)) + ',' + Math.round(lerp(205, 200, k)) + ',' + Math.round(lerp(244, 220, k)) + ')'); if (h < 0.3) ell(c, px + 16, py + 16, 18, 7, 'rgba(255,255,255,.45)'); return; }
  const i = b - B.L0;
  if (i === 0) { F(h < 0.5 ? '#3b2a1e' : '#35261b'); c.strokeStyle = '#6b4a2c'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(px + h * 20, py); c.bezierCurveTo(px + 20, py + 10, px + 4, py + 20, px + 12 + h2 * 16, py + 32); c.stroke(); if (h2 < 0.3) circ(c, px + 22, py + 9, 2.5, '#5f8a4a'); if (face) { c.fillStyle = '#2a1d14'; c.fillRect(px, py + 24, TILE + 0.5, 8.5); } }
  else if (i === 1) { F('#b9824a'); c.fillStyle = '#a06e3a'; c.fillRect(px, py + 15, TILE + 0.5, 2); c.fillRect(px + (y % 2 ? 8 : 22), py, 2, 15); c.fillRect(px + (y % 2 ? 22 : 8), py + 17, 2, 15); if (h < 0.12) { c.fillStyle = '#8a5a2c'; c.fillRect(px + 10, py + 5, 7, 6); } if (face) { c.fillStyle = '#7a4f28'; c.fillRect(px, py + 25, TILE + 0.5, 7.5); } }
  else if (i === 2) { F(h < 0.5 ? '#2f5560' : '#2a4e59'); if (h < 0.4) circ(c, px + 8 + h2 * 16, py + 10 + h * 20, 2.5, '#8fb8b0'); if (h2 < 0.2) { line(c, px + 16, py + 28, px + 12, py + 16, '#ff7f9c', 3); circ(c, px + 12, py + 15, 3, '#ff7f9c'); } if (h2 > 0.8) line(c, px + 4, py + 30, px + 10, py + 12, '#5f8f5a', 2); if (face) { c.fillStyle = '#1f3b44'; c.fillRect(px, py + 24, TILE + 0.5, 8.5); } }
  else { F(h < 0.5 ? '#9fc9e6' : '#93bfde'); poly(c, [px, py + 32, px + 12 + h * 10, py + 4, px + 22, py + 32], '#c4e2f4'); line(c, px + 12 + h * 10, py + 4, px + 16, py + 32, 'rgba(255,255,255,.7)', 1.2); if (face) { c.fillStyle = '#6f9fc4'; c.fillRect(px, py + 25, TILE + 0.5, 7.5); } }
}
Object.assign(SAGA_DRAW, {
  treant(c, e, x, y, t, sc, face, W1) {
    const walk = e.moving ? 1 : 0, sway = Math.sin(t * 1.2) * 0.04 + walk * Math.sin(t * 7) * 0.07, wind = e.state === 'windup' || e.state === 'swell';
    shadow(c, x, y + 4, 40, 12, 0.35); c.translate(x, y - walk * Math.abs(Math.sin(t * 7)) * 4); c.rotate(sway); // it lurches from root to root when it walks
    for (let i = -3; i <= 3; i++) line(c, i * 7, 0, i * 13 + Math.sin(t + i) * 3, 10, W1('#4f3526'), 6);
    poly(c, [-20, 2, -15, -52, -24, -70, -8, -62, 0, -84, 8, -62, 24, -70, 15, -52, 20, 2], W1('#6b4a34')); poly(c, [-6, 2, -5, -50, 4, -58, 6, 2], W1('#7d5a40'));
    [[-26, -76, 22], [22, -80, 24], [0, -98, 26], [-14, -94, 18], [14, -96, 18]].forEach(([ox, oy, r], i) => { circ(c, ox + Math.sin(t * 1.5 + i) * 2, oy, r, W1(i % 2 ? '#2f7a4a' : '#3a8a54')); });
    circ(c, -7, -40, 4.5, '#16222c'); circ(c, 7, -40, 4.5, '#16222c'); circ(c, -7, -40, 2, PAL.res); circ(c, 7, -40, 2, PAL.res);
    c.fillStyle = '#16222c'; c.beginPath(); c.ellipse(0, -24, 8, wind ? 9 : 4, 0, 0, TAU); c.fill();
    [-1, 1].forEach((s) => { line(c, s * 16, -46, s * (38 + (wind ? 8 : 0)), -30 - (wind ? 26 : 0), W1('#6b4a34'), 7); circ(c, s * (38 + (wind ? 8 : 0)), -30 - (wind ? 26 : 0), 7, W1('#3a8a54')); });
  },
  centi(c, e, x, y, t, sc, face, W1) {
    const tr = e.trail || [], bare = !(e.armor > 0), plate = W1(bare ? '#c96a4a' : '#8d97a3'), edge = W1(bare ? '#8f3b2c' : '#5a6470');
    for (let n = Math.min(tr.length - 1, 43); n >= 3; n -= 4) { const s = tr[n], w = Math.sin(t * 14 + n) * 3; line(c, s[0] - 15, s[1] + w, s[0] + 15, s[1] - w, '#3a2a2a', 2); shadow(c, s[0], s[1] + 3, 12, 4, 0.2); ell(c, s[0], s[1] - 5, 13, 10, edge); ell(c, s[0], s[1] - 7, 11, 7.5, plate); if (!bare) ell(c, s[0] - 3, s[1] - 9, 4, 2, 'rgba(255,255,255,.5)'); }
    shadow(c, x, y + 3, 16, 5, 0.25); ell(c, x, y - 6, 17, 13, edge); ell(c, x, y - 8, 15, 10, plate);
    const ax = e.dx || 0, ay = e.dy || 1; circ(c, x + ax * 9 - ay * 6, y - 8 + ay * 9 + ax * 6, 2.6, PAL.res); circ(c, x + ax * 9 + ay * 6, y - 8 + ay * 9 - ax * 6, 2.6, PAL.res);
    line(c, x + ax * 12 - ay * 5, y - 6 + ay * 12 + ax * 5, x + ax * 24 - ay * 9, y - 6 + ay * 24 + ax * 9, '#3a2a2a', 2.5); line(c, x + ax * 12 + ay * 5, y - 6 + ay * 12 - ax * 5, x + ax * 24 + ay * 9, y - 6 + ay * 24 - ax * 9, '#3a2a2a', 2.5);
    if (e.stun > 0) for (let i = 0; i < 3; i++) circ(c, x + Math.cos(t * 6 + i * 2.1) * 14, y - 26 + Math.sin(t * 6 + i * 2.1) * 4, 2.2, '#ffe27a');
  },
  yeti(c, e, x, y, t, sc, face, W1) {
    const tired = e.state === 'tired', bob = e.moving ? Math.abs(Math.sin(t * 7)) * -3 : tired ? Math.sin(t * 9) * 1.5 : 0, k = e.sw ? clamp((Game.time - e.sw) / 0.6, 0, 1) : 1, up = e.state === 'swing' ? Math.sin(k * Math.PI) : 0;
    shadow(c, x, y + 3, 30, 9, 0.3); c.translate(x, y + bob); c.scale(face, 1);
    ell(c, -11, -4, 9, 6, W1('#cfdbe6')); ell(c, 11, -4, 9, 6, W1('#cfdbe6'));
    ell(c, 0, -30 + (tired ? 5 : 0), 27, 30, W1('#f2f6fa')); ell(c, 2, -24 + (tired ? 5 : 0), 16, 18, W1('#dfe8f0'));
    ell(c, 0, -58 + (tired ? 8 : 0), 15, 13, W1('#f2f6fa')); ell(c, 2, -56 + (tired ? 8 : 0), 10, 7, W1('#8fb2cc'));
    circ(c, -2, -58 + (tired ? 8 : 0), 2, tired ? '#16222c' : PAL.res); circ(c, 7, -58 + (tired ? 8 : 0), 2, tired ? '#16222c' : PAL.res); rrect(c, -1, -52 + (tired ? 8 : 0), 8, tired ? 5 : 2.5, 1, '#16222c');
    poly(c, [-10, -68, -14, -80, -5, -70], '#dfe8f0'); poly(c, [12, -68, 16, -80, 7, -70], '#dfe8f0');
    c.save(); c.translate(22, -40); c.rotate(-1.9 * up + (tired ? 1.2 : 0.3)); line(c, 0, 0, 0, -18, W1('#f2f6fa'), 11); line(c, 0, -16, 6, -62, '#7a5236', 7); ell(c, 8, -66, 11, 13, '#5a3d28'); circ(c, 4, -70, 2.5, '#8a6a4a'); c.restore();
    line(c, -22, -40, -30, -14, W1('#f2f6fa'), 11);
  },
  hawk(c, e, x, y, t, sc, face, W1) {
    if (e.state === 'away' || e.state === 'aim') return;
    const dive = e.state === 'dive', fl = dive ? -0.25 : Math.sin(t * 5) * 0.5;
    ell(c, x, y + 8, dive ? 46 : 30, dive ? 12 : 9, 'rgba(15,31,41,.25)');
    c.translate(x, y - (e.air || 0) - 24); if (dive) c.rotate(Math.atan2(e.ey - e.sy, e.ex - e.sx) + Math.PI / 2); else c.scale(face, 1);
    [-1, 1].forEach((s) => { c.save(); c.scale(s, 1); c.rotate(-0.2 + fl); poly(c, [6, -14, 74, -30, 86, -10, 60, 6, 8, 8], W1('#8a5a34')); poly(c, [60, 6, 86, -10, 82, 12], W1('#f6efd9')); for (let i = 0; i < 4; i++) line(c, 22 + i * 14, 4, 26 + i * 14, 16, W1('#5a3d28'), 4); c.restore(); });
    ell(c, 0, -4, 20, 30, W1('#a8743f')); ell(c, 0, 6, 12, 18, W1('#f1dfb0')); poly(c, [-10, 26, 0, 50, 10, 26], W1('#5a3d28'));
    ell(c, 0, -32, 13, 12, W1('#f6efd9')); circ(c, -5, -34, 3, '#ffd23e'); circ(c, 5, -34, 3, '#ffd23e'); circ(c, -5, -34, 1.4, '#16222c'); circ(c, 5, -34, 1.4, '#16222c'); poly(c, [-4, -29, 4, -29, 0, -19], '#f08a2c');
    if (!dive) for (let i = 0; i < 3; i++) circ(c, -10 + i * 10, 34 + Math.sin(t * 6 + i) * 2, 2, '#fff6a0');
  },
});
{ const k0 = SAGA_DRAW.kraken; SAGA_DRAW.kraken = (c, e, x, y, t, sc, face, W1) => { if (e.type === 'abyss') { if (e.state !== 'up') { ell(c, x, y, 70, 26, 'rgba(15,31,41,.18)'); return; } c.translate(x, y); c.scale(1.35, 1.35); c.translate(-x, -y); } k0(c, e, x, y, t, sc, face, W1); }; }
{ const t0 = sagaTelegraph; sagaTelegraph = (c, e) => { t0(c, e);
  if (e.type === 'hawk' && e.state === 'aim') { // no line on the ground: only its shadow wheeling at the edge of sight, on the side it will come from
    const p = clamp(1 - e.t / 0.95, 0, 1), dx = e.sx - P.x, dy = e.sy - P.y, l = Math.hypot(dx, dy) || 1, r = 175 - p * 25, w = Math.sin(e.t * 9) * 0.22, a = Math.atan2(dy, dx) + w * (1 - p);
    const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; c.save(); c.translate(x, y); c.rotate(a + Math.PI); c.fillStyle = 'rgba(30,24,80,' + (0.12 + 0.2 * p) + ')';
    c.beginPath(); c.ellipse(0, 0, 16 + p * 8, 6 + p * 3, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-4, 0); c.lineTo(-14, -26 - p * 10); c.lineTo(8, -4); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-4, 0); c.lineTo(-14, 26 + p * 10); c.lineTo(8, 4); c.closePath(); c.fill(); c.restore(); } }; }
Object.assign(SAGA_PROP, {
  pod(c, p, x, y, t) {
    if (p.gone > 0) { ell(c, x, y, 8, 3, 'rgba(15,31,41,.25)'); if (p.gone < 2) circ(c, x, y - 3, 3 * (1 - p.gone / 2), '#7fae62'); return; }
    const lit = p.fuse > 0, pulse = lit ? 1 + Math.sin(t * 30) * 0.12 : 1;
    shadow(c, x, y + 2, 11, 4, 0.25); line(c, x, y, x, y - 8, '#5f8f5a', 3);
    c.save(); c.translate(x, y - 16); c.scale(pulse, pulse); circ(c, 0, 0, 11, lit ? '#ff7f4a' : '#c9503a'); circ(c, -3, -4, 3.5, 'rgba(255,255,255,.4)'); for (let i = 0; i < 5; i++) circ(c, Math.cos(i * 1.26) * 7, Math.sin(i * 1.26) * 7, 1.6, '#3a2a2a'); c.restore();
    line(c, x, y - 27, x + 4, y - 33, '#3a2a2a', 2); if (lit) { circ(c, x + 4, y - 34, 4 + Math.sin(t * 40) * 1.5, '#ffe27a'); circ(c, x, y - 16, 84 * (1 - p.fuse / 2), 'rgba(255,93,108,.12)'); }
  },
});
// A stairwell is built of stone: its kerb and back wall stop you, and the only way onto the steps is from the south.
{ const rb0 = resolveBody; resolveBody = function (e, r, fly) {
  let hit = rb0(e, r, fly); if (fly || !W.props) return hit;
  const wells = LABS.filter((L) => L.mouth && S && S.flags[L.id]).map((L) => [L.mouth[0] * TILE, L.mouth[1] * TILE]); for (const q of W.props) if (q.kind === 'zdoor' && q.well) wells.push([q.x, q.y]);
  for (const [x, wy] of wells) { const cy = wy - 6; if (Math.abs(e.x - x) > 60 || Math.abs(e.y - cy) > 60) continue;
    for (const q of [[x - 31, cy - 24, x - 22, cy + 19], [x + 22, cy - 24, x + 31, cy + 19], [x - 31, cy - 24, x + 31, cy - 2]]) {
      const px = clamp(e.x, q[0], q[2]), py = clamp(e.y, q[1], q[3]), dx = e.x - px, dy = e.y - py, d2 = dx * dx + dy * dy; if (d2 >= r * r) continue; hit = true;
      if (d2 > 0.0001) { const d = Math.sqrt(d2); e.x += (dx / d) * (r - d); e.y += (dy / d) * (r - d); }
      else { const l = e.x - q[0], rr = q[2] - e.x, t = e.y - q[1], b = q[3] - e.y, k = Math.min(l, rr, t, b); if (k === l) e.x = q[0] - r; else if (k === rr) e.x = q[2] + r; else if (k === t) e.y = q[1] - r; else e.y = q[3] + r; }
    } }
  return hit; }; }
{ const z0 = SAGA_PROP.zdoor; SAGA_PROP.zdoor = (c, p, x, y, t) => {
  if ((p.lab === undefined && !p.well) || p.look === 'path') return z0(c, p, x, y, t);
  if (p.hid && !(S && S.flags[p.need])) return;
  if (p.look === 'mouth' || p.well) { // a stairwell built into the ground: a kerb of fitted blocks, and stone steps going down north into the dark
    const cy = y - 6, R = lvPal(Math.floor(x / TILE), Math.floor(y / TILE)), ink = (a) => 'rgba(' + R.ink + ',' + a + ')';
    const X0 = x - 31, X1 = x + 31, Y0 = cy - 24, Y1 = cy + 19, ix0 = x - 22, ix1 = x + 22, iy0 = cy - 16, iy1 = cy + 13;
    c.fillStyle = ink(0.28); c.beginPath(); c.ellipse(x + 8, Y1 + 5, 36, 7, 0, 0, TAU); c.fill(); c.fillRect(X1, Y0 + 6, 7, Y1 - Y0); // the kerb's own shadow, down and to the right
    c.fillStyle = R.deep; c.fillRect(X0, Y1, X1 - X0, 6); c.fillStyle = R.dark; c.fillRect(X0, Y1, X1 - X0, 4.2); // the kerb's front face
    for (let k = 0; k < 5; k++) { c.fillStyle = ink(0.4); c.fillRect(X0 + 6 + k * 13 + (k % 2) * 2, Y1, 1, 4.2); }
    c.fillStyle = R.top; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); // the kerb's top
    c.fillStyle = R.hi; c.fillRect(X0, Y0, X1 - X0, 1.8); c.fillRect(X0, Y0, 1.8, Y1 - Y0); c.fillStyle = R.mid; c.fillRect(X1 - 2, Y0, 2, Y1 - Y0); c.fillRect(X0, Y1 - 1.5, X1 - X0, 1.5);
    c.fillStyle = ink(0.42); // joints between the kerb blocks
    for (let k = 1; k < 5; k++) { c.fillRect(X0 + k * 12.4 + (k % 2), Y0, 1, 8); }
    for (let k = 1; k < 4; k++) { c.fillRect(X0, Y0 + 8 + k * 9, 9, 1); c.fillRect(X1 - 9, Y0 + 4 + k * 9.5, 9, 1); }
    c.fillRect(X0 + 9, Y1 - 6, 1, 6); c.fillRect(X1 - 10, Y1 - 6, 1, 6);
    c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(X0 + 14, Y0 + 3, 7, 1.2); c.fillRect(X1 - 7, Y0 + 18, 4, 1.2); c.fillRect(X0 + 3, Y0 + 26, 3, 1.2);
    c.fillStyle = ink(0.3); c.fillRect(X0 + 40, Y0 + 2.5, 3, 2); c.fillRect(X0 + 3, Y1 - 12, 2.5, 2); // chips
    // the well
    c.fillStyle = '#05060c'; c.fillRect(ix0, iy0, ix1 - ix0, iy1 - iy0);
    const n = 6, sh = (iy1 - iy0 - 5) / n, mix = (a, b, k) => Math.round(a + (b - a) * k), hx = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], A = hx(R.top), D = [10, 11, 22];
    for (let k = 0; k < n; k++) { // steps: the nearest (south) in daylight, each one lower and darker
      const q = Math.pow(k / (n - 1), 0.8), sy = iy1 - (k + 1) * sh, inset = k * 1.5, col = 'rgb(' + mix(A[0], D[0], q) + ',' + mix(A[1], D[1], q) + ',' + mix(A[2], D[2], q) + ')';
      c.fillStyle = col; c.fillRect(ix0 + inset, sy, ix1 - ix0 - inset * 2, sh);
      c.fillStyle = 'rgba(255,255,255,' + (0.3 * (1 - q)) + ')'; c.fillRect(ix0 + inset, sy + sh - 1.2, ix1 - ix0 - inset * 2, 1.2); // worn nosing
      c.fillStyle = 'rgba(4,5,12,.55)'; c.fillRect(ix0 + inset, sy, ix1 - ix0 - inset * 2, 1.1);
      c.fillStyle = 'rgba(4,5,12,' + (0.25 + q * 0.3) + ')'; c.fillRect(ix0 + inset + 9 + (k % 2) * 8, sy + 1, 0.9, sh - 2); c.fillRect(ix1 - inset - 13 - (k % 2) * 6, sy + 1, 0.9, sh - 2);
    }
    c.fillStyle = ink(0.5); c.beginPath(); c.moveTo(ix0, iy0); c.lineTo(ix0 + 12, iy0); c.lineTo(ix0, iy1); c.fill(); // the west wall's shadow across the steps
    const g2 = c.createLinearGradient(0, iy0, 0, iy0 + 13); g2.addColorStop(0, 'rgba(3,4,10,.95)'); g2.addColorStop(1, 'rgba(3,4,10,0)'); c.fillStyle = g2; c.fillRect(ix0, iy0, ix1 - ix0, 13); // the north lip's shadow, and the dark at the bottom
    c.fillStyle = R.deep; c.fillRect(ix1 - 2.2, iy0, 2.2, iy1 - iy0); c.fillStyle = R.dark; c.fillRect(ix1 - 2.2, iy0 + 12, 2.2, iy1 - iy0 - 12); // the east wall catches a little light
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(ix0, iy1, ix1 - ix0, 1.2); // the lit near edge where you step in
    c.fillStyle = ink(0.6); c.fillRect(ix0 - 1, iy0 - 1, ix1 - ix0 + 2, 1); c.fillRect(ix0 - 1, iy0, 1, iy1 - iy0);
    if (R !== ICEPAL) for (const [dx, dy, r] of [[-29, 17, 3], [-24, 19, 2.2], [27, -22, 2.6], [30, 15, 2.4], [-30, -20, 2]]) { c.fillStyle = '#4f8a3c'; c.beginPath(); c.arc(x + dx, cy + dy, r, 0, TAU); c.fill(); c.fillStyle = '#7fbf58'; c.beginPath(); c.arc(x + dx - 0.6, cy + dy - 0.7, r * 0.55, 0, TAU); c.fill(); } // moss at the corners
    circ(c, x, iy0 + 7, 9 + Math.sin(t * 2) * 2, 'rgba(185,140,255,.10)'); return; }
  if (p.look === 'lgate') { const open = S && (S.bk && S.bk[p.lab] || S.flags[LABS[p.lab].done]); rrect(c, x - 26, y - 50, 52, 54, [10, 10, 2, 2], '#3b4654'); rrect(c, x - 20, y - 44, 40, 48, [8, 8, 0, 0], open ? '#0b151b' : '#5a6470'); if (!open) { circ(c, x, y - 22, 6, '#16222c'); c.fillStyle = '#16222c'; c.fillRect(x - 2.5, y - 20, 5, 10); line(c, x, y - 44, x, y + 4, '#3b4654', 2); } else circ(c, x, y - 18, 10 + Math.sin(t * 3) * 2, 'rgba(185,140,255,.35)'); return; }
  if (p.inwall) { rrect(c, x - 21, y - 36, 42, 38, [20, 20, 0, 0], 'rgba(255,255,255,.16)'); rrect(c, x - 17, y - 32, 34, 34, [16, 16, 0, 0], '#060c10'); c.fillStyle = 'rgba(6,12,16,.55)'; c.fillRect(x - 17, y + 2, 34, 7); if (Math.sin(t * 2 + x) > 0.6) circ(c, x + Math.sin(t) * 5, y - 12, 1.5, 'rgba(255,255,255,.5)'); return; } // set into the wall above: an arch with a shadow spilling onto the floor
  rrect(c, x - 19, y - 34, 38, 38, [18, 18, 2, 2], 'rgba(15,31,41,.55)'); rrect(c, x - 14, y - 28, 28, 32, [14, 14, 0, 0], '#060c10'); if (Math.sin(t * 2 + x) > 0.6) circ(c, x + Math.sin(t) * 5, y - 12, 1.5, 'rgba(255,255,255,.5)'); // an opening: black, so you cannot see what waits inside
}; }

function labApart(c) { if (c.type === 'hawk' && inArena(LABS[4])) return false; const a = labArea(P.x, P.y); return a !== null && a !== labArea(c.x, c.y); }

// The Abyssal Kraken: in deep water its hide sheds most of a blow. Stranded by an open drain, it takes the whole of it.
{ const dk = damageCreature; damageCreature = function (c, dmg, dx, dy) {
  if (c && c.type === 'abyss' && !c.dead && !(c.strand > 0)) { dmg = Math.max(1, Math.round(dmg * 0.3)); if (!(c.slickT > Game.time)) { c.slickT = Game.time + 0.9; floatText('slick', c.x, c.y - 56, '#9fd8e0'); } }
  return dk(c, dmg, dx, dy); }; }
