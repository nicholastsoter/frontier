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

/* The tide and the creatures of the coast. The flooded flats stop the explorer, but they used to stop the drowned crew too, so a skeleton
   that was standing on the sand when the tide came in sat stuck and shaking in the water. Creatures now wade: they walk through the
   shallows to the shore, drawn waist-deep with a ring of water round them. */
{
  const mb = moveBody; moveBody = function (e, dx, dy, r, fly) { if (e === P) return mb(e, dx, dy, r, fly); W.wade = true; try { return mb(e, dx, dy, r, fly); } finally { W.wade = false; } };
  const rb = resolveBody; resolveBody = function (e, r, fly) { if (e === P || W.wade) return rb(e, r, fly); W.wade = true; try { return rb(e, r, fly); } finally { W.wade = false; } };
  // the drowned crew do not stand about in the sea: one caught in the water keeps walking until it is on dry sand
  const uc = updateCreatures; updateCreatures = function (dt) {
    uc(dt);
    for (const c of creatures) { const d = CREATURES[c.type]; if (c.dead || !d || d.look !== 'skel' || c.y > OVER_H * TILE || c.stun > 0) continue;
      const tx = Math.floor(c.x / TILE), ty = Math.floor(c.y / TILE); if (!inMap(tx, ty) || W.ground[ti(tx, ty)] !== G.TIDE || tideOver(tx, ty) <= 0.03) continue;
      const near = dist(c.x, c.y, P.x, P.y) < 420, gx = near ? P.x : c.hx, gy = near ? P.y : c.hy, l = Math.hypot(gx - c.x, gy - c.y); if (l < 24) continue;
      const ux = (gx - c.x) / l, uy = (gy - c.y) / l; moveBody(c, ux * 58 * dt, uy * 58 * dt, c.r); c.dx = ux; c.dy = uy; c.moving = true; }
  };
  const dc = drawCreature; drawCreature = function (c, e) {
    const d = CREATURES[e.type]; if (!d || d.fly || e.y > OVER_H * TILE || e.dead) return dc(c, e);
    const tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE); if (!inMap(tx, ty) || W.ground[ti(tx, ty)] !== G.TIDE) return dc(c, e);
    const wet = tideOver(tx, ty); if (wet <= 0.03) return dc(c, e);
    const r = e.r || 12, sink = Math.min(r * 0.9, 4 + wet * 26), t = Game.time;
    c.save(); c.beginPath(); c.rect(e.x - r * 4, e.y - r * 7, r * 8, r * 7); c.clip(); c.translate(0, sink); try { dc(c, e); } finally { c.restore(); }
    c.save(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(e.x, e.y - 0.5, r * 0.95, r * 0.32, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,' + (0.18 + 0.12 * Math.sin(t * 3 + e.x)) + ')'; c.beginPath(); c.ellipse(e.x, e.y, r * 1.4, r * 0.46, 0, 0, TAU); c.stroke(); c.restore();
  };
}
