// A district is ONE World. Everything, including a thrown body or a lit fuse,
// keeps its world co-ordinates while the camera rolls into the following pack.
import { seize, pressing, postLimit } from './breakthrough.js'
import { substitute, crackPot, summon } from './folk.js'
import { eastEdge, openGround } from './path.js'
import { road } from '../data/paths.js'
import { passage } from '../data/passages.js'
import { enterPass, followPass, STREET_Y } from './passage.js'
import { stepDrive } from './drive.js'
import { spill } from './crew.js'
import { dismount, updateMounts } from './haetae.js'
import { World, LEFT } from './world.js'
import { VW, Rng, clamp } from '../core/util.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES, AFFIXES } from '../data/enemies.js'
import { CAST, ROUTES } from '../data/route.js'
import { rankRoom } from './arcade.js'
import { rulesFor } from './boss.js'
import { startEvent, waveEvent, finishEvent, looseChange, streetEventStep } from './street-events.js'
import { fieldItem, selectLoot } from './street-loot.js'

const DIST = { pursuit: 790, ride: 1020, raid: 517, hold: 540, duel: 648, mid: 678 }
const RANGED = new Set(['mackerel', 'gungsu', 'dokbi', 'jeoseung', 'blossom', 'razorfan', 'stoker', 'mudang'])
const ROOF = new Set([
  'satgat',
  'gaeguri',
  'tokenimp',
  'geomi',
  'talgwi',
  'yeou',
  'ssanggeom',
  'crow',
  'redmask',
  'twin',
  'wolf',
])
const AFFIX = Object.keys(AFFIXES)
const isLive = (e) => !e.dead && !e.ally && !e.gone && e.def.ai !== 'courier'

export function makeStreet(run, flat = false, winding = !flat) {
  const { stage, seed, gate } = run
  const st = STAGES[stage]
  let x = 0,
    y = STREET_Y,
    trail = 0
  const blocks = ROUTES[stage].map((part, index) => {
    const { name, plate, leader, beat, fixture, event } = part
    const formation = winding ? part.formation : part.full
    const mod = event === 'siege' || event === 'blackout' ? event : null
    const rng = new Rng((seed ^ (stage * 104729 + index * 1299709 + 3)) >>> 0)
    const opener = stage === 0 && index === 0
    const at = x,
      y0 = y,
      travel = trail
    const pass = flat ? null : passage(stage, index)
    const path = winding && !flat ? road(stage, index) : null
    if (path) {
      x += path.width
      y += path.dir * path.height
      if (pass) {
        pass.dir = path.dir
        pass.length = path.height
      }
    } else if (pass) y += pass.dir * pass.length
    else x += event === 'siege' ? 287 : Math.round(DIST[beat] * (winding && event !== 'roadblock' ? 0.73 : 1))
    trail += x - at + Math.abs(y - y0)
    const waves = formation.split(' ').map((s, i, all) => {
      const close = i === all.length - 1
      const lanes = rng.shuffle([0, 2, 1, 3])
      const list = Array.from(s, (code, j) => {
        const type = CAST[code.toLowerCase()]
        if (opener && !i) return { type, side: 'R', slot: j }
        const rear = code !== code.toLowerCase()
        const lane = lanes[j % lanes.length]
        let side = rear
          ? 'L'
          : j > 0 && ROOF.has(type) && rng.chance(beat === 'raid' ? 0.46 : 0.09)
            ? 'T'
            : j > 0 && type !== 'rider' && rng.chance(beat === 'raid' ? 0.32 : 0.12)
              ? 'B'
              : 'R'
        // The vanguard walks against the flow of the stairs. The wings
        // still flank from both sides or drop in from the rafters.
        if (pass && !rear && type !== 'rider' && (j === 0 || (j === 2 && i % 2))) side = 'B'
        const delay =
          j * (beat === 'pursuit' ? 0.47 : beat === 'ride' ? 0.4 : winding && !opener ? 0.25 : 0.29) +
          (rear ? 0.22 : 0) +
          (j >= 4 ? 0.32 : 0)
        const elite = !leader && !opener && close && j === 0 && (gate >= 6 || index % 3 === 1)
        const affix =
          !opener && (elite || rng.chance(0.025 + stage * 0.014 + (gate >= 6 ? 0.07 : 0)))
            ? [rng.pick(AFFIX)]
            : []
        const raid =
          event === 'siege' &&
          (i + j) % 2 === 0 &&
          ['talgwi', 'saseul', 'redmask', 'bigmask', 'wolf', 'guard'].includes(type)
        return { type, side, lane, delay, affix, elite, raid }
      })
      if (close && leader) list.unshift({ type: leader, elite: true, bounty: true, side: 'R', delay: 0 })
      return { list, next: leader && i === all.length - 2 ? 1 : opener && !i ? 1 : 2 }
    })
    // Props are placed in the same view as their pack. A fixture has its
    // own timer; it never buys a round of forced invincibility or a screen.
    return {
      kind: 'fight',
      index,
      stage,
      name,
      seed: rng.s,
      plate,
      beat,
      leader,
      mod,
      event,
      at,
      end: x,
      y0,
      y1: y,
      travel,
      pass,
      path,
      opener,
      waves,
      par: winding
        ? 5 + waves.length * (6 + stage * 0.7) + (leader ? 11 : 0)
        : (leader ? 44 : 32) + stage * 3,
      cost: formation.replaceAll(' ', '').length,
      gims: [pass ? null : fixture],
      limit: opener ? 5 : beat === 'raid' || beat === 'hold' ? 7 : 6,
    }
  })
  const rng = new Rng((seed ^ (stage * 6413 + 109328)) >>> 0)
  blocks.push({
    kind: 'boss',
    stage,
    index: blocks.length,
    name: ENEMIES[st.boss].name,
    plate: st.bossPlate,
    at: x,
    end: x,
    y0: y,
    y1: y,
    travel: trail,
    pass: null,
    beat: 'boss',
    seed: rng.s,
    rule: rng.pick(rulesFor(st.boss)),
    waves: [{ list: [{ type: st.boss, side: 'R' }] }],
  })
  return blocks
}

export class StreetWorld extends World {
  constructor(run) {
    const blocks = makeStreet(run)
    super(run, blocks[0])
    this.blocks = blocks
    this.mounts = []
    this.belt = {
      bends: true,
      winding: true,
      startKills: run.kills,
      index: 0,
      gate: 0,
      checkpoint: 0,
      started: 0,
      firstFrame: 0,
      cleared: 0,
    }
    this.cap.melee += 1
    this.left = LEFT
    this.right = VW - LEFT
    this.floor = [194, 262]
    this.player.y = 228
    this.enterBlock(0)
  }
  get roomL() {
    return this.cam.x
  }
  get roomR() {
    return this.cam.x + VW
  }
  setupProps() {
    // World calls this in its constructor, before there is a street.
    if (!this.belt) return
    const prev = this.props
    this.props = []
    super.setupProps()
    if (!this.arena)
      for (const k of this.props) {
        k.x = this.cam.x + Math.round(70 + (k.x - 60) * 0.66)
        if (!k.gim && this.room.beat === 'raid') k.kind = 'drum'
      }
    this.props.unshift(...prev.filter((k) => !k.gone && k.x >= this.cam.x - 20))
  }
  rollDrop() {
    // A slow stretch may have a lunchbox. Most of the stock is meant to be thrown.
    const r = this.rng.next()
    return r < 0.18
      ? 'rice'
      : r < 0.22
        ? 'chicken'
        : r < 0.32
          ? 'soda'
          : r < 0.55
            ? 'coins'
            : r < 0.95
              ? 'item'
              : r < 0.99
                ? 'card'
                : 'toad'
  }
  enterBlock(index) {
    const b = this.belt
    this.run.pos = b.index = index
    const room = (this.room = this.blocks[index])
    this.plate = room.plate
    this.arena = room.kind === 'boss'
    this.wave = -1
    this.gimArea = -1
    this.area = 0
    this.foe = null
    this.target = null
    enterPass(this)
    startEvent(this)
    this.setupProps()
    b.started = this.time
    b.firstFrame = this.frames || 0
    // The teaching pack walks in during the title beat and bypasses
    // nextWave. Give it its own runway from the first playable frame.
    b.gate = room.opener ? room.at + ((room.end - room.at) * 0.72) / room.waves.length : room.at
    if (room.path && room.opener) openGround(this, 1)
    b.checkpoint++
    b.loot = selectLoot(this)
    b.count = 0
    b.startStats = { ...this.stats }
    b.open = false
    if (this.arena) {
      this.bossStart = this.time
      this.run.homers += this.stats.homer
      this.run.perfects += this.stats.perfect
      for (const k in this.stats) this.stats[k] = 0
      this.stats.noHit = true
      this.bossLeft = false
      this.sfx('warn')
      b.warning = 2.3
      if (this.b.has.has('bell')) {
        this.player.shield = 1
        this.player.ironUntil = 0
      }
    }
    if (index > 0) {
      this.phase = 'fight'
      this.phaseT = 0
      this.nextWave()
    }
  }
  nextWave() {
    super.nextWave()
    const b = this.belt,
      r = this.room
    const motion = r.beat === 'ride' || r.beat === 'pursuit'
    const progress = (this.wave + 1) / r.waves.length
    if (r.path) openGround(this, this.wave + 1)
    else {
      b.gate = Math.max(b.gate, r.at + (r.end - r.at) * progress * (motion ? 0.92 : b.winding ? 0.79 : 0.66))
      if (r.pass) b.rise = Math.max(b.rise, r.pass.length * progress)
    }
    if (r.event === 'siege') b.gate = r.at + 100 * progress
    waveEvent(this)
    this.run.streetProgress = b.index + this.wave / r.waves.length
  }
  spawn(q) {
    const st = this.room
    if (q.lane != null) q.y = this.floor[0] + 6 + q.lane * 18 + this.rng.range(-2, 2)
    const e = super.spawn(q)
    if (q.standard) e.standard = q.standard
    if (q.side === 'B' && st.pass) {
      e.doorDir = -st.pass.dir
      e.y = this.floor[st.pass.dir === 1 ? 1 : 0]
      // March down a free column. Avoid a doorway directly on the
      // slugger or the other half of a two-column vanguard.
      const slots = [60, 123, 194, 260].map((x) => this.cam.x + x)
      const space = (x) =>
        Math.min(
          Math.abs(x - this.player.x),
          ...this.enemies.filter((o) => o !== e && !o.dead && o.door > 0).map((o) => Math.abs(x - o.x))
        )
      const free = slots.filter((x) => space(x) > 55)
      e.x = free.length ? free[(q.lane || 0) % free.length] : slots.sort((a, b) => space(b) - space(a))[0]
      e.dir = Math.sign(this.player.x - e.x) || e.dir
    }
    if (!e.def.boss) {
      e.speed *= st.beat === 'pursuit' ? 1.24 : 1.14
      e.cd *= 0.64
      if (!q.slot && !st.opener && this.stage > 0) e.tellMul *= 0.96
      if (q.side === 'R' && !e.approach && !RANGED.has(e.type)) e.vx = -e.speed
    }
    return e
  }
  updateCamera(dt) {
    const c = this.cam,
      b = this.belt,
      p = this.player
    // A soft tether during a fight. Hold the back edge while fighting
    // pursuers, let the street coast forward between swings. The fast
    // track catches up only when sprinting past the centre.
    const free = b.winding && this.phase === 'go'
    const lead = VW * (free ? 0.31 : this.phase === 'go' ? 0.36 : 0.47)
    const gap = p.x - c.x
    const spare = Math.max(0, Math.min(eastEdge(this), postLimit(this)) - c.x)
    const ready =
      !this.arena &&
      this.phase === 'fight' &&
      !p.dying &&
      !['hurt', 'knock', 'down', 'dead', 'clinch'].includes(p.st)
    const front = p.dir > 0 && p.inp?.x >= 0
    const dash = this.play?.until > this.time
    const chasing = this.room.beat === 'ride' || this.room.beat === 'pursuit'
    const room = ready ? Math.min(spare, gap - VW * (front ? 0.247 : 0.39)) : 0
    const target = clamp(gap - lead, 0, spare)
    const catchup =
      target < 1.5 ? target : Math.min(target, dt * (free ? 215 : 188), target * dt * (free ? 8 : 4.75))
    const drift =
      room > 0
        ? Math.min(room, dt * (front ? (dash ? 57 : chasing ? 19 : 12) : 9), dt * (room * 0.55 + 3))
        : 0
    let scroll = Math.max(catchup, drift)
    // In the last two cars the train pulls into the station. Existing
    // enemies, attacks and pickups keep their absolute positions.
    if (this.room.event === 'train' && !p.dying) scroll = Math.max(scroll, Math.min(dt * 26, b.gate - c.x))
    c.x += scroll
    if (this.room.path || this.room.pass) followPass(this, dt)
    this.left = c.x + LEFT
    this.right = c.x + VW - LEFT
    p.x = clamp(p.x, this.left, this.right)
    if (this.drive) stepDrive(this, dt)
    streetEventStep(this, dt)
    this.props = this.props.filter((k) => k.x >= c.x - 45 || k.fly)
    // A stationary item has to remain within pickup distance while visible.
    // Leave abandoned equipment behind instead of towing it along with us.
    this.items = this.items.filter(
      (k) =>
        k.fly ||
        k.lit != null ||
        (k.x >= this.left - 7 && k.y >= this.floor[0] - 8 && k.y <= this.floor[1] + 8)
    )
    if (this.mounts.length || p.ride) updateMounts(this, dt)
    // A steaming meal can leave the walkable lane long before its
    // sprite leaves the screen. Use the same rule around a bend, even
    // for a drop that was still in flight when the camera stopped.
    for (const k of this.pickups)
      if (k.x < this.left - 8 || k.y < this.floor[0] - 1 || k.y > this.floor[1] + 1) k.magnet = true
    if (b.warning > 0) b.warning -= dt
    if (this.arena && this.boss)
      this.run.streetProgress = Math.max(this.run.streetProgress, b.index + 1 - this.boss.hp / this.boss.max)
    if (this.run.coins >= 120 && this.player.hp < this.b.maxHp && !p.dying) this.spendCoins()
  }
  finishBlock(carry = false) {
    const b = this.belt,
      run = this.run,
      stats = {}
    for (const k in this.stats) stats[k] = this.stats[k] - (b.startStats[k] || 0)
    stats.noHit = !stats.hurt
    const { rank, bonus } = rankRoom({ stats, b: this.b, room: this.room, time: this.time - b.started })
    run.ranks.push(rank)
    if (rank === 'S' && this.stage >= 3) run.tick('srank', 'srank')
    this.score(bonus, true)
    if (this.room.leader) run.eliteWins++
    finishEvent(this)
    run.roomsCleared++
    b.cleared++
    b.open = true
    b.gate = this.room.end
    if (this.room.path) b.rise = this.room.path.height
    else if (this.room.pass) b.rise = this.room.pass.length
    if (this.b.has.has('bento') && b.index % 2 === 1) this.heal(6)
    for (const k of this.pickups) k.magnet = true
    if (b.loot) this.fieldDrop(this.player.x + 38, this.player.y)
    if (!carry) this.endCombo()
    this.phase = 'go'
    this.phaseT = 0
  }
  atExit() {
    const r = this.room,
      c = this.cam
    if (c.x < r.end - 0.5 || Math.abs(c.y - r.y1) > 0.5) return false
    c.x = r.end
    c.y = r.y1
    return true
  }
  director(dt) {
    const p = this.player,
      b = this.belt,
      r = this.room
    if (this.phase === 'intro' || this.arena) return super.director(dt)
    if (p.dying || p.hp <= 0) return
    if (this.phase === 'go') {
      // A new pack runs in as the road comes into view; no edge trigger,
      // walk script, camera reset, pause, score tally or screen cut.
      if (this.atExit()) this.enterBlock(b.index + 1)
      return
    }
    let live = this.enemies.filter(isLive)
    let places = r.limit - live.length
    if (places > 0) {
      for (const q of this.queue) q.delay -= dt
      for (let i = 0; i < this.queue.length && places > 0; i++) {
        const q = this.queue[i]
        if (
          q.delay > 0 ||
          (RANGED.has(q.type) && live.filter((e) => RANGED.has(e.type)).length >= 2 && live.length > 2)
        )
          continue
        live.push(this.spawn(q))
        places--
        this.queue.splice(i--, 1)
      }
    }
    if (this.queue.length) return
    const last = this.wave >= r.waves.length - 1
    const quick = pressing(this)
    const roadOpen = this.trial?.won || quick
    const ceiling = r.waves[this.wave].next
    if (!last && live.length <= (quick ? r.limit - 1 : roadOpen && ceiling > 1 ? 3 : ceiling)) this.nextWave()
    if (last && !live.length) this.finishBlock()
    // All but a couple of pursuers are down: let the player carry them
    // into the next formation. Boss gates and lieutenants must be cleared.
    else if (
      last &&
      live.length <= (roadOpen ? 4 : 2) &&
      !r.leader &&
      r.event !== 'siege' &&
      b.index < this.blocks.length - 2 &&
      !live.some((e) => e.bounty)
    ) {
      b.gate = r.end
      if (this.atExit()) {
        this.finishBlock(true)
        this.enterBlock(b.index + 1)
      }
    }
  }
  // A clean counter recovers only the amber section of this last blow.
  // Taking another hit replaces that section, never stockpiles it.
  recover() {
    const p = this.player
    if (!(p.claim > 0 && p.claimUntil > this.time) || p.dying || p.hp <= 0) return
    const n = Math.min(p.claim, this.b.maxHp - p.hp)
    p.claim = 0
    if (n <= 0) return
    p.hp += n
    this.run.count('rallies')
    if (this.run.settings?.numbers !== false) this.pop(p.x, p.y - 65, '+' + n, '#72ffc4')
    this.addFx({ type: 'ring', x: p.x, y: p.y, z: 30, r: 27, life: 0.32, color: '#71ff9f' })
    this.sfx('heal')
  }
  hit(e, info) {
    // A launcher, a throw or a home run unseats the cavalry in one blow.
    const p = this.player
    const counter =
      !info.proc &&
      (info.kind === 'bat' || info.kind === 'air' || info.kind === 'charge') &&
      e.st === 'tell' &&
      e.tell - e.t <= 0.12 &&
      e.tell >= 0.19 &&
      (e.x - p.x) * p.dir > 0 &&
      e.dir !== p.dir
    if (
      e.st === 'tell' &&
      e.kind === 'parry' &&
      !info.proc &&
      !info.breaks &&
      !counter &&
      info.kind === 'bat' &&
      !e.parried &&
      this.targetable(e) &&
      (p.x - e.x) * e.dir > 0
    ) {
      // The sentry can catch the first early jab only. A throw, air
      // attack, charge, flank or last-instant counter cuts straight through.
      e.parried = true
      this.addFx({
        type: 'spark',
        x: e.x + e.dir * 16,
        y: e.y,
        z: 38,
        dir: e.dir,
        size: 14,
        life: 0.23,
        color: '#ffcf3f',
      })
      this.hitstop = Math.max(4, this.hitstop)
      this.sfx('clank')
      this.pop(e.x, e.y - 61, 'PARRY', '#ffd45a')
      return true
    }
    if (this.targetable(e)) {
      if (!counter && substitute(this, e, info)) return true
      if (e.type === 'onggi') info = crackPot(this, e, info)
      if (
        e.type === 'saja' &&
        e.st === 'act' &&
        e.kind === 'lion' &&
        e.z > 10 &&
        (info.atk?.rise || info.kind === 'charge' || info.kind === 'reflect')
      ) {
        // Catch the leaping mask with an uppercut to turn the dance.
        info = { ...info, breaks: true, dmg: Math.max(info.dmg, e.max * 1.65) }
        e.freed = true
      }
    }
    const tipPot = e.st === 'tell' && e.kind === 'broth' && !info.proc
    const disarm = e.st === 'tell' && e.kind === 'case' && !e.unpacked && !info.proc
    if (counter)
      info = { ...info, counter: true, crit: true, breaks: true, hs: 8, launch: info.launch || [220, 185] }
    if (e.type === 'rider' && (info.breaks || info.launch || info.kind === 'fly')) {
      info = { ...info, dmg: Math.max(info.dmg, e.max * 1.6) }
    }
    const landed = super.hit(e, info)
    if (!landed) return false
    if (e.standard && e.st === 'air') seize(this, e, info)
    if (tipPot && (e.dead || e.st !== 'tell')) spill(this, e, true)
    looseChange(this, e, info)
    if (disarm && e.st !== 'tell') {
      e.unpacked = true
      this.drop(e.x, e.y, 'coins')
    }
    if (counter && e.type === 'tokenimp') {
      for (let i = -1; i <= 1; i++) this.drop(e.x + i * 8, e.y, 'coins')
    }
    if (counter) {
      this.run.count('counters')
      this.pop(p.x, p.y - 81, 'COUNTER', '#7ef6f2', { prio: 2 })
      p.inv = Math.max(p.inv, 0.18)
      this.spirit(12)
      this.sfx('just')
    }
    if (
      counter ||
      info.kind === 'throw' ||
      (info.kind === 'charge' && info.crit) ||
      (info.kind === 'air' && info.spike)
    )
      this.recover()
    return true
  }
  kill(e, info) {
    if (e.dead) return
    const b = this.belt
    if (e.type === 'goldbag') {
      this.drop(e.x, e.y, 'toad')
      this.drop(e.x, e.y, 'soda')
    } else {
      b.count++
      // Each knockout frees ground, even when the current squad is
      // still alive. The siege is the one fixed line in the street.
      const r = this.room
      if (!this.arena && r.event !== 'siege' && !b.open) {
        const part = Math.min(0.96, (1.65 + b.count) / (r.cost + 2))
        if (r.path) openGround(this, r.waves.length * part)
        else b.gate = Math.max(b.gate, r.at + (r.end - r.at) * part)
      }
    }
    if (e.type === 'saja' && (e.freed || info.counter || info.kind === 'throw') && !info.guardian) {
      const dir = this.player.dir
      summon(this, 'lion', this.player.x - dir * 30, this.player.y, dir)
      this.run.count('lions')
    }
    dismount(this, e)
    super.kill(e, info)
    if (e.standard) seize(this, e, info)
    if (b.loot && (e.bounty || (!this.room.leader && b.count >= 8))) this.fieldDrop(e.x, e.y)
  }
  drop(x, y, kind, meal) {
    super.drop(x, y, kind, meal)
    if (kind === 'coins') return
    // Toss a prize clear of the defeated body. The second prize fans
    // in the opposite direction. Collection stays possible on the run.
    const k = this.pickups.at(-1)
    const near = this.pickups.find(
      (a) => a !== k && a.kind !== 'coins' && a.t < 0.4 && Math.abs(a.x - x) < 30
    )
    const dir = x > this.right - 40 ? -1 : x < this.left + 40 ? 1 : near ? -Math.sign(near.vx) || 1 : 1
    k.vx = dir * 72
    k.vz = 236
    k.z = 19
    k.y = clamp(y + 6, this.floor[0], this.floor[1] - 2)
    k.catchAt = 0.48
  }
  fieldDrop(x, y) {
    this.drop(clamp(x, this.left, this.right), y, 'seal')
    this.pickups.at(-1).loot = this.belt.loot
    this.belt.loot = null
  }
  takeFieldItem(k) {
    return fieldItem(this, k)
  }
  spendCoins() {
    const fee = this.run.gate >= 2 ? 150 : 120
    // Field supplies replace the shop. Keep a purse for the next
    // injury when the player is already topped up.
    const p = this.player
    if (this.run.coins >= fee && !p.dying && p.hp > 0 && this.b.maxHp - p.hp >= 12) {
      this.run.coins -= fee
      this.heal(12)
      this.sfx('heal')
      this.belt.coinAt = this.time
    }
  }
}
