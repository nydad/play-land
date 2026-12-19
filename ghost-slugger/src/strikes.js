import { clamp } from './content.js'

// Frames are indexed from 1. The same active interval drives the contact
// pose, arc, crates, scenery, damage and weapon use. No inferred fractions.
export const swings = [
  {
    name: 'jab',
    duration: 15,
    start: 4,
    end: 9,
    lunge: 10,
    reach: 113,
    rear: 18,
    depth: 45,
    force: 0,
    damage: 18,
    hitstop: 2,
    power: 0.46,
    poses: [4, 6, 7],
  },
  {
    name: 'cross',
    duration: 17,
    start: 4,
    end: 10,
    lunge: 14,
    reach: 123,
    rear: 22,
    depth: 45,
    force: 1,
    damage: 21,
    hitstop: 3,
    power: 0.59,
    poses: [5, 6, 4],
  },
  {
    name: 'finish',
    duration: 26,
    start: 6,
    end: 15,
    lunge: 23,
    reach: 147,
    rear: 36,
    depth: 45,
    force: 3,
    damage: 39,
    hitstop: 5,
    power: 0.94,
    poses: [8, 6, 7],
  },
  {
    name: 'riser',
    duration: 22,
    start: 5,
    end: 12,
    lunge: 15,
    reach: 130,
    rear: 21,
    depth: 45,
    force: 2,
    damage: 30,
    hitstop: 4,
    power: 0.81,
    poses: [8, 9, 7],
  },
  {
    name: 'dive',
    duration: 19,
    start: 4,
    end: 11,
    lunge: 5,
    reach: 112,
    rear: 112,
    depth: 57,
    force: 2,
    damage: 33,
    hitstop: 5,
    power: 0.91,
    poses: [10, 11, 8],
  },
]
export function strikeSpec(g, k) {
  const s = swings[k]
  return k === 4 && g.has(12) ? { ...s, damage: 47, reach: 185, rear: 185, depth: 94 } : s
}
export function frameOf(a) {
  return (a.t / a.duration) * swings[a.kind].duration + 1e-7
}
export function attackPose(a) {
  const s = swings[a.kind],
    f = frameOf(a)
  return s.poses[f < s.start ? 0 : f < s.end + 1 ? 1 : 2]
}
export function active(a) {
  const f = frameOf(a),
    s = swings[a.kind]
  return f >= s.start && f < s.end + 1
}
export function inReach(s, p, target, dir = p.dir, offset = 0) {
  const dx = (target.x - p.x) * dir - offset
  const dz = target.z || 0
  if (dz > (s.name === 'dive' ? 32 : s.name === 'riser' ? 105 : 76)) return false
  return (
    dx >= -s.rear &&
    dx <= s.reach + (target.boss ? 20 : 0) &&
    Math.abs(target.y - p.y) <= s.depth + (target.boss ? 10 : 0)
  )
}
export function facing(g, p, k, x) {
  if (x) return Math.sign(x)
  const s = strikeSpec(g, k)
  let cost = Infinity,
    best = p.dir
  for (const e of g.enemies) {
    if (!e.hp || e.entry || e.mode === 'grabbed') continue
    const dx = e.x - p.x,
      dir = Math.sign(dx) || p.dir
    const step = Math.abs(clamp(p.x + dir * s.lunge, p.minX, p.maxX) - p.x)
    if (!inReach(s, p, e, dir, step)) continue
    const d = Math.abs(dx) + Math.abs(p.y - e.y) * 1.65 + (dir === p.dir ? 0 : 30)
    if (d < cost) {
      cost = d
      best = dir
    }
  }
  return best
}
export function feedback(p, e, tag, force, crit, blocked) {
  const s = tag === 'bat' && p.attack ? swings[p.attack.kind] : null
  const kind = blocked ? 'guard' : crit ? 'crit' : (s?.name ?? tag)
  let frames =
    s?.hitstop ??
    { throw: 4, bash: 4, tiger: 5, crash: 3, shot: 2, weapon: 1, blast: 1, bolt: 1, field: 2 }[tag] ??
    (force >= 2 ? 3 : 1)
  let power = s?.power ?? (force >= 2 ? 0.7 : 0.39)
  if (blocked) {
    frames = 2
    power = 0.44
  } else if (crit) {
    frames = Math.max(frames, 4)
    power = Math.max(0.85, power)
  }
  if (!e.hp) {
    frames = Math.max(frames, e.boss ? 8 : 4)
    power = Math.max(power, e.boss ? 1 : 0.85)
  }
  return { kind, frames, power }
}
export function contactPoint(p, e, tag, dir) {
  const bodyY = e.y - e.z - e.h * 0.52
  if (tag !== 'bat' || !p.attack) return { x: e.x - dir * 10, y: bodyY }
  const k = p.attack.kind,
    distance = Math.abs(e.x - p.x)
  const edge = Math.min(distance * 0.35, e.h * 0.23)
  const batY = p.y - p.z - [62, 60, 65, 91, 19][k]
  return {
    x: e.x - Math.sign(e.x - p.x) * edge,
    y: clamp(batY, e.y - e.z - e.h * 0.78, e.y - e.z - e.h * 0.23),
  }
}
