// A catcher can receive one ordinary launch in his mitt. A perfect home
// run beats it. Keep the original body in the world throughout the catch,
// so a melee interruption, wall or save cannot duplicate a ghost or a KO.
import { clamp } from '../core/util.js'
import { meleeBounds, inMelee } from './marks.js'

export function fieldCatch(w, c, e, startTell) {
  if (
    c.def.ai !== 'catcher' ||
    c.st !== 'move' ||
    c.cd > 0 ||
    c.inv > 0 ||
    w.time < c.noCatch ||
    e.bounty ||
    e.def.boss ||
    e.fly.sweet ||
    e.fly.returned ||
    e.fly.catcher ||
    e.z < 5 ||
    e.z > 55 ||
    e.vx * c.dir >= 0 ||
    (e.x - c.x) * c.dir < -1 ||
    !w.takeToken(c, 'melee')
  )
    return false
  startTell(w, c, 'return', 0.61)
  if (c.st !== 'tell') return false
  c.vx = c.vy = 0
  c.aim = { kind: 'lane', ...meleeBounds(c, 187, 11, 0), life: c.tell, t: 0, source: c, attack: 'return' }
  w.hazards.push(c.aim)
  e.fly.catcher = c
  e.fly.aim = c.aim
  e.fly.hits.add(c)
  c.noCatch = w.time + 3.5
  w.run.count('caught')
  w.hitstop = Math.max(5, w.hitstop)
  w.sfx('grab')
  w.pop(c.x, c.y - c.def.h - 6, 'CATCH', '#ffdc63')
  fieldStep(w, e)
  return true
}

export function fieldStep(w, e) {
  const f = e.fly,
    c = f.catcher
  if (!c.dead && c.kind === 'return' && c.aim === f.aim) {
    if (c.st === 'tell') {
      e.frame = e.def.hit[2]
      e.x = clamp(c.x + c.dir * 22, w.left + 8, w.right - 8)
      e.y = c.y
      e.z = 36 + Math.sin(c.t * 5) * 8
      e.vx = e.vy = e.vz = 0
      return true
    }
    if (c.st === 'act') {
      e.vx = c.dir * 364
      e.vz = 173
      e.vy = 0
      f.returned = true
      f.by = 'return'
      f.catcher = null
      f.pitching = c
      f.owner = 'e'
      w.sfx('shoot')
      return false
    }
  }
  // Hitting the catcher during the wind-up drops the body at his feet.
  e.fly = null
  e.vx = e.vy = e.vz = 0
  return false
}
export function returnHit(w, e) {
  const p = w.player,
    f = e.fly
  if (!f || f.owner !== 'e' || !f.pitching) return
  if (e.z <= 0 || Math.sign(e.vx) !== f.aim.dir || !inMelee(f.aim, e)) {
    e.fly = null
    return
  }
  if (Math.abs(p.x - e.x) > 17 || Math.abs(p.y - e.y) > 11 || p.z > e.z + 18 || p.z + 60 < e.z) return
  const hit = w.hurt(Math.round(10 * f.pitching.dmgMul), f.pitching, {
    dir: f.aim.dir,
    shot: true,
    kb: 155,
    down: true,
  })
  if (hit && e.fly === f) {
    e.vx *= -0.25
    e.vz = 134
    e.fly = null
    w.sfx('heavy')
  }
}
// Deflect a returned body even if the first launch was a killing blow.
export function batReturn(w, p, e) {
  const f = e.fly
  e.vx = 414 * p.dir
  e.vz = 202
  f.owner = 'p'
  f.by = 'charge'
  f.hits = new Set([e])
  f.sweet = true
  f.power = 48
  f.pitching = null
  w.hitstop = Math.max(w.hitstop, 8)
  w.run.count('returnBats')
  w.sfx('crack')
  w.addFx({ type: 'spark', x: e.x, y: e.y, z: e.z, life: 0.2, size: 20, color: '#fff6c0', dir: p.dir })
  w.spirit(12)
  w.recover()
}
