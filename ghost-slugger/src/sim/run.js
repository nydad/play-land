// One credit's worth of night: run state, the per-stage route map, rooms and rewards.
import { firstBall } from './fork.js'
import { Rng, clamp } from '../core/util.js'
import { nightPlans } from './night.js'
import { STAGES } from '../data/stages.js'
import { CHARMS, DUOS, SCHOOL_IDS, charmById } from '../data/charms.js'
import { RELICS, relicById } from '../data/relics.js'
import { BOONS, boonById } from '../data/boons.js'
import { CHARACTERS } from '../data/characters.js'
import { AFFIXES, ENEMIES } from '../data/enemies.js'
import { computeBuild, availableDuos } from './build.js'
import { featById, lockedIds, earnedIds, profile } from '../data/feats.js'
import { rulesFor } from './boss.js'
import { LASTCAR, lastCarPar } from './mods.js'
import { canRaid } from './night.js'

export const GATES = [
  null,
  { en: 'THICK SKIN', desc: '적 HP +15%' },
  { en: 'INFLATION', desc: '자동 회복 비용 +25%' },
  { en: 'COLD RICE', desc: '회복량 -30%' },
  { en: 'QUICK HANDS', desc: '적 공격 예고가 짧아진다' },
  { en: 'BIG BOSS', desc: '보스 HP +20%' },
  { en: 'ELITE NIGHT', desc: 'ELITE가 더 자주, 더 세게 나온다' },
  { en: 'GLASS JAW', desc: '받는 피해 +20%' },
  { en: 'MOB RULES', desc: '동시에 덤비는 적 +1' },
  { en: 'FASTBALL', desc: '적 탄속 +20%' },
  { en: 'LAST LIFE', desc: '시작 LIFE -1' },
]
export const MAX_GATE = GATES.length - 1
// the points on one credit that pay the street's one early one-up (Run.nextExtend)
export const ONE_UP = 300000
// coins for the first top-up on a credit, what each one after it adds and where it stops (Run.toll)
export const TOLL = { first: 80, step: 20, top: 240 }

export const NODE = {
  fight: { en: 'FIGHT', color: '#fff6e0' },
  elite: { en: 'ELITE', color: '#ff4a5a' },
  shop: { en: '24H', color: '#ffcf3f' },
  rest: { en: 'REST', color: '#7dff9a' },
  event: { en: '???', color: '#c47bff' },
  bonus: { en: 'BONUS', color: '#5ef0ff' },
  boss: { en: 'BOSS', color: '#ff4a5a' },
}
// BONUS rooms take turns: the night's first is one of them, the second the other
export const BONUS = {
  derby: { en: 'HOME RUN DERBY', desc: '25초 동안 오는 대로 친다. 점수는 HOME RUN.' },
  cage: { en: 'BATTING CAGE', desc: '날아오는 공을 표적판에 꽂는다. JUST HIT은 두 배.' },
}
// FIGHT room modifiers, rolled on some FIGHT nodes from STAGE 2. Each pays when its condition holds.
export const MODS = {
  horde: { en: 'HORDE', color: '#ff8a3d', desc: '떼로 온다. 대신 무르다.' },
  siege: { en: 'SIEGE', color: '#ffcf3f', desc: '포장마차를 지킨다.' },
  blackout: { en: 'BLACKOUT', color: '#8a80b0', desc: '정전이라 가까운 데만 보인다.' },
  timed: { en: 'TIME ATTACK', color: '#5ef0ff', desc: '제한 시간 안에 끝내면 보너스.' },
  // STAGE 3's set piece, one node on every STAGE 3 map and nowhere else (sim/mods.js)
  lastcar: { en: 'LAST CAR', color: '#9dff6a', desc: '열차가 달린다. 문이 닫히기 전에 끝내면 보너스.' },
}

// A save is new until it has a HOME RUN on its record, for its first three nights at most: the
// first STAGE 1 room opens gently and the fight shows its tips (scenes/flow.js newRun).
export const rookie = (save) => !save.totals?.homers && (save.runs || 0) < 3
export class Run {
  constructor(o = {}) {
    this.char = o.char || 'danbi'
    this.color = o.color || null // a 2P colour id (data/palettes.js); looks only
    this.gate = o.gate || 0
    this.daily = !!o.daily
    // a fresh profile's night (sim/teach.js NIGHT_GATES); none is the full game
    if (o.night) this.night = o.night
    this.arcade = !!o.arcade // v5 continuous campaign. v4 route saves keep their original map.
    this.seed = (o.seed ?? Math.random() * 2 ** 32) >>> 0
    this.rng = new Rng(this.seed)
    this.meta = o.meta || {}
    this.settings = o.settings || {}
    this.casual = false
    this.stage = o.stage || 0
    this.score = 0
    this.peak = 0 // best score of a single credit, kept across CONTINUE
    this.continues = 0
    this.coins = 60 * (this.meta.wealth || 0)
    this.kills = 0
    this.bestCombo = 0
    this.charms = []
    this.duos = []
    this.relics = []
    this.boons = {} // MINOR boon id -> stacks
    this.rerolls = 1 + (this.meta.luck || 0)
    this.hurtMul = this.gate >= 7 ? 1.2 : 1
    // DOJO EXTRA LIFE rides on the first credit only
    this.lives = this.baseLives() + (this.meta.life || 0)
    this.extendAt = 0
    this.extends = 0
    this.extScore = 0 // this credit's points without the GATE bonus: EXTEND reads these
    this.tolls = 0 // top-ups paid for on this credit (toll)
    this.eliteWins = 0 // every other ELITE pays a treasure (reward.js)
    this.mids = [] // the stages whose MID BOSS is down (sim/bounty.js)
    this.time = 0 // seconds played
    this.bossTimes = []
    this.playFrames = 0
    this.perfects = 0
    this.homers = 0
    this.roomsCleared = 0
    this.bonusDone = false
    this.bonusN = 0 // BONUS nodes planned so far
    this.bonusPlayed = 0 // and walked into
    // feats (data/feats.js): what this profile has not opened yet stays out of the pools; a
    // daily run is the same for everyone, so it has the lot
    this.locked = o.locked ?? (this.daily ? [] : lockedIds())
    this.known = o.known ?? earnedIds()
    this.gotFeats = [] // earned this run, merged into the profile between rooms (save.js)
    this.tally = {} // per-run counters the feats read
    this.cards = [0, 0, 0, 0, 0] // BASEBALL CARDS #1-#5 held this credit
    this.ranks = [] // room ranks this stage
    this.log = []
    const ch = CHARACTERS[this.char]
    if (ch.start?.charm) this.charms.push({ id: ch.start.charm, r: 0, lv: 1, loan: true })
    this.recompute()
    this.hp = this.build.maxHp
    this.sp = 0
    this.newStage()
    this.nextExtend() // after newStage: the ball's points set the step
  }
  recompute() {
    const hpFrac = this.build ? this.hp / this.build.maxHp : 1
    this.build = computeBuild(this)
    if (this.gate >= 3) this.build.healMul *= 0.7
    if (this.hp != null)
      this.hp = hpFrac <= 0 ? 0 : clamp(Math.round(hpFrac * this.build.maxHp), 1, this.build.maxHp)
  }
  // ---------- arcade ----------
  // the points between the late one-ups of a credit, before the MVP STAR
  get extendStep() {
    return this.stitches ? 3000000 : 1800000
  }
  // `from`: the points already paid for on this credit
  nextExtend(from = this.extScore || 0) {
    const star = this.relics.includes('star') ? 0.75 : 1
    if (this.arcade) {
      // The street pays one early one-up a night, at ONE_UP points on a credit. It is spent once
      // and a CONTINUE never hands it back: handed back on every credit it was a third stock life
      // for everyone, and a ONE CREDIT CLEAR asked for little. After it the next is at 3,000,000
      // on one credit, past what a clean night scores: at 2,200,000 one expert run in five got a
      // second. The crown's points and a bank past its cap never count (addScore ext false). A
      // suspended game keeps its next posted threshold.
      const every = this.extendStep * star
      this.extendAt = this.extendsTotal ? (Math.floor(from / every) + 1) * every : ONE_UP * star
      return
    }
    // the route map keeps its early one on every credit
    const every = 1000000 * star
    const steps = [100000 * star, every * 0.6]
    const n = this.extends
    this.extendAt = n < steps.length ? steps[n] : steps[steps.length - 1] + every * (n - steps.length + 1)
  }
  // o.ext false: points for the table only, never toward an EXTEND (the bank past its cap)
  addScore(n, o = {}) {
    const gateMul = 1 + this.gate * 0.1
    this.score += Math.round(n * gateMul)
    // EXTEND counts the points before the GATE bonus: the bonus is for the table, not for lives
    if (o.ext !== false) this.extScore = (this.extScore || 0) + n
    if (this.score >= featById.score300.n) this.feat('score300')
    if (this.score >= featById.million.n) this.feat('million')
    while (this.extScore >= this.extendAt) {
      this.extends++
      this.extendsTotal = (this.extendsTotal || 0) + 1
      this.lives++
      this.nextExtend(this.extendAt)
      this.onExtend?.()
    }
  }
  // ---------- feats ----------
  // true the first time this profile earns it; what it unlocks joins this run's pools at once
  feat(id) {
    if (this.demo || !featById[id] || this.known.includes(id) || this.gotFeats.includes(id)) return false
    this.gotFeats.push(id)
    const u = featById[id].unlock
    if (u) this.locked = this.locked.filter((k) => k !== u[1])
    // straight into the registered profile too, so a credit that ends in this very room keeps it;
    // the next persist writes it (gameplay never reads this back)
    if (profile.feats && !profile.feats[id]) profile.feats[id] = Date.now()
    return true
  }
  isLocked(id) {
    return this.locked.includes(id)
  }
  count(k, n = 1) {
    return (this.tally[k] = (this.tally[k] || 0) + n)
  }
  // a per-night counter that a feat reads: the feat lands when it reaches the feat's n
  tick(k, id) {
    const v = this.count(k)
    if (v >= featById[id].n) this.feat(id)
    return v
  }
  // ---------- suspend / resume: a run survives a closed tab, between rooms ----------
  toJSON() {
    const o = {}
    for (const [k, v] of Object.entries(this)) {
      if (k === 'build' || k === 'settings' || typeof v === 'function') continue
      if (k === 'rng') o.rng = v.s
      else if (v instanceof Set) o[k] = { __set: [...v] }
      else o[k] = v
    }
    return o
  }
  static fromJSON(d, settings = {}) {
    const r = Object.create(Run.prototype)
    for (const [k, v] of Object.entries(d))
      r[k] = v && typeof v === 'object' && v.__set ? new Set(v.__set) : v
    r.rng = new Rng(d.rng >>> 0)
    r.settings = settings
    r.boons = r.boons || {}
    // fields newer than the save: a run suspended by an older build had every pool open
    r.locked = r.locked || []
    r.known = r.known || []
    r.gotFeats = r.gotFeats || []
    r.tally = r.tally || {}
    r.cards = r.cards || [0, 0, 0, 0, 0]
    r.ranks = r.ranks || []
    r.bonusN = r.bonusN ?? (r.bonusPlanned ? 1 : 0)
    r.bonusPlayed = r.bonusPlayed ?? 0
    r.extScore = r.extScore ?? Math.round(r.score / (1 + (r.gate || 0) * 0.1))
    r.eliteWins = r.eliteWins ?? 0
    r.mids = r.mids || []
    r.playFrames ??= Math.round((r.time || 0) * 60)
    const hp = r.hp
    r.build = null
    r.hp = null
    r.recompute()
    r.hp = clamp(Math.round(hp ?? r.build.maxHp), 0, r.build.maxHp)
    return r
  }
  // what goes on the HI-SCORE table: the best single credit
  get best() {
    return Math.max(this.peak, this.score)
  }
  // the SCORE the next one-up comes at, in the HUD's own count: the GATE bonus and the points that
  // never count toward it are in there
  get oneUpAt() {
    return this.score + Math.ceil((this.extendAt - (this.extScore || 0)) * (1 + this.gate * 0.1))
  }
  // Once a street run has missed the next Gate (third continue), put
  // three more substitutes on the bench. The cost of getting hit stays
  // the same. Never change a ranked, daily or first-credit attempt.
  relief(continues = this.continues) {
    return this.arcade && !this.gate && !this.daily && continues >= 3 ? 3 : 0
  }
  // What the street takes for a top-up (street.js spendCoins). It climbs with each one on the same
  // credit: a long credit pays more to stay on its feet. A CONTINUE starts it over.
  get toll() {
    const fee = Math.min(TOLL.top, TOLL.first + TOLL.step * (this.tolls || 0))
    return Math.round(fee * (this.gate >= 2 ? 1.25 : 1))
  }
  baseLives() {
    return (
      (this.arcade ? 2 : 1) +
      this.relief() -
      (this.gate >= 10 ? 1 : 0) +
      (this.relics.includes('rebirth') ? 1 : 0)
    )
  }
  cheerAt(continues) {
    return this.gate || this.daily ? 0 : Math.min(4, Math.max(0, continues - 1)) * (this.arcade ? 10 : 9)
  }
  get cheer() {
    return this.cheerAt(this.continues)
  }
  continueRun(char = this.char, color = null) {
    if (char !== this.char && Object.hasOwn(CHARACTERS, char)) {
      // A borrowed starting bat follows Taejin. An upgraded bat, loot
      // and every other earned item belong to the run. No stacking or
      // replacement of an existing weapon on a change of batter.
      const was = this.char
      const loan = this.owned(CHARACTERS[was].start?.charm)
      if (loan?.loan && loan.r === 0 && loan.lv === 1) this.charms.splice(this.charms.indexOf(loan), 1)
      const start = CHARACTERS[char].start?.charm
      if (start && !this.inSlot(charmById[start].slot))
        this.charms.push({ id: start, r: 0, lv: 1, loan: true })
      this.char = char
      this.color = color
      this.count('switches')
      this.recompute()
    }
    this.peak = Math.max(this.peak, this.score)
    this.continues++
    this.score = this.continues // arcade tradition: the score remembers the coins
    this.extScore = 0
    this.cards = [0, 0, 0, 0, 0] // the card set is collected within one credit
    this.extends = 0
    this.nextExtend()
    this.tolls = 0
    this.lives = this.baseLives()
    this.hp = this.build.maxHp
    this.sp = 100
  }
  get stageDef() {
    return STAGES[this.stage]
  }
  // ---------- map ----------
  newStage() {
    if (this.arcade) {
      // Old suspends finish their exact fight before joining the new roads.
      this.stitches ??= firstBall(this.seed)
      // A shaped night draws its own street length (sim/night.js).
      const cols = nightPlans(this.seed)[this.stage].slots.length
      const nodes = Array.from({ length: cols + 1 }, (_, id) => ({ id, col: id, kind: 'street' }))
      this.map = { nodes, cols, shape: 1 }
      this.streetProgress = 0
    } else this.map = makeMap(this, this.stage)
    this.secretDue = false // spent: the gold '?' (if any) is on this map now
    this.setsAt = this.tally.sets || 0
    this.pos = null // current node id; null = at the start
    this.cleared = new Set()
    this.ranks = []
  }
  // After a boss falls (flow.js after StageClear; the sims the same): its time, and whether the
  // next map hides the gold '?': a boss down inside 0.7 of par untouched, or a FULL SET this stage.
  bossCleared(w) {
    const t = Math.round((w.time - (w.bossStart || 0)) * 10) / 10
    this.bossTimes.push(t)
    const par = 60 + this.stage * 12
    const clean = w.stats.noHit && t < par * 0.7
    this.secretDue = clean || (this.tally.sets || 0) > (this.setsAt || 0)
  }
  choices() {
    if (this.pos == null) return this.map.nodes.filter((n) => n.col === 0)
    const cur = this.map.nodes[this.pos]
    if (this.arcade) return this.map.nodes.slice(this.pos + 1, this.pos + 2)
    return cur.next.map((i) => this.map.nodes[i])
  }
  enter(node) {
    // a resume re-enters the same node; count a BONUS once
    if (node.kind === 'bonus' && this.pos !== node.id) this.bonusPlayed++
    this.pos = node.id
    return node
  }
  clock() {
    // the night clock: each stage is an hour, each step on the route a few minutes
    const cols = this.map.cols
    const col = this.arcade ? this.streetProgress : this.pos == null ? 0 : this.map.nodes[this.pos].col + 1
    const h = this.stage
    if (this.arcade) {
      const m = clamp(Math.floor((col / (cols + 1)) * (h === 5 ? 46 : 60)), 0, h === 5 ? 46 : 59)
      return '0' + h + ':' + String(m).padStart(2, '0')
    }
    const m = Math.min(59, Math.round((col / (cols + 1)) * 55))
    return h === 5
      ? `05:${String(Math.min(47, Math.round(m * 0.8))).padStart(2, '0')}`
      : `0${h}:${String(m).padStart(2, '0')}`
  }
  // ---------- rooms ----------
  makeRoom(node) {
    return makeRoom(this, node)
  }
  // ---------- rewards ----------
  rarityRoll(bonus = 0) {
    const r = this.rng.next() * 100
    const epic = 6 + bonus * 0.5 + (this.meta.rare || 0) * 3 + this.stage * 1.5
    const rare = 26 + bonus + (this.meta.rare || 0) * 5 + this.stage * 2
    return r < epic ? 2 : r < epic + rare ? 1 : 0
  }
  owned(id) {
    return this.charms.find((c) => c.id === id)
  }
  inSlot(slot) {
    return this.charms.find((c) => charmById[c.id].slot === slot)
  }
  // Three cards. A school-locked fight offers that school; elites offer anything, richer.
  // Every deal carries one growth card (a LV UP for a slotted charm) when there is anything to grow,
  // and a deal that would show two SWAPs shows a MINOR boon in place of one.
  offers(school, rarityBonus = 0, skip = []) {
    const out = []
    const duos = availableDuos(this).filter((d) => !this.isLocked(d.id))
    // A player who deliberately keeps two schools gets a choice by the third eligible
    // deal. No free power: DUO still consumes one of the three cards and the pick.
    this.duoWait = duos.length ? (this.duoWait || 0) + 1 : 0
    if (duos.length && (this.rng.chance(school ? 0.22 : 0.35) || this.duoWait >= 3)) {
      this.duoWait = 0
      const fresh = duos.filter((d) => !skip.includes(d.id))
      const d = this.rng.pick(fresh.length ? fresh : duos)
      out.push({ type: 'duo', id: d.id, r: 3 })
    }
    // On a paid redraw, retire the visible cards for this hand. Preserve the
    // school and the upgrade guarantee below, even if only one charm can grow.
    let pool = CHARMS.filter(
      (c) => (!school || c.school === school) && !this.isLocked(c.id) && !skip.includes(c.id)
    )
    pool = this.rng.shuffle(pool.slice())
    // If the school has no new charm left, a paid redraw crosses over. Prefer
    // an empty slot. Never spend a reroll on a hand of three MINORs at the start.
    if (school && skip.length && !pool.some((c) => !this.owned(c.id))) {
      const extra = this.rng.shuffle(
        CHARMS.filter(
          (c) => c.school !== school && !this.isLocked(c.id) && !skip.includes(c.id) && !this.owned(c.id)
        )
      )
      extra.sort((a, b) => Number(!!this.inSlot(a.slot)) - Number(!!this.inSlot(b.slot)))
      pool.unshift(...extra.slice(0, 2))
    }
    // an owned charm in the pool becomes a level-up card
    for (const c of pool) {
      if (out.length >= 3) break
      const have = this.owned(c.id)
      if (have) {
        if (have.lv < 4) out.push({ type: 'up', id: c.id, r: have.r, lv: have.lv + 1 })
        continue
      }
      const r = this.rarityRoll(rarityBonus)
      const slotted = this.inSlot(c.slot)
      out.push({ type: 'charm', id: c.id, r, replace: slotted?.id })
    }
    while (out.length < 3) {
      const b = this.boonCard(out, skip)
      if (!b) break
      out.push(b)
    }
    while (out.length < 3) out.push({ type: 'coins', n: 40 + this.stage * 15, r: 0 })
    // the card that gives way: the weakest SWAP, then cash, then a boon, then one of several NEWs
    const swaps = () => out.filter((c) => c.type === 'charm' && c.replace).sort((a, b) => a.r - b.r)
    const giveWay = () =>
      (skip.length && out.find((c) => c.type === 'boon')) ||
      swaps()[0] ||
      out.find((c) => c.type === 'coins') ||
      out.find((c) => c.type === 'boon') ||
      (out.filter((c) => c.type === 'charm').length >= 2 ? out.filter((c) => c.type === 'charm').pop() : null)
    if (!out.some((c) => c.type === 'up')) {
      const up = this.growthCard(school, out, skip)
      const k = up && giveWay()
      if (k) out[out.indexOf(k)] = up
    }
    // never two SWAPs side by side: boons take their places until one is left
    while (swaps().length >= 2) {
      const b = this.boonCard(out, skip)
      if (!b) break
      out[out.indexOf(swaps()[0])] = b
    }
    return out.slice(0, 3)
  }
  // LV UP for a slotted charm: the node's school if one is slotted, else the lowest level
  growthCard(school, out, skip = []) {
    const eligible = this.charms.filter((c) => c.lv < 4 && !out.some((o) => o.id === c.id))
    const fresh = eligible.filter((c) => !skip.includes(c.id))
    const can = fresh.length ? fresh : eligible
    if (!can.length) return null
    const c =
      can.find((c) => school && charmById[c.id].school === school) ||
      can.reduce((a, b) => (b.lv < a.lv ? b : a))
    return { type: 'up', id: c.id, r: c.r, lv: c.lv + 1 }
  }
  // the gold '?': an ELITE's deal where every new charm is EPIC, and there is one at least
  secretOffers(skip = []) {
    const out = this.offers(null, 18, skip).map((c) => (c.type === 'charm' ? { ...c, r: 2 } : c))
    if (!out.some((c) => c.type === 'charm')) {
      const all = CHARMS.filter((c) => !this.owned(c.id) && !this.isLocked(c.id))
      const fresh = all.filter((c) => !skip.includes(c.id))
      const c = this.rng.pick(fresh.length ? fresh : all)
      if (c) out[out.length - 1] = { type: 'charm', id: c.id, r: 2, replace: this.inSlot(c.slot)?.id }
    }
    return out
  }
  boonCard(out, skip = []) {
    const eligible = BOONS.filter(
      (b) =>
        !(b.id === 'timing' && this.relics.includes('cork')) &&
        (this.boons[b.id] || 0) < b.max &&
        !out.some((o) => o.id === b.id)
    )
    const fresh = eligible.filter((b) => !skip.includes(b.id))
    const pool = fresh.length ? fresh : eligible
    if (!pool.length) return null
    const b = this.rng.pick(pool)
    return { type: 'boon', id: b.id, r: 0, n: (this.boons[b.id] || 0) + 1 }
  }
  schoolsAfter(card) {
    const next = charmById[card.id]
    const schools = new Set(
      this.charms
        .map((c) => charmById[c.id])
        .filter((c) => c.slot !== next.slot)
        .map((c) => c.school)
    )
    schools.add(next.school)
    return schools
  }
  lostDuos(card) {
    if (card?.type !== 'charm' || !this.duos.length) return []
    const schools = this.schoolsAfter(card)
    return DUOS.filter((d) => this.duos.includes(d.id) && d.need.some((s) => !schools.has(s)))
  }
  newDuos(card) {
    if (card?.type !== 'charm') return []
    const schools = this.schoolsAfter(card)
    return DUOS.filter(
      (d) =>
        !this.duos.includes(d.id) &&
        !this.isLocked(d.id) &&
        d.need.every((s) => schools.has(s)) &&
        d.need.some((s) => !this.build.schools.has(s))
    )
  }
  take(card) {
    if (card.type === 'charm') {
      const lost = this.lostDuos(card)
      const def = charmById[card.id]
      this.charms = this.charms.filter((c) => charmById[c.id].slot !== def.slot)
      this.charms.push({ id: card.id, r: card.r, lv: 1 })
      this.duos = this.duos.filter((id) => !lost.some((d) => d.id === id))
    } else if (card.type === 'up') {
      const c = this.owned(card.id)
      if (c) c.lv++
    } else if (card.type === 'duo') {
      this.duos.push(card.id)
    } else if (card.type === 'boon') {
      this.boons[card.id] = Math.min(boonById[card.id].max, (this.boons[card.id] || 0) + 1)
    } else if (card.type === 'relic') {
      this.addRelic(card.id)
    } else if (card.type === 'coins') this.coins += card.n
    this.recompute()
  }
  addRelic(id) {
    if (this.relics.includes(id)) return
    this.relics.push(id)
    if (id === 'rebirth') this.lives++
    // from the last one paid, so it never pushes the posted one back; one already passed pays at once
    if (id === 'star') this.nextExtend(Math.max(0, this.extendAt - this.extendStep))
    // LUCKY POUCH: the new 25 HP arrive full, the damage you carry stays the same
    const missing = this.build.maxHp - this.hp
    this.recompute()
    if (id === 'pouch') this.hp = clamp(this.build.maxHp - missing, 1, this.build.maxHp)
  }
  // o.boss: a boss's deal. From STAGE 2 one of its cards is a BOSS TREASURE (a rule changed at a
  // cost, data/relics.js boss), which never turns up anywhere else.
  relicOffers(n = 3, o = {}) {
    const open = (r) => !this.relics.includes(r.id) && !this.isLocked(r.id)
    const pool = RELICS.filter((r) => open(r) && !r.boss)
    const rule =
      o.boss && this.stage >= 1 ? this.rng.shuffle(RELICS.filter((r) => open(r) && r.boss))[0] : null
    const out = this.rng.shuffle(pool.slice()).slice(0, rule ? n - 1 : n)
    if (rule) out.splice(this.rng.int(0, out.length), 0, rule)
    return out.map((r) => ({ type: 'relic', id: r.id, r: 3 }))
  }
  price(base) {
    return Math.round(base * (this.gate >= 2 ? 1.25 : 1) * (1 + this.stage * 0.06))
  }
  shopStock() {
    const items = []
    const charms = this.rng
      .shuffle(CHARMS.filter((c) => !this.owned(c.id) && !this.isLocked(c.id)).slice())
      .slice(0, 2)
    for (const c of charms) {
      const r = this.rarityRoll(10)
      items.push({
        type: 'charm',
        id: c.id,
        r,
        replace: this.inSlot(c.slot)?.id,
        cost: this.price([70, 115, 170][r]),
      })
    }
    // one treasure on the shelf, dear: the pool is meant to last the night
    for (const rl of this.relicOffers(1))
      items.push({ ...rl, cost: this.price(relicById[rl.id].price * 1.5) })
    items.push({ type: 'food', id: 'gukbap', cost: this.price(45), heal: 0.35 })
    items.push({ type: 'reroll', cost: this.price(50) })
    return items
  }
  heal(frac) {
    const before = this.hp
    this.hp = Math.min(this.build.maxHp, this.hp + Math.round(this.build.maxHp * frac * this.build.healMul))
    return this.hp - before
  }
  // what a finished run is worth in the dojo. The score part reads the best credit, as the
  // HI-SCORE table does: a CONTINUE costs the SCORE and the next GATE, never MERIT already earned
  soulEarned(won) {
    let s = this.stage * 30 + Math.floor(this.kills / 6) + Math.floor(this.best / 4000)
    if (won) s += 120
    s = Math.round(s * (1 + this.gate * 0.1))
    return Math.max(5, s)
  }
}

// ------------------------------------------------------------------
// Route map: columns of 2-3 nodes, each linked to 1-2 nodes in the next column.
export function makeMap(run, stage) {
  const rng = new Rng((run.seed ^ (stage * 7919 + 17)) >>> 0)
  const cols = stage === 0 ? 4 : 5
  const nodes = []
  const grid = []
  // a night always has a BONUS: if none was played by STAGE 4, its middle column is one BONUS
  // that every route goes through
  const choke = stage === 3 && !run.bonusPlayed
  for (let c = 0; c < cols; c++) {
    const n = c === 0 ? 2 : c === cols - 1 ? 2 : choke && c === 2 ? 1 : rng.chance(0.55) ? 3 : 2
    grid.push([])
    for (let i = 0; i < n; i++) {
      const node = { id: nodes.length, col: c, row: i, rows: n, next: [], kind: 'fight' }
      nodes.push(node)
      grid[c].push(node)
    }
  }
  // kinds
  const schools = rng.shuffle(SCHOOL_IDS.slice())
  let si = 0
  const nextSchool = () => schools[si++ % schools.length]
  let elites = 0,
    shops = 0
  for (let c = 0; c < cols; c++) {
    for (const node of grid[c]) {
      if (c === 0) node.kind = 'fight'
      else if (c === cols - 1) node.kind = node.row === 0 ? 'rest' : 'shop'
      else {
        const opts = [
          ['fight', 4],
          ['elite', c >= 1 && elites < 2 ? 1.6 + stage * 0.15 + (run.gate >= 6 ? 1 : 0) : 0],
          ['event', 1.6],
          ['shop', shops < 1 && c >= 2 ? 1 : 0],
          ['bonus', bonusOk(run, stage, c) ? 1.4 : 0],
        ]
        node.kind = rng.weighted(opts)
        if (node.kind === 'elite') elites++
        if (node.kind === 'shop') shops++
        if (node.kind === 'bonus') planBonus(run, node, rng, stage)
      }
      if (node.kind === 'fight') node.school = nextSchool()
    }
    if (choke && c === 2) {
      const node = grid[c][0]
      if (node.kind !== 'bonus') {
        node.kind = 'bonus'
        node.school = undefined
        planBonus(run, node, rng, stage)
      }
      continue
    }
    // no column of only non-fights in the middle
    if (c > 0 && c < cols - 1 && !grid[c].some((n) => n.kind === 'fight' || n.kind === 'elite')) {
      const k = grid[c].find((n) => n.kind !== 'bonus') || grid[c][0]
      k.kind = 'fight'
      k.school = nextSchool()
    }
  }
  // links: every node gets 1-2 forward links; every node in the next column gets at least one
  for (let c = 0; c < cols - 1; c++) {
    const a = grid[c],
      b = grid[c + 1]
    for (const node of a) {
      const t = (node.row + 0.5) / a.length
      const j = Math.min(b.length - 1, Math.floor(t * b.length))
      node.next.push(b[j].id)
      const k = j + (rng.chance(0.5) ? 1 : -1)
      if (k >= 0 && k < b.length && rng.chance(0.6)) node.next.push(b[k].id)
    }
    for (const m of b)
      if (!a.some((n) => n.next.includes(m.id)))
        a[Math.min(a.length - 1, Math.round((m.row / Math.max(1, b.length - 1)) * (a.length - 1)))].next.push(
          m.id
        )
    for (const node of a) node.next.sort((x, y) => nodes[x].row - nodes[y].row)
  }
  // STAGE 1 never forces an ELITE as the second room: when every way on from a first room is one,
  // the upper becomes a plain FIGHT (no draw from rng, so every other map stays as it was)
  if (stage === 0)
    for (const a of grid[0]) {
      const to = a.next.map((id) => nodes[id])
      if (to.length && to.every((n) => n.kind === 'elite')) {
        to[0].kind = 'fight'
        to[0].school = nextSchool()
      }
    }
  // room modifiers: some FIGHT nodes from STAGE 2 on, never the same one twice in a stage
  if (stage >= 1) {
    const mods = rng.shuffle(
      Object.keys(MODS).filter((m) => m !== 'lastcar' && (m !== 'blackout' || stage >= 2))
    )
    for (const node of nodes)
      if (node.kind === 'fight' && node.col > 0 && mods.length && rng.chance(0.3 + stage * 0.03))
        node.mod = mods.pop()
  }
  // LAST CAR: the LAST TRAIN always runs one, on a FIGHT past the first column (a plain one if any)
  if (stage === 2) {
    const fights = nodes.filter((n) => n.kind === 'fight' && n.col > 0)
    const plain = fights.filter((n) => !n.mod)
    if (fights.length) rng.pick(plain.length ? plain : fights).mod = 'lastcar'
  }
  // the gold '?': earned by the last boss (run.bossCleared), an ELITE with two lieutenants in the
  // second column that both first nodes lead to. The map never says how it got there.
  if (run.secretDue && cols > 2) {
    const col = grid[1]
    const gold = { id: nodes.length, col: 1, row: col.length, rows: col.length + 1, next: [], kind: 'elite' }
    gold.secret = true
    nodes.push(gold)
    for (const n of col) n.rows++
    col.push(gold)
    for (const n of grid[0]) n.next.push(gold.id)
    const to = grid[2][grid[2].length - 1]
    gold.next.push(to.id)
  }
  // the boss's rule for the night (sim/boss.js RULES), named on the map and the WARNING card
  const boss = { id: nodes.length, col: cols, row: 0, rows: 1, next: [], kind: 'boss' }
  boss.rule = rng.pick(rulesFor(STAGES[stage].boss))
  nodes.push(boss)
  for (const node of grid[cols - 1]) node.next.push(boss.id)
  return { nodes, cols, stage }
}
// one BONUS in STAGE 2-3 and one in STAGE 4-5 at most, each in the middle column
function bonusOk(run, stage, c) {
  if (c !== 2 || run.bonusN >= 2) return false
  if (run.bonusStage === stage) return false
  return run.bonusN === 0 ? stage === 1 || stage === 2 || stage === 3 : stage === 3 || stage === 4
}
function planBonus(run, node, rng, stage) {
  // the first is either kind; the second is the other one
  const first = run.bonusFirst || (run.bonusFirst = rng.chance(0.5) ? 'derby' : 'cage')
  node.bonus = run.bonusN === 0 ? first : first === 'derby' ? 'cage' : 'derby'
  run.bonusN++
  run.bonusStage = stage
}

// How a wave arrives. walk: from either edge. pincer: pairs from both edges at once. drop: some
// fall in from above (side T). door: some step out of the back of the floor (side B).
const PATTERNS = [
  ['walk', [5, 3, 2, 2, 2, 2]],
  ['pincer', [2, 3, 3, 3, 3, 3]],
  ['drop', [0, 1.5, 1, 1.2, 1.5, 1.5]],
  ['door', [0, 1, 1.5, 1, 1.2, 1.5]],
]
function spawnPattern(rng, list, stage, wv) {
  const kind = rng.weighted(PATTERNS.map(([k, w]) => [k, w[Math.min(5, stage)]]))
  if (kind === 'pincer') {
    list.forEach((s, i) => {
      s.side = i % 2 ? 'L' : 'R'
      s.delay = Math.floor(i / 2) * 0.55
    })
  } else if (kind === 'drop' || kind === 'door') {
    // the first one or two come the odd way; the rest walk in behind them
    const n = Math.min(list.length, wv ? 2 : 1)
    for (let i = 0; i < n; i++) {
      list[i].side = kind === 'drop' ? 'T' : 'B'
      list[i].delay = i * 0.5
    }
    for (let i = n; i < list.length; i++) list[i].delay = 0.7 + (i - n) * 0.45
  }
  return kind
}

// what one enemy is worth in the wave budget (and in the room's par time)
const COST = {
  talgwi: 1,
  jeoseung: 1.4,
  yeou: 1.5,
  saseul: 2.6,
  crow: 1.1,
  blossom: 1.6,
  guard: 2.2,
  wolf: 1.8,
  twin: 1.6,
  twinlet: 0.5,
  express: 1.5,
  stoker: 1.6,
  // These variants share sprites with common enemies but not their time to kill.
  // Count a shield, a two-pass rush or a pack buff in both waves and time targets.
  bigmask: 1.7,
  redmask: 1.5,
  axechain: 2.8,
  razorfan: 1.8,
  shadefox: 1.6,
  packleader: 2.3,
  oksajang: 2.6,
  baengnang: 1.8,
  geumgang: 2.2,
}
const cost = (t) => COST[t] || 1
// The MID BOSS closes the first FIGHT room the route takes from the third column on (the second,
// when the third has none it can be in), once a stage: it is down once run.mids has the stage.
// Not in a HORDE, a SIEGE, the LAST CAR or an ambush: those rooms have their own point. A resumed
// room rolls it again until it falls.
const midOk = (n) => n.kind === 'fight' && !n.ambush && (!n.mod || n.mod === 'blackout' || n.mod === 'timed')
export const midRoom = (run, node) =>
  !!STAGES[run.stage].mid &&
  midOk(node) &&
  (node.col >= 2 || (node.col === 1 && !run.map?.nodes.some((n) => n.col === 2 && midOk(n)))) &&
  !(run.mids || []).includes(run.stage)

// ------------------------------------------------------------------
// Waves from the stage pool. Budget grows with stage and column.
export function makeRoom(run, node) {
  const st = STAGES[run.stage]
  const rng = new Rng((run.seed ^ (run.stage * 104729 + node.id * 1299709 + 3)) >>> 0)
  const seed = rng.int(1, 2 ** 31)
  const col = node.col
  const room = { kind: node.kind, stage: run.stage, seed, waves: [], node: node.id }
  const plates = st.plates
  room.plate = node.kind === 'boss' ? st.bossPlate : plates[(node.id + run.stage) % plates.length]
  if (node.kind === 'boss') {
    room.waves = [{ list: [{ type: st.boss, side: 'R' }] }]
    room.introTime = 0.4
    room.rule = node.rule || null
    return room
  }
  if (node.kind === 'bonus') {
    room.plate = 'ballpark'
    room.timer = 25
    room.bonus = node.bonus || 'derby'
    if (room.bonus === 'cage') {
      // nobody to fight: a pitching machine and three target signs (sim/bonus.js)
      room.waves = [{ list: [] }]
      return room
    }
    // the derby pitches this stage's own walk-ins, never a ghost the night has not shown yet
    const derby = st.fodder.concat(st.pool.twin ? ['twin'] : [])
    const list = []
    for (let i = 0; i < 40; i++)
      list.push({ type: rng.pick(derby), side: i % 2 ? 'L' : 'R', delay: 0.8 + i * 0.58, bonus: true })
    room.waves = [{ list }]
    return room
  }
  const pool = Object.entries(st.pool)
  const elite = node.kind === 'elite' || node.ambush
  const mod = (room.mod = node.mod || null)
  // HORDE: the whole stage pool at 0.6 HP, many of them, the waves running into each other; a
  // heavy is the one in each wave from STAGE 4 (none before), the rest are swapped for light ones
  const light = st.fodder.concat(st.pool.twin ? ['twin'] : []).map((t) => [t, 1])
  const wpool = pool
  // SIEGE gets a third wave from the start: holding the stall is meant to take a while
  const waveN = node.ambush ? 2 : elite ? 2 : col >= 2 || run.stage >= 2 || mod === 'siege' ? 3 : 2
  const budget =
    (3.6 + run.stage * 0.9 + col * 0.45 + (run.gate >= 6 ? 0.8 : 0)) * (mod === 'horde' ? 1.25 : 1)
  // later stages overlap their waves: the next one walks in while two or three are still up
  const next = mod === 'horde' ? 5 : run.stage >= 3 ? 3 : run.stage >= 1 ? 2 : 1
  for (let wv = 0; wv < waveN; wv++) {
    let b = budget * (wv === waveN - 1 ? 1.15 : 0.9)
    const list = []
    let heavies = 0
    while (b > 0.6 && list.length < (mod === 'horde' ? 12 : 7)) {
      let t = rng.weighted(wpool)
      if (mod === 'horde' && ENEMIES[t].heavy && (run.stage < 3 || heavies++ >= 1)) t = rng.weighted(light)
      list.push({ type: t, side: rng.chance(0.5) ? 'L' : 'R', horde: mod === 'horde' || undefined })
      b -= cost(t) * (mod === 'horde' ? 0.6 : 1)
    }
    spawnPattern(rng, list, run.stage, wv)
    room.waves.push({ list, next })
  }
  // Give a new player one readable chance at a line drive. A used save,
  // an ambush and seeded challenges get their regular waves.
  if (
    run.rookie &&
    !node.ambush &&
    !run.demo &&
    !run.daily &&
    !run.gate &&
    !run.stage &&
    !col &&
    !elite &&
    !mod
  ) {
    room.opener = true
    room.waves[0].list = [0, 1, 2].map((slot) => ({ type: 'talgwi', side: 'R', slot }))
  }
  if (node.ambush) {
    // TICKET CHECK: three reapers at the gate open the fight, from both sides
    room.waves[0].list = [0, 1, 2].map((i) => ({ type: 'jeoseung', side: i % 2 ? 'L' : 'R', delay: i * 0.4 }))
  }
  // two areas: the last wave waits behind a GO in the next plate of the stage. A SIEGE holds one
  // spot and an ambush is one short scrap, so those stay in one.
  if (mod !== 'siege' && mod !== 'lastcar' && !node.ambush) {
    room.plates = [room.plate, plates[(node.id + run.stage + 1) % plates.length]]
    room.areaEnd = [waveN - 2, waveN - 1]
  }
  // LAST CAR: one long run of train cars the view rolls through by itself (sim/mods.js). Nobody
  // comes from behind: they step out of the doors, drop from the racks or come down the aisle.
  if (mod === 'lastcar') {
    room.plate = LASTCAR.plate
    room.cars = Array(LASTCAR.cars).fill(LASTCAR.plate)
    room.introTime = LASTCAR.intro
    for (const wv of room.waves)
      for (const s of wv.list)
        s.side = rng.weighted([
          ['B', 2],
          ['T', 1],
          ['R', 1],
        ])
  }
  // SIEGE: about half of whoever can swing goes for the stall instead of you. The same rule as a
  // drawn night's siege (night.js canRaid): troupe members keep their acts, bows keep shooting.
  if (mod === 'siege')
    for (const wv of room.waves)
      for (const s of wv.list) if (canRaid(s.type) && rng.chance(0.55)) s.raid = true
  // variants: a couple of affixed enemies from stage 2 on, more on elite night
  const affixChance = run.stage >= 1 ? 0.06 + run.stage * 0.03 + (run.gate >= 6 ? 0.08 : 0) : 0
  const affixIds = Object.keys(AFFIXES)
  for (const wv of room.waves)
    for (const s of wv.list) if (rng.chance(affixChance)) s.affix = [rng.pick(affixIds)]
  if (elite) {
    // the last wave carries the BOUNTY (one named lieutenant, sim/bounty.js) with its grunts;
    // from stage 4 a rimmed elite walks in beside it
    const last = room.waves[room.waves.length - 1]
    // a lieutenant never rolls LEECH (four times the life, healing off every hit, dragged on
    // forever), and a heavy one never ARMORED on top of its weight
    const af = (bounty) =>
      rng
        .shuffle(affixIds.filter((a) => !bounty || (a !== 'vamp' && (bounty !== 'heavy' || a !== 'iron'))))
        .slice(0, run.stage >= 2 ? 2 : 1)
    // named lieutenants come from the base ghosts, never the colour variants
    const base = pool.filter(([t]) => !ENEMIES[t].hue)
    const bt = rng.weighted(base)
    last.list.push({
      type: bt,
      elite: true,
      bounty: true,
      affix: af(ENEMIES[bt].heavy ? 'heavy' : true),
      side: 'R',
      delay: 0.4,
    })
    // the gold '?': a second lieutenant from the other side, unlike the first where it can be
    if (node.secret) {
      const others = base.filter(([t]) => t !== bt)
      const t2 = rng.weighted(others.length ? others : base)
      last.list.push({
        type: t2,
        elite: true,
        bounty: true,
        affix: af(ENEMIES[t2].heavy ? 'heavy' : true),
        side: 'L',
        delay: 1.6,
      })
    } else if (run.stage >= 3) {
      const strong = pool.filter(([t]) => t !== 'talgwi' && t !== bt).map(([t]) => t)
      const t = rng.pick(strong.length ? strong : ['talgwi'])
      last.list.push({ type: t, elite: true, affix: af(), side: 'L', delay: 1.1 })
    }
  }
  if (midRoom(run, node)) {
    // its wave keeps half its grunts, plain ones, and it walks in after them
    const last = room.waves[room.waves.length - 1]
    last.list = last.list.slice(0, Math.ceil(last.list.length / 2))
    for (const s of last.list) delete s.affix
    last.list.push({
      type: STAGES[run.stage].mid,
      elite: true,
      bounty: true,
      mid: true,
      side: 'R',
      delay: 1.2,
    })
    room.mid = STAGES[run.stage].mid
  }
  // par: what the room should take, from what is in it (the RANK and TIME ATTACK read it)
  room.cost = 0
  for (const wv of room.waves)
    for (const s of wv.list)
      room.cost += cost(s.type) * (s.mid ? 6 : s.bounty ? 4 : s.elite ? 1.8 : s.horde ? 0.6 : 1)
  room.par = Math.round(parOf(room, run.stage) * (mod === 'timed' ? 0.9 : 1))
  if (mod === 'lastcar') room.par = lastCarPar(room, run.stage)
  room.gims = rollGimmicks(room, run.stage)
  return room
}
// Each area's hazard (sim/gimmicks.js), on its own stream so the waves above never shift: the
// stage's own 55%, from STAGE 3 an earlier stage's 20%, otherwise none. The map shows them.
export function rollGimmicks(room, stage) {
  const rng = new Rng((room.seed ^ 0x6a5d39e1) >>> 0)
  const earlier = STAGES.slice(0, stage).map((s) => s.gimmick)
  return Array.from({ length: room.plates?.length || 1 }, () => {
    const r = rng.next()
    if (r < 0.55) return STAGES[stage].gimmick
    if (stage >= 2 && r < 0.75) return rng.pick(earlier)
    return null
  })
}
// the hazards a FIGHT or ELITE node's areas hold, for the map's footer
export function gimmicksOf(run, node) {
  if (node.gims === undefined)
    node.gims = node.kind === 'fight' || node.kind === 'elite' ? makeRoom(run, node).gims : null
  return node.gims
}
// which lieutenant an ELITE node holds (the map names it before you pick the node)
export function bountyOf(run, node) {
  if (node.bountyType === undefined) {
    const room = makeRoom(run, node)
    node.bountyType = null
    for (const wv of room.waves) for (const s of wv.list) if (s.bounty) node.bountyType = s.type
  }
  return node.bountyType
}
// seconds for a fair clear: a walk per area plus each enemy's worth, slower as HP climbs
export function parOf(room, stage) {
  return 3 * (room.plates?.length || 1) + room.cost * (1.36 + stage * 0.1)
}
