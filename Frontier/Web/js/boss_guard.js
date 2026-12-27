'use strict';
/* boss_guard.js: no boss can be beaten by standing next to it and hammering the attack button.
   After three hits in a row a boss breaks away: a shockwave throws the explorer back, the boss shrugs off blows for a
   moment and puts some ground between you, and the fight goes back to being about its attacks.
   One table tunes it. Loaded after every file that wraps damageCreature, so it counts only hits that really landed. */
const GUARD = {
  hits: 3,        // hits in a row before it breaks away
  window: 2.2,    // seconds without a hit that forgets the count
  shrug: 1.3,     // seconds it cannot be hurt afterwards
  push: 380,      // how hard the explorer is thrown back
  reach: 150,     // how close the explorer has to be to be thrown
  leap: 132,      // how far the boss jumps away, in pixels (0 for the ones that stay put)
  stay: { abyss: 1, centi: 1, treant: 1, briar: 1, kraken: 1 }, // these do not jump: the kraken's head, the centipede's long body, the rooted tree
};
function bossBreak(c) {
  const d = Math.hypot(P.x - c.x, P.y - c.y) || 1, ux = (P.x - c.x) / d, uy = (P.y - c.y) / d;
  sfx('roar'); shake(6); ringFx(c.x, c.y, 96, 'rgba(255,255,255,.75)', 0.35); burst(c.x, c.y - 8, '#ffffff', 16, 190, 3);
  if (d < GUARD.reach && !(Game.dead > 0)) { P.kx = ux * GUARD.push; P.ky = uy * GUARD.push; }
  if (c.stun > 0) c.stun = 0; // a stunned boss comes round
  if (!GUARD.stay[c.type] && !GUARD.stay[CREATURES[c.type].ai]) { // jump away from the explorer, stopping at walls
    const x0 = c.x, y0 = c.y, fly = !!CREATURES[c.type].fly;
    for (let i = 0; i < 12; i++) moveBody(c, -ux * GUARD.leap / 12, -uy * GUARD.leap / 12, c.r * 0.6, fly);
    if (Math.hypot(c.x - x0, c.y - y0) > 20) { burst(x0, y0, '#dfe6ee', 10, 120, 3); if (c.trail) c.trail.length = 0; }
  }
}
{ const base = damageCreature; damageCreature = function (c, dmg, dx, dy) {
  const D = c && CREATURES[c.type];
  if (!D || !D.boss || c.dead) return base(c, dmg, dx, dy);
  const now = Game.time;
  if (c.gT > now) { if (!(c.gSay > now)) { c.gSay = now + 0.5; sfx('clink'); burst(c.x, c.y - 10, '#dfe6ee', 5, 90, 2); } return; }
  const hp = c.hp; base(c, dmg, dx, dy);
  if (c.dead || !(c.hp < hp)) return; // blocked, dodged or already finished: not a hit
  if (now - (c.gLast || -9) > GUARD.window) c.gN = 0;
  c.gLast = now; c.gN = (c.gN || 0) + 1;
  if (c.gN >= GUARD.hits) { c.gN = 0; c.gT = now + GUARD.shrug; bossBreak(c); }
}; }
