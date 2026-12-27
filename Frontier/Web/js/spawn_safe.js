'use strict';
/* spawn_safe.js: nothing appears where it could not be standing.
   A land creature asked for on water, in the empty sky, on a cliff face or inside a tree is moved to the nearest
   ground it could really stand on. Water creatures stay in water, fliers only need something under them.
   Dungeons place their own creatures and are left alone, and so are bosses. */
const SPAWN_SAFE = { reach: 7, aquatic: null };
function spawnAquatic() { // a kind is a water creature if the world itself mostly puts it in water
  const n = {}, w = {};
  for (const s of W.spawns || []) { const g = W.ground[ti(Math.floor(s.x / TILE), Math.floor(s.y / TILE))]; n[s.type] = (n[s.type] || 0) + 1; if (g === G.SHALLOW || g === G.DEEP) w[s.type] = (w[s.type] || 0) + 1; }
  const a = {}; for (const k in n) if ((w[k] || 0) * 2 >= n[k]) a[k] = 1; return a;
}
function spawnSpot(type, x, y) {
  const D = CREATURES[type]; if (!D || D.boss || !W.ground || y >= 262 * TILE) return [x, y];
  if (!SPAWN_SAFE.aquatic || SPAWN_SAFE.w !== W.ground) { SPAWN_SAFE.aquatic = spawnAquatic(); SPAWN_SAFE.w = W.ground; }
  if (SPAWN_SAFE.aquatic[type]) return [x, y];
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), zone = (ty >= OVER_H);
  const good = (ax, ay) => {
    if (!inMap(ax, ay) || (ay >= OVER_H) !== zone) return false;
    const i = ti(ax, ay), g = W.ground[i];
    if (g === G.VOID) return false;
    if (D.fly) return true;
    if (g === G.SHALLOW || g === G.DEEP || !walkable(ax, ay)) return false;
    if (W.face && W.face[i]) return false;
    return true;
  };
  if (good(tx, ty)) return [x, y];
  for (let r = 1; r <= SPAWN_SAFE.reach; r++) { let best = null, bd = 1e9; // the nearest good tile on this ring
    for (let ay = ty - r; ay <= ty + r; ay++) for (let ax = tx - r; ax <= tx + r; ax++) {
      if (Math.max(Math.abs(ax - tx), Math.abs(ay - ty)) !== r || !good(ax, ay)) continue;
      const d = (ax - tx) * (ax - tx) + (ay - ty) * (ay - ty); if (d < bd) { bd = d; best = [ax, ay]; } }
    if (best) return [(best[0] + 0.5) * TILE, (best[1] + 0.5) * TILE];
  }
  return [x, y];
}
{ const mk = makeCreature; makeCreature = function (type, x, y, rare) { const q = spawnSpot(type, x, y); const c = mk(type, q[0], q[1], rare); if (c && (q[0] !== x || q[1] !== y)) { c.hx = q[0]; c.hy = q[1]; } return c; }; }

/* Loot lands where you can pick it up. A drop that would come to rest on deep water, open sky, a chasm or a cliff
   is put on the nearest ground you can walk to; if there is none within a few steps it is simply lost. */
{ const sd = spawnDrop; spawnDrop = function (type, x, y) {
  const n = drops.length, r = sd(type, x, y), d = drops[n]; if (!d || d.y >= 262 * TILE) return r;
  const ok = (px, py) => { const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE); return inMap(tx, ty) && walkable(tx, ty) && !(W.face && W.face[ti(tx, ty)]); };
  if (ok(d.x, d.y)) { if (!ok(d.x + d.vx * 0.26, d.y + d.vy * 0.26)) d.vx = d.vy = 0; return r; } // it would have slid off: let it lie where it fell
  const tx = Math.floor(d.x / TILE), ty = Math.floor(d.y / TILE); let best = null, bd = 1e9;
  for (let ay = ty - 3; ay <= ty + 3; ay++) for (let ax = tx - 3; ax <= tx + 3; ax++) {
    const px = (ax + 0.5) * TILE, py = (ay + 0.5) * TILE; if (!ok(px, py)) continue;
    const q = Math.hypot(px - d.x, py - d.y) + Math.hypot(px - P.x, py - P.y) * 0.25; if (q < bd) { bd = q; best = [px, py]; } }
  if (best) { d.x = best[0]; d.y = best[1]; d.vx = d.vy = 0; } else drops.splice(n, 1);
  return r;
}; }
