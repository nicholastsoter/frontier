'use strict';
/* sky_fall.js: in the Sky Islands you can walk, roll, be blown or be knocked off the edge.
   Only the explorer falls. He loses hearts and comes back on firm ground a little in from the edge.
   Everything here is limited to the sky zone (skInSky in style_sky.js): the dungeons and the Hollow keep their own rules. */

const SkyFall = {
  hearts: 3,        // what a fall costs
  over: 8,          // px the feet must be past the edge on every side before he drops
  inset: 25,        // px of ground wanted all round the place he comes back to
  calm: 1.7,        // seconds without wind, and without being hurt, after coming back
  tip: 0.2, drop: 0.95, end: 1.2, // the moments of the fall, in seconds
  on: null,         // the fall in progress: { t, x, y, ux, uy, back }
  ground: null,     // the last place he had ground under his feet
  still: 0,
};
{
  const F = SkyFall;
  const inSky = (x, y) => skInSky(Math.floor(x / TILE), Math.floor(y / TILE));
  const live = (tx, ty) => SkyB.holds(tx, ty); // cloud that comes and goes (sky_isles.js)
  const open = (x, y) => groundAtPx(x, y) === G.VOID;                                                   // no ground on the map here
  const air = (x, y) => open(x, y) && !live(Math.floor(x / TILE), Math.floor(y / TILE));                 // nothing at all to stand on
  F.passing = (tx, ty) => SkyB.is(tx, ty);
  /** No falling while the game is telling a story, or in the scene with the thief: the edges are solid then, as they always were. */
  const quiet = () => Game.mode !== 'play' || !!Game.cine || Game.dead > 0 || !!Game.hold || Saga.lock || !!Saga.story || !!Saga.ending || Saga.theftT > 0 || uiBusy();

  // ---------- The edge lets the explorer through, and nobody else ----------
  let through = false, mine = false;
  const rb = resolveBody; resolveBody = function (e, r, fly) { through = e === P && !fly && !F.on && inSky(e.x, e.y) && !quiet(); mine = e === P && !fly; const hit = rb(e, r, fly); through = mine = false; return hit; };
  const sr = solidRect; solidRect = function (tx, ty) { return mine && inMap(tx, ty) && W.ground[ti(tx, ty)] === G.VOID && skInSky(tx, ty) && (through || live(tx, ty)) ? null : sr(tx, ty); };

  // ---------- Where to come back ----------
  /** Firm ground: something solid underfoot on every side, no wall, tree or chest in the way, nothing that comes and goes. */
  const firm = (x, y, m) => {
    const lv = lvOf(Math.floor(x / TILE), Math.floor(y / TILE));
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) {
      const X = x + a * m, Y = y + b * m, tx = Math.floor(X / TILE), ty = Math.floor(Y / TILE);
      if (!skInSky(tx, ty) || open(X, Y) || (F.passing && F.passing(tx, ty))) return false;
      if ((a * a + b * b) * m > 11 ? false : !walkable(tx, ty) || pointSolid(X, Y) || faceAt(tx, ty) || lvOf(tx, ty) !== lv) return false;
    }
    if (faceAt(Math.floor(x / TILE), Math.floor(y / TILE)) || !walkable(Math.floor(x / TILE), Math.floor(y / TILE))) return false;
    for (const [a, b] of [[11, 0], [-11, 0], [0, 11], [0, -11]]) { const tx = Math.floor((x + a) / TILE), ty = Math.floor((y + b) / TILE); if (!walkable(tx, ty) || lvOf(tx, ty) !== lv || faceAt(tx, ty)) return false; }
    return !W.solids.some((p) => !p.gone && dist(p.x, p.y, x, y) < p.r + P.r + 5) && !W.props.some((p) => p.kind === 'zdoor' && dist(p.x, p.y, x, y) < 48);
  };
  const reach = (ax, ay, bx, by) => { // can he be put there without crossing open air or a ledge?
    const n = Math.ceil(dist(ax, ay, bx, by) / 8), lv = lvOf(Math.floor(ax / TILE), Math.floor(ay / TILE));
    for (let i = 1; i <= n; i++) { const x = lerp(ax, bx, i / n), y = lerp(ay, by, i / n), tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (open(x, y) || faceAt(tx, ty) || lvOf(tx, ty) !== lv) return false; } return true;
  };
  /** The nearest firm place to a point: tile centres and tile corners, so the middle of a two-wide bridge counts. */
  function firmNear(x, y, strict) {
    let best = null, bd = 1e9; const cx = Math.round(x / 16), cy = Math.round(y / 16);
    for (const m of [F.inset, 15]) {
      for (let j = -26; j <= 26; j++) for (let i = -26; i <= 26; i++) { const X = (cx + i) * 16, Y = (cy + j) * 16, d = dist(X, Y, x, y); if (d >= bd || d > 420 || !firm(X, Y, m) || (strict && !reach(x, y, X, Y))) continue; bd = d; best = [X, Y]; }
      if (best) return best;
    }
    return null;
  }
  F.spot = () => { const g = F.ground; return (g && inSky(g[0], g[1]) && (firmNear(g[0], g[1], true) || (F.sure && inSky(F.sure[0], F.sure[1]) && F.sure) || firmNear(g[0], g[1], false))) || F.home(); };
  F.home = () => { const d = ZONES.find((z) => z.id === 'sky'), p = W.props.find((q) => q.kind === 'zdoor' && q.zone === 'sky'); return p ? [p.to[0] * TILE, p.to[1] * TILE] : d ? firmNear(P.x, P.y, false) : [P.x, P.y]; };
  F.firm = firm; F.firmNear = firmNear;

  // ---------- Falling ----------
  const gone = () => { const x = P.x, y = P.y, m = F.over; return air(x, y) && air(x - m, y) && air(x + m, y) && air(x, y - m + 1) && air(x, y + m - 1); };
  function start() {
    const l = F.last && dist(F.last[0], F.last[1], P.x, P.y) < 40 ? F.last : null, g = l || F.ground || [P.x, P.y], d = Math.hypot(P.x - g[0], P.y - g[1]) || 1;
    F.on = { t: 0, x: P.x, y: P.y, ux: (P.x - g[0]) / d, uy: (P.y - g[1]) / d, back: F.spot(), puff: 0 };
    P.state = 'move'; P.moving = false; P.kx = P.ky = 0; P.slide = null; P.pushT = 0; LvHop.on = false; Input.pressed = {}; Game.target = null; sfx('skyfall');
    for (let i = 0; i < 5; i++) parts.push({ x: g[0] + rand(-8, 8), y: g[1] + rand(-2, 5), vx: rand(-30, 30), vy: rand(10, 50), life: 0.5, max: 0.5, color: i % 2 ? '#d9d6ee' : '#9ad88a', size: rand(1.5, 3) }); // crumbs off the edge
  }
  function land() {
    const [x, y] = F.on.back; S.p.hp = Math.max(0, S.p.hp - F.hearts); P.x = x; P.y = y; P.kx = P.ky = 0; Saga.safe = [x, y]; F.ground = [x, y]; Game.redFlash = 0.35; sfx('hurt'); floatText('-' + F.hearts, x, y - 34, '#ff8a96');
    if (S.p.hp <= 0) { F.on.lost = 1; Game.dead = 2.2; } // out of hearts: the usual defeat, and he is not drawn until he wakes
    else { F.on = null; F.still = F.calm; P.inv = Math.max(P.inv, F.calm); P.fy = 1; P.fx = 0; ringFx(x, y, 26, 'rgba(255,255,255,.8)', 0.35); burst(x, y, '#ffffff', 8, 60, 3, 0.35); }
    refreshHUD();
  }
  const up = updatePlayer; updatePlayer = function (dt) {
    const f = F.on;
    if (F.glide) return soar(dt);
    if (!f) { up(dt); F.still = Math.max(0, F.still - dt); look(); return; }
    if (f.lost) return;
    f.t += dt; Input.pressed = {}; P.moving = false; P.inv = Math.max(P.inv, 0.2);
    if (f.t > F.drop && !f.puff) { f.puff = 1; const [x, y] = F.at(f.t); ringFx(x, y, 24, 'rgba(255,255,255,.75)', 0.4); burst(x, y, '#ffffff', 10, 70, 4, 0.5); }
    if (f.t >= F.end) land();
  };
  function look() { // called after every step he takes
    if (!inSky(P.x, P.y)) { F.ground = F.sure = null; return; }
    if (quiet() || LvHop.on || F.glide) return;
    if (!open(P.x, P.y)) { F.ground = [P.x, P.y]; if (firm(P.x, P.y, F.inset)) F.sure = [P.x, P.y]; } else if (gone()) start(); else if (live(Math.floor(P.x / TILE), Math.floor(P.y / TILE))) F.last = [P.x, P.y];
  }
  // wind and blows land after he has moved, so look once more when the rest of the world has had its turn
  const us = updateSystems; updateSystems = function (dt) { if (F.on) { Input.pressed = {}; Game.target = null; } if (!quiet()) SkyB.tick(dt); gust(dt); us(dt); if (F.on || F.glide) Game.target = null; else if (!Game.dead) look(); };
  const hp = hurtPlayer; hurtPlayer = function (d, x, y) { return F.on || F.glide ? false : hp(d, x, y); };
  const rs = respawn; respawn = function () { F.on = F.glide = null; F.ground = F.sure = null; rs(); };

  // ---------- Wind: it builds, so you can see it coming, and a man standing still leans into it ----------
  let warned = 0;
  function gust(dt) {
    if (!inSky(P.x, P.y)) { Saga.gustK = 1; return; }
    const w = Game.time % 10, cloud = groundAtPx(P.x, P.y) === G.CLOUD || SkyB.is(Math.floor(P.x / TILE), Math.floor(P.y / TILE)), lean = P.moving ? 1 : 0.36;
    Saga.gustK = F.on || F.glide || F.still > 0 || quiet() ? 0 : clamp((w - 6.6) / 0.9, 0, 1) * clamp((10 - w) / 0.5, 0, 1) * lean * (cloud ? 0.62 : 0.7);
    if (w > 5.3 && w < 6.6) { if (!warned) { warned = 1; sfx('skywind'); } if (Math.random() < dt * 14 * (w - 5)) parts.push({ x: P.x + rand(-260, 260), y: P.y + rand(-170, 170), vx: Saga.windDir * 210, vy: 0, life: 0.6, max: 0.6, color: 'rgba(255,255,255,.45)', size: 1.4 }); } // the first threads of wind
    else if (w <= 5.3) warned = 0;
  }
  SFX.skyfall = () => { noise(0.95, 0.16, 2400, 0.12, -2100, 0.9); tone(620, 0.8, 'sine', 0.07, -470, 0.14, 0.3); };
  SFX.skywind = () => { noise(1.5, 0.05, 380, 0, 900, 1.4); };

  // ---------- The glider: from a stone lip out over the clouds to the far side ----------
  function soar(dt) {
    const g = F.glide; g.t += dt; const k = clamp(g.t / g.d, 0, 1), e = k * k * (3 - 2 * k) * 0.5 + k * 0.5, a = Math.atan2(g.y1 - g.y0, g.x1 - g.x0); Input.pressed = {}; P.moving = false; P.inv = Math.max(P.inv, 0.3); P.state = 'move'; P.kx = P.ky = 0;
    P.x = lerp(g.x0, g.x1, e); P.y = lerp(g.y0, g.y1, e) + Math.sin(k * Math.PI * 2) * 10; P.fx = Math.cos(a); P.fy = Math.sin(a); g.up = Math.sin(k * Math.PI) * 34;
    if (Math.random() < dt * 22) parts.push({ x: P.x + rand(-12, 12), y: P.y - 24 - g.up + rand(-6, 6), vx: -P.fx * 90, vy: -P.fy * 90, life: 0.5, max: 0.5, color: 'rgba(255,255,255,.75)', size: 2 });
    if (k >= 1) { P.x = g.x1; P.y = g.y1; F.glide = null; F.ground = [P.x, P.y]; F.still = 0.6; Saga.safe = [P.x, P.y]; burst(P.x, P.y, '#ffffff', 8, 60, 3, 0.35); shake(1.5); saveState(); }
  }
  const can = sagaCan; sagaCan = function (p) { if (p.kind === 'sklip') return !!S.tools.glider && !F.on && !F.glide; return can(p); };
  const act = sagaInteract; sagaInteract = function (p) {
    if (p.kind === 'sklip') { const x1 = p.to[0] * TILE, y1 = p.to[1] * TILE; F.glide = { t: 0, x0: P.x, y0: P.y, x1, y1, d: 0.5 + dist(P.x, P.y, x1, y1) / 250, up: 0 }; sfx('dodge'); sfx('skywind'); return true; }
    if (p.skview) { sfx('ui'); say('Spyglass', ['Miles of cloud, and green land under it. That smudge by the water is Base Camp.', 'To the east there is a town of white stone on the largest island. Its great stair faces you.', 'North of the town, very small and very high up, something purple is shining.']); return true; }
    return act(p);
  };
  const ar = sagaArrow; sagaArrow = function (s, dt) { ar(s, dt); if (!s.dead) for (const p of W.props) if (p.kind === 'skchime' && dist(s.x, s.y, p.x, p.y - 22) < 22 && !S.flags['skb_' + p.br]) { S.flags['skb_' + p.br] = 1; p.rung = Game.time; s.dead = true; sfx('bell'); sfx('solve'); burst(p.x, p.y - 22, '#fff6c9', 16, 120); ringFx(p.x, p.y - 20, 70, 'rgba(255,246,201,.9)', 0.7); saveState(); } };

  const ub = useBow; useBow = function () { // a chime you are facing draws the shot, as the glowing targets do
    let q = null; if (inSky(P.x, P.y)) for (const p of W.props) if (p.kind === 'skchime' && !S.flags['skb_' + p.br]) { const d = Math.hypot(p.x - P.x, p.y - 14 - P.y); if (d < 370 && Math.abs(angDiff(Math.atan2(p.y - 14 - P.y, p.x - P.x), Math.atan2(P.fy, P.fx))) < 0.5) q = [(p.x - P.x) / d, (p.y - 14 - P.y) / d]; }
    if (!q) return ub(); const k = [P.fx, P.fy]; [P.fx, P.fy] = q; try { ub(); } finally { [P.fx, P.fy] = k; }
  };

  // ---------- Loot never drifts out of reach ----------
  const ud = updateDrops; updateDrops = function (dt) { const was = drops.map((d) => [d, d.x, d.y]); ud(dt); for (const [d, x, y] of was) if (inSky(d.x, d.y) && open(d.x, d.y) && !open(x, y)) { d.x = x; d.y = y; d.vx = d.vy = 0; } };

  // ---------- Saves: never in mid-air, never on the very edge ----------
  const ss = saveState; saveState = function () {
    if (!S || Game.mode !== 'play' || !inSky(P.x, P.y)) return ss();
    const x = P.x, y = P.y, q = F.glide ? [F.glide.x1, F.glide.y1] : F.on ? F.on.back : firm(x, y, 12) ? null : F.sure || firmNear(x, y, false);
    if (q) { P.x = q[0]; P.y = q[1]; } try { ss(); } finally { P.x = x; P.y = y; }
  };
  const res = sagaResume; sagaResume = function () { res(); F.on = F.glide = null; { const o = S.cave === 'sky' && skyOldSpot(P.x, P.y); if (o) { P.x = o[0]; P.y = o[1]; Game.cam.x = P.x; Game.cam.y = P.y; Saga.safe = [P.x, P.y]; } } F.ground = F.sure = null; if (inSky(P.x, P.y) && !firm(P.x, P.y, 12)) { const q = firmNear(P.x, P.y, false) || F.home(); P.x = q[0]; P.y = q[1]; Game.cam.x = P.x; Game.cam.y = P.y; Saga.safe = [P.x, P.y]; } };

  // ---------- Drawing ----------
  F.at = (t) => { const f = F.on, k = clamp((t - F.tip) / (F.drop - F.tip), 0, 1), q = clamp(t / F.tip, 0, 1), north = f.uy < -0.5; return [f.x + f.ux * (q * 5 + k * 16), f.y + f.uy * (q * 4 + k * 8) + (north ? k * k * 10 : k * k * 58), k, q]; };
  const dp = drawPlayer; drawPlayer = function (c) {
    if (F.glide) { const g = F.glide, x = P.x, y = P.y, w = Math.sin(Game.time * 9) * 2, s = P.fx < 0 ? -1 : 1, k = 1 - g.up / 60; ell(c, x + 4, y + 26, 15 * k, 5 * k, 'rgba(60,64,150,' + (0.26 * k).toFixed(2) + ')'); const Y = y - g.up; // the cloak, full of wind, with him slung under it
      const sail = (dy, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - 38, Y - 38 + w + dy); c.quadraticCurveTo(x - 20, Y - 66 + dy, x, Y - 64 + dy); c.quadraticCurveTo(x + 20, Y - 66 + dy, x + 38, Y - 38 - w + dy); c.quadraticCurveTo(x + 24, Y - 48 + dy, x + 13, Y - 42 + dy); c.quadraticCurveTo(x, Y - 52 + dy, x - 13, Y - 42 + dy); c.quadraticCurveTo(x - 24, Y - 48 + dy, x - 38, Y - 38 + w + dy); c.fill(); };
      line(c, x - 36, Y - 38 + w, x - 8, Y - 21, '#e8d9a8', 1.3); line(c, x + 36, Y - 38 - w, x + 8, Y - 21, '#e8d9a8', 1.3); const keep = [P.y, P.moving, P.inv]; P.y = Y; P.inv = 0; c.save(); c.beginPath(); c.rect(x - 60, Y - 80, 120, 82); c.clip(); try { dp(c); } finally { [P.y, P.moving, P.inv] = keep; } c.restore();
      sail(2.4, '#22335e'); sail(0, '#4a6cae'); c.save(); c.translate(0, -2); c.globalAlpha = 0.9; sail(-1, '#6f93d2'); c.restore(); for (const q of [-24, -12, 0, 12, 24]) line(c, x + q * 0.4, Y - 64, x + q, Y - 47 - Math.abs(q) * 0.1, 'rgba(24,36,84,.4)', 1.1); line(c, x - 30, Y - 50, x, Y - 65, '#d6e6ff', 1.4); return; }
    const f = F.on; if (!f) return dp(c); if (f.lost) return;
    const [x, y, k, q] = F.at(f.t); if (k >= 1) return;
    const sc = 1 - 0.86 * k * k * (3 - 2 * k) - k * 0.06, side = f.ux >= 0 ? 1 : -1, keep = [P.x, P.y, P.inv, P.moving, P.walk, P.lantern];
    c.save(); c.globalAlpha = clamp((1 - k) * 4, 0, 1); c.translate(x, y - 16 * sc); c.rotate(side * (q * 0.38 + k * 2.6)); c.scale(sc, sc);
    c.beginPath(); c.rect(-60, -80, 120, 98.5); c.clip(); // feet and up: he throws no shadow on thin air
    P.x = 0; P.y = 16; P.inv = 0; P.moving = true; P.walk = f.t * 26; // legs kicking
    try { dp(c); } finally { [P.x, P.y, P.inv, P.moving, P.walk, P.lantern] = keep; } c.restore();
  };
}
