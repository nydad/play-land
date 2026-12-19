// FEATS: the RECORDS checklist, spread over many nights (a first clear earns a handful, not half).
// Most open a charm, a duo, a treasure or an event that a first night goes without; the rest give
// a title that rides on the HI-SCORE row.
// unlock: what the feat opens (absent from the pools until then). title: shown on the HI-SCORE
// table; the highest tier the profile holds wins. The id 'fifty' stays for old saves; it is now
// a 100-hit chain.
import { charmById, duoById } from './charms.js'
import { relicById } from './relics.js'
import { eventById } from './events.js'

export const FEATS = [
  { id: 'grandslam', en: 'GRAND SLAM', kr: '날린 몸 하나로 다섯을 친다', unlock: ['duo', 'gale'] },
  { id: 'bigfly', en: 'BIG FLY', kr: '한 판에 HOME RUN 25번', unlock: ['charm', 'fire_swing'] },
  { id: 'wallball', en: 'WALL BALL', kr: '한 판에 벽에 처박기 40번', unlock: ['relic', 'ball'] },
  { id: 'backatyou', en: 'BACK AT YOU', kr: '한 판에 JUST HIT 25번', unlock: ['charm', 'soul_special'] },
  { id: 'matador', en: 'MATADOR', kr: '한 판에 JUST DODGE 40번', unlock: ['charm', 'thunder_dodge'] },
  { id: 'fifty', en: 'HUNDRED', kr: '100 HITS', unlock: ['charm', 'wind_bat'] },
  { id: 'dueok', en: 'CLUB SEIZED', kr: '두억시니를 쓰러뜨린다', unlock: ['event', 'cursedbat'] },
  { id: 'moonlit', en: 'MOONLIT', kr: 'CONTINUE 없이 월하까지 이긴다', unlock: ['relic', 'crane'] },
  { id: 'srank', en: 'S RANK', kr: 'STAGE 4부터 방 하나를 RANK S로', unlock: ['relic', 'fang'] },
  { id: 'bounty', en: 'BOUNTY HUNTER', kr: '한 판에 현상범 4명', unlock: ['duo', 'thunderrun'] },
  { id: 'fullset', en: 'FULL SET', kr: 'CREDIT 하나로 야구 카드 다섯 장', unlock: ['duo', 'legion'] },
  { id: 'score300', en: '300K', kr: 'CREDIT 하나로 300,000점', unlock: ['relic', 'star'] },
  { id: 'toad', en: 'GOLD TOAD', kr: '금두꺼비를 줍는다', title: 'LUCKY', tier: 1 },
  { id: 'watch', en: 'NIGHT WATCH', kr: 'SIEGE에서 포장마차를 지킨다', title: 'WATCHMAN', tier: 2 },
  { id: 'sweep', en: 'SWEEP', kr: 'BATTING CAGE에서 표적판 셋을 다 넘긴다', title: 'SWEEPER', tier: 3 },
  { id: 'untouched', en: 'UNTOUCHED', kr: '보스를 한 대도 안 맞고 이긴다', title: 'UNTOUCHED', tier: 4 },
  { id: 'dawn', en: 'DAWN', kr: '해 뜰 때까지 버틴다', title: 'DAWN', tier: 5 },
  { id: 'gate5', en: 'GATE 5', kr: 'GATE 5 이상에서 해 뜰 때까지', title: 'GATE 5', tier: 6 },
  { id: 'million', en: 'MILLION', kr: 'CREDIT 하나로 1,000,000점', title: 'MILLION', tier: 7 },
  { id: 'onecc', en: 'ONE CREDIT', kr: 'CONTINUE 없이 해 뜰 때까지', title: '1CC', tier: 8 },
]
export const featById = Object.fromEntries(FEATS.map((f) => [f.id, f]))

// The profile's earned feats, registered by save.js when it loads. Null means no profile (tests,
// bots, the balance sims): nothing is locked there.
export const profile = { feats: null }
export function setProfile(feats) {
  profile.feats = feats
}
// ids (charm, duo, relic, event) a run with these feats does not see yet
export function lockedIds(feats = profile.feats) {
  if (!feats) return []
  return FEATS.filter((f) => f.unlock && !feats[f.id]).map((f) => f.unlock[1])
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
  const it = POOLS[type]?.[id]
  return (it && (it.en || it.name)) || id
}
