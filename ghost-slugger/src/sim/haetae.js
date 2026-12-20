// Loose saddles are live in the street. Walk up to claim one, or a mask
// can get there first. Running, dodging or landing tramples a whole row.
import { clamp, bodyW } from '../core/util.js'
import { spawnEnemy } from './enemy.js'

export const RIDE_SECONDS = 19
export function dismount(w, e) {
  if (e.type !== 'rider' || e.unseated) return
  e.unseated = true
  e.frame = e.def.hit[2]
  const x = clamp(e.x, w.left + 16, w.right - 16)
  w.mounts.push({ x, y: e.y, dir: e.dir, t: 0, uses: e.reclaimed ? 1 : 2 })
  w.addFx({ type: 'dust', x, y: e.y, life: 0.3 })
  w.sfx('stomp')
}

function depart(w, p) {
  const dir = p.dir
  w.mounts.push({ x: p.x, y: p.y, dir, t: 0, exit: true })
  p.ride = null
  w.addFx({ type: 'dust', x: p.x, y: p.y, life: 0.28 })
}
export function saddleHit(w, p) {
  if (!p.ride) return false
  w.sfx('shield')
  p.inv = 0.55
  w.addFx({ type: 'ring', x: p.x, y: p.y, z: 25, r: 30, life: 0.28, color: '#64f2de' })
  if (--p.ride.uses === 0) depart(w, p)
  return true
}

export function updateMounts(w, dt) {
  const p = w.player
  for (const a of w.mounts) {
    a.t += dt
    if (a.exit) {
      a.x += a.dir * 264 * dt
      if (!w.onScreen(a.x, -48)) a.gone = true
      continue
    }
    if (a.t > 10 || a.x < w.cam.x - 40) {
      a.exit = true
      a.dir = -1
      continue
    }
    if (a.t < 0.42) continue
    if (
      !p.ride &&
      !p.dying &&
      p.z < 3 &&
      ['idle', 'walk', 'land', 'dodge', 'pick'].includes(p.st) &&
      Math.abs(p.x - a.x) < 30 &&
      Math.abs(p.y - a.y) < 17
    ) {
      a.gone = true
      p.ride = { uses: a.uses, until: w.time + RIDE_SECONDS, step: 0, attack: 0 }
      p.inv = Math.max(p.inv, 0.6)
      w.sfx('haste')
      w.addFx({ type: 'ring', x: p.x, y: p.y, z: 12, r: 42, life: 0.32, color: '#64f2de' })
      w.belt.receipt = { text: '해태  ·  달리면 돌진', color: '#64f2de', t: w.time }
      continue
    }
    if (a.t > 3.5 && a.uses === 2) {
      const thief = w.enemies.find(
        (e) =>
          e.type === 'talgwi' &&
          !e.bounty &&
          !e.dead &&
          e.st === 'move' &&
          Math.abs(e.x - a.x) < 25 &&
          Math.abs(e.y - a.y) < 15
      )
      if (!thief) continue
      w.releaseToken(thief)
      const rider = spawnEnemy(w, 'rider', thief.x, thief.y)
      Object.assign(rider, { st: 'move', reclaimed: true, cd: 0.65, hp: Math.min(rider.max, thief.hp + 30) })
      w.enemies[w.enemies.indexOf(thief)] = rider
      w.sfx('howl')
      a.gone = true
    }
  }
  w.mounts = w.mounts.filter((a) => !a.gone)
  if (!p.ride) return
  const ride = p.ride
  if (p.dying || p.st === 'dead' || w.phase === 'clear' || ride.until <= w.time) return depart(w, p)
  if (p.st === 'walk' || p.st === 'dodge') ride.step += (dt * Math.abs(p.vx)) / 12
  const dir = Math.sign(p.vx) || p.dir
  const landing = p.st === 'land' && p.t < dt * 1.1
  if (!(landing || p.st === 'dodge' || (p.st === 'walk' && p.running))) return
  if (p.z > 10) return
  if (w.frames % 6 === 0) w.addFx({ type: 'dust', x: p.x - dir * 14, y: p.y, life: 0.3 })
  ride.attack = w.time + 0.14
  for (const e of w.enemies) {
    if (!w.targetable(e) || e.z > 38 || e.trampled > w.time) continue
    const dx = (e.x - p.x) * dir
    if (
      (landing ? Math.abs(dx) > 54 : dx < 0 || dx > 32 + bodyW(e)) ||
      Math.abs(e.y - p.y) > (landing ? 20 : 14)
    )
      continue
    e.trampled = w.time + 0.9
    if (
      w.hit(e, {
        kind: 'fly',
        dmg: 35 + w.stage * 6,
        proc: true,
        combo: true,
        juice: true,
        dir: landing ? Math.sign(e.x - p.x) || dir : dir,
        hs: 5,
        breaks: true,
        launch: [255, 218],
        noHooks: true,
      })
    ) {
      ride.until -= 0.8
      w.sfx('stomp')
    }
  }
}
