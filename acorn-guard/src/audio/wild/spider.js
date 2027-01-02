// 6.0.0 왕거미와 새끼 거미, heard (ANIMALS.md section 3, 소리): a glassy ting as the thread comes down, a plucked string at the snatch, a whirl that climbs with the speed she swings, 휘잉.
const ting = (s, f, v, at = 0) => { s.tone(f, 0.7, v, { at }); s.tone(f * 2.76, 0.32, v * 0.45, { at }); s.tone(f * 5.4, 0.12, v * 0.25, { at }); };
// A string that is plucked: a hard short edge, the tone, its octave, and the bend of a line that is pulled.
const pluck = (s, f, v, at = 0) => { s.noise(f * 9, 0.03, v * 0.8, { at, q: 1.4 }); s.tone(f * 1.06, 0.38, v, { to: f, wave: 'triangle', at }); s.tone(f * 2.01, 0.22, v * 0.5, { wave: 'triangle', at }); s.tone(f * 3.02, 0.1, v * 0.3, { at }); };
export const SPIDER_SOUND = {
  limits: { threadDown: [1, 0.4], spiderling: [1, 0.3], threadSnatch: [1, 0.4], tangle: [3, 0.12], threadWhirl: [1, 0.11], threadRound: [1, 0.4], threadSling: [1, 0.4], threadLand: [1, 0.4], threadUp: [1, 1] },
  effects: {
    threadDown(s) { ting(s, 1976, 0.07); ting(s, 1480, 0.05, 0.13); s.tone(740, 0.7, 0.05, { to: 330, wave: 'sine', at: 0.1, wobble: [7, 30] }); },
    spiderling(s, n = 0) { s.tone(1250 + 60 * (n % 5), 0.06, 0.028, { to: 1750 + 60 * (n % 5), wave: 'triangle' }); },
    threadSnatch(s) { pluck(s, 294, 0.16); pluck(s, 440, 0.12, 0.05); s.tone(620, 0.3, 0.06, { to: 1180, wave: 'triangle', at: 0.06, wobble: [16, 60] }); },
    tangle(s, n = 1) { const f = 392 * 2 ** (Math.min(24, n * 0.55) / 12); s.tone(f, 0.08, 0.07, { to: f * 0.8, wave: 'triangle' }); s.noise(3600, 0.04, 0.035); },
    threadWhirl(s, v = 0) { s.noise(420 + 130 * v, 0.17, 0.02 + 0.007 * v, { to: 700 + 210 * v, attack: 0.07, q: 1.6 }); },
    // Once round him: the swish climbs with her, a second one on its heels.
    threadRound(s) { s.noise(380, 0.3, 0.15, { to: 1500, attack: 0.1, q: 1.4 }); s.noise(520, 0.26, 0.16, { to: 2300, attack: 0.1, q: 1.4, at: 0.24 }); s.tone(210, 0.5, 0.08, { to: 620, wave: 'triangle', wobble: [18, 40] }); },
    threadSling(s) { s.noise(600, 0.42, 0.17, { to: 3000, attack: 0.05, q: 1.2 }); s.tone(300, 0.4, 0.1, { to: 1100, wave: 'triangle', wobble: [22, 50] }); pluck(s, 220, 0.1); },
    threadLand(s, n = 0) { s.tone(170, 0.2, 0.2, { to: 60 }); s.noise(900, 0.16, 0.12, { to: 300 }); for (let i = 0; i < 4; i++) s.tone(880 - 130 * i, 0.09, 0.045, { at: 0.16 + 0.1 * i, wave: 'triangle', wobble: [9, 80] }); if (n >= 8) s.noise(260, 0.3, 0.16, { to: 120, filter: 'lowpass' }); },
    threadUp(s) { s.tone(300, 0.14, 0.05, { to: 420, wave: 'triangle' }); },
  },
  cues: {
    threadWarn: (play, e) => play('threadDown', e, 5), spiderling: (play, e) => play('spiderling', e, 1, e.n), threadSnatch: (play, e) => play('threadSnatch', e, 6),
    tangle: (play, e) => play('tangle', e, 3, e.n), threadWhirl: (play, e) => play('threadRound', e, 6), threadSling: (play, e) => play('threadSling', e, 6), threadEnd: (play, e) => play('threadLand', e, 5, e.flung), threadUp: (play, e) => play('threadUp', e, 2),
  },
  loop(play, rows) { for (const r of rows) if (r.state === 'drag' && r.v > 2) play('threadWhirl', { x: r.mx, z: r.mz }, 2, Math.min(14, r.v)); },
};
