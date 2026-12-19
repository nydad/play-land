// Playable sluggers. Taejin unlocks after the first boss falls.
export const CHARACTERS = {
  danbi: {
    id: 'danbi',
    name: '단비',
    en: 'DANBI',
    sheet: 'hero',
    throwRow: 0,
    face: 'face_danbi',
    hp: 100,
    style: 'POWER',
    line: '들어오면 친다. 귀신이든 뭐든.',
    desc: '마무리 타격 +10% · 한 방이 무겁다',
    apply: (s) => {
      s.finMul += 0.1
    },
  },
  taejin: {
    id: 'taejin',
    name: '태진',
    en: 'TAEJIN',
    sheet: 'jin',
    throwRow: 1,
    face: 'face_taejin',
    hp: 88,
    style: 'SPEED',
    line: '부적 값은 나중에 받을게. 일단 치자.',
    desc: '4연타 · 회피 +1 · 빠른 대신 가볍다\nWISP BAT 들고 시작',
    start: { charm: 'soul_bat' },
    // the string runs j1, j2, then a thrust and a rising swing instead of one big third hit
    chain: { j3: 't3' },
    apply: (s) => {
      s.atkSpeed += 0.06
      s.speed += 0.08
      s.dodges += 1
      s.batMul -= 0.14
    },
  },
}
