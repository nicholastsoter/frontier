'use strict';
/* borders.js: keeps the worlds apart. Only the world you are standing in is drawn; whatever lies past
   its border is covered by a painted backdrop (style_bg.js) fading into mist. Crossing at a bridge, gate or boardwalk
   fades from one world to the other. To change what a world can see, edit its `sees` boxes. */

// sees: tile boxes [x0, y0, x1, y1] (inclusive) drawn while you stand there. exits: where a road runs on into the mist.
const REGIONS = {
  home: { sees: [[0, 6, 97, 72]], exits: [[98, 66], [31, 73], [42, 6]] },
  // the Overlook is a viewpoint, so this one looks down over the forest on purpose
  ridge: { sees: [[0, 0, 97, 72], [93, 0, 137, 60]], exits: [] },
  mount: { sees: [[93, 0, 137, 60], [0, 0, 97, 8]], exits: [] },
  swamp: { sees: [[93, 61, 137, 90]], exits: [[93, 66], [138, 77.5]] },
  desert: { sees: [[0, 70, 97, OVER_H - 1], [93, 91, 137, OVER_H - 1]], exits: [[31, 70]] },
  coast: { sees: [[133, 0, MAP_W - 1, OVER_H - 1]], exits: [[133, 77.5]] },
};
/** Which surface world a point is in, or null for caves and the other places below the overworld. */
function regionAt(px, py) {
  const x = px / TILE, y = py / TILE;
  if (y >= OVER_H) return null;
  if (x >= 135.5) return 'coast';
  if (x >= 95.5) return y < 61 ? 'mount' : y < 91 ? 'swamp' : 'desert';
  return y < 8 ? 'ridge' : y < 71.5 ? 'home' : 'desert';
}
const regionSees = (r, x, y) => !r || REGIONS[r].sees.some((b) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);
const regionSeesPx = (r, px, py) => regionSees(r, Math.floor(px / TILE), Math.floor(py / TILE));

const Veil = { from: null, to: null, k: 1, x: 0, y: 0, chunks: new Map() };
function updateVeil(dt) {
  const at = Game.mode !== 'play' ? { x: (CAMP.x + 0.5) * TILE, y: CAMP.y * TILE } : Game.cine && Game.cine.x ? Game.cine : P;
  const r = regionAt(at.x, at.y), jump = dist(at.x, at.y, Veil.x, Veil.y) > 200; // doors, respawns and loads switch at once
  Veil.x = at.x; Veil.y = at.y;
  if (r !== Veil.to) { Veil.from = Veil.to; Veil.to = r; Veil.k = 0; }
  Veil.k = jump || !Veil.from || !Veil.to ? 1 : Math.min(1, Veil.k + dt / 0.8);
}
/** 0 = hidden by the mist, 1 = fully visible. */
function veilTile(x, y) {
  const k = Veil.k, b = regionSees(Veil.to, x, y);
  if (k >= 1) return b ? 1 : 0;
  const a = regionSees(Veil.from, x, y);
  return k < 0.5 ? (a ? (b ? 1 : 1 - k * 2) : 0) : (b ? (a ? 1 : k * 2 - 1) : 0);
}
const veiled = (px, py) => veilTile(Math.floor(px / TILE), Math.floor(py / TILE)) < 0.5;
/** Creatures in a world you cannot see must not see, chase or shoot you either. */
const worldApart = (c) => !regionSeesPx(regionAt(P.x, P.y), c.x, c.y);

/** One piece of a world's backdrop (style_bg.js paints it), or null where there is only open land.
    With a time budget (in ms) it may come back unfinished (done: false) and is carried on with next time. */
function veilPiece(r, cx, cy, budget) {
  const key = r + cx + ',' + cy, had = Veil.chunks.get(key);
  let q = had;
  if (q === undefined) {
    q = null;
    if (bdHas(r, cx, cy)) {
      const cv = document.createElement('canvas'); cv.width = cv.height = CH * TILE * CH_RES;
      let full = true; for (let y = cy * CH; y < (cy + 1) * CH && full; y++) for (let x = cx * CH; x < (cx + 1) * CH; x++) if (!bdIn(r, x, y)) { full = false; break; }
      const c = cv.getContext('2d', { alpha: !full }); // no see-through parts: quicker to draw
      c.scale(CH_RES, CH_RES); c.translate(-cx * CH * TILE, -cy * CH * TILE);
      q = { cv, job: bdPaint(c, r, cx, cy), done: false };
    }
  }
  if (q && !q.done) { const t = performance.now(); while (!(q.done = q.job.next().done)) if (budget && performance.now() - t > budget) break; if (q.done) q.job = null; }
  if (had !== undefined) Veil.chunks.delete(key); // the piece used last goes to the back of the queue
  Veil.chunks.set(key, q);
  if (Veil.chunks.size > 110) for (const [k, v] of Veil.chunks) { if (Veil.chunks.size <= 80) break; if (!v) Veil.chunks.delete(k); }
  if (q && had === undefined) { let n = 0; for (const v of Veil.chunks.values()) if (v) n++; if (n > 48) for (const [k, v] of Veil.chunks) if (v) { Veil.chunks.delete(k); break; } }
  return q;
}
const VEIL_MIST = { mount: '#b7cde8', home: '#a9c4cf', ridge: '#c3d1e6', swamp: '#93b0b4', desert: '#c9b7a6', coast: '#b4cfdf' };
/** After a door or a load nothing is painted yet: mist covers what is missing for a moment, so the game never freezes. */
function veilWait(c, r, cx, cy) {
  c.fillStyle = VEIL_MIST[r];
  for (let y = cy * CH; y < (cy + 1) * CH; y++) for (let x = cx * CH; x < (cx + 1) * CH; x++) if (bdIn(r, x, y)) c.fillRect(x * TILE - 0.3, y * TILE - 0.3, TILE + 0.6, TILE + 0.6);
}
const veilChunk = (r, cx, cy) => { const q = veilPiece(r, cx, cy, 0); return q && q.cv; };
/** Paints what is about to come into view a few milliseconds at a time, so walking never stutters. */
const VEIL_WAYS = [[97, 65.5], [31, 71.5], [42, 8], [135.5, 77.5], [95.5, 3.5], [95.5, 101]]; // where one world is left for the next
function veilAhead(x0, y0, x1, y1) {
  if (!Veil.to || Veil.k < 1) return;
  const cs = CH * TILE, try_ = (r, m) => {
    for (let gy = Math.max(0, Math.floor((y0 - m) / cs)); gy <= Math.min((OVER_H - 1) / CH, Math.floor((y1 + m) / cs)); gy++) for (let gx = Math.max(0, Math.floor((x0 - m) / cs)); gx <= Math.min(MAP_W / CH - 1, Math.floor((x1 + m) / cs)); gx++) {
      const q = Veil.chunks.get(r + gx + ',' + gy);
      if (q === undefined || (q && !q.done)) { veilPiece(r, gx, gy, 3); return true; }
    }
    return false;
  };
  if (try_(Veil.to, 5 * TILE) || Game.mode !== 'play') return;
  for (const [wx, wy] of VEIL_WAYS) if (dist(P.x / TILE, P.y / TILE, wx, wy) < 11) for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
    const r = regionAt((wx + dx) * TILE, (wy + dy) * TILE); if (r && r !== Veil.to && try_(r, 0)) return;
  }
}
/** Drawn over the ground and under everything that stands on it. */
function drawVeil(c, x0, y0, x1, y1) {
  const t0 = performance.now(), cs = CH * TILE, layer = (r, a) => {
    if (!r || a <= 0) return;
    c.globalAlpha = a;
    for (let gy = Math.floor(y0 / cs); gy <= Math.floor(y1 / cs); gy++) for (let gx = Math.floor(x0 / cs); gx <= Math.floor(x1 / cs); gx++) {
      const q0 = Veil.chunks.get(r + gx + ',' + gy), left = 12 - (performance.now() - t0);
      const q = q0 === null || (q0 && q0.done) || left > 0 ? veilPiece(r, gx, gy, left) : q0;
      if (q && q.done) c.drawImage(q.cv, gx * cs, gy * cs, cs + 0.3, cs + 0.3); else if (q !== null) veilWait(c, r, gx, gy);
    }
    c.globalAlpha = 1;
    if (Perf.quality >= 0.7) bdDrift(c, r, x0, y0, x1, y1, a);
  };
  const k = Veil.k; // halfway through a crossing both covers are solid, so nothing shows through early
  if (k >= 1) layer(Veil.to, 1); else { layer(Veil.from, k < 0.5 ? 1 : 2 - k * 2); layer(Veil.to, k < 0.5 ? k * 2 : 1); }
  veilAhead(x0, y0, x1, y1);
}
