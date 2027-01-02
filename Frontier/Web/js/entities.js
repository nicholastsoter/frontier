'use strict';
/* entities.js: the player, creature behaviour, projectiles, drops and particles.
   To add a creature: add stats to CREATURES in data.js, a function to AI below,
   and a draw function in sprites.js. */

const Game = { mode: 'title', time: 0, clock: 0.3, hitstop: 0, shake: 0, cine: null, pendingLevels: 0, dead: 0, redFlash: 0,
  cam: { x: 34.5 * TILE, y: 53 * TILE, scale: 2 }, vw: 800, vh: 600, dark: 0, boss: null, target: null, saveT: 0 };
const P = { x: 0, y: 0, fx: 0, fy: 1, state: 'move', t: 0, st: 100, stDelay: 0, inv: 0, iframes: 0, atkCd: 0, walk: 0, moving: false,
  lantern: false, kx: 0, ky: 0, whistleCd: 0, pushT: 0, hitDone: false, swingDir: 1, r: 10 };
const Input = { mx: 0, my: 0, keys: {}, sx: 0, sy: 0, pressed: {},
  press(n) { this.pressed[n] = performance.now(); },
  take(n) { const t = this.pressed[n]; if (t && performance.now() - t < 180) { this.pressed[n] = 0; return true; } return false; } };

let creatures = [], shots = [], parts = [], drops = [], texts = [], rings = [], Chal = null;

// ---------- Effects ----------
function burst(x, y, color, n = 8, speed = 90, size = 3, life = 0.45) {
  for (let i = 0; i < n; i++) {
    const a = rand(TAU), s = rand(speed * 0.3, speed);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: rand(life * 0.6, life), max: life, color, size: rand(size * 0.6, size) });
  }
}
function floatText(str, x, y, color = '#fff') { texts.push({ str, x, y, t: 0, color }); }
function ringFx(x, y, r, color, life = 0.5) { rings.push({ x, y, r, color, t: 0, life }); }
function shake(n) { Game.shake = Math.max(Game.shake, n); }

// ---------- Player ----------
const inMaze = () => !!W.maze && P.x > W.maze.x0 && P.x < W.maze.x1 && P.y > W.maze.y0 && P.y < W.maze.y1;
const playerSafe = () => dist(P.x, P.y, (CAMP.x + 0.5) * TILE, (CAMP.y + 0.5) * TILE) < CAMP.safe * TILE;
const playerHidden = () => Game.dead > 0 || playerSafe();

function updatePlayer(dt) {
  let mx = Input.mx, my = Input.my;
  const mag = Math.hypot(mx, my);
  P.inv = Math.max(0, P.inv - dt); P.iframes = Math.max(0, P.iframes - dt);
  P.atkCd -= dt; P.whistleCd -= dt; P.stDelay -= dt; P.perfectCd = (P.perfectCd || 0) - dt; P.power = Math.max(0, (P.power || 0) - dt);
  if (P.stDelay <= 0) P.st = Math.min(S.p.maxSt, P.st + 34 * dt);
  // knockback
  if (Math.abs(P.kx) + Math.abs(P.ky) > 4) { moveBody(P, P.kx * dt, P.ky * dt, P.r); P.kx *= Math.pow(0.002, dt); P.ky *= Math.pow(0.002, dt); }

  if (P.state === 'dodge') {
    P.t -= dt;
    moveBody(P, P.dvx * dt, P.dvy * dt, P.r);
    if (Math.random() < 0.6) parts.push({ x: P.x, y: P.y - 8, vx: 0, vy: 0, life: 0.22, max: 0.22, color: 'rgba(255,255,255,.55)', size: 7 });
    if (P.t <= 0) P.state = 'move';
  } else {
    let speed = 172 * S.p.speed;
    if (groundAtPx(P.x, P.y) === G.SHALLOW) speed *= 0.66;
    P.swim = groundAtPx(P.x, P.y) === G.DEEP; if (P.swim) speed *= 0.62;
    if (P.state === 'attack') {
      speed *= 0.5; P.t -= dt;
      if (!P.hitDone && P.t <= 0.19) { P.hitDone = true; attackHit(); }
      if (P.t <= 0) P.state = 'move';
    }
    P.moving = mag > 0.18;
    if (iceSlide(dt, mx, my)) { /* sliding on ice: no steering until something stops you */ }
    else if (P.moving) {
      const nx = mx / mag, ny = my / mag, m = Math.min(1, mag);
      if (P.state !== 'attack') { P.fx = nx; P.fy = ny; }
      const bx = P.x, by = P.y;
      { const lm = m * lvSpeed(); moveBody(P, nx * speed * lm * dt, ny * speed * lm * dt, P.r); }
      P.walk += dist(bx, by, P.x, P.y) * 0.09;
      tryPush(nx, ny, dt);
    } else P.pushT = 0;
  }

  if (Input.take('dodge') && P.state !== 'dodge' && groundAtPx(P.x, P.y) !== G.ICE) {
    if (P.st >= 30) {
      const dx = mag > 0.18 ? mx / mag : P.fx, dy = mag > 0.18 ? my / mag : P.fy;
      P.state = 'dodge'; P.t = 0.24; P.dvx = dx * 420; P.dvy = dy * 420; P.iframes = 0.34;
      P.st -= 30; P.stDelay = 0.55; sfx('dodge');
      burst(P.x, P.y, '#ffffff', 5, 50, 3, 0.3);
    } else { sfx('deny'); floatText('winded', P.x, P.y - 30, '#6fe0a8'); }
  }
  P.atkBuf = (P.atkBuf || 0) - dt; if (Input.take('attack')) P.atkBuf = 0.16; // a press just before the last swing ends still counts
  if (P.atkBuf > 0 && P.state === 'move' && P.atkCd <= 0 && !P.swim) { P.atkBuf = 0;
    // light aim assist: face the nearest threat in reach
    let best = null, bd = 78;
    for (const c of creatures) { if (c.dead || CREATURES[c.type].passive || !vulnerable(c)) continue; const d = dist(P.x, P.y, c.x, c.y) - c.r; if (d < bd) { bd = d; best = c; } }
    if (best) { const d = Math.hypot(best.x - P.x, best.y - P.y) || 1; P.fx = (best.x - P.x) / d; P.fy = (best.y - P.y) / d; }
    P.state = 'attack'; P.t = 0.26; P.atkCd = 0.32; P.hitDone = false; P.swingDir *= -1; sfx('swing');
  }
  P.bowCd = (P.bowCd || 0) - dt;
  if (Input.take('bow')) useBow();
  if (Input.take('lantern')) toggleLantern();
  if (Input.take('whistle')) useWhistle();
  if (Input.take('tonic')) useTonic();
  P.x = clamp(P.x, 12, MAP_W * TILE - 12); P.y = clamp(P.y, 12, MAP_H * TILE - 12);
}

/** On ice you keep sliding in a straight line until you hit something or reach solid ground. */
function iceSlide(dt, mx, my) {
  if (groundAtPx(P.x, P.y) !== G.ICE) { P.slide = null; return false; }
  const mid = (v) => (Math.floor(v / TILE) + 0.5) * TILE;
  if (!P.slide) {
    if (!P.moving) return true;
    P.slide = Math.abs(mx) > Math.abs(my) ? [Math.sign(mx), 0] : [0, Math.sign(my)];
    if (P.slide[0]) P.y = mid(P.y); else P.x = mid(P.x);
    P.fx = P.slide[0]; P.fy = P.slide[1];
  }
  const bx = P.x, by = P.y, step = 250 * dt;
  moveBody(P, P.slide[0] * step, P.slide[1] * step, P.r);
  if (dist(bx, by, P.x, P.y) < step * 0.5) { P.slide = null; P.x = mid(P.x); P.y = mid(P.y); sfx('bonk'); }
  else if (Math.random() < 0.4) parts.push({ x: P.x, y: P.y, vx: 0, vy: 0, life: 0.3, max: 0.3, color: 'rgba(255,255,255,.6)', size: 3 });
  return true;
}
function attackHit() {
  const a = Math.atan2(P.fy, P.fx), ox = P.x + P.fx * 10, oy = P.y - 6 + P.fy * 10;
  let any = false, hitOne = false;
  for (const c of creatures) {
    if (c.dead || c.born === Game.time) continue;
    const d = dist(ox, oy, c.x, c.y - 4);
    if (d > 44 + c.r) continue;
    if (!lvCanHit(P.x, P.y, c.x, c.y)) continue; // a blade cannot reach up or down a cliff
    if (d > c.r + 12 && Math.abs(angDiff(Math.atan2(c.y - 4 - oy, c.x - ox), a)) > 1.3) continue;
    damageCreature(c, S.p.atk * (P.power > 0 ? 2 : 1), P.fx, P.fy); any = true; hitOne = true;
  }
  for (const s of shots) {
    if (s.dead || s.friendly || dist(ox, oy, s.x, s.y) > 46) continue;
    s.dead = true; burst(s.x, s.y, '#ffe27a', 6, 80); sfx('clink'); any = true;
  }
  for (const p of W.pillars.concat(W.pillars2, W.pillars3, W.pillars4)) if (dist(ox, oy, p.x, p.y - 10) < 46) { ringPillar(p); any = true; }
  const tx0 = Math.floor((ox - 44) / TILE), tx1 = Math.floor((ox + 44) / TILE), ty0 = Math.floor((oy - 44) / TILE), ty1 = Math.floor((oy + 44) / TILE);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    if (!inMap(tx, ty)) continue;
    const o = W.obj[ti(tx, ty)];
    if (!CUT_O(o) && o !== O.BRAMBLE) continue;
    const cx = (tx + 0.5) * TILE, cy = (ty + 0.5) * TILE, d = dist(ox, oy, cx, cy);
    if (d > 42 || (d > 20 && Math.abs(angDiff(Math.atan2(cy - oy, cx - ox), a)) > 1.25)) continue;
    cutTile(tx, ty, o);
  }
  if (hitOne && P.power > 0) { P.power = 0; ringFx(ox, oy, 50, 'rgba(255,226,122,.9)', 0.3); }
  if (any) Game.hitstop = Math.max(Game.hitstop, 0.05);
}

function cutTile(tx, ty, o) {
  const cx = (tx + 0.5) * TILE, cy = (ty + 0.5) * TILE, key = tx + ',' + ty;
  if (o === O.BRAMBLE) {
    if (!S.tools.hook) { sfx('clink'); tipOnce('thorns', 'Your blade cannot cut thorns this thick. You need a proper thorn cutter.'); burst(cx, cy, '#6b4a6b', 4, 50); return; }
    W.obj[ti(tx, ty)] = O.NONE; S.cut[key] = 1;
    burst(cx, cy, '#6b4a6b', 16, 120, 4); burst(cx, cy, '#e86a9a', 6, 90, 3);
    sfx('kill'); shake(3); gainXP(8, cx, cy); saveState();
    return;
  }
  W.cutT.set(key, o); W.obj[ti(tx, ty)] = O.NONE; sfx('cut');
  burst(cx, cy, o === O.REED || o === O.DRYBUSH ? '#c9b46a' : o === O.FERN ? '#6fb58a' : '#b7d95f', 6, 80, 3, 0.4);
  const r = Math.random();
  if (o === O.TALLGRASS) { if (r < 0.1) spawnDrop('sunpetal', cx, cy); else if (r < 0.17 && S.p.hp < S.p.maxHp) spawnDrop('heart', cx, cy); }
  else if (o === O.REED) { if (r < 0.15) spawnDrop('reed', cx, cy); else if (r < 0.2 && S.p.hp < S.p.maxHp) spawnDrop('heart', cx, cy); }
  else if (o === O.DRYBUSH) { if (r < 0.14) spawnDrop('marks', cx, cy); else if (r < 0.2 && S.p.hp < S.p.maxHp) spawnDrop('heart', cx, cy); }
  else if (r < 0.14) spawnDrop('resin', cx, cy);
}

function tryPush(nx, ny, dt) {
  const ax = Math.abs(nx) > Math.abs(ny) ? Math.sign(nx) : 0, ay = ax ? 0 : Math.sign(ny);
  const tx = Math.floor((P.x + ax * (P.r + 6)) / TILE), ty = Math.floor((P.y + ay * (P.r + 6)) / TILE);
  const b = blockAt(tx, ty);
  if (!b || Math.max(Math.abs(nx), Math.abs(ny)) < 0.8) { P.pushT = 0; return; }
  P.pushT += dt;
  if (P.pushT < 0.22) return;
  P.pushT = 0;
  const nxT = b.tx + ax, nyT = b.ty + ay;
  const free = inMap(nxT, nyT) && !SOLID_G(W.ground[ti(nxT, nyT)]) && W.obj[ti(nxT, nyT)] === O.NONE && !blockAt(nxT, nyT) && W.ground[ti(nxT, nyT)] === G.STONE && !(b.room === 'vault' && nyT > 105) &&
    !W.solids.some((p) => dist(p.x, p.y, (nxT + 0.5) * TILE, (nyT + 0.5) * TILE) < p.r + 12);
  if (!free) { sfx('deny'); return; }
  b.tx = nxT; b.ty = nyT; b.ox = -ax * TILE; b.oy = -ay * TILE;
  sfx('push'); burst((b.tx + 0.5) * TILE, (b.ty + 0.9) * TILE, '#cfd6d2', 5, 40, 3);
  checkCairn();
}

function hurtPlayer(dmg, fromX, fromY) {
  if (Game.dead > 0 || P.inv > 0 || Game.cine) return false;
  dmg = Math.max(0.5, dmg - 0.5 * Object.keys(S.armor).length); // each armor piece takes half a heart off a hit
  if (P.iframes > 0) { // dodged. A dodge timed right at the hit is rewarded
    if (P.state === 'dodge' && P.perfectCd <= 0) { P.perfectCd = 0.8; P.power = 3; P.st = Math.min(S.p.maxSt, P.st + 25); floatText('Perfect dodge!', P.x, P.y - 34, '#ffe27a'); sfx('pick'); Game.hitstop = 0.06; tipOnce('perfect', 'Perfect dodge! Dodging right as a hit lands gives stamina back and doubles your next hit.'); }
    return false;
  }
  S.p.hp -= dmg; P.inv = 1.0;
  const d = Math.hypot(P.x - fromX, P.y - fromY) || 1;
  P.kx = ((P.x - fromX) / d) * 300; P.ky = ((P.y - fromY) / d) * 300;
  shake(7); Game.redFlash = 0.35; Game.hitstop = 0.07; sfx('hurt');
  burst(P.x, P.y - 8, '#ff5d6c', 8, 110);
  if (S.p.hp <= 0) { S.p.hp = 0; Game.dead = 2.2; P.state = 'move'; }
  if (S.p.hp <= 2) tipOnce('tonic', 'You are low on hearts. Drink a tonic (H, or the flask button), or rest at the campfire.');
  refreshHUD();
  return true;
}

function useBow() {
  if (!S.tools.bow || P.bowCd > 0 || P.state === 'dodge' || P.swim) return;
  if (S.inv.arrows <= 0) { sfx('deny'); toast('No arrows. They grow in the mountains, and the shops sell them.'); return; }
  let fx = P.fx, fy = P.fy, best = null, bd = 290;
  const a0 = Math.atan2(fy, fx);
  for (const c of creatures) { // gentle aim help toward whatever you are facing
    if (c.dead || CREATURES[c.type].passive || !vulnerable(c)) continue;
    const d = dist(P.x, P.y, c.x, c.y);
    if (d < bd && Math.abs(angDiff(Math.atan2(c.y - P.y, c.x - P.x), a0)) < 0.55) { bd = d; best = c; }
  }
  if (best) { const d = Math.hypot(best.x - P.x, best.y - P.y) || 1; fx = (best.x - P.x) / d; fy = (best.y - P.y) / d; }
  for (const p of W.props) { // an icicle you are facing takes priority, so you can drop it on purpose
    if ((p.kind !== 'icicle' && p.kind !== 'target') || p.gone || p.hit) continue;
    const ty = p.y - (p.kind === 'target' ? 6 : 14), d = Math.hypot(p.x - P.x, ty - P.y);
    if (d < 300 && Math.abs(angDiff(Math.atan2(ty - P.y, p.x - P.x), a0)) < 0.5) { fx = (p.x - P.x) / d; fy = (ty - P.y) / d; break; }
  }
  S.inv.arrows--; P.bowCd = 0.4;
  shots.push({ x: P.x + fx * 12, y: P.y - 8 + fy * 12, vx: fx * 430, vy: fy * 430, life: 0.9, r: 5, kind: 'arrow', friendly: true, dead: false });
  sfx('swing'); refreshHUD();
}
function toggleLantern() {
  if (!S.tools.lantern) return;
  P.lantern = !P.lantern; sfx('lantern'); refreshHUD();
}
function useWhistle() {
  if (!S.tools.whistle || P.whistleCd > 0) return;
  P.whistleCd = 1.4; sfx('whistle');
  ringFx(P.x, P.y - 8, 240, 'rgba(255,255,255,.7)', 0.7); ringFx(P.x, P.y - 8, 150, 'rgba(255,226,122,.6)', 0.5);
  let tx = P.x, ty = P.y;
  for (const pl of W.plates) if (dist(P.x, P.y, pl.x, pl.y) < 26) { tx = pl.x; ty = pl.y; }
  let called = 0;
  for (const c of creatures) {
    if (c.dead) continue;
    const d = dist(P.x, P.y, c.x, c.y);
    if (c.type === 'mossback' && d < 300) { c.state = 'called'; c.tx = tx + called * 6; c.ty = ty; called++; floatText('!', c.x, c.y - 26, '#ffe27a'); noteCreature('mossback', 'called'); }
    if (kindOf(c) === 'snapper' && d < 190 && c.state === 'lurk') { c.state = 'gasp'; c.t = 2.4; burst(c.x, c.y, '#bfe9ee', 10, 90); floatText('!', c.x, c.y - 26, '#ffe27a'); }
  }
}
function useTonic() {
  if (S.p.tonics <= 0) { sfx('deny'); toast('No tonics left. Odo brews them from healing herbs.'); return; }
  if (S.p.hp >= S.p.maxHp) { sfx('deny'); return; }
  S.p.tonics--; S.p.hp = Math.min(S.p.maxHp, S.p.hp + 3);
  sfx('rest'); burst(P.x, P.y - 10, '#ff8a96', 12, 70); floatText('+3', P.x, P.y - 30, '#ff8a96'); refreshHUD();
}

// ---------- Creatures ----------
const BOSS_HP = 2; // every boss and mini-boss takes twice the beating it used to
function makeCreature(type, x, y, rare) {
  const d = CREATURES[type], hp = d.hp * (rare ? 3 : 1) * (d.boss && type !== 'vane0' ? BOSS_HP : 1);
  const k = d.look || type;
  return sagaTier({ size: type === 'slimemom' ? 3 : 2, type, x, y, hx: x, hy: y, r: d.r * (rare ? 1.3 : 1), hp, maxHp: hp, state: type === 'briar' || type === 'queen' || type === 'alpha' ? 'intro' : k === 'snapper' ? 'lurk' : k === 'skitter' ? 'burrow' : 'idle',
    t: type === 'briar' || type === 'queen' || type === 'alpha' ? 1.4 : rand(1, 3), vx: 0, vy: 0, hitCd: 0, cd: rand(1, 2.5), wt: 0, flash: 0, kx: 0, ky: 0, dx: 0, dy: 1, tx: x, ty: y, wx: x, wy: y,
    rare: !!rare, anim: rand(10), dead: false, side: Math.random() < 0.5 ? -1 : 1, combo: 0, seen: false });
}
function spawnCreatures() {
  creatures = []; shots = []; Chal = null;
  W.props.forEach((p) => { if (p.kind === 'icicle') p.gone = false; });
  W.spawns.forEach((s) => { const c = makeCreature(s.type, s.x, s.y); if (s.guard) c.guard = s.guard; creatures.push(c); });
  if (S.flags.stoneSolved && !S.flags.bossDead && !S.flags.lab0) spawnBoss(false);
  if (!S.flags.snapjawDead) { const [x, y] = nearestOpen(84, 63); creatures.push(makeCreature('snapjaw', x, y)); }
  if (S.flags.desertSolved && !S.flags.desertDone && !S.flags.lab1) spawnQueen(false);
  if (S.flags.mountSolved && !S.flags.mountDone && !S.flags.lab3) spawnAlpha(false);
  const d = S.daily && S.daily.b[2];
  sagaSpawn();
  if (d && d.c < 1) { const sp = RARE_SPOTS[d.t][d.spot], [x, y] = nearestOpen(sp[0], sp[1]); creatures.push(makeCreature(d.t, x, y, true)); }
}
function spawnBoss(intro) {
  const c = makeCreature('briar', 45.5 * TILE, 22.2 * TILE);
  if (!intro) { c.state = 'rest'; c.t = 1; }
  creatures.push(c);
  return c;
}
let curC = null; // the creature whose AI is running, so its shots carry its damage
const dmgOf = (c) => ((c && CREATURES[c.type].dmg) || 1) + ((c && c.up) || 0);
const kindOf = (c) => CREATURES[c.type].look || c.type;
const vulnerable = (c) => { const k = kindOf(c); return k === 'snapper' ? c.state !== 'lurk' : k === 'skitter' ? c.state !== 'burrow' && c.state !== 'intro' : true; };
function spawnAlpha(intro) {
  const c = makeCreature('alpha', 118.5 * TILE, 43.6 * TILE);
  if (!intro) { c.state = 'stalk'; c.cd = 1.5; }
  creatures.push(c);
  return c;
}
function spawnQueen(intro) {
  const c = makeCreature('queen', 30.5 * TILE, 103.4 * TILE);
  if (!intro) { c.state = 'burrow'; c.t = 2; }
  creatures.push(c);
  return c;
}
const touching = (c, extra = 0) => dist(c.x, c.y, P.x, P.y) < c.r + P.r - 2 + extra;

function damageCreature(c, dmg, dx, dy) {
  if (c.type === 'hen') { c.state = 'flee'; c.t = 1.4; sfx('talk'); burst(c.x, c.y - 6, '#ffffff', 6, 70, 2.5); floatText('bawk!', c.x, c.y - 18, '#fff'); return; }
  if (c.type === 'mossback') { c.state = 'shell'; c.t = 1.6; sfx('clink'); floatText('clonk', c.x, c.y - 24, '#cfe3b0'); return; }
  if (!vulnerable(c) || sagaBlock(c, dmg)) { sfx('clink'); return; }
  if (kindOf(c) === 'mimic') c.awake = 1;
  if (c.type === 'alpha') { if (c.state === 'dizzy') dmg *= 2; else { dmg = Math.max(1, Math.round(dmg * 0.5)); tipOnce('alpha', 'The White Alpha shrugs off most of your hits. Shoot an icicle down on it with the bow to stun it.'); } }
  if (kindOf(c) === 'crab' && dx * c.dx + dy * c.dy < 0.2) { sfx('clink'); floatText('blocked', c.x, c.y - c.r - 14, '#cfd6d2'); burst(c.x - c.dx * -8, c.y - 8, '#cfd6d2', 4, 60); tipOnce('crab', 'Its shell blocks hits from the front. Dodge past it and strike from behind.'); return; }
  c.hp -= dmg; c.flash = 0.14;
  const kb = c.type === 'creeper' ? 0 : CREATURES[c.type].boss ? 40 : c.rare ? 130 : 230;
  if (c.type === 'tumble') { c.vx = dx; c.vy = dy; }
  c.kx = dx * kb; c.ky = dy * kb;
  sfx('hit'); shake(c.hp <= 0 ? 5 : 2.5);
  burst(c.x, c.y - 6, '#ffffff', 5, 120, 3, 0.25);
  floatText(String(dmg), c.x + rand(-6, 6), c.y - c.r - 12, '#ffe27a');
  if (c.type === 'hog' && c.state === 'windup') { c.state = 'recover'; c.t = 0.5; } // a hit interrupts the charge
  if (c.hp <= 0) killCreature(c);
}
function killCreature(c) {
  const d = CREATURES[c.type];
  c.dead = true; sfx('kill'); Game.hitstop = Math.max(Game.hitstop, c.type === 'briar' ? 0.25 : 0.09);
  burst(c.x, c.y - 6, PAL.res, c.rare || d.boss ? 30 : 12, 150, 4, 0.7);
  burst(c.x, c.y - 6, '#ffffff', 8, 100, 3, 0.4);
  ringFx(c.x, c.y - 6, c.r * 3, 'rgba(185,140,255,.8)', 0.4);
  if ((kindOf(c) === 'slime' || c.type === 'golem') && c.size > 1) for (let i = 0; i < 2; i++) { // split in two
    const k = makeCreature(c.type === 'golem' ? 'golem' : 'slime', c.x + (i ? 14 : -14), c.y + rand(-8, 8));
    k.size = c.size - 1; k.r = 6 + k.size * 3; k.hp = k.maxHp = k.size * 3; k.guard = c.guard; k.hx = c.hx; k.hy = c.hy; k.seen = true; k.kx = (i ? 1 : -1) * 170; k.born = Game.time; creatures.push(k);
  }
  S.kills++;
  gainXP(Math.round(d.xp * (c.rare ? 4 : 1) * (c.xm || 1)), c.x, c.y);
  noteCreature(c.type, 'kills');
  bountyEvent('kill', c.type);
  if (d.drop && Math.random() < d.dropP) spawnDrop(d.drop, c.x, c.y);
  if (Math.random() < 0.3) spawnDrop('marks', c.x, c.y);
  if (Math.random() < 0.14 && S.p.hp < S.p.maxHp) spawnDrop('heart', c.x, c.y);
  if (c.rare && !c.wave) { spawnDrop('echo', c.x, c.y); for (let i = 0; i < 3; i++) spawnDrop('marks', c.x, c.y); bountyEvent('rare', c.type); banner('Elder ' + d.name + ' defeated', 'It dropped a crystal shard'); }
  sagaOnKill(c);
  if (d.boss) onBossDead(c);
}
function spawnDrop(type, x, y) {
  const a = rand(TAU);
  drops.push({ type, x, y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, t: 0 });
}

function wander(c, dt, speed, fly) {
  c.wt -= dt;
  if (c.wt <= 0) { c.wt = rand(2, 4.5); const a = rand(TAU), r = rand(20, 80); c.wx = c.hx + Math.cos(a) * r; c.wy = c.hy + Math.sin(a) * r; }
  return stepTo(c, c.wx, c.wy, speed, dt, fly);
}
function stepTo(c, tx, ty, speed, dt, fly) {
  const d = dist(c.x, c.y, tx, ty);
  if (d < 4) { c.moving = false; return true; }
  c.dx = (tx - c.x) / d; c.dy = (ty - c.y) / d; c.moving = true;
  moveBody(c, c.dx * speed * dt, c.dy * speed * dt, c.r * 0.8, fly);
  return false;
}
/** Walk toward a point through open tiles, for creatures that live in corridors. */
function tileStep(c, tx, ty, speed, dt) {
  c.pt = (c.pt || 0) - dt;
  if (c.pt <= 0 || !c.next) {
    c.pt = 0.35;
    const sx = Math.floor(c.x / TILE), sy = Math.floor(c.y / TILE), gx = Math.floor(tx / TILE), gy = Math.floor(ty / TILE);
    const prev = new Map([[gx + ',' + gy, null]]), q = [[gx, gy]];
    let found = false, n = 0;
    while (q.length && n++ < 700) {
      const [x, y] = q.shift();
      if (x === sx && y === sy) { found = true; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (!prev.has(k) && walkable(nx, ny)) { prev.set(k, [x, y]); q.push([nx, ny]); } }
    }
    c.next = found ? prev.get(sx + ',' + sy) : null;
  }
  if (c.next && stepTo(c, (c.next[0] + 0.5) * TILE, (c.next[1] + 0.5) * TILE, speed, dt)) c.pt = 0;
}
function fireShot(x, y, dx, dy, speed, kind) {
  shots.push({ x, y, vx: dx * speed, vy: dy * speed, life: kind === 'thorn' ? 1.5 : 2.6, r: kind === 'thorn' ? 6 : 7, kind, dead: false, dmg: dmgOf(curC) });
}

const AI = {
  hog(c, dt, d, dx, dy, hidden) {
    const sp = c.rare ? 1.12 : 1;
    switch (c.state) {
      case 'idle':
        if (dist(c.x, c.y, c.hx, c.hy) > 9 * TILE) stepTo(c, c.hx, c.hy, 70, dt); else wander(c, dt, 36);
        if (d < 150 && !hidden) { c.state = 'windup'; c.t = 0.62; c.moving = false; sfx('charge'); }
        break;
      case 'windup':
        c.dx = dx; c.dy = dy; c.t -= dt;
        if (c.t <= 0) { c.state = 'charge'; c.t = 0.75; }
        break;
      case 'charge': {
        const bx = c.x, by = c.y, want = 255 * sp * dt;
        moveBody(c, c.dx * want, c.dy * want, c.r * 0.8);
        c.t -= dt; c.moving = true;
        if (Math.random() < 0.5) parts.push({ x: c.x, y: c.y, vx: rand(-20, 20), vy: -10, life: 0.3, max: 0.3, color: 'rgba(255,255,255,.5)', size: 4 });
        if (dist(bx, by, c.x, c.y) < want * 0.45) { c.state = 'dizzy'; c.t = 1.35; sfx('bonk'); shake(3); burst(c.x, c.y - 10, '#ffe27a', 6, 70); }
        else if (touching(c) && hurtPlayer(dmgOf(c), c.x, c.y)) { c.state = 'recover'; c.t = 0.9; }
        else if (c.t <= 0) { c.state = 'recover'; c.t = 0.75; }
        break; }
      default: c.t -= dt; c.moving = false; if (c.t <= 0) c.state = 'idle';
    }
  },
  wisp(c, dt, d, dx, dy, hidden) {
    switch (c.state) {
      case 'idle':
        wander(c, dt, 24, true);
        if (d < 215 && !hidden) c.state = 'engage';
        break;
      case 'engage': {
        if (hidden || d > 340 || dist(c.x, c.y, c.hx, c.hy) > 10 * TILE) { c.state = 'idle'; c.wt = 0; break; }
        let vx, vy, s;
        if (d < 95) { vx = -dx; vy = -dy; s = 82; } else if (d > 170) { vx = dx; vy = dy; s = 56; } else { vx = -dy * c.side; vy = dx * c.side; s = 40; }
        moveBody(c, vx * s * dt, vy * s * dt, c.r, true);
        c.dx = dx; c.dy = dy; c.cd -= dt;
        if (Math.random() < 0.004) c.side *= -1;
        if (c.cd <= 0 && d < 240) { c.state = 'swell'; c.t = 0.72; sfx('charge'); }
        break; }
      case 'swell':
        c.t -= dt; c.dx = dx; c.dy = dy;
        if (c.t <= 0) {
          fireShot(c.x, c.y - 6, dx, dy, c.rare ? 175 : c.type === 'frostmoth' ? 175 : 145, c.type === 'frostmoth' ? 'water' : 'spark'); sfx('spark');
          if (c.rare) { fireShot(c.x, c.y - 6, Math.cos(Math.atan2(dy, dx) + 0.4), Math.sin(Math.atan2(dy, dx) + 0.4), 175, 'spark'); fireShot(c.x, c.y - 6, Math.cos(Math.atan2(dy, dx) - 0.4), Math.sin(Math.atan2(dy, dx) - 0.4), 175, 'spark'); }
          c.cd = rand(1.9, 2.6); c.state = 'engage';
        }
        break;
    }
  },
  snapper(c, dt, d, dx, dy, hidden) {
    switch (c.state) {
      case 'lurk':
        c.cd -= dt;
        if (!hidden && d < 215 && dist(c.x, c.y, c.hx, c.hy) < 7 * TILE) { if (d > 26) stepTo(c, P.x, P.y, c.rare ? 62 : 50, dt); }
        else stepTo(c, c.hx, c.hy, 30, dt);
        if (Math.random() < 0.12) parts.push({ x: c.x + rand(-9, 9), y: c.y + rand(-5, 5), vx: 0, vy: -14, life: 0.5, max: 0.5, color: 'rgba(220,245,250,.7)', size: rand(2, 4) });
        if (d < (c.type === 'snapjaw' ? 80 : c.type === 'ironjaw' ? 72 : 54) && c.cd <= 0 && !hidden) { c.state = 'rise'; c.t = c.type === 'ironjaw' && c.hp < c.maxHp * 0.5 ? 0.45 : 0.6; sfx('charge'); }
        break;
      case 'rise':
        c.t -= dt;
        if (c.t <= 0) {
          c.state = 'snap'; c.t = 0.16; sfx('snap'); shake(2); burst(c.x, c.y, '#bfe9ee', 12, 110);
          if (dist(c.x, c.y, P.x, P.y) < c.r * 4 + P.r - 4) hurtPlayer(dmgOf(c), c.x, c.y);
          if (c.type === 'snapjaw') { const n = c.hp < c.maxHp * 0.5 ? 12 : 8, off = rand(TAU); for (let i = 0; i < n; i++) fireShot(c.x, c.y - 6, Math.cos(off + (i / n) * TAU), Math.sin(off + (i / n) * TAU), 150, 'water'); }
        }
        break;
      case 'snap': c.t -= dt; if (c.t <= 0) { c.state = 'gasp'; c.t = c.type === 'ironjaw' ? (c.hp < c.maxHp * 0.5 ? 0.95 : 1.2) : 1.7; } break; // Old Ironjaw gives a shorter opening, shorter still when hurt
      case 'gasp': c.t -= dt; if (c.t <= 0) { c.state = 'lurk'; c.cd = c.type === 'ironjaw' ? 0.55 : 1.1; burst(c.x, c.y, '#bfe9ee', 6, 60); } break;
    }
  },
  wolf(c, dt, d, dx, dy, hidden) {
    const sp = c.rare ? 1.1 : 1;
    switch (c.state) {
      case 'idle':
        wander(c, dt, 30);
        if (d < 240 && !hidden) { c.state = 'stalk'; c.cd = rand(0.8, 1.8); }
        break;
      case 'stalk': {
        if (c.type !== 'alpha' && (hidden || d > 380 || dist(c.x, c.y, c.hx, c.hy) > 11 * TILE)) { c.state = 'idle'; break; }
        let vx = -dy * c.side, vy = dx * c.side;
        if (d > 150) { vx += dx; vy += dy; } else if (d < 90) { vx -= dx; vy -= dy; }
        const m = Math.hypot(vx, vy) || 1;
        moveBody(c, (vx / m) * 105 * sp * dt, (vy / m) * 105 * sp * dt, c.r * 0.8);
        c.dx = dx; c.dy = dy; c.moving = true; c.cd -= dt;
        if (c.cd <= 0 && d < 210) { c.state = 'crouch'; c.t = 0.45; c.combo = c.type === 'alpha' ? 2 : 0; sfx('charge'); }
        break; }
      case 'crouch': c.t -= dt; c.dx = dx; c.dy = dy; c.moving = false; if (c.t <= 0) { c.state = 'lunge'; c.t = 0.34; } break;
      case 'lunge':
        moveBody(c, c.dx * 370 * sp * dt, c.dy * 370 * sp * dt, c.r * 0.8); c.t -= dt; c.moving = true;
        if (touching(c) && hurtPlayer(dmgOf(c), c.x, c.y)) c.t = 0;
        if (c.t <= 0) { c.state = 'recover'; c.t = 0.6; }
        break;
      case 'recover':
        c.t -= dt; c.moving = false;
        if (c.t <= 0) {
          if (c.combo > 0) { c.combo--; c.state = 'crouch'; c.t = 0.32; sfx('charge'); }
          else { c.state = 'stalk'; c.cd = rand(1.2, 2.2); if (Math.random() < 0.5) c.side *= -1; }
        }
        break;
    }
  },
  alpha(c, dt, d, dx, dy, hidden) {
    const ax = 118.5 * TILE, ay = 40.5 * TILE;
    if (c.state === 'dizzy') { c.t -= dt; c.moving = false; if (c.t <= 0) { c.state = 'stalk'; c.cd = 1; } return; }
    if ((hidden || dist(P.x, P.y, ax, ay) > 16 * TILE) && c.state !== 'home') c.state = 'home';
    if (c.state === 'home') {
      stepTo(c, ax, ay + 96, 110, dt); c.hp = Math.min(c.maxHp, c.hp + 8 * dt);
      if (!hidden && dist(P.x, P.y, ax, ay) < 10 * TILE) { c.state = 'stalk'; c.cd = 1; }
      return;
    }
    if (c.state === 'intro') { c.t -= dt; if (c.t <= 0) { c.state = 'stalk'; c.cd = 0.8; } return; }
    const howl = (flag, limit) => {
      if (c[flag] || c.hp > c.maxHp * limit || c.state !== 'stalk') return;
      c[flag] = 1; sfx('roar'); shake(5); ringFx(c.x, c.y - 10, 160, 'rgba(255,255,255,.8)', 0.7);
      for (let i = 0; i < 2; i++) { const a = rand(TAU), w = makeCreature('wolf', ax + Math.cos(a) * 180, ay + Math.sin(a) * 180); w.hx = ax; w.hy = ay; w.pack = true; w.seen = true; w.state = 'stalk'; creatures.push(w); burst(w.x, w.y, '#ffffff', 12, 100); }
    };
    howl('h1', 0.66); howl('h2', 0.33);
    AI.wolf(c, dt, d, dx, dy, hidden);
  },
  // Only moves while the player's back is turned
  lurker(c, dt, d, dx, dy, hidden) {
    c.hitCd -= dt;
    const watched = P.fx * -dx + P.fy * -dy > 0.3;
    c.still = watched || hidden || d > 330 || c.hitCd > 0;
    if (c.still) { c.moving = false; return; }
    tileStep(c, P.x, P.y, c.rare ? 125 : 112, dt);
    if (touching(c) && hurtPlayer(dmgOf(c), c.x, c.y)) c.hitCd = 1.4;
  },
  // Rooted in place; spits a thorn at anyone it can reach
  creeper(c, dt, d, dx, dy, hidden) {
    c.x = c.hx; c.y = c.hy; c.dx = dx; c.dy = dy; c.moving = false; c.cd -= dt;
    if (c.state === 'windup') { c.t -= dt; if (c.t <= 0) { fireShot(c.x, c.y - 10, dx, dy, 185, 'thorn'); sfx('spark'); c.state = 'idle'; c.cd = 1.9; } }
    else if (d < 185 && !hidden && c.cd <= 0) { c.state = 'windup'; c.t = 0.6; sfx('charge'); }
  },
  // Armored in front, slow to turn. Walks you down and pinches.
  crab(c, dt, d, dx, dy, hidden) {
    const boss = c.type === 'crabking', want = Math.atan2(dy, dx);
    if (c.fa === undefined) c.fa = want;
    const active = d < 250 && dist(c.x, c.y, c.hx, c.hy) < 9 * TILE && !hidden;
    if (active && c.state !== 'recover') c.fa += clamp(angDiff(want, c.fa), -(boss ? 1.5 : 1.9) * dt, (boss ? 1.5 : 1.9) * dt);
    c.dx = Math.cos(c.fa); c.dy = Math.sin(c.fa);
    switch (c.state) {
      case 'idle':
        c.moving = false;
        if (!active) break;
        if (d > c.r + 30) { moveBody(c, c.dx * (boss ? 62 : 52) * dt, c.dy * (boss ? 62 : 52) * dt, c.r * 0.8); c.moving = true; }
        else { c.state = 'windup'; c.t = 0.5; sfx('charge'); }
        break;
      case 'windup':
        c.t -= dt; c.moving = false;
        if (c.t <= 0) { sfx('snap'); burst(c.x + c.dx * c.r, c.y + c.dy * c.r - 6, '#cfd6d2', 8, 90); if (d < c.r + 40 && Math.abs(angDiff(want, c.fa)) < 1.0) hurtPlayer(dmgOf(c), c.x, c.y); c.state = 'recover'; c.t = 0.9; }
        break;
      default: c.t -= dt; c.moving = false; if (c.t <= 0) c.state = 'idle';
    }
  },
  crabking(c, dt, d, dx, dy, hidden) {
    if (hidden || dist(P.x, P.y, c.hx, c.hy) > 12 * TILE) { c.hp = Math.min(c.maxHp, c.hp + 8 * dt); stepTo(c, c.hx, c.hy, 70, dt); return; }
    if (c.state === 'intro') c.state = 'idle';
    c.cd -= dt;
    if (c.state === 'rear') {
      c.t -= dt; c.moving = false;
      if (c.t <= 0) { const n = c.hp < c.maxHp * 0.5 ? 14 : 10, off = rand(TAU); for (let i = 0; i < n; i++) fireShot(c.x, c.y - 8, Math.cos(off + (i / n) * TAU), Math.sin(off + (i / n) * TAU), 160, 'thorn'); sfx('snap'); shake(5); c.state = 'recover'; c.t = 1.1; c.cd = 5; }
      return;
    }
    if (c.cd <= 0 && c.state === 'idle' && d < 220) { c.state = 'rear'; c.t = 0.85; sfx('roar'); return; }
    if (!c.called && c.hp < c.maxHp * 0.5) { c.called = 1; for (let i = 0; i < 2; i++) { const b = makeCreature('bat', c.hx + (i ? 90 : -90), c.hy - 40); b.state = 'hover'; b.t = 0.8; b.seen = true; creatures.push(b); burst(b.x, b.y, '#5d4563', 10, 90); } }
    AI.crab(c, dt, d, dx, dy, hidden);
  },
  // Hangs unseen, then dives in a straight line
  bat(c, dt, d, dx, dy, hidden) {
    switch (c.state) {
      case 'idle': c.moving = false; if (!hidden && d < (c.type === 'batqueen' ? 190 : P.lantern ? 150 : 95)) { c.state = 'windup'; c.t = 0.45; sfx('charge'); } break;
      case 'windup': c.t -= dt; c.dx = dx; c.dy = dy; if (c.t <= 0) { c.state = 'dive'; c.t = 0.55; c.vx = dx; c.vy = dy; } break;
      case 'dive':
        moveBody(c, c.vx * 310 * dt, c.vy * 310 * dt, c.r, true); c.t -= dt; c.moving = true;
        if (touching(c) && hurtPlayer(dmgOf(c), c.x, c.y)) c.t = 0;
        if (c.t <= 0) { c.state = 'hover'; c.t = c.type === 'batqueen' ? 0.55 : rand(1, 1.6); }
        break;
      case 'hover':
        moveBody(c, (-dy * c.side - dx * 0.2) * 60 * dt, (dx * c.side - dy * 0.2) * 60 * dt, c.r, true); c.t -= dt; c.moving = true; c.dx = dx;
        if (c.t <= 0) { if (d < 280 && !hidden) { c.state = 'windup'; c.t = 0.45; sfx('charge'); } else c.state = 'idle'; }
        break;
    }
  },
  slime(c, dt, d, dx, dy, hidden) {
    c.hitCd -= dt;
    if (c.pro && (Saga.lock || uiBusy() || d > 150)) { c.moving = false; return; } // the practice slimes wait until you walk up to them
    if (c.type === 'slimemom') { // the Mother jumps on anyone who stands back and pokes at her
      if (c.state === 'windup') { c.t -= dt; c.moving = false; if (c.t <= 0) { c.state = 'leap'; c.t = 0.5; } return; }
      if (c.state === 'leap') {
        c.t -= dt; const k = 1 - Math.max(0, c.t) / 0.5;
        c.x = lerp(c.sx, c.tx, k); c.y = lerp(c.sy, c.ty, k); c.air = Math.sin(k * Math.PI) * 46;
        if (c.t <= 0) { c.air = 0; c.state = 'idle'; c.cd = c.hp < c.maxHp / 2 ? rand(1.1, 1.6) : rand(1.7, 2.3); c.hitCd = 1.0; sfx('bonk'); shake(5); burst(c.x, c.y, '#7fd3b8', 16, 120); ringFx(c.x, c.y, 54, 'rgba(255,255,255,.6)', 0.35); if (dist(c.x, c.y, P.x, P.y) < 54) hurtPlayer(dmgOf(c), c.x, c.y); }
        return;
      }
      c.cd = (c.cd === undefined ? 1.6 : c.cd) - dt;
      if (c.cd <= 0 && d < 330 && !hidden && S.cave && walkable(Math.floor(P.x / TILE), Math.floor(P.y / TILE))) { c.tx = P.x; c.ty = P.y; c.sx = c.x; c.sy = c.y; c.state = 'windup'; c.t = 0.7; sfx('charge'); return; }
    }
    if (d > 270 || hidden || dist(c.x, c.y, c.hx, c.hy) > 10 * TILE) { c.moving = false; return; }
    const sp = (40 + (4 - c.size) * 14) * (0.6 + Math.abs(Math.sin(c.anim * 4)) * 0.8);
    moveBody(c, dx * sp * dt, dy * sp * dt, Math.min(13, c.r * 0.8)); c.dx = dx; c.moving = true;
    if (c.hitCd <= 0 && touching(c) && hurtPlayer(dmgOf(c), c.x, c.y)) c.hitCd = 1;
  },
  // Sits disguised as a chest until you come close
  mimic(c, dt, d, dx, dy, hidden) {
    const boss = c.type === 'mimicking';
    switch (c.state) {
      case 'intro': c.state = 'idle'; break;
      case 'idle': c.moving = false; if (!hidden && (c.awake ? d < 320 : d < c.r + 34)) { c.awake = 1; c.state = 'windup'; c.t = 0.4; sfx('charge'); } break;
      case 'windup': c.t -= dt; c.dx = dx; c.dy = dy; if (c.t <= 0) { c.state = 'hop'; c.t = 0.32; c.vx = dx; c.vy = dy; } break;
      case 'hop':
        moveBody(c, c.vx * (boss ? 330 : 250) * dt, c.vy * (boss ? 330 : 250) * dt, c.r * 0.8); c.t -= dt; c.moving = true;
        if (touching(c) && hurtPlayer(dmgOf(c), c.x, c.y)) c.t = 0;
        if (c.t <= 0) { c.state = 'recover'; c.t = boss ? 0.55 : 0.75; }
        break;
      default: c.t -= dt; c.moving = false; if (c.t <= 0) c.state = 'idle';
    }
  },
  // Leaps to where you are standing; a ring marks the landing spot
  toad(c, dt, d, dx, dy, hidden) {
    switch (c.state) {
      case 'idle':
        c.cd -= dt; c.moving = false; c.dx = dx;
        if (c.cd <= 0 && d < 250 && !hidden && dist(c.x, c.y, c.hx, c.hy) < 9 * TILE) {
          if (walkable(Math.floor(P.x / TILE), Math.floor(P.y / TILE))) { c.tx = P.x; c.ty = P.y; c.sx = c.x; c.sy = c.y; c.state = 'windup'; c.t = 0.6; sfx('charge'); } else c.cd = 0.5;
        }
        break;
      case 'windup': c.t -= dt; if (c.t <= 0) { c.state = 'leap'; c.t = 0.42; } break;
      case 'leap': {
        c.t -= dt;
        const k = 1 - Math.max(0, c.t) / 0.42;
        c.x = lerp(c.sx, c.tx, k); c.y = lerp(c.sy, c.ty, k); c.air = Math.sin(k * Math.PI) * 34;
        if (c.t <= 0) { c.air = 0; sfx('bonk'); burst(c.x, c.y, '#bfe9ee', 10, 90); ringFx(c.x, c.y, 40, 'rgba(255,255,255,.6)', 0.3); if (dist(c.x, c.y, P.x, P.y) < 40) hurtPlayer(dmgOf(c), c.x, c.y); c.state = 'idle'; c.cd = rand(1.1, 1.7); }
        break; }
    }
  },
  hen(c, dt, d, dx, dy) {
    if (c.state === 'flee') { c.t -= dt; moveBody(c, -dx * 110 * dt, -dy * 110 * dt, c.r); c.dx = -dx; c.moving = true; if (c.t <= 0) c.state = 'idle'; }
    else wander(c, dt, 24);
  },
  tumble(c, dt, d, dx, dy, hidden) {
    if (!c.vx && !c.vy) { const a = rand(TAU); c.vx = Math.cos(a); c.vy = Math.sin(a); }
    const hunt = d < 230 && !hidden, sp = (hunt ? 125 : 55) * (c.rare ? 1.15 : 1) * (c.type === 'snowball' ? 1.25 : 1);
    if (hunt) { c.vx = lerp(c.vx, dx, dt * 1.1); c.vy = lerp(c.vy, dy, dt * 1.1); const m = Math.hypot(c.vx, c.vy) || 1; c.vx /= m; c.vy /= m; }
    const bx = c.x, by = c.y;
    moveBody(c, c.vx * sp * dt, c.vy * sp * dt, c.r * 0.8);
    const far = dist(c.x, c.y, c.hx, c.hy) > 9 * TILE;
    if (far || dist(bx, by, c.x, c.y) < sp * dt * 0.5) { const a = far ? Math.atan2(c.hy - c.y, c.hx - c.x) + rand(-0.6, 0.6) : rand(TAU); c.vx = Math.cos(a); c.vy = Math.sin(a); }
    c.dx = c.vx; c.dy = c.vy; c.moving = true; c.spin = (c.spin || 0) + sp * dt * 0.08 * (c.vx >= 0 ? 1 : -1);
    c.hitCd -= dt;
    if (c.hitCd <= 0 && touching(c) && hurtPlayer(dmgOf(c), c.x, c.y)) { c.hitCd = 0.9; c.vx = -c.vx; c.vy = -c.vy; }
  },
  skitter(c, dt, d, dx, dy, hidden) {
    switch (c.state) {
      case 'burrow':
        c.cd -= dt;
        if (!hidden && d < 270 && dist(c.x, c.y, c.hx, c.hy) < 9 * TILE) { if (d > 60) stepTo(c, P.x, P.y, c.rare ? 115 : 98, dt); }
        else stepTo(c, c.hx, c.hy, 50, dt);
        if (Math.random() < 0.3) parts.push({ x: c.x + rand(-8, 8), y: c.y + rand(-3, 3), vx: rand(-15, 15), vy: -18, life: 0.4, max: 0.4, color: 'rgba(214,178,95,.8)', size: rand(2, 4) });
        if (d < 86 && c.cd <= 0 && !hidden) { c.state = 'emerge'; c.t = 0.55; sfx('charge'); }
        break;
      case 'emerge':
        c.t -= dt; c.dx = dx; c.dy = dy;
        if (c.t <= 0) {
          const a = Math.atan2(dy, dx);
          for (let i = -1; i <= 1; i++) fireShot(c.x, c.y - 10, Math.cos(a + i * 0.32), Math.sin(a + i * 0.32), 195, 'thorn');
          sfx('spark'); burst(c.x, c.y, '#d6b25f', 10, 90); c.state = 'out'; c.t = 1.7;
        }
        break;
      case 'out': c.t -= dt; if (c.t <= 0) { c.state = 'burrow'; c.cd = 1.2; burst(c.x, c.y, '#d6b25f', 8, 70); } break;
    }
  },
  queen(c, dt, d, dx, dy, hidden) {
    const p2 = c.hp < c.maxHp * 0.5, ax = 30.5 * TILE, ay = 100.5 * TILE;
    const ring = (n) => { const off = rand(TAU); for (let i = 0; i < n; i++) fireShot(c.x, c.y - 10, Math.cos(off + (i / n) * TAU), Math.sin(off + (i / n) * TAU), 165, 'thorn'); };
    const volley = () => { const a = Math.atan2(dy, dx); for (let i = -2; i <= 2; i++) fireShot(c.x, c.y - 12, Math.cos(a + i * 0.24), Math.sin(a + i * 0.24), 215, 'thorn'); sfx('spark'); };
    if ((hidden || dist(P.x, P.y, ax, ay) > 15 * TILE) && c.state !== 'home') c.state = 'home';
    switch (c.state) {
      case 'home':
        stepTo(c, ax, ay + 90, 90, dt); c.hp = Math.min(c.maxHp, c.hp + 8 * dt);
        if (!hidden && dist(P.x, P.y, ax, ay) < 9 * TILE) { c.state = 'burrow'; c.t = 2; }
        break;
      case 'intro': c.t -= dt; if (c.t <= 0) { c.state = 'out'; c.t = 1.6; c.fired = 1; } break;
      case 'burrow':
        c.t -= dt;
        if (d > 50) stepTo(c, P.x, P.y, p2 ? 185 : 150, dt);
        parts.push({ x: c.x + rand(-16, 16), y: c.y + rand(-6, 6), vx: rand(-20, 20), vy: -22, life: 0.45, max: 0.45, color: 'rgba(214,178,95,.85)', size: rand(3, 6) });
        if (d < 80 || c.t <= 0) { c.state = 'emerge'; c.t = 0.65; sfx('charge'); }
        break;
      case 'emerge':
        c.t -= dt;
        if (c.t <= 0) {
          sfx('snap'); shake(6); burst(c.x, c.y, '#d6b25f', 24, 150, 4);
          if (dist(c.x, c.y, P.x, P.y) < 92) hurtPlayer(dmgOf(c), c.x, c.y);
          ring(p2 ? 18 : 14); c.state = 'out'; c.t = p2 ? 1.5 : 1.8; c.fired = 0; c.sw = 0;
          if (p2 && !c.called) { c.called = 1; sfx('roar'); for (let i = 0; i < 2; i++) { const k = makeCreature('skitter', c.x + (i ? 90 : -90), c.y + 40); k.seen = true; k.pack = 1; creatures.push(k); } }
        }
        break;
      case 'out':
        c.t -= dt; c.dx = dx; c.dy = dy;
        if (c.fired === 0 && c.t < 1.2) { c.fired = 1; volley(); }
        if (p2 && c.fired === 1 && c.t < 0.55) { c.fired = 2; volley(); }
        // stand next to her too long and the tail comes round
        if (c.sw >= 0 && d < c.r + 44) { c.sw += dt; if (c.sw > 0.6) { c.sw = -1; sfx('snap'); ringFx(c.x, c.y, c.r + 50, 'rgba(255,93,108,.8)', 0.3); if (hurtPlayer(dmgOf(c), c.x, c.y)) tipOnce('qtail', 'Her tail sweeps anyone who stays close. Hit once or twice, then dodge away.'); } }
        if (c.t <= 0) { c.state = 'burrow'; c.t = 2.6; burst(c.x, c.y, '#d6b25f', 16, 100, 4); }
        break;
    }
  },
  mossback(c, dt) {
    switch (c.state) {
      case 'idle': wander(c, dt, 18); break;
      case 'shell': c.t -= dt; c.moving = false; if (c.t <= 0) c.state = 'idle'; break;
      case 'called': if (stepTo(c, c.tx, c.ty, 60, dt)) { c.state = 'sit'; c.t = 45; c.hx = c.x; c.hy = c.y; } break;
      case 'sit': c.t -= dt; c.moving = false; if (c.t <= 0) c.state = 'idle'; break;
    }
  },
  briar(c, dt, d, dx, dy, hidden) {
    const p2 = c.hp < c.maxHp * 0.5, ax = 45.5 * TILE, ay = 19.5 * TILE;
    if ((hidden || dist(P.x, P.y, ax, ay) > 15 * TILE) && c.state !== 'home') { c.state = 'home'; }
    switch (c.state) {
      case 'home':
        stepTo(c, ax, ay + 86, 90, dt); c.hp = Math.min(c.maxHp, c.hp + 6 * dt);
        if (!hidden && dist(P.x, P.y, ax, ay) < 9 * TILE) { c.state = 'rest'; c.t = 0.8; }
        break;
      case 'intro': c.t -= dt; c.moving = false; if (c.t <= 0) { c.state = 'windup'; c.t = 0.9; sfx('charge'); } break;
      case 'windup':
        c.dx = dx; c.dy = dy; c.t -= dt; c.moving = false;
        if (c.t <= 0) { c.state = 'charge'; c.t = 0.95; }
        break;
      case 'charge': {
        const bx = c.x, by = c.y, want = (p2 ? 340 : 300) * dt;
        moveBody(c, c.dx * want, c.dy * want, c.r * 0.8);
        c.t -= dt; c.moving = true;
        parts.push({ x: c.x + rand(-8, 8), y: c.y, vx: rand(-20, 20), vy: -10, life: 0.35, max: 0.35, color: 'rgba(255,255,255,.5)', size: 5 });
        if (touching(c)) hurtPlayer(dmgOf(c), c.x, c.y);
        if (dist(bx, by, c.x, c.y) < want * 0.45) { c.state = 'dizzy'; c.t = 1.7; sfx('bonk'); shake(6); burst(c.x, c.y - 14, '#ffe27a', 10, 90); }
        else if (c.t <= 0) {
          if (c.combo > 0) { c.combo--; c.state = 'windup'; c.t = 0.5; sfx('charge'); }
          else { c.state = 'burstWind'; c.t = 0.85; sfx('charge'); }
        }
        break; }
      case 'dizzy': c.t -= dt; c.moving = false; if (c.t <= 0) { c.state = 'burstWind'; c.t = 0.85; sfx('charge'); } break;
      case 'burstWind':
        c.t -= dt; c.moving = false;
        if (c.t <= 0) {
          const n = p2 ? 14 : 10, off = rand(TAU);
          for (let i = 0; i < n; i++) fireShot(c.x, c.y - 8, Math.cos(off + (i / n) * TAU), Math.sin(off + (i / n) * TAU), 170, 'thorn');
          sfx('snap'); shake(4); ringFx(c.x, c.y - 8, 70, 'rgba(185,140,255,.8)', 0.35);
          c.state = 'rest'; c.t = p2 ? 0.8 : 1.1;
        }
        break;
      case 'rest': c.t -= dt; c.moving = false; if (c.t <= 0) { c.state = 'windup'; c.t = p2 ? 0.7 : 0.85; c.combo = p2 ? 1 : 0; sfx('charge'); } break;
    }
  },
};

function updateCreatures(dt) {
  const hidden = playerHidden();
  for (const c of creatures) {
    if (c.dead) continue;
    const ddx = P.x - c.x, ddy = P.y - c.y, d = Math.hypot(ddx, ddy) || 1;
    if (d > 760 && c.type !== 'briar' && c.state !== 'called') continue; // far creatures sleep
    if (worldApart(c)) continue; // on the other side of a border
    if (labApart(c)) continue; // in a labyrinth, what is behind a wall in another room cannot see or reach you
    c.anim += dt; c.flash = Math.max(0, c.flash - dt);
    if (Math.abs(c.kx) + Math.abs(c.ky) > 4) { moveBody(c, c.kx * dt, c.ky * dt, c.r * 0.8, CREATURES[c.type].fly); c.kx *= Math.pow(0.001, dt); c.ky *= Math.pow(0.001, dt); }
    curC = c;
    (ATK[c.type] ? atkBrain : AI[CREATURES[c.type].ai || c.type])(c, dt, d, ddx / d, ddy / d, hidden); // signature attacks live in play_attacks.js
    // creatures never enter the camp
    const cd = dist(c.x, c.y, (CAMP.x + 0.5) * TILE, (CAMP.y + 0.5) * TILE), lim = (CAMP.safe - 1) * TILE;
    if (cd < lim && c.type !== 'hen') { c.x += ((c.x - (CAMP.x + 0.5) * TILE) / cd) * (lim - cd); c.y += ((c.y - (CAMP.y + 0.5) * TILE) / cd) * (lim - cd); }
    if (!c.seen && d < 190 && !CREATURES[c.type].minor && !(kindOf(c) === 'mimic' && !c.awake)) { c.seen = true; noteCreature(c.type, 'seen'); firstSight(c); }
  }
  creatures = creatures.filter((c) => !c.dead);
  Game.boss = creatures.find((c) => CREATURES[c.type].boss && c.seen && dist(c.x, c.y, P.x, P.y) < (c === Game.boss ? 400 : c.y > OVER_H * TILE ? 520 : 270) && (c.y > OVER_H * TILE) === (P.y > OVER_H * TILE) && (!String(c.guard || '').startsWith('cave') || c.guard === S.cave) && !labApart(c) && !worldApart(c)) || null; // only a boss you have actually met, not one behind rock in the next cave
}
function firstSight(c) {
  if (c.rare) { tipOnce('rare' + S.daily.date, 'An Elder: the oldest and toughest of its kind. Beat it for a crystal shard.'); return; }
  sagaSight(c);
  if (c.type === 'hog') tipOnce('hog', 'A Spine Boar. When it shakes, it is about to charge. Dodge, then hit it.');
  if (c.type === 'wisp') tipOnce('wisp', 'A Spark Moth. It puffs up before it spits a spark. You can hit sparks away.');
  if (c.type === 'snapper') tipOnce('snapper', 'Bubbles in the water mean a Marsh Snapper. You cannot hurt it until it comes up.');
  if (c.type === 'tumble') tipOnce('tumble', 'A Tumble Thorn. It never stops rolling. Hit it to knock it back.');
  if (c.type === 'skitter') tipOnce('skitter', 'That moving dust pile is a Dune Scorpion. Dodge its stingers when it pops up, then hit it.');
  if (c.type === 'snapjaw') tipOnce('snapjaw', 'Old Snapjaw. Its bite ring is much bigger, and it sprays water when it snaps.');
  if (c.type === 'wolf') tipOnce('wolf', 'A Frost Wolf. It circles, crouches, then leaps. Dodge sideways when it crouches.');
  if (c.type === 'lurker') tipOnce('lurker', 'A Hedge Lurker. It only moves while you are not facing it. Turn and face it, and it freezes.');
  if (c.type === 'creeper') tipOnce('creeper', 'A Thorn Creeper. It is rooted in place and spits thorns. Duck round a corner, or close in and cut it.');
  if (c.type === 'bat') tipOnce('bat', 'A Glow Bat. It dives in a straight line. Step aside, then hit it while it hovers.');
  if (c.type === 'toad') tipOnce('toad', 'A Bog Toad. It leaps to where you stand. Step out of the ring, then hit it.');
  if (c.type === 'slimemom') tipOnce('slimemom', 'The Slime Mother jumps to wherever you stand. Keep moving and get out of the ring.');
  if (c.type === 'slime') tipOnce('slime', 'A Split Slime. Each one you cut becomes two smaller ones.');
  if (kindOf(c) === 'mimic') tipOnce('mimic', 'A Mimic! Not every chest down here is a chest.');
  if (c.type === 'mossback') tipOnce('mossback', 'A Moss Turtle. Friendly, slow and very heavy.');
}

function updateShots(dt) {
  for (const s of shots) {
    if (s.friendly) { // the player's arrows
      sagaArrow(s, dt);
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0 || arrowBlocked(s.x, s.y)) { s.dead = true; burst(s.x, s.y, '#dfe7ee', 3, 40); continue; }
      for (const p of W.props) if (p.kind === 'icicle' && !p.gone && dist(s.x, s.y, p.x, p.y - 22) < 18) {
        p.gone = true; s.dead = true; sfx('kill'); shake(4); burst(p.x, p.y - 20, '#eafafc', 22, 150, 4);
        for (const c of creatures) if (c.type === 'alpha' && dist(c.x, c.y, p.x, p.y) < 120) { c.state = 'dizzy'; c.t = 3.4; c.hp -= 6; floatText('Stunned!', c.x, c.y - 60, '#ffe27a'); if (c.hp <= 0) killCreature(c); }
      }
      if (!s.dead) for (const c of creatures) if (!c.dead && !CREATURES[c.type].passive && vulnerable(c) && dist(s.x, s.y, c.x, c.y - 6) < c.r + 5) { damageCreature(c, S.p.atk, s.vx / 430, s.vy / 430); s.dead = true; break; }
      continue;
    }
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.life <= 0) s.dead = true;
    else if (s.kind !== 'spark' && (s.air ? arrowBlocked(s.x, s.y) : pointSolid(s.x, s.y))) { s.dead = true; burst(s.x, s.y, s.col || '#6b4a6b', 3, 40); }
    else if (groundAtPx(s.x, s.y) === G.CLIFF) s.dead = true;
    else if (dist(s.x, s.y, P.x, P.y - 6) < s.r + P.r - 2 && hurtPlayer(s.dmg || 1, s.x - s.vx * 0.1, s.y - s.vy * 0.1)) { s.dead = true; if (s.onHit) s.onHit(s); }
  }
  shots = shots.filter((s) => !s.dead);
}

function updateDrops(dt) {
  for (const d of drops) {
    d.t += dt;
    const pd = dist(d.x, d.y, P.x, P.y);
    if (d.t > 0.35 && pd < 70) { d.vx += ((P.x - d.x) / pd) * 900 * dt; d.vy += ((P.y - d.y) / pd) * 900 * dt; }
    d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= Math.pow(0.02, dt); d.vy *= Math.pow(0.02, dt);
    if (d.t > 0.25 && pd < 18) {
      d.dead = true; sfx('pick');
      if (d.type === 'heart') { S.p.hp = Math.min(S.p.maxHp, S.p.hp + 1); floatText('+1', P.x, P.y - 28, '#ff8a96'); refreshHUD(); }
      else addItem(d.type, 1);
    }
    if (d.t > 40) d.dead = true;
  }
  drops = drops.filter((d) => !d.dead);
  for (const p of W.pickups) {
    if (S.taken[p.id] || dist(p.x, p.y, P.x, P.y) > 20) continue;
    S.taken[p.id] = Date.now(); sfx('pick'); addItem(p.type, p.type === 'arrows' ? 3 : 2); burst(p.x, p.y - 6, ITEMS[p.type].color, 8, 70);
  }
}

function updateFx(dt) {
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.05, dt); p.vy *= Math.pow(0.05, dt); p.life -= dt; }
  parts = parts.filter((p) => p.life > 0);
  if (parts.length > 500) parts.splice(0, parts.length - 500);
  for (const t of texts) t.t += dt;
  texts = texts.filter((t) => t.t < 0.9);
  for (const r of rings) r.t += dt;
  rings = rings.filter((r) => r.t < r.life);
  for (const b of W.blocks) { b.ox *= Math.pow(0.00001, dt); b.oy *= Math.pow(0.00001, dt); }
}
