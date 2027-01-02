// 6.0.0 호랑이 대장, heard (ANIMALS.md section 5, 소리). Two sniffs at a time while its nose is in his prints, a growl that climbs as it crouches, one dry click as the ring stays, and
// then nothing until it leaps: the ear knows when to step aside. Then the whoosh, the thump, and a groan. 곶감: a yelp that runs away.
export const TIGER_SOUND = {
  limits: { tigerGrowl: [1, 1.2], tigerRise: [1, 0.5], tigerLock: [1, 0.3], tigerLeap: [1, 0.3], tigerLand: [1, 0.3], tigerFlat: [1, 0.3], tigerGroan: [1, 0.8], tigerMunch: [1, 0.24], tigerScared: [1, 1], tigerSpit: [1, 0.5], tigerSniff: [1, 0.62], tigerHum: [1, 1.5], tigerHuh: [1, 1] },
  effects: {
    tigerGrowl(s) { s.tone(98, 0.62, 0.17, { to: 62, wave: 'sawtooth', lp: 460, wobble: [15, 42] }); s.noise(320, 0.5, 0.05, { to: 180, filter: 'lowpass' }); },
    tigerHum(s) { s.tone(73, 0.42, 0.07, { to: 82, wave: 'triangle', wobble: [6, 30] }); s.tone(82, 0.5, 0.06, { at: 0.5, to: 65, wave: 'triangle', wobble: [6, 30] }); },
    tigerSniff(s) { s.noise(1100, 0.08, 0.06, { to: 1900 }); s.noise(1200, 0.07, 0.05, { at: 0.15, to: 2100 }); },
    tigerRise(s) { s.tone(70, 0.52, 0.16, { to: 148, wave: 'sawtooth', lp: 620, wobble: [22, 40] }); for (let i = 0; i < 5; i++) s.noise(700, 0.03, 0.035, { at: 0.1 * i, to: 400 }); },
    tigerLock(s) { s.tone(1480, 0.05, 0.11, { to: 1240, wave: 'triangle' }); s.noise(2600, 0.025, 0.07, { to: 1800 }); },
    tigerLeap(s) { s.noise(420, 0.4, 0.15, { to: 2300 }); s.tone(190, 0.36, 0.07, { to: 520, wave: 'triangle' }); },
    tigerLand(s, k = 0) { s.tone(118, 0.5, 0.3, { to: 34 }); s.noise(620, 0.32, 0.22, { to: 130, filter: 'lowpass' }); if (k) s.tone(70, 0.4, 0.14, { at: 0.03, to: 40, wave: 'triangle' }); },
    // Flat: a wet slap, and a small squeak for every ten of them.
    tigerFlat(s, k = 0) { s.noise(1500, 0.09, 0.14, { to: 300 }); for (let i = 0; i < 2 + 4 * k; i++) s.tone(900 + 130 * (i % 3), 0.07, 0.045, { at: 0.06 + 0.045 * i, to: 620, wave: 'triangle' }); },
    tigerGroan(s) { s.tone(260, 0.55, 0.09, { to: 130, wave: 'triangle', wobble: [7, 40] }); },
    tigerMunch(s) { s.noise(900, 0.06, 0.07, { to: 350 }); s.noise(1300, 0.04, 0.05, { at: 0.07, to: 600 }); },
    tigerHuh(s) { s.tone(150, 0.2, 0.1, { to: 250, wave: 'triangle' }); },
    // Out of its mouth: a wet pop, and his acorns rattle down.
    tigerSpit(s) { s.tone(240, 0.09, 0.14, { to: 520, wave: 'triangle' }); s.noise(900, 0.06, 0.08, { to: 2200 }); for (let i = 0; i < 6; i++) s.tone(1250 + 170 * (i % 3), 0.05, 0.05, { at: 0.12 + 0.06 * i, to: 980, wave: 'triangle' }); },
    tigerScared(s) { s.tone(430, 0.34, 0.14, { to: 1150, wave: 'triangle', wobble: [13, 70] }); for (let i = 0; i < 5; i++) s.tone(980 - 110 * i, 0.12, 0.1 - 0.016 * i, { at: 0.34 + 0.16 * i, to: 760 - 90 * i, wave: 'triangle' }); },
  },
  cues: {
    tigerSmell: (play, e) => play('tigerGrowl', e, 6), tigerCrouch: (play, e) => play('tigerRise', e, 6), tigerLock: (play, e) => play('tigerLock', e, 6), tigerLeap: (play, e) => play('tigerLeap', e, 6),
    tigerLand: (play, e) => { play('tigerLand', e, 7, Math.min(1, e.n / 30)); if (e.n >= 3) play('tigerFlat', e, 6, Math.min(1, e.n / 40)); },
    tigerLie: (play, e) => play('tigerGroan', e, 4), tigerScared: (play, e) => play('tigerScared', e, 7), tigerGive: (play, e) => play('tigerHuh', e, 4), tigerCaught: (play, e) => play('tigerGrowl', e, 6),
    tigerLoot: (play, e) => play('tigerGrowl', e, 6), tigerSpit: (play, e) => play('tigerSpit', e, 5),
  },
  loop(play, rows, state) {
    for (const r of rows) {
      const name = r.state === 'sniff' ? 'tigerSniff' : r.state === 'sit' ? 'tigerMunch' : r.state === 'road' ? 'tigerHum' : null;
      if (name) play(name, state.enemies.find(e => e.id === r.id), r.state === 'road' ? 1 : 3);
    }
  },
};
