'use strict';
/* saga_play.js: rules, creature brains and story scripts for the expansion. */

const T2 = (x, y) => [x * TILE, y * TILE];
const voice = (lines, done) => say('A voice', lines, done);
const frags = () => S.frags || 0, stones = () => S.stones || 0;
const zoneOf = () => (P.y > OVER_H * TILE ? S.cave : null);

// ---------- Tiles that come and go: the tide, and the Moon Road ----------
// The sea creeps up the flats tile by tile: the edge of the sea goes under first, the top of the beach last.
// tideOver: how far under water a tidal tile is right now (below 0 = dry, 0 to 0.14 = ankle deep and still walkable, more = too deep).
function tideOver(tx, ty) { return Saga.level - (1 - W.tideD[ti(tx, ty)] / 255) * 0.86 - 0.07; }
function sagaPhaseSolid(g, tx, ty) { return g === G.TIDE ? tideOver(tx, ty) > 0.03 : // any standing water on the flats stops you: you walk the sand, never the sea
  g === G.MOON ? nightAmount() < 0.5 : false; }

// ---------- New creature brains ----------
AI.drift = (c, dt, d, dx, dy, hidden) => {
  c.hitCd -= dt;
  if (d > 260 || hidden) { c.moving = false; return; }
  const w = Math.sin(c.anim * 2.2) * 0.6;
  moveBody(c, (dx - dy * w) * 36 * dt, (dy + dx * w) * 36 * dt, c.r * 0.8, true); c.dx = dx; c.moving = true;
  if (c.hitCd <= 0 && touching(c) && hurtPlayer(dmgOf(c), c.x, c.y)) c.hitCd = 1.2;
};
AI.ambush = (c, dt, d, dx, dy, hidden) => {
  c.t -= dt; c.moving = false;
  switch (c.state) {
    case 'rise': if (c.t <= 0) { c.state = 'up'; c.t = 1.7; sfx('bonk'); ringFx(c.x, c.y, 50, 'rgba(255,255,255,.6)', 0.3); if (d < 50) hurtPlayer(dmgOf(c), c.x, c.y); } break;
    case 'up': c.dx = dx; if (c.t <= 0) { c.state = 'down'; c.t = 1.6; } break;
    case 'down': if (c.t <= 0) c.state = 'idle'; break;
    default: c.state = 'idle'; if (d < 76 && !hidden) { c.state = 'rise'; c.t = 0.6; c.tx = c.x; c.ty = c.y; sfx('charge'); }
  }
};
AI.brute = (c, dt, d, dx, dy, hidden) => {
  if (hidden || d > 300 || dist(c.x, c.y, c.hx, c.hy) > 13 * TILE) { c.state = 'idle'; wander(c, dt, 18); return; }
  c.t -= dt;
  if (c.state === 'windup') { c.moving = false; if (c.t <= 0) { c.state = 'recover'; c.t = 0.65; sfx('swing'); if (d < c.r + 36) hurtPlayer(dmgOf(c), c.x, c.y); } }
  else if (c.state === 'recover') { c.moving = false; if (c.t <= 0) c.state = 'idle'; }
  else if (d < c.r + 26) { c.state = 'windup'; c.t = 0.42; c.dx = dx; c.dy = dy; }
  else stepTo(c, P.x, P.y, c.type === 'shade' ? 74 : c.revived ? 70 : 56, dt);
};
AI.bones = (c, dt) => {
  c.t -= dt; c.moving = false;
  if (c.t > 0) return;
  c.type = 'deckhand'; c.revived = 1; c.hp = c.maxHp = 6; c.r = 12; c.state = 'idle'; c.seen = true;
  burst(c.x, c.y - 8, '#e9efe2', 12, 90); sfx('charge'); tipOnce('bones', 'The bones stood back up. Smash the pile before it does.');
};
AI.shooter = (c, dt, d, dx, dy, hidden) => {
  if (hidden || d > 300) { wander(c, dt, 16); return; }
  c.cd -= dt; c.dx = dx;
  if (c.state === 'windup') { c.t -= dt; c.moving = false; if (c.t <= 0) { c.state = 'idle'; c.cd = 2.3; fireShot(c.x, c.y - 8, dx, dy, 230, 'thorn'); sfx('swing'); } return; }
  if (c.cd <= 0) { c.state = 'windup'; c.t = 0.5; return; }
  if (d < 110) moveBody(c, -dx * 54 * dt, -dy * 54 * dt, c.r * 0.8); else if (d > 210) moveBody(c, dx * 44 * dt, dy * 44 * dt, c.r * 0.8);
  c.moving = d < 110 || d > 210;
};
AI.caller = (c, dt, d, dx, dy, hidden) => {
  c.moving = false; c.dx = dx;
  if (c.state === 'windup') { c.t -= dt; if (c.t <= 0) { c.state = 'idle'; c.cd = 2.6; sfx('kill'); shake(4); ringFx(c.tx, c.ty, 44, 'rgba(255,246,160,.95)', 0.35); burst(c.tx, c.ty, '#fff6a0', 14, 150, 3); Saga.bolt = { x: c.tx, y: c.ty, t: 0.18 }; if (dist(P.x, P.y, c.tx, c.ty) < 40) hurtPlayer(dmgOf(c), c.tx, c.ty - 1); } return; }
  if (hidden || d > 340) return;
  c.cd -= dt;
  if (c.cd <= 0) { c.state = 'windup'; c.t = 0.95; c.tx = P.x; c.ty = P.y; sfx('charge'); tipOnce('caller', 'A Stormcaller marks the ground before lightning hits. Step off the mark, and shoot it with your bow.'); }
};
// One brain for every big boss in the expansion. CREATURES[type].w sets what it can do.
AI.warden = (c, dt, d, dx, dy, hidden) => {
  const w = CREATURES[c.type].w, fly = CREATURES[c.type].fly, rage = c.hp < c.maxHp / 2;
  c.hitCd -= dt;
  if (w.still) { c.x = c.hx; c.y = c.hy; c.kx = c.ky = 0; } // an anchored boss is never knocked out of reach
  if (c.stun > 0) { c.stun -= dt; c.moving = false; c.air = 0; c.state = 'idle'; return; }
  if (c.state === 'hide') { // out of reach: it cannot be hurt, and it strikes where you stand, again and again
    c.t -= dt; c.ht -= dt; c.moving = false;
    if (c.ht <= 0 && c.hn > 0) { c.hn--; c.ht = rage ? 0.6 : 0.85; Saga.strikes.push({ x: P.x, y: P.y, t: 0.8, r: w.slam * 0.8, k: c.type, dmg: dmgOf(c) }); sfx('charge'); }
    if (c.hn <= 0 && c.t <= 0 && !Saga.strikes.some((s) => s.t > 0)) {
      c.state = 'idle'; c.cd = 1.2; c.hideT = rage ? 8 : 11;
      if (!w.still) { const a = rand(TAU), nx = P.x + Math.cos(a) * 110, ny = P.y + Math.sin(a) * 110; if (fly || walkable(Math.floor(nx / TILE), Math.floor(ny / TILE))) { c.x = nx; c.y = ny; } }
      burst(c.x, c.y - 10, PAL.res, 20, 140, 4); sfx('roar'); shake(5);
    }
    return;
  }
  if (hidden || d > 470) { c.state = 'idle'; c.air = 0; if (!w.still && dist(c.x, c.y, c.hx, c.hy) > 10) stepTo(c, c.hx, c.hy, 70, dt, fly); return; }
  switch (c.state) {
    case 'windup': c.t -= dt; c.moving = false; if (c.t <= 0) { c.state = 'leap'; c.t = w.still || w.walk ? 0.01 : 0.42; if (w.walk) { c.tx = c.x; c.ty = c.y; } } break; // a walking boss slams where it stands instead of leaping
    case 'leap': {
      c.t -= dt;
      if (!w.still && !w.walk) { const k = 1 - Math.max(0, c.t) / 0.42; c.x = lerp(c.sx, c.tx, k); c.y = lerp(c.sy, c.ty, k); c.air = Math.sin(k * Math.PI) * 42; }
      if (c.t <= 0) { c.air = 0; c.state = 'idle'; c.cd = rage ? 1.0 : 1.6; sfx('bonk'); shake(7); ringFx(c.tx, c.ty, w.slam, 'rgba(255,255,255,.7)', 0.35); burst(c.tx, c.ty, PAL.res, 16, 140, 4); Saga.slam = { x: c.tx, y: c.ty, t: 0.5, k: c.type }; if (dist(P.x, P.y, c.tx, c.ty) < w.slam) hurtPlayer(dmgOf(c), c.tx, c.ty - 1); }
      break; }
    case 'swell': c.t -= dt; c.moving = false; if (c.t <= 0) { c.state = 'idle'; c.cd = rage ? 1.1 : 1.8; const n = w.volley + (rage ? 4 : 0), o = rand(TAU); for (let i = 0; i < n; i++) fireShot(c.x, c.y - 10, Math.cos(o + (i / n) * TAU), Math.sin(o + (i / n) * TAU), 165, w.shot || 'thorn'); sfx('swing'); } break;
    default:
      c.state = 'idle'; c.dx = dx; c.dy = dy;
      if (!w.still && d > c.r + 26) { stepTo(c, P.x, P.y, w.speed * (rage ? 1.25 : 1), dt, fly); } else c.moving = false;
      if (c.hitCd <= 0 && !w.still && touching(c) && hurtPlayer(dmgOf(c), c.x, c.y)) c.hitCd = 1.1;
      c.cd -= dt;
      if (w.hide) { c.hideT = (c.hideT === undefined ? 7 : c.hideT) - dt; if (c.hideT <= 0) { c.state = 'hide'; c.t = 2.5; c.hn = rage ? 6 : 4; c.ht = 0.7; shots = shots.filter((s) => s.friendly); burst(c.x, c.y - 10, PAL.res, 20, 140, 4); floatText(CREATURES[c.type].name + ' ' + w.hide + '!', P.x, P.y - 50, '#ffe27a'); tipOnce('hide_' + c.type, 'While it is out of reach you cannot hurt it. Keep moving: each red ring is about to be hit.'); break; } }
      if (c.cd > 0) break;
      c.n = (c.n || 0) + 1;
      if (c.n % 3 === 0 && creatures.filter((q) => q.of === c && !q.dead).length < 3) {
        for (let i = 0; i < 2; i++) { const a = rand(TAU), k = makeCreature(w.summon, c.x + Math.cos(a) * 60, c.y + Math.sin(a) * 60); k.of = c; k.seen = true; k.hx = P.x; k.hy = P.y; if (w.still) { k.x = P.x + Math.cos(a) * 120; k.y = P.y + Math.sin(a) * 120; } k.born = Game.time; creatures.push(k); burst(k.x, k.y, PAL.res, 10, 90); }
        c.cd = 1.4; sfx('roar');
      } else if (c.n % 3 === 1) {
        if (w.tele) { const a = rand(TAU), nx = P.x + Math.cos(a) * 120, ny = P.y + Math.sin(a) * 120; if (walkable(Math.floor(nx / TILE), Math.floor(ny / TILE))) { burst(c.x, c.y - 10, '#b46cff', 18, 120); c.x = nx; c.y = ny; burst(c.x, c.y - 10, '#b46cff', 18, 120); } }
        c.tx = P.x; c.ty = P.y; c.sx = c.x; c.sy = c.y; c.state = 'windup'; c.t = rage ? 0.6 : 0.8; sfx('charge');
      } else { c.state = 'swell'; c.t = 0.6; sfx('charge'); }
  }
};
// The fight you cannot win: he lets you swing, then ends it.
AI.vane0 = (c, dt, d, dx, dy) => { c.dx = dx; c.moving = false; if (d > 90) stepTo(c, P.x, P.y, 40, dt); };

function sagaBlock(c, dmg) {
  const k = kindOf(c);
  if (CREATURES[c.type].ai === 'ambush' && (c.state === 'idle' || c.state === 'down')) return true;
  if (labBlock(c)) return true;
  if (c.type === 'vane0') { c.hits = (c.hits || 0) + 1; floatText(c.hits < 6 ? '0' : '!', c.x, c.y - 44, '#d59cff'); burst(c.x, c.y - 12, '#b46cff', 6, 90); if (c.hits === 6) after(0.3, theftEnd); return true; }
  if (c.state === 'hide') return true;
  if (CREATURES[c.type].w && CREATURES[c.type].w.shield && creatures.some((q) => q.of === c && !q.dead)) { floatText('shielded', c.x, c.y - c.r - 16, '#9fe3ff'); tipOnce('shield', 'His crew shields him. Put them down, and smash their bones, before you can hurt him again.'); return true; }
  if (c.stun > 0) c.hp -= dmg; // a stunned boss takes double
  return k === 'never';
}
function sagaOnKill(c) {
  if (c.type === 'deckhand' && !c.revived) { const b = makeCreature('bones', c.x, c.y); b.t = 3.8; b.guard = c.guard; b.of = c.of; b.hx = c.hx; b.hy = c.hy; b.seen = true; b.born = Game.time; creatures.push(b); }
  if (c.type === 'caller' && c.guard === 'spire' && !creatures.some((q) => q !== c && q.type === 'caller' && q.guard === 'spire' && !q.dead)) { S.flags.stormDown = 1; banner('Stormcallers defeated', 'The Storm Spire chest is unlocked'); sfx('solve'); saveState(); }
  if (c.pro && !creatures.some((q) => q !== c && q.pro && !q.dead)) after(0.8, () => { floatText('Nice work!', P.x, P.y - 40, '#ffe27a'); tipOnce('proShrine', 'The canyon is clear. Keep going north.'); });
}
function sagaSight(c) {
  const tips = { jelly: 'A Jelly Drifter. It is slow. Hit it and step back before it touches you.', eel: 'A Reef Eel. It lunges out of its hole. Step off the ring, then hit it before it hides again.', deckhand: 'A Drowned Deckhand. When it falls, smash the pile of bones or it gets back up.',
    harpooner: 'A Drowned Harpooner. Close in between throws.', golem: 'A Glass Golem. It shatters into smaller ones.', ray: 'A Dune Ray. It bursts up from under the glass.', sentry: 'A Crystal Sentry. Nothing gets through its front, not even arrows. Get behind it.',
    shade: 'A Hollow Shade. He made these. They hit hard, so dodge the swing.', slimelet: Game.touch ? 'A slime! Tap the big Attack button to swing your sword.' : 'A slime! Press J or Space to swing your sword.', chestcrab: 'A Chest Crab. Some chests on this beach have legs.' };
  if (tips[c.type]) tipOnce('s_' + c.type, tips[c.type]);
  if (c.type === 'slimelet' && S.tips.s_slimelet && creatures.filter((q) => q.pro && !q.dead).length < 3) tipOnce('proDodge', Game.touch ? 'Dodge with the Dodge button. You cannot be hurt while you roll.' : 'Dodge with K or Shift. You cannot be hurt while you roll.');
}
// arrows fly over gaps, water and open sky
function arrowBlocked(x, y) { const g = groundAtPx(x, y); return g === G.CHASM || g === G.DEEP || g === G.SEA || g === G.VOID ? false : pointSolid(x, y); }
function sagaArrow(s, dt) {
  if (Saga.gust && biomeAtPx(s.x, s.y) === B.SKY) s.vx += Saga.windDir * 240 * dt;
  for (const p of W.props) if (p.kind === 'target' && !p.hit && dist(s.x, s.y, p.x, p.y - 14) < 20) {
    p.hit = 1; s.dead = true; sfx('solve'); burst(p.x, p.y - 14, '#ffe27a', 16, 120);
    if (!W.props.some((q) => q.kind === 'target' && q.set === p.set && !q.hit)) { S.flags[p.set] = 1; banner('Targets cleared', 'The chest is unlocked'); shake(4); saveState(); }
  }
}
function sagaSpawn() {
  const f = S.flags, add = (t, x, y) => { const c = makeCreature(t, x * TILE, y * TILE); creatures.push(c); return c; };
  if (f.vaneUp && !f.won) add('vane', 154.5, 221.5);
  if (!f.prologue) [[157.4, 175.5], [156.6, 158.5], [157.5, 142.5]].forEach(([x, y]) => { const c = add('slimelet', x, y); c.size = 1; c.pro = 1; });
  if (f.won) creatures = creatures.filter((c) => biomeAtPx(c.x, c.y) !== B.HOLLOW);
}
function sagaApply() {
  const f = S.flags;
  W.props.forEach((p) => { if (p.kind === 'target' && f[p.set]) p.hit = 1; });
  labBars();
  if (f.stolen && !f.won && !W.props.some((p) => p.kind === 'spirit')) addProp('spirit', 157.5, 125.4, { r: 0 });
  if (!f.stolen) W.props = W.props.filter((p) => p.kind !== 'spirit');
}

// ---------- Rewards ----------
function sagaReward(r, got) {
  if (r.frag) { S.frags = frags() + 1; got.push('a Vault fragment (' + S.frags + ' of 5)'); if (S.frags >= 5) after(1.2, () => banner('All 5 fragments found', 'Return to the altar in the Vault')); }
  if (r.stone) { S.stones = stones() + 1; got.push('a Humming Stone (' + S.stones + ' of 5)'); chunks.clear(); sfx('solve'); if (S.stones >= 5) after(1.2, () => banner('All 5 Stones recovered', 'The way to the throne is open')); else after(1.0, () => voice([['I hear my sister of the forest. Go on.', 'The sun serpent stirs. Go on.', 'The old turtle is awake. Go on.', 'The white one remembers her name. One more.'][S.stones - 1] || 'Go on.'])); }
  if (r.ore) { S.flags.ore = 1; got.push('a lump of bog iron'); after(1.2, () => toast('Take the bog iron to Garrick the smith in Reedhaven.', 5000)); }
  if (r.lkey !== undefined) { S.lk = S.lk || {}; S.lk[r.lkey] = (S.lk[r.lkey] || 0) + 1; got.push('a Dungeon Key (' + S.lk[r.lkey] + ' of 4)'); if (S.lk[r.lkey] >= 4) after(1.2, () => banner('All 4 keys found', 'The boss gate is unlocked')); }
  labReward(r, got);
  if (r.quiver) { S.quiver = 20 + r.quiver; got.push('a bigger quiver (' + S.quiver + ' arrows)'); }
}

// ---------- Talking ----------
function sagaTalk(who) {
  const f = S.flags;
  if (who === 'wren' && !S.tools.flippers) {
    const W2 = 'Wren the Herbalist', hides = S.inv.hide || 0;
    if (f.flipWait !== undefined) {
      if ((S.rests || 0) > f.flipWait) { say(W2, ['They are ready. Toad hide, sealed with slime wax and cured overnight. Nothing swims like a toad.', 'They work in calm water. The open sea and a rising tide are too strong for anyone, so do not try.'], () => { S.tools.flippers = 1; gainXP(40, P.x, P.y); itemGet('Toad-hide Flippers', TOOLS.flippers.desc, 'charm'); saveState(); }); return true; }
      say(W2, ['The hides are stretched and waxed, and now they have to cure. That takes a night and no less.', 'Rest at the fire here, or any fire, and come back to me after.']); return true;
    }
    if (!f.askedFlip) {
      f.askedFlip = 1;
      say(W2, ['You want to cross the east channel to the coast? Nobody wades that. We swim it, in flippers made of giant toad hide.', 'I can make you a pair, but I need three things. Four good toad hides: the Bog Toads all over this swamp drop them.',
        'Slime wax to seal the seams. Only the Slime Mother makes enough, down in the Slime Den to the east. And then a night for them to cure.', 'Bring me the hides and the wax and we will start.']);
      return true;
    }
    if (hides >= 4 && f.dead_slimemom) { say(W2, ['Four hides, and the wax. Good ones, too.', 'Leave them with me. They need to cure overnight. Rest at a fire and come back.'], () => { S.inv.hide -= 4; f.flipWait = S.rests || 0; gainXP(20, P.x, P.y); saveState(); }); return true; }
    say(W2, ['For the flippers I need 4 toad hides and the Slime Mother’s wax. ' + (hides >= 4 ? 'You have the hides. ' : 'You have ' + hides + ' of 4 hides. Bog Toads drop them. ') + (f.dead_slimemom ? 'You have the wax.' : 'The wax is in the Slime Den, east of here, and she will not give it up kindly.')]);
    return true;
  }
  if (who === 'garrick') {
    const G2 = 'Garrick the Bogsmith';
    if (S.up.bog) { say(G2, ['That edge will hold. Bog iron never rusts. It only gets meaner.']); return true; }
    if (!f.ore) {
      f.askedBog = 1;
      say(G2, ['Let me see that sword. Hm. Camp steel. Soft as cheese. It will do for boars.', 'Iron grows in this swamp, did you know? It settles out of the black water, a grain a year. We call it bog iron, and a blade edged with it does not dull.',
        'The biggest lump I ever saw sits on a rock in the deep water north-east of here. Old Ironjaw sleeps on it, and he ate my last apprentice’s boat.', 'You would need to swim out. Bring me that lump and 4 marsh reeds for the binding, and I will forge it onto your blade. No charge. I want that snapper gone.']);
      return true;
    }
    if (S.inv.reed < 4) { say(G2, ['That is the lump! Heavy, is it not? Now I need 4 marsh reeds to bind the edge while it cools. You have ' + S.inv.reed + '.']); return true; }
    say(G2, ['The iron and the reeds. Good. Stand back from the fire.', 'There. Bogsteel, folded along the whole edge. Feel the weight? It will bite deeper now, and it will never rust.'], () => { S.inv.reed -= 4; S.up.bog = 1; S.p.atk += 1; gainXP(40, P.x, P.y); itemGet('Bogsteel Blade', 'Your sword does more damage for good.', 'charm'); saveState(); });
    return true;
  }
  if (who === 'nella') { openShop(); return true; }
  const cyc = (key, name, lines) => { f[key] = (f[key] || 0) + 1; say(name, [lines[(f[key] - 1) % lines.length]]); return true; };
  if (who === 'odessa') {
    if (f.dead_captain && !f.odessaPaid) { say('Odessa the Shipwright', ['You put the Captain down? Truly down?', 'He was my grandfather. Take this. It is what the village saved to hire someone braver than us.'], () => { f.odessaPaid = 1; giveReward({ marks: 80, echo: 1, xp: 40 }, P.x, P.y); saveState(); }); return true; }
    return cyc('odessa', 'Odessa the Shipwright', ['Welcome to Saltmere. We had forty ships once. They sailed for the Coast Stone the year it went sour, and the sea kept every one.', 'The crews still walk the flats at low tide. Knock one down and it gets up again unless you break the bones.', 'The seal on the Stone took three keys. One went down with the Gull, south on the flats. One is in the Sunken City, behind deep water. The Captain buried the third under an X on the south beach.', 'The Captain himself is in the Coral Crypt, north of here. If you ever put him to rest, come and tell me.', 'Watch the tide. When the water turns, get off the flats. It will throw you back on the sand, and not gently.']);
  }
  if (who === 'finn') return cyc('finn', 'Finn', ['The lighthouse still turns and nobody is in it! I checked. Well. I looked from far away.', 'You can only walk to the lighthouse when the tide is out. I counted. The water stays out longer than it stays in.', 'Something big is wrapped around the lighthouse rock. At night you can hear it breathe.', 'Nella sells arrows. She says they are for fish. Nobody shoots fish.']);
  if (who === 'cirrus') return cyc('cirrus', 'Old Cirrus', ['A climber! I have not had a visitor since the door shut. Rest at my fire. It is the only one up here.', 'Mind the gusts on the cloud bridges. Wait for the wind to drop, then cross. Your arrows drift in it too.', 'The crystal sentries turn every blow from the front. The stormcallers stand on rocks no bridge reaches. That is what a bow is for.', 'If the ground under you goes dark, move. The owl makes no sound at all.', 'There used to be a whale in these clouds, as long as an island. It sang to the Stone. I still look for it.']);
  return false;
}

// ---------- Interactions ----------
function sagaCan(p) {
  const dc = dunCan(p); if (dc !== undefined) return dc;
  if (p.kind === 'pod') return !p.fuse && !p.gone;
  if (p.kind === 'lever' && p.lab !== undefined) return !S.flags['lv' + p.lab + '_' + p.n];
  if (p.kind === 'zdoor' && p.hid) return !!S.flags[p.need];
  if (p.kind === 'zdoor') return p.need === 'prologue' ? !!S.flags.prologue : p.zone === 'vault' && p.look === 'cliff' ? !!S.flags.stolen : true;
  if (p.kind === 'throne') return !S.flags.vaneUp;
  if (p.kind === 'clam') return !S.opened[p.id];
  if (p.kind === 'rune') return !Saga.lock && !(S.flags.pstage > 0 && !S.flags.prologue);
  return undefined;
}
function goTo(p) {
  fade(true); sfx('push');
  after(0.45, () => { P.x = p.to[0] * TILE; P.y = p.to[1] * TILE; Saga.safe = [P.x, P.y]; P.slide = null; Game.cam.x = P.x; Game.cam.y = P.y; S.cave = p.zone; fade(false); if (p.title) banner(p.title, p.sub); saveState(); });
}
function spawnStoneBoss(type, x, y, name) {
  Game.hold = true; sfx('solve'); shake(7); ringFx(P.x, P.y, 180, 'rgba(185,140,255,.9)', 1); banner(name + ' rings out', 'Something heard it');
  after(1.6, () => { Game.hold = false; sfx('roar'); shake(10); const c = makeCreature(type, x * TILE, y * TILE); creatures.push(c); burst(c.x, c.y, '#6b4a6b', 30, 160, 5, 0.8); });
  saveState();
}
function sagaInteract(p) {
  const f = S.flags;
  if (labInteract(p)) return true;
  if (p.kind === 'zdoor') {
    if (p.need && !f[p.need]) { sfx('deny'); if (p.deny) say(p.title || 'Blocked', p.deny); return true; }
    goTo(p); return true;
  }
  if (p.kind === 'clam') { S.opened[p.id] = 1; sfx('open'); burst(p.x, p.y - 8, '#ffe9f4', 14, 90); toast('The clam gives up a pearl.'); giveReward(p.reward, p.x, p.y); saveState(); return true; }
  if (p.kind === 'skip') { fade(true); after(0.5, wakeAtCamp); return true; }
  if (p.kind === 'rune') {
    sfx('bell');
    if (!f.prologue) {
      if (creatures.some((c) => c.pro && !c.dead)) { say('Bram', ['Slimes first, runes after. Clear the canyon behind us.']); return true; }
      say('Rune stone', ['Five standing stones in a half circle. Each is cut with a different sign: a leaf, a sun, a wave, a snowflake and a wing.', 'No treasure. Only this. The rune is warm under your hand.'], vaneDrops);
      return true;
    }
    const names = ['leaf', 'sun', 'wave', 'snowflake', 'wing'], done = [f.bossDead, f.desertDone, f.coastDone, f.mountDone, f.skyDone][p.n];
    say('Rune stone', ['The sign of the ' + names[p.n] + '. ' + (f.revealed ? 'It burns with a steady light.' : done ? 'It glows.' : 'It is cold.')]);
    return true;
  }
  if (p.kind === 'sstone') {
    const id = p.sid, nm = id === 'coast' ? 'The Coast Stone' : 'The Sky Stone';
    sfx('bell');
    if (f[id + 'Done']) { say(nm, [f.stolen && !f.won ? 'The Stone is dark and silent. Its heart is gone.' : 'The Stone hums one clean, steady note.']); return true; }
    if (sealLeft(id)) { sfx('deny'); say(nm, ['A seal of pale light holds the Stone shut. You need ' + sealLeft(id) + ' more keystone' + (sealLeft(id) === 1 ? '' : 's') + '. ' + SEALS[id].where + '.']); return true; }
    if (!f[id + 'Solved']) { f[id + 'Solved'] = 1; openLab(id === 'coast' ? 2 : 4); return true; }
    say(nm, ['The Stone is still sour. Its note is coming from the way down that opened beside it.']); return true;
  }
  if (p.kind === 'altar') {
    if (S.tools.dawn) { say('The altar', ['Five hollows, all filled. The blade is yours. The black gate behind the altar will open to it.']); return true; }
    if (frags() < 5) { say('The altar', ['A stone table with five hollows cut into it. ' + (frags() ? frags() + ' of them hold a fragment.' : 'All five are empty.'), 'Five passages lead off this room. Over each is a sign: a lantern, a spade, a bow, a wave and a sword.']); return true; }
    say('The altar', ['The fifth fragment drops into place. The five pieces run together like water and stand up out of the stone as a blade the colour of sunrise.'], () => { S.tools.dawn = 1; f.dawn = 1; S.p.atk += 2; itemGet('Dawnblade', TOOLS.dawn.desc, 'charm'); after(2.4, () => voice(['That is the one. We made it to undo ourselves, if we ever had to.', 'The gate behind the altar leads to him. He has set each Stone into a piece of the land it came from. Take them back.'])); saveState(); });
    return true;
  }
  if (p.kind === 'throne') {
    if (stones() < 5) { say('The empty throne', ['He is not here. Five lights hang over the seat, and ' + (5 - stones()) + ' of them still burn. While he holds a Stone you cannot touch him.', 'Free the Stones. Each one sits in a stolen piece of its own land.']); return true; }
    f.vaneUp = 1; Saga.lock = true; sfx('roar'); shake(10);
    const c = makeCreature('vane', 154.5 * TILE, 219.5 * TILE); c.cd = 2.5; creatures.push(c); burst(c.x, c.y - 10, '#b46cff', 40, 180, 5, 0.9);
    say('Vane', ['You took them back. All five. Do you know how long I waited behind that door, listening to them hum?', 'I was like you. I walked every mile of this land and I loved it. I only wanted to hold it.', 'Come, then. Third time.'], () => { Saga.lock = false; saveState(); });
    return true;
  }
  if (p.kind === 'dig' && p.trap && !S.opened[p.id] && S.tools.shovel) { const c = makeCreature(typeof p.trap === 'string' ? p.trap : 'shade', p.x + 30, p.y - 20); c.seen = true; creatures.push(c); burst(c.x, c.y, '#b46cff', 14, 100); floatText('Wrong grave!', p.x, p.y - 30, '#d59cff'); }
  return false;
}

// ---------- Boss deaths and the big story beats ----------
function shardScene(title, lines, reward, chapter, sub, then) {
  Game.hold = true;
  after(1.2, () => { itemGet('Singing Shard', 'A piece of ' + title.replace('The', 'the') + ' that still rings true.', 'shard'); after(2.3, () => say(title, lines, () => { Game.hold = false; giveReward(reward, P.x, P.y); if (chapter) banner(chapter, sub); saveState(); if (then) then(); })); });
}
function sagaBossDead(c) {
  const f = S.flags;
  creatures.forEach((q) => { if (q.of === c) q.dead = true; });
  if (labBossDead(c)) return true;
  if (c.type === 'captain' || c.type === 'owl' || c.type === 'ironjaw') { f['dead_' + c.type] = 1; banner(CREATURES[c.type].name + ' defeated', 'Chest unlocked'); saveState(); return true; }
  if (c.type === 'alpha') {
    creatures.forEach((w) => { if (w.pack) w.dead = true; });
    f.mountDone = 1;
    shardScene('The Mountain Stone', ['You hold the shard to the Stone. The ice cracks off it, and it rings one clean note.', "North of here, stone grinds on stone. The Sleeper's Door is opening.", 'Whatever slept behind it is not there now. But the wind coming out of that doorway smells of rain, and it is blowing from above.'], { heart: 1, marks: 60, echo: 1 }, 'Chapter four complete', 'Four of five Stones fixed', () => after(1.5, () => voice(['Four. Only mine is left.', "It is above you. Go through the Sleeper's Door and climb."])));
    return true;
  }
  if (c.type === 'kraken') {
    f.coastDone = 1;
    shardScene('The Coast Stone', ['You hold the shard to the Stone. It rings one clean note, and the lighthouse lamp steadies.', 'The arms slide off the rock and the sea goes quiet. Along the flats, the drowned crews lie down at last.', 'A cold, clean wind comes off the water and heads inland, toward the mountains. The snow on the high road will not last.'], { heart: 1, marks: 50 }, 'Chapter three complete', 'Three of five Stones fixed', () => { openRoad(false); after(1.5, () => voice(['Three. The mountain road is open now. Go north through the gate beyond the forest.'])); });
    return true;
  }
  if (c.type === 'tyrant') {
    f.skyDone = 1;
    shardScene('The Sky Stone', ['You hold the shard to the Stone. It rings, and four notes answer from far below: forest, desert, coast and mountain.', 'Five Stones, one steady hum. For a moment the whole sky is still.'], { heart: 1 }, null, null, () => after(0.8, theftStart));
    return true;
  }
  if (c.type === 'vane') {
    f.won = 1; Saga.lock = true;
    after(1.4, () => say('The Hollow', ['The dark fire goes out of him all at once. What is left is a tired man in an old explorer\'s coat. He looks at his hands, then at you.', '"It was so quiet behind that door," he says. Then he is gone, like breath off glass.', 'Five notes ring together. Roots, sunlight, salt water, snow and wind pour past you as the guardians come home.', 'The Hollow is already coming apart. Each stolen piece is drifting back to where it belongs.', 'You wake by the fire at Base Camp. High over the mountains something vast and slow turns once in the clouds, sings a single note, and is gone.'], () => {
      fade(true);
      after(0.8, () => { P.x = 34.5 * TILE; P.y = 56.6 * TILE; S.cave = null; S.home = 'camp'; Game.cam.x = P.x; Game.cam.y = P.y; Saga.lock = false; S.p.hp = S.p.maxHp; sagaApply(); sagaSpawn(); fade(false); giveReward({ heart: 1, marks: 100, echo: 3 }, P.x, P.y); banner('The End', 'Thank you for playing Frontier'); saveState(); });
    }));
    return true;
  }
  return false;
}
const dropVane = (x, y) => { W.props = W.props.filter((p) => p.kind !== 'vanep'); const v = addProp('vanep', x, y, { r: 0, t0: Game.time }); shake(9); sfx('roar'); burst(v.x, v.y, '#3a2552', 30, 170, 5, 0.8); return v; };
function theftStart() {
  Saga.lock = true;
  dropVane(SKY_AT.stone[0], SKY_AT.stone[1] - 2.9);
  after(1.0, () => say('???', ['Five. All five, set ringing by one pair of hands.', 'Did you think the voice in your head was the only one watching you?', 'They sealed the Stones against me. It never crossed their minds to seal them against you.'], () => {
    W.props = W.props.filter((p) => p.kind !== 'vanep');
    const c = makeCreature('vane0', SKY_AT.stone[0] * TILE, (SKY_AT.stone[1] - 2.5) * TILE); creatures.push(c);
    Saga.lock = false; Saga.theftT = Game.time + 22; toast('He is right there. Hit him!', 4000);
  }));
}
function theftEnd() {
  if (S.flags.stolen || Saga.ending) return;
  Saga.ending = true; Saga.lock = true; Saga.theftT = 0;
  creatures.forEach((c) => { if (c.type === 'vane0') c.dead = true; });
  dropVane(P.x / TILE + 1.2, P.y / TILE);
  say('Vane', ['You have grown. That one I felt.', 'It changes nothing. Thank you for the Stones.'], () => {
    shake(16); sfx('hurt'); Game.redFlash = 0.7; burst(P.x, P.y - 8, '#b46cff', 40, 200, 5, 0.9); fade(true);
    storyCards(['The last thing you see is all five Stones, turning slowly above his open hand.', 'Then the sky lets go of you.', 'You fall for a long time.', 'Something catches you.'], () => {
      const f = S.flags; f.stolen = 1; Saga.ending = false;
      W.props = W.props.filter((p) => p.kind !== 'vanep'); sagaApply();
      P.x = 157.5 * TILE; P.y = 129.6 * TILE; S.cave = 'pass'; Game.cam.x = P.x; Game.cam.y = P.y; S.p.hp = S.p.maxHp; refreshHUD(); fade(false); Saga.lock = false;
      say('The voice', ['Breathe. I have you. I had just enough left to carry you, as I did once before.', 'You know this place. This is where you fell the first time, and where I chose you.', 'I am the last of the five guardians. The sky was mine. His name is Vane. He was an explorer, like you, who learned what the Stones are and wanted all of it for himself.',
        'We could not destroy him, so we sang him to sleep behind the great door. It took everything we were. My brothers and sisters went silent. I became a whisper.', 'A month ago he woke. He could not touch the Stones, so he waited for someone who could. I needed that same someone. I am sorry.',
        'There is one thing he never learned. Behind this shrine is our Vault, and in it the blade we forged to undo our own seals. Five halls, five tests. You carry every tool you need.', 'Take the blade. Open his gate. Bring them home.'],
      () => { f.revealed = 1; banner('New area unlocked', "The Guardians' Vault"); sfx('solve'); shake(5); saveState(); });
    });
  });
}

// ---------- Prologue: Hollow Pass ----------
function sagaPrologueStart() {
  const f = S.flags; f.pstage = 0; S.cave = 'pass';
  P.x = 157.5 * TILE; P.y = 192.3 * TILE; P.fx = 0; P.fy = -1; Game.cam.x = P.x; Game.cam.y = P.y; Saga.lock = false; Saga.trail = []; Saga.flee = false;
  W.props = W.props.filter((p) => p.fol === undefined && p.kind !== 'vanep' && p.kind !== 'skip');
  ['bram', 'tamsin', 'mira'].forEach((who, i) => W.props.push({ kind: 'npc', who, fol: i, x: P.x, y: P.y + 26 * (i + 1), hx: i, r: 0, id: 'fol' + i, face: 1 }));
  let seen = false; try { seen = !!localStorage.getItem('frontier.seenOpening'); } catch (e) { /* ignore */ }
  if (seen) addProp('skip', 159.2, 192.6, { r: 0, act: 'Skip the opening' });
  storyCards(['They said there was treasure at the end of Hollow Pass.', 'Three days south of the last village, four explorers went looking for it.', 'You were the one in front.'], () => {
    Saga.lock = false; banner('Hollow Pass', 'Three days south of the last village');
    after(1.6, () => say('Bram', ['Lead on. If the old map is right, the treasure is at the far end of this canyon.', 'We will stay right behind you. Keep anything nasty off us, would you?'], () => tipOnce('move', Game.touch ? 'Drag on the left side of the screen to walk. Head north.' : 'Walk with WASD or the arrow keys. Head north.')));
  });
}
function sagaResume() { if (!S.flags.prologue) sagaPrologueStart(); const L = labOf(); if (L && inArena(L) && !S.flags[L.done]) { P.x = L.start[0] * TILE; P.y = L.start[1] * TILE; Game.cam.x = P.x; Game.cam.y = P.y; } } // never wake up inside an arena with no boss in it
function sagaRespawn() {
  if (S.flags.prologue) return false;
  S.p.hp = S.p.maxHp; spawnCreatures(); sagaPrologueStart(); refreshHUD(); fade(false);
  return true;
}
function vaneDrops() {
  const f = S.flags; f.pstage = 1; Saga.lock = true; Saga.flee = true;
  dropVane(157.5, 125.6);
  after(1.3, () => say('Mira', ['RUN!'], () => say('???', ['Hm. Treasure hunters.', 'This place is mine. Turn around and walk away, little explorer, and I will forget I ever saw you.'], () => { Saga.lock = false; f.pstage = 2; Saga.pT = Game.time + 6; toast(Game.touch ? 'Your friends have run. Draw your sword: tap Attack.' : 'Your friends have run. Draw your sword: press J or Space.', 5000); })));
}
function vaneStrikes() {
  const f = S.flags, v = W.props.find((p) => p.kind === 'vanep');
  f.pstage = 3; Saga.lock = true;
  floatText('0', v.x, v.y - 50, '#d59cff'); sfx('clink');
  after(0.5, () => {
    v.x = P.x; v.y = P.y - 30; shake(16); sfx('hurt'); Game.redFlash = 0.7; burst(P.x, P.y - 8, '#b46cff', 36, 200, 5, 0.9);
    say('???', ['Brave. Not clever, but brave.'], () => { fade(true); storyCards(['Then nothing.', 'Cold stone under your cheek. The sound of your friends running.', 'And a voice, from very far away.', '“Yes. He’s the one.”', 'You dream of being carried. Of rain on your face. Of a fire.'], wakeAtCamp); });
  });
}
function wakeAtCamp() {
  const f = S.flags; f.prologue = 1; f.pstage = 9; S.cave = null;
  try { localStorage.setItem('frontier.seenOpening', '1'); } catch (e) { /* ignore */ }
  W.props = W.props.filter((p) => p.fol === undefined && p.kind !== 'vanep' && p.kind !== 'skip');
  creatures.forEach((c) => { if (c.pro) c.dead = true; });
  P.x = 34.5 * TILE; P.y = 56.6 * TILE; P.fx = 0; P.fy = 1; Game.cam.x = P.x; Game.cam.y = P.y; S.p.hp = S.p.maxHp; Saga.lock = false; refreshHUD(); fade(false);
  say('Captain Maren', ['Easy. Do not get up too fast. You have been out for two days.', 'Bram, Tamsin and Mira carried you here from Hollow Pass. They say something came down off the cliffs at you, and that they ran. They are not proud of it.', 'I am Maren. This is Base Camp, the last village on the frontier. Sit by the fire. Odo has a story you should hear before anything else.'],
    () => showIntro(0, () => { banner('Base Camp', 'The last safe place on the frontier'); after(1.5, () => toast('Talk to Captain Maren by the campfire.', 5000)); after(9, () => tipOnce('grass', Game.touch ? 'Cut tall grass with the big button. Sometimes you find a healing herb.' : 'Cut tall grass with J. Sometimes you find a healing herb.')); saveState(); }));
}
const LEGEND = [
  'Odo tells it by the fire. "Long ago five guardian spirits kept this land: one for the forest, one for the desert, one for the coast, one for the mountains and one for the sky. Each bound its power into a Humming Stone."',
  '"Then came a thief who could drink that power. The guardians could not destroy him, so they sang him to sleep behind a great door in the mountains. The old tales only call him the Sleeper."',
  '"It cost them everything. The guardians were never seen again, and nobody knows where they went. Then, a month ago, the Stones turned sour. Animals that hear them go wild."',
  '"The runes you saw in that canyon are cut into every Stone. Whatever you met there, this is where it starts. Go and talk to Captain Maren. She has been hoping for someone like you."',
];
LEGEND.forEach((t, i) => { if (INTRO[i]) INTRO[i].text = t; });

// ---------- The objective line ----------
function sagaObjective(n) {
  const f = S.flags, z = zoneOf(), here = (zone, x, y) => (z === zone ? { x: x * TILE, y: y * TILE } : {});
  const O2 = (text, pos) => Object.assign({ text }, pos || {});
  if (n === 0) {
    if (f.pstage >= 2) return O2('Draw your sword');
    if (creatures.some((c) => c.pro && !c.dead)) return O2('Lead your friends north through the canyon and keep the slimes off them', { x: 157.5 * TILE, y: 128 * TILE });
    return O2('Read the runes at the end of the canyon', { x: 157.5 * TILE, y: 124 * TILE });
  }
  if (n === 1) {
    if (f.coastDone) return null;
    if (!S.tools.flippers) {
      const hides = S.inv.hide || 0;
      if (!f.askedFlip) return O2('The Coast Stone is across deep water. Ask Wren in Reedhaven, in the Deep Swamp east of the marsh, how to cross it', { x: 114.6 * TILE, y: 74.2 * TILE });
      if (f.flipWait !== undefined) return O2((S.rests || 0) > f.flipWait ? 'The flippers have cured. Go back to Wren in Reedhaven' : 'The flippers need a night to cure. Rest at a campfire, then go back to Wren', { x: 114.6 * TILE, y: 74.2 * TILE });
      if (hides < 4) return O2('Collect toad hides from Bog Toads in the Deep Swamp for Wren (' + hides + ' of 4)');
      if (!f.dead_slimemom) return O2('Beat the Slime Mother in the Slime Den for her wax', { x: 124.5 * TILE, y: 82.5 * TILE });
      return O2('Bring the hides and the wax to Wren in Reedhaven', { x: 114.6 * TILE, y: 74.2 * TILE });
    }
    if (!S.found.salt) return O2('Swim the channel east of Reedhaven to the Drowned Coast', { x: 124.5 * TILE, y: 77.5 * TILE });
    if (sealLeft('coast')) return keyGoal('coast');
    if (!f.coastSolved) return O2('Cross the causeway at low tide and touch the Coast Stone on the lighthouse rock', { x: 166.5 * TILE, y: 22.5 * TILE });
    return labGoal(2);
  }
  if (!f.skyDone) {
    if (z !== 'sky' && z !== 'lab4') return O2("The Sleeper's Door is open. Climb the stair behind it, in the far north-east of the mountains", { x: 124.5 * TILE, y: 15.4 * TILE });
    if (sealLeft('sky')) return keyGoal('sky');
    if (!f.skySolved) return O2('Touch the Sky Stone', here('sky', SKY_AT.stone[0], SKY_AT.stone[1] - 1.5));
    return labGoal(4);
  }
  if (!f.stolen) return O2('He is here');
  if (!f.revealed) return O2('Listen to the voice');
  const door = z ? {} : { x: 44.5 * TILE, y: 64.5 * TILE };
  if (!S.tools.dawn) return frags() < 5 ? O2("Find the five fragments in the Guardians' Vault, behind the shrine in Hollow Pass (" + frags() + ' of 5)', z === 'vault' ? here('vault', 110.5, 197.6) : z === 'pass' ? here('pass', 157.5, 121) : door) : O2('Take the blade from the altar in the middle of the Vault', z === 'vault' ? here('vault', 110.5, 197.6) : door);
  if (stones() < 5) return O2('Free the five Stones in the Hollow, beyond the black gate in the Vault (' + stones() + ' of 5)', z === 'vault' ? here('vault', 110.5, 195.2) : z ? {} : door);
  if (!f.won) return O2('Climb to the throne in the Hollow and face Vane', here('hollow', 154.5, 217));
  return null;
}

// ---------- Per-frame ----------
let sagaTick = 0;
function sagaUpdate(dt) {
  const f = S.flags, b = biomeAtPx(P.x, P.y), g = groundAtPx(P.x, P.y);
  // the tide: out for a while, then in
  const cyc = (Game.time % 90) / 90, was = Saga.high, lv = 0.5 - 0.5 * Math.cos(cyc * TAU);
  Saga.level = clamp(lv * 1.25 - 0.1, 0, 1); // lingers a little at full low and full high
  Saga.high = Saga.level > 0.55; Saga.warn = cyc < 0.5 && Saga.level > 0.2 && Saga.level <= 0.55;
  Saga.tide = Saga.level;
  if (b === B.COAST && Saga.warn && !Saga.warned) { Saga.warned = true; toast('The tide is coming in. Watch the water line.', 4000); sfx('bell'); tipOnce('tide', 'On the coast the sea comes in and goes out. Wet flats are only safe at low tide. The dial at the top shows day and night, not the tide, so watch the water.'); }
  if (!Saga.warn && !Saga.high) Saga.warned = false;
  if (was && !Saga.high && b === B.COAST) toast('The tide is going out.', 3000);
  // caught by the tide, or on the Moon Road at dawn
  let sg = G.TIDE;
  const ptx = Math.floor(P.x / TILE), pty = Math.floor(P.y / TILE), wet = g === G.TIDE ? tideOver(ptx, pty) : -1;
  if (g === G.TIDE && wet > 0.03 && (!Saga.safe || (groundAtPx(Saga.safe[0], Saga.safe[1]) === G.TIDE && tideOver(Math.floor(Saga.safe[0] / TILE), Math.floor(Saga.safe[1] / TILE)) > 0.03))) { // the place he last stood dry is under water too: find the nearest dry sand
    let best = null, bd = 1e9; for (let dy = -18; dy <= 18; dy++) for (let dx = -18; dx <= 18; dx++) { const x = ptx + dx, y = pty + dy; if (!inMap(x, y) || !walkable(x, y)) continue; const q = W.ground[ti(x, y)]; if (q === G.SEA || q === G.DEEP || q === G.SHALLOW || (q === G.TIDE && tideOver(x, y) > -0.1)) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [(x + 0.5) * TILE, (y + 0.5) * TILE]; } }
    if (best) Saga.safe = best;
  }
  sg = Saga.safe && !(groundAtPx(Saga.safe[0], Saga.safe[1]) === G.TIDE && tideOver(Math.floor(Saga.safe[0] / TILE), Math.floor(Saga.safe[1] / TILE)) > 0.03) ? G.SAND : G.TIDE;
  if (wet > 0 && wet <= 0.14 && P.moving && Math.random() < dt * 8) ringFx(P.x, P.y + 4, 12, 'rgba(255,255,255,.5)', 0.4); // wading
  if (g === G.TIDE && sagaPhaseSolid(g, ptx, pty) && sg !== G.TIDE && !Game.dead) {
    // the tide has come in under him: the swash carries him up the beach to dry sand. No jump, no hurt.
    const dx = Saga.safe[0] - P.x, dy = Saga.safe[1] - P.y, l = Math.hypot(dx, dy), st = Math.min(l, 250 * dt);
    if (l > 1) { P.x += dx / l * st; P.y += dy / l * st; P.fx = dx / l; P.fy = dy / l; } P.kx = P.ky = 0; P.moving = true;
    if (Math.random() < dt * 14) ringFx(P.x, P.y + 4, 14, 'rgba(255,255,255,.55)', 0.4);
  } else if (g === G.MOON && sagaPhaseSolid(g, ptx, pty) && sg !== G.TIDE && sg !== G.MOON && !Game.dead) {
    P.x = Saga.safe[0]; P.y = Saga.safe[1]; P.kx = P.ky = 0; Game.cam.x = P.x; Game.cam.y = P.y; S.p.hp = Math.max(0.5, S.p.hp - 0.5); P.inv = 1; Game.redFlash = 0.3; sfx('hurt'); refreshHUD();
    toast(g === G.TIDE ? 'The tide throws you back up the beach.' : 'The Moon Road fades under you with the daylight.', 4000);
  } else if ((g !== G.MOON && g !== G.DEEP && g !== G.SHALLOW && (g !== G.TIDE || wet < -0.12)) && !Saga.lock) Saga.safe = [P.x, P.y]; // dry ground well above the water line
  if (P.swim && P.moving && Math.random() < dt * 9) ringFx(P.x, P.y + 4, 16, 'rgba(255,255,255,.5)', 0.5);
  if (S.tools.flippers && P.moving) { const ga = groundAtPx(P.x + P.fx * 22, P.y + P.fy * 22); if (ga === G.SEA || (ga === G.TIDE && tideOver(Math.floor((P.x + P.fx * 22) / TILE), Math.floor((P.y + P.fy * 22) / TILE)) > 0.14)) { Saga.roughT = (Saga.roughT || 0) + dt; if (Saga.roughT > 0.4) { Saga.roughT = -6; floatText('Too rough to swim', P.x, P.y - 40, '#9fe3ff'); tipOnce('rough', 'Flippers only work in calm water: ponds, rivers and channels with a flat surface. The open sea, with waves on it, is too rough. So is the tide when it is in.'); } } else if (Saga.roughT > 0) Saga.roughT = 0; }
  if (P.swim) tipOnce('swim', 'You are swimming. You are slower in the water and cannot use your sword or bow.');
  // wind over the Sky Islands
  const wc = Game.time % 10; Saga.gust = b === B.SKY && wc > 6.6;
  if (wc < 0.1) Saga.windDir = Math.floor(Game.time / 10) % 2 ? 1 : -1;
  if (Saga.gust && !Saga.lock && !stepAt(Math.floor(P.x / TILE), Math.floor(P.y / TILE))) { moveBody(P, Saga.windDir * (g === G.CLOUD ? 62 : 30) * (Saga.gustK === undefined ? 1 : Saga.gustK) * dt, 0, P.r); if (Math.random() < dt * 30) parts.push({ x: P.x + rand(-260, 260), y: P.y + rand(-170, 170), vx: Saga.windDir * 420, vy: 0, life: 0.5, max: 0.5, color: 'rgba(255,255,255,.7)', size: 1.6 }); tipOnce('gust', 'A gust! The wind pushes you and bends your arrows. Wait for it to drop before a long shot.'); }
  if (Saga.bolt) { Saga.bolt.t -= dt; if (Saga.bolt.t <= 0) Saga.bolt = null; }
  if (Saga.slam) { Saga.slam.t -= dt; if (Saga.slam.t <= 0) Saga.slam = null; }
  for (const s of Saga.strikes) { // strikes called down by a boss that is out of reach
    const was2 = s.t; s.t -= dt;
    if (was2 > 0 && s.t <= 0) { sfx('bonk'); shake(6); ringFx(s.x, s.y, s.r, 'rgba(255,255,255,.7)', 0.3); burst(s.x, s.y, s.k === 'kraken' ? '#74c7cc' : s.k === 'vane' ? '#b46cff' : '#fff6a0', 14, 140, 4); if (dist(P.x, P.y, s.x, s.y) < s.r) hurtPlayer(s.dmg, s.x, s.y - 1); }
  }
  Saga.strikes = Saga.strikes.filter((s) => s.t > -0.5);

  // prologue: friends follow in a line, then run
  if (!f.prologue) {
    const tr = Saga.trail, last = tr[tr.length - 1];
    if (!last || dist(last[0], last[1], P.x, P.y) > 5) { tr.push([P.x, P.y]); if (tr.length > 60) tr.shift(); }
    for (const p of W.props) {
      if (p.fol === undefined) continue;
      const ox = p.x, oy = p.y;
      if (Saga.flee) { p.y += 190 * dt; p.face = 1; if (p.y > P.y + 14 * TILE || p.y > 196 * TILE) p.gone = true; }
      else { const q = tr[Math.max(0, tr.length - 1 - (p.fol + 1) * 6)]; if (q) { p.x = lerp(p.x, q[0], Math.min(1, dt * 8)); p.y = lerp(p.y, q[1], Math.min(1, dt * 8)); } }
      p.moving = dist(ox, oy, p.x, p.y) > 0.2; if (p.x !== ox) p.face = p.x > ox ? 1 : -1;
    }
    if (Saga.flee) W.props = W.props.filter((p) => !(p.fol !== undefined && p.gone));
    const say1 = (key, y, who, line) => { if (!f[key] && P.y < y * TILE) { f[key] = 1; const p = W.props.find((q) => q.who === who && q.fol !== undefined); if (p) floatText(line, p.x, p.y - 40, '#fff'); } };
    say1('c0', 188, 'mira', 'Mira: Quiet in here, isn’t it?'); say1('c1', 181, 'tamsin', 'Tamsin: I heard something squelch.'); say1('c2', 170, 'bram', 'Bram: My grandfather walked this pass. He never said what he found.'); say1('c2b', 153, 'mira', 'Mira: Is that ALL the slimes?'); say1('c3', 147, 'tamsin', 'Tamsin: The walls are getting closer.'); say1('c3b', 138, 'bram', 'Bram: Nearly there. I can smell gold.'); say1('c4', 134, 'tamsin', 'Tamsin: ...that is not a treasure room.');
    if (f.pstage === 2 && (P.state === 'attack' || Game.time > Saga.pT)) vaneStrikes();
  }
  if (Saga.theftT && Game.time > Saga.theftT) theftEnd();
  // the guardians lend a hand in the last fight
  const vane = Game.boss && Game.boss.type === 'vane' ? Game.boss : null;
  if (vane) { Saga.aid = (Saga.aid || 9) - dt; if (Saga.aid <= 0) { Saga.aid = 12; vane.stun = 2.8; const g2 = ['Roots hold him!', 'The sun serpent blinds him!', 'The tide drags him down!', 'Ice locks his feet!', 'The wind pins him!'][Math.floor(rand(5))]; floatText(g2, vane.x, vane.y - 60, '#ffe27a'); ringFx(vane.x, vane.y, 80, 'rgba(255,226,122,.9)', 0.8); sfx('solve'); tipOnce('aid', 'The guardians are holding him. Hit him now: he takes double damage while he is held.'); } }

  labTick(dt, g);
  sagaTick -= dt;
  if (sagaTick > 0) return;
  sagaTick = 0.5;
  if (f.prologue && !uiBusy() && !Game.hold && !Game.boss && !Saga.lock) {
    if (f.bossDead && f.reported && !f.v1) { f.v1 = 1; voice(['One. I can feel it again.', 'Four more, little one. He is watching you too. Be quick.']); }
    else if (f.desertDone && !f.v2) { f.v2 = 1; voice(['Two. The sea is next, and deep water lies in the way.', 'The marsh folk of Reedhaven know how to cross it.']); }
    else if (S.found.moon && !f.v3) { f.v3 = 1; toast('The Moon Road only holds at night. Night falls every few minutes: watch the dial at the top.', 6000); }
  }
}
function sagaHud() {
  const el = $('dial');
  if (!el.dataset.on) { el.dataset.on = 1; el.firstChild.style.background = 'conic-gradient(#9fe3ff 0 18%,#ffd23e 18% 58%,#f08a2c 58% 68%,#27305c 68% 96%,#f6b46a 96% 100%)'; }
  const a = Math.round(Game.clock * 360);
  if (Saga.dialA !== a) { Saga.dialA = a; el.firstChild.style.transform = 'rotate(' + -a + 'deg)'; }
}

// ---------- Difficulty by region ----------
// Creatures get tougher and hit harder the farther the land is from Base Camp, so upgrades matter.
// [health multiplier, extra hearts of damage], indexed by biome.
const TIERS = [[1, 0], [1.2, 0], [1.4, 0], [2.6, 1], [1.8, 0.5], [1.7, 0.5], [2.0, 0.5], [2.3, 1], [3.0, 1.5], [3.6, 1.5], [1, 0], [3.3, 1.5], [1.6, 0.5], [2.0, 0.5], [2.4, 1], [2.8, 1], [3.2, 1.5]];
function sagaTier(c) {
  const d = CREATURES[c.type];
  if (d.passive || d.minor || c.type === 'vane0') return c;
  let b = c.y > 208 * TILE && c.y < 262 * TILE && c.x > 84 * TILE ? B.HOLLOW : biomeAtPx(c.x, c.y); // stolen pieces of other lands still count as the Hollow
  let t = TIERS[b] || TIERS[0];
  if (b === B.CAVE) { // a cave is as dangerous as the land its mouth opens in
    const tx = c.x / TILE, ty = c.y / TILE, cv = CAVES.find((q) => tx >= q.at[0] && tx < q.at[0] + q.rows[0].length && ty >= q.at[1] && ty < q.at[1] + q.rows.length);
    const o = cv ? TIERS[W.biome[ti(Math.floor(cv.mouth[0]), Math.floor(cv.mouth[1]))]] : t;
    t = [Math.max(t[0], o[0]), Math.max(t[1], o[1])];
  }
  const m = d.boss ? 1 + (t[0] - 1) * 0.35 : t[0];
  c.hp = c.maxHp = Math.round(c.hp * m); c.up = t[1]; c.xm = Math.sqrt(m);
  return c;
}

// ---------- Story cards: narration on a dark screen, one line at a time ----------
function storyCards(lines, done) {
  let el = document.getElementById('story');
  if (!el) {
    el = document.createElement('div'); el.id = 'story'; el.innerHTML = '<p></p><span></span>';
    document.getElementById('game').appendChild(el);
    el.addEventListener('pointerdown', (ev) => { ev.preventDefault(); storyNext(); });
    window.addEventListener('keydown', (ev) => { if (Saga.story && ['KeyE', 'Enter', 'Space', 'KeyJ'].includes(ev.code)) { ev.preventDefault(); ev.stopImmediatePropagation(); storyNext(); } }, true);
  }
  Saga.story = { lines, i: -1, done, at: 0 }; Saga.lock = true;
  el.lastChild.textContent = Game.touch ? 'Tap to continue' : 'E or click to continue';
  el.classList.add('on'); storyNext(true);
}
function storyNext(first) {
  const st = Saga.story, el = document.getElementById('story');
  if (!st || (!first && performance.now() - st.at < 350)) return; // ignore a tap that lands as the line appears
  st.i++; st.at = performance.now();
  if (st.i >= st.lines.length) { Saga.story = null; el.classList.remove('on'); if (st.done) st.done(); return; }
  const p = el.firstChild; p.classList.remove('in'); p.textContent = st.lines[st.i]; void p.offsetWidth; p.classList.add('in'); sfx('talk');
}
