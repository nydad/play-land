// One credit's worth of night: run state, the per-stage route map, rooms and rewards.
import { Rng, clamp } from '../core/util.js'
import { STAGES } from '../data/stages.js'
import { CHARMS, DUOS, SCHOOL_IDS, charmById } from '../data/charms.js'
import { RELICS, relicById } from '../data/relics.js'
import { CHARACTERS } from '../data/characters.js'
import { AFFIXES } from '../data/enemies.js'
import { computeBuild, availableDuos } from './build.js'

export const GATES = [
  null,
  { en: 'THICK SKIN', desc: '적 체력 +15%' },
  { en: 'INFLATION', desc: '상점 가격 +25%' },
  { en: 'COLD RICE', desc: '회복량 -30%' },
  { en: 'QUICK HANDS', desc: '적 공격 예고가 짧아진다' },
  { en: 'BIG BOSS', desc: '보스 체력 +20%' },
  { en: 'ELITE NIGHT', desc: 'ELITE가 더 자주, 더 세게 나온다' },
  { en: 'GLASS JAW', desc: '받는 피해 +20%' },
  { en: 'MOB RULES', desc: '동시에 덤비는 적 +1' },
  { en: 'FASTBALL', desc: '적 탄속 +20%' },
  { en: 'LAST LIFE', desc: '시작 LIFE -1' },
]
export const MAX_GATE = GATES.length - 1

export const NODE = {
  fight: { en: 'FIGHT', color: '#fff6e0' },
  elite: { en: 'ELITE', color: '#ff4a5a' },
  shop: { en: '24H', color: '#ffcf3f' },
  rest: { en: 'REST', color: '#7dff9a' },
  event: { en: '???', color: '#c47bff' },
  bonus: { en: 'BONUS', color: '#5ef0ff' },
  boss: { en: 'BOSS', color: '#ff4a5a' },
}

export class Run {
  constructor(o = {}) {
    this.char = o.char || 'danbi'
    this.gate = o.gate || 0
    this.daily = !!o.daily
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
    this.rerolls = 1 + (this.meta.luck || 0)
    this.hurtMul = this.gate >= 7 ? 1.2 : 1
    this.lives = this.baseLives()
    this.extendAt = 0
    this.extends = 0
    this.time = 0 // seconds played
    this.bossTimes = []
    this.perfects = 0
    this.homers = 0
    this.roomsCleared = 0
    this.bonusDone = false
    this.log = []
    const ch = CHARACTERS[this.char]
    if (ch.start?.charm) this.charms.push({ id: ch.start.charm, r: 0, lv: 1 })
    this.recompute()
    this.hp = this.build.maxHp
    this.sp = 0
    this.nextExtend()
    this.newStage()
  }
  recompute() {
    const hpFrac = this.build ? this.hp / this.build.maxHp : 1
    this.build = computeBuild(this)
    if (this.gate >= 3) this.build.healMul *= 0.7
    if (this.hp != null) this.hp = clamp(Math.round(hpFrac * this.build.maxHp), 1, this.build.maxHp)
  }
  // ---------- arcade ----------
  nextExtend() {
    const star = this.relics.includes('star')
    const steps = star ? [40000, 130000] : [60000, 180000]
    const every = star ? 200000 : 250000
    const n = this.extends
    this.extendAt = n < steps.length ? steps[n] : steps[steps.length - 1] + every * (n - steps.length + 1)
  }
  addScore(n) {
    const gateMul = 1 + this.gate * 0.1
    this.score += Math.round(n * gateMul)
    while (this.score >= this.extendAt) {
      this.extends++
      this.lives++
      this.nextExtend()
      this.onExtend?.()
    }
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
    const hp = r.hp
    r.build = null
    r.hp = null
    r.recompute()
    r.hp = clamp(Math.round(hp) || r.build.maxHp, 1, r.build.maxHp)
    return r
  }
  // what goes on the HI-SCORE table: the best single credit
  get best() {
    return Math.max(this.peak, this.score)
  }
  // a fresh credit gets the same stock as the first one: EXTRA LIFE, REBIRTH and LAST LIFE all count
  baseLives() {
    return 2 + (this.meta.life || 0) - (this.gate >= 10 ? 1 : 0) + (this.relics.includes('rebirth') ? 1 : 0)
  }
  continueRun() {
    this.peak = Math.max(this.peak, this.score)
    this.continues++
    this.score = this.continues // arcade tradition: the score remembers the coins
    this.extends = 0
    this.nextExtend()
    this.lives = this.baseLives()
    this.hp = this.build.maxHp
    this.sp = 100
  }
  get stageDef() {
    return STAGES[this.stage]
  }
  // ---------- map ----------
  newStage() {
    this.map = makeMap(this, this.stage)
    this.pos = null // current node id; null = at the start
    this.cleared = new Set()
  }
  choices() {
    if (this.pos == null) return this.map.nodes.filter((n) => n.col === 0)
    const cur = this.map.nodes[this.pos]
    return cur.next.map((i) => this.map.nodes[i])
  }
  enter(node) {
    this.pos = node.id
    return node
  }
  clock() {
    // the night clock: each stage is an hour, each step on the route a few minutes
    const st = this.stageDef
    const cols = this.map.cols
    const col = this.pos == null ? 0 : this.map.nodes[this.pos].col + 1
    const h = this.stage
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
  offers(school, rarityBonus = 0) {
    const out = []
    const duos = availableDuos(this)
    if (duos.length && this.rng.chance(school ? 0.22 : 0.35)) {
      const d = this.rng.pick(duos)
      out.push({ type: 'duo', id: d.id, r: 3 })
    }
    let pool = CHARMS.filter((c) => !school || c.school === school)
    pool = this.rng.shuffle(pool.slice())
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
    while (out.length < 3) out.push({ type: 'coins', n: 40 + this.stage * 15, r: 0 })
    return out.slice(0, 3)
  }
  take(card) {
    if (card.type === 'charm') {
      const def = charmById[card.id]
      this.charms = this.charms.filter((c) => charmById[c.id].slot !== def.slot)
      this.charms.push({ id: card.id, r: card.r, lv: 1 })
      // duos whose school left are lost
      const schools = new Set(this.charms.map((c) => charmById[c.id].school))
      this.duos = this.duos.filter((d) => DUOS.find((x) => x.id === d).need.every((s) => schools.has(s)))
    } else if (card.type === 'up') {
      const c = this.owned(card.id)
      if (c) c.lv++
    } else if (card.type === 'duo') {
      this.duos.push(card.id)
    } else if (card.type === 'relic') {
      this.addRelic(card.id)
    } else if (card.type === 'coins') this.coins += card.n
    this.recompute()
  }
  addRelic(id) {
    if (this.relics.includes(id)) return
    this.relics.push(id)
    if (id === 'rebirth') this.lives++
    if (id === 'star') this.nextExtend()
    // LUCKY POUCH: the new 25 HP arrive full, the damage you carry stays the same
    const missing = this.build.maxHp - this.hp
    this.recompute()
    if (id === 'pouch') this.hp = clamp(this.build.maxHp - missing, 1, this.build.maxHp)
  }
  relicOffers(n = 3) {
    const pool = RELICS.filter((r) => !this.relics.includes(r.id))
    return this.rng
      .shuffle(pool.slice())
      .slice(0, n)
      .map((r) => ({ type: 'relic', id: r.id, r: 3 }))
  }
  price(base) {
    return Math.round(base * (this.gate >= 2 ? 1.25 : 1) * (1 + this.stage * 0.06))
  }
  shopStock() {
    const items = []
    const charms = this.rng.shuffle(CHARMS.filter((c) => !this.owned(c.id)).slice()).slice(0, 3)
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
    for (const rl of this.relicOffers(2)) items.push({ ...rl, cost: this.price(relicById[rl.id].price) })
    items.push({ type: 'food', id: 'gukbap', cost: this.price(45), heal: 0.35 })
    items.push({ type: 'reroll', cost: this.price(50) })
    return items
  }
  heal(frac) {
    const before = this.hp
    this.hp = Math.min(this.build.maxHp, this.hp + Math.round(this.build.maxHp * frac * this.build.healMul))
    return this.hp - before
  }
  // what a finished run is worth in the dojo
  soulEarned(won) {
    let s = this.stage * 30 + Math.floor(this.kills / 6) + Math.floor(this.score / 4000)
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
  for (let c = 0; c < cols; c++) {
    const n = c === 0 ? 2 : c === cols - 1 ? 2 : rng.chance(0.55) ? 3 : 2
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
          ['bonus', !run.bonusPlanned && (stage === 1 || stage === 3) && c === 2 ? 1.4 : 0],
        ]
        node.kind = rng.weighted(opts)
        if (node.kind === 'elite') elites++
        if (node.kind === 'shop') shops++
        if (node.kind === 'bonus') run.bonusPlanned = true
      }
      if (node.kind === 'fight') node.school = nextSchool()
    }
    // no column of only non-fights in the middle
    if (c > 0 && c < cols - 1 && !grid[c].some((n) => n.kind === 'fight' || n.kind === 'elite')) {
      grid[c][0].kind = 'fight'
      grid[c][0].school = nextSchool()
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
  const boss = { id: nodes.length, col: cols, row: 0, rows: 1, next: [], kind: 'boss' }
  nodes.push(boss)
  for (const node of grid[cols - 1]) node.next.push(boss.id)
  return { nodes, cols, stage }
}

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
    return room
  }
  if (node.kind === 'bonus') {
    room.plate = 'ballpark'
    room.timer = 25
    const list = []
    for (let i = 0; i < 40; i++)
      list.push({
        type: rng.chance(0.75) ? 'talgwi' : 'crow',
        side: i % 2 ? 'L' : 'R',
        delay: i * 0.6,
        bonus: true,
      })
    room.waves = [{ list }]
    return room
  }
  const pool = Object.entries(st.pool)
  const cost = (t) =>
    ({ talgwi: 1, jeoseung: 1.4, yeou: 1.5, saseul: 2.6, crow: 1.1, blossom: 1.6, guard: 2.2, wolf: 1.8 })[
      t
    ] || 1
  const elite = node.kind === 'elite'
  const waveN = elite ? 2 : col >= 2 || run.stage >= 2 ? 3 : 2
  const budget = 3.6 + run.stage * 0.9 + col * 0.45 + (run.gate >= 6 ? 0.8 : 0)
  for (let wv = 0; wv < waveN; wv++) {
    let b = budget * (wv === waveN - 1 ? 1.15 : 0.9)
    const list = []
    while (b > 0.6 && list.length < 7) {
      const t = rng.weighted(pool)
      list.push({ type: t, side: rng.chance(0.5) ? 'L' : 'R' })
      b -= cost(t)
    }
    room.waves.push({ list, next: 1 })
  }
  // two areas: the last wave waits behind a GO in the next plate of the stage
  room.plates = [room.plate, plates[(node.id + run.stage + 1) % plates.length]]
  room.areaEnd = [waveN - 2, waveN - 1]
  // variants: a couple of affixed enemies from stage 2 on, more on elite night
  const affixChance = run.stage >= 1 ? 0.06 + run.stage * 0.03 + (run.gate >= 6 ? 0.08 : 0) : 0
  const affixIds = Object.keys(AFFIXES)
  for (const wv of room.waves)
    for (const s of wv.list) if (rng.chance(affixChance)) s.affix = [rng.pick(affixIds)]
  if (elite) {
    // the last wave carries the elites: tougher, rimmed, two affixes
    const last = room.waves[room.waves.length - 1]
    const n = run.stage >= 3 ? 2 : 1
    const strong = pool.filter(([t]) => t !== 'talgwi').map(([t]) => t)
    for (let i = 0; i < n; i++) {
      const t = rng.pick(strong.length ? strong : ['talgwi'])
      const af = rng.shuffle(affixIds.slice()).slice(0, run.stage >= 2 ? 2 : 1)
      last.list.push({ type: t, elite: true, affix: af, side: i % 2 ? 'L' : 'R', delay: 0.4 + i * 0.7 })
    }
  }
  return room
}
