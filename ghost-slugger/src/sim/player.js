// The slugger. Frame counts are at 60 fps; attack speed scales them.
import { clamp, approach } from '../core/util.js'
import { blankFrame } from '../core/input.js'
import { CHARACTERS } from '../data/characters.js'
import { GRAV, LEFT, RIGHT } from './world.js'
import * as procs from './procs.js'

// pose: [startup, active, recovery] frame indices on the character sheet
export const ATTACKS = {
  j1: {
    pose: [4, 5, 5],
    start: 4,
    active: 4,
    rec: 9,
    dmg: 10,
    reach: 36,
    back: 6,
    depth: 11,
    kb: 60,
    stun: 0.34,
    hs: 3,
    lunge: 50,
    next: 'j2',
    kind: 'bat',
  },
  j2: {
    pose: [5, 7, 7],
    start: 4,
    active: 4,
    rec: 10,
    dmg: 11,
    reach: 38,
    back: 6,
    depth: 11,
    kb: 70,
    stun: 0.36,
    hs: 3,
    lunge: 55,
    next: 'j3',
    kind: 'bat',
  },
  j3: {
    pose: [8, 6, 7],
    start: 8,
    active: 5,
    rec: 17,
    dmg: 18,
    reach: 46,
    back: 8,
    depth: 13,
    launch: [270, 150],
    hs: 7,
    lunge: 90,
    fin: true,
    kind: 'bat',
  },
  up: {
    pose: [12, 9, 9],
    start: 3,
    active: 6,
    rec: 15,
    dmg: 13,
    reach: 36,
    back: 6,
    depth: 12,
    launch: [40, 340],
    hs: 5,
    lunge: 60,
    kind: 'bat',
    z1: 90,
  },
  c1: {
    pose: [4, 6, 7],
    start: 2,
    active: 5,
    rec: 14,
    dmg: 26,
    reach: 48,
    back: 8,
    depth: 14,
    launch: [400, 120],
    hs: 9,
    lunge: 60,
    fin: true,
    kind: 'charge',
    breaks: true,
  },
  c2: {
    pose: [4, 6, 7],
    start: 2,
    active: 6,
    rec: 18,
    dmg: 46,
    reach: 54,
    back: 10,
    depth: 15,
    launch: [580, 210],
    hs: 13,
    lunge: 80,
    fin: true,
    kind: 'charge',
    breaks: true,
    homer: true,
  },
}
const SPEED = 92,
  SPEED_Y = 58

export function makePlayer(w) {
  const run = w.run,
    b = w.b
  const ch = CHARACTERS[run.char]
  const p = {
    x: 70,
    y: (w.floor[0] + w.floor[1]) / 2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    dir: 1,
    st: 'idle',
    t: 0,
    hp: Math.min(run.hp ?? b.maxHp, b.maxHp),
    sp: run.sp ?? 0,
    shield: b.has.has('bell') ? 1 : 0,
    inv: 1,
    dodges: b.dodges,
    dodgeCd: 0,
    poise: 0,
    poiseT: 0,
    sheet: ch.sheet,
    throwBase: ch.throwRow * 4,
    frame: 0,
    walk: 0,
    buf: { a: -9, b: -9, c: -9, d: -9 },
    inp: blankFrame(),
    atk: null,
    hitSet: null,
    chargeArm: false,
    charge: 0,
    guardianCd: 0,
    ironCd: 0,
    grabT: 0,
    perfectWin: 0.14,
    critNext: false,
  }
  p.feed = (inp) => {
    p.inp = inp
    for (const k of ['a', 'b', 'c', 'd']) if (inp['p' + k]) p.buf[k] = w.time
  }
  p.launch = (dir, kb, vz) => {
    if (p.grab) releaseGrab(w, p, false)
    p.st = 'knock'
    p.t = 0
    p.vx = dir * kb
    p.vz = vz
    p.z = Math.max(p.z, 1)
    p.atk = null
    p.grab = null
    p.poise = 0
  }
  p.stagger = (dir, kb) => {
    p.st = 'hurt'
    p.t = 0
    p.vx = dir * kb
    p.atk = null
    p.grab && releaseGrab(w, p, false)
    p.poiseT = 1.4
  }
  return p
}

const wants = (w, p, k, win = 0.16) => {
  if (w.time - p.buf[k] <= win) {
    p.buf[k] = -9
    return true
  }
  return false
}

export function updatePlayer(w, p, dt) {
  const b = w.b,
    inp = p.inp
  p.t += dt
  p.inv = Math.max(0, p.inv - dt)
  p.guardianCd = Math.max(0, p.guardianCd - dt)
  p.ironCd = Math.max(0, p.ironCd - dt)
  if (p.poiseT > 0) {
    p.poiseT -= dt
    if (p.poiseT <= 0) p.poise = 0
  }
  if (p.dodges < b.dodges) {
    p.dodgeCd += dt
    if (p.dodgeCd >= 0.5) {
      p.dodgeCd = 0
      p.dodges++
    }
  }
  const spd = SPEED * b.speed
  const as = b.atkSpeed
  switch (p.st) {
    case 'idle':
    case 'walk': {
      if (w.phase === 'clear' && w.phaseT > 0.6 && !inp.x && !inp.y) {
        p.frame = 15
        break
      }
      if (act(w, p)) break
      p.vx = inp.x * spd
      p.vy = inp.y * SPEED_Y * b.speed
      if (inp.x) p.dir = inp.x
      p.st = inp.x || inp.y ? 'walk' : 'idle'
      if (p.st === 'walk') p.walk += dt * 9 * b.speed
      p.frame = p.st === 'walk' ? [1, 2, 3, 2][Math.floor(p.walk) % 4] : 0
      if (inp.a && p.chargeArm) {
        p.st = 'charge'
        p.t = 0
        p.charge = 0
        p.chargeArm = false
        p.chargeLvl = 0
        break
      }
      if (!inp.a) p.chargeArm = false
      tryGrab(w, p, dt)
      break
    }
    case 'atk': {
      const a = p.atk
      const f = p.t * 60 * as
      const end = a.start + a.active + a.rec
      if (f < a.start + a.active) p.vx = p.dir * a.lunge * (1 - f / (a.start + a.active))
      else p.vx = approach(p.vx, 0, 600 * dt)
      p.vy = 0
      if (f < a.start) p.frame = a.pose[0]
      else if (f < a.start + a.active) {
        p.frame = a.pose[1]
        if (!p.swung) {
          p.swung = true
          w.sfx(a.fin ? 'bigswing' : 'swing')
          w.addFx({
            type: 'smear',
            x: p.x,
            y: p.y,
            z: 34,
            dir: p.dir,
            life: 0.12,
            big: !!a.fin,
            color: a.kind === 'charge' ? '#ffcf3f' : '#ffffff',
          })
        }
        strike(w, p, a)
      } else p.frame = a.pose[2]
      const canCancel = f >= a.start + a.active
      if (canCancel) {
        if (wants(w, p, 'c', 0.12) && p.dodges > 0) {
          startDodge(w, p)
          break
        }
        if (wants(w, p, 'd', 0.12)) {
          startSpecial(w, p)
          break
        }
        if (a.next && f >= a.start + a.active + 2 && wants(w, p, 'a', 0.3)) {
          startAttack(w, p, a.next)
          break
        }
      }
      if (f >= end) {
        p.st = 'idle'
        p.t = 0
        p.atk = null
        p.chargeArm = inp.a && (a.kind === 'bat' || a.kind === 'charge') && a !== ATTACKS.up
        if (p.chargeArm && w.time - p.buf.a > 0.2) {
          p.st = 'charge'
          p.charge = 0
          p.chargeLvl = 0
          p.chargeArm = false
        }
      }
      break
    }
    case 'charge': {
      p.charge += dt * as
      const lvl = p.charge >= 0.8 ? 2 : p.charge >= 0.32 ? 1 : 0
      if (lvl > p.chargeLvl) {
        p.chargeLvl = lvl
        w.sfx('charge', { lvl })
        if (lvl === 2) p.sweetT = 0
        w.addFx({
          type: 'ring',
          x: p.x,
          y: p.y,
          z: 30,
          life: 0.25,
          color: lvl === 2 ? '#ffcf3f' : '#ffffff',
          r: 16,
        })
      }
      if (lvl === 2) p.sweetT += dt
      p.vx = inp.x * spd * 0.35
      p.vy = inp.y * SPEED_Y * 0.35
      if (inp.x) p.dir = inp.x
      p.frame = 4
      if (wants(w, p, 'c') && p.dodges > 0) {
        startDodge(w, p)
        break
      }
      if (wants(w, p, 'b')) {
        startJump(w, p)
        break
      }
      if (!inp.a) {
        if (lvl === 0) {
          p.st = 'idle'
          break
        }
        const sweet = lvl === 2 && p.sweetT < 0.16
        startAttack(w, p, lvl === 2 ? 'c2' : 'c1')
        p.sweet = sweet
        if (sweet) {
          p.critNext = true
          w.pop(p.x, p.y - 84, 'SWEET SPOT', '#ffcf3f')
          w.sfx('just')
        }
        procs.onCharge(w, lvl)
      }
      break
    }
    case 'jump':
    case 'airatk': {
      p.vz -= GRAV * dt
      p.z += p.vz * dt
      p.vx = approach(p.vx, inp.x * spd * 1.05, 500 * dt)
      p.vy = approach(p.vy, inp.y * SPEED_Y * 0.7, 300 * dt)
      if (p.st === 'jump') {
        p.frame = 10
        if (!p.airUsed && wants(w, p, 'a')) {
          p.st = 'airatk'
          p.t = 0
          p.airUsed = true
          p.hitSet = new Set()
          w.sfx('swing')
          if (p.vz > 80) p.vz = 80
        }
        if (wants(w, p, 'c', 0.1) && p.dodges > 0) {
          startDodge(w, p)
          break
        }
      } else {
        const f = p.t * 60 * as
        p.frame = f < 4 ? 10 : 11
        if (f >= 4) {
          p.vz -= GRAV * dt * 0.8 // dive
          for (const e of w.enemies) {
            if (p.hitSet.has(e) || e.dead) continue
            const x0 = p.dir > 0 ? p.x - 8 : p.x - 34,
              x1 = p.dir > 0 ? p.x + 34 : p.x + 8
            if (w.inBox(e, x0, x1, p.y, 13, p.z - 40, p.z + 34)) {
              p.hitSet.add(e)
              w.hit(e, {
                dmg: 13,
                kind: 'air',
                dir: p.dir,
                launch: e.z > 6 ? [60, 0] : [70, 120],
                spike: true,
                hs: 4,
              })
            }
          }
          reflectShots(w, p, p.x + p.dir * 14, p.z - 4, 26)
        }
      }
      if (p.z <= 0) {
        p.z = 0
        p.vz = 0
        w.sfx('land')
        if (p.st === 'airatk') {
          procs.dropWave(w, p)
          p.st = 'land'
          p.t = 0
        } else {
          p.st = 'idle'
          p.t = 0
        }
        p.airUsed = false
      }
      break
    }
    case 'land':
      p.vx = approach(p.vx, 0, 900 * dt)
      p.vy = 0
      p.frame = 8
      if (p.t > 0.12 / as) p.st = 'idle'
      break
    case 'dodge': {
      const dur = 0.24
      if (p.t < 0.18) p.inv = Math.max(p.inv, 0.02)
      p.frame = 12
      if (Math.floor(p.t * 60) % 2 === 0)
        w.addFx({
          type: 'after',
          x: p.x,
          y: p.y,
          z: p.z,
          frame: p.sheet + ':12',
          dir: p.dir,
          life: 0.18,
          color: '#5ef0ff',
        })
      if (p.t > 0.05 && wants(w, p, 'a', 0.2)) {
        procs.onDodgeEnd(w)
        startAttack(w, p, 'up')
        p.vx *= 0.5
        if (b.has.has('kunai')) procs.kunai(w, p)
        break
      }
      if (p.t >= dur) {
        p.st = 'idle'
        p.t = 0
        p.vx *= 0.3
        p.vy *= 0.3
        procs.onDodgeEnd(w)
      }
      break
    }
    case 'hurt':
      p.frame = 13
      p.vx = approach(p.vx, 0, 400 * dt)
      p.vy = 0
      if (p.t > 0.3) {
        p.st = 'idle'
        p.inv = Math.max(p.inv, 0.25)
      }
      break
    case 'knock':
      p.vz -= GRAV * dt
      p.z += p.vz * dt
      p.vy = 0
      p.frame = 13
      p.inv = Math.max(p.inv, 0.1)
      if (p.z <= 0) {
        p.z = 0
        if (p.vz < -200 && !p.bounced) {
          p.vz = 120
          p.bounced = true
          w.sfx('land')
        } else {
          p.bounced = false
          p.st = p.dying ? 'dead' : 'down'
          p.t = 0
          p.vz = 0
          w.shake = Math.max(w.shake, 3)
        }
      }
      break
    case 'down':
      p.frame = 14
      p.vx = approach(p.vx, 0, 500 * dt)
      p.inv = Math.max(p.inv, 0.1)
      if (p.t > 0.55 || (p.t > 0.25 && (inp.pa || inp.pb || inp.pc))) {
        p.st = 'getup'
        p.t = 0
      }
      break
    case 'getup':
      p.frame = 8
      p.vx = 0
      p.inv = Math.max(p.inv, 0.1)
      if (p.t > 0.2) {
        p.st = 'idle'
        p.inv = 0.9
        p.poise = 0
      }
      break
    case 'grab':
      updateGrab(w, p, dt)
      break
    case 'special': {
      p.vx = 0
      p.vy = 0
      p.frame = 15
      p.inv = Math.max(p.inv, 0.05)
      if (!p.tigerOut && p.t > 0.14) {
        p.tigerOut = true
        procs.tiger(w, p)
      }
      if (p.t > 0.5) {
        p.st = 'idle'
        p.inv = Math.max(p.inv, b.has.has('iron_special') ? 2 : 0.3)
      }
      break
    }
    case 'desp': {
      p.vx = 0
      p.vy = 0
      p.inv = Math.max(p.inv, 0.05)
      const k = Math.floor(p.t * 20)
      p.frame = k % 2 ? 7 : 5
      p.dir = k % 4 < 2 ? 1 : -1
      if (p.t > 0.04 && p.t < 0.32) {
        for (const e of w.enemies) {
          if (p.hitSet.has(e) || e.dead) continue
          if (Math.abs(e.x - p.x) < 44 + e.def.w && Math.abs(e.y - p.y) < 15 && (e.z || 0) < 60) {
            p.hitSet.add(e)
            const d = Math.sign(e.x - p.x) || 1
            w.hit(e, {
              dmg: 14,
              kind: 'special',
              dir: d,
              launch: [210, 200],
              hs: 4,
              breaks: true,
              noHooks: true,
            })
          }
        }
        reflectShots(w, p, p.x, 30, 46)
      }
      if (p.t > 0.42) {
        p.st = 'idle'
        p.inv = 0.25
      }
      break
    }
    case 'dead':
      p.frame = 14
      p.vx = approach(p.vx, 0, 400 * dt)
      break
    case 'out':
      p.frame = 14
      break
  }
  // move
  p.x = clamp(p.x + p.vx * dt, LEFT, RIGHT)
  p.y = clamp(p.y + p.vy * dt, w.floor[0], w.floor[1])
}

// Shared button handling for idle/walk.
function act(w, p) {
  if (wants(w, p, 'd')) return startSpecial(w, p)
  if (wants(w, p, 'c') && p.dodges > 0) {
    startDodge(w, p)
    return true
  }
  if (wants(w, p, 'b')) {
    startJump(w, p)
    return true
  }
  if (wants(w, p, 'a')) {
    startAttack(w, p, 'j1')
    return true
  }
  return false
}
function startAttack(w, p, id) {
  const a = ATTACKS[id]
  const inp = p.inp
  if (inp.x) p.dir = inp.x
  else if (id === 'j1' || id === 'c1' || id === 'c2') {
    // aim assist: turn to a target that is close behind
    const t = w.nearest(p.x, p.y, null, 70)
    if (t && Math.abs(t.y - p.y) < 16) p.dir = Math.sign(t.x - p.x) || p.dir
  }
  // depth assist: lean a few pixels toward the closest target in the lane
  const t = w.nearest(p.x + p.dir * 24, p.y, null, 60)
  if (t && Math.abs(t.y - p.y) < 18 && Math.abs(t.y - p.y) > 2) p.y += clamp(t.y - p.y, -5, 5)
  p.st = 'atk'
  p.t = 0
  p.atk = a
  p.swung = false
  p.hitSet = new Set()
  p.shotSet = new Set()
  p.sweet = false
  if (a.kind === 'bat') procs.onSwing(w, a)
  return true
}
function startDodge(w, p) {
  const inp = p.inp,
    b = w.b
  p.dodges--
  p.dodgeCd = 0
  p.st = 'dodge'
  p.t = 0
  p.perfected = false
  p.perfectWin = 0.14 * b.perfectWin
  let dx = inp.x,
    dy = inp.y
  if (!dx && !dy) dx = p.dir
  const len = Math.hypot(dx, dy * 0.8)
  p.vx = (dx / len) * 270 * b.dodgeDist
  p.vy = (dy / len) * 170 * b.dodgeDist
  if (dx) p.dir = Math.sign(dx)
  p.inv = Math.max(p.inv, 0.02)
  p.atk = null
  w.sfx('dodge')
  procs.onDodge(w)
  return true
}
function startJump(w, p) {
  p.st = 'jump'
  p.t = 0
  p.vz = 330
  p.z = 1
  p.vx = p.inp.x * SPEED * w.b.speed * 1.05
  p.airUsed = false
  w.sfx('jump')
  return true
}
function startSpecial(w, p) {
  if (p.sp >= 100) {
    p.sp -= 100
    p.st = 'special'
    p.t = 0
    p.tigerOut = false
    p.atk = null
    w.flash = 0.6
    w.flashColor = '#5ef0ff'
    w.hitstop = Math.max(w.hitstop, 6)
    w.sfx('tiger')
    procs.onSpecial(w)
    return true
  }
  if (p.hp > 9) {
    p.hp -= 8
    p.st = 'desp'
    p.t = 0
    p.hitSet = new Set()
    p.atk = null
    w.sfx('bigswing')
    w.addFx({ type: 'ring', x: p.x, y: p.y, z: 20, life: 0.35, color: '#ff6a3d', r: 40 })
    if (w.b.has.has('fire_special')) procs.fireRing(w, p)
    return true
  }
  w.sfx('deny')
  return false
}
// melee hit check for the current attack frame
function strike(w, p, a) {
  if (a.kind === 'throw') return
  const x0 = p.dir > 0 ? p.x - a.back : p.x - a.reach
  const x1 = p.dir > 0 ? p.x + a.reach : p.x + a.back
  for (const e of w.enemies) {
    if (p.hitSet.has(e) || e.dead || e.ally) continue
    if (!w.inBox(e, x0, x1, p.y, a.depth, 0, a.z1 ?? 66)) continue
    p.hitSet.add(e)
    const sweet = p.sweet
    w.hit(e, {
      dmg: a.dmg * (sweet ? 1.3 : 1),
      kind: a.kind,
      dir: p.dir,
      launch: a.launch ? (sweet ? [a.launch[0] * 1.25, a.launch[1]] : a.launch) : null,
      kb: a.kb,
      stun: a.stun,
      hs: a.hs + (sweet ? 4 : 0),
      fin: a.fin,
      homer: a.homer,
      breaks: a.breaks,
      atk: a,
    })
  }
  for (const k of w.props) {
    if (k.gone) continue
    if (k.x > x0 - 8 && k.x < x1 + 8 && Math.abs(k.y - p.y) < a.depth + 4) w.breakProp(k)
  }
  // scrap the junk-eater wants to swallow
  for (const h of w.hazards) {
    if (h.kind !== 'scrap' || !h.landed || h.gone) continue
    if (h.x > x0 - 10 && h.x < x1 + 10 && Math.abs(h.y - p.y) < a.depth + 6) w.breakScrap(h)
  }
  reflectShots(w, p, p.dir > 0 ? (x0 + x1) / 2 + 6 : (x0 + x1) / 2 - 6, 34, (x1 - x0) / 2 + 8, a)
}
// bat vs projectiles: send them back
function reflectShots(w, p, cx, cz, radius, a) {
  const f = p.atk ? p.t * 60 * w.b.atkSpeed - p.atk.start : 0
  for (const s of w.shots) {
    if (s.owner === 'p' || s.gone || !s.reflect) continue
    if (Math.abs(s.x - cx) > radius || Math.abs(s.y - p.y) > 14 || Math.abs(s.z - cz) > 40) continue
    const perfect = f <= 3 || (a && a.kind === 'charge')
    procs.reflect(w, s, p, perfect, a)
  }
}
// ---------- grab and throw ----------
function tryGrab(w, p, dt) {
  const inp = p.inp
  if (!inp.x) {
    p.grabT = 0
    return
  }
  const e = w.enemies.find(
    (e) =>
      !e.dead &&
      !e.def.heavy &&
      !e.def.boss &&
      !e.ally &&
      (e.st === 'move' || e.st === 'hurt') &&
      !(e.z > 2) &&
      Math.abs(e.y - p.y) < 7 &&
      (e.x - p.x) * inp.x > 0 &&
      Math.abs(e.x - p.x) < e.def.w + 13
  )
  if (!e) {
    p.grabT = 0
    return
  }
  p.grabT += dt
  if (p.grabT < 0.1) return
  p.st = 'grab'
  p.t = 0
  p.grab = { e, knees: 0, life: 1.6, act: 0 }
  p.dir = Math.sign(e.x - p.x)
  w.releaseToken(e)
  e.st = 'grabbed'
  e.t = 0
  w.sfx('pickup')
}
function updateGrab(w, p, dt) {
  const g = p.grab
  const e = g.e
  p.vx = 0
  p.vy = 0
  if (!e || e.dead || e.st !== 'grabbed') {
    p.grab = null
    p.st = 'idle'
    return
  }
  e.x = p.x + p.dir * 17
  e.y = p.y
  e.z = 0
  g.life -= dt
  g.act = Math.max(0, g.act - dt)
  p.frame = 'T' + (g.act > 0 ? 1 : 0)
  const inp = p.inp
  if (g.act > 0) return
  if (wants(w, p, 'c')) return releaseGrab(w, p, true)
  if (wants(w, p, 'b')) return throwIt(w, p, -p.dir, true)
  if (wants(w, p, 'a')) {
    if (inp.x === -p.dir) return throwIt(w, p, -p.dir)
    if (g.knees >= 2 || inp.x === p.dir) return throwIt(w, p, p.dir)
    g.knees++
    g.act = 0.18
    w.hit(e, { dmg: 6, kind: 'bat', dir: p.dir, hs: 4, kb: 0, stun: 0.5, noHooks: false })
    if (e.dead) {
      p.grab = null
      p.st = 'idle'
      return
    }
    e.st = 'grabbed'
    return
  }
  if (g.life <= 0) releaseGrab(w, p, true)
}
export function releaseGrab(w, p, push) {
  const e = p.grab?.e
  p.grab = null
  if (p.st === 'grab') p.st = 'idle'
  if (e && !e.dead && e.st === 'grabbed') {
    e.st = 'hurt'
    e.t = 0
    e.stun = 0.25
    e.vx = p.dir * (push ? 120 : 60)
  }
}
function throwIt(w, p, dir, suplex = false) {
  const e = p.grab.e
  p.grab = null
  p.st = 'throw'
  p.st = 'atk'
  p.t = 0
  p.atk = {
    pose: ['T2', 'T3', 'T3'],
    start: 4,
    active: 2,
    rec: 14,
    lunge: 0,
    kind: 'throw',
    dmg: 0,
    reach: 0,
    back: 0,
    depth: 0,
  }
  p.hitSet = new Set([e])
  p.swung = true
  p.dir = dir
  e.st = 'hurt'
  w.hit(e, {
    dmg: suplex ? 22 : 16,
    kind: 'throw',
    dir,
    launch: suplex ? [160, 330] : [360, 170],
    hs: 7,
    noHooks: true,
  })
  if (e.st === 'air') e.fly = { by: 'throw', hits: new Set([e]), power: 22, owner: 'p' }
  w.sfx('heavy')
  w.shake = Math.max(w.shake, 4)
}
