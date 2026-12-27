'use strict';
/* saga_draw.js: art for the expansion. Everything is drawn in code, like the rest of the game. */

// ---------- Ground tiles (ids 16 and up) ----------
function sagaGround(c, x, y, g, b, px, py, h, h2) {
  const F = (col) => { c.fillStyle = col; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); };
  if (g === G.LWALL || g === G.EDGE) return labGround(c, x, y, g, b, px, py, h, h2);
  if (g === G.SEA) { F(h < 0.5 ? '#1f6f93' : '#1c6a8d'); if (gAt(x, y - 1) !== G.SEA && gAt(x, y - 1) !== G.DEEP) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(px, py, TILE + 0.5, 3); } return; }
  if (g === G.TIDE) {
    F(h < 0.5 ? '#d8cda0' : '#d2c798'); c.strokeStyle = 'rgba(120,100,60,.25)'; c.lineWidth = 1.2; c.beginPath(); c.arc(px + 8 + h * 14, py + 22 + h2 * 6, 9, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    const k = Math.floor(h2 * 14);
    if (k === 0) { ell(c, px + 16, py + 17, 10, 6, '#8fd3d6'); ell(c, px + 14, py + 15, 5, 2.5, 'rgba(255,255,255,.5)'); circ(c, px + 20, py + 19, 1.5, '#ff7f9c'); }                     // tide pool
    else if (k === 1) { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + h * 6; line(c, px + 15, py + 15, px + 15 + Math.cos(a) * 6, py + 15 + Math.sin(a) * 6, '#f08a2c', 3); } circ(c, px + 15, py + 15, 2.2, '#ffb14a'); } // starfish
    else if (k === 2) { ell(c, px + 20, py + 12, 4.5, 3, '#f4e9cf'); line(c, px + 17, py + 12, px + 23, py + 12, '#d9c6a0', 0.8); }                                                   // shell
    else if (k === 3) { ell(c, px + 9, py + 10, 3.5, 2.5, '#ffd6e6'); ell(c, px + 24, py + 23, 3, 2, '#e9efe2'); }                                                                   // shells
    else if (k === 4) { c.strokeStyle = '#5f8f5a'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 6, py + 26); c.bezierCurveTo(px + 12, py + 18, px + 4, py + 12, px + 14, py + 5); c.stroke(); c.beginPath(); c.moveTo(px + 10, py + 27); c.bezierCurveTo(px + 20, py + 22, px + 12, py + 14, px + 22, py + 10); c.stroke(); } // kelp
    else if (k === 5) { circ(c, px + 8, py + 22, 3, '#a8a08a'); circ(c, px + 13, py + 25, 2, '#bdb59c'); circ(c, px + 23, py + 8, 2.5, '#a8a08a'); }                                   // pebbles
    else if (k === 6) { circ(c, px + 22, py + 22, 2.2, '#6b4a6b'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; line(c, px + 22, py + 22, px + 22 + Math.cos(a) * 5, py + 22 + Math.sin(a) * 5, '#3a2a4a', 1); } } // sea urchin
    return;
  }
  if (g === G.VOID) {
    if (b === B.HOLLOW) { F('#130e22'); if (h < 0.12) circ(c, px + h2 * 30, py + h * 200, 1.1, '#d59cff'); if (h > 0.97) line(c, px, py + 10, px + 32, py + 22, 'rgba(180,108,255,.35)', 1.5); return; }
    const k = clamp((y - 164) / 44, 0, 1), mix = (a, d) => Math.round(lerp(a, d, k));
    F('rgb(' + mix(74, 196) + ',' + mix(142, 150) + ',' + mix(214, 204) + ')'); // open air a long way down: deeper than the ground is bright
    const land = (xx, yy) => { const q = gAt(xx, yy); return q !== G.VOID && q !== G.CLOUD && q !== G.EDGE && q !== G.LWALL; };
    if (h < 0.10) { ell(c, px + 16, py + 20, 20, 6, 'rgba(255,255,255,.16)'); ell(c, px + 8, py + 16, 11, 5, 'rgba(255,255,255,.18)'); }           // far cloud, small and faint
    else if (h > 0.965 && !land(x, y - 1)) { poly(c, [px + 4, py + 12, px + 28, py + 12, px + 22, py + 20, px + 16, py + 27, px + 10, py + 19], 'rgba(40,60,110,.28)'); c.fillStyle = 'rgba(120,190,130,.3)'; c.fillRect(px + 4, py + 10, 24, 2.5); } // a distant island far below
    if (land(x, y - 1)) { // the underside of the island above: earth, then rock tapering to hanging points
      c.fillStyle = '#5a4a3c'; c.fillRect(px, py, TILE + 0.5, 7); c.fillStyle = '#6d5a78'; c.fillRect(px, py + 7, TILE + 0.5, 11); c.fillStyle = '#54446a'; c.fillRect(px, py + 14, TILE + 0.5, 6);
      const tip = 20 + h * 11, tip2 = 20 + h2 * 9;
      poly(c, [px, py + 19, px + 16.5, py + 19, px + 6 + h2 * 5, py + tip], '#54446a'); poly(c, [px + 15.5, py + 19, px + TILE + 0.5, py + 19, px + 22 + h * 5, py + tip2], '#473a5c');
      c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(px, py + 7, TILE + 0.5, 2); c.fillStyle = 'rgba(20,14,30,.35)'; c.fillRect(px, py, TILE + 0.5, 2.5);
      if (h < 0.4) line(c, px + 8 + h2 * 14, py + 3, px + 7 + h2 * 14, py + 12 + h * 10, '#3f6f4a', 1.6); // a root or vine hanging off the edge
      if (!land(x - 1, y - 1)) { c.fillStyle = 'rgba(20,14,30,.3)'; c.fillRect(px, py, 4, 19); } if (!land(x + 1, y - 1)) { c.fillStyle = 'rgba(20,14,30,.3)'; c.fillRect(px + TILE - 4, py, 4.5, 19); }
    } else if (land(x, y - 2)) { const g3 = c.createLinearGradient(0, py, 0, py + TILE); g3.addColorStop(0, 'rgba(24,30,70,.34)'); g3.addColorStop(1, 'rgba(24,30,70,0)'); c.fillStyle = g3; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); } // its shadow in the haze below
    return;
  }
  if (g === G.GLASS) { F((x + y) % 2 ? '#bfe9e4' : '#c8eee9'); line(c, px + 5 + h * 10, py + 9 + h2 * 8, px + 15 + h * 10, py + 4 + h2 * 8, 'rgba(255,255,255,.8)', 1.5); if (h < 0.2) line(c, px + 14, py + 24, px + 26, py + 19, 'rgba(120,190,200,.6)', 1.2); return; }
  if (g === G.CLOUD) { F('#eef8ff'); circ(c, px + 8, py + 10, 9, '#ffffff'); circ(c, px + 22, py + 20, 10, '#ffffff'); circ(c, px + 20, py + 7, 6, '#f6fbff'); ell(c, px + 16, py + 29, 14, 3, 'rgba(160,190,230,.35)'); return; }
  if (g === G.MOON) { F('#33293a'); c.strokeStyle = 'rgba(210,190,255,.35)'; c.setLineDash([3, 4]); c.lineWidth = 1.2; c.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6); c.setLineDash([]); return; }
  // G.HOLLOW: the drained ground of his domain. Colour comes back as Stones are freed.
  const n = S ? (S.stones || 0) : 0, cols = ['#4a3b63', '#514470', '#58507e', '#5f5d8c', '#666b9a', '#6f86a8'];
  F(cols[Math.min(5, n)]);
  if (h < 0.22) line(c, px + 4 + h2 * 10, py + 6, px + 14 + h2 * 12, py + 26, 'rgba(213,156,255,' + (0.55 - n * 0.08) + ')', 1.4);
  if (h > 0.85) circ(c, px + 20, py + 12, 2, 'rgba(255,255,255,.12)');
}

// ---------- Moving things on the ground: waves, the tide, the Moon Road ----------
function sagaGroundFx(c, tx0, ty0, tx1, ty1, t) {
  const night = nightAmount(), tide = Saga.tide;
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const g = W.ground[ti(x, y)];
    if (g < 16 || g === G.VOID || g === G.CLOUD || g === G.GLASS || g === G.HOLLOW || g === G.LWALL || g === G.EDGE) continue;
    const px = x * TILE, py = y * TILE, ph = t * 1.4 + x * 0.9 + y * 0.5;
    let depth = 1;
    if (g === G.TIDE) {
      const ov = tideOver(x, y) + Math.sin(t * 1.1 + x * 0.6 + y * 0.4) * 0.012; // a small lap, in and out
      if (ov < -0.09) continue;
      if (ov <= 0) { c.fillStyle = 'rgba(70,90,80,' + (0.22 * (1 + ov / 0.09)) + ')'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5); continue; } // wet sand just above the water line
      depth = clamp(ov / 0.14, 0, 1);
      c.fillStyle = 'rgba(46,140,170,' + (0.28 + 0.5 * depth) + ')'; c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
      if (depth < 0.5) { c.fillStyle = 'rgba(255,255,255,' + (0.55 * (1 - depth * 2)) + ')'; for (let i = 0; i < 4; i++) c.fillRect(px + i * 8 + Math.sin(t * 2 + i + x) * 2, py + 12 + Math.sin(t * 1.6 + i * 1.7 + y) * 9, 7, 2.2); continue; } // foam at the edge
    } else if (g === G.MOON) {
      if (night < 0.05) continue;
      c.fillStyle = 'rgba(214,196,255,' + (0.85 * night) + ')'; c.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
      if (Math.sin(ph * 2) > 0.7) circ(c, px + 8 + (x * 7 % 16), py + 10, 1.6, '#fff');
      continue;
    }
    // ripples: short arcs that slide toward the shore
    c.strokeStyle = 'rgba(255,255,255,' + (g === G.TIDE ? 0.4 * depth : 0.4) + ')'; c.lineWidth = 1.5; c.lineCap = 'round';
    const off = ((ph * 6) % 32 + 32) % 32;
    c.beginPath(); c.moveTo(px + 4, py + off); c.quadraticCurveTo(px + 16, py + off - 4 - Math.sin(ph) * 2, px + 28, py + off); c.stroke();
    // little fish wherever there is water
    const fh = hash2(x, y, 90);
    if (fh < 0.11) { const fx2 = px + 16 + Math.sin(t * 0.8 + fh * 60) * 20, fy2 = py + 16 + Math.cos(t * 0.6 + fh * 90) * 8, dir = Math.cos(t * 0.8 + fh * 60) > 0 ? 1 : -1, col = ['#ffb14a', '#ffe27a', '#ff7f9c', '#cfe9ff'][Math.floor(fh * 36) % 4];
      c.globalAlpha = 0.8 * depth; ell(c, fx2, fy2, 4.5, 2.2, col); poly(c, [fx2 - dir * 4, fy2, fx2 - dir * 8, fy2 - 2.5, fx2 - dir * 8, fy2 + 2.5], col); c.globalAlpha = 1; }
  }
  // the shadow of something vast, far below the islands
  if (typeof skDrawBack !== 'function' && Game.mode === 'play' && biomeAtPx(P.x, P.y) === B.SKY) { // style_sky.js draws the whale in its backdrop instead
    const wx = (41 + Math.sin(t * 0.05) * 30) * TILE, wy = (186 + Math.cos(t * 0.04) * 14) * TILE, d = Math.cos(t * 0.05) >= 0 ? 1 : -1;
    c.save(); c.translate(wx, wy); c.scale(d, 1); c.globalAlpha = 0.16;
    ell(c, 0, 0, 190, 60, '#27406a'); poly(c, [-170, 0, -250, -50, -230, 0, -250, 50], '#27406a'); ell(c, 40, 46, 60, 16, '#27406a', 0.5);
    c.restore(); c.globalAlpha = 1;
  }
  for (const s of Saga.strikes) {
    if (s.t > 0) { const p = clamp(1 - s.t / (s.t0 || 0.8), 0, 1); circ(c, s.x, s.y, s.r, 'rgba(255,93,108,.14)'); circ(c, s.x, s.y, s.r * p, 'rgba(255,93,108,.3)'); c.strokeStyle = 'rgba(255,93,108,.85)'; c.lineWidth = 2; c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.stroke(); }
    else { const k = 1 + s.t / 0.5; // the blow itself, for half a second
      if (s.k === 'kraken') { c.save(); c.translate(s.x, s.y); rrect(c, -12, -90 * k, 24, 90 * k + 8, 11, '#7a3f6a'); rrect(c, -5, -84 * k, 10, 84 * k, 5, '#a45a8e'); for (let i = 0; i < 5; i++) circ(c, 0, -10 - i * 16 * k, 3.5, '#f3b6d4'); ell(c, 0, 4, 26, 8, 'rgba(255,255,255,.5)'); c.restore(); }
      else if (s.k === 'vane' && typeof skVaneStrike === 'function') skVaneStrike(c, s, k);
      else if (s.k === 'vane') { c.fillStyle = 'rgba(180,108,255,' + 0.7 * k + ')'; c.fillRect(s.x - 14, s.y - 300, 28, 300); circ(c, s.x, s.y, s.r * 0.7, 'rgba(180,108,255,' + 0.5 * k + ')'); }
      else if (s.k === 'yeti') { ell(c, s.x, s.y - 4, 16 * (2 - k), 11 * (2 - k), 'rgba(90,61,40,' + k + ')'); for (let i = 0; i < 8; i++) circ(c, s.x + Math.cos(i * 0.785) * s.r * (1.1 - k * 0.5), s.y + Math.sin(i * 0.785) * s.r * (1.1 - k * 0.5), 5 * k, 'rgba(255,255,255,' + k + ')'); }
      else { c.strokeStyle = 'rgba(255,251,208,' + k + ')'; c.lineWidth = 5; c.beginPath(); c.moveTo(s.x - 20, s.y - 300); c.lineTo(s.x + 10, s.y - 200); c.lineTo(s.x - 8, s.y - 110); c.lineTo(s.x, s.y); c.stroke(); circ(c, s.x, s.y, 34, 'rgba(255,246,160,' + 0.5 * k + ')'); }
    }
  }
  if (Saga.bolt) { const b = Saga.bolt; c.strokeStyle = '#fffbd0'; c.lineWidth = 4; c.beginPath(); c.moveTo(b.x - 20, b.y - 300); c.lineTo(b.x + 10, b.y - 200); c.lineTo(b.x - 8, b.y - 110); c.lineTo(b.x, b.y); c.stroke(); circ(c, b.x, b.y, 34, 'rgba(255,246,160,.5)'); }
  if (Saga.slam && Saga.slam.k === 'kraken') { const s = Saga.slam; c.save(); c.translate(s.x, s.y); rrect(c, -11, -70 * s.t * 2, 22, 70 * s.t * 2 + 8, 10, '#7a3f6a'); for (let i = 0; i < 4; i++) circ(c, 0, -10 - i * 14 * s.t * 2, 3.5, '#f3b6d4'); c.restore(); }
}
function sagaTelegraph(c, e) {
  const ai = CREATURES[e.type].ai, ring = (x, y, r, p) => { circ(c, x, y, r, 'rgba(255,93,108,.14)'); if (p !== undefined) circ(c, x, y, r * p, 'rgba(255,93,108,.28)'); c.strokeStyle = 'rgba(255,93,108,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
  if (ai === 'ambush' && e.state === 'rise') ring(e.x, e.y, 50, 1 - e.t / 0.6);
  else if (ai === 'caller' && e.state === 'windup') ring(e.tx, e.ty, 40, 1 - e.t / 0.95);
  else if (ai === 'warden' && (e.state === 'windup' || e.state === 'leap')) ring(e.tx, e.ty, CREATURES[e.type].w.slam);
  else if (ai === 'brute' && e.state === 'windup') ring(e.x + e.dx * 14, e.y + e.dy * 14, e.r + 22);
  if ((e.type === 'owl' || e.type === 'tyrant') && e.state !== 'idle') ell(c, e.x, e.y + 6, e.r * 1.3, e.r * 0.5, 'rgba(15,31,41,.3)');
}

// ---------- Creatures ----------
const SAGA_DRAW = {
  jelly(c, e, x, y, t, sc, face, W1) {
    const bob = Math.sin(t * 3) * 3, pulse = 1 + Math.sin(t * 5) * 0.08;
    shadow(c, x, y + 2, 9, 3, 0.18); c.translate(x, y - 18 + bob); c.scale(sc, sc);
    for (let i = -2; i <= 2; i++) line(c, i * 3.5, 2, i * 3.5 + Math.sin(t * 4 + i) * 2.5, 15, W1('#ff9ec4'), 1.6);
    c.fillStyle = W1('rgba(255,170,215,.88)'); c.beginPath(); c.ellipse(0, 0, 11 * pulse, 9 / pulse, 0, Math.PI, 0); c.lineTo(11 * pulse, 3); c.quadraticCurveTo(0, 7, -11 * pulse, 3); c.closePath(); c.fill();
    ell(c, -3, -4, 4, 2.5, 'rgba(255,255,255,.6)'); circ(c, -3, 0, 1.3, '#5a2848'); circ(c, 3, 0, 1.3, '#5a2848');
  },
  eel(c, e, x, y, t, sc, face, W1) {
    const ray = e.type === 'ray', hole = ray ? '#8fcfc8' : '#3a5a68';
    ell(c, x, y, 13, 6, hole); ell(c, x, y, 9, 3.5, 'rgba(15,31,41,.55)');
    if (e.state === 'idle' || e.state === 'down') { if (Math.sin(t * 5) > 0.5) circ(c, x + Math.sin(t * 3) * 5, y - 6 - (t * 12 % 10), 1.6, 'rgba(255,255,255,.7)'); return; }
    const up = e.state === 'rise' ? (1 - e.t / 0.6) * 0.5 : 1, col = W1(ray ? '#c98a4a' : '#3f9a7a'), bel = W1(ray ? '#f1dfb0' : '#c9f0c0');
    c.translate(x, y); c.scale(sc * face, sc);
    if (ray) { poly(c, [-22 * up, -8 * up, 0, -24 * up, 22 * up, -8 * up, 0, 0], col); poly(c, [-10 * up, -8 * up, 0, -18 * up, 10 * up, -8 * up, 0, -2], bel); circ(c, -4, -14 * up, 1.6, PAL.res); circ(c, 4, -14 * up, 1.6, PAL.res); line(c, 0, 0, 0, 10, col, 2); }
    else { rrect(c, -6, -30 * up, 12, 30 * up + 2, 6, col); rrect(c, -3, -28 * up, 6, 26 * up, 3, bel); ell(c, 3, -30 * up, 8, 6, col); circ(c, 5, -32 * up, 1.7, PAL.res); poly(c, [8, -30 * up, 15, -32 * up, 8, -27 * up], '#f6fbff'); }
  },
  skel(c, e, x, y, t, sc, face, W1) {
    const boss = e.type === 'captain' || e.type === 'admiral', harp = e.type === 'harpooner', bob = e.moving ? Math.abs(Math.sin(t * 9)) * -2 : 0, wind = e.state === 'windup' ? -0.9 : e.state === 'recover' ? 0.9 : 0.2;
    shadow(c, x, y, 11 * sc, 4 * sc, 0.25); c.translate(x, y - (e.air || 0) + bob); c.scale(sc * face, sc);
    line(c, -3, 0, -3, -8, W1('#e9efe2'), 2.4); line(c, 3, 0, 3, -8, W1('#e9efe2'), 2.4);
    rrect(c, -6, -19, 12, 12, 3, W1(boss ? '#2f4a6a' : harp ? '#6a4a2f' : '#3d6f8f')); for (let i = 0; i < 3; i++) line(c, -4, -16 + i * 3.5, 4, -16 + i * 3.5, W1('#e9efe2'), 1.4);
    circ(c, 0, -25, 6.5, W1('#f2f5ea')); circ(c, -2.4, -25.5, 1.7, '#16222c'); circ(c, 2.6, -25.5, 1.7, '#16222c'); circ(c, 2.6, -25.5, 0.8, PAL.res); rrect(c, -3, -21.5, 6, 2, 1, '#16222c');
    if (boss) { poly(c, [-10, -29, 10, -29, 6, -36, -6, -36], '#1b2a3c'); rrect(c, -11, -30, 22, 3, 1, '#1b2a3c'); circ(c, 0, -33, 2, PAL.gold); }
    else rrect(c, -6, -31, 12, 4, 2, W1(harp ? '#b0452f' : '#3d6f8f'));
    c.save(); c.translate(6, -15); c.rotate(wind);
    if (harp) { line(c, 0, 0, 16, -6, '#7a5236', 2); poly(c, [16, -9, 22, -8, 17, -3], '#dfe7ee'); } else { line(c, 0, 0, 5, -3, W1('#e9efe2'), 2); poly(c, [4, -5, 16, -14, 18, -11, 7, -1], '#cfd9e2'); }
    c.restore();
  },
  bones(c, e, x, y, t) {
    const sh = e.t < 1.2 ? Math.sin(t * 40) * 1.5 : 0;
    shadow(c, x, y, 11, 4, 0.2); c.translate(x + sh, y);
    line(c, -9, -2, 5, -5, '#e9efe2', 2.5); line(c, -5, -6, 8, -1, '#dfe6d6', 2.5); line(c, -2, -1, 2, -9, '#e9efe2', 2.5); circ(c, 7, -7, 5, '#f2f5ea'); circ(c, 8.5, -7.5, 1.3, '#16222c');
    if (e.t < 1.2) circ(c, 0, -6, 14, 'rgba(185,140,255,.2)');
  },
  golem(c, e, x, y, t, sc, face, W1) {
    const k = e.r / 13, hop = Math.abs(Math.sin(t * 4)) * -2;
    shadow(c, x, y, 12 * k, 4 * k, 0.25); c.translate(x, y + hop); c.scale(k * face, k);
    poly(c, [-11, 0, -13, -14, -4, -26, 8, -24, 13, -10, 10, 0], W1('#9fdcd6')); poly(c, [-4, -26, 8, -24, 2, -12, -8, -14], W1('#d6f5f1')); poly(c, [2, -12, 13, -10, 10, 0, 0, 0], W1('#74bfc0'));
    circ(c, -3, -13, 2, PAL.res); circ(c, 4, -13, 2, PAL.res); line(c, -8, -4, 6, -8, 'rgba(255,255,255,.7)', 1.2);
  },
  caller(c, e, x, y, t, sc, face, W1) {
    const up = e.state === 'windup', bob = Math.sin(t * 2.4) * 2;
    shadow(c, x, y, 10, 4, 0.2); c.translate(x, y - 6 + bob);
    poly(c, [-10, 0, 0, -30, 10, 0], W1('#4a4f8a')); poly(c, [-4, -2, 0, -24, 4, -2], W1('#6b72b8')); circ(c, 0, -30, 6.5, W1('#2b2f5a')); circ(c, -2.2, -30, 1.4, '#fff6a0'); circ(c, 2.2, -30, 1.4, '#fff6a0');
    line(c, 9, -2, 13, up ? -44 : -34, '#c9a96a', 2); circ(c, 13, up ? -46 : -36, up ? 5 + Math.sin(t * 30) * 1.5 : 3, '#fff6a0');
  },
  owl(c, e, x, y, t, sc, face, W1) {
    if (e.state === 'hide') { ell(c, x, y + 6, e.r * 1.6, e.r * 0.6, 'rgba(15,31,41,.18)'); return; } // too high to reach: only its shadow shows
    const boss = e.type === 'tyrant', fl = Math.sin(t * (e.state === 'dive' ? 22 : 8)) * 0.7, k = e.r / 20, body = W1(boss ? '#4a4f8a' : '#b08f6a'), wing = W1(boss ? '#7c84d4' : '#8a6a48'), air = (e.air || 0) + (e.state === 'idle' ? 6 : 22);
    c.translate(x, y - air); c.scale(k * face, k);
    [-1, 1].forEach((s) => { c.save(); c.scale(s, 1); c.rotate(-0.3 + fl * 0.6); poly(c, [4, -10, 40, -22, 46, -8, 30, 2, 6, 4], wing); poly(c, [30, 2, 46, -8, 44, 6], W1(boss ? '#9fe3ff' : '#6b4a34')); c.restore(); });
    ell(c, 0, -6, 15, 18, body); ell(c, 0, 0, 9, 11, W1(boss ? '#c9d3ff' : '#e6d3b0'));
    circ(c, -6, -14, 6.5, '#fff'); circ(c, 6, -14, 6.5, '#fff'); circ(c, -6, -14, 3, boss ? '#b46cff' : '#f08a2c'); circ(c, 6, -14, 3, boss ? '#b46cff' : '#f08a2c'); circ(c, -6, -14, 1.4, '#16222c'); circ(c, 6, -14, 1.4, '#16222c');
    poly(c, [-2.5, -10, 2.5, -10, 0, -5], PAL.gold); poly(c, [-13, -20, -8, -30, -5, -20], body); poly(c, [13, -20, 8, -30, 5, -20], body);
    if (boss) for (let i = 0; i < 3; i++) circ(c, -8 + i * 8, 14 + Math.sin(t * 6 + i) * 2, 2, '#9fe3ff');
  },
  shade(c, e, x, y, t, sc, face, W1) {
    const wob = Math.sin(t * 5) * 1.5, wind = e.state === 'windup';
    shadow(c, x, y, 11, 4, 0.3); c.translate(x, y); c.scale(sc * face, sc);
    c.fillStyle = W1('#241a38'); c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-13 + wob, -22, 0, -32); c.quadraticCurveTo(13 - wob, -22, 10, 0); c.quadraticCurveTo(5, -4, 0, 0); c.quadraticCurveTo(-5, -4, -10, 0); c.fill();
    circ(c, -3.5, -21, 2.2, '#d59cff'); circ(c, 3.5, -21, 2.2, '#d59cff'); circ(c, 0, -14, 8, 'rgba(180,108,255,.12)');
    line(c, 8, -14, wind ? 20 : 16, wind ? -30 : -8, '#b46cff', 2.5);
  },
  vane(c, e, x, y, t, sc, face, W1) { if (e.state === 'hide') { for (let i = 0; i < 5; i++) circ(c, x + Math.cos(t * 3 + i * 1.26) * 16, y - 20 + Math.sin(t * 3 + i * 1.26) * 16, 3, 'rgba(180,108,255,.5)'); return; } drawVane(c, x, y - (e.air || 0), t, face, e.flash > 0, e.stun > 0); },
  kraken(c, e, x, y, t, sc, face, W1) {
    if (e.state === 'hide') { ell(c, x, y - 4, 40, 16, 'rgba(15,31,41,.35)'); for (let i = 0; i < 4; i++) circ(c, x - 20 + i * 13 + Math.sin(t * 2 + i) * 3, y - 8 - ((t * 20 + i * 9) % 18), 2.5, 'rgba(255,255,255,.7)'); return; }
    const sw = Math.sin(t * 1.6) * 3;
    for (let i = 0; i < 6; i++) { const a = -2.6 + i * 0.44 + Math.sin(t * 1.3 + i) * 0.12, len = 54 + (i % 2) * 14; line(c, x, y - 4, x + Math.cos(a) * len, y - 4 + Math.sin(a) * len * 0.75, W1('#7a3f6a'), 9); line(c, x, y - 4, x + Math.cos(a) * len, y - 4 + Math.sin(a) * len * 0.75, W1('#a45a8e'), 4); }
    c.translate(x, y - 8);
    // ripples behind the head first, then the head cut off at the water line, then foam in front: it rises out of the sea
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 8, 50 + Math.sin(t * 2) * 3, 13, 0, Math.PI, TAU); c.stroke();
    c.save(); c.beginPath(); c.rect(-70, -90, 140, 98); c.clip(); c.translate(0, sw);
    ell(c, 0, -22, 30, 34, W1('#7a3f6a')); ell(c, -8, -32, 14, 18, W1('#94507f'));
    [-11, 11].forEach((ox) => { ell(c, ox, -14, 8, 9.5, '#fff6c9'); ell(c, ox + (e.dx || 0) * 2, -13, 3.5, 6.5, '#16222c'); });
    if (e.state === 'swell') circ(c, 0, 0, 7, '#16222c');
    for (let i = 0; i < 4; i++) circ(c, -18 + i * 12, -44 + (i % 2) * 5, 2.4, W1('#f3b6d4'));
    c.restore();
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const a0 = 0.15 + i * 0.47 + Math.sin(t * 2.4 + i) * 0.06; c.beginPath(); c.ellipse(0, 8, 33 + Math.sin(t * 3 + i) * 2, 7, 0, a0, a0 + 0.3); c.stroke(); } // broken foam along the front of the water line
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 8, 50 + Math.sin(t * 2) * 3, 13, 0, 0, Math.PI); c.stroke();
    for (let i = 0; i < 5; i++) circ(c, -30 + i * 15 + Math.sin(t * 3 + i * 2) * 3, 4 - Math.abs(Math.sin(t * 2.2 + i)) * 7, 1.8, 'rgba(255,255,255,.7)');
  },
};
function drawVane(c, x, y, t, face, flash, stun) {
  const sway = Math.sin(t * 2) * 1.5, cl = flash ? '#fff' : '#1a1228', ed = flash ? '#fff' : '#3a2552';
  shadow(c, x, y, 13, 5, 0.35);
  c.fillStyle = cl; c.beginPath(); c.moveTo(x - 13, y); c.quadraticCurveTo(x - 15 + sway, y - 26, x - 6, y - 40); c.lineTo(x + 6, y - 40); c.quadraticCurveTo(x + 15 - sway, y - 26, x + 13, y); c.closePath(); c.fill();
  poly(c, [x - 13, y, x - 6, y - 4, x, y, x + 6, y - 4, x + 13, y, x + 9, y - 10, x - 9, y - 10], ed);
  c.fillStyle = cl; c.beginPath(); c.arc(x, y - 42, 9, 0, TAU); c.fill(); poly(c, [x - 9, y - 42, x, y - 58, x + 9, y - 42], cl);
  ell(c, x, y - 41, 6, 5, '#0a0714'); circ(c, x - 2.6 + face, y - 41.5, 1.5, stun ? '#ffe27a' : '#d59cff'); circ(c, x + 2.6 + face, y - 41.5, 1.5, stun ? '#ffe27a' : '#d59cff');
  line(c, x + 12 * face, y - 2, x + 15 * face, y - 52, '#6b4a8a', 2.5); circ(c, x + 15 * face, y - 55, 4.5 + Math.sin(t * 6), 'rgba(180,108,255,.9)'); circ(c, x + 15 * face, y - 55, 2, '#fff');
  circ(c, x, y - 24, 30, 'rgba(180,108,255,.07)');
}

// ---------- Props ----------
const SAGA_PROP = {
  zdoor(c, p, x, y, t) {
    if (p.look === 'path') { poly(c, [x - 12, y, x, y + 10, x + 12, y], 'rgba(255,255,255,.55)'); return; }
    if (p.look === 'stair') { for (let i = 0; i < 5; i++) rrect(c, x - 18 + i * 2, y - 6 - i * 9, 36 - i * 4, 8, 2, i % 2 ? '#dbeaf6' : '#c4d8ea'); circ(c, x, y - 52, 14 + Math.sin(t * 2) * 2, 'rgba(255,255,255,.35)'); return; }
    if (p.look === 'gate') { const open = S && S.tools.dawn; rrect(c, x - 22, y - 50, 44, 54, [20, 20, 2, 2], '#0d0a18'); rrect(c, x - 16, y - 44, 32, 48, [16, 16, 2, 2], open ? '#b46cff' : '#241a38'); if (open) circ(c, x, y - 20, 12 + Math.sin(t * 3) * 3, 'rgba(255,255,255,.35)'); c.strokeStyle = '#6b4a8a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 30, 20, Math.PI, 0); c.stroke(); return; }
    const open = S && (p.zone === 'vault' ? S.flags.revealed : S.flags[p.need] || !p.need); // a doorway in a cliff face
    if (p.crag) { // out in the open the doorway needs a rock to be in: a solid crag you have to walk around
      shadow(c, x, y + 6, 50, 12, 0.3);
      poly(c, [x - 48, y + 6, x - 44, y - 30, x - 30, y - 58, x - 8, y - 76, x + 14, y - 70, x + 34, y - 50, x + 46, y - 22, x + 48, y + 6], '#7d8ca6');
      poly(c, [x - 44, y - 30, x - 30, y - 58, x - 8, y - 76, x - 14, y - 40, x - 30, y + 6, x - 48, y + 6], '#93a2ba');
      poly(c, [x + 14, y - 70, x + 34, y - 50, x + 46, y - 22, x + 48, y + 6, x + 30, y + 6, x + 26, y - 36], '#66748c');
      ell(c, x - 22, y - 62, 14, 5, '#7fae62'); ell(c, x + 20, y - 62, 10, 4, '#7fae62'); circ(c, x - 36, y + 2, 6, '#93a2ba'); circ(c, x + 38, y + 3, 5, '#66748c');
    }
    rrect(c, x - 24, y - 46, 48, 50, [22, 22, 2, 2], '#4f5d76'); rrect(c, x - 17, y - 38, 34, 42, [16, 16, 2, 2], open ? '#16222c' : '#6c7c97');
    if (!open) { ell(c, x - 8, y - 4, 10, 7, '#7d8ca6'); ell(c, x + 9, y - 10, 9, 8, '#8c9db7'); ell(c, x, y - 22, 11, 8, '#7d8ca6'); } else if (p.zone === 'vault') circ(c, x, y - 18, 9 + Math.sin(t * 3) * 2, 'rgba(159,227,255,.4)');
  },
  rune(c, p, x, y, t) {
    const f = S ? S.flags : {}, lit = f.revealed || [f.bossDead, f.desertDone, f.coastDone, f.mountDone, f.skyDone][p.n], col = ['#7fd38a', '#ffd23e', '#74c7cc', '#eaf6ff', '#d59cff'][p.n];
    shadow(c, x, y + 2, 12, 4, 0.25); rrect(c, x - 9, y - 40, 18, 42, [8, 8, 2, 2], '#8d97a3'); rrect(c, x - 9, y - 40, 6, 42, [8, 0, 0, 2], '#a2acb7');
    if (lit) circ(c, x, y - 24, 14 + Math.sin(t * 2 + p.n) * 2, 'rgba(255,255,255,.18)');
    c.strokeStyle = lit ? col : '#5a6470'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath();
    if (p.n === 0) { c.moveTo(x, y - 14); c.lineTo(x, y - 32); c.moveTo(x, y - 22); c.lineTo(x - 5, y - 27); c.moveTo(x, y - 22); c.lineTo(x + 5, y - 27); }
    else if (p.n === 1) { c.arc(x, y - 24, 4, 0, TAU); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; c.moveTo(x + Math.cos(a) * 6, y - 24 + Math.sin(a) * 6); c.lineTo(x + Math.cos(a) * 8.5, y - 24 + Math.sin(a) * 8.5); } }
    else if (p.n === 2) { c.moveTo(x - 6, y - 26); c.quadraticCurveTo(x - 3, y - 31, x, y - 26); c.quadraticCurveTo(x + 3, y - 21, x + 6, y - 26); c.moveTo(x - 6, y - 19); c.quadraticCurveTo(x - 3, y - 24, x, y - 19); c.quadraticCurveTo(x + 3, y - 14, x + 6, y - 19); }
    else if (p.n === 3) { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(x - Math.cos(a) * 7, y - 24 - Math.sin(a) * 7); c.lineTo(x + Math.cos(a) * 7, y - 24 + Math.sin(a) * 7); } }
    else { c.moveTo(x - 7, y - 20); c.quadraticCurveTo(x - 2, y - 32, x + 7, y - 30); c.moveTo(x - 7, y - 20); c.quadraticCurveTo(x, y - 24, x + 5, y - 22); }
    c.stroke();
  },
  sstone(c, p, x, y, t) {
    const f = S ? S.flags : {}, calm = f[p.sid + 'Done'] && !(f.stolen && !f.won), dead = f.stolen && !f.won, col = dead ? '#3b4654' : calm ? (p.sid === 'coast' ? '#74c7cc' : '#d59cff') : '#b98cff';
    shadow(c, x, y + 2, 20, 6, 0.3); poly(c, [x - 15, y, x - 12, y - 44, x - 2, y - 62, x + 11, y - 46, x + 15, y], '#7d8ca6'); poly(c, [x - 12, y - 44, x - 2, y - 62, x + 1, y - 30, x - 6, y], '#9fb0c8');
    if (!dead) circ(c, x, y - 34, 20 + Math.sin(t * (calm ? 1.5 : 5)) * 3, calm ? 'rgba(255,255,255,.14)' : 'rgba(185,140,255,.2)');
    line(c, x - 2, y - 52, x + 2, y - 36, col, 2.5); line(c, x + 2, y - 36, x - 4, y - 22, col, 2.5); line(c, x - 4, y - 22, x + 3, y - 8, col, 2.5);
  },
  wreck(c, p, x, y) {
    const hull = p.glass ? '#8f7a6a' : '#6b4a34', dark = p.glass ? '#6f5d50' : '#4f3526';
    shadow(c, x, y + 6, 46, 10, 0.25); c.save(); c.translate(x, y); c.rotate(-0.12);
    c.fillStyle = hull; c.beginPath(); c.moveTo(-46, -8); c.quadraticCurveTo(-40, 18, 0, 16); c.quadraticCurveTo(40, 18, 50, -14); c.lineTo(34, -10); c.lineTo(-30, -6); c.closePath(); c.fill();
    for (let i = -3; i <= 3; i++) line(c, i * 11, -6, i * 11 - 2, 13, dark, 1.6);
    rrect(c, -36, -12, 70, 5, 2, dark); line(c, -6, -8, 4, -70, dark, 4); line(c, 4, -70, 30, -40, dark, 2); poly(c, [3, -64, 26, -44, 2, -36], p.glass ? 'rgba(240,236,220,.5)' : 'rgba(240,236,220,.85)');
    line(c, 20, -8, 24, -40, dark, 3); ell(c, -18, 6, 7, 5, '#16222c');
    c.restore();
    if (p.glass) { c.fillStyle = 'rgba(191,233,228,.55)'; c.beginPath(); c.ellipse(x, y + 12, 52, 12, 0, 0, TAU); c.fill(); }
  },
  ribs(c, p, x, y) {
    shadow(c, x, y + 4, 46, 8, 0.2);
    for (let i = -3; i <= 3; i++) { const h = 54 - Math.abs(i) * 7; c.strokeStyle = i % 2 ? '#f2f5ea' : '#e2e6d6'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + i * 13 - 9, y); c.quadraticCurveTo(x + i * 13, y - h * 1.5, x + i * 13 + 9, y); c.stroke(); }
    line(c, x - 48, y - 2, x + 48, y - 2, '#e9efe2', 6);
  },
  coral(c, p, x, y, t) {
    const cols = ['#ff7f9c', '#ffb14a', '#b98cff', '#58d6c9', '#ffd23e', '#ff9ec4'], col = cols[p.v % 6], sh = Math.floor(p.v / 2) % 3;
    shadow(c, x, y + 2, 12, 4, 0.2);
    if (sh === 1) { // brain coral
      ell(c, x, y - 8, 13, 10, col); c.strokeStyle = 'rgba(15,31,41,.22)'; c.lineWidth = 1.3; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 5 - 2, y - 15); c.bezierCurveTo(x + i * 5 + 3, y - 11, x + i * 5 - 3, y - 6, x + i * 5 + 1, y - 1); c.stroke(); } ell(c, x - 4, y - 13, 4, 2.5, 'rgba(255,255,255,.4)'); return; }
    if (sh === 2) { // sea fan
      const sw = Math.sin(t * 1.5 + p.v) * 0.06; c.save(); c.translate(x, y); c.rotate(sw); line(c, 0, 0, 0, -8, '#7a5236', 3);
      c.fillStyle = col; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(0, -6); c.bezierCurveTo(-22, -14, -16, -36, 0, -34); c.bezierCurveTo(16, -36, 22, -14, 0, -6); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(0, -6); c.lineTo(i * 4.5, -31 + Math.abs(i) * 2.5); c.stroke(); } c.restore(); return; }
    [[-7, -12, 0.3], [0, -22, 0], [7, -14, -0.3]].forEach(([ox, oy, r], i) => { line(c, x, y, x + ox, y + oy, col, 5); circ(c, x + ox, y + oy, 4.5, col); circ(c, x + ox - 1, y + oy - 1.5, 1.6, 'rgba(255,255,255,.6)'); if (i === 1) { line(c, x + 1, y - 12, x + 7, y - 20, col, 3.5); circ(c, x + 7, y - 20, 3, col); } });
  },
  clam(c, p, x, y, t) {
    const open = S && S.opened[p.id];
    shadow(c, x, y + 2, 14, 5, 0.22); ell(c, x, y - 4, 14, 8, '#b9c7d9');
    for (let i = -3; i <= 3; i++) line(c, x + i * 3.6, y - 1, x + i * 4.4, y - 10, '#8fa0b5', 1.2);
    if (open) { ell(c, x, y - 12, 13, 7, '#ffd6e6'); ell(c, x, y - 11, 9, 4, '#ff9ec4'); }
    else { ell(c, x, y - 9, 13.5, 6.5, '#d5deea'); c.strokeStyle = '#6f8097'; c.lineWidth = 1.6; c.beginPath(); for (let i = -3; i < 3; i++) { c.moveTo(x + i * 4, y - 6); c.lineTo(x + i * 4 + 2, y - 8); c.lineTo(x + i * 4 + 4, y - 6); } c.stroke(); if (Math.sin(t * 2 + x) > 0.9) circ(c, x + 6, y - 12, 1.6, '#fff'); }
  },
  anemone(c, p, x, y, t) {
    const col = ['#ff7f9c', '#b98cff', '#58d6c9', '#ffb14a'][p.v % 4];
    ell(c, x, y, 5, 2.5, 'rgba(15,31,41,.18)');
    for (let i = -3; i <= 3; i++) { const sw = Math.sin(t * 2.2 + i + p.v) * 2.5; line(c, x + i * 1.4, y, x + i * 2.6 + sw, y - 10 - (3 - Math.abs(i)), col, 2); circ(c, x + i * 2.6 + sw, y - 10 - (3 - Math.abs(i)), 1.4, '#fff'); }
  },
  crystal(c, p, x, y, t) {
    const cols = ['#9fe3ff', '#d59cff', '#ffd6f0', '#b9f3d0'], col = cols[p.v % 4], g = 0.5 + Math.sin(t * 2 + p.v) * 0.5;
    shadow(c, x, y + 2, 11, 4, 0.2); circ(c, x, y - 18, 20, 'rgba(255,255,255,' + 0.08 * g + ')');
    poly(c, [x - 8, y, x - 10, y - 20, x - 4, y - 32, x + 1, y - 18, x, y], col); poly(c, [x, y, x + 1, y - 22, x + 7, y - 40, x + 11, y - 16, x + 9, y], '#ffffff'); poly(c, [x + 1, y - 22, x + 7, y - 40, x + 6, y - 14, x + 3, y], col);
  },
  lighthouse(c, p, x, y, t) {
    shadow(c, x, y + 4, 26, 8, 0.3);
    poly(c, [x - 18, y, x - 11, y - 96, x + 11, y - 96, x + 18, y], '#f4f1e6'); [[-15, -22, 30], [-13, -52, 26], [-12, -80, 24]].forEach(([ox, oy, w]) => rrect(c, x + ox, y + oy, w, 12, 0, '#d9534f'));
    rrect(c, x - 15, y - 104, 30, 9, 2, '#4a5a6a'); rrect(c, x - 9, y - 120, 18, 17, 2, '#ffe27a'); poly(c, [x - 13, y - 120, x, y - 134, x + 13, y - 120], '#d9534f'); rrect(c, x - 5, y - 16, 10, 16, [5, 5, 0, 0], '#4a5a6a');
    const a = t * 0.9; c.save(); c.translate(x, y - 112); c.rotate(a); const g = c.createLinearGradient(0, 0, 150, 0); g.addColorStop(0, 'rgba(255,240,170,.5)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(150, -26); c.lineTo(150, 26); c.closePath(); c.fill(); c.restore();
  },
  altar(c, p, x, y, t) {
    const n = S ? (S.frags || 0) : 0, has = S && S.tools.dawn;
    shadow(c, x, y + 3, 24, 7, 0.3); rrect(c, x - 22, y - 16, 44, 20, 4, '#5f6f8c'); rrect(c, x - 26, y - 22, 52, 9, 3, '#8194b8');
    for (let i = 0; i < 5; i++) circ(c, x - 18 + i * 9, y - 18, 3, i < n ? '#ffd9a0' : '#2c3550');
    if (n >= 5 && !has) { circ(c, x, y - 44, 16 + Math.sin(t * 3) * 3, 'rgba(255,200,120,.3)'); poly(c, [x - 3, y - 26, x, y - 62, x + 3, y - 26], '#ffcf8a'); rrect(c, x - 7, y - 28, 14, 3, 1, '#ffe9c4'); }
  },
  target(c, p, x, y, t) {
    const bob = Math.sin(t * 2 + p.n) * 2, yy = y - 14 + bob;
    if (p.hit) { circ(c, x, yy, 9, '#3b4654'); circ(c, x, yy, 4, '#5a6470'); return; }
    circ(c, x, yy, 16, 'rgba(255,226,122,.18)'); circ(c, x, yy, 11, '#fff'); circ(c, x, yy, 8, '#e8503a'); circ(c, x, yy, 5, '#fff'); circ(c, x, yy, 2.5, '#e8503a');
  },
  throne(c, p, x, y, t) {
    const n = S ? (S.stones || 0) : 0;
    shadow(c, x, y + 4, 30, 9, 0.35); rrect(c, x - 22, y - 12, 44, 16, 3, '#1a1228'); poly(c, [x - 20, y - 12, x - 26, y - 84, x - 8, y - 66, x, y - 96, x + 8, y - 66, x + 26, y - 84, x + 20, y - 12], '#241a38'); rrect(c, x - 14, y - 40, 28, 30, 3, '#0d0a18');
    ['#7fd38a', '#ffd23e', '#74c7cc', '#eaf6ff', '#d59cff'].forEach((col, i) => { const a = Math.PI + (i + 0.5) * Math.PI / 5, lx = x + Math.cos(a) * 44, ly = y - 60 + Math.sin(a) * 34 + Math.sin(t * 2 + i) * 2; circ(c, lx, ly, 9, i < n ? 'rgba(255,255,255,.08)' : 'rgba(180,108,255,.25)'); circ(c, lx, ly, 4.5, i < n ? '#3b3350' : col); });
  },
  spirit(c, p, x, y, t) {
    const yy = y - 46 + Math.sin(t * 1.4) * 5, d = Math.sin(t * 0.5) > 0 ? 1 : -1;
    c.save(); c.translate(x, yy); c.scale(d, 1); c.globalAlpha = 0.7 + Math.sin(t * 2) * 0.1;
    c.scale(d, 1); // undo the flip: the guardian is a tall hooded figure of light, not a creature
    const sw = Math.sin(t * 1.1) * 3, g = c.createRadialGradient(0, -6, 4, 0, -6, 62); g.addColorStop(0, 'rgba(233,220,255,.42)'); g.addColorStop(0.5, 'rgba(213,156,255,.16)'); g.addColorStop(1, 'rgba(213,156,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -6, 62, 0, TAU); c.fill();
    const robe = c.createLinearGradient(0, -40, 0, 46); robe.addColorStop(0, '#f6efff'); robe.addColorStop(0.55, '#dcc8ff'); robe.addColorStop(1, 'rgba(200,170,255,0)'); c.fillStyle = robe;
    c.beginPath(); c.moveTo(0, -44); c.bezierCurveTo(13, -44, 15, -28, 12, -20); c.bezierCurveTo(24, -6, 22, 18, 26 + sw, 40); c.quadraticCurveTo(14 + sw, 34, 8 + sw * 0.6, 46); c.quadraticCurveTo(0, 36, -8 + sw * 0.6, 46); c.quadraticCurveTo(-14 + sw, 34, -26 + sw, 40); c.bezierCurveTo(-22, 18, -24, -6, -12, -20); c.bezierCurveTo(-15, -28, -13, -44, 0, -44); c.closePath(); c.fill();
    c.fillStyle = '#4a3470'; c.beginPath(); c.ellipse(0, -30, 7.5, 9.5, 0, 0, TAU); c.fill(); // the dark inside the hood, and two calm lights for eyes
    circ(c, -3, -30, 1.5, '#fff7d6'); circ(c, 3, -30, 1.5, '#fff7d6');
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-12, -20); c.quadraticCurveTo(0, -12, 12, -20); c.stroke();
    c.strokeStyle = 'rgba(174,140,236,.55)'; c.lineWidth = 1.2; for (const q of [-9, 0, 9]) { c.beginPath(); c.moveTo(q * 0.5, -8); c.quadraticCurveTo(q + sw * 0.5, 14, q * 1.5 + sw, 34); c.stroke(); }
    const pu = 0.75 + Math.sin(t * 3) * 0.25; circ(c, 0, -6, 7 * pu, 'rgba(255,240,190,.35)'); poly(c, [0, -11, 2, -8, 5, -6, 2, -4, 0, -1, -2, -4, -5, -6, -2, -8], '#fff3c0'); // the note it keeps, at its heart
    c.restore(); c.globalAlpha = 1;
    if (Math.random() < 0.2) parts.push({ x: x + rand(-30, 30), y: yy + rand(-10, 10), vx: 0, vy: -14, life: 0.9, max: 0.9, color: 'rgba(233,220,255,.8)', size: 1.8 });
  },
  vanep(c, p, x, y, t) { const k = clamp((Game.time - p.t0) / 0.35, 0, 1); drawVane(c, x, y - (1 - k) * 260, t, P.x >= x ? 1 : -1, false, false); },
  skip(c, p, x, y, t) { shadow(c, x, y, 9, 3, 0.2); line(c, x, y, x, y - 24, '#7a5236', 3); rrect(c, x - 13, y - 34, 26, 13, 2, '#d9c189'); poly(c, [x - 5, y - 31, x + 4, y - 27.5, x - 5, y - 24], '#7a5236'); },
};
