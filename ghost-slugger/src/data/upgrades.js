// 도장 DOJO: permanent upgrades bought with MERIT (공덕) between runs. The save field is still save.soul.
// gate[lv]: the GATE that must be open (save.gateMax) to buy level lv + 1. Power arrives as the
// GATEs ask for it: LV 1 at once, LV 2 from GATE 1, LV 3 from GATE 3, EXTRA LIFE from GATE 2. A full
// DOJO at GATE 0 more than halved the CONTINUEs (BALANCE.md). Levels bought before the gates came
// in stay as they are; they only stop climbing until the gate opens.
import { PALETTES, colorCost } from './palettes.js'

const STEP = [0, 1, 3]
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
    name: 'SP 수련',
    max: 2,
    cost: [60, 140],
    desc: (lv) => `STAGE 시작 SP +${(lv * 3) / 10}`,
  },
  {
    id: 'luck',
    en: 'GOOD FORTUNE',
    name: '길운',
    max: 2,
    cost: [90, 200],
    desc: (lv) => `RARE 부적 확률 +${lv * 13}%`,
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
    desc: (lv) => `EPIC 부적 확률 +${lv * 8}%`,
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
  {
    id: 'life',
    en: 'EXTRA LIFE',
    name: '목숨',
    max: 1,
    cost: [450],
    gate: [2],
    desc: () => '첫 CREDIT의 LIFE +1',
  },
  // variety, not power: each level puts one charm or treasure a feat still holds back into the
  // pools early (data/feats.js SCOUT). No gate.
  {
    id: 'scout',
    en: 'SCOUT',
    name: '수소문',
    max: 3,
    cost: [100, 160, 240],
    gate: [0, 0, 0],
    desc: () => '잠긴 부적이나 보물 하나를 먼저 푼다',
  },
]
export const upgradeById = Object.fromEntries(UPGRADES.map((u) => [u.id, u]))
// the GATE level lv + 1 waits for (0: none)
export const gateFor = (u, lv) => (u.gate || STEP)[lv] ?? STEP[STEP.length - 1]
// can this profile buy the next level: 'max', a GATE number still shut, or true
export function canBuy(save, u) {
  const lv = save.dojo[u.id] || 0
  if (lv >= u.max) return 'max'
  const need = gateFor(u, lv)
  return (save.gateMax || 0) >= need ? true : need
}
// What DOJO would sell this profile next (GAME OVER's MERIT line): the cheapest level on open
// sale, or a 2P colour once they are bought or behind a GATE. SCOUT is left out when the feats
// hold nothing back (`locked` counts what they do).
export function nextPrice(save, locked = 1) {
  let best = null
  for (const u of UPGRADES) {
    if (canBuy(save, u) !== true || (u.id === 'scout' && !locked)) continue
    const cost = u.cost[save.dojo[u.id] || 0]
    if (!best || cost < best.cost) best = { en: u.en, cost }
  }
  const left = ([id, P]) => P.swaps.some((sw) => !save.colors?.[id + '.' + sw.id])
  if (!best && Object.entries(PALETTES).some(left)) best = { en: 'COLOR', cost: colorCost(save.colors) }
  return best
}
