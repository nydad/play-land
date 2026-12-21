// A single ball shared by the whole batting order. The second flight
// needs a fresh swing at the returning ball. The swing still hits bodies,
// switches and incoming shots. A miss never costs SP or hurts the batter.
import { approach, bodyW, clamp, VW } from '../core/util.js'
import { SEAMS } from '../data/seams.js'
import { procMul } from '../data/charms.js'
import { sweepShot } from './yagwang.js'
import { burn } from './procs.js'
import { batPlay } from './breakthrough.js'
import { SET_TIME } from './marks.js'
import { cutKite } from './daljip.js'
import { ballOpen, stagedServe, clearAround } from './teach.js'
import { barrel, bringBat } from './techniques.js'

export const FULL = 6
export const RETURN = 0.64
const LATE = 0.24
const CONTACT = 0.16
export const GOLD_OPEN = RETURN - 0.25
export const GOLD_CLOSE = RETURN + LATE
export const SWEET_AT = RETURN - 0.07
export const SWEET_WIDTH = 0.095
export const perfectRing = (t) => Math.abs(t - SWEET_AT) <= SWEET_WIDTH
// What a return is worth. A JUST return hits two and a half times as hard as the call, floors
// everyone on its line and wins the amber back (street.js), when the press came from a set stance
// (no swing or roll for SET_TIME): a JUST mashed out of a string is only the plain timed return.
// A late or early one is a weak liner. The far wall still takes a charm of the ball's school.
const JUST_MUL = 2.5
const GOLD_POWER = 15
const JUST_LAUNCH = [250, 200]
// The time to press is shared by slow and fast bats. A swing already
// paid for in the last frame of gold has nine more frames to connect.
const committed = (a) => a.press && a.t - a.press.t <= 0.31 && a.t <= GOLD_CLOSE + CONTACT
export const atPlate = (a, p) =>
  a?.phase === 'back' && committed(a) && Math.abs(a.land.y - p.y) <= 18 && Math.abs(a.land.x - p.x) <= 66

export const ready = (w) =>
  w.belt?.edition >= 7 &&
  w.run.stitches &&
  !w.belt.orb &&
  (!w.room.opener || w.wave >= 2) &&
  ballOpen(w.run, w.stage)
// A new profile's first serves (sim/teach.js NIGHT_GATES staged): on a full gauge the ball
// waits for its moment, nobody within `clear` px (and `across` px off her row) and a body on
// screen `clear` to `reach` px away to take the return, and leaves toward that body. Halfway
// through `wait` s of fighting it settles for nobody within `near` px; after that the next hit
// serves as usual. Out and back it plays slow: the street at a third of its pace, the return
// at `pace`.
export const STAGED = { clear: 150, across: 80, near: 90, reach: 330, wait: 12, pace: 0.6 }
// Every bat can charge the ball. The first colour of the night rewards
// a different route to it. Additional threads bring flight effects only.
export function favourite(first, hit) {
  switch (first) {
    case 'fire':
      return hit.kind === 'charge'
    case 'thunder':
      return !!hit.counter || hit.kind === 'reflect'
    case 'soul':
      return hit.kind === 'air'
    case 'iron':
      return hit.kind === 'throw'
    case 'wind':
      return !!(hit.atk?.weave || hit.atk?.rollUp || hit.returned)
    default:
      return false
  }
}
export function feedBall(w, info) {
  if (!ready(w) || w.phase !== 'fight' || w.player.dying || info.proc || info.blocked) return
  const p = w.player,
    b = w.belt
  const card = w.run.stitches
  const best = favourite(card.first, info)
  const play = info.kind === 'throw' || info.counter || info.precise || info.atk?.weave || info.atk?.relay
  if (!best && !play && !info.fin && info.kind !== 'charge') return
  // A tornado striking three bodies across multiple frames still
  // counts as one move. Let it run its course after launching a ball.
  if (
    b.lastPitchAt > w.time ||
    b.lastSwing === w.frames ||
    (info.swingFrame != null && b.lastBat === info.swingFrame)
  )
    return
  b.lastSwing = w.frames
  if (info.swingFrame != null) b.lastBat = info.swingFrame
  const was = b.pulse ?? FULL
  b.pulse = Math.min(FULL, was + (best ? 3 : play ? 2 : 1))
  if (best && was < FULL) {
    b.chargedAt = w.time
    w.run.count('favourite')
    w.addFx({
      type: 'ring',
      x: p.x,
      y: p.y,
      z: 11,
      flat: true,
      r: 20,
      life: 0.19,
      color: SEAMS[card.first].color,
    })
  }
  // the gauge waits full while the fork's signs are up: one thing to read at a time
  if (b.pulse < FULL || b.fork) return
  // a staged serve leaves on its own moment (stagedMoment), unless it has waited too long
  if (stagedServe(w.run) && (b.stagedWait || 0) < STAGED.wait) return
  serve(w, info.dir || p.dir)
}
function serve(w, dir, staged = false) {
  const p = w.player,
    b = w.belt,
    card = w.run.stitches
  b.pulse = 0
  b.stagedWait = 0
  if (staged) w.run.count('staged')
  const count = w.run.tally.serves || 0
  // Show the landing as soon as the pitch leaves the bat. A straight
  // first serve teaches the call. Later hooks cross into the open row.
  const curve = count && (count + w.run.seed) % 4 !== 0
  const offset = curve ? (p.y - w.cam.y < 172 ? 35 : -35) : 0
  b.orb = {
    land: { x: clamp(p.x + dir * 24, w.left, w.right), y: clamp(p.y + offset, ...w.floor) },
    curve: !!curve,
    phase: 'out',
    t: 0,
    dir,
    x: p.x + dir * 21,
    y: p.y,
    z: 33,
    start: w.frames,
    hits: new Set(),
    echoes: [],
    levels: { ...card.levels },
    color: SEAMS[card.first].color,
    staged: staged || undefined,
  }
  w.run.count('serves')
  w.sfx('threadFly')
}
// The staged serve's moment, looked for every frame the gauge sits full: she is on her feet,
// nobody is in reach, and someone on screen is there to take the return.
const PINNED = new Set(['hurt', 'knock', 'down', 'getup', 'grabbed', 'slammed', 'clinch', 'dead'])
function stagedMoment(w, dt) {
  const b = w.belt,
    p = w.player
  if (!(b.pulse >= FULL) || b.fork || w.phase !== 'fight' || !ready(w) || !stagedServe(w.run)) return
  b.stagedWait = (b.stagedWait || 0) + dt
  if (b.stagedWait >= STAGED.wait || b.lastPitchAt > w.time || p.dying || PINNED.has(p.st)) return
  const patient = b.stagedWait < STAGED.wait / 2
  if (!clearAround(w, patient ? STAGED.clear : STAGED.near, patient ? STAGED.across : 48)) return
  const e = stagedTarget(w, 0, STAGED.reach, STAGED.clear)
  if (e) serve(w, Math.sign(e.x - p.x) || p.dir, true)
}
// the nearest body on screen `min` to `reach` px away, walking in or on its feet; toward `dir`
// if given
const FLOORED = new Set(['down', 'getup', 'knock', 'air', 'grabbed'])
function stagedTarget(w, dir = 0, reach = STAGED.reach, min = 0) {
  const p = w.player
  let best = null,
    d = reach
  for (const e of w.enemies) {
    if (e.dead || e.ally || e.gone || e.hidden || FLOORED.has(e.st) || !w.onScreen(e.x, 12)) continue
    const dx = Math.abs(e.x - p.x)
    if (dx > d || dx < min || (dir && Math.sign(e.x - p.x) !== dir)) continue
    best = e
    d = dx
  }
  return best
}

// Remember the press even during hit stop. The player can buffer the
// return, but a multi-hit move or a button held since launch can't do it.
export function ballInput(w, p, inp) {
  const a = w.belt?.orb
  if (!a || a.phase !== 'back' || !(inp.pa || (inp.ra && p.st === 'charge'))) return
  if (a.t < RETURN - 0.34 || a.t > GOLD_CLOSE) return
  // An additional tap during an existing swing cannot re-date that
  // swing for a better result, or erase an already buffered return.
  if (a.press && a.t - a.press.t <= 0.31 && p.swingFrame >= a.press.frame) return
  const set = p.calmSince != null && w.time - p.calmSince >= SET_TIME
  a.press = { t: a.t, x: inp.x, y: inp.y, frame: (w.frames || 0) + 1, set }
}
// a JUST return pressed from a set stance: the one that pays in full
const clean = (a) => a.precise && !!a.press?.set

export function goldWindow(a) {
  return a?.phase === 'back' && a.t >= GOLD_OPEN && (a.t <= GOLD_CLOSE || !!committed(a))
}

export function hitBack(w, p) {
  const a = w.belt?.orb
  if (
    !goldWindow(a) ||
    !atPlate(a, p) ||
    !(p.swingFrame >= a.press.frame) ||
    Math.abs(a.x - p.x) > 66 ||
    p.z > 56
  )
    return
  const precise = perfectRing(a.press.t)
  let dir = a.press.x || p.dir
  a.phase = 'gold'
  a.t = 0
  a.dir = dir
  a.y = p.y
  a.vy = a.press.y * 145
  a.precise = precise
  a.echoDir = -dir
  // Only a timed return can use the wall. A single matching school is
  // enough. Snapshot the equipped charms at contact, before new drops.
  a.bank = precise && Object.keys(a.levels).some((id) => w.b.schools.has(id))
  a.hits = new Set()
  a.struck = false
  a.links = false
  // a staged serve's return goes at the bodies it waited for, and a JUST one off the far wall
  if (a.staged) dir = stagedReturn(w, a, p, precise)
  // It leaves from the barrel, on the side it flies to. The first step still sweeps from her body
  // out, so a ghost in her face is on the line too.
  bringBat(p)
  const [ahead, up] = barrel(p)
  p.dir = dir
  const x = p.x + dir * ahead,
    z = p.z + up
  // one stride short: stepBall moves it in this same frame, and the freeze holds it on the bat
  a.x = x - dir * 9
  a.z = z
  a.sweepX = p.x + dir * 12
  // on the line it takes from her body, so an aimed ball crosses the same rows
  a.y = clamp(p.y + (a.vy * (ahead - 21)) / 512, ...w.floor)
  w.run.count('returns')
  if (a.curve) w.run.count('curves')
  if (precise) w.run.count('golden')
  w.sfx(precise ? 'sweetcrack' : 'liner')
  w.sfx('threadBat')
  w.hitstop = Math.max(w.hitstop, precise ? 7 : 4)
  if (precise) w.spirit(15)
  w.kick(dir, precise ? 6 : 4, 7)
  w.addFx({
    type: 'spark',
    x,
    y: p.y,
    z,
    dir,
    life: 0.21,
    color: '#ffe567',
    size: precise ? 24 : 17,
  })
  if (a.ember) flare(w, a, a.ember)
  if (a.levels.soul) shadow(w, a, 0)
}

// The first return of a new profile lands like a boss knockdown: a long freeze, a shake and the
// street slowed under the gold ball. With no stick held it flies at the nearest body on screen,
// along its lane; a JUST return also comes back off the far wall.
function stagedReturn(w, a, p, precise) {
  const e = stagedTarget(w, 0, VW)
  if (e && !a.press.x) {
    a.dir = Math.sign(e.x - p.x) || a.dir
    a.echoDir = -a.dir
  }
  // drift onto its lane and stay there, so the wall sends it back along the same row
  const ahead = stagedTarget(w, a.dir, VW)
  if (ahead && !a.press.y) {
    a.vy = clamp((ahead.y - a.y) / Math.max(0.15, Math.abs(ahead.x - p.x - a.dir * 12) / 512), -145, 145)
    a.lane = ahead.y
  }
  if (precise) a.bank = true
  w.hitstop = Math.max(w.hitstop, precise ? 12 : 9)
  w.slow = Math.max(w.slow, 0.5)
  w.kick(a.dir, 8, 9)
  w.addFx({ type: 'ring', x: p.x, y: p.y, z: 30, r: 46, life: 0.36, color: '#ffe566' })
  return a.dir
}

function strike(w, a, e, power, kind, launch) {
  if (!w.targetable(e) || e.st === 'grabbed') return false
  const before = e.hp
  const gold = a.phase === 'gold' && !kind
  const direct = !kind
  const level = a.levels.iron || 0
  const color = kind ? SEAMS[kind].color : gold ? '#ffe469' : a.color
  const info = {
    kind: 'proc',
    proc: true,
    combo: gold,
    juice: gold,
    hs: 4,
    goldBall: gold,
    returned: gold && clean(a) && !a.banked,
    dir: kind === 'soul' ? a.echoDir : a.dir,
    school: kind,
    color,
    spark: color,
    zap: kind === 'thunder',
    breaks: direct && level > 0,
    dmg: power * procMul(w.stage) * (a.precise ? (gold && clean(a) ? JUST_MUL : 1.22) : 1),
    fin: !!launch,
    launch,
  }
  if (!w.hit(e, info)) return false
  w.run.count('ballDamage', Math.max(0, Math.min(before, before - e.hp)))
  w.run.count('ballHits')
  if (gold) {
    w.run.count('returnHits')
    if (a.banked) w.run.count('wallBallHits')
  }
  if (kind) w.run.count('ball_' + kind)
  return true
}

function flare(w, a, centre) {
  const n = a.levels.fire,
    x = centre.x,
    y = centre.y
  const r = 45 + 10 * n
  w.addFx({ type: 'burst', x, y, z: 17, r, life: 0.32, color: SEAMS.fire.color })
  w.sfx('burst')
  for (const o of w.enemies) {
    if (Math.abs(o.x - x) > r + bodyW(o) || Math.abs(o.y - y) > r * 0.48 || o.z > 74) continue
    if (strike(w, a, o, 11 + 4 * n, 'fire')) burn(w, o, 2 + n, 1.6)
  }
}

function lightning(w, a, first) {
  const n = a.levels.thunder
  if (a.links || !n) return
  a.links = true
  let at = first
  const seen = new Set([first])
  for (let step = 0; step < n; step++) {
    let best = 183,
      next
    for (const e of w.enemies) {
      if (!w.targetable(e) || e.st === 'grabbed' || seen.has(e)) continue
      const gap = Math.hypot(at.x - e.x, at.y - e.y)
      // Prefer a second row over chipping at the same line.
      const score = gap + (Math.abs(at.y - e.y) < 18 ? 42 : 0)
      if (score < best) {
        best = score
        next = e
      }
    }
    if (!next) break
    seen.add(next)
    w.addFx({
      type: 'bolt',
      x: at.x,
      y: at.y,
      z: 34,
      x2: next.x,
      y2: next.y,
      z2: 32,
      life: 0.23,
      color: SEAMS.thunder.color,
    })
    strike(w, a, next, (a.phase === 'gold' ? 12 : 6) + 2 * n, 'thunder')
    at = next
  }
  if (seen.size > 1) w.sfx('zap')
  if (n === 3 && a.phase === 'gold') {
    for (const s of w.shots) {
      if (
        s.gone ||
        s.owner !== 'e' ||
        !s.reflect ||
        s.pitch ||
        s.kind === 'yeop' ||
        s.from?.def?.boss ||
        s.practice ||
        Math.abs(s.x - first.x) > 140
      )
        continue
      sweepShot(w, s)
      w.addFx({
        type: 'spark',
        x: s.x,
        y: s.y,
        z: s.z,
        dir: a.dir,
        size: 9,
        life: 0.2,
        color: SEAMS.thunder.color,
      })
    }
  }
}

// An echo crosses the actual field from the far side. It can miss, or
// catch a new arrival, but can never spawn an echo of its own.
function shadow(w, a, dy) {
  a.echoes.push({
    x: clamp(a.x + a.dir * 235, w.left - 15, w.right + 15),
    y: clamp(a.y + dy, ...w.floor),
    z: 35,
    hits: new Set(),
    t: dy ? -0.16 : 0,
    dir: a.echoDir,
  })
}
function stepEchoes(w, a, dt) {
  for (const v of a.echoes) {
    v.t += dt
    if (v.t < 0) continue
    v.x += v.dir * 371 * dt
    for (const e of w.enemies) {
      if (v.hits.has(e) || Math.abs(v.x - e.x) > bodyW(e) + 10 || Math.abs(v.y - e.y) > 15 || e.z > 75)
        continue
      if (strike(w, a, e, 7 + 4 * a.levels.soul, 'soul')) {
        v.hits.add(e)
        w.addFx({ type: 'ring', x: e.x, y: e.y, z: 28, r: 18, life: 0.17, color: SEAMS.soul.color })
      }
    }
  }
  a.echoes = a.echoes.filter((v) => v.t < 0.79 && v.x > w.left - 32 && v.x < w.right + 32)
}

// A current pulls along the depth axis, never out of a grab, committed
// tell or a boss's fitted attack. Loose enemies can enter a second seam.
function wind(w, a, e, dt) {
  const n = a.levels.wind
  if (
    !n ||
    e.bounty ||
    e.def.boss ||
    e.def.heavy ||
    !['walk', 'move', 'hurt', 'run'].includes(e.st) ||
    Math.abs(e.x - a.x) > 58 + n * 19 ||
    Math.abs(e.y - a.y) > 26 + n * 13
  )
    return
  const y = approach(e.y, a.y, (a.phase === 'gold' ? 165 : 100) * n * dt)
  if (y !== e.y && !a.swept) {
    w.run.count('ball_wind')
    a.swept = true
  }
  e.y = clamp(y, ...w.floor)
}

function pulse(w, a, e) {
  w.addFx({ type: 'ring', x: e.x, y: e.y, z: 2, r: 61, life: 0.28, flat: true, color: SEAMS.iron.color })
  for (const o of w.enemies) {
    if (o === e || o.z > 34 || Math.abs(o.x - e.x) > 66 || Math.abs(o.y - e.y) > 39) continue
    strike(w, a, o, 13, 'iron', [146, 177])
  }
}

function contact(w, a, e) {
  const gold = a.phase === 'gold'
  const { iron = 0, fire, soul, wind } = a.levels
  const launch =
    gold && iron
      ? [336 + iron * 49, wind === 3 ? 315 : 200]
      : gold && wind === 3
        ? [36, 315]
        : gold && clean(a)
          ? JUST_LAUNCH
          : null
  if (a.banked) {
    if (strike(w, a, e, 16, null, null)) a.hits.add(e)
    return
  }
  if (!strike(w, a, e, (gold ? GOLD_POWER : 6) + iron * (gold ? 4 : 2), null, launch)) return
  a.hits.add(e)
  if (iron) w.run.count('ball_iron')
  if (a.struck) return
  a.struck = true
  if (fire) {
    if (!gold) {
      a.ember = e
      if (!e.dead) burn(w, e, 2 + fire, 1.9)
    } else if (fire === 3 || !a.ember) flare(w, a, e)
  }
  lightning(w, a, e)
  if (gold && a.precise && !w.arena && w.phase === 'fight' && !w.room.leader) {
    // As with a ball hit through a line of bodies, the next pack can
    // join in immediately. No live opponent or reserve is removed.
    w.belt.driveWave = w.wave
    w.player.baseRun = Math.max(w.player.baseRun || 0, w.time + 1.6)
    w.run.count('goldRuns')
  }
  if (gold && iron === 3) pulse(w, a, e)
  if (gold && soul === 3) shadow(w, a, a.y < w.cam.y + 172 ? 30 : -30)
}

function retire(b, w) {
  b.orb = null
  b.lastPitchAt = w.time + 1.3
}
function outbound(w, a, dt) {
  const gold = a.phase === 'gold'
  const old = a.sweepX ?? a.x
  a.sweepX = null
  a.x += a.dir * (gold ? 512 : 358) * dt
  // batted high or low, it levels out over its first stride
  if (gold && a.t > 0.02) a.z = approach(a.z, 36, dt * 260)
  if (gold) {
    a.y = clamp(a.y + a.vy * dt, ...w.floor)
    if (a.vy && (a.y === w.floor[0] || a.y === w.floor[1])) a.vy = 0
  }
  const lo = Math.min(old, a.x) - 9,
    hi = Math.max(old, a.x) + 9
  if (gold) {
    // A live second swing can cut a kite string or knock the latch
    // off a roadblock. These use the same collision rules as the bat.
    const bat = { x: a.x, y: a.y, z: 0, dir: a.dir, hitSet: a.hits }
    const arc = { depth: 16, fin: true, orb: true, tilt: Math.sign(a.vy || 0) }
    if (w.play) batPlay(w, bat, lo, hi, arc)
    cutKite(w, bat, lo, hi, arc)
    for (const k of w.props) {
      if (
        k.gone ||
        k.fly ||
        k.gim ||
        a.hits.has(k) ||
        k.x < lo - 7 ||
        k.x > hi + 7 ||
        Math.abs(k.y - a.y) > 19
      )
        continue
      a.hits.add(k)
      w.batProp(k, a.dir, arc)
      w.run.count('ballProps')
    }
  }
  for (const e of w.enemies) {
    if (!w.targetable(e) || a.hits.has(e) || e.st === 'grabbed') continue
    wind(w, a, e, dt)
    if (
      e.x < lo - bodyW(e) ||
      e.x > hi + bodyW(e) ||
      Math.abs(e.y - a.y) > (gold ? 19 : 14) ||
      e.z > 75 ||
      e.st === 'down'
    )
      continue
    contact(w, a, e)
  }
  if (a.t < (gold ? 0.84 : 0.54) && a.x > w.cam.x + 7 && a.x < w.cam.x + VW - 7) return
  if (gold && a.bank && !a.banked) {
    // Once across the same screen, from the wall on the far side.
    // Let this pass meet a fresh row, but never retrigger the five
    // schools on it. Echoes from the first stroke live independently.
    a.banked = true
    a.t = 0
    a.x = clamp(a.x, w.cam.x + 8, w.cam.x + VW - 8)
    a.dir *= -1
    a.vy = 0
    a.hits = new Set()
    w.run.count('wallReturns')
    w.sfx('threadBat', { pitch: 1.3 })
    w.addFx({ type: 'spark', x: a.x, y: a.y, z: a.z, dir: a.dir, size: 27, life: 0.24, color: '#81f8ff' })
    w.addFx({ type: 'ring', x: a.x, y: a.y, z: a.z, r: 38, life: 0.25, color: '#ffe566' })
    return
  }
  if (gold) {
    a.phase = 'fade'
    return
  }
  // Follow the batter only until the call. After that, the gold ring
  // and the ball share a fixed landing spot, including on stairways.
  a.phase = 'back'
  a.t = 0
  a.from = { x: a.x, y: a.y }
}

export function stepBall(w, dt) {
  const b = w.belt,
    a = b.orb
  if (!a) return stagedMoment(w, dt)
  if (w.player.dying || w.player.hp <= 0 || w.result || w.phase === 'clear') return retire(b, w)
  const slow = a.staged && (a.phase === 'out' || a.phase === 'back')
  if (slow) w.slow = Math.max(w.slow, 2 * dt)
  a.t += dt * (slow && a.phase === 'back' ? STAGED.pace : 1)
  if (a.phase === 'out' || a.phase === 'back') {
    // Lock the mark at gold. On a fast stairway the reachable edge can
    // move past it before the short animation ends. Keep it on the lip.
    const follow = a.phase === 'out' || a.t < GOLD_OPEN
    a.land.x = clamp(follow ? w.player.x + a.dir * 24 : a.land.x, w.left, w.right)
    a.land.y = clamp(a.land.y, w.floor[0] + 4, w.floor[1] - 4)
  }
  if (a.phase === 'back') {
    if (a.t >= GOLD_OPEN && !a.lit) {
      a.lit = true
      w.sfx('threadBell')
    }
    const u = Math.min(1, a.t / RETURN)
    a.x = a.from.x + (a.land.x - a.from.x) * u
    a.y = a.from.y + (a.land.y - a.from.y) * u
    a.z = 34 + Math.sin(u * Math.PI) * 36
    if (a.t > GOLD_CLOSE && !committed(a)) {
      w.addFx({ type: 'ring', x: a.x, y: a.y, z: a.z, r: 12, color: a.color, life: 0.19 })
      retire(b, w)
    }
  } else if (a.phase !== 'fade') outbound(w, a, dt)
  if (a.lane != null && a.vy && (a.vy > 0 ? a.y >= a.lane : a.y <= a.lane)) {
    a.y = a.lane
    a.vy = 0
    a.lane = null
  }
  if (a.echoes.length) stepEchoes(w, a, dt)
  if (a.phase === 'fade' && !a.echoes.length) retire(b, w)
}
