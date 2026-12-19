import { clamp } from './content.js'

// Five passes share the derby's score and rewards. Steering and recovery are
// local to the bikes, so a crash never costs health or changes a fighter's kit.
const FIRST = 1.2,
  GAP = 3.6,
  TOTAL = 20.5
const TOP = 301,
  BOTTOM = 475,
  MID = 388
const BURST = 0.36,
  RECHARGE = 0.88,
  LONG = 317
const GATE = 39
const approach = (x, target, delta) => x + clamp(target - x, -delta, delta)
const ease = (t) => t * t * (3 - 2 * t)

export function beginChase(g) {
  g.phase = 'bonus'
  g.fx = []
  g.freeze = 0
  const side = g.seed & 1 ? 1 : -1
  const lanes = [MID, MID - 79 * side, MID + 79 * side, MID, MID - 79 * side]
  g.derby = {
    kind: 'chase',
    duration: TOTAL,
    t: 0,
    n: 0,
    results: [],
    hits: 0,
    streak: 0,
    road: 0,
    skyline: 0,
    speed: 0,
    shake: 0,
    flash: 0,
    riders: g.players.map(({ id }) => {
      const x = g.players.length === 1 ? 226 : id ? 149 : 258
      return {
        id,
        x,
        base: x,
        y: MID + (g.players.length === 1 ? 0 : id ? 57 : -12),
        vx: 0,
        vy: 0,
        burst: 0,
        cd: 0,
        stun: 0,
        offset: 0,
        buffer: 0,
        hits: 0,
        crashes: 0,
      }
    }),
    lanes,
    drone: null,
    walls: [],
    effects: [],
    cue: null,
  }
  g.sound('wave')
}

// A boost covers the gap while the drone approaches from the right.
export function inRange(r, d) {
  if (!d || r.stun || r.cd > 0.08) return false
  const dx = d.x - r.x
  return dx > -18 && dx <= 454 && Math.abs(r.y - d.y) <= GATE
}

function barrier(b, x, y, speed) {
  b.walls.push({ x, y, age: 0, speed, touched: new Set() })
}

function launch(g, b) {
  const i = b.n++
  b.drone = { x: 1030, y: b.lanes[i], lane: b.lanes[i], age: 0, speed: 313 + i * 9, warned: false }
  if (i === 3) b.drone.y = b.lanes[i - 1]
  if (i) {
    barrier(b, 1056, b.lanes[i - 1], 530 + i * 18)
    if (i === 4) barrier(b, 1220, b.lanes[2], 600)
    g.sound('warn')
  } else g.sound('go')
}

function steer(g, r, input, dt) {
  for (const k of ['cd', 'stun', 'buffer']) r[k] = Math.max(0, r[k] - dt)
  if (input.pressed) r.buffer = 0.16
  if (!r.stun && !r.cd && (r.buffer || input.attack)) {
    r.burst = BURST
    r.startOffset = r.offset
    r.buffer = 0
    r.cd = RECHARGE
    g.sound('dash')
  }
  const x = clamp(input.x || 0, -1, 1),
    y = clamp(input.y || 0, -1, 1)
  r.vx = approach(r.vx, r.stun ? -110 : x * 306, dt * 2100)
  r.vy = approach(r.vy, y * (r.stun ? 163 : 277), dt * 2440)
  r.base = clamp(r.base + r.vx * dt, 119, 506)
  r.y = clamp(r.y + r.vy * dt, TOP, BOTTOM)
  if (r.burst > 0) {
    r.burst = Math.max(0, r.burst - dt)
    r.offset = LONG - (LONG - r.startOffset) * (r.burst / BURST) ** 2
  } else {
    r.offset = approach(r.offset, 0, 680 * dt)
  }
  r.x = r.base + r.offset
}

function crash(g, b, r, w) {
  w.touched.add(r.id)
  if (r.stun) return
  r.crashes++
  r.stun = 0.32
  r.burst = 0
  r.cd = 0.32
  r.vx = -295
  b.shake = 0.2
  b.effects.push({ kind: 'crash', x: r.x + 58, y: r.y - 32, age: 0, id: r.id })
  g.sound('thud')
}

function resolve(g, b, r) {
  const d = b.drone
  b.drone = null
  b.results.push(!!r)
  b.streak = r ? b.streak + 1 : 0
  if (!r) {
    b.cue = { label: '드론 이탈', t: 0.72 }
    g.sound('back')
    return
  }
  const perfect = Math.abs(r.y - d.y) <= 15
  const before = g.score
  b.hits++
  r.hits++
  g.derbyHits++
  // A late boost leaves less time to clear the lane. Never place a barrier
  // behind the next target if the player caught this drone at the last instant.
  if (b.n < 5 && d.age < 2.65) barrier(b, 1160, d.lane, 546)
  g.addPoints(perfect ? 1500 : 750)
  b.shake = 0.14
  b.flash = 0.1
  b.effects.push({
    kind: 'hit',
    x: d.x,
    y: d.y - 57,
    age: 0,
    id: r.id,
    perfect,
    points: g.score - before,
    streak: b.streak,
  })
  g.sound('break')
  g.sound('reflect')
}

export function tickChase(g, dt, inputs = []) {
  const b = g.derby
  if (g.phase !== 'bonus' || b?.kind !== 'chase' || dt <= 0) return
  b.t += dt
  b.flash = Math.max(0, b.flash - dt)
  b.shake = Math.max(0, b.shake - dt)
  if (b.cue && (b.cue.t -= dt) <= 0) b.cue = null
  b.effects = b.effects.filter((q) => (q.age += dt) < 0.84)
  if (b.n < 5 && !b.drone && b.t >= FIRST + b.n * GAP) launch(g, b)
  for (const r of b.riders) steer(g, r, inputs[r.id] || {}, dt)
  const thrust = b.riders.some((r) => r.burst)
  const speed = 547 + b.n * 31 + (thrust ? 336 : 0)
  b.speed = approach(b.speed, speed, dt * 1380)
  b.road += dt * b.speed
  b.skyline += dt * b.speed * 0.16
  for (const w of b.walls) {
    w.age += dt
    w.x -= w.speed * dt
    for (const r of b.riders) {
      if (w.touched.has(r.id) || Math.abs(r.y - w.y) > 34) continue
      if (w.x - r.x >= -62 && w.x - r.x <= 117) crash(g, b, r, w)
    }
  }
  b.walls = b.walls.filter((w) => w.x > -120)
  const d = b.drone
  if (d) {
    d.age += dt
    d.x -= dt * d.speed
    const drift = (b.n === 1 ? 0 : b.n === 5 ? 11 : 6) * Math.sin(d.age * 3.7)
    const curve = b.n === 4 ? (b.lanes[2] - MID) * (1 - ease(clamp(d.age / 1.25, 0, 1))) : 0
    d.y = d.lane + drift + curve
    // Resolve a shared target once. A simultaneous contact goes to the closest bike.
    let winner = null
    for (const r of b.riders) {
      const gap = d.x - r.x
      if (r.burst && gap >= -66 && gap <= 110 && Math.abs(r.y - d.y) <= GATE) {
        if (!winner || Math.abs(r.y - d.y) < Math.abs(winner.y - d.y)) winner = r
      }
    }
    if (winner) resolve(g, b, winner)
    else if (d.x < -65) resolve(g, b, null)
    else if (!d.warned && b.riders.some((r) => inRange(r, d))) {
      d.warned = true
      g.sound('ready')
    }
  }
  if (b.t + 1e-8 >= TOTAL) g.finishDerby()
}

// Deterministic controller for the full-run smoke tests. It has no privileged
// controls and drives only a single bike even during a cooperative run.
export function chaseBot(g, p) {
  const b = g.derby
  if (b?.kind !== 'chase') return {}
  const r = b.riders[p.id],
    d = b.drone
  if (!r) return {}
  if (!d && !b.walls.length) return {}
  const goal = d?.y ?? b.lanes[b.n] ?? 388
  const delta = goal - r.y - r.vy * 0.055
  const base = r.id ? 166 : b.riders.length > 1 ? 323 : 274
  return {
    x: Math.abs(r.base - base) > 18 ? Math.sign(base - r.base) : 0,
    y: Math.abs(delta) > 7 ? Math.sign(delta) : 0,
    pressed: !!d && !r.cd && !r.stun && Math.abs(d.y - r.y) < 19 && d.x - r.x > -10 && d.x - r.x < 380,
  }
}
