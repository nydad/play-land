// 6.0.0 흉내쟁이 여우, heard (ANIMALS.md section 4, 소리). First body.
export const FOX_SOUND = {
  limits: { foxFake: [1, 0.4], foxShot: [1, 0.2], foxPop: [1, 0.4], foxBored: [1, 0.5] },
  effects: {
    foxFake(s) { s.noise(1200, 0.16, 0.12, { to: 400 }); s.tone(500, 0.12, 0.07, { at: 0.06, to: 900, wave: 'triangle' }); },
    foxShot(s) { s.tone(260, 0.11, 0.1, { to: 120, wave: 'square', lp: 900 }); s.noise(900, 0.06, 0.08, { to: 300 }); },
    foxPop(s) { s.noise(1700, 0.14, 0.17, { to: 500 }); s.tone(900, 0.2, 0.09, { to: 380, wave: 'triangle' }); },
    foxBored(s) { s.tone(520, 0.22, 0.06, { to: 300, wave: 'triangle' }); },
  },
  cues: { foxFake: (play, e) => play('foxFake', e, 5), foxShot: (play, e) => play('foxShot', { x: e.fx, z: e.fz }, 4), foxOut: (play, e) => play(e.why === 'pop' ? 'foxPop' : 'foxBored', e, 5) },
};
