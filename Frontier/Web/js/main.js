'use strict';
/* main.js: boot, title screen and the frame loop. */

function startGame(isNew) {
  audioInit();
  if (isNew) { wipeSave(); S = newState(); explored.fill(0); }
  genWorld(); chunks.clear(); mapBase = null;
  applyStateToWorld();
  drops = []; parts = []; texts = []; rings = []; pillarSeq = [];
  P.x = S.p.x; P.y = S.p.y; P.st = S.p.maxSt; P.state = 'move'; P.lantern = false; P.inv = 0; P.kx = P.ky = 0;
  if (S.p.hp <= 0) S.p.hp = S.p.maxHp;
  Game.clock = S.clock; Sound.muted = !!S.muted; Game.cam.x = P.x; Game.cam.y = P.y; Game.dead = 0; Game.boss = null; Game.hold = false; Game.pendingLevels = Game.pendingLevels || 0;
  const away = Date.now() - (S.lastSeen || Date.now());
  if (isNew) ensureDaily(); else welcomeBack(away);
  spawnCreatures();
  Game.mode = 'play';
  Title.leave(); $('hud').classList.remove('hidden');
  $('touch').classList.toggle('hidden', !Game.touch);
  hudReset(); refreshHUD();
  if (isNew) sagaPrologueStart(); else sagaResume();
  saveState();
}

function step(dt) {
  Game.clock = (Game.clock + dt / 600) % 1;
  if (Game.dead > 0) {
    Game.dead -= dt * 0.72; // a slow beat, long enough to read where you will wake up
    if (Game.dead < 1.1) fade(true);
    if (Game.dead <= 0) { Game.dead = 0; respawn(); }
    updateFx(dt);
    return;
  }
  updatePlayer(dt);
  updateCreatures(dt);
  updateShots(dt);
  updateDrops(dt);
  updateSystems(dt);
  updateFx(dt);
  Game.saveT += dt;
  if (Game.saveT > 15) { Game.saveT = 0; saveState(); }
}

let lastT = 0;
// A phone can throw away the pictures a page has drawn while the app sits in the background. The game kept running with
// blank trees, rocks and reeds that still blocked the way. So the art is redrawn whenever the app comes back to the front,
// and one known-solid pixel of a rock is checked every couple of seconds in case it happens without the app being hidden.
function rebuildArt() { try { buildSprites(); chunks.clear(); mapBase = null; Title.dirty = true; if (typeof Veil !== 'undefined') Veil.chunks.clear(); } catch (e) { /* keep playing with what we have */ } }
const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); // reading the art through a one-pixel copy keeps the art itself on the graphics chip
probe.canvas.width = probe.canvas.height = 1;
function artLost() {
  try { const cv = Spr.obj[O.ROCK][0].cv; probe.clearRect(0, 0, 1, 1); probe.drawImage(cv, -Math.floor(cv.width / 2), -Math.floor(cv.height * 0.55)); return probe.getImageData(0, 0, 1, 1).data[3] === 0; } catch (e) { return false; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && Spr.obj) rebuildArt(); });
window.addEventListener('pageshow', (e) => { if (e.persisted && Spr.obj) rebuildArt(); });
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - lastT) / 1000 || 0.016, dt = clamp(raw, 0.001, 0.05);
  lastT = now;
  // If the device cannot hold a steady frame rate, render fewer pixels instead of slowing the game down.
  if (raw < 0.25) { Perf.acc += raw; Perf.n++; }
  if (Perf.n >= 120 && artLost()) rebuildArt(); // about every two seconds: has the phone thrown the drawn art away?
  if (Perf.n >= 120) {
    const avg = Perf.acc / Perf.n;
    // A phone in Low Power Mode, or a browser saving battery, holds the game at 30 frames a second however little there is to draw.
    // Lowering the sharpness does nothing for that, so if a step down did not make frames come faster it is taken back and not tried again.
    if (Perf.tried) { if (avg > Perf.tried * 0.9) { Perf.quality = Math.min(1, Perf.quality + 0.17); Perf.capped = true; resize(); } Perf.tried = 0; }
    else if (Game.mode === 'play' && avg > 0.0205 && Perf.quality > 0.5 && !Perf.capped) { Perf.tried = avg; Perf.quality = Math.max(0.5, Perf.quality - 0.17); resize(); }
    Perf.acc = Perf.n = 0;
  }
  Game.time += dt;
  Game.shake *= Math.pow(0.0015, dt); Game.redFlash = Math.max(0, Game.redFlash - dt);
  if (Game.mode === 'play') {
    readInput();
    if (Game.cine) { Game.cine.t -= dt; if (Game.cine.fn && Game.cine.t <= Game.cine.at) { const f = Game.cine.fn; Game.cine.fn = null; f(); } if (Game.cine.t <= 0) Game.cine = null; updateFx(dt); }
    else if (Game.hitstop > 0) Game.hitstop -= dt;
    else if (!uiBusy()) { if (dt > 0.026) { step(dt / 2); step(dt / 2); } else step(dt); } // long frames are simulated in two halves
    const k = 1 - Math.exp(-dt * 7);
    if (Game.cine && Game.cine.x && Game.cine.t > 0.45) { const k2 = 1 - Math.exp(-dt * 5); Game.cam.x = lerp(Game.cam.x, Game.cine.x, k2); Game.cam.y = lerp(Game.cam.y, Game.cine.y, k2); } // a short look at something elsewhere
    else { Game.cam.x = lerp(Game.cam.x, P.x + P.fx * 16, k); Game.cam.y = lerp(Game.cam.y, P.y - 8 + P.fy * 16, k); }
    hudFrame();
  }
  render(dt);
}

function boot() {
  genWorld();
  buildSprites();
  if (!loadState()) S = newState();
  const saved = hasSave();
  const cont = $('btnContinue'), fresh = $('btnNew'), fine = $('titleFine');
  const titleHome = () => {
    fresh.dataset.sure = ''; fresh.textContent = 'New expedition'; fresh.classList.toggle('primary', !saved); cont.classList.toggle('hidden', !saved);
    if (saved) cont.innerHTML = 'Continue<small>Level ' + S.p.lvl + ', ' + completion().pct + '% explored</small>';
    fine.textContent = saved && todayStr() !== (S.daily && S.daily.date) ? 'New bounties are waiting on the camp board.' : 'Progress saves automatically.';
  };
  if (saved) applyStateToWorld();
  titleHome();
  setupTouch();
  resize();
  addEventListener('resize', () => { resize(); Title.dirty = true; });
  if (window.ResizeObserver) new ResizeObserver(() => { resize(); if (Title.on && $('game').clientWidth !== Title.w) Title.dirty = true; }).observe($('game'));
  cont.addEventListener('click', () => { if (Game.mode === 'play') return; audioInit(); if (fresh.dataset.sure) { sfx('back'); return titleHome(); } sfx('start'); startGame(false); });
  fresh.addEventListener('click', () => {
    if (Game.mode === 'play') return;
    audioInit();
    if (saved && !fresh.dataset.sure) { // starting over erases the save, so ask first
      sfx('ui'); fresh.dataset.sure = '1'; fresh.textContent = 'Erase it and start over'; cont.textContent = 'Keep my save'; fine.textContent = 'A new expedition erases your level ' + S.p.lvl + ' save for good.'; return;
    }
    sfx('start'); startGame(true);
  });
  addEventListener('keydown', (ev) => { // Enter or Space starts from the title without hunting for the button
    if (Game.mode !== 'title' || ev.repeat || !['Enter', 'Space', 'KeyE', 'KeyJ'].includes(ev.code) || (document.activeElement && document.activeElement.tagName === 'BUTTON')) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); (saved ? cont : fresh).click();
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveState(); });
  addEventListener('pagehide', saveState);
  // Keep state across a republish of the page, where the host supports it.
  try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => { saveState(); return {}; }); } catch (e) { /* optional */ }
  requestAnimationFrame(frame);
}
boot();
