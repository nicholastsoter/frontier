'use strict';
/* state.js: the save file (S), progression, daily bounties and completion maths. */

let S = null; // persistent state, saved to localStorage
const EXP_CELL = 2, EXP_W = MAP_W / EXP_CELL, EXP_H = MAP_H / EXP_CELL;
let explored = new Uint8Array(EXP_W * EXP_H);

function newState() {
  return {
    v: 1,
    p: { x: 34.5 * TILE, y: 56.6 * TILE, hp: 6, maxHp: 6, maxSt: 100, atk: 2, lvl: 1, xp: 0, tonics: 1, maxTonics: 2, speed: 1, lanternR: 1 },
    inv: { arrows: 0, sunpetal: 0, resin: 0, reed: 0, marks: 0, echo: 0 },
    tools: {}, flags: {}, found: {}, biomes: {}, lore: {}, opened: {}, cut: {}, taken: {}, tips: {},
    blocks: null, explored: '', best: {}, up: {}, daily: null, days: {}, kills: 0,
    lastSeen: Date.now(), rested: 0, clock: 0.3, muted: false,
    shop: { date: '', shard: 0, heart: 0, charm: 0 }, chal: {}, chalDay: {}, keys: {}, fires: {}, home: 'camp', armor: {},
  };
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function peekSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
function loadState() {
  const raw = peekSave();
  if (!raw || raw.v !== 1) return false;
  const base = newState();
  S = Object.assign(base, raw);
  S.p = Object.assign(newState().p, raw.p);
  S.inv = Object.assign(newState().inv, raw.inv);
  explored = new Uint8Array(EXP_W * EXP_H);
  const ow = S.expW || 48; // older saves used a narrower map
  for (let i = 0; i < S.explored.length; i++) { const x = i % ow, y = Math.floor(i / ow); if (y < EXP_H && S.explored.charCodeAt(i) === 49) explored[y * EXP_W + x] = 1; }
  return true;
}
function saveState() {
  if (!S || Game.mode !== 'play') return;
  S.p.x = Math.round(P.x); S.p.y = Math.round(P.y);
  let s = '';
  for (let i = 0; i < explored.length; i++) s += explored[i] ? '1' : '0';
  S.explored = s; S.expW = EXP_W;
  S.blocks = W.blocks.map((b) => [b.tx, b.ty]);
  S.mirrors = W.mirrors.map((m) => m.s);
  S.lastSeen = Date.now();
  S.clock = Game.clock;
  S.muted = Sound.muted;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable: play on without saving */ }
}
function wipeSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }

/** Re-apply the player's permanent changes to a freshly generated world. */
function applyStateToWorld() {
  Object.keys(S.cut).forEach((k) => { const [x, y] = k.split(',').map(Number); if (W.obj[ti(x, y)] === O.BRAMBLE) W.obj[ti(x, y)] = O.NONE; });
  if (S.flags.bossDead) openGate(true);
  if (S.flags.causewaySolved) raiseCauseway(true);
  if (S.mirrors && S.mirrors.length === W.mirrors.length) W.mirrors.forEach((m, i) => (m.s = S.mirrors[i]));
  traceBeam();
  if (S.flags.bellSolved) W.pillars4.forEach((p) => (p.lit = true));
  if (S.flags.bridgeFixed) fixBridge(true);
  if (S.flags.coastDone) openRoad(true);
  sagaApply();
  if (S.flags.mountSolved) W.pillars3.forEach((p) => (p.lit = true));
  if (S.flags.desertSolved) W.pillars2.forEach((p) => (p.lit = true));
  if (S.blocks && S.blocks.length === W.blocks.length) S.blocks.forEach(([tx, ty], i) => { W.blocks[i].tx = tx; W.blocks[i].ty = ty; });
  if (S.flags.stoneSolved) W.pillars.forEach((p) => (p.lit = true));
}

// ---------- Progression ----------
function gainXP(n, x, y) {
  if (n <= 0) return;
  if (S.rested > 0) { const bonus = Math.min(S.rested, Math.ceil(n * 0.5)); S.rested -= bonus; n += bonus; }
  S.p.xp += n;
  if (x !== undefined) floatText('+' + n + ' xp', x, y - 18, '#8fb8ff');
  while (S.p.xp >= xpNeed(S.p.lvl)) { S.p.xp -= xpNeed(S.p.lvl); S.p.lvl++; Game.pendingLevels++; }
  refreshHUD();
}
function applyLevelChoice(id) {
  if (id === 'vigor') { S.p.maxHp++; S.p.hp = S.p.maxHp; }
  else if (id === 'endurance') { S.p.maxSt += 20; P.st = S.p.maxSt; }
  else if (id === 'might') S.p.atk++;
  refreshHUD();
}
function addItem(type, n, quiet) {
  S.inv[type] = (S.inv[type] || 0) + n;
  if (type === 'arrows') S.inv.arrows = Math.min(S.quiver || 20, S.inv.arrows);
  if (n > 0 && type !== 'marks' && type !== 'echo') bountyEvent('gather', type, n);
  if (!quiet) toast('+' + n + ' <b>' + ITEMS[type].name + '</b>');
}
function canAfford(cost) { return Object.keys(cost).every((k) => (S.inv[k] || 0) >= cost[k]); }
function pay(cost) { Object.keys(cost).forEach((k) => (S.inv[k] -= cost[k])); }
function buyUpgrade(u) {
  const lvl = S.up[u.id] || 0, cost = u.levels[lvl];
  if (!cost || !canAfford(cost)) return false;
  pay(cost);
  S.up[u.id] = lvl + 1;
  if (u.id === 'edge') S.p.atk++;
  if (u.id === 'boots') S.p.speed += 0.08;
  if (u.id === 'pouch') { S.p.maxTonics++; }
  if (u.id === 'wick') S.p.lanternR = 1.45;
  if (u.id === 'coat') { S.p.maxHp++; S.p.hp++; }
  sfx('item');
  refreshHUD(); saveState();
  return true;
}
function brewTonic() {
  if (S.inv.sunpetal < 2 || S.p.tonics >= S.p.maxTonics) return false;
  S.inv.sunpetal -= 2; S.p.tonics++;
  sfx('pick'); refreshHUD();
  return true;
}

// ---------- Trading post ----------
function shopDay() { const t = todayStr(); if (S.shop.date !== t) { S.shop.date = t; S.shop.shard = 0; } }
function shopLeft(it) { shopDay(); return it.daily ? it.daily - S.shop.shard : it.max ? it.max - (S.shop[it.id] || 0) : it.id === 'tonic' ? S.p.maxTonics - S.p.tonics : it.id === 'arrows' ? (S.tools.bow && S.inv.arrows < 20 ? 1 : 0) : 99; }
function shopBuy(id) {
  const it = SHOP_BUY.find((b) => b.id === id);
  if (!it || S.inv.marks < it.price || shopLeft(it) <= 0) return false;
  S.inv.marks -= it.price;
  if (id === 'tonic') S.p.tonics++;
  else if (id === 'heart') { S.shop.heart++; S.p.maxHp++; S.p.hp = S.p.maxHp; }
  else if (id === 'charm') { S.shop.charm++; S.p.maxSt += 20; P.st = S.p.maxSt; }
  else if (id === 'arrows') S.inv.arrows = Math.min(S.quiver || 20, S.inv.arrows + 5);
  else { if (id === 'echo') S.shop.shard++; S.inv[id]++; }
  sfx(id === 'heart' || id === 'charm' ? 'item' : 'coin'); refreshHUD(); saveState();
  return true;
}
function shopSell(type, all) {
  const n = all ? S.inv[type] : Math.min(1, S.inv[type]);
  if (n <= 0) return false;
  S.inv[type] -= n; S.inv.marks += n * SHOP_SELL[type];
  sfx('coin'); saveState();
  return true;
}

// ---------- Daily bounties: three new ones each calendar day ----------
function todayStr() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function ensureDaily() {
  const t = todayStr();
  if (S.daily && S.daily.date === t) return false;
  const r = mulberry(strHash('frontier' + t));
  const pick = (a) => a[Math.floor(r() * a.length)];
  const rare = pick(['hog', 'wisp', 'snapper']);
  S.daily = { date: t, b: [
    { k: 'kill', t: pick(S.flags.desertDone ? ['hog', 'wisp', 'snapper', 'tumble', 'skitter', 'wolf'] : S.flags.bridgeFixed ? ['hog', 'wisp', 'snapper', 'tumble', 'skitter'] : ['hog', 'wisp', 'snapper']), n: 4 + Math.floor(r() * 3), c: 0, claimed: 0, marks: 10, xp: 30 },
    { k: 'gather', t: pick(['sunpetal', 'resin', 'reed']), n: 4 + Math.floor(r() * 3), c: 0, claimed: 0, marks: 8, xp: 25 },
    { k: 'rare', t: rare, spot: Math.floor(r() * RARE_SPOTS[rare].length), n: 1, c: 0, claimed: 0, marks: 16, xp: 50 },
  ] };
  S.days[t] = 1;
  return true;
}
function bountyText(b) {
  if (b.k === 'kill') return 'Defeat ' + b.n + ' ' + CREATURES[b.t].name + 's';
  if (b.k === 'gather') return 'Gather ' + b.n + ' ' + ITEMS[b.t].name;
  return 'Defeat the Elder ' + CREATURES[b.t].name + ', seen ' + RARE_SPOTS[b.t][b.spot][2];
}
function bountyEvent(kind, type, n = 1) {
  if (!S.daily) return;
  S.daily.b.forEach((b) => {
    if (b.k !== kind || b.t !== type || b.c >= b.n) return;
    b.c = Math.min(b.n, b.c + n);
    if (b.c >= b.n) { toast('Bounty done: <b>' + bountyText(b).split(',')[0] + '</b>. Collect it at the camp board.'); sfx('coin'); refreshHUD(); }
  });
}
function bountiesReady() { return S.daily ? S.daily.b.filter((b) => b.c >= b.n && !b.claimed).length : 0; }
function claimBounty(i) {
  const b = S.daily.b[i];
  if (!b || b.claimed || b.c < b.n) return;
  b.claimed = 1;
  S.inv.marks += b.marks;
  gainXP(b.xp, P.x, P.y);
  sfx('coin'); saveState(); refreshHUD();
}

// ---------- Journal completion ----------
function completion() {
  const parts = [];
  const add = (name, have, of) => parts.push({ name, have, of });
  add('Places found', Object.keys(S.found).length, LANDMARKS.length);
  add('Notes read', Object.keys(S.lore).length, Object.keys(LORE).length);
  const chests = W.props.filter((p) => p.kind === 'chest' || p.kind === 'glyph');
  add('Chests and hidden marks', chests.filter((p) => S.opened[p.id]).length, chests.length);
  add('Puzzles', ['stoneSolved', 'cairnSolved', 'causewaySolved', 'desertSolved', 'mountSolved', 'vaultSolved', 'mirrorSolved', 'bellSolved'].filter((f) => S.flags[f]).length, 8);
  add('Arenas beaten', Object.keys(S.chal).length, Object.keys(ARENAS).length);
  add('Animals studied', Object.keys(CREATURES).filter((k) => !CREATURES[k].minor && studied(k)).length, Object.keys(CREATURES).filter((k) => !CREATURES[k].minor).length);
  add('Upgrades', UPGRADES.reduce((a, u) => a + (S.up[u.id] || 0), 0), UPGRADES.reduce((a, u) => a + u.levels.length, 0));
  add('Tools', Object.keys(S.tools).length, Object.keys(TOOLS).length);
  const have = parts.reduce((a, p) => a + p.have, 0), of = parts.reduce((a, p) => a + p.of, 0);
  return { parts, pct: Math.floor((have / of) * 100) };
}
function studied(type) {
  const b = S.best[type];
  if (!b) return false;
  return CREATURES[type].passive ? !!b.called : CREATURES[type].boss ? b.kills >= 1 : b.kills >= 5;
}
function noteCreature(type, field) {
  const b = S.best[type] || (S.best[type] = { seen: 0, kills: 0 });
  const was = studied(type);
  b[field] = (b[field] || 0) + 1;
  if (!was && studied(type)) { toast('Journal entry complete: <b>' + CREATURES[type].name + '</b>'); gainXP(15, P.x, P.y); }
}
