// One room of combat. Pure logic: no DOM, so tests and bots can run it headless.
import { Rng, clamp, W, H, VW, VH } from '../core/util.js'
import { FLOOR, FLOOR_BOTTOM } from '../data/stages.js'
import { makePlayer, updatePlayer } from './player.js'
import { spawnEnemy, updateEnemy } from './enemy.js'
import { updateShots, updateHazards } from './shots.js'
import * as procs from './procs.js'

export const DT = 1 / 60
export const GRAV = 1150
export const LEFT = 12,
  RIGHT = W - 12

export class World {
  constructor(run, room) {
    this.run = run
    this.room = room
    this.b = run.build
    this.rng = new Rng(room.seed >>> 0)
    this.fxr = new Rng((room.seed ^ 0x9e3779b9) >>> 0)
    this.floor = [(FLOOR[room.plate] ?? 182) + 6, FLOOR_BOTTOM]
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
    this.stats = { kills: 0, hurt: 0, perfect: 0, reflect: 0, homer: 0, strike: 0, damage: 0, noHit: true }
    this.phase = 'intro'
    this.phaseT = 0
    this.result = null
    this.wave = -1
    this.queue = []
    this.player = makePlayer(this)
    this.boss = null
    this.lastBoss = null
    // the camera is part of the sim so enemies can tell whether they are on screen
    this.cam = { x: clamp(this.player.x - VW / 2, 0, W - VW), y: H - VH }
    procs.roomStart(this)
    this.setupProps()
  }
  get stage() {
    return this.room.stage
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
  pop(x, y, text, color = '#fff6e0', o = {}) {
    this.addFx({ type: 'text', x, y, text, color, life: o.life || 0.8, big: o.big, vy: o.vy ?? -26 })
  }
  setupProps() {
    if (this.room.kind === 'boss' || this.room.kind === 'bonus') return
    const n = this.room.kind === 'elite' ? 1 : this.rng.int(1, 2)
    for (let i = 0; i < n; i++) {
      const x = this.rng.range(90, 390),
        y = this.rng.range(this.floor[0] + 8, this.floor[1] - 6)
      this.props.push({ x, y, hp: 1, kind: this.rng.chance(0.5) ? 'box' : 'drum', drop: this.rollDrop() })
    }
  }
  rollDrop() {
    const r = this.rng.next()
    return r < 0.45 ? 'rice' : r < 0.6 ? 'chicken' : r < 0.8 ? 'soda' : 'coins'
  }
  // ---------------------------------------------------------------
  step(inp) {
    const p = this.player
    p.feed(inp)
    if (this.hitstop > 0) {
      this.hitstop--
      return
    }
    const dt = DT
    this.time += dt
    this.phaseT += dt
    if (this.slow > 0) this.slow = Math.max(0, this.slow - dt)
    const edt = this.slow > 0 ? dt * 0.3 : dt
    this.shake = Math.max(0, this.shake - dt * 30)
    this.flash = Math.max(0, this.flash - dt * 4)
    if (this.banner) {
      this.banner.t -= dt
      if (this.banner.t <= 0) this.banner = null
    }
    if (this.comboT > 0) {
      this.comboT -= dt
      if (this.comboT <= 0) this.endCombo()
    }
    this.director(dt)
    updatePlayer(this, p, dt)
    this.updateCamera(dt)
    for (const e of this.enemies) updateEnemy(this, e, edt)
    updateShots(this, edt, dt)
    updateHazards(this, dt)
    this.updatePickups(dt)
    procs.tick(this, dt)
    for (const f of this.fx) {
      f.t += dt
      if (f.vx) f.x += f.vx * dt
      if (f.vy) f.y += f.vy * dt
      if (f.grav) f.vy += f.grav * dt
    }
    this.fx = this.fx.filter((f) => f.t < f.life)
    this.enemies = this.enemies.filter((e) => !e.gone)
    this.shots = this.shots.filter((s) => !s.gone)
    this.hazards = this.hazards.filter((h) => !h.gone)
    this.pickups = this.pickups.filter((k) => !k.gone)
    this.props = this.props.filter((k) => !k.gone)
  }
  // Dead-zone follow: the player can roam the middle of the view without moving it. A live
  // boss pulls the frame toward the midpoint so both stay in shot when they can. The view
  // rises to fit a tall boss under the HUD.
  updateCamera(dt) {
    const p = this.player,
      c = this.cam
    let tx = c.x
    const lo = c.x + VW * 0.36,
      hi = c.x + VW * 0.64
    if (p.x < lo) tx = p.x - VW * 0.36
    else if (p.x > hi) tx = p.x - VW * 0.64
    const b = this.boss && !this.boss.dead && this.boss.st !== 'enter' ? this.boss : null
    if (b) tx = clamp((p.x + b.x) / 2 - VW / 2, p.x - VW + 56, p.x - 56)
    tx = clamp(tx, 0, W - VW)
    let top = H - VH
    for (const e of this.enemies)
      if (e.def.boss && !e.dead) top = Math.min(top, e.y - e.z - e.def.h * (e.scale || 1) - 34)
    const ty = clamp(top, 0, H - VH)
    c.x += (tx - c.x) * Math.min(1, dt * 6)
    c.y += (ty - c.y) * Math.min(1, dt * 3)
  }
  onScreen(x, m = 0) {
    return x > this.cam.x + m && x < this.cam.x + VW - m
  }
  // ---------- waves ----------
  director(dt) {
    if (this.phase === 'intro') {
      if (this.phaseT > (this.room.introTime ?? 1.1)) {
        this.phase = 'fight'
        this.phaseT = 0
        this.nextWave()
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
      }
      for (const q of this.queue) q.delay -= dt
      const ready = this.queue.filter((q) => q.delay <= 0)
      for (const q of ready) {
        this.queue.splice(this.queue.indexOf(q), 1)
        this.spawn(q)
      }
      const alive = this.enemies.filter((e) => !e.dead && !e.ally).length
      const waves = this.room.waves
      if (!this.queue.length && this.wave < waves.length - 1) {
        const w = waves[this.wave]
        if (alive <= (w.next ?? 1)) this.nextWave()
      } else if (!this.queue.length && alive === 0 && this.wave >= waves.length - 1) {
        this.phase = 'clear'
        this.phaseT = 0
        this.onClear()
      }
      return
    }
    if (this.phase === 'clear') {
      // vacuum up loose coins and food
      for (const k of this.pickups) k.magnet = true
      if (this.phaseT > (this.room.kind === 'boss' ? 3.2 : 1.6) && !this.pickups.length) this.result = 'clear'
      if (this.phaseT > 5) this.result = 'clear'
    }
  }
  nextWave() {
    this.wave++
    const w = this.room.waves[this.wave]
    w.list.forEach((s, i) => this.queue.push({ ...s, delay: (s.delay ?? i * 0.45) + (w.delay || 0) }))
  }
  spawn(q) {
    const side = q.side || (this.rng.chance(0.5) ? 'L' : 'R')
    // walk-ins start just outside the view, not the room, so nobody takes three seconds to arrive
    const c = this.cam
    let x = side === 'L' ? c.x - 24 : side === 'R' ? c.x + VW + 24 : this.rng.range(c.x + 40, c.x + VW - 40)
    const y = clamp(q.y ?? this.rng.range(this.floor[0] + 6, this.floor[1] - 4), this.floor[0], this.floor[1])
    const e = spawnEnemy(this, q.type, x, y, q)
    if (side === 'T') {
      e.z = 160
      e.st = 'air'
      e.vz = -40
    }
    this.enemies.push(e)
    if (e.def.boss) this.boss = e
    return e
  }
  onClear() {
    const p = this.player
    this.sfx(this.room.kind === 'boss' ? 'burst' : 'power')
    this.slow = 0
    for (const s of this.shots) if (s.owner !== 'p') s.gone = true
    this.endCombo()
    if (this.b.has.has('bento')) this.heal(6)
    if (this.room.kind === 'bonus') {
      this.say('TIME UP', '#5ef0ff', this.stats.homer + ' HOME RUNS', 2)
      this.score(this.stats.homer * 2000, true)
    } else if (this.stats.noHit) {
      this.say('PERFECT', '#ffe14d', 'NO DAMAGE  +5000', 2)
      this.score(5000, true)
    } else this.say(this.room.kind === 'boss' ? 'K.O.' : 'CLEAR', '#fff6e0', null, 1.6)
    p.inv = Math.max(p.inv, 3)
  }
  // ---------- scoring / combo ----------
  score(n, raw = false) {
    const mult = raw ? 1 : 1 + Math.min(this.combo, 100) / 50
    this.run.addScore(Math.round(n * mult * this.b.scoreMul))
  }
  addCombo() {
    this.combo++
    this.comboT = 2.4
    if (this.combo > this.comboPeak) this.comboPeak = this.combo
    if (this.combo > this.run.bestCombo) this.run.bestCombo = this.combo
  }
  endCombo() {
    if (this.combo >= 10) {
      const bonus = this.combo * 20
      this.run.addScore(Math.round(bonus * this.b.scoreMul))
    }
    this.combo = 0
    this.comboT = 0
  }
  heal(n) {
    const p = this.player
    const amt = Math.round(n * this.b.healMul)
    const before = p.hp
    p.hp = Math.min(this.b.maxHp, p.hp + amt)
    if (p.hp > before) this.pop(p.x, p.y - 70, '+' + (p.hp - before), '#7dff9a')
  }
  spirit(n) {
    const p = this.player
    const before = p.sp
    p.sp = Math.min(300, p.sp + n * this.b.spiritGain)
    if (Math.floor(before / 100) < Math.floor(p.sp / 100)) this.sfx('ready')
  }
  // ---------- damage: player -> enemy ----------
  // info: {dmg, kind, dir, launch:[vx,vz], kb, stun, hs, proc, crit, breaks, color, spark}
  hit(e, info) {
    if (e.dead || e.gone || e.ally) return false
    if (e.inv > 0 || e.hidden || e.st === 'enter' || e.st === 'getup') return false
    const p = this.player
    const direct = !info.proc
    let dmg = info.dmg * this.b.dmg
    if (info.kind === 'bat') dmg *= this.b.batMul
    if (info.fin) dmg *= this.b.finMul
    if (info.kind === 'air') dmg *= this.b.airMul
    if (info.kind === 'special') dmg *= this.b.specialMul
    if (info.kind === 'throw' || info.kind === 'fly') dmg *= this.b.throwMul
    if (e.burn > 0 && this.b.has.has('furnace')) dmg *= 1.35
    let crit = info.crit
    if (direct && !crit) {
      if (p.critNext) {
        crit = true
        p.critNext = false
      } else crit = this.rng.chance(this.b.crit)
    }
    if (crit) dmg *= this.b.critMul
    // shields: the gold guard blocks from the front unless broken
    const dir = info.dir ?? Math.sign(e.x - p.x) ?? 1
    if (
      e.def.shield &&
      !e.guardBroken &&
      e.st !== 'air' &&
      e.st !== 'down' &&
      e.st !== 'hurt' &&
      !info.breaks &&
      info.kind !== 'proc'
    ) {
      const front = Math.sign(p.x - e.x) === e.dir && info.kind !== 'air' && info.kind !== 'special'
      if (front) {
        dmg *= 0.15
        e.guardHits = (e.guardHits || 0) + 1
        this.addFx({
          type: 'spark',
          x: e.x - e.dir * 10,
          y: e.y,
          z: 38,
          life: 0.2,
          color: '#ffd24a',
          size: 8,
        })
        this.sfx('shield')
        if (e.guardHits >= 4) this.breakGuard(e)
        else {
          e.vx = -e.dir * 60 // the hit shoves the guard back behind its shield
          e.hp -= Math.max(1, Math.round(dmg))
          this.pop(e.x, e.y - e.def.h - 4, 'GUARD', '#ffd24a')
          if (direct) this.hitstop = Math.max(this.hitstop, 2)
          return true
        }
      }
    }
    if (info.breaks && e.def.shield && !e.guardBroken) this.breakGuard(e)
    if (e.affix?.has('iron') && !info.proc) dmg *= 0.7
    dmg = Math.max(1, Math.round(dmg))
    e.hp -= dmg
    e.flash = 0.12
    e.lastHitBy = info.kind
    this.stats.damage += dmg
    if (this.run.settings?.numbers !== false)
      this.addFx({
        type: 'num',
        x: e.x + this.fxr.range(-6, 6),
        y: e.y,
        z: (e.z || 0) + e.def.h * 0.75,
        text: String(dmg),
        color: crit ? '#ffe14d' : info.color || '#ffffff',
        crit,
        life: 0.62,
        vz: 60,
      })
    if (direct || info.combo) {
      this.addCombo()
      this.score(10 + dmg)
      this.spirit(info.kind === 'special' ? 0 : 4)
    }
    if (direct) {
      const hs = (info.hs ?? 3) + (crit ? 2 : 0)
      this.hitstop = Math.max(this.hitstop, hs)
      this.addFx({
        type: 'spark',
        x: e.x - dir * 4,
        y: e.y,
        z: (e.z || 0) + e.def.h * 0.55,
        life: 0.16 + hs * 0.01,
        color: crit ? '#ffe14d' : info.spark || '#ffffff',
        size: 6 + hs,
        dir,
      })
      if (info.hs >= 6) this.shake = Math.max(this.shake, info.hs * 0.9)
      this.sfx(info.fin ? 'crack' : info.kind === 'air' ? 'heavy' : 'hit', {
        pitch: 0.9 + this.fxr.next() * 0.3,
      })
    }
    this.react(e, info, dir, dmg)
    if (e.hp <= 0) this.kill(e, info)
    else if (direct && !info.noHooks) procs.onHit(this, e, info)
    return true
  }
  breakGuard(e) {
    e.guardBroken = true
    e.st = 'hurt'
    e.t = 0
    e.stun = 1.4
    e.vx = 0
    this.pop(e.x, e.y - e.def.h - 6, 'BREAK!', '#ffe14d', { big: true })
    this.sfx('break')
    this.shake = Math.max(this.shake, 5)
    this.releaseToken(e)
  }
  react(e, info, dir, dmg) {
    const boss = e.def.boss
    if (boss) {
      // bosses stagger only on big hits, and only when not mid-pattern armor
      e.poise = (e.poise || 0) + dmg
      if (info.launch && (info.kind === 'charge' || info.kind === 'special') && !e.armor) {
        e.vx = dir * 80
      }
      return
    }
    const armored =
      (e.def.heavy && e.st === 'tell' && !info.breaks && info.kind !== 'special') || e.st === 'grabbed'
    if (e.st === 'grabbed') return
    if (armored) {
      e.vx += dir * 10
      return
    }
    this.releaseToken(e)
    const weight = e.def.heavy ? 0.65 : 1
    if (info.launch || e.st === 'air') {
      const [lvx, lvz] = info.launch || [info.kb ?? 60, 120]
      e.juggle = (e.juggle || 0) + (e.st === 'air' ? 1 : 0)
      const decay = Math.max(0.35, 1 - e.juggle * 0.17)
      e.st = 'air'
      e.t = 0
      e.vx = dir * lvx * weight
      e.vz = Math.max(e.z > 0 ? 90 : 0, lvz * decay * (e.def.heavy ? 0.75 : 1))
      if (info.spike && e.z > 4) e.vz = -320
      e.fly =
        info.fin || info.kind === 'throw' || info.kind === 'special'
          ? { by: info.kind, hits: new Set([e]), power: dmg, owner: 'p' }
          : e.fly
      e.dir = -dir
    } else {
      e.st = 'hurt'
      e.t = 0
      e.stun = (info.stun ?? 0.32) * (e.def.heavy ? 0.7 : 1)
      e.vx = dir * (info.kb ?? 60) * weight
      e.dir = -dir
    }
  }
  kill(e, info) {
    if (e.dead) return
    e.dead = true
    e.hp = 0
    this.releaseToken(e)
    this.stats.kills++
    this.run.kills++
    const p = this.player
    this.score(e.def.pts * (e.elite ? 2 : 1))
    this.spirit(10)
    if (this.b.has.has('heart')) this.heal(2)
    if (e.def.boss) return this.bossDown(e)
    if (e.st !== 'air') {
      e.st = 'air'
      e.vx = (info.dir ?? 1) * 140
      e.vz = 160
      e.t = 0
    }
    e.deathT = 0
    this.sfx('die')
    // coins
    const coin = e.elite ? 3 : e.bonus ? 1 : this.rng.chance(0.3) ? 1 : 0
    for (let i = 0; i < coin; i++) this.drop(e.x, e.y, 'coins')
    if (e.elite && this.rng.chance(0.5)) this.drop(e.x, e.y, 'rice')
    if (info.fin && (info.kind === 'charge' || info.homer)) {
      this.stats.homer++
      this.pop(e.x, e.y - 60, 'HOME RUN!', '#ffcf3f', { big: true, life: 1 })
      this.score(1000, true)
    }
    procs.onKill(this, e, info)
  }
  bossDown(e) {
    e.st = 'dying'
    e.t = 0
    this.lastBoss = e
    this.slow = 1.6
    this.flash = 1
    this.flashColor = '#ffffff'
    this.shake = 14
    this.sfx('burst')
    for (const o of this.enemies) if (o !== e && !o.dead) this.kill(o, { dir: Math.sign(o.x - e.x) || 1 })
    for (const s of this.shots) if (s.owner !== 'p') s.gone = true
    this.hazards.length = 0
    const p = this.player
    this.say('K.O.', '#ff4a5a', null, 2.2)
  }
  releaseToken(e) {
    if (e.token) {
      this.tokens[e.token]--
      e.token = null
    }
  }
  takeToken(e, kind) {
    if (e.token) return true
    if (this.tokens[kind] >= this.cap[kind]) return false
    this.tokens[kind]++
    e.token = kind
    return true
  }
  // ---------- damage: enemy -> player ----------
  // returns true if it landed
  hurt(dmg, src, o = {}) {
    const p = this.player
    if (this.phase === 'clear' || p.st === 'dead' || p.st === 'out') return false
    if (p.inv > 0) {
      if (p.st === 'dodge' && p.t < p.perfectWin && !p.perfected) procs.perfectDodge(this, src)
      return false
    }
    if (this.b.has.has('guardian') && o.shot && p.guardianCd <= 0) {
      p.guardianCd = 3
      this.addFx({ type: 'ring', x: p.x, y: p.y, z: 34, life: 0.3, color: '#5ef0ff', r: 18 })
      this.sfx('shield')
      return 'block'
    }
    if (p.shield > 0) {
      p.shield--
      p.inv = 0.4
      this.addFx({ type: 'ring', x: p.x, y: p.y, z: 34, life: 0.35, color: '#ffe14d', r: 20 })
      this.pop(p.x, p.y - 74, 'BLOCK', '#ffe14d')
      this.sfx('shield')
      return 'block'
    }
    const scaled = Math.max(1, Math.round(dmg * this.b.dmgTaken * (this.run.hurtMul || 1)))
    p.hp -= scaled
    this.stats.hurt += scaled
    this.stats.noHit = false
    this.endCombo()
    this.shake = Math.max(this.shake, 6)
    this.flash = 0.5
    this.flashColor = '#ff3040'
    this.hitstop = Math.max(this.hitstop, 4)
    this.sfx('hurt')
    this.addFx({ type: 'spark', x: p.x, y: p.y, z: 40, life: 0.2, color: '#ff4a5a', size: 10 })
    if (src?.affix?.has('vamp') && src.hp > 0) src.hp = Math.min(src.max, src.hp + scaled * 2)
    procs.onHurt(this, scaled, src)
    const dir = o.dir ?? (src ? Math.sign(p.x - src.x) || 1 : -p.dir)
    p.poise += o.down ? 3 : scaled >= 14 ? 2 : 1
    if (p.hp <= 0) {
      p.hp = 0
      p.launch(dir, 180, 220)
      p.dying = true
      return true
    }
    if (o.down || p.poise >= 3) p.launch(dir, o.kb ?? 150, 210)
    else p.stagger(dir, o.kb ?? 70)
    return true
  }
  // a life lost: back on your feet, and everything near you gets shoved away
  respawn() {
    const p = this.player
    p.hp = this.b.maxHp
    p.dying = false
    p.st = 'idle'
    p.t = 0
    p.z = 0
    p.vx = p.vy = p.vz = 0
    p.inv = 2.5
    p.poise = 0
    p.sp = Math.max(p.sp, 100)
    p.dodges = this.b.dodges
    this.flash = 0.8
    this.flashColor = '#ffffff'
    this.shake = 8
    this.sfx('burst')
    this.addFx({ type: 'ring', x: p.x, y: p.y, z: 20, life: 0.5, color: '#ffe14d', r: 90 })
    for (const s of this.shots) if (s.owner !== 'p') s.gone = true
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
      this.boss.x = p.x < 240 ? 400 : 80
    }
  }
  // ---------- pickups ----------
  drop(x, y, kind) {
    this.pickups.push({
      x,
      y,
      z: 10,
      vz: 160,
      vx: this.fxr.range(-50, 50),
      kind,
      t: 0,
      value: kind === 'coins' ? this.rng.int(6, 12) : 0,
    })
  }
  updatePickups(dt) {
    const p = this.player
    for (const k of this.pickups) {
      k.t += dt
      if (k.z > 0 || k.vz > 0) {
        k.vz -= GRAV * dt
        k.z += k.vz * dt
        k.x = clamp(k.x + k.vx * dt, LEFT, RIGHT)
        if (k.z <= 0) {
          k.z = 0
          k.vz = k.vz < -80 ? -k.vz * 0.35 : 0
          k.vx *= 0.5
        }
      }
      const d = Math.hypot(k.x - p.x, (k.y - p.y) * 1.8)
      if (k.magnet || (k.kind === 'coins' && d < 40)) {
        const s = k.magnet ? 360 : 200
        k.x += clamp(p.x - k.x, -s * dt, s * dt)
        k.y += clamp(p.y - k.y, -s * dt * 0.6, s * dt * 0.6)
      }
      if (k.t > 0.25 && d < 14 && p.st !== 'dead') {
        k.gone = true
        if (k.kind === 'coins') {
          const n = Math.round(k.value * this.b.coinMul)
          this.run.coins += n
          this.pop(k.x, k.y - 20, '+' + n, '#ffcf3f')
          this.sfx('coin')
        } else if (k.kind === 'rice') {
          this.heal(15)
          this.sfx('heal')
        } else if (k.kind === 'chicken') {
          this.heal(40)
          this.sfx('heal')
        } else if (k.kind === 'soda') {
          this.spirit(60)
          this.pop(k.x, k.y - 20, 'SPIRIT', '#5ef0ff')
          this.sfx('pickup')
        }
        this.score(100, true)
      }
    }
  }
  breakProp(k) {
    k.gone = true
    this.sfx('break')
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
        color: k.kind === 'box' ? '#c98a4a' : '#d84a3a',
      })
    this.drop(k.x, k.y, k.drop)
    this.score(200, true)
  }
  breakScrap(h) {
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
    const w = e.def ? e.def.w : 9
    const h = e.def ? e.def.h : 60
    if (e.x + w < x0 || e.x - w > x1) return false
    if (Math.abs(e.y - y) > depth) return false
    const ez = e.z || 0
    return ez <= z1 && ez + h >= z0
  }
  liveEnemies() {
    return this.enemies.filter((e) => !e.dead && !e.gone && e.st !== 'enter' && !e.ally)
  }
  nearest(x, y, exclude, range = 999) {
    let best = null,
      bd = range
    for (const e of this.enemies) {
      if (e.dead || e === exclude || e.ally || (exclude && exclude.has?.(e))) continue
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
