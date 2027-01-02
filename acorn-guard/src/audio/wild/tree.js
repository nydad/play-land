// 6.0.0 까치밥 감나무, 앵두나무, heard (ANIMALS.md section 6, 소리): cawing that thickens with the number that sits, a wooden "쿵", and then the soft thuds, one a bird.
const caw = (s, at, f, v) => { s.tone(f, 0.13, v, { at, to: f * 0.72, wave: 'sawtooth' }); s.noise(f * 2.4, 0.11, v * 0.8, { at, to: f * 1.5 }); };
export const TREE_SOUND = {
  limits: { treeSit: [2, 0.2], treeRustle: [1, 0.3], treeRam: [1, 0.5], treeDrop: [5, 0.12], treeSplat: [3, 0.12], treeCaw: [1, 0.3] },
  effects: {
    treeSit(s, n = 0) { s.noise(1700, 0.06, 0.045, { to: 800 }); s.tone(620 + 14 * Math.min(30, n), 0.05, 0.03, { to: 520, wave: 'triangle' }); },
    // k 0..1: how black the tree is.
    treeCaw(s, k = 0) { const n = 1 + Math.round(3 * k); for (let i = 0; i < n; i++) caw(s, 0.07 * i * (1 + 0.4 * Math.random()), 480 + 190 * Math.random(), 0.022 + 0.02 * k); },
    treeRustle(s) { s.noise(2400, 0.16, 0.07, { to: 1200 }); s.noise(1800, 0.12, 0.04, { at: 0.1, to: 900 }); },
    treeRam(s, k = 0) {
      s.tone(165, 0.3, 0.24 + 0.06 * k, { to: 52 });
      s.tone(330, 0.09, 0.1, { to: 190, wave: 'triangle' });
      s.noise(700, 0.16, 0.18, { to: 200, filter: 'lowpass' });
      for (let i = 0; i < 2 + Math.round(4 * k); i++) caw(s, 0.06 + 0.05 * i, 640 + 240 * Math.random(), 0.035);
    },
    treeDrop(s) { const f = 118 + 46 * Math.random(); s.tone(f, 0.09, 0.075, { to: f * 0.55, wave: 'triangle' }); s.noise(420, 0.05, 0.05, { to: 180, filter: 'lowpass' }); },
    treeSplat(s) { s.noise(900, 0.09, 0.07, { to: 240, filter: 'lowpass' }); s.tone(240, 0.07, 0.04, { to: 110 }); },
  },
  cues: {
    treeSit: (play, e) => { play('treeSit', e, 2, e.n); },
    treeRustle: (play, e) => play('treeRustle', e, 3),
    treeRam: (play, e) => play('treeRam', e, 7, Math.min(1, e.birds / 24)),
    treeDrop: (play, e) => play('treeDrop', e, 4),
    treeSplat: (play, e) => play('treeSplat', e, 3),
  },
  loop(play, rows) { for (const r of rows) if (!r.shaken && r.birds >= 3 && Math.random() < 0.02 + 0.05 * Math.min(1, r.birds / 24)) play('treeCaw', r, 3, Math.min(1, r.birds / 24)); },
};
