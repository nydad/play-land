// 6.0.0 살얼음, heard (ANIMALS.md section 7, 소리): 쩍 and a long ringing line that runs away through the ice, the second one lower (the ear knows it is the last); a slide; 풍덩 and a hundred drops.
export const ICE_SOUND = {
  limits: { iceCrack: [1, 0.2], iceBreak: [1, 0.5], iceSlide: [1, 1.2] },
  effects: {
    iceCrack(s, n = 1) {
      const low = n > 1 ? 0.62 : 1;
      s.noise(4200 * low, 0.05, 0.2, { to: 1500 * low, q: 2.5 }); s.tone(240 * low, 0.08, 0.14, { to: 90 });
      for (let i = 0; i < 2 + 2 * n; i++) s.noise((3800 - 320 * i) * low, 0.03, 0.09, { at: 0.06 + 0.055 * i, to: 1200 * low, q: 4 });
      s.tone(2100 * low, 0.5 + 0.25 * n, 0.05, { to: 420 * low, at: 0.02 }); s.tone(3150 * low, 0.35, 0.025, { to: 700 * low, at: 0.05 });
    },
    iceSlide(s) { s.noise(2200, 0.5, 0.05, { to: 4200, attack: 0.2, q: 1.2 }); s.tone(700, 0.35, 0.035, { to: 1300, wave: 'triangle', wobble: [10, 70] }); },
    iceBreak(s, n = 0) {
      for (let i = 0; i < 5; i++) s.noise(3200 - 380 * i, 0.06, 0.16, { at: 0.03 * i, to: 900, q: 2 });
      s.tone(150, 0.34, 0.24, { at: 0.11, to: 48 }); s.noise(700, 0.55, 0.24, { at: 0.12, to: 200, filter: 'lowpass' }); s.noise(2400, 0.5, 0.08, { at: 0.16, to: 5200, attack: 0.1 });
      for (let i = 0; i < Math.min(7, 2 + n / 6); i++) s.tone(520 + 170 * ((i * 5) % 7), 0.07, 0.05, { at: 0.34 + 0.07 * i, to: 900 + 190 * ((i * 5) % 7) });
    },
  },
  cues: { iceCrack: (play, e) => play('iceCrack', e, 5, e.n), iceSlide: (play, e) => play('iceSlide', e, 2), iceBreak: (play, e) => play('iceBreak', e, 6, e.n) },
};
