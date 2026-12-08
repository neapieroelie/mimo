// Mimo's sound: one Web Audio context, a master volume (the slider in Settings),
// a music bus and an effects bus, plus small synthesised sound effects.
// Browsers only allow sound after the player has clicked or pressed a key, so the
// context starts on the first interaction.
import { useUI } from '../ui/uiStore.js';

let ctx = null;
let master = null;
let musicBus = null;
let fxBus = null;
let noiseBuf = null;

export function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.connect(ctx.destination);
  musicBus = ctx.createGain();
  musicBus.connect(master);
  fxBus = ctx.createGain();
  fxBus.connect(master);
  applyVolume();
  return ctx;
}
export const buses = () => (audio() ? { master, music: musicBus, fx: fxBus } : null);

/** Volume slider 0–100 → gentle curve. Pausing quiets the room's sounds (not the music). */
function applyVolume() {
  if (!ctx) return;
  const ui = useUI.getState();
  const v = Math.max(0, Math.min(100, ui.volume ?? 70)) / 100;
  master.gain.setTargetAtTime(v * v, ctx.currentTime, 0.05);
  fxBus.gain.setTargetAtTime(ui.menu === 'settings' ? 0 : 1, ctx.currentTime, 0.08);
}
useUI.subscribe(applyVolume);

// start on the first click / key (browser autoplay rules)
if (typeof window !== 'undefined') {
  const wake = () => { const c = audio(); if (c && c.state === 'suspended') c.resume(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => window.addEventListener(e, wake, { capture: true }));
}

/** Two seconds of white noise, shared by everything that needs hiss, splash or crackle. */
export function noise() {
  if (noiseBuf || !audio()) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

export const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

/** A short note: osc type, frequency, start time, length, peak gain, into `out`. */
export function tone(out, { type = 'sine', freq, t, dur = 0.3, gain = 0.2, attack = 0.005, glide = null, detune = 0 }) {
  const c = audio();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
  o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** A burst of filtered noise (splash, snare, hiss…). */
export function hiss(out, { t, dur = 0.2, gain = 0.2, type = 'bandpass', freq = 2000, q = 1, endFreq = null, attack = 0.005 }) {
  const c = audio();
  const s = c.createBufferSource();
  s.buffer = noise();
  s.loop = true;
  const f = c.createBiquadFilter();
  f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (endFreq) f.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random());
  s.stop(t + dur + 0.05);
}

/** A looping filtered noise (running water, sizzling) you can fade in and out. Returns { stop }. */
export function loopNoise({ type = 'bandpass', freq = 1200, q = 0.8, gain = 0.1, wobble = 0 }) {
  const c = audio();
  if (!c) return { stop() {}, level() {} };
  const s = c.createBufferSource();
  s.buffer = noise(); s.loop = true;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.value = 0.0001;
  s.connect(f).connect(g).connect(fxBus);
  s.start();
  g.gain.setTargetAtTime(gain, c.currentTime, 0.15);
  let lfo = null;
  if (wobble) {
    lfo = c.createOscillator(); const lg = c.createGain();
    lfo.frequency.value = wobble; lg.gain.value = gain * 0.5;
    lfo.connect(lg).connect(g.gain); lfo.start();
  }
  return {
    level(v) { g.gain.setTargetAtTime(gain * v, c.currentTime, 0.1); },
    stop() {
      g.gain.setTargetAtTime(0.0001, c.currentTime, 0.12);
      setTimeout(() => { try { s.stop(); lfo?.stop(); } catch { /* already stopped */ } }, 600);
    },
  };
}

/* ── sound effects ─────────────────────────────────────── */
const SFX = {
  click(t) { tone(fxBus, { type: 'square', freq: 1800, t, dur: 0.03, gain: 0.05 }); tone(fxBus, { type: 'sine', freq: 900, t: t + 0.015, dur: 0.05, gain: 0.06 }); },
  boing(t) { tone(fxBus, { type: 'sine', freq: 180, glide: 420, t, dur: 0.22, gain: 0.18 }); tone(fxBus, { type: 'triangle', freq: 360, glide: 600, t, dur: 0.18, gain: 0.05 }); },
  plop(t) { tone(fxBus, { type: 'sine', freq: 520, glide: 260, t, dur: 0.12, gain: 0.12 }); },
  pop(t) { tone(fxBus, { type: 'sine', freq: 700, glide: 1300, t, dur: 0.08, gain: 0.1 }); },
  splash(t) {
    hiss(fxBus, { t, dur: 0.6, gain: 0.25, type: 'bandpass', freq: 1400, q: 0.6, endFreq: 500 });
    for (let i = 0; i < 6; i++) tone(fxBus, { type: 'sine', freq: 400 + Math.random() * 500, glide: 900 + Math.random() * 600, t: t + 0.05 + Math.random() * 0.5, dur: 0.07, gain: 0.05 });
  },
  flush(t) {
    hiss(fxBus, { t, dur: 1.8, gain: 0.22, type: 'bandpass', freq: 600, q: 0.7, endFreq: 1800, attack: 0.2 });
    hiss(fxBus, { t: t + 0.3, dur: 1.4, gain: 0.12, type: 'lowpass', freq: 400, q: 0.5 });
  },
  whoosh(t) { hiss(fxBus, { t, dur: 0.5, gain: 0.12, type: 'bandpass', freq: 400, q: 1.5, endFreq: 2400, attack: 0.15 }); },
  steam(t) { hiss(fxBus, { t, dur: 1.2, gain: 0.1, type: 'highpass', freq: 3000, q: 0.5, attack: 0.15 }); },
  chime(t) { [0, 4, 7].forEach((n, i) => tone(fxBus, { type: 'sine', freq: midi(84 + n), t: t + i * 0.06, dur: 0.6, gain: 0.05 })); },
  thud(t) { tone(fxBus, { type: 'sine', freq: 120, glide: 60, t, dur: 0.15, gain: 0.15 }); },
  /** phone vibrating on a table: two short low buzzes */
  buzz(t) { [0, 0.22].forEach((d) => tone(fxBus, { type: 'sawtooth', freq: 95, t: t + d, dur: 0.14, gain: 0.05, attack: 0.01 })); },
  /** money back in the jar */
  coin(t) { tone(fxBus, { type: 'square', freq: midi(88), t, dur: 0.07, gain: 0.03 }); tone(fxBus, { type: 'square', freq: midi(95), t: t + 0.07, dur: 0.2, gain: 0.03 }); },
  /** a to-do ticked off: a bright little two-note ding */
  tick(t) { tone(fxBus, { type: 'sine', freq: midi(84), t, dur: 0.12, gain: 0.07 }); tone(fxBus, { type: 'sine', freq: midi(91), t: t + 0.09, dur: 0.3, gain: 0.07 }); },
  /** uh-oh: something was forgotten (two notes going down) */
  uhoh(t) { tone(fxBus, { type: 'triangle', freq: midi(67), t, dur: 0.16, gain: 0.08 }); tone(fxBus, { type: 'triangle', freq: midi(62), t: t + 0.16, dur: 0.32, gain: 0.08 }); },
  hug(t) { tone(fxBus, { type: 'sine', freq: 520, glide: 700, t, dur: 0.18, gain: 0.07 }); tone(fxBus, { type: 'sine', freq: 780, glide: 1040, t: t + 0.12, dur: 0.2, gain: 0.06 }); },
};

/** Play a sound effect by name (quietly does nothing before audio is allowed). */
export function sfx(name) {
  const c = audio();
  if (!c || c.state !== 'running' || !SFX[name]) return;
  SFX[name](c.currentTime + 0.01);
}
