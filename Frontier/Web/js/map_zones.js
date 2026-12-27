/* The Journal map grows as you travel: the Sky Islands are attached above the main map and Windcut Canyon down its west side,
   each drawn only where you have walked. Loaded after every other map code and before main.js. */
const MZ = {
  CELL: 6, // tiles per square of "have I been here"
  zones: [
    { id: 'sky', name: 'The Sky Islands', x0: 0, y0: 536, x1: 176, y1: 680, air: '#6f93d8', fog: ['#5878c4', '#5b7cc8'] },
    { id: 'wc', name: 'Windcut Canyon', x0: 153, y0: 263, x1: 175, y1: 419, air: '#3b2a26', fog: ['#2a1f1d', '#2e2220'] },
  ],
  at(px, py) { const x = px / TILE, y = py / TILE; return MZ.zones.find((z) => x >= z.x0 && x < z.x1 && y >= z.y0 && y < z.y1) || null; },
  seen(z) { const m = S.zmap || (S.zmap = {}); return m[z.id] || (m[z.id] = []); },
  cellOf(z, x, y) { return Math.floor((y - z.y0) / MZ.CELL) * 64 + Math.floor((x - z.x0) / MZ.CELL); },
  col(x, y) {
    const i = ti(x, y), g = W.ground[i], o = W.obj[i], b = W.biome[i];
    if (g === G.VOID) return null;
    if (y >= 263 && y < 419 && x >= 153 && !TREE_O(o)) { if (g === G.DEEP || g === G.SHALLOW) return PAL.shallow; return g === G.CLIFF || g === G.ROCK || o === O.WALL || o === O.ROCK ? '#8a4a34' : g === G.GRASS && y < 300 ? '#8fbf6a' : '#dfae74'; } // the canyon is red rock until the green bowl at its head
    if (TREE_O(o)) return b === B.SKY ? '#3f9a6a' : '#5f9a52';
    if (o === O.WALL || o === O.ROCK) return '#77828f';
    if (g === G.CLOUD) return '#f4f7ff'; if (g === G.STONE) return '#c9cde6'; if (g === G.CLIFF || g === G.ROCK) return b === B.SAND ? '#b5714a' : PAL.cliff;
    if (g === G.DEEP) return PAL.deep; if (g === G.SHALLOW) return PAL.shallow; if (g === G.CHASM) return PAL.chasm; if (g === G.PATH) return '#e2c78e';
    return (PAL.land[b] || PAL.land[0])[0];
  },
};
{ // remember where he has been
  const us = updateSystems; updateSystems = function (dt) {
    us(dt); if (!S || Game.mode !== 'play') return; const z = MZ.at(P.x, P.y); if (!z) return;
    const s = MZ.seen(z), x = P.x / TILE, y = P.y / TILE;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cx = x + dx * MZ.CELL, cy = y + dy * MZ.CELL; if (cx < z.x0 || cx >= z.x1 || cy < z.y0 || cy >= z.y1) continue; const k = MZ.cellOf(z, cx, cy); if (!s.includes(k)) s.push(k); }
  };
}
{
  const dm = drawMap; drawMap = function (cv) {
    const here = MZ.at(P.x, P.y), cave = S.cave;
    if (here) S.cave = null; // the old code would pin him to the door he came in by; he is drawn in the new section below
    try { dm(cv); } finally { S.cave = cave; }
    cv.dataset.ext = '';
    if (cv.width !== MAP_W * MAP_PX || cv.height !== OVER_H * MAP_PX) return; // a dungeon plan
    const show = MZ.zones.filter((z) => MZ.seen(z).length); if (!show.length) return;
    const sky = show.find((z) => z.id === 'sky'), wc = show.find((z) => z.id === 'wc'), PX = MAP_PX, GAP = 12;
    const left = wc ? (wc.x1 - wc.x0) * PX + GAP : 0, wcH = wc ? (wc.y1 - wc.y0) * PX : 0, skyH = sky ? (sky.y1 - sky.y0) * PX + GAP : 0;
    const top = Math.max(skyH, wcH - OVER_H * PX), keep = document.createElement('canvas'); keep.width = cv.width; keep.height = cv.height; keep.getContext('2d').drawImage(cv, 0, 0);
    cv.width = left + MAP_W * PX; cv.height = top + OVER_H * PX; const c = cv.getContext('2d');
    c.fillStyle = '#152c38'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(keep, left, top);
    const org = { sky: [left, top - skyH], wc: [0, cv.height - wcH] };
    c.font = '600 11px Fredoka,system-ui,sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round';
    const label = (txt, x, y, col) => { c.strokeStyle = 'rgba(15,31,41,.9)'; c.lineWidth = 3; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y); };
    for (const z of show) {
      const [ox, oy] = org[z.id], s = MZ.seen(z), w = (z.x1 - z.x0) * PX, h = (z.y1 - z.y0) * PX, cell = MZ.CELL * PX;
      c.save(); c.beginPath(); c.rect(ox, oy, w, h); c.clip(); c.fillStyle = z.air; c.fillRect(ox, oy, w, h);
      for (let y = z.y0; y < z.y1; y++) for (let x = z.x0; x < z.x1; x++) { if (!inMap(x, y)) continue; const col = MZ.col(x, y); if (col) { c.fillStyle = col; c.fillRect(ox + (x - z.x0) * PX, oy + (y - z.y0) * PX, PX, PX); } }
      for (let cy = 0; cy * MZ.CELL < z.y1 - z.y0; cy++) for (let cx = 0; cx * MZ.CELL < z.x1 - z.x0; cx++) if (!s.includes(cy * 64 + cx)) { c.fillStyle = z.fog[(cx + cy) % 2]; c.fillRect(ox + cx * cell, oy + cy * cell, cell, cell); }
      c.restore(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.strokeRect(ox + 1, oy + 1, w - 2, h - 2);
      LANDMARKS.forEach((l) => { if (!S.found[l.id] || l.x < z.x0 || l.x >= z.x1 || l.y < z.y0 || l.y >= z.y1) return; const x = ox + (l.x - z.x0) * PX, y = oy + (l.y - z.y0) * PX; circ(c, x, y, 5, PAL.ink); circ(c, x, y, 3.5, '#fff'); label(l.name, clamp(x, ox + 46, ox + w - 46), y - 8, '#fff'); });
      c.save(); if (z.id === 'wc') { c.translate(ox + 13, oy + h / 2); c.rotate(-Math.PI / 2); label(z.name, 0, 0, PAL.gold); } else label(z.name, ox + w / 2, oy + 16, PAL.gold); c.restore();
    }
    // how the pieces join: the stair on the mountain to the arrival island, the crag to the canyon mouth
    c.setLineDash([4, 5]); c.strokeStyle = 'rgba(255,226,122,.75)'; c.lineWidth = 2;
    if (sky && typeof SKY_AT !== 'undefined') { c.beginPath(); c.moveTo(left + 124.5 * PX, top + 15.4 * PX); c.lineTo(org.sky[0] + (SKY_AT.arrive[0] - sky.x0) * PX, org.sky[1] + (SKY_AT.arrive[1] - sky.y0) * PX); c.stroke(); }
    if (wc && typeof WC !== 'undefined' && WC.crag && WC.start) { c.beginPath(); c.moveTo(left + WC.crag[0] * PX, top + WC.crag[1] * PX); c.lineTo(org.wc[0] + (WC.start[0] - wc.x0) * PX, org.wc[1] + (WC.start[1] - wc.y0) * PX); c.stroke(); }
    c.setLineDash([]);
    let mx, my; if (here && org[here.id]) { mx = org[here.id][0] + (P.x / TILE - here.x0) * PX; my = org[here.id][1] + (P.y / TILE - here.y0) * PX;
      c.save(); c.translate(mx, my); c.rotate(Math.atan2(P.fy, P.fx) + Math.PI / 2); poly(c, [0, -8, 6, 7, 0, 3, -6, 7], PAL.ink); poly(c, [0, -6, 4, 5, 0, 2, -4, 5], '#e8503a'); c.restore(); }
    else { const q = P.y > OVER_H * TILE && CAVES.concat(ZONES).find((r) => r.id === S.cave); mx = left + (q ? q.mouth[0] : P.x / TILE) * PX; my = top + (q ? q.mouth[1] : P.y / TILE) * PX; }
    cv.dataset.ext = mx + ',' + my;
  };
  const sz = setMapZoom; setMapZoom = function (near) {
    const cv = $('mapCanvas'), ext = cv && cv.dataset.ext; if (!ext) return sz(near);
    if (near === null) near = Panel.near !== false; // a grown map is still the world map, not a dungeon plan
    sz(near); if (!near) return;
    const wrap = $('mapWrap'), [mx, my] = ext.split(',').map(Number), k = cv.offsetWidth / cv.width; wrap.scrollLeft = mx * k - wrap.clientWidth / 2; wrap.scrollTop = my * k - wrap.clientHeight / 2;
  };
}
