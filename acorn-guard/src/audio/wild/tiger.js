// 6.0.0 호랑이 대장, heard (ANIMALS.md section 5, 소리). First body: a low hum while it sniffs, a held breath before the leap, the thump.
export const TIGER_SOUND = {
  limits: { tigerGrowl: [1, 1.2], tigerLock: [1, 0.3], tigerLeap: [1, 0.3], tigerLand: [1, 0.3], tigerLie: [1, 0.5], tigerScared: [1, 1], tigerSniff: [1, 0.55] },
  effects: {
    tigerGrowl(s) { s.tone(92, 0.5, 0.15, { to: 64, wave: 'sawtooth', lp: 420, wobble: [13, 50] }); },
    tigerSniff(s) { s.noise(900, 0.07, 0.05, { to: 1500 }); s.noise(900, 0.07, 0.05, { at: 0.13, to: 1500 }); },
    tigerLock(s) { s.tone(880, 0.07, 0.11, { wave: 'triangle' }); s.tone(1175, 0.1, 0.11, { at: 0.08, wave: 'triangle' }); },
    tigerLeap(s) { s.noise(500, 0.3, 0.13, { to: 1900 }); },
    tigerLand(s, k = 0) { s.tone(110, 0.45, 0.26, { to: 38 }); s.noise(600, 0.3, 0.2, { to: 140, filter: 'lowpass' }); if (k) s.tone(660, 0.25, 0.09, { at: 0.1, to: 990, wave: 'triangle' }); },
    tigerLie(s) { s.tone(300, 0.3, 0.08, { to: 170, wave: 'triangle' }); },
    tigerScared(s) { s.tone(420, 0.5, 0.12, { to: 980, wave: 'triangle', wobble: [11, 90] }); },
  },
  cues: {
    tigerSmell: (play, e) => play('tigerGrowl', e, 6), tigerLock: (play, e) => play('tigerLock', e, 6), tigerLeap: (play, e) => play('tigerLeap', e, 6),
    tigerLand: (play, e) => play('tigerLand', e, 7, Math.min(1, e.n / 30)), tigerLie: (play, e) => play('tigerLie', e, 4), tigerScared: (play, e) => play('tigerScared', e, 7),
  },
  loop(play, rows, state) { for (const r of rows) if (r.state === 'sniff') play('tigerSniff', state.enemies.find(e => e.id === r.id), 3); },
};
