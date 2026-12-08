// What the TV sounds like: one little soundscape per channel, made in code.
// 0 · Capy Hills: a bouncy tune and birds · 1 · Cozy Kitchen: sizzle, bubbles,
// chopping and a ukulele · 2 · Deep Blue: waves, bubbles and a soft pad.
import { audio, buses, tone, hiss, loopNoise, midi } from './engine.js';

/** Start a TV channel. Returns { level(0..1), stop() }. */
export function playTv(channel) {
  const c = audio();
  const b = buses();
  if (!c || !b) return { level() {}, stop() {} };
  const out = c.createGain();
  out.gain.value = 0.0001;
  const speaker = c.createBiquadFilter(); speaker.type = 'bandpass'; speaker.frequency.value = 1400; speaker.Q.value = 0.35; // a little TV-speaker tone
  speaker.connect(out).connect(b.fx);
  let level = 1;
  out.gain.setTargetAtTime(0.5 * level, c.currentTime, 0.2);
  // a crackle of static as it comes on
  hiss(speaker, { t: c.currentTime, dur: 0.3, gain: 0.25, type: 'bandpass', freq: 3000, q: 0.3 });

  const loops = [];
  let step = 0;
  let next = c.currentTime + 0.35;
  const beat = 60 / (channel === 0 ? 128 : channel === 1 ? 96 : 60) / 2;
  if (channel === 1) loops.push(loopNoise({ type: 'highpass', freq: 4000, q: 0.4, gain: 0.03, wobble: 3 }));
  if (channel === 2) loops.push(loopNoise({ type: 'lowpass', freq: 500, q: 0.4, gain: 0.08, wobble: 0.15 }));
  // loopNoise plays on the effects bus directly; keep it in step with the TV's level
  const tune0 = [0, 4, 7, 12, 9, 7, 4, 2, 0, 2, 4, 7, 4, 2, 0, -5];
  const schedule = (s, t) => {
    if (channel === 0) {
      tone(speaker, { type: 'square', freq: midi(72 + tune0[s % 16]), t, dur: beat * 0.8, gain: 0.05 });
      if (s % 4 === 0) tone(speaker, { type: 'triangle', freq: midi(48 + (s % 16 < 8 ? 0 : 5)), t, dur: beat * 1.8, gain: 0.08 });
      if (Math.random() < 0.05) [0, 0.09, 0.18].forEach((d) => tone(speaker, { type: 'sine', freq: 2600 + Math.random() * 800, glide: 3600, t: t + d, dur: 0.07, gain: 0.03 }));
    } else if (channel === 1) {
      if (Math.random() < 0.45) tone(speaker, { type: 'sine', freq: 180 + Math.random() * 300, glide: 500, t: t + Math.random() * beat, dur: 0.06, gain: 0.05 });
      if (s % 4 === 2) hiss(speaker, { t, dur: 0.05, gain: 0.12, type: 'highpass', freq: 2500 });
      if (s % 8 === 0) [0, 4, 7, 12].forEach((n, i) => tone(speaker, { type: 'triangle', freq: midi(64 + n), t: t + i * 0.09, dur: 0.5, gain: 0.04 }));
    } else {
      if (Math.random() < 0.3) tone(speaker, { type: 'sine', freq: 300 + Math.random() * 300, glide: 900 + Math.random() * 400, t: t + Math.random() * beat, dur: 0.1, gain: 0.04 });
      if (s % 16 === 0) [0, 7, 12].forEach((n) => tone(speaker, { type: 'sine', freq: midi(50 + n), t, dur: beat * 15, gain: 0.03, attack: 1.2 }));
    }
  };
  const timer = setInterval(() => {
    while (next < c.currentTime + 0.25) { schedule(step, next); next += beat; step++; }
  }, 40);

  return {
    level(v) {
      if (Math.abs(v - level) < 0.02) return;
      level = v;
      out.gain.setTargetAtTime(0.5 * v, c.currentTime, 0.15);
      loops.forEach((l) => l.level(v));
    },
    stop() {
      clearInterval(timer);
      out.gain.setTargetAtTime(0.0001, c.currentTime, 0.1);
      loops.forEach((l) => l.stop());
      setTimeout(() => { try { out.disconnect(); } catch { /* gone */ } }, 800);
    },
  };
}
