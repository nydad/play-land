// localStorage profile: hi-scores, dojo, unlocks, feats, settings. Survives bad JSON and private mode.
// New fields always arrive through defaults(), so a save from an older build loads as it was.
import { SEAM_IDS } from './data/seams.js'
import { ROSTER } from './data/characters.js'
import { setProfile, bestTitle } from './data/feats.js'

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
  char: ROSTER[i % ROSTER.length],
  cc: false,
}))

// A save from before the four batters shared the factory table keeps its own rows; the ones still as
// shipped take today's slugger.
const factoryRow = (h) => {
  const d = !h?.title && DEFAULT_HI.find((d) => h?.name === d.name && h.score === d.score)
  return d ? { ...h, char: d.char } : h
}

export function defaults() {
  return {
    hi: DEFAULT_HI.map((h) => ({ ...h })),
    daily: {}, // seed -> {name, score}
    soul: 0,
    dojo: {},
    // Keep the legacy profile field in sync with the first-credit roster.
    unlocked: Object.fromEntries(ROSTER.map((id) => [id, true])),
    gateMax: 0, // highest gate unlocked
    clears: 0,
    oneCredit: 0,
    runs: 0,
    best: { combo: 0, stage: 0 },
    totals: { kills: 0, homers: 0, perfects: 0, bosses: 0, continues: 0, secrets: 0 },
    feats: {}, // feat id -> when it was earned (ms)
    colors: {}, // 2P colours bought in DOJO: 'danbi.blue' -> 1 (data/palettes.js)
    scout: [], // charm and treasure ids DOJO SCOUT opened before their feat (data/feats.js)
    color: {}, // the colour each slugger last wore: char -> swap id, none for the colour as drawn
    seenHelp: false,
    seenRallies: false,
    seenBatTips: false,
    seenWeaves: false,
    signatures: {},
    taught: {}, // combo lessons shown or used: lesson id -> 1 (sim/teach.js)
    book: {},
    lastName: 'AAA',
    settings: { music: 7, sfx: 8, crt: true, shake: true, numbers: true },
  }
}

export function load() {
  return register(read())
}
function read() {
  const d = defaults()
  try {
    const raw = typeof localStorage !== 'undefined' && localStorage.getItem(KEY)
    if (!raw) return d
    const s = JSON.parse(raw)
    const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
    return {
      ...d,
      ...s,
      settings: { ...d.settings, ...obj(s.settings) },
      // Earlier versions could store an explicit false for Taejin.
      unlocked: { ...obj(s.unlocked), ...d.unlocked },
      best: { ...d.best, ...obj(s.best) },
      totals: { ...d.totals, ...obj(s.totals) },
      feats: obj(s.feats),
      colors: obj(s.colors),
      signatures: obj(s.signatures),
      taught: obj(s.taught),
      book: obj(s.book),
      color: obj(s.color),
      scout: Array.isArray(s.scout) ? s.scout : [],
      hi: Array.isArray(s.hi) && s.hi.length ? s.hi.map(factoryRow) : d.hi,
    }
  } catch {
    return d
  }
}
// the sim reads which pools are open from here (data/feats.js); a reset profile registers again
export function register(save) {
  setProfile(save.feats, save.scout)
  return save
}
// feats earned in a run: Run.feat already marks the registered profile; this covers a save that
// was swapped since, and says whether anything new needs writing out
export function syncFeats(save, run) {
  const got = run?.gotFeats || []
  for (const id of got) if (!save.feats[id]) save.feats[id] = Date.now()
  const fresh = got.length > (run?.featsSaved || 0)
  if (run) run.featsSaved = got.length
  return fresh
}

// A stamp is a best, never a consumable. Replaying a checkpoint after
// closing a tab cannot duplicate a stamp, grant stats or reroll a street.
export function rememberBall(save, run) {
  const card = run?.stitches
  if (!card || run.demo || !run.tally.serves) return false
  const book = (save.book ??= {})
  let changed = false
  function record(k, n) {
    if (Number.isSafeInteger(n) && n > 0 && !(n <= book[k])) {
      book[k] = n
      changed = true
    }
  }
  for (const id of SEAM_IDS) record(id, card.levels[id])
  for (const [i, road] of card.roads.entries()) if (road?.bonus) record('crown' + i, 1)
  record('return', run.tally.returns)
  record('gold', run.tally.golden)
  record('wall', run.tally.wallReturns)
  record('hunt', run.tally.goldWon)
  return changed
}
// Keep one finished night, separate from the best stamps. A checkpoint,
// attract play or a daily challenge must never replace its story.
export function closeNight(save, run, won) {
  if (!run?.stitches || run.demo || run.daily || !run.tally.serves) return
  const { stage, stitches, tally } = run
  const book = (save.book ??= {})
  book.last = {
    stage,
    won,
    boss: !won && run.pos === run.map.cols,
    blank: !tally.returns,
    feast: !!tally.feasts,
    crowns: tally.goldWon || 0,
    miss: stitches.roads.findIndex((q) => q?.up && !q.bonus),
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
  // the rarest title the profile holds rides along on the row
  const title = bestTitle(save.feats)
  if (title && !entry.title) entry.title = title
  save.hi.push(entry)
  save.hi.sort((a, b) => b.score - a.score)
  save.hi.length = Math.min(10, save.hi.length)
}

// The active street holds a checkpoint. Older runs resume at their original map node.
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
