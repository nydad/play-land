// 부적 CHARMS: slotted boons from five schools, plus LEGEND duos when two schools meet.
// v: [COMMON, RARE, EPIC] base values. Each level above 1 adds 25% (rounded).
export const SCHOOLS = {
  fire: { kr: '화', en: 'FIRE', color: '#ff6a3d', icon: 0 },
  thunder: { kr: '뇌', en: 'THUNDER', color: '#ffe14d', icon: 2 },
  soul: { kr: '혼', en: 'SOUL', color: '#5ef0ff', icon: 7 },
  iron: { kr: '금', en: 'IRON', color: '#ffb54a', icon: 1 },
  wind: { kr: '풍', en: 'WIND', color: '#7dff9a', icon: 5 },
}
export const SCHOOL_IDS = Object.keys(SCHOOLS)
export const SLOTS = { bat: 'BAT', swing: 'SWING', dodge: 'DODGE', special: 'SPECIAL' }
export const RARITY = [
  { en: 'COMMON', color: '#cfd6e6' },
  { en: 'RARE', color: '#4fb4ff' },
  { en: 'EPIC', color: '#c47bff' },
  { en: 'LEGEND', color: '#ffcf3f' },
]

export const CHARMS = [
  // ---- BAT: every combo hit ----
  {
    id: 'fire_bat',
    school: 'fire',
    slot: 'bat',
    name: '화염 배트',
    en: 'FLAME BAT',
    v: [5, 7, 10],
    desc: (v) => `타격이 불을 붙인다. 화상 초당 ${v} · 3초`,
  },
  {
    id: 'thunder_bat',
    school: 'thunder',
    slot: 'bat',
    name: '뇌격 배트',
    en: 'VOLT BAT',
    v: [13, 18, 25],
    desc: (v) => `4번째 타격마다 연쇄 번개 ${v}`,
  },
  {
    id: 'soul_bat',
    school: 'soul',
    slot: 'bat',
    name: '귀화 배트',
    en: 'WISP BAT',
    v: [10, 14, 19],
    desc: (v) => `타격의 30%가 유도 혼불 ${v}`,
  },
  {
    id: 'iron_bat',
    school: 'iron',
    slot: 'bat',
    name: '금강 배트',
    en: 'DIAMOND BAT',
    v: [30, 45, 60],
    desc: (v) => `타격 피해 +${v}%`,
  },
  {
    id: 'wind_bat',
    school: 'wind',
    slot: 'bat',
    name: '질풍 배트',
    en: 'GALE BAT',
    v: [18, 26, 34],
    desc: (v) => `공격 속도 +${v}% · 적을 끌어당긴다`,
  },
  // ---- SWING: finisher (3rd hit) and charged swings ----
  {
    id: 'fire_swing',
    school: 'fire',
    slot: 'swing',
    name: '홈런 폭발',
    en: 'BLAST HOMER',
    v: [24, 34, 46],
    desc: (v) => `날아간 적이 부딪히면 폭발 ${v}`,
  },
  {
    id: 'thunder_swing',
    school: 'thunder',
    slot: 'swing',
    name: '낙뢰 스윙',
    en: 'BOLT SWING',
    v: [26, 36, 50],
    desc: (v) => `마무리 타격에 낙뢰 ${v}`,
  },
  {
    id: 'soul_swing',
    school: 'soul',
    slot: 'swing',
    name: '유령구',
    en: 'GHOST BALL',
    v: [22, 31, 42],
    desc: (v) => `마무리 타격이 관통 혼구 ${v}를 날린다`,
  },
  {
    id: 'iron_swing',
    school: 'iron',
    slot: 'swing',
    name: '강철 스윙',
    en: 'STEEL SWING',
    v: [50, 75, 100],
    desc: (v) => `마무리 피해 +${v}% · 날린 적 충돌 피해 2배`,
  },
  {
    id: 'wind_swing',
    school: 'wind',
    slot: 'swing',
    name: '회오리',
    en: 'TWISTER',
    v: [16, 22, 30],
    desc: (v) => `풀스윙이 회오리를 일으킨다. 초당 ${v}`,
  },
  // ---- DODGE ----
  {
    id: 'fire_dodge',
    school: 'fire',
    slot: 'dodge',
    name: '불꽃 걸음',
    en: 'FIRE STEP',
    v: [10, 14, 19],
    desc: (v) => `회피 경로에 불길. 초당 ${v}`,
  },
  {
    id: 'thunder_dodge',
    school: 'thunder',
    slot: 'dodge',
    name: '전광석화',
    en: 'FLASH STEP',
    v: [16, 22, 30],
    desc: (v) => `회피로 스친 적에게 번개 ${v}`,
  },
  {
    id: 'soul_dodge',
    school: 'soul',
    slot: 'dodge',
    name: '잔상',
    en: 'AFTERIMAGE',
    v: [22, 30, 40],
    desc: (v) => `회피한 자리에 잔상. 1초 뒤 폭발 ${v}`,
  },
  {
    id: 'iron_dodge',
    school: 'iron',
    slot: 'dodge',
    name: '철갑 회피',
    en: 'IRON STEP',
    v: [4, 3, 2],
    desc: (v) => `회피 후 방어막 1회 (재사용 ${v}초)`,
    low: true,
  },
  {
    id: 'wind_dodge',
    school: 'wind',
    slot: 'dodge',
    name: '이단 회피',
    en: 'DOUBLE STEP',
    v: [25, 35, 45],
    desc: (v) => `회피 +1회 · 거리 +${v}%`,
  },
  // ---- SPECIAL: the white tiger (and the desperation spin) ----
  {
    id: 'fire_special',
    school: 'fire',
    slot: 'special',
    name: '화호',
    en: 'FIRE TIGER',
    v: [14, 20, 27],
    desc: (v) => `백호가 지나간 길이 불탄다. 초당 ${v}`,
  },
  {
    id: 'thunder_special',
    school: 'thunder',
    slot: 'special',
    name: '뇌호',
    en: 'THUNDER TIGER',
    v: [22, 30, 40],
    desc: (v) => `백호에 맞은 적마다 낙뢰 ${v}`,
  },
  {
    id: 'soul_special',
    school: 'soul',
    slot: 'special',
    name: '귀환',
    en: 'RETURN TIGER',
    v: [60, 80, 100],
    desc: (v) => `백호가 돌아오며 한 번 더 (${v}%)`,
  },
  {
    id: 'iron_special',
    school: 'iron',
    slot: 'special',
    name: '금호',
    en: 'GOLD TIGER',
    v: [50, 75, 100],
    desc: (v) => `필살 피해 +${v}% · 시전 후 2초 무적`,
  },
  {
    id: 'wind_special',
    school: 'wind',
    slot: 'special',
    name: '풍호',
    en: 'WIND TIGER',
    v: [40, 60, 80],
    desc: (v) => `기력 획득 +${v}%`,
  },
]

export const DUOS = [
  {
    id: 'plasma',
    need: ['fire', 'thunder'],
    name: '플라즈마',
    en: 'PLASMA',
    desc: '불붙은 적이 번개에 맞으면 폭발 40',
  },
  {
    id: 'willo',
    need: ['fire', 'soul'],
    name: '도깨비불 축제',
    en: 'WILL-O-FEST',
    desc: '불붙은 적을 쓰러뜨리면 혼불 3발',
  },
  {
    id: 'furnace',
    need: ['fire', 'iron'],
    name: '용광로',
    en: 'FURNACE',
    desc: '불붙은 적이 받는 피해 +35%',
  },
  {
    id: 'wildfire',
    need: ['fire', 'wind'],
    name: '불바람',
    en: 'WILDFIRE',
    desc: '화상이 옆의 적에게 번진다',
  },
  {
    id: 'stormsoul',
    need: ['thunder', 'soul'],
    name: '뇌혼',
    en: 'STORM SOUL',
    desc: '연쇄 번개 +3회 · 혼불 피해 +50%',
  },
  {
    id: 'rod',
    need: ['thunder', 'iron'],
    name: '피뢰침',
    en: 'LIGHTNING ROD',
    desc: '맞으면 주변 4적에 번개 30 · 받는 피해 -20%',
  },
  {
    id: 'thunderrun',
    need: ['thunder', 'wind'],
    name: '천둥 질주',
    en: 'THUNDER RUN',
    desc: '회피 시작과 끝에 낙뢰 26',
  },
  {
    id: 'guardian',
    need: ['soul', 'iron'],
    name: '수호령',
    en: 'GUARDIAN',
    desc: '수호령이 3초마다 탄 하나를 막는다 · 반사 피해 +50%',
  },
  {
    id: 'legion',
    need: ['soul', 'wind'],
    name: '유령 군단',
    en: 'GHOST LEGION',
    desc: '혼불과 잔상이 두 배',
  },
  {
    id: 'gale',
    need: ['iron', 'wind'],
    name: '철풍',
    en: 'STEEL GALE',
    desc: '날린 적이 더 빠르게 모두 관통 · 충돌 피해 +50%',
  },
]

export const charmById = Object.fromEntries(CHARMS.map((c) => [c.id, c]))
export const duoById = Object.fromEntries(DUOS.map((d) => [d.id, d]))

// value of an owned charm {id, r (rarity 0..2), lv}
export function charmValue(owned) {
  const def = charmById[owned.id]
  const base = def.v[owned.r]
  if (def.low) return Math.max(1, base - (owned.lv - 1) * 0.5)
  return Math.round(base * (1 + 0.25 * (owned.lv - 1)))
}
export function describe(owned) {
  if (duoById[owned.id]) return duoById[owned.id].desc
  return charmById[owned.id].desc(charmValue(owned))
}
