// District interactions. No device captures a button or waits for the
// slugger to solve it. Timing, hit boxes and moving parts all live in the
// simulation so a suspend, hit stop or render rate cannot shift a cue.
import { clamp, bodyW, VW } from '../core/util.js'
import { deviceAt } from '../data/districts.js'
import { inMark } from './marks.js'
import { setPieceLine } from './teach.js'

export function setupDevice(w) {
  // A device belongs to its street (its row), wherever the night puts it.
  const preset = deviceAt(w.stage, w.room.row ?? w.room.index)
  w.device = null
  if (w.room.field && w.room.field !== 'chain') return
  if (!preset || w.arena || (w.belt.bends && ['roadblock', 'banner'].includes(w.room.event))) return
  // Floor devices occupy a fixed spot on side streets. On a landing
  // only the floating bloom and the guardian stone have a foothold.
  if (w.room.pass && !['lotus', 'idol'].includes(preset.kind)) return
  const { kind, hint } = preset
  const d = (w.device = {
    kind,
    t: 0,
    n: 0,
    x: w.left + 181,
    y: w.floor[0] + 34,
    z: 0,
    hits: new Set(),
    next: 1.6,
    flash: 0,
  })
  if (kind === 'crane') {
    d.anchor = w.cam.x + VW * 0.58
    d.angle = 0.73
    d.speed = -0.38
    d.next = 2
    d.y = w.floor[0] + ((w.room.row ?? w.room.index) % 2 ? 43 : 25)
    swingPosition(d)
  }
  if (kind === 'pinball')
    d.sides = [
      { dir: -1, y: d.y },
      { dir: 1, y: d.y },
    ]
  if (kind === 'idol') d.hp = 3
  if (kind === 'lotus') d.next = 1
  if (!w.room.pass || w.room.pass.first !== w.room.index)
    setPieceLine(w, kind, { text: hint, color: '#9ef3ff', t: w.time })
}

const inLane = (d, p, r, depth) => Math.abs(d.y - p.y) <= depth && Math.abs(d.x - p.x) <= r
function strikeCrowd(w, d, dir, power, r, depth, launch, vertical, radial = false) {
  for (const e of w.enemies) {
    if (e.st === 'grabbed' || e.def.boss || e.z > vertical || d.hits.has(e) || !w.targetable(e)) continue
    if (radial ? !inMark(d, e) : !inLane(d, e, r + bodyW(e), depth)) continue
    if (
      w.hit(e, {
        kind: 'fly',
        proc: true,
        juice: true,
        combo: true,
        breaks: true,
        dir: dir || Math.sign(e.x - d.x) || 1,
        launch,
        dmg: power,
        hs: 4,
      })
    )
      d.hits.add(e)
  }
}

function impact(w, d, color) {
  w.addFx({ type: 'spark', x: d.x, y: d.y, z: d.z + 14, life: 0.18, dir: w.player.dir, color, size: 16 })
  w.addFx({ type: 'ring', x: d.x, y: d.y, z: d.z + 14, life: 0.27, r: 35, color })
  w.hitstop = Math.max(w.hitstop, 4)
  w.shake = Math.max(w.shake, 3)
  d.flash = 0.13
}

// A launch into either wall fires a chrome ball back into that lane.
// Only one ball can be on the table. Its own victims cannot spawn a
// recursive volley on every rebound.
export function bumper(w, e, right) {
  const d = w.device
  if (d?.kind !== 'pinball' || d.ball || w.phase !== 'fight' || Math.abs(e.vx) < 120 || d.next > d.t) return
  const pad = d.sides[right ? 1 : 0]
  pad.y = e.y
  pad.flash = d.t + 0.42
  d.ball = {
    x: e.x,
    y: e.y,
    z: 14,
    vx: right ? -300 : 300,
    vy: 0,
    hits: new Set(),
    t: 0,
    bounces: 0,
    flash: 0,
  }
  d.next = d.t + 2.3
  w.run.count('pinballs')
  w.score(200, true)
  w.sfx('ping')
  impact(w, d.ball, '#ff69ca')
}
function pinball(w, d, dt) {
  const a = d.ball
  if (!a) return
  a.t += dt
  a.x += a.vx * dt
  a.y = clamp(a.y + a.vy * dt, w.floor[0], w.floor[1])
  a.flash = Math.max(0, a.flash - dt)
  a.z = 11 + 5 * Math.abs(Math.sin(a.t * 13))
  strikeCrowd(w, a, Math.sign(a.vx), 24, 9, 12, [202, 205], 45)
  if (a.x <= w.left || a.x >= w.right) {
    const right = a.x >= w.right
    a.x = right ? w.right : w.left
    const b = d.sides[right ? 1 : 0]
    b.y = a.y
    b.flash = d.t + 0.32
    w.sfx('ping')
    if (++a.bounces >= 2 || a.t >= 2.4) {
      impact(w, a, '#ff63c7')
      d.ball = null
      d.next = d.t + 1.2
    } else {
      a.hits.clear()
      a.vx = right ? -310 : 310
      const e = w.enemies.find((e) => w.targetable(e) && Math.abs(e.x - a.x) > 60)
      if (e) a.vy = clamp(((e.y - a.y) * 310) / Math.abs(e.x - a.x), -42, 42)
    }
  }
}

// The cart and the ball can be returned with the same contact window as
// a bat swing. Turning a cart is optional: sidestep it, jump, or dodge.
function cart(w, d, dt) {
  if (!d.active && d.t >= d.next) {
    d.active = true
    d.x = w.right + 12
    d.y = clamp(w.player.y, w.floor[0] + 5, w.floor[1] - 5)
    d.go = d.t + 1.12
    d.returned = d.hitP = false
    d.vx = -167
    d.hits.clear()
    d.n++
    w.sfx('chime')
  }
  if (!d.active) return
  if (d.t < d.go) {
    d.x = w.right + 12
    return
  }
  d.x += d.vx * dt
  const p = w.player
  if (d.returned) strikeCrowd(w, d, 1, 36, 19, 15, [280, 250], 32)
  else if (!d.hitP && p.z < 20 && inLane(d, p, 22, 12)) d.hitP = !!w.hurt(10, null, { kb: 140, dir: -1 })
  if (d.x < w.cam.x - 30 || d.x > w.cam.x + VW + 30) {
    d.active = false
    d.next = d.t + 6.1
  }
}

function steam(w, d) {
  const p = w.player
  if (!d.active && d.t >= d.next) {
    d.n++
    d.active = true
    d.go = d.t + 1.34
    d.x = clamp(p.x + p.vx * 0.19, w.left + 18, w.right - 18)
    d.y = p.y
    d.r = 34
    d.hits.clear()
    d.hitP = d.fired = false
    w.sfx('windup', { dur: 1.3 })
  }
  if (!d.active) return
  if (d.t >= d.go) {
    if (!d.fired) {
      d.fired = true
      w.sfx('steam')
      w.addFx({ type: 'ring', x: d.x, y: d.y, z: 1, flat: true, r: d.r, life: 0.26, color: '#b8f7ff' })
    }
    if (d.t - d.go < 0.25) {
      strikeCrowd(w, d, 0, 31, 0, 0, [92, 361], 20, true)
      if (!d.hitP && p.z < 18 && inMark(d, p))
        d.hitP = !!w.hurt(13, null, { kb: 80, dir: Math.sign(p.x - d.x) || 1 })
    }
    if (d.t - d.go > 0.55) {
      d.active = false
      d.next = d.t + 3.87
    }
  }
}

function lotus(w, d, dt) {
  const p = w.player
  if (!d.active && d.t >= d.next && d.n < 2) {
    d.n++
    d.active = true
    d.open = false
    d.x = w.right - 8
    d.y = clamp(d.n === 1 ? p.y : w.floor[0] + w.floor[1] - p.y, w.floor[0] + 6, w.floor[1] - 6)
    d.r = 34
    d.bloom = d.t + 1.46
    d.pulse = 0
    d.petals = 3
    d.hits.clear()
  }
  if (!d.active) return
  d.x -= 18 * dt
  if (d.x < w.left - 30) {
    d.active = false
    d.next = d.t + 4
    return
  }
  if (!d.open && d.t >= d.bloom) {
    d.open = true
    w.sfx('chime')
  }
  if (!d.open) return
  // Hold a moving patch of ground against the attackers for three ticks.
  // No need to stop attacking. Each pulse does a little more than the last.
  if (p.z <= 4 && inMark(d, p) && d.t >= d.pulse) {
    const n = 4 - d.petals
    w.heal(1 + n)
    w.spirit(5 + n * 2)
    w.addFx({ type: 'ring', x: d.x, y: d.y, z: 0, flat: true, r: 44, color: '#a4ffcd', life: 0.39 })
    w.sfx('heal')
    d.pulse = d.t + 0.55
    if (!--d.petals) {
      d.active = d.open = false
      d.next = d.t + 6
      w.run.count('blooms')
    }
  }
}

const ROPE = 115
function swingPosition(d) {
  d.x = d.anchor + ROPE * Math.sin(d.angle)
  d.z = 5 + ROPE * (1 - Math.cos(d.angle))
}
// A travelling trolley high above the floor carries a freely swinging
// weight. The weight hurts on its low pass. Bat it to send it back with
// a friendly pass, or bait a group into standing under the crane.
function crane(w, d, dt) {
  d.anchor = w.cam.x + VW * (0.52 + Math.sin(0.49 * d.t) * 0.13)
  const old = d.speed
  d.speed -= 4.6 * Math.sin(d.angle) * dt
  d.angle += d.speed * dt
  if (Math.abs(d.angle) > 0.86) {
    d.angle = Math.sign(d.angle) * 0.86
    d.speed = -Math.sign(d.angle) * 0.2
  }
  if (d.speed * old <= 0) {
    d.hits.clear()
    d.hitP = false
    if (d.t > d.next) w.sfx('clack')
  }
  swingPosition(d)
  if (d.t < d.next || d.z > 22) return
  const p = w.player,
    dir = Math.sign(d.speed) || 1
  const returned = d.safe > d.t
  if (!returned && !d.hitP && p.z < d.z + 23 && inLane(d, p, 18, 11))
    d.hitP = !!w.hurt(17, null, { down: true, kb: 169, dir })
  strikeCrowd(w, d, dir, returned ? 74 : 31, 14, 11, [returned ? 347 : 165, 231], 38)
}

function idol(w, d) {
  if (d.t < d.next) return
  if (d.hp > 0 && d.x >= w.left - 8 && d.x <= w.right + 8) {
    d.next = d.t + 2.8
    d.r = 76
    for (const e of w.enemies) {
      if (!w.targetable(e) || e.bounty || !inMark(d, e)) continue
      e.blessed = Math.max(e.blessed || 0, w.time + 2.3)
      e.idolMark = w.time + 2.3
    }
    w.sfx('smoke')
    w.addFx({ type: 'ring', x: d.x, y: d.y, z: 0, flat: true, r: d.r, color: '#ff6984', life: 0.5 })
  }
}

export function batDevice(w, p, x0, x1, a) {
  const d = w.device
  if (!d || w.phase !== 'fight' || a.otg) return
  const v = d.ball || d
  if (p.hitSet.has(v) || v.x < x0 - 12 || v.x > x1 + 12 || Math.abs(v.y - p.y) > a.depth + 6) return
  if (d.kind === 'cart' && d.active && !d.returned && p.dir > 0) {
    d.returned = true
    d.vx = 331
    d.go = d.t
    d.hits.clear()
    const x = clamp(d.x - 26, w.left, w.right)
    if (d.n === 1)
      w.drop(x, d.y, 'rice', 10) // bamboo steamer of mandu
    else if (d.n <= 3) w.drop(x, d.y, 'coins')
    w.sfx('heavy')
    w.run.count('carts')
  } else if (d.kind === 'pinball' && d.ball) {
    v.vx = p.dir * 365
    v.vy = 0
    v.hits.clear()
    w.sfx('ping')
  } else if (d.kind === 'crane' && d.z <= 43) {
    // A return on the downswing can break the iron gate. Tapping
    // the ball from behind still sends it safely through the pack.
    d.breaker = p.dir > 0 && (d.speed < 0 || a.breaks || a.fin || a.kind === 'charge')
    d.speed = p.dir * 1.92
    d.hits.clear()
    d.safe = d.t + 1.23
    d.next = d.t
    w.sfx('clang')
    w.run.count('wrecks')
  } else if (d.kind === 'idol' && d.hp > 0) {
    d.hp -= a.breaks || a.kind === 'charge' ? 3 : 1
    w.sfx('clank')
    if (d.hp <= 0) {
      w.run.count('exorcisms')
      d.r = 134
      for (const e of w.enemies) if (e.idolMark > w.time) e.blessed = e.idolMark = 0
      strikeCrowd(w, d, 0, 98, 0, 0, [275, 277], 65, true)
      w.addFx({ type: 'ring', x: d.x, y: d.y, z: 0, r: d.r, flat: true, life: 0.47, color: '#61ffe9' })
      w.drop(d.x, d.y, 'soda')
      w.sfx('burst')
    }
  } else return
  impact(w, v, '#aafffb')
  p.hitSet.add(v)
  // Keeping one foe alive must not buy endless credits from the scenery.
  d.batted = (d.batted || 0) + 1
  if (d.batted <= 3) w.score(120, true)
}

const steps = { cart, pinball, steam, lotus, crane, idol }
export function stepDevice(w, dt) {
  const d = w.device
  if (!d || w.phase !== 'fight' || w.player.dying || w.player.st === 'dead') return
  d.t += dt
  d.flash = Math.max(0, d.flash - dt)
  steps[d.kind](w, d, dt)
}
