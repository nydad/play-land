import { clamp } from './content.js'
import { localCast } from './variants.js'

export const VIEW = 960,
  STRIDE = 900
const EDGE = 38
const INTERSECTION = 310

// Each wave owns one stretch of pavement. The next one opens only after a
// player walks through it, and never scrolls back into the defeated group.
export function resetStreet(g) {
  const count = g.boss ? 1 : g.zone[3].length
  g.door = g.interior = g.transit = g.nav = null
  g.west = false
  g.width = VIEW + (count - 1) * STRIDE
  g.go = g.crossing = g.reinforcements = g.canReinforce = false
  g.goalX = null
  g.boxes = g.boss
    ? []
    : Array.from({ length: count }, (_, i) => ({
        x: i * STRIDE + 432 + Math.round(g.rand() * 128),
        y: (i + g.stage) % 2 ? 377 : 469,
        hp: 1,
        street: i,
      }))
}

export function bounds(g) {
  return { minX: g.cam + EDGE, maxX: g.cam + VIEW - EDGE }
}

// The middle fight can occupy a back room or an alternative street. A trip
// through a gate changes physical world positions so the camera can travel
// west on the following stretch without reversing the player controls.
export const passages = {
  market: ['전파상 뒷문', 608, -1, 'sideways', 0, true, -1, '전파상 골목'],
  arcade: ['지하 클럽', 328, 1, 'sideways', 1, false, -1, '비밀 무대'],
  cages: ['화물 승강기', 436, 1, 'switchback', 3, true, 1, '화물 승강기'],
  station: ['막차 탑승', 554, -1, 'sideways', 2, false, 1, '막차 객실'],
  bridge: ['교각 아래', 369, 1, 'sideways', 3, true, -1, '교량 정비창'],
  harbor: ['선창 진입', 615, 1, 'switchback', 2, false, 1, '귀선의 선창'],
  roof: ['송신실 진입', 451, -1, 'switchback', 0, false, -1, '송신 제어실'],
  forest: ['서낭당 샛문', 536, -1, 'switchback', 1, true, -1, '서낭당'],
  altar: ['서낭당 샛문', 325, -1, 'switchback', 1, false, -1, '서낭당'],
}
function guide(g) {
  const d = g.door
  if (!d) {
    g.nav = { x: g.west ? -1 : 1, y: 0 }
    return
  }
  const p = g.alive()[0]
  g.nav = { x: p && Math.abs(p.x - d.x) > 32 ? Math.sign(d.x - p.x) : 0, y: d.dy }
}
export function openStreet(g) {
  if (g.go) return
  g.go = true
  g.goalX = g.west ? g.cam - STRIDE + VIEW - INTERSECTION : g.cam + STRIDE + INTERSECTION
  const spec = g.wave === 1 && g.zone[3].length === 3 ? passages[g.zone[0]] : null
  if (spec) {
    const [label, x, dy, key, panel, optional, exit, name] = spec
    g.door = { label, x: g.cam + x, y: dy < 0 ? 358 : 486, dy, key, panel, optional, exit, name }
  }
  guide(g)
  g.intro = g.shout = 0
  g.shots = []
  g.sound('go')
}
export function transitStep(g, dt) {
  const q = g.transit
  q.t += dt
  if (!q.swapped && q.t >= q.duration * 0.5) {
    q.swapped = true
    g.interior = q.door
    g.west = q.door.exit < 0
    g.cam = g.west ? STRIDE * 2 : STRIDE
    if (g.west) {
      g.boxes[1].x += STRIDE
      g.boxes[2].x -= STRIDE
    }
    for (const p of g.alive()) {
      Object.assign(p, bounds(g))
      p.x = g.cam + (g.west ? 668 - p.id * 96 : 292 + p.id * 96)
      p.y = 416 + 42 * p.id
      p.dir = g.west ? -1 : 1
      p.vz = p.z = p.slide = p.move = p.buffer = p.jumpBuffer = p.grabBuffer = p.chain = p.dodgeBuffer = 0
      p.follow = p.attack = p.grab = null
      if (q.door.optional) g.gain(p, 20)
    }
    g.loot = []
    g.fx = []
    g.sound('dash')
  }
  if (q.t >= q.duration) {
    g.transit = null
    g.door = null
    g.nav = null
    g.spawn()
    g.shout = 1.6
  }
}
export function travel(g, living, inputs, dt) {
  if (!g.go || !living.length) return
  if (g.door) {
    const d = g.door
    guide(g)
    const trigger = living.find(
      (p) => Math.abs(p.x - d.x) <= 78 && Math.abs(p.y - d.y) <= 14 && inputs[p.id]?.y * d.dy > 0.1 && !p.z
    )
    if (trigger) {
      g.transit = { t: 0, duration: 0.68, door: d, swapped: false }
      g.nav = { x: 0, y: 0 }
      g.sound('yes')
      return
    }
    // Optional entries stay open all the way to the far edge.
    if (
      !d.optional ||
      !living.some((p) => p.x >= g.cam + (living.length > 1 ? 820 : 856) && inputs[p.id]?.x > 0)
    )
      return
    g.door = null
    guide(g)
  }
  const dir = g.west ? -1 : 1
  const advancing = living.filter((p) => inputs[p.id]?.x * dir > 0 || (p.slide > 0 && p.dx * dir > 0))
  if (!advancing.length && !g.crossing) return
  const next = g.west ? STRIDE : g.wave * STRIDE
  const front = advancing.reduce((v, p) => Math.max(v, dir * p.x), -Infinity)
  if (front >= g.goalX * dir) g.crossing = true
  const anchor = g.west ? VIEW - INTERSECTION : INTERSECTION
  const rest = (next - g.cam) * dir
  const distance = g.crossing ? rest : clamp(front - dir * (g.cam + anchor), 0, rest)
  const step = Math.min(distance, 460 * dt)
  g.cam += dir * step
  for (const p of living) {
    Object.assign(p, bounds(g))
    const trailing = g.cam + (g.west ? VIEW - 100 : 100)
    if (living.length > 1 && dir * (p.x - trailing) < 0) {
      p.x += dir * Math.min(Math.abs(p.x - trailing), step + 180 * dt)
      p.walk += dt * 11
      p.move = 1
    }
    p.x = clamp(p.x, p.minX, p.maxX)
  }
  if (g.crossing && dir * (g.cam - next) >= -1e-7) {
    g.cam = next
    g.nav = null
    g.spawn()
  }
}

// Approach from outside the viewport, keeping a free lane behind either hero.
// Ranged enemies also have to come on screen before they can wind up.
export function placeGroup(g, group, first, extra) {
  const lanes = Array.from({ length: group.length }, (_, i) => i)
  const living = g.alive()
  const free = (x) => living.every((p) => Math.abs(p.x - x) >= 125)
  const left = g.cam + EDGE,
    right = g.cam + VIEW - EDGE
  let l = 0,
    r = 0
  for (const [i, type] of group.entries()) {
    const slot = lanes.splice(Math.floor(g.rand() * lanes.length), 1)[0]
    let y = group.length === 1 ? 418 : 371 + (slot * 102) / (group.length - 1)
    let x,
      entry = 0
    if (g.boss) x = 755
    else if (first) {
      x = (living.length > 1 ? 515 : 437) + i * 151
      if (!i) y = 411 + ((g.stage % 3) - 1) * 12
      if (x > right) entry = -1
    } else {
      // Middle stretches are a pincer. The last push alternates the lead side.
      const rear = extra ? i % 2 === 0 : (i + g.wave + g.stage) % 3 === 0
      const fromLeft = free(left) ? rear || !free(right) : !free(right) && rear
      if (fromLeft) {
        x = g.cam - (free(left) ? 44 : 130) - l++ * 39
        entry = 1
      } else {
        x = g.cam + VIEW + (free(right) ? 37 : 130) + r++ * 38
        entry = -1
      }
    }
    const elite = !g.boss && !extra && g.stage > 1 && i === 0 && g.rand() < 0.4
    const e = g.make(type, x, y, elite)
    if (entry) {
      e.entry = entry
      e.dir = entry
      e.moving = true
    }
  }
  if (!extra && group.length) localCast(g.stage, g.enemies.slice(-group.length))
}

export function walkIn(e, dt, summoning = false) {
  if (!e.entry) return false
  if (e.stun || !e.hp) {
    e.entry = 0
    return false
  }
  const edge = e.entry > 0 ? e.minX : e.maxX
  // Let an arriving group run into view during the tiger's opening animation.
  const step = Math.min(Math.abs(edge - e.x), (summoning ? 800 : 200 + e.speed * 0.55) * dt)
  e.x += step * e.entry
  e.walk += dt * 12
  if (Math.abs(e.x - edge) < 0.01) {
    e.x = edge
    e.entry = 0
    e.cd = Math.max(0.25, e.cd * 0.6)
  }
  return true
}
