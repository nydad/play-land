// Playable sluggers. This order is also the arcade continue line-up.
// moves: a character's own move in place of the shared one (player.js resolves every id through it).
export const CHARACTERS = {
  danbi: {
    finish: 'story_homer',
    dawn: 'dawn',
    after: '첫차 다니네.',
    id: 'danbi',
    driveName: '혜성구',
    spellName: '백호',
    greatName: '쌍호출격',
    name: '단비',
    en: 'DANBI',
    tint: '#ff6c68',
    role: '강타',
    cue: '모아 치는 동안 버틴다',
    advice: '정타로 홈런 · 백호 두 마리가 협공',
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
    finish: 'story_jin',
    dawn: 'dawn_city',
    after: '부적 값은 다 받았다.',
    id: 'taejin',
    driveName: '분신타',
    spellName: '도깨비불',
    greatName: '귀화십자',
    name: '태진',
    en: 'TAEJIN',
    tint: '#5ef0ff',
    role: '속공',
    cue: '두 번 구르고 공중에서 두 번 친다',
    advice: '4연타 후 돌진 · 귀화십자',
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
  sori: {
    finish: 'story_sori',
    dawn: 'dawn_sori',
    after: '토끼야, 달은 내가 고쳐 놓을게.',
    id: 'sori',
    driveName: '댕기치기',
    spellName: '강강술래',
    greatName: '대강강술래',
    name: '소리',
    en: 'SORI',
    sheet: 'sori',
    throwRow: 2,
    face: 'face_sori',
    tint: '#f8a3ff',
    role: '장단',
    cue: '한 박자 쉬고 치면 옆줄까지 울린다',
    advice: '댕기로 적을 모아 강강술래',
    hp: 88,
    arcadeHp: 94,
    style: 'RHYTHM',
    line: '한 판 신나게 놀아 볼까?',
    desc: '장단 · 휘모리 · 강강술래\n박자에 맞춘 타격이 넓게 울린다',
    moves: { j3: 'round', slide: 'spinStep', special: 'circle', super: 'kite', drive: 'ribbon' },
    apply: (s) => {
      s.batMul -= 0.12
      s.atkSpeed += 0.015
      s.speed += 0.04
      s.spiritGain -= 0.16
      s.comboTime += 0.28
    },
  },
  gangsoe: {
    finish: 'story_gangsoe',
    dawn: 'dawn_gangsoe',
    after: '애썼다. 조금만 자고 가자.',
    id: 'gangsoe',
    driveName: '황소몰이',
    spellName: '발구름',
    greatName: '산울림',
    name: '강쇠',
    en: 'GANGSOE',
    sheet: 'gangsoe',
    throwRow: 3,
    face: 'face_gangsoe',
    tint: '#ffb735',
    role: '씨름',
    cue: '맞힌 뒤 앞과 공격을 함께 눌러 잡는다',
    advice: '잡고 아래로 메치기 · 지축을 흔드는 발구름',
    hp: 112,
    arcadeHp: 116,
    style: 'GRAPPLE',
    line: '씨름판에 올라왔으면 한판 해야지!',
    desc: '샅바잡기 · 들배지기 · 발구름\n메친 적으로 주위를 쓸어낸다',
    moves: {
      j3: 'heaveHit',
      slide: 'tackle',
      pound: 'slam',
      special: 'quake',
      super: 'crater',
      drive: 'ram',
    },
    apply: (s) => {
      s.speed -= 0.065
      s.atkSpeed -= 0.055
      s.throwMul += 0.26
      s.poundMul += 0.14
      s.spiritGain -= 0.19
      s.dodgeDist -= 0.1
    },
  },
}
export const ROSTER = Object.keys(CHARACTERS)
