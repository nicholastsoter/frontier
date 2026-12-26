'use strict';
/* polish.js: the title scene and wordmark, screen transitions, and the small effects around the action
   (floating numbers, sparkles, footstep dust, prompts, save mark, painted map fog).
   It wraps functions from the other files and never changes the rules of play. */

const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
const INK = '#181a4e', CREAM = '#fff8e3', GOLD = '#ffc93c';
const easeOut = (t) => 1 - Math.pow(1 - t, 3), easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// ---------- Wordmark ----------
const WORD = [ // the letters of the name: x position and outline (from TeX Gyre Bonum Bold, a free font)
  [0, 'M686 -476 591 -681H20V-599L40 -597C96 -591 108 -577 108 -513V-168C108 -104 96 -90 40 -84L20 -82V0H378V-82L351 -84C287 -90 283 -115 283 -168V-309H306C372 -309 404 -309 414 -192H488V-516H414C404 -413 385 -407 312 -407H283V-501C283 -566 283 -586 367 -586C471 -586 539 -547 617 -441Z'],
  [610, 'M462 -419C462 -471 423 -511 372 -511C331 -511 306 -500 240 -453V-502H178L22 -473V-392L40 -390C84 -385 95 -369 95 -308V-164C95 -107 89 -97 51 -88L22 -81V0H330V-81L301 -88C263 -97 257 -107 257 -164V-358C271 -370 281 -374 297 -374C327 -374 334 -343 383 -343C428 -343 462 -375 462 -419Z'],
  [1032, 'M585 -248C585 -409 475 -511 303 -511C141 -511 31 -409 31 -258C31 -94 138 9 308 9C476 9 585 -92 585 -248ZM403 -244C403 -142 370 -88 309 -88C246 -88 213 -142 213 -246C213 -354 245 -409 309 -409C372 -409 403 -354 403 -244Z'],
  [1624, 'M652 0V-81L622 -88C584 -97 578 -107 578 -164V-352C578 -479 495 -511 422 -511C359 -511 305 -495 240 -459V-502H178L22 -473V-392L40 -390C84 -385 95 -369 95 -308V-164C95 -107 89 -97 51 -88L22 -81V0H319V-81L301 -86C263 -97 257 -107 257 -164V-359C297 -386 341 -403 371 -403C401 -403 416 -381 416 -339V-164C416 -107 410 -97 372 -86L354 -81V0Z'],
  [2274, 'M445 -91 385 -162C341 -119 321 -107 296 -107C269 -107 260 -123 260 -175V-417H397V-502H260V-661H166C156 -558 109 -503 22 -491V-412H98V-159C98 -89 98 9 234 9C324 9 387 -21 445 -91Z'],
  [2698, 'M335 0V-81L304 -88C266 -97 260 -107 260 -164V-502H198L22 -473V-392L43 -390C86 -386 98 -369 98 -308V-164C98 -107 92 -96 54 -88L22 -81V0ZM278 -667C278 -720 233 -766 182 -766C127 -766 87 -726 87 -671C87 -618 130 -575 184 -575C235 -575 278 -617 278 -667Z'],
  [3028, 'M548 -143 464 -184C425 -126 384 -99 333 -99C255 -99 212 -154 212 -254H536C536 -325 529 -366 510 -400C471 -469 390 -511 294 -511C140 -511 31 -404 31 -253C31 -101 145 9 303 9C450 9 509 -80 548 -143ZM359 -331H218C221 -386 248 -419 293 -419C338 -419 357 -394 359 -331Z'],
  [3582, 'M462 -419C462 -471 423 -511 372 -511C331 -511 306 -500 240 -453V-502H178L22 -473V-392L40 -390C84 -385 95 -369 95 -308V-164C95 -107 89 -97 51 -88L22 -81V0H330V-81L301 -88C263 -97 257 -107 257 -164V-358C271 -370 281 -374 297 -374C327 -374 334 -343 383 -343C428 -343 462 -375 462 -419Z'],
], WORD_W = 4042;
function wordmarkSVG() {
  const n = WORD.length, mid = (n - 1) / 2, lift = (i) => -46 * (1 - Math.pow((i - mid) / mid, 2));
  const letters = WORD.map(([x, d], i) => '<path transform="translate(' + x + ' ' + lift(i).toFixed(1) + ') rotate(' + ((i - mid) * 1.1).toFixed(2) + ')" d="' + d + '"/>').join('');
  let deep = '';
  for (let k = 9; k >= 1; k--) deep += '<use href="#wmL" transform="translate(' + k * 3.2 + ' ' + k * 5.4 + ')"/>';
  return '<svg viewBox="-60 -860 ' + (WORD_W + 150) + ' 990" aria-hidden="true"><defs><g id="wmL">' + letters + '</g>' +
    '<linearGradient id="wmF" gradientUnits="userSpaceOnUse" x1="0" y1="-740" x2="0" y2="20"><stop offset="0" stop-color="#fffdf0"/><stop offset=".45" stop-color="#ffe9a6"/><stop offset=".78" stop-color="#ffc64a"/><stop offset="1" stop-color="#f39a34"/></linearGradient>' +
    '<mask id="wmH" maskUnits="userSpaceOnUse" x="-100" y="-900" width="' + (WORD_W + 300) + '" height="1100"><use href="#wmL" fill="#fff"/><use href="#wmL" fill="#000" transform="translate(9 12)"/></mask>' +
    '<mask id="wmS" maskUnits="userSpaceOnUse" x="-100" y="-900" width="' + (WORD_W + 300) + '" height="1100"><use href="#wmL" fill="#fff"/><use href="#wmL" fill="#000" transform="translate(-10 -13)"/></mask></defs>' +
    '<g fill="#23266b" stroke="#23266b" stroke-width="42" stroke-linejoin="round">' + deep + '<use href="#wmL"/></g>' +
    '<g fill="#3c3f96" stroke="#3c3f96" stroke-width="16" stroke-linejoin="round"><use href="#wmL" transform="translate(-3 -4)"/></g>' +
    '<use href="#wmL" fill="url(#wmF)"/><use href="#wmL" fill="#d9702c" opacity=".55" mask="url(#wmS)"/><use href="#wmL" fill="#fff" mask="url(#wmH)"/></svg>';
}

// ---------- Painted landscape (title, opening pictures, ending) ----------
const VISTA = {
  morning: { sky: ['#3d8fdc', '#86c9f2', '#d8f0f4', '#ffeec2'], sun: '255,244,200', far: ['#c3cdf0', '#8e9ad4', '#a9b5e2'], snow: ['#ffffff', '#cfdaf6'], near: ['#8fb0d2', '#5f7fb4', '#7697c4'], haze: '224,240,244', hills: ['#a8d6a4', '#7cc07a', '#58a552'], shade: ['#6fb3a0', '#4a9478', '#2f7550'], water: ['#e6f8fb', '#6cbbe0'], grass: ['#b7e05a', '#6fb343', '#2f7440', '#173f42'], cloud: ['#ffffff', '#e3ebfb', '#b3c1ea'], leaf: ['#0c2f3d', '#145046', '#2f7d3e', '#7fbb35', '#d9e650'], oak: ['#123c3c', '#2a6a3a', '#6aa834', '#b7d940', '#f0f07a'], blade: ['#0b2c38', '#14503f', '#2f7a37', '#79b233', '#c8dd45', '#f6f07c'], earth: ['#3a3040', '#7a5138', '#c98d4e', '#f3cd86'], rock: ['#2b2f58', '#5b6390', '#a3aac8', '#eceaf0'], bloom: ['#ffffff', '#fff2a8', '#c9b6ff', '#ff9ec4'] },
  golden: { sky: ['#6d7fc4', '#e2a98e', '#ffd79a', '#fff0c4'], sun: '255,232,170', far: ['#e6bfb4', '#9d86ba', '#bfa0b6'], snow: ['#fff6e4', '#e2c4cc'], near: ['#b99aa6', '#77699c', '#957fa0'], haze: '255,232,196', hills: ['#dcc67c', '#b6b25e', '#8aa04c'], shade: ['#a59a78', '#7f8a5c', '#55764a'], water: ['#fff2d2', '#dba98c'], grass: ['#d6d058', '#93a944', '#4b6f40', '#28404a'], cloud: ['#fff6e2', '#ffdcb8', '#c99cae'], leaf: ['#3a2c4c', '#5c5a48', '#8f8a42', '#c9ae4e', '#f7dc86'], oak: ['#4a2f48', '#8a5a40', '#c98a3e', '#eab552', '#ffe29a'], blade: ['#33304c', '#5a6244', '#8d9340', '#c9b84a', '#ecd766', '#fff0a6'], earth: ['#4a3448', '#8a5a44', '#d39a5c', '#f9d998'], rock: ['#4a3f66', '#83719a', '#c4a8b4', '#fdeedc'], bloom: ['#ffffff', '#ffe08a', '#ffb48a'] },
  night: { sky: ['#12143f', '#2a2f74', '#4c539c', '#7f86c2'], sun: '190,200,255', far: ['#8990c8', '#474d90', '#646bac'], snow: ['#e6ecff', '#97a1d8'], near: ['#535b9c', '#2f346e', '#414887'], haze: '96,104,170', hills: ['#3f5f86', '#34527a', '#2a4468'], shade: ['#2c3f6c', '#26375f', '#1e2c52'], water: ['#a9b6ee', '#4b5aa4'], grass: ['#4f7a78', '#30585f', '#1f3b50', '#15203f'], cloud: ['#8d96cf', '#6169ad', '#3c4389'], leaf: ['#0d1338', '#17275a', '#28467a', '#4f77a8', '#a3bfe6'], oak: ['#10173f', '#1d3264', '#34568a', '#6488b8', '#b0c8ee'], blade: ['#0c1236', '#152a55', '#25486f', '#3f6d8c', '#74a0b8', '#b8d6e6'], earth: ['#1a1d48', '#333a70', '#5c649c', '#a6b0dc'], rock: ['#1a1f50', '#3a4384', '#7480bc', '#ccd4f8'], bloom: ['#dfe6ff', '#b9b0ff', '#8fd0ff'] },
  sour: { sky: ['#3c3570', '#7a5596', '#c58aa6', '#eec3ae'], sun: '255,214,214', far: ['#a596c6', '#62569a', '#8276b0'], snow: ['#f4e8f6', '#bfa8d4'], near: ['#7d72a8', '#4c4481', '#655a95'], haze: '214,170,190', hills: ['#7fa088', '#5f8a74', '#467460'], shade: ['#54706f', '#3f5f60', '#2f4e50'], water: ['#f0d4e0', '#8f7cb8'], grass: ['#8fae5e', '#55804f', '#2e5648', '#1c2f42'], cloud: ['#f6dfe8', '#c7a3c4', '#8468a4'], leaf: ['#1e2148', '#2f3f5c', '#4c6a5c', '#8a9a5c', '#d8cf8a'], oak: ['#2a2450', '#54426a', '#8a5c80', '#c08a9a', '#f0c8b8'], blade: ['#1b2044', '#2c4454', '#4c7050', '#8a9c50', '#c4bf66', '#f0dc9c'], earth: ['#33284e', '#6a4a5e', '#b08070', '#ecc4a0'], rock: ['#322c60', '#665c94', '#a898bc', '#f0e2ec'], bloom: ['#e8c8ff', '#c78cff', '#ffd0e0'] },
};
const lin = (c, y0, y1, cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; };
function trace(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }

function paintSky(c, w, h, p) {
  c.fillStyle = lin(c, 0, h * 0.6, p.sky); c.fillRect(0, 0, w, h);
  const R = Math.max(w, h) * 0.75, g = c.createRadialGradient(w * 0.1, h * 0.06, 0, w * 0.1, h * 0.06, R);
  g.addColorStop(0, 'rgba(' + p.sun + ',.95)'); g.addColorStop(0.16, 'rgba(' + p.sun + ',.5)'); g.addColorStop(0.5, 'rgba(' + p.sun + ',.14)'); g.addColorStop(1, 'rgba(' + p.sun + ',0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
/** One mountain in facets: lit left faces, cool right faces, snow lying on both. */
function paintPeak(c, R, x, base, hgt, hw, col, snow, line_) {
  const top = base - hgt, side = (dir) => { const pts = []; for (let k = 1; k < 6; k++) { const t = k / 6; pts.push([x + dir * hw * (Math.pow(t, 1.12) + (R() - 0.5) * 0.05), top + hgt * (t + (R() - 0.5) * 0.045)]); } pts.push([x + dir * hw, base]); return pts; };
  const L = side(-1), Rr = side(1), spine = [];
  for (let k = 1; k <= 6; k++) spine.push([x + hw * (0.02 + k * 0.035) + (k % 2 ? 1 : -1) * hw * 0.06 * R(), top + (hgt * k) / 6]);
  const left = [[x, top], ...L, ...spine.slice().reverse()], right = [[x, top], ...Rr, ...spine.slice().reverse()];
  trace(c, left); c.fillStyle = col[0]; c.fill(); trace(c, right); c.fillStyle = col[1]; c.fill();
  c.save(); trace(c, left); c.clip(); // folds on the lit side
  for (let k = 0; k < 5; k++) { const fx = x - hw * (0.14 + k * 0.19), fy = top + hgt * (0.2 + k * 0.17); trace(c, [[fx, fy], [fx + hw * 0.12, fy + hgt * 0.2], [fx + hw * 0.05, base], [fx - hw * 0.04, base], [fx + hw * 0.015, fy + hgt * 0.24]]); c.fillStyle = col[2]; c.fill(); }
  c.restore();
  c.save(); trace(c, right); c.clip(); // light catching the ribs of the shaded side
  for (let k = 0; k < 4; k++) { const fx = x + hw * (0.24 + k * 0.2), fy = top + hgt * (0.28 + k * 0.18); trace(c, [[fx, fy], [fx + hw * 0.1, fy + hgt * 0.26], [fx - hw * 0.05, base], [fx - hw * 0.03, fy + hgt * 0.26]]); c.fillStyle = col[2]; c.globalAlpha = 0.6; c.fill(); }
  c.restore();
  if (!snow) return;
  const cap = (pts, colr, dir) => { c.save(); trace(c, pts); c.clip(); const z = [[x - dir * hw * 0.4, top - 4]], n = 7; for (let k = 0; k <= n; k++) z.push([x - dir * hw * 0.2 + (dir * hw * 0.95 * k) / n, top + hgt * (line_ + (k % 2 ? 0.13 : 0) + R() * 0.05 - (dir < 0 ? 0.03 : 0))]); z.push([x + dir * hw, top - 4]); trace(c, z); c.fillStyle = colr; c.fill(); c.restore(); };
  cap(left, snow[0], -1); cap(right, snow[1], 1);
}
function hazeOver(c, w, y0, y1, rgb, a) { c.save(); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(1, 'rgba(' + rgb + ',' + a + ')'); c.fillStyle = g; c.fillRect(0, y0, w, y1 - y0 + 400); c.restore(); }
function paintIsle(c, x, y, s, p) { // a sky island: grass on top, rock tapering underneath, a thread of falling water
  c.save(); c.translate(x, y); c.scale(s, s);
  trace(c, [[-44, 0], [-30, 16], [-20, 20], [-8, 44], [2, 50], [12, 30], [26, 22], [44, 0]]); c.fillStyle = p.far[1]; c.fill();
  trace(c, [[-44, 0], [-30, 16], [-20, 20], [-8, 44], [-2, 20], [-6, 0]]); c.fillStyle = p.far[0]; c.fill();
  ell(c, 0, 0, 45, 8, p.shade[0]); ell(c, -3, -2, 41, 6, p.hills[0]);
  const R = mulberry(6); for (const [q, H2] of [[-26, 20], [-17, 30], [-7, 22], [10, 26], [18, 17]]) bigPine(c, R, q, -1, H2, p.leaf, 0.95, 4); c.globalAlpha = 0.4; ell(c, 0, -2, 41, 5, p.hills[0]); c.globalAlpha = 1;
  const g = c.createLinearGradient(0, 0, 0, 74); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(28, 1, 3.5, 74);
  c.restore();
}
function paintFar(c, w, h, p, isles) {
  const R = mulberry(71), base = h * 0.53, step = h * 0.2;
  const n = Math.ceil(w / step) + 1, big = [];
  for (let i = -1; i <= n; i++) big.push([(i + 0.5 + (R() - 0.5) * 0.5) * step, h * (0.15 + R() * 0.13)]);
  big.sort((a, b) => b[1] - a[1]);
  for (const [x, hg] of big) paintPeak(c, R, x, base, hg, hg * (0.95 + R() * 0.3), p.far, p.snow, 0.3);
  hazeOver(c, w, h * 0.36, base, p.haze, 0.75);
  if (isles) { paintIsle(c, w * 0.8, h * 0.31, h / (w > h ? 800 : 1150), p); paintIsle(c, w * 0.92, h * 0.36, h / 1500, p); paintIsle(c, w * 0.2, h * 0.37, h / 1250, p); }
  for (let i = -1; i <= n * 1.5; i++) paintPeak(c, R, (i + R() * 0.6) * step * 0.7, base + h * 0.03, h * (0.06 + R() * 0.07), h * (0.09 + R() * 0.05), p.near, null, 0);
  hazeOver(c, w, h * 0.44, h * 0.55, p.haze, 0.6);
}
// Colour helpers for the painted scene: every blade, shard and stone picks its colour from how much sun reaches it.
const hex3 = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const ramps = {};
function ramp(cols, t) { // 24 steps between dark and light, kept so thousands of pieces share few colours
  const key = cols.join(), R = ramps[key] || (ramps[key] = Array.from({ length: 25 }, (_, i) => { const f = (i / 24) * (cols.length - 1), k = Math.min(cols.length - 2, Math.floor(f)), a = hex3(cols[k]), b = hex3(cols[k + 1]), u = f - k; return 'rgb(' + a.map((v, j) => Math.round(v + (b[j] - v) * u)).join() + ')'; }));
  return R[Math.round(clamp(t, 0, 1) * 24)];
}
/** A pine built from tiers of separate boughs: sunlit on the left, deep and cool on the right. sun 0..1 */
function bigPine(c, R, x, y, H, leaf, sun, tiers = 7) {
  const W2 = H * 0.27;
  poly(c, [x - H * 0.022, y, x - H * 0.014, y - H * 0.2, x + H * 0.014, y - H * 0.2, x + H * 0.026, y], ramp(['#241a35', '#5c3b38', '#a06a45'], sun * 0.7)); poly(c, [x + H * 0.004, y, x + H * 0.004, y - H * 0.2, x + H * 0.014, y - H * 0.2, x + H * 0.026, y], '#2a2038');
  for (let i = 0; i < tiers; i++) {
    const f = i / tiers, w = W2 * Math.pow(1 - f, 0.85) + H * 0.02, y0 = y - H * (0.09 + f * 0.79), top = y0 - H * (0.27 - f * 0.1), n = Math.max(5, Math.round(11 - i * 0.7)), pts = [];
    for (let k = 0; k <= n * 2; k++) { const u = k / (n * 2) * 2 - 1; pts.push([x + u * w * (k % 2 ? 1 : 0.95), y0 - (1 - u * u) * -H * 0.022 + (k % 2 ? H * 0.024 + R() * H * 0.014 : 0) - Math.abs(u) * H * 0.012]); }
    if (i) { c.save(); c.globalAlpha = 0.45; c.beginPath(); c.moveTo(x, top + H * 0.05); pts.forEach((q) => c.lineTo(x + (q[0] - x) * 1.02 + H * 0.012, q[1] + H * 0.032)); c.closePath(); c.fillStyle = leaf[0]; c.fill(); c.restore(); }
    for (let k = 0; k < n * 2; k++) { const u = (k + 0.5) / (n * 2), lit = clamp((0.95 - u * 1.25 + (R() - 0.5) * 0.26 + (k % 2 ? 0.07 : -0.04)) * (0.35 + sun * 0.75) + f * 0.1 * sun, 0, 1); c.fillStyle = c.strokeStyle = ramp(leaf, lit); c.lineWidth = 0.4; c.beginPath(); c.moveTo(x + (u - 0.5) * w * 0.14, top); c.lineTo(pts[k][0], pts[k][1]); c.lineTo(pts[k + 1][0], pts[k + 1][1]); c.closePath(); c.fill(); c.stroke(); }
    if (sun > 0.25) for (let k = 0; k < n; k += 1) { const u = (k + 0.5) / n; if (u > 0.55) break; const q = pts[k * 2 + 1]; c.globalAlpha = 0.75 * sun; poly(c, [q[0], q[1], q[0] + w * 0.035, q[1] - H * 0.045, q[0] + w * 0.09, q[1] - H * 0.012], ramp(leaf, 1)); c.globalAlpha = 1; }
  }
}
/** A faceted lump: rock or a cluster of leaves, each facet coloured by the way it faces the sun. */
function facetBlob(c, R, x, y, rx, ry, cols, sun, n = 9, rough = 0.18) {
  const o = [], inn = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + R() * 0.25, k = 1 - R() * rough; o.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, a]); inn.push([x - rx * 0.13 + Math.cos(a + 0.3) * rx * 0.5 * (1 - R() * 0.2), y - ry * 0.2 + Math.sin(a + 0.3) * ry * 0.46 * (1 - R() * 0.2), a]); }
  const face = (pts, nx, ny, up) => { const l = clamp((0.42 - nx * 0.3 - ny * 0.42 + up + (R() - 0.5) * 0.12) * (0.4 + sun * 0.7), 0, 1); c.fillStyle = c.strokeStyle = ramp(cols, l); c.lineWidth = 0.5; trace(c, pts); c.fill(); c.stroke(); };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = o[i][2] + Math.PI / n; face([o[i], o[j], inn[i]], Math.cos(a), Math.sin(a), 0); face([o[j], inn[j], inn[i]], Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.08); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = o[i][2]; face([inn[i], inn[j], [x - rx * 0.15, y - ry * 0.25]], Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.24); }
}
function bigOak(c, R, x, y, H, leaf, sun) {
  const T = ramp(['#241a35', '#5c3b38', '#b07a50'], sun * 0.8);
  poly(c, [x - H * 0.05, y, x - H * 0.022, y - H * 0.5, x + H * 0.022, y - H * 0.5, x + H * 0.055, y], T); poly(c, [x + H * 0.008, y, x + H * 0.006, y - H * 0.5, x + H * 0.022, y - H * 0.5, x + H * 0.055, y], '#2c2140');
  line(c, x, y - H * 0.36, x - H * 0.14, y - H * 0.52, T, H * 0.022); line(c, x, y - H * 0.4, x + H * 0.13, y - H * 0.55, '#2c2140', H * 0.02);
  for (const [dx, dy, r] of [[0.02, -0.52, 0.17], [0.19, -0.56, 0.14], [-0.17, -0.55, 0.14], [0.13, -0.7, 0.15], [-0.12, -0.7, 0.155], [0.01, -0.64, 0.17], [0.03, -0.85, 0.13], [-0.05, -0.79, 0.12]]) facetBlob(c, R, x + dx * H, y + dy * H, r * H, r * H * 0.84, leaf, sun * (dx > 0.1 ? 0.75 : 1), 10, 0.22);
}
const hillY = (x, h, y, a, s) => h * y - h * a * (Math.sin(x / h * 3.1 + s) * 0.6 + Math.sin(x / h * 6.7 + s * 2.3) * 0.3 + Math.sin(x / h * 12.1 + s) * 0.1);
function hillBand(c, w, h, y, a, s, lit, shade) {
  const pts = [[-10, h * 1.05]]; for (let x = -10; x <= w + 20; x += 8) pts.push([x, hillY(x, h, y, a, s)]); pts.push([w + 20, h * 1.05]);
  trace(c, pts); c.fillStyle = lin(c, h * (y - a), h * (y + 0.11), [lit, shade]); c.fill();
  c.save(); trace(c, pts); c.clip(); const R = mulberry(Math.round(s * 99));
  for (let i = 0; i < w / (h * 0.03); i++) { const x = R() * w, yy = hillY(x, h, y, a, s) + h * (0.008 + R() * 0.08); c.globalAlpha = 0.2; ell(c, x, yy, h * (0.02 + R() * 0.06), h * 0.006, R() < 0.55 ? lit : shade, -0.06); }
  c.restore(); c.globalAlpha = 1;
}
const layerOf = (c) => { const T = document.createElement('canvas'); T.width = c.canvas.width; T.height = c.canvas.height; const t = T.getContext('2d'); t.setTransform(c.getTransform()); return t; };
const stamp = (c, t) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t.canvas, 0, 0); c.restore(); };
const treeCache = {};
function treeStamp(p, kind, v, lit) { // woods in the distance reuse a few painted trees: three shapes in four strengths of sun
  const key = p.leaf[1] + kind + v + lit, had = treeCache[key]; if (had) return had;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 192; const c = cv.getContext('2d'), R = mulberry(v * 13 + 5), sun = 0.2 + lit * 0.26;
  if (kind) bigOak(c, R, 60, 188, 172, p.oak, sun); else bigPine(c, R, 60, 188, 186, p.leaf, sun, 6);
  return (treeCache[key] = cv);
}
function forest(c, w, h, y, a, s, size, gap, haze, p, skip) { // a wood on a ridge: sun in the gaps, shade behind, mist over all of it
  const R = mulberry(Math.round(s * 1000)), t = layerOf(c); t.imageSmoothingQuality = 'high';
  for (let row = 0; row < 3; row++) for (let x = -20 + row * gap * 0.4; x < w + 20; x += gap * (0.45 + R() * 0.8)) {
    if (skip && skip(x)) { R(); continue; }
    const yy = hillY(x, h, y, a, s) + h * (0.012 + row * 0.016), sun = clamp(0.35 + row * 0.18 + Math.sin(x / h * 7 + s) * 0.35, 0.1, 1), H = size * (0.7 + R() * 0.6) * (1 + row * 0.1);
    const cv = treeStamp(p, R() < 0.82 ? 0 : 1, Math.floor(R() * 3), Math.round(sun * 3)), W2 = H * 0.667 * (0.92 + R() * 0.2); t.drawImage(cv, x - W2 * 0.47, yy - H * 0.98, W2, H);
  }
  t.globalCompositeOperation = 'source-atop'; t.fillStyle = 'rgba(' + p.haze + ',' + haze + ')'; t.fillRect(-50, 0, w + 100, h); stamp(c, t);
}
const riverX = (t, w, h) => w * 0.55 + Math.sin(t * 5.2 + 0.4) * h * (0.05 + t * 0.1);
const RV = [0.545, 0.17]; // where the river starts and how far down the picture it runs
function paintMid(c, w, h, p) {
  const k = p === VISTA.night ? 0.3 : 0;
  hillBand(c, w, h, 0.525, 0.018, 1.7, p.hills[0], p.shade[0]); forest(c, w, h, 0.525, 0.018, 1.7, h * 0.036, h * 0.014, 0.52 + k, p);
  hillBand(c, w, h, 0.565, 0.02, 4.1, p.hills[1], p.shade[1]);
  const L = [], Rr = []; for (let i = 0; i <= 40; i++) { const t = i / 40, y = h * (RV[0] + t * RV[1]), wd = h * (0.006 + t * t * 0.13), x = riverX(t, w, h); L.push([x - wd, y]); Rr.unshift([x + wd, y]); }
  c.save(); c.lineJoin = 'round'; trace(c, L.concat(Rr)); c.strokeStyle = p.hills[0]; c.lineWidth = h * 0.007; c.stroke(); c.fillStyle = lin(c, h * RV[0], h * (RV[0] + 0.13), p.water); c.fill();
  c.clip(); for (let i = 0; i < 60; i++) { const t = i / 60, x = riverX(t, w, h) + h * (0.012 + t * t * 0.11), y = h * (RV[0] + t * RV[1]); c.globalAlpha = 0.3; ell(c, x, y, h * (0.008 + t * 0.035), h * 0.003, p.shade[2]); c.globalAlpha = 0.5; ell(c, x - h * (0.02 + t * t * 0.2), y, h * (0.006 + t * 0.02), h * 0.0014, '#ffffff'); }
  c.restore(); c.globalAlpha = 1;
  forest(c, w, h, 0.565, 0.02, 4.1, h * 0.07, h * 0.026, 0.27 + k, p, (x) => Math.abs(x - riverX(0.16, w, h)) < h * 0.045);
  hazeOver(c, w, h * 0.5, h * 0.66, p.haze, 0.14);
}
// ---------- The meadow in front ----------
const knollY = (x, w, h) => h * (0.655 - 0.022 * Math.exp(-Math.pow((x - w * 0.5) / Math.min(w * 0.6, h * 0.5), 2))) + Math.sin(x / h * 9) * h * 0.003;
const trailX = (y, w, h) => { const t = clamp((y / h - 0.64) / 0.36, 0, 1); return w * 0.5 - Math.min(w, h) * (0.06 + Math.sin(t * 3.4) * -0.12 + t * t * 0.1); };
const trailW = (y, h) => h * (0.008 + Math.pow(clamp((y / h - 0.64) / 0.36, 0, 1), 1.2) * 0.075);
function sunAt(x, y, w, h) { // warm pools in the open, cool shade at the edges and close to us
  const m = Math.min(w, h * 0.95), dx = (x - w * 0.49) / (m * 0.62), dy = (y - h * 0.745) / (h * 0.115), pool = Math.exp(-(dx * dx * 0.9 + dy * dy * 0.8));
  const streak = 0.5 + 0.5 * Math.sin((x * 0.75 + y * 2.3) / h * 13 + vnoise(x / h * 5, y / h * 9, 4) * 3.5);
  return clamp(pool * (0.72 + streak * 0.42) + (vnoise(x / h * 16, y / h * 26, 8) - 0.5) * 0.3 + 0.12, 0, 1);
}
function paintNear(c, w, h, p, frame_) {
  const R = mulberry(9), u = h / 720, pts = [[-60, h * 1.05]]; for (let x = -60; x <= w + 60; x += 6) pts.push([x, knollY(x, w, h)]); pts.push([w + 60, h * 1.05]);
  c.save(); trace(c, pts); c.fillStyle = ramp(p.blade, 0.3); c.fill(); c.clip();
  // ground colour first, in small patches, then the worn trail
  for (let y = h * 0.62; y < h * 1.02; y += 9 * u) for (let x = -20; x < w + 20; x += 16 * u) { const s = sunAt(x, y, w, h); c.globalAlpha = 0.8; ell(c, x + R() * 8 * u, y, 15 * u, 7 * u, ramp(p.blade, s * 0.62)); }
  c.globalAlpha = 1;
  for (let y = h * 0.635; y < h * 1.02; y += 1.6 * u) { const x = trailX(y, w, h), tw = trailW(y, h), s = sunAt(x, y, w, h); ell(c, x + tw * 0.12, y, tw * 1.12, 3 * u, ramp(p.earth, s * 0.45)); ell(c, x - tw * 0.06, y, tw * 0.92, 2.6 * u, ramp(p.earth, 0.18 + s * 0.8)); }
  for (let i = 0; i < 130; i++) { const y = h * (0.65 + R() * 0.35), tw = trailW(y, h), x = trailX(y, w, h) + (R() - 0.5) * tw * 1.6, s = sunAt(x, y, w, h), r = u * (0.7 + R() * 1.8) * (0.5 + (y / h - 0.64) * 3); ell(c, x + r * 0.4, y + r * 0.4, r * 1.2, r * 0.7, ramp(p.earth, s * 0.3)); ell(c, x, y, r, r * 0.65, ramp(p.earth, 0.45 + s * 0.6)); }
  c.restore();
  const m = Math.min(w, h * 1.1), wide = w > h, things = [];
  const put = (x, y, fn, sx, sy) => things.push({ x, y, fn, sx, sy });
  const pine = (x, y, H, s) => put(x, y, (t) => bigPine(t, R, x, y, H, p.leaf, s, 8), H * 0.2, H * 0.05);
  const rock = (x, y, r, s) => put(x, y, (t) => { facetBlob(t, R, x, y - r * 0.45, r, r * 0.72, p.rock, s, 9, 0.2); }, r * 1.1, r * 0.4);
  if (frame_) {
    const cx = w * 0.5;
    [[-0.62, 0.668, 0.2, 0.7], [-0.49, 0.662, 0.14, 0.9], [-0.4, 0.672, 0.1, 1], [0.44, 0.664, 0.12, 0.85], [0.56, 0.67, 0.19, 0.6], [0.36, 0.66, 0.07, 1], [-0.3, 0.655, 0.055, 1]].forEach(([dx, y, H, s]) => pine(cx + dx * m, h * y, h * H, s));
    if (wide) for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1, x = cx + side * (m * 0.62 + R() * (w * 0.5 - m * 0.55)); pine(x, h * (0.665 + R() * 0.05), h * (0.13 + R() * 0.16), 0.35 + R() * 0.4); }
    rock(cx + 0.31 * m, h * 0.735, h * 0.026, 0.9); rock(cx + 0.355 * m, h * 0.745, h * 0.017, 0.8); rock(cx - 0.36 * m, h * 0.705, h * 0.017, 0.9); rock(cx - 0.42 * m, h * 0.81, h * 0.03, 0.55);
    const lx = cx - 0.33 * m, ly = h * 0.765, S2 = h * 0.00115; // a fallen log and the stump it came from
    put(lx, ly, (t) => { t.save(); t.translate(lx, ly); t.scale(S2, S2); t.rotate(0.07);
      rrect(t, -58, -30, 116, 30, 13, '#3a2738'); rrect(t, -58, -31, 114, 21, 10, '#7d5238'); rrect(t, -56, -31, 108, 9, 5, '#b98450');
      for (let i = 0; i < 9; i++) line(t, -48 + i * 11, -26 + (i % 3) * 5, -40 + i * 11, -26 + (i % 3) * 5, i % 2 ? '#5d3a33' : '#d3a066', 1.6);
      ell(t, 55, -16, 9, 14.500, '#5d3a33'); ell(t, 55, -16, 7.5, 12.5, '#e2b87c'); ell(t, 55, -16, 5, 8.500, '#c99455'); ell(t, 55, -16, 3, 5, '#e2b87c'); ell(t, 55, -16, 1.2, 2, '#9a6a3e');
      for (const [mx, r] of [[-34, 9], [-20, 6], [12, 7]]) { ell(t, mx, -30, r, 3.6, ramp(p.blade, 0.4)); ell(t, mx - 1.5, -31.5, r * 0.6, 2, ramp(p.blade, 0.85)); }
      t.restore(); }, 62 * S2, 12 * S2);
    const stx = cx - 0.22 * m, sty = h * 0.797; put(stx, sty, (t) => { t.save(); t.translate(stx, sty); t.scale(S2, S2); poly(t, [-20, 2, -15, -20, 15, -20, 21, 2, 8, 4, -8, 4], '#7d5238'); poly(t, [4, 4, 6, -20, 15, -20, 21, 2, 8, 4], '#432c3a'); line(t, -10, -14, -12, 0, '#a9744a', 2); ell(t, 0, -20, 15.500, 7, '#5d3a33'); ell(t, 0, -21, 14, 6, '#ecc68c'); ell(t, 0, -21, 9.5, 4, '#cf9c5e'); ell(t, 0, -21, 7.5, 3, '#ecc68c'); ell(t, 0, -21, 3, 1.2, '#b07a48'); t.restore(); }, 20 * S2, 6 * S2);
    // a leaning fence along the trail on the right
    const F0 = [cx + 0.22 * m, h * 0.88], F1 = [cx + 0.46 * m, h * 0.795]; for (let i = 0; i < 4; i++) { const f = i / 3, x = lerp(F0[0], F1[0], f), y = lerp(F0[1], F1[1], f), H = h * (0.062 - f * 0.02), nx = lerp(F0[0], F1[0], (i + 1) / 3), ny = lerp(F0[1], F1[1], (i + 1) / 3), nH = h * (0.062 - ((i + 1) / 3) * 0.02);
      put(x, y, (t) => { const s = sunAt(x, y, w, h); if (i < 3) for (const q of [0.78, 0.42]) { line(t, x, y - H * q + 2 * u, nx, ny - nH * q + 2 * u, '#3a2738', H * 0.13); line(t, x, y - H * q, nx, ny - nH * q, ramp(['#4a3038', '#8a5c3e', '#d6a064'], 0.35 + s * 0.5), H * 0.1); } rrect(t, x - H * 0.09, y - H, H * 0.19, H, 1.5, '#3f2a3a'); rrect(t, x - H * 0.09, y - H, H * 0.11, H, 1.5, ramp(['#4a3038', '#8a5c3e', '#d6a064'], 0.4 + s * 0.5)); ell(t, x, y - H, H * 0.095, H * 0.04, '#e0b27a'); }, H * 0.3, H * 0.1); }
  } else rock(w * 0.2, h * 0.76, h * 0.03, 0.9), rock(w * 0.83, h * 0.73, h * 0.024, 0.9), pine(w * 0.05, h * 0.69, h * 0.2, 0.8), pine(w * 0.95, h * 0.68, h * 0.22, 0.5), pine(w * 0.13, h * 0.67, h * 0.12, 0.9);
  things.sort((a, b) => a.y - b.y);
  for (const q of things) { c.save(); c.globalAlpha = 0.42; ell(c, q.x + q.sx * 0.75, q.y + q.sy * 0.3, q.sx * 1.5, q.sy * 1.15, '#10234a', 0.16); c.restore(); }
  // The grass: clumps of blades from the far edge to our feet, dark at the root and bright at the tip.
  let ti_ = 0;
  for (let y = h * 0.63; y < h * 1.05; y += (1.4 + (y / h - 0.63) * 8.5) * u) {
    while (ti_ < things.length && things[ti_].y < y) things[ti_++].fn(c);
    const d = clamp((y / h - 0.63) / 0.37, 0, 1), size = u * (3.2 + d * 13), stepX = u * (1.35 + d * 2.7), roots = {}, tips = {};
    for (let x = -10 + R() * stepX; x < w + 10; x += stepX * (0.5 + R())) {
      if (y < knollY(x, w, h) - 1) continue;
      const off = Math.abs(x - trailX(y, w, h)) / (trailW(y, h) * 1.05); if (off < 0.95 + R() * 0.12) continue;
      if (frame_ && Math.pow((x - w * 0.5 - m * 0.05) / (m * 0.2), 2) + Math.pow((y - Title.feet + h * 0.02) / (h * 0.021), 2) < 0.8 + R() * 0.4) continue; // trodden ground at the camp
      const s = sunAt(x, y, w, h), H = size * (0.65 + R() * 0.75) * (off < 1.5 ? 0.7 : 1), lean = (R() - 0.42) * H * 0.7, b = H * 0.095 + 0.35 * u, lv = Math.round(clamp(s * 0.95 + (R() - 0.5) * 0.24, 0, 1) * 12);
      const mx = x + lean * 0.42, my = y - H * 0.5; (roots[lv] || (roots[lv] = [])).push(x - b, y, x + b, y, mx + b * 0.9, my, mx - b * 0.9, my); (tips[lv] || (tips[lv] = [])).push(mx - b * 0.95, my + 0.4, mx + b * 0.95, my + 0.4, x + lean, y - H);
    }
    const fill = (set, n, f) => { for (const lv in set) { const a = set[lv]; c.fillStyle = ramp(p.blade, f(lv / 12)); c.beginPath(); for (let i = 0; i < a.length; i += n) { c.moveTo(a[i], a[i + 1]); for (let k = 2; k < n; k += 2) c.lineTo(a[i + k], a[i + k + 1]); } c.fill(); } };
    fill(roots, 8, (l) => l * 0.62); fill(tips, 6, (l) => 0.12 + l * 0.9);
    if (d < 0.86) for (let i = 0; i < w / (52 * u) ; i++) if (R() < 0.42) { // flowers and seed heads among it
      const x = R() * w, s = sunAt(x, y, w, h); if (y < knollY(x, w, h) + 4 * u || Math.abs(x - trailX(y, w, h)) < trailW(y, h) * 1.3) continue;
      const q = size * 0.115, fy = y - size * (0.7 + R() * 0.4), col = p.bloom[Math.floor(R() * p.bloom.length)]; c.globalAlpha = 0.45 + s * 0.55; line(c, x, y, x, fy, ramp(p.blade, s * 0.7), q * 0.5); for (let k = 0; k < 5; k++) circ(c, x + Math.cos(k * 1.257) * q * 1.1, fy + Math.sin(k * 1.257) * q * 0.85, q * 0.72, col); circ(c, x, fy, q * 0.6, '#f7a02e'); c.globalAlpha = 1; }
  }
  while (ti_ < things.length) things[ti_++].fn(c);
  if (!frame_) return;
  // Dark trees close to us frame the view and make the open ground glow.
  const t = layerOf(c), H = h * (wide ? 0.78 : 0.56), e = wide ? 0.045 : 0.0;
  bigPine(t, R, w * (e + 0.085), h * 0.93, H * 0.62, p.leaf, 0.3, 8); bigPine(t, R, w * (1 - e - 0.09), h * 0.91, H * 0.6, p.leaf, 0.34, 8);
  bigPine(t, R, w * (e - 0.035), h * 1.03, H, p.leaf, 0.3, 9); bigPine(t, R, w * (1.035 - e), h * 1.02, H * 0.96, p.leaf, 0.24, 9);
  t.globalCompositeOperation = 'source-atop'; const g = t.createRadialGradient(w * 0.5, h * 0.62, m * 0.3, w * 0.5, h * 0.62, Math.max(w, h) * 0.62); g.addColorStop(0, 'rgba(12,24,64,0)'); g.addColorStop(1, 'rgba(12,24,64,.6)'); t.fillStyle = g; t.fillRect(-60, 0, w + 120, h * 1.1); stamp(c, t);
  c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = lin(c, h * 0.8, h, ['rgba(10,22,58,0)', 'rgba(10,22,58,.72)']); c.fillRect(-60, h * 0.8, w + 120, h * 0.25);
  const wg = c.createRadialGradient(w * 0.47, h * 0.745, 0, w * 0.47, h * 0.745, m * 0.42); wg.addColorStop(0, 'rgba(255,236,120,.3)'); wg.addColorStop(1, 'rgba(255,236,120,0)'); c.fillStyle = wg; c.fillRect(-60, h * 0.55, w + 120, h * 0.45); c.restore();
}
/** The whole picture on one canvas, for the opening pictures and the ending. */
function paintVista(c, w, h, name) {
  const p = VISTA[name] || VISTA.morning, layer = (fn) => { const T = document.createElement('canvas'), m = c.getTransform(); T.width = Math.max(1, Math.round(w * m.a)); T.height = Math.max(1, Math.round(h * m.d)); const t = T.getContext('2d'); t.setTransform(m.a, 0, 0, m.d, 0, 0); fn(t); c.drawImage(T, 0, 0, w, h); };
  paintSky(c, w, h, p);
  if (name === 'night') { const R = mulberry(5); for (let i = 0; i < 90; i++) { c.globalAlpha = 0.3 + R() * 0.7; circ(c, R() * w, R() * h * 0.45, 0.5 + R() * 0.9, '#fff'); } c.globalAlpha = 1; }
  for (let i = 0; i < 4; i++) { const cl = cloudSprite(i, p), s = (h / 720) * (0.7 + (i % 3) * 0.3); c.drawImage(cl, w * [0.02, 0.4, 0.72, 0.55][i], h * [0.16, 0.05, 0.2, 0.3][i], 300 * s, 130 * s); }
  layer((t) => paintFar(t, w, h, p, false)); layer((t) => paintMid(t, w, h, p)); layer((t) => paintNear(t, w, h, p, false));
}
const cloudCache = {};
function cloudSprite(v, p) {
  const key = v + p.cloud[0]; if (cloudCache[key]) return cloudCache[key];
  const cv = document.createElement('canvas'); cv.width = 600; cv.height = 260; const c = cv.getContext('2d'), R = mulberry(31 + v * 7); c.scale(2, 2);
  const puffs = []; for (let i = 0; i < 13; i++) { const t = i / 12, arch = Math.sin(t * Math.PI); puffs.push([32 + t * 236 + (R() - 0.5) * 14, 96 - arch * 34 * (0.5 + R() * 0.8), 13 + arch * 23 * (0.65 + R() * 0.55)]); }
  c.save(); c.beginPath(); c.rect(0, 0, 300, 107); c.clip();
  for (const [x, y, r] of puffs) circ(c, x + r * 0.1, y + r * 0.22, r, p.cloud[2]);
  for (const [x, y, r] of puffs) circ(c, x, y, r * 0.94, p.cloud[1]);
  for (const [x, y, r] of puffs) circ(c, x - r * 0.17, y - r * 0.2, r * 0.74, p.cloud[0]);
  c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 62, 0, 108); const q = hex3(p.cloud[2]).join(); g.addColorStop(0, 'rgba(' + q + ',0)'); g.addColorStop(1, 'rgba(' + q + ',.85)'); c.fillStyle = g; c.fillRect(0, 0, 300, 110);
  c.globalCompositeOperation = 'destination-out'; const e = c.createLinearGradient(0, 98, 0, 107); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, '#000'); c.fillStyle = e; c.fillRect(0, 98, 300, 12);
  c.restore();
  return (cloudCache[key] = cv);
}

// ---------- Title screen ----------
const Title = {
  on: true, lay: null, feet: 0, w: 0, h: 0, d: 1, px: 0, tx: 0, motes: [], dirty: true, t: 0, jobs: [],
  build() {
    const cv = $('titleCv'), w = Math.max(200, $('game').clientWidth), h = Math.max(200, $('game').clientHeight), d = Math.min(window.devicePixelRatio || 1, 1.5);
    this.dirty = false;
    this.feet = clamp($('titleMenu').offsetTop - 16, h * 0.69, h * 0.775); // the explorer always stands clear of the buttons
    const pad = Math.round(w * 0.04), p = VISTA.morning;
    const mk = (fn, wide) => { const T = document.createElement('canvas'); T.width = Math.round((w + (wide ? pad * 2 : 0)) * d); T.height = Math.round(h * d); const c = T.getContext('2d'); c.scale(d, d); fn(c, w + (wide ? pad * 2 : 0)); return T; };
    const lay = {}; // one layer per frame, so the buttons answer straight away while the picture is still being painted
    this.jobs = [() => { lay.sky = mk((c, W2) => paintSky(c, W2, h, p)); lay.far = mk((c, W2) => paintFar(c, W2, h, p, true), 1); }, () => { lay.mid = mk((c, W2) => paintMid(c, W2, h, p), 1); }, () => { lay.near = mk((c, W2) => paintNear(c, W2, h, p, true), 1); },
      () => { this.w = w; this.h = h; this.d = d; this.lay = lay; cv.width = Math.round(w * d); cv.height = Math.round(h * d); this.scatter(w, h); cv.classList.add('ready'); }];
  },
  scatter(w, h) {
    this.pad = Math.round(w * 0.04); const R = mulberry(3); this.clouds = [0, 1, 2, 3, 4, 5].map((i) => ({ v: i % 4, x: (i / 6 + R() * 0.1) * (w + 400), y: h * [0.03, 0.2, 0.3, 0.1, 0.36, 0.26][i], s: (h / 720) * [1.25, 0.9, 0.55, 1, 0.42, 0.7][i], v0: [7, 5, 2.6, 6, 2, 3.6][i] }));
    this.motes = Array.from({ length: 22 }, () => ({ x: R() * w, y: h * (0.45 + R() * 0.5), s: 0.8 + R() * 1.6, f: R() * 9 }));
  },
  draw(dt) {
    if (this.dirty || (!this.lay && !this.jobs.length)) this.build();
    if (this.jobs.length) this.jobs.shift()();
    if (!this.lay) return;
    const still = calmMotion.matches; if (!still) this.t += dt;
    const c = $('titleCv').getContext('2d'), { w, h, d, lay, pad } = this, t = this.t, u = h / 720;
    this.px += (this.tx - this.px) * Math.min(1, dt * 2.5);
    const sway = still ? 0 : this.px + Math.sin(t * 0.13) * 0.35, put = (L, k) => c.drawImage(L, -pad + sway * pad * k, 0, w + pad * 2, h);
    c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = 1; c.drawImage(lay.sky, 0, 0, w, h);
    for (const q of this.clouds) { const W2 = 300 * q.s, x = ((q.x + t * q.v0 * u) % (w + W2 + 60)) - W2 - 30; c.globalAlpha = q.s < 0.6 * u ? 0.75 : 0.95; c.drawImage(cloudSprite(q.v, VISTA.morning), x, q.y, W2, 130 * q.s); }
    c.globalAlpha = 1; put(lay.far, 0.18);
    c.strokeStyle = '#4a5590'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 1.6 * u + 0.4; // a few birds crossing the valley
    for (let i = 0; i < 5; i++) { const bx = ((t * 15 * u + w * 0.62 + i * 24 * u + (i % 2) * 9 * u) % (w + 200)) - 60, by = h * 0.4 + (i % 3) * 11 * u + Math.sin(t * 0.8 + i) * 5 * u, f = Math.sin(t * 6 + i * 1.3) * 3 * u; c.beginPath(); c.moveTo(bx - 6 * u, by - f); c.quadraticCurveTo(bx - 2 * u, by - 2.5 * u, bx, by); c.quadraticCurveTo(bx + 2 * u, by - 2.5 * u, bx + 6 * u, by - f); c.stroke(); }
    put(lay.mid, 0.42);
    c.save(); c.translate(-pad + sway * pad * 0.42, 0); c.lineWidth = 1.5 * u; // sunlight moving on the river
    for (let i = 0; i < 26; i++) { const k = (i + 0.5) / 26, a = Math.sin(t * 1.6 + i * 2.4); if (a < 0) continue; const wd = h * (0.006 + k * k * 0.13), y = h * (RV[0] + k * RV[1]), x = riverX(k, w + pad * 2, h) + Math.sin(i * 7.7) * wd * 0.6; c.globalAlpha = a * 0.8; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x - wd * 0.18, y); c.lineTo(x + wd * 0.18, y); c.stroke(); }
    c.restore(); c.globalAlpha = 1;
    // sun rays from the upper left
    c.save(); c.globalCompositeOperation = 'lighter'; c.translate(w * 0.08, -h * 0.06);
    for (let i = 0; i < 5; i++) { const a = 0.42 + i * 0.2 + Math.sin(t * 0.09 + i) * 0.03, al = 0.075 + 0.04 * Math.sin(t * 0.35 + i * 1.9), len = Math.hypot(w, h), g = c.createLinearGradient(0, 0, Math.cos(a) * len * 0.8, Math.sin(a) * len * 0.8); g.addColorStop(0, 'rgba(255,240,190,' + al + ')'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - 0.045) * len, Math.sin(a - 0.045) * len); c.lineTo(Math.cos(a + 0.045) * len, Math.sin(a + 0.045) * len); c.fill(); }
    c.restore();
    put(lay.near, 1);
    this.camp(c, w, h, u, -pad + sway * pad, t);
    for (const m of this.motes) { const x = (m.x + t * 9 * m.s) % (w + 20) - 10, y = m.y + Math.sin(t * 0.7 + m.f) * 14 * u; c.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.7 + m.f); circ(c, x, y, m.s * u + 0.3, '#fff3bd'); }
    c.globalAlpha = 1;
  },
  camp(c, w, h, u, ox, t) {
    const TENT_CLIP = 31.5; // the explorer beside the fire, looking out over the frontier
    const m = Math.min(w, h * 1.1), mid = w * 0.5 + ox + this.pad, s = 1.9 * u;
    const far = 1; // no tent: only the explorer and his fire
    const [fx, fy] = [mid + m * 0.19, this.feet - h * 0.004]; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(fx, fy, 0, fx, fy, 90 * u), fl = 0.2 + Math.sin(t * 9) * 0.02 + Math.sin(t * 14.3) * 0.015; g.addColorStop(0, 'rgba(255,170,70,' + fl + ')'); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(fx - 90 * u, fy - 90 * u, 180 * u, 180 * u); c.restore();
    c.save(); c.translate(fx, fy); c.scale(s * 0.8 * far, s * 0.8 * far); drawProp(c, { kind: 'campfire', x: 0, y: 0 }); c.restore();
    for (let i = 0; i < 7; i++) { const k = ((t * 0.16 + i / 7) % 1); c.globalAlpha = 0.24 * Math.sin(k * Math.PI); circ(c, fx + Math.sin(k * 5 + i) * 7 * u + k * 34 * u, fy - 24 * u - k * 120 * u, (4 + k * 12) * u, '#f2f0ff'); } c.globalAlpha = 1;
    const px = mid - m * 0.055, py = this.feet, keep = [P.x, P.y, P.fx, P.fy, P.state, P.moving, P.inv, P.power, P.lantern, P.swim];
    c.save(); c.globalAlpha = 0.38; ell(c, px + 17 * u, py + 5 * u, 24 * u, 6 * u, '#10234a', 0.2); c.globalAlpha = 1; c.translate(px, py); c.scale(s * 1.1, s * 1.1); P.x = P.y = 0; P.fx = 0; P.fy = -1; P.state = 'move'; P.moving = false; P.inv = P.power = 0; P.lantern = false; P.swim = false;
    try { drawPlayer(c); } finally { [P.x, P.y, P.fx, P.fy, P.state, P.moving, P.inv, P.power, P.lantern, P.swim] = keep; c.restore(); }
  },
  leave() { this.on = false; const el = $('title'); el.classList.add('leave'); setTimeout(() => { el.classList.add('hidden'); this.lay = null; $('titleCv').width = $('titleCv').height = 1; }, calmMotion.matches ? 60 : 950); },
};
$('wordmark').innerHTML = wordmarkSVG();
$('title').addEventListener('pointermove', (ev) => { Title.tx = clamp((0.5 - ev.clientX / Math.max(1, Title.w)) * 1.3, -0.65, 0.65); });

// ---------- Screen transition: the picture closes to a circle around the explorer and opens again ----------
const Iris = { k: 0, to: 0 };
fade = function (on) { Iris.to = on ? 1 : 0; };
function drawIris(dt) {
  if (Iris.k !== Iris.to) Iris.k = Iris.to ? Math.min(1, Iris.k + dt / 0.4) : Math.max(0, Iris.k - dt / 0.55);
  if (Iris.k <= 0) return;
  const w = view.width, h = view.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#12123a';
  if (calmMotion.matches || Iris.k >= 1) { ctx.globalAlpha = Iris.k; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; return; }
  const px = clamp((P.x - View.x) * View.s, 0, w), py = clamp((P.y - 14 - View.y) * View.s, 0, h), R = Math.hypot(Math.max(px, w - px), Math.max(py, h - py)), r = R * Math.pow(1 - easeIO(Iris.k), 1.25);
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.arc(px, py, r, 0, TAU, true); ctx.fill();
  ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.arc(px, py, r + 14 * DPR, 0, TAU, true); ctx.fill(); ctx.globalAlpha = 1;
}

// ---------- Effects drawn over the world ----------
const View = { x: 0, y: 0, s: 1 };
let fx = [], ftexts = [];
floatText = function (str, x, y, color = '#fff') {
  const kind = /^\d+(\.\d+)?$/.test(str) ? 'dmg' : /xp$/.test(str) ? 'xp' : 'word';
  if (kind === 'xp') { const old = ftexts.find((f) => f.kind === 'xp' && f.t < 0.5 && dist(f.x, f.y, x, y) < 90); if (old) { old.n += parseInt(str.slice(1), 10) || 0; old.str = '+' + old.n + ' xp'; old.t = 0.02; return; } }
  ftexts.push({ str: String(str), x, y, t: kind === 'xp' ? -0.22 : 0, color, kind, big: kind === 'dmg' && P.power > 0, n: parseInt(String(str).replace('+', ''), 10) || 0, vx: kind === 'dmg' ? rand(-16, 16) : 0, life: kind === 'dmg' ? 0.8 : kind === 'word' && /\s/.test(String(str)) && String(str).length > 9 ? 2.6 : 1.1 }); // a spoken line stays up long enough to read
  if (ftexts.length > 40) ftexts.shift();
};
function star(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
function sparkleFx(x, y, col, n = 6, spread = 16) { for (let i = 0; i < n; i++) fx.push({ k: 'star', x: x + rand(-spread, spread), y: y + rand(-spread, spread * 0.6), t: -i * 0.05, life: 0.5, r: rand(3.5, 7), col: i % 3 ? col : '#fff' }); }
function drawFx(c) {
  for (const f of fx) {
    if (f.t < 0) continue; const k = f.t / f.life;
    if (f.k === 'star') star(c, f.x, f.y - k * 12, f.r * Math.sin(Math.min(1, k) * Math.PI), f.col);
    else if (f.k === 'hit') { // a short bright slash where a blow lands
      c.save(); c.translate(f.x, f.y); c.rotate(f.a); const q = 1 - k, L = f.r * (0.6 + easeOut(k) * 0.7);
      c.globalAlpha = q; c.fillStyle = f.col; for (const [a, l] of [[0, 1], [Math.PI / 2, 0.55]]) { c.save(); c.rotate(a + 0.6); c.beginPath(); c.ellipse(0, 0, L * l, 3.4 * q + 0.4, 0, 0, TAU); c.fill(); c.restore(); } circ(c, 0, 0, 6 * q, '#fff'); c.restore(); c.globalAlpha = 1;
    } else if (f.k === 'get') { const y = f.y - 34 - easeOut(Math.min(1, k * 2)) * 14; c.globalAlpha = clamp((1 - k) * 3, 0, 1); c.save(); c.translate(P.x + f.x, P.y + y); c.scale(1.15, 1.15); drawDrop(c, f.type, 0, 5, 0); c.restore(); c.globalAlpha = 1; }
  }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  for (const f of ftexts) {
    if (f.t < 0) continue; // experience follows the blow instead of covering the number
    const pop = f.t < 0.14 ? 1.65 - easeOut(f.t / 0.14) * 0.65 : 1, size = f.kind === 'dmg' ? (f.big ? 20 : 15) : f.kind === 'xp' ? 11 : 13, life = f.life;
    const y = f.kind === 'dmg' ? f.y - 30 * Math.sin(Math.min(1, f.t / 0.62) * Math.PI * 0.62) : f.y - easeOut(Math.min(1, f.t / life)) * 24;
    c.save(); c.translate(f.x + f.vx * f.t, y); c.scale(pop, pop); c.globalAlpha = clamp((life - f.t) * 5, 0, 1); c.font = '700 ' + size + 'px Fredoka,ui-rounded,system-ui,sans-serif';
    c.strokeStyle = INK; c.lineWidth = size * 0.32; c.strokeText(f.str, 0, 0); c.fillStyle = f.big ? '#ffb02e' : f.kind === 'dmg' ? '#fff' : f.color; c.fillText(f.str, 0, 0); c.restore();
  }
  c.globalAlpha = 1; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
}
const Prompt = { a: 0, tg: null };
function drawPrompt(c) { // what the action button will do, on a small plate above the thing itself
  const tg = Prompt.tg; if (!tg || Prompt.a <= 0.01) return;
  const label = tg.act || Prompt.label || '', ty = tg.y - (tg.kind === 'tower' ? 96 : tg.kind === 'stone' ? 82 : tg.kind === 'glyph' ? 26 : 52) + Math.sin(Game.time * 4) * 1.5 + (1 - Prompt.a) * 6;
  c.save(); c.globalAlpha = Prompt.a; c.font = '600 11px Fredoka,ui-rounded,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const key = !Game.touch, tw = c.measureText(label).width, w = tw + (key ? 33 : 18), h = 21, half = Game.vw / Game.cam.scale / 2, cx = View.x + half, x = clamp(tg.x, cx - half + w / 2 + 6, Math.max(cx - half + w / 2 + 6, cx + half - w / 2 - 6));
  rrect(c, x - w / 2 + 1.5, ty - h / 2 + 2.5, w, h, 7, 'rgba(24,26,78,.3)');
  poly(c, [tg.x - 5, ty + h / 2 - 1, tg.x + 5, ty + h / 2 - 1, tg.x, ty + h / 2 + 5], '#23285e');
  rrect(c, x - w / 2, ty - h / 2, w, h, 7, '#5a62ad'); rrect(c, x - w / 2 + 1, ty - h / 2 + 1, w - 2, h - 2, 6, '#23285e');
  if (key) { rrect(c, x - w / 2 + 4, ty - 6.5, 14, 14, 4, '#c98a1c'); rrect(c, x - w / 2 + 4, ty - 7, 14, 12.5, 4, GOLD); c.fillStyle = INK; c.fillText('E', x - w / 2 + 11, ty - 0.3); }
  c.fillStyle = CREAM; c.fillText(label, x + (key ? 8.5 : 0), ty + 0.5); c.restore();
}

{ const base = drawLight; drawLight = function (x0, y0, s) {
  base(x0, y0, s); View.x = x0; View.y = y0; View.s = s;
  if (Game.mode !== 'play') return;
  ctx.setTransform(s, 0, 0, s, Math.round(-x0 * s), Math.round(-y0 * s)); ctx.globalAlpha = 1;
  drawFx(ctx); if (!uiBusy()) drawPrompt(ctx);
}; }

{ const base = render; render = function (dt) {
  if (Game.mode !== 'play') return Title.draw(dt);
  // Shake swings smoothly and dies away, where the plain version jumped to a random spot every frame.
  const amp = Math.min(9, Game.shake) * (calmMotion.matches ? 0.15 : 0.55), cx = Game.cam.x, cy = Game.cam.y, sh = Game.shake, t = Game.time, tg = uiBusy() || Game.cine ? null : Game.target;
  if (amp > 0.05) { Game.cam.x += Math.sin(t * 71) * amp; Game.cam.y += Math.cos(t * 58 + 1) * amp * 0.8; }
  if (tg) Prompt.tg = tg;
  Prompt.a = clamp(Prompt.a + (tg ? dt : -dt) / 0.12, 0, 1);
  const hold = Game.target; Game.shake = 0; Game.target = null;
  try { base(dt); } finally { Game.cam.x = cx; Game.cam.y = cy; Game.shake = sh; Game.target = hold; }
  drawIris(dt);
}; }

const Foot = { d: 0, x: 0, y: 0, side: 1, state: '' };
function footsteps() {
  const moved = dist(P.x, P.y, Foot.x, Foot.y); Foot.x = P.x; Foot.y = P.y;
  if (P.state === 'dodge' && Foot.state !== 'dodge') for (let i = 0; i < 6; i++) dust(P.x + rand(-7, 7), P.y + rand(-2, 3), 1.5);
  Foot.state = P.state;
  if (moved > 40 || !P.moving || P.state === 'dodge') return;
  Foot.d += moved; if (Foot.d < 27) return;
  Foot.d = 0; Foot.side *= -1; dust(P.x + Foot.side * 4, P.y + 1, 1); sfx('step', groundAtPx(P.x, P.y) === G.SHALLOW || P.swim ? 1 : 0);
}
function dust(x, y, k) {
  const g = groundAtPx(x, y), wet = g === G.SHALLOW || g === G.DEEP || g === G.TIDE;
  const col = wet ? 'rgba(235,250,255,.85)' : g === G.SNOW ? 'rgba(255,255,255,.9)' : g === G.SAND || g === G.PATH || g === G.CAMP ? 'rgba(247,228,180,.75)' : g === G.GRASS || g === G.FOREST || g === G.MARSH ? 'rgba(214,232,160,.5)' : 'rgba(205,205,230,.4)';
  for (let i = 0; i < 2; i++) parts.push({ x, y, vx: rand(-16, 16) * k, vy: wet ? rand(-46, -24) : rand(-13, -4), life: rand(0.22, 0.36), max: 0.36, color: col, size: rand(1.4, wet ? 2 : 2.9) * k });
}
{ const base = updateFx; updateFx = function (dt) {
  base(dt); if (Game.mode !== 'play') return;
  for (const f of fx) f.t += dt; fx = fx.filter((f) => f.t < f.life);
  for (const f of ftexts) f.t += dt; ftexts = ftexts.filter((f) => f.t < f.life);
  if (!Game.cine && Game.dead <= 0) footsteps();
}; }
{ const base = damageCreature; damageCreature = function (c, dmg, dx, dy) {
  const hp = c.hp, r = base.apply(this, arguments);
  if (c.hp < hp) fx.push({ k: 'hit', x: c.x - (dx || 0) * 3, y: c.y - 8, a: Math.atan2(dy || 0, dx || 1), t: 0, life: 0.17, r: 15 + Math.min(14, c.r * 0.6), col: dmg > S.p.atk ? '#ffd65c' : '#fffbe6' });
  return r;
}; }
{ const base = addItem; addItem = function (type, n, quiet) {
  base(type, n, quiet);
  if (n > 0 && Game.mode === 'play' && !Panel.open) { sparkleFx(P.x, P.y - 22, (ITEMS[type] && ITEMS[type].color) || GOLD, 4); if (!quiet) { fx = fx.filter((f) => f.k !== 'get'); fx.push({ k: 'get', type, x: 0, y: 0, t: 0, life: 0.75 }); } }
}; }

// ---------- Finds: a card for what the explorer is holding up ----------
{ const base = itemGet; itemGet = function (title, desc, icon) {
  const show = banner; let mine = null; // the find gets its own card in place of an area title
  banner = function (a, b, ms) { mine = [a, b, ms]; };
  try { base(title, desc, icon); } finally { banner = show; }
  if (mine) findCard(mine[0], mine[1], icon, mine[2] || 2600);
  sparkleFx(P.x, P.y - 40, GOLD, 12, 26);
}; }

// ---------- Save mark ----------
let savedAt = -99, savedT = 0;
{ const base = saveState; saveState = function () {
  base();
  if (!S || Game.mode !== 'play' || Game.time - savedAt < 12) return;
  try { if (!(localStorage.getItem(SAVE_KEY) || '').includes('"lastSeen":' + S.lastSeen)) return; } catch (e) { return; } // only say it saved when it did
  savedAt = Game.time; const el = $('saved'); el.classList.add('show'); clearTimeout(savedT); savedT = setTimeout(() => el.classList.remove('show'), 1500);
}; }

// ---------- Journal map: soft mist over the unexplored land in place of dark squares ----------
{ const base = buildMapBase; buildMapBase = function () {
  base();
  const c = mapBase.getContext('2d'), w = mapBase.width, h = mapBase.height, rows = OVER_H / EXP_CELL;
  const small = document.createElement('canvas'); small.width = MAP_W; small.height = OVER_H; small.getContext('2d').drawImage(mapBase, 0, 0, MAP_W, OVER_H);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalAlpha = 0.55; c.drawImage(small, 0, 0, w, h); c.globalAlpha = 1;
  const m = document.createElement('canvas'); m.width = EXP_W; m.height = Math.floor(rows); const mc = m.getContext('2d'), im = mc.createImageData(m.width, m.height), seen = Fog.real || explored;
  for (let i = 0; i < m.width * m.height; i++) im.data[i * 4 + 3] = seen[i] ? 0 : 255;
  mc.putImageData(im, 0, 0);
  const F = document.createElement('canvas'); F.width = w; F.height = h; const f = F.getContext('2d'); f.imageSmoothingQuality = 'high'; f.drawImage(m, 0, 0, w, h);
  f.globalCompositeOperation = 'source-in'; f.fillStyle = '#2a3070'; f.fillRect(0, 0, w, h);
  f.globalCompositeOperation = 'source-atop'; const R = mulberry(12); // drifting banks of mist, lit from the upper left
  for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 24 + R() * 46; f.globalAlpha = 0.3; ell(f, x + 5, y + 5, r * 1.7, r * 0.6, '#1f2459'); f.globalAlpha = 0.35; ell(f, x, y, r * 1.6, r * 0.5, '#353c85'); }
  c.drawImage(F, 0, 0);
}; }
const Fog = { real: null };
{ const base = drawMap; drawMap = function (cv) {
  Fog.real = explored; try { explored = new Uint8Array(Fog.real.length).fill(1); base(cv); } finally { explored = Fog.real; Fog.real = null; }
}; }

// ---------- Pictures for the bag that the world art does not have ----------
{ const base = drawIcon; drawIcon = function (c, kind, x, y, s = 1) {
  if (!['shovel', 'bow', 'tonic', 'armor'].includes(kind)) return base(c, kind, x, y, s);
  c.save(); c.translate(x, y); c.scale(s, s);
  if (kind === 'shovel') { c.rotate(0.7); line(c, 0, -10, 0, 2, '#5b3a29', 3.4); line(c, -0.5, -10, -0.5, 2, '#b07a48', 1.8); line(c, -3, -10.5, 3, -10.5, '#7a4a3c', 2.8); poly(c, [-4.5, 0, 4.5, 0, 4, 7, 0, 11.5, -4, 7], '#6d7597'); poly(c, [-4.5, 0, 0, 0, 0, 11.5, -4, 7], '#c9cfe4'); poly(c, [-4.5, 0, 4.5, 0, 4.4, 1.6, -4.4, 1.6], '#eef1fa'); }
  else if (kind === 'bow') { c.strokeStyle = '#e8ecfa'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-6, -9); c.lineTo(-6, 9); c.stroke(); c.lineCap = 'round'; c.strokeStyle = '#5b3a29'; c.lineWidth = 3.6; c.beginPath(); c.moveTo(-6, -10); c.quadraticCurveTo(9, -5, 3, 0); c.quadraticCurveTo(9, 5, -6, 10); c.stroke(); c.strokeStyle = '#c98d4e'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-6, -10.4); c.quadraticCurveTo(8.4, -5.4, 2.6, -0.4); c.quadraticCurveTo(8.4, 4.6, -6, 9.6); c.stroke(); line(c, -9, 0, 8, 0, '#c9a96a', 1.5); poly(c, [7, -2.8, 12, 0, 7, 2.8], '#dfe5f4'); poly(c, [-10, -2.4, -6.5, 0, -10, 2.4, -8.6, 0], '#ff5468'); }
  else if (kind === 'tonic') { rrect(c, -2.6, -11, 5.2, 3.4, 1, '#a9744a'); poly(c, [-2.2, -8, 2.2, -8, 2.2, -3, 7.4, 6, 5.4, 10, -5.4, 10, -7.4, 6, -2.2, -3], '#aebfe6'); poly(c, [-3.8, 0.5, 3.8, 0.5, 6.4, 6, 4.800, 9, -4.800, 9, -6.4, 6], '#c92e57'); poly(c, [-3.8, 0.5, 1, 0.5, 0, 9, -4.800, 9, -6.4, 6], '#ff5468'); ell(c, 0, 0.5, 3.8, 1, '#ff9aa8'); line(c, -4.2, 3.500, -5.3, 6, '#ffe3e6', 1.2); }
  else { poly(c, [-9, -8, -3.500, -10, 0, -7.5, 3.500, -10, 9, -8, 7, 1, 7, 10, -7, 10, -7, 1], '#5d3a4a'); poly(c, [-9, -8, -3.500, -10, 0, -7.5, 0, 10, -7, 10, -7, 1], '#b9764c'); poly(c, [-9, -8, -3.500, -10, -3, -8, -6.500, -1, -7, 1], '#e2a86c'); line(c, 0, -7, 0, 10, '#3f2a3a', 1); for (const q of [-3, 1, 5]) circ(c, 2, q, 0.9, '#ffd75e'); rrect(c, -7, 4.500, 14, 2.2, 0.8, '#3f2a3a'); }
  c.restore();
}; }
{ const base = drawDrop; drawDrop = function (c, type, x, y, t) {
  if (type !== 'arrows') return base(c, type, x, y, t);
  shadow(c, x, y, 5, 2, 0.2); const by = y - 6 - Math.abs(Math.sin(t * 4)) * 3; for (const d of [-2.5, 2.5]) { c.save(); c.translate(x + d, by); c.rotate(0.5 + d * 0.05); line(c, 0, 6, 0, -4, '#c9a96a', 1.5); poly(c, [-2.2, -4, 0, -8.500, 2.2, -4], '#dfe5f4'); poly(c, [-2, 7, 0, 4, 2, 7, 0, 6], '#ff5468'); c.restore(); }
}; }
