// Those who run uphill leave a trail for a shoe thief. One warning,
// one fixed footprint. It can try the other shoe if it comes up empty.
// Receive it with the same swing that bats back arrows or coins.
import { thiefOpen } from './teach.js'
import { Rng, VW, clamp } from '../core/util.js'
import { SP_UNIT } from '../data/spirit.js'
import { SEAMS, MAX_SEAM } from '../data/seams.js'
import { jarAt } from './fortune.js'
import { nightStalls, shaped } from './night.js'

// Leave boss tells, rolling gates, elevators and the early tutorial
// to themselves. One haunt early and one late, not always at the same stall.
const visits = [
  [10, 11, 12],
  [5, 6, 7, 11, 12],
  [9, 12, 14, 15],
  [4, 5, 6, 10, 12, 14],
  [9, 11, 13, 14, 15],
  [9, 10, 11, 12, 15, 16],
]
export function hauntSites(seed, stage, short = false) {
  const rng = new Rng(seed ^ Math.imul(stage + 19, 0x59c2d4ed))
  const jar = jarAt(seed, stage, short)
  const spots = (short ? nightStalls(seed, stage).thief : visits[stage]).filter((i) => i !== jar)
  const pairs = []
  for (const i of spots) for (const j of spots) if (j - i >= 2) pairs.push([i, j])
  return pairs.length ? rng.pick(pairs) : [spots[0], spots.at(-1)]
}
export function inviteThief(w) {
  const b = w.belt
  b.footfall = null
  if (!thiefOpen(w.run)) return
  if (b.edition < 7 || !w.run.stitches?.roads[w.stage]?.up || w.arena || w.room.leader) return
  const sites = hauntSites(w.run.seed, w.stage, shaped(w.run))
  if (sites.includes(w.room.index)) b.footfall = { after: w.time + (w.room.index === sites[0] ? 2.1 : 1.4) }
}
export function footfall(w) {
  const b = w.belt,
    p = w.player
  if (
    !b.footfall ||
    w.time < b.footfall.after ||
    w.phase !== 'fight' ||
    p.dying ||
    p.inv > 0 ||
    p.hp <= 0 ||
    w.arena ||
    b.bypass ||
    b.hunt ||
    p.held ||
    b.rushing
  )
    return
  if (b.orb?.phase === 'back' || w.shots.some((s) => !s.gone && s.owner === 'e' && Math.abs(s.y - p.y) < 20))
    return
  if (!w.enemies.some((e) => !e.ally && w.targetable(e) && w.onScreen(e.x))) return
  b.footfall = null
  w.run.count('thieves')
  const s = {
    kind: 'yagwang',
    owner: 'e',
    z: 76,
    vz: 0,
    vy: 0,
    r: 11,
    color: '#4ff8dd',
    dmg: 16 + w.stage * 2,
    life: 3.1,
  }
  w.shots.push(s)
  mark(w, s, 0)
}
// The first snatch sweeps along the street. On a miss it reaches
// across rows instead. Draw and test exactly the same footprint.
const along = { dx: 54, dy: 15 }
const across = { dx: 27, dy: 32 }
export function shoeArea(m) {
  return m.n ? across : along
}
function mark(w, s, n) {
  const p = w.player
  // Never lead a running player. Give the edge side of the mark to
  // the attacker to keep the whole silhouette on screen.
  const dir = p.x < w.cam.x + VW / 2 ? -1 : 1
  const life = n ? 0.92 : 1.13
  s.trail = { x: p.x, y: p.y, dir, n, t: 0, life }
  s.x = p.x - 86 * dir
  s.y = p.y
  s.z = 76
  s.vx = (dir * 86) / life
  s.reflect = false
  w.sfx('shoe', { again: !!n })
}
export function swoop(w, s, dt) {
  if (s.flee) return flee(w, s, dt)
  const m = s.trail,
    p = w.player
  if (w.arena || w.phase === 'clear' || p.dying || p.hp <= 0) {
    s.gone = true
    return
  }
  m.t += dt
  const u = Math.max(0, Math.min(1, 1 - (m.life - m.t) / 0.42))
  s.x = m.x - m.dir * (86 - 80 * u)
  s.z = 76 - 63 * u * u + Math.sin(m.t * 12) * (1 - u) * 4
  s.reflect = u > 0.06
  if (m.t < m.life) return
  // Only the actual red print hurts. The high part of the dive is
  // for a jump attack. Walking out of the print is always safe.
  const { dx, dy } = shoeArea(m)
  w.addFx({ type: 'ring', x: m.x, y: m.y, z: 3, r: dx, flat: true, life: 0.27, color: '#ff5944' })
  const inReach = Math.abs(p.x - m.x) <= dx && Math.abs(p.y - m.y) <= dy && p.z < 24
  const landed = inReach && w.hurt(s.dmg, null, { shot: true, dir: m.dir, kb: 88 })
  if (landed === true) w.run.count('lostShoes')
  w.sfx('clack')
  if (landed === true && snatch(w, s, m)) return
  if (landed || m.n || w.phase !== 'fight' || m.x < w.cam.x - 18) s.gone = true
  else {
    w.run.count('shoeHops')
    mark(w, s, 1)
  }
}
// A landed snatch takes the newest level this alley gave. With none
// left it takes one SP stock. The thief runs for the open side of the
// street with its loot, faster than any walk (99) and slower than any
// sprint (159): catch it before it is off the screen and bat it back.
export const FLEE_TIME = 4
export const FLEE_SPEED = 105
const FLEE_HOP = 0.45
export function snatch(w, s, m) {
  const ball = w.run.stitches,
    road = ball?.roads[w.stage],
    p = w.player
  const gain = road?.gain ?? (road?.up ? 1 + Number(!!road.bonus) : 0)
  let loot = null
  // The last level of a power always stays: a fresh thread is weakened, never lost.
  if (road?.up && gain > 0 && ball.levels[road.id] > 1) {
    ball.levels[road.id]--
    road.gain = gain - 1
    road.stolen = (road.stolen || 0) + 1
    loot = { id: road.id }
  } else if (p.sp >= SP_UNIT) {
    p.sp -= SP_UNIT
    loot = { sp: SP_UNIT }
  }
  if (!loot) return false
  w.run.count('stolen')
  const def = loot.id && SEAMS[loot.id]
  const lv = loot.id ? ball.levels[loot.id] : 0
  w.belt.receipt = {
    text: 'STOLEN  ' + (def ? def.name + ' LV' + (lv + 1) + '→' + lv : 'SP'),
    color: '#ff5944',
    t: w.time,
    life: 2.4,
  }
  w.addFx({ type: 'ring', x: p.x, y: p.y, z: 30, r: 34, life: 0.4, color: def?.color || '#5ef0ff' })
  w.pop(p.x, p.y - 72, 'STOLEN', '#ff5944', { big: true })
  w.sfx('runaway')
  // Away from the knockback, toward the open side: at least half a screen to run.
  const dir = -m.dir
  Object.assign(s, {
    trail: null,
    loot,
    flee: { t: 0, dir, y: m.y },
    x: m.x,
    y: m.y,
    z: 30,
    vx: 0,
    vy: 0,
    reflect: false,
    life: FLEE_TIME + 0.5,
  })
  return true
}
function flee(w, s, dt) {
  const f = s.flee
  if (w.arena || w.phase === 'clear') return getAway(w, s)
  f.t += dt
  // It leaps clear with the loot, out of reach of a swing already
  // buffered, then drops to bat height and runs along the same row.
  const hop = f.t < FLEE_HOP
  s.vx = f.dir * FLEE_SPEED
  s.x += s.vx * dt
  s.y = f.y
  s.z = hop ? 30 + 52 * Math.sin((Math.PI * f.t) / FLEE_HOP) : 30 + Math.abs(Math.sin(f.t * 9)) * 5
  s.reflect = !hop
  if (f.t < FLEE_TIME && s.x > w.cam.x - 18 && s.x < w.cam.x + VW + 18) return
  getAway(w, s)
}
// Every looted thief ends one of two ways: it gets away, or it drops the loot.
// The word stays on screen even when the thief has just left it.
function getAway(w, s) {
  s.gone = true
  w.run.count('escaped')
  w.addFx({ type: 'ring', x: s.x, y: s.y, z: 30, r: 22, life: 0.3, color: '#4ff8dd' })
  w.pop(clamp(s.x, w.cam.x + 36, w.cam.x + VW - 36), s.y - 60, 'GOT AWAY', '#ff5944')
}
// An area, a stage or a boss that ends, or a respawn, clears the enemy shots.
// A thief with loot is never wiped: it gets away, counted and shown.
export function clearShots(w) {
  for (const s of w.shots) if (s.owner !== 'p' && !s.gone) s.loot ? getAway(w, s) : (s.gone = true)
}
function reclaim(w, s) {
  const loot = s.loot,
    ball = w.run.stitches
  s.loot = null
  s.flee = null
  w.run.count('reclaimed')
  if (loot.sp) w.spirit(loot.sp, true)
  const road = ball?.roads[w.stage]
  if (loot.id && ball.levels[loot.id] < MAX_SEAM) {
    ball.levels[loot.id]++
    if (road?.id === loot.id) {
      road.gain = (road.gain || 0) + 1
      road.stolen = Math.max(0, (road.stolen || 0) - 1)
    }
  }
  const def = loot.id && SEAMS[loot.id]
  w.belt.receipt = {
    text: 'RECOVERED  ' + (def ? def.name + ' LV' + ball.levels[loot.id] : 'SP'),
    color: def?.color || '#5ef0ff',
    t: w.time,
    life: 2.2,
  }
  w.pop(s.x, s.y - 60, 'RECOVERED', def?.color || '#5ef0ff', { big: true })
  w.sfx('power')
}
// Specials and gold chains wipe enemy shots off the street. A thief
// caught that way with loot drops it first: a hit is a hit.
export function sweepShot(w, s) {
  if (s.loot) reclaim(w, s)
  s.gone = true
}
export function batThief(w, s, perfect) {
  if (s.loot) reclaim(w, s)
  w.run.count('batThief')
  s.pierce = perfect ? 4 : 2
  s.vx = Math.sign(s.vx) * 405
  s.dmg = perfect ? 63 : 45
  s.z = 29
  s.trail = null
  w.score(perfect ? 2000 : 900, true)
  w.sfx('crack')
}
