// 6.0.0 호박 멘 개미 떼, heard (ANIMALS.md section 1, 소리). First body.
export const BALL_SOUND = {
  limits: { ballDrop: [1, 0.3], ballKick: [1, 0.2], ballGreat: [1, 0.3], ballBurst: [1, 0.3], ballRoll: [1, 0.16], ballLift: [1, 0.4], ballRam: [1, 1] },
  effects: {
    ballDrop(s) { s.tone(120, 0.32, 0.2, { to: 48 }); s.noise(420, 0.2, 0.16, { to: 120, filter: 'lowpass' }); },
    ballKick(s) { s.tone(210, 0.16, 0.17, { to: 90 }); s.noise(1500, 0.06, 0.16, { to: 500 }); },
    ballGreat(s) { s.tone(150, 0.4, 0.24, { to: 52 }); s.noise(2200, 0.1, 0.2, { to: 500 }); s.tone(520, 0.22, 0.08, { at: 0.05, to: 1040, wave: 'triangle' }); },
    ballBurst(s) { s.noise(900, 0.24, 0.2, { to: 200, filter: 'lowpass' }); s.tone(180, 0.2, 0.12, { to: 70 }); },
    ballRoll(s, k = 0.5) { s.noise(260, 0.16, 0.05 + 0.07 * k, { to: 170, filter: 'lowpass' }); },
    ballLift(s) { for (let i = 0; i < 3; i++) s.tone(260 + 50 * i, 0.07, 0.06, { at: 0.08 * i, wave: 'triangle' }); },
    ballRam(s) { s.tone(95, 0.5, 0.26, { to: 40 }); s.noise(700, 0.3, 0.2, { to: 160, filter: 'lowpass' }); },
  },
  cues: {
    ballDrop: (play, e) => play('ballDrop', e, 5), ballKick: (play, e) => play(e.great ? 'ballGreat' : 'ballKick', e, 5), ballBurst: (play, e) => play('ballBurst', e, 5),
    ballLift: (play, e) => play('ballLift', e, 4), ballRam: (play, e) => play('ballRam', e, 6),
  },
  loop(play, rows) { for (const b of rows) if (b.state === 'roll') play('ballRoll', b, 3, Math.min(1, b.hits / 30)); },
};
