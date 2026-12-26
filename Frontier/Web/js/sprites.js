'use strict';
/* sprites.js: all art is drawn in code. Static tile objects are cached to small canvases;
   characters, creatures and props are drawn live so they can animate. */

const SPR_RES = 3;
const Spr = { obj: {} };
function shadow(c, x, y, rx, ry, a = 0.2) { c.fillStyle = 'rgba(24,26,78,' + Math.min(0.5, a * 1.55) + ')'; c.beginPath(); c.ellipse(x + rx * 0.4, y + ry * 0.3, rx * 1.12, ry * 0.9, 0.3, 0, TAU); c.fill(); }
function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function ell(c, x, y, rx, ry, col, rot = 0) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); }
function poly(c, pts, col) { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
function rrect(c, x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function line(c, x0, y0, x1, y1, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }

function makeSprite(w, h, ax, ay, fn) {
  const cv = document.createElement('canvas');
  cv.width = w * SPR_RES; cv.height = h * SPR_RES;
  const c = cv.getContext('2d');
  c.scale(SPR_RES, SPR_RES); c.translate(ax, ay);
  fn(c);
  return { cv, w, h, ax, ay };
}

function glowSprite(size, inner, rgb) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d'), g = c.createRadialGradient(size / 2, size / 2, size * inner, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
  c.fillStyle = g; c.fillRect(0, 0, size, size);
  return cv;
}
function buildSprites() {
  Spr.hole = glowSprite(128, 0.125, '0,0,0');       // punched out of the darkness layer
  Spr.glow = glowSprite(64, 0.05, '255,226,122');   // soft light around wisps
  const pine = (a, b, snow) => (c) => { // tiers lit from the left, each one shading the tier under it
    ell(c, 2, -1, 7, 3, 'rgba(24,26,78,.4)');
    poly(c, [-3.5, 0, -3, -16, 3, -16, 4, 0], '#7a4a3c'); poly(c, [0.5, 0, 0.5, -16, 3, -16, 4, 0], '#4a2f48');
    [[18, -11, -38], [15, -27, -52], [11, -43, -66]].forEach(([w, y0, y1]) => {
      poly(c, [-w, y0, -w * 0.5, y0 + 4, 0, y0 + 1, w * 0.5, y0 + 4, w, y0, 0, y1], '#123a3a');
      poly(c, [-w, y0 - 2, w, y0 - 2, 0, y1], a);
      poly(c, [-w, y0 - 2, -w * 0.25, y0 - 2, 0, y1], b);
      poly(c, [-w * 0.72, y0 - 5, -w * 0.4, y0 - 5, -w * 0.1, y1 + 7], snow ? '#f4f9fd' : 'rgba(190,240,150,.42)');
      if (snow) poly(c, [-w * 0.5, y0 + (y1 - y0) * 0.5, w * 0.5, y0 + (y1 - y0) * 0.5, 0, y1], '#f4f9fd');
    });
  };
  const oak = (dk, md, lt, hi) => (c) => { // layered leaves: dark body, mid tone, then bright clusters where the light lands
    ell(c, 2, -1, 9, 3.5, 'rgba(24,26,78,.4)');
    poly(c, [-6, 0, -4, -28, 4, -28, 7, 0], '#7a4a3c'); poly(c, [1, 0, 1.5, -28, 4, -28, 7, 0], '#4a2f48');
    poly(c, [-6, 0, -9, 2, -4, -5], '#7a4a3c'); poly(c, [7, 0, 10, 2, 5, -5], '#4a2f48');
    const bl = [[0, -44, 18], [-15, -36, 12.5], [15, -35, 12.5], [-8, -55, 12], [9, -53, 11.5], [0, -31, 13], [-19, -46, 9], [19, -45, 8.5]];
    for (const [x, y, r] of bl) ell(c, x + 1.5, y + 3, r, r * 0.95, dk);
    for (const [x, y, r] of bl) ell(c, x, y, r * 0.93, r * 0.87, md);
    for (const [x, y, r] of bl) ell(c, x - r * 0.16, y - r * 0.2, r * 0.72, r * 0.66, lt);
    for (const [x, y, r] of bl) if (x < 8 && y < -34) { ell(c, x - r * 0.3, y - r * 0.36, r * 0.44, r * 0.38, hi); ell(c, x - r * 0.55, y - r * 0.05, r * 0.13, r * 0.1, hi); ell(c, x + r * 0.05, y - r * 0.6, r * 0.12, r * 0.09, '#d6f58a'); }
    for (let k = 0; k < 9; k++) { const a = 2.2 + k * 0.42; ell(c, Math.cos(a) * 24, -42 + Math.sin(a) * 19, 2.4, 1.7, k % 2 ? md : lt, a); }
  };
  Spr.obj[O.TREE] = [makeSprite(72, 84, 36, 76, oak('#1f4a3a', '#2f7a3c', '#55a83c', '#93d24a')), makeSprite(72, 84, 36, 76, oak('#234f33', '#3a8436', '#66b23e', '#a9dc52')), makeSprite(72, 84, 36, 76, oak('#1d4640', '#2c7448', '#4fa252', '#86cc66'))];
  Spr.obj[O.PINE] = [makeSprite(48, 78, 24, 70, pine('#1f5f52', '#2d7b67')), makeSprite(48, 78, 24, 70, pine('#1a5349', '#27705e')), makeSprite(48, 78, 24, 70, pine('#215a5c', '#2f7877')),
    makeSprite(48, 78, 24, 70, pine('#c56a35', '#e39248'))];
  Spr.obj[O.SNOWPINE] = [makeSprite(48, 78, 24, 70, pine('#3c6f79', '#4f8b93', true))];
  Spr.obj[O.MANGROVE] = [0, 1].map((v) => makeSprite(68, 74, 34, 64, (c) => { // stilt roots, a low wide crown in layers, lit from the upper left
    ell(c, 3, 0, 15, 4.5, 'rgba(24,26,78,.38)');
    [[-13, 0], [-5, 1], [5, 1], [13, 0]].forEach(([x, y], k) => { c.strokeStyle = k < 2 ? '#7a5a4a' : '#46323c'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(x * 1.2, -13, x, y); c.stroke(); });
    poly(c, [-4, -18, -3.5, -34, 3.5, -34, 4, -18], '#7a5a4a'); poly(c, [0.5, -18, 0.5, -34, 3.5, -34, 4, -18], '#46323c');
    const dk = '#1f4640', md = v ? '#3c7566' : '#447a58', lt = v ? '#62a088' : '#6aa870', hi = v ? '#9cd0b0' : '#a6d894';
    const bl = [[0, -39, 17, 10], [-15, -33, 12, 8], [15, -34, 12, 8], [-6, -46, 12, 7], [8, -45, 11, 6.5]];
    for (const [x, y, rx, ry] of bl) ell(c, x + 1.5, y + 3, rx, ry, dk);
    for (const [x, y, rx, ry] of bl) ell(c, x, y, rx * 0.94, ry * 0.9, md);
    for (const [x, y, rx, ry] of bl) ell(c, x - rx * 0.15, y - ry * 0.22, rx * 0.72, ry * 0.66, lt);
    for (const [x, y, rx, ry] of bl) if (x < 6) ell(c, x - rx * 0.3, y - ry * 0.4, rx * 0.4, ry * 0.36, hi);
    [[-14, -33], [3, -47], [15, -35], [-3, -36]].forEach(([x, y]) => { circ(c, x, y, 2.2, '#c79bd6'); circ(c, x - 0.6, y - 0.6, 1, '#ecd4f4'); });
  }));

  Spr.obj[O.ROCK] = [0, 1].map((v) => makeSprite(44, 34, 20, 27, (c) => {
    const s = v ? 13 : 14, x = 0, y = -2;
    shadow(c, 1, 0, 14, 5, 0.26);
    poly(c, [x - s, y, x - s * 0.8, y - s * 0.62, x - s * 0.2, y - s * 0.95, x + s * 0.55, y - s * 0.8, x + s, y - s * 0.25, x + s * 0.85, y + s * 0.12, x - s * 0.6, y + s * 0.16], '#4d4873');
    poly(c, [x - s * 0.8, y - s * 0.62, x - s * 0.2, y - s * 0.95, x + s * 0.55, y - s * 0.8, x + s * 0.3, y - s * 0.42, x - s * 0.35, y - s * 0.36], '#c9c6dc');
    poly(c, [x - s, y, x - s * 0.8, y - s * 0.62, x - s * 0.35, y - s * 0.36, x - s * 0.25, y + s * 0.1, x - s * 0.6, y + s * 0.16], '#8f8ab0');
    poly(c, [x - s * 0.35, y - s * 0.36, x + s * 0.3, y - s * 0.42, x + s * 0.45, y + s * 0.1, x - s * 0.25, y + s * 0.1], '#7a759d');
    poly(c, [x - s * 0.2, y - s * 0.95, x + s * 0.1, y - s * 0.9, x - s * 0.1, y - s * 0.6, x - s * 0.5, y - s * 0.6], '#e6e4f2');
    for (let k = 0; k < 3; k++) { const bx = x - s * 0.8 + k * s * 0.6; poly(c, [bx - 2, y + 3, bx, y - 3, bx + 2, y + 3], k % 2 ? '#3f8a35' : '#7cc142'); }
  }));
  { // sandstone versions for the desert
    const SP = { '#4d4873': '#7e412e', '#c9c6dc': '#f0c690', '#8f8ab0': '#d99a66', '#7a759d': '#b46d47', '#e6e4f2': '#fbe4bc', '#3f8a35': '#a8914a', '#7cc142': '#d8c070', '#55a83c': '#c9a56e', '#93d24a': '#e8cf8e' };
    Spr.sandPal = SP;
  }
  Spr.obj[O.WALL] = [0, 1].map((v) => makeSprite(52, 52, 24, 42, (c) => { // a big faceted boulder: lit top, mid face on the left, dark on the right
    shadow(c, 1, 1, 19, 6.5, 0.28);
    poly(c, [-18, 2, -19, -13, -10, -28, 7, -30, 18, -17, 18, 2], '#4d4873');
    poly(c, [-19, -13, -10, -28, 7, -30, 3, -17, -9, -13], '#c9c6dc');
    poly(c, [-18, 2, -19, -13, -9, -13, -6, 2], '#8f8ab0');
    poly(c, [-9, -13, 3, -17, 7, 2, -6, 2], '#7a759d');
    poly(c, [-10, -28, -2, -29, -5, -21, -13, -19], '#e6e4f2');
    line(c, 3, -17, 6, -4, 'rgba(45,40,90,.45)', 1.3);
    ell(c, v ? -8 : 6, -25, 7, 3.2, '#55a83c'); ell(c, v ? -10 : 4, -26, 3.5, 1.6, '#93d24a'); ell(c, v ? 10 : -11, -6, 4.5, 2.2, '#3f8a35');
    for (let k = 0; k < 4; k++) { const bx = -15 + k * 10; poly(c, [bx - 2, 3, bx, -4, bx + 2, 3], k % 2 ? '#3f8a35' : '#7cc142'); }
  }));

  Spr.obj[O.TALLGRASS] = [0, 1].map((v) => makeSprite(34, 30, 17, 24, (c) => {
    [[-11, -14, -3], [-6, -19, 2], [-1, -22, -2], [4, -18, 3], [9, -15, 1], [12, -11, 4]].forEach(([x, h, l], i) =>
      poly(c, [x - 2.5, 0, x + 2.5, 0, x + l, h], (i + v) % 2 ? '#7fb24a' : '#b9d862'));
  }));
  Spr.obj[O.REED] = [0, 1].map((v) => makeSprite(34, 46, 17, 38, (c) => {
    [[-9, -26, -2], [-3, -34, 1], [3, -29, 2], [9, -24, 3]].forEach(([x, h, l], i) => {
      line(c, x, 0, x + l, h, i % 2 ? '#8fa05a' : '#a8b76a', 2);
      if ((i + v) % 2) rrect(c, x + l - 2, h - 2, 4, 9, 2, '#7a5236');
    });
    poly(c, [-13, 0, -9, 0, -15, -14], '#a8b76a'); poly(c, [9, 0, 13, 0, 15, -12], '#8fa05a');
  }));
  Spr.obj[O.FERN] = [0, 1].map((v) => makeSprite(36, 28, 18, 22, (c) => {
    [-1.1, -0.55, 0, 0.55, 1.1].forEach((a, i) => ell(c, Math.sin(a) * 9, -6 - Math.cos(a) * 7, 3.6, 10, (i + v) % 2 ? '#5fa37c' : '#86c79c', a));
  }));
  Spr.obj[O.BRAMBLE] = [makeSprite(44, 48, 22, 38, (c) => {
    shadow(c, 0, 1, 18, 5);
    [[-8, -8, 10], [7, -7, 10], [0, -17, 11], [-9, -20, 7], [9, -21, 7], [0, -3, 9]].forEach(([x, y, r], i) => circ(c, x, y, r, i % 2 ? '#4d3a55' : '#5d4563'));
    c.strokeStyle = '#7a5a7c'; c.lineWidth = 2.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-15, -2); c.bezierCurveTo(-6, -30, 6, 6, 15, -24); c.stroke();
    c.beginPath(); c.moveTo(-14, -24); c.bezierCurveTo(0, -6, 4, -30, 14, -4); c.stroke();
    [[-11, -14], [-3, -22], [5, -9], [11, -18], [-6, -4], [1, -28], [12, -8]].forEach(([x, y]) => poly(c, [x - 2, y + 2, x + 2, y + 2, x, y - 4], '#e9dff0'));
    [[-7, -19], [6, -16], [0, -9]].forEach(([x, y]) => circ(c, x, y, 2.2, '#e86a9a'));
  })];
  Spr.obj[O.CACTUS] = [0, 1].map((v) => makeSprite(44, 64, 21, 55, (c) => { // a ribbed saguaro: lit on the left, shaded on the right
    ell(c, 2, -1, 7, 3, 'rgba(24,26,78,.4)');
    const limb = (x, y, w, hh) => { rrect(c, x, y, w, hh, w / 2, '#2f7a4a'); rrect(c, x, y, w * 0.62, hh, w / 2, '#4aa860'); rrect(c, x + 1, y + 2, w * 0.24, hh - 4, 1.5, '#8fd684'); };
    if (v) { limb(-16, -31, 7, 14); rrect(c, -16, -21, 13, 6, 3, '#4aa860'); limb(9, -37, 7, 13); rrect(c, 4, -29, 12, 6, 3, '#2f7a4a'); }
    else { limb(9, -34, 7, 16); rrect(c, 4, -24, 12, 6, 3, '#2f7a4a'); }
    limb(-6, -42, 12, 42);
    for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(20,70,50,.35)'; c.fillRect(2.5, -36 + k * 7, 1.2, 3.5); }
    circ(c, 0, -43, 3.4, '#ff7fae'); circ(c, -1, -44, 1.6, '#ffd0e0');
  }));

  Spr.obj[O.DRYBUSH] = [0, 1].map((v) => makeSprite(34, 26, 17, 21, (c) => {
    [-1.2, -0.6, 0, 0.6, 1.2].forEach((a, i) => line(c, 0, 0, Math.sin(a) * 13, -Math.cos(a) * 13 - 3, (i + v) % 2 ? '#b08f52' : '#c9a96a', 2));
    [[-7, -9], [5, -12], [0, -15]].forEach(([x, y]) => circ(c, x, y, 1.6, '#e3c06c'));
  }));
  Spr.obj[O.DRIFT] = [makeSprite(44, 44, 22, 34, (c) => { shadow(c, 0, 2, 19, 5); ell(c, 0, -8, 19, 14, '#dfe9f4'); ell(c, -5, -14, 12, 9, '#f6fafd'); ell(c, 8, -4, 9, 6, '#f6fafd'); circ(c, -9, -3, 2, '#c5d6e8'); })];
  Spr.obj[O.HEDGE] = [0, 1].map((v) => makeSprite(40, 52, 20, 42, (c) => {
    shadow(c, 0, 2, 18, 5, 0.3);
    rrect(c, -16, -30, 32, 34, 7, '#17463c'); rrect(c, -16, -36, 32, 22, 9, '#1f5f52');
    [[-8, -30], [5, -27], [-2, -20], [9, -33]].forEach(([x, y], i) => circ(c, x, y, 5 + (i + v) % 2, '#2d7b67'));
    if (v) circ(c, -9, -12, 2, '#e8503a');
  }));
  Spr.obj[O.GATE] = [makeSprite(36, 58, 18, 48, (c) => {
    rrect(c, -16, -46, 32, 50, 3, '#55617a'); rrect(c, -16, -46, 32, 8, 3, '#7f8da6');
    line(c, -16, -20, 16, -20, '#46516a', 2);
    c.strokeStyle = PAL.res; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -24, 8, 0, TAU); c.moveTo(0, -36); c.lineTo(0, -12); c.moveTo(-6, -30); c.lineTo(6, -18); c.stroke();
  })];
}

// ---------- Item icons (held up on a find, and used on the map) ----------
function drawIcon(c, kind, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  switch (kind) {
    case 'lantern': rrect(c, -5, -8, 10, 13, 2, '#3b4654'); rrect(c, -3, -6, 6, 9, 1, '#ffe27a'); c.strokeStyle = '#3b4654'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -9, 4, Math.PI, 0); c.stroke(); break;
    case 'hook': c.strokeStyle = '#dfe7ee'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(1, -4, 7, -2.4, 0.9); c.stroke(); line(c, -3, 0, -6, 9, '#8a5a3a', 3.5); break;
    case 'compass': circ(c, 0, 0, 9, '#d9b25a'); circ(c, 0, 0, 7, '#f6efd9'); poly(c, [0, -6, 2, 0, -2, 0], '#e8503a'); poly(c, [0, 6, 2, 0, -2, 0], '#3b4654'); break;
    case 'whistle': rrect(c, -9, -3, 15, 7, 3, '#c9a96a'); circ(c, 5, 0, 5, '#b08f52'); circ(c, 5, 0, 2, '#5b3a29'); rrect(c, -4, -5, 3, 3, 1, '#5b3a29'); break;
    case 'heart': c.fillStyle = '#ff5d6c'; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -2, -8, -12, 0, -5); c.bezierCurveTo(8, -12, 14, -2, 0, 8); c.fill(); poly(c, [0, 8, -2, 13, 2, 13], '#7fb24a'); break;
    case 'charm': circ(c, 0, 0, 8, '#6fe0a8'); circ(c, 0, 0, 4, '#eafff4'); line(c, 0, -8, 0, -13, '#c9a96a', 2); break;
    default: poly(c, [0, -11, 6, -2, 3, 9, -3, 9, -6, -2], PAL.res); poly(c, [0, -11, 6, -2, 0, 1], '#dcc8ff');
  }
  c.restore();
}

// ---------- People ----------
function drawPlayer(c) {
  const t = Game.time, cine = Game.cine && Game.cine.icon ? Game.cine : null;
  const x = P.x, y = P.y, fx = P.fx, fy = P.fy;
  const bob = P.moving ? Math.abs(Math.sin(P.walk)) * -2 : Math.sin(t * 2.5) * 0.6;
  const coat = S && S.armor && S.armor.coat;
  if (P.power > 0) circ(c, x, y - 14, 22 + Math.sin(t * 12) * 2, 'rgba(255,226,122,.3)');
  if (P.inv > 0 && Math.floor(t * 18) % 2) c.globalAlpha = 0.45;
  shadow(c, x, y, 10, 4, 0.25);
  c.save();
  if (P.state === 'dodge') { c.translate(x, y - 10); c.rotate((P.dvx > 0 ? 1 : -1) * (1 - P.t / 0.24) * TAU); c.scale(0.82, 0.82); c.translate(-x, -(y - 10)); }
  const sw = P.moving ? Math.sin(P.walk) * 3.5 : 0;
  rrect(c, x - 6.5, y - 8 + Math.max(0, sw) * 0.4, 5, 8 - Math.max(0, sw) * 0.4, 2, '#3b3340');
  rrect(c, x + 1.5, y - 8 + Math.max(0, -sw) * 0.4, 5, 8 - Math.max(0, -sw) * 0.4, 2, '#2a2430');
  // scarf trails behind the facing direction
  const sx = x - fx * 6, sy = y - 21 + bob, wv = Math.sin(t * 7 + P.walk) * 2.5;
  poly(c, [sx, sy - 2, sx - fx * 13 - fy * wv, sy - 1 + Math.abs(fx) * 2 + wv, sx - fx * 11 + fy * 2, sy + 5 + wv * 0.5, sx, sy + 3], '#ffb938');
  rrect(c, x - 8, y - 22 + bob, 16, 17, 6, '#e8503a');
  rrect(c, x + 1, y - 22 + bob, 7, 17, [0, 6, 6, 0], 'rgba(96,20,44,.3)'); rrect(c, x - 7, y - 21 + bob, 3, 8, 2, 'rgba(255,196,160,.4)'); // lit from the upper left: a bright shoulder, a shaded side
  rrect(c, x - 8, y - 12 + bob, 16, 3, 1, '#a8322a');
  if (S && S.armor.boots) { rrect(c, x - 7, y - 4, 6, 4, 2, '#8d97a3'); rrect(c, x + 1, y - 4, 6, 4, 2, '#8d97a3'); }
  if (coat) { rrect(c, x - 8, y - 22 + bob, 16, 9, [6, 6, 2, 2], '#8d97a3'); rrect(c, x - 8, y - 22 + bob, 6, 9, [6, 2, 2, 2], '#b5bec8'); }
  rrect(c, x + (fx >= 0 ? -10 : 5), y - 15 + bob, 5, 7, 2, '#8a5a3a');
  if (cine) { line(c, x - 7, y - 19, x - 9, y - 32, '#e8503a', 4); line(c, x + 7, y - 19, x + 9, y - 32, '#e8503a', 4); }
  circ(c, x + fx * 1.5, y - 27 + bob, 7.5, '#f3c9a0'); circ(c, x + fx * 1.5 + 2.6, y - 25.6 + bob, 5, 'rgba(196,120,90,.22)'); ell(c, x + fx * 1.5, y - 30.4 + bob, 7, 2.6, 'rgba(110,60,60,.3)'); // cheek in shade, and the brim's shadow across the brow
  if (fy > -0.45) { circ(c, x + fx * 4 - 2.6, y - 27 + fy * 2 + bob, 1.2, '#2b2a33'); circ(c, x + fx * 4 + 2.6, y - 27 + fy * 2 + bob, 1.2, '#2b2a33'); }
  ell(c, x + fx + 0.6, y - 30.2 + bob, 12.5, 4.6, '#b99e68'); ell(c, x + fx, y - 31 + bob, 12.5, 4.6, '#f4e3b0'); ell(c, x + fx - 4, y - 32 + bob, 6, 1.6, '#fff6d6');
  rrect(c, x - 6.5 + fx, y - 40 + bob, 13, 9, 4, '#f4e3b0'); rrect(c, x + 0.5 + fx, y - 40 + bob, 6, 8, [0, 4, 0, 0], '#d9c388'); rrect(c, x - 5.5 + fx, y - 39.2 + bob, 3, 4, 2, '#fff6d6');
  rrect(c, x - 6.5 + fx, y - 34.5 + bob, 13, 2.5, 1, S && S.armor.helm ? '#b5bec8' : '#2b3a4a');
  if (S && S.armor.helm) rrect(c, x - 6.5 + fx, y - 40 + bob, 13, 4, [4, 4, 0, 0], '#8d97a3');
  if (P.lantern && !cine) { const lx = x + (fx >= 0 ? 11 : -11), ly = y - 11 + bob; circ(c, lx, ly, 7, 'rgba(255,226,122,.35)'); drawIcon(c, 'lantern', lx, ly, 0.7); }
  c.restore();
  if (P.state === 'attack') {
    const p = 1 - P.t / 0.26, a0 = Math.atan2(fy, fx), dir = P.swingDir, a = a0 + (p * 2 - 1) * 1.35 * dir, ox = x, oy = y - 12;
    const gg = groundAtPx(P.x, P.y), pale = gg === G.SNOW || gg === G.SAND || gg === G.ICE || gg === G.GLASS || gg === G.CLOUD || gg === G.TIDE || gg === G.CAMP;
    c.fillStyle = (pale ? 'rgba(70,110,160,' : 'rgba(255,246,201,') + ((pale ? 0.5 : 0.75) * (1 - p)) + ')';
    c.beginPath(); c.arc(ox, oy, 40, a0 - 1.35 * dir, a, dir < 0); c.arc(ox, oy, 20, a, a0 - 1.35 * dir, dir > 0); c.closePath(); c.fill();
    // a dark edge so the swing reads on snow, sand and glass as well as on grass
    c.strokeStyle = 'rgba(15,31,41,' + (0.55 * (1 - p)) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(ox, oy, 40, a0 - 1.35 * dir, a, dir < 0); c.stroke();
    line(c, ox + Math.cos(a) * 8, oy + Math.sin(a) * 8, ox + Math.cos(a) * 37, oy + Math.sin(a) * 37, '#0f1f29', 7.5);
    line(c, ox + Math.cos(a) * 8, oy + Math.sin(a) * 8, ox + Math.cos(a) * 36, oy + Math.sin(a) * 36, S && S.tools.dawn ? '#ffcf8a' : S && S.up.bog ? '#bfe3d0' : '#f6fbff', 4);
    line(c, ox + Math.cos(a) * 4, oy + Math.sin(a) * 4, ox + Math.cos(a) * 11, oy + Math.sin(a) * 11, '#8a5a3a', 5);
  }
  c.globalAlpha = 1;
  if (cine) {
    const iy = y - 54 + Math.sin(t * 4) * 1.5;
    c.save(); c.translate(x, iy); c.rotate(t);
    for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); poly(c, [-3, -14, 3, -14, 0, -26], 'rgba(255,226,122,.55)'); }
    c.restore();
    circ(c, x, iy, 13, 'rgba(255,246,201,.9)');
    drawIcon(c, cine.icon, x, iy, 1.1);
  }
}

const NPC_LOOK = {
  maren: { coat: '#3f7a63', trim: '#2c5a48', h: 24, w: 16, hair: '#d8dde0' },
  odo: { coat: '#d9c189', trim: '#8a5a3a', h: 18, w: 19, hair: '#e07a2e' },
  fenwick: { coat: '#4a7fa0', trim: '#33607c', h: 22, w: 15, hair: '#c9a96a' },
  marl: { coat: '#c98a4a', trim: '#8f5236', h: 21, w: 17, hair: '#f6efd9' },
  wren: { coat: '#6d8f4e', trim: '#4f6f38', h: 22, w: 15, hair: '#b08fc4' },
  mira: { coat: '#b0578a', trim: '#7d3a62', h: 22, w: 15, hair: '#2b2a33' },
  v1: { coat: '#b9a04a', trim: '#7a6a2e', h: 23, w: 17, hair: '#7a5236' },
  v2: { coat: '#f1e6d0', trim: '#c9b78f', h: 21, w: 17, hair: '#c56a35' },
  v3: { coat: '#5fa9b8', trim: '#3f8291', h: 14, w: 12, hair: '#ffd23e' },
  v4: { coat: '#6b7f96', trim: '#4a5a6a', h: 22, w: 16, hair: '#d8dde0' },
  bram: { coat: '#8a6a4a', trim: '#5b4030', h: 20, w: 17, hair: '#e6e9ea' },
  tamsin: { coat: '#5c8f4e', trim: '#3f6a37', h: 22, w: 14, hair: '#7a3f2a' },
};
function drawNPC(c, p) {
  const o = NPC_LOOK[p.who], x = p.x, y = p.y, bob = p.moving ? Math.abs(Math.sin(Game.time * 8 + p.hx)) * -1.8 : Math.sin(Game.time * 2 + p.x) * 0.7, hy = y - o.h - 5 + bob;
  const look = p.moving ? p.face : clamp((P.x - x) / 40, -1, 1);
  shadow(c, x, y, 11, 4, 0.25);
  rrect(c, x - o.w / 2, y - o.h + bob, o.w, o.h, 6, o.coat);
  rrect(c, x - o.w / 2, y - 6, o.w, 6, 3, o.trim);
  circ(c, x, hy, 7.5, p.who === 'odo' ? '#e9b48c' : '#f0cfae');
  circ(c, x + look * 3 - 2.6, hy + 0.5, 1.2, '#2b2a33'); circ(c, x + look * 3 + 2.6, hy + 0.5, 1.2, '#2b2a33');
  if (p.who === 'maren') { ell(c, x, hy - 4, 8, 5, o.hair); circ(c, x, hy - 10, 4, o.hair); line(c, x + 12, y, x + 12, y - 36, '#7a5236', 2.5); circ(c, x + 12, y - 37, 3, PAL.gold); }
  if (p.who === 'odo') { ell(c, x, hy + 5, 6.5, 5, o.hair); rrect(c, x - 7, hy - 6, 14, 4, 2, '#3b4654'); circ(c, x - 3.5, hy - 4, 2.6, '#9fe3ff'); circ(c, x + 3.5, hy - 4, 2.6, '#9fe3ff'); }
  if (p.who === 'bram') { ell(c, x, hy + 5.5, 6, 5.5, o.hair); rrect(c, x - 8, hy - 8, 16, 5, 3, '#4a5a6a'); rrect(c, x - 2, hy - 5, 11, 2.5, 1, '#3b4654'); rrect(c, x + 9, y - 16 + bob, 7, 10, 1, '#f6efd9'); line(c, x + 10.5, y - 13 + bob, x + 14.5, y - 13 + bob, '#8a7a5a', 1); line(c, x + 10.5, y - 10 + bob, x + 13.5, y - 10 + bob, '#8a7a5a', 1); }
  if (p.who === 'tamsin') { poly(c, [x - 9, hy + 2, x, hy - 13, x + 9, hy + 2, x + 6, hy - 4, x - 6, hy - 4], '#3f6a37'); ell(c, x, hy - 5, 7, 3.5, o.hair); line(c, x - 11, y - 4, x - 6, y - 30, '#7a5236', 2); poly(c, [x - 6, y - 30, x - 9, y - 26, x - 4, y - 26], '#dfe7ee'); }
  if (p.who === 'mira') { ell(c, x, hy - 4, 8, 5, o.hair); circ(c, x - 7, hy + 2, 3.5, o.hair); circ(c, x + 7, hy + 2, 3.5, o.hair); circ(c, x, y - o.h + 4 + bob, 2.2, PAL.gold); }
  if (p.who === 'v1') { ell(c, x, hy - 5, 13, 4, '#d9c189'); rrect(c, x - 6, hy - 11, 12, 7, 3, '#d9c189'); line(c, x - 12, y, x - 12, y - 30, '#7a5236', 2); poly(c, [x - 16, y - 30, x - 8, y - 30, x - 12, y - 38], '#8d97a3'); }
  if (p.who === 'v2') { ell(c, x, hy - 5, 8, 4.5, o.hair); rrect(c, x - 6, hy - 13, 12, 7, 3, '#ffffff'); rrect(c, x - o.w / 2 + 3, y - 12 + bob, o.w - 6, 10, 2, '#ffffff'); }
  if (p.who === 'v3') { ell(c, x, hy - 4, 7.5, 5, o.hair); }
  if (p.who === 'v4') { ell(c, x, hy + 5, 5.5, 4.5, o.hair); rrect(c, x - 8, hy - 9, 16, 6, 3, '#33607c'); line(c, x + 11, y, x + 15, y - 34, '#7a5236', 2); line(c, x + 15, y - 34, x + 19, y - 20, '#dfe7ee', 1); }
  if (p.who === 'marl') { ell(c, x, hy - 5, 14, 4.5, '#8a6a4a'); rrect(c, x - 6, hy - 12, 12, 8, 3, '#8a6a4a'); ell(c, x, hy + 5, 6, 4.5, o.hair); line(c, x - 12, y, x - 12, y - 30, '#7a5236', 2.5); rrect(c, x - 16, y - 36, 8, 8, [1, 1, 4, 4], '#8d97a3'); }
  if (p.who === 'wren') { ell(c, x, hy - 4, 8.5, 5.5, o.hair); circ(c, x + 6, hy - 8, 2.6, '#ff9ec4'); rrect(c, x - 12, y - 14 + bob, 6, 8, 2, '#c9a96a'); }
  if (typeof NPCS2 !== 'undefined' && NPCS2[p.who]) { ell(c, x, hy - 4.5, 8.2, 5, o.hair); if (p.who === 'odessa' || p.who === 'cirrus') ell(c, x, hy + 5, 5.5, 4, o.hair); if (p.who === 'garrick') rrect(c, x - o.w / 2 + 2, y - 13 + bob, o.w - 4, 11, 2, '#8a6a4a'); }
  if (p.who === 'fenwick') { ell(c, x, hy - 5, 15, 4.5, o.hair); poly(c, [x - 8, hy - 6, x + 8, hy - 6, x, hy - 17], '#b99555'); }
}

// ---------- Creatures ----------
function drawCreature(c, e) {
  const d = CREATURES[e.type], kind = d.look || e.type, t = e.anim, sc = e.r / (CREATURES[kind] || d).r;
  const cold = e.type === 'frostmoth' || e.type === 'snowball';
  const W1 = (col) => (e.flash > 0 ? '#ffffff' : cold ? ({ '#ffe27a': '#9fe3ff', '#fff6c9': '#f2fbff', '#ffc94d': '#74c7cc', '#8a6a3a': '#9fb6cc', '#b08f52': '#e4eef7', '#c9a96a': '#ffffff' }[col] || col) : col);
  let x = e.x, y = e.y;
  const face = e.dx >= 0 ? 1 : -1;
  c.save();
  if (e.rare) { circ(c, x, y - 8, e.r * 1.9 + Math.sin(t * 5) * 2, 'rgba(255,185,56,.16)'); circ(c, x, y - 8, e.r * 1.4, 'rgba(185,140,255,.22)'); }
  if (SAGA_DRAW[kind]) { SAGA_DRAW[kind](c, e, x, y, t, sc, face, W1); } else if (e.type === 'hog' || e.type === 'briar') {
    const boss = e.type === 'briar';
    if (e.state === 'windup' || e.state === 'burstWind') x += Math.sin(t * 70) * 1.6;
    const hop = e.moving ? Math.abs(Math.sin(t * 14)) * -3 : 0;
    shadow(c, x, y, e.r * 1.05, e.r * 0.4, 0.25);
    c.translate(x, y + hop); c.scale(sc * (boss ? 2 : 1) * face, sc * (boss ? 2 : 1));
    const spike = boss ? '#4d3a55' : '#5b3a29';
    for (let i = 0; i < 7; i++) { const a = Math.PI + 0.25 + i * 0.42; poly(c, [Math.cos(a - 0.2) * 10, -9 + Math.sin(a - 0.2) * 7, Math.cos(a + 0.2) * 10, -9 + Math.sin(a + 0.2) * 7, Math.cos(a) * 18 - 2, -9 + Math.sin(a) * 15], W1(spike)); }
    ell(c, 0, -8, 13, 9.5, W1(boss ? '#8a5a6a' : '#c8743c'));
    ell(c, 2, -5, 9, 5.5, W1(boss ? '#a87888' : '#e7a56a'));
    ell(c, 12, -6, 5, 4, W1(boss ? '#a87888' : '#e7a56a')); circ(c, 16, -6, 1.8, '#2b2a33');
    circ(c, 8, -10, 2.3, W1(PAL.res)); circ(c, 8, -10, 1, '#fff');
    rrect(c, -7, -2, 4, 4, 1.5, '#5b3a29'); rrect(c, 4, -2, 4, 4, 1.5, '#5b3a29');
    if (boss) [[-6, -15], [1, -17], [-11, -10]].forEach(([bx, by]) => circ(c, bx, by, 1.6, '#e86a9a'));
    c.setTransform(1, 0, 0, 1, 0, 0); c.restore(); c.save();
    if (e.state === 'dizzy') for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; circ(c, e.x + Math.cos(a) * e.r, e.y - e.r * 1.9 + Math.sin(a) * 3, 2.2, '#ffe27a'); }
  } else if (e.type === 'wisp') {
    const fl = -16 + Math.sin(t * 3) * 3, sw = e.state === 'swell' ? 1 + (1 - e.t / 0.72) * 0.55 : 1;
    shadow(c, x, y, 7, 3, 0.15);
    c.translate(x, y + fl); c.scale(sc * sw, sc * sw);
    c.globalAlpha = 0.55; c.drawImage(Spr.glow, -20, -20, 40, 40); c.globalAlpha = 1;
    const flap = Math.sin(t * 22) * 0.5;
    ell(c, -8, -2, 8, 4, W1('rgba(255,246,201,.8)'), 0.5 + flap); ell(c, 8, -2, 8, 4, W1('rgba(255,246,201,.8)'), -0.5 - flap);
    circ(c, 0, 0, 7, W1('#ffe27a')); circ(c, 0, 0, 4, W1('#fff6c9'));
    circ(c, -2.2, -0.5, 1.3, PAL.res); circ(c, 2.2, -0.5, 1.3, PAL.res);
    poly(c, [-3, 6, 3, 6, Math.sin(t * 5) * 3, 14], W1('#ffc94d'));
  } else if (kind === 'snapper') {
    c.translate(x, y); c.scale(sc, sc);
    if (e.state === 'lurk') {
      c.strokeStyle = 'rgba(234,250,252,.5)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 0, 11 + Math.sin(t * 3) * 2, 5 + Math.sin(t * 3), 0, 0, TAU); c.stroke();
      circ(c, -4, -3, 2.6, '#3f7249'); circ(c, 4, -3, 2.6, '#3f7249'); circ(c, -4, -3.5, 1.1, PAL.res); circ(c, 4, -3.5, 1.1, PAL.res);
    } else {
      const up = e.state === 'rise' ? 1 - e.t / 0.6 : 1, open = e.state === 'snap' ? 0.1 : e.state === 'gasp' ? 0.55 + Math.sin(t * 9) * 0.15 : up * 0.9;
      shadow(c, 0, 2, 16, 5, 0.25);
      c.translate(0, 8 * (1 - up));
      ell(c, 0, -3, 16, 8, W1('#3f7249'));
      c.fillStyle = W1('#f48aa0'); c.beginPath(); c.ellipse(0, -7, 13, 3 + open * 8, 0, 0, TAU); c.fill();
      c.fillStyle = W1('#5a9a63'); c.beginPath(); c.ellipse(0, -8 - open * 9, 15, 7, 0, Math.PI, 0); c.fill();
      for (let i = -2; i <= 2; i++) poly(c, [i * 5 - 2, -8 - open * 9, i * 5 + 2, -8 - open * 9, i * 5, -4 - open * 9], '#f6fbff');
      circ(c, -7, -15 - open * 9, 3.4, W1('#5a9a63')); circ(c, 7, -15 - open * 9, 3.4, W1('#5a9a63'));
      circ(c, -7, -15.5 - open * 9, 1.5, PAL.res); circ(c, 7, -15.5 - open * 9, 1.5, PAL.res);
    }
  } else if (kind === 'tumble') {
    shadow(c, x, y, e.r, e.r * 0.35, 0.25);
    c.translate(x, y - 11 + Math.abs(Math.sin(t * 9)) * -2); c.scale(sc, sc); c.rotate(e.spin || 0);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; poly(c, [Math.cos(a - 0.25) * 9, Math.sin(a - 0.25) * 9, Math.cos(a + 0.25) * 9, Math.sin(a + 0.25) * 9, Math.cos(a) * 16, Math.sin(a) * 16], W1('#8a6a3a')); }
    circ(c, 0, 0, 11, W1('#b08f52')); circ(c, -2, -2, 7, W1('#c9a96a'));
    c.rotate(-(e.spin || 0)); circ(c, -3.5, -1, 2, PAL.res); circ(c, 3.5, -1, 2, PAL.res); circ(c, -3.5, -1, 0.8, '#fff'); circ(c, 3.5, -1, 0.8, '#fff');
  } else if (kind === 'skitter') {
    c.translate(x, y); c.scale(sc, sc);
    if (e.state === 'burrow' || e.state === 'intro' || e.state === 'home') {
      ell(c, 0, 0, 13 + Math.sin(t * 10) * 1.5, 5, '#d6b25f'); ell(c, 0, -2, 8, 3.5, '#e9c877');
    } else {
      const up = e.state === 'emerge' ? 1 - e.t / (d.boss ? 0.75 : 0.55) : 1, col = d.boss ? '#a8453a' : '#c9773a', dark = d.boss ? '#7a2e2a' : '#9a5526';
      shadow(c, 0, 2, 15, 5, 0.25);
      c.translate(0, 7 * (1 - up));
      [[-13, -4], [13, -4]].forEach(([cx, cy]) => { line(c, cx * 0.5, -5, cx, cy, W1(dark), 3); circ(c, cx + Math.sign(cx) * 2, cy - 3 + Math.sin(t * 8) * 1, 4.5, W1(col)); });
      ell(c, 0, -5, 10, 7, W1(col)); ell(c, 0, -7, 7, 4, W1('#e39a5a'));
      c.strokeStyle = W1(dark); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -9); c.quadraticCurveTo(-14, -22, -2, -26 - up * 2); c.stroke();
      poly(c, [-2, -30 - up * 2, 6, -25, -1, -22], W1(PAL.res));
      circ(c, -3, -5, 1.6, PAL.res); circ(c, 3, -5, 1.6, PAL.res);
    }
  } else if (kind === 'wolf') {
    const run = e.moving ? Math.sin(t * 16) * 2.5 : 0, cr = e.state === 'crouch' ? 3 : 0;
    shadow(c, x, y, e.r * 1.1, e.r * 0.38, 0.25);
    c.translate(x, y); c.scale(sc * face, sc);
    const fur = W1(d.boss ? '#f6fafd' : '#c9d3de'), dark = W1(d.boss ? '#b9c7d6' : '#8d9aaa');
    rrect(c, -9, -5 + run * 0.3, 3.5, 6, 1.5, dark); rrect(c, 6, -5 - run * 0.3, 3.5, 6, 1.5, dark);
    poly(c, [-11, -11 + cr, -21, -17 + run + cr, -12, -6 + cr], dark);
    ell(c, 0, -9 + cr, 13, 7, fur);
    ell(c, 11, -13 + cr, 7, 6, fur); poly(c, [6, -17 + cr, 8, -25 + cr, 11, -17 + cr], dark); poly(c, [11, -17 + cr, 14, -24 + cr, 16, -16 + cr], dark);
    poly(c, [15, -14 + cr, 22, -11 + cr, 15, -9 + cr], fur); circ(c, 21.5, -11 + cr, 1.2, '#2b2a33');
    circ(c, 13, -14 + cr, 1.7, PAL.res);
  } else if (kind === 'lurker') {
    const open = !e.still, sway = e.moving ? Math.sin(t * 14) * 2 : 0;
    shadow(c, x, y, 12, 4, 0.3);
    c.translate(x, y); c.scale(sc, sc);
    [-8, -3, 3, 8].forEach((lx, i) => line(c, lx, -4, lx + (i % 2 ? sway : -sway), 1, W1('#3a2a22'), 2.5));
    [[-7, -12, 8], [6, -13, 8], [0, -19, 9], [0, -9, 9]].forEach(([bx, by, br], i) => circ(c, bx, by, br, W1(i % 2 ? '#17463c' : '#1f5f52')));
    [[-9, -20], [8, -19], [1, -27]].forEach(([bx, by]) => poly(c, [bx - 3, by + 2, bx + 3, by + 2, bx, by - 5], W1('#2d7b67')));
    if (open) { circ(c, -4, -14, 3, '#ff4d6a'); circ(c, 4, -14, 3, '#ff4d6a'); circ(c, -4, -14, 1.2, '#fff'); circ(c, 4, -14, 1.2, '#fff'); }
    else { line(c, -6, -14, -2, -14, '#0f1f29', 1.6); line(c, 2, -14, 6, -14, '#0f1f29', 1.6); }
  } else if (kind === 'creeper') {
    const w = e.state === 'windup' ? 1 - e.t / 0.6 : 0, a = Math.atan2(e.dy, e.dx);
    shadow(c, x, y, 11, 4, 0.3);
    c.translate(x, y); c.scale(sc, sc);
    [-1, 0, 1].forEach((k) => ell(c, k * 8, -2, 7, 3, W1('#2d7b67'), k * 0.5));
    c.strokeStyle = W1('#1f5f52'); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -2); c.quadraticCurveTo(-5, -10, Math.cos(a) * 3, -16); c.stroke();
    c.translate(Math.cos(a) * 3, -18); c.rotate(a);
    circ(c, 0, 0, 8 + w * 2, W1('#b0503a'));
    poly(c, [2, -7 - w * 3, 13, -3 - w * 4, 4, 0], W1('#e8503a')); poly(c, [2, 7 + w * 3, 13, 3 + w * 4, 4, 0], W1('#e8503a'));
    circ(c, 4, 0, 2.5 + w * 2, '#ffe27a'); circ(c, -3, -3, 1.8, PAL.res); circ(c, -3, 3, 1.8, PAL.res);
  } else if (kind === 'crab') {
    const fa = e.fa === undefined ? 0 : e.fa, st = e.moving ? Math.sin(t * 12) * 2 : 0, rear = e.state === 'rear' ? -5 : 0, pin = e.state === 'windup' ? 4 : 0;
    shadow(c, x, y, e.r * 1.15, e.r * 0.45, 0.28);
    c.translate(x, y - 7 + rear); c.scale(sc, sc * 0.82); c.rotate(fa);
    [-1, 1].forEach((s) => { for (let k = -1; k <= 1; k++) line(c, k * 5, s * 8, k * 7 + (k === 0 ? st : -st) * 0.6, s * 15, W1('#9a5a3a'), 2.2); });
    ell(c, -3, 0, 10, 9, W1('#e39a5a'));                                   // soft back: the weak spot
    c.fillStyle = W1('#7c8794'); c.beginPath(); c.ellipse(1, 0, 11, 10.5, 0, -1.9, 1.9); c.closePath(); c.fill();   // armored front
    c.strokeStyle = W1('#a2acb7'); c.lineWidth = 2; c.beginPath(); c.ellipse(1, 0, 8, 7.5, 0, -1.3, 1.3); c.stroke();
    [-1, 1].forEach((s) => { line(c, 8, s * 6, 14 + pin, s * (9 - pin), W1('#7c8794'), 3.5); circ(c, 16 + pin, s * (9 - pin), 4, W1('#a2acb7')); });
    circ(c, 9, -3, 1.6, PAL.res); circ(c, 9, 3, 1.6, PAL.res);
  } else if (kind === 'bat') {
    const hang = e.state === 'idle', flap = Math.sin(t * 24) * 0.7;
    c.translate(x, y - (hang ? 22 : 16 + Math.sin(t * 5) * 2)); c.scale(sc, sc);
    if (hang) { ell(c, 0, 0, 4.5, 7, W1('#3a2f45')); poly(c, [-4, -6, 4, -6, 0, -11], W1('#3a2f45')); }
    else {
      shadow(c, 0, 18, 7, 2.5, 0.18);
      poly(c, [0, 0, -15, -6 - flap * 8, -11, 3, -5, 2], W1('#5d4563')); poly(c, [0, 0, 15, -6 - flap * 8, 11, 3, 5, 2], W1('#5d4563'));
      ell(c, 0, 0, 5, 6, W1('#3a2f45')); poly(c, [-4, -4, -5, -9, -1, -5], W1('#3a2f45')); poly(c, [4, -4, 5, -9, 1, -5], W1('#3a2f45'));
      circ(c, -2, -1, 1.5, '#7ff0d8'); circ(c, 2, -1, 1.5, '#7ff0d8');
    }
  } else if (kind === 'slime') {
    const sq = 1 + Math.sin(t * 8) * 0.08, col = d.boss ? '#5fb9a0' : '#7fd3b8';
    shadow(c, x, y, e.r * 1.1, e.r * 0.4, 0.25);
    c.translate(x, y - (e.air || 0)); c.scale(e.r / 12, e.r / 12);
    c.fillStyle = W1(col); c.beginPath(); c.ellipse(0, -8, 12 * sq, 10 / sq, 0, Math.PI, 0); c.lineTo(12 * sq, -2); c.quadraticCurveTo(0, 3, -12 * sq, -2); c.closePath(); c.fill();
    ell(c, -4, -12, 3.5, 2.5, 'rgba(255,255,255,.5)'); circ(c, -3.5, -7, 1.8, '#0f1f29'); circ(c, 3.5, -7, 1.8, '#0f1f29');
  } else if (kind === 'mimic') {
    const open = e.awake ? (e.state === 'hop' || e.state === 'windup' ? 1 : 0.45) : 0, hop = e.state === 'hop' ? -8 : 0;
    shadow(c, x, y + 1, 13 * sc, 4 * sc, 0.25);
    c.translate(x, y + hop); c.scale(sc, sc);
    rrect(c, -11, -12, 22, 13, 2, W1('#a9682f')); rrect(c, -11, -8, 22, 3, 1, W1('#d9b25a'));
    if (open) { rrect(c, -11, -14 - open * 4, 22, 4 + open * 4, 1, '#3a1420'); for (let i = -2; i <= 2; i++) { poly(c, [i * 4.4 - 2, -12, i * 4.4 + 2, -12, i * 4.4, -8], '#f6fbff'); poly(c, [i * 4.4 - 2, -14 - open * 4, i * 4.4 + 2, -14 - open * 4, i * 4.4, -10 - open * 4], '#f6fbff'); } circ(c, -5, -24 - open * 6, 2.4, PAL.res); circ(c, 5, -24 - open * 6, 2.4, PAL.res); }
    rrect(c, -12, -19 - open * 12, 24, 9, [5, 5, 0, 0], W1('#c07a38'));
    if (!open) { rrect(c, -2.5, -13, 5, 6, 1, '#ffe27a'); if (Math.sin(t * 3 + e.x) > 0.92) circ(c, 8, -20, 1.6, '#fff'); }
  } else if (kind === 'toad') {
    const air = e.air || 0, squat = e.state === 'windup' ? 3 : 0;
    shadow(c, x, y, 13 - air * 0.15, 5 - air * 0.06, 0.25);
    c.translate(x, y - air); c.scale(sc * face, sc);
    ell(c, -9, -2, 6, 4, W1('#5a7a3f')); ell(c, 9, -2, 6, 4, W1('#5a7a3f'));
    ell(c, 0, -8 + squat, 13, 9 - squat * 0.5, W1('#6f9a4a')); ell(c, 2, -5 + squat, 9, 5, W1('#c9d39a'));
    circ(c, 4, -16 + squat, 3.6, W1('#6f9a4a')); circ(c, 10, -15 + squat, 3.6, W1('#6f9a4a')); circ(c, 4.5, -16.5 + squat, 1.6, PAL.res); circ(c, 10.5, -15.5 + squat, 1.6, PAL.res);
    [[-6, -11], [-1, -13], [-8, -6]].forEach(([wx, wy]) => circ(c, wx, wy + squat, 1.6, W1('#547a3a')));
  } else if (kind === 'hen') {
    const hop = e.moving ? Math.abs(Math.sin(t * 16)) * -2 : 0;
    shadow(c, x, y, 6, 2.2, 0.2);
    c.translate(x, y + hop); c.scale(face, 1);
    ell(c, 0, -6, 6.5, 5, '#ffffff'); circ(c, 5, -10, 3.4, '#ffffff'); poly(c, [-6, -8, -11, -12, -6, -4], '#e9e3d6');
    poly(c, [8, -10, 11, -9, 8, -8], '#f08a2c'); circ(c, 5, -14, 1.6, '#e8503a'); circ(c, 6, -10.5, 0.8, '#2b2a33');
    line(c, -1, -1, -1, 0, '#f08a2c', 1.2); line(c, 2, -1, 2, 0, '#f08a2c', 1.2);
  } else if (e.type === 'mossback') {
    const st = e.moving ? Math.sin(t * 6) * 1.5 : 0, shell = e.state === 'shell';
    shadow(c, x, y, 16, 5, 0.25);
    c.translate(x, y); c.scale(face, 1);
    if (!shell) { ell(c, 14, -6, 5.5, 4.5, '#c9d39a'); circ(c, 16, -7, 1.2, '#2b2a33'); rrect(c, -11, -3 + st, 5, 5, 2, '#a9b47c'); rrect(c, 6, -3 - st, 5, 5, 2, '#a9b47c'); }
    c.fillStyle = '#6d8f4e'; c.beginPath(); c.ellipse(0, -5, 15, 13, 0, Math.PI, 0); c.fill();
    rrect(c, -15, -6, 30, 4, 2, '#567a3f');
    ell(c, -4, -13, 6, 3, '#8fb863'); ell(c, 6, -10, 4, 2, '#8fb863');
    line(c, -2, -17, -2, -22, '#567a3f', 1.5); circ(c, -2, -23, 2.6, '#ffd23e'); circ(c, -2, -23, 1, '#fff');
    if (e.state === 'sit') { c.scale(face, 1); c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '600 9px Fredoka,sans-serif'; c.fillText('z', 12, -22 - (t % 1) * 5); }
  }
  c.restore();
  if (e.hp < e.maxHp && !d.boss && !d.passive) {
    const w = 22 * sc, yy = e.y - e.r * 2 - (e.type === 'wisp' ? 22 : 12);
    rrect(c, e.x - w / 2, yy, w, 3.5, 2, 'rgba(15,31,41,.7)'); rrect(c, e.x - w / 2, yy, w * clamp(e.hp / e.maxHp, 0, 1), 3.5, 2, e.rare ? PAL.gold : '#ff5d6c');
  }
  if (e.state === 'windup' || e.state === 'swell' || e.state === 'rise' || e.state === 'burstWind' || e.state === 'emerge' || e.state === 'crouch' || e.state === 'rear') {
    c.fillStyle = '#ff5d6c'; c.font = '700 ' + (d.boss ? 20 : 14) + 'px Fredoka,sans-serif'; c.textAlign = 'center';
    c.fillText('!', e.x, e.y - e.r * 2 - (e.type === 'wisp' ? 26 : d.boss ? 30 : 14)); c.textAlign = 'left';
  }
}
/** Ground-level warning shapes, drawn under everything else. */
function drawTelegraph(c, e) {
  const kind = CREATURES[e.type].look || e.type;
  sagaTelegraph(c, e);
  if ((kind === 'toad' || e.type === 'slimemom') && (e.state === 'windup' || e.state === 'leap')) {
    const rr = kind === 'toad' ? 38 : 54;
    circ(c, e.tx, e.ty, rr, 'rgba(255,93,108,.16)'); c.strokeStyle = 'rgba(255,93,108,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(e.tx, e.ty, rr, 0, TAU); c.stroke();
  } else if (kind === 'skitter' && e.state === 'emerge' && CREATURES[e.type].boss) {
    const p = 1 - e.t / 0.75;
    circ(c, e.x, e.y, 92, 'rgba(255,93,108,.14)'); circ(c, e.x, e.y, 92 * p, 'rgba(255,93,108,.3)');
    c.strokeStyle = 'rgba(255,93,108,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(e.x, e.y, 92, 0, TAU); c.stroke();
  } else if (kind === 'snapper' && e.state === 'rise') {
    const p = 1 - e.t / 0.6, r = e.r * 4;
    circ(c, e.x, e.y, r, 'rgba(255,93,108,.14)'); circ(c, e.x, e.y, r * p, 'rgba(255,93,108,.3)');
    c.strokeStyle = 'rgba(255,93,108,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(e.x, e.y, r, 0, TAU); c.stroke();
  } else if (((e.type === 'hog' || e.type === 'briar') && e.state === 'windup') || (kind === 'wolf' && e.state === 'crouch')) {
    const len = e.type === 'briar' ? 250 : kind === 'wolf' ? 140 : 170, w = e.r * 1.5, a = Math.atan2(e.dy, e.dx);
    c.save(); c.translate(e.x, e.y - 4); c.rotate(a);
    const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(255,93,108,.45)'); g.addColorStop(1, 'rgba(255,93,108,0)');
    c.fillStyle = g; c.fillRect(0, -w / 2, len, w); c.restore();
  } else if (e.type === 'briar' && e.state === 'burstWind') {
    const p = 1 - e.t / 0.85;
    c.strokeStyle = 'rgba(185,140,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(e.x, e.y - 6, 20 + p * 50, 0, TAU); c.stroke();
    circ(c, e.x, e.y - 6, 20 + p * 50, 'rgba(185,140,255,.12)');
  }
}

// ---------- Props ----------
function drawProp(c, p) {
  const x = p.x, y = p.y, t = Game.time;
  if (SAGA_PROP[p.kind]) return SAGA_PROP[p.kind](c, p, x, y, t);
  switch (p.kind) {
    case 'campfire': {
      shadow(c, x, y + 2, 18, 6, 0.25);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; ell(c, x + Math.cos(a) * 13, y + Math.sin(a) * 5 - 1, 4, 3, i % 2 ? '#8d97a3' : '#a2acb7'); }
      line(c, x - 8, y - 2, x + 8, y - 5, '#6b4a34', 4); line(c, x - 8, y - 5, x + 8, y - 2, '#7a5236', 4);
      const f = (s, col, ph) => poly(c, [x - 7 * s, y - 4, x + 7 * s, y - 4, x + Math.sin(t * 9 + ph) * 3 * s, y - 4 - (18 + Math.sin(t * 13 + ph) * 4) * s], col);
      f(1, '#ff7a2e', 0); f(0.68, '#ffb938', 1); f(0.38, '#fff0a8', 2);
      break; }
    case 'tent': {
      const a = p.hue ? '#5fa9b8' : '#e9dcbd', b = p.hue ? '#3f8291' : '#c9b78f';
      shadow(c, x, y + 2, 30, 8, 0.22);
      poly(c, [x - 28, y + 2, x, y - 40, x + 28, y + 2], a); poly(c, [x, y - 40, x + 28, y + 2, x + 6, y + 2], b);
      poly(c, [x - 7, y + 2, x, y - 20, x + 7, y + 2], '#2b3a4a');
      line(c, x, y - 40, x, y - 48, '#7a5236', 2); poly(c, [x, y - 48, x + 9, y - 45, x, y - 42], '#e8503a');
      break; }
    case 'board': {
      shadow(c, x, y + 1, 16, 4);
      line(c, x - 12, y, x - 12, y - 26, '#7a5236', 3); line(c, x + 12, y, x + 12, y - 26, '#7a5236', 3);
      rrect(c, x - 16, y - 30, 32, 20, 2, '#a97c50');
      rrect(c, x - 13, y - 27, 8, 10, 1, '#f6efd9'); rrect(c, x - 3, y - 26, 7, 9, 1, '#f6efd9'); rrect(c, x + 6, y - 27, 7, 11, 1, '#ffe9a8');
      if (S && bountiesReady()) { circ(c, x, y - 42 + Math.sin(t * 5) * 2, 7, PAL.gold); c.fillStyle = PAL.ink; c.font = '700 11px Fredoka,sans-serif'; c.textAlign = 'center'; c.fillText('!', x, y - 38 + Math.sin(t * 5) * 2); c.textAlign = 'left'; }
      break; }
    case 'npc': drawNPC(c, p); break;
    case 'bench': shadow(c, x, y + 1, 16, 4); rrect(c, x - 15, y - 14, 30, 5, 2, '#a97c50'); line(c, x - 12, y - 10, x - 12, y, '#7a5236', 3); line(c, x + 12, y - 10, x + 12, y, '#7a5236', 3); rrect(c, x - 9, y - 20, 6, 6, 1, '#8d97a3'); circ(c, x + 6, y - 17, 3.5, '#ff8a96'); break;
    case 'sign': shadow(c, x, y, 8, 3); line(c, x, y, x, y - 24, '#7a5236', 3); poly(c, [x - 13, y - 26, x + 10, y - 26, x + 15, y - 21, x + 10, y - 16, x - 13, y - 16], '#c79b68'); break;
    case 'note':
      if (p.tablet) { shadow(c, x, y + 1, 11, 4); rrect(c, x - 9, y - 24, 18, 25, 5, '#8d97a3'); rrect(c, x - 6, y - 20, 12, 2, 1, '#5f6975'); rrect(c, x - 6, y - 15, 9, 2, 1, '#5f6975'); rrect(c, x - 6, y - 10, 11, 2, 1, '#5f6975'); }
      else { shadow(c, x, y, 7, 3); line(c, x, y, x, y - 16, '#7a5236', 2.5); rrect(c, x - 7, y - 26, 14, 12, 2, S && S.lore[p.lore] ? '#d9d2bd' : '#f6efd9'); line(c, x - 4, y - 22, x + 4, y - 22, '#8a7a5a', 1.2); line(c, x - 4, y - 19, x + 2, y - 19, '#8a7a5a', 1.2); }
      break;
    case 'tower': {
      shadow(c, x, y + 4, 34, 10, 0.25);
      rrect(c, x - 26, y - 62, 52, 66, 8, '#8a94a0'); rrect(c, x - 26, y - 62, 18, 66, 8, '#a2acb7');
      poly(c, [x - 26, y - 56, x - 26, y - 78, x - 12, y - 66, x - 2, y - 84, x + 8, y - 64, x + 26, y - 74, x + 26, y - 56], '#8a94a0');
      rrect(c, x - 8, y - 22, 16, 26, [8, 8, 0, 0], '#2b3a4a'); rrect(c, x - 14, y - 48, 7, 10, 3, '#2b3a4a'); rrect(c, x + 8, y - 44, 7, 10, 3, '#2b3a4a');
      ell(c, x - 16, y - 8, 8, 4, '#6f9a5a'); ell(c, x + 18, y - 30, 6, 3, '#6f9a5a');
      break; }
    case 'chest': {
      const open = S && S.opened[p.id];
      shadow(c, x, y + 1, 13, 4, 0.25);
      rrect(c, x - 11, y - 12, 22, 13, 2, '#a9682f'); rrect(c, x - 11, y - 8, 22, 3, 1, '#d9b25a');
      if (open) { rrect(c, x - 11, y - 24, 22, 9, 3, '#7c4a20'); rrect(c, x - 9, y - 13, 18, 3, 1, '#2b2a33'); }
      else { rrect(c, x - 12, y - 19, 24, 9, [5, 5, 0, 0], '#c07a38'); rrect(c, x - 2.5, y - 13, 5, 6, 1, p.lock && !S.flags[p.lock] ? '#8d97a3' : '#ffe27a'); if (Math.sin(t * 3 + x) > 0.92) circ(c, x + 8, y - 20, 1.6, '#fff'); }
      break; }
    case 'stone': {
      const calm = p.set === 9 || S && (p.set === 3 ? S.flags.mountDone : p.set === 2 ? S.flags.desertDone : S.flags.bossDead), col = calm ? '#fff6c9' : PAL.res, pulse = 0.5 + Math.sin(t * (calm ? 1.5 : 4)) * 0.5;
      circ(c, x, y - 26, 44 + pulse * 6, calm ? 'rgba(255,246,201,.12)' : 'rgba(185,140,255,.14)');
      shadow(c, x, y + 3, 26, 8, 0.28);
      poly(c, [x - 20, y + 3, x - 16, y - 44, x - 4, y - 66, x + 12, y - 58, x + 21, y - 20, x + 19, y + 3], '#59657d');
      poly(c, [x - 16, y - 44, x - 4, y - 66, x + 2, y - 40, x - 8, y - 10, x - 20, y + 3], '#75829c');
      if (p.set !== 9) { const id = p.set === 3 ? 'mount' : p.set === 2 ? 'desert' : 'forest', have = (S && S.keys[id]) || 0; const need = SEALS[id].need; for (let i = 0; i < need; i++) { const sx = x - (need - 1) * 6 + i * 12; circ(c, sx, y - 4, 4.5, '#3f4a60'); circ(c, sx, y - 4, 3, have > i || calm ? '#6fe0a8' : '#262f40'); } }
      c.strokeStyle = col; c.globalAlpha = 0.55 + pulse * 0.45; c.lineWidth = 2.2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 2, y - 56); c.lineTo(x + 4, y - 40); c.lineTo(x - 3, y - 26); c.lineTo(x + 6, y - 10); c.moveTo(x + 4, y - 40); c.lineTo(x + 13, y - 34); c.stroke(); c.globalAlpha = 1;
      break; }
    case 'pillar': {
      shadow(c, x, y + 2, 13, 4, 0.25);
      rrect(c, x - 10, y - 30, 20, 32, 3, '#8a94a0'); rrect(c, x - 10, y - 30, 7, 32, 3, '#a2acb7'); rrect(c, x - 12, y - 34, 24, 6, 2, '#a2acb7');
      if (p.lit || p.glow > 0) { circ(c, x, y - 36, 6 + p.glow * 6, 'rgba(255,226,122,' + (0.35 + p.glow * 0.4) + ')'); circ(c, x, y - 36, 3.5, '#fff6c9'); }
      if (p.animal) { c.font = '600 9px Fredoka,system-ui,sans-serif'; c.textAlign = 'center'; c.strokeStyle = 'rgba(15,31,41,.85)'; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeText(p.animal, x, y - 44); c.fillStyle = p.lit ? '#ffe27a' : '#fff'; c.fillText(p.animal, x, y - 44); c.textAlign = 'left'; }
      if (p.ink > 0.02) {
        c.globalAlpha = p.ink; const pos = [[0, 0], [-4, 0, 4, 0], [-4, 3, 4, 3, 0, -4], [-4, -4, 4, -4, -4, 4, 4, 4]][p.n - 1];
        for (let i = 0; i < pos.length; i += 2) { circ(c, x + pos[i], y - 15 + pos[i + 1], 4.5, 'rgba(185,140,255,.35)'); circ(c, x + pos[i], y - 15 + pos[i + 1], 2.4, '#e6d6ff'); }
        c.globalAlpha = 1;
      }
      break; }
    case 'house': {
      const wall = ['#d9c189', '#c9b0a0', '#b9c7b0', '#d6c2a0'][p.v], roof = ['#b0503a', '#4a7fa0', '#8a6a4a', '#5c8f4e'][p.v], dark = ['#8a3a2a', '#33607c', '#5b4030', '#3f6a37'][p.v];
      shadow(c, x, y + 4, 34, 9, 0.24);
      rrect(c, x - 28, y - 34, 56, 38, 3, wall); rrect(c, x - 28, y - 4, 56, 8, 2, '#a2937a');
      c.fillStyle = 'rgba(40,30,90,.2)'; c.fillRect(x + 6, y - 34, 22, 38); c.fillStyle = 'rgba(40,30,90,.32)'; c.fillRect(x - 28, y - 34, 56, 5); // the right wall is in shade, and the eaves shade the top of the wall
      rrect(c, x - 7, y - 20, 14, 24, [6, 6, 0, 0], '#6b4a34'); circ(c, x + 3, y - 7, 1.4, PAL.gold);
      rrect(c, x + 12, y - 26, 11, 11, 2, nightAmount() > 0.3 ? '#ffe27a' : '#9fd3e0'); rrect(c, x - 23, y - 26, 11, 11, 2, nightAmount() > 0.3 ? '#ffe27a' : '#9fd3e0');
      poly(c, [x - 34, y - 32, x, y - 62, x + 34, y - 32], roof); poly(c, [x, y - 62, x + 34, y - 32, x + 8, y - 32], dark);
      for (let k = 1; k < 4; k++) { line(c, x - 34 + k * 8.5, y - 32 - k * 0.2 + 0.5, x - 34 + k * 8.5 + (34 - k * 8.5) * 0.02, y - 32, 'rgba(0,0,0,0)', 1); line(c, x - 30 + k * 7, y - 35 - k * 6.2 + 6, x + 30 - k * 7, y - 35 - k * 6.2 + 6, 'rgba(40,20,40,.22)', 1.4); }
      line(c, x - 33, y - 32.5, x - 1, y - 60.5, 'rgba(255,240,210,.45)', 1.6);
      rrect(c, x + 14, y - 62, 8, 16, 2, '#8d97a3');
      const sm = (t * 5 + p.v * 3) % 16; circ(c, x + 18, y - 66 - sm, 3 + sm * 0.2, 'rgba(255,255,255,' + (0.4 - sm * 0.024) + ')');
      break; }
    case 'stall': {
      shadow(c, x, y + 3, 26, 7, 0.24);
      line(c, x - 22, y + 2, x - 22, y - 40, '#7a5236', 3.5); line(c, x + 22, y + 2, x + 22, y - 40, '#7a5236', 3.5);
      rrect(c, x - 24, y - 16, 48, 18, 2, '#a97c50'); rrect(c, x - 26, y - 19, 52, 5, 2, '#c79b68');
      for (let i = 0; i < 6; i++) poly(c, [x - 27 + i * 9, y - 52, x - 18 + i * 9, y - 52, x - 18 + i * 9, y - 38, x - 22.5 + i * 9, y - 34, x - 27 + i * 9, y - 38], i % 2 ? '#f6efd9' : '#e8503a');
      circ(c, x - 14, y - 23, 4, '#ff8a96'); circ(c, x - 4, y - 23, 4, '#ffd23e'); rrect(c, x + 5, y - 27, 7, 8, 1, '#9fe3ff'); drawIcon(c, 'shard', x + 18, y - 25, 0.55);
      break; }
    case 'well': {
      shadow(c, x, y + 2, 16, 5, 0.24);
      line(c, x - 11, y - 6, x - 11, y - 34, '#7a5236', 3); line(c, x + 11, y - 6, x + 11, y - 34, '#7a5236', 3);
      poly(c, [x - 17, y - 32, x, y - 44, x + 17, y - 32], '#8a6a4a');
      ell(c, x, y - 4, 14, 7, '#8d97a3'); ell(c, x, y - 6, 10, 4.5, '#2f86a6'); rrect(c, x - 14, y - 5, 28, 7, 3, '#a2acb7');
      line(c, x, y - 34, x, y - 16, '#5b4030', 1.2); rrect(c, x - 3, y - 18, 6, 6, 1, '#a97c50');
      break; }
    case 'horn': {
      const on = !!Chal;
      shadow(c, x, y + 1, 11, 4, 0.24);
      rrect(c, x - 9, y - 10, 18, 12, 3, '#8d97a3'); line(c, x, y - 10, x, y - 26, '#7a5236', 3);
      c.fillStyle = on ? PAL.res : '#f6efd9'; c.beginPath(); c.moveTo(x - 10, y - 30); c.quadraticCurveTo(x, y - 20, x + 12, y - 34); c.lineTo(x + 14, y - 28); c.quadraticCurveTo(x + 2, y - 16, x - 9, y - 26); c.closePath(); c.fill();
      if (!on && Math.sin(t * 3) > 0.6) circ(c, x + 14, y - 36, 2, PAL.gold);
      break; }
    case 'door': {
      const calm = S && S.flags.mountDone, pulse = 0.5 + Math.sin(t * (calm ? 0.8 : 1.6)) * 0.5;
      circ(c, x, y - 34, 60 + pulse * 8, calm ? 'rgba(255,246,201,.08)' : 'rgba(185,140,255,.16)');
      rrect(c, x - 30, y - 78, 60, 82, [28, 28, 0, 0], '#3f4a60'); rrect(c, x - 24, y - 70, 48, 74, [22, 22, 0, 0], '#59657d');
      line(c, x, y - 70, x, y + 4, '#3f4a60', 3);
      c.strokeStyle = calm ? '#fff6c9' : PAL.res; c.globalAlpha = 0.4 + pulse * 0.6; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y - 38, 12, 0, TAU); c.moveTo(x - 12, y - 38); c.lineTo(x + 12, y - 38); c.stroke(); c.globalAlpha = 1;
      break; }
    case 'mirror': {
      const s = p.m.s ? -1 : 1;
      shadow(c, x, y + 1, 11, 4, 0.25); rrect(c, x - 6, y - 5, 12, 6, 2, '#8a6a4a'); line(c, x, y - 4, x, y - 14, '#6b4a34', 3);
      line(c, x - 10 * s, y - 6, x + 10 * s, y - 26, '#7d8a98', 6); line(c, x - 9 * s, y - 7, x + 9 * s, y - 25, '#e9f2f8', 3.5);
      break; }
    case 'crystal': {
      const on = W.beamHit, pulse = 0.5 + Math.sin(t * 5) * 0.5;
      if (on) circ(c, x, y - 14, 20 + pulse * 5, 'rgba(255,226,122,.3)');
      shadow(c, x, y + 1, 9, 3, 0.25); rrect(c, x - 6, y - 5, 12, 6, 2, '#8d97a3');
      poly(c, [x, y - 28, x + 8, y - 15, x, y - 4, x - 8, y - 15], on ? '#ffe27a' : '#7fb8c9'); poly(c, [x, y - 28, x + 8, y - 15, x, y - 14], on ? '#fff6c9' : '#b5dbe6');
      break; }
    case 'emitter': circ(c, x, y - 14, 13 + Math.sin(t * 4) * 1.5, 'rgba(255,226,122,.35)'); circ(c, x, y - 14, 9, '#ffb938'); circ(c, x, y - 14, 5, '#fff6c9'); break;
    case 'dig': if (p.map && S && !S.opened[p.id] && !mapDigOn(p)) break; if (!(S && S.opened[p.id])) { ell(c, x, y, 13, 6, '#d6b25f'); line(c, x - 6, y - 3, x + 6, y + 3, '#8f5236', 2.5); line(c, x + 6, y - 3, x - 6, y + 3, '#8f5236', 2.5); } else ell(c, x, y, 11, 5, '#b5974a'); break;
    case 'icicle': if (!p.gone) { shadow(c, x, y + 1, 10, 3, 0.25); rrect(c, x - 7, y - 6, 14, 8, 2, '#8d97a3'); poly(c, [x - 8, y - 44, x + 8, y - 44, x, y - 6], '#bfe3f2'); poly(c, [x - 8, y - 44, x - 1, y - 44, x, y - 6], '#eafafc'); rrect(c, x - 10, y - 48, 20, 6, 2, '#a2acb7'); } else rrect(c, x - 7, y - 6, 14, 8, 2, '#8d97a3'); break;
    case 'cave': {
      if (p.buried && !(S && S.flags.tombDug)) { shadow(c, x, y + 4, 30, 8, 0.25); ell(c, x, y - 6, 30, 16, '#d6b25f'); ell(c, x - 6, y - 12, 18, 9, '#e9c877'); line(c, x - 7, y - 10, x + 7, y - 2, '#8f5236', 3); line(c, x + 7, y - 10, x - 7, y - 2, '#8f5236', 3); break; }
      if (p.cliff) { const R = lvPal(Math.floor(p.x / TILE), Math.round(p.y / TILE) - 1); // a doorway cut into the cliff face: dressed stone jambs, a lintel, and darkness that swallows the light
        poly(c, [x - 27, y + 1, x - 24, y - 37, x - 13, y - 45, x + 13, y - 45, x + 24, y - 37, x + 27, y + 1], R.deep);
        poly(c, [x - 27, y + 1, x - 24, y - 37, x - 13, y - 45, x - 9, y - 38, x - 17, y - 31, x - 18, y + 1], R.top);
        poly(c, [x - 13, y - 45, x + 13, y - 45, x + 9, y - 38, x - 9, y - 38], R.hi);
        poly(c, [x + 13, y - 45, x + 24, y - 37, x + 27, y + 1, x + 18, y + 1, x + 17, y - 31, x + 9, y - 38], R.dark);
        c.fillStyle = '#0c0a1c'; c.beginPath(); c.moveTo(x - 18, y + 1); c.lineTo(x - 17, y - 22); c.quadraticCurveTo(x - 15, y - 38, x, y - 38); c.quadraticCurveTo(x + 15, y - 38, x + 17, y - 22); c.lineTo(x + 18, y + 1); c.closePath(); c.fill();
        const g = c.createLinearGradient(0, y - 30, 0, y + 1); g.addColorStop(0, 'rgba(12,10,28,0)'); g.addColorStop(1, 'rgba(70,64,120,.55)');
        c.fillStyle = g; c.beginPath(); c.moveTo(x - 13, y + 1); c.lineTo(x - 9, y - 16); c.lineTo(x + 9, y - 16); c.lineTo(x + 13, y + 1); c.closePath(); c.fill(); // the first steps going down
        line(c, x - 11, y - 8, x + 11, y - 8, 'rgba(150,145,200,.35)', 1.2); line(c, x - 12, y - 2, x + 12, y - 2, 'rgba(150,145,200,.5)', 1.4);
        for (const sx of [-22, 22]) { ell(c, x + sx, y - 44, 7, 3.2, '#55a83c'); ell(c, x + sx - 2, y - 45, 3.5, 1.6, '#93d24a'); }
        line(c, x - 20, y - 42, x - 22, y - 24, '#2f7a3c', 2); ell(c, x - 23, y - 30, 3, 1.8, '#55a83c', 0.6); ell(c, x - 21, y - 24, 3, 1.8, '#93d24a', -0.6);
        break;
      }
      // a rock outcrop big enough to hold a cave, coloured for the land it stands in
      const bi = biomeAtPx(p.x, p.y), K = p.sea ? ['#4a5568', '#647084', '#39424f', null] : bi === B.SAND ? ['#c9a064', '#e0bd82', '#a57f4c', null] : bi === B.SNOW ? ['#8493a8', '#a3b1c4', '#6a788d', '#f3f8fc'] : bi === B.WET || bi === B.DEEP ? ['#5d6b5c', '#788774', '#465244', '#5f8f4e'] : bi === B.COAST ? ['#8a8478', '#a8a294', '#6d675c', null] : ['#77828f', '#a2acb7', '#5f6975', '#6f9a5a'];
      if (p.sea) { c.save(); c.translate(x, y + 6); c.scale(1.75, 1.75); c.translate(-x, -(y + 6)); } // the sea cave is a tall stack you can see from the beach
      shadow(c, x, y + 6, 52, 12, 0.28);
      poly(c, [x - 50, y + 6, x - 46, y - 26, x - 32, y - 52, x - 10, y - 68, x + 14, y - 64, x + 34, y - 46, x + 47, y - 20, x + 50, y + 6], K[0]);
      poly(c, [x - 46, y - 26, x - 32, y - 52, x - 10, y - 68, x - 14, y - 38, x - 30, y + 6, x - 50, y + 6], K[1]);
      poly(c, [x + 14, y - 64, x + 34, y - 46, x + 47, y - 20, x + 50, y + 6, x + 30, y + 6, x + 26, y - 34], K[2]);
      if (K[3]) { ell(c, x - 20, y - 56, 16, 6, K[3]); ell(c, x + 20, y - 54, 11, 4, K[3]); }
      circ(c, x - 38, y + 2, 7, K[1]); circ(c, x + 40, y + 3, 6, K[2]);
      rrect(c, x - 16, y - 34, 32, 38, [16, 16, 0, 0], '#0b0f18'); rrect(c, x - 12, y - 28, 24, 32, [12, 12, 0, 0], '#05070c');
      if (p.sea) { for (let k = 0; k < 5; k++) circ(c, x - 40 + k * 19 + Math.sin(k * 3) * 4, y - 10 - (k % 2) * 9, 2, '#cfd8cf'); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; for (const sx of [-44, 44]) { c.beginPath(); c.arc(x + sx, y + 6, 9 + Math.sin(t * 2 + sx) * 2, Math.PI, 0); c.stroke(); } } // barnacles, and foam where the rock meets the flats
      if (p.sea) { ell(c, x - 12, y - 58, 13, 4, '#6f8f6a'); ell(c, x + 22, y - 50, 8, 3, '#6f8f6a'); line(c, x - 40, y - 4, x - 34, y - 22, 'rgba(20,26,34,.5)', 1.5); line(c, x + 36, y - 2, x + 30, y - 26, 'rgba(20,26,34,.5)', 1.5); c.restore(); }
      else if (bi === B.WET || bi === B.DEEP) { for (const sx of [-30, -24, 28]) line(c, x + sx, y + 4, x + sx + 2, y - 14, '#6f9a5a', 2); }
      break; }
    case 'exit': {
      const g = c.createLinearGradient(x, y - 60, x, y); g.addColorStop(0, 'rgba(255,246,201,0)'); g.addColorStop(1, 'rgba(255,246,201,.5)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 8, y - 60); c.lineTo(x + 8, y - 60); c.lineTo(x + 16, y + 4); c.lineTo(x - 16, y + 4); c.closePath(); c.fill();
      ell(c, x, y + 2, 15, 5, 'rgba(255,246,201,.55)'); line(c, x - 5, y + 2, x - 5, y - 30, '#8a6a4a', 2.5); line(c, x + 5, y + 2, x + 5, y - 30, '#8a6a4a', 2.5); for (let k = 0; k < 4; k++) line(c, x - 5, y - 4 - k * 8, x + 5, y - 4 - k * 8, '#8a6a4a', 2);
      break; }
    case 'lever': shadow(c, x, y, 8, 3); rrect(c, x - 7, y - 5, 14, 6, 2, '#8d97a3'); line(c, x, y - 3, x + 6, y - 18, '#7a5236', 3); circ(c, x + 6, y - 19, 3.5, '#e8503a'); break;
    case 'hut': {
      shadow(c, x, y + 4, 36, 9, 0.22);
      [-22, -8, 8, 22].forEach((o) => line(c, x + o, y + 3, x + o, y - 18, '#6b4a34', 3.5));
      rrect(c, x - 28, y - 46, 56, 30, 3, '#b08f61'); rrect(c, x - 28, y - 46, 56, 6, 2, '#8c6f49');
      rrect(c, x - 6, y - 36, 12, 20, [5, 5, 0, 0], '#2b3a4a'); rrect(c, x + 12, y - 38, 9, 9, 2, '#ffe27a');
      poly(c, [x - 36, y - 44, x, y - 72, x + 36, y - 44], '#c9a96a'); poly(c, [x, y - 72, x + 36, y - 44, x + 10, y - 44], '#b08f52');
      for (let i = -3; i <= 3; i++) line(c, x + i * 9, y - 44, x + i * 9, y - 40, '#b08f52', 2);
      circ(c, x + 16, y - 78 - (t * 6 % 14), 3 + (t * 6 % 14) * 0.2, 'rgba(255,255,255,' + (0.35 - (t * 6 % 14) * 0.02) + ')');
      break; }
    case 'bell': {
      shadow(c, x, y + 2, 18, 5, 0.25);
      line(c, x - 14, y + 2, x - 14, y - 38, '#6b4a34', 4); line(c, x + 14, y + 2, x + 14, y - 38, '#6b4a34', 4); line(c, x - 18, y - 38, x + 18, y - 38, '#6b4a34', 4);
      c.save(); c.translate(x, y - 36); c.rotate(Math.sin(t * 1.3) * 0.12);
      c.fillStyle = '#c9a44a'; c.beginPath(); c.moveTo(-11, 24); c.quadraticCurveTo(-10, 2, 0, 2); c.quadraticCurveTo(10, 2, 11, 24); c.closePath(); c.fill();
      rrect(c, -13, 22, 26, 4, 2, '#a8842e'); circ(c, 0, 28, 3, '#6b4a34'); ell(c, -4, 12, 2.5, 7, 'rgba(255,255,255,.3)');
      c.restore(); break; }
    case 'oak': { // the great hollow oak: a wide trunk with a dark hollow, under layered leaves lit from the upper left
      shadow(c, x + 6, y + 5, 40, 12, 0.3);
      poly(c, [x - 20, y + 4, x - 14, y - 48, x + 14, y - 48, x + 21, y + 4], '#7a4a3c'); poly(c, [x + 3, y + 4, x + 4, y - 48, x + 14, y - 48, x + 21, y + 4], '#4a2f48');
      poly(c, [x - 20, y + 4, x - 28, y + 7, x - 15, y - 10], '#7a4a3c'); poly(c, [x + 21, y + 4, x + 29, y + 7, x + 16, y - 10], '#4a2f48');
      line(c, x - 9, y - 40, x - 11, y - 6, 'rgba(255,220,190,.25)', 2);
      ell(c, x, y - 12, 8, 12, '#1a1226'); ell(c, x - 1, y - 13, 5.5, 9, '#0c0a1c');
      { const bl = [[0, -76, 31], [-27, -60, 21], [27, -58, 21], [-12, -98, 20], [15, -94, 19], [0, -54, 22], [-36, -78, 15], [36, -76, 14], [0, -108, 14]];
        for (const [ox, oy, r] of bl) ell(c, x + ox + 2.5, y + oy + 5, r, r * 0.95, '#143f3c');
        for (const [ox, oy, r] of bl) ell(c, x + ox, y + oy, r * 0.93, r * 0.87, '#1f6a4a');
        for (const [ox, oy, r] of bl) ell(c, x + ox - r * 0.16, y + oy - r * 0.2, r * 0.72, r * 0.66, '#3a9450');
        for (const [ox, oy, r] of bl) if (ox < 12 && oy < -62) { ell(c, x + ox - r * 0.3, y + oy - r * 0.36, r * 0.42, r * 0.36, '#7cc85a'); ell(c, x + ox - r * 0.5, y + oy, r * 0.12, r * 0.09, '#b4e87a'); } }
      break; }
    case 'spyglass': shadow(c, x, y, 10, 3); line(c, x - 7, y, x, y - 20, '#6b4a34', 2.5); line(c, x + 7, y, x, y - 20, '#6b4a34', 2.5); line(c, x, y, x, y - 20, '#6b4a34', 2.5); line(c, x - 9, y - 18, x + 10, y - 27, '#d9b25a', 5); circ(c, x + 11, y - 27.5, 3, '#9fe3ff'); break;
  }
}
/** Flat things on the ground: glyphs, plates, sockets. */
function drawGroundProps(c, view) {
  const t = Game.time;
  for (const p of W.props) {
    if (p.kind !== 'glyph' || p.vis < 0.02 || p.x < view.x0 - 40 || p.x > view.x1 + 40 || p.y < view.y0 - 40 || p.y > view.y1 + 40) continue;
    c.save(); c.translate(p.x, p.y); c.globalAlpha = p.vis * (0.75 + Math.sin(t * 4) * 0.25); c.scale(1, 0.6); c.rotate(t * 0.4);
    c.strokeStyle = '#e6d6ff'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.stroke();
    c.beginPath(); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; c.moveTo(Math.cos(a) * 13, Math.sin(a) * 13); c.lineTo(Math.cos(a + 2.1) * 13, Math.sin(a + 2.1) * 13); } c.stroke();
    circ(c, 0, 0, 16, 'rgba(185,140,255,.25)');
    c.restore();
  }
  if (P.lantern && W.mazePath) { // the true path through the Hedge Maze, in ink only a lantern shows
    const lr = lanternRadius();
    for (const [tx, ty] of W.mazePath) { const px = (tx + 0.5) * TILE, py = (ty + 0.5) * TILE, d = dist(px, py, P.x, P.y); if (d < lr) { c.globalAlpha = (1 - d / lr) * (0.7 + Math.sin(t * 4 + tx + ty) * 0.3); circ(c, px, py, 5, 'rgba(185,140,255,.4)'); circ(c, px, py, 2.4, '#e6d6ff'); } }
    c.globalAlpha = 1;
  }
  if (W.beam.length > 1 && dist(P.x, P.y, 52.5 * TILE, 104.5 * TILE) < 620) { // the beam in the Mirror Court
    const path = () => { c.beginPath(); c.moveTo(W.beam[0][0], W.beam[0][1]); for (let i = 1; i < W.beam.length; i++) c.lineTo(W.beam[i][0], W.beam[i][1]); c.stroke(); };
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,226,122,.3)'; c.lineWidth = 10; path(); c.strokeStyle = 'rgba(255,246,201,.95)'; c.lineWidth = 3 + Math.sin(t * 8) * 0.6; path();
  }
  for (const s of W.sockets) {
    const x = s.tx * TILE, y = s.ty * TILE, full = blockAt(s.tx, s.ty);
    rrect(c, x + 3, y + 3, 26, 26, 4, '#7d8a88'); rrect(c, x + 6, y + 6, 20, 20, 3, full ? '#ffe27a' : '#93a09e');
    c.strokeStyle = full ? '#fff6c9' : '#6c7876'; c.lineWidth = 2; c.beginPath(); c.arc(x + 16, y + 16, 6, 0, TAU); c.stroke();
  }
  for (const pl of W.plates) {
    rrect(c, pl.x - 14, pl.y - 12, 28, 24, 4, '#6c7876');
    rrect(c, pl.x - 12, pl.y - 11 + pl.down * 2, 24, 20, 3, pl.down ? '#ffe27a' : '#aab6b3');
    c.strokeStyle = pl.down ? '#fff6c9' : '#7d8a88'; c.lineWidth = 2; c.beginPath(); c.moveTo(pl.x - 5, pl.y - 1 + pl.down * 2); c.lineTo(pl.x, pl.y - 6 + pl.down * 2); c.lineTo(pl.x + 5, pl.y - 1 + pl.down * 2); c.stroke();
  }
}
function drawBlock(c, b) {
  const x = b.tx * TILE + b.ox, y = b.ty * TILE + b.oy;
  shadow(c, x + 16, y + 30, 15, 4, 0.25);
  rrect(c, x + 2, y - 4, 28, 33, 4, '#77828f'); rrect(c, x + 2, y - 4, 28, 22, 4, '#a2acb7');
  c.strokeStyle = '#77828f'; c.lineWidth = 2; c.beginPath(); c.arc(x + 16, y + 7, 6, 0.5, TAU); c.stroke();
}
function drawDrop(c, type, x, y, t) {
  const by = y - 5 - Math.abs(Math.sin(t * 4)) * 3;
  shadow(c, x, y, 5, 2, 0.2);
  if (type === 'heart') return drawIcon(c, 'heart', x, by - 2, 0.55);
  if (type === 'echo') return drawIcon(c, 'shard', x, by - 2, 0.6);
  if (type === 'marks') { circ(c, x, by, 4.5, '#9fe3ff'); circ(c, x, by, 2.2, '#e9f9ff'); return; }
  if (type === 'sunpetal') { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + t; circ(c, x + Math.cos(a) * 3.5, by + Math.sin(a) * 3.5, 2.6, '#ffd23e'); } circ(c, x, by, 2.2, '#f08a2c'); return; }
  if (type === 'hide') { rrect(c, x - 5, by - 4, 10, 8, 3, '#6f9a4a'); circ(c, x - 2, by - 1, 1.3, '#547a3a'); circ(c, x + 2, by + 1, 1.3, '#547a3a'); return; }
  if (type === 'resin') { ell(c, x, by, 4, 5.5, '#f08a2c'); circ(c, x - 1, by - 2, 1.4, '#ffd9a0'); return; }
  line(c, x - 3, by + 4, x + 3, by - 6, '#c9a96a', 3); rrect(c, x + 1, by - 9, 4, 6, 2, '#7a5236');
}
