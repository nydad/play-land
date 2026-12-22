import { VW, clamp } from '../core/util.js'
import { payCall } from './bounty.js'

// The HOME RUN's shot. For the freeze the street behind the batter and the body goes dark; as the
// freeze lets go the light comes back, HOME RUN! is up once, and a SWEET SPOT's body leaves the park.
// This is the record the picture is drawn from (view/shot.js). Nothing in the fight reads it.

const FADE = 20 // frames for the light to come back: a third of a second
export const WORD = 42 // frames the word is up
const SKY = 20 // frames from the lane to the star, fewer for a body that was long on the lane:
const DONE = 40 // the star is due this many after the freeze, give or take
const LATE = 36 // a body still busy down there by now stays down
const LIFT = 26 // how high a body that is leaving rides over the lane before it goes
const FULL_GAP = 3 // seconds: a HOME RUN sooner than this after a full shot gets the dark alone
export const STAR = 8 // the star's own frames
// this close to the edge there is no sky left on this side: it goes out past the edge and is seen
// again, small, over the wall
const BRINK = 60
const BACK = 12 // frames of that

// A boss and a named foe have endings of their own, and a BURNING body is still a bomb on the floor
const flies = (w, e, info) =>
  info.crit && info.kind === 'charge' && !!w.belt && !e.def.boss && !e.bounty && !e.affix?.has('burning')
const where = (w, e, info) => ({
  at: w.frames,
  x: info.contactX ?? e.x - (info.dir ?? 1) * 4,
  y: e.y,
  z: info.contactZ ?? (e.z || 0) + e.def.h * 0.55,
  dir: info.dir ?? 1,
})

export function openShot(w, e, info) {
  const full = !(w.time - (w.shotAt ?? -9) < FULL_GAP)
  if (full) w.shotAt = w.time
  let s = w.shot
  if (!s || full)
    s = w.shot = {
      free: null, // the frame the freeze let go
      k: 0, // frames in motion since
      victims: [],
      word: full ? 'HOME RUN!' : null,
      wordAt: null,
      sky: null,
      ...where(w, e, info),
    }
  else if (s.at !== w.frames) {
    // The same swing's next body a frame or two later, or the next swing's: the one shot, held
    // again. The word and the body on its way out go on from where they were.
    s.victims = s.victims.filter((v) => v.st === 'air')
    Object.assign(s, where(w, e, info), { free: null })
  }
  s.victims.push(e)
  // a boss goes down to K.O. alone; what a named foe pays is the bigger news, so it has the place
  if (e.def.boss) s.word = null
  else if (e.bounty) {
    const call = payCall(e)
    Object.assign(s, { word: call, wordAt: null })
    for (const f of w.fx) if (f.type === 'text' && call.endsWith(f.text)) f.t = f.life
  }
  if (s.word && !s.sky && s.k < 8 && flies(w, e, info)) s.sky = { e, up: null, dir: s.dir }
}

// once a step, the frozen ones too
export function stepShot(w) {
  const s = w.shot
  if (!s) return
  if (w.hitstop > 0) {
    // held again: the word holds with the picture
    if (s.free == null && s.wordAt != null) s.wordAt++
    return
  }
  if (s.free == null) {
    // the blow's own sparks are one frame old: the star behind the bodies stood in for them
    for (const f of w.fx) if (f.type === 'spark' && f.t < 0.02) f.t = f.life
    s.free = w.frames
    s.wordAt ??= w.frames
  }
  s.k++
  const sky = s.sky
  if (sky && sky.up == null) {
    const e = sky.e
    if (e.gone || w.trans || s.k > LATE) s.sky = null
    else if (leaves(w, e)) {
      const v = Math.max(11, Math.abs(e.vx) / 60) // a frame
      const side = sky.dir > 0 ? w.cam.x + VW - e.x : e.x - w.cam.x
      const out = room(w, e, sky.dir) < BRINK ? Math.ceil((side + 30) / v) : 0
      const len = clamp(DONE - s.k, out + (out ? 8 : 12), out ? out + BACK : SKY)
      Object.assign(sky, { up: s.k, len, out, v, x: e.x, y: e.y, z: ride(w, e) })
      // the picture has it from here: the body on the lane is not drawn again (view/world.js)
      e.away = true
    }
  }
  const flying = s.sky && (s.sky.up == null || s.k - s.sky.up < s.sky.len + STAR)
  if (!flying && w.frames - s.free > FADE && w.frames - s.wordAt > WORD) w.shot = null
}

// 1 while the picture is held, then down to 0
export function darkOf(w) {
  const s = w.shot
  if (!s) return 0
  return s.free == null ? 1 : Math.max(0, 1 - (w.frames - s.free) / FADE)
}
// the freeze itself, and the first beats of light: nothing small is said over it
export const inShot = (w) => darkOf(w) > 0.5
// the word on the screen this frame, or null
export function shotWord(w) {
  const s = w.shot
  return s?.word && s.wordAt != null && w.frames - s.wordAt <= WORD ? s.word : null
}
// its place is taken from the hit on: the plates under the top bar are gone before the word lands
export const shotHolds = (w) => !!(w.shot?.word && w.shot.free == null) || !!shotWord(w)
// Four bodies off one HOME RUN is a GRAND SLAM: the same place, the bigger word.
export function shotCall(w, text) {
  if (!shotWord(w)) return false
  w.shot.word = text.replace(/!+$/, '!') // (the second mark ran into the HITS line)
  w.shot.wordAt = w.frames
  return true
}
export const starring = (w, e) => !!w.shot?.victims.includes(e)
// The view's depth list, [y, draw, ghost, lit]: while the picture is held the two of them stand in
// front of whoever is in the way, the batter over the body (a boss used to hide her and the bat).
export function inFront(w, list) {
  if (!w.shot || w.shot.free != null) return list
  const rank = ([, , e, lit]) => (lit === 'bat' ? 3 : starring(w, e) ? 2 : lit ? 1 : 0)
  return [...list].sort((a, b) => rank(a) - rank(b))
}
// how high it is drawn on the lane: off the bat it stays up, until it is too late for it to leave
export function ride(w, e) {
  const k = w.shot.k
  return Math.max(e.z || 0, Math.min(LIFT, 8 + k * 1.6, (LATE - k) * 2.6))
}

// how far it has to where the screen stops it (enemy.js move)
const room = (w, e, dir) =>
  dir > 0 ? Math.min(w.right, w.cam.x + VW - 6) - e.x : e.x - Math.max(w.left, w.cam.x + 6)

// The body goes up when it has nobody left to hit: bowling a row is seen on the lane, and nothing
// is ever knocked over by a body that has left it.
function leaves(w, e) {
  if (e.st !== 'air' || !e.fly || Math.abs(e.vx) <= 120) return true
  return !ahead(w, e)
}
function ahead(w, e) {
  const f = e.fly,
    dir = Math.sign(e.vx),
    v = Math.abs(e.vx),
    edge = room(w, e, dir)
  // (GRAND SLAM brings it back off the wall)
  if (f.bound || f.cut || f.catcher || (w.b.has.has('ball') && !f.bounced)) return true
  // what goes off where it meets the edge waits for it there: it is seen to do it, on its way out
  const wall = (w.b.has.has('fire_swing') && !f.blasted) || w.device?.kind === 'pinball'
  if (wall && edge > v * 0.08) return true
  // Whoever stands between it and the edge: near its line now, or a few steps off it with the time to
  // take them. In the last frame before the edge, only who it touches.
  const last = edge <= v / 60
  const inWay = (o, rx, ry) => {
    const d = (o.x - e.x) * dir
    if (d < -rx || d > edge + rx) return false
    const t = Math.max(0, d) / v
    const y = clamp(e.y + (e.vy || 0) * t, w.floor[0], w.floor[1])
    return Math.abs(o.y - y) < ry + (last ? 0 : 3 + Math.min(30, t * 180))
  }
  const bowls = (o) =>
    o !== e &&
    !o.dead &&
    !o.ally &&
    o.st !== 'getup' &&
    !f.hits.has(o) &&
    // (two off one bat never meet: enemy.js airStep)
    !(f.swingFrame && f.swingFrame === o.fly?.swingFrame && o.vx * dir > 0) &&
    inWay(o, 34, 12)
  if (w.enemies.some(bowls)) return true
  // the pieces of a street a batted body sets off
  if (w.props.some((k) => !k.gone && (k.gim || k.kind === 'jar') && inWay(k, 30, 16))) return true
  const a = w.landmark
  if (a && !a.spent && inWay(a, a.width, a.depth)) return true
  const set = [w.play?.wheel, w.trial?.act, ...(w.play?.posts || [])]
  return set.some((o) => o && o.hp !== 0 && inWay(o, 26, 21))
}
