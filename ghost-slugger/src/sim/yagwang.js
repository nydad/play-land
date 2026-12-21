// Those who run uphill leave a trail for a shoe thief. One warning,
// one fixed footprint. It can try the other shoe if it comes up empty.
// Receive it with the same swing that bats back arrows or coins.
import { Rng, VW } from '../core/util.js'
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
  if (landed || m.n || w.phase !== 'fight' || m.x < w.cam.x - 18) s.gone = true
  else {
    w.run.count('shoeHops')
    mark(w, s, 1)
  }
}
export function batThief(w, s, perfect) {
  w.run.count('batThief')
  s.pierce = perfect ? 4 : 2
  s.vx = Math.sign(s.vx) * 405
  s.dmg = perfect ? 63 : 45
  s.z = 29
  s.trail = null
  w.score(perfect ? 2000 : 900, true)
  w.sfx('crack')
}
