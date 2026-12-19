import { drawTactics, power, stageRank } from './arcade.js'
import { beginChase, tickChase } from './chase.js'
import { spawnWarden, stepWarden } from './wardens.js'
import { swings, active, strikeSpec, facing, inReach, feedback, contactPoint } from './strikes.js'
import { updateProjectiles, bodyHits } from './collision.js'
import { startMission, tickMission, missionHit } from './missions.js'
import { resetIncident, updateIncident } from './incidents.js'
import { crowStep, variants } from './variants.js'
import { remember } from './story.js'
import { setRoute, grantPrize, updateRoad } from './roads.js'
import { cancelGrab, stepGrab, thrownBody } from './grapple.js'
import { breakCrate, equipWeapon, useWeapon, weapons } from './weapons.js'
import {
  VIEW,
  STRIDE,
  resetStreet,
  bounds,
  openStreet,
  transitStep,
  travel,
  placeGroup,
  walkIn,
} from './scroll.js'
import { clamp, stages, foes, charms, levels } from './content.js'

export const W = VIEW,
  H = 540,
  NORTH = 358,
  SOUTH = 486,
  WIDTH = W + 2 * STRIDE
const sign = (n) => (n < 0 ? -1 : 1)
const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.6)
const mag = Math.abs
const RUSH_CONTACT = 63
const rushTime = (e) => variants[e.variant]?.dash ?? (e.boss ? 0.43 : 0.275)
// Time to contact along the marked lane, before the player takes a dodge step.
export function meleeETA(e, p) {
  if (!e.hp || e.stun || e.entry || e.warden != null || !['punch', 'smash', 'rush'].includes(e.kind))
    return Infinity
  if (e.mode !== 'wind' && e.mode !== 'charge') return Infinity
  if (Math.abs(p.y - e.y) >= e.depth) return Infinity
  const front = (p.x - e.x) * e.dir
  const start = (p.x - (e.mode === 'charge' ? e.startX : e.x)) * e.dir
  if (start < -20 || start >= e.range + 8 || front < -RUSH_CONTACT) return Infinity
  if (e.kind !== 'rush') return e.clock
  const wait = e.mode === 'wind' ? e.clock : 0
  const speed = e.mode === 'wind' ? e.travel / rushTime(e) : e.dash
  return wait + Math.max(0, front - RUSH_CONTACT) / speed
}
const red = '#ff645a',
  gold = '#ffcf51',
  mint = '#5cfdec'
const cap = (a) => {
  a.x = clamp(a.x, a.minX ?? 38, a.maxX ?? WIDTH - 38)
  a.y = clamp(a.y, NORTH, SOUTH)
}
const dec = (a, keys, dt) => {
  for (const k of keys) a[k] = Math.max(0, (a[k] || 0) - dt)
}
const player = (id, kit) => {
  const max = [130, 175, 100, 120][kit]
  return {
    id,
    max,
    hp: max,
    energy: [40, 15, 15, 100][kit],
    hits: 0,
    usedLife: false,
    combo: 0,
    weapon: null,
  }
}
export class Run {
  constructor({
    duo = false,
    daily = null,
    kit = 0,
    level = 1,
    seed = Math.floor(Math.random() * 2 ** 32),
    sound = () => {},
  } = {}) {
    this.daily = daily
    if (daily) {
      level = 1
      kit = 0
      duo = false
      seed = daily.seed
    }
    this.bases = this.slams = 0
    this.seed = seed >>> 0
    this.state = this.seed
    this.kit = kit
    this.level = level
    this.rules = levels[level]
    this.sound = sound
    this.players = duo ? [player(0, kit), player(1, kit)] : [player(0, kit)]
    this.perks = daily ? [daily.starter] : kit === 2 ? [0] : kit === 3 ? [10] : []
    this.rerolls = 2
    this.score = this.kills = this.best = this.time = this.reflects = this.cleared = 0
    this.prizes = []
    this.memories = []
    this.completed = []
    this.derbyHits = 0
    this.enter(0)
  }
  rand() {
    let n = (this.state = (this.state + 0x6d2b79f5) >>> 0)
    n = Math.imul(n ^ (n >>> 15), n | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
  has(i) {
    return this.perks.includes(i)
  }
  alive() {
    return this.players.filter((p) => p.hp > 0)
  }
  enter(i, risk = false, tactic = null) {
    this.draft = 0
    this.tactic = tactic
    this.damageHits = this.slamTime = 0
    this.rank = null
    const [, , damage, hp, speed] = levels[this.level]
    const chapter = Math.floor(i / 3)
    // Ease the first nightmare boss, ramp the last two chapters on standard.
    const scale = this.level === 1 ? 1 + chapter * 0.12 : this.level === 2 && chapter === 0 ? 0.93 : 1
    this.rules = [...levels[this.level]]
    this.rules[2] =
      damage * (this.level === 2 ? scale : 1) * (this.daily?.damage ?? 1) * (tactic === 'bet' ? 1.2 : 1)
    this.rules[3] = hp * (i % 3 === 2 || this.level === 2 ? scale : 1) * (this.daily?.hp ?? 1)
    this.rules[4] = speed * Math.sqrt(scale) * (this.daily?.speed ?? 1)
    this.stage = i
    this.boss = i % 3 === 2
    this.derby = null
    setRoute(this, i, risk)
    this.phase = 'fight'
    this.intro = 2.35
    this.elapsed = this.freeze = this.cam = this.shake = this.flash = this.wave = this.delay = this.shout = 0
    this.enemies = []
    this.shots = []
    this.marks = []
    this.fx = []
    this.loot = []
    resetStreet(this)
    resetIncident(this)
    this.warden = this.kick = this.focus = this.notice = null
    this.grace = 0
    if (i % 3 === 1 && !this.road) this.boxes[2].clue = true
    this.drops = 0
    this.clearTime = 0
    this.combo = this.comboTime = 0
    for (const p of this.players) {
      if (p.hp <= 0) p.hp = Math.ceil(p.max * 0.35)
      Object.assign(p, {
        ...bounds(this),
        grab: null,
        grabCD: 0,
        grabBuffer: 0,
        x: 226 + p.id * 93,
        y: 411 + p.id * 51,
        z: 0,
        vz: 0,
        dir: 1,
        move: 0,
        walk: 0,
        attack: null,
        chain: 0,
        chainTime: 0,
        slide: 0,
        roll: 0,
        stun: 0,
        inv: 0,
        blink: 0,
        guard: this.has(8) ? (this.has(4) ? 3 : 2) : 0,
        buffer: 0,
        queued: null,
        follow: null,
        dodgeBuffer: 0,
        jumpBuffer: 0,
        ult: 0,
        vx: 0,
        after: 0,
        parry: 0,
        revive: 0,
      })
    }
    if (i === 8 && this.prizes.includes(7))
      for (const p of this.players) {
        p.energy = 100
        p.guard++
      }
    this.spawn()
    startMission(this)
  }
  make(type, x, y, elite = false) {
    const [, base, speed, damage, reach, prep, h, points] = foes[type]
    const boss = type >= 4
    const max = Math.round(
      base *
        (boss ? 1 : 1 + this.stage * 0.095) *
        (elite ? 1.5 : 1) *
        this.rules[3] *
        (this.players.length > 1 ? (boss ? 1.76 : 1.4) : 1)
    )
    const e = {
      ...bounds(this),
      type,
      boss,
      x,
      y,
      h: h * (elite ? 1.14 : 1),
      max,
      hp: max,
      speed: speed * this.rules[4],
      power: Math.round(damage * (elite ? 1.25 : 1)),
      reach,
      prep,
      points,
      elite,
      dir: -1,
      mode: 'seek',
      clock: 0,
      cd: 0.35 + this.rand() * 0.7,
      walk: this.rand() * 6,
      moving: false,
      z: 0,
      vx: 0,
      vz: 0,
      blink: 0,
      stun: 0,
      death: 0,
      turn: 0,
      enraged: false,
      poise: 0,
      side: this.rand() > 0.5 ? 1 : -1,
    }
    this.enemies.push(e)
    return e
  }
  spawn(extra = false) {
    if (extra) {
      this.delay = 0
      this.canReinforce = false
      this.reinforcements = true
      this.shout = 1.15
      this.sound('wave')
      const group = Array.from({ length: Math.ceil(this.packSize / 2) }, (_, i) =>
        i === 0 ? 3 : this.rand() < 0.65 ? 0 : 1
      )
      placeGroup(this, group, false, true)
      spawnWarden(this, this.enemies.at(-group.length))
      if (this.warden) {
        this.shout = 1.8
        this.sound('boss')
      }
      return
    }
    let group = this.zone[3][this.wave].split('').map(Number)
    if (!this.boss && (this.players.length > 1 || (this.stage > 0 && this.rand() < 0.38)))
      group.push(this.rand() < 0.55 ? 0 : 3)
    if (!this.boss && this.stage > 0 && this.wave && this.rand() < 0.55)
      group[0] = Math.floor(this.rand() * 4)
    if (!this.boss && this.stage >= 3 && this.wave >= 1) group.push(this.rand() < 0.5 ? 0 : 3)
    const first = this.wave === 0
    this.packSize = group.length
    this.go = this.crossing = this.reinforcements = false
    this.goalX = null
    this.delay = 0
    this.wave++
    this.canReinforce = !this.boss && this.wave === this.zone[3].length
    if (!first) {
      this.sound('wave')
      this.shout = 1.05
    }
    placeGroup(this, group, first, false)
  }
  // Particle positions are cosmetic. Randomness for loot and waves stays reproducible.
  effect(kind, x, y, life, color, extra = {}) {
    this.fx.push({ kind, x, y, life, max: life, color, ...extra })
  }
  text(x, y, label, color = gold, size = 17) {
    const margin = clamp(String(label).length * size * 0.55 + 7, 26, 139)
    x = clamp(x, this.cam + margin, this.cam + W - margin)
    // Give simultaneous impact numbers distinct lanes, including at the two screen edges.
    let lift = 0
    for (const f of this.fx) {
      if (f.kind !== 'text' || f.life < 0.39 || Math.abs(f.x - x) > 44) continue
      const top = f.y - 51 * (1 - f.life / f.max)
      if (Math.abs(top - y + lift) < size + 4) lift = Math.max(lift, y - top + size + 6)
    }
    this.effect('text', x, y - Math.min(lift, 56), 0.72, color, { label, size })
  }
  impact(x, y, color = gold, strong = false, dir = 1, detail = {}) {
    const power = detail.power ?? (strong ? 0.78 : 0.36)
    const frames = detail.frames ?? (strong ? 4 : 2)
    this.freeze = Math.max(this.freeze, frames / 60)
    if (!this.kick || (this.kick.power * this.kick.t) / 0.15 <= power) this.kick = { t: 0.15, power, dir }
    this.effect('spark', x, y, strong ? 0.186 : 0.134, color, { big: strong, dir, power, style: detail.kind })
    for (let i = 0; i < (strong ? 15 : 8); i++) {
      let angle = (i % 4 === 0 ? Math.PI : 0) + (Math.random() - 0.5) * 2.35 + (dir < 0 ? Math.PI : 0),
        s = 80 + Math.random() * 330
      this.effect('bit', x, y, 0.15 + Math.random() * 0.31, i % 2 ? color : '#fff5c4', {
        vx: Math.cos(angle) * s,
        vy: Math.sin(angle) * s - 64,
      })
    }
  }
  gain(p, n) {
    const before = p.energy
    p.energy = clamp(p.energy + n * (this.has(7) ? 1.6 : 1), 0, 100)
    if (before < 100 && p.energy === 100) {
      this.sound('ready')
      this.text(p.x, p.y - 152, '백호 준비!', mint, 20)
    }
  }
  heal(p, n, visible = false) {
    if (p.hp <= 0) return
    const amount = Math.min(p.max - p.hp, Math.round(n * (this.level === 0 ? 1.35 : 1)))
    p.hp += amount
    if (visible && amount) this.text(p.x, p.y - 130, '+' + amount, '#83ff8d')
  }
  addPoints(n) {
    this.score += Math.round(
      n * (this.tactic === 'bet' ? 1.8 : 1) * (this.has(14) ? 2 : 1) * (this.level === 2 ? 1.5 : 1)
    )
  }
  hit(p, e, base, force = 0, dir = p.dir, tag = 'bat') {
    if (e.hp <= 0 || (e.entry && (e.x < this.cam || e.x > this.cam + W))) return
    if (tag === 'throw' || tag === 'bash') this.loadBase(p, 1)
    const crit = this.rand() < (this.has(3) ? 0.31 : 0.06)
    const armor = e.boss && e.mode === 'wind' && tag !== 'shot' ? 0.66 : 1
    const dmg = Math.round(
      armor *
        base *
        power(this, p, tag) *
        (this.prizes.includes(1) ? 1.12 : 1) *
        (this.has(1) ? 1.24 : 1) *
        [1, 0.9, 1.2, 1][this.kit] *
        (crit ? (this.has(1) && this.has(3) ? 2.6 : 2) : 1)
    )
    e.hp = Math.max(0, e.hp - dmg)
    e.blink = 0.092
    this.combo++
    this.comboTime = 2.25
    this.best = Math.max(this.best, this.combo)
    p.hits++
    missionHit(this, p, e, tag)
    if (!e.boss) this.focus = { e, t: 1.85 }
    if (this.has(14) && this.combo % 10 === 0) this.heal(p, 5, true)
    this.addPoints(8 + Math.min(40, this.combo) * 2)
    if (tag !== 'tiger') this.gain(p, tag === 'bat' ? 3.7 : 1.5)
    if (this.has(11) && e.boss) this.heal(p, 1)
    // The bronze guardian braces against one grounded combo finisher.
    // Damage still applies. Throws and aerial or sliding blows always interrupt.
    const braced =
      e.hp > 0 &&
      e.variant === 2 &&
      !e.braced &&
      e.mode === 'wind' &&
      tag === 'bat' &&
      force === 3 &&
      p.attack?.kind === 2
    if (braced) {
      e.braced = true
      this.effect('ring', e.x, e.y - e.h * 0.5, 0.21, gold, { r: 66 })
      this.text(e.x, e.y - e.h - 20, '버티기!', gold, 19)
      this.sound('bash')
    }
    const hard = force >= 2 || crit || !e.hp
    const blocked = braced || ((e.type === 2 || e.elite) && e.mode === 'wind' && force < 2 && e.hp > 0)
    const detail = feedback(p, e, tag, force, crit, blocked)
    const touch = contactPoint(p, e, tag, dir)
    e.recoil = dir * detail.power * (e.boss ? 3.2 : blocked ? 1 : 7.4)
    this.impact(
      touch.x,
      touch.y,
      blocked ? '#aad6ff' : tag === 'tiger' ? mint : crit ? '#ff7037' : gold,
      hard,
      dir,
      detail
    )
    this.text(
      e.x + dir * 13,
      e.y - e.z - e.h * 0.88,
      dmg + (crit ? '!' : ''),
      crit ? '#ffbd37' : hard ? '#ffe45c' : '#fffbec',
      crit ? 27 : hard ? 22 : 17
    )
    this.sound(hard ? 'heavy' : 'hit', { ...detail, dir })
    if (!e.hp) {
      this.kills++
      this.addPoints(e.points * (e.elite ? 2 : 1))
      if (this.has(11)) this.heal(p, this.has(14) ? 5 : 2, true)
      e.death = e.boss ? 1.08 : 0.55
      if (e.warden != null) {
        this.shout = 0
        this.effect('ring', e.x, e.y - e.h * 0.52, 0.39, mint, { r: 125 })
        this.sound('ko')
      }
      e.mode = 'dead'
      e.vx = dir * (e.boss ? 90 : 335)
      e.vz = e.boss ? 190 : 350
      if (e.boss) {
        this.flash = 0.24
        this.freeze = Math.max(this.freeze, 0.115)
        this.sound('ko')
        this.marks = []
        this.shots = []
      } else if (this.rand() < 0.26)
        this.drop(e.x, e.y, this.rand() < 0.34 ? 12 : this.rand() < 0.45 ? 13 : 14)
    } else if (e.boss) {
      if (!e.staggerCD) e.poise += dmg
      if (e.poise >= e.max * 0.24) {
        this.cancelCast(e)
        e.poise = 0
        e.staggerCD = 6.2
        e.mode = 'seek'
        e.stun = 0.82
        e.vx = dir * 128
        e.cd = 0.4
        this.text(e.x, e.y - e.h - 16, '기절!', gold, 20)
        this.sound('break')
      }
    } else if (
      !braced &&
      e.mode !== 'grabbed' &&
      !(tag === 'weapon' && e.flying) &&
      !((e.type === 2 || e.elite) && e.mode === 'wind' && force < 2)
    ) {
      e.stun = force >= 2 ? 0.59 : 0.31
      e.vx = dir * (force === 3 ? 535 : force >= 2 ? 308 : 75)
      if (force >= 2) e.vz = force === 3 ? 360 : 245
      e.mode = 'seek'
      e.cd = Math.max(e.cd, 0.16)
    }
    if (!braced && force === 3 && !e.boss && e.mode !== 'grabbed') e.flying = { p, dir, hit: new Set([e]) }
    if (tag === 'bat' && force === 3 && this.has(0)) {
      this.effect('ring', e.x, e.y - 47, 0.34, '#ff7735', { r: 115 })
      for (const other of this.enemies)
        if (other !== e && other.hp && dist(other, e) < 145)
          this.hit(p, other, 34, 2, sign(other.x - e.x), 'blast')
    }
    if (this.has(2) && p.hits % (this.has(6) ? 3 : 5) === 0 && tag !== 'bolt') {
      const other = this.enemies.filter((t) => t !== e && t.hp).sort((a, b) => dist(a, e) - dist(b, e))[0]
      if (other) {
        this.effect('bolt', e.x, e.y - 58, 0.23, mint, { tx: other.x, ty: other.y - 65 })
        this.hit(p, other, 42, 1, sign(other.x - e.x), 'bolt')
      }
    }
  }
  loadBase(p, bit) {
    if (this.players.length !== 1 || this.bases & bit) return
    this.bases |= bit
    this.effect('ring', p.x, p.y - 55, 0.24, mint, { r: 52 })
    if (this.bases === 7) {
      this.text(p.x, p.y - 182, '만루!  3타로 홈런', gold, 21)
      this.sound('ready')
    }
  }
  grandSlam(p, target) {
    this.bases = 0
    this.slams++
    this.addPoints(1000)
    this.slamTime = 0.8
    this.sound('grand')
    this.shake = Math.max(this.shake, 7)
    this.freeze = Math.max(this.freeze, 0.11)
    this.effect('quake', target.x, target.y, 0.42, gold, { r: 240 })
    for (const e of this.enemies) {
      if (e.hp && dist(e, target) <= 240 && e.x >= this.cam && e.x <= this.cam + W)
        this.hit(p, e, 105, 3, sign(e.x - p.x), 'slam')
    }
  }
  perfectDodge(p) {
    if (p.slide <= 0.085 || p.parry) return
    p.parry = 0.6
    this.loadBase(p, 4)
    if (this.tactic === 'steal') this.heal(p, 5, true)
    this.gain(p, 17)
    this.text(p.x, p.y - 126, '절묘한 회피!', mint)
    this.effect('ring', p.x, p.y - 58, 0.23, mint, { r: 71 })
    p.roll = 0
    this.sound('reflect')
  }
  harm(p, dmg, dir, low = false) {
    if (!p.hp || this.phase !== 'fight') return
    if (p.inv > 0 || p.z > (low ? 15 : 66)) {
      this.perfectDodge(p)
      return
    }
    p.inv = 0.84
    if (p.guard) {
      p.guard--
      this.text(p.x, p.y - 139, '방어!', mint)
      this.effect('ring', p.x, p.y - 62, 0.29, mint, { r: 85 })
      this.sound('reflect')
      return
    }
    const amount = Math.round(dmg * this.rules[2] * (this.kit === 1 ? 0.85 : 1))
    cancelGrab(p)
    this.combo = this.comboTime = 0
    this.damageHits++
    p.hp = Math.max(0, p.hp - amount)
    p.stun = 0.245
    p.blink = 0.23
    p.vx = dir * 270
    p.attack = p.follow = null
    p.buffer = p.jumpBuffer = p.grabBuffer = 0
    p.chain = 0
    this.gain(p, 6)
    this.flash = 0.105
    this.impact(p.x, p.y - p.z - 71, red, true, dir, { power: 0.78, frames: 4, kind: 'hurt' })
    this.text(p.x, p.y - 131, '-' + amount, red, 23)
    this.sound('hurt', { power: 0.78, dir })
    if (!p.hp && this.has(9) && !p.usedLife) {
      p.usedLife = true
      p.hp = this.has(12) ? p.max : Math.ceil(p.max * 0.55)
      p.inv = 2
      if (this.has(12)) p.energy = 100
      this.text(p.x, p.y - 168, '환생!', mint, 26)
      this.sound('ready')
    }
    if (!p.hp) {
      p.z = 0
      p.vz = 0
    }
  }
  drop(x, y, id) {
    this.loot.push({ x: clamp(x, this.cam + 48, this.cam + W - 48), y, id, life: 10 })
  }
  attack(p, kind) {
    const dive = kind === 4
    const duration = swings[kind].duration / 60 / (this.has(13) ? 1.2 : 1)
    p.attack = { kind, t: 0, duration, hit: new Set(), swung: false, returns: 0 }
    if (dive) {
      p.vz = -645
      p.inv = Math.max(p.inv, 0.19)
    }
    p.buffer = 0
    p.chain = kind < 2 ? kind + 1 : 0
    p.chainTime = duration + 0.35
    if (this.has(6)) this.shoot(p, p.dir, 630, 11, 'knife')
  }
  shoot(who, dir, speed, damage, kind, vy = 0) {
    const owner = who.id != null ? who : null
    this.shots.push({
      x: who.x + dir * 32,
      y: who.y,
      vx: dir * speed,
      vy,
      damage,
      kind,
      owner,
      source: who,
      life: 3.6,
      hit: new Set(),
    })
    return this.shots.at(-1)
  }
  swing(p, dt) {
    const a = p.attack,
      k = a.kind
    a.t += dt
    const frac = a.t / a.duration
    const spec = strikeSpec(this, k)
    if (k === 4 && p.z > 12) {
      a.t = Math.min(a.t, (a.duration * (spec.start - 1)) / spec.duration)
      return
    }
    if (active(a)) {
      const firstContact = !a.swung
      if (firstContact) {
        a.swung = true
        this.sound('swing', { kind: spec.name, power: spec.power, dir: p.dir })
        p.x = clamp(p.x + p.dir * spec.lunge, this.cam + 38, this.cam + W - 38)
        this.effect(
          'swing',
          p.x,
          p.y - p.z,
          ((spec.end - spec.start + 1) * a.duration) / spec.duration,
          k >= 2 ? gold : '#fff9c9',
          { id: p.id, dir: p.dir, k, reach: spec.reach }
        )
        if (k === 2 && this.has(15))
          this.shoot(p, p.dir, 680, this.has(0) ? 58 : 34, this.has(0) ? 'fire' : 'ball')
        if (k === 4) {
          this.effect('quake', p.x, p.y, 0.28, mint, { r: this.has(12) ? 178 : 98 })
          this.shake = 4
        }
      }
      for (const e of this.enemies) {
        if (!e.hp || a.hit.has(e) || !inReach(spec, p, e) || e.x < this.cam || e.x > this.cam + W) continue
        a.hit.add(e)
        if (k >= 3) this.loadBase(p, 2)
        this.hit(p, e, spec.damage, spec.force, k === 4 ? sign(e.x - p.x) : p.dir)
        if (k === 2 && this.bases === 7) this.grandSlam(p, e)
      }
      if (firstContact && p.weapon) useWeapon(this, p)
      for (const b of this.boxes) {
        if (b.hp && inReach(spec, p, b)) {
          b.hp = 0
          this.impact(b.x, b.y - 25, gold)
          this.sound('break')
          breakCrate(this, b)
          if (b.clue) remember(this, Math.floor(this.stage / 3), b.x, b.y)
        }
      }
    }
    if (frac >= 1 - 1e-8) p.attack = null
  }
  ultimate(p) {
    cancelGrab(p)
    p.follow = null
    p.ult = 1.05
    p.inv = 1.35
    p.energy = 0
    p.attack = null
    p.stun = p.slide = p.z = p.vz = 0
    p.dodgeBuffer = p.jumpBuffer = 0
    this.sound('ult')
    this.flash = 0.16
    this.shots = this.shots.filter((s) => s.owner)
    this.marks = []
    this.effect('tiger', p.dir > 0 ? this.cam - 120 : this.cam + 1080, p.y, 0.93, mint, { dir: p.dir })
    this.freeze = 0.13
  }
  movePlayer(p, input, dt) {
    if (!p.hp) return
    // Reserve a single intentional next move, independently of key-repeat.
    if (p.attack && !input.dodge && !input.special && !p.grab && (input.pressed || input.jump)) {
      p.follow = { pressed: !!input.pressed, jump: !!input.jump, x: input.x || 0, y: input.y || 0 }
    } else if (!p.attack && p.follow) {
      const f = p.follow
      if (!input.dodge && !input.grab && !input.special)
        input = {
          ...input,
          x: input.x || f.x,
          y: input.y || f.y,
          pressed: input.pressed || f.pressed,
          jump: input.jump || f.jump,
        }
      p.follow = null
    }
    const { x = 0, y = 0, attack, jump, dodge, special, pressed } = input
    dec(
      p,
      [
        'inv',
        'stun',
        'roll',
        'blink',
        'chainTime',
        'buffer',
        'parry',
        'after',
        'dodgeBuffer',
        'jumpBuffer',
        'grabCD',
        'grabBuffer',
      ],
      dt
    )
    if (pressed) p.buffer = 0.16
    if (input.grab && !p.grab) {
      p.grabBuffer = 0.16
      p.grabX = x
      p.grabY = y
    }
    if (jump) p.jumpBuffer = 0.13
    if (dodge) {
      p.dodgeBuffer = Math.max(0.12, p.stun + dt * 2)
      p.dodgeX = x
      p.dodgeY = y
    }
    if (!p.chainTime) p.chain = 0
    if (p.ult > 0) {
      const prev = p.ult
      p.ult = Math.max(0, p.ult - dt)
      if (prev > 0.58 && p.ult <= 0.58) {
        this.sound('break')
        this.shake = 10
        for (const e of this.enemies) if (e.hp) this.hit(p, e, this.has(10) ? 255 : 150, 3, p.dir, 'tiger')
        if (this.has(10)) {
          this.heal(p, 15, true)
          if (this.has(7)) p.energy = Math.min(100, p.energy + 25)
        }
      }
      return
    }
    if (special && p.energy >= 100) {
      this.ultimate(p)
      return
    }
    if (special) this.text(p.x, p.y - 142, '기력 ' + Math.floor(p.energy) + ' / 100', mint, 14)
    if (p.z > 0 || p.vz > 0) {
      p.vz -= 1320 * dt
      p.z = Math.max(0, p.z + p.vz * dt)
      if (!p.z) {
        p.vz = 0
        this.effect('dust', p.x, p.y, 0.19, '#e2ddce')
      }
    }
    if (p.stun) {
      p.x += p.vx * dt
      p.vx *= 0.84
      cap(p)
      return
    }
    if (p.grab || p.grabBuffer) {
      const grip = !p.grab && !x && !y ? { ...input, x: p.grabX || 0, y: p.grabY || 0 } : input
      if (stepGrab(this, p, grip, dt, cap)) {
        p.follow = null
        return
      }
    }
    const norm = Math.max(1, Math.hypot(x, y))
    p.move = 0
    if (p.dodgeBuffer && !p.roll && !p.z) {
      p.slide = 0.218
      p.inv = Math.max(p.inv, 0.335)
      p.roll = this.has(5) ? 0.48 : 0.74
      const dx = x || y ? x : p.dodgeX,
        dy = x || y ? y : p.dodgeY
      const len = Math.hypot(dx, dy) || 1
      p.follow = null
      p.dx = dx / len || (!dy ? p.dir : 0)
      p.dy = dy / len
      if (dx) p.dir = sign(dx)
      p.dodgeBuffer = p.jumpBuffer = 0
      p.attack = null
      p.chain = 0
      p.dashHit = new Set()
      this.sound('dash')
    }
    if (p.slide > 0) {
      const from = this.has(5) ? { x: p.x, y: p.y } : null
      p.slide = Math.max(0, p.slide - dt)
      p.x += p.dx * 695 * dt
      p.y += p.dy * 414 * dt
      if (!p.after) {
        this.effect('ghost', p.x, p.y, 0.15, mint, { dir: p.dir, id: p.id })
        p.after = 0.044
      }
      if (this.has(5))
        for (const e of this.enemies)
          if (e.hp && !p.dashHit.has(e) && dist(p, e) < 86) {
            p.dashHit.add(e)
            // Wind Crane can interrupt the very hit that would confirm a perfect dodge.
            const timely = !p.parry && meleeETA(e, from) <= p.slide - 0.085 + dt
            this.hit(p, e, 26, 1)
            if (timely && (e.stun || !e.hp)) this.perfectDodge(p)
            if (this.has(13)) this.gain(p, 8)
          }
      if ((p.buffer || attack) && p.slide < 0.08) {
        p.slide = 0
        this.attack(p, 3)
      }
    } else {
      if (!p.attack) {
        if (x) p.dir = sign(x)
        if (p.jumpBuffer && !p.z) {
          p.jumpBuffer = 0
          p.vz = 517
          p.z = 2
          this.sound('jump')
        }
        if ((attack || p.buffer) && (!p.z || p.z > 38 || p.vz < 0)) {
          p.dir = facing(this, p, p.z > 0 ? 4 : p.chain, x)
          this.attack(p, p.z > 0 ? 4 : p.chain)
        }
      }
      const speed = (p.attack ? (p.attack.kind === 4 ? 0.88 : 0.45) : 1) * (this.has(13) ? 1.22 : 1)
      p.x += (x / norm) * 271 * dt * speed
      p.y += (y / norm) * 177 * dt * speed
      p.move = Math.hypot(x, y)
      p.walk += dt * p.move * speed * 13
      if (p.attack) this.swing(p, dt)
    }
    cap(p)
    const other = this.players[1 - p.id]
    if (other?.hp) p.x = clamp(p.x, other.x - 785, other.x + 785)
    for (const item of this.loot)
      if (item.life > 0 && dist(p, item) < 58 && p.z < 36) {
        if (item.id === 12 && p.hp === p.max) continue
        if (item.id === 13 && p.energy >= 100) continue
        if (weapons[item.id]) equipWeapon(this, p, item.id)
        if (item.id === 12) this.heal(p, 26, true)
        if (item.id === 13) {
          const old = Math.floor(p.energy)
          this.gain(p, 30)
          this.text(p.x, p.y - 127, '기력 +' + (Math.floor(p.energy) - old), mint, 14)
        }
        if (item.id === 14) {
          const old = this.score
          this.addPoints(350)
          this.text(p.x, p.y - 133, '+' + (this.score - old), gold)
        }
        item.life = 0
        this.sound('loot')
      }
  }

  pattern(e) {
    const seq = [
      ['smash', 'rush', 'smash', 'rain'],
      ['fan', 'rain', 'fan', 'warp'],
      ['rush', 'smash', 'fan', 'rain', 'rush'],
    ]
    if (!e.boss) return variants[e.variant]?.attack ?? ['punch', 'orb', 'smash', 'rush'][e.type]
    const a = seq[e.type - 4]
    return a[e.turn % a.length]
  }
  cancelCast(e) {
    if (e.mode === 'wind') this.marks = this.marks.filter((m) => m.caster !== e)
  }
  warn(e, p, kind) {
    const move = variants[e.variant]
    e.mode = 'wind'
    e.kind = kind
    e.turn++
    e.clock = e.wind =
      (((move?.prep ?? e.prep) + (kind === 'rain' ? 0.14 : 0)) * (e.enraged ? 0.78 : 1)) /
      Math.sqrt(this.level === 1 ? 1 : this.rules[4])
    if (e.variant === 0) e.burst = 0
    e.tx = p.x
    e.ty = p.y
    // The warning extends from -20 through range + 8. Include the leading hitbox.
    e.travel = kind === 'rush' ? (move?.travel ?? (e.boss ? 396 : 208)) : 0
    e.range = kind === 'rush' ? e.travel + RUSH_CONTACT - 8 : (move?.range ?? e.reach)
    e.depth = move?.depth ?? (kind === 'smash' ? 53 : e.boss ? 42 : 32)
    // An enraged caster commits to a readable pattern instead of random circles.
    // The same marks drive both the expanding warning and the eventual hit.
    if (this.level && e.enraged && kind === 'rain' && e.type >= 5) {
      const moon = e.type === 5
      e.wind = e.clock = moon ? 0.82 : 0.72
      const mark = (x, y, delay) => {
        const time = e.wind + delay
        this.marks.push({ x, y, time, max: time, damage: e.power, dir: sign(x - e.x), r: 72, caster: e })
      }
      if (moon) {
        for (let i = 0; i < 8; i++) mark(this.cam + 60 + 120 * i, p.y, 0.08)
      } else {
        // Sweep toward the roomier side, leaving the opposite side open.
        const d = p.x < this.cam + W / 2 ? 1 : -1
        for (let i = 0; i < 3; i++) {
          for (const y of [388, 456]) mark(p.x + d * i * 126, y, 0.08 + i * 0.23)
        }
      }
    } else if (kind === 'rain' || kind === 'warp') {
      for (const target of this.alive()) {
        const n = kind === 'warp' ? 1 : e.enraged ? 5 : 3
        for (let j = 0; j < n; j++) {
          const x = clamp(target.x + Math.ceil(j / 2) * 126 * (j % 2 ? 1 : -1), e.minX, e.maxX)
          const y = j ? NORTH + this.rand() * (SOUTH - NORTH) : target.y
          const time = e.wind + 0.1 + j * 0.13
          this.marks.push({
            x,
            y,
            time,
            max: time,
            damage: e.power,
            dir: sign(x - e.x),
            r: kind === 'warp' ? 107 : 83,
            caster: e,
          })
        }
      }
    }
    if (e.boss || kind === 'orb' || kind === 'rush' || kind === 'fan' || e.variant === 2) this.sound('warn')
  }
  strike(e) {
    e.mode = 'recover'
    e.clock = e.boss ? 0.47 : 0.5
    const k = e.kind
    if (k === 'rain' || k === 'warp') for (const m of this.marks) if (m.caster === e) m.caster = null
    if (k === 'rush') {
      e.mode = 'charge'
      e.clock = rushTime(e)
      e.dash = e.travel / e.clock
      e.startX = e.x
      e.struck = new Set()
    } else if (k === 'orb' || k === 'fan') {
      const speed = e.boss ? (e.enraged ? 358 : 290) : 245
      const vy = clamp(((e.ty - e.y) * speed) / Math.max(100, mag(e.tx - e.x)), -140, 140)
      const spread =
        variants[e.variant]?.spread ??
        (k === 'orb' ? [0] : e.enraged ? [-130, -65, 0, 65, 130] : [-82, 0, 82])
      // A volley holds one shared drop of life water, even if both heroes reflect it.
      const water = e.boss && e.type === 5 && k === 'fan' ? { taken: false } : null
      for (const offset of spread) {
        const shot = this.shoot(e, e.dir, speed, e.power, k, vy + offset)
        if (water) shot.water = water
      }
      this.sound('orb')
    } else if (k === 'warp') {
      this.effect('ring', e.x, e.y - 60, 0.35, '#e086ff', { r: 112 })
      e.x = clamp(e.tx - e.dir * 69, e.minX + 7, e.maxX - 7)
      e.y = e.ty
      this.effect('ring', e.x, e.y - 60, 0.35, '#e086ff', { r: 112 })
    } else if (k !== 'rain') {
      for (const p of this.alive()) {
        const dx = (p.x - e.x) * e.dir
        if (dx >= -20 && dx < e.range + 8 && mag(p.y - e.y) < e.depth)
          this.harm(p, e.power, e.dir, k === 'smash')
      }
      if (k === 'smash') {
        this.effect('quake', e.x + e.dir * e.range * 0.6, e.y, 0.25, red, { r: e.range * 0.7 })
        this.shake = 4
        this.sound('thud')
      } else this.sound('swing')
    }
  }
  enemy(e, dt) {
    dec(e, ['cd', 'stun', 'blink', 'death', 'staggerCD'], dt)
    if (e.mode === 'grabbed') return
    if (e.z > 0 || e.vz > 0) {
      e.vz -= 1050 * dt
      e.z = Math.max(0, e.z + e.vz * dt)
    }
    if (e.flying?.thrown) return thrownBody(this, e, dt, cap)
    if (e.stun || e.z > 0 || !e.hp) {
      const fromX = e.x,
        fromY = e.y
      e.x += e.vx * dt
      e.vx *= e.flying ? 0.977 : 0.926
      cap(e)
      bodyHits(this, e, fromX, fromY)
      return
    }
    e.flying = null
    const p = this.alive().sort((a, b) => dist(a, e) - dist(b, e))[0]
    if (!p) return
    if (e.warden != null) return stepWarden(this, e, p, dt)
    if (e.boss && !e.enraged && e.hp <= e.max * 0.48) {
      this.cancelCast(e)
      e.enraged = true
      if (this.level && e.type >= 5) e.turn = e.type === 5 ? 1 : 3
      e.mode = 'seek'
      e.cd = 0.54
      e.stun = 0.43
      this.sound('warn')
      this.text(e.x, e.y - e.h - 16, '격노!', red, 26)
      this.effect('ring', e.x, e.y - 76, 0.55, red, { r: 150 })
      if (e.type === 4) this.make(0, clamp(e.x + 220, 60, this.width - 60), 450)
      if (e.type === 5) this.make(3, clamp(e.x - 310, 60, this.width - 60), 380)
      if (e.type === 6) {
        this.make(1, clamp(e.x + 250, 60, this.width - 60), 461)
        this.make(3, clamp(e.x - 250, 60, this.width - 60), 370).variant = 3
      }
      return
    }
    e.clock -= dt
    e.moving = false
    if (e.mode === 'wind') {
      if (e.clock <= 0) this.strike(e)
      return
    }
    if (e.mode === 'charge') {
      e.x = e.startX + e.dir * (e.travel - e.dash * Math.max(0, e.clock))
      cap(e)
      // Resolve a rushing tiger front to back. An exact tie goes to the counter,
      // so the same play protects a partner from either controller slot.
      const targets = this.alive()
      if (e.type === 6 && targets.length > 1) {
        const dodging = (p) => Number(p.slide > 0.085 && !p.parry)
        targets.sort((a, b) => e.dir * (a.x - b.x) || dodging(b) - dodging(a))
      }
      for (const target of targets) {
        const along = (target.x - e.startX) * e.dir
        if (
          along >= -20 &&
          along < e.range + 8 &&
          !e.struck.has(target) &&
          mag(target.x - e.x) < RUSH_CONTACT &&
          mag(target.y - e.y) < e.depth
        ) {
          e.struck.add(target)
          const evade = e.boss && e.type === 6 && target.slide > 0.085 && !target.parry
          this.harm(target, e.power, e.dir)
          if (evade && target.parry) {
            e.mode = 'seek'
            e.stun = 0.72
            e.cd = 0.51
            e.vx = e.dir * 246
            this.effect('quake', e.x, e.y, 0.27, mint, { r: 106 })
            this.text(e.x, e.y - e.h - 17, '빈틈!', gold, 20)
            this.sound('break')
            return
          }
        }
      }
      if (e.clock <= 0) {
        e.mode = 'recover'
        e.clock = e.variant === 3 ? 0.72 : 0.55
      }
      return
    }
    if (e.mode === 'recover') {
      if (e.clock <= 0) {
        e.mode = 'seek'
        e.cd =
          ((e.boss ? (e.type === 4 ? 0.42 : 0.26) : 0.48 + this.rand() * 0.49) * (e.enraged ? 0.6 : 1)) /
          this.rules[4]
      }
      return
    }
    const dx = p.x - e.x,
      dy = p.y - e.y
    e.dir = sign(dx)
    const k = this.pattern(e)
    const far = ['fan', 'orb', 'rain', 'warp'].includes(k)
    const reach =
      variants[e.variant]?.trigger ??
      (far ? (e.boss ? 580 : 440) : k === 'rush' ? (e.boss ? 365 : 166) : e.reach)
    const can = mag(dx) < reach && mag(dy) < (far ? 100 : e.boss ? 38 : 28)
    const limit = this.players.length + 1 + (this.stage >= 5 ? 1 : 0)
    const busy = this.enemies.filter((t) => t.mode === 'wind' || t.mode === 'charge').length
    const onScreen = e.x > this.cam + 12 && e.x < this.cam + W - 12
    if (can && onScreen && !e.cd && busy < limit && this.elapsed > (e.boss ? 0.8 : 1.18)) {
      this.warn(e, p, k)
      return
    }
    let moveX = mag(dx) > reach * 0.74 ? e.dir : 0
    if (far && mag(dx) < 170 && e.cd > 0.12 && e.x > this.cam + 80 && e.x < this.cam + W - 80) moveX = -e.dir
    if (!onScreen) moveX = e.dir
    let moveY = mag(dy) > 12 ? sign(dy) : 0
    if (!far && mag(dx) > reach * 1.25 && busy >= limit) moveY = sign(p.y + e.side * 65 - e.y)
    const sp = e.speed * (e.enraged ? 1.22 : 1) * (mag(dx) > 450 ? 1.54 : 1)
    const burst = e.variant === 0 ? crowStep(this, e, dx, dy, dt) : 1
    e.x += moveX * sp * burst * dt
    e.y += moveY * sp * 0.64 * dt
    e.moving = !!(moveX || moveY)
    if (e.moving) e.walk += dt * 10
    cap(e)
  }
  projectiles(dt) {
    updateProjectiles(this, dt)
  }
  beginDerby() {
    if (this.stage === 2) return beginChase(this)
    this.phase = 'bonus'
    this.fx = []
    this.derby = {
      n: 0,
      hits: 0,
      results: [],
      t: 0,
      wait: 2.15,
      swing: 0,
      flight: false,
      label: '',
      ball: null,
    }
    this.sound('wave')
  }
  finishDerby() {
    if (this.phase !== 'bonus') return
    if (this.derby.hits >= 3) this.rerolls++
    if (this.derby.hits >= 4) remember(this, Math.floor(this.stage / 3))
    if (this.derby.hits === 5) for (const p of this.players) p.energy = 100
    this.phase = 'pick'
    this.offer()
  }
  bonusTick(dt, inputs) {
    const b = this.derby
    b.t += dt
    b.wait -= dt
    b.swing = Math.max(0, b.swing - dt)
    b.pop = Math.max(0, (b.pop || 0) - dt)
    if (!b.flight && b.wait <= 0) {
      if (b.n === 5) {
        this.finishDerby()
        return
      }
      b.n++
      b.flight = true
      b.label = ''
      const speed = [438, 544, 476, 610, 577][b.n - 1] + this.rand() * 65 + (this.stage === 5 ? 56 : 0)
      b.ball = { x: 759, y: 345, speed, hit: false }
      this.sound('orb')
    }
    const ball = b.ball
    if (inputs.some((i) => i?.pressed) && !b.swing) {
      b.swing = 0.39
      this.sound('swing')
    }
    if (!ball) return
    if (ball.hit) {
      ball.x += dt * 950
      ball.y -= dt * 657
    } else if (b.flight) {
      ball.x -= ball.speed * dt
      const f = (759 - ball.x) / 483
      ball.y = 345 + f * 4 - 65 * Math.sin(f * Math.PI)
      const gap = Math.abs(ball.x - 292)
      if (b.swing > 0.3 && gap < 66) {
        ball.hit = true
        b.hits++
        b.results.push(true)
        this.derbyHits++
        const perfect = gap < 25
        const old = this.score
        this.addPoints(perfect ? 1500 : 750)
        b.label = (perfect ? '장외 홈런!  +' : '안타!  +') + (this.score - old)
        this.impact(ball.x, ball.y, perfect ? gold : mint, true)
        this.sound('reflect')
        b.pop = 0.74
        b.flight = false
        b.wait = 1.1
      } else if (ball.x < 190) {
        b.ball = null
        b.results.push(false)
        b.label = '스트라이크!'
        b.pop = 0.7
        b.flight = false
        b.wait = 0.94
        this.sound('back')
      }
    }
  }
  offer(old = []) {
    // Daily offers depend on stage and reroll count, never on crits or drops.
    const state = this.state
    if (this.daily) this.state = (this.seed + Math.imul(this.stage * 32 + this.draft++, 0x9e3779b9)) >>> 0
    this.tactics = drawTactics(this.state)
    const pool = charms.map((_, i) => i).filter((i) => !this.has(i) && !old.includes(i))
    this.cards = Array.from({ length: 3 }, () => pool.splice(Math.floor(this.rand() * pool.length), 1)[0])
    if (this.daily) this.state = state
  }
  reroll() {
    if (this.phase !== 'pick' || !this.rerolls) return
    this.rerolls--
    this.offer(this.cards)
    this.sound('loot')
  }
  choose(index, risk = false) {
    if (this.phase !== 'pick' || !Number.isInteger(this.cards[index])) return
    const perk = this.cards[index]
    this.perks.push(perk)
    for (const p of this.players) {
      if (!p.hp) p.hp = Math.ceil(p.max * 0.35)
      if (perk === 4) {
        p.max += 35
        this.heal(p, 45)
      }
      if (perk === 7) this.gain(p, 25)
      this.heal(p, this.boss ? 32 : 9)
    }
    this.enter(this.stage + 1, risk, this.tactics?.[index])
    this.sound(this.boss ? 'boss' : 'start')
  }
  tick(dt, inputs = []) {
    if (['pick', 'lost', 'won'].includes(this.phase)) return
    if (this.kick && (this.kick.t -= dt) <= 0) this.kick = null
    this.shake = Math.max(0, this.shake - 36 * dt)
    this.flash = Math.max(0, this.flash - dt)
    if (this.freeze > 0) {
      this.freeze = this.freeze <= dt + 1e-9 ? 0 : this.freeze - dt
      if (this.phase === 'fight')
        for (const p of this.players) {
          const i = inputs[p.id]
          if (i) {
            for (const k of ['pressed', 'jump', 'dodge', 'special', 'grab'])
              if (i[k]) (p.queued ??= {})[k] = true
            if (i.dodge || (!p.queued?.dodge && (i.grab || (!p.queued?.grab && (i.pressed || i.jump))))) {
              p.queued.x = i.x || 0
              p.queued.y = i.y || 0
            }
          }
        }
      return
    }
    for (const f of this.fx) f.life -= dt
    this.fx = this.fx.filter((f) => f.life > 0)
    if (this.phase === 'bonus') {
      if (this.derby?.kind === 'chase') tickChase(this, dt, inputs)
      else this.bonusTick(dt, inputs)
      return
    }
    if (this.phase === 'clear' || this.phase === 'dying') {
      this.clearTime += dt
      if (this.clearTime >= 1.58) {
        if (this.phase === 'dying') this.phase = 'lost'
        else if (this.stage === stages.length - 1) this.phase = 'won'
        else if (this.boss) this.beginDerby()
        else {
          this.phase = 'pick'
          this.offer()
        }
      }
      return
    }
    if (this.transit) {
      transitStep(this, dt)
      return
    }
    this.elapsed += dt
    this.time += dt
    dec(this, ['intro', 'shout', 'comboTime', 'slamTime'], dt)
    if (!this.comboTime) this.combo = 0
    if (this.boss && this.enemies.some((e) => e.mode === 'wind')) this.intro = 0
    for (const p of this.players) {
      const i = inputs[p.id] || {}
      this.movePlayer(p, p.queued ? { ...i, ...p.queued } : i, dt)
      p.queued = null
    }
    const living = this.alive()
    travel(this, living, inputs, dt)
    for (const e of this.enemies) {
      if (
        e.entry &&
        walkIn(
          e,
          dt,
          living.some((p) => p.ult > 0.58)
        )
      )
        continue
      this.enemy(e, dt)
      if (!e.hp || e.stun || e.mode === 'charge' || e.mode === 'wind') continue
      for (const p of living) {
        if (p.z > 35 || p.slide || Math.abs(e.y - p.y) > 32) continue
        const gap = (e.boss ? 79 : e.type === 2 ? 64 : 54) - Math.abs(e.x - p.x)
        if (gap > 0) {
          const dir = sign(e.x - p.x)
          e.x += dir * gap * 0.32
          cap(e)
          if (e.x === e.minX || e.x === e.maxX) {
            p.x -= dir * gap * 0.28
            cap(p)
          }
        }
      }
    }
    for (const e of this.enemies)
      if (e.hp && !e.entry && e.mode === 'seek' && !e.stun) {
        for (const o of this.enemies)
          if (e !== o && o.hp && mag(e.x - o.x) < 56 && mag(e.y - o.y) < 25) {
            e.y += sign(e.y - o.y) * dt * 29
            e.x += sign(e.x - o.x) * dt * 50
          }
        cap(e)
      }
    this.enemies = this.enemies.filter((e) => e.hp || e.death > 0)
    updateIncident(this, dt)
    updateRoad(this, dt)
    if (!this.enemies.some((e) => e.hp)) {
      this.shots = this.shots.filter((s) => s.owner)
      this.marks = []
    }
    this.projectiles(dt)
    this.loot = this.loot.filter((i) => (i.life -= dt) > 0)
    tickMission(this, dt)
    if (this.focus && (this.focus.t -= dt) <= 0) this.focus = null
    if (this.notice && (this.notice.t -= dt) <= 0) this.notice = null
    if (!this.alive().length) {
      this.phase = 'dying'
      this.sound('lost')
    } else if (this.canReinforce && !this.enemies.some((e) => e.hp)) {
      this.delay += dt
      if (this.delay >= 0.6) this.spawn(true)
    } else if (!this.enemies.length) {
      if (this.wave < this.zone[3].length) {
        openStreet(this)
      } else {
        if (this.boxes.some((b) => b.clue && b.hp) && this.grace < 4) {
          this.grace += dt
          return
        }
        this.go = false
        this.phase = 'clear'
        if (this.mission?.status === 'done') this.completed.push(this.stage)
        if (this.road) remember(this, Math.floor(this.stage / 3))
        const [rank, points] = stageRank(this.damageHits, this.mission?.status === 'done')
        const before = this.score
        this.addPoints(points)
        this.rank = { rank, bonus: this.score - before }
        this.cleared = this.stage + 1
        grantPrize(this)
        this.addPoints(500 + this.stage * 100 + Math.max(0, 1200 - Math.floor(this.elapsed) * 15))
        this.sound('clear')
        this.shots = []
        this.marks = []
      }
    }
  }
}
