import { bodyHits } from './collision.js'
import { clamp } from './content.js'

const gold = '#ffcf51'
const action = (phase, duration, target = null) => ({ phase, duration, target, t: 0 })

// A grab owns its target only until release. A flying body keeps its own hit list.
export function cancelGrab(p) {
  const e = p.grab?.target
  if (e?.mode === 'grabbed') {
    e.mode = 'seek'
    e.stun = 0.28
    e.vz = -120
    e.vx = 0
  }
  if (p.grab) p.grabCD = Math.max(p.grabCD || 0, 0.38)
  p.grab = null
  p.grabBuffer = 0
}

function reversalWindow(e) {
  return (
    e.type === 4 &&
    e.kind === 'rush' &&
    (e.mode === 'charge' || (e.mode === 'wind' && e.clock <= 0.35 + 1e-8))
  )
}
export function canReverse(g, e) {
  if (!e.hp || e.stun || !reversalWindow(e)) return false
  return g
    .alive()
    .some(
      (p) => !p.grab && !p.grabCD && !p.slide && !p.z && !p.stun && !p.ult && findTarget(g, p, true) === e
    )
}

function findTarget(g, p, turn) {
  let best,
    distance = Infinity
  for (const e of g.enemies) {
    if (!e.hp || e.entry || e.mode === 'grabbed' || e.flying?.thrown || e.z > 20) continue
    const dx = (e.x - p.x) * p.dir
    const dy = Math.abs(e.y - p.y)
    if (dx < -18 && !turn) continue
    if (Math.abs(dx) > (e.boss ? 114 : 86) || dy > (e.boss ? 47 : 37)) continue
    const score = Math.abs(dx) + dy * 1.5 + (dx < 0 ? 20 : 0)
    if (score < distance) {
      distance = score
      best = e
    }
  }
  return best
}

function catchTarget(g, p, e) {
  p.dir = Math.sign(e.x - p.x) || p.dir
  if (e.boss) {
    p.grab = action('bash', 0.27, e)
    p.grabCD = 0.88
    p.inv = Math.max(p.inv, 0.18)
    const counter = reversalWindow(e)
    if (counter) {
      e.mode = 'seek'
      e.stun = 0.78
      e.vx = p.dir * 340
      e.cd = 0.52
      g.text(e.x, e.y - e.h - 34, '되치기!', gold, 24)
      g.effect('quake', e.x, e.y, 0.32, gold, { r: 114 })
      g.sound('break')
    }
    g.hit(p, e, counter ? 78 : 46, 2, p.dir, 'bash')
    g.effect('bash', e.x, e.y - e.h * 0.48, 0.3, gold, { dir: p.dir })
    g.sound('bash')
    return
  }
  g.cancelCast(e)
  p.grab = { ...action('lift', 0.18, e), x: e.x, y: e.y, z: e.z }
  p.inv = Math.max(p.inv, 0.25)
  e.mode = 'grabbed'
  e.dir = -p.dir
  e.stun = 0.6
  e.vx = e.vz = 0
  e.moving = false
  e.flying = null
  g.freeze = Math.max(g.freeze, 0.035)
  g.sound('grab')
}

function release(g, p, e, lane, cap) {
  p.grab = action('throw', 0.24, e)
  p.grabCD = 0.88
  p.inv = Math.max(p.inv, 0.24)
  e.mode = 'seek'
  e.x = p.x + p.dir * 47
  e.y = p.y
  e.z = 86
  cap(e)
  g.hit(p, e, 48, 3, p.dir, 'throw')
  // Even a lethal throw must finish its arc and bowl over the next group.
  if (!e.hp) e.death = 0.87
  e.stun = 0.81
  e.vx = p.dir * 849
  e.vz = 161
  e.flying = { p, dir: p.dir, thrown: true, age: 0, lane: lane * 149, hit: new Set([e]) }
  g.effect('toss', e.x, e.y - e.z - 44, 0.3, gold, { dir: p.dir })
  g.sound('throw')
}

// Returns true only while this action consumes the fighter's movement.
export function stepGrab(g, p, input, dt, cap) {
  const { x = 0, y = 0 } = input
  if (!p.grab) {
    if (!p.grabBuffer || p.grabCD || p.z || p.slide || p.dodgeBuffer) return false
    if (p.attack && !p.attack.swung) return false
    p.move = p.chain = p.chainTime = p.buffer = p.grabBuffer = p.jumpBuffer = 0
    p.attack = null
    if (x) p.dir = Math.sign(x)
    const near = findTarget(g, p, !x)
    if (near) {
      catchTarget(g, p, near)
      return true
    }
    p.grab = action('reach', 0.18)
    g.sound('dash')
  }
  const a = p.grab
  a.t += dt
  if (a.phase === 'reach') {
    p.x += p.dir * 572 * dt
    p.y += y * 149 * dt
    cap(p)
    const partner = g.players[1 - p.id]
    if (partner?.hp) p.x = clamp(p.x, partner.x - 785, partner.x + 785)
    const e = findTarget(g, p, false)
    if (e) catchTarget(g, p, e)
    else if (a.t >= a.duration) {
      p.grab = action('miss', 0.105)
      p.grabCD = 0.38
    }
  } else if (a.phase === 'lift' || a.phase === 'hold') {
    const e = a.target
    if (!e?.hp || e.mode !== 'grabbed') {
      cancelGrab(p)
      return true
    }
    if (x) p.dir = Math.sign(x)
    if (input.pressed || input.grab || input.attack) {
      a.release = true
      a.lane = y
    }
    p.buffer = 0
    const u = a.phase === 'lift' ? Math.min(1, a.t / a.duration) : 1
    const ease = u * (2 - u)
    e.dir = -p.dir
    e.x = a.x + (p.x + p.dir * 7 - a.x) * ease
    e.y = a.y + (p.y + 2 - a.y) * ease
    e.z = a.z + (102 - a.z) * ease
    cap(e)
    if (u === 1 && (a.release || (a.phase === 'hold' && a.t >= a.duration))) {
      release(g, p, e, y || a.lane || 0, cap)
    } else if (u === 1 && a.phase === 'lift') {
      a.phase = 'hold'
      a.t = 0
      a.duration = 0.32
    }
  } else if (a.t >= a.duration) p.grab = null
  return true
}

export function thrownBody(g, e, dt, cap) {
  const f = e.flying
  const fromX = e.x,
    fromY = e.y
  f.age += dt
  e.x += e.vx * dt
  e.y += f.lane * dt
  e.vx *= 0.977
  const x = e.x
  cap(e)
  if (x !== e.x && !f.bounced) {
    f.bounced = true
    e.vx *= -0.3
    e.vz = Math.min(e.vz, -80)
    g.impact(e.x, e.y - e.z - 42, gold, true)
    g.sound('thud')
  }
  bodyHits(g, e, fromX, fromY)
  if (!e.z) {
    e.flying = null
    e.stun = 0.2
    e.vx *= 0.15
    g.effect('quake', e.x, e.y, 0.22, gold, { r: 73 })
    g.shake = Math.max(g.shake, 4)
    g.sound('thud')
  }
}
