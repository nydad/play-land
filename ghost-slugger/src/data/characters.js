// Playable sluggers. Taejin unlocks after the first boss falls.
// moves: a character's own move in place of the shared one (player.js resolves every id through it).
export const CHARACTERS = {
  danbi: {
    id: 'danbi',
    name: '단비',
    en: 'DANBI',
    sheet: 'hero',
    throwRow: 0,
    face: 'face_danbi',
    hp: 100,
    arcadeHp: 108,
    style: 'POWER',
    line: '들어오면 친다. 귀신이든 뭐든.',
    desc: 'SLAM · GIANT SWING · 백호\nCHARGE 중엔 맞아도 안 밀린다',
    // the POUND is an overhead SLAM that bounces bodies back up; the forward throw spins the foe
    // round through everyone near her. SPECIAL is the white tiger down the lane; SPECIAL in a grab
    // is the TIGER SWING (three turns, player.js)
    moves: { pound: 'slam', throw: 'swing', special: 'tiger', super: 'tswing' },
    // a CHARGE and its swing take hits without flinching
    armor: true,
    apply: (s) => {
      s.finMul += 0.1
      s.flyMul += 0.15
      s.speed -= 0.05
      s.atkSpeed -= 0.03
      // SPIRIT at 0.8 (Taejin 0.9): at full rate a night ran about 95 SPECIALs and the slugger
      // spent a third of it untouchable (BALANCE.md)
      s.spiritGain -= 0.2
    },
  },
  taejin: {
    id: 'taejin',
    name: '태진',
    en: 'TAEJIN',
    sheet: 'jin',
    throwRow: 1,
    face: 'face_taejin',
    hp: 84,
    arcadeHp: 88,
    style: 'SPEED',
    line: '부적 값은 나중에 받을게. 일단 치자.',
    desc: '4연타 · 공중 2회 · WISP DASH\nDODGE 연속 · WISP BAT 들고 시작',
    start: { charm: 'soul_bat' },
    // the string runs j1, j2, then a thrust and a rising swing instead of one big third hit; the
    // first air ATTACK is a rising swing that keeps him up, the second the dive; RUN + ATTACK is a
    // flying knee. SPECIAL is the WISP DASH, three cuts through the lane himself; SPECIAL in a grab
    // tosses the foe up and bats it out (FUNGO)
    moves: { j3: 't3', slide: 'knee', air: 'airswing', special: 'wisp', super: 'fungo' },
    // DODGE out of any swing that lands, and DODGE again out of a DODGE
    dodgeChain: true,
    apply: (s) => {
      s.atkSpeed += 0.06
      s.speed += 0.08
      s.dodges += 1
      // the third DODGE and the chain stay his; the refill now matches Danbi's (BALANCE.md)
      s.dodgeRefill = 0.5
      s.batMul -= 0.18
      // his WISP DASH carries more of his defence than her tiger does hers: SPIRIT at 0.9
      s.spiritGain -= 0.1
    },
  },
}
