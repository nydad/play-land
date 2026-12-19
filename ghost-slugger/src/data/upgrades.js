// 도장 DOJO: permanent upgrades bought with MERIT (공덕) between runs. The save field is still save.soul.
export const UPGRADES = [
  {
    id: 'vit',
    en: 'VITALITY',
    name: '체력 단련',
    max: 3,
    cost: [60, 130, 230],
    desc: (lv) => `최대 HP +${lv * 6}`,
    apply: (s, lv) => (s.maxHp += lv * 6),
  },
  {
    id: 'power',
    en: 'POWER',
    name: '타격 수련',
    max: 3,
    cost: [70, 160, 270],
    desc: (lv) => `모든 피해 +${lv * 3}%`,
    apply: (s, lv) => (s.dmg += lv * 0.03),
  },
  {
    id: 'spirit',
    en: 'SPIRIT',
    name: '기력 수련',
    max: 2,
    cost: [60, 140],
    desc: (lv) => `전투마다 기력 +${lv * 30}`,
  },
  {
    id: 'luck',
    en: 'REROLL',
    name: '한 번 더',
    max: 2,
    cost: [90, 200],
    desc: (lv) => `보상 REROLL +${lv}회`,
  },
  {
    id: 'wealth',
    en: 'POCKET MONEY',
    name: '용돈',
    max: 2,
    cost: [60, 130],
    desc: (lv) => `시작 엽전 +${lv * 60}`,
  },
  {
    id: 'rare',
    en: 'INSIGHT',
    name: '안목',
    max: 2,
    cost: [120, 250],
    desc: (lv) => `희귀 부적 확률 +${lv * 8}%`,
  },
  {
    id: 'medic',
    en: 'HERBAL TONIC',
    name: '쌍화탕',
    max: 2,
    cost: [70, 170],
    desc: (lv) => `보스를 잡으면 HP 회복 +${lv * 20}%`,
  },
  // first credit only: a spare for the ONE CREDIT attempt, not for every CONTINUE after it
  { id: 'life', en: 'EXTRA LIFE', name: '목숨', max: 1, cost: [450], desc: () => '첫 CREDIT의 LIFE +1' },
]
export const upgradeById = Object.fromEntries(UPGRADES.map((u) => [u.id, u]))
