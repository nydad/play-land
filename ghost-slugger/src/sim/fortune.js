// A picnic jar has two uses. Take it on foot for a sure snack, or bat it
// down a crowded street: each different ghost it strikes adds to the spill.
import { Rng, clamp, bodyW } from '../core/util.js'
import { procMul } from '../data/charms.js'
import { nightStalls, shaped } from './night.js'

const stalls = [
  [2, 7, 11],
  [2, 7, 11],
  [2, 9, 15],
  [5, 9, 14],
  [11, 13, 15],
  [1, 11, 15],
]

export function jarAt(seed, stage, short = false) {
  const rng = new Rng(seed ^ 0x6f6e6769)
  if (![0, rng.int(1, 2), rng.int(3, 5)].includes(stage)) return -1
  return rng.pick(short ? nightStalls(seed, stage).jar : stalls[stage])
}
export function setJar(w) {
  if (w.belt?.edition !== 7 || w.arena || w.room.index !== jarAt(w.run.seed, w.stage, shaped(w.run))) return
  const p = w.player,
    dir = p.x < w.midX + 24 ? 1 : -1
  const x = clamp(p.x + dir * 103, w.left + 28, w.right - 25)
  const q = w.room.waves[0].list.find((m) => m.side !== 'L')
  const y = w.floor[0] + clamp(8 + 23 * (q?.lane ?? 1), 15, 70)
  // Change a nearby crate where possible. Never take a fixture or a
  // thrown barrel out of play at the street boundary.
  w.props = w.props.filter(
    (k) => k.gim || k.fly || k.rollIn || Math.abs(k.x - x) > 34 || Math.abs(k.y - y) > 20
  )
  w.props.push({ kind: 'jar', x, y, z: 0, age: 0 })
  w.run.count('jars')
}

export function batJar(w, k, dir, a) {
  if (k.gone || k.fly || !dir) return
  const strong = !!(a.fin || a.weave || a.kind === 'charge' || a.kind === 'fly')
  k.fly = { vx: dir * (strong ? 343 : 269), vy: (a.tilt || 0) * 76, hits: new Set(), strong, t: 0 }
  w.run.count('jarDrives')
  if (a.orb) w.run.count('jarBalls')
  w.hitstop = Math.max(w.hitstop, 4)
  w.sfx('crack')
  flare(w, k, dir)
}

function flare(w, k, dir) {
  w.addFx({ type: 'spark', x: k.x, y: k.y, z: 14, dir, size: 14, life: 0.18, color: '#ffe384' })
}
function take(w, k) {
  // Use the district's actual snack, including its art, healing mods
  // and overflow points. Do not also leave a meal on the ground.
  k.gone = true
  w.run.count('jarSnacks')
  w.drop(k.x, k.y, 'rice')
  const food = w.pickups.at(-1)
  Object.assign(food, { x: w.player.x, y: w.player.y, z: 0, vz: 0, vx: 0, catchAt: 0, t: 0.3, magnet: true })
  w.addFx({ type: 'ring', x: k.x, y: k.y, z: 16, life: 0.31, r: 23, color: '#7dffb0' })
}

// Every ghost the jar strikes adds to what spills out: a soda for one,
// a snack and a gold toad for two, the whole feast for three. Walking
// in is the only sure snack.
function crack(w, k) {
  const n = k.fly.hits.size
  const won = n >= 3
  k.gone = true
  const x = clamp(k.x, w.left + 13, w.right - 13),
    y = clamp(k.y, ...w.floor)
  for (let i = 0; i < 12; i++)
    w.addFx({
      type: 'chip',
      x,
      y,
      z: 16,
      vx: w.fxr.range(-114, 114),
      vy: w.fxr.range(-158, -57),
      grav: 416,
      life: 0.54,
      color: ['#fff8df', '#4b99ec', '#ffbf49'][i % 3],
    })
  w.sfx('break')
  if (n) w.drop(x + 11, y, ['soda', 'rice', 'chicken'][Math.min(n, 3) - 1])
  if (n >= 2) w.drop(x - 11, y, 'toad')
  if (!won) return
  w.run.count('feasts')
  w.addFx({ type: 'ring', x, y, z: 19, life: 0.4, r: 55, color: '#ffe973' })
  w.sfx('goldCrown')
  w.belt.receipt = { text: 'FEAST', t: w.time, life: 2.4, color: '#ffe973' }
}

export function stepJar(w, k, dt) {
  if (k.gone) return
  const p = w.player
  k.age += dt
  if (!k.fly) {
    if (k.x < w.left - 6 || k.y < w.floor[0] - 2 || k.y > w.floor[1] + 2) {
      k.gone = true
      return
    }
    for (const e of w.enemies) {
      if (
        e.fly?.owner !== 'p' ||
        Math.abs(e.vx) < 85 ||
        Math.abs(k.x - e.x) > bodyW(e) + 9 ||
        Math.abs(k.y - e.y) > 16 ||
        e.z > 32
      )
        continue
      batJar(w, k, Math.sign(e.vx), { kind: 'fly', tilt: Math.sign(e.vy || 0) })
      break
    }
    if (
      !k.fly &&
      !p.dying &&
      p.hp > 0 &&
      (p.st === 'walk' || p.st === 'idle' || p.st === 'dodge') &&
      p.z < 5 &&
      Math.hypot(p.x - k.x, (p.y - k.y) * 1.45) < 17
    )
      take(w, k)
    return
  }
  const a = k.fly
  a.t += dt
  k.x += a.vx * dt
  k.y = clamp(k.y + a.vy * dt, ...w.floor)
  k.z = 2 + Math.abs(Math.sin(a.t * 13)) * 7
  if (a.vy && w.floor.includes(k.y)) a.vy = 0
  for (const e of w.enemies) {
    if (
      a.hits.has(e) ||
      !w.targetable(e) ||
      e.st === 'grabbed' ||
      e.z > 45 ||
      Math.abs(e.x - k.x) > bodyW(e) + 12 ||
      Math.abs(e.y - k.y) > 19
    )
      continue
    const dir = Math.sign(a.vx)
    if (
      !w.hit(e, {
        kind: 'fly',
        dmg: (a.strong ? 23 : 15) * procMul(w.stage),
        dir,
        combo: true,
        proc: true,
        breaks: a.strong,
        hs: 4,
        launch: [157, 154],
        color: '#87eaff',
      })
    )
      continue
    a.hits.add(e)
    w.run.count('jarHits')
    w.sfx('ping', { pitch: 0.87 + a.hits.size * 0.21 })
    flare(w, k, dir)
    if (a.hits.size >= 3) return crack(w, k)
  }
  if (a.t > 2.65) return crack(w, k)
  if (k.x < w.left || k.x > w.right) {
    if (!a.strong || a.reflected) return crack(w, k)
    k.x = clamp(k.x, w.left, w.right)
    a.reflected = true
    a.vx *= -1
    a.vy = 0
    w.sfx('knock')
    flare(w, k, Math.sign(a.vx))
  }
}
