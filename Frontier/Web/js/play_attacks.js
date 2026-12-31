'use strict';
/* play_attacks.js: one signature attack for every ordinary creature, and the art for everything they throw.

   HOW IT WORKS
   ATK[type] describes a creature's attack; atkBrain() runs it as a small state machine:
     idle -> windup -> strike -> recover -> idle
   Bosses are not in ATK and keep their own brains.

   FIELDS ON THE CREATURE, for whoever draws its body:
     e.atk      'idle' | 'windup' | 'strike' | 'recover'
     e.atkT     0..1, how far through that phase it is
     e.atkName  name of the attack ('charge', 'tongue', 'tail', ...)
     e.atkA     angle it is aiming at, in radians (locks during the wind-up; e.dx, e.dy are the same direction)
     e.combo    which blow of a combo this is (0, 1, 2) for thornling and talon
     e.air      height off the ground in px while leaping
     e.fade     0..1, how invisible it is (wraith only; applied here, do not apply it again)
   e.state still holds the older pose names (windup, swell, rise, emerge, crouch, charge, lunge, dizzy...), so existing art keeps working. */

const ATK = {};
const Atk = { haz: [], st: { slow: 0, k: 1, stun: 0, poison: 0, pt: 0 }, held: null };

/** Runs a creature that has an entry in ATK. */
function atkBrain(c, dt, d, dx, dy, hidden) {
  const A = ATK[c.type], prev = c.atk || 'idle';
  if (c.kinB === undefined) { c.kinB = 1; c.atk = 'idle'; c.atkT = 0; c.atkName = A.name; c.atkA = Math.atan2(dy, dx); if (c.combo === undefined) c.combo = 0; }
  if (prev === 'windup' && c.state === 'recover') atkPhase(c, 'recover', 'recover', 0.5); // a hit broke the wind-up (Spine Boar)
  if (prev === 'idle' && c.state === 'gasp') atkPhase(c, 'recover', 'gasp', c.t);          // the whistle brought a snapper up
  if (c.atk !== 'idle') {
    c.t -= dt; c.atkT = clamp(1 - c.t / c.atkD, 0, 1); c.moving = false;
    if (c.atk === 'windup') {
      if (c.atkT < (A.lock || 0.65)) atkAim(c, dx, dy);
      if (A.wind) A.wind(c, dt, d, dx, dy);
      if (c.atk === 'windup' && c.t <= 0) { atkPhase(c, 'strike', A.ss || 'strike', A.sT ? A.sT(c) : A.s || 0.15); if (A.fire) A.fire(c, d, dx, dy); }
    } else if (c.atk === 'strike') {
      let r = A.strike ? A.strike(c, dt, d, dx, dy) : null;
      if (!r && c.t <= 0) r = (A.land && A.land(c, d, dx, dy)) || {};
      if (r) {
        c.air = 0;
        if (r.again) { c.combo++; atkPhase(c, 'windup', A.ws || 'windup', r.again); c.tx = P.x; c.ty = P.y; sfx('charge'); }
        else atkPhase(c, 'recover', r.st || A.rs || 'recover', r.t || A.r || 0.8);
      }
    } else { if (A.rest) A.rest(c, dt, d, dx, dy); if (c.t <= 0) atkIdle(c); }
    return;
  }
  c.cd -= dt;
  if (!hidden && c.cd <= 0 && d < A.range && d > (A.min || 0) && (!A.can || A.can(c, d, dx, dy)) && atkSees(c, A.melee)) return atkStart(c, dx, dy);
  A.move(c, dt, d, dx, dy, hidden);
}
function atkPhase(c, atk, state, t) { c.atk = atk; c.state = state; c.t = c.atkD = t; c.atkT = 0; }
function atkIdle(c) { const A = ATK[c.type]; c.atk = 'idle'; c.atkT = 0; c.state = A.is || 'idle'; c.cd = rand(A.cd[0], A.cd[1]) * (c.rare ? 0.8 : 1); c.combo = 0; if (A.post) A.post(c); }
function atkAim(c, dx, dy) { if (!ATK[c.type].ownAim) { c.dx = dx; c.dy = dy; c.atkA = Math.atan2(dy, dx); } c.tx = P.x; c.ty = P.y; }
function atkStart(c, dx, dy) { const A = ATK[c.type]; c.combo = 0; c.wake = 1; atkPhase(c, 'windup', A.ws || 'windup', A.w); atkAim(c, dx, dy); c.sx = c.x; c.sy = c.y; sfx('charge'); if (A.start) A.start(c, dx, dy); }

// ---------- What can reach what ----------
/** Things that stop anything thrown or crawling: rock, walls, hedges, gates. Water and gaps do not. */
function atkWall(x, y) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (!inMap(tx, ty)) return true;
  const g = W.ground[ti(tx, ty)], o = W.obj[ti(tx, ty)];
  return g === G.CLIFF || g === G.ROCK || g === G.LWALL || o === O.WALL || o === O.HEDGE || o === O.GATE || o === O.BRAMBLE || !!blockAt(tx, ty);
}
const atkTop = (x, y) => (y < OVER_H * TILE || y >= MT.zy * TILE ? lvOf(Math.floor(x / TILE), Math.floor(y / TILE)) + (faceAt(Math.floor(x / TILE), Math.floor(y / TILE)) ? 1 : 0) : 0);
/** How far a straight line gets from (x, y) before rock or higher ground stops it. */
function atkRay(x, y, a, max) {
  const top = atkTop(x, y), cx = Math.cos(a), cy = Math.sin(a);
  for (let r = 8; r < max; r += 6) if (atkWall(x + cx * r, y + cy * r) || atkTop(x + cx * r, y + cy * r) > top) return Math.max(6, r - 6);
  return max;
}
function atkSees(c, melee) {
  if (melee && !lvCanHit(c.x, c.y, P.x, P.y)) return false;
  const d = dist(c.x, c.y, P.x, P.y);
  return atkRay(c.x, c.y, Math.atan2(P.y - c.y, P.x - c.x), d) >= d - 14;
}
/** Hurt the player with something that came from (ox, oy). Goes through hurtPlayer, so height rules, armor and dodging all apply. */
function atkHit(dmg, ox, oy, o = {}) {
  if (playerHidden() || (o.melee && !lvCanHit(ox, oy, P.x, P.y)) || !hurtPlayer(dmg, ox, oy)) return false;
  if (o.kb !== undefined) { P.kx = Math.cos(o.ka) * o.kb; P.ky = Math.sin(o.ka) * o.kb; }
  if (o.slow) atkSlow(o.slow, o.k); if (o.stun) atkStun(o.stun); if (o.poison) atkPoison(o.poison);
  return true;
}
function atkSlow(t, k = 0.55) { Atk.st.slow = Math.max(Atk.st.slow, t); Atk.st.k = k; }
function atkStun(t) { Atk.st.stun = Math.max(Atk.st.stun, Math.min(0.5, t)); floatText('shocked', P.x, P.y - 44, '#fff6a0'); }
function atkPoison(n) { if (Atk.st.poison < n) { if (!Atk.st.poison) { Atk.st.pt = 1.1; floatText('poisoned', P.x, P.y - 44, '#a5e05a'); } Atk.st.poison = n; } }
/** Move a creature. Fliers may cross water and gaps but not dungeon walls. True if something stopped it. */
function atkMove(c, dx, dy) {
  const fly = !!CREATURES[c.type].fly, ox = c.x, oy = c.y;
  moveBody(c, dx, dy, c.r * 0.8, fly);
  if (fly && atkWall(c.x, c.y)) { c.x = ox; c.y = oy; }
  c.moving = true;
  return dist(ox, oy, c.x, c.y) < Math.hypot(dx, dy) * 0.45;
}
/** Roll in a straight line and bounce off whatever is in the way. */
function atkRoll(c, sp, dt) {
  const ox = c.x, oy = c.y, wx = c.vx * sp * dt, wy = c.vy * sp * dt;
  atkMove(c, wx, wy);
  let hit = false;
  if (Math.abs(wx) > 0.4 && Math.abs(c.x - ox) < Math.abs(wx) * 0.4) { c.vx = -c.vx; hit = true; }
  if (Math.abs(wy) > 0.4 && Math.abs(c.y - oy) < Math.abs(wy) * 0.4) { c.vy = -c.vy; hit = true; }
  c.dx = c.vx; c.dy = c.vy; c.atkA = Math.atan2(c.vy, c.vx); c.spin = (c.spin || 0) + sp * dt * 0.08 * (c.vx >= 0 ? 1 : -1);
  return hit;
}
function atkSeg(px, py, ax, ay, bx, by) { const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = clamp(((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l, 0, 1); return dist(px, py, ax + (bx - ax) * t, ay + (by - ay) * t); }

// ---------- Things in flight and things left on the ground ----------
/** A straight or steered shot. Uses fireShot so the height rules and the sword that swats shots keep working. */
function atkShot(c, x, y, a, speed, art, o) { fireShot(x, y, Math.cos(a), Math.sin(a), speed, o && o.ghost ? 'spark' : 'atk'); const s = shots[shots.length - 1]; return Object.assign(s, { art, air: true, t: 0, seed: rand(9) }, o); }
/** Something thrown high. It can only hurt where it lands, and the ground shows where from the start. */
function atkLob(c, x, y, tx, ty, time, art, r, o = {}) { const h = Object.assign({ k: 'lob', x0: x, y0: y, x: tx, y: ty, t: 0, time, art, r, h: 60, dmg: dmgOf(c), ox: c.x, oy: c.y, seed: rand(9) }, o); Atk.haz.push(h); return h; }
/** A marked circle that something hits after `warn` seconds. */
function atkMark(c, x, y, warn, r, art, o = {}) { const h = Object.assign({ k: 'mark', x, y, t: 0, warn, r, art, dmg: dmgOf(c), ox: c.x, oy: c.y, seed: rand(9) }, o); Atk.haz.push(h); return h; }
function atkPuddle(x, y, r, life, kind) { if (!atkWall(x, y)) Atk.haz.push({ k: 'puddle', x, y, r, life, t: 0, kind, seed: Math.floor(rand(99)) }); }

function atkHazTick(h, dt) {
  h.t += dt;
  const pd = dist(h.x, h.y, P.x, P.y);
  switch (h.k) {
    case 'lob':
      if (h.t < h.time) return;
      h.dead = true;
      if (pd < h.r + 4) atkHit(h.dmg, h.ox, h.oy, Object.assign({ ka: Math.atan2(P.y - h.y, P.x - h.x), kb: 240 }, h.fx));
      if (h.onLand) h.onLand(h);
      return;
    case 'mark':
      if (h.src && h.src.dead && h.t < h.warn) { h.dead = true; return; } // whoever was about to do this is gone
      if (!h.done && h.t >= h.warn) { h.done = 1; if (h.boom) h.boom(h); if (pd < h.r + 4) atkHit(h.dmg, h.ox, h.oy, Object.assign({ ka: Math.atan2(P.y - h.y, P.x - h.x), kb: 220 }, h.fx)); }
      if (h.t > h.warn + (h.stay || 0.35)) h.dead = true;
      return;
    case 'puddle':
      if (h.t > h.life) h.dead = true;
      else if (h.t > 0.15 && pd < h.r && P.iframes <= 0) { if (h.kind === 'poison') { if (!playerHidden() && P.inv <= 0) atkPoison(1); } else { atkSlow(0.25, 0.6); Atk.st.goo = 0.3; } }
      return;
    case 'wave': { // a ring running outward: roll through it or be out of reach
      const r0 = h.r; h.r += h.speed * dt;
      if (!h.hit && pd > r0 - 9 && pd < h.r + 7 && atkRay(h.x, h.y, Math.atan2(P.y - h.y, P.x - h.x), pd) >= pd - 14 && atkHit(h.dmg, h.x, h.y, { melee: 1 })) h.hit = 1;
      if (h.r > h.max) h.dead = true;
      return; }
    case 'cloud':
      h.x += h.vx * dt; h.y += h.vy * dt; h.vx *= Math.pow(0.45, dt); h.vy *= Math.pow(0.45, dt); h.r = lerp(12, 30, Math.min(1, h.t / 0.9));
      if (atkWall(h.x, h.y) || atkTop(h.x, h.y) > h.top) { h.x -= h.vx * dt; h.y -= h.vy * dt; h.vx = h.vy = 0; }
      if (h.t > h.life) h.dead = true;
      else if (h.t < h.life - 0.4 && pd < h.r && atkHit(h.dmg, h.ox, h.oy, { poison: 1, kb: 90, ka: Math.atan2(P.y - h.y, P.x - h.x) })) h.t = Math.max(h.t, h.life - 0.5);
      return;
    case 'mound': { // a root tunnelling toward you
      if (h.src.dead) { h.dead = true; return; }
      h.a += clamp(angDiff(Math.atan2(P.y - h.y, P.x - h.x), h.a), -2.2 * dt, 2.2 * dt);
      const nx = h.x + Math.cos(h.a) * 125 * dt, ny = h.y + Math.sin(h.a) * 125 * dt, stop = atkWall(nx, ny) || atkTop(nx, ny) !== h.top;
      if (!stop) { h.x = nx; h.y = ny; h.trail.push(nx, ny); if (h.trail.length > 44) h.trail.splice(0, 2); if (Math.random() < 0.4) parts.push({ x: nx + rand(-6, 6), y: ny, vx: rand(-20, 20), vy: -22, life: 0.35, max: 0.35, color: '#7a5a3c', size: rand(1.5, 3) }); }
      if (stop || pd < 12 || h.t > 1.6) { h.dead = true; sfx('snap'); atkMark(h.src, h.x, h.y, 0.34, 22, 'roots', { dmg: h.dmg, src: h.src, stay: 0.7, fx: { slow: 0.9, k: 0.35, kb: 60 }, boom: (m) => { sfx('cut'); burst(m.x, m.y, '#7a5a3c', 10, 100); } }); }
      return; }
  }
}
function atkTick(dt) {
  for (const h of Atk.haz) if (dist(h.x, h.y, P.x, P.y) > 800) h.dead = true; else atkHazTick(h, dt);
  Atk.haz = Atk.haz.filter((h) => !h.dead);
  const st = Atk.st;
  st.slow = Math.max(0, st.slow - dt); st.stun = Math.max(0, st.stun - dt); st.goo = Math.max(0, (st.goo || 0) - dt);
  if (st.poison > 0 && !Game.dead && !Game.cine) {
    st.pt -= dt;
    if (Math.random() < dt * 7) parts.push({ x: P.x + rand(-7, 7), y: P.y - rand(8, 28), vx: 0, vy: -26, life: 0.5, max: 0.5, color: '#a5e05a', size: rand(1.5, 3) });
    if (st.pt <= 0) { st.pt = 1.1; st.poison--; if (S.p.hp > 0.5) { S.p.hp = Math.max(0.5, S.p.hp - 0.5); floatText('-½', P.x, P.y - 32, '#a5e05a'); Game.redFlash = Math.max(Game.redFlash, 0.12); refreshHUD(); } } // poison hurts but never kills
  }
  if (st.slow > 0 && P.moving && Math.random() < dt * 9) parts.push({ x: P.x + rand(-7, 7), y: P.y, vx: 0, vy: -8, life: 0.4, max: 0.4, color: st.goo > 0 ? '#9be6cf' : 'rgba(200,235,255,.8)', size: 2 });
}

// ---------- How they move between attacks ----------
{
  const flyOf = (c) => !!CREATURES[c.type].fly;
  /** True (and wandering) while there is nobody to hunt. */
  const calm = (c, dt, d, hidden, sight, leash = 11, sp = 24) => {
    const far = dist(c.x, c.y, c.hx, c.hy) > leash * TILE;
    if (!hidden && d < sight && !(far && d > sight * 0.45)) return false;
    if (far) stepTo(c, c.hx, c.hy, sp * 2.2, dt, flyOf(c)); else wander(c, dt, sp, flyOf(c));
    return true;
  };
  const chase = (sp, stop, sight = 260, wsp) => (c, dt, d, dx, dy, hidden) => { if (calm(c, dt, d, hidden, sight, 11, wsp)) return; c.dx = dx; c.dy = dy; if (d > stop) { atkMove(c, dx * sp * dt, dy * sp * dt); } else c.moving = false; };
  const kite = (near, far, sp, sight = 260) => (c, dt, d, dx, dy, hidden) => {
    if (calm(c, dt, d, hidden, sight)) return;
    let vx, vy, s = sp;
    if (d < near) { vx = -dx; vy = -dy; s *= 1.25; } else if (d > far) { vx = dx; vy = dy; } else { vx = -dy * c.side; vy = dx * c.side; s *= 0.6; }
    if (atkMove(c, vx * s * dt, vy * s * dt) && Math.random() < 0.1) c.side *= -1;
    c.dx = dx; c.dy = dy;
  };
  /** Waits as part of the scenery until you are close. */
  const lie = (home) => (c, dt, d, dx, dy, hidden) => { c.moving = false; c.state = 'idle'; if (home && dist(c.x, c.y, c.hx, c.hy) > 40) atkMove(c, Math.sign(c.hx - c.x) * home * dt, Math.sign(c.hy - c.y) * home * dt); };
  const touch = (c, o) => touching(c) && atkHit(dmgOf(c), c.x, c.y, Object.assign({ melee: 1 }, o));
  const dust = (c, col = 'rgba(255,255,255,.5)', n = 0.5) => { if (Math.random() < n) parts.push({ x: c.x + rand(-6, 6), y: c.y, vx: rand(-20, 20), vy: -12, life: 0.35, max: 0.35, color: col, size: rand(2, 4.5) }); };
  const aimP = (c, y = 8) => Math.atan2(P.y - 6 - (c.y - y), P.x - c.x);
  const chill = (t) => ({ onHit: () => atkSlow(t) });

  // ---------- Ground markings ----------
  const RED = (a) => 'rgba(255,93,108,' + a + ')';
  const tRing = (g, x, y, r, k) => { circ(g, x, y, r, RED(0.13)); if (k !== undefined) circ(g, x, y, r * clamp(k, 0, 1), RED(0.24)); g.strokeStyle = RED(0.85); g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
  const tLane = (g, x, y, a, len, w, k, fade = 1) => { // a lane that fills up, with arrows running along it
    g.save(); g.translate(x, y); g.rotate(a);
    const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, RED(0.34)); gr.addColorStop(1, RED(fade ? 0.04 : 0.24));
    g.fillStyle = gr; g.beginPath(); g.roundRect(0, -w / 2, len, w, w / 2); g.fill();
    g.fillStyle = RED(0.22); g.beginPath(); g.roundRect(0, -w / 2, Math.max(w * 0.5, len * clamp(k, 0, 1)), w, w / 2); g.fill();
    g.strokeStyle = RED(0.75); g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const u = ((Game.time * 1.6 + i / 3) % 1) * len; g.globalAlpha = Math.sin((u / len) * Math.PI); g.beginPath(); g.moveTo(u - w * 0.18, -w * 0.28); g.lineTo(u + w * 0.12, 0); g.lineTo(u - w * 0.18, w * 0.28); g.stroke(); }
    g.restore();
  };
  const tSector = (g, x, y, a, half, r, k) => { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - half, a + half); g.closePath(); g.fillStyle = RED(0.14); g.fill(); g.strokeStyle = RED(0.8); g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * clamp(k, 0, 1), a - half, a + half); g.closePath(); g.fillStyle = RED(0.2); g.fill(); };
  const tPath = (g, pts, k) => { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; const go = () => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); }; g.strokeStyle = RED(0.16 + 0.16 * k); g.lineWidth = 22; go(); g.strokeStyle = RED(0.85); g.lineWidth = 2; g.setLineDash([7, 7]); g.lineDashOffset = -Game.time * 40; go(); g.restore(); };
  const wk = (e) => (e.atk === 'windup' ? e.atkT : 1);

  // ---------- Art: everything that is thrown ----------
  // Each is drawn around (0, 0), lit from the upper left. `a` is the direction of travel, `t` its age.
  const INK = '#2a2036';
  const spinArt = (fn, rate) => (g, a, t, s) => { g.rotate(t * rate + s); fn(g); };
  const dirArt = (fn) => (g, a, t, s) => { g.rotate(a); fn(g, t, s); };
  const ball = (g, r, dk, md, lt, hi) => { circ(g, 0, 0, r + 1.2, dk); circ(g, 0, 0, r, md); circ(g, -r * 0.2, -r * 0.22, r * 0.72, lt); ell(g, -r * 0.38, -r * 0.42, r * 0.3, r * 0.2, hi, -0.7); };
  const rockArt = (dk, md, lt, r) => (g) => { poly(g, [-r, 1, -r * 0.7, -r * 0.8, r * 0.1, -r, r * 0.9, -r * 0.4, r, r * 0.4, r * 0.3, r, -r * 0.6, r * 0.8], dk); poly(g, [-r * 0.8, 0, -r * 0.55, -r * 0.65, r * 0.1, -r * 0.82, r * 0.3, -r * 0.1, -r * 0.3, r * 0.4], md); poly(g, [-r * 0.6, -r * 0.2, -r * 0.45, -r * 0.6, r * 0.05, -r * 0.72, -r * 0.1, -r * 0.25], lt); };
  const spike = (dk, md, lt, l, w) => (g) => { poly(g, [-l * 0.8, 0, -l * 0.45, -w, l, 0, -l * 0.45, w], dk); poly(g, [-l * 0.6, 0, -l * 0.35, -w * 0.62, l * 0.75, 0, -l * 0.35, w * 0.4], md); poly(g, [-l * 0.35, -w * 0.5, l * 0.6, -0.4, -l * 0.3, -w * 0.12], lt); };
  const ART = {
    spark(g, a, t) { g.drawImage(Spr.glow, -20, -20, 40, 40); for (let i = 0; i < 4; i++) { const q = t * 5 + i * 1.57; line(g, Math.cos(q) * 4, Math.sin(q) * 4, Math.cos(q) * (9 + Math.sin(t * 30 + i) * 2), Math.sin(q) * (9 + Math.sin(t * 30 + i) * 2), '#ffd84a', 2); } circ(g, 0, 0, 6, '#ffc638'); circ(g, -0.8, -0.8, 4.2, '#ffef9e'); circ(g, -1.4, -1.4, 2, '#ffffff'); },
    glob(g, a, t) { const w = Math.sin(t * 16) * 0.12; g.scale(1 + w, 1 - w); ball(g, 8, '#2f5a26', '#6aa834', '#a5e05a', '#f1ffd0'); circ(g, 3, 3, 1.6, '#4d8a2c'); circ(g, 7, 7 + (t * 30 % 6), 1.8, '#8bcf46'); },
    goo(g, a, t) { ball(g, 6, '#2f7a68', '#5fb9a0', '#9be6cf', '#ffffff'); },
    bone: spinArt((g) => { for (const [o, col, w] of [[0.9, '#5a4a52', 6], [0, '#cfc7ae', 4.4], [-0.7, '#fbf7e6', 2.4]]) line(g, -7, o, 7, o, col, w); for (const s of [-1, 1]) for (const q of [-1, 1]) { circ(g, s * 9, q * 3 + 0.6, 4, '#5a4a52'); circ(g, s * 9, q * 3, 3.3, '#e4dcc4'); circ(g, s * 9 - 0.8, q * 3 - 0.9, 1.7, '#fffdf0'); } }, 15),
    coin(g, a, t, s) { const w = Math.abs(Math.cos(t * 14 + s)) * 0.85 + 0.15; g.scale(w, 1); circ(g, 0.6, 0.6, 6.6, '#7a4a18'); circ(g, 0, 0, 6, '#e0a02c'); circ(g, -0.6, -0.6, 4.6, '#ffd65a'); rrect(g, -1.2, -2.8, 2.4, 5.6, 1, '#b97a1e'); ell(g, -2.4, -2.8, 1.6, 1, '#fff6c9', -0.7); },
    cannon(g) { ball(g, 8, '#14161f', '#363b4c', '#5b637a', '#dbe4f2'); },
    brass(g, a, t) { ball(g, 10, '#5a3512', '#b97a28', '#e8b24a', '#fff1b8'); g.save(); g.rotate(a + t * 9); g.strokeStyle = 'rgba(90,53,18,.65)'; g.lineWidth = 1.5; for (const q of [-4, 0, 4]) { g.beginPath(); g.ellipse(0, 0, Math.abs(q) + 1.5, 9.4, 0, 0, TAU); g.stroke(); } g.restore(); ell(g, -4, -4.6, 3, 1.8, '#fff8d8', -0.7); },
    spine: dirArt(spike('#2b1a3a', '#6b4a86', '#cbb0ea', 11, 3.2)),
    thorn: dirArt((g) => { spike('#3a2442', '#8a4a72', '#f2a0c0', 11, 4.4)(g); ell(g, -7, 0, 3, 3.6, '#3f6f3a'); ell(g, -7.6, -1, 1.7, 1.8, '#7fae52'); }),
    stinger: dirArt((g) => { circ(g, -5, 0, 4.6, '#6a3216'); circ(g, -5.8, -1, 3.2, '#d98a4a'); spike('#4a1d3a', '#a8457a', '#f5b2d6', 11, 3.4)(g); }),
    shard: dirArt(spike('#3d6f9e', '#86c9ea', '#f4fdff', 12, 4)),
    glass: dirArt(spike('#3f8f92', '#8fdcd6', '#f2fffd', 11, 4.6)),
    dark: dirArt((g, t) => { for (let i = 3; i > 0; i--) circ(g, -i * 5, Math.sin(t * 20 + i) * 2, 6 - i, 'rgba(150,80,230,' + (0.5 - i * 0.12) + ')'); circ(g, 0, 0, 7.5, '#2a1044'); circ(g, -0.5, -0.5, 5.4, '#8a3fe0'); circ(g, -1.4, -1.4, 2.8, '#f0d8ff'); }),
    feather: dirArt((g, t) => { g.rotate(Math.sin(t * 12) * 0.12); poly(g, [-11, 0, -5, -5, 8, -3.4, 13, 0, 7, 3.6, -6, 4.4], '#3c4690'); poly(g, [-9, -0.5, -4, -3.8, 8, -2.4, 12, 0], '#aab6ff'); line(g, -13, 0, 10, 0, '#eef2ff', 1.1); line(g, -3, 4, -1, 0.6, '#262e66', 1); line(g, 2, 3.6, 4, 0.6, '#262e66', 1); }),
    stone: spinArt(rockArt('#4d4873', '#9792b8', '#dcd9ea', 7.5), 7),
    snow(g, a, t) { ball(g, 8.5, '#7f9cc4', '#c9dcf0', '#f2f8ff', '#ffffff'); circ(g, 3, 2, 1.6, '#a9c2de'); circ(g, -2, 4, 1.2, '#a9c2de'); },
    boulder(g, a, t) { for (let i = 0; i < 3; i++) circ(g, -Math.cos(a) * (9 + i * 5) + Math.sin(t * 17 + i * 2) * 3, -Math.sin(a) * (9 + i * 5) + 5, 5 - i, 'rgba(255,255,255,' + (0.7 - i * 0.18) + ')'); ball(g, 11, '#6f8fbd', '#bcd2ea', '#eef6ff', '#ffffff'); g.rotate(t * 9); g.strokeStyle = 'rgba(111,143,189,.55)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 6, 0.3, 2); g.stroke(); g.beginPath(); g.arc(1, 1, 8.4, 3.4, 4.8); g.stroke(); },
    water(g, a, t) { const w = Math.sin(t * 18) * 0.1; g.scale(1 + w, 1 - w); ball(g, 7.4, '#1f6283', '#4fb0c4', '#9fe0e6', '#ffffff'); },
    bubble(g, a, t) { const w = Math.sin(t * 7) * 0.08; g.scale(1 + w, 1 - w); circ(g, 0, 0, 9, 'rgba(150,220,240,.28)'); g.strokeStyle = 'rgba(38,92,128,.8)'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 8.8, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(232,252,255,.95)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 8.4, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,170,215,.8)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 6, 0.2, 1.5); g.stroke(); ell(g, -3.2, -3.6, 2.6, 1.6, '#ffffff', -0.7); },
    blade(g, a, t) { g.rotate(t * 17); g.lineCap = 'round'; for (const [r, w, col] of [[11, 7, 'rgba(66,104,160,.55)'], [11, 4.6, '#bfe0f6'], [11.6, 2, '#ffffff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(-5, 0, r, -1.15, 1.15); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.4; g.beginPath(); g.arc(-5, 0, 16, -0.2, 1.5); g.stroke(); },
    pot: spinArt((g) => { ell(g, 1, 1, 9.4, 10.4, '#5a2c1c'); ell(g, 0, 0, 8.6, 9.6, '#b5714a'); ell(g, -2, -1.6, 5.6, 6.8, '#d99a6c'); g.fillStyle = '#7a4028'; g.fillRect(-8, -1, 16, 2.4); rrect(g, -4.6, -12.4, 9.2, 4.4, 1.6, '#8f5236'); rrect(g, -4.6, -12.4, 6, 1.6, 0.8, '#e6b189'); circ(g, -2.6, 4, 1.4, '#ffe27a'); circ(g, 2.6, 4, 1.4, '#ffe27a'); }, 7),
    sherd: spinArt((g) => { poly(g, [-6, 3, -3, -5, 5, -3, 4, 4], '#5a2c1c'); poly(g, [-4.4, 1.8, -2.4, -3.8, 3.6, -2.2, 2, 1.6], '#cf8a5c'); poly(g, [-3, -1, -2, -3.4, 2.6, -2, 0, -0.6], '#f0bd94'); }, 13),
    mini(g, a, t) { g.rotate(t * 24); poly(g, [-9, 0, -2, -2.6, 0, -9, 2, -2.6, 9, 0, 2, 2.6, 0, 9, -2, 2.6], '#ffd84a'); circ(g, 0, 0, 4, '#fffbd0'); },
    harp: dirArt((g) => { line(g, -14, 0.8, 5, 0.8, '#4a2f22', 3.4); line(g, -14, 0, 5, 0, '#b98a5a', 1.8); poly(g, [3, -5, 16, 0, 3, 5, 6, 0], '#4c5668'); poly(g, [4.4, -3.4, 14, -0.2, 6.6, -0.2], '#eef4fa'); }),
    icicle(g) { poly(g, [-5.5, -14, 5.5, -14, 1, 9, -0.6, 9], '#3d6f9e'); poly(g, [-4.4, -14, 2, -14, -0.2, 6], '#9fd8f2'); poly(g, [-3.6, -14, -1, -14, -1, -1], '#ffffff'); ell(g, 0, -14, 5.5, 2, '#dff4ff'); },
  };
  const BOSS_ART = { queen: 'stinger', crabking: 'stone', captain: 'harp', admiral: 'harp', colossus: 'glass', tyrant: 'feather', vane: 'dark' };
  const drawArt = (g, name, x, y, a, t, s) => { g.save(); g.translate(x, y); (ART[name] || ART.thorn)(g, a, t, s || 0); g.restore(); };
  const shotArt = (s) => s.art || BOSS_ART[s.by] || (s.kind === 'spark' ? 'spark' : s.kind === 'water' ? 'water' : 'thorn');

  // ---------- Art: marks, puddles and the rest of the ground ----------
  const PUD = { poison: ['#2f5a26', '#6aa834', '#a5e05a'], goo: ['#2f7a68', '#5fb9a0', '#a6ecd6'], frost: ['#7f9cc4', '#cfe4f6', '#ffffff'] };
  const hazUnder = (g, h) => {
    if (h.k === 'lob') { const k = h.t / h.time; if (h.next) h.next.forEach(([x, y]) => tRing(g, x, y, h.r)); tRing(g, h.x, h.y, h.r, k); ell(g, lerp(h.x0, h.x, k), lerp(h.y0, h.y, k), 5 + k * 5, 2.5 + k * 2.5, 'rgba(24,26,78,.4)'); }
    else if (h.k === 'mark') {
      if (!h.done) { tRing(g, h.x, h.y, h.r, h.t / h.warn); if (h.art === 'icicle') ell(g, h.x, h.y, 3 + 7 * h.t / h.warn, 1.5 + 3.5 * h.t / h.warn, 'rgba(24,26,78,.45)'); }
      else if (h.art === 'icicle' || h.art === 'bolt') { const k = 1 - (h.t - h.warn) / (h.stay || 0.35); ell(g, h.x, h.y, h.r * 0.8, h.r * 0.45, h.art === 'bolt' ? 'rgba(60,50,40,' + 0.5 * k + ')' : 'rgba(255,255,255,' + 0.6 * k + ')'); }
    } else if (h.k === 'puddle') {
      const q = PUD[h.kind], end = clamp((h.life - h.t) / 0.6, 0, 1), r = h.r * Math.min(1, h.t / 0.18 + 0.3) * (0.6 + 0.4 * end), t = Game.time;
      g.save(); g.globalAlpha = 0.9 * end; g.translate(h.x, h.y);
      const blob = (rr, col, ox, oy) => { const at = (i) => { const q2 = (i % 12) / 12 * TAU, w = rr * (0.9 + 0.13 * Math.sin((i % 12) * 2.4 + h.seed)); return [ox + Math.cos(q2) * w, oy + Math.sin(q2) * w * 0.68]; }; g.fillStyle = col; g.beginPath(); for (let i = 0; i < 12; i++) { const [px, py] = at(i), [nx, ny] = at(i + 1); if (!i) { const [lx, ly] = at(11); g.moveTo((lx + px) / 2, (ly + py) / 2); } g.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2); } g.closePath(); g.fill(); };
      for (let i = 0; i < 3; i++) { const q2 = h.seed + i * 2.2; ell(g, Math.cos(q2) * r * 1.12, Math.sin(q2) * r * 0.78 + 1, 3.4, 2.3, q[0]); ell(g, Math.cos(q2) * r * 1.12 - 0.4, Math.sin(q2) * r * 0.78, 2.6, 1.6, q[1]); }
      blob(r * 1.04, q[0], 0.6, 1.8); blob(r * 0.97, q[1], 0, 0); blob(r * 0.6, q[2], -r * 0.16, -r * 0.12); ell(g, -r * 0.34, -r * 0.24, r * 0.16, r * 0.07, 'rgba(255,255,255,.8)', -0.4);
      for (let i = 0; i < 4; i++) { const u = (t * 0.8 + i * 0.27 + h.seed) % 1, a = i * 1.9 + h.seed; g.globalAlpha = end * (1 - u); circ(g, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.36, 1 + u * 3, q[2]); circ(g, Math.cos(a) * r * 0.55 - 0.8, Math.sin(a) * r * 0.36 - 0.8, u * 1.2, '#fff'); }
      g.restore();
    } else if (h.k === 'wave') { const f = 1 - h.r / h.max; g.save(); g.lineCap = 'round'; for (const [o, w, col] of [[-5, 9, 'rgba(60,46,74,' + (0.25 + 0.3 * f) + ')'], [0, 6, 'rgba(214,190,150,' + (0.6 + 0.3 * f) + ')'], [2, 2.4, 'rgba(255,250,228,.95)']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(h.x, h.y, Math.max(1, h.r + o), 0, TAU); g.stroke(); } for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + h.seed, rr = h.r + Math.sin(i * 7 + h.t * 20) * 4; circ(g, h.x + Math.cos(a) * rr, h.y + Math.sin(a) * rr - 3, 2.6, i % 2 ? '#8a7256' : '#e6d3ae'); } g.restore(); }
    else if (h.k === 'mound') { const q = h.trail; for (let i = 0; i < q.length; i += 4) { const f = i / q.length; ell(g, q[i] + 1, q[i + 1] + 1.5, 4 + 4 * f, 2.6 + 2 * f, '#4a3527'); ell(g, q[i] - 0.5, q[i + 1] - 0.6, 3 + 3.4 * f, 1.8 + 1.6 * f, '#8d6a48'); } ell(g, h.x + 1, h.y + 2, 11, 6.5, '#4a3527'); ell(g, h.x - 0.5, h.y - 0.5, 9.4, 5.2, '#8d6a48'); ell(g, h.x - 3, h.y - 2, 4.4, 2, '#c09a6c'); poly(g, [h.x - 2, h.y - 3, h.x + 1, h.y - 11 - Math.sin(h.t * 20), h.x + 4, h.y - 2], '#3f7a4a'); }
  };
  const boltArt = (g, x, y, k, seed, w = 4) => { g.lineJoin = 'round'; g.lineCap = 'round'; const pts = []; for (let i = 0; i <= 7; i++) pts.push([x + (i === 7 ? 0 : (hash2(i, seed | 0, 3) - 0.5) * 34), y - 260 + i * (260 / 7)]); for (const [lw, col] of [[w * 3.4, 'rgba(120,150,255,' + 0.35 * k + ')'], [w * 1.6, 'rgba(255,240,140,' + k + ')'], [w * 0.7, 'rgba(255,255,255,' + k + ')']]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); } };
  const arcs = (g, x, y, r, n, t, col = '#fff6a0') => { g.lineJoin = 'round'; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.floor(t * 22) * 1.3; g.beginPath(); for (let k = 0; k <= 4; k++) { const b = a + k * 0.16, rr = r + (hash2(i * 7 + k, Math.floor(t * 22), 5) - 0.5) * 12; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(b) * rr, y + Math.sin(b) * rr); } g.strokeStyle = 'rgba(110,140,255,.7)'; g.lineWidth = 4.5; g.stroke(); g.strokeStyle = col; g.lineWidth = 1.8; g.stroke(); } };
  const spikesUp = (g, x, y, k, pal, n, sp) => { for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2, hh = (26 - Math.abs(o) * 7) * k, xx = x + o * sp, yy = y + 5 - Math.abs(o) * 2.4; poly(g, [xx - 5.5, yy, xx + o * 2.4, yy - hh, xx + 5.5, yy], pal[0]); poly(g, [xx - 4.4, yy, xx + o * 2.4, yy - hh, xx + 0.6, yy], pal[1]); poly(g, [xx - 3, yy, xx + o * 2.4, yy - hh, xx - 1.2, yy], pal[2]); } };
  const hazOver = (g, h) => {
    if (h.k === 'lob') { const k = h.t / h.time; drawArt(g, h.art, lerp(h.x0, h.x, k), lerp(h.y0, h.y, k) - Math.sin(k * Math.PI) * h.h, Math.atan2(h.y - h.y0, h.x - h.x0), h.t, h.seed); }
    else if (h.k === 'mark') {
      const s = h.t - h.warn, stay = h.stay || 0.35, k = clamp(s < 0.06 ? s / 0.06 : (stay - s) / (stay * 0.55), 0, 1);
      if (h.art === 'icicle') { if (!h.done) { const f = clamp((h.t - h.warn + 0.28) / 0.28, 0, 1); if (f > 0) drawArt(g, 'icicle', h.x, h.y - 150 * (1 - f * f) - 8, 0, 0); } else spikesUp(g, h.x, h.y, k * 0.6, ['#3d6f9e', '#9fd8f2', '#ffffff'], 3, 7); }
      else if (!h.done) return;
      else if (h.art === 'bolt') { boltArt(g, h.x, h.y, k, h.seed * 99); circ(g, h.x, h.y - 2, h.r * 0.7, 'rgba(255,246,160,' + 0.55 * k + ')'); }
      else if (h.art === 'glass') spikesUp(g, h.x, h.y, k, ['#3f8f92', '#a5e8e2', '#ffffff'], 3, 7);
      else if (h.art === 'roots') spikesUp(g, h.x, h.y, k * 1.15, ['#3a2618', '#8a6238', '#c79a62'], 5, 7);
      else if (h.art === 'dark') { ell(g, h.x, h.y, h.r, h.r * 0.6, 'rgba(26,12,44,' + 0.8 * k + ')'); spikesUp(g, h.x, h.y, k * 1.5, ['#1c0f30', '#6a35b8', '#d59cff'], 5, 9); }
    } else if (h.k === 'cloud') {
      const f = clamp(Math.min(h.t / 0.2, (h.life - h.t) / 0.5), 0, 1), t = h.t; g.save();
      for (const [col, al, q, off] of [['#5a3a78', 0.5, 0.62, 3], ['#a86ac8', 0.55, 0.54, 0], ['#e2b6ee', 0.5, 0.34, -4]]) { g.globalAlpha = al * f; for (let i = 0; i < 6; i++) { const a = i * 1.047 + t * 0.7 + h.seed; circ(g, h.x + Math.cos(a) * h.r * 0.46 + off * 0.7, h.y - 8 + Math.sin(a) * h.r * 0.36 + off, h.r * q * (0.9 + Math.sin(t * 3 + i) * 0.1), col); } }
      g.globalAlpha = f; for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * 1.3, rr = h.r * (0.25 + (i % 4) * 0.2); circ(g, h.x + Math.cos(a) * rr, h.y - 8 + Math.sin(a) * rr * 0.8, 1.7, i % 3 ? '#ffe27a' : '#fff'); } g.restore();
    }
  };

  // ================= THE ATTACKS =================
  // w wind-up, s strike, r recovery (seconds); cd pause between attacks; range where it starts; lock how far into the wind-up the aim is fixed.
  const add = (type, name, o) => { ATK[type] = Object.assign({ name, cd: [1, 1.8] }, o); };

  // ----- Meadow, forest, canyon -----
  const lungeWolf = (c, dt) => { dust(c); atkMove(c, Math.cos(c.atkA) * 370 * dt, Math.sin(c.atkA) * 370 * dt); if (touch(c)) return {}; };
  add('hog', 'charge', { w: 0.62, s: 0.75, r: 0.75, range: 150, cd: [0.5, 1], ss: 'charge', lock: 0.8, melee: 1, move: (c, dt, d, dx, dy, hid) => { if (!calm(c, dt, d, hid, 150, 9, 36)) { c.dx = dx; c.dy = dy; c.moving = false; } },
    strike(c, dt) { dust(c); const sp = 255 * (c.rare ? 1.15 : 1) * dt; if (atkMove(c, Math.cos(c.atkA) * sp, Math.sin(c.atkA) * sp)) { sfx('bonk'); shake(3); burst(c.x, c.y - 10, '#ffe27a', 6, 70); return { st: 'dizzy', t: 1.35 }; } if (touch(c)) return { t: 0.9 }; },
    under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, 185, e.r * 2, e.atkT); } });
  add('slimelet', 'flop', { w: 0.6, s: 0.34, r: 0.9, range: 62, cd: [1, 1.6], ss: 'leap', lock: 0.5, melee: 1, can: (c) => !(c.pro && (Saga.lock || uiBusy())),
    move(c, dt, d, dx, dy, hid) { if ((c.pro && (Saga.lock || uiBusy() || d > 150)) || hid || d > 270) { c.moving = false; return; } c.dx = dx; if (d < 38) { c.moving = false; return; } atkMove(c, dx * 44 * (0.5 + Math.abs(Math.sin(c.anim * 4))) * dt, dy * 44 * (0.5 + Math.abs(Math.sin(c.anim * 4))) * dt); c.dx = dx; },
    strike: (c, dt) => hopTo(c, dt, 18), land: (c) => splat(c, 22, '#7fd3b8'), under(g, e) { if (e.atk === 'windup' || e.atk === 'strike') tRing(g, e.tx, e.ty, 20, wk(e)); } });
  const hopTo = (c, dt, h) => { const left = Math.max(dt, c.t + dt); atkMove(c, (c.tx - c.x) * dt / left, (c.ty - c.y) * dt / left); c.air = Math.sin(clamp(c.atkT, 0, 1) * Math.PI) * h; };
  const splat = (c, r, col, fx) => { sfx('bonk'); burst(c.x, c.y, col, 10, 90); ringFx(c.x, c.y, r, 'rgba(255,255,255,.6)', 0.3); return dist(c.x, c.y, P.x, P.y) < r + 4 && atkHit(dmgOf(c), c.x, c.y, Object.assign({ melee: 1 }, fx)); };
  add('slime', 'goo hop', { w: 0.55, s: 0.44, r: 0.8, range: 130, cd: [0.7, 1.4], ss: 'leap', lock: 0.7, melee: 1, move: chase(42, 20, 270),
    strike: (c, dt) => hopTo(c, dt, 30), land(c) { splat(c, 14 + c.size * 6, '#7fd3b8'); if (c.size > 1) atkPuddle(c.x, c.y, 28, 2.6, 'goo'); },
    under(g, e) { if (e.atk === 'windup' || e.atk === 'strike') tRing(g, e.tx, e.ty, 14 + e.size * 6, wk(e)); } });
  add('wisp', 'wandering spark', { w: 0.72, s: 0.1, r: 0.5, range: 240, cd: [1.5, 2.2], ws: 'swell', move: kite(95, 170, 56, 300),
    fire(c) { sfx('spark'); const a = aimP(c, 16); for (const o of c.rare ? [-0.5, 0, 0.5] : [0]) atkShot(c, c.x, c.y - 16, a + o, 125, 'spark', { ghost: 1, r: 7, col: '#ffe27a', life: 2.4, upd(s, dt) { if (s.t < 1.1) { const v = Math.atan2(s.vy, s.vx), n = v + clamp(angDiff(Math.atan2(P.y - 6 - s.y, P.x - s.x), v), -1.1 * dt, 1.1 * dt); s.vx = Math.cos(n) * 125; s.vy = Math.sin(n) * 125; } } }); } });
  // ----- The maze -----
  add('lurker', 'pounce from behind', { w: 0.55, s: 0.26, r: 1.1, range: 0, cd: [0.6, 0.9], lock: 0.7, melee: 1,
    move(c, dt, d, dx, dy, hid) {
      const seen = P.fx * -dx + P.fy * -dy > 0.3; c.still = seen || hid || d > 330; c.moving = false;
      if (c.still) return;
      if (d < 66 && c.cd <= 0 && atkSees(c, 1)) atkStart(c, dx, dy); else if (d > 34) tileStep(c, P.x, P.y, c.rare ? 125 : 108, dt);
    },
    wind(c, dt, d, dx, dy) { c.still = false; if (P.fx * -dx + P.fy * -dy > 0.3) { atkIdle(c); c.still = true; c.cd = 0.5; floatText('caught!', c.x, c.y - 34, '#ffe27a'); sfx('clink'); } }, // turn round in time and it loses its nerve
    strike(c, dt) { atkMove(c, Math.cos(c.atkA) * 330 * dt, Math.sin(c.atkA) * 330 * dt); if (touch(c)) return {}; }, rest(c) { c.still = false; },
    under(g, e) { if (e.atk === 'windup') { tLane(g, e.x, e.y - 2, e.atkA, 86, 24, e.atkT); } } });
  add('creeper', 'burrowing root', { w: 0.6, s: 0.1, r: 0.9, range: 185, cd: [1.3, 1.9], move(c, dt, d, dx, dy) { c.x = c.hx; c.y = c.hy; c.dx = dx; c.dy = dy; c.moving = false; }, wind(c) { c.x = c.hx; c.y = c.hy; },
    fire(c) { sfx('push'); Atk.haz.push({ k: 'mound', x: c.x + Math.cos(c.atkA) * 10, y: c.y + Math.sin(c.atkA) * 10, a: c.atkA, t: 0, src: c, dmg: dmgOf(c), top: atkTop(c.x, c.y), trail: [] }); },
    under(g, e) { if (e.atk === 'windup') for (let i = 0; i < 3; i++) { const q = 8 + i * 9 * e.atkT; ell(g, e.x + Math.cos(e.atkA) * q, e.y + Math.sin(e.atkA) * q, 7 - i, 4 - i * 0.6, i % 2 ? '#8d6a48' : '#5a4230'); } } });
  // ----- Marsh and swamp -----
  add('snapper', 'poison spit', { is: 'lurk', w: 0.6, s: 0.16, r: 1.7, range: 135, cd: [1.1, 1.7], ws: 'rise', ss: 'snap', rs: 'gasp', lock: 0.8,
    move(c, dt, d, dx, dy, hid) { c.state = 'lurk'; if (!hid && d < 230 && dist(c.x, c.y, c.hx, c.hy) < 7 * TILE) { if (d > 110) stepTo(c, P.x, P.y, c.rare ? 62 : 50, dt); else c.moving = false; } else stepTo(c, c.hx, c.hy, 30, dt); if (Math.random() < 0.12) parts.push({ x: c.x + rand(-9, 9), y: c.y + rand(-5, 5), vx: 0, vy: -14, life: 0.5, max: 0.5, color: 'rgba(220,245,250,.7)', size: rand(2, 4) }); },
    fire(c) { sfx('snap'); burst(c.x, c.y, '#bfe9ee', 10, 100); burst(c.x, c.y - 14, '#a5e05a', 6, 70); const a = c.atkA, n = c.rare ? [[0, 0], [-46, 0], [46, 0]] : [[0, 0]]; for (const [o] of n) atkLob(c, c.x, c.y - 14, c.tx - Math.sin(a) * o, c.ty + Math.cos(a) * o, 0.62, 'glob', 21, { h: 54, fx: { poison: 1 }, onLand(h) { sfx('cut'); burst(h.x, h.y, '#8bcf46', 10, 90); atkPuddle(h.x, h.y, 27, 3.2, 'poison'); } }); },
    under(g, e) { if (e.atk === 'windup') tRing(g, e.tx, e.ty, 21); } });
  const LICK = 150;
  add('toad', 'tongue', { melee: 1, w: 0.55, s: 0.17, r: 1.05, range: 146, cd: [0.8, 1.5], lock: 0.6,
    move(c, dt, d, dx, dy, hid) { c.air = 0; if (calm(c, dt, d, hid, 260, 9, 20)) return; c.dx = dx; c.dy = dy; c.moving = false; c.hopT = (c.hopT || 0) - dt; if (c.hopT > 0.32) return; if (c.hopT <= 0) { c.hopT = 0.95; return; } const f = d > 125 ? 1 : d < 60 ? -0.8 : 0; if (f) { atkMove(c, dx * f * 150 * dt, dy * f * 150 * dt); c.air = Math.sin((1 - c.hopT / 0.32) * Math.PI) * 14; } },
    fire(c) { c.air = 0; c.lick = 0; c.lickMax = atkRay(c.x, c.y, c.atkA, LICK); c.got = 0; sfx('swing'); },
    strike(c) { c.lick = c.lickMax * c.atkT; lickHit(c); }, land(c) { c.lick = c.lickMax; lickHit(c); return { t: c.got ? 0.9 : 1.15 }; },
    rest(c) { c.lick = c.lickMax * clamp(c.got ? 1 - c.atkT * 3 : 1 - (c.atkT - 0.45) * 3, 0, 1); },
    under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, LICK, 18, e.atkT, 0); },
    over(g, e) { if (e.atk !== 'strike' && !(e.atk === 'recover' && e.lick > 2)) return;
      const ca = Math.cos(e.atkA), sa = Math.sin(e.atkA), dir = Math.abs(ca) > 0.12 ? Math.sign(ca) : (e.dx >= 0 ? 1 : -1), tl = e.aimT || 0, t = Game.time;
      const x0 = e.x + dir * (15 * Math.cos(tl) + Math.sin(tl)), y0 = e.y - 7 + 15 * Math.sin(tl) - Math.cos(tl), x1 = e.x + ca * e.lick, y1 = e.y + sa * e.lick - 4; // from the open mouth to the sticky tip
      const len = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = -uy, ny = ux, out = e.atk === 'strike', slack = !out && !e.got;
      // shooting out it whips a little; lying on the ground after a miss it sags and quivers; reeling you in it is pulled taut
      const bow = out ? Math.sin(e.atkT * Math.PI) * Math.min(14, len * 0.12) * (dir * (sa >= 0 ? 1 : -1)) : slack ? Math.min(9, len * 0.07) + Math.sin(t * 13) * 1.2 : 0;
      const at = (u) => { const b = Math.sin(u * Math.PI) * bow + (out ? Math.sin(u * 9 - e.atkT * 16) * 1.6 * u * (1 - u) * 4 : 0); return [x0 + (x1 - x0) * u + nx * b, y0 + (y1 - y0) * u + ny * b + (slack ? Math.sin(u * Math.PI) * 4 : 0)]; };
      const half = (u) => lerp(4.6, 2.2, Math.min(1, u * 1.6)) + (u > 0.86 ? (u - 0.86) * 16 : 0), N = Math.max(6, Math.round(len / 9)), L = [], Rr = [];
      for (let i = 0; i <= N; i++) { const u = i / N, [px, py] = at(u), [qx, qy] = at(Math.min(1, u + 0.02)), [rx, ry] = at(Math.max(0, u - 0.02)), dl = Math.hypot(qx - rx, qy - ry) || 1, mx = -(qy - ry) / dl, my = (qx - rx) / dl, h = half(u); L.push([px + mx * h, py + my * h]); Rr.push([px - mx * h, py - my * h]); }
      const shape = (grow, col) => { g.fillStyle = col; g.beginPath(); L.forEach(([x, y], i) => { const [cx, cy] = at(i / N), X = cx + (x - cx) * grow, Y = cy + (y - cy) * grow; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); for (let i = N; i >= 0; i--) { const [cx, cy] = at(i / N); g.lineTo(cx + (Rr[i][0] - cx) * grow, cy + (Rr[i][1] - cy) * grow); } g.closePath(); g.fill(); };
      g.save(); g.globalAlpha = 0.2; g.translate(0, 7); shape(1, '#10202a'); g.restore(); // its shadow on the ground
      shape(1.35, '#6a1c38'); shape(1, '#de5f7f');
      g.lineCap = 'round'; g.strokeStyle = 'rgba(255,196,208,.85)'; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i <= N; i++) { const [x, y] = at(i / N), h = half(i / N) * 0.45; if (i) g.lineTo(x - 0.4, y - h); else g.moveTo(x - 0.4, y - h); } g.stroke();
      g.strokeStyle = 'rgba(122,36,64,.55)'; g.lineWidth = 0.9; g.beginPath(); for (let i = 1; i <= N; i++) { const [x, y] = at(i / N); if (i > 1) g.lineTo(x, y + 0.4); else g.moveTo(x, y + 0.4); } g.stroke(); // the groove down the middle
      const [tx, ty] = at(1), pr = e.got ? 7.6 + Math.sin(t * 20) * 0.6 : out ? 6.6 : 6.2; circ(g, tx, ty + 0.7, pr + 1.1, '#6a1c38'); circ(g, tx, ty, pr, '#ea7390'); ell(g, tx - 2.2, ty - 2.4, 2.6, 1.6, '#ffd9e1', -0.6); circ(g, tx + 1.8, ty + 1.6, 1.1, 'rgba(255,255,255,.55)');
      if (slack) for (const k of [0.35, 0.62]) { const [dx2, dy2] = at(k); circ(g, dx2, dy2 + 5 + ((t * 9 + k * 20) % 4), 1, 'rgba(210,235,255,.7)'); } // it drips where it lies
    } });
  const lickHit = (c) => { if (!c.got && atkSeg(P.x, P.y, c.x, c.y, c.x + Math.cos(c.atkA) * c.lick, c.y + Math.sin(c.atkA) * c.lick) < 14 && atkHit(dmgOf(c), c.x, c.y, { melee: 1, ka: Math.atan2(c.y - P.y, c.x - P.x), kb: 330 })) { c.got = 1; sfx('snap'); burst(P.x, P.y - 8, '#e8708c', 6, 70); } };

  // ----- Desert -----
  const lineOf = (c) => { const v = [c.x, c.y]; let x = c.x, y = c.y, vx = Math.cos(c.atkA), vy = Math.sin(c.atkA); for (let i = 0, n = 0; i < 34 && n < 3; i++) { const bx = atkWall(x + vx * 8 + Math.sign(vx) * c.r * 0.8, y), by = atkWall(x, y + vy * 8 + Math.sign(vy) * c.r * 0.8); if (bx) vx = -vx; if (by) vy = -vy; if (bx || by) { v.push(x, y); n++; } x += vx * 8; y += vy * 8; } v.push(x, y); return v; };
  add('tumble', 'ricochet roll', { w: 0.55, s: 1.7, r: 1.05, range: 190, cd: [0.6, 1.2], rs: 'dizzy', lock: 0.7, melee: 1,
    move(c, dt, d, dx, dy, hid) { if (hid || d > 300) { calm(c, dt, d, true, 0, 9, 40); c.spin = (c.spin || 0) + dt * 3 * Math.sign(c.dx || 1); return; } if (d < 58) { c.moving = false; return; } c.vx = lerp(c.vx || dx, dx, dt * 3); c.vy = lerp(c.vy || dy, dy, dt * 3); atkRoll(c, 62, dt); },
    wind(c, dt) { c.spin = (c.spin || 0) + dt * (6 + 26 * c.atkT) * (c.dx >= 0 ? 1 : -1); dust(c, 'rgba(214,178,95,.8)', 0.6); if (c.atkT >= 0.7 && !c.path) c.path = lineOf(c); if (c.atkT < 0.7) c.path = null; }, fire(c) { c.vx = Math.cos(c.atkA); c.vy = Math.sin(c.atkA); c.path = null; },
    strike(c, dt) { dust(c, 'rgba(214,178,95,.7)'); if (atkRoll(c, 238 * (c.rare ? 1.12 : 1), dt)) { sfx('bonk'); burst(c.x, c.y - 6, '#c9a96a', 5, 70); } if (touch(c)) { c.vx = -c.vx; c.vy = -c.vy; } },
    under(g, e) { if (e.atk === 'windup') { if (e.path) tPath(g, e.path, e.atkT); else tLane(g, e.x, e.y - 2, e.atkA, 170, 24, e.atkT); } } });
  const TAIL = 128;
  add('skitter', 'tail sting', { melee: 1, is: 'burrow', w: 0.55, s: 0.14, r: 1.5, range: 112, cd: [1, 1.5], ws: 'emerge', ss: 'out', rs: 'out', lock: 0.6,
    move(c, dt, d, dx, dy, hid) { c.state = 'burrow'; if (!hid && d < 280 && dist(c.x, c.y, c.hx, c.hy) < 9 * TILE) { if (d > 92) stepTo(c, P.x, P.y, c.rare ? 115 : 98, dt); else c.moving = false; } else stepTo(c, c.hx, c.hy, 50, dt); if (Math.random() < 0.3) parts.push({ x: c.x + rand(-8, 8), y: c.y + rand(-3, 3), vx: rand(-15, 15), vy: -18, life: 0.4, max: 0.4, color: 'rgba(214,178,95,.8)', size: rand(2, 4) }); },
    start(c) { burst(c.x, c.y, '#d6b25f', 12, 90); }, fire(c) { c.reach = atkRay(c.x, c.y, c.atkA, TAIL); sfx('swing'); },
    strike(c) { const l = c.reach * c.atkT; if (!c.got && atkSeg(P.x, P.y, c.x, c.y, c.x + Math.cos(c.atkA) * l, c.y + Math.sin(c.atkA) * l) < 14 && atkHit(dmgOf(c), c.x, c.y, { melee: 1, poison: 1 })) c.got = 1; },
    land(c) { c.atkT = 1; ATK.skitter.strike(c); c.got = 0; sfx('snap'); shake(2); burst(c.x + Math.cos(c.atkA) * c.reach, c.y + Math.sin(c.atkA) * c.reach, '#e9c877', 8, 80); }, post(c) { burst(c.x, c.y, '#d6b25f', 8, 70); },
    under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, TAIL, 18, e.atkT, 0); },
    over(g, e) { // the tail: jointed plates that whip over its head and stick in the ground
      let k = e.atk === 'windup' ? 0.16 + Math.sin(e.atkT * 20) * 0.01 : e.atk === 'strike' ? 0.16 + 0.84 * e.atkT : e.atk === 'recover' ? clamp(1 - (e.atkT - 0.7) / 0.25, 0.12, 1) : 0; if (!k) return;
      const L = (e.reach || TAIL) * k, bx = e.x - Math.cos(e.atkA) * 7, by = e.y - 12, ex = e.x + Math.cos(e.atkA) * L, ey = e.y + Math.sin(e.atkA) * L - 3 - (1 - k) * 34, mx = (bx + ex) / 2, my = Math.min(by, ey) - 34 + k * 8, n = 11, tug = e.atk === 'recover' && e.atkT < 0.7 ? Math.sin(e.anim * 34) * 1.6 : 0;
      ell(g, ex + 3, ey + 6 + (1 - k) * 34, 8, 3, 'rgba(24,26,78,.35)');
      const at = (u) => { const v = 1 - u; return [v * v * bx + 2 * v * u * mx + u * u * ex, v * v * by + 2 * v * u * (my + tug) + u * u * ey]; };
      for (let i = 0; i <= n; i++) { const [x, y] = at(i / (n + 1)), r = 6 - (i / n) * 2.2; circ(g, x + 0.8, y + 1, r + 0.9, '#6a3216'); circ(g, x, y, r, '#c9773a'); circ(g, x - r * 0.25, y - r * 0.3, r * 0.55, '#f0b070'); }
      const [qx, qy] = at(0.9), a = Math.atan2(ey - qy, ex - qx); g.save(); g.translate(ex, ey); g.rotate(a); circ(g, -8, 0, 6.6, '#5a2a4a'); circ(g, -8.6, -1, 5, '#b4568a'); circ(g, -10, -2.4, 1.8, '#f7c6e0'); poly(g, [-5, -4, 9, 0, -5, 4], '#3a1830'); poly(g, [-4, -2.6, 7, -0.2, -4, 0], '#e8a0c8'); g.restore(); } });
  add('golem', 'glass rake', { melee: 1, w: 0.62, s: 0.3, r: 1.05, range: 165, cd: [1, 1.7], lock: 0.7, move: chase(46, 60, 280),
    fire(c) { sfx('bonk'); shake(3); burst(c.x, c.y, '#d6f5f1', 10, 90); const n = c.size > 1 ? 7 : 4, L = atkRay(c.x, c.y, c.atkA, 24 + n * 25); for (let i = 0; i < n; i++) { const q = 26 + i * 25; if (q > L) break; atkMark(c, c.x + Math.cos(c.atkA) * q, c.y + Math.sin(c.atkA) * q, 0.06 + i * 0.07, 15, 'glass', { stay: 0.6, boom: () => sfx('clink') }); } },
    under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, e.size > 1 ? 195 : 118, 28, e.atkT, 0); } });
  add('ray', 'breach', { w: 0.6, s: 0.5, r: 1.6, range: 150, cd: [1.2, 1.8], ws: 'rise', ss: 'up', rs: 'up', lock: 0.6, melee: 1,
    move(c, dt, d, dx, dy, hid) { c.state = 'idle'; c.moving = false; if (!hid && d < 270 && d > 90 && dist(c.x, c.y, c.hx, c.hy) < 7 * TILE) atkMove(c, dx * 88 * dt, dy * 88 * dt); else if (d >= 270) stepTo(c, c.hx, c.hy, 50, dt); },
    fire(c) { burst(c.x, c.y, '#bfe9e4', 14, 120); sfx('swing'); }, strike: (c, dt) => hopTo(c, dt, 52), land(c) { shake(4); splat(c, 34, '#bfe9e4'); burst(c.x, c.y, '#ffffff', 8, 130); }, post(c) { burst(c.x, c.y, '#bfe9e4', 10, 80); },
    under(g, e) { if (e.atk === 'windup' || e.atk === 'strike') { tRing(g, e.tx, e.ty, 34, wk(e)); ell(g, e.x, e.y + 3, 15, 6, 'rgba(24,26,78,.3)'); } else if (e.atk === 'idle' && e.moving) { const a = Math.atan2(e.dy, e.dx); poly(g, [e.x - 5, e.y - 3, e.x + 1, e.y - 15 + Math.sin(e.anim * 9), e.x + 7, e.y - 3], '#c98a4a'); poly(g, [e.x - 3, e.y - 3, e.x + 0.6, e.y - 12, e.x + 1, e.y - 3], '#f1dfb0'); } } });

  // ----- Snow -----
  add('wolf', 'circle and lunge', { w: 0.48, s: 0.36, r: 0.7, range: 200, cd: [1.1, 2.1], ws: 'crouch', ss: 'lunge', lock: 0.65, melee: 1,
    can: (c) => !creatures.some((q) => q !== c && !q.dead && q.type === 'wolf' && (q.atk === 'windup' || q.atk === 'strike') && dist(q.x, q.y, c.x, c.y) < 340), // a pack takes turns
    move(c, dt, d, dx, dy, hid) { if (c.pack ? hid : calm(c, dt, d, hid, 250, 11, 30)) return; c.state = 'stalk'; let vx = -dy * c.side, vy = dx * c.side; if (d > 150) { vx += dx; vy += dy; } else if (d < 90) { vx -= dx; vy -= dy; } const m = Math.hypot(vx, vy) || 1; if (atkMove(c, (vx / m) * 105 * dt, (vy / m) * 105 * dt) && Math.random() < 0.15) c.side *= -1; c.dx = dx; c.dy = dy; },
    strike: lungeWolf, post(c) { c.state = 'stalk'; if (Math.random() < 0.5) c.side *= -1; },
    under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, 142, e.r * 1.8, e.atkT); } });
  const inCone = (c, half, len) => { const d = dist(c.x, c.y, P.x, P.y); return d < len && (d < 16 || Math.abs(angDiff(Math.atan2(P.y - c.y, P.x - c.x), c.atkA)) < half) && lvCanHit(c.x, c.y, P.x, P.y) && atkRay(c.x, c.y, Math.atan2(P.y - c.y, P.x - c.x), d) >= d - 14; };
  add('frostmoth', 'frost powder', { w: 0.66, s: 0.75, r: 0.8, range: 126, cd: [1.4, 2.1], ws: 'swell', ss: 'engage', lock: 0.7, move: kite(88, 112, 62, 300), fire(c) { c.soak = 0; sfx('dodge'); },
    strike(c, dt) { for (let i = 0; i < 3; i++) { const a = c.atkA + rand(-0.4, 0.4), v = rand(150, 330); parts.push({ x: c.x, y: c.y - 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 12, life: rand(0.35, 0.65), max: 0.65, color: Math.random() < 0.5 ? '#ffffff' : '#bfe3f7', size: rand(1.6, 4) }); } if (inCone(c, 0.44, 128)) { atkSlow(0.4); c.soak += dt; if (c.soak > 0.14) atkHit(dmgOf(c), c.x, c.y, { melee: 1, slow: 2, kb: 120, ka: c.atkA }); } },
    under(g, e) { if (e.atk === 'windup') tSector(g, e.x, e.y, e.atkA, 0.44, 128, e.atkT); else if (e.atk === 'strike') { g.save(); g.globalAlpha = 0.5 * Math.sin(Math.PI * clamp(e.atkT * 0.9 + 0.1, 0, 1)); const gr = g.createRadialGradient(e.x, e.y, 6, e.x, e.y, 128); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.7, '#a9d4f2'); gr.addColorStop(1, 'rgba(169,212,242,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(e.x, e.y); g.arc(e.x, e.y, 128, e.atkA - 0.44, e.atkA + 0.44); g.closePath(); g.fill(); g.restore(); } } });
  add('snowball', 'snowballing', { w: 0.55, s: 1.6, r: 1.1, range: 230, cd: [0.8, 1.4], rs: 'dizzy', lock: 0.7, melee: 1,
    move(c, dt, d, dx, dy, hid) { ATK.tumble.move(c, dt, d, dx, dy, hid); }, start(c) { c.r0 = c.r0 || c.r; }, wind(c, dt) { c.spin = (c.spin || 0) + dt * 14 * (c.dx >= 0 ? 1 : -1); dust(c); }, fire(c) { c.vx = Math.cos(c.atkA); c.vy = Math.sin(c.atkA); },
    strike(c, dt, d, dx, dy) { const v = Math.atan2(c.vy, c.vx), n = v + clamp(angDiff(Math.atan2(dy, dx), v), -0.5 * dt, 0.5 * dt); c.vx = Math.cos(n); c.vy = Math.sin(n); c.r = c.r0 * (1 + c.atkT * 0.5); dust(c, '#ffffff', 0.7);
      const hit = atkRoll(c, 120 + 210 * c.atkT, dt); if (touch(c)) { c.r = c.r0; return { t: 1 }; }
      if (hit) { sfx('kill'); shake(4); burst(c.x, c.y - 8, '#ffffff', 16, 140); const a = aimP(c); for (let i = -2; i <= 2; i++) atkShot(c, c.x, c.y - 8, a + i * 0.42, 150, 'snow', { life: 0.75, r: 6, col: '#ffffff', ...chill(0.8) }); c.r = c.r0; return { t: 1.5 }; } },
    land(c) { c.r = c.r0; burst(c.x, c.y - 6, '#ffffff', 10, 90); }, under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, 220, 30, e.atkT); } });
  add('ram', 'avalanche', { w: 0.68, s: 0.2, r: 1.05, range: 215, cd: [1.4, 2.1], lock: 0.7, move: kite(100, 170, 70, 300),
    fire(c) { sfx('bonk'); shake(5); burst(c.x, c.y, '#ffffff', 14, 120); const a = c.atkA; for (const o of [-46, 0, 46]) atkShot(c, c.x + Math.cos(a) * 14 - Math.sin(a) * o, c.y - 4 + Math.sin(a) * 14 + Math.cos(a) * o, a, 190, 'boulder', { r: 9, life: 1.35, col: '#ffffff', ...chill(0.6) }); },
    under(g, e) { if (e.atk === 'windup') for (const o of [-46, 0, 46]) tLane(g, e.x - Math.sin(e.atkA) * o, e.y + Math.cos(e.atkA) * o, e.atkA, 215, 24, e.atkT); } });
  // ----- Caves -----
  const swoopAt = (c, u) => { const v = 1 - u, bx = 2 * c.tx - (c.sx + c.ex) / 2, by = 2 * c.ty - (c.sy + c.ey) / 2; return [v * v * c.sx + 2 * v * u * bx + u * u * c.ex, v * v * c.sy + 2 * v * u * by + u * u * c.ey]; };
  add('bat', 'curved swoop', { w: 0.5, s: 0.72, r: 0.95, range: 155, cd: [0.8, 1.5], ss: 'dive', rs: 'hover', lock: 0.5, melee: 1, can: (c, d) => c.wake || d < (P.lantern ? 150 : 100),
    move(c, dt, d, dx, dy, hid) { if (!c.wake || hid || d > 300) { c.wake = 0; c.state = 'idle'; c.moving = false; return; } c.state = 'hover'; atkMove(c, (-dy * c.side + dx * (d > 110 ? 0.8 : -0.4)) * 66 * dt, (dx * c.side + dy * (d > 110 ? 0.8 : -0.4)) * 66 * dt); c.dx = dx; },
    wind(c) { c.sx = c.x; c.sy = c.y; const a = Math.atan2(c.sy - c.ty, c.sx - c.tx) + 1.9 * c.side; const r = Math.max(70, dist(c.sx, c.sy, c.tx, c.ty)); c.ex = c.tx + Math.cos(a) * r; c.ey = c.ty + Math.sin(a) * r; },
    strike(c, dt) { const [x, y] = swoopAt(c, c.atkT); c.dx = x >= c.x ? 1 : -1; if (atkMove(c, x - c.x, y - c.y) && dist(x, y, c.x, c.y) > 30) return { t: 1.2 }; if (touch(c)) return {}; }, post(c) { c.side *= -1; },
    under(g, e) { if (e.atk === 'windup' && e.ex !== undefined) { const p = []; for (let i = 0; i <= 14; i++) p.push(...swoopAt(e, i / 14)); tPath(g, p, e.atkT); } } });
  add('icebat', 'icicle run', { w: 0.5, s: 0.7, r: 0.9, range: 165, cd: [1.1, 1.9], ss: 'dive', rs: 'hover', lock: 0.02, can: (c, d) => c.wake || d < 120, move(c, dt, d, dx, dy, hid) { ATK.bat.move(c, dt, d, dx, dy, hid); },
    start(c) { const a = c.atkA; [-1, 0, 1, 2].forEach((i) => { const x = P.x + Math.cos(a) * i * 44, y = P.y + Math.sin(a) * i * 44; if (!atkWall(x, y)) atkMark(c, x, y, 0.72 + (i + 1) * 0.13, 19, 'icicle', { src: c, stay: 0.5, fx: { slow: 0.8 }, boom: (h) => { sfx('clink'); burst(h.x, h.y, '#dff4ff', 7, 90); } }); }); c.len = dist(c.x, c.y, P.x, P.y) + 110; },
    strike(c, dt) { atkMove(c, Math.cos(c.atkA) * (c.len / 0.7) * dt, Math.sin(c.atkA) * (c.len / 0.7) * dt); parts.push({ x: c.x, y: c.y - 14, vx: 0, vy: 30, life: 0.3, max: 0.3, color: '#dff4ff', size: 2 }); } });
  add('crab', 'bubble froth', { ownAim: 1, w: 0.55, s: 0.6, r: 0.9, range: 112, cd: [1.1, 1.7], can: (c, d, dx, dy) => Math.abs(angDiff(Math.atan2(dy, dx), c.fa === undefined ? Math.atan2(dy, dx) : c.fa)) < 0.5, move: (c, dt, d, dx, dy, hid) => crabWalk(c, dt, d, dx, dy, hid, 52, 1.9),
    start(c) { if (c.fa === undefined) c.fa = Math.atan2(c.dy, c.dx); c.nb = 0; }, wind(c, dt, d, dx, dy) { crabTurn(c, dt, dx, dy, 1.6); if (Math.random() < 0.4) parts.push({ x: c.x + c.dx * 15 + rand(-6, 6), y: c.y - 6 + c.dy * 12, vx: 0, vy: -20, life: 0.4, max: 0.4, color: 'rgba(232,252,255,.9)', size: rand(1.5, 3.5) }); },
    strike(c) { while (c.nb < 5 && c.atkT >= c.nb / 5) { const o = [0, -0.36, 0.36, -0.7, 0.7][c.nb++]; atkShot(c, c.x + c.dx * 14, c.y - 6 + c.dy * 12, c.fa + o, 128, 'bubble', { r: 8, life: 2.1, col: '#dff6ff', upd(s, dt) { const k = Math.pow(0.42, dt); s.vx *= k; s.vy *= k; s.x += Math.sin(s.t * 5 + s.seed) * 10 * dt; }, end: (s) => burst(s.x, s.y, '#e8fcff', 6, 60, 2.5) }); sfx('step'); } },
    under(g, e) { if (e.atk === 'windup') tSector(g, e.x, e.y, e.fa, 0.85, 105, e.atkT); } });
  const crabTurn = (c, dt, dx, dy, rate) => { const w = Math.atan2(dy, dx); if (c.fa === undefined) c.fa = w; c.fa += clamp(angDiff(w, c.fa), -rate * dt, rate * dt); c.dx = Math.cos(c.fa); c.dy = Math.sin(c.fa); c.atkA = c.fa; };
  const crabWalk = (c, dt, d, dx, dy, hid, sp, rate) => { if (hid || d > 260 || dist(c.x, c.y, c.hx, c.hy) > 9 * TILE) { c.moving = false; if (dist(c.x, c.y, c.hx, c.hy) > 9 * TILE) { stepTo(c, c.hx, c.hy, 40, dt); c.fa = Math.atan2(c.dy, c.dx); } return; } crabTurn(c, dt, dx, dy, rate); if (d > c.r + 40) atkMove(c, c.dx * sp * dt, c.dy * sp * dt); else c.moving = false; };
  const lid = (move) => ({ can: (c, d) => c.awake || d < c.r + 34, start(c) { c.awake = 1; }, move(c, dt, d, dx, dy, hid) { if (!c.awake) { c.state = 'idle'; c.moving = false; return; } if (hid || d > 330) { c.moving = false; c.state = 'idle'; return; } c.hopT = (c.hopT || 0.6) - dt; c.dx = dx; c.dy = dy; if (c.hopT <= 0) c.hopT = 0.85; if (c.hopT < 0.28 && d > 70) { c.state = 'hop'; atkMove(c, dx * 190 * dt, dy * 190 * dt); } else { c.state = 'recover'; c.moving = false; } } });
  add('mimic', 'coin spray', { ...lid(), w: 0.65, s: 0.15, r: 0.95, range: 170, cd: [1, 1.7], lock: 0.5,
    fire(c) { sfx('coin'); const a = aimP(c, 14); for (let i = -1; i <= 1; i++) atkShot(c, c.x, c.y - 14, a + i * 0.42, 190, 'coin', { r: 6, life: 0.95, col: '#ffd65a' }); }, under(g, e) { if (e.atk === 'windup') for (let i = -1; i <= 1; i++) tLane(g, e.x, e.y - 2, e.atkA + i * 0.42, 165, 14, e.atkT); } });
  add('chestcrab', 'skipping cannonball', { ...lid(), w: 0.6, s: 0.2, r: 1.1, range: 185, cd: [1.1, 1.8], lock: 0.7,
    fire(c) { sfx('bonk'); shake(3); burst(c.x, c.y - 18, '#d9dde6', 10, 80, 5); const spots = skips(c).filter(([x, y]) => !atkWall(x, y)); const go = (i, x, y) => { if (i >= spots.length) return; atkLob(c, x, y, spots[i][0], spots[i][1], [0.55, 0.36, 0.32][i], 'cannon', 21, { h: [66, 34, 22][i], dmg: go.dmg, ox: go.ox, oy: go.oy, next: spots.slice(i + 1), onLand(h) { sfx('bonk'); burst(h.x, h.y, '#e6d3ae', 9, 100); ringFx(h.x, h.y, 22, 'rgba(255,255,255,.7)', 0.25); go(i + 1, h.x, h.y); } }); }; go.dmg = dmgOf(c); go.ox = c.x; go.oy = c.y; if (atkRay(c.x, c.y, c.atkA, dist(c.x, c.y, spots.length ? spots[0][0] : c.x, spots.length ? spots[0][1] : c.y)) > 0) go(0, c.x, c.y - 18); },
    under(g, e) { if (e.atk === 'windup') skips(e).forEach(([x, y], i) => tRing(g, x, y, 21, i ? undefined : e.atkT)); } });
  const skips = (c) => { const d0 = clamp(dist(c.x, c.y, c.tx, c.ty), 46, 185), max = atkRay(c.x, c.y, c.atkA, d0 + 120); return [0, 58, 114].map((o) => d0 + o).filter((q, i) => !i || q < max).map((q) => [c.x + Math.cos(c.atkA) * q, c.y + Math.sin(c.atkA) * q]); };

  // ----- Coast -----
  add('jelly', 'shock ring', { w: 0.72, s: 0.2, r: 1.1, range: 58, cd: [1, 1.6], melee: 1, move(c, dt, d, dx, dy, hid) { if (hid || d > 280) { c.moving = false; return; } const w = Math.sin(c.anim * 2.2) * 0.6; atkMove(c, (dx - dy * w) * 40 * dt, (dy + dx * w) * 40 * dt); c.dx = dx; c.dy = dy; },
    fire(c, d) { sfx('spark'); sfx('snap'); ringFx(c.x, c.y, 62, 'rgba(255,246,160,.95)', 0.3); if (d < 64) atkHit(dmgOf(c), c.x, c.y, { melee: 1, stun: 0.4 }); },
    under(g, e) { if (e.atk === 'windup') tRing(g, e.x, e.y, 60, e.atkT); }, over(g, e) { if (e.atk === 'windup') arcs(g, e.x, e.y - 14, 10 + e.atkT * 10, 2 + Math.floor(e.atkT * 3), e.anim, '#ffd6ec'); else if (e.atk === 'strike') { circ(g, e.x, e.y, 60, 'rgba(255,246,190,.28)'); arcs(g, e.x, e.y, 58, 9, e.anim); arcs(g, e.x, e.y, 34, 6, e.anim + 1); } } });
  add('urchin', 'spine burst', { w: 0.5, s: 0.15, r: 1.2, range: 84, cd: [1.8, 2.6], rs: 'dizzy', move(c, dt, d, dx, dy, hid) { ATK.tumble.move(c, dt, d, dx, dy, hid); },
    wind(c, dt) { c.spin = (c.spin || 0) + Math.sin(c.anim * 60) * 0.12; }, onHit(c, dx, dy) { if (c.atk === 'idle' && c.cd < 1.4) { atkStart(c, -dx, -dy); floatText('!', c.x, c.y - 30, '#ff5d6c'); } }, // strike it and it bristles: step back before it lets go
    fire(c) { sfx('swing'); burst(c.x, c.y - 8, '#cbb0ea', 8, 90); const a = aimP(c), n = c.rare ? 12 : 8; for (let i = 0; i < n; i++) atkShot(c, c.x, c.y - 8, a + (i / n) * TAU, 185, 'spine', { r: 6, life: 0.62, col: '#cbb0ea' }); },
    under(g, e) { if (e.atk === 'windup') for (let i = 0; i < 8; i++) { const a = e.atkA + i * TAU / 8; tLane(g, e.x + Math.cos(a) * 8, e.y + Math.sin(a) * 8, a, 40 + 66 * e.atkT, 8, e.atkT); } } });
  const EEL = 86;
  add('eel', 'body sweep', { w: 0.6, s: 0.4, r: 1.35, range: 82, cd: [1.3, 2], ws: 'rise', ss: 'up', rs: 'up', melee: 1, lock: 0.5, move: lie(), start(c) { c.side *= -1; }, fire(c) { sfx('swing'); c.got = 0; },
    strike(c) { const a = c.atkA + c.side * lerp(-1.7, 1.7, c.atkT), b = Math.atan2(P.y - c.y, P.x - c.x), d = dist(c.x, c.y, P.x, P.y); c.sweepA = a; if (!c.got && d < EEL + 4 && Math.abs(angDiff(a, b)) < 0.3 && atkHit(dmgOf(c), c.x, c.y, { melee: 1, ka: a + c.side * 1.2, kb: 330 })) c.got = 1; }, post(c) { burst(c.x, c.y, '#bfe9ee', 8, 70); },
    under(g, e) { if (e.atk === 'windup') { tSector(g, e.x, e.y, e.atkA, 1.7, EEL, e.atkT); const a = e.atkA + e.side * (-1.5 + 3 * ((Game.time * 1.3) % 1)); g.strokeStyle = RED(0.9); g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(e.x, e.y, EEL * 0.7, a, a + e.side * 0.4, e.side < 0); g.stroke(); } },
    over(g, e) { if (e.atk !== 'strike') return; const a = e.sweepA === undefined ? e.atkA : e.sweepA, n = 13; for (const [gr, col, o] of [[2, '#1c4a40', 1.6], [0, '#3f9a7a', 0], [-4, '#a8e6b8', -2]]) for (let i = 0; i <= n; i++) { const u = i / n, b = a - e.side * (1 - u) * 0.55, q = u * (EEL - 6); circ(g, e.x + Math.cos(b) * q, e.y - 6 + Math.sin(b) * q + o, Math.max(1.4, 7.5 - Math.abs(u - 0.5) * 3 + gr), col); } const hx = e.x + Math.cos(a) * (EEL - 4), hy = e.y - 6 + Math.sin(a) * (EEL - 4); g.save(); g.translate(hx, hy); g.rotate(a + e.side * 0.7); ell(g, 0, 1, 12, 8.4, '#1c4a40'); ell(g, 0, 0, 11, 7.4, '#4fb08c'); poly(g, [2, -5, 15, -4, 5, 0], '#f6fbff'); poly(g, [2, 5, 15, 4, 5, 0], '#f6fbff'); circ(g, -2, -4, 2, PAL.res); g.restore(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 5; g.beginPath(); g.arc(e.x, e.y - 6, EEL - 4, a - e.side * 0.2, a - e.side * 0.9, e.side > 0); g.stroke(); } });
  add('deckhand', 'bone throw', { w: 0.52, s: 0.12, r: 0.75, range: 200, cd: [1, 1.7], lock: 0.8, melee: 0, move: chase(54, 86, 300, 18),
    fire(c) { sfx('swing'); atkLob(c, c.x + Math.sign(c.dx || 1) * 8, c.y - 24, c.tx, c.ty, 0.66, 'bone', 21, { h: 58, onLand(h) { sfx('clink'); burst(h.x, h.y, '#e9efe2', 7, 80); } }); }, under(g, e) { if (e.atk === 'windup') tRing(g, e.tx, e.ty, 21); } });
  const HARP = 215;
  add('harpooner', 'harpoon on a rope', { w: 0.55, s: 0.24, r: 1.35, range: 205, cd: [1.1, 1.8], lock: 0.65, move: kite(105, 185, 52, 300),
    fire(c) { sfx('swing'); c.reach = atkRay(c.x, c.y, c.atkA, HARP); c.tip = 0; c.got = 0; }, strike(c) { harpTo(c, c.reach * c.atkT); }, land(c) { harpTo(c, c.reach); c.got = 0; sfx('bonk'); burst(c.x + Math.cos(c.atkA) * c.reach, c.y + Math.sin(c.atkA) * c.reach, '#d9cfb6', 7, 70); },
    rest(c) { harpTo(c, c.reach * clamp(1 - (c.atkT - 0.5) / 0.4, 0, 1)); },
    under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, HARP, 18, e.atkT, 0); else if (e.atk === 'recover' && e.tip > 12 && e.atkT < 0.5) tLane(g, e.x, e.y - 2, e.atkA, e.tip, 7, 0, 0); },
    over(g, e) { if ((e.atk !== 'strike' && e.atk !== 'recover') || !(e.tip > 12)) return; const x0 = e.x + Math.cos(e.atkA) * 8, y0 = e.y - 15, x1 = e.x + Math.cos(e.atkA) * e.tip, y1 = e.y + Math.sin(e.atkA) * e.tip - 6, sag = e.atk === 'recover' ? (e.atkT < 0.5 ? 14 : 3) : 4; for (const [w, col, o] of [[3.4, '#4a3524', 0.8], [2, '#d9bd86', 0]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0 + o); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag + o, x1 - Math.cos(e.atkA) * 14, y1 - Math.sin(e.atkA) * 14 + o); g.stroke(); } g.save(); g.translate(x1, y1); g.scale(1.25, 1.25); ART.harp(g, e.atkA, 0, 0); g.restore(); } });
  const harpTo = (c, l) => { const a = Math.min(c.tip, l), b = Math.max(c.tip, l), ux = Math.cos(c.atkA), uy = Math.sin(c.atkA); if (!c.got && b - a > 0.5 && atkSeg(P.x, P.y, c.x + ux * a, c.y + uy * a, c.x + ux * b, c.y + uy * b) < 14 && atkHit(dmgOf(c), c.x, c.y)) c.got = 1; c.tip = l; };

  // ----- Sky and the Hollow -----
  add('sprite', 'wind boomerang', { w: 0.6, s: 0.12, r: 0.8, range: 215, cd: [1.3, 2], ws: 'swell', ss: 'engage', rs: 'engage', move: kite(95, 165, 66, 320),
    fire(c) { sfx('dodge'); const R = Math.max(150, dist(c.x, c.y, P.x, P.y) * 1.12), T = 1.5, sd = c.side, q = (u) => [R * Math.sin(Math.PI * u), sd * 46 * Math.sin(TAU * u)], d0 = Math.min(R * 0.96, dist(c.x, c.y, c.tx, c.ty)), u0 = Math.asin(d0 / R) / Math.PI, p0 = q(u0), a = Math.atan2(c.ty - 6 - (c.y - 14), c.tx - c.x) - Math.atan2(p0[1], p0[0]), ox = c.x, oy = c.y - 14; c.side *= -1;
      atkShot(c, ox, oy, a, 10, 'blade', { r: 9, life: T, col: '#ffffff', upd(s, dt) { const [x, y] = q(Math.min(1, s.t / T)); s.vx = (ox + Math.cos(a) * x - Math.sin(a) * y - s.x) / dt; s.vy = (oy + Math.sin(a) * x + Math.cos(a) * y - s.y) / dt; } }); },
    under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, 170, 26, e.atkT); } });
  add('sentry', 'prism beam', { ownAim: 1, w: 0.85, s: 0.32, r: 1.2, range: 235, cd: [1.3, 2], can: (c, d, dx, dy) => c.fa !== undefined && Math.abs(angDiff(Math.atan2(dy, dx), c.fa)) < 0.3, move: (c, dt, d, dx, dy, hid) => { crabWalk(c, dt, d, dx, dy, hid, 46, 1.7); },
    wind(c, dt, d, dx, dy) { if (c.atkT < 0.6) crabTurn(c, dt, dx, dy, 1.5); c.reach = atkRay(c.x, c.y, c.fa, 270); }, fire(c) { c.got = 0; sfx('spark'); sfx('snap'); shake(3); },
    strike(c) { const l = c.reach; if (!c.got && c.atkT < 0.8 && atkSeg(P.x, P.y, c.x + c.dx * 12, c.y + c.dy * 12, c.x + c.dx * l, c.y + c.dy * l) < 15 && atkHit(dmgOf(c), c.x, c.y)) c.got = 1; },
    under(g, e) { if (e.atk === 'windup') { const l = e.reach || 270; tLane(g, e.x, e.y - 2, e.fa, l, 6 + 12 * e.atkT, e.atkT, 0); } },
    over(g, e) { const x0 = e.x + e.dx * 13, y0 = e.y - 8 + e.dy * 11; if (e.atk === 'windup') { const k = e.atkT; circ(g, x0, y0, 4 + k * 7, 'rgba(190,240,255,' + 0.5 * k + ')'); circ(g, x0, y0, 2 + k * 3, '#ffffff'); for (let i = 0; i < 6; i++) { const a = i * 1.05 + e.anim * 3, q = 26 * (1 - ((k * 2 + i / 6) % 1)); circ(g, x0 + Math.cos(a) * q, y0 + Math.sin(a) * q, 1.7, ['#ff9ec4', '#9fe3ff', '#fff6a0'][i % 3]); } }
      else if (e.atk === 'strike') { const f = Math.sin(Math.PI * clamp(e.atkT * 0.85 + 0.15, 0, 1)), x1 = e.x + e.dx * e.reach, y1 = e.y - 8 + e.dy * e.reach, nx = -e.dy, ny = e.dx; line(g, x0, y0 + 8, x1, y1 + 8, 'rgba(24,26,78,.22)', 14 * f); line(g, x0, y0, x1, y1, 'rgba(110,190,255,.5)', 20 * f); [['#ff8fc0', -5], ['#8fe6ff', 0], ['#ffe98a', 5]].forEach(([col, o]) => line(g, x0 + nx * o * f, y0 + ny * o * f, x1 + nx * o * f, y1 + ny * o * f, col, 5 * f)); line(g, x0, y0, x1, y1, '#ffffff', 5 * f); circ(g, x1, y1, 13 * f, 'rgba(255,255,255,.7)'); circ(g, x0, y0, 9 * f, '#ffffff'); } } });
  add('caller', 'forked lightning', { w: 0.95, s: 0.2, r: 0.7, range: 340, cd: [1.7, 2.4], lock: 0.05, move(c, dt, d, dx) { c.moving = false; c.dx = dx; },
    fire(c) { sfx('kill'); shake(4); burst(c.tx, c.ty, '#fff6a0', 14, 150, 3); ringFx(c.tx, c.ty, 44, 'rgba(255,246,160,.95)', 0.35); atkMark(c, c.tx, c.ty, 0, 36, 'bolt', { ox: c.tx, oy: c.ty - 1, fx: { stun: 0.3 } }); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; atkShot(c, c.tx + Math.cos(a) * 30, c.ty + Math.sin(a) * 30, a, 175, 'mini', { r: 5, life: 0.5, col: '#fff6a0' }); } },
    under(g, e) { if (e.atk === 'windup') { for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; tLane(g, e.tx + Math.cos(a) * 34, e.ty + Math.sin(a) * 34, a, 84, 12, e.atkT); } tRing(g, e.tx, e.ty, 36, e.atkT); } } });
  add('shade', 'reaching shadow', { melee: 1, w: 0.95, s: 0.15, r: 1.0, range: 165, cd: [0.9, 1.6], move: chase(74, 96, 300, 18), lock: 0,
    start(c) { c.tx = c.x; c.ty = c.y; }, wind(c, dt) { if (c.atkT < 0.66) { const d = dist(c.tx, c.ty, P.x, P.y); if (d > 2) { const s = Math.min(d, 290 * dt), a = Math.atan2(P.y - c.ty, P.x - c.tx); const nx = c.tx + Math.cos(a) * s, ny = c.ty + Math.sin(a) * s; if (!atkWall(nx, ny) && atkTop(nx, ny) === atkTop(c.x, c.y)) { c.tx = nx; c.ty = ny; } } } },
    fire(c) { sfx('snap'); atkMark(c, c.tx, c.ty, 0, 28, 'dark', { stay: 0.5 }); burst(c.tx, c.ty, '#b46cff', 12, 120); },
    under(g, e) { if (e.atk !== 'windup') return; const a = Math.atan2(e.ty - e.y, e.tx - e.x), L = dist(e.x, e.y, e.tx, e.ty), nx = -Math.sin(a), ny = Math.cos(a), k = e.atkT, w = Math.sin(e.anim * 9) * 3; g.save(); g.fillStyle = '#2a1a44'; g.beginPath(); g.moveTo(e.x + nx * 9, e.y + ny * 9); g.quadraticCurveTo(e.x + Math.cos(a) * L * 0.5 + nx * (4 + w), e.y + Math.sin(a) * L * 0.5 + ny * (4 + w), e.tx + nx * 7, e.ty + ny * 7); g.lineTo(e.tx - nx * 7, e.ty - ny * 7); g.quadraticCurveTo(e.x + Math.cos(a) * L * 0.5 - nx * (4 - w), e.y + Math.sin(a) * L * 0.5 - ny * (4 - w), e.x - nx * 9, e.y - ny * 9); g.fill(); ell(g, e.tx, e.ty, 26 * (0.5 + k * 0.5), 18 * (0.5 + k * 0.5), '#2a1a44'); g.strokeStyle = k > 0.66 ? RED(0.95) : 'rgba(180,108,255,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(e.tx, e.ty, 28, 0, TAU); g.stroke(); circ(g, e.tx - 5, e.ty - 2, 2.4, '#e2b8ff'); circ(g, e.tx + 5, e.ty - 2, 2.4, '#e2b8ff'); g.restore(); } });

  // ----- Dungeon 1: roots -----
  add('thornling', 'three quick dashes', { w: 0.52, s: 0.24, r: 1.1, range: 145, cd: [0.8, 1.4], ss: 'charge', rs: 'dizzy', lock: 0.6, melee: 1, move: chase(48, 70, 260),
    strike(c, dt) { dust(c, 'rgba(127,174,82,.7)'); const hit = atkMove(c, Math.cos(c.atkA) * 320 * dt, Math.sin(c.atkA) * 320 * dt); if (touch(c)) return {}; if (hit && c.atkT > 0.3) return c.combo < 2 ? { again: 0.42 } : {}; }, land: (c) => (c.combo < 2 ? { again: 0.42 } : {}),
    under(g, e) { if (e.atk === 'windup') { tLane(g, e.x, e.y - 2, e.atkA, 86, 22, e.atkT); for (let i = e.combo; i < 3; i++) circ(g, e.x - 8 + i * 8, e.y + 12, 2.2, RED(0.9)); } } });
  add('sporecap', 'spore cloud', { w: 0.58, s: 0.12, r: 0.9, range: 150, cd: [1.8, 2.5], ss: 'windup', move: kite(80, 130, 40, 280),
    fire(c) { sfx('dodge'); burst(c.x, c.y - 18, '#ffe27a', 10, 80); const v = 118; Atk.haz.push({ k: 'cloud', x: c.x + Math.cos(c.atkA) * 12, y: c.y + Math.sin(c.atkA) * 12, vx: Math.cos(c.atkA) * v, vy: Math.sin(c.atkA) * v, t: 0, r: 12, life: 3.2, dmg: Math.max(0.5, dmgOf(c) - 0.5), ox: c.x, oy: c.y, top: atkTop(c.x, c.y), seed: rand(9) }); },
    under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, 135, 46, e.atkT); } });
  const front = (c, q) => [c.x + Math.cos(c.atkA) * q, c.y + Math.sin(c.atkA) * q];
  add('barkback', 'log slam', { w: 0.68, s: 0.14, r: 1.15, range: 62, cd: [0.6, 1.1], lock: 0.5, melee: 1, move: chase(56, 44, 300, 18),
    fire(c) { const [x, y] = front(c, 38); sfx('bonk'); shake(6); burst(x, y, '#7a5a3a', 14, 130); burst(x, y, '#8fc46a', 8, 90); ringFx(x, y, 36, 'rgba(255,240,200,.8)', 0.3); if (dist(x, y, P.x, P.y) < 38) atkHit(dmgOf(c), c.x, c.y, { melee: 1 }); },
    under(g, e) { const [x, y] = front(e, 38); if (e.atk === 'windup') tRing(g, x, y, 34, e.atkT); else if (e.atk !== 'idle') { g.strokeStyle = 'rgba(40,26,44,' + 0.6 * (e.atk === 'recover' ? 1 - e.atkT : 1) + ')'; g.lineWidth = 2.2; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; g.beginPath(); g.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 5); g.lineTo(x + Math.cos(a + 0.25) * 18, y + Math.sin(a + 0.25) * 12); g.lineTo(x + Math.cos(a) * 29, y + Math.sin(a) * 20); g.stroke(); } } },
    over(g, e) { if (e.atk !== 'strike' && e.atk !== 'recover') return; const k = e.atk === 'recover' ? clamp((1 - e.atkT) * 4, 0, 1) : 1, [x, y] = front(e, 40); g.save(); g.globalAlpha = k; const bx = e.x + Math.cos(e.atkA) * 10, by = e.y - 14; for (const [w, col, o] of [[13, '#3a2618', 1.4], [10, '#7a5a3a', 0], [4, '#b08a5c', -2.4]]) line(g, bx, by + o, x, y - 5 + o, col, w); circ(g, x, y - 5, 7.4, '#3a2618'); circ(g, x, y - 5, 5.8, '#d9b98a'); g.strokeStyle = '#8f6a44'; g.lineWidth = 1.2; for (const r of [2, 4]) { g.beginPath(); g.arc(x, y - 5, r, 0, TAU); g.stroke(); } g.restore(); } });
  // ----- Dungeon 2: brass and sand -----
  add('scarab', 'ricochet ball', { w: 0.6, s: 0.15, r: 1.0, range: 235, cd: [1.6, 2.3], lock: 0.7, move: kite(90, 165, 60, 300),
    fire(c) { sfx('push'); sfx('clink'); atkShot(c, c.x + Math.cos(c.atkA) * 20, c.y - 5 + Math.sin(c.atkA) * 20, c.atkA, 225, 'brass', { air: false, r: 9, life: 2.3, n: 2, col: '#e8b24a', upd(s, dt) { const nx = s.x + s.vx * dt * 1.6, ny = s.y + s.vy * dt * 1.6, bx = pointSolid(nx, s.y), by = pointSolid(s.x, ny); if ((bx || by) && s.n > 0) { s.n--; if (bx) s.vx = -s.vx; if (by) s.vy = -s.vy; sfx('clink'); burst(s.x, s.y, '#ffe9a8', 5, 80); } }, end: (s) => burst(s.x, s.y, '#e8b24a', 8, 90) }); },
    under(g, e) { if (e.atk === 'windup') { const v = [e.x, e.y]; let x = e.x, y = e.y, vx = Math.cos(e.atkA) * 8, vy = Math.sin(e.atkA) * 8; for (let i = 0, n = 0; i < 42 && n < 2; i++) { const bx = atkWall(x + vx * 1.4, y), by = atkWall(x, y + vy * 1.4); if (bx) vx = -vx; if (by) vy = -vy; if (bx || by) { v.push(x, y); n++; } x += vx; y += vy; } v.push(x, y); tPath(g, v, e.atkT); } },
    over(g, e) { if (e.atk !== 'windup') return; const k = 0.4 + 0.6 * e.atkT; g.save(); g.translate(e.x + Math.cos(e.atkA) * 20, e.y - 6 + Math.sin(e.atkA) * 18); g.scale(k, k); ART.brass(g, e.atkA, e.anim * 0.4, 0); g.restore(); } });
  add('dustdevil', 'weaving whirl', { w: 0.52, s: 1.25, r: 1.0, range: 190, cd: [1, 1.7], ss: 'charge', lock: 0.65, melee: 1, move: chase(38, 60, 280),
    fire(c) { c.sx = c.x; c.sy = c.y; c.dd = Math.max(60, dist(c.x, c.y, c.tx, c.ty)); sfx('dodge'); }, strike(c, dt) { const [x, y] = weave(c, c.atkT); dust(c, 'rgba(224,189,130,.8)', 0.9); if (atkMove(c, x - c.x, y - c.y) && dist(x, y, c.x, c.y) > 26) return {}; if (touch(c, { ka: c.atkA + c.side * 1.5, kb: 430 })) return {}; }, post(c) { c.side *= -1; },
    under(g, e) { if (e.atk === 'windup') { const q = Object.assign({}, e, { sx: e.x, sy: e.y, dd: Math.max(60, dist(e.x, e.y, e.tx, e.ty)) }), p = []; for (let i = 0; i <= 26; i++) p.push(...weave(q, i / 26)); tPath(g, p, e.atkT); } },
    over(g, e) { const k = e.atk === 'windup' ? e.atkT : e.atk === 'strike' ? 1 : 0; if (!k) return; g.save(); g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const h = i * 6, rx = (5 + i * 3) * k, o = Math.sin(e.anim * 7 + i * 0.7) * 3, a = e.anim * 15 + i * 0.9; g.strokeStyle = i % 2 ? 'rgba(143,104,58,.75)' : 'rgba(250,226,178,.95)'; g.lineWidth = 3; g.beginPath(); g.ellipse(e.x + o, e.y - h, rx, rx * 0.36, 0, a, a + 4.2); g.stroke(); } g.restore(); } });
  const weave = (c, u) => { const L = 215 * u, off = Math.sin((L / c.dd) * Math.PI) * 38 * c.side; return [c.sx + Math.cos(c.atkA) * L - Math.sin(c.atkA) * off, c.sy + Math.sin(c.atkA) * L + Math.cos(c.atkA) * off]; };
  add('urn', 'shatter pot', { w: 0.58, s: 0.2, r: 1.5, range: 132, cd: [1.2, 1.8], ws: 'rise', ss: 'up', rs: 'up', lock: 0.75, can: (c, d) => c.wake2 || d < 92, start(c) { c.wake2 = 1; }, move(c, dt, d) { c.state = 'idle'; c.moving = false; if (d > 230) c.wake2 = 0; },
    fire(c) { sfx('swing'); const dm = dmgOf(c), up = c.up; atkLob(c, c.x, c.y - 22, c.tx, c.ty, 0.66, 'pot', 23, { h: 62, onLand(h) { sfx('kill'); shake(2); burst(h.x, h.y, '#d99a6c', 10, 110); for (let i = 0; i < 6; i++) { const a = h.seed + i * TAU / 6; atkShot(c, h.x + Math.cos(a) * 8, h.y - 5 + Math.sin(a) * 8, a, 135, 'sherd', { r: 5, life: 0.42, col: '#d99a6c', dmg: Math.max(1, dm - 0.5) }); } } }); },
    under(g, e) { if (e.atk === 'windup') tRing(g, e.tx, e.ty, 23); } });
  // ----- Dungeon 3: the flooded one -----
  add('leech', 'latch', { w: 0.56, s: 0.4, r: 1.4, range: 112, cd: [1.4, 2], ws: 'rise', ss: 'up', rs: 'up', lock: 0.65, melee: 1, can: (c, d) => d < 108, move: lie(34),
    strike: (c, dt) => hopTo(c, dt, 34), land(c) { if (splat(c, 21, '#7fc7c0', { slow: 1, k: 0.5 })) { c.hp = Math.min(c.maxHp, c.hp + 4); c.latch = 1; floatText('+4', c.x, c.y - 34, '#ff8a96'); burst(P.x, P.y - 8, '#ff5d6c', 10, 80); } else c.latch = 0; },
    under(g, e) { if (e.atk === 'windup' || e.atk === 'strike') tRing(g, e.tx, e.ty, 21, wk(e)); },
    over(g, e) { if (e.atk === 'recover' && e.latch && e.atkT < 0.5) { const n = 6; for (let i = 0; i < n; i++) { const u = ((i / n) + e.anim * 1.5) % 1; circ(g, lerp(P.x, e.x, u), lerp(P.y - 12, e.y - 16, u) - Math.sin(u * Math.PI) * 14, 3.2 * (1 - e.atkT), i % 2 ? '#ff5d6c' : '#ff9aa6'); } } } });
  const orbAt = (e, i) => { const r = 18 + 108 * e.atkT, a = e.atkA + 0.6 + i * TAU / 3 + e.side * e.atkT * 7.6; return [e.x + Math.cos(a) * r, e.y + Math.sin(a) * r]; };
  add('angler', 'spiral lanterns', { w: 0.68, s: 2.1, r: 1.15, range: 122, cd: [1.4, 2.1], ss: 'windup', move: kite(60, 105, 44, 290), melee: 1,
    fire(c) { sfx('lantern'); }, strike(c) { for (let i = 0; i < 3; i++) { const [x, y] = orbAt(c, i); if (dist(x, y, P.x, P.y) < 17 && atkRay(c.x, c.y, Math.atan2(y - c.y, x - c.x), dist(x, y, c.x, c.y)) >= dist(x, y, c.x, c.y) - 12) atkHit(dmgOf(c), c.x, c.y, { melee: 1, ka: Math.atan2(P.y - y, P.x - x), kb: 200 }); } }, post(c) { c.side *= -1; },
    under(g, e) { if (e.atk === 'windup') tRing(g, e.x, e.y, 126, e.atkT); else if (e.atk === 'strike') { g.strokeStyle = RED(0.3); g.lineWidth = 1.5; g.setLineDash([5, 8]); g.beginPath(); g.arc(e.x, e.y, 126, 0, TAU); g.stroke(); g.setLineDash([]); for (let i = 0; i < 3; i++) { const [x, y] = orbAt(e, i); ell(g, x + 3, y + 3, 7, 3.4, 'rgba(24,26,78,.35)'); } } },
    over(g, e) { if (e.atk === 'windup') { circ(g, e.x, e.y - 26, 5 + 9 * e.atkT + Math.sin(e.anim * 26) * 1.5, 'rgba(255,226,122,.45)'); circ(g, e.x, e.y - 26, 3 + 4 * e.atkT, '#fff6c9'); } else if (e.atk === 'strike') for (let i = 0; i < 3; i++) { for (let q = 4; q >= 0; q--) { const [x, y] = orbAt({ x: e.x, y: e.y, atkA: e.atkA, side: e.side, atkT: Math.max(0, e.atkT - q * 0.014) }, i); circ(g, x, y - 8, 10 - q * 1.7, q ? 'rgba(120,214,240,' + (0.34 - q * 0.06) + ')' : 'rgba(255,240,170,.45)'); if (!q) { circ(g, x, y - 8, 6.4, '#ffd34e'); circ(g, x - 1, y - 9, 4.2, '#fff3b0'); circ(g, x - 2, y - 10, 1.7, '#ffffff'); } } } } });
  add('shellback', 'shockwave slam', { w: 0.78, s: 0.15, r: 1.35, range: 84, cd: [0.9, 1.5], lock: 0.5, melee: 1, move: chase(48, 46, 300, 18),
    fire(c, d) { sfx('bonk'); sfx('snap'); shake(8); burst(c.x, c.y, '#d9cfb6', 18, 150); if (d < 32) atkHit(dmgOf(c), c.x, c.y, { melee: 1 }); Atk.haz.push({ k: 'wave', x: c.x, y: c.y, r: 24, max: 116, speed: 170, t: 0, dmg: dmgOf(c), seed: rand(9) }); },
    under(g, e) { if (e.atk === 'windup') { tRing(g, e.x, e.y, 116, e.atkT); circ(g, e.x, e.y, 30, RED(0.25)); } } });
  // ----- Dungeon 4: the frozen one -----
  add('frostimp', 'three ice shards', { w: 0.62, s: 0.72, r: 0.95, range: 235, cd: [1.4, 2.1], ss: 'windup', move: kite(105, 170, 74, 320), fire(c) { c.n = 0; },
    strike(c) { while (c.n < 3 && c.atkT >= c.n * 0.46) { const [x, y] = impShard(c, c.n); c.n++; atkShot(c, x, y, Math.atan2(P.y - 6 - y, P.x - x), 250, 'shard', { r: 5, life: 1.2, col: '#dff4ff', ...chill(0.9) }); sfx('spark'); } },
    under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, 200, 14, e.atkT); }, over(g, e) { if (e.atk !== 'windup' && e.atk !== 'strike') return; const gone = e.atk === 'strike' ? e.n || 0 : 0; for (let i = gone; i < 3; i++) { const [x, y] = impShard(e, i), k = e.atk === 'windup' ? clamp(e.atkT * 3 - i * 0.7, 0, 1) : 1; g.save(); g.translate(x, y); g.scale(k, k); circ(g, 0, 0, 9, 'rgba(190,232,255,.35)'); ART.shard(g, Math.atan2(P.y - 6 - y, P.x - x), 0, 0); g.restore(); } } });
  const impShard = (c, i) => [c.x + (i - 1) * 17, c.y - 36 - (i === 1 ? 7 : 0) + Math.sin(c.anim * 5 + i) * 1.5];
  add('roller', 'wall crash', { w: 0.62, s: 2, r: 1.5, range: 250, cd: [0.8, 1.4], ss: 'charge', rs: 'dizzy', lock: 0.75, melee: 1, move: chase(42, 90, 320),
    strike(c, dt) { dust(c, '#ffffff', 0.8); if (atkMove(c, Math.cos(c.atkA) * 300 * dt, Math.sin(c.atkA) * 300 * dt)) { sfx('bonk'); shake(8); burst(c.x, c.y - 8, '#e8f7ff', 14, 130); for (let i = 0; i < 4; i++) { const a = rand(TAU), q = i ? rand(48, 100) : 0, x = P.x + Math.cos(a) * q, y = P.y + Math.sin(a) * q; if (!atkWall(x, y)) atkMark(c, x, y, 0.8 + i * 0.12, 20, 'icicle', { stay: 0.5, fx: { slow: 0.7 }, boom: (h) => { sfx('clink'); burst(h.x, h.y, '#dff4ff', 8, 100); } }); } return {}; } if (touch(c)) return { t: 0.9 }; },
    under(g, e) { if (e.atk === 'windup') tLane(g, e.x, e.y - 2, e.atkA, atkRay(e.x, e.y, e.atkA, 420), 30, e.atkT, 0); } });
  add('wraith', 'blink behind', { w: 0.95, s: 0.2, r: 1.1, range: 200, cd: [1.4, 2.1], lock: 0, melee: 1, move: chase(34, 70, 300),
    start(c) { c.blinked = 0; const b = Math.atan2(-P.fy, -P.fx); c.bx = c.x; c.by = c.y; for (const o of [0, 0.7, -0.7, 1.4, -1.4]) { const x = P.x + Math.cos(b + o) * 46, y = P.y + Math.sin(b + o) * 46; if (!atkWall(x, y) && atkTop(x, y) === atkTop(P.x, P.y) && atkRay(P.x, P.y, b + o, 46) >= 44) { c.bx = x; c.by = y; break; } } },
    wind(c, dt, d, dx, dy) { if (c.atkT < 0.42) { c.fade = c.atkT / 0.42; return; } if (!c.blinked) { c.blinked = 1; burst(c.x, c.y - 14, '#bfe3f2', 12, 80); c.x = c.bx; c.y = c.by; c.kx = c.ky = 0; burst(c.x, c.y - 14, '#ffffff', 14, 90); sfx('spark'); } c.fade = Math.max(0, 1 - (c.atkT - 0.42) * 6); if (c.atkT < 0.78) { const a = Math.atan2(P.y - c.y, P.x - c.x); c.dx = Math.cos(a); c.dy = Math.sin(a); c.atkA = a; } },
    fire(c) { c.fade = 0; sfx('swing'); if (inCone(c, 1.15, 60)) atkHit(dmgOf(c), c.x, c.y, { melee: 1, slow: 1.2 }); }, post(c) { c.fade = 0; }, rest(c) { c.fade = 0; },
    under(g, e) { if (e.atk !== 'windup') return; if (!e.blinked) { const k = e.atkT / 0.42; g.save(); g.translate(e.bx, e.by); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.strokeStyle = i ? 'rgba(150,205,235,.85)' : '#ffffff'; g.lineWidth = 3 - i * 0.6; g.beginPath(); const a = e.anim * 6 + i * 2.1; g.ellipse(0, 0, 8 + 14 * k - i * 2, (8 + 14 * k - i * 2) * 0.55, 0, a, a + 1.7); g.stroke(); } g.restore(); } else tSector(g, e.x, e.y, e.atkA, 1.15, 58, (e.atkT - 0.42) / 0.58); },
    over(g, e) { if (e.atk === 'strike') claw(g, e.x, e.y - 8, e.atkA, 52, 1.15, e.atkT, ['#5f9fbf', '#ffffff']); } });
  const claw = (g, x, y, a, r, half, k, col, dir = 1) => { g.save(); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const rr = r - i * 11, h = a + dir * lerp(-half, half, clamp(k * 1.25, 0, 1)); g.globalAlpha = 1 - k * 0.6; g.strokeStyle = col[0]; g.lineWidth = 7 - i; g.beginPath(); g.arc(x, y, rr, a - dir * half, h, dir < 0); g.stroke(); g.strokeStyle = col[1]; g.lineWidth = 3 - i * 0.5; g.beginPath(); g.arc(x, y, rr + 1, a - dir * half, h, dir < 0); g.stroke(); } g.restore(); };
  // ----- Dungeon 5: the clouds -----
  add('zephyr', 'inhale and burst', { w: 1.0, s: 0.18, r: 1.15, range: 118, cd: [1.4, 2.1], melee: 1, move: chase(44, 80, 300),
    wind(c, dt, d, dx, dy) { if (d < 135 && d > 20 && P.state !== 'dodge' && c.atkT < 0.85 && lvCanHit(c.x, c.y, P.x, P.y) && groundAtPx(P.x - dx * 14, P.y - dy * 14) !== G.EDGE) moveBody(P, -dx * 66 * dt, -dy * 66 * dt, P.r); if (Math.random() < 0.7) { const a = rand(TAU), q = rand(70, 125); parts.push({ x: c.x + Math.cos(a) * q, y: c.y - 8 + Math.sin(a) * q, vx: -Math.cos(a) * q * 3, vy: -Math.sin(a) * q * 3, life: 0.45, max: 0.45, color: 'rgba(255,255,255,.9)', size: 2.4 }); } },
    fire(c, d) { sfx('kill'); shake(4); ringFx(c.x, c.y - 4, 58, 'rgba(255,255,255,.95)', 0.3); burst(c.x, c.y - 10, '#ffffff', 18, 190); if (d < 60) atkHit(dmgOf(c), c.x, c.y, { melee: 1, ka: Math.atan2(P.y - c.y, P.x - c.x), kb: 460 }); },
    under(g, e) { if (e.atk !== 'windup') return; tRing(g, e.x, e.y, 56, e.atkT); g.save(); g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const u = 1 - ((e.anim * 1.4 + i / 6) % 1), a = i * 1.05 - u * 2.2, r = 56 + 62 * u; for (const [w, col] of [[4, 'rgba(70,100,160,' + 0.4 * (1 - u) + ')'], [2, 'rgba(255,255,255,' + 0.95 * (1 - u) + ')']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(e.x, e.y, r, a, a + 0.6); g.stroke(); } } g.restore(); },
    over(g, e) { if (e.atk === 'strike') { const k = e.atkT; for (const [w, col] of [[14 * (1 - k) + 2, 'rgba(120,160,220,.55)'], [7 * (1 - k) + 1, '#ffffff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(e.x, e.y - 4, 16 + 42 * k, 0, TAU); g.stroke(); } } } });
  add('talon', 'slash, slash, thrust', { w: 0.52, s: 0.2, r: 1.3, range: 72, cd: [0.8, 1.3], lock: 0.6, melee: 1, sT: (c) => (c.combo === 2 ? 0.3 : 0.18), move: chase(62, 50, 320, 18), fire(c) { sfx('swing'); c.got = 0; if (c.combo < 2 && inCone(c, 1.1, 62) && atkHit(dmgOf(c), c.x, c.y, { melee: 1 })) c.got = 1; },
    strike(c, dt) { const sp = c.combo === 2 ? 390 : 110; atkMove(c, Math.cos(c.atkA) * sp * dt, Math.sin(c.atkA) * sp * dt); if (c.combo === 2 && !c.got) { const [x, y] = front(c, 18); if (dist(x, y, P.x, P.y) < 20 && atkHit(dmgOf(c), c.x, c.y, { melee: 1 })) c.got = 1; } }, land: (c) => (c.combo < 2 ? { again: c.combo ? 0.48 : 0.42 } : {}),
    under(g, e) { if (e.atk === 'windup') { if (e.combo === 2) tLane(g, e.x, e.y - 2, e.atkA, 142, 26, e.atkT, 0); else tSector(g, e.x, e.y, e.atkA, 1.1, 60, e.atkT); } },
    over(g, e) { if (e.atk !== 'strike') return; if (e.combo < 2) claw(g, e.x, e.y - 10, e.atkA, 56, 1.1, e.atkT, ['#a87a2c', '#fff6d0'], e.combo ? -1 : 1); else { const [x, y] = front(e, 32); g.save(); g.translate(x, y - 10); g.rotate(e.atkA); poly(g, [-46, 0, -10, -9, 20, 0, -10, 9], 'rgba(255,236,180,.5)'); poly(g, [-14, -4, 16, 0, -14, 4], '#4c5668'); poly(g, [-14, -3.4, 14, -0.4, -14, 0], '#f6fbff'); g.restore(); } } });
  add('thunderhead', 'three chasing bolts', { w: 0.62, s: 1.0, r: 1.05, range: 260, cd: [1.6, 2.4], ss: 'windup', move: kite(100, 180, 48, 340), fire(c) { c.n = 0; },
    strike(c) { while (c.n < 3 && c.atkT >= c.n * 0.42) { c.n++; atkMark(c, P.x, P.y, 0.78, 25, 'bolt', { src: c, fx: { stun: 0.35 }, ox: P.x, oy: P.y - 1, boom: (h) => { sfx('kill'); shake(3); burst(h.x, h.y, '#fff6a0', 10, 130, 3); } }); sfx('spark'); } },
    over(g, e) { if (e.atk === 'windup' || e.atk === 'strike') arcs(g, e.x, e.y - 20, 15 + Math.sin(e.anim * 12) * 2, e.atk === 'strike' ? 5 : 1 + Math.floor(e.atkT * 4), e.anim); } });

  // ================= HOOKS =================
  // what each creature's journal entry says about it now
  const NOTES = {
    hog: 'A wild boar covered in spines. It shakes, then charges down the marked lane. Step aside: if it hits a wall it is dizzy for a while.',
    wisp: 'A glowing forest moth. It puffs up, then lets go a spark that drifts after you for a moment. Sidestep late, or swat the spark away.',
    snapper: 'It hides under water, where you cannot hurt it. It rises and spits a glob of poison where you stand, and the puddle stays poisonous. Move off, then hit it while it gasps.',
    tumble: 'A ball of thorns. It spins up on the spot, then shoots off and bounces from wall to wall. When it runs out of speed it is dizzy.',
    skitter: 'It digs under the sand, where you cannot hurt it. It pops up and whips its long tail out in a line. If it misses, the stinger is stuck in the ground.',
    frostmoth: 'It breathes out a cone of frost powder that slows you to a crawl. Get beside it, not in front.',
    snowball: 'It rolls at you and grows as it goes. Let it hit a wall and it bursts into snowballs, then sits there dazed.',
    lurker: 'It lives in the Hedge Maze and only moves while your back is turned. When you hear it rustle, turn round: a pounce you see coming never happens.',
    creeper: 'A rooted plant. It sends a root tunnelling after you, which bursts up where it catches you. Watch the mound of earth and step off it.',
    crab: 'A cave crab with an armored front. It froths slow bubbles that hang in the air. Pop them with your blade or go round, and strike its soft back.',
    bat: 'It hangs still in the dark until you come close, then swoops through you in a curve. The dotted line shows the path.',
    slime: 'A cave slime. It hops onto you and leaves sticky goo that slows you. Cut it and it splits in two.',
    mimic: 'It looks exactly like a chest until you step close. Then it spits three spinning coins in a fan. Slip between two of them.',
    toad: 'It shoots out its tongue in a straight line, and if it sticks it reels you in. A miss leaves the tongue lying there: hit it then.',
    jelly: 'It drifts close, glows, then lets off a ring of lightning that stuns you for a moment. Back away as it glows.',
    urchin: 'It rolls up close and fires its spines in every direction. It does the same if you hit it, so strike once and step back.',
    chestcrab: 'A hermit crab living in a treasure chest. It fires a cannonball that skips three times in a line. Step out sideways.',
    eel: 'It waits in a hole, then sweeps its whole body round. Step out of reach, then hit it before it pulls back.',
    deckhand: 'A skeleton sailor. It throws its own bones at the spot where you stand. Beat it and it pulls itself back together unless you smash the pile.',
    harpooner: 'It throws a harpoon on a rope, then hauls it back, and it hurts both ways. Step off the line and close in while it pulls.',
    golem: 'Fused sand that walks. It stamps, and a row of glass spikes runs along the ground at you. Break it and it shatters into smaller ones.',
    ray: 'It swims under the glass with only its fin showing, then leaps and crashes down on you. Step out of the ring, then hit it.',
    ram: 'A mountain ram. It stamps and sends three snow boulders rolling side by side. Slip through a gap or get out wide.',
    icebat: 'It flies over you and drops a row of icicles. Step sideways out of the row.',
    sprite: 'A knot of wind. It throws a blade of air that curves out and comes back, so watch behind you.',
    sentry: 'Living crystal. Nothing gets through its front. It gathers light, then fires a beam as long as the room. It turns slowly, so get behind it.',
    caller: 'It stands where no sword can reach and calls lightning onto marked ground. Sparks fork out from the strike. Shoot it.',
    shade: 'One of the things he made. It stands still while its shadow crawls to you across the floor. When the shadow stops, move.',
    slimelet: 'Small, slow and soft. It squashes down, then flops at you. Good practice.',
    thornling: 'A knot of thorns on six legs. It dashes three times in a row, aiming again each time. After the third it lies there dizzy.',
    sporecap: 'A mushroom that puffs out a poison cloud which drifts at you and hangs in the air. Go round it.',
    barkback: 'Slow, heavy and hard to stop. It brings a log down in front of it, and then has to pull it free. That is your chance.',
    scarab: 'A beetle of living brass. It rolls a brass ball that bounces off two walls. The dotted line shows where. You can swat it.',
    dustdevil: 'A twist of sand. It whirls at you in a weaving line and flings you sideways. Stand clear of the bends.',
    urn: 'It sits still as a clay jar until you walk past. It throws pots that shatter into flying pieces, so get well clear.',
    leech: 'It lies flat in a puddle, rears up and leaps. If it latches on, it drinks your health and heals itself.',
    angler: 'It lets go three lights that spiral outward. Slip between them, or stay outside the dashed ring.',
    shellback: 'A crab the size of a door, walking upright. Its slam sends a ring running along the floor. Roll through the ring or be far away.',
    frostimp: 'Small, quick and spiteful. It holds three ice shards over its head and throws them one after another. Keep moving sideways.',
    roller: 'A ball of packed ice with something angry inside. It rolls until it hits a wall, and that brings icicles down from the roof. Then it is dizzy.',
    wraith: 'Cold given a shape. It fades out and comes back behind you with its claws up. Watch for the swirl on the floor.',
    zephyr: 'A scrap of wind with eyes. It breathes in and drags you toward it, then bursts. Run against the pull, or roll away.',
    talon: "One of the Storm Hawk's guard. Slash, slash, thrust, always in that order. Strike after the thrust.",
    thunderhead: 'A small dark cloud with a temper. It drops three bolts, each one where you just were. Do not stop walking.',
  };
  Object.keys(NOTES).forEach((k) => { if (CREATURES[k]) CREATURES[k].note = NOTES[k]; });
  const TIPS = { hog: 'A Spine Boar. When it shakes, it is about to charge down the red lane. Step out of it, then hit back.', wisp: 'A Spark Moth. It puffs up, then lets go a spark that drifts after you. You can hit sparks away.', tumble: 'A Tumble Thorn. It spins on the spot, then bounces from wall to wall. Hit it when it is dizzy.', skitter: 'That moving dust pile is a Dune Scorpion. Its tail whips out in a line. If it misses, it is stuck: hit it then.', snapper: 'Bubbles in the water mean a Marsh Snapper. It spits poison where you stand. You cannot hurt it until it comes up.',
    lurker: 'A Hedge Lurker. It only moves while you are not facing it. Turn and face it, and it freezes.', creeper: 'A Thorn Creeper. Its root tunnels after you. When the mound reaches you, step away.', bat: 'A Glow Bat. It swoops through you in a curve. Step off the dotted line, then hit it while it hovers.', toad: 'A Bog Toad. Its tongue shoots out in a line and reels you in. Step aside, then hit it.', slime: 'A Split Slime. It hops on you and leaves sticky goo. Each one you cut becomes two smaller ones.', crab: 'Its shell blocks hits from the front. Go round its bubbles and strike from behind.',
    s_jelly: 'A Jelly Drifter. When it glows, step back: it lets off a ring of lightning.', s_eel: 'A Reef Eel. It sweeps its whole body round. Step out of reach, then hit it before it hides again.', s_deckhand: 'A Drowned Deckhand. It throws bones at where you stand. When it falls, smash the pile of bones or it gets back up.', s_harpooner: 'A Drowned Harpooner. The harpoon comes back on its rope, so stay off the line.', s_golem: 'A Glass Golem. Glass spikes run along the ground from its stamp. It shatters into smaller ones.', s_ray: 'A Dune Ray. Watch the fin. It leaps out and lands on you, so step out of the ring.', s_sentry: 'A Crystal Sentry. Nothing gets through its front, not even arrows. Stay out of its beam and get behind it.', s_shade: 'A Hollow Shade. He made these. Its shadow crawls to you. When it stops, move.' };
  const to = tipOnce; tipOnce = function (id, msg) { return to(id, TIPS[id] || msg); };

  const fs = fireShot; fireShot = function (x, y, dx, dy, speed, kind) { fs(x, y, dx, dy, speed, kind); const s = shots[shots.length - 1]; s.t = 0; s.by = curC ? curC.type : ''; };
  const dcr = damageCreature; damageCreature = function (c, dmg, dx, dy) { const hp = c.hp; dcr(c, dmg, dx, dy); const A = ATK[c.type]; if (A && A.onHit && !c.dead && c.hp < hp) A.onHit(c, dx, dy); };
  const us = updateShots; updateShots = function (dt) {
    for (const s of shots) { s.t = (s.t || 0) + dt; if (s.upd && !s.dead) s.upd(s, dt); }
    const was = shots; us(dt);
    for (const s of was) if (s.dead && s.end) s.end(s);
    atkTick(dt);
  };
  const clear = () => { Atk.haz = []; Object.assign(Atk.st, { slow: 0, stun: 0, poison: 0 }); };
  const sc = spawnCreatures; spawnCreatures = function () { clear(); sc(); };
  const rs = respawn; respawn = function () { clear(); rs(); };
  const ut = useTonic; useTonic = function () { const n = S.p.tonics; ut(); if (S.p.tonics < n) Atk.st.poison = 0; }; // a tonic cures poison
  // slowed: you walk slower. shocked: for a moment you cannot act. Saved stats are never touched.
  const up = updatePlayer; updatePlayer = function (dt) {
    const st = Atk.st, mx = Input.mx, my = Input.my, pr = Input.pressed;
    if (st.stun > 0) { Input.mx = Input.my = 0; Input.pressed = {}; }
    else if (st.slow > 0 && P.state !== 'dodge') { const m = Math.hypot(mx, my); if (m > 0.18) { const k = Math.max(0.2 / m, Math.min(1, 1 / m) * st.k); Input.mx = mx * k; Input.my = my * k; } }
    up(dt);
    Input.mx = mx; Input.my = my; Input.pressed = pr;
  };
  // two bosses of the open world and the caves get a second trick
  const sn = AI.snapper; AI.snapper = function (c, dt, d, dx, dy, hid) { // Old Ironjaw coughs up lumps of bog iron after a bite
    const was = c.state; sn(c, dt, d, dx, dy, hid);
    if (c.type === 'ironjaw' && was === 'snap' && c.state === 'gasp') { sfx('roar'); const n = c.hp < c.maxHp * 0.5 ? 6 : 4; for (let i = 0; i < n; i++) { const a = rand(TAU), q = i ? rand(40, 95) : 0; atkLob(c, c.x, c.y - 20, P.x + Math.cos(a) * q, P.y + Math.sin(a) * q, 0.8 + i * 0.16, 'cannon', 22, { h: 90, onLand(h) { sfx('bonk'); shake(3); burst(h.x, h.y, '#bfe9ee', 10, 100); } }); } }
  };
  const mi = AI.mimic; AI.mimic = function (c, dt, d, dx, dy, hid) { // the Tomb Mimic throws grave gold every third landing
    const was = c.state; mi(c, dt, d, dx, dy, hid);
    if (c.type === 'mimicking' && was === 'hop' && c.state === 'recover') { c.hops = (c.hops || 0) + 1; if (c.hops % 3 === 0) { c.t = 1.1; sfx('coin'); const o = rand(TAU); for (let i = 0; i < 10; i++) atkShot(c, c.x, c.y - 14, o + i * TAU / 10, 165, 'coin', { r: 6, life: 1.3, col: '#ffd65a' }); } }
  };

  // ---------- Drawing ----------
  const dt0 = drawTelegraph; drawTelegraph = function (g, e) { const A = ATK[e.type]; if (!A) return dt0(g, e); if (A.under && e.atk) { g.save(); A.under(g, e); g.restore(); } };
  const dc = drawCreature; drawCreature = function (g, e) { if (!(e.fade > 0)) return dc(g, e); if (e.fade > 0.97) return; const a = g.globalAlpha; g.globalAlpha = a * (1 - e.fade); dc(g, e); g.globalAlpha = a; };
  const dv = drawVeil; drawVeil = function (c, x0, y0, x1, y1) { dv(c, x0, y0, x1, y1); for (const h of Atk.haz) if (h.x > x0 - 60 && h.x < x1 + 60 && h.y > y0 - 60 && h.y < y1 + 60) hazUnder(c, h); };
  // enemy shots are drawn here, not by the frame loop: they are hidden from it, drawn just after the particles, then put back for the lighting pass
  const lm = labMask; labMask = function (c, x0, y0, vw, vh) {
    if (Atk.held) { shots = Atk.held; Atk.held = null; }
    for (const e of creatures) { const A = ATK[e.type]; if (A && A.over && e.atk && e.atk !== 'idle' && !e.dead && !veiled(e.x, e.y) && e.x > x0 - 280 && e.x < x0 + vw + 280 && e.y > y0 - 280 && e.y < y0 + vh + 280) { c.save(); A.over(c, e); c.restore(); } }
    for (const h of Atk.haz) { c.save(); hazOver(c, h); c.restore(); }
    for (const s of shots) if (!s.friendly && s.x > x0 - 30 && s.x < x0 + vw + 30 && s.y > y0 - 30 && s.y < y0 + vh + 30) { ell(c, s.x + 4, s.y + 11, s.r * 0.9, s.r * 0.45, 'rgba(24,26,78,.3)'); drawArt(c, shotArt(s), s.x, s.y, Math.atan2(s.vy, s.vx), s.t || 0, s.seed); }
    if (Game.mode === 'play') status(c);
    lm(c, x0, y0, vw, vh);
  };
  const status = (c) => {
    const st = Atk.st, t = Game.time;
    if (st.slow > 0) { // clumps of snow (or goo) stuck round your boots
      const col = st.goo > 0 ? ['#2f7a68', '#7fd3b8', '#e2fff6'] : ['#7f9cc4', '#d6e8f8', '#ffffff']; c.globalAlpha = Math.min(1, st.slow * 2);
      for (let i = 0; i < 6; i++) { const q = i * 1.047 + 0.3, x = P.x + Math.cos(q) * 10, y = P.y - 1 + Math.sin(q) * 4, r = 2.8 + (i % 3) * 0.7; ell(c, x + 0.5, y + 0.8, r + 0.7, r * 0.85, col[0]); ell(c, x, y, r, r * 0.76, col[1]); ell(c, x - r * 0.3, y - r * 0.28, r * 0.45, r * 0.3, col[2]); }
      c.globalAlpha = 1;
    }
    if (st.poison > 0) for (let i = 0; i < 3; i++) { const u = (t * 0.9 + i / 3) % 1; c.globalAlpha = 1 - u; circ(c, P.x - 9 + i * 9, P.y - 34 - u * 14, 2 + u * 2, '#5f9a2e'); circ(c, P.x - 9.6 + i * 9, P.y - 34.8 - u * 14, 1 + u, '#c8f08a'); c.globalAlpha = 1; }
    if (st.stun > 0) { c.save(); arcs(c, P.x, P.y - 16, 15, 5, t); c.restore(); }
  };
  const rd = render; render = function (dt) { Atk.held = shots; shots = shots.filter((s) => s.friendly); try { rd(dt); } finally { if (Atk.held) { shots = Atk.held; Atk.held = null; } } };
}
