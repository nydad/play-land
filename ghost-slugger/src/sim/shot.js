// The HOME RUN's shot. For the freeze the street behind the batter and the body goes dark; as the
// freeze lets go the light comes back, HOME RUN! is up once, and a SWEET SPOT's body leaves the park.
// This is the record the picture is drawn from (view/shot.js). Nothing in the fight reads it.

const FADE = 20 // frames for the light to come back: a third of a second
export const WORD = 42 // frames the word is up
const SKY = 20 // frames from the lane to the star, fewer for a body that was long on the lane:
const DONE = 40 // the star is due this many after the freeze, give or take
const LATE = 36 // a body still busy down there by now stays down
const STAR = 8 // the star's own frames
const LIFT = 26 // how high a body that is leaving rides over the lane before it goes
const FULL_GAP = 3 // seconds: a HOME RUN sooner than this after a full shot gets the dark alone

export function openShot(w, e, info) {
  const now = w.shot
  // two bodies off one bat are one shot
  if (now && now.at === w.frames) return now.victims.push(e)
  const full = !(w.time - (w.shotAt ?? -9) < FULL_GAP)
  if (full) w.shotAt = w.time
  // A boss and a named foe have endings of their own, and a BURNING body is still a bomb on the floor
  const flies =
    full &&
    info.crit &&
    info.kind === 'charge' &&
    !!w.belt &&
    !e.def.boss &&
    !e.bounty &&
    !e.affix?.has('burning')
  w.shot = {
    at: w.frames,
    free: null, // the frame the freeze let go
    k: 0, // frames in motion since
    dir: info.dir ?? 1,
    x: info.contactX ?? e.x - (info.dir ?? 1) * 4,
    y: e.y,
    z: info.contactZ ?? (e.z || 0) + e.def.h * 0.55,
    victims: [e],
    word: full ? 'HOME RUN!' : null,
    wordAt: null,
    sky: flies ? { e, up: null } : null,
  }
}

// once a step, the frozen ones too
export function stepShot(w) {
  const s = w.shot
  if (!s || w.hitstop > 0) return
  if (s.free == null) {
    // the blow's own sparks are one frame old: the star behind the bodies stood in for them
    for (const f of w.fx) if (f.type === 'spark' && f.t < 0.02) f.t = f.life
    s.free = w.frames
    s.wordAt = w.frames
  }
  s.k++
  const sky = s.sky
  if (sky && sky.up == null) {
    const e = sky.e
    if (e.gone || w.trans || s.k > LATE) s.sky = null
    else if (leaves(w, e)) {
      const len = Math.max(12, Math.min(SKY, DONE - s.k))
      Object.assign(sky, { up: s.k, len, x: e.x, y: e.y, z: ride(w, e) })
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

// The body goes up when it has nobody left to hit: bowling a row is seen on the lane, and nothing
// is ever knocked over by a body that has left it.
function leaves(w, e) {
  if (e.st !== 'air' || !e.fly || Math.abs(e.vx) <= 120) return true
  return !ahead(w, e)
}
const NEAR = 34
function ahead(w, e) {
  const dir = Math.sign(e.vx)
  const drift = Math.abs(e.vy || 0) * 0.5
  const inWay = (o) => (o.x - e.x) * dir > -30 && Math.abs(o.y - e.y) < NEAR + drift
  if (w.enemies.some((o) => o !== e && !o.dead && !o.ally && !e.fly.hits.has(o) && inWay(o))) return true
  if (w.props.some((k) => !k.gone && inWay(k))) return true
  // what a street can do with a batted body, or the body with the street
  if ((w.landmark && !w.landmark.spent) || w.play || (w.trial && !w.trial.won) || w.device || w.stall)
    return true
  return !!(w.b.has.has('fire_swing') || w.b.has.has('ball') || e.fly.bound || e.fly.cut || e.fly.catcher)
}
