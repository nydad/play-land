// Hit -> directional dodge -> a fresh attack. Direction is sampled at the
// dodge edge, not after hit stop. A second input picks the timing, never a
// second resource. The feet do all the travelling and can hit a wall.
import { clamp } from '../core/util.js'

const base = {
  kind: 'bat',
  lock: true,
  back: 10,
  depth: 15,
  z1: 80,
  lunge: 70,
  start: 5,
  active: 6,
  rec: 14,
  hs: 6,
  dmg: 16,
}
export const WEAVES = {
  // Buffered on the near side: a short horizontal return. Keeps a
  // ground string alive, but cannot take the entire crowd into the air.
  check: {
    ...base,
    weave: 'check',
    label: '돌려치기',
    branch: true,
    next: 'j2',
    dmg: 10,
    hs: 4,
    stun: 0.26,
    kb: 50,
    reach: 40,
    pose: ['W0', 'W1', 'B6'],
    sound: 'knock',
    smearColor: '#88fff2',
    smear: { a0: 0.42, a1: -0.16, r: 35, th: 3, z: 36 },
  },
  pivot: {
    ...base,
    weave: 'pivot',
    label: '뒤집기',
    rise: true,
    dmg: 19,
    pose: ['W0', 'W1', 'K3', 'B0'],
    reach: 47,
    launch: [38, 334],
    sound: 'turnhit',
    smearColor: '#6affed',
    smear: { a0: 1.41, a1: -1.44, r: 42, th: 4, z: 32, trail: 1 },
  },
  reentry: {
    ...base,
    weave: 'reentry',
    label: '반전 돌진',
    branch: true,
    next: 'j2',
    breaks: true,
    pose: ['W2', 'W3', 'R2', 'B0'],
    start: 7,
    active: 7,
    rec: 13,
    dmg: 17,
    reach: 49,
    lunge: 0,
    kb: 40,
    stun: 0.45,
    hs: 7,
    sound: 'rushhit',
    smearColor: '#ffb350',
    smear: { a0: -0.23, a1: 0.12, r: 47, th: 5, z: 35, trail: 2 },
  },
  bank: {
    ...base,
    weave: 'bank',
    label: '빗겨치기',
    fin: true,
    pose: ['W4', 'W5', 'K11', 'B0'],
    start: 6,
    rec: 18,
    reach: 54,
    back: 18,
    depth: 30,
    launch: [319, 168],
    dmg: 18,
    hs: 7,
    sound: 'cutback',
    smearColor: '#aafaff',
    smear: { a0: 0.63, a1: -0.54, r: 48, th: 5, z: 35, trail: 2 },
  },
  hammer: {
    ...base,
    weave: 'hammer',
    label: '찍어치기',
    fin: true,
    spike: true,
    bound: true,
    pose: ['W6', 'W7', 'K7', 'B15'],
    start: 5,
    active: 6,
    rec: 23,
    reach: 53,
    depth: 20,
    launch: [55, 82],
    dmg: 21,
    z1: 117,
    hs: 8,
    sound: 'pile',
    smearColor: '#ffcb46',
    smear: { a0: -1.6, a1: 0.89, r: 41, th: 6, z: 31, trail: 1 },
  },
}

// Do not let a broken sequence (a whiff, a knockdown, a spell, a new
// street) reuse a previous target. Frames disambiguate inputs when the
// simulation clock is stopped by a blow.
export function confirmHit(w, p, e, a) {
  if (!w.belt || w.phase !== 'fight' || p.setup || a.weave || !(a.branch || a.chase || a.volley || a.rise))
    return
  p.setup = { foe: e, dir: p.dir, sky: !!(a.chase || a.volley), until: w.time + 0.24, room: w.belt.index }
}
export function dodgeEdge(w, p, inp) {
  if (inp.pc) p.stepInput = { x: inp.x, y: inp.y, frame: w.frames || 0 }
  if (inp.pa) {
    p.tapFrame = w.frames || 0
    p.crossed = crossed(p)
    p.rollTap = p.st === 'dodge' && p.t >= 0.1
  }
}
// Sample when the button actually went down, even when it is buffered
// across hit stop. A blocked roll at a wall is never a cross-up.
export function crossed(p) {
  const m = p.weave
  return (
    (p.st === 'dodge' || p.st === 'idle' || p.st === 'walk') &&
    m?.type === 'pivot' &&
    (p.x - m.foe.x) * m.dir >= 0
  )
}
export function beginWeave(w, p) {
  p.crossed = p.rollTap = false
  const press = p.stepInput || p.inp
  const recent = p.st === 'dodge' ? p.weave : p.setup
  p.weave = p.setup = null
  if (
    !w.belt ||
    w.phase !== 'fight' ||
    !recent ||
    recent.until < w.time ||
    recent.room !== w.belt.index ||
    !['walk', 'idle', 'atk', 'dodge'].includes(p.st)
  )
    return press
  const { dir, foe, sky, room } = recent
  const type = sky ? 'hammer' : press.y ? 'bank' : press.x === -dir ? 'reentry' : 'pivot'
  p.weave = { dir, foe, sky, room, type, x: p.x, y: p.y, lane: press.y, until: w.time + 0.43 }
  // Only an attack made *after* the dodge request can counter. A mashed
  // jab from before the dodge must not force the player to turn around.
  if (!(p.tapFrame > press.frame)) p.buf.a = -9
  p.chargeArm = false
  return press
}
export function canWeave(w, p) {
  const m = p.weave
  if (!m) return false
  if (
    !w.belt ||
    w.phase !== 'fight' ||
    m.until < w.time ||
    m.room !== w.belt.index ||
    !['walk', 'idle', 'dodge'].includes(p.st)
  ) {
    p.weave = null
    return false
  }
  if (p.st !== 'dodge') return true
  // Let an early press ride through the target, or just out of a swing,
  // instead of cutting the dodge short after three frames.
  if (m.type === 'pivot') {
    const past = (p.x - m.foe.x) * m.dir > 9
    return p.t > 0.2 || (past && p.t >= 0.115)
  }
  return p.t >= (m.type === 'bank' ? 0.1 : 0.13)
}

export function prepareWeave(w, p) {
  const m = p.weave,
    e = m.foe
  const here = !e.gone && !e.dead && Math.abs(e.x - p.x) < 145
  // Hit the old foe if it is still there. Never teleport to a new one.
  p.dir = here ? Math.sign(e.x - p.x) || m.dir : m.dir
  if (m.type === 'bank' && p.aimX) p.dir = p.aimX
  const x = here ? e.x : m.x + m.dir * 25
  p.returnStep = {
    lane: m.lane,
    perfect: p.perfected,
    x: clamp(x - p.dir * 23, p.x - 87, p.x + 87),
    y: here ? e.y : m.y,
  }
  p.weave = null
  if (m.type === 'pivot' && !p.perfected && !p.crossed) return 'check'
  return m.type
}

export function weaveStep(w, p, a, f, dt) {
  const r = p.returnStep
  if (a.weave === 'pivot' && p.dodgeChain)
    p.z = f < a.start + a.active ? Math.sin((Math.PI * f) / (a.start + a.active)) * 10 : 0
  if (f >= a.start + a.active) return
  if (a.weave === 'reentry') {
    const fraction = clamp((f - 1) / 4, 0, 1)
    const speed = Math.min(520, Math.max(0, (r.x - p.x) * p.dir) / dt)
    p.vx = p.dir * speed * fraction
    if (f >= 4 && f <= 9 && !(w.frames % 2))
      w.addFx({ type: 'dust', x: p.x - p.dir * 12, y: p.y, life: 0.24 })
  }
  if (a.weave === 'bank' || a.weave === 'reentry' || a.weave === 'hammer') {
    p.vy = clamp((r.y - p.y) / dt, -133, 133)
  }
}

export function weaveHit(w, p, e, a) {
  if (!p.hitSet.size) {
    w.run.count(a.weave)
    p.call = { title: a.label, gold: !!p.returnStep.perfect, t: w.time }
    if (p.returnStep.perfect) w.run.count('justReturns')
  }
  if (a.weave === 'bank' && e.st === 'air' && e.fly?.swingFrame === p.swingFrame) {
    // Step below them to bat them *up* at the kerb and vice versa.
    // At a bend, the kerb can bank the body back across another lane.
    e.vy = -p.returnStep.lane * 207
    e.fly.clean = true
    // Cut a straw doll toward the bow on the opposite row. The angle
    // is fixed at impact, so a retreating shooter can still escape.
    if (e.type === 'jeung') {
      const bow = w.enemies.find(
        (o) =>
          o.type === 'gungsu' &&
          w.targetable(o) &&
          (o.x - e.x) * p.dir > 25 &&
          (o.y - e.y) * p.returnStep.lane < 0
      )
      if (bow) {
        e.vx = p.dir * Math.max(462, Math.abs(e.vx))
        e.vy = clamp(((bow.y - e.y) * e.vx) / (bow.x - e.x), -246, 246)
        e.vz = 214
        return
      }
    }
    if (w.room.path) e.fly.cut = true
  }
}

// One bank. Choose a single trajectory off the rail, with no subsequent
// steering. A wall, an actual catch or the floor can still end the flight.
export function bankOffCorner(w, e) {
  if (!e.fly?.cut || e.st !== 'air' || e.fly.pitching || e.fly.catcher) return
  const side = e.y < w.floor[0] ? -1 : e.y > w.floor[1] ? 1 : 0
  if (!side || side * e.vy <= 0) return
  e.fly.cut = false
  e.y = side === 1 ? w.floor[1] : w.floor[0]
  if (Math.abs(e.vx) < 115) return
  const dir = Math.sign(e.vx)
  let dy = -side * 127,
    best = 196
  const speed = Math.max(301, Math.abs(e.vx))
  for (const o of w.enemies) {
    const d = (o.x - e.x) * dir
    if (d < 20 || d >= best || !w.targetable(o) || e.fly.hits.has(o) || o.st === 'air') continue
    dy = clamp(((o.y - e.y) * speed) / d, -230, 230)
    best = d
  }
  e.vx = dir * speed
  e.vy = dy
  e.vz = Math.max(e.vz, 97)
  w.addFx({ type: 'spark', x: e.x, y: e.y, z: e.z + 9, color: '#61ffdb', size: 13, dir, life: 0.21 })
  w.sfx('bounce')
  w.run.count('banks')
  e.fly.banked = true
}
