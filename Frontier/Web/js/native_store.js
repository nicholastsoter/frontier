/* Keeps the save safe inside the iPhone app.
   The game saves to the web view's own storage (localStorage). The app shell also keeps a copy of every save in the app's own
   documents area, which iOS backs up and does not clear. On launch the shell hands those copies back as window.__nativeStore, and
   if the web view has lost its save, or holds an older one, the copy is put back before the game reads it.
   In a browser (the artifact, the website) there is no shell and this file does nothing. Loaded first, before state.js. */
(function () {
  var shell = null, copies = window.__nativeStore || null;
  try { shell = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.store; } catch (e) { shell = null; }
  function stamp(text) { try { var v = JSON.parse(text); return v && typeof v === 'object' ? +v.lastSeen || 0 : 0; } catch (e) { return 0; } }
  if (copies) {
    for (var k in copies) {
      if (typeof copies[k] !== 'string' || k.indexOf('frontier') !== 0) continue;
      try { var cur = localStorage.getItem(k); if (cur === null || stamp(copies[k]) > stamp(cur)) localStorage.setItem(k, copies[k]); } catch (e) { /* storage unavailable */ }
    }
  }
  if (!shell) return;
  var set = Storage.prototype.setItem, rem = Storage.prototype.removeItem;
  function send(key, value) { try { shell.postMessage({ key: String(key), value: value }); } catch (e) { /* the shell is gone: the web copy still stands */ } }
  Storage.prototype.setItem = function (k, v) { set.call(this, k, v); if (this === window.localStorage && String(k).indexOf('frontier') === 0) send(k, String(v)); };
  Storage.prototype.removeItem = function (k) { rem.call(this, k); if (this === window.localStorage && String(k).indexOf('frontier') === 0) send(k, null); };
  // anything already saved before this version existed gets its first copy now
  try { for (var i = 0; i < localStorage.length; i++) { var key = localStorage.key(i); if (key && key.indexOf('frontier') === 0 && !(copies && copies[key] === localStorage.getItem(key))) send(key, localStorage.getItem(key)); } } catch (e) { /* ignore */ }
})();
