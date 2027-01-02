/* Smoother play on phones and laptops. Three things, none of which change what the game looks like:
   1. Ground is painted a little ahead of where you are walking, one piece per frame, so stepping into new country does not stall the game
      while two or three pieces are painted at once.
   2. The pieces of ground used least recently are the ones thrown away, never the ones under your feet.
   3. (in main.js and render.js) Picture sharpness is only lowered when the device is really struggling, and a very large window starts a little softer.
   Loaded after every other ground painter and before main.js. */
const Ahead = { painted: 0, last: 0, on: true };
{
  const gc = getChunk; getChunk = function (cx, cy) {
    const key = cx + ',' + cy, had = chunks.get(key);
    if (had) { chunks.delete(key); chunks.set(key, had); return gc(cx, cy); } // used just now: back of the queue
    Ahead.painted++; return gc(cx, cy);
  };
  const rn = render; render = function (dt) {
    const before = Ahead.painted; rn(dt);
    if (!Ahead.on || Game.mode !== 'play' || Ahead.painted !== before || uiBusy()) return; // this frame already paid for new ground
    const cam = Game.cam, cs = CH * TILE, vw = Game.vw / cam.scale, vh = Game.vh / cam.scale, m = cs * 0.75;
    const mh = (P.y < OVER_H * TILE ? OVER_H : MAP_H) * TILE, mw = MAP_W * TILE;
    const x0 = Math.max(0, cam.x - vw / 2 - m), x1 = Math.min(mw - 1, cam.x + vw / 2 + m), y0 = Math.max(0, cam.y - vh / 2 - m), y1 = Math.min(mh - 1, cam.y + vh / 2 + m);
    const ax = P.x + P.fx * (P.moving ? 260 : 0), ay = P.y + P.fy * (P.moving ? 260 : 0); let best = null, bd = 1e18; // what he is walking toward comes first
    for (let gy = Math.floor(y0 / cs); gy <= Math.floor(y1 / cs); gy++) for (let gx = Math.floor(x0 / cs); gx <= Math.floor(x1 / cs); gx++) {
      if (chunks.has(gx + ',' + gy)) continue; const dx = (gx + 0.5) * cs - ax, dy = (gy + 0.5) * cs - ay, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [gx, gy]; }
    }
    if (best) { try { getChunk(best[0], best[1]); } catch (e) { Ahead.on = false; } Ahead.last = Game.time; }
  };
}
