/* The explorer in water and with the bow. Before this he walked on top of ponds at full height and fired arrows from empty hands.
   Loaded after everything else that draws him and before main.js, so the cloak and armour are covered too. */
{
  const dp = drawPlayer; drawPlayer = function (c) {
    const play = Game.mode === 'play' && S && (P.x || P.y) && P.state !== 'dodge' && !(Game.cine && Game.cine.icon), g = play ? groundAtPx(P.x, P.y) : -1;
    const deep = play && g === G.DEEP, wade = play && g === G.SHALLOW, t = Game.time;
    if (!deep && !wade) { dp(c); bowInHand(c); return; }
    const sink = deep ? 15 + Math.sin(t * 2.6) * 1.1 : 5, x = P.x, y = P.y;
    c.save(); c.beginPath(); c.rect(x - 60, y - 90, 120, 90 - (deep ? 1 : 0)); c.clip(); c.translate(0, sink); // the water hides everything below its surface
    try { dp(c); } finally { c.restore(); }
    // the water closing round him
    const w = deep ? 13 : 9, k = 0.5 + Math.sin(t * 3.2) * 0.12;
    c.save(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,' + (deep ? 0.75 : 0.55) + ')'; c.beginPath(); c.ellipse(x, y - 0.5, w, w * 0.34, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,' + 0.32 * k + ')'; c.beginPath(); c.ellipse(x, y, w + 5 + k * 3, (w + 5) * 0.36, 0, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(20,60,110,.22)'; c.beginPath(); c.ellipse(x, y + 1, w - 1, w * 0.3, 0, 0, Math.PI); c.fill();
    if (P.moving) for (const s of [-1, 1]) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(x - P.fx * 6 + s * P.fy * w, y - P.fy * 3 - s * P.fx * w * 0.4); c.lineTo(x - P.fx * (16 + k * 6) + s * P.fy * (w + 5), y - P.fy * 9 - s * P.fx * (w + 5) * 0.4); c.stroke(); } // a little wake
    c.restore();
  };
  // a drawn bow in his hands for the moment of the shot
  let aim = [1, 0]; const ub = useBow; useBow = function () { const n = shots.length; ub(); const s = shots[shots.length - 1]; if (shots.length > n && s && s.kind === 'arrow') { const l = Math.hypot(s.vx, s.vy) || 1; aim = [s.vx / l, s.vy / l]; P.bowShow = 0.34; if (P.state !== 'attack') { P.fx = aim[0]; P.fy = aim[1]; } } };
  const up = updatePlayer; updatePlayer = function (dt) { up(dt); if (P.bowShow > 0) P.bowShow -= dt; };
  function bowInHand(c) {
    if (!(P.bowShow > 0) || Game.mode !== 'play' || !(P.x || P.y)) return; const u = clamp(P.bowShow / 0.34, 0, 1), a = Math.atan2(aim[1], aim[0]), bend = 3 + u * 2.5; // just loosed: the limbs spring back
    c.save(); c.translate(P.x + aim[0] * 9, P.y - 13 + aim[1] * 7); c.rotate(a); c.lineCap = 'round';
    c.strokeStyle = 'rgba(240,236,220,.9)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(1, -12); c.lineTo(1 - u * 2.5, 0); c.lineTo(1, 12); c.stroke();
    for (const [col, lw] of [['#3b2418', 3.6], ['#a8683a', 2.2], ['#d99a5c', 0.9]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(1, -12); c.quadraticCurveTo(6 + bend, 0, 1, 12); c.stroke(); }
    c.fillStyle = '#5b3430'; c.fillRect(4.2 + bend * 0.5, -2.4, 2.6, 4.8); c.restore();
  }
}
