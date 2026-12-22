// Charge beyond the white release window to spend a single spirit stock.
// No auto-cast, no drain during the wind-up and no cost for a dodge or jump.
import { SP_UNIT } from '../data/spirit.js'
import { VW, clamp } from '../core/util.js'
import { reflect } from './procs.js'

const possible = (w, p) => w.belt && w.phase === 'fight' && !w.cage && p.sp >= SP_UNIT
export function focusBat(w, p) {
  const was = p.focus
  const lead = 0.16 * w.b.sweetWin
  p.focus = p.chargeLvl === 2 && possible(w, p) ? clamp((p.sweetT - lead) / 0.56, 0, 1) : 0
  if (p.focus === 1 && was !== 1) {
    w.addFx({ type: 'ring', x: p.x, y: p.y, z: 35, r: 37, color: '#f598ff', life: 0.24 })
    w.sfx('surge')
  }
}
export function releaseDrive(w, p) {
  // Only a charge shown as ready on a held frame may spend spirit.
  if (p.focus !== 1 || !possible(w, p)) return false
  p.sp -= SP_UNIT
  p.inv = Math.max(p.inv, 0.13)
  p.focus = 0
  return true
}

export function launchDrive(w, p, a) {
  const comet = a.drive === 'comet'
  w.drive = {
    kind: a.drive,
    origin: p.x,
    x: p.x + (comet ? 29 : 0) * p.dir,
    y: p.y,
    dir: p.dir,
    age: 0,
    step: 0,
    hits: p.hitSet,
    swingFrame: p.swingFrame,
  }
  w.run.count(a.drive)
  w.sfx(a.drive === 'ribbon' ? 'twine' : a.drive === 'ram' ? 'heft' : comet ? 'comet' : 'doublecut')
  w.kick(p.dir, 5, 9)
  w.addFx({ type: 'ring', x: p.x + p.dir * 29, y: p.y, z: 36, life: 0.18, r: 42, color: '#eab7ff' })
}

function pulse(w, e, dir, dmg, launch, hs, fin) {
  return w.hit(e, {
    kind: 'charge',
    drive: true, // (an SP bar's worth: no boss catches it, duel.js)
    proc: true,
    combo: true,
    juice: true,
    dir,
    dmg,
    hs,
    launch,
    fin,
    spark: '#e8a7ff',
    color: '#da93ff',
    breaks: true,
    contactZ: (e.z || 0) + 33,
    swingFrame: w.drive.swingFrame,
  })
}

// Danbi bats a piercing ball all the way down her lane. Share the melee
// contact set so the first mask touched never also eats the projectile.
function cometStep(w, d, dt) {
  const old = d.x
  d.x += d.dir * 487 * dt
  const left = Math.min(old, d.x) - 13,
    right = Math.max(old, d.x) + 13
  for (const s of w.shots) {
    if (
      s.gone ||
      s.owner === 'p' ||
      !s.reflect ||
      s.pitch ||
      s.x < left ||
      s.x > right ||
      Math.abs(s.y - d.y) > 16 ||
      Math.abs(s.z - 34) > 29
    )
      continue
    reflect(w, s, d, false)
  }
  for (const e of w.enemies) {
    if (e.dead || e.ally || d.hits.has(e) || !w.inBox(e, left, right, d.y, 17, 0, 72)) continue
    if (pulse(w, e, d.dir, 49, [440, 217], 5, true)) {
      d.hits.add(e)
      w.addFx({ type: 'ring', x: e.x, y: e.y, z: 34, r: 24, life: 0.18, color: '#ffd2ff' })
    }
  }
  if (d.age > 0.73 || d.x > w.cam.x + VW + 20 || d.x < w.cam.x - 20) w.drive = null
}

// Taejin leaves two batters on the edges of the circle. The first sweeps
// pursuers into the centre, the second bats the pack back down the road.
// Position is locked at contact, so he can walk or dodge clear of the strike.
function twinStep(w, d) {
  if (d.age > 0.61) {
    w.drive = null
    return
  }
  const last = d.step === 1
  if (d.step >= 2 || d.age < (last ? 0.333 : 0.14)) return
  const dir = d.dir * (last ? 1 : -1)
  d.step++
  for (const e of w.enemies) {
    if (e.dead || e.ally || !w.inBox(e, d.x - 68, d.x + 68, d.y, 21, 0, 104)) continue
    const inward = Math.sign(d.x - e.x) || dir
    pulse(w, e, last ? dir : inward, last ? 33 : 17, last ? [330, 229] : [111, 182], last ? 8 : 4, last)
  }
  w.sfx(last ? 'crack' : 'skyhit')
  w.addFx({
    type: 'smear',
    x: d.x - dir * 39,
    y: d.y,
    z: 37,
    r: 57,
    dir,
    th: 6,
    a0: last ? 1.2 : -1.2,
    a1: last ? -1.1 : 1.1,
    color: last ? '#5ef0ff' : '#e7a4ff',
    life: 0.16,
  })
  w.addFx({
    type: 'ring',
    x: d.x,
    y: d.y,
    z: 8,
    r: 68,
    color: last ? '#5ef0ff' : '#ff9cff',
    life: 0.24,
    flat: true,
  })
}

// The tassel travels out and back along the cast lane. Spare the
// first swing's targets on the way out and catch them on the return.
function ribbonStep(w, d) {
  if (d.age > 0.64) {
    w.drive = null
    return
  }
  const back = d.age > 0.32
  if (back && !d.step) {
    d.step++
    d.hits = new Set()
    w.sfx('janggu')
  }
  const old = d.x
  d.x = d.origin + d.dir * 153 * Math.sin((Math.PI * d.age) / 0.64)
  for (const e of w.enemies) {
    if (
      !w.targetable(e) ||
      d.hits.has(e) ||
      !w.inBox(e, Math.min(old, d.x) - 15, Math.max(old, d.x) + 15, d.y, 28, 0, 87)
    )
      continue
    const dir = Math.sign(d.origin - e.x) || -d.dir
    if (pulse(w, e, dir, back ? 29 : 16, back ? [218, 222] : [59, 172], back ? 5 : 3, back)) {
      d.hits.add(e)
      if (e.st === 'air' && !e.bounty && !e.def.boss) e.vy = clamp((d.y - e.y) * 3, -84, 84)
    }
  }
}
export function stepDrive(w, dt) {
  const d = w.drive
  d.age += dt
  if (d.kind === 'comet') cometStep(w, d, dt)
  else if (d.kind === 'ribbon') ribbonStep(w, d)
  else if (d.kind === 'ram') {
    const p = w.player
    if (p.st !== 'atk' || p.atk?.drive !== 'ram' || d.age > 0.28) {
      w.drive = null
      return
    }
    d.x = p.x
    d.y = p.y
    if (d.age >= d.step * 0.055) {
      w.addFx({ type: 'dust', x: d.x, y: d.y, life: 0.27 })
      d.step++
    }
  } else twinStep(w, d)
}
