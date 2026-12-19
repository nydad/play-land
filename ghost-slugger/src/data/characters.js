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
    line: '스트라이크 존에 들어오면, 귀신이든 뭐든 친다.',
    desc: '균형형 · 백호 소환 · 풀스윙 강화',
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
    desc: '속공형 · 회피 +1 · 혼불 부적으로 시작',
    start: { charm: 'soul_bat' },
    apply: (s) => {
      s.atkSpeed += 0.12
      s.speed += 0.08
      s.dodges += 1
      s.batMul -= 0.08
    },
  },
}
