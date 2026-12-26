'use strict';
/* ui.js: HUD, toasts, banners, dialogue, panels (journal, board, workshop, level-up, menu),
   plus keyboard and touch input. */

// One icon family for every button: heavy round strokes with solid parts, drawn on the same 24 px grid.
{
  const ic = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>', F = 'fill="currentColor"';
  const hp = 'M12 20.6C5 15.400 1.700 11.700 1.700 7.500A5.300 5.300 0 0112 5.400 5.300 5.300 0 0122.300 7.500c0 4.200-3.300 7.900-10.300 13.100z';
  const heart = (fill) => '<svg viewBox="-1 -0.500 26 24" aria-hidden="true"><path d="' + hp + '" fill="#474e96" stroke="#181a4e" stroke-width="3" stroke-linejoin="round"/>' + (fill ? '<g' + (fill === 'half' ? ' style="clip-path:inset(0 50% 0 0)"' : '') + '><path d="' + hp + '" fill="#ff5468"/><path d="M22.300 7.500c0 4.200-3.300 7.900-10.300 13.100-2.600-1.900-4.700-3.600-6.300-5.300 6.900 1.300 12.600-2.500 14.600-11.500 1.300 1 2 2.300 2 3.700z" fill="#c92e57"/><path d="M4.300 7.900c.1-2 1.500-3.200 3.300-3.200" fill="none" stroke="#ffd3d3" stroke-width="2.100" stroke-linecap="round"/></g>' : '') + '</svg>';
  Object.assign(ICONS, {
    sword: ic('<path d="M20.500 3.500l-1 4.700-8.800 8.800-3.700-3.700 8.800-8.800z" ' + F + '/><path d="M4.700 12l7.300 7.300M7.300 16.700l-3.600 3.600"/>'),
    dash: ic('<path d="M12.500 5.500L19 12l-6.500 6.500" stroke-width="3"/><path d="M3 8.500h6M5 12h7M3 15.500h6"/>'),
    lantern: ic('<path d="M9 5.500a3 3 0 016 0M7 7h10l1 3v7.500L16.500 21h-9L6 17.500V10z"/><path d="M12 10.500c2 2 2.300 3.400 2.300 4.300a2.300 2.300 0 01-4.600 0c0-.9.300-2.300 2.300-4.300z" ' + F + ' stroke="none"/>'),
    whistle: ic('<path d="M3 8.500h11.500a5.300 5.300 0 11-5.300 5.300v-1.300H3z"/><circle cx="14.500" cy="13.800" r="1.700" ' + F + ' stroke="none"/><path d="M18 5l1.500-2M20.500 7L23 6"/>'),
    flask: ic('<path d="M9.500 3h5M10.500 3.500v5.200L5.300 17.500A2.300 2.300 0 007.300 21h9.400a2.300 2.300 0 002-3.500l-5.200-8.800V3.500"/><path d="M8.600 14.500h6.800l2 3.500a.7.7 0 01-.6 1H7.200a.7.7 0 01-.6-1z" ' + F + ' stroke="none"/>'),
    bow: ic('<path d="M7.500 3c9.500 3 9.500 15 0 18" stroke-width="2.900"/><path d="M7.500 3v18" stroke-width="1.300"/><path d="M2.500 12h18M17 8.500l3.700 3.500-3.700 3.500"/>'),
    bag: ic('<path d="M6 10a6 6 0 0112 0v9a2 2 0 01-2 2H8a2 2 0 01-2-2zM9.500 4.300V3.500a1 1 0 011-1h3a1 1 0 011 1v.8"/><path d="M9 13h6v4H9z" ' + F + ' stroke-width="1.500"/>'),
    map: ic('<path d="M3.500 6.500L9 4l6 2.500L20.500 4v13.500L15 20l-6-2.500L3.500 20zM9 4v13.500M15 6.500V20"/>'),
    menu: ic('<path d="M5 7h14M5 12h14M5 17h14" stroke-width="2.700"/>'),
    hand: ic('<path d="M8.500 12.500V6a1.500 1.500 0 013 0v5V4.500a1.500 1.500 0 013 0V11 6a1.500 1.500 0 013 0v8.500a6.500 6.500 0 01-6.500 6.500c-2.500 0-4-1-5.300-3L3.500 14.500a1.600 1.600 0 012.700-1.700l2.300 2.700"/>'),
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l7 18-7-4z" fill="#d98a1a"/><path d="M12 2.500l-7 18 7-4z" fill="#ffd75e"/></svg>',
    heart: heart('full'), heartHalf: heart('half'), heartEmpty: heart(''),
  });
}
/** Show or hide a layer with its opening and closing movement. */
function showEl(el) { clearTimeout(el.hideT); el.classList.remove('hidden'); void el.offsetWidth; el.classList.add('open'); }
function hideEl(el, ms = 170) { if (!el.classList.contains('open')) return; el.classList.remove('open'); clearTimeout(el.hideT); el.hideT = setTimeout(() => el.classList.add('hidden'), ms); }
function kick(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
const stage = (cls, on) => $('game').classList.toggle(cls, on);

// ---------- HUD ----------
const hudNow = { hp: -1, maxHp: -1, xp: -1, lvl: -1, keys: '' };
function hudReset() { hudNow.hp = hudNow.maxHp = hudNow.xp = hudNow.lvl = -1; hudNow.keys = ''; $('hearts').innerHTML = ''; objShown = null; }
function drawHearts(hp, max) {
  const box = $('hearts'), first = hudNow.hp < 0;
  while (box.children.length > max) box.lastChild.remove();
  for (let i = 0; i < max; i++) {
    const want = i + 1 <= hp ? 'heart' : i + 0.5 <= hp ? 'heartHalf' : 'heartEmpty';
    let el = box.children[i];
    if (!el) { el = document.createElement('span'); box.appendChild(el); if (!first) el.classList.add('new'); }
    if (el.dataset.k === want) continue;
    const rank = { heartEmpty: 0, heartHalf: 1, heart: 2 }, was = rank[el.dataset.k];
    el.dataset.k = want; el.innerHTML = ICONS[want];
    if (!first && was !== undefined) { el.style.animationDelay = rank[want] > was ? Math.max(0, i - Math.floor(hudNow.hp)) * 70 + 'ms' : '0ms'; el.classList.remove('gain', 'lose'); void el.offsetWidth; el.classList.add(rank[want] > was ? 'gain' : 'lose'); }
  }
  box.setAttribute('aria-label', hp + ' of ' + max + ' hearts');
  box.classList.toggle('many', max > 10);
  if (!first && hp > hudNow.hp && Game.mode === 'play' && Game.dead <= 0) sparkleFx(P.x, P.y - 16, '#ff9aa8', 7);
  const low = hp <= Math.min(2, max / 3) && hp > 0; box.classList.toggle('low', low); $('vig').classList.toggle('low', low);
}
function refreshHUD() {
  if (!S) return;
  const p = S.p;
  if (p.hp !== hudNow.hp || p.maxHp !== hudNow.maxHp) { drawHearts(p.hp, p.maxHp); hudNow.hp = p.hp; hudNow.maxHp = p.maxHp; }
  if (p.xp !== hudNow.xp || p.lvl !== hudNow.lvl) {
    $('xpRing').style.strokeDashoffset = 100 - clamp(p.xp / xpNeed(p.lvl), 0, 1) * 100;
    $('lvl').textContent = p.lvl; $('lvl').setAttribute('aria-label', 'Level ' + p.lvl);
    if (hudNow.xp >= 0) kick($('medal'), p.lvl > hudNow.lvl ? 'up' : 'gain');
    hudNow.xp = p.xp; hudNow.lvl = p.lvl;
  }
  $('touch').classList.toggle('teach', p.lvl < 4); // button names show until the controls are familiar
  $('tTonic').querySelector('em').textContent = p.tonics; $('tTonic').classList.toggle('none', p.tonics < 1);
  $('tLantern').classList.toggle('hidden', !S.tools.lantern);
  $('tLantern').classList.toggle('lit', P.lantern);
  $('tWhistle').classList.toggle('hidden', !S.tools.whistle);
  $('tBow').classList.toggle('hidden', !S.tools.bow); $('tBow').querySelector('em').textContent = S.inv.arrows; $('tBow').classList.toggle('none', S.inv.arrows < 1);
  objCache = null;
  const ot = objective().text;
  if (ot !== objShown) { // a new goal: show it for a few seconds even if the chip is tucked away
    const first = objShown === null; objShown = ot; $('objText').textContent = ot;
    if (!first) kick($('objective'), 'fresh');
    $('objective').classList.remove('settled'); clearTimeout(objSettle); objSettle = setTimeout(() => $('objective').classList.add('settled'), 9000);
    if (S.objHide && !first) { clearTimeout(objPeek); $('objective').classList.remove('mini'); objPeek = setTimeout(setObjMini, 6000); }
  }
  if (!objPeek) setObjMini();
  $('btnJournal').classList.toggle('ping', bountiesReady() > 0);
  renderKeys();
}
const hudLast = {};
function setStyle(el, prop, v) { const k = el.id + prop; if (hudLast[k] !== v) { hudLast[k] = v; el.style[prop] = v; } }
let objCache = null, objT = 0, objShown = null, objPeek = 0, objSettle = 0, wonSeen = null;
function setObjMini() { objPeek = 0; const el = $('objective'); el.classList.toggle('mini', !!S.objHide); el.setAttribute('aria-label', S.objHide ? 'Show current objective' : 'Hide current objective'); }
function hudFrame() {
  sagaHud(); revealDialog();
  const st = P.st / S.p.maxSt, bar = $('stFill');
  setStyle(bar, 'transform', 'scaleX(' + Math.round(clamp(st, 0, 1) * 200) / 200 + ')');
  if (hudLast.tired !== st < 0.25) { hudLast.tired = st < 0.25; bar.parentNode.classList.toggle('tired', st < 0.25); }
  if (!objCache || Game.time - objT > 0.3) { objCache = objective(); objT = Game.time; }
  const ob = objCache, arrow = $('objArrow');
  setStyle(arrow, 'transform', 'rotate(' + (ob.x === undefined ? 0 : Math.round((Math.atan2(ob.y - P.y, ob.x - P.x) * 180 / Math.PI + 90) / 4) * 4) + 'deg)');
  setStyle(arrow, 'opacity', ob.x === undefined || dist(ob.x, ob.y, P.x, P.y) < 90 ? '0.4' : '1');
  const tg = Game.target, act = $('tAct'), verb = tg ? tg.act : '';
  if (hudLast.verb !== verb) { hudLast.verb = verb; act.classList.toggle('on', !!tg); act.querySelector('span').textContent = verb; act.setAttribute('aria-label', verb || 'Interact'); }
  if (Game.boss && hudLast.bossName !== Game.boss.type) { hudLast.bossName = Game.boss.type; $('bossName').textContent = CREATURES[Game.boss.type].name; }
  const boss = Game.boss ? Math.round(clamp(Game.boss.hp / Game.boss.maxHp, 0, 1) * 200) / 2 : -1;
  if (hudLast.boss !== boss) {
    const fresh = (hudLast.boss === undefined ? -1 : hudLast.boss) < 0, box = $('bossBar'); hudLast.boss = boss;
    if (boss >= 0) { if (fresh) { showEl(box); stage('bossing', true); } else kick(box, 'struck'); $('bossFill').style.transform = $('bossLag').style.transform = 'scaleX(' + boss / 100 + ')'; } else { hideEl(box, 400); stage('bossing', false); }
  }
  const down = Game.dead > 0;
  if (hudLast.down !== down) {
    hudLast.down = down; $('fallen').classList.toggle('on', down); stage('fallen', down);
    if (down) { $('fallenSub').textContent = S.flags.prologue ? 'Your friends carry you to the fire at ' + FIRES[S.home || 'camp'] + '. Nothing is lost.' : 'Back to the start of the canyon.'; sfx('fall'); }
  }
  if (wonSeen === null) wonSeen = !!S.flags.won;
  if (S.flags.won && !wonSeen && !Saga.lock && !Saga.story && !Game.cine && Game.dead <= 0 && !uiBusy() && Iris.k <= 0) { wonSeen = true; showEnding(); }
}
let keysT = 0;
function renderKeys() {
  const k = $('keys');
  if (Game.touch || Game.mode !== 'play') { k.classList.add('hidden'); hudNow.keys = ''; return; }
  const key = (q, n) => '<span><kbd>' + q + '</kbd>' + n + '</span>';
  let h = key('WASD', 'Move') + key('J', 'Attack') + key('K', 'Dodge') + key('E', 'Interact') + key('H', 'Tonic') + key('M', 'Journal');
  if (S.tools.lantern) h += key('L', 'Lantern');
  if (S.tools.whistle) h += key('F', 'Whistle');
  if (S.tools.bow) h += key('U', 'Bow');
  k.classList.remove('hidden');
  if (h === hudNow.keys) return;
  // The reminder leaves once it has been read, and comes back when a new tool adds a key. It is always in the menu too.
  hudNow.keys = h; k.innerHTML = h; k.classList.remove('rest'); clearTimeout(keysT); keysT = setTimeout(() => k.classList.add('rest'), S.p.lvl < 2 ? 60000 : 16000);
}

const toastItem = (html) => { const m = /^\+(\d+) <b>([^<]+)<\/b>$/.exec(html), k = m && Object.keys(ITEMS).find((q) => ITEMS[q].name === m[2]); return k ? { n: +m[1], k, name: m[2] } : null; };
function toast(html, ms = 3200) {
  const box = $('toasts'), it = toastItem(html);
  if (it) { // picking up three herbs in a row is one line that counts up
    const old = [...box.children].find((q) => q.dataset.item === it.k && !q.classList.contains('out'));
    if (old) { old.dataset.n = +old.dataset.n + it.n; old.querySelector('span').textContent = '+' + old.dataset.n; kick(old, 'tick'); clearTimeout(old.t1); old.t1 = setTimeout(() => dropToast(old), ms); return; }
  }
  const el = document.createElement('div');
  el.className = 'toast' + (it ? ' item' : '');
  if (it) { el.dataset.item = it.k; el.dataset.n = it.n; el.innerHTML = '<canvas data-ico="drop:' + it.k + '"></canvas><span>+' + it.n + '</span> ' + esc(it.name); paintIcons(el); } else el.innerHTML = html;
  box.appendChild(el);
  const live = [...box.children].filter((q) => !q.classList.contains('out')); if (live.length > 3) dropToast(live[0]);
  el.t1 = setTimeout(() => dropToast(el), ms);
}
function dropToast(el) { clearTimeout(el.t1); el.style.height = el.offsetHeight + 'px'; void el.offsetWidth; el.classList.add('out'); setTimeout(() => el.remove(), 320); }

// Area titles wait for conversations, panels and story cards to finish, so two things never talk at once.
const bannerQ = [];
let bannerBusy = false, bannerT = 0;
const stageBusy = () => uiBusy() || (typeof Saga !== 'undefined' && !!Saga.story) || Game.dead > 0 || $('find').classList.contains('open');
function banner(title, sub, ms = 2800) { bannerQ.push([title, sub || '', ms]); if (!bannerBusy) nextBanner(); }
function nextBanner() {
  clearTimeout(bannerT);
  if (!bannerQ.length) { bannerBusy = false; return; }
  bannerBusy = true;
  if (stageBusy()) { bannerT = setTimeout(nextBanner, 250); return; }
  const b = bannerQ.shift();
  $('bannerTitle').textContent = b[0]; $('bannerSub').textContent = b[1];
  $('banner').classList.add('show');
  bannerT = setTimeout(endBanner, b[2]);
}
function endBanner() { clearTimeout(bannerT); $('banner').classList.remove('show'); bannerT = setTimeout(nextBanner, 480); }
const clearBanner = () => { if ($('banner').classList.contains('show')) endBanner(); };
let findT = 0;
function findCard(title, desc, icon, ms) {
  clearBanner(); $('findTitle').textContent = title; $('findDesc').textContent = desc || '';
  const c = $('findIcon').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 192, 192); c.translate(96, icon === 'heart' ? 92 : 100); c.scale(6.4, 6.4); drawIcon(c, icon, 0, 0, 1);
  showEl($('find')); clearTimeout(findT); findT = setTimeout(() => hideEl($('find'), 260), Math.max(ms, 1500 + String(desc || '').length * 32));
}
function fade(on) { /* drawn by polish.js */ }

/** Small pictures inside panels: data-ico="drop:sunpetal" (things you carry) or "icon:lantern" (tools). */
function paintIcons(root) {
  root.querySelectorAll('canvas[data-ico]').forEach((cv) => {
    const [kind, id] = cv.dataset.ico.split(':'); cv.width = cv.height = 96; const c = cv.getContext('2d'); c.translate(48, 48);
    if (kind === 'drop') { c.scale(5.8, 5.8); c.translate(0, 6); drawDrop(c, id, 0, 0, 0); } else { c.scale(3.7, 3.7); drawIcon(c, id, 0, id === 'heart' ? 0 : 1, 1); }
  });
}
const ico = (k) => '<canvas class="ico" data-ico="' + k + '"></canvas>';

// ---------- Dialogue ----------
// say(who, pages, done, topics): pages are read one at a time. If topics are given, the player
// then gets a list of questions to ask; each answer returns to the list until they say goodbye.
const Dlg = { pages: null, i: 0, done: null, at: 0, topics: null, menu: false, text: '', n: 0, wait: 0, last: 0 };
function say(who, pages, done, topics) {
  Dlg.pages = pages; Dlg.i = 0; Dlg.done = done || null; Dlg.at = performance.now(); Dlg.topics = topics || null; Dlg.menu = false;
  $('dlgWho').textContent = who; $('dlgWho').classList.toggle('hidden', !who); $('dlgChoices').innerHTML = '';
  clearBanner(); hideEl($('find'), 260); stage('talking', true);
  showEl($('dialog')); fitDialog(pages); setPage(pages[0]);
}
function fitDialog(pages) { // make the box tall enough for the longest page now, so it never jumps while reading
  const el = $('dlgText'); el.style.minHeight = '0'; let h = 0;
  for (const p of pages) { el.textContent = p; h = Math.max(h, el.offsetHeight); }
  el.style.minHeight = Math.min(h, innerHeight * 0.45) + 'px';
}
function setPage(text) {
  Dlg.text = String(text); Dlg.n = calmMotion.matches ? Dlg.text.length : 0; Dlg.wait = 0.06; Dlg.last = performance.now();
  $('dlgText').innerHTML = '<span></span><span class="unsaid"></span>'; paintPage();
}
function paintPage() {
  const el = $('dlgText'), all = Dlg.n >= Dlg.text.length; if (!el.firstChild) return;
  el.firstChild.textContent = Dlg.text.slice(0, Dlg.n); if (el.lastChild !== el.firstChild) el.lastChild.textContent = Dlg.text.slice(Dlg.n);
  $('dialog').classList.toggle('ready', all);
  $('dlgNext').firstChild.textContent = Dlg.menu ? (Game.touch ? '' : 'Press a number, or Esc to leave') : Game.touch ? '' : 'E';
}
function revealDialog() { // letters arrive at reading pace, with a breath at commas and full stops
  if (!Dlg.pages || Dlg.menu || Dlg.n >= Dlg.text.length) return;
  const now = performance.now(); let dt = Math.min(0.1, (now - Dlg.last) / 1000); Dlg.last = now;
  Dlg.wait -= dt; let steps = 0;
  while (Dlg.wait <= 0 && Dlg.n < Dlg.text.length && steps++ < 12) { const ch = Dlg.text[Dlg.n++]; Dlg.wait += /[.!?]/.test(ch) && Dlg.text[Dlg.n] === ' ' ? 0.16 : ch === ',' ? 0.07 : 0.0145; if (Dlg.n % 4 === 1 && ch !== ' ') sfx('blip'); }
  if (steps) paintPage();
}
function closeDialog() {
  Dlg.pages = null; Dlg.done = null; Dlg.topics = null; Dlg.menu = false;
  hideEl($('dialog'), 160); stage('talking', false);
}
function showTopics() {
  Dlg.menu = true; $('dlgText').style.minHeight = '0'; Dlg.text = 'What do you want to ask?'; Dlg.n = 99; $('dlgText').innerHTML = '<span></span><span class="unsaid"></span>'; paintPage();
  $('dlgChoices').innerHTML = Dlg.topics.map((t, i) => '<button class="pbtn" data-topic="' + i + '">' + (Game.touch ? '' : '<kbd>' + (i + 1) + '</kbd>') + '<span>' + esc(t.q) + '</span></button>').join('') +
    '<button class="pbtn bye" data-topic="-1">' + (Game.touch ? '' : '<kbd>Esc</kbd>') + '<span>Goodbye</span></button>';
  $('dialog').classList.add('asking');
}
function pickTopic(i) {
  if (!Dlg.menu) return;
  $('dialog').classList.remove('asking');
  if (i < 0 || !Dlg.topics[i]) { sfx('back'); return closeDialog(); }
  sfx('ui');
  Dlg.pages = Dlg.topics[i].a; Dlg.i = 0; Dlg.menu = false; Dlg.at = performance.now();
  $('dlgChoices').innerHTML = ''; fitDialog(Dlg.pages); setPage(Dlg.pages[0]);
}
function advanceDialog() {
  if (!Dlg.pages || Dlg.menu || performance.now() - Dlg.at < 220) return;
  Dlg.at = performance.now();
  if (Dlg.n < Dlg.text.length) { Dlg.n = Dlg.text.length; return paintPage(); } // the first press finishes the line, the next one turns the page
  Dlg.i++; sfx('talk');
  if (Dlg.i < Dlg.pages.length) return setPage(Dlg.pages[Dlg.i]);
  const done = Dlg.done;
  Dlg.done = null;
  if (Dlg.topics) { if (done) done(); return showTopics(); }
  closeDialog();
  if (done) done();
}
const uiBusy = () => !!Dlg.pages || Panel.open;

// ---------- Panels ----------
const Panel = { open: false, kind: '', tab: 'map', locked: false };
function openPanel(kind, html, locked) {
  const el = $('panel'), same = Panel.open && Panel.kind === kind, keep = same && (kind !== 'journal' || Panel.tab === Panel.was) ? el.scrollTop : 0; // redrawing the same panel keeps your place in the list
  const had = same ? [...el.querySelectorAll('button')].indexOf(document.activeElement) : -1;
  if (!Panel.open && kind !== 'level') sfx('panel');
  Panel.open = true; Panel.kind = kind; Panel.locked = !!locked; Panel.was = Panel.tab;
  el.innerHTML = html; el.dataset.kind = kind; paintIcons(el); el.scrollTop = keep;
  if (had >= 0 && el.querySelectorAll('button')[had]) el.querySelectorAll('button')[had].focus({ preventScroll: true });
  clearBanner(); hideEl($('find'), 260); stage('paneled', true); if (!same || !$('overlay').classList.contains('open')) showEl($('overlay'));
}
function closePanel() {
  if (!Panel.open) return;
  Panel.open = false; Panel.kind = '';
  hideEl($('overlay'), 190); stage('paneled', false); if (document.activeElement) document.activeElement.blur();
  refreshHUD();
}
const head = (title, extra = '') => '<div class="phead"><h2>' + title + '</h2>' + extra + '<button class="xbtn" data-act="close" aria-label="Close"></button></div>';
function costHtml(cost) {
  return Object.keys(cost).map((k) => '<span class="need' + ((S.inv[k] || 0) >= cost[k] ? '' : ' no') + '">' + ico('drop:' + k) + '<b>' + cost[k] + '</b> ' + ITEMS[k].name + '</span>').join('');
}
function invChips() {
  return '<div class="kit">' + Object.keys(ITEMS).map((k) => '<div class="' + (S.inv[k] ? '' : 'none') + '">' + ico('drop:' + k) + '<b>' + (S.inv[k] || 0) + '</b><span>' + ITEMS[k].name + '</span></div>').join('') + '</div>';
}
const toolIcon = (k) => ico('icon:' + (['lantern', 'hook', 'compass', 'whistle', 'shovel', 'bow'].includes(k) ? k : 'charm'));

function openJournal(tab) {
  if (tab) Panel.tab = tab;
  const t = Panel.tab, tabs = [['map', 'Map'], ['leads', 'Quests'], ['guide', 'Journal'], ['pack', 'Bag']];
  let h = '<div class="phead"><div class="tabs">' + tabs.map(([id, n]) => '<button aria-pressed="' + (t === id) + '" class="tab' + (t === id ? ' on' : '') + '" data-tab="' + id + '">' + n + '</button>').join('') +
    '</div><button class="xbtn" data-act="close" aria-label="Close"></button></div>';
  if (t === 'map') {
    h += '<div id="mapWrap"><canvas id="mapCanvas"></canvas></div><div class="legend"><span><i class="you"></i>You</span><span><i class="place"></i>Place</span>' +
      '<span><i class="goal"></i>Current goal</span><span><i class="thorn"></i>Thorn wall or sealed gate</span><button class="pbtn slim" id="mapZoom" data-act="zoom">Whole map</button></div>' +
      '<h3>Current goal</h3><div class="row lead"><div class="t">' + esc(objective().text) + '</div></div>';
  } else if (t === 'leads') {
    const leads = todoList().map((o) => [o.t, o.s]);
    h += '<h3>Main quest</h3><div class="row lead"><div><div class="t">' + esc(objective().text) + '</div></div></div>';
    { // the five Stones, in the order the story takes them, so there is always one clear thread to follow
      const f = S.flags, st = [['Forest', f.bossDead], ['Desert', f.desertDone], ['Coast', f.coastDone], ['Mountains', f.mountDone], ['Sky', f.skyDone]], next = st.findIndex((q) => !q[1]);
      h += '<ol class="stones">' + st.map((q, i) => '<li class="' + (q[1] ? 'done' : i === next ? 'next' : '') + '"><i></i>' + q[0] + '</li>').join('') + '</ol>';
      if (f.prologue) h += '<p>' + (f.won ? 'The Stones are home and the Sleeper is gone.' : f.stolen ? 'Vane holds all five Stones. Take them back.' : 'Five Stones went sour. Set them right one at a time, in this order. Each one opens the road to the next.') + '</p>';
    }
    h += '<h3>Today\'s bounties</h3>' + bountyRows(false);
    h += '<h3>What is left to do</h3>' + (leads.length ? leads.map((l) => '<div class="row"><div><div class="t">' + esc(l[0]) + '</div><div class="s">' + esc(l[1]) + '</div></div></div>').join('') : '<p>Nothing. You have done everything on the frontier for now.</p>');
  } else if (t === 'guide') {
    const c = completion();
    h += '<div class="row lead"><div><div class="pct">' + c.pct + '%</div><div class="s">of the frontier explored</div></div><div class="s" style="text-align:right">' + Object.keys(S.days).length + ' day' + (Object.keys(S.days).length === 1 ? '' : 's') + ' on the frontier<br>' + S.kills + ' creatures calmed</div></div>';
    h += '<div class="meters">' + c.parts.map((p) => '<div><span>' + p.name + '</span><span>' + p.have + ' / ' + p.of + '</span><div class="meter"><i style="width:' + (p.have / p.of) * 100 + '%"></i></div></div>').join('') + '</div>';
    const beasts = Object.keys(CREATURES).filter((k) => !CREATURES[k].minor), met = beasts.filter((k) => S.best[k]), unmet = beasts.length - met.length;
    h += '<h3>Animals</h3>' + met.map((k) => {
      const b = S.best[k], d = CREATURES[k];
      const prog = d.passive ? (studied(k) ? 'Studied' : 'Seen') : d.boss ? (studied(k) ? 'Defeated' : 'Seen') : studied(k) ? 'Studied' : 'Defeated ' + (b.kills || 0) + ' of 5';
      return '<div class="row"><div class="beast"><canvas data-beast="' + k + '" width="112" height="112"></canvas><div><div class="t">' + d.name + '<span class="tag' + (prog === 'Studied' || prog === 'Defeated' ? ' full' : '') + '">' + prog + '</span></div><div class="s">' + d.note + '</div></div></div></div>';
    }).join('');
    if (unmet) h += '<div class="unmet" aria-hidden="true">' + '<i>?</i>'.repeat(Math.min(unmet, 24)) + '</div><p class="s">' + (met.length ? unmet + ' more to find.' : 'No animals yet. Each one you meet is drawn here, with notes on how to handle it.') + '</p>';
    const lore = Object.keys(LORE).filter((k) => S.lore[k]);
    h += '<h3>Notes you have read</h3>' + (lore.length ? lore.map((k) => '<div class="row"><div><div class="t">' + LORE[k].title + '</div><div class="s">' + LORE[k].text.join(' ') + '</div></div></div>').join('') : '<p>None yet. Read signs and tablets, and ask Bram at camp about the Stones.</p>');
  } else {
    const p = S.p;
    h += '<h3>Use</h3><div class="row">' + ico('icon:tonic') + '<div><div class="t">Healing tonic <span class="tag">' + p.tonics + ' of ' + p.maxTonics + '</span></div><div class="s">Restores 3 hearts. Odo brews them, Mira sells them.</div></div><button class="pbtn primary" data-use="tonic"' + (p.tonics < 1 || p.hp >= p.maxHp ? ' disabled' : '') + '>' + (p.hp >= p.maxHp ? 'Full health' : 'Drink') + '</button></div>';
    if (S.tools.lantern) h += '<div class="row">' + ico('icon:lantern') + '<div><div class="t">Lantern</div><div class="s">' + TOOLS.lantern.desc + '</div></div><button class="pbtn primary" data-use="lantern">' + (P.lantern ? 'Turn off' : 'Turn on') + '</button></div>';
    if (S.tools.bow) h += '<div class="row">' + ico('icon:bow') + '<div><div class="t">Hunting Bow <span class="tag">' + S.inv.arrows + ' of 20 arrows</span></div><div class="s">' + TOOLS.bow.desc + '</div></div><button class="pbtn primary" data-use="bow"' + (S.inv.arrows ? '' : ' disabled') + '>Shoot</button></div>';
    if (S.tools.whistle) h += '<div class="row">' + ico('icon:whistle') + '<div><div class="t">Reed Whistle</div><div class="s">' + TOOLS.whistle.desc + '</div></div><button class="pbtn primary" data-use="whistle">Blow</button></div>';
    h += '<h3>Explorer</h3><div class="kit stats"><div><b>' + p.lvl + '</b><span>Level</span></div><div><b>' + p.maxHp + '</b><span>Hearts</span></div><div><b>' + p.maxSt + '</b><span>Stamina</span></div><div><b>' + p.atk + '</b><span>Attack</span></div></div>';
    h += '<h3>Supplies</h3>' + invChips();
    const arm = Object.keys(S.armor), allArm = ['helm', 'coat', 'gloves', 'boots'].filter((k) => ARMOR[k]);
    h += '<h3>Armor <span class="tag' + (arm.length === allArm.length ? ' full' : '') + '">' + arm.length + ' of ' + allArm.length + '</span></h3><div class="armorview"><canvas id="armorCv" width="240" height="300" aria-label="Your explorer wearing the armor found so far"></canvas><div class="armorlist">' +
      allArm.map((k) => '<div class="arow' + (S.armor[k] ? ' on' : '') + '"><i>' + (S.armor[k] ? '&#10003;' : '') + '</i><div><div class="t">' + (S.armor[k] ? ARMOR[k].name : { helm: 'Helm', coat: 'Coat', gloves: 'Gloves', boots: 'Boots' }[k] + ': not found') + '</div><div class="s">' + (S.armor[k] ? 'Worn. Half a heart less from every hit.' : ARMOR_HINT[k]) + '</div></div></div>').join('') + '</div></div>';
    h += '<h3>Keystones</h3><div class="chips">' + Object.keys(SEALS).map((id) => '<span class="chip">' + SEALS[id].stone.replace('the ', '') + ' <b>' + Math.min(SEALS[id].need, S.keys[id] || 0) + ' / ' + SEALS[id].need + '</b></span>').join('') + '</div>';
    const tools = Object.keys(TOOLS).filter((k) => S.tools[k] && k !== 'lantern' && k !== 'whistle' && k !== 'bow');
    h += '<h3>Other gear</h3>' + (tools.length ? tools.map((k) => '<div class="row">' + toolIcon(k) + '<div><div class="t">' + TOOLS[k].name + '</div><div class="s">' + TOOLS[k].desc + '</div></div></div>').join('') : '<p>Nothing else yet.</p>');
    if (S.rested > 0) h += '<p>Well rested: bonus xp on your next ' + S.rested + ' xp.</p>';
  }
  openPanel('journal', h);
  if ($('armorCv')) armorView($('armorCv'));
  if (t === 'map') { drawMap($('mapCanvas')); setMapZoom($('mapCanvas').width === MAP_W * MAP_PX ? Panel.near !== false : null); }
  if (t === 'guide') document.querySelectorAll('canvas[data-beast]').forEach((cv) => {
    const k = cv.dataset.beast, d = CREATURES[k], kd = d.look || k, c = cv.getContext('2d'), sc = d.boss ? 38 / d.r : 2.6;
    c.translate(56, k === 'wisp' ? 96 : 82); c.scale(sc, sc);
    drawCreature(c, { type: k, x: 0, y: 0, r: d.r, hp: 1, maxHp: 1, state: kd === 'snapper' ? 'gasp' : kd === 'skitter' ? 'out' : 'idle', anim: 0.4, spin: 0.4, side: 1, dx: 1, dy: 0, flash: 0, moving: false, rare: false, t: 1 });
  });
}
// The map opens close up, centred on the explorer, and can be dragged around. A dungeon plan always fits.
function setMapZoom(near) {
  const wrap = $('mapWrap'), cv = $('mapCanvas'), b = $('mapZoom');
  wrap.classList.toggle('near', !!near); wrap.classList.toggle('plan', near === null); b.classList.toggle('hidden', near === null); if (near === null) return;
  Panel.near = near; b.textContent = near ? 'Whole map' : 'Zoom in';
  if (!near) return;
  const cave = P.y > OVER_H * TILE && CAVES.concat(ZONES).find((q) => q.id === S.cave), k = cv.offsetWidth / MAP_W;
  wrap.scrollLeft = (cave ? cave.mouth[0] : P.x / TILE) * k - wrap.clientWidth / 2; wrap.scrollTop = (cave ? cave.mouth[1] : P.y / TILE) * k - wrap.clientHeight / 2;
}
$('panel').addEventListener('pointerdown', (ev) => { // a mouse can drag the map; a finger scrolls it by itself
  const w = ev.pointerType === 'mouse' && ev.target.id === 'mapCanvas' && $('mapWrap'); if (!w) return;
  const x = ev.clientX + w.scrollLeft, y = ev.clientY + w.scrollTop, mv = (e) => { w.scrollLeft = x - e.clientX; w.scrollTop = y - e.clientY; }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
});
function bountyRows(claimable) {
  if (!S.daily) return '';
  return S.daily.b.map((b, i) => {
    const done = b.c >= b.n;
    const btn = b.claimed ? '<span class="tag full">Collected</span>' : done ? (claimable ? '<button class="pbtn primary" data-claim="' + i + '">Collect</button>' : '<span class="tag full">Ready at the board</span>') : '<span class="tag">' + b.c + ' of ' + b.n + '</span>';
    return '<div class="row' + (b.claimed ? ' done' : '') + '"><div><div class="t">' + esc(bountyText(b)) + '</div><div class="s">Reward: ' + b.marks + ' coins, ' + b.xp + ' xp' + (b.k === 'rare' ? ', plus the crystal shard it drops' : '') + '</div></div>' + btn + '</div>';
  }).join('');
}
function openBoard() {
  S.flags.sawBoard = 1; ensureDaily(); sfx('talk');
  openPanel('board', head('Bounty board') + '<p>Captain Maren posts three jobs every morning. Come back tomorrow for new ones. Today\'s Elder is marked on your map.</p>' +
    bountyRows(true) + '<h3>You have</h3>' + invChips());
}
function openWorkshop() {
  let h = head("Odo's workshop") + invChips() + '<h3>Brew</h3>';
  const full = S.p.tonics >= S.p.maxTonics;
  h += '<div class="row">' + ico('icon:tonic') + '<div><div class="t">Healing tonic <span class="tag">' + S.p.tonics + ' of ' + S.p.maxTonics + '</span></div><div class="s">Restores 3 hearts</div><div class="cost">' + costHtml({ sunpetal: 2 }) + '</div></div><button class="pbtn primary" data-brew="1"' + (full || S.inv.sunpetal < 2 ? ' disabled' : '') + '>' + (full ? 'Pouch full' : 'Brew') + '</button></div>';
  if (S.flags.reported && !S.flags.bridgeFixed) { const cost = { resin: 6, reed: 6, marks: 25 }; h += '<h3>Build</h3><div class="row"><div><div class="t">Rebuild the Canyon Bridge</div><div class="s">Opens the desert, south of camp.</div><div class="cost">' + costHtml(cost) + '</div></div><button class="pbtn primary" data-bridge="1"' + (canAfford(cost) ? '' : ' disabled') + '>Build</button></div>'; }
  h += '<h3>Upgrades</h3>' + UPGRADES.map((u) => {
    const lvl = S.up[u.id] || 0, cost = u.levels[lvl];
    if (!cost) return '<div class="row done"><div><div class="t">' + u.name + '</div><div class="s">' + u.desc + '</div></div><span class="tag full">Fully improved</span></div>';
    return '<div class="row"><div><div class="t">' + u.name + ' <span class="tag">' + lvl + ' of ' + u.levels.length + '</span></div><div class="s">' + u.desc + '</div><div class="cost">' + costHtml(cost) + '</div></div><button class="pbtn primary" data-up="' + u.id + '"' + (canAfford(cost) ? '' : ' disabled') + '>Make</button></div>';
  }).join('');
  openPanel('workshop', h);
}
const shopIcon = (id) => (id === 'tonic' ? ico('icon:tonic') : id === 'heart' ? ico('icon:heart') : id === 'charm' ? ico('icon:charm') : id === 'shard' ? ico('drop:echo') : ITEMS[id] ? ico('drop:' + id) : ico('icon:shard'));
function openShop() {
  shopDay();
  let h = head('Trading post') + '<div class="purse">' + ico('drop:marks') + '<b>' + S.inv.marks + '</b> coins</div><h3>Buy</h3>';
  h += SHOP_BUY.map((it) => {
    const left = shopLeft(it), can = left > 0 && S.inv.marks >= it.price;
    const why = left <= 0 ? (it.daily ? 'Back tomorrow' : it.id === 'tonic' ? 'Pouch full' : 'Sold out') : it.price + ' coins';
    return '<div class="row' + (left <= 0 ? ' done' : '') + '">' + shopIcon(it.id) + '<div><div class="t">' + it.name + (it.max ? ' <span class="tag">' + left + ' left</span>' : '') + '</div><div class="s">' + it.desc + '</div></div><button class="pbtn primary" data-buy="' + it.id + '"' + (can ? '' : ' disabled') + '>' + why + '</button></div>';
  }).join('');
  h += '<h3>Sell</h3>' + Object.keys(SHOP_SELL).map((k) => '<div class="row">' + ico('drop:' + k) + '<div><div class="t">' + ITEMS[k].name + ' <span class="tag">' + S.inv[k] + '</span></div><div class="s">' + SHOP_SELL[k] + ' coins each</div></div><div class="pair"><button class="pbtn" data-sell="' + k + '"' + (S.inv[k] ? '' : ' disabled') + '>Sell 1</button><button class="pbtn" data-sellall="' + k + '"' + (S.inv[k] ? '' : ' disabled') + '>All</button></div></div>').join('');
  openPanel('shop', h);
}
function openFire(p) {
  S.fires[p.fire] = 1;
  const others = Object.keys(FIRES).filter((id) => id !== p.fire && S.fires[id]);
  openPanel('fire', head('Campfire: ' + FIRES[p.fire]) +
    '<div class="row lead"><div><div class="t">Rest</div><div class="s">Heals you, saves your progress, and makes this the fire you wake up at. Animals you beat come back.</div></div><button class="pbtn primary" data-fire="rest:' + p.fire + '">Rest</button></div>' +
    '<h3>Travel</h3>' + (others.length ? others.map((id) => '<div class="row"><div><div class="t">' + FIRES[id] + '</div><div class="s">Walk the old road between the fires.</div></div><button class="pbtn" data-fire="go:' + id + '">Travel</button></div>').join('') : '<p>Rest at other campfires out in the world and you can travel between them from here.</p>'));
}
// ---------- Opening story, shown on a new game and replayable from the menu ----------
const INTRO = [
  { scene: 'golden', text: 'Long ago, a people called the Stonekeepers raised five Humming Stones: one in the meadow, one in the forest, one in the marsh, one in the desert and one in the mountains.',
    draw: (c) => { [92, 186, 280, 374, 468].forEach((x, i) => { c.save(); c.translate(x, 188 + Math.abs(i - 2) * 5); c.scale(0.72, 0.72); drawProp(c, { kind: 'stone', x: 0, y: 0, set: 9 }); c.restore(); }); } },
  { scene: 'night', text: 'Together the five Stones hum one steady note, like a lullaby. It keeps something enormous asleep beneath the northern mountains. The Stonekeepers called it the Sleeper.',
    draw: (c) => { c.save(); c.translate(280, 206); c.scale(1.1, 1.1); drawProp(c, { kind: 'door', x: 0, y: 0 }); c.restore(); } },
  { scene: 'sour', text: 'A month ago the note turned sour. Animals that hear it turn wild. Their eyes glow purple, they attack on sight, and every evening they drift north toward the mountains.',
    draw: (c) => { [[150, 180, 'hog'], [300, 150, 'wisp'], [430, 185, 'hog']].forEach(([x, y, t], i) => { c.save(); c.translate(x, y); c.scale(2.4, 2.4); drawCreature(c, { type: t, x: 0, y: 0, r: CREATURES[t].r, hp: 1, maxHp: 1, state: i === 0 ? 'windup' : 'idle', anim: 0.3 + i, dx: i === 2 ? -1 : 1, dy: 0, flash: 0, moving: false, rare: false, t: 0.3 }); c.restore(); }); } },
  { scene: 'morning', text: 'You are an explorer. Captain Maren of Base Camp, the last village on the frontier, has sent for you. Find out which Stones have gone wrong, set them right, and let the Sleeper rest.',
    draw: (c) => { c.save(); c.translate(250, 185); c.scale(2.2, 2.2); drawProp(c, { kind: 'campfire', x: 0, y: 0 }); c.restore(); c.save(); c.translate(390, 196); c.scale(2.4, 2.4); drawNPC(c, { who: 'maren', x: 0, y: 0, hx: 0 }); c.restore(); c.save(); c.translate(150, 198); c.scale(2.4, 2.4); c.translate(-P.x, -P.y); const st = [P.state, P.moving, P.inv, P.power]; P.state = 'move'; P.moving = false; P.inv = 0; P.power = 0; drawPlayer(c); [P.state, P.moving, P.inv, P.power] = st; c.restore(); } },
];
let introDone = null;
function showIntro(i, done) {
  if (done !== undefined) introDone = done;
  const p = INTRO[i];
  openPanel('intro', '<canvas id="introCv" width="1120" height="440"></canvas><div class="tale"><p>' + p.text + '</p>' +
    '<div class="foot"><button class="pbtn quiet" data-intro="skip">Skip</button><span class="dots" aria-label="' + (i + 1) + ' of ' + INTRO.length + '">' + INTRO.map((q, j) => '<i' + (j === i ? ' class="on"' : '') + '></i>').join('') + '</span><button class="pbtn primary" data-intro="' + (i + 1) + '">' + (i < INTRO.length - 1 ? 'Next' : 'Begin') + '</button></div></div>', true);
  const c = $('introCv').getContext('2d');
  c.scale(2, 2); paintVista(c, 560, 220, p.scene || 'morning');
  p.draw(c);
}
function endIntro() { Panel.locked = false; closePanel(); const d = introDone; introDone = null; if (d) d(); }
function showLevelUp() {
  sfx('level'); burst(P.x, P.y - 20, '#8fb8ff', 24, 120, 3, 0.8); sparkleFx(P.x, P.y - 20, '#ffe27a', 12, 26);
  openPanel('level', '<div class="lvlhead"><b>' + S.p.lvl + '</b><h2>Level up</h2><p>Choose one improvement to keep.</p></div><div class="lvlup">' +
    LEVEL_CHOICES.map((c) => '<button data-level="' + c.id + '" class="' + c.id + '"><i>' + ICONS[c.icon] + '</i><div><b>' + c.name + '</b><span>' + c.desc + '</span></div></button>').join('') + '</div>', true);
}
function openMenu() {
  const k = (q, n) => '<span><kbd>' + q + '</kbd>' + n + '</span>';
  openPanel('menu', head('Paused') +
    '<button class="pbtn primary wide" data-act="close">Resume</button>' +
    '<div class="row"><div><div class="t">Sound</div></div><button class="switch" role="switch" aria-checked="' + !Sound.muted + '" data-act="sound" aria-label="Sound"><i></i></button></div>' +
    '<div class="row"><div><div class="t">Save</div><div class="s">The game also saves by itself when you rest, find things, and every few seconds.</div></div><button class="pbtn" data-act="save">Save now</button></div>' +
    '<h3>Controls</h3>' + (Game.touch ? '<p>Drag anywhere on the left to move. The big button attacks. The others dodge, interact and use your tools.</p>'
      : '<div class="keylist">' + k('WASD', 'Move') + k('J', 'Attack') + k('K', 'Dodge') + k('E', 'Interact') + k('H', 'Drink tonic') + k('L', 'Lantern') + k('F', 'Whistle') + k('U', 'Bow') + k('M', 'Journal') + k('B', 'Bag') + k('Esc', 'Pause') + '</div>') +
    '<p>Dodging passes through attacks and costs stamina. Rest at a campfire to heal and save. Creatures return when you rest.</p>' +
    '<h3>Expedition</h3><div class="row"><div><div class="t">Opening story</div><div class="s">Watch it again.</div></div><button class="pbtn" data-act="story">Replay</button></div>' +
    '<div class="row"><div><div class="t">Start over</div><div class="s">Erases this expedition for good.</div></div><button class="pbtn danger" data-act="erase">Erase save</button></div>');
}
function showEnding() { // shown once, right after the last scene
  bannerQ.length = 0; // the card says it better than a passing title
  const days = Object.keys(S.days).length;
  openPanel('ending', '<canvas id="introCv" width="1120" height="440"></canvas><div class="tale"><h2>The End</h2><p>Thank you for playing Frontier.</p><div class="kit stats"><div><b>' + S.p.lvl + '</b><span>Level</span></div><div><b>' + completion().pct + '%</b><span>Explored</span></div><div><b>' + S.kills + '</b><span>Calmed</span></div><div><b>' + days + '</b><span>' + (days === 1 ? 'Day' : 'Days') + '</span></div></div><button class="pbtn primary wide" data-act="close">Keep exploring</button></div>', true);
  const c = $('introCv').getContext('2d'); c.scale(2, 2); paintVista(c, 560, 220, 'morning'); INTRO[0].draw(c); sfx('level');
}

$('panel').addEventListener('click', (ev) => {
  const el = ev.target.closest('button');
  if (!el) return;
  const d = el.dataset;
  if (d.act === 'close') { sfx('back'); return closePanel(); }
  if (!d.intro && !d.level && !d.claim) sfx('ui');
  if (d.tab) return openJournal(d.tab);
  if (d.claim) { claimBounty(+d.claim); return openBoard(); }
  if (d.brew) { brewTonic(); return openWorkshop(); }
  const bump = (sel) => { const b = $('panel').querySelector(sel); if (b) b.classList.add('bump'); const c = $('panel').querySelector('.purse'); if (c) c.classList.add('bump'); };
  if (d.buy) { shopBuy(d.buy); openShop(); return bump('[data-buy="' + d.buy + '"]'); }
  if (d.sell) { shopSell(d.sell, false); openShop(); return bump('[data-sell="' + d.sell + '"]'); }
  if (d.sellall) { shopSell(d.sellall, true); openShop(); return bump('[data-sellall="' + d.sellall + '"]'); }
  if (d.bridge) { if (canAfford({ resin: 6, reed: 6, marks: 25 })) { pay({ resin: 6, reed: 6, marks: 25 }); closePanel(); fixBridge(false); } return; }
  if (d.use) { closePanel(); Input.press(d.use); return; }
  if (d.intro) { sfx('talk'); if (d.intro === 'skip' || +d.intro >= INTRO.length) return endIntro(); return showIntro(+d.intro); }
  if (d.act === 'story') return showIntro(0, null);
  if (d.fire) { const [what, id] = d.fire.split(':'); closePanel(); if (what === 'rest') { S.home = id; rest(); } else travel(id); return; }
  if (d.up) { buyUpgrade(UPGRADES.find((u) => u.id === d.up)); return openWorkshop(); }
  if (d.level) { sfx('solve'); applyLevelChoice(d.level); Game.pendingLevels--; saveState(); closePanel(); return; }
  if (d.act === 'sound') { Sound.muted = !Sound.muted; audioInit(); sfx('ui'); return openMenu(); }
  if (d.act === 'zoom') return setMapZoom(!Panel.near);
  if (d.act === 'save') { saveState(); el.textContent = 'Saved'; return; }
  if (d.act === 'erase') {
    if (el.dataset.sure) { wipeSave(); location.reload(); return; }
    el.dataset.sure = '1'; el.textContent = 'Tap again to erase';
  }
});
$('overlay').addEventListener('click', (ev) => { if (ev.target === $('overlay') && !Panel.locked) { sfx('back'); closePanel(); } });
$('dialog').addEventListener('click', (ev) => { const b = ev.target.closest('[data-topic]'); if (b) pickTopic(+b.dataset.topic); else advanceDialog(); });
$('btnJournal').addEventListener('click', () => { audioInit(); openJournal(bountiesReady() ? 'leads' : 'map'); });
$('objective').addEventListener('click', () => {
  clearTimeout(objPeek); S.objHide = S.objHide ? 0 : 1; setObjMini(); sfx('ui');
  if (S.objHide && !S.tips.objHide) { S.tips.objHide = 1; toast('Hidden. Tap the arrow to bring it back, or open the journal and look under Quests.', 4500); }
  saveState();
});
$('btnMenu').addEventListener('click', () => { audioInit(); openMenu(); });
$('btnBag').addEventListener('click', () => { audioInit(); openJournal('pack'); });
$('hud').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) b.blur(); }); // so Enter and Space go back to playing
$('btnBag').innerHTML = ICONS.bag;
$('btnJournal').innerHTML = ICONS.map; $('btnMenu').innerHTML = ICONS.menu; $('objArrow').innerHTML = ICONS.arrow;
$('tAtk').innerHTML = ICONS.sword; $('tDodge').innerHTML = ICONS.dash; $('tAct').insertAdjacentHTML('beforeend', ICONS.hand);
$('tTonic').insertAdjacentHTML('beforeend', ICONS.flask); $('tLantern').innerHTML = ICONS.lantern; $('tWhistle').innerHTML = ICONS.whistle;

// ---------- Keyboard ----------
const KEYMAP = { KeyJ: 'attack', Space: 'attack', KeyK: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyE: 'act', Enter: 'act', KeyL: 'lantern', KeyQ: 'lantern', KeyF: 'whistle', KeyR: 'whistle', KeyH: 'tonic', KeyU: 'bow', KeyI: 'bow' };
function moveFocus(box, code) { // arrow keys step through the buttons of a panel or a list of questions
  const step = code === 'ArrowDown' || code === 'ArrowRight' ? 1 : code === 'ArrowUp' || code === 'ArrowLeft' ? -1 : 0; if (!step) return false;
  const all = [...box.querySelectorAll('button:not(:disabled)')], at = all.indexOf(document.activeElement); if (!all.length) return true;
  const el = all[at < 0 ? (step > 0 ? 0 : all.length - 1) : (at + step + all.length) % all.length]; el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); sfx('ui'); return true;
}
addEventListener('keydown', (ev) => {
  if (Game.mode !== 'play') return;
  if (Game.touch && !ev.repeat) { Game.touch = false; $('touch').classList.add('hidden'); renderKeys(); }
  audioInit();
  const a = KEYMAP[ev.code];
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(ev.code)) ev.preventDefault();
  if (ev.code === 'Escape') { if (Panel.open) { if (!Panel.locked) { sfx('back'); closePanel(); } } else if (Dlg.menu) pickTopic(-1); else if (!Dlg.pages) openMenu(); return; }
  if (Dlg.pages) {
    if (ev.repeat) return;
    if (Dlg.menu) { if (moveFocus($('dlgChoices'), ev.code)) return; if (ev.code === 'KeyE' && document.activeElement.dataset.topic) return document.activeElement.click(); const n = ev.code.startsWith('Digit') ? +ev.code.slice(5) : 0; if (n >= 1 && n <= Dlg.topics.length) pickTopic(n - 1); return; }
    if (a === 'act' || a === 'attack') advanceDialog();
    return;
  }
  if (Panel.open) {
    if (Panel.kind === 'intro' && !ev.repeat && (a === 'act' || a === 'attack')) { const b = document.querySelector('[data-intro]:not([data-intro=skip])'); if (b) b.click(); return; }
    if (Panel.kind === 'level' && /^Digit[123]$/.test(ev.code)) { const b = document.querySelectorAll('[data-level]')[+ev.code.slice(5) - 1]; if (b) b.click(); return; }
    if (moveFocus($('panel'), ev.code)) return;
    if (ev.code === 'Space' && $('panel').contains(document.activeElement) && !ev.repeat) return document.activeElement.click();
    if (['KeyM', 'KeyB', 'Tab'].includes(ev.code) && !Panel.locked) { sfx('back'); closePanel(); }
    return;
  }
  if (ev.code === 'KeyM' || ev.code === 'Tab') return openJournal();
  if (ev.code === 'KeyB') return openJournal('pack');
  Input.keys[ev.code] = true;
  if (a && !ev.repeat) Input.press(a);
});
addEventListener('keyup', (ev) => { Input.keys[ev.code] = false; });
addEventListener('blur', () => { Input.keys = {}; Input.sx = Input.sy = 0; });

// ---------- Touch ----------
function setupTouch() {
  Game.touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  const zone = $('stickZone'), base = $('stickBase'), knob = $('stickKnob');
  let id = null, bx = 0, by = 0;
  const R = 46;
  const end = () => { id = null; Input.sx = Input.sy = 0; knob.style.transform = ''; base.style.left = ''; base.style.top = ''; base.style.bottom = ''; };
  zone.addEventListener('pointerdown', (ev) => {
    if (id !== null) return;
    audioInit(); id = ev.pointerId; zone.setPointerCapture(id);
    const r = zone.getBoundingClientRect(), half = base.offsetWidth / 2;
    bx = clamp(ev.clientX, r.left + half + 6, r.right - half); by = clamp(ev.clientY, r.top + half, r.bottom - half - 6);
    base.style.left = bx - r.left - half + 'px'; base.style.top = by - r.top - half + 'px'; base.style.bottom = 'auto';
    ev.preventDefault();
  });
  zone.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== id) return;
    let dx = ev.clientX - bx, dy = ev.clientY - by;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
    Input.sx = dx / R; Input.sy = dy / R;
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  });
  zone.addEventListener('pointerup', (ev) => { if (ev.pointerId === id) end(); });
  for (const q of ['pointercancel', 'lostpointercapture']) zone.addEventListener(q, (ev) => { if (ev.pointerId === id) end(); });
  const bind = (elId, name, hold) => {
    const el = $(elId);
    el.addEventListener('pointerdown', (ev) => { ev.preventDefault(); audioInit(); if (Dlg.pages) return advanceDialog(); Input.press(name); if (hold) Input.keys['touch_' + name] = true; el.classList.add('down'); });
    const up = () => { Input.keys['touch_' + name] = false; el.classList.remove('down'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  };
  bind('tAtk', 'attack', true); bind('tDodge', 'dodge'); bind('tAct', 'act'); bind('tTonic', 'tonic'); bind('tLantern', 'lantern'); bind('tWhistle', 'whistle'); bind('tBow', 'bow'); $('tBow').insertAdjacentHTML('beforeend', ICONS.bow);
  addEventListener('touchstart', () => { if (!Game.touch && Game.mode === 'play') { Game.touch = true; $('touch').classList.remove('hidden'); renderKeys(); } }, { passive: true });
  view.addEventListener('pointerdown', (ev) => { if (Game.mode === 'play' && (ev.pointerType === 'mouse' || Dlg.pages)) { audioInit(); if (Dlg.pages) advanceDialog(); else Input.press('attack'); } });
  document.addEventListener('contextmenu', (ev) => ev.preventDefault());
}

function readInput() {
  const k = Input.keys;
  let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
  if (x || y) { const m = Math.hypot(x, y); x /= m; y /= m; } else { x = Input.sx; y = Input.sy; }
  if (Saga.lock) Input.pressed = {};
  if (uiBusy() || Game.cine || Game.dead > 0 || Saga.lock) { x = 0; y = 0; }
  Input.mx = x; Input.my = y;
  if ((k.KeyJ || k.Space || k.touch_attack) && P.atkCd <= 0 && P.state === 'move' && !uiBusy()) Input.press('attack'); // hold to keep swinging
}

/** The explorer as he stands now, drawn large in the pack, wearing whatever armor has been found. */
function armorView(cv) {
  const c = cv.getContext('2d'), w = cv.width, h = cv.height, z = 5.2;
  c.clearRect(0, 0, w, h);
  const g = c.createRadialGradient(w / 2, h * 0.5, 10, w / 2, h * 0.5, w * 0.7); g.addColorStop(0, 'rgba(255,233,160,.22)'); g.addColorStop(1, 'rgba(255,233,160,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(12,12,50,.35)'; c.beginPath(); c.ellipse(w / 2, h - 34, 62, 13, 0, 0, Math.PI * 2); c.fill();
  const keep = [P.x, P.y, P.fx, P.fy, P.state, P.moving, P.inv, P.power, P.lantern, P.swim, P.walk];
  c.save(); c.translate(w / 2, h - 38); c.scale(z, z); P.x = P.y = 0; P.fx = 0; P.fy = 1; P.state = 'move'; P.moving = false; P.inv = P.power = 0; P.lantern = false; P.swim = false; P.walk = 0;
  try { drawPlayer(c); } finally { [P.x, P.y, P.fx, P.fy, P.state, P.moving, P.inv, P.power, P.lantern, P.swim, P.walk] = keep; c.restore(); }
}
