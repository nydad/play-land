// A district is ONE World. Everything, including a thrown body or a lit fuse,
// keeps its world co-ordinates while the camera rolls into the following pack.
import { inviteThief, footfall } from './yagwang.js'
import { setJar } from './fortune.js'
import { feedBall, stepBall } from './ball.js'
import {
  beforeFork,
  unveilFork,
  firstFork,
  signDistance,
  forkReady,
  placeSigns,
  chooseRoad,
  roadPrize,
  goldTarget,
  huntStep,
  winGold,
} from './fork.js'
import {
  streetScore,
  bend,
  arrange,
  dressAlley,
  nightPlans,
  nightRoads,
  shaped,
  canRaid,
  REST_WIDTH,
} from './night.js'
import { seize, pressing, postLimit } from './breakthrough.js'
import { substitute, crackPot, summon } from './folk.js'
import { eastEdge, openGround } from './path.js'
import { festivalHit } from './daljip.js'
import { setField, stepField, placeFlight } from './ballpark.js'
import { encounter, highRoad } from '../data/encounters.js'
import { road } from '../data/paths.js'
import { passage } from '../data/passages.js'
import { enterPass, followPass, STREET_Y, MIDDLE, streetFloor } from './passage.js'
import { stepDrive } from './drive.js'
import { spill } from './crew.js'
import { setCounter, COUNTER_SET, OPENER, OPEN_HIT } from './marks.js'
import { World, LEFT } from './world.js'
import { VW, Rng, clamp } from '../core/util.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES, AFFIXES } from '../data/enemies.js'
import { CAST, ROUTES } from '../data/route.js'
import { ALLEYS } from '../data/night.js'
import { rankRoom } from './arcade.js'
import { rulesFor, TAPE } from './boss.js'
import { startEvent, waveEvent, finishEvent, looseChange, streetEventStep } from './street-events.js'
import { fetchStrays } from './stray.js'
import { dropSeal, fieldItem, passSeal, roadStep, selectLoot } from './street-loot.js'
import { setPieceLine } from './teach.js'
import { charmHit, sendOff } from './loaded.js'

// seconds after a district's FIGHT in which every spawn walks in from ahead (nextWave)
const WALK_IN = 1
const DIST = { pursuit: 790, charge: 1020, raid: 517, hold: 540, duel: 648, mid: 678 }
const RANGED = new Set([
  'yeon',
  'mackerel',
  'gungsu',
  'dokbi',
  'jeoseung',
  'blossom',
  'razorfan',
  'stoker',
  'mudang',
])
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

export function makeStreet(run, flat = false, winding = !flat, edition = 7) {
  const { stage, seed, gate } = run
  const st = STAGES[stage]
  const night = winding && edition === 7 && shaped(run) ? nightPlans(seed)[stage] : null
  const score = winding && edition === 7 && !night ? streetScore(run) : null
  const parts = night ? night.slots : ROUTES[stage].map((_, row) => ({ row }))
  // A landing keeps its own first and last step even when the night
  // only walks part of it.
  const arch = parts.map((q) => (flat ? null : (passage(stage, q.row)?.arch ?? null)))
  const roads = night ? nightRoads(run, night) : null
  let x = 0,
    y = STREET_Y,
    trail = 0
  const blocks = parts.map((slot, index) => {
    const row = slot.row
    const part = ROUTES[stage][row]
    const { name, plate, fixture } = part
    const role = night ? slot.role : null
    const beat = role === 'last' ? 'hold' : role === 'rest' ? 'charge' : part.beat
    const leader = night ? slot.leader || null : part.leader
    const event = night ? slot.event || null : part.event
    const plan = night
      ? slot
      : score
        ? score[index]
        : winding && edition === 6
          ? encounter(stage, index)
          : null
    // Draw the landmark's original entry rolls first. Otherwise changing
    // the reserves can alter even the positions of the first two actors.
    const scorecard = score && plan.field ? encounter(stage, index) : plan
    const formation = night
      ? slot.groups
      : (scorecard ? scorecard.groups.join(' ') : winding ? part.formation : part.full)
          .split(' ')
          .map((g) => Array.from(g, (c) => ({ c: c.toLowerCase(), rear: c !== c.toLowerCase() })))
    const mod = event === 'siege' || event === 'blackout' ? event : null
    const rng = new Rng((seed ^ (stage * 104729 + row * 1299709 + 3)) >>> 0)
    const opener = stage === 0 && row === 0
    const at = x,
      y0 = y,
      travel = trail
    const pass = flat ? null : passage(stage, row)
    if (pass && night) {
      let first = index,
        last = index
      while (first > 0 && arch[first - 1] === pass.arch) first--
      while (last + 1 < parts.length && arch[last + 1] === pass.arch) last++
      pass.first = first
      pass.last = last
    }
    const uphill = plan && stage === 0 && row === 1
    const path = night
      ? roads[index]
      : winding && !flat
        ? road(stage, row, uphill ? highRoad : undefined)
        : null
    if (score) bend(run, index, path, pass, plan.field)
    if (path) {
      x += path.width
      y += path.dir * path.height
      if (pass) {
        pass.dir = path.dir
        pass.length = path.height
      }
    } else if (pass) y += pass.dir * pass.length
    else if (role === 'rest') x += REST_WIDTH
    else x += event === 'siege' ? 287 : Math.round(DIST[beat] * (winding && event !== 'roadblock' ? 0.73 : 1))
    trail += x - at + Math.abs(y - y0)
    const waves = formation.map((group, i, all) => {
      const close = i === all.length - 1
      const lanes = rng.shuffle([0, 2, 1, 3])
      const list = group.map(({ c: code, rear }, j) => {
        const type = CAST[code] || code
        if (opener && !i) return { type, side: 'R', slot: j }
        const lane = lanes[j % lanes.length]
        let side = rear
          ? 'L'
          : j > 0 && ROOF.has(type) && rng.chance(beat === 'raid' ? 0.46 : 0.09)
            ? 'T'
            : j > 0 && type !== 'byeolgam' && rng.chance(beat === 'raid' ? 0.32 : 0.12)
              ? 'B'
              : 'R'
        // The vanguard walks against the flow of the stairs. The wings
        // still flank from both sides or drop in from the rafters.
        if (pass && !rear && type !== 'byeolgam' && (j === 0 || (j === 2 && i % 2))) side = 'B'
        // The crowd at the door pours in faster than any squad on the way.
        const delay =
          (j * (beat === 'pursuit' ? 0.47 : beat === 'charge' ? 0.4 : winding && !opener ? 0.25 : 0.29) +
            (rear ? 0.22 : 0) +
            (j >= 4 ? 0.32 : 0)) *
          (role === 'last' ? 0.7 : 1)
        const calm = role === 'rest'
        // The last squads at the door each bring a marked one.
        const door = role === 'last' && i >= all.length - 3 && j === 0
        const elite =
          door || (!calm && !leader && !opener && close && j === 0 && (gate >= 6 || index % 3 === 1))
        const affix =
          !calm &&
          !opener &&
          // A drawn street is shorter, so from the second district on more of its foes carry a mark.
          (elite ||
            rng.chance(
              (night && stage ? 0.03 + stage * 0.02 : 0.025 + stage * 0.014) + (gate >= 6 ? 0.07 : 0)
            ))
            ? [rng.pick(AFFIX)]
            : []
        // A drawn night picks its raiders once the whole block is in.
        const raid =
          !night &&
          event === 'siege' &&
          (i + j) % 2 === 0 &&
          ['talgwi', 'saseul', 'redmask', 'bigmask', 'wolf', 'guard'].includes(type)
        const member = { type, side, lane, delay, affix, elite, raid }
        if (plan) {
          if (opener && i === 1) {
            // A doll, a polearm and a bow: three positions, two lines.
            // Give the archer time to draw before the formation collapses.
            Object.assign(member, { side: 'R', lane: [2, 2, 0][j], delay: [0, 0.24, 0.35][j], screen: j })
          } else if (plan.field && !i && !j) {
            Object.assign(member, { side: 'R', screen: 0 })
          } else if (group.length > 4 && !rear) {
            // A group bursts out in pairs instead of forming a queue.
            member.delay = Math.floor(j / 2) * 0.41 + (j % 2) * 0.12
          }
        }
        return member
      })
      if (score && plan.field && i > 0) {
        for (const [j, c] of Array.from(plan.groups[i]).entries()) list[j].type = CAST[c.toLowerCase()]
      }
      if (score || night) arrange(plan, list, i, opener)
      if ((plan?.front ? i === 0 : close) && leader)
        list.unshift({ type: leader, elite: true, bounty: true, side: 'R', delay: 0 })
      // Later in a district the next squad comes in before the last one
      // thins out, so the street fills up on the way to the door.
      const next =
        role === 'last'
          ? plan.limit - 1
          : night && group.length >= 3 && !plan.run && !leader
            ? Math.min(plan.limit - 2, 2 + Math.round(3.5 * plan.k))
            : plan?.run
              ? Math.min(plan.limit - 1, group.length < 3 ? 1 : 4)
              : leader && !plan?.front && i === all.length - 2
                ? 1
                : opener && !i
                  ? 1
                  : !plan
                    ? 2
                    : group.length < 3
                      ? 1
                      : group.length >= 6
                        ? 3
                        : 2
      return { list, next }
    })
    if (night && event === 'siege') {
      // Every other fighter goes for the stall: at least three, at most four.
      const able = waves.flatMap((w) => w.list).filter((q) => !q.bounty && canRaid(q.type))
      const pick = able.filter((_, j) => j % 2 === 0).slice(0, 4)
      for (const q of able) if (pick.length < 3 && !pick.includes(q)) pick.push(q)
      for (const q of pick) q.raid = true
    }
    // Props are placed in the same view as their pack. A fixture has its
    // own timer; it never buys a round of forced invincibility or a screen.
    const cost = formation.reduce((n, g) => n + g.length, 0)
    return {
      kind: 'fight',
      index,
      row,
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
      par:
        role === 'rest'
          ? 12
          : winding
            ? 5 + waves.length * (6 + stage * 0.7) + (leader ? 11 : 0)
            : (leader ? 44 : 32) + stage * 3,
      cost,
      gims: [pass ? null : fixture],
      limit: plan?.limit ?? (opener ? 5 : beat === 'raid' || beat === 'hold' ? 7 : 6),
      moving: !!plan?.run,
      field: plan?.field,
      alley: night ? index === night.alley : index === ALLEYS[stage].at,
      rest: role === 'rest',
      crowd: role === 'last',
    }
  })
  if (score || night) for (const block of blocks) dressAlley(run, block)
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
    row: null,
    rule: rng.pick(rulesFor(st.boss)),
    waves: [{ list: [{ type: st.boss, side: 'R' }] }],
  })
  return blocks
}

// Between the last squad and the crowd at the door: nobody to fight, only the coin runner to
// chase. The street says so once it is there to be seen.
function stepPurse(w) {
  // knocked down and run past, it is left on the street, not towed along by the edge of the view
  for (const e of w.enemies)
    if (e.chase && !e.dead && !e.gone && e.st !== 'grabbed' && e.x < w.left) {
      e.gone = true
      w.addFx({ type: 'puff', x: e.x, y: e.y, z: 25, life: 0.3, color: '#ffe14d' })
    }
  if (w.belt.purse) return
  if (!w.enemies.some((e) => e.type === 'goldbag' && e.st === 'move' && w.onScreen(e.x, -8))) return
  w.belt.purse = true
  setPieceLine(w, 'courier', { text: '외눈깨비를 쫓아라', color: '#ffcf3f', t: w.time })
  w.sfx('coin')
}

export class StreetWorld extends World {
  constructor(run) {
    const blocks = makeStreet(run)
    super(run, blocks[0])
    this.blocks = blocks
    this.belt = {
      edition: 7,
      wide: true,
      bends: true,
      winding: true,
      startKills: run.kills,
      index: 0,
      gate: 0,
      checkpoint: 0,
      started: 0,
      firstFrame: 0,
      cleared: 0,
      // the two treasures before the boss; a street saved before them has no such flag
      pairs: true,
    }
    this.cap.melee += 1
    this.left = LEFT
    this.right = VW - LEFT
    this.floor = streetFloor(this.cam.y)
    this.player.y = this.cam.y + MIDDLE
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
        k.x = this.cam.x + Math.round(83 + (k.x - 60) * 0.8)
        if (!k.gim && this.room.beat === 'raid') k.kind = 'drum'
      }
    if (this.landmark) {
      const a = this.landmark
      // Keep the run-up clear of explosives. A misdirected opening
      // jab must not light a fuse underneath a player drawing the bat.
      this.props = this.props.filter(
        (k) =>
          (Math.abs(k.x - a.x) > a.width + 26 || Math.abs(k.y - a.y) > a.depth + 9) &&
          (k.kind !== 'drum' || Math.abs(k.y - this.player.y) > 36)
      )
      if (a.kind === 'cart') this.props = this.props.filter((k) => k.y > this.floor[0] + 63)
    }
    setJar(this)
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
    const selected = index === b.index + 1 && chooseRoad(this)
    if (selected) this.blocks = makeStreet(this.run)
    this.run.pos = b.index = index
    const room = (this.room = this.blocks[index])
    this.plate = room.plate
    this.arena = room.kind === 'boss'
    b.bypass = b.rushing = false
    b.driveWave = -1
    this.wave = -1
    this.gimArea = -1
    this.area = 0
    this.foe = null
    this.target = null
    enterPass(this)
    startEvent(this)
    setField(this)
    this.setupProps()
    if (selected) roadPrize(this)
    if (b.edition >= 7) inviteThief(this)
    b.purse = false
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
      this.player.relay = null
      if (b.orb) b.orb = null
      this.bossStart = this.time
      this.run.homers += this.stats.homer
      this.run.perfects += this.stats.perfect
      for (const k in this.stats) this.stats[k] = 0
      this.stats.noHit = true
      this.bossLeft = false
      this.sfx('warn')
      b.warning = TAPE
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
    const motion = r.beat === 'charge' || r.beat === 'pursuit'
    const progress = (this.wave + 1) / r.waves.length
    if (r.path) openGround(this, this.wave + 1)
    else {
      b.gate = Math.max(b.gate, r.at + (r.end - r.at) * progress * (motion ? 0.92 : b.winding ? 0.79 : 0.66))
      if (r.pass) b.rise = Math.max(b.rise, r.pass.length * progress)
    }
    if (r.event === 'siege') b.gate = r.at + 100 * progress
    // A district's first squad walks in from ahead, without the sprint, so a batter standing at
    // FIGHT has a second of room. S1's opener keeps its own lesson.
    if (!b.index && !this.wave && !r.opener) b.walkIn = this.time + WALK_IN
    waveEvent(this)
    if (r.opener && b.edition >= 6 && this.wave === 1)
      setPieceLine(this, 'doll', { text: '제웅을 쳐서 궁수에게', color: '#ffe688', t: this.time, life: 2.7 })
    this.run.streetProgress = b.index + this.wave / r.waves.length
  }
  spawn(q) {
    const st = this.room
    const walkIn = this.time < this.belt.walkIn
    if (walkIn) q = { ...q, side: 'R', screen: null }
    if (q.lane != null) q.y = this.floor[0] + 8 + q.lane * 23 + this.rng.range(-2, 2)
    const e = super.spawn(q)
    if (q.gold) goldTarget(this, e)
    if (q.standard) e.standard = q.standard
    if (q.screen != null) {
      const back = this.floor[0]
      const line =
        this.landmark && !st.opener
          ? this.landmark.kind === 'river'
            ? back + 36
            : this.landmark.y
          : back + 55
      e.y = clamp(q.screen === 2 ? back + 12 : line, back + 5, this.floor[1] - 5)
      if (q.screen === 0 && this.landmark && !st.opener && this.landmark.kind !== 'stones') {
        // If there is a clear run-up, the first ghost steps out in
        // front of the prop instead of walking behind it.
        const cart = this.landmark.kind === 'cart'
        const spot = cart
          ? Math.min(this.landmark.x - 59, Math.max(this.landmark.x - 90, this.player.x + 61))
          : this.landmark.x - 82
        if (spot > this.player.x + 43 && spot < this.right) {
          e.x = spot
          e.door = cart ? 0.29 : 0.42
          // A full draw is available on approach, even to the slower sluggers.
          if (cart) e.cd = Math.max(e.cd, 1.57)
          e.doorDir = 1
          e.y = cart && e.type === 'jeung' ? back + 20 : Math.max(back - 5, e.y - 14)
          if (cart && e.type === 'jeung') {
            e.escortUntil = this.time + 1.18
            e.escortY = back + 41
          }
        }
      } else if (st.opener) {
        // The straw shield screens a spear. The bow draws on the rear
        // terrace once, then steps down and pursues on its usual AI.
        e.rank = q.screen
        e.rankUntil = this.time + [2.3, 2.55, 1.65][q.screen]
        if (q.screen === 2) e.cd = 0
      }
    }
    if (q.side === 'B' && st.pass) {
      e.doorDir = -st.pass.dir
      e.y = this.floor[st.pass.dir === 1 ? 1 : 0]
      // March down a free column. Avoid a doorway directly on the
      // slugger or the other half of a two-column vanguard.
      const slots = [0.16, 0.38, 0.62, 0.84].map((x) => this.cam.x + VW * x)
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
      // Sprint to the action from the wider frame. At striking distance
      // everyone uses their own movement and normal telegraph again.
      if (!e.approach && !e.bounty && !walkIn) e.arriving = true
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
    const free = b.winding && (this.phase === 'go' || b.rushing || b.bypass)
    const lead = VW * (free ? 0.31 : this.phase === 'go' ? 0.36 : 0.47)
    const gap = p.x - c.x
    let limit = Math.min(eastEdge(this), postLimit(this))
    if (beforeFork(this)) {
      // Leave one stride for a player outrunning the squad. No signs
      // during a locked fight. The last two pursuers can still join in.
      if (free) {
        if (this.room.end - c.x < signDistance(this)) unveilFork(this)
      } else limit = Math.min(limit, this.room.end - signDistance(this) + 68)
    }
    const spare = Math.max(0, limit - c.x)
    const ready =
      !this.arena &&
      this.phase === 'fight' &&
      !p.dying &&
      !['hurt', 'knock', 'down', 'dead', 'clinch'].includes(p.st)
    const front = p.dir > 0 && p.inp?.x >= 0
    const dash = this.play?.until > this.time
    const chasing = this.room.beat === 'charge' || this.room.beat === 'pursuit'
    const room = ready ? Math.min(spare, gap - VW * (front ? 0.247 : 0.39)) : 0
    const target = clamp(gap - lead, 0, spare)
    const pace = free ? (b.fork && firstFork(this) ? 175 : 215) : 188
    const catchup = target < 1.5 ? target : Math.min(target, dt * pace, target * dt * (free ? 8 : 4.75))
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
    placeSigns(this)
    if (this.drive) stepDrive(this, dt)
    streetEventStep(this, dt)
    if (this.landmark) stepField(this, dt)
    if (b.hunt) huntStep(this)
    if (b.footfall) footfall(this)
    if (this.room.rest) stepPurse(this)
    stepBall(this, dt)
    if (b.nextReceipt && (!b.receipt || this.time - b.receipt.t >= 1.45)) {
      b.receipt = { ...b.nextReceipt, t: this.time }
      b.nextReceipt = null
    }
    this.props = this.props.filter((k) => k.x >= c.x - 45 || k.fly)
    // A stationary item has to remain within pickup distance while visible.
    // Leave abandoned equipment behind instead of towing it along with us.
    this.items = this.items.filter(
      (k) =>
        k.fly ||
        k.lit != null ||
        (k.x >= this.left - 7 && k.y >= this.floor[0] - 8 && k.y <= this.floor[1] + 8)
    )
    // A steaming meal can leave the walkable lane long before its
    // sprite leaves the screen. Use the same rule around a bend, even
    // for a drop that was still in flight when the camera stopped.
    roadStep(this)
    for (const k of this.pickups)
      if (k.x < this.left - 8 || k.y < this.floor[0] - 1 || k.y > this.floor[1] + 1) {
        // Keep a meal reachable while it is fresh, or at critical HP.
        // Abandoned meals farther back do not trail the whole district.
        if (k.meal != null && k.t > 3 && p.hp > this.b.maxHp * 0.25 && !k.magnet && Math.abs(k.x - p.x) > 97)
          k.gone = true
        else k.magnet = true
      }
    if (b.warning > 0) b.warning -= dt
    if (this.arena && this.boss)
      this.run.streetProgress = Math.max(this.run.streetProgress, b.index + 1 - this.boss.hp / this.boss.max)
    if (this.run.coins >= this.run.toll && this.player.hp < this.b.maxHp && !p.dying) this.spendCoins()
  }
  finishBlock(carry = false) {
    const b = this.belt,
      run = this.run,
      stats = {}
    for (const k in this.stats) stats[k] = this.stats[k] - (b.startStats[k] || 0)
    stats.noHit = !stats.hurt
    // A quiet stretch is not a fight and earns no grade.
    if (!this.room.rest) {
      const { rank, bonus } = rankRoom({ stats, b: this.b, room: this.room, time: this.time - b.started })
      run.ranks.push(rank)
      if (rank === 'S' && this.stage >= 3) run.tick('srank', 'srank')
      this.score(bonus, true)
    }
    if (this.room.leader) run.eliteWins++
    finishEvent(this)
    run.roomsCleared++
    b.cleared++
    b.open = true
    b.gate = this.room.end
    if (this.room.path) b.rise = this.room.path.height
    else if (this.room.pass) b.rise = this.room.pass.length
    if (this.b.has.has('bento') && b.index % 2 === 1) this.heal(6)
    // Keep equipment, money and nearby dishes on the run. Distant
    // meals remain where they landed for a player who turns back.
    for (const k of this.pickups)
      if (
        !k.pair &&
        k.road == null &&
        (k.meal == null || Math.hypot(k.x - this.player.x, k.y - this.player.y) < 84)
      )
        k.magnet = true
    // the pair before a boss waits up the road (street-loot.js roadStep)
    if (b.loot && !b.loot.road) this.fieldDrop(this.player.x + 38, this.player.y)
    if (!carry && !(this.player.relay?.until > this.time)) this.endCombo()
    this.phase = 'go'
    this.phaseT = 0
  }
  atExit() {
    const r = this.room,
      c = this.cam
    if (c.x < r.end - 0.5 || Math.abs(c.y - r.y1) > 0.5) return false
    if (!forkReady(this)) return false
    c.x = r.end
    c.y = r.y1
    return true
  }
  director(dt) {
    const p = this.player,
      b = this.belt,
      r = this.room
    if (this.phase === 'fight') fetchStrays(this, dt)
    if (this.phase === 'intro' || this.arena) return super.director(dt)
    if (p.dying || p.hp <= 0) return
    if (this.phase === 'go') {
      // A new pack runs in as the road comes into view; no edge trigger,
      // walk script, camera reset, pause, score tally or screen cut.
      if (this.atExit()) {
        if (this.enemies.some(isLive)) this.run.count('pursuits')
        this.enterBlock(b.index + 1)
      }
      return
    }
    let live = this.enemies.filter(isLive)
    // Nobody follows the batter into the quiet stretch before the door.
    const calm = this.blocks[b.index + 1]?.rest
    if (
      b.bypass &&
      !r.leader &&
      !live.some((e) => e.bounty) &&
      (!live.length || (b.index < this.blocks.length - 2 && !calm))
    ) {
      // The player cut off the reserve, not the enemies already present.
      // Finish the crossing at speed with those survivors still in play.
      this.finishBlock(live.length > 0)
      return
    }
    // Keep a boss entrance free of stragglers even after a shortcut.
    if (b.bypass) return
    // a loaded ghost is as good as gone: the next one walks in while it stands there
    const up = live.filter((e) => !e.loaded).length
    let places = r.limit - up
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
    const hitRun = b.driveWave === this.wave && !r.leader && r.event !== 'siege'
    const quick = pressing(this) || hitRun
    const roadOpen = this.trial?.won || quick
    const ceiling = r.waves[this.wave].next
    if (!last && up <= (quick ? r.limit - 1 : roadOpen && ceiling > 1 ? 3 : ceiling)) this.nextWave()
    if (last && !live.length) this.finishBlock()
    // Keep the exit open once its arrow lights. A wheel can expire
    // mid-run and a summoner can add a pursuer after the sprint starts.
    // The named-opponent and arena gates still have priority.
    else if (
      last &&
      (b.rushing || live.length <= (roadOpen ? 4 : r.moving ? 3 : 2)) &&
      !r.leader &&
      r.event !== 'siege' &&
      b.index < this.blocks.length - 2 &&
      !calm &&
      !live.some((e) => e.bounty)
    ) {
      b.gate = r.end
      if (r.path) b.rise = r.path.height
      // Do not point through a barricade. It can still be smashed
      // while fighting, or walked past after the last pursuer falls.
      if ((r.moving || roadOpen) && postLimit(this) >= r.end) b.rushing = true
      if (this.atExit()) {
        this.finishBlock(true)
        this.run.count('pursuits')
        this.enterBlock(b.index + 1)
      }
    }
  }
  // A clean counter recovers only the amber section of this last blow.
  // Taking another hit replaces that section, never stockpiles it. `share`: a clean opener wins
  // back part of it and leaves the rest standing.
  recover(share = 1) {
    const p = this.player
    if (!(p.claim > 0 && p.claimUntil > this.time) || p.dying || p.hp <= 0) return
    const n = Math.min(Math.round(p.claim * share), this.b.maxHp - p.hp)
    p.claim = share < 1 ? Math.max(0, p.claim - n) : 0
    if (n <= 0) return
    p.hp += n
    this.run.count('rallies')
    if (this.run.settings?.numbers !== false) this.pop(p.x, p.y - 65, '+' + n, '#72ffc4')
    this.addFx({ type: 'ring', x: p.x, y: p.y, z: 30, r: 27, life: 0.32, color: '#71ff9f' })
    this.sfx('heal')
  }
  hit(e, info) {
    if (e.loaded && this.targetable(e)) {
      if (charmHit(info)) return false
      if (!info.recoil) info = sendOff(this, e, info)
    }
    const p = this.player
    // a swing begun on the flash, from a set stance (marks.js setCounter)
    const counter =
      !info.proc &&
      (info.kind === 'bat' || info.kind === 'air' || info.kind === 'charge') &&
      e.st === 'tell' &&
      e.tell >= 0.19 &&
      (e.x - p.x) * p.dir > 0 &&
      e.dir !== p.dir &&
      setCounter(p, this.time, e.tell - e.t)
    if (
      e.st === 'tell' &&
      e.kind === 'parry' &&
      !info.proc &&
      !info.breaks &&
      !counter &&
      info.kind === 'bat' &&
      !info.precise &&
      this.targetable(e) &&
      (p.x - e.x) * e.dir > 0
    ) {
      // Hold the front until the blade flashes. An accent, a flank,
      // a launch that breaks armour or a last-beat reversal still wins.
      // Keep the swing in the combo. No clean contact or damage effects.
      info.blocked = true
      // the bat bounces off and she stands set for the riposte's flash (marks.js setCounter)
      p.parryBack = true
      p.calmSince = p.stillSince = this.time - COUNTER_SET
      const first = !e.parried
      e.parried = true
      if (first) {
        this.run.count('parried')
        // A caught swing turns into a short riposte on the same line.
        e.tell = Math.min(e.tell, e.t + 0.39)
        if (e.aim) e.aim.life = e.aim.t + e.tell - e.t
      }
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
      if (first) this.pop(e.x, e.y - 61, 'PARRY', '#c9ced8')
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
    // a spike rallies on a body already in the air, pressed on the beat (rally.js onBeat)
    const juggled = info.spike && info.precise && e.st === 'air'
    const opener =
      !counter &&
      info.kind === 'bat' &&
      !info.proc &&
      !e.def.boss &&
      !p.hitSet?.size &&
      (p.setFor ?? 0) >= COUNTER_SET
    if (opener) info = { ...info, dmg: info.dmg * OPEN_HIT }
    const tipPot = e.st === 'tell' && e.kind === 'broth' && !info.proc
    const disarm = e.st === 'tell' && e.kind === 'case' && !e.unpacked && !info.proc
    // It hits twice as hard and sends the body down the lane as a line drive.
    if (counter)
      info = {
        ...info,
        counter: true,
        crit: true,
        breaks: true,
        hs: 8,
        dmg: info.dmg * 2,
        launch: info.launch ? [Math.max(300, info.launch[0]), info.launch[1]] : [300, 190],
      }
    if (e.def.daljip && this.targetable(e)) info = festivalHit(this, e, info)
    const landed = super.hit(e, info)
    if (!landed) return false
    if (this.belt.hunt?.target === e && (e.dead || info.goldBall || info.coinBack)) {
      if (info.coinBack) this.run.count('coinBacks')
      if (info.goldBall) this.run.count('goldBacks')
      winGold(this)
    }
    if (!info.proc) feedBall(this, info)
    if (e.fly) placeFlight(this, e, info)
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
      this.score(400, true)
      this.pop(p.x, p.y - 81, 'COUNTER', '#ffe14d', { prio: 2 })
      p.inv = Math.max(p.inv, 0.18)
      this.spirit(12)
      this.sfx('counter')
    }
    if (
      counter ||
      info.kind === 'throw' ||
      (info.returned && info.goldBall) ||
      (info.kind === 'charge' && info.crit) ||
      (info.kind === 'air' && juggled)
    )
      this.recover()
    else if (opener) this.recover(OPENER)
    return true
  }
  kill(e, info) {
    if (e.dead) return
    const b = this.belt
    if (e.type === 'goldbag') {
      this.drop(e.x, e.y, 'toad')
      // On the quiet stretch before the door the purse pays in coin.
      this.drop(e.x, e.y, this.room.rest ? 'coins' : 'soda')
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
    dropSeal(this, x, y)
  }
  updatePickups(dt) {
    for (const k of this.pickups) if (k.pair || k.road != null) passSeal(this, k)
    super.updatePickups(dt)
  }
  takeFieldItem(k) {
    return fieldItem(this, k)
  }
  spendCoins() {
    const fee = this.run.toll
    // Field supplies replace the shop. Keep a purse for the next
    // injury when the player is already topped up.
    const p = this.player
    if (this.run.coins >= fee && !p.dying && p.hp > 0 && this.b.maxHp - p.hp >= 12) {
      this.run.coins -= fee
      this.run.tolls = (this.run.tolls || 0) + 1
      this.heal(12)
      // the price, beside the points it bought: it climbs (Run.toll)
      this.pop(p.x, p.y - 82, '-' + fee, '#ffcf3f', { coin: true })
      this.sfx('heal')
      this.belt.coinAt = this.time
      this.belt.coinFee = fee
    }
  }
}
