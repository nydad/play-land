// 6.0.0 판자 든 들쥐 떼, heard (ANIMALS.md section 2, 소리). First body: a wooden clack a fall, a step higher every few (the scale of a sweep).
import { hz } from '../synth.js';

const STEPS = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
export const PLANK_SOUND = {
  limits: { plankFall: [3, 0.08], plankPush: [1, 0.2], plankBrace: [1, 0.5], plankAll: [1, 0.5] },
  effects: {
    plankPush(s) { s.noise(900, 0.07, 0.14, { to: 300 }); s.tone(190, 0.1, 0.1, { to: 110, wave: 'triangle' }); },
    plankFall(s, k = 1) { s.tone(hz(STEPS[Math.min(STEPS.length - 1, k / 5 | 0)]), 0.06, 0.075, { wave: 'triangle' }); s.noise(1300, 0.03, 0.08, { to: 500, q: 2 }); },
    plankBrace(s) { s.tone(140, 0.09, 0.12, { to: 100, wave: 'triangle' }); s.tone(140, 0.09, 0.08, { at: 0.07, to: 96, wave: 'triangle' }); },
    plankAll(s) { s.noise(700, 0.36, 0.16, { to: 180, filter: 'lowpass' }); s.tone(110, 0.3, 0.14, { to: 52 }); },
  },
  cues: {
    plankPush: (play, e) => play('plankPush', e, 5), plankFall: (play, e) => play('plankFall', e, 3, e.k), plankBrace: (play, e) => play('plankBrace', e, 4),
    plankEnd: (play, e) => { if (e.n >= 12) play('plankAll', e, 5); },
  },
};
