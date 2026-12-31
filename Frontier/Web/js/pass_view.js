/* Hollow Pass sits just under the south edge of the main map, so from its shrine you could see the coast and the sea above the cliffs.
   While the explorer is in the pass, everything north of it is drawn as more of the same bare clifftop, and nothing that lives up there shows:
   the canyon is alone in the rock. Loaded after every other chunk painter and before main.js. */
const PV = { x0: 150, x1: 165, y0: 118, y1: 197, north: 96, alt: new Map(), on() { return !!S && Game.mode === 'play' && P.x >= PV.x0 * TILE && P.x < (PV.x1 + 1) * TILE && P.y >= PV.y0 * TILE && P.y < (PV.y1 + 1) * TILE; } };
{
  const gc = getChunk; getChunk = function (cx, cy) {
    if (!PV.on() || cy * CH >= PV.y0 || (cy + 1) * CH <= PV.north) return gc(cx, cy);
    const key = cx + ',' + cy; let cv = PV.alt.get(key); if (cv) return cv;
    // paint this piece again with the land above the pass swapped for clifftop, then put the real land and its real picture back
    const arrs = [W.ground, W.biome, W.obj, W.lv, W.face, W.step].filter(Boolean), ref = ti(151, 125), X0 = Math.max(0, cx * CH - 2), X1 = Math.min(MAP_W - 1, (cx + 1) * CH + 1), Y0 = Math.max(0, cy * CH - 2), Y1 = PV.y0 - 1, keep = [];
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const i = ti(x, y); keep.push(arrs.map((a) => a[i])); arrs.forEach((a) => { a[i] = a[ref]; }); }
    const real = chunks.get(key); chunks.delete(key);
    try { cv = gc(cx, cy); } finally {
      let n = 0; for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const i = ti(x, y), k = keep[n++]; arrs.forEach((a, j) => { a[i] = k[j]; }); }
      chunks.delete(key); if (real) chunks.set(key, real);
    }
    PV.alt.set(key, cv); return cv;
  };
  const vt = veilTile; veilTile = function (x, y) { return y < PV.y0 && PV.on() ? 0 : vt(x, y); }; // trees, creatures, loot and lights up there stay out of sight
}
