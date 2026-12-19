// localStorage profile: hi-scores, dojo, unlocks, settings. Survives bad JSON and private mode.
const KEY = 'ghost-slugger.v3'

const DEFAULT_HI = [
  ['DAN', 300000],
  ['TGR', 220000],
  ['ONI', 160000],
  ['FOX', 120000],
  ['BAT', 90000],
  ['GAT', 70000],
  ['MOO', 50000],
  ['JIN', 35000],
  ['RED', 20000],
  ['CPU', 10000],
].map(([name, score], i) => ({
  name,
  score,
  stage: Math.max(1, 6 - i),
  char: i % 2 ? 'taejin' : 'danbi',
  cc: false,
}))

export function defaults() {
  return {
    hi: DEFAULT_HI.map((h) => ({ ...h })),
    daily: {}, // seed -> {name, score}
    soul: 0,
    dojo: {},
    unlocked: { taejin: false },
    gateMax: 0, // highest gate unlocked
    clears: 0,
    oneCredit: 0,
    runs: 0,
    best: { combo: 0, stage: 0 },
    totals: { kills: 0, homers: 0, perfects: 0, bosses: 0, continues: 0 },
    seenHelp: false,
    lastName: 'AAA',
    settings: { music: 7, sfx: 8, crt: true, shake: true, numbers: true },
  }
}

export function load() {
  const d = defaults()
  try {
    const raw = typeof localStorage !== 'undefined' && localStorage.getItem(KEY)
    if (!raw) return d
    const s = JSON.parse(raw)
    return {
      ...d,
      ...s,
      settings: { ...d.settings, ...(s.settings || {}) },
      unlocked: { ...d.unlocked, ...(s.unlocked || {}) },
      best: { ...d.best, ...(s.best || {}) },
      totals: { ...d.totals, ...(s.totals || {}) },
      hi: Array.isArray(s.hi) && s.hi.length ? s.hi : d.hi,
    }
  } catch {
    return d
  }
}

export function store(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save))
  } catch {}
}

export function rankOf(save, score) {
  const i = save.hi.findIndex((h) => score > h.score)
  return i < 0 ? (save.hi.length < 10 ? save.hi.length : -1) : i
}
export function addHi(save, entry) {
  save.hi.push(entry)
  save.hi.sort((a, b) => b.score - a.score)
  save.hi.length = Math.min(10, save.hi.length)
}

// the run in progress, kept between rooms so a closed tab costs at most one room
const RUN_KEY = KEY + '.run'
export function saveRun(run, at) {
  try {
    localStorage.setItem(RUN_KEY, JSON.stringify({ v: 1, at, run, when: Date.now() }))
  } catch {}
}
export function loadRun() {
  try {
    const raw = typeof localStorage !== 'undefined' && localStorage.getItem(RUN_KEY)
    if (!raw) return null
    const d = JSON.parse(raw)
    return d && d.v === 1 && d.run && d.at ? d : null
  } catch {
    return null
  }
}
export function clearRun() {
  try {
    localStorage.removeItem(RUN_KEY)
  } catch {}
}
