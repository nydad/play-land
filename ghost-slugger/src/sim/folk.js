// Street ghosts that change how the crowd fights together. Keep the
// tell, its position and the actual impact in one simulation.
import { clamp, bodyW } from '../core/util.js'
import { inMelee, meleeBounds, inMark } from './marks.js'

const JADE = '#84ffca',
  GOLD = '#ffcf62'
const power = (e, n) => Math.round(e.dmgMul * n)
function flash(w, x, y, z, color = GOLD, r = 30) {
  w.addFx({ type: 'ring', x, y, z, color, life: 0.26, r, flat: z < 4 })
}
function lane(w, e, kind, len, depth, back = 0) {
  e.aim = { kind: 'lane', ...meleeBounds(e, len, depth, back), life: e.tell, t: 0, source: e, attack: kind }
  w.hazards.push(e.aim)
}
function lionTarget(w, e) {
  const p = w.player
  const dx = clamp(p.x - e.x, -131, 131)
  e.dir = Math.sign(dx) || e.dir
  e.aim = {
    kind: 'mark',
    x: clamp(e.x + dx + e.dir * (e.sub ? 0 : 12), w.left, w.right),
    y: p.y,
    r: e.sub ? 37 : 30,
    ox: e.x,
    oy: e.y,
    travel: e.sub ? 0.32 : 0.43,
    landing: true,
    t: 0,
    life: e.tell + (e.sub ? 0.32 : 0.43),
    source: e,
    attack: e.kind,
  }
  w.hazards.push(e.aim)
  w.sfx(e.sub ? 'windup' : 'roar', { dur: e.tell })
}

export function folkTell(w, e) {
  switch (e.kind) {
    case 'straw':
      lane(w, e, e.kind, 39, 10)
      break
    case 'potroll':
      lane(w, e, e.kind, 177, 12)
      w.sfx('clack')
      break
    case 'brass':
      e.aim = { kind: 'mark', attack: e.kind, x: e.x, y: e.y, r: 110, source: e, t: 0, life: e.tell }
      w.hazards.push(e.aim)
      w.sfx('brassTell', { dur: e.tell })
      break
    case 'lion':
      lionTarget(w, e)
      break
  }
}

export function folkBrain(w, e, ready, dx, dy, line, seek, attack) {
  const a = e.def.atk,
    p = w.player
  switch (e.def.ai) {
    case 'straw': {
      // A straw substitute only has one red thread. It stays near the
      // bound ghost for a moment and then joins in like a brawler.
      if (!e.spent) {
        if (!bound(e)) e.friend = w.enemies.find((o) => canBind(e, o))
        if (e.friend && e.t < 1.7 && (!ready || dx > 49)) {
          seek(
            w,
            e,
            e.friend.x + (e.x >= p.x ? 1 : -1) * 29,
            clamp(e.friend.y + (e.seed < 0.5 ? 15 : -15), ...w.floor),
            1
          )
          return
        }
      }
      if (line(23, 1.18, 10) && dx <= 46) attack('straw', a.tell)
      return
    }
    case 'pot':
      if (line(e.cracked ? 25 : 99, 1.04, 11) && dx < (e.cracked ? 46 : 171))
        attack(e.cracked ? 'straw' : 'potroll', e.cracked ? 0.4 : a.tell)
      return
    case 'brass':
      if (line(75, 1, 35) && dx <= 102) attack('brass', a.tell, 'ranged')
      return
    case 'lion':
      seek(w, e, p.x + (e.x > p.x ? 1 : -1) * 96, clamp(p.y + (e.seed > 0.5 ? 22 : -22), ...w.floor), 1.17)
      if (ready && dx <= 155) attack('lion', a.tell)
  }
}
export function folkStart(w, e) {
  const k = e.kind
  e.vx = e.vy = 0
  if (k === 'lion') {
    e.act = e.aim.travel
    e.frame = e.def.sprite[2]
    w.sfx('jump')
  } else if (k === 'potroll') {
    e.act = 0.52
    e.vx = e.dir * 300
    w.sfx('rollpot')
  } else if (k === 'brass') {
    e.act = 0.33
    w.sfx('kkwaeng')
    w.hazards.push({
      kind: 'brass',
      x: e.x,
      y: e.y,
      z: 0,
      from: e,
      t: 0,
      r: 8,
      life: 0.76,
      dmg: power(e, e.def.atk.dmg),
    })
  } else {
    e.act = 0.18
    e.vx = e.dir * 75
    w.sfx('foeswing')
  }
  return true
}
export function folkAct(w, e) {
  const p = w.player,
    a = e.def.atk,
    k = e.kind
  const strike = (down) => {
    if (e.hitDone) return
    if (w.hurt(power(e, a.dmg), e, { dir: e.dir, kb: a.kb, down })) e.hitDone = true
  }
  if (k === 'straw' && p.z < 34 && inMelee(e.aim, p)) strike(false)
  if (k === 'potroll') {
    if (p.z < 21 && Math.abs(e.x - p.x) < 21 && Math.abs(e.y - p.y) <= 12) strike(true)
    if (((e.x <= w.left + 2 && e.dir < 0) || (e.x >= w.right - 2 && e.dir > 0)) && !e.sub) {
      e.sub = 1
      e.dir = -e.dir
      e.vx = 0
      e.st = 'tell'
      e.tell = 0.39
      e.t = 0
      w.sfx('clank')
      folkTell(w, e)
      return true
    }
  }
  if (k === 'lion') {
    const h = e.aim,
      f = clamp(e.t / e.act, 0, 1)
    e.x = h.ox + (h.x - h.ox) * f
    e.y = h.oy + (h.y - h.oy) * f
    e.z = 4 * (e.sub ? 31 : 45) * f * (1 - f)
    e.frame = e.def.sprite[f < 0.54 ? 2 : 3]
    if (f < 1) return true
    e.z = 0
    w.sfx('stomp')
    flash(w, h.x, h.y, 1, GOLD, h.r)
    if (p.z < 23 && inMark(h, p)) strike(!!e.sub)
    if (e.st !== 'act' || e.dead) return true
    if (!e.sub) {
      e.sub++
      e.t = 0
      e.st = 'tell'
      e.tell = 0.42
      lionTarget(w, e)
      return true
    }
  }
  if (e.st === 'act' && !e.dead && e.t >= e.act) {
    e.st = 'rec'
    e.rec = a.rec
    e.t = 0
    e.vx = e.vy = e.z = 0
    e.recFrame = k === 'potroll' || k === 'lion' ? e.def.hit[1] : e.def.sprite[3]
  }
  return true
}

const stand = (e) =>
  e && !e.dead && !e.gone && !e.hidden && !e.ally && ['move', 'rec', 'tell', 'act'].includes(e.st)
const canBind = (e, o) =>
  stand(o) &&
  !o.def.boss &&
  !o.bounty &&
  o.type !== 'jeung' &&
  o.type !== 'goldbag' &&
  Math.hypot(o.x - e.x, 1.55 * (o.y - e.y)) < 87
export function bound(e) {
  return !e.spent && stand(e) && canBind(e, e.friend)
}

// A light bat strike can be taken in a comrade's stead. The link
// cannot recurse, it does not block a launch, and it never regenerates.
export function substitute(w, e, info) {
  if (
    info.kind !== 'bat' ||
    info.proc ||
    info.breaks ||
    info.launch ||
    info.atk?.hook ||
    e.type === 'jeung' ||
    !stand(e)
  )
    return false
  const doll = w.enemies.find((d) => d.friend === e && bound(d) && w.targetable(d))
  if (!doll) return false
  doll.spent = true
  doll.friend = null
  w.hit(doll, {
    kind: 'fly',
    proc: true,
    juice: true,
    combo: true,
    dir: info.dir || 1,
    dmg: info.dmg + 5,
    launch: [118, 178],
    hs: 6,
  })
  w.sfx('twine')
  w.drop(doll.x, doll.y, 'coins')
  w.run.count('strawWards')
  flash(w, e.x, e.y, 30, '#ff967d')
  return true
}

export function crackPot(w, e, info) {
  if (e.cracked || (e.st !== 'act' && e.st !== 'tell') || e.kind !== 'potroll') return info
  if (
    info.atk?.sweep ||
    info.atk?.slide ||
    info.breaks ||
    info.kind === 'charge' ||
    info.kind === 'throw' ||
    info.kind === 'fly'
  ) {
    e.cracked = true
    w.run.count('pots')
    w.sfx('shatterPot')
    w.drop(e.x, e.y, 'coins')
    flash(w, e.x, e.y, 12)
    for (let n = 0; n < 10; n++)
      w.addFx({
        type: 'chip',
        x: e.x,
        y: e.y,
        z: 15,
        vx: (n - 5) * 24,
        vy: -130 + (n % 3) * 25,
        grav: 460,
        life: 0.43,
        color: n % 2 ? '#efac78' : '#ae5e40',
      })
    return { ...info, breaks: true, hs: 8, dmg: info.dmg * 1.38, launch: info.launch || [176, 258] }
  }
  if (e.st === 'act' && info.kind === 'bat') {
    w.sfx('clank')
    return { ...info, dmg: info.dmg * 0.25, recoil: true }
  }
  return info
}

// A gong is a low, expanding ring, with a safe centre after it passes.
// It can be jumped, or struck back through the centre before contact.
const gongRadius = (t) => 8 + t * 136
const radius = (h, p) => Math.hypot(h.x - p.x, (h.y - p.y) / 0.42)
// The footprint can expire a tick before the expanding ring is created.
// Follow the drummer's wind-up itself, then the live edge of the wave.
export function incomingGong(w) {
  for (const e of w.enemies)
    if (
      e.kind === 'brass' &&
      e.st === 'tell' &&
      !e.dead &&
      !e.gone &&
      w.onScreen(e.x) &&
      radius(e, w.player) < e.def.atk.range + 7
    )
      return true
  for (const h of w.hazards) {
    if (h.kind !== 'brass' || h.gone || h.hit || !w.onScreen(h.x)) continue
    const d = radius(h, w.player)
    if (d >= h.r && d < gongRadius(h.life) + 7) return true
  }
  return false
}
export function brassStep(w, h) {
  h.r = gongRadius(h.t)
  if (!h.hit && w.player.z < 17 && Math.abs(radius(h, w.player) - h.r) < 7)
    h.hit = !!w.hurt(h.dmg, h.from, { dir: Math.sign(w.player.x - h.x) || 1, kb: 154 })
}
export function batBrass(w, p, x0, x1) {
  for (const h of w.hazards) {
    if (h.gone || h.kind !== 'brass' || h.hit || h.r < 12) continue
    const dy = Math.abs(p.y - h.y) / 0.42
    if (dy > h.r + 4) continue
    const dx = Math.sqrt(Math.max(0, h.r * h.r - dy * dy))
    if (![h.x - dx, h.x + dx].some((x) => x >= x0 - 5 && x <= x1 + 5)) continue
    h.gone = true
    w.run.count('gongReturns')
    w.sfx('kkwaeng')
    w.spirit(9)
    flash(w, p.x, p.y, 1, JADE, 48)
    if (w.targetable(h.from))
      w.hit(h.from, {
        kind: 'reflect',
        proc: true,
        combo: true,
        juice: true,
        breaks: true,
        dir: p.dir,
        dmg: 26,
        hs: 6,
        launch: [125, 247],
      })
  }
}

// The fox sends a single green bead along the lane. It curls back
// toward her *current* hand, leaving time to swing at either crossing.
export function beadStep(w, s, dt) {
  const e = s.from
  if (!e || e.dead || e.gone || s.owner !== 'e') return
  s.age = (s.age || 0) + dt
  if (!s.returning && (s.age > 1.04 || (s.vx < 0 ? s.x <= w.left + 5 : s.x >= w.right - 5))) {
    s.returning = true
    w.sfx('wisp')
    flash(w, s.x, s.y, s.z, JADE, 17)
  }
  if (!s.returning) return
  const dx = e.x - s.x,
    dy = e.y - s.y
  const d = Math.hypot(dx, dy)
  if (d < 10) {
    s.gone = true
    e.cd = Math.min(e.cd, 0.22)
    flash(w, s.x, s.y, 26, JADE, 17)
    return
  }
  s.vx = (dx * 142) / d
  s.vy = (dy * 142) / d
  s.z = 30 + 5 * Math.sin(s.age * 9)
}

// Released guardians run through a real lane once and can bowl bodies
// into others. A guardian cannot spawn a chain of more guardians.
export function summon(w, animal, x, y, dir) {
  const tiger = animal === 'tiger'
  w.hazards.push({
    kind: 'guardian',
    animal,
    t: 0,
    dir,
    x,
    y,
    z: 0,
    life: tiger ? 1.48 : 1.33,
    hits: new Set(),
  })
  w.sfx(tiger ? 'tiger' : 'roar')
  flash(w, x, y, 12, JADE)
}
export function guardStep(w, h, dt) {
  const tiger = h.animal === 'tiger'
  if (h.t < 0.18) return
  h.x += h.dir * (tiger ? 282 : 263) * dt
  h.y = clamp(h.y, ...w.floor)
  if (h.x < w.left - 72 || h.x > w.right + 72) h.gone = true
  for (const o of w.enemies) {
    if (
      h.hits.has(o) ||
      !w.targetable(o) ||
      o.ally ||
      o.st === 'grabbed' ||
      o.z > 46 ||
      Math.abs(o.x - h.x) > bodyW(o) + 26 ||
      Math.abs(o.y - h.y) > (tiger ? 33 : 19)
    )
      continue
    h.hits.add(o)
    w.hit(o, {
      kind: 'fly',
      proc: true,
      combo: true,
      juice: true,
      guardian: true,
      dir: h.dir,
      dmg: tiger ? 71 : 39,
      hs: 5,
      breaks: true,
      launch: [226, 208],
    })
  }
}
