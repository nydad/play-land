// 6.0.0 살얼음, heard (ANIMALS.md section 7, 소리). First body: the second crack is longer and lower than the first, so the ear knows it is the last.
export const ICE_SOUND = {
  limits: { iceCrack: [1, 0.2], iceBreak: [1, 0.5] },
  effects: {
    iceCrack(s, n = 1) { for (let i = 0; i < 1 + 2 * n; i++) s.noise(3600 - 500 * n, 0.035, 0.13, { at: 0.05 * i, to: 1300, q: 3 }); s.tone(1500 - 380 * n, 0.12 * n, 0.07, { to: 700, wave: 'triangle' }); },
    iceBreak(s) { for (let i = 0; i < 5; i++) s.noise(2900 - 300 * i, 0.05, 0.14, { at: 0.03 * i, to: 900, q: 2 }); s.noise(900, 0.5, 0.2, { at: 0.12, to: 240, filter: 'lowpass' }); s.tone(210, 0.3, 0.13, { at: 0.12, to: 90 }); },
  },
  cues: { iceCrack: (play, e) => play('iceCrack', e, 5, e.n), iceBreak: (play, e) => play('iceBreak', e, 6) },
};
