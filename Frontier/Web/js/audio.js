'use strict';
/* audio.js: tiny synth so the game needs no sound files. sfx('name') plays a cue. */
const Sound = { ctx: null, muted: false, master: null };

function audioInit() {
  if (Sound.ctx) { if (Sound.ctx.state === 'suspended') Sound.ctx.resume().catch(() => {}); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    Sound.ctx = new AC();
    Sound.master = Sound.ctx.createGain();
    Sound.master.gain.value = 0.55;
    // A gentle limiter keeps a busy fight from getting harsh, and a short echo gives the musical cues some air.
    const lim = Sound.ctx.createDynamicsCompressor(); lim.threshold.value = -16; lim.knee.value = 12; lim.ratio.value = 5; lim.attack.value = 0.004; lim.release.value = 0.16;
    Sound.master.connect(lim); lim.connect(Sound.ctx.destination);
    const inp = Sound.ctx.createGain(), d = Sound.ctx.createDelay(0.5), fb = Sound.ctx.createGain(), lp = Sound.ctx.createBiquadFilter(), out = Sound.ctx.createGain();
    d.delayTime.value = 0.17; fb.gain.value = 0.34; lp.type = 'lowpass'; lp.frequency.value = 2200; out.gain.value = 0.32;
    inp.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(out); out.connect(Sound.master); Sound.echo = inp;
  } catch (e) { Sound.ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0, air = 0) {
  const ac = Sound.ctx;
  if (!ac || Sound.muted) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (type === 'square' || type === 'sawtooth') { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(5200, freq * 6 + 500); o.connect(f); f.connect(g); } else o.connect(g); // take the buzz off the harsh waves
  g.connect(Sound.master);
  if (air) { const a = ac.createGain(); a.gain.value = air; g.connect(a); a.connect(Sound.echo); }
  o.start(t); o.stop(t + dur + 0.03);
}
let noiseBuf = null;
function noise(dur, vol = 0.15, freq = 1200, delay = 0, slide = 0, q = 1) {
  const ac = Sound.ctx;
  if (!ac || Sound.muted) return;
  if (!noiseBuf || noiseBuf.sampleRate !== ac.sampleRate) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } // one second of hiss, shared by every cue
  const t = ac.currentTime + delay, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noiseBuf; src.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(freq, t);
  if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(Sound.master); src.start(t, Math.random() * 0.9); src.stop(t + dur + 0.02);
}
/** A struck bell or glass note: a soft body with a quiet high partial that dies first. */
function pluck(freq, dur, vol, delay = 0) { tone(freq, dur, 'triangle', vol, 0, delay, 0.5); tone(freq * 2.01, dur * 0.45, 'sine', vol * 0.35, 0, delay, 0.3); }

const PILLAR_NOTES = [0, 392, 440, 523.25, 587.33];
const SFX = {
  swing: () => { const v = 0.9 + Math.random() * 0.2; noise(0.13, 0.085, 1100 * v, 0, 1900, 1.6); },
  hit: () => { const v = 0.94 + Math.random() * 0.12; tone(210 * v, 0.09, 'triangle', 0.22, -110); noise(0.07, 0.17, 1700 * v, 0, -900); tone(88, 0.1, 'sine', 0.2, -30); },
  clink: () => tone(1400, 0.06, 'triangle', 0.1, -300),
  kill: () => { noise(0.2, 0.15, 900, 0, -600); tone(300, 0.13, 'triangle', 0.15, 340); pluck(784, 0.2, 0.06, 0.08); },
  hurt: () => { tone(190, 0.24, 'sawtooth', 0.17, -120); noise(0.13, 0.16, 500, 0, -260); tone(70, 0.2, 'sine', 0.26, -25); },
  dodge: () => noise(0.2, 0.1, 900, 0, 2600, 1.2),
  pick: () => { pluck(880, 0.09, 0.1); pluck(1320, 0.16, 0.09, 0.055); },
  cut: () => { noise(0.07, 0.085, 3600 + Math.random() * 1200, 0, -1800, 1.5); },
  xp: () => tone(1180, 0.05, 'sine', 0.06),
  step: (wet) => (wet ? noise(0.09, 0.035, 900, 0, 700, 2) : noise(0.045, 0.028, 260 + Math.random() * 120, 0, -90, 1.4)),
  talk: () => tone(480 + Math.random() * 70, 0.05, 'triangle', 0.07, 60),
  open: () => { noise(0.16, 0.09, 420, 0, 500, 3); tone(105, 0.12, 'sine', 0.2, -30, 0.1); [392, 523, 659, 988].forEach((f, i) => pluck(f, i === 3 ? 0.55 : 0.2, 0.12, 0.14 + i * 0.075)); },
  item: () => [523, 659, 784, 1047, 1319].forEach((f, i) => pluck(f, i > 2 ? 0.8 : 0.2, 0.14, [0, 0.1, 0.2, 0.32, 0.32][i])),
  level: () => { [392, 523, 659, 784].forEach((f, i) => pluck(f, 0.24, 0.13, i * 0.08)); [523, 659, 1047].forEach((f) => pluck(f, 0.95, 0.09, 0.36)); noise(0.5, 0.025, 5200, 0.36, 2600); },
  discover: () => { pluck(587, 0.35, 0.12); pluck(880, 0.8, 0.12, 0.16); pluck(1175, 0.9, 0.05, 0.3); },
  buzz: () => tone(110, 0.3, 'sawtooth', 0.12, -30),
  whistle: () => { tone(1320, 0.18, 'sine', 0.14, 200); tone(1760, 0.3, 'sine', 0.12, -150, 0.16); },
  charge: () => tone(240, 0.5, 'sawtooth', 0.05, 260),
  spark: () => tone(900, 0.16, 'square', 0.06, -500),
  snap: () => { noise(0.1, 0.2, 700); tone(120, 0.12, 'square', 0.12, -40); },
  bonk: () => { tone(90, 0.2, 'sine', 0.25, -30); noise(0.1, 0.15, 300); },
  push: () => { noise(0.24, 0.16, 190, 0, 90, 2); noise(0.18, 0.07, 700, 0.02, -300, 2); tone(72, 0.14, 'sine', 0.2, -18, 0.17); },
  solve: () => [523, 659, 784, 1047, 1319].forEach((f, i) => pluck(f, 0.55, 0.12, i * 0.11)),
  roar: () => { tone(80, 0.8, 'sawtooth', 0.22, 60); noise(0.7, 0.18, 260); },
  rest: () => { [262, 330, 392, 523].forEach((f, i) => pluck(f, 1.1, 0.085, i * 0.17)); },
  lantern: () => tone(700, 0.08, 'triangle', 0.1, 300),
  bell: () => { tone(196, 1.7, 'sine', 0.2, -4, 0, 0.6); tone(392.5, 1.2, 'sine', 0.08, 0, 0, 0.4); tone(541, 0.7, 'sine', 0.035); },
  deny: () => { tone(196, 0.09, 'triangle', 0.14, -20); tone(156, 0.13, 'triangle', 0.13, -20, 0.09); },
  coin: () => { pluck(1568, 0.09, 0.055); pluck(2093, 0.24, 0.06, 0.06); },
  // the interface: short wooden taps, quieter than anything in the world
  ui: () => { tone(620, 0.045, 'triangle', 0.09, -120); noise(0.018, 0.03, 2600); },
  panel: () => { noise(0.13, 0.035, 900, 0, 1500); tone(330, 0.09, 'triangle', 0.07, 120); },
  back: () => { noise(0.1, 0.028, 1900, 0, -1200); tone(392, 0.08, 'triangle', 0.065, -130); },
  blip: () => tone(330 + Math.random() * 46, 0.028, 'triangle', 0.026),
  start: () => { [392, 587, 784, 1175].forEach((f, i) => pluck(f, 0.9, 0.09, i * 0.09)); },
  heal: () => { [659, 784, 988].forEach((f, i) => pluck(f, 0.3, 0.085, i * 0.06)); },
  fall: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, -14, i * 0.2, 0.5)); },
};
// In the iPhone app the native shell listens for these and plays a haptic tap. In a browser this does nothing.
const HAPTIC = { hit: 'light', cut: 'light', push: 'light', kill: 'medium', bonk: 'medium', open: 'medium', snap: 'medium', hurt: 'heavy', roar: 'heavy', item: 'success', level: 'success', solve: 'success' };
function haptic(name) {
  try { const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.haptic; if (h && HAPTIC[name]) h.postMessage(HAPTIC[name]); } catch (e) { /* not in the app */ }
}
const cueAt = {};
function sfx(name, arg) {
  haptic(name);
  if (!Sound.ctx || Sound.muted) return;
  if (name === 'chime') { const n = PILLAR_NOTES[arg] || 440; tone(n, 1, 'sine', 0.2, 0, 0, 0.5); tone(n * 2, 0.5, 'sine', 0.06, 0, 0, 0.3); tone(n * 3.01, 0.22, 'sine', 0.025); return; }
  const f = SFX[name], now = Sound.ctx.currentTime;
  if (!f || now - (cueAt[name] || -1) < 0.035) return; // three hits in one frame should sound like one, not three times as loud
  cueAt[name] = now; f(arg);
}
