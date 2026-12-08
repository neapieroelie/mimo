// Mimo lo-fi: little cozy tracks made in code (no audio files, nothing to license).
// Soft chords, a round bass, a lazy beat, a dreamy melody and vinyl crackle,
// scheduled a moment ahead on the Web Audio clock.
import { audio, buses, tone, hiss, noise, midi } from './engine.js';

export const LOFI_TRACKS = [
  { id: 'sunday-tea', name: 'Sunday Tea', bpm: 78, swing: 0.12, seed: 3, root: 57,
    // Am9 · Dmaj7 · Gmaj7 · Cmaj7 (as semitones above the root)
    chords: [[0, 3, 7, 10, 14], [5, 9, 12, 16], [10, 14, 17, 21], [3, 7, 10, 14]] },
  { id: 'rainy-window', name: 'Rainy Window', bpm: 70, swing: 0.16, seed: 11, root: 52,
    chords: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]] },
  { id: 'capy-nap', name: 'Capy Nap', bpm: 84, swing: 0.1, seed: 7, root: 55,
    chords: [[0, 4, 7, 11, 14], [2, 5, 9, 12], [4, 7, 11, 14], [5, 9, 12, 16]] },
];

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** Start a track. Returns { stop() } (fades out). */
export function playLofi(track) {
  const c = audio();
  const b = buses();
  if (!c || !b) return { stop() {} };
  const out = c.createGain();
  out.gain.value = 0.0001;
  out.gain.setTargetAtTime(0.9, c.currentTime, 0.6);
  // warm and a little dusty
  const tape = c.createBiquadFilter(); tape.type = 'lowpass'; tape.frequency.value = 2600; tape.Q.value = 0.4;
  tape.connect(out); out.connect(b.music);
  // a soft echo for the melody
  const delay = c.createDelay(1); delay.delayTime.value = (60 / track.bpm) * 0.75;
  const fb = c.createGain(); fb.gain.value = 0.32;
  const wet = c.createGain(); wet.gain.value = 0.35;
  delay.connect(fb).connect(delay); delay.connect(wet).connect(tape);
  // vinyl crackle
  const crackle = c.createBufferSource(); crackle.buffer = noise(); crackle.loop = true;
  const cf = c.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 3500;
  const cg = c.createGain(); cg.gain.value = 0.012;
  crackle.connect(cf).connect(cg).connect(out); crackle.start();

  const r = rng(track.seed);
  const sixteenth = 60 / track.bpm / 4;
  let step = 0;
  let next = c.currentTime + 0.1;
  const melodyPlan = Array.from({ length: 64 }, () => (r() < 0.32 ? PENTA[Math.floor(r() * PENTA.length)] : null));

  const schedule = (s, t) => {
    const bar = Math.floor(s / 16) % track.chords.length;
    const chord = track.chords[bar];
    const pos = s % 16;
    const barLen = sixteenth * 16;
    if (pos === 0) {
      chord.forEach((n, i) => {
        tone(tape, { type: 'triangle', freq: midi(track.root + n), t: t + i * 0.012, dur: barLen * 0.98, gain: 0.035, attack: 0.09 });
        tone(tape, { type: 'sine', freq: midi(track.root + n + 12), t: t + i * 0.012, dur: barLen * 0.7, gain: 0.012, attack: 0.12, detune: 6 });
      });
    }
    if (pos === 0 || pos === 10) tone(tape, { type: 'sine', freq: midi(track.root - 12 + chord[0]), t, dur: sixteenth * 5, gain: 0.16, attack: 0.02 });
    // beat: kick, snare, hats
    if (pos === 0 || pos === 7 || (pos === 10 && bar % 2)) tone(tape, { type: 'sine', freq: 110, glide: 45, t, dur: 0.22, gain: 0.32 });
    if (pos === 4 || pos === 12) hiss(tape, { t, dur: 0.16, gain: 0.09, type: 'bandpass', freq: 1700, q: 0.7 });
    if (pos % 2 === 0) hiss(tape, { t, dur: 0.04, gain: pos % 4 ? 0.014 : 0.024, type: 'highpass', freq: 6500 });
    // melody (an electric-piano-ish bell through the echo)
    const m = melodyPlan[s % 64];
    if (m !== null && pos % 2 === 0) {
      const f = midi(track.root + 12 + m);
      tone(delay, { type: 'sine', freq: f, t, dur: 0.9, gain: 0.05 });
      tone(tape, { type: 'sine', freq: f, t, dur: 0.9, gain: 0.06 });
      tone(tape, { type: 'triangle', freq: f * 2, t, dur: 0.25, gain: 0.012 });
    }
  };

  const timer = setInterval(() => {
    while (next < c.currentTime + 0.25) {
      schedule(step, next);
      const swing = step % 2 ? -track.swing : track.swing;
      next += sixteenth * (1 + swing);
      step++;
    }
  }, 40);

  return {
    stop() {
      clearInterval(timer);
      out.gain.setTargetAtTime(0.0001, c.currentTime, 0.35);
      setTimeout(() => { try { crackle.stop(); out.disconnect(); } catch { /* gone */ } }, 2000);
    },
  };
}
