// Base stats are for stage 1. Later stages scale hp/damage/speed (see STAGE_SCALE).
// sprite: stance frames [idle, walk, windup, strike]; hit: [run, hurt, airborne, down]
// carry: a floor item (sim/items.js) it has on it. It drops on a finishing blow (the last hit of a
// string, a CHARGE) one time in three, and always from an elite (world.js kill).
const sheet = (k, row) => [0, 1, 2, 3].map((i) => k + ':' + (row * 4 + i))
export const ENEMIES = {
  talgwi: {
    name: '양반탈',
    en: 'YANGBAN',
    ai: 'brawler',
    hp: 42,
    speed: 54,
    w: 10,
    h: 60,
    pts: 100,
    sprite: sheet('byeolsin', 0),
    hit: sheet('byeolsin_hit', 0),
    atk: { range: 30, depth: 9, tell: 0.44, active: 0.09, rec: 0.5, dmg: 7, kb: 70, hits: 2, gap: 0.2 },
  },
  jeoseung: {
    name: '저승사자',
    en: 'REAPER',
    ai: 'caster',
    hp: 38,
    speed: 46,
    w: 10,
    h: 66,
    pts: 150,
    sprite: sheet('foes', 1),
    hit: sheet('hitposes', 1),
    shot: { kind: 'ghostfire', tell: 0.78, speed: 104, dmg: 9, near: 110, far: 190 },
  },
  saseul: {
    name: '사슬귀',
    en: 'CHAIN',
    ai: 'brute',
    hp: 125,
    speed: 34,
    w: 14,
    h: 72,
    pts: 260,
    heavy: true,
    carry: 'manhole',
    sprite: sheet('sunra', 0),
    hit: sheet('sunra_hit', 0),
    atk: {
      range: 38,
      depth: 12,
      tell: 0.86,
      active: 0.12,
      rec: 0.9,
      dmg: 16,
      kb: 190,
      down: true,
      zone: true,
    },
  },
  yeou: {
    name: '구미호',
    en: 'GUMIHO',
    ai: 'ninja',
    hp: 36,
    speed: 96,
    w: 9,
    h: 58,
    pts: 170,
    sprite: sheet('byeolsin', 2),
    hit: sheet('byeolsin_hit', 2),
    atk: { range: 110, depth: 9, tell: 0.4, active: 0.3, rec: 0.55, dmg: 9, kb: 90, dash: 270 },
    shot: { kind: 'bead', tell: 0.61, speed: 176, dmg: 6, near: 105, far: 231 },
  },
  crow: {
    name: '역무 까마귀',
    en: 'CROW',
    ai: 'sprinter',
    hp: 52,
    speed: 60,
    w: 10,
    h: 64,
    pts: 180,
    carry: 'ball',
    sprite: sheet('visitors', 0),
    hit: sheet('reactions', 0),
    atk: { range: 36, depth: 9, tell: 0.38, active: 0.08, rec: 0.55, dmg: 5, kb: 60, hits: 3, gap: 0.13 },
  },
  blossom: {
    name: '꽃부채 귀신',
    en: 'BLOSSOM',
    ai: 'fan',
    hp: 44,
    speed: 58,
    w: 10,
    h: 62,
    pts: 200,
    carry: 'cracker',
    sprite: sheet('gut', 3),
    hit: sheet('gut_hit', 3),
    shot: { kind: 'petal', tell: 0.82, speed: 122, dmg: 7, near: 100, far: 180, spread: 3 },
  },
  guard: {
    name: '금갑 수문장',
    en: 'GOLD GUARD',
    ai: 'guard',
    hp: 150,
    speed: 38,
    w: 14,
    h: 74,
    pts: 320,
    heavy: true,
    shield: true,
    sprite: sheet('sunra', 1),
    hit: sheet('sunra_hit', 1),
    atk: {
      range: 42,
      depth: 12,
      tell: 0.9,
      active: 0.12,
      rec: 0.85,
      dmg: 18,
      kb: 200,
      down: true,
      zone: true,
    },
    bash: { tell: 0.62, active: 0.28, rec: 0.6, dmg: 12, kb: 160, dash: 190 },
  },
  wolf: {
    name: '흰 늑대',
    en: 'WHITE WOLF',
    ai: 'wolf',
    hp: 62,
    speed: 92,
    w: 13,
    h: 58,
    pts: 220,
    carry: 'soju',
    sprite: sheet('visitors', 3),
    hit: sheet('reactions', 3),
    atk: { range: 44, depth: 9, tell: 0.34, active: 0.09, rec: 0.45, dmg: 8, kb: 80 },
    lunge: { tell: 0.56, speed: 410, dist: 210, dmg: 12, kb: 180, down: true },
  },
  // ---- bosses of stages 1, 3, 5 ----
  // STAGE-scaled charm procs shortened late fights. Keep the first five boss buffs,
  // but leave room for builds without damage procs against Heukbeom (docs/dev/SOLO-QA.md).
  // The late bosses got their bite back through damage and shorter tells more than HP: an
  // all-WIND build with no damage proc already took 188 s over HEUKBEOM at 6,500 (BALANCE.md).
  jangseung: {
    name: '천하대장군',
    en: 'JANGSEUNG',
    title: 'THE GENERAL',
    ai: 'jangseung',
    boss: true,
    hp: 990,
    streetHp: 3100,
    dmg: 0.68,
    tell: 0.96,
    speed: 30,
    w: 18,
    h: 98,
    pts: 5000,
    heavy: true,
    sprite: sheet('wardens', 0),
    play: sheet('wardens_plays', 0),
    fall: sheet('wardens_fall', 0),
    face: 'face_jangseung',
  },
  chasa: {
    name: '강림차사',
    en: 'GANGNIM',
    title: 'RED ROPE',
    ai: 'chasa',
    boss: true,
    hp: 2730,
    streetHp: 5730,
    dmg: 1.5,
    tell: 0.88,
    speed: 52,
    w: 14,
    h: 90,
    pts: 11000,
    heavy: true,
    sprite: sheet('wardens', 1),
    play: sheet('wardens_plays', 1),
    fall: sheet('wardens_fall', 1),
    face: 'face_chasa',
  },
  bulgasari: {
    name: '불가사리',
    en: 'BULGASARI',
    title: 'IRON EATER',
    ai: 'bulgasari',
    boss: true,
    hp: 5000,
    streetHp: 10500,
    dmg: 2.05,
    tell: 0.8,
    speed: 40,
    w: 20,
    h: 98,
    pts: 18000,
    heavy: true,
    sprite: sheet('wardens', 2),
    play: sheet('wardens_plays', 2),
    fall: sheet('wardens_fall', 2),
    face: 'face_bulgasari',
  },
  // ---- bosses ----
  dueok: {
    name: '두억시니',
    en: 'DUEOKSINI',
    title: 'CLEANUP HITTER',
    ai: 'dueok',
    boss: true,
    hp: 1740,
    streetHp: 3650,
    dmg: 1.21,
    tell: 0.94,
    speed: 62,
    w: 22,
    h: 108,
    pts: 8000,
    heavy: true,
    sprite: sheet('dohwa', 0),
    play: sheet('dohwa_plays', 0),
    fall: sheet('dohwa_fall', 0),
    face: 'face_dueok',
  },
  wolha: {
    name: '월하',
    en: 'WOLHA',
    title: 'FAN DANCER',
    ai: 'wolha',
    boss: true,
    hp: 3800,
    streetHp: 5510,
    dmg: 1.85,
    tell: 0.82,
    speed: 70,
    w: 16,
    h: 104,
    pts: 14000,
    heavy: true,
    sprite: sheet('dohwa', 1),
    play: sheet('dohwa_plays', 1),
    fall: sheet('dohwa_fall', 1),
    face: 'face_wolha',
  },
  heukbeom: {
    name: '흑범',
    en: 'HEUKBEOM',
    title: 'MOUNTAIN KING',
    ai: 'heukbeom',
    boss: true,
    hp: 6900,
    dmg: 1.84,
    tell: 0.99,
    speed: 84,
    w: 22,
    h: 114,
    pts: 25000,
    heavy: true,
    sprite: sheet('lords', 2),
    play: sheet('lords_plays', 2),
    fall: sheet('lords_fall', 2),
    face: 'face_heukbeom',
  },
}
// Variants: a known ghost in another colour (a hue turn at draw time, no new art) with one
// rule of its own.
//   TWIN MASK  splits in two when it falls; the halves are small and quick
//   EXPRESS    runs a lit lane at you and bowls over any ghost in the way
//   STOKER     lobs a lit briquette at where you stand: it bursts on whoever is there,
//              and batted back it is yours
Object.assign(ENEMIES, {
  twin: {
    ...ENEMIES.talgwi,
    sprite: sheet('foes', 0),
    hit: sheet('hitposes', 0),
    name: '쌍둥이탈',
    en: 'TWIN MASK',
    hue: 150,
    hp: 50,
    pts: 160,
    split: 'twinlet',
  },
  twinlet: {
    ...ENEMIES.talgwi,
    sprite: sheet('foes', 0),
    hit: sheet('hitposes', 0),
    name: '쌍둥이탈',
    en: 'TWIN MASK',
    hue: 150,
    hp: 20,
    speed: 82,
    scale: 0.74,
    pts: 60,
  },
  express: {
    ...ENEMIES.crow,
    name: '급행 까치',
    en: 'EXPRESS',
    ai: 'wolf',
    sprite: sheet('nori', 3),
    hit: sheet('nori_hit', 3),
    atk: { range: 36, depth: 9, tell: 0.38, active: 0.08, rec: 0.55, dmg: 6, kb: 60 },
    lunge: { tell: 0.62, speed: 440, dist: 300, dmg: 11, kb: 170, down: true, lane: true, bowl: true },
  },
  stoker: {
    ...ENEMIES.jeoseung,
    name: '화부',
    en: 'STOKER',
    sprite: sheet('sunra', 3),
    hit: sheet('sunra_hit', 3),
    hp: 46,
    pts: 200,
    carry: 'coal',
    shot: { kind: 'lob', tell: 0.9, speed: 0, dmg: 12, near: 100, far: 190 },
  },
})
// More variants, one rule each (sim/enemy.js):
//   BIG MASK     a head taller and slow: one overhead that knocks you down, no string
//   RED MASK     hits from the front glance off (GUARD) and it shoves back; open from behind,
//                to a grab, a throw or a CHARGE, and four glancing hits break the guard
//   AXE CHAIN    whirls the chain all the way round; the red ring on the floor is its reach
//   RAZOR FAN    no petals: two dash cuts with the steel-edged fans, a beat between, the second
//                re-aimed
//   SHADE FOX    smoke where she stands, then she is behind you and cuts
//   PACK LEADER  howls: every ghost near it moves and swings faster for a few seconds
Object.assign(ENEMIES, {
  bigmask: {
    ...ENEMIES.talgwi,
    name: '거드름탈',
    en: 'BIG MASK',
    sprite: sheet('nori', 0),
    hit: sheet('nori_hit', 0),
    hp: 80,
    speed: 40,
    scale: 1.24,
    pts: 180,
    warn: true,
    atk: { range: 38, depth: 11, tell: 0.72, active: 0.1, rec: 0.85, dmg: 11, kb: 170, down: true },
  },
  redmask: {
    ...ENEMIES.talgwi,
    name: '붉은탈',
    en: 'RED MASK',
    sprite: sheet('nori', 1),
    hit: sheet('nori_hit', 1),
    ward: true, // look only: the guard is drawn as a paper ward (view/world.js guardWard)
    hp: 54,
    pts: 220,
    shield: true,
    counter: { tell: 0.26, active: 0.08, rec: 0.5, range: 32, dmg: 4, kb: 170 },
  },
  axechain: {
    ...ENEMIES.saseul,
    name: '도끼 반달곰',
    en: 'AXE BEAR',
    sprite: sheet('sunra', 2),
    hit: sheet('sunra_hit', 2),
    hp: 140,
    pts: 340,
    sweep: { tell: 1.0, r: 56, dmg: 14 },
  },
  razorfan: {
    ...ENEMIES.blossom,
    name: '칼부채 자객',
    en: 'RAZOR FAN',
    ai: 'blade',
    hue: 280,
    hp: 52,
    speed: 64,
    pts: 240,
    shot: undefined,
    atk: {
      range: 120,
      depth: 9,
      tell: 0.52,
      active: 0.26,
      rec: 0.65,
      dmg: 8,
      kb: 110,
      dash: 300,
      steps: 2,
      gap: 0.3,
    },
  },
  shadefox: {
    ...ENEMIES.yeou,
    // GUMIHO's own hanbok with the hue turned: her dark twin, not the masked ninja she used to be
    name: '그림자 여우',
    en: 'SHADE FOX',
    shot: { kind: 'kunai', tell: 0.5, speed: 175, dmg: 6, near: 130, far: 210 },
    hue: 250,
    hp: 44,
    pts: 260,
    blink: { tell: 0.6, cut: 0.36, range: 34, depth: 10, dmg: 10, kb: 120, every: 3.4 },
  },
  packleader: {
    ...ENEMIES.wolf,
    name: '우두머리 늑대',
    en: 'PACK LEADER',
    hue: 'ink',
    hp: 92,
    scale: 1.14,
    pts: 320,
    howl: { tell: 0.7, r: 140, time: 4, every: 7.5 },
  },
})
// Regular enemies scale per stage. Bosses carry their own numbers: hp, and dmg/tell multipliers
// for the stage they guard. Damage climbs gently (a late heavy no longer hits twice as hard as
// the boss); the late threat is in shorter tells, more attack tokens and fuller rooms. The six
// variants and the mid-bosses made ordinary rooms deadlier, mostly for a beginner: damage came
// down about a tenth from STAGE 2 to pay for them (BALANCE.md). HP came down from STAGE 2 too
// (x2.85 by STAGE 6, was x3.4) once a plain charm proc only chips a street regular (procs.js).
export const STAGE_SCALE = [
  { hp: 1, dmg: 1.15, speed: 1, tell: 0.96 },
  { hp: 1.26, dmg: 1.3, speed: 1.03, tell: 0.9 },
  { hp: 1.6, dmg: 1.72, speed: 1.06, tell: 0.84 },
  { hp: 2.0, dmg: 2.05, speed: 1.09, tell: 0.78 },
  { hp: 2.3, dmg: 2.3, speed: 1.12, tell: 0.73 },
  { hp: 2.85, dmg: 2.52, speed: 1.15, tell: 0.7 },
]
// The batter's own STAGE curve: charm procs, the ball and fortunes grow with its square root
// (data/charms.js procMul), a boss slam with all of it (sim/player.js). It is the HP curve 7.0
// shipped with. A boss's bar never follows STAGE_SCALE (enemy.js), so trimming street HP must
// not weaken the batter against a boss.
export const STAGE_POWER = [1, 1.34, 1.8, 2.3, 2.7, 3.4]
// no single blow from a regular takes more than this share of your HP (bosses are exempt)
export const GRUNT_CAP = 0.35
// Elite affixes (modern roguelite flavour): one per elite, two from GATE 2.
export const AFFIXES = {
  swift: { name: 'SWIFT', kr: '날쌘', color: '#7dff9a' },
  iron: { name: 'ARMORED', kr: '질긴', color: '#ffd24a' },
  burning: { name: 'BLAZE', kr: '불붙은', color: '#ff6a3d' },
  ghost: { name: 'PHANTOM', kr: '흐릿한', color: '#8fe8ff' },
  vamp: { name: 'LEECH', kr: '피 빠는', color: '#ff3f7a' },
}
// Mid-bosses (sim/bounty.js MID): a known ghost grown big, one per stage from STAGE 2, closing a
// FIGHT room past the middle of the map (sim/run.js makeRoom). More than a BOUNTY (three moves,
// a three-layer bar), less than the stage boss. Each has its own stance and special attacks.
// Look only (view/world.js, core/gfx.js): `hue` is a turn in degrees or a named look, `aura` the
// spirit fire a mid-boss carries along its back (light, mid, deep), `halo` a nimbus behind the head.
Object.assign(ENEMIES, {
  oksajang: {
    ...ENEMIES.saseul,
    name: '옥사장',
    en: 'OKSAJANG',
    scale: 1.5,
    sprite: sheet('dohwa', 3),
    play: sheet('dohwa_plays', 3),
    fall: sheet('dohwa_fall', 3),
    hit: [sheet('dohwa', 3)[1], ...sheet('dohwa_fall', 3).slice(0, 3)],
    face: 'face_oksajang',
    aura: ['#f4fff0', '#8dffb4', '#2fbf7a'],
    pts: 1000,
  },
  baengnang: {
    ...ENEMIES.wolf,
    name: '백랑',
    en: 'BAENGNANG',
    scale: 1.45,
    sprite: sheet('baekrang', 0),
    hit: sheet('baekrang', 1),
    leap: sheet('baekrang', 2),
    play: sheet('baekrang', 3),
    aura: ['#ffffff', '#bfeaff', '#6fc4ff'],
    pts: 1000,
  },
  geumgang: {
    ...ENEMIES.guard,
    name: '금강역사',
    en: 'GEUMGANG',
    scale: 1.4,
    sprite: sheet('dohwa', 2),
    play: sheet('dohwa_plays', 2),
    fall: sheet('dohwa_fall', 2),
    hit: [sheet('dohwa', 2)[1], ...sheet('dohwa_fall', 2).slice(0, 3)],
    face: 'face_geumgang',
    aura: ['#fffbe0', '#ffd24a', '#c9741f'],
    halo: true,
    pts: 1000,
  },
})

// Street specialists. These have their own wind-up, attack and reaction rows;
// ordinary attacks share the timing and hit rules with the rest of the cast.
function specialist(file, row, name, en, ai, hp, speed, w, h, pts, extra) {
  return {
    name,
    en,
    ai,
    hp,
    speed,
    w,
    h,
    pts,
    sprite: sheet(file, row),
    hit: sheet(file + '_hit', row),
    crew: true,
    ...extra,
  }
}
// These street gangs have a fourth reaction for getting back up.
function local(row, name, en, ai, hp, speed, w, h, pts, atk, file = 'locals') {
  const unit = specialist(file, row, name, en, ai, hp, speed, w, h, pts, { atk })
  const [hurt, air, down, rise] = unit.hit
  unit.hit = [unit.sprite[1], hurt, air, down]
  unit.rise = rise
  return unit
}
Object.assign(ENEMIES, {
  mackerel: local(
    0,
    '고등어 장수',
    'MACKEREL',
    'fish',
    39,
    68,
    11,
    54,
    170,
    {
      range: 163,
      depth: 9,
      tell: 0.76,
      rec: 1.05,
      dmg: 8,
      kb: 90,
    },
    'hawkers'
  ),
  chef: local(
    1,
    '가마솥귀',
    'HOT POT',
    'chef',
    59,
    48,
    14,
    58,
    220,
    {
      range: 52,
      depth: 12,
      tell: 0.91,
      rec: 0.94,
      dmg: 10,
      kb: 106,
    },
    'hawkers'
  ),
  satgat: local(
    2,
    '삿갓깨비',
    'STRAW HAT',
    'spinner',
    33,
    81,
    11,
    44,
    145,
    {
      range: 92,
      depth: 11,
      tell: 0.6,
      rec: 1.13,
      dmg: 7,
      kb: 88,
    },
    'hawkers'
  ),
  catcher: local(
    3,
    '귀문 포수',
    'BACKSTOP',
    'catcher',
    68,
    64,
    14,
    61,
    265,
    {
      range: 48,
      depth: 11,
      tell: 0.51,
      rec: 0.91,
      dmg: 9,
      kb: 166,
    },
    'hawkers'
  ),
  tokenimp: local(0, '전격깨비', 'HIGH VOLT', 'boxer', 41, 63, 11, 51, 165, {
    range: 95,
    depth: 9,
    tell: 0.68,
    rec: 0.76,
    dmg: 9,
    kb: 150,
  }),
  porter: local(1, '망자 짐꾼', 'PORTER', 'porter', 53, 51, 12, 62, 180, {
    range: 37,
    depth: 13,
    tell: 0.76,
    rec: 0.88,
    dmg: 11,
    kb: 128,
  }),
  gaeguri: local(2, '강변 청개구리', 'RIVER KICK', 'leaper', 36, 74, 11, 46, 185, {
    range: 118,
    depth: 10,
    tell: 0.64,
    rec: 0.7,
    dmg: 8,
    kb: 138,
  }),
  geomgwi: specialist('gut', 0, '산성 검귀', 'SENTRY', 'sentry', 48, 62, 10, 65, 210, {
    atk: {
      range: 58,
      depth: 9,
      tell: 0.64,
      rec: 0.78,
      dmg: 9,
      kb: 87,
    },
  }),
  goldbag: specialist('nightwatch', 0, '외눈깨비', 'COIN RUNNER', 'courier', 44, 95, 10, 51, 1100, {}),
  mulgwi: specialist('nightwatch', 1, '물귀신', 'UNDERTOW', 'diver', 70, 74, 13, 59, 360, {
    atk: { range: 29, depth: 12, tell: 0.62, rec: 0.85, dmg: 13, kb: 145 },
  }),
  noejo: specialist('nightwatch', 2, '뇌조', 'THUNDERBIRD', 'swoop', 50, 92, 10, 54, 330, {
    atk: { range: 175, depth: 12, tell: 0.75, rec: 0.82, dmg: 12, kb: 140 },
  }),
  udu: specialist('nightwatch', 3, '우두역사', 'OX WRESTLER', 'grappler', 134, 55, 17, 74, 520, {
    heavy: true,
    atk: { range: 44, depth: 13, tell: 0.72, rec: 1.07, dmg: 7, kb: 195 },
  }),
  paengi: specialist('daljip', 0, '팽이깨비', 'TOP', 'paengi', 40, 85, 11, 42, 230, {
    daljip: true,
    atk: { range: 222, depth: 10, tell: 0.59, rec: 0.72, dmg: 10, kb: 123 },
  }),
  yeon: specialist('daljip', 1, '방패연', 'KITE', 'yeon', 49, 72, 11, 46, 305, {
    daljip: true,
    atk: { range: 180, depth: 13, tell: 1.12, rec: 0.87, dmg: 12, kb: 119 },
  }),
  tokki: specialist('daljip', 2, '달토끼', 'MOON RABBIT', 'tokki', 78, 68, 13, 65, 445, {
    daljip: true,
    heavy: true,
    atk: { range: 70, depth: 19, tell: 0.83, rec: 0.91, dmg: 13, kb: 168 },
  }),
  baekjeong: specialist('daljip', 3, '백정탈', 'BUTCHER', 'baekjeong', 86, 65, 14, 67, 420, {
    daljip: true,
    heavy: true,
    atk: { range: 99, depth: 14, tell: 0.73, rec: 1.13, dmg: 14, kb: 172 },
  }),
  jeung: specialist('nongak', 0, '제웅', 'STRAW DOLL', 'straw', 33, 54, 9, 51, 160, {
    folk: true,
    atk: { range: 39, depth: 10, tell: 0.5, rec: 0.64, dmg: 7, kb: 95 },
  }),
  onggi: specialist('nongak', 1, '옹기깨비', 'ONGGI', 'pot', 76, 55, 14, 58, 260, {
    folk: true,
    heavy: true,
    atk: { range: 171, depth: 12, tell: 0.79, rec: 0.96, dmg: 10, kb: 158 },
  }),
  sangmo: specialist('nongak', 2, '상모꾼', 'KKWAENG', 'brass', 52, 69, 10, 59, 240, {
    folk: true,
    atk: { range: 110, depth: 38, tell: 0.82, rec: 0.87, dmg: 9, kb: 154 },
  }),
  saja: specialist('nongak', 3, '사자탈', 'LION MASK', 'lion', 80, 77, 16, 51, 380, {
    folk: true,
    atk: { range: 146, depth: 15, tell: 0.71, rec: 0.95, dmg: 10, kb: 155 },
  }),
  chang: specialist('byeolsin', 1, '청창 포졸', 'PIKE', 'pike', 62, 54, 11, 63, 210, {
    atk: { range: 72, depth: 8, tell: 0.53, active: 0.16, rec: 0.67, dmg: 11, kb: 140 },
  }),
  gungsu: specialist('byeolsin', 3, '저승 궁수', 'ARCHER', 'archer', 44, 57, 9, 63, 240, {
    shot: { kind: 'arrow', tell: 0.78, speed: 255, dmg: 9, near: 125, far: 235 },
  }),
  soribuk: specialist('gut', 2, '고깔 북귀', 'WAR DRUM', 'drummer', 110, 43, 15, 70, 360, {
    heavy: true,
    atk: { range: 64, depth: 22, tell: 0.94, active: 0.12, rec: 0.9, dmg: 11, kb: 180 },
  }),
  dokbi: specialist('vanguard', 3, '폭죽깨비', 'ROCKET', 'rocketeer', 40, 75, 10, 48, 220, {
    carry: 'cracker',
    shot: { kind: 'lob', tell: 0.68, dmg: 12, near: 105, far: 205 },
  }),
  byeolgam: specialist('vanguard', 0, '돌격 별감', 'LANCER', 'lancer', 81, 80, 12, 64, 400, {
    heavy: true,
    atk: { range: 42, depth: 12, tell: 0.73, active: 0.16, rec: 0.83, dmg: 14, kb: 186, down: true },
    lunge: { dist: 270, speed: 355, dmg: 14, kb: 196, tell: 0.73, down: true, lane: true, bowl: true },
  }),
  ssanggeom: specialist('gut', 1, '검무 귀신', 'TWIN BLADE', 'duelist', 76, 80, 11, 66, 310, {
    atk: { range: 51, depth: 11, tell: 0.46, active: 0.15, rec: 0.65, dmg: 8, kb: 70 },
  }),
  mudang: specialist('nori', 2, '방울 무당', 'SHAMAN', 'shaman', 65, 53, 11, 70, 380, {
    shot: { kind: 'ghostfire', tell: 0.7, speed: 139, dmg: 9, near: 100, far: 215, spread: 2 },
  }),
  geomi: specialist('legion', 3, '해골 거미', 'WEAVER', 'spider', 46, 97, 13, 35, 235, {
    atk: { range: 32, depth: 12, tell: 0.52, active: 0.25, rec: 0.65, dmg: 8, kb: 100 },
    shot: { kind: 'web', tell: 0.67, speed: 163, dmg: 5, near: 100, far: 185 },
  }),
})

// The servant in the satgat leads the masked procession. He keeps
// the same rush, hit boxes and stats in both old and new saves.
const servant = { ...ENEMIES.talgwi, sprite: sheet('nori', 0), hit: sheet('nori_hit', 0) }
export const enemyDef = (type, bounty) => (type === 'talgwi' && bounty ? servant : ENEMIES[type])
