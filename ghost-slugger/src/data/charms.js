// 부적 CHARMS: slotted boons from five schools, plus DUO charms when two schools meet.
// v: [COMMON, RARE, EPIC] base values. Each level above 1 adds 25% (rounded).
// mod: how the charm changes a move once it is EPIC or LV3 (modOn), on top of its effect.
import { STAGE_POWER } from './enemies.js'

// en is the school's one name on every HUD and arcade surface (the ball's colours use the same
// five); kr is only the glyph painted on a talisman, never a word to read
export const SCHOOLS = {
  fire: { kr: '火', en: 'FIRE', color: '#ff6a3d', icon: 0 },
  thunder: { kr: '雷', en: 'BOLT', color: '#ffe14d', icon: 2 },
  soul: { kr: '魂', en: 'SOUL', color: '#5ef0ff', icon: 7 },
  iron: { kr: '鐵', en: 'IRON', color: '#ffb54a', icon: 1 },
  wind: { kr: '風', en: 'WIND', color: '#7dff9a', icon: 5 },
}
export const SCHOOL_IDS = Object.keys(SCHOOLS)

// The square root of the STAGE curve (STAGE_POWER: x1.84 by STAGE 6, where it is x3.4). On the
// street the bat grows by it (sim/loaded.js batGrow) and a charm does not: a charm grows by its
// level, and what it deals there is the number on its card. Bosses, lieutenants and arenas take a
// charm's number times this one (sim/procs.js dmgMul).
export const procMul = (stage = 0) => Math.sqrt(STAGE_POWER[Math.min(5, Math.max(0, stage || 0))])
// the charms whose number is damage: fire, thunder and soul procs, and WIND's twister (per second)
export const PROC_DMG = new Set(
  ['fire', 'thunder', 'soul'].flatMap((s) => ['bat', 'swing', 'dodge', 'special'].map((m) => s + '_' + m))
)
PROC_DMG.delete('soul_special') // the second pass, in percent
PROC_DMG.add('wind_swing')
// the share of that number a street regular takes, whatever set the charm off. The card prints it.
export const STREET = 0.75

export const SLOTS = { bat: 'BAT', swing: 'SWING', dodge: 'DODGE', special: 'SPECIAL' }
export const RARITY = [
  { en: 'COMMON', color: '#cfd6e6' },
  { en: 'RARE', color: '#4fb4ff' },
  { en: 'EPIC', color: '#c47bff' },
  { en: 'DUO', color: '#ffcf3f' },
]

export const CHARMS = [
  // ---- BAT: every combo hit ----
  {
    id: 'fire_bat',
    field: '타격 시 화상',
    school: 'fire',
    slot: 'bat',
    name: '불꽃 배트',
    en: 'FLAME BAT',
    v: [5, 7, 10],
    desc: (v) => `맞은 적에게 불이 붙는다. 초당 ${v}, 3초`,
  },
  {
    id: 'thunder_bat',
    field: '4타에 연쇄 번개',
    school: 'thunder',
    slot: 'bat',
    name: '번개 배트',
    en: 'VOLT BAT',
    v: [13, 18, 25],
    desc: (v) => `4번째 타격마다 연쇄 번개 ${v}`,
    mod: '마무리 타격이 세 번 친다',
  },
  {
    id: 'soul_bat',
    field: 'JUST에 혼불',
    school: 'soul',
    slot: 'bat',
    name: '혼불 배트',
    en: 'WISP BAT',
    v: [10, 14, 19],
    desc: (v) => `4타마다, 또는 JUST HIT나 COUNTER에 유도 혼불. 피해 ${v}`,
  },
  {
    id: 'iron_bat',
    field: '타격 +#%',
    school: 'iron',
    slot: 'bat',
    name: '무쇠 배트',
    en: 'IRON BAT',
    v: [30, 45, 60],
    desc: (v) => `타격 피해 +${v}%`,
    mod: '모든 스윙이 방패를 깨뜨린다',
  },
  {
    id: 'wind_bat',
    field: '공격 속도 +#%',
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
    field: '충돌 시 폭발',
    school: 'fire',
    slot: 'swing',
    name: '불꽃 타구',
    en: 'BLAST HOMER',
    v: [24, 34, 46],
    desc: (v) => `날아간 적이 부딪히면 폭발 ${v}`,
  },
  {
    id: 'thunder_swing',
    field: '막타에 벼락',
    school: 'thunder',
    slot: 'swing',
    name: '벼락 스윙',
    en: 'BOLT SWING',
    v: [26, 36, 50],
    desc: (v) => `마무리 타격에 벼락 ${v}`,
  },
  {
    id: 'soul_swing',
    field: '막타에 관통구',
    school: 'soul',
    slot: 'swing',
    name: '유령구',
    en: 'GHOST BALL',
    v: [22, 31, 42],
    desc: (v) => `마무리 타격에 관통하는 유령구. 피해 ${v}`,
  },
  {
    id: 'iron_swing',
    field: '충돌 피해 2배',
    school: 'iron',
    slot: 'swing',
    name: '쇠몽둥이',
    en: 'STEEL SWING',
    v: [50, 75, 100],
    desc: (v) => `마무리 타격 피해 +${v}% · 날린 적 충돌 피해 2배`,
  },
  {
    id: 'wind_swing',
    field: '모으면 돌개바람',
    school: 'wind',
    slot: 'swing',
    name: '돌개바람',
    en: 'TWISTER',
    v: [16, 22, 30],
    desc: (v) => `CHARGE 스윙에 돌개바람. 초당 ${v}`,
    mod: 'CHARGE 중에도 제 속도로 걷는다',
  },
  // ---- DODGE ----
  {
    id: 'fire_dodge',
    field: '회피로 불길',
    school: 'fire',
    slot: 'dodge',
    name: '불꽃 걸음',
    en: 'FIRE STEP',
    v: [10, 14, 19],
    desc: (v) => `DODGE 경로에 불길. 초당 ${v}`,
  },
  {
    id: 'thunder_dodge',
    field: '스치면 번개',
    school: 'thunder',
    slot: 'dodge',
    name: '전광석화',
    en: 'FLASH STEP',
    v: [16, 22, 30],
    desc: (v) => `DODGE로 스친 적에게 번개 ${v}`,
  },
  {
    id: 'soul_dodge',
    field: '회피 잔상 폭발',
    school: 'soul',
    slot: 'dodge',
    name: '잔상',
    en: 'AFTERIMAGE',
    v: [22, 30, 40],
    desc: (v) => `DODGE한 자리에 잔상. 1초 뒤 폭발 ${v}`,
    mod: 'DODGE 거리 +50% · 끝까지 무적',
  },
  {
    id: 'iron_dodge',
    field: '회피 후 방어막',
    school: 'iron',
    slot: 'dodge',
    name: '쇠 걸음',
    en: 'IRON STEP',
    v: [4, 3, 2],
    desc: (v) => `회피 뒤 방어막 0.5초. JUST DODGE나 넘어 치면 2초 (${v}초마다)`,
    mod: 'DODGE ATTACK이 방패를 깨고 높이 띄운다',
    low: true,
  },
  {
    id: 'wind_dodge',
    field: '회피 +1회',
    school: 'wind',
    slot: 'dodge',
    name: '두 걸음',
    en: 'DOUBLE STEP',
    v: [25, 35, 45],
    desc: (v) => `DODGE +1회 · 거리 +${v}%`,
  },
  // ---- SPECIAL: Danbi's white tiger, Taejin's WISP DASH (and the desperation spin). The names
  // stay off either, so a card reads true for both sluggers ----
  {
    id: 'fire_special',
    field: '스펠에 불길',
    school: 'fire',
    slot: 'special',
    name: '불길',
    en: 'FIRE TRAIL',
    v: [14, 20, 27],
    desc: (v) => `SPECIAL이 지나간 길이 불탄다. 초당 ${v}`,
    mod: '돌려치기에 HP가 들지 않는다',
  },
  {
    id: 'thunder_special',
    field: '스펠에 벼락',
    school: 'thunder',
    slot: 'special',
    name: '벽력',
    en: 'THUNDERCLAP',
    v: [22, 30, 40],
    desc: (v) => `SPECIAL에 맞은 적마다 벼락 ${v}`,
  },
  {
    id: 'soul_special',
    field: '스펠 추가타',
    school: 'soul',
    slot: 'special',
    name: '메아리',
    en: 'SOUL ECHO',
    v: [60, 80, 100],
    desc: (v) => `SPECIAL이 한 번 더 지나간다 (${v}%)`,
  },
  {
    id: 'iron_special',
    field: '스펠 뒤 무적 2초',
    school: 'iron',
    slot: 'special',
    name: '철갑',
    en: 'IRONCLAD',
    v: [50, 75, 100],
    desc: (v) => `SPECIAL 피해 +${v}% · 쓰고 2초 무적`,
  },
  {
    id: 'wind_special',
    field: 'SP 획득 +#%',
    school: 'wind',
    slot: 'special',
    name: '순풍',
    en: 'TAILWIND',
    v: [40, 60, 80],
    desc: (v) => `SP 획득 +${v}%`,
  },
]

// dmg: a DUO's damage (sim/procs.js deals it), printed where its desc has #
export const DUOS = [
  {
    id: 'plasma',
    need: ['fire', 'thunder'],
    name: '날벼락',
    en: 'FLASHFIRE',
    dmg: 40,
    desc: '불붙은 적이 번개에 맞으면 폭발 #',
    // its words on a road sign (view/pickups.js), where desc is too long to run past
    street: '불붙은 적이 번개에 맞으면 폭발',
  },
  {
    id: 'willo',
    need: ['fire', 'soul'],
    name: '도깨비불',
    en: 'FOXFIRE',
    desc: '불붙은 적을 처치하면 혼불 3발',
  },
  {
    id: 'furnace',
    need: ['fire', 'iron'],
    name: '대장간',
    en: 'FORGE',
    desc: '불붙은 적이 받는 피해 +35%',
  },
  {
    id: 'wildfire',
    need: ['fire', 'wind'],
    name: '들불',
    en: 'WILDFIRE',
    desc: '불이 옆의 적에게 번진다',
  },
  {
    id: 'stormsoul',
    need: ['thunder', 'soul'],
    name: '혼비백산',
    en: 'SOUL SCATTER',
    desc: '연쇄 번개 +3 · 혼불 +50% · 혼불 배트 없으면 4타마다 혼불',
    street: '연쇄 번개 +3 · 혼불 +50%',
  },
  {
    id: 'rod',
    need: ['thunder', 'iron'],
    name: '피뢰침',
    en: 'LIGHTNING ROD',
    dmg: 30,
    desc: '내가 맞으면 주변 적 넷에게 번개 # · 받는 피해 -20%',
    street: '내가 맞으면 넷에게 번개 · 받는 피해 -20%',
  },
  {
    id: 'thunderrun',
    need: ['thunder', 'wind'],
    name: '천둥벌거숭이',
    en: 'THUNDER RUN',
    dmg: 26,
    desc: 'DODGE 시작과 끝에 벼락 #',
    street: 'DODGE 시작과 끝에 벼락',
  },
  {
    id: 'guardian',
    need: ['soul', 'iron'],
    name: '조상님',
    en: 'ANCESTORS',
    desc: '조상님이 3초마다 탄 하나를 막아 준다 · RETURN 피해 +50%',
    street: '3초마다 탄 하나를 막아 준다',
  },
  {
    id: 'legion',
    need: ['soul', 'wind'],
    name: '분신술',
    en: 'SPLIT SOUL',
    desc: '혼불 두 배 · DODGE마다 잔상 둘',
  },
  {
    id: 'gale',
    need: ['iron', 'wind'],
    name: '직선타',
    en: 'LINE DRIVE',
    desc: '날린 적이 빨라져 전부 뚫는다 · 충돌 피해 +50%',
    street: '날린 적이 빨라져 전부 뚫는다',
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
// The lane needs the effect now. The full name and level appear on pickup.
export function fieldLabel(loot) {
  const def = charmById[loot.id]
  return def.field.replace('#', def.v[loot.r])
}
export const MOD_LV = 3
export function modOn(owned) {
  const def = charmById[owned.id]
  return !!def?.mod && (owned.r >= 2 || owned.lv >= MOD_LV)
}
// What a card prints: the damage a street regular takes, the same on every STAGE
export function describe(owned) {
  const duo = duoById[owned.id]
  if (duo) return duo.dmg ? duo.desc.replace('#', Math.round(duo.dmg * STREET)) : duo.desc
  const v = charmValue(owned)
  return charmById[owned.id].desc(PROC_DMG.has(owned.id) ? Math.round(v * STREET) : v)
}
