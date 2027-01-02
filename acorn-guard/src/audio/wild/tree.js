// 6.0.0 까치밥 감나무, 앵두나무, heard (ANIMALS.md section 6, 소리). First body.
export const TREE_SOUND = {
  limits: { treeSit: [1, 0.22], treeRustle: [1, 0.3], treeRam: [1, 0.5], treeRain: [1, 0.5] },
  effects: {
    treeSit(s) { s.noise(1900, 0.05, 0.05, { to: 900 }); s.tone(700, 0.05, 0.03, { to: 560, wave: 'triangle' }); },
    treeRustle(s) { s.noise(2400, 0.16, 0.07, { to: 1200 }); },
    treeRam(s) { s.tone(150, 0.26, 0.22, { to: 58 }); s.noise(800, 0.14, 0.16, { to: 260, filter: 'lowpass' }); },
    treeRain(s, k = 1) { for (let i = 0; i < 3 + 4 * k; i++) s.tone(170 - 6 * i, 0.07, 0.085, { at: 0.16 + 0.055 * i, to: 90, wave: 'triangle' }); },
  },
  cues: { treeSit: (play, e) => play('treeSit', e, 2), treeRustle: (play, e) => play('treeRustle', e, 3), treeRam: (play, e) => { play('treeRam', e, 6); play('treeRain', e, 5, Math.min(1, e.birds / 24)); } },
};
