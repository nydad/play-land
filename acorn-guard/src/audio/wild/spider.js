// 6.0.0 왕거미와 새끼 거미, heard (ANIMALS.md section 3, 소리). First body.
export const SPIDER_SOUND = {
  limits: { threadDown: [1, 0.4], spiderling: [1, 0.4], threadSnatch: [1, 0.4], tangle: [2, 0.1], threadSling: [1, 0.4] },
  effects: {
    threadDown(s) { s.tone(900, 0.45, 0.05, { to: 300, wave: 'triangle' }); },
    spiderling(s) { s.tone(1500, 0.05, 0.03, { to: 1900, wave: 'triangle' }); },
    threadSnatch(s) { s.tone(330, 0.16, 0.14, { to: 880, wave: 'triangle' }); s.noise(2600, 0.05, 0.1, { to: 1200 }); },
    tangle(s, n = 1) { s.tone(420 + 14 * Math.min(40, n), 0.07, 0.06, { to: 260, wave: 'triangle' }); },
    threadSling(s) { s.noise(700, 0.3, 0.16, { to: 2400 }); s.tone(240, 0.26, 0.1, { to: 620, wave: 'triangle' }); },
  },
  cues: {
    threadWarn: (play, e) => play('threadDown', e, 5), spiderling: (play, e) => play('spiderling', e, 1), threadSnatch: (play, e) => play('threadSnatch', e, 5),
    tangle: (play, e) => play('tangle', e, 3, e.n), threadSling: (play, e) => play('threadSling', e, 5),
  },
};
