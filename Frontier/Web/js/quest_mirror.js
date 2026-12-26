'use strict';
/* quest_mirror.js: the Mirror Court in the desert. One new idea on top of turning mirrors: one mirror stands on a stone
   block and has to be pushed to the right square. Gold ring = turn it. Stone block = push it.
   Load this file last, just before main.js: it refits the court after the rest of the world has been built, so nothing
   outside the court moves. It replaces the old mirror layout that world.js still lays down first from MIRROR in data.js. */

const COURT = {
  x0: 49, y0: 101, w: 7, h: 7, emit: 5, door: [52, 108],
  // . floor   # rock   t / T mirror you can turn (starts as / or \)   p / P mirror on a block (always / or \)   A crystal
  rows: ['.A.#...', '.......', '.t.....', '...#...', '.t.P...', '.....T.', '.......'],
  solved: { m: [1, 0, 0], b: [[5, 2]] }, // used to show the court solved in older saves
};

{
  const C = COURT, INK = '24,26,78';
  const inCourt = (x, y, m = 0) => x >= (C.x0 - 1 - m) * TILE && x < (C.x0 + C.w + 1 + m) * TILE && y >= (C.y0 - 1 - m) * TILE && y < (C.y0 + C.h + 1 + m) * TILE;
  const cell = (cx, cy) => (cx < 0 || cy < 0 || cx >= C.w || cy >= C.h ? '#' : C.rows[cy][cx]);
  const solvedNow = () => !!(S && S.flags.mirrorSolved);
  const blocks = () => W.blocks.filter((b) => b.room === 'court');
  const Q = { lit: false, keep: 0, len: 0, t0: -9, pts: [] };

  // ---------- Building ----------
  function buildCourt() {
    const old = new Set(W.props.filter((p) => p.kind === 'mirror' || p.kind === 'emitter' || (p.kind === 'crystal' && inCourt(p.x, p.y, 1))));
    W.props = W.props.filter((p) => !old.has(p)); W.solids = W.solids.filter((p) => !old.has(p));
    W.mirrors = []; W.court = { x0: C.x0, y0: C.y0 }; W.beam = []; W.beamHit = false;
    const add = (kind, x, y, extra) => { const p = addProp(kind, x, y, extra); if (p.r > 0) W.solids.push(p); return p; };
    for (let cy = -1; cy <= C.h; cy++) for (let cx = -1; cx <= C.w; cx++) {
      const x = C.x0 + cx, y = C.y0 + cy, i = ti(x, y), ch = cell(cx, cy), door = x === C.door[0] && y === C.door[1], wall = ch === '#' && !door;
      W.ground[i] = G.STONE; W.obj[i] = wall ? O.WALL : O.NONE; W.reach[i] = wall ? 0 : 1;
      if (ch === 't' || ch === 'T') {
        const s = ch === 'T' ? 1 : 0, m = { tx: x, ty: y, s, s0: s, a: s, court: 1 };
        W.mirrors.push(m); add('mirror', x + 0.5, y + 0.62, { r: 14, act: 'Turn mirror', m });
      } else if (ch === 'p' || ch === 'P') W.blocks.push({ tx: x, ty: y, ox: 0, oy: 0, home: [x, y], room: 'court', s: ch === 'P' ? 1 : 0 });
      else if (ch === 'A') add('crystal', x + 0.5, y + 0.62, { r: 14, court: ch });
    }
    const e = ti(C.x0 - 1, C.y0 + C.emit); W.obj[e] = O.NONE; W.ground[e] = G.CLIFF; W.reach[e] = 0;
    addProp('emitter', C.x0 - 0.5, C.y0 + C.emit + 0.8, { r: 0 });
    add('lever', 49.7, 109.7, { r: 6, act: 'Reset the court', room: 'court' });
    add('note', 50.9, 109.7, { r: 7, act: 'Read', tablet: true, court: 'tablet' });
    const chest = W.props.find((p) => p.kind === 'chest' && p.lock === 'mirrorSolved');
    if (chest) chest.lockMsg = 'The lid is locked by a stone latch. Inside the court, turn and push the mirrors until the beam of light reaches the crystal.';
  }
  /** Put every mirror and the block back to the start. */
  function resetCourt() {
    W.mirrors.forEach((m) => { m.s = m.s0; });
    blocks().forEach((b) => { b.tx = b.home[0]; b.ty = b.home[1]; b.ox = b.oy = 0; });
    traceBeam();
  }

  // ---------- The beam ----------
  /** Follow the light. Points are world pixels. Also says if it reaches the crystal. */
  function follow() {
    const px = (cx, cy) => [(C.x0 + cx + 0.5) * TILE, (C.y0 + cy + 0.5) * TILE - 6];
    let x = -1, y = C.emit, dx = 1, dy = 0, hit = false; const pts = [px(-0.72, y)];
    for (let n = 0; n < 200; n++) {
      x += dx; y += dy;
      const ch = cell(x, y), wx = C.x0 + x, wy = C.y0 + y;
      if (ch === '#') { pts.push(px(x - dx * 0.55, y - dy * 0.55)); break; }
      if (ch === 'A') { hit = true; pts.push(px(x, y)); break; }
      const m = W.mirrors.find((q) => q.tx === wx && q.ty === wy) || W.blocks.find((q) => q.room === 'court' && q.tx === wx && q.ty === wy);
      if (m) { pts.push(px(x, y)); [dx, dy] = m.s ? [dy, dx] : [-dy, -dx]; }
    }
    return { pts, hit };
  }
  const pathLen = (p) => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.abs(p[i][0] - p[i - 1][0]) + Math.abs(p[i][1] - p[i - 1][1]); return l; };
  /** How much of the old beam is still in place, so only the new part has to travel. */
  function common(p, q) {
    let l = 0;
    for (let i = 1; i < Math.min(p.length, q.length); i++) {
      const same = p[i][0] === q[i][0] && p[i][1] === q[i][1], a = Math.abs(p[i][0] - p[i - 1][0]) + Math.abs(p[i][1] - p[i - 1][1]), b = Math.abs(q[i][0] - q[i - 1][0]) + Math.abs(q[i][1] - q[i - 1][1]);
      if (same) { l += a; continue; }
      const way = (o) => Math.sign(o[i][0] - o[i - 1][0]) + ',' + Math.sign(o[i][1] - o[i - 1][1]);
      if (way(p) === way(q)) l += Math.min(a, b);
      break;
    }
    return l;
  }
  traceBeam = function () {
    if (!W.court || !W.mirrors.length || !W.mirrors[0].court) return;
    const f = follow(), done = solvedNow();
    Q.keep = common(Q.pts, f.pts); Q.pts = f.pts; Q.len = pathLen(f.pts); Q.t0 = Game.time;
    Q.lit = f.hit || done; W.beam = []; W.beamHit = f.hit;
  };
  /** Called after every turn and push in the court. */
  function changed() {
    traceBeam();
    if (solvedNow()) return;
    if (W.beamHit) {
      S.flags.mirrorSolved = 1; Q.lit = true; sfx('solve'); shake(4); gainXP(50, P.x, P.y); banner('Mirror Court solved', 'The chest outside unlocks');
      W.props.forEach((p) => { if (p.kind === 'crystal' && p.court) { burst(p.x, p.y - 16, '#ffe27a', 20, 120, 4, 0.7); ringFx(p.x, p.y - 12, 54, 'rgba(255,226,122,.9)', 0.6); } });
    }
    saveState();
  }

  // ---------- Wrapping the game's own functions ----------
  let hooked = false;
  const gw = genWorld; genWorld = function () {
    gw(); buildCourt();
    if (hooked) return; hooked = true;
    const db = drawBlock; drawBlock = function (c, b) { if (b.room === 'court') return drawPush(c, b); db(c, b); }; // art_rocks.js swaps drawBlock on the first genWorld, so this waits for it
  };

  // The court keeps its own part of the save, so the block puzzles' saved lists keep the length older saves have.
  const without = (fn) => { const all = W.blocks; W.blocks = all.filter((b) => b.room !== 'court'); const mine = all.filter((b) => b.room === 'court'); try { return fn(); } finally { W.blocks = W.blocks.concat(mine); } };
  const ss = saveState; saveState = function () {
    if (S && W.court) S.court = { v: 1, m: W.mirrors.map((m) => m.s), b: blocks().map((b) => [b.tx - C.x0, b.ty - C.y0]) };
    return without(ss);
  };
  function goodSave(q) {
    if (!q || q.v !== 1 || !Array.isArray(q.m) || !Array.isArray(q.b) || q.m.length !== W.mirrors.length || q.b.length !== blocks().length) return false;
    if (!q.m.every((v) => v === 0 || v === 1)) return false;
    const seen = new Set();
    return q.b.every((b) => { if (!Array.isArray(b) || !Number.isInteger(b[0]) || !Number.isInteger(b[1])) return false; const ch = cell(b[0], b[1]), k = b.join(); if (seen.has(k)) return false; seen.add(k); return ch === '.' || ch === 'p' || ch === 'P'; });
  }
  function loadCourt(q) { W.mirrors.forEach((m, i) => { m.s = q.m[i]; }); blocks().forEach((b, i) => { b.tx = C.x0 + q.b[i][0]; b.ty = C.y0 + q.b[i][1]; b.ox = b.oy = 0; }); }
  const as = applyStateToWorld; applyStateToWorld = function () {
    without(() => as.apply(this, arguments));
    let q = S.court, moved = false;
    if (!goodSave(q)) { q = null; moved = true; }
    if (solvedNow()) loadCourt({ m: C.solved.m, b: C.solved.b }); else if (q) loadCourt(q); else resetCourt();
    // a save made in the old court may stand where there is now a wall or a shut room: start those at the door
    const tx = Math.floor(S.p.x / TILE), ty = Math.floor(S.p.y / TILE);
    if (inCourt(S.p.x, S.p.y) && (moved || solvedNow() || solidRect(tx, ty))) { S.p.x = 52.5 * TILE; S.p.y = 109.5 * TILE; }
    Q.pts = []; traceBeam(); Q.t0 = -9; W.mirrors.forEach((m) => { m.a = m.s; });
  };

  const sc = sagaCan; sagaCan = function (p) {
    if (p.kind === 'lever' && p.room === 'court') return !solvedNow();
    return sc(p);
  };
  const si = sagaInteract; sagaInteract = function (p) {
    if (p.kind === 'mirror' && p.m.court) {
      p.m.s ^= 1; sfx('clink'); changed(); return true;
    }
    if (p.kind === 'lever' && p.room === 'court') { resetCourt(); sfx('push'); toast('The court is back to how it started.'); saveState(); return true; }
    if (p.court === 'tablet') { sfx('talk'); say('Mirror Court', tabletText()); return true; }
    return si(p);
  };
  function tabletText() {
    if (solvedNow()) return ['The crystal is lit. The chest outside is open to you.'];
    return ['Send the beam of light to the crystal.', 'A mirror on a gold ring can be turned. The mirror on the stone block cannot turn, but you can push it.',
      'Look at the row of the top mirror. The light must come along that row.', 'If the block gets stuck, pull the lever next to this stone. It puts everything back.'];
  }
  /** The goal line at the top of the screen, while you are at the court. */
  const ob = objective; objective = function () {
    if (S.flags.prologue && !solvedNow() && W.court && inCourt(P.x, P.y, 1.6)) {
      const a = W.props.find((p) => p.court === 'A'); return { text: 'Mirror Court: turn mirrors and push the mirror block to light the crystal', x: a.x, y: a.y };
    }
    return ob();
  };
  const us = updateSystems; updateSystems = function (dt) {
    us(dt);
    if (!W.court || !inCourt(P.x, P.y, 2)) return;
    for (const m of W.mirrors) m.a += (m.s - m.a) * Math.min(1, dt * 14);
    if (solvedNow() || !inCourt(P.x, P.y)) return;
    tipOnce('court1', 'Stand next to a mirror with a gold ring and turn it. Watch where the light goes.');
    if (blocks().some((b) => dist(P.x, P.y, (b.tx + 0.5) * TILE, (b.ty + 0.5) * TILE) < 46)) tipOnce('court2', 'This mirror stands on a stone block. Walk into it to push it one square.');
  };
  /** Mirror blocks slide one square at a time on the court floor and never leave the court. */
  const tp = tryPush; tryPush = function (nx, ny, dt) {
    const ax = Math.abs(nx) > Math.abs(ny) ? Math.sign(nx) : 0, ay = ax ? 0 : Math.sign(ny);
    const b = blockAt(Math.floor((P.x + ax * (P.r + 6)) / TILE), Math.floor((P.y + ay * (P.r + 6)) / TILE));
    if (!b || b.room !== 'court') return tp(nx, ny, dt);
    if (Math.max(Math.abs(nx), Math.abs(ny)) < 0.8) { P.pushT = 0; return; }
    P.pushT += dt;
    if (P.pushT < 0.22) return;
    P.pushT = 0;
    const x = b.tx + ax, y = b.ty + ay, ch = cell(x - C.x0, y - C.y0);
    if (solvedNow() || !(ch === '.' || ch === 'p' || ch === 'P') || blockAt(x, y)) { sfx('deny'); return; }
    b.tx = x; b.ty = y; b.ox = -ax * TILE; b.oy = -ay * TILE;
    sfx('push'); burst((x + 0.5) * TILE, (y + 0.9) * TILE, '#d9c39a', 6, 40, 3);
    changed();
  };

  // ---------- Drawing ----------
  const cache = new Map();
  const spr = (k, w, h, ax, ay, fn) => { let s = cache.get(k); if (!s) cache.set(k, s = makeSprite(w, h, ax, ay, fn)); return s; };
  const put = (c, s, x, y) => c.drawImage(s.cv, x - s.ax, y - s.ay, s.w, s.h);
  const bs = buildSprites; buildSprites = function () { cache.clear(); bs(); }; // redrawn with the rest if the phone drops the art
  const lin = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
  const glow = (c, x, y, r, a, col = '255,214,110') => {
    const s = spr('glow' + col, 64, 64, 32, 32, (q) => { const g = q.createRadialGradient(0, 0, 1, 0, 0, 32); g.addColorStop(0, 'rgba(' + col + ',1)'); g.addColorStop(0.35, 'rgba(' + col + ',.42)'); g.addColorStop(1, 'rgba(' + col + ',0)'); q.fillStyle = g; q.fillRect(-32, -32, 64, 64); });
    const ga = c.globalAlpha; c.globalAlpha = ga * a; c.drawImage(s.cv, x - r, y - r, r * 2, r * 2); c.globalAlpha = ga;
  };
  const cast = (c, pts, a) => poly(c, pts, 'rgba(' + INK + ',' + a + ')');

  /** The standing glass. a: 0 is /, 1 is \. (x, y) is where the beam meets it. */
  function glass(c, x, y, a, F, lit, t) {
    const th = (a * 2 - 1) * Math.PI / 4, ux = Math.cos(th), uy = Math.sin(th), L = 13, H = 8.5;
    const x0 = x - ux * L, y0 = y - uy * L * 0.94, x1 = x + ux * L, y1 = y + uy * L * 0.94, q = (e, h) => { const k = e; return [x + ux * L * k, y + uy * L * 0.94 * k + h]; };
    const quad = (e, top, bot, col) => { const p0 = q(-e, top), p1 = q(e, top), p2 = q(e, bot), p3 = q(-e, bot); poly(c, [...p0, ...p1, ...p2, ...p3], col); };
    quad(1.14, -H - 2, H + 1.4, F.dp); quad(1.06, -H - 1, H + 0.2, F.md); // frame, dark edge first
    line(c, ...q(-1.04, -H - 1), ...q(1.04, -H - 1), F.hi, 1.5);
    const g0 = q(-1, -H), g1 = q(1, H); quad(0.9, -H + 1.4, H - 1.6, lin(c, g0[0], g0[1], g1[0], g1[1], lit ? [[0, '#fffdf0'], [0.5, '#ffe9a0'], [1, '#ffc65c']] : F.gl));
    const s0 = q(-0.55, -H + 2), s1 = q(-0.2, -H + 2), s2 = q(-0.42, H - 2.2), s3 = q(-0.74, H - 2.2); poly(c, [...s0, ...s1, ...s2, ...s3], 'rgba(255,255,255,.62)');
    line(c, ...q(0.3, -H + 2.4), ...q(0.12, H - 2.6), 'rgba(255,255,255,.4)', 1);
    for (const e of [-1.1, 1.1]) { const p0 = q(e, H + 2), p1 = q(e, -H - 3); line(c, p0[0], p0[1], p1[0], p1[1], F.dp, 3.4); line(c, p0[0] - 0.5, p0[1], p1[0] - 0.5, p1[1], F.lt, 1.6); circ(c, p1[0], p1[1] - 0.6, 2.1, F.dp); circ(c, p1[0] - 0.4, p1[1] - 1, 1.4, F.hi); }
    if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, 17 + Math.sin(t * 7 + x) * 1.5, 0.75); c.restore(); }
  }
  const GOLD = { hi: '#fff2b4', lt: '#f7c84c', md: '#d2932c', dp: '#6a3a2c', gl: [[0, '#eefaff'], [0.45, '#9fd4ee'], [1, '#5a8fc4']] };
  const BRASS = { hi: '#f3d9a8', lt: '#cf9a62', md: '#9a6540', dp: '#4c2c36', gl: [[0, '#eefaff'], [0.45, '#9fd4ee'], [1, '#5a8fc4']] };

  const turnBase = (q) => { // a gold turntable with two curved arrows: this one turns
    cast(q, [-14, 2, 14, 1, 24, 8, 16, 13, -4, 12], 0.24); ell(q, 1, 3.6, 16.6, 9.8, 'rgba(' + INK + ',.4)');
    ell(q, 0, 2.6, 16, 9.4, '#6a3a2c'); ell(q, 0, 0.8, 16, 9.4, '#d2932c'); ell(q, -0.8, 0.2, 14.8, 8.4, '#f7c84c'); ell(q, -0.3, 0.8, 11.6, 6.4, '#8a5230'); ell(q, 0, 1.3, 10.8, 5.7, '#c9a77a'); ell(q, -1.6, 0.6, 7.6, 3.8, '#dfc398');
    q.strokeStyle = '#6a3a2c'; q.lineWidth = 1.5; q.lineCap = 'round';
    for (const s of [0, Math.PI]) { q.beginPath(); q.ellipse(-0.4, 0.4, 13.3, 7.4, 0, s + 0.35, s + 1.95); q.stroke(); const a = s + 2.0, x = -0.4 + Math.cos(a) * 13.3, y = 0.4 + Math.sin(a) * 7.4, d = s ? 1 : -1; poly(q, [x + d * 3.8, y - d * 0.4, x - d * 1.6, y - 2.8, x - d * 1.2, y + 2.8], '#6a3a2c'); }
    q.strokeStyle = 'rgba(255,250,214,.95)'; q.lineWidth = 1.1; q.beginPath(); q.ellipse(-0.6, 0.2, 15.2, 8.7, 0, 3.3, 4.9); q.stroke();
  };
  const pushBase = (q) => { // a heavy sandstone block with an arrow cut into the front
    cast(q, [-14, 0, 15, -2, 29, 6, 26, 10, -4, 9], 0.28); rrect(q, -15.4, -12, 30.8, 21, 2.4, '#5a3440');
    q.fillStyle = lin(q, 0, -3, 0, 9, [[0, '#c98a5c'], [1, '#95573f']]); q.beginPath(); q.roundRect(-14.6, -4, 29.2, 12.4, 1.8); q.fill();
    q.fillStyle = lin(q, -14, -20, 14, -2, [[0, '#ffe9bf'], [0.55, '#eec48e'], [1, '#d49f6c']]); q.beginPath(); q.roundRect(-14.6, -21, 29.2, 18.6, 2.4); q.fill();
    q.strokeStyle = 'rgba(110,60,58,.5)'; q.lineWidth = 1.1; q.beginPath(); q.roundRect(-11.4, -18.2, 22.8, 13, 1.6); q.stroke(); line(q, -13.6, -20, 12.8, -20, 'rgba(255,252,232,.95)', 1.2); line(q, -14, -19.4, -14, -5, 'rgba(255,248,222,.8)', 1.1);
    for (const s of [-1, 1]) { poly(q, [s * 11.6, 2, s * 7, -1.4, s * 7, 5.4], '#5a3440'); line(q, s * 7, 2, s * 2.4, 2, '#5a3440', 2.4); poly(q, [s * 11.2, 2.8, s * 7.3, 5.9, s * 7.3, 5, s * 10, 2.9], 'rgba(255,226,180,.55)'); }
    line(q, -13.6, 7.4, 13.6, 7.4, 'rgba(60,28,48,.45)', 1.6);
  };
  const lightAt = (tx, ty) => { const X = (tx + 0.5) * TILE, Y = (ty + 0.5) * TILE - 6; let run = 0; const L = reachLen(); for (let i = 1; i < Q.pts.length - 1; i++) { run += Math.abs(Q.pts[i][0] - Q.pts[i - 1][0]) + Math.abs(Q.pts[i][1] - Q.pts[i - 1][1]); if (run > L) return false; if (Q.pts[i][0] === X && Q.pts[i][1] === Y) return true; } return false; };
  const reachLen = () => Math.min(Q.len, Q.keep + Math.max(0, Game.time - Q.t0) * 1100);

  function drawMirror(c, p) {
    const m = p.m, x = p.x, y = (m.ty + 0.5) * TILE, t = Game.time, lit = lightAt(m.tx, m.ty);
    put(c, spr('turn', 60, 40, 24, 20, turnBase), x, y + 6);
    if (Game.target === p && !solvedNow()) { c.strokeStyle = 'rgba(255,250,214,' + (0.55 + Math.sin(t * 6) * 0.35) + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 7, 18, 11, 0, 0, TAU); c.stroke(); }
    glass(c, x, y - 6, m.a, GOLD, lit, t);
  }
  function drawPush(c, b) {
    const x = b.tx * TILE + 16 + b.ox, y = b.ty * TILE + 16 + b.oy, lit = Math.abs(b.ox) + Math.abs(b.oy) < 3 && lightAt(b.tx, b.ty);
    put(c, spr('push', 64, 48, 24, 26, pushBase), x, y + 7); glass(c, x, y - 7, b.s, BRASS, lit, Game.time);
  }
  function drawCrystal(c, p) {
    const t = Game.time, x = p.x, y = p.y, on = Q.lit, pu = 0.5 + Math.sin(t * 4 + x) * 0.5;
    put(c, spr('plinth', 48, 34, 20, 20, (q) => {
      cast(q, [-10, 2, 12, 1, 24, 7, 17, 10, -3, 9], 0.26); ell(q, 0.6, 3.4, 13.4, 6.4, '#5a3440'); ell(q, 0, 0.4, 13.4, 6.4, '#a8694a'); ell(q, 0, -1.8, 13.4, 6.4, '#eec48e'); ell(q, -1, -2.4, 11.6, 5.2, '#ffe3b4'); ell(q, 0, -1.8, 8.4, 3.8, '#7c4a46');
    }), x, y + 1);
    if (on) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y - 16, 40 + pu * 6, 0.62); for (let i = 0; i < 6; i++) { const a = t * 0.5 + i * TAU / 6, r = 26 + (i % 2) * 7 + pu * 4; poly(c, [x + Math.cos(a + 0.16) * 7, y - 16 + Math.sin(a + 0.16) * 7, x + Math.cos(a) * r, y - 16 + Math.sin(a) * r, x + Math.cos(a - 0.16) * 7, y - 16 + Math.sin(a - 0.16) * 7], 'rgba(255,214,110,.3)'); } c.restore(); }
    put(c, spr('gem' + (on ? 1 : 0), 40, 52, 20, 44, (q) => {
      const K = on ? ['#b8601c', '#ffb02e', '#ffd968', '#fff4bc', '#ffffff'] : ['#20386a', '#3a6aa4', '#5f9fcb', '#a6d8ea', '#eefcff'];
      const gem = (gx, by, w, h, tilt) => { q.save(); q.translate(gx, by); q.rotate(tilt); poly(q, [-w - 1, -h * 0.66, 0, -h - 1.4, w + 1, -h * 0.66, w * 0.72 + 1, 1, -w * 0.72 - 1, 1], K[0]); poly(q, [-w, -h * 0.66, -w * 0.25, -h * 0.58, -w * 0.2, 0, -w * 0.7, 0], K[3]); poly(q, [-w * 0.25, -h * 0.58, w * 0.42, -h * 0.6, w * 0.32, 0, -w * 0.2, 0], K[2]); poly(q, [w * 0.42, -h * 0.6, w, -h * 0.66, w * 0.7, 0, w * 0.32, 0], K[1]); poly(q, [-w, -h * 0.66, 0, -h, -w * 0.25, -h * 0.58], K[4]); poly(q, [0, -h, w, -h * 0.66, w * 0.42, -h * 0.6, -w * 0.25, -h * 0.58], K[3]); line(q, -w * 0.62, -h * 0.55, -w * 0.5, -h * 0.16, 'rgba(255,255,255,.85)', 1); q.restore(); };
      gem(-6, 0.4, 3.6, 15, -0.28); gem(6.2, 0.6, 3.4, 13, 0.3); gem(0, 1.6, 7.4, 32, 0);
    }), x, y - 1);
    if (on && Math.random() < 0.06) parts.push({ x: x + rand(-9, 9), y: y - rand(6, 26), vx: 0, vy: -16, life: 0.8, max: 0.8, color: 'rgba(255,236,160,.95)', size: 2 });
  }
  function drawEmitter(c, p) { // a round sun lens set in a carved stone frame
    const x = p.x, y = (C.y0 + C.emit + 0.5) * TILE - 6, t = Game.time;
    put(c, spr('lens', 56, 60, 26, 34, (q) => {
      cast(q, [-14, 20, 16, 20, 27, 26, 0, 26], 0.2); rrect(q, -17, -23, 34, 46, 5, '#5a3440'); q.fillStyle = lin(q, -16, -22, 14, 20, [[0, '#ffe3b4'], [0.5, '#e0a873'], [1, '#a8694a']]); q.beginPath(); q.roundRect(-16, -22, 31, 43, 4.4); q.fill();
      rrect(q, -16, 13, 31.4, 8, 2, '#95573f'); line(q, -14, -20.6, 12, -20.6, 'rgba(255,250,228,.9)', 1.4); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(q, Math.cos(a) * 12.4, Math.sin(a) * 12.4, Math.cos(a) * 14.4, Math.sin(a) * 14.4, '#95573f', 1.8); }
      circ(q, 0.4, 0.6, 11.6, '#4c2c36'); circ(q, 0, 0, 10.8, '#d2932c'); circ(q, -0.5, -0.6, 9.8, '#fbd868'); circ(q, 0, 0, 7.8, '#8a4a24');
    }), x, y);
    circ(c, x, y, 7.2, '#ffb938'); circ(c, x, y, 5, '#fff0ae'); circ(c, x - 1, y - 1, 2.6, '#ffffff');
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x + 2, y, 26 + Math.sin(t * 4) * 2, 0.7); c.restore();
  }
  const dp = drawProp; drawProp = function (c, p) {
    if (p.kind === 'mirror' && p.m && p.m.court) return drawMirror(c, p);
    if (p.kind === 'crystal' && p.court) return drawCrystal(c, p);
    if (p.kind === 'emitter') return drawEmitter(c, p);
    dp(c, p);
  };
  ART_GLOW.emitter = () => [[2, -14, 60, 0.7]];
  ART_GLOW.crystal = (p) => (p.court && Q.lit ? [[0, -14, 90, 0.8]] : []);
  ART_GLOW.mirror = (p) => (p.m && p.m.court && lightAt(p.m.tx, p.m.ty) ? [[0, -6, 46, 0.5]] : []);

  /** The light itself, lying just above the floor so that people and mirrors stand in front of it. */
  function drawBeam(c) {
    const pts = Q.pts, t = Game.time; if (pts.length < 2) return;
    const L = reachLen(), seg = [pts[0]]; let run = 0, ended = false;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.abs(bx - ax) + Math.abs(by - ay);
      if (run + l > L) { const k = (L - run) / l; seg.push([ax + (bx - ax) * k, ay + (by - ay) * k]); ended = true; break; }
      seg.push(pts[i]); run += l;
    }
    const go = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(seg[0][0], seg[0][1]); for (let i = 1; i < seg.length; i++) c.lineTo(seg[i][0], seg[i][1]); c.stroke(); };
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    go(19, 'rgba(255,176,46,.16)'); go(12, 'rgba(255,184,56,.3)'); // warm spill on the pale floor
    c.globalCompositeOperation = 'lighter'; go(9 + Math.sin(t * 5) * 0.8, 'rgba(255,196,84,.4)');
    c.globalCompositeOperation = 'source-over'; go(5.4, 'rgba(255,224,118,.95)'); go(2.6 + Math.sin(t * 9) * 0.35, '#fffdf0');
    // bright motes run along the beam, so you can see which way it goes
    c.globalCompositeOperation = 'lighter';
    for (let d = (t * 90) % 54; d < Math.min(run + 40, L); d += 54) {
      let r = d; for (let i = 1; i < seg.length; i++) { const [ax, ay] = seg[i - 1], [bx, by] = seg[i], l = Math.abs(bx - ax) + Math.abs(by - ay); if (r <= l && l > 0) { glow(c, ax + (bx - ax) * r / l, ay + (by - ay) * r / l, 9, 0.8, '255,244,200'); break; } r -= l; }
    }
    const e = seg[seg.length - 1]; if (!(W.beamHit && !ended)) glow(c, e[0], e[1], 15 + Math.sin(t * 11) * 2, 0.9); // where it lands on stone
    c.restore();
  }
  const dg = drawGroundProps; drawGroundProps = function (c, view) {
    dg(c, view);
    if (!W.court || view.x1 < (C.x0 - 3) * TILE || view.x0 > (C.x0 + C.w + 3) * TILE || view.y1 < (C.y0 - 3) * TILE || view.y0 > (C.y0 + C.h + 3) * TILE) return;
    drawBeam(c);
  };
  LANDMARKS.find((l) => l.id === 'court').sub = 'Send the beam of light to the crystal';
}
