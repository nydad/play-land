import { batJar, stepJar } from './fortune.js'
import { SP_CAP, SP_UNIT } from '../data/spirit.js'
// One room of combat. Pure logic: no DOM, so tests and bots can run it headless.
import { Rng, clamp, W, H, VW, VH, bodyW, bodyH } from '../core/util.js'
import { FLOOR, FLOOR_BOTTOM, STAGES } from '../data/stages.js'
import { serve } from '../data/food.js'
import { startFall } from './knockdown.js'
import { guardUp } from './marks.js'
import { regular, charmHit, batGrow, load, sentPower } from './loaded.js'
import { spreadCrowd } from './crew.js'
import { duelDamage } from './duel.js'
import {
  contactPause,
  crowdPause,
  pauseRank,
  CROWD_WINDOW,
  CROWD_REACH,
  FREEZE_SPAN,
  FREEZE_BUDGET,
  FREEZE_ARENA,
  pressure,
  shed,
} from './contact.js'
import { impactDamage } from './damage.js'
import { makePlayer, updatePlayer, sweetAtRelease } from './player.js'
import { spawnEnemy, updateEnemy, bigBounds } from './enemy.js'
import { updateShots, updateHazards } from './shots.js'
import { clearShots } from './yagwang.js'
import * as procs from './procs.js'
import { updateItems, dropItem } from './items.js'
import { setupGimmick, updateGimmick, strikeGimmick } from './gimmicks.js'
import { bountyReact, bountyDeath } from './bounty.js'
import { comboBank, bankOver, dropCard, takeTreasure, rankRoom } from './arcade.js'
import { setupMod, updateMod, modResult, MOD_PTS, rollStrip, stripDue, doorX } from './mods.js'
import { setupCage, updateCage, derbyTally } from './bonus.js'
import { featById } from '../data/feats.js'

export const DT = 1 / 60
// words that are only ever bookkeeping: the first to go when a third of the screen is busy
const LOW_POPS = new Set(['GUARD', 'BODY SHOT', 'SPIRIT', 'DENIED', 'CLANG', 'STRIKE', 'TILT', '-8'])
const POP_CAP = 3
// and at most this many on the whole screen at once
const POP_TOTAL = 4
// STAGES 1-2: seconds from one shooter's draw before another may draw (takeToken)
const RANGED_GAP = 1.5
// hits nobody swung: a flying body, a thrown thing, a blast or the street itself
const ADRIFT = new Set(['fly', 'item', 'proc'])
export const GRAV = 1150
// GANGSOE's bat knocks lower than the others', SORI's higher (the jabs, core/audio.js knuckle, knock)
const BAT_PITCH = { gangsoe: 0.82, sori: 1.14 }
// a boss's K.O.: frames the blow is held, and seconds of slow motion after it
const BOSS_FREEZE = 20,
  BOSS_SLOW = 1.5
// the walls sit 22 units in from the room's (and an arena's screen) edge: her sprite reaches 25-29
// either side of her feet, so at 12 a third of her stood off the screen
export const LEFT = 22,
  RIGHT = W - 22

export class World {
  constructor(run, room) {
    this.run = run
    this.room = room
    this.b = run.build
    this.rng = new Rng(room.seed >>> 0)
    this.fxr = new Rng((room.seed ^ 0x9e3779b9) >>> 0)
    // a fight room can be two areas: clear the first, GO, walk off the right edge into the second
    this.area = 0
    this.plate = room.plate
    this.floor = [(FLOOR[this.plate] ?? 182) + 6, FLOOR_BOTTOM]
    // walkable bounds: the room, or in a boss room one locked screen so the boss is always in frame
    // the batting cage is one screen too: the machine and the signs never leave the frame
    this.arena = room.kind === 'boss' || room.bonus === 'cage'
    this.left = this.arena ? (W - VW) / 2 + LEFT : LEFT
    this.right = this.arena ? (W + VW) / 2 - LEFT : RIGHT
    this.trans = null
    this.time = 0
    this.hitstop = 0
    this.slow = 0
    this.shake = 0
    this.flash = 0
    this.flashColor = '#ffffff'
    this.enemies = []
    this.shots = []
    this.hazards = []
    this.pickups = []
    this.items = [] // things to pick up and use (items.js)
    this.props = []
    this.fx = []
    this.sounds = []
    this.banner = null // big centre text {text, sub, t, color}
    this.combo = 0
    this.comboT = 0
    this.comboPeak = 0
    this.tokens = { melee: 0, ranged: 0 }
    const gate = run.gate || 0
    this.cap = {
      melee: 2 + (room.stage >= 3 ? 1 : 0) + (gate >= 8 ? 1 : 0),
      ranged: 1 + (room.stage >= 2 ? 1 : 0),
    }
    this.stats = {
      deaths: 0,
      kills: 0,
      hurt: 0,
      perfect: 0,
      reflect: 0,
      drives: 0,
      homer: 0,
      strike: 0,
      damage: 0,
      noHit: true,
    }
    this.phase = 'intro'
    this.phaseT = 0
    this.result = null
    this.wave = -1
    this.queue = []
    this.player = makePlayer(this)
    // every other stage the boss walks in from the left, and she starts on the right facing it
    this.bossLeft = room.kind === 'boss' && room.stage % 2 === 1
    if (this.bossLeft) {
      this.player.x = this.right - (this.player.x - this.left)
      this.player.dir = -1
    }
    this.boss = null
    this.lastBoss = null
    // the camera is part of the sim so enemies can tell whether they are on screen
    this.cam = { x: this.arena ? (W - VW) / 2 : clamp(this.player.x - VW / 2, 0, W - VW), y: H - VH }
    procs.roomStart(this)
    setupMod(this)
    if (room.bonus === 'cage') setupCage(this)
    this.setupProps()
  }
  get stage() {
    return this.room.stage
  }
  get midX() {
    return (this.left + this.right) / 2
  }
  get areas() {
    return this.room.plates?.length || 1
  }
  // One enemy firing several shots on the same beat creates one damage opportunity.
  volley(enemy) {
    if (enemy.volley?.frame !== this.frames || !enemy.volley)
      enemy.volley = { frame: this.frames, hit: false }
    return enemy.volley
  }
  // where shots and big bodies may still be, past the walls: the room, or on LAST CAR (whose room
  // is three screens long) a room's width round the view
  get roomL() {
    return this.strip ? this.cam.x - (W - VW) / 2 : 0
  }
  get roomR() {
    return this.strip ? this.cam.x + VW + (W - VW) / 2 : W
  }
  sfx(name, o) {
    this.sounds.push([name, o])
  }
  say(text, color = '#fff6e0', sub = null, t = 1.4) {
    this.banner = { text, color, sub, t, life: t }
  }
  addFx(f) {
    f.t = 0
    this.fx.push(f)
    return f
  }
  // Floating words. The sim only keeps the list honest; view/world.js lays them out (one rise
  // curve, a ceiling under the HUD, lanes where a new word pushes the older ones up).
  //   - a word said at the player's own x follows her (JUST DODGE, SWEET SPOT, BLOCK...)
  //   - a repeat merges: coin '+N's add up into one, the same word just starts over
  //   - at most POP_CAP words to a third of the view and POP_TOTAL in all; the least important
  //     go first
  pop(x, y, text, color = '#fff6e0', o = {}) {
    const p = this.player
    const at = x === p.x ? 'p' : null
    const sum = /^\+\d+$/.test(text) ? +text.slice(1) : 0
    const prio = o.prio ?? (o.big ? 3 : sum || LOW_POPS.has(text) ? 1 : 2)
    const zone = (q) => Math.floor(((q - this.cam.x) / VW) * 3)
    const live = this.fx.filter((f) => f.type === 'text' && f.t < f.life)
    for (const f of live) {
      const same = f.color === color && (f.text === text || (sum && f.sum))
      if (!same || f.at !== at || (!at && Math.abs(f.x - x) > 60)) continue
      if (sum && f.sum) {
        f.sum += sum
        f.text = '+' + f.sum
      }
      if (o.meal != null) f.meal = o.meal
      f.t = Math.min(f.t, f.life * 0.25)
      return f
    }
    // a full third, then a full screen: the least important (the oldest of them) makes way, or
    // the new word does when everything showing matters more
    const worst = (l) => l.reduce((a, b) => (b.prio < a.prio || (b.prio === a.prio && b.t > a.t) ? b : a))
    const crowd = live.filter((f) => zone(f.x) === zone(x))
    const out = []
    if (crowd.length >= POP_CAP) out.push(worst(crowd))
    if (live.length - out.length >= POP_TOTAL) out.push(worst(live.filter((f) => !out.includes(f))))
    if (out.some((f) => f.prio > prio)) return null
    for (const f of out) f.t = f.life
    return this.addFx({
      type: 'text',
      x,
      y,
      at,
      dy: at ? p.y - y : 0,
      text,
      sum,
      prio,
      color,
      life: o.life || 0.8,
      big: o.big,
      meal: o.meal,
    })
  }
  // screen shake: a kick in the hit direction that rings out, decided here so it is the
  // same on every display and freezes with the game
  kick(dir, amp, frames = 8) {
    if (amp < this.shake) return
    this.shake = amp
    this.shakeDir = dir || 1
    this.shakeLeft = frames
  }
  setupProps() {
    setupGimmick(this)
    if (this.room.kind === 'boss') return this.bossProps()
    if (this.room.kind === 'bonus') return
    const n = this.room.kind === 'elite' ? 1 : this.rng.int(1, 2)
    for (let i = 0; i < n; i++) {
      let x = this.rng.range(90, 390)
      const y = this.rng.range(this.floor[0] + 8, this.floor[1] - 6)
      // crates keep clear of the stage's own fixture
      const g = this.props.find((k) => k.gim && Math.abs(k.x - x) < 44)
      if (g) x = g.x + (g.x < 240 ? 60 : -60)
      this.props.push({ x, y, hp: 1, kind: this.rng.chance(0.5) ? 'box' : 'drum', drop: this.rollDrop() })
    }
    if (this.room.opener && !this.area) {
      // Leave the batting lane free of explosives and automatic pickups.
      this.props.forEach((k, i) => {
        k.x = 158 + i * 78
        k.y = this.floor[0] + 5
      })
      return
    }
    // most areas leave something lying in the first screen
    if (this.rng.chance(0.6)) {
      const x = this.cam.x + this.rng.range(110, VW - 40)
      dropItem(this, x, this.rng.range(this.floor[0] + 10, this.floor[1] - 8), this.stageItem(), {
        z: 0,
        vz: 0,
        vx: 0,
      })
    }
  }
  // A boss arena starts with an oil drum to bat into the boss and something of the stage's on the
  // floor, both on her side of the screen. The boss's own stomps roll more drums in (bossDrum).
  bossProps() {
    const p = this.player
    const s = this.bossLeft ? -1 : 1
    const mid = (this.floor[0] + this.floor[1]) / 2
    this.props.push({
      x: clamp(p.x + s * 96, this.left + 12, this.right - 12),
      y: clamp(mid + this.rng.range(-16, 16), this.floor[0] + 8, this.floor[1] - 6),
      hp: 1,
      kind: 'drum',
      drop: this.rollDrop(),
    })
    const y = this.rng.range(this.floor[0] + 10, this.floor[1] - 8)
    dropItem(this, clamp(p.x + s * 48, this.left + 8, this.right - 8), y, this.stageItem(), {
      z: 0,
      vz: 0,
      vx: 0,
    })
  }
  // A shock ring or a slam from the boss shakes a fresh drum in from her edge of the screen, one
  // each 20 s at most and only when none is standing. A boss with no stomp sends one at its RAGE.
  bossDrum() {
    const b = this.boss
    if (this.room.kind !== 'boss' || !b || b.dead || this.phase !== 'fight') return
    let stomp = false
    for (const h of this.hazards) {
      if (h.drumSeen || h.from !== b) continue
      if (h.kind === 'shock' || (h.kind === 'slam' && h.fired)) stomp = h.drumSeen = true
    }
    if (this.drumPhase != null && b.phase !== this.drumPhase) stomp = true
    this.drumPhase = b.phase
    if (!stomp || this.time - (this.drumAt ?? -99) < 20) return
    if (this.props.some((k) => !k.gone && k.kind === 'drum')) return
    this.drumAt = this.time
    const s = this.player.x < this.midX ? -1 : 1
    const y = clamp(this.player.y + this.rng.range(-10, 10), this.floor[0] + 8, this.floor[1] - 6)
    this.props.push({
      x: s < 0 ? this.left - 16 : this.right + 16,
      y,
      z: 0,
      spin: 0,
      hp: 1,
      kind: 'drum',
      drop: this.rollDrop(),
      rollIn: { vx: -s * 230 },
    })
    this.sfx('roll')
  }
  stageItem() {
    return this.rng.pick(STAGES[this.room.stage]?.items || ['ball'])
  }
  // what a crate or a drum holds; a baseball card one time in sixteen, the gold toad one in fifty
  rollDrop() {
    const r = this.rng.next()
    return r < 0.34
      ? 'rice'
      : r < 0.45
        ? 'chicken'
        : r < 0.59
          ? 'soda'
          : r < 0.74
            ? 'coins'
            : r < 0.92
              ? 'item'
              : r < 0.98
                ? 'card'
                : 'toad'
  }
  // ---------------------------------------------------------------
  step(inp) {
    const p = this.player
    p.feed(inp)
    this.frames = (this.frames || 0) + 1
    // a jar kicked over or a ball still rolling never stops the picture again once a boss is down
    if (this.lastBoss && this.phase === 'clear') this.hitstop = 0
    this.logFreeze()
    this.shakeStep(this.hitstop > 0 ? 0.5 : 1)
    if (this.hitstop > 0) {
      this.hitstop--
      // the flash fades while the picture is held, so a long freeze shows the blow and not the flash
      this.flash = Math.max(0, this.flash - DT * 4)
      return
    }
    const dt = DT
    this.time += dt
    this.phaseT += dt
    if (this.slow > 0) this.slow = Math.max(0, this.slow - dt)
    const edt = this.slow > 0 ? dt * 0.3 : dt
    this.edt = edt
    // A boss's K.O. and her own slow the whole picture, her and the street too. Any other slow
    // motion is only the ghosts': she keeps her speed through it
    const sdt = p.dying || this.lastBoss ? edt : dt

    this.flash = Math.max(0, this.flash - dt * 4)
    if (this.banner) {
      this.banner.t -= dt
      if (this.banner.t <= 0) this.banner = null
    }
    // the chain clock waits while there is nobody left to hit (between waves)
    if (this.comboT > 0 && this.enemies.some((e) => !e.dead && !e.ally && e.st !== 'enter')) {
      this.comboT -= dt
      if (this.comboT <= 0) this.endCombo()
    }
    if (this.trans) return this.stepTrans(dt)
    this.director(dt)
    const px0 = p.x
    updatePlayer(this, p, sdt)
    // which way she moved this frame: a big body she walks into lets her pass (enemy.js bigStep)
    p.walked = p.x - px0
    this.updateCamera(sdt)
    for (const e of this.enemies) updateEnemy(this, e, edt)
    if (this.belt) spreadCrowd(this)
    updateShots(this, edt, sdt)
    updateHazards(this, sdt)
    this.bossDrum()
    this.updatePickups(sdt)
    updateItems(this, sdt)
    updateGimmick(this, sdt)
    updateMod(this, sdt)
    if (this.cage) updateCage(this, sdt)
    this.updateProps(sdt)
    procs.tick(this, sdt)
    for (const f of this.fx) {
      if (f.move && f.from.mv !== f.move) f.t = f.life
      f.t += f.move ? edt : sdt
      if (f.vx) f.x += f.vx * sdt
      if (f.vy) f.y += f.vy * sdt
      if (f.grav) f.vy += f.grav * sdt
    }
    this.fx = this.fx.filter((f) => f.t < f.life)
    this.enemies = this.enemies.filter((e) => !e.gone)
    this.shots = this.shots.filter((s) => !s.gone)
    this.hazards = this.hazards.filter((h) => !h.gone)
    this.pickups = this.pickups.filter((k) => !k.gone)
    this.items = this.items.filter((k) => !k.gone)
    this.props = this.props.filter((k) => !k.gone)
  }
  // the walk into the next area: fade out walking right, swap the plate, fade in, fight
  stepTrans(dt) {
    const tr = this.trans,
      p = this.player
    tr.t += dt
    p.st = 'walk'
    p.z = p.vz = 0
    p.atk = null
    p.dir = 1
    p.vx = p.vy = 0
    p.walk += dt * 9
    p.frame = [1, 2, 3, 2][Math.floor(p.walk) % 4]
    p.x += (tr.swapped ? 70 : 90) * dt
    if (!tr.swapped && tr.t >= 0.3) {
      tr.swapped = true
      this.area++
      this.plate = this.room.plates[this.area]
      this.floor = [(FLOOR[this.plate] ?? 182) + 6, FLOOR_BOTTOM]
      p.x = this.left + 6
      p.y = clamp(p.y, this.floor[0], this.floor[1])
      this.cam.x = 0
      this.enemies = this.enemies.filter((e) => !e.dead && !e.gone)
      this.pickups = []
      this.items = []
      this.hazards = []
      this.shots = []
      this.fx = []
      this.props = []
      this.setupProps()
    }
    this.updateCamera(dt)
    if (tr.t >= 0.62) {
      this.trans = null
      p.st = 'idle'
      p.inv = Math.max(p.inv, 0.5)
      this.phase = 'fight'
      this.phaseT = 0
      this.nextWave()
    }
  }
  shakeStep(rate) {
    if (this.shake <= 0) {
      this.sx = this.sy = 0
      return
    }
    // a shake set directly (not through kick) rings for a length that fits its size
    if (!(this.shakeLeft > 0)) {
      this.shakeLeft = Math.ceil(4 + this.shake)
      this.shakeDir = this.fxr.chance(0.5) ? 1 : -1
    }
    this.shakeT = (this.shakeT || 0) + rate
    if (this.shakeT < 1) return
    this.shakeT -= 1
    this.shakeK = (this.shakeK || 0) + 1
    const flip = this.shakeK % 2 ? 1 : -0.6
    this.sx = (this.shakeDir || 1) * flip * this.shake
    this.sy = (this.fxr.next() - 0.5) * this.shake * 0.5
    this.shakeLeft = (this.shakeLeft ?? 8) - 1
    this.shake = this.shakeLeft > 0 ? this.shake * 0.8 : 0
  }
  // Dead-zone follow: the player can roam the middle of the view without moving it. A live
  // boss pulls the frame toward the midpoint so both stay in shot when they can. The view
  // rises to fit a tall boss under the HUD.
  updateCamera(dt) {
    const p = this.player,
      c = this.cam
    // LAST CAR rolls by itself (sim/mods.js)
    if (this.strip) return rollStrip(this, dt)
    // the height never moves: there is no spare room above the HUD or below the floor
    c.y = H - VH
    if (this.arena) {
      c.x = (W - VW) / 2
      return
    }
    let tx = c.x
    const lo = c.x + VW * 0.36,
      hi = c.x + VW * 0.64
    if (p.x < lo) tx = p.x - VW * 0.36
    else if (p.x > hi) tx = p.x - VW * 0.64
    tx = clamp(tx, 0, W - VW)
    c.x += (tx - c.x) * Math.min(1, dt * 6)
  }
  onScreen(x, m = 0) {
    return x > this.cam.x + m && x < this.cam.x + VW - m
  }
  // ---------- waves ----------
  director(dt) {
    // Resolve a trade (e.g. a stove kills the last enemy and the slugger) before GO or CLEAR.
    if (this.player.dying || this.player.hp <= 0) return
    if (this.phase === 'intro') {
      // On the teaching wave the three runners enter during the FIGHT card.
      // Each crosses the screen edge on the way to a different starting depth.
      if (this.room.opener && this.wave < 0) {
        this.wave = 0
        for (const q of this.room.waves[0].list) this.spawn(q)
      }
      if (this.phaseT > (this.room.introTime ?? 1.1)) {
        this.phase = 'fight'
        this.phaseT = 0
        if (this.wave < 0) this.nextWave()
      }
      return
    }
    if (this.phase === 'fight') {
      if (this.room.timer) {
        this.timer = Math.max(0, this.room.timer - this.phaseT)
        if (this.timer <= 0) {
          this.queue.length = 0
          for (const e of this.enemies) if (!e.dead) e.gone = true
          this.phase = 'clear'
          this.phaseT = 0
          this.onClear()
          return
        }
        // the cage has nobody to fight: the clock is the whole room
        if (this.cage) return
      }
      this.trickle(dt)
      // Stagger reinforcements instead of deleting enemies or stacking a whole
      // second wave on a wall. Horde, scrolling cars and batting games keep their clocks.
      const limit = this.stage >= 3 && !this.strip && !this.room.timer && this.mod !== 'horde' ? 6 : Infinity
      let places = limit - this.enemies.filter((e) => !e.dead && !e.ally).length
      if (places > 0) for (const q of this.queue) q.delay -= dt
      const ready = this.queue.filter((q) => q.delay <= 0)
      for (const q of ready) {
        if (places-- <= 0) break
        this.queue.splice(this.queue.indexOf(q), 1)
        this.spawn(q)
      }
      const alive = this.enemies.filter((e) => !e.dead && !e.ally).length
      const waves = this.room.waves
      const end = this.room.areaEnd?.[this.area] ?? waves.length - 1
      if (!this.queue.length && this.wave < end) {
        const w = waves[this.wave]
        // LAST CAR: a wave a car, when the view gets there
        if (this.strip ? stripDue(this) : alive <= (w.next ?? 1)) this.nextWave()
      } else if (
        !this.queue.length &&
        alive === 0 &&
        this.wave >= end &&
        !(this.strip && this.strip.x < this.strip.end)
      ) {
        if (this.area < this.areas - 1) {
          this.phase = 'go'
          this.phaseT = 0
          for (const k of this.pickups) k.magnet = true
          clearShots(this)
          this.endCombo()
          this.sfx('go')
        } else {
          this.phase = 'clear'
          this.phaseT = 0
          this.onClear()
        }
      }
      return
    }
    if (this.phase === 'go') {
      // walk off the right edge to move on
      if (!this.trans && this.phaseT > 0.4 && this.player.x > this.right - 26 && this.player.st !== 'dead')
        this.trans = { t: 0, swapped: false }
      return
    }
    if (this.phase === 'clear') {
      // vacuum up loose coins and food
      for (const k of this.pickups) k.magnet = true
      if (this.phaseT > (this.room.kind === 'boss' ? 3.2 : 1.6) && !this.pickups.length) this.result = 'clear'
      if (this.phaseT > 5) this.result = 'clear'
    }
  }
  // Boss rooms feed in the stage's fodder every few seconds, two at most, so there is always a
  // body to bat into the boss (never a shooter that keeps away or a shield you can't grab).
  trickle(dt) {
    const b = this.boss
    if (this.room.kind !== 'boss' || !b || b.dead || b.st === 'enter' || b.st === 'stagger') return
    // FINAL RAGE doubles the rush and adds fire volleys. Let the player
    // read those lanes. Existing enemies and the scripted pack still fight.
    if (b.mv?.signature || (b.type === 'heukbeom' && b.phase >= 3)) return
    this.trickleT = (this.trickleT ?? 6) - dt
    if (this.trickleT > 0) return
    this.trickleT = 8
    const others = this.enemies.filter((e) => !e.dead && !e.def.boss && !e.ally).length
    // A grown Bulgasari occupies a quarter of the floor. Keep one throw target,
    // leaving a lane to reach the scrap or sidestep the next slam.
    const limit = b.type === 'bulgasari' && b.grow > 0 ? 1 : 2
    if (others >= limit) return
    const type = this.rng.pick(STAGES[this.room.stage]?.fodder || ['talgwi'])
    this.spawn({ type, side: this.player.x > b.x ? 'L' : 'R' })
  }
  nextWave() {
    this.wave++
    const w = this.room.waves[this.wave]
    w.list.forEach((s, i) => this.queue.push({ ...s, delay: (s.delay ?? i * 0.45) + (w.delay || 0) }))
  }
  spawn(q) {
    let side = q.side || (this.rng.chance(0.5) ? 'L' : 'R')
    if (this.bossLeft && side === 'R' && q.type === STAGES[this.room.stage]?.boss) side = 'L'
    // walk-ins start just outside the view, not the room, so nobody takes three seconds to arrive
    const c = this.cam
    const p = this.player
    let x = side === 'L' ? c.x - 24 : side === 'R' ? c.x + VW + 24 : this.rng.range(c.x + 40, c.x + VW - 40)
    // a drop or a door never lands on top of you
    if ((side === 'T' || side === 'B') && Math.abs(x - p.x) < 50)
      x = clamp(p.x + (x < p.x ? -1 : 1) * 60, c.x + 30, c.x + VW - 30)
    // LAST CAR: the back way in is a car door; with none in view, the rack overhead
    if (side === 'B' && this.strip) {
      const d = doorX(this, x)
      if (d == null) side = 'T'
      else x = d
    }
    let y = clamp(q.y ?? this.rng.range(this.floor[0] + 6, this.floor[1] - 4), this.floor[0], this.floor[1])
    if (side === 'B') y = this.floor[0]
    const e = spawnEnemy(this, q.type, x, y, q)
    if (q.slot != null && this.room.opener) {
      const wing = [0, -1, 1][q.slot] * (this.run.seed & 1 ? 1 : -1)
      e.y = clamp(p.y + wing * (q.slot === 1 ? 29 : 23), this.floor[0], this.floor[1])
      e.approach = { x: p.x, y: p.y, wing, slot: q.slot, start: e.x }
      if (wing) e.depthSign = wing
    }
    if (side === 'T') {
      // falls from above the view: its shadow on the floor says where
      e.z = 170
      e.st = 'air'
      e.vz = -60
      e.hop = true
      e.drop = true
    } else if (side === 'B') {
      // steps out of the back of the floor, fading in
      e.door = 0.5
      e.dir = x < p.x ? 1 : -1
    }
    this.enemies.push(e)
    if (e.def.boss) this.boss = e
    if (e.bounty) {
      // the English name first, as the HUD's bar has it
      this.say(
        e.mid ? 'MID BOSS' : 'BOUNTY',
        e.mid ? '#ff8a3d' : '#ff4a5a',
        e.bounty.en + '  ' + e.bounty.kr,
        e.mid ? 2 : 1.8
      )
      this.sfx(e.mid ? 'midboss' : 'warn')
    }
    return e
  }
  onClear() {
    const p = this.player
    // a boss going down made its own noise and keeps its slow motion (bossDown); the last kill of a
    // room already hung in kill(); anything else (a timer, a just-dodge) ends here
    if (!this.lastBoss) this.sfx(this.room.kind === 'boss' ? 'burst' : 'power')
    if (!this.lastKill?.hang && !this.lastBoss) this.slow = 0
    clearShots(this)
    this.endCombo()
    if (this.b.has.has('bento')) this.heal(6)
    if (this.room.kind === 'bonus') {
      if (this.cage) this.say('TIME UP', '#5ef0ff', this.cage.hits + ' TARGETS', 2)
      else {
        const d = derbyTally(this)
        this.say('TIME UP', '#5ef0ff', d.sub, 2)
        this.score(d.pts, true)
      }
    } else if (this.room.kind === 'boss') {
      this.say('K.O.', this.lastBoss ? '#ff4a5a' : '#fff6e0', null, this.lastBoss ? 2.2 : 1.6)
    } else {
      // the RANK: time against par, damage taken, style (sim/arcade.js)
      const r = (this.rank = rankRoom(this))
      this.run.ranks.push(r.rank)
      if (r.rank === 'S' && this.room.stage >= 3) this.run.tick('srank', 'srank')
      this.score(r.bonus, true)
      const sub = 'RANK ' + r.rank + (r.bonus ? '  +' + r.bonus.toLocaleString('en-US') : '')
      this.say(this.stats.noHit ? 'PERFECT' : 'CLEAR', this.stats.noHit ? '#ffe14d' : '#fff6e0', sub, 2)
      const m = modResult(this)
      // the richer card deal after a modded room is paid only when its condition held (reward.js)
      this.run.modPaid = !!m
      if (m) {
        const pts = MOD_PTS[this.mod]
        this.score(pts, true)
        this.pop(p.x, p.y - 96, m + '  +' + pts.toLocaleString('en-US'), '#ffcf3f', { big: true, life: 1.6 })
      }
    }
    p.inv = Math.max(p.inv, 3)
  }
  // ---------- scoring / combo ----------
  score(n, raw = false) {
    const mult = raw ? 1 : 1 + Math.min(this.combo, 100) / 50
    this.run.addScore(Math.round(n * mult * this.b.scoreMul))
  }
  addCombo() {
    // the derby counts HOME RUNS, not HITS (sim/bonus.js)
    if (this.room.bonus === 'derby') return
    this.combo++
    this.comboT = 2.4 + this.b.comboTime
    this.comboHitT = this.time
    if (this.combo > this.comboPeak) this.comboPeak = this.combo
    if (this.combo > this.run.bestCombo) this.run.bestCombo = this.combo
    if (this.combo === featById.fifty.n) this.run.feat('fifty')
  }
  // the chain runs out: its bank pays with a chime; a hit first, and it is gone (sim/arcade.js)
  endCombo(lost = false) {
    const bank = comboBank(this.combo)
    // the HUD corner shows the cut (view/hud.js); a second word over her head said it twice
    if (bank && lost) {
      this.banked = { n: Math.round(bank * this.b.scoreMul), lost: true, t: this.time }
    }
    if (bank && !lost) {
      const n = Math.round(bank * this.b.scoreMul)
      // what a chain banks past 20,000 counts on the table, not toward an EXTEND
      const over = Math.round(bankOver(this.combo) * this.b.scoreMul)
      this.run.addScore(n - over)
      if (over) this.run.addScore(over, { ext: false })
      this.banked = { n, t: this.time }
      this.sfx('coin')
    }
    this.combo = 0
    this.comboT = 0
  }
  heal(n, meal) {
    if (this.player.dying) return
    const p = this.player
    const amt = Math.round(n * this.b.healMul)
    const before = p.hp
    p.hp = Math.min(this.b.maxHp, p.hp + amt)
    if (p.hp > before) this.pop(p.x, p.y - 70, '+' + (p.hp - before), '#7dff9a', { meal })
  }
  spirit(n, fixed = false) {
    const p = this.player
    const before = p.sp
    p.sp = Math.min(SP_CAP, p.sp + (fixed ? n : n * this.b.spiritGain))
    if (Math.floor(before / SP_UNIT) < Math.floor(p.sp / SP_UNIT)) this.sfx('ready')
  }
  // ---------- damage: player -> enemy ----------
  // info: {dmg, kind, dir, launch:[vx,vz], kb, stun, hs, proc, crit, breaks, color, spark}
  // sent: it has met a ghost a charm had lit (loaded.js), and sends it off whatever it weighs
  targetable(e) {
    return !e.dead && !e.gone && !e.ally && !(e.inv > 0) && !e.hidden && e.st !== 'enter' && e.st !== 'getup'
  }
  hit(e, info) {
    if (!this.targetable(e)) return false
    const p = this.player
    const direct = !info.proc
    // the SPECIAL, batted bodies and wall splats are procs for the combo rules but still land hard
    const juice = direct || info.juice || info.sent || info.kind === 'special' || info.kind === 'fly'
    let dmg = info.dmg * this.b.dmg
    // every swing of the bat: the combo, the CHARGE and the air swing
    if (info.kind === 'bat' || info.kind === 'charge' || info.kind === 'air') dmg *= this.b.batMul
    if (this.belt && e.def.boss && (e.st === 'stagger' || e.st === 'grabbed') && direct) dmg *= 1.4
    if (info.fin) dmg *= this.b.finMul
    if (info.kind === 'air') dmg *= this.b.airMul
    if (info.kind === 'special') dmg *= this.b.specialMul
    // throwMul is the throw itself (and the bodies a GIANT SWING sweeps); what a flying body does
    // to others and to the wall is flyMul alone (procs.flyHit, enemy.js wall splat)
    if (info.kind === 'throw') dmg *= this.b.throwMul
    if (info.kind === 'item') dmg *= this.b.itemMul
    // STOMP: the pound, the slam, the dive and its shock wave
    if (info.atk?.otg || info.spike || info.drop) dmg *= this.b.poundMul
    if (e.burn > 0 && this.b.has.has('furnace')) dmg *= 1.35
    // a boss's school weakness, SHAMAN BLADE (procs.js)
    dmg *= procs.dmgMul(this, e, info)
    let crit = info.crit
    if (direct) {
      if (p.critNext) {
        crit = true
        p.critNext = false
      } else if (!crit) crit = this.rng.chance(this.b.crit)
    }
    if (crit) dmg *= this.b.critMul
    if (e.blessed > this.time && juice) {
      e.blessed = 0
      if (!info.breaks && !info.launch && info.kind !== 'special' && info.kind !== 'fly') dmg *= 0.25
      this.addFx({ type: 'ring', color: '#7dffbf', x: e.x, y: e.y, z: 28, life: 0.25, r: 30 })
      this.sfx('shield')
    }
    // shields: the gold guard blocks from the front unless broken
    const dir = info.dir ?? (Math.sign(e.x - p.x) || p.dir)
    if (guardUp(e, this.time) && !info.breaks && info.kind !== 'proc') {
      // the shield faces one way: what counts is where the hit came from, not where you stand
      const from = info.dir ? -Math.sign(info.dir) : Math.sign(p.x - e.x)
      const front = from === e.dir && info.kind !== 'air' && info.kind !== 'special'
      if (front) {
        dmg *= 0.15
        e.guardHits = (e.guardHits || 0) + 1
        this.addFx({
          type: 'spark',
          x: e.x + e.dir * 10,
          y: e.y,
          z: 38,
          life: 0.2,
          color: '#c9ced8',
          size: 8,
        })
        this.sfx(e.def.counter ? 'clank' : 'shield')
        if (e.guardHits >= 4) this.breakGuard(e)
        else {
          info.blocked = true
          e.vx = -e.dir * 60 // the hit shoves the guard back behind its shield
          const chip = Math.max(1, Math.round(dmg))
          e.hp -= chip
          this.stats.damage += chip
          if (e.hp <= 0) {
            this.kill(e, info)
            this.sfx('crack')
            this.hitstop = Math.max(this.hitstop, 5)
            return true
          }
          this.pop(e.x, e.y - e.def.h - 4, 'GUARD', '#c9ced8')
          if (direct) this.hitstop = Math.max(this.hitstop, 2)
          return true
        }
      }
    }
    if (info.breaks && e.def.shield && !(e.guardBroken && this.time < e.guardT)) this.breakGuard(e)
    if (e.affix?.has('iron') && !info.proc) dmg *= 0.7
    if (this.belt && e.def.boss) dmg = duelDamage(this, e, info, dmg)
    // a fire or a twister bites in small ticks: on the street what rounding leaves over goes into
    // the next one, so they add up to the number on the card
    if (info.tick && regular(this, e)) {
      const due = dmg + (e.tickOwe || 0)
      dmg = Math.max(1, Math.round(due))
      e.tickOwe = Math.max(-1, due - dmg)
    }
    // the bat and the bodies it sends grow with the streets. `own`: the hit without that, for what
    // the body lands on the next one with (it grows there) and for the score.
    const grow = batGrow(this, e, info)
    const own = Math.max(1, Math.round(dmg))
    dmg = Math.max(1, Math.round(dmg * grow))
    if (dmg < e.hp && regular(this, e)) {
      // a HOME RUN let go on the SWEET SPOT is a K.O. on anything light, on every STAGE
      const gone = info.homer && info.crit && info.kind === 'charge' && !e.elite && !e.def.heavy
      if (info.sent || gone) dmg = e.hp
    }
    // a charm never finishes one: it leaves it lit for the bat
    if (dmg >= e.hp && charmHit(info) && regular(this, e)) {
      if (load(this, e, info)) {
        if (info.zap) procs.zapped(this, e)
        return true
      }
      // already on its way off the bat: it is out, and flies on as it was hit
      info = { ...info, launch: null }
    }
    e.hp -= dmg
    // a white pop for the first frame of the freeze only; the rest of it shows the hit pose
    e.flash = 0.034
    e.flashF = this.frames
    e.flashC = e.def.heavy && e.st === 'tell' && !info.breaks && info.kind !== 'special' ? '#ffb54a' : null
    e.lastHitBy = info.kind
    this.stats.damage += dmg
    // Digits only for the hits worth reading: a crit (SWEET SPOT, JUST), a counter, a CHARGE
    // swing, a throw. A jab string reads in the bar, the pose and the freeze, not in numbers.
    const worth = crit || info.counter || info.returned || info.kind === 'charge' || info.kind === 'throw'
    // OPTIONS: false shows none, 'all' every hit (scenes/meta.js)
    if ((worth || this.run.settings?.numbers === 'all') && this.run.settings?.numbers !== false) {
      // one running total per enemy, so a string reads as one number climbing, not a pile
      const n = e.numFx
      const strong =
        info.fin ||
        info.kind === 'charge' ||
        info.kind === 'reflect' ||
        info.kind === 'throw' ||
        info.kind === 'fly' ||
        info.spike
      // a COUNTER and a crit (SWEET SPOT, JUST) share the timing gold of their words
      const impact = info.counter || crit ? '#ffe14d' : strong ? '#ffc083' : info.color || '#ffffff'
      if (n && n.t < 0.45 && this.fx.includes(n)) {
        n.value += dmg
        n.text = String(n.value)
        n.t = 0
        n.x = e.x
        n.y = e.y
        n.z = (e.z || 0) + Math.min(bodyH(e), 68) + 12
        n.crit = n.crit || crit
        n.heavy ||= strong
        if (crit || (strong && !n.crit)) n.color = impact
      } else
        e.numFx = this.addFx({
          type: 'num',
          // a jitter from the frame, not an RNG: DAMAGE NUMBERS must not change the run
          x: e.x + ((this.frames * 7 + Math.round(dmg)) % 9) - 4,
          y: e.y,
          z: (e.z || 0) + Math.min(bodyH(e), 68) + 12,
          value: dmg,
          text: String(dmg),
          color: impact,
          heavy: strong,
          crit,
          life: 0.62,
          vz: 60,
        })
    }
    if (direct && !e.def.boss) {
      this.target = e
      this.targetT = this.time
    }
    // SIEGE: hit a raider and it forgets the stall
    if (e.raid && (direct || info.combo)) e.raid = false
    if (direct || info.combo) {
      this.addCombo()
      this.score(10 + own)
      const mastery =
        info.kind === 'charge' || info.kind === 'throw' || info.precise || info.kind === 'reflect'
      const energy = mastery ? 9 : info.kind === 'fly' || info.kind === 'air' ? 3 : info.fin ? 2 : 1
      this.spirit(info.kind === 'special' || info.spent ? 0 : this.belt ? energy : 4)
    }
    if (juice) {
      const lethal = direct && e.hp <= 0
      let hs =
        (info.hs ?? (info.kind === 'special' ? 6 : info.kind === 'fly' ? 5 : 4)) +
        (crit ? 2 : 0) +
        (lethal ? 2 : 0)
      let want = hs
      if (this.belt) {
        // a blow with weight marks the ghost for the crowd count (World.crowd); a proc does not
        e.struckF = this.frames
        hs = want = contactPause(info, crit, lethal)
        // a pile-up shortens it (contact.js crowdPause); a JUST return, a counter, a SWEET SPOT
        // and a boss going down never
        const keep =
          info.returned || info.counter || (info.kind === 'charge' && info.crit) || (lethal && e.def.boss)
        if (!keep) {
          const c = this.crowd()
          const budget = c.n >= 3 || c.alive >= 5 ? FREEZE_BUDGET : this.arena ? FREEZE_ARENA : 0
          hs = crowdPause(hs, c.n, this.frozenN || 0, budget, pauseRank(info, lethal))
        }
        shed(this, e, info, dir)
      }
      if (e.flashC && hs) hs = Math.max(1, hs - 1)
      // a body or the tiger ploughing through a crowd freezes at most every fourth frame
      if (!direct && this.frames - (this.juiceF ?? -9) < 4) hs = 0
      if (!direct && hs) this.juiceF = this.frames
      this.hitstop = Math.max(this.hitstop, hs)
      // for the picture only (view/world.js): the victim shakes for as long as the blow was
      // worth, side to side on its feet and up and down in the air, even when a crowd cut the
      // street's freeze short; a heavy swing nudges the batter a pixel forward
      if (want && (hs || direct)) {
        e.hsF = this.frames
        e.hsN = Math.max(hs, want)
        e.hsAir = e.st === 'air' || (e.z || 0) > 2
        if (direct && hs >= 7) this.nudge = { f: this.frames, n: hs, dir }
      }
      // A jab's spark is short and crisp. A SWEET SPOT or a HOME RUN's plays out for 0.4 s after
      // the freeze (fx clocks stop during hit stop), as long as before round 4.
      const big = (lethal && info.homer) || (info.crit && info.kind === 'charge')
      this.addFx({
        type: 'spark',
        x: info.contactX ?? e.x - dir * 4,
        y: e.y,
        z: info.contactZ ?? (e.z || 0) + e.def.h * 0.55,
        life: big ? 0.4 : 0.105 + hs * 0.004,
        color: crit ? '#ffe14d' : info.spark || (info.kind === 'special' ? '#5ef0ff' : '#ffd84a'),
        size: 6 + Math.max(hs, info.hs ?? 4),
        dir,
      })
      const shk = this.belt ? (big ? 10 : hs + Number(!!info.fin)) : (info.hs ?? 4)
      const amp = this.belt && !big ? Math.min(6, (shk - 4) * 0.8) : Math.min(8, (shk - 3) * 0.9)
      if (shk >= 5) this.kick(dir, amp, this.belt && !big ? 5 : lethal ? 10 : 7)
      // the string climbs in pitch; extra targets in one swing each get their own knock
      const step = !info.atk ? 1 : info.atk.next === 'j3' ? 1.07 : info.atk.next === 't4' ? 1.14 : 1
      const layer =
        this.frames === this.sndF
          ? (this.sndN = (this.sndN || 0) + 1)
          : ((this.sndF = this.frames), (this.sndN = 0))
      const sweet = info.crit && info.kind === 'charge'
      if (layer < 2 && !(lethal && info.homer)) {
        const o = {
          pitch: info.sent
            ? 2 ** (Math.min(8, info.row * 2) / 12) // a row of loaded ones climbs a note at a time
            : step * (BAT_PITCH[p.sheet] || 1) * (0.97 + this.fxr.next() * 0.06),
          gap: layer ? 0 : 0.03,
          delay: layer * 0.012,
        }
        this.sfx(
          e.flashC
            ? 'enemyhit'
            : sweet
              ? 'sweetcrack'
              : info.counter
                ? 'crack'
                : info.sent
                  ? 'sent'
                  : info.atk?.sound
                    ? info.atk.sound
                    : info.fin || info.kind === 'special'
                      ? 'crack'
                      : info.kind === 'air' || info.kind === 'fly'
                        ? 'heavy'
                        : 'hit',
          o
        )
      }
      // a SWEET SPOT and a COUNTER have a sound of their own (above, and street.js)
      if (crit && !sweet && !info.counter) this.sfx('crit')
    }
    if (!info.recoil) this.react(e, info, dir, dmg, own)
    if (info.zap) procs.zapped(this, e)
    // charms fire on the killing blow too: the corpse is skipped by every effect that deals damage
    if (e.hp <= 0) this.kill(e, info)
    if (direct && !info.noHooks) procs.onHit(this, e, info)
    return true
  }
  breakGuard(e) {
    // a broken shield stays down for 5 seconds, knocked down or not
    e.guardBroken = true
    e.guardT = this.time + 5
    // when it comes back up it takes four more to break (RED MASK's shove counts from here too)
    e.guardHits = 0
    e.guardSeen = 0
    this.pop(e.x, e.y - e.def.h * (e.scale || 1) - 6, 'BREAK!', '#ffe14d', { big: true })
    this.sfx('guardbreak')
    this.shake = Math.max(this.shake, 5)
    // a lieutenant or a MID BOSS loses the shield, not its footing: only an OPENING staggers it
    if (e.bounty) return
    // one in the air or on the floor keeps falling or lying there: only a ghost on its feet reels
    if (e.st === 'air' || e.st === 'down') return
    e.st = 'hurt'
    e.t = 0
    e.stun = 1.4
    e.vx = 0
    this.releaseToken(e)
  }
  react(e, info, dir, dmg, own = dmg) {
    const boss = e.def.boss
    e.hop = false
    if (e.reel) e.reel = null
    if (e.bounty && bountyReact(this, e, info, dir, dmg)) return
    if (boss) {
      // Reward a deliberate swing, projectile return or thrown body.
      // A recovery cannot be chained directly into the next knockdown.
      const gain = (e.st === 'move' || e.st === 'mv') && !(e.poiseLock > this.time)
      if (gain) e.poise += dmg * (this.belt ? pressure(info, e.mv) : 1)
      // a batted body is the best way to open a boss
      if (info.kind === 'fly') {
        if (gain) e.poise += dmg
        if (!(e.bodyShotT > this.time)) {
          e.bodyShotT = this.time + 1
          this.pop(e.x, e.y - e.def.h * (e.scale || 1) - 4, 'BODY SHOT', '#ffcf3f')
        }
      }
      if (info.launch && (info.kind === 'charge' || info.kind === 'special') && !e.armor) {
        e.vx = dir * 80
      }
      // every hit shows: a flinch outside armoured moves, a shudder inside them
      e.flinch = e.armor || e.st === 'mv' ? 0.06 : 0.14
      e.flinchDir = dir
      if (!e.armor && e.st === 'move') e.vx += dir * 30
      return
    }
    if (info.proc && !info.launch && info.kind !== 'fly') return
    // a blow to a ghost in her hands leaves it there, unless a charm has lit it: a knee sends that one
    if (e.st === 'grabbed' && !info.sent) return
    const armored = e.def.heavy && e.st === 'tell' && !info.breaks && info.kind !== 'special'
    // Its recovery is the batter's opening, and her charms go off by themselves (AFTERIMAGE a second
    // after every roll): their blasts hurt an armoured ghost there but never throw it clear of her.
    const open = e.def.heavy && e.st === 'rec'
    if (armored || (open && info.kind === 'proc' && info.school)) {
      e.vx += dir * 10
      return
    }
    this.releaseToken(e)
    // A flying body, a bomb or the street itself can still floor it. It gets up owing the rest of that
    // opening (enemy.js wake). Her own blow spends the opening, a SPECIAL or a returned shot as much as
    // a swing. A light one can be hit as it rises.
    if (open && ADRIFT.has(info.kind)) e.owed = Math.max(0, e.rec - e.t)
    const weight = e.def.heavy ? 0.65 : 1
    // a body on the floor stays there unless something launches it; the pound bounces it
    if (e.st === 'down' && !info.launch) {
      if (info.atk?.otg) {
        e.st = 'air'
        e.t = 0
        e.z = 1
        // DANBI's SLAM sends it up to bat height: the string starts again
        e.vz = (info.atk.bounce ?? 120) * (e.def.heavy ? 0.8 : 1)
        e.vx = dir * 20
        this.addFx({ type: 'dust', x: e.x, y: e.y, life: 0.3 })
      }
      return
    }
    if (
      info.launch ||
      e.st === 'air' ||
      ((e.def.ai === 'swoop' || e.def.ai === 'leaper' || e.def.ai === 'lion' || e.def.ai === 'yeon') &&
        e.z > 0)
    ) {
      const [lvx, lvz] = info.launch || [info.kb ?? 60, 120]
      e.juggle = (e.juggle || 0) + (e.st === 'air' ? 1 : 0)
      const cap = 5 + this.b.juggleCap
      const decay = Math.max(0.35, 1 - e.juggle * (0.85 / cap))
      e.st = 'air'
      e.t = 0
      e.vx = dir * lvx * weight
      e.vz = Math.max(e.z > 0 ? 90 : 0, lvz * decay * (e.def.heavy ? 0.75 : 1))
      // after five juggle hits (HANG TIME: more) the body drops: no endless air loops
      if (e.juggle >= cap) e.vz = Math.min(e.vz, 0)
      if (info.spike && e.z > 4) e.vz = -320
      e.fly =
        info.fin ||
        info.sent ||
        (this.belt && info.counter) ||
        info.kind === 'throw' ||
        info.kind === 'special' ||
        // dominoes: what a clean drive puts out flies on and bowls the next (its own hits are plain,
        // so it goes one deep)
        (info.body && info.breaks && e.hp <= 0 && regular(this, e))
          ? {
              by: info.kind,
              hits: new Set([e]),
              swingFrame: info.swingFrame,
              power: info.sent ? sentPower(own) : own,
              owner: 'p',
              sweet: info.homer && info.crit,
              clean: !!info.sent,
              school: info.sent ? e.loadC : undefined,
            }
          : e.fly
      // LINE DRIVE: batted bodies leave faster
      if (info.fin && this.b.has.has('gale')) e.vx *= 1.25
      e.dir = -dir
      e.frame = e.def.hit?.[2] ?? e.frame
    } else {
      // a jab never shortens a longer stun already running (a guard BREAK keeps its 1.4 s)
      const left = e.st === 'hurt' ? Math.max(0, e.stun - e.t) : 0
      e.st = 'hurt'
      e.t = 0
      e.stun = Math.max(left, (info.stun ?? 0.32) * (e.def.heavy ? 0.7 : 1))
      e.vx = dir * (info.kb ?? 60) * weight
      e.dir = -dir
      // the held frames show it struck, not still winding up
      e.frame = e.def.hit?.[1] ?? e.frame
    }
  }
  kill(e, info) {
    if (e.dead) return
    e.dead = true
    e.hidden = false
    e.hp = 0
    this.releaseToken(e)
    // AXE CHAIN killed in its wind-up: the ring on the floor goes with it
    if (e.ring) {
      if (!e.ring.fired) {
        e.ring.fired = true
        e.ring.life = 0
      }
      e.ring = null
    }
    this.stats.kills++
    this.run.kills++
    this.score(e.def.pts * (e.elite ? 2 : 1))
    // on the street a little each: there are more of them than there were, and the ones a charm used
    // to finish for nothing are hers now (loaded.js). A boss's crowd is worth what it was.
    if (info.kind !== 'special' && !info.spent && !(this.belt && info.kind === 'proc'))
      this.spirit(!this.belt ? 10 : regular(this, e) ? 3 : 4)
    if (e.type !== 'twinlet') this.hordeKO++
    if (this.b.has.has('heart')) this.heal(1)
    // CLUB SEIZED reads how a boss went down (sim/arcade.js bossFeats)
    if (e.def.boss) {
      this.bossHomer = !!info.homer
      if (info.homer) this.homeRun(e, info, true)
      return this.bossDown(e)
    }
    if (e.bounty) bountyDeath(this, e)
    // TWIN MASK: two halves get up out of it
    if (e.def.split)
      for (const d of [-1, 1]) {
        const m = spawnEnemy(this, e.def.split, clamp(e.x + d * 12, this.left + 10, this.right - 10), e.y, {
          bonus: e.bonus,
          horde: e.horde,
        })
        Object.assign(m, { st: 'air', z: 10, vz: 190, vx: d * 90, hop: true, dir: d, cd: 0.8, inv: 0.35 })
        this.enemies.push(m)
        this.addFx({ type: 'puff', x: m.x, y: m.y, z: 30, life: 0.35, color: '#9affc8' })
      }
    if (info.ash) {
      // a loaded one nobody touched: it falls to ash where it stands (view/loaded.js)
      e.st = 'dead'
      e.ash = true
      e.vx = e.t = 0
    } else if (e.st !== 'air') {
      e.st = 'air'
      e.vx = (info.dir ?? 1) * 140
      e.vz = 160
      e.t = 0
    }
    e.deathT = 0
    if (!e.ash) e.frame = e.def.hit?.[2] ?? e.frame
    // a HOME RUN and a named foe go down to their own sound (homeRun, bounty.js bountyDeath)
    if (!info.homer && !e.bounty) this.sfx(e.ash ? 'ash' : 'die')
    // coins
    const coin = e.elite ? 3 : e.bonus ? 1 : this.rng.chance(0.3) ? 1 : 0
    for (let i = 0; i < coin; i++) this.drop(e.x, e.y, 'coins')
    if (e.elite && this.rng.chance(0.5)) this.drop(e.x, e.y, 'rice')
    // a rimmed elite sometimes carries a card; the bounty always does (bounty.js)
    if (e.elite && !e.bounty && this.rng.chance(0.3)) dropCard(this, e.x, e.y)
    // what it had on it (data/enemies.js carry): off a finishing blow one time in three, always
    // off an elite
    const carry = e.def.carry
    if (carry && this.room.kind !== 'bonus' && (e.elite || (info.fin && this.rng.chance(0.35))))
      dropItem(this, e.x, e.y, carry, { z: 24, vz: 170 })
    const last =
      !this.belt &&
      this.room.kind !== 'bonus' &&
      this.phase === 'fight' &&
      !this.queue.length &&
      this.wave >= this.room.waves.length - 1 &&
      !this.enemies.some((o) => o !== e && !o.dead && !o.ally)
    if (last) {
      this.hitstop = Math.max(this.hitstop, 16)
      this.slow = Math.max(this.slow, 0.6)
      this.flash = Math.max(this.flash, 0.25)
      this.flashColor = '#ffffff'
      this.kick(info.dir ?? 1, 6, 10)
      if (!info.homer) this.sfx('crack')
    }
    if (info.homer) this.homeRun(e, info, last)
    this.lastKill = { x: e.x, direct: !info.proc, hang: last }
    procs.onKill(this, e, info)
  }
  homeRun(e, info, last) {
    this.stats.homer++
    // the wall stops a home run dead (sim/enemy.js move): it must not rebound onto the batter
    if (e.fly) e.fly.homer = true
    if (info.crit && info.kind === 'charge') this.stats.sweetHomer = (this.stats.sweetHomer || 0) + 1
    this.run.tick('homer', 'bigfly')
    this.pop(e.x, e.y - 98, 'HOME RUN!', '#ffcf3f', { big: true, life: 1 })
    this.score(1000, true)
    // the loudest moment in the game: a long freeze, then a beat of slow motion. SWEET SPOT and a
    // boss get the full 24 frames; the room's last kill keeps its own 0.6 s hang (kill above).
    const sweet = info.crit && info.kind === 'charge'
    const street = this.belt && !e.def.boss && !e.bounty
    this.hitstop = Math.max(
      this.hitstop,
      street ? (sweet ? 14 : 11) : sweet || e.def.boss ? 24 : last ? 20 : 18
    )
    this.slow = Math.max(this.slow, street ? (sweet ? 0.18 : 0.11) : sweet ? 0.4 : 0.35)
    this.kick(info.dir ?? 1, 8, 10)
    this.sfx('homerun', { sweet })
  }
  // The biggest hit of the stage: the blow is held, the body comes down in slow motion (fallStep
  // reaches the floor as the slow ends), then it blows apart at full speed (boss.js). K.O. goes up
  // once the freeze lets go (onClear).
  bossDown(e) {
    e.st = 'dying'
    e.t = 0
    startFall(e, Math.sign(e.x - this.player.x) || -e.dir)
    this.lastBoss = e
    this.hitstop = Math.max(this.hitstop, BOSS_FREEZE)
    this.slow = BOSS_SLOW
    this.flash = 1
    this.flashColor = '#ffffff'
    this.shake = 14
    // the blow that ends it got through: no GUARD over a falling boss (sim/duel.js says it first)
    for (const f of this.fx) if (f.text === 'GUARD') f.t = f.life
    const clank = this.sounds.findIndex(([n]) => n === 'clank')
    if (clank >= 0) this.sounds.splice(clank, 1)
    this.sfx('bossdown')
    for (const o of this.enemies) if (o !== e && !o.dead) this.kill(o, { dir: Math.sign(o.x - e.x) || 1 })
    clearShots(this)
    this.hazards.length = 0
  }
  // the frozen frames among the last FREEZE_SPAN, for contact.js crowdPause (a plain array, so a
  // street checkpoint keeps it as one short record)
  logFreeze() {
    const log = (this.freezeLog ||= new Array(FREEZE_SPAN).fill(0))
    const i = this.frames % FREEZE_SPAN
    const now = this.hitstop > 0 ? 1 : 0
    this.frozenN = (this.frozenN || 0) + now - log[i]
    log[i] = now
  }
  // how thick the fight is for contact.js crowdPause. n: the ghosts a blow met in the last half
  // second (this one too), or the ones standing within CROWD_REACH of her less two, whichever is
  // more; alive: the ghosts up anywhere
  crowd() {
    let n = 0,
      around = 0,
      alive = 0
    const p = this.player
    for (const o of this.enemies) {
      if (o.ally) continue
      if (this.frames - (o.struckF ?? -99) < CROWD_WINDOW) n++
      if (o.dead || o.gone) continue
      alive++
      if (Math.abs(o.x - p.x) < CROWD_REACH) around++
    }
    return { n: Math.max(n, around - 2), alive }
  }
  releaseToken(e) {
    if (e.token) {
      this.tokens[e.token]--
      e.token = null
    }
  }
  meleeSpace() {
    const p = this.player
    // A late wave can approach from three angles in the open. At a wall
    // leave the third body circling until a place opens or the player escapes.
    const atWall = Math.min(p.x - this.left, this.right - p.x) < 42
    // The street's crowds from STAGE 4 on send one more at a time: that answers the grown bat (loaded.js)
    // where more bodies on the screen only gave her more to throw.
    const cap = this.cap.melee + (this.belt && !this.arena && this.stage >= 3 ? 1 : 0)
    return this.tokens.melee < (atWall ? Math.min(2, cap) : cap)
  }
  takeToken(e, kind) {
    if (e.token) return true
    if (kind === 'melee' ? !this.meleeSpace() : this.tokens[kind] >= this.cap[kind]) return false
    // STAGES 1-2: one shooter at a time. A shot still in the air counts as firing, and the next
    // shooter waits RANGED_GAP from the last one's draw, so shots come one by one to read.
    if (kind === 'ranged' && this.stage <= 1) {
      const flying = (s) => !s.gone && s.owner === 'e' && !s.practice && !s.pitch && s.from !== e
      if (this.shots.some(flying)) return false
      if (this.rangedBy && this.rangedBy !== e && this.time - this.rangedAt < RANGED_GAP) return false
      this.rangedBy = e
      this.rangedAt = this.time
    }
    this.tokens[kind]++
    e.token = kind
    return true
  }
  // ---------- damage: enemy -> player ----------
  // returns true if it landed
  hurt(dmg, src, o = {}) {
    const p = this.player
    if (this.phase === 'clear' || p.dying || p.st === 'dead' || p.st === 'out') return false
    if (p.inv > 0) {
      if (p.st === 'dodge' && p.t < p.perfectWin && !p.perfected)
        procs.perfectDodge(this, src, !o.shot && !o.indirect)
      return false
    }
    // A simultaneous pile-up is a single impact, even with charge armour.
    if (this.frames && this.lastHurtFrame === this.frames) return 'block'
    // Nine simulation frames of impact protection. Hit stop doesn't eat
    // this grace period. A second deliberate combo beat still connects.
    if (this.belt && this.time < this.hitGuardUntil) return 'block'
    // Danbi braces behind the bat. The white flash is a real guard
    // window. On a perfect release it lasts until the swing connects.
    const charging = p.st === 'charge' || (p.st === 'atk' && p.atk?.kind === 'charge')
    const braced = this.belt && p.armor && charging
    if (
      braced &&
      (p.st === 'charge'
        ? sweetAtRelease(p, this.b)
        : p.sweet && p.t * this.b.atkSpeed * 60 < p.atk.start + p.atk.active)
    ) {
      this.addFx({ type: 'ring', x: p.x, y: p.y, z: 32, r: 29, life: 0.23, color: '#ffe14d' })
      this.pop(p.x, p.y - 76, 'GUARD', '#ffe14d')
      this.sfx('clank')
      this.hitGuardUntil = this.time + 0.1
      this.run.count('tigerGuard')
      return 'block'
    }
    if (this.b.has.has('guardian') && o.shot && p.guardianCd <= 0) {
      p.guardianCd = 3
      this.addFx({ type: 'ring', x: p.x, y: p.y, z: 34, life: 0.3, color: '#5ef0ff', r: 18 })
      this.sfx('shield')
      return 'block'
    }
    if (p.shield > 0) {
      p.shield--
      p.ironUntil = 0
      p.inv = 0.4
      this.addFx({ type: 'ring', x: p.x, y: p.y, z: 34, life: 0.35, color: '#ffe14d', r: 20 })
      this.pop(p.x, p.y - 74, 'BLOCK', '#ffe14d')
      this.sfx('shield')
      return 'block'
    }
    // the HUD's enemy slot (view/hud.js) also names whoever just hit her, as arcade HUDs did; view-only
    if (src?.def && !src.def.boss && !src.dead && !src.ally) {
      this.target = src
      this.targetT = this.time
    }
    let scaled = impactDamage(this, dmg, src, o)
    if (braced && !o.down) scaled = Math.max(1, Math.round(scaled * 0.5))
    this.lastHurtFrame = this.frames
    const lost = Math.min(p.hp, scaled)
    p.hp -= scaled
    if (this.belt) {
      this.hitGuardUntil = this.time + 0.15
      p.relay = null
      if (this.run.settings?.numbers !== false)
        this.addFx({
          type: 'num',
          incoming: true,
          x: p.x - (-o.dir || p.dir) * 31,
          y: p.y,
          z: p.z + 62,
          text: '-' + lost,
          color: '#ff6673',
          heavy: o.down || scaled >= this.b.maxHp * 0.2,
          life: 0.78,
          vz: 25,
        })
      p.claim = p.hp <= 0 ? 0 : Math.round(scaled * 0.68)
      p.claimUntil = this.time + 6
    }
    this.stats.hurt += this.belt ? lost : scaled
    this.stats.noHit = false
    // getting hit drops the chain and its bonus with it
    this.endCombo(true)
    // A poke, a blow that puts her down (or takes a fifth of her life) and her own K.O. each weigh
    // more than the last; the K.O. falls in slow motion to one long sound
    const poise = o.down ? 3 : scaled >= 14 ? 2 : 1
    const ko = p.hp <= 0
    const heavy = ko || p.poise + poise >= 3 || scaled >= this.b.maxHp * 0.2
    this.shake = Math.max(this.shake, heavy ? 8 : 6)
    this.flash = 0.5
    this.flashColor = '#ff3040'
    this.hitstop = Math.max(this.hitstop, ko ? 15 : heavy ? 7 : 4)
    if (ko) this.slow = Math.max(this.slow, 0.4)
    this.sfx(ko ? 'beaten' : 'hurt', heavy ? { heavy } : undefined)
    this.addFx({ type: 'spark', x: p.x, y: p.y, z: 40, life: 0.2, color: '#ff4a5a', size: 10 })
    // LEECH drinks what the blow was worth before the stage scaled it, and never more than 4% of
    // its life a bite: a late heavy that healed a quarter of its bar per hit could not be beaten
    if (src?.affix?.has('vamp') && src.hp > 0)
      src.hp = Math.min(src.max, src.hp + Math.min(src.max * 0.04, (dmg / (src.dmgMul || 1)) * 2))
    procs.onHurt(this, scaled, src)
    const dir = o.dir ?? (src ? Math.sign(p.x - src.x) || 1 : -p.dir)
    p.poise += poise
    if (p.hp <= 0) {
      p.hp = 0
      p.launch(dir, 180, 220)
      p.dying = true
      this.stats.deaths++
      return true
    }
    // DANBI: a CHARGE and its swing take the hit and keep coming; knockdowns and a third hit in a
    // row still put her down
    if (p.armor && charging && !o.down && p.poise < 3) {
      this.addFx({ type: 'ring', x: p.x, y: p.y, z: 34, life: 0.25, color: '#ffb54a', r: 18 })
      this.pop(p.x, p.y - 84, 'ARMOR', '#ffb54a')
      p.poiseT = 1.4
      return true
    }
    if (p.armor && charging) this.pop(p.x, p.y - 84, 'ARMOR BREAK', '#ff8261')
    if (o.down || p.poise >= 3) p.launch(dir, o.kb ?? 150, 210)
    else p.stagger(dir, o.kb ?? 70)
    return true
  }
  // A CONTINUE keeps the same world. Enemy marks and stage devices
  // can hold a reference to this batter, so keep its object identity.
  continueWith(char = this.run.char, color = null) {
    const before = this.run.char
    this.run.continueRun(char, color)
    if (before !== this.run.char) {
      this.b = this.run.build
      const p = this.player,
        { x, y, dir } = p
      for (const k of Object.keys(p)) delete p[k]
      makePlayer(this, p)
      Object.assign(p, { x, y, dir })
    }
    this.respawn()
    this.player.sp = this.run.sp
  }
  // a life lost: back on your feet, and everything near you gets shoved away
  respawn() {
    const p = this.player
    p.hp = this.b.maxHp
    p.claim = 0
    this.hitGuardUntil = 0
    p.dying = false
    p.st = 'idle'
    p.t = 0
    p.z = 0
    p.vx = p.vy = p.vz = 0
    // back on her feet 48 units inside the walls and the view, never half off the screen or
    // pinned where she fell (the boss is sent to the far side below)
    p.x = clamp(p.x, Math.max(this.left, this.cam.x) + 48, Math.min(this.right, this.cam.x + VW) - 48)
    p.y = clamp(p.y, this.floor[0], this.floor[1])
    p.inv = 2.5
    p.poise = 0
    p.sp = Math.max(p.sp, 100)
    p.dodges = this.b.dodges
    this.flash = 0.8
    this.flashColor = '#ffffff'
    this.shake = 8
    this.sfx('burst')
    this.addFx({ type: 'ring', x: p.x, y: p.y, z: 20, life: 0.5, color: '#ffe14d', r: 90 })
    clearShots(this)
    for (const h of this.hazards) if (h.from) h.gone = true
    for (const e of this.enemies) {
      if (e.dead || e.def.boss) continue
      if (Math.abs(e.x - p.x) < 120)
        this.hit(e, {
          dmg: 1,
          kind: 'proc',
          proc: true,
          dir: Math.sign(e.x - p.x) || 1,
          launch: [220, 200],
          noHooks: true,
        })
    }
    if (this.boss && !this.boss.dead) {
      this.boss.st = 'move'
      this.boss.mv = null
      this.boss.hidden = false
      this.boss.moveCd = 1.6
      this.boss.z = this.boss.vz = this.boss.vx = 0
      const [lo, hi] = bigBounds(this, this.boss)
      this.boss.x = p.x < this.midX ? hi : lo
    }
  }
  // ---------- pickups ----------
  drop(x, y, kind, meal = serve(this, kind)) {
    this.pickups.push({
      x,
      y,
      z: 10,
      vz: 160,
      vx: this.fxr.range(-50, 50),
      kind,
      t: 0,
      meal,
      value: kind === 'coins' ? this.rng.int(6, 12) : 0,
    })
  }
  updatePickups(dt) {
    const p = this.player
    for (const k of this.pickups) {
      if (k.gone) continue
      k.t += dt
      // loose coins blink and go; food waits for you
      if (k.kind === 'coins' && k.t > 14 && !k.magnet) {
        k.gone = true
        continue
      }
      if (k.z > 0 || k.vz > 0) {
        k.vz -= GRAV * dt
        k.z += k.vz * dt
        k.x = clamp(k.x + k.vx * dt, this.left, this.right)
        if (k.z <= 0) {
          k.z = 0
          k.vz = k.vz < -80 ? -k.vz * 0.35 : 0
          k.vx *= 0.5
        }
      }
      if (k.t < k.catchAt) continue
      const d = Math.hypot(k.x - p.x, (k.y - p.y) * 1.8)
      if (k.magnet || (k.kind === 'coins' && d < 40 * this.b.pickReach)) {
        const s = k.magnet ? 360 : 200
        k.x += clamp(p.x - k.x, -s * dt, s * dt)
        k.y += clamp(p.y - k.y, -s * dt * 0.6, s * dt * 0.6)
      }
      // sliding or dodging scoops things up from further away
      const reach = (p.st === 'dodge' || (p.st === 'atk' && p.atk?.slide) ? 30 : 14) * this.b.pickReach
      if (k.t > 0.25 && d < reach && !p.dying && p.st !== 'dead') {
        k.gone = true
        if (this.takeFieldItem?.(k) || takeTreasure(this, k)) continue
        if (k.meal != null) {
          const drink = k.kind === 'soda'
          this.addFx({
            type: 'ring',
            x: p.x,
            y: p.y,
            z: 9,
            r: k.kind === 'chicken' ? 29 : 19,
            flat: true,
            life: 0.3,
            color: drink ? '#5ef0ff' : '#90ff7c',
          })
          this.sfx(drink ? 'fizz' : 'bite')
        }
        // food at full HP is paid in points instead of wasted
        if ((k.kind === 'rice' || k.kind === 'chicken') && p.hp >= this.b.maxHp) {
          const pts = k.kind === 'rice' ? 1000 : 2500
          this.score(pts, true)
          this.pop(p.x, p.y - 70, '+' + pts.toLocaleString('en-US'), '#ffcf3f', { meal: k.meal })
          this.sfx('coin')
          continue
        }
        if (k.kind === 'coins') {
          const n = Math.round(k.value * this.b.coinMul)
          this.run.coins += n
          this.spendCoins?.()
          this.pop(k.x, k.y - 20, '+' + n, '#ffcf3f')
          this.sfx('coin')
        } else if (k.kind === 'rice') {
          this.heal(15, k.meal)
        } else if (k.kind === 'chicken') {
          this.heal(40, k.meal)
          this.sfx('heal')
        } else if (k.kind === 'soda') {
          this.spirit(60)
          this.pop(p.x, p.y - 70, 'SPIRIT', '#5ef0ff', { meal: k.meal })
        }
        this.score(100, true)
      }
    }
  }
  // a drum takes the bat like a body does: it flies, bowls through the crowd, then bursts
  batProp(k, dir, a) {
    if (k.kind === 'jar') return batJar(this, k, dir, a)
    if (k.gim) return strikeGimmick(this, k, dir)
    if (k.kind !== 'drum' || k.fly || !a || a.kind === 'proc') return this.breakProp(k)
    k.rollIn = null
    const big = a.kind === 'charge' || a.fin
    k.fly = { vx: dir * (big ? 420 : 300), vz: big ? 170 : 130, hits: new Set() }
    k.z = 2
    k.spin = 0
    this.sfx('crack')
    this.hitstop = Math.max(this.hitstop, 4)
    this.addFx({
      type: 'spark',
      x: k.x - dir * 6,
      y: k.y,
      z: 12,
      life: 0.18,
      color: '#ffd84a',
      size: 10,
      dir,
    })
  }
  updateProps(dt) {
    for (const k of this.props) {
      if (k.kind === 'jar') {
        stepJar(this, k, dt)
        continue
      }
      if (k.rollIn && !k.gone) {
        // rolling in on its side from the edge until it slows, then it stands
        const r = k.rollIn
        k.x += r.vx * dt
        k.spin += dt * 12 * Math.sign(r.vx)
        r.vx = Math.sign(r.vx) * Math.max(0, Math.abs(r.vx) - 320 * dt)
        if (Math.abs(r.vx) < 30) {
          k.rollIn = null
          k.x = clamp(k.x, this.left + 10, this.right - 10)
          this.addFx({ type: 'dust', x: k.x, y: k.y, life: 0.3 })
          this.sfx('land')
        }
        continue
      }
      const f = k.fly
      if (!f || k.gone) continue
      k.x += f.vx * dt
      f.vz -= GRAV * dt
      k.z += f.vz * dt
      k.spin += dt * 18 * Math.sign(f.vx)
      for (const e of this.enemies) {
        if (e.dead || e.ally || e.st === 'enter' || f.hits.has(e)) continue
        if (Math.abs(e.x - k.x) < bodyW(e) + 10 && Math.abs(e.y - k.y) < 12 && k.z < e.def.h) {
          f.hits.add(e)
          this.hit(e, {
            dmg: 16,
            kind: 'fly',
            proc: true,
            combo: true,
            hs: 5,
            dir: Math.sign(f.vx) || 1,
            launch: e.def.boss ? null : [240, 190],
          })
          f.vx *= 0.8
        }
      }
      if (f.roll) {
        // rolling along the floor until it slows down
        k.z = 0
        f.vz = 0
        f.vx = Math.sign(f.vx) * Math.max(0, Math.abs(f.vx) - 220 * dt)
      } else if (k.z <= 0) {
        k.z = 0
        f.roll = true
        f.vx *= 0.85
        this.sfx('land')
        this.addFx({ type: 'dust', x: k.x, y: k.y, life: 0.3 })
      }
      if (k.x < this.left || k.x > this.right || (f.roll && Math.abs(f.vx) < 90) || f.hits.size >= 3) {
        k.x = clamp(k.x, this.left, this.right)
        k.z = 0
        this.shake = Math.max(this.shake, 2)
        this.breakProp(k)
      }
    }
  }
  breakProp(k) {
    if (k.gone) return
    k.gone = true
    const cargo = this.belt && k.kind === 'drum'
    this.sfx('break', cargo ? { district: this.stage } : {})
    const shard = cargo
      ? ['#d07248', '#f04c42', '#ffb400', '#ffa5cb', '#d84a3a', '#dba34e'][this.stage]
      : '#d84a3a'
    if (k.kind === 'box' && ['coins', 'card', 'toad'].includes(k.drop)) {
      this.addFx({ type: 'cache', chest: k.drop !== 'coins', x: k.x, y: k.y, life: 0.7 })
    }
    for (let i = 0; i < 8; i++)
      this.addFx({
        type: 'chip',
        x: k.x,
        y: k.y,
        z: 10,
        vx: this.fxr.range(-90, 90),
        vy: this.fxr.range(-140, -40),
        grav: 400,
        life: 0.6,
        color: k.kind === 'box' ? '#c98a4a' : shard,
      })
    if (k.drop === 'item') dropItem(this, k.x, k.y, this.stageItem())
    else if (k.drop === 'card') dropCard(this, k.x, k.y)
    else if (k.drop) this.drop(k.x, k.y, k.drop)
    this.score(200, true)
  }
  breakScrap(h) {
    h.batted = true
    h.gone = true
    this.sfx('break')
    this.pop(h.x, h.y - 24, 'DENIED', '#ffe14d')
    for (let i = 0; i < 6; i++)
      this.addFx({
        type: 'chip',
        x: h.x,
        y: h.y,
        z: 8,
        vx: this.fxr.range(-90, 90),
        vy: this.fxr.range(-140, -40),
        grav: 400,
        life: 0.6,
        color: '#9aa0a8',
      })
    this.score(300, true)
    this.spirit(8)
  }
  // ---------- shared geometry ----------
  inBox(e, x0, x1, y, depth, z0 = 0, z1 = 70) {
    const w = bodyW(e)
    const h = bodyH(e)
    if (e.x + w < x0 || e.x - w > x1) return false
    if (Math.abs(e.y - y) > depth) return false
    const ez = e.z || 0
    return ez <= z1 && ez + h >= z0
  }
  liveEnemies() {
    return this.enemies.filter((e) => !e.dead && !e.gone && e.st !== 'enter' && !e.ally)
  }
  // charm: it looks for work a charm can still do, so past a loaded ghost
  nearest(x, y, exclude, range = 999, charm = false) {
    let best = null,
      bd = range
    for (const e of this.enemies) {
      if (e.dead || e === exclude || e.ally || (exclude && exclude.has?.(e)) || (charm && e.loaded)) continue
      const d = Math.hypot(e.x - x, (e.y - y) * 2)
      if (d < bd) {
        bd = d
        best = e
      }
    }
    return best
  }
}
export { procs }
