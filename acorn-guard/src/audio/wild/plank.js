// 6.0.0 판자 든 들쥐 떼, heard (ANIMALS.md section 2, 소리): dry wood on wood, a step higher every few, and the whole heap at the end.
import { hz } from '../synth.js';

const STEPS = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86];
const clack = (s, f, at, v) => { s.noise(f * 2.6, 0.028, v, { at, to: f, q: 2.5 }); s.tone(f, 0.055, v * 0.9, { at, to: f * 0.86, wave: 'triangle' }); };
export const PLANK_SOUND = {
  limits: { plankFall: [3, 0.08], plankPush: [1, 0.2], plankBrace: [1, 0.5], plankAll: [1, 0.5] },
  effects: {
    // A shove, and the first of them says "eek".
    plankPush(s) { s.noise(900, 0.08, 0.16, { to: 280 }); s.tone(190, 0.1, 0.12, { to: 105, wave: 'triangle' }); s.tone(1250, 0.1, 0.045, { at: 0.05, to: 1900, wave: 'triangle' }); },
    plankFall(s, k = 1) { clack(s, hz(STEPS[Math.min(STEPS.length - 1, k / 4.5 | 0)]), 0, 0.09); },
    plankBrace(s) { for (const at of [0, 0.07]) s.tone(140, 0.09, 0.12 - at, { at, to: 98, wave: 'triangle' }); s.noise(420, 0.08, 0.09, { to: 200 }); },
    // The heap comes down: a boom, and the last few boards find their place.
    plankAll(s) { s.noise(700, 0.4, 0.18, { to: 160, filter: 'lowpass' }); s.tone(104, 0.34, 0.17, { to: 46 }); [0.1, 0.2, 0.34, 0.52].forEach((at, i) => clack(s, 420 - 70 * i, at, 0.07 - 0.012 * i)); },
  },
  cues: {
    plankPush: (play, e) => play('plankPush', e, 5), plankFall: (play, e) => play('plankFall', e, 3, e.k), plankBrace: (play, e) => play('plankBrace', e, 4),
    plankEnd: (play, e) => { if (e.n >= 8) play('plankAll', e, 5); },
  },
};
