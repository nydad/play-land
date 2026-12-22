// FEATS: the RECORDS checklist, spread over many nights (a first clear earns a handful, not half).
// Most open a charm, a duo, a treasure or an event that a first night goes without; the rest give
// a title that rides on the HI-SCORE row.
// unlock: what the feat opens (absent from the pools until then). title: shown on the HI-SCORE
// table; the highest tier the profile holds wins. n: the count a counted feat needs (Run.tick).
// Ids stay as old saves wrote them: 'fifty' is the 80-hit chain, 'score300' the 600K credit.
// None is meant to fall out of a first night by itself. The numbers are listed in docs/BALANCE.md
// (주요 수치, FEATS 숫자); how many nights each one takes has not been measured. The kr line says
// the same n (a test checks).
import { charmById, duoById } from './charms.js'
import { relicById } from './relics.js'
import { eventById } from './events.js'

export const FEATS = [
  { id: 'grandslam', en: 'GRAND SLAM', kr: '날린 적 하나로 넷을 친다', n: 4, unlock: ['duo', 'gale'] },
  { id: 'bigfly', en: 'BIG FLY', kr: '한 판에 HOME RUN 20번', n: 20, unlock: ['charm', 'fire_swing'] },
  // this one and MOONLIT held back a treasure of the road each. The road shows two every street and
  // has eleven in all, so a new save needs every one of them from its first night.
  { id: 'wallball', en: 'WALL BALL', kr: '한 판에 벽에 처박기 120번', n: 120, title: 'WALL BALL', tier: 1.5 },
  {
    id: 'backatyou',
    en: 'BACK AT YOU',
    kr: '한 판에 JUST HIT 50번',
    n: 50,
    unlock: ['charm', 'soul_special'],
  },
  { id: 'matador', en: 'MATADOR', kr: '한 판에 JUST DODGE 25번', n: 25, unlock: ['charm', 'thunder_dodge'] },
  { id: 'fifty', en: '80 HITS', kr: 'COMBO 하나를 80 HITS까지', n: 80, unlock: ['charm', 'wind_bat'] },
  // his bat was an event's prize; on the street it is a treasure (sim/street-loot.js). The id stays
  // the event's, for old saves.
  { id: 'dueok', en: 'CLUB SEIZED', kr: '두억시니를 HOME RUN으로 끝낸다', unlock: ['relic', 'cursedbat'] },
  { id: 'moonlit', en: 'MOONLIT', kr: 'CONTINUE 없이 월하까지 이긴다', title: 'MOONLIT', tier: 4.7 },
  // these two opened RED STITCH and MVP STAR, which left the street with the other plain numbers
  { id: 'srank', en: 'RANK S', kr: 'STAGE 4부터 RANK S 다섯 번', n: 5, title: 'ACE', tier: 4.5 },
  { id: 'bounty', en: 'BOUNTY HUNTER', kr: '한 판에 현상범 5명', n: 5, unlock: ['duo', 'thunderrun'] },
  { id: 'fullset', en: 'FULL SET', kr: 'CREDIT 하나로 야구 카드 다섯 장', unlock: ['duo', 'legion'] },
  { id: 'score300', en: '600K', kr: 'CREDIT 하나로 600,000점', n: 600000, title: 'SLUGGER', tier: 3.5 },
  { id: 'toad', en: 'GOLD TOAD', kr: '한 판에 금두꺼비 셋', n: 3, title: 'LUCKY', tier: 1 },
  {
    id: 'watch',
    en: 'NIGHT WATCH',
    kr: 'STAGE 4부터 SIEGE 포장마차를 흠집 없이',
    title: 'WATCHMAN',
    tier: 2,
  },
  { id: 'sweep', en: 'SWEEP', kr: '한 판에 연습구로 적 둘 쓸기 2번', n: 2, title: 'SWEEPER', tier: 3 },
  { id: 'untouched', en: 'UNTOUCHED', kr: '보스를 한 대도 안 맞고 이긴다', title: 'UNTOUCHED', tier: 4 },
  { id: 'dawn', en: 'DAWN', kr: 'GATE 1 이상에서 해 뜰 때까지', title: 'DAWN', tier: 5 },
  { id: 'gate5', en: 'GATE 5', kr: 'GATE 5 이상에서 해 뜰 때까지', title: 'GATE 5', tier: 6 },
  { id: 'million', en: 'MILLION', kr: 'CREDIT 하나로 1,000,000점', n: 1000000, title: 'MILLION', tier: 7 },
  { id: 'onecc', en: 'ONE CREDIT', kr: 'CONTINUE 없이 해 뜰 때까지', title: '1CC', tier: 8 },
]
export const featById = Object.fromEntries(FEATS.map((f) => [f.id, f]))

// The profile's earned feats, registered by save.js when it loads. Null means no profile (tests,
// bots, the balance sims): nothing is locked there.
// scout: ids DOJO SCOUT opened early (save.scout), out of the locked list whatever the feats say.
export const profile = { feats: null, scout: [] }
export function setProfile(feats, scout = []) {
  profile.feats = feats
  profile.scout = scout
}
// ids (charm, duo, relic, event) a run with these feats does not see yet
export function lockedIds(feats = profile.feats, scout = profile.scout) {
  if (!feats) return []
  return FEATS.filter((f) => f.unlock && !feats[f.id] && !scout?.includes(f.unlock[1])).map(
    (f) => f.unlock[1]
  )
}
// DOJO SCOUT opens these early, one a level, in this order: the charms behind feats of play style.
// The duos and DUEOKSINI's bat stay earned.
export const SCOUT = ['bigfly', 'matador', 'fifty', 'backatyou']
// the unlock the next SCOUT level opens, or null when the feats already gave them all
export function scoutNext(feats, scout = []) {
  const locked = lockedIds(feats || {}, scout)
  const f = SCOUT.map((id) => featById[id]).find((f) => locked.includes(f.unlock[1]))
  return f ? f.unlock : null
}
export function earnedIds(feats = profile.feats) {
  return feats ? Object.keys(feats).filter((k) => featById[k]) : []
}
// the title for the HI-SCORE row: the rarest one held
export function bestTitle(feats) {
  let best = null
  for (const id of Object.keys(feats || {})) {
    const f = featById[id]
    if (f?.title && (!best || f.tier > best.tier)) best = f
  }
  return best?.title || null
}

// What an unlock is called on screen: the English name the pickers show.
const POOLS = { charm: charmById, duo: duoById, relic: relicById, event: eventById }
export function unlockName([type, id]) {
  const it = POOLS[type]?.[id] || eventById[id]
  return (it && (it.en || it.name)) || id
}
// and the prize in full: 'CHARM BLAST HOMER', or the title it puts on the HI-SCORE row (f.kind: a
// prize that turns up as something other than its pool)
const KIND = { charm: 'CHARM', duo: 'DUO', relic: 'TREASURE', event: 'EVENT' }
export const featPrize = (f) =>
  f.unlock ? KIND[f.kind || f.unlock[0]] + ' ' + unlockName(f.unlock) : 'TITLE ' + f.title
