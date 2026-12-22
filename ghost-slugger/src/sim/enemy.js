// Regular enemies: shared states plus one small brain per type.
import { bankOffCorner } from './weave.js'
import { groundBounce } from './rally.js'
import { clamp, approach, VW, bodyW, bodyH } from '../core/util.js'
import { enemyDef, STAGE_SCALE, AFFIXES } from '../data/enemies.js'
import { fieldCatch, fieldStep, returnHit } from './backstop.js'
import { crewBrain, crewStart, crewAct } from './crew.js'
import { bumper } from './devices.js'
import { STREET_DAMAGE } from './damage.js'
import { GRAV } from './world.js'
import { updateBoss, bossInit } from './boss.js'
import { makeBounty, bountyStep } from './bounty.js'
import * as procs from './procs.js'
import { hitStall, stallInReach, raidSpot } from './mods.js'
import { loadedStep, landLoaded } from './loaded.js'

export function spawnEnemy(w, type, x, y, q = {}) {
  const def = enemyDef(type, q.bounty)
  // bosses carry the numbers of the stage they guard; everyone else scales with the stage
  const sc = def.boss ? { hp: 1, dmg: def.dmg, speed: 1, tell: def.tell } : STAGE_SCALE[Math.min(5, w.stage)]
  const gate = w.run.gate || 0
  const affix = new Set(q.affix || [])
  let hp =
    def.hp * sc.hp * (q.elite ? 1.6 : 1) * (1 + (gate >= 1 ? 0.15 : 0)) * (def.boss && gate >= 5 ? 1.2 : 1)
  if (affix.has('iron')) hp *= 1.3
  // HORDE: twice the bodies, six-tenths the HP
  if (q.horde) hp *= 0.6
  hp = Math.round(hp * (w.run.casual ? 0.75 : 1))
  const e = {
    def,
    type,
    x,
    y,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    dir: x < w.cam.x + VW / 2 ? 1 : -1,
    st: 'enter',
    t: 0,
    hp,
    max: hp,
    speed: def.speed * sc.speed * (affix.has('swift') ? 1.35 : 1),
    dmgMul:
      (w.belt && !def.boss ? STREET_DAMAGE[w.stage] : sc.dmg) *
      (q.elite ? 1.2 : 1) *
      (w.run.casual ? 0.6 : 1),
    tellMul: sc.tell * (affix.has('swift') ? 0.85 : 1) * (gate >= 4 ? 0.87 : 1),
    cd: 0.5 + w.rng.next() * 1.1,
    elite: !!q.elite,
    affix,
    frame: def.sprite[0],
    flash: 0,
    inv: 0,
    juggle: 0,
    hoverOff: w.rng.range(-14, 26),
    yOff: w.rng.range(-18, 18),
    seed: w.rng.next(),
    walk: 0,
    bob: 0,
    bonus: !!q.bonus,
    horde: !!q.horde,
    // SIEGE: goes for the stall until something hits it
    raid: !!q.raid,
  }
  if (e.bonus) {
    e.hp = e.max = Math.round(def.hp * 0.6)
    e.speed = def.speed * 0.8
  }
  e.walk = e.seed * 4 // packs don't march in step
  if (def.scale) e.scale = def.scale
  if (def.boss) bossInit(w, e)
  if (q.bounty) makeBounty(w, e)
  return e
}

const dmg = (e, n) => Math.round(n * e.dmgMul)
const P = (w) => w.player

// How far the drawn body reaches either side of its feet (world units): the widest of the idle,
// walk and wind-up frames, measured off sprites.json. The hurtbox (def.w) is much narrower, so a
// clamp by it alone let a boss stand half off the screen.
const VIS = {
  talgwi: 34,
  jeoseung: 40,
  saseul: 47,
  yeou: 36,
  crow: 39,
  blossom: 37,
  guard: 51,
  wolf: 39,
  blade: 37,
  jangseung: 40,
  chasa: 33,
  bulgasari: 45,
  dueok: 67,
  wolha: 57,
  heukbeom: 63,
}
export const visW = (e) => (VIS[e.def.ai] ?? VIS[e.type] ?? (e.def.w || 10) * 3.4) * (e.scale || 1)
// Where a boss or a lieutenant may stand: inside the room and, its whole sprite, inside the view.
// A boss arena is one locked screen; a lieutenant keeps to the room walls (the view scrolls).
export function bigBounds(w, e) {
  const v = visW(e)
  const e0 = w.arena ? w.cam.x : w.roomL,
    e1 = w.arena ? w.cam.x + VW : w.roomR
  const lo = Math.max(w.left, e0 + v),
    hi = Math.min(w.right, e1 - v)
  return [lo, Math.max(lo, hi)]
}
// Keep a big body where its sprite shows, and off the player: a boss pressing you into a wall
// stops at your body (it never walks through you or stands on you); one that lands on you steps
// back off. Walking into it yourself passes through, as in the arcades.
function bigStep(w, e, x0) {
  if (e.st === 'enter') return
  const [lo, hi] = bigBounds(w, e)
  e.x = clamp(e.x, lo, hi)
  const p = P(w)
  if (
    e.dead ||
    e.hidden ||
    e.st === 'slammed' ||
    (e.st === 'stagger' && e.t > 0.12) ||
    p.st === 'dead' ||
    p.st === 'grab' ||
    e.st === 'grabbed'
  )
    return
  if (e.mv?.rush || e.sig?.rush || (e.z || 0) > 20 || p.z > 20) return
  const min = bodyW(e) + 9
  const dx = e.x - p.x
  if (Math.abs(dx) >= min || Math.abs(e.y - p.y) >= 12) return
  const moved = e.x - x0
  const toward = moved && Math.sign(moved) === Math.sign(p.x - x0)
  if (toward && Math.abs(x0 - p.x) >= min) {
    // it walked or lunged into you this frame: it stops at your body
    e.x = p.x + Math.sign(x0 - p.x) * min
    e.vx = 0
  } else if (toward || !(p.walked && Math.sign(p.walked) === Math.sign(dx))) {
    // already on you (it landed, blinked, or you walked in and it pressed on): no further in, and
    // a quick step back toward open floor
    if (toward) e.x = x0
    let side = Math.sign(e.x - p.x) || (p.x < w.midX ? 1 : -1)
    if (p.x + side * min > hi || p.x + side * min < lo) side = -side
    e.x += clamp(p.x + side * min - e.x, -3, 3)
  }
  e.x = clamp(e.x, lo, hi)
}

export function updateEnemy(w, e, dt) {
  e.bob = 0
  e.t += dt
  e.flash = Math.max(0, e.flash - dt)
  e.landT = Math.max(0, (e.landT || 0) - dt)
  e.inv = Math.max(0, e.inv - dt)
  if (e.dead) return deadStep(w, e, dt)
  if (e.loaded && loadedStep(w, e, dt)) return
  const x0 = e.x
  if (e.def.boss && !['air', 'grabbed'].includes(e.st)) {
    updateBoss(w, e, dt)
    move(w, e, dt)
    bigStep(w, e, x0)
    return
  }
  if (e.bounty && bountyStep(w, e, dt)) {
    move(w, e, dt)
    bigStep(w, e, x0)
    return
  }
  // PACK LEADER's howl: everyone in it gets their next swing sooner (seek walks them faster)
  e.cd -= dt * (e.howled > w.time ? 1.6 : 1)
  if (e.howled > w.time && Math.floor(w.time * 60) % 8 === 0)
    w.addFx({
      type: 'after',
      x: e.x,
      y: e.y,
      z: e.z,
      frame: e.frame,
      dir: e.dir,
      life: 0.16,
      color: '#ffb36b',
    })
  // AXE CHAIN knocked out of its wind-up: the ring goes with it
  if (e.ring && e.st !== 'tell' && e.st !== 'act') {
    if (!e.ring.fired) {
      e.ring.fired = true
      e.ring.life = 0
    }
    e.ring = null
  }
  if (e.arriving && e.st !== 'enter' && (e.st !== 'move' || Math.abs(e.x - w.player.x) < 122))
    e.arriving = false
  // nobody starts an attack from off screen
  if (!w.onScreen(e.x, 6) && e.st === 'move') e.cd = Math.max(e.cd, 0.25)
  switch (e.st) {
    case 'enter': {
      if (e.approach) {
        const a = e.approach
        if (w.phase === 'intro') {
          const delay = a.slot * 0.2
          const f = clamp((w.phaseT - delay) / ((w.room.introTime ?? 1.1) - delay), 0, 1)
          const end = a.x + [105, 151, 200][a.slot]
          e.x = a.start + (end - a.start) * f
          e.vx = e.vy = 0
          walkFrame(e, dt)
          return
        }
        e.st = 'move'
        e.t = 0
        e.cd = 3.2 + a.slot * 0.25
        break
      }
      let tx = clamp(clamp(e.x, w.cam.x + 28, w.cam.x + VW - 28), w.left + 28, w.right - 28)
      e.vx = Math.sign(tx - e.x) * e.speed * 1.2
      e.vy = 0
      if (e.door > 0) {
        // the back door: a few steps toward the camera out of the back of the floor
        e.door -= dt
        e.vx = 0
        e.vy = e.speed * 0.7 * (e.doorDir || 1)
        tx = e.x
        if (e.door > 0) tx = NaN
      }
      e.dir = e.vx ? Math.sign(e.vx) : e.dir
      walkFrame(e, dt, approachRate(w, e))
      if (Math.abs(tx - e.x) < 3) {
        e.door = 0
        e.st = 'move'
        e.t = 0
        // an elite says what it is once, as it steps in
        if (e.affix.size) {
          const tag = [...e.affix].map((a) => AFFIXES[a].name).join(' · ')
          w.pop(e.x, e.y - e.def.h * (e.scale || 1) - 12, tag, AFFIXES[[...e.affix][0]].color, {
            life: 1.1,
            vy: -14,
          })
        }
      }
      break
    }
    case 'move':
      // in front of a throw: it stands and stares while the body goes up (player.js throwIt)
      if (w.player.grab?.tech?.lane?.includes(e)) e.vx = e.vy = 0
      else brain(w, e, dt)
      break
    case 'tell':
      e.vx = approach(e.vx, 0, 300 * dt)
      e.vy = 0
      e.frame = e.def.sprite[2]
      if (e.kind === 'talons') e.z = approach(e.z, 48, dt * 110)
      // SHADE FOX: smoke keeps rising off her for the whole wind-up of the blink
      if (e.kind === 'blink' && Math.floor(e.t * 60) % 4 === 0) {
        const n = Math.floor(e.t * 15) % 3
        w.addFx({
          type: 'puff',
          x: e.x + (n - 1) * 12,
          y: e.y + 1,
          z: 8 + n * 18,
          life: 0.32,
          color: '#e0d4ff',
        })
      }
      if (e.t >= e.tell) {
        e.st = 'act'
        e.t = 0
        e.hitDone = false
        actStart(w, e)
      }
      break
    case 'act':
      actStep(w, e, dt)
      break
    case 'rec':
      e.vx = approach(e.vx, 0, 400 * dt)
      e.vy = 0
      e.frame = e.recFrame ?? e.def.sprite[3]
      if (e.t >= e.rec) {
        e.st = 'move'
        e.t = 0
        e.cd =
          (w.belt ? 0.37 + w.rng.next() * 0.65 : 0.6 + w.rng.next() * 0.9) * (e.affix.has('swift') ? 0.7 : 1)
        w.releaseToken(e)
      }
      break
    case 'hurt':
      e.vx = approach(e.vx, 0, 350 * dt)
      e.vy = 0
      if (e.reel) {
        const k = Math.min(1 / dt, 1 / Math.max(0.01, 0.17 - e.t))
        e.vx = (e.reel.x - e.x) * k
        e.vy = (e.reel.y - e.y) * k
        if (e.t >= 0.16) e.reel = null
      }
      e.frame = e.def.hit[1]
      if (e.t >= e.stun) {
        e.st = 'move'
        e.t = 0
        e.cd = Math.max(e.cd, 0.35)
        wake(e)
      }
      break
    case 'air':
      airStep(w, e, dt)
      break
    case 'down':
      e.frame = e.def.hit[3]
      e.vx = approach(e.vx, 0, 500 * dt)
      if (e.t > 0.7) {
        e.st = 'getup'
        e.t = 0
      }
      break
    case 'getup':
      e.frame = e.def.rise || e.def.hit[1]
      e.vx = 0
      if (e.t > 0.28) {
        e.st = 'move'
        e.t = 0
        e.juggle = 0
        e.otgN = 0
        e.inv = 0.15
        wake(e)
      }
      break
    case 'grabbed':
      // Held doubled over, or laid out flat in a giant swing.
      if (e.def.fall) e.frame = e.def.fall[e.z > 0 ? 1 : 3]
      else if (e.def.hit) e.frame = e.swung ? e.def.hit[2] : e.def.hit[1]
      e.vx = 0
      e.vy = 0
      return
  }
  move(w, e, dt)
  if (e.bounty) bigStep(w, e, x0)
}

// Back on its feet. Its clock ran on while it lay there, so an armoured ghost that a flying body or a
// bomb knocked out of its recovery wound up again on its first free frame: untouchable while it rises
// and unshaken in its wind-up, it could not be punished. It waits out what was left (World.react) first.
function wake(e) {
  if (!e.owed) return
  e.cd = Math.max(e.cd, e.owed)
  e.owed = 0
}

function approachRate(w, e) {
  if (!e.arriving || (w.player.x - e.x) * e.vx <= 0) return 1
  return e.st === 'enter' ? 1.58 : e.st === 'move' ? 1.45 : 1
}

function move(w, e, dt) {
  e.x += e.vx * dt * approachRate(w, e)
  e.y += e.vy * dt
  if (e.st !== 'enter') {
    // a batted body treats the screen edge as the wall, so every splat happens where you can see it
    const wl = Math.max(w.left, w.cam.x + 6),
      wr = Math.min(w.right, w.cam.x + VW - 6)
    if (e.st === 'air' && e.fly && (e.x < wl || e.x > wr)) {
      // wall splat / grand slam bounce
      const right = e.x > wr
      e.x = right ? wr : wl
      if (w.device) bumper(w, e, right)
      if (w.b.has.has('ball') && !e.fly.bounced) {
        e.fly.bounced = true
        e.vx = -e.vx * 0.85
        e.fly.hits = new Set([e])
      } else if (Math.abs(e.vx) > 160) {
        // wall splat: the body comes back off the wall toward the fight
        const speed = Math.abs(e.vx)
        w.run.tick('splat', 'wallball')
        if (!e.dead)
          w.hit(e, {
            // the splat is a collision like any other: FOLLOW THROUGH and WORK GLOVES' flyMul
            dmg: (8 + speed * 0.02) * w.b.flyMul,
            kind: 'fly',
            proc: true,
            juice: true,
            wall: true,
            hs: 6,
            combo: true,
            dir: right ? -1 : 1,
            launch: [Math.min(260, speed * 0.4), 180],
          })
        else if (e.fly?.homer) {
          // a home run drops at the wall: a full rebound crossed the screen onto the batter
          e.vx = right ? -20 : 20
          e.vz = Math.min(e.vz, 40)
        } else {
          e.vx = (right ? -1 : 1) * Math.min(260, speed * 0.4)
          e.vz = Math.max(e.vz, 140)
        }
        if (e.fly) {
          e.fly.hits = new Set([e])
          e.fly.floor = false
        }
        // (a HOME RUN that has left the park is not stopped by it: shot.js)
        if (!e.away) {
          w.addFx({
            type: 'spark',
            x: e.x,
            y: e.y,
            z: e.z + 30,
            life: 0.2,
            color: '#ffffff',
            size: 10,
            dir: right ? -1 : 1,
          })
          w.sfx('heavy')
        }
        // (the shake stays: its dice are the ones the charms roll)
        w.shake = Math.max(w.shake, 3)
        procs.flyLand(w, e, true)
        if (e.st === 'air' && !e.dead) e.pop = true
      } else e.vx = 0
    }
    e.x = clamp(e.x, w.left, w.right)
  }
  if (e.fly?.cut) bankOffCorner(w, e)
  e.y = clamp(e.y, w.floor[0], w.floor[1])
}

// four beats: stride, pass, push-off, pass; the passing beats sit a pixel higher
function walkFrame(e, dt, rate = 1) {
  // the feet follow the ground covered, one beat per 12 units, so nobody skates
  e.walk += (Math.hypot(e.vx * rate, e.vy) * dt) / 12
  const beat = Math.floor(e.walk) % 4
  const push = e.def.hit?.[0] != null && e.def.ai !== 'caster' ? e.def.hit[0] : e.def.sprite[1]
  e.frame = beat === 0 ? e.def.sprite[1] : beat === 2 ? push : e.def.sprite[0]
  e.bob = beat % 2 ? 1 : 0
}

// BURNING: the body goes up this long after it lands, over this patch of floor (the view fills
// a red ring there over the fuse)
export const BLAST_FUSE = 0.5
export const BLAST = { r: 42, ry: 18 }

function deadStep(w, e, dt) {
  if (e.def.boss) {
    updateBoss(w, e, dt)
    return
  }
  if (e.st === 'air') {
    // a knocked-out body still flies along its arc, and still hits whoever is in the way
    airStep(w, e, dt)
    move(w, e, dt)
    return
  }
  e.deathT = (e.deathT || 0) + dt
  e.frame = e.def.hit[e.ash ? 1 : 3]
  e.vx = approach(e.vx, 0, 400 * dt)
  e.x = clamp(e.x + e.vx * dt, w.left, w.right)
  if (e.affix.has('burning') && !e.blew && e.deathT > BLAST_FUSE) {
    e.blew = true
    w.addFx({ type: 'burst', x: e.x, y: e.y, z: 10, r: 40, life: 0.4, color: '#ff6a3d' })
    w.sfx('burst')
    const p = P(w)
    // the ring the view fills under the body over the fuse is exactly this patch
    if (((p.x - e.x) / BLAST.r) ** 2 + ((p.y - e.y) / BLAST.ry) ** 2 <= 1 && p.z < 30)
      w.hurt(dmg(e, 12), null, { dir: Math.sign(p.x - e.x) || 1, down: true })
  }
  if (e.deathT > 0.9) e.gone = true
}

// A body meets the floor: a thud and dust. A heavy one lands deeper, and a named foe's last fall
// shakes the street and rings the floor as a boss's does (knockdown.js).
function touchdown(w, e) {
  // a HOME RUN that has left the park lands nowhere (shot.js)
  if (e.away) return
  const named = e.dead && e.bounty
  w.sfx('thud', e.def.heavy || e.bounty ? { pitch: 0.7 } : undefined)
  for (const i of named ? [-1, 0, 1] : [0])
    w.addFx({ type: 'dust', x: e.x + i * 17, y: e.y, life: named ? 0.32 : 0.3 })
  if (!named) return
  w.shake = Math.max(w.shake, 6)
  w.addFx({ type: 'ring', x: e.x, y: e.y, z: 0, life: 0.26, r: 46, flat: true, color: '#ffcf3f' })
}

function airStep(w, e, dt) {
  if (e.fly?.catcher && fieldStep(w, e)) return
  e.vz -= GRAV * dt
  e.z += e.vz * dt
  // a jump it chose keeps its running pose; only a body knocked up flails
  e.frame = e.hop ? (e.def.hit?.[0] ?? e.def.sprite[1]) : e.def.hit[2]
  // Only the first flight is a friendly weapon. A caught ghost
  // threatens the batter until she returns it or it touches down.
  if (e.fly?.pitching) returnHit(w, e)
  if (e.fly && !e.fly.pitching && Math.abs(e.vx) > 120) {
    for (const o of w.enemies) {
      if (o === e || o.dead || o.ally || e.fly.hits.has(o) || o.st === 'enter') continue
      // Bodies exiting the same bat together are a single front. A new
      // target, a wall rebound or an opposing throw can still collide.
      if (e.fly.swingFrame && e.fly.swingFrame === o.fly?.swingFrame && e.vx * o.vx > 0) continue
      if (
        Math.abs(o.x - e.x) < bodyW(o) + bodyW(e) * 0.7 &&
        Math.abs(o.y - e.y) < 12 &&
        Math.abs(e.z - (o.z || 0)) < bodyH(o)
      ) {
        if (o.def.ai === 'catcher' && fieldCatch(w, o, e, startTell)) return
        procs.flyHit(w, e, o)
        if (!e.fly) break
      }
    }
  }
  if (e.z <= 0) {
    e.z = 0
    if (e.loaded && !e.dead) return landLoaded(e)
    // a hop it chose lands on its feet
    if (e.hop && !e.fly && !e.dead) {
      e.hop = false
      if (e.drop) {
        e.drop = false
        e.cd = Math.max(e.cd, 0.5)
        w.sfx('land')
        w.addFx({ type: 'dust', x: e.x, y: e.y, life: 0.3 })
      }
      e.st = 'move'
      e.vz = 0
      e.vx = 0
      e.landT = 0.05
      return
    }
    if (groundBounce(w, e)) return
    const hard = e.vz < -230
    if (hard || (e.fly && !e.fly.floor)) {
      // first touchdown of a batted body: it bounces once and comes back up for more
      if (e.fly) e.fly.floor = true
      e.vz = hard ? -e.vz * 0.32 : Math.max(110, -e.vz * 0.45)
      e.vx *= hard ? 0.6 : 0.55
      e.landT = 0.05
      touchdown(w, e)
      e.bounceJ = e.juggle || 0
      if (e.fly) {
        w.shake = Math.max(w.shake, 2)
        procs.flyLand(w, e, false)
      }
    } else {
      // the same flight as its bounce is already told; one that never bounced is heard here
      if (e.bounceJ !== (e.juggle || 0)) touchdown(w, e)
      e.bounceJ = null
      e.vz = 0
      e.vx *= 0.35
      e.vy = 0
      e.fly = null
      e.juggle = 0
      e.st = e.dead ? 'dead' : 'down'
      e.t = 0
      e.landT = 0.05
      if (e.dead) e.deathT = 0
    }
  }
}

// ---------------- brains ----------------
// The pincer rule: a melee attacker that joins one already on the player picks the other side.
function flankSide(w, e, p) {
  for (const o of w.enemies)
    if (o !== e && o.token === 'melee' && !o.dead && o.st !== 'grabbed') return -side(o, p)
  return side(e, p)
}
// Waiting enemies spread to both sides instead of bunching on the side they came from.
function hoverSide(w, e, p) {
  e.hoverT = (e.hoverT ?? e.seed * 2) - (w.edt ?? 1 / 60)
  if (e.hover == null) e.hover = side(e, p)
  if (e.hoverT > 0) return e.hover
  e.hoverT = 1.6 + e.seed
  let mine = 0,
    other = 0
  for (const o of w.enemies) {
    if (o.dead || o.st === 'enter' || o.ally) continue
    if (side(o, p) === e.hover) mine++
    else other++
  }
  if (mine - other >= 2) e.hover = -e.hover
  return e.hover
}
// Give each walker a preferred side of the floor. Match the entry when possible;
// a partner on the same side takes the free arc. Never pick a fresh side each tick.
function arc(w, e, p, width, crossing = false) {
  if (!e.depthSign) {
    let score = 0
    for (const o of w.enemies) {
      if (o === e || o.dead || o.ally || !o.depthSign || side(o, p) !== side(e, p)) continue
      score += o.depthSign
    }
    e.depthSign = score ? -Math.sign(score) : Math.sign(e.y - p.y) || (e.seed < 0.5 ? -1 : 1)
  }
  const [lo, hi] = w.floor
  // Near an edge, only a crossing opponent needs to change sides. If the whole
  // crowd flips together it reforms a single file against the opposite wall.
  const room = e.depthSign < 0 ? p.y - lo : hi - p.y
  const sign = crossing && room < 14 ? -e.depthSign : e.depthSign
  return clamp(p.y + sign * width, lo + 2, hi - 2)
}

// Approach on a curve. A flanker keeps clear until past the shoulder. A direct
// attacker cuts in over its last few steps, then winds up on a fixed line.
function closeY(w, e, p, destination, reach) {
  const dx = (e.x - p.x) * destination
  const passing = dx < 0
  const turn = passing ? 1 : clamp((dx - reach - 5) / 70, 0, 1)
  const offset = arc(w, e, p, passing ? 24 : 15 + e.seed * 7, passing || e.flankAround) - p.y
  if (passing) return p.y + offset
  if (e.flankAround && dx < reach) return p.y + offset * clamp(1 - dx / reach, 0, 1)
  return p.y + offset * turn
}
function waitY(w, e, p, passing = false) {
  const span = 20 + 6 * Math.sin(e.t * 2.7 + e.seed * 6) + Math.abs(e.yOff) * 0.43
  const y = arc(w, e, p, passing ? Math.max(span, 28) : span, passing)
  // At the top and bottom of the floor, don't wait in the striking lane.
  // Keep a second depth for the walkers on the clipped side.
  if (Math.abs(y - p.y) < 12 && !passing) {
    const sign = p.y < (w.floor[0] + w.floor[1]) / 2 ? 1 : -1
    return clamp(p.y + sign * (39 + 7 * e.seed), w.floor[0] + 2, w.floor[1] - 2)
  }
  return y
}
// Firing slots. Every shooter used to pick the same mark (half a screen out on her line), so a
// pair of casters or fans stacked into one sprite. Shooters on one side now take marks a
// body-and-a-half apart, nearest to her on the nearest mark so none walks through another:
// a lone one keeps the far mark, a second stands one nearer, a third further out when the screen
// has room. One with no mark left shares the outermost on the other depth lane and steps in only
// while its partner there is out of her lane.
const SLOT_GAP = 40
function fireSlot(w, e, p, s, want) {
  const m = Math.min(40, (e.def.w || 12) * (e.scale || 1) * 2.2 + 4)
  const lo = Math.max(w.cam.x + m, w.left + 14),
    hi = Math.min(w.cam.x + VW - m, w.right - 14)
  const key = (o) => Math.abs(o.x - p.x) + o.seed * 4
  const mates = []
  let rank = 0
  for (const o of w.enemies)
    if (o !== e && !o.dead && !o.ally && o.st !== 'enter' && (o.def.ai === 'caster' || o.def.ai === 'fan'))
      if (side(o, p) === s) {
        mates.push(o)
        if (key(o) < key(e)) rank++
      }
  const room = (dir) => (dir > 0 ? hi - p.x : p.x - lo)
  // squeezed against a wall or the screen edge: the far side has the room
  const dir = room(s) < want - SLOT_GAP - 6 && room(-s) > room(s) ? -s : s
  const far = Math.min(want, room(dir))
  const marks = mates.length ? [far - SLOT_GAP, far] : [far]
  if (mates.length >= 2 && room(dir) >= want + SLOT_GAP) marks.push(want + SLOT_GAP)
  let blocked = false
  let d = marks[rank]
  if (d == null) {
    // the outermost mark, so the order out from her never flips and no two swap places forever
    mates.sort((a, b) => key(a) - key(b))
    const partner = mates[marks.length - 1]
    d = marks[marks.length - 1]
    if (partner.depthSign) e.depthSign = -partner.depthSign
    blocked = partner.cd <= 0 || partner.st === 'tell' || partner.st === 'act'
  }
  return { x: clamp(p.x + dir * d, lo, hi), blocked }
}
// A shooter on its way to its mark does not plant for its wind-up and recovery on top of another.
function shooterBeside(w, e) {
  for (const o of w.enemies)
    if (o !== e && !o.dead && !o.ally && (o.def.ai === 'caster' || o.def.ai === 'fan'))
      if (Math.abs(o.x - e.x) < 20 && Math.abs(o.y - e.y) < 24) return true
  return false
}
// On the way to its mark, a shooter walks round another one planted for a shot in its path
// instead of through it.
function passBy(w, e, tx, ty) {
  if (Math.abs(tx - e.x) < 20) return ty
  const a = Math.min(e.x, tx) - 10,
    b = Math.max(e.x, tx) + 10
  for (const o of w.enemies) {
    if (o === e || o.dead || o.ally || !(o.def.ai === 'caster' || o.def.ai === 'fan')) continue
    if (o.st !== 'tell' && o.st !== 'act' && o.st !== 'rec') continue
    if (o.x < a || o.x > b || Math.abs(o.y - ty) >= 28) continue
    const [lo, hi] = w.floor
    let dir = Math.sign(e.y - o.y) || (e.seed < 0.5 ? -1 : 1)
    if ((dir < 0 ? o.y - lo : hi - o.y) < 32) dir = -dir
    return clamp(o.y + dir * 30, lo + 2, hi - 2)
  }
  return ty
}
function seek(w, e, tx, ty, mul = 1) {
  // stay where the player can see you: the whole body, not just the feet
  const m = Math.min(40, (e.def.w || 12) * (e.scale || 1) * 2.2 + 4)
  tx = clamp(tx, w.cam.x + m, w.cam.x + VW - m)
  const dx = tx - e.x,
    dy = ty - e.y
  const sp = e.speed * mul * (e.howled > w.time ? 1.4 : 1)
  e.vx = Math.abs(dx) > 3 ? Math.sign(dx) * sp : 0
  // Ease into a lane so a small change of target does not twitch the walk cycle.
  e.vy = Math.abs(dy) > 1.5 ? clamp(dy * 6, -sp * 0.68, sp * 0.68) : 0
  // separation: bodies, not points, so two big ones never stand in one spot on one depth line
  for (const o of w.enemies) {
    if (o === e || o.dead || o.st === 'enter' || (o.z || 0) > 20) continue
    const ox = e.x - o.x,
      oy = e.y - o.y
    if (Math.abs(ox) < Math.max(20, (bodyW(e) + bodyW(o)) * 0.8) && Math.abs(oy) < 9) {
      e.vx += Math.sign(ox || e.seed - 0.5) * 30
      e.vy += Math.sign(oy || e.seed - 0.5) * 18
    }
  }
  if (e.vx || e.vy) walkFrame(e, w.edt ?? 1 / 60, approachRate(w, e))
  else e.frame = e.def.sprite[0]
}
function face(e, p) {
  e.dir = Math.sign(p.x - e.x) || e.dir
}
function side(e, p) {
  return e.x < p.x ? -1 : 1
}
function aligned(e, p, tol = 6) {
  return Math.abs(e.y - p.y) <= tol
}
// At most three regulars wind up or swing at once, so a crowd still reads as separate threats;
// the rest keep their place and their token and go as soon as one is done.
const SWINGS = 3
function startTell(w, e, kind, tell) {
  if (!e.def.boss && !e.bounty) {
    let n = 0
    for (const o of w.enemies) if (o !== e && !o.dead && !o.ally && (o.st === 'tell' || o.st === 'act')) n++
    if (n >= SWINGS + (w.belt && w.run.gate >= 8 ? 1 : 0)) {
      w.releaseToken(e)
      e.cd = Math.max(e.cd, 0.2)
      return
    }
  }
  e.st = 'tell'
  if (kind === 'lunge') e.vx = 0
  e.vy = 0
  e.t = 0
  e.kind = kind
  e.tell = tell * e.tellMul
  e.sub = 0
  w.sfx('tell')
  // the variants' wind-ups have their own sound over the shared tick, as long as the tell
  if (e.type === 'bigmask') w.sfx('windup', { dur: e.tell })
  if (kind === 'sweep') w.sfx('whirl', { dur: e.tell })
  if (kind === 'blink') w.sfx('smoke', { dur: e.tell })
  if (kind === 'howl') w.sfx('howl', { dur: e.tell })
  if (kind === 'shove') w.sfx('clank')
  if (e.def.heavy || e.def.warn)
    w.addFx({ type: 'warn', x: e.x, y: e.y, z: e.def.h * (e.scale || 1) + 6, life: e.tell, color: '#ff4a5a' })
  // EXPRESS: the lane it will run lights up first
  if (kind === 'lunge' && e.def.lunge.lane)
    w.hazards.push({
      kind: 'lane',
      x: e.x,
      y: e.y,
      dir: e.dir,
      len: e.def.lunge.dist,
      life: e.tell,
      t: 0,
      follow: null,
    })
  // AXE CHAIN: the whole reach of the whirl is a red ring on the floor for the wind-up
  if (kind === 'sweep') {
    const S = e.def.sweep
    e.ring = {
      kind: 'slam',
      x: e.x,
      y: e.y,
      r: S.r,
      warn: e.tell,
      t: 0,
      life: 9,
      dmg: dmg(e, S.dmg),
      from: e,
    }
    w.hazards.push(e.ring)
  }
  // SHADE FOX: smoke gathers where she stands before she goes
  if (kind === 'blink')
    for (let i = 0; i < 3; i++)
      w.addFx({ type: 'puff', x: e.x + (i - 1) * 8, y: e.y, z: 14 + i * 14, life: e.tell, color: '#9a7dff' })
}

function brain(w, e, dt) {
  const p = P(w)
  const ai = e.def.ai
  face(e, p)
  const dx = Math.abs(p.x - e.x)
  const s = side(e, p)
  const playerDown =
    p.st === 'down' || p.st === 'knock' || p.st === 'dead' || p.st === 'out' || p.st === 'getup'
  if (e.approach) {
    const a = e.approach
    // The point comes straight in. One wing cuts across the back and the other
    // sweeps up the foreground. Sidestepping breaks the initial pincer.
    if (
      e.cd > 0 &&
      w.phaseT < (w.belt ? 2.86 : 2.32) &&
      (w.belt || dx > 18) &&
      !playerDown &&
      Math.abs(p.y - a.y) < 13 &&
      Math.abs(p.x - a.x) < (w.belt ? 96 : 38)
    ) {
      const span = a.slot === 1 ? 29 : 23
      const t = clamp(w.phaseT / (a.slot === 1 ? 1.41 : 1.54), 0, 1)
      const ty = a.y + a.wing * (span - (span - 4) * t)
      // Follow the first forward roll. A lane change still splits the three masks.
      const lead = w.belt ? clamp(p.x - a.x, -14, 84) : 0
      seek(w, e, a.x + 28 + lead, ty, [1, 0.93, 1.08][a.slot])
      return
    }
    e.approach = null
  }
  if (e.bonus) {
    // derby pitch: they just walk into the strike zone
    seek(w, e, p.x + s * 22, p.y, 1)
    face(e, p)
    return
  }
  if (e.raid && w.stall?.hp > 0) return raidBrain(w, e)
  if (e.affix.has('ghost') && e.t > 2.5 && w.rng.chance(dt * 0.4)) {
    // phantom: blink behind the player
    w.addFx({ type: 'puff', x: e.x, y: e.y, z: 30, life: 0.3, color: '#8fe8ff' })
    e.x = clamp(p.x - p.dir * 40, w.left + 10, w.right - 10)
    e.y = p.y
    e.t = 0
    w.addFx({ type: 'puff', x: e.x, y: e.y, z: 30, life: 0.3, color: '#8fe8ff' })
  }
  if (e.def.crew) return crewBrain(w, e, dt, playerDown, seek, startTell)
  if (ai === 'caster' || ai === 'fan') {
    const sh = e.def.shot
    // shooters keep their distance inside half a screen, so they stay in shot
    const want = Math.min(VW / 2 - 24, (sh.near + sh.far) / 2 + e.hoverOff)
    const slot = fireSlot(w, e, p, s, want)
    const tx = slot.x
    if (dx < 50 && e.blinkCd === undefined) e.blinkCd = 0
    e.blinkCd = Math.max(0, (e.blinkCd ?? 2) - dt)
    if (dx < 46 && e.blinkCd <= 0 && !playerDown) {
      e.blinkCd = 5
      w.addFx({ type: 'puff', x: e.x, y: e.y, z: 30, life: 0.3, color: ai === 'fan' ? '#ff8ad0' : '#7dffb0' })
      e.x = clamp(p.x + (p.x < w.cam.x + VW / 2 ? 1 : -1) * 130, w.cam.x + 20, w.cam.x + VW - 20)
      e.x = clamp(e.x, w.left + 20, w.right - 20)
      w.addFx({ type: 'puff', x: e.x, y: e.y, z: 30, life: 0.3, color: ai === 'fan' ? '#ff8ad0' : '#7dffb0' })
      return
    }
    // Step into her lane only to shoot, and only when the slot partner on the same mark is not
    // already standing there; then back out to the wait lane.
    const stepIn = e.cd <= 0 && (e.token || w.tokens.ranged < w.cap.ranged) && !slot.blocked
    seek(w, e, tx, passBy(w, e, tx, stepIn ? p.y : waitY(w, e, p)), dx < sh.near * 0.7 ? 1.2 : 0.85)
    face(e, p)
    if (
      e.cd <= 0 &&
      aligned(e, p, ai === 'fan' ? 14 : 7) &&
      (Math.abs(e.x - tx) < 14 || !shooterBeside(w, e)) &&
      dx > 60 &&
      dx < sh.far + 50 &&
      !playerDown &&
      w.takeToken(e, 'ranged')
    )
      startTell(w, e, 'shot', sh.tell)
    return
  }
  if (ai === 'ninja') {
    const a = e.def.atk
    const B = e.def.blink
    if (
      B &&
      e.cd <= 0 &&
      !playerDown &&
      w.time >= (e.nextBlink ??= w.time + 1.5) &&
      dx > 50 &&
      dx < 170 &&
      w.onScreen(e.x, 10) &&
      w.takeToken(e, 'melee')
    ) {
      e.nextBlink = w.time + B.every
      return startTell(w, e, 'blink', B.tell)
    }
    if (e.cd <= 0 && !playerDown) {
      if (dx > e.def.shot.near && aligned(e, p, 8) && w.takeToken(e, 'ranged'))
        return startTell(w, e, 'shot', e.def.shot.tell)
      if (dx > 40 && dx < a.range && aligned(e, p, 6) && w.takeToken(e, 'melee'))
        return startTell(w, e, 'dash', a.tell)
    }
    // dance around at mid range
    const want = 80 + e.hoverOff
    seek(
      w,
      e,
      clamp(p.x + s * want, w.left + 10, w.right - 10),
      e.cd > 0 || e.t < 0.58 ? waitY(w, e, p) : p.y,
      0.9
    )
    face(e, p)
    // evade an incoming swing
    if (p.st === 'atk' && dx < 46 && !e.evaded && w.rng.chance(0.03)) {
      e.evaded = true
      e.st = 'air'
      e.hop = true
      e.vx = s * 160
      e.vz = 240
      e.t = 0
      e.inv = 0.3
    }
    if (p.st !== 'atk') e.evaded = false
    return
  }
  if (ai === 'wolf') {
    const L = e.def.lunge
    // At a wall there is no far shoulder to run through. The second wolf
    // circles on open ground while the first bites, then takes its turn.
    const wall = !L.lane && Math.min(p.x - w.left, w.right - p.x) < 48
    const partner =
      !L.lane &&
      w.enemies.some(
        (o) =>
          o !== e &&
          !o.dead &&
          !o.ally &&
          (wall || side(o, p) === s) &&
          o.def.ai === 'wolf' &&
          !o.def.lunge.lane &&
          o.token === 'melee' &&
          (o.st === 'tell' || o.st === 'act' || o.st === 'rec')
      )
    if (partner) {
      w.releaseToken(e)
      const open = wall ? (p.x < w.midX ? 1 : -1) : -s
      seek(w, e, p.x + open * (96 + e.hoverOff), waitY(w, e, p, !wall), 0.9)
      return
    }
    const H = e.def.howl
    if (H && w.time >= (e.nextHowl ??= w.time + 1.2) && w.onScreen(e.x, 10)) {
      let near = 0
      for (const o of w.enemies)
        if (
          o !== e &&
          !o.dead &&
          !o.ally &&
          !o.def.boss &&
          Math.abs(o.x - e.x) < H.r &&
          Math.abs(o.y - e.y) < H.r / 2
        )
          near++
      if (near) {
        e.nextHowl = w.time + H.every
        return startTell(w, e, 'howl', H.tell)
      }
    }
    if (e.cd <= 0 && !playerDown) {
      if (
        dx > 70 &&
        dx < (L.lane ? 230 : 150) &&
        w.onScreen(e.x, 10) &&
        aligned(e, p, 9) &&
        w.takeToken(e, 'melee')
      )
        return startTell(w, e, 'lunge', L.tell)
      if (dx < e.def.atk.range + 4 && aligned(e, p, 5) && w.takeToken(e, 'melee'))
        return startTell(w, e, 'melee', e.def.atk.tell)
    }
    // A pair holding two different flank lanes could backpedal forever against a walker.
    // Once the feint has run its course, line up the bite or the long pounce.
    const commit = e.token || (e.t > 1.25 && e.cd <= 0 && !playerDown && w.meleeSpace())
    const want = commit ? e.def.atk.range - 2 : 110 + e.hoverOff
    const flank = wall ? (p.x < w.midX ? 1 : -1) : s
    seek(
      w,
      e,
      clamp(p.x + flank * want, w.left + 10, w.right - 10),
      commit ? p.y : waitY(w, e, p),
      commit ? 1 : 0.8
    )
    face(e, p)
    return
  }
  // RAZOR FAN: lines up in your lane at a dash's length and cuts through, twice
  if (ai === 'blade') {
    const a = e.def.atk
    if (e.cd <= 0 && !playerDown && dx > 40 && dx < a.range && aligned(e, p, 7) && w.onScreen(e.x, 10))
      if (w.takeToken(e, 'melee')) return startTell(w, e, 'dash', a.tell)
    const commit = e.token || (e.cd <= 0 && !playerDown && w.meleeSpace())
    seek(
      w,
      e,
      clamp(p.x + s * (commit ? 84 : 112 + e.hoverOff), w.left + 10, w.right - 10),
      commit ? p.y : waitY(w, e, p),
      0.9
    )
    face(e, p)
    return
  }
  if (ai === 'guard') {
    // A shield cannot telegraph a bash through a captain's torso. When a
    // shield already owns this approach, pivot around the other shoulder.
    // At a wall there is no room to pass, so fall back to a second depth.
    const wall = Math.min(p.x - w.left, w.right - p.x) < 62
    const blocked =
      !e.bounty &&
      w.enemies.some(
        (o) =>
          o !== e &&
          !o.dead &&
          !o.ally &&
          o.def.ai === 'guard' &&
          (o.bounty || o.token === 'melee') &&
          ['tell', 'act', 'sig', 'rec', 'move'].includes(o.st) &&
          (wall || side(o, p) === s) &&
          Math.abs(o.x - p.x) < 94 &&
          Math.abs(o.y - p.y) < 20
      )
    if (blocked) {
      w.releaseToken(e)
      const open = wall ? (p.x < w.midX ? 1 : -1) : -s
      seek(w, e, p.x + open * (102 + e.hoverOff), waitY(w, e, p, !wall), 0.98)
      return
    }
    if (e.cd <= 0 && !playerDown) {
      if (dx > 50 && dx < 120 && aligned(e, p, 7) && w.takeToken(e, 'melee'))
        return startTell(w, e, 'bash', e.def.bash.tell)
      if (dx < e.def.atk.range + 2 && aligned(e, p, 6) && w.takeToken(e, 'melee'))
        return startTell(w, e, 'melee', e.def.atk.tell)
    }
    const advance = e.cd <= 0 && !playerDown && (e.token || w.meleeSpace())
    const want = advance ? e.def.atk.range - 4 : 76 + e.hoverOff
    seek(
      w,
      e,
      clamp(p.x + s * want, w.left + 10, w.right - 10),
      advance ? closeY(w, e, p, s, 90) : waitY(w, e, p),
      0.9
    )
    face(e, p)
    return
  }
  // brawler / sprinter / brute
  const a = e.def.atk
  // RED MASK: a hit that glanced off the front is answered with a shove
  const gh = e.guardHits || 0
  if (e.def.counter && gh !== (e.guardSeen || 0)) {
    e.guardSeen = gh
    if (gh && !playerDown && dx < 40 && aligned(e, p, 10)) return startTell(w, e, 'shove', e.def.counter.tell)
  }
  const close = dx <= a.range + 2 && aligned(e, p, a.depth - 3)
  const had = !!e.token
  if (e.cd <= 0 && !playerDown && (e.token || w.takeToken(e, 'melee'))) {
    if (!had) {
      e.flank = flankSide(w, e, p)
      const target = p.x + e.flank * (a.range - 3)
      if (target < w.left + 12 || target > w.right - 12) e.flank = s
      e.flankAround = e.flank !== s
    }
    // a flanker only swings once it is on its side
    if (close && (e.flank == null || s === e.flank || e.t > 1.2)) {
      // AXE CHAIN: every other swing is the whirl
      if (e.def.sweep && (e.swings = (e.swings || 0) + 1) % 2)
        return startTell(w, e, 'sweep', e.def.sweep.tell)
      return startTell(w, e, 'melee', a.tell)
    }
    let mul = 1
    if (ai === 'sprinter' && dx < 170 && dx > 50 && !e.burst) {
      e.burst = 0.32
      w.addFx({ type: 'dust', x: e.x, y: e.y, life: 0.3 })
    }
    if (e.burst > 0) {
      e.burst -= dt
      mul = 2.4
    }
    const fs = e.flank ?? s
    seek(w, e, p.x + fs * (a.range - 3), closeY(w, e, p, fs, a.range), mul)
    face(e, p)
    if (e.t > 4) {
      // give the slot up if we cannot get there
      w.releaseToken(e)
      e.t = 0
      e.cd = 0.6
    }
    return
  }
  if (ai === 'sprinter' && e.burst <= 0) e.burst = 0
  e.flank = null
  const boxed = Math.min(p.x - w.left, w.right - p.x) < 62
  const want = (boxed ? 98 : 70) + e.hoverOff + (ai === 'brute' ? 18 : 0)
  const hs = hoverSide(w, e, p)
  let tx = p.x + hs * want
  if (tx < w.left + 8 || tx > w.right - 8) tx = p.x - hs * want
  const passing = (tx - p.x) * s < 0
  const ty = waitY(w, e, p, passing)
  // changing sides: step off her line before walking past her, not through her
  if (passing && Math.abs(e.x - p.x) < 34 && Math.abs(e.y - p.y) < 20 && Math.abs(ty - p.y) >= 20) tx = e.x
  seek(w, e, clamp(tx, w.left + 8, w.right - 8), ty, 0.72)
  face(e, p)
  if (w.rng.chance(dt * 0.4)) {
    e.yOff = w.rng.range(-20, 20)
    e.hoverOff = w.rng.range(-14, 26)
  }
}

// SIEGE: walk to the stall and swing at it; the player only matters once they hit you
function raidBrain(w, e) {
  const k = w.stall
  const [tx, ty] = raidSpot(w, e)
  seek(w, e, tx, ty, 0.9)
  e.dir = Math.sign(k.x - e.x) || e.dir
  if (e.cd > 0) return
  if (Math.abs(tx - e.x) < 8 && Math.abs(ty - e.y) < 5) {
    if (e.raidStep) e.raidStep = null
    return startTell(w, e, 'raid', e.def.atk.tell)
  }
  if (!(w.belt?.edition >= 7)) return
  // Two or three raiders can seek the very same shoulder. Body separation
  // can then cancel every step, even with one raider in striking range.
  // Measure actual progress, so a long approach or a recent swing doesn't
  // count as a jam. The marker lives on the actor for mid-fight resumes.
  const gap = Math.hypot(tx - e.x, ty - e.y)
  const mark = e.raidStep
  if (!mark || e.t < mark.t || gap < mark.gap - 3) {
    e.raidStep = { gap, t: e.t }
    return
  }
  if (e.t - mark.t < 1.75 || w.time - k.hitT < 1.75) return
  e.raidStep = null
  // Keep both the normal wind-up and the real range check on contact.
  if (stallInReach(w, e, Math.min(44, e.def.atk.range))) return startTell(w, e, 'raid', e.def.atk.tell)
  // Leave the contested space for a closer attacker. An obstructed
  // raider now turns to fight the runner, just as if they had drawn aggro.
  e.raid = false
}

function actStart(w, e) {
  const p = P(w)
  const k = e.kind
  if (e.def.crew && crewStart(w, e)) return
  if (k === 'shot' && e.def.shot.kind === 'lob') {
    lob(w, e, p)
    if (e.type === 'dokbi')
      lob(
        w,
        e,
        { x: p.x + (e.x > p.x ? -52 : 52), y: p.y + (p.y > (w.floor[0] + w.floor[1]) / 2 ? -17 : 17) },
        1.17
      )
    e.act = 0.15
  } else if (k === 'shot') {
    const sh = e.def.shot
    const n = sh.spread || 1
    for (let i = 0; i < n; i++) {
      const vy = n > 1 ? (i - (n - 1) / 2) * 34 : (p.y - e.y) * 0.6
      w.shots.push({
        volley: w.volley(e),
        owner: 'e',
        kind: sh.kind,
        // from the drawn hand, at the height a jump clears
        x: e.x + e.dir * 30,
        y: e.y,
        z: 30,
        vx: e.dir * sh.speed * (w.run.gate >= 9 ? 1.2 : 1),
        vy,
        vz: 0,
        r: sh.kind === 'ghostfire' || sh.kind === 'bead' ? 6 : 5,
        dmg: dmg(e, sh.dmg),
        life: 4,
        reflect: true,
        from: e,
        color:
          sh.kind === 'bead'
            ? '#66ffd8'
            : sh.kind === 'ghostfire'
              ? '#7dffb0'
              : sh.kind === 'petal'
                ? '#ff8ad0'
                : '#d8d8ff',
      })
    }
    w.sfx('shoot')
    e.act = 0.12
  } else if (k === 'dash') {
    e.vx = e.dir * e.def.atk.dash
    e.act = e.def.atk.active
    if (e.def.atk.steps) w.sfx('cut', { n: e.sub })
    else w.sfx('foeswing')
  } else if (k === 'lunge') {
    const L = e.def.lunge
    e.bowled = null
    e.vx = e.dir * L.speed
    // runs through the player and a little past, not across the whole room
    const ahead = (p.x - e.x) * e.dir
    const behind = e.dir > 0 ? w.right - p.x : p.x - w.left
    // Stop within biting range if the player has no floor behind them.
    // Fix the distance here, so sidestepping after launch still works.
    e.brake = !L.lane && behind < 48 && ahead > 42
    e.act = Math.min(L.dist, e.brake ? ahead - 28 : Math.abs(ahead) + 50) / L.speed
    w.sfx('foeswing', { pitch: 0.7 })
  } else if (k === 'bash') {
    e.vx = e.dir * e.def.bash.dash
    e.act = e.def.bash.active
    w.sfx('foeswing', { pitch: 0.8 })
  } else if (k === 'blink') {
    // SHADE FOX: out of the smoke, a step behind you, then a short wind-up for the cut
    const B = e.def.blink
    w.addFx({ type: 'puff', x: e.x, y: e.y, z: 30, life: 0.3, color: '#9a7dff' })
    let bx = p.x - p.dir * 34
    const lo = Math.max(w.left + 10, w.cam.x + 16),
      hi = Math.min(w.right - 10, w.cam.x + VW - 16)
    if (bx < lo || bx > hi) bx = p.x + p.dir * 34
    e.x = clamp(bx, lo, hi)
    e.y = p.y
    e.vx = 0
    face(e, p)
    w.addFx({ type: 'puff', x: e.x, y: e.y, z: 30, life: 0.35, color: '#9a7dff' })
    w.sfx('blink')
    e.st = 'tell'
    e.kind = 'slash'
    e.t = 0
    e.tell = B.cut * e.tellMul
  } else if (k === 'sweep') {
    w.addFx({
      type: 'ring',
      x: e.x,
      y: e.y,
      z: 0,
      flat: true,
      r: e.def.sweep.r * 1.1,
      life: 0.3,
      color: '#ff4a5a',
    })
    w.sfx('chainhit')
    e.act = 0.24
  } else if (k === 'howl') {
    // PACK LEADER: everyone in the ring, itself too, is quicker for a few seconds
    const H = e.def.howl
    for (const o of w.enemies)
      if (!o.dead && !o.ally && !o.def.boss && Math.abs(o.x - e.x) < H.r && Math.abs(o.y - e.y) < H.r / 2)
        o.howled = w.time + H.time
    w.addFx({ type: 'ring', x: e.x, y: e.y, z: 0, flat: true, r: H.r, life: 0.5, color: '#ffb36b' })
    w.pop(e.x, e.y - e.def.h * (e.scale || 1) - 10, 'HOWL', '#ffb36b', { life: 0.8, vy: -14 })
    w.sfx('haste')
    e.act = 0.45
  } else if (k === 'shove') {
    e.act = e.def.counter.active
    w.sfx('shove')
  } else if (k === 'slash') {
    e.act = 0.1
    w.sfx('foxcut')
  } else {
    e.act = e.def.atk.active
    // the swing is heard whether or not it lands: a club on the floor for the heavy ones
    w.sfx(e.def.atk.zone || e.type === 'bigmask' ? 'slam' : 'foeswing')
  }
}

// STOKER: a lit briquette lobbed onto where you stand. Its landing ring is a slam like any
// other (that is what hurts you); the burst itself is for the ghosts round it.
function lob(w, e, p, T = 0.95) {
  const tx = clamp(p.x, w.cam.x + 16, w.cam.x + VW - 16),
    ty = clamp(p.y, w.floor[0] + 2, w.floor[1] - 2)
  const x0 = e.x + e.dir * 20,
    z0 = 40,
    g = GRAV * 0.4 // a flat arc: the briquette never leaves the screen
  const s = {
    owner: 'e',
    kind: 'lob',
    x: x0,
    y: e.y,
    z: z0,
    vx: (tx - x0) / T,
    vy: (ty - e.y) / T,
    vz: (0.5 * g * T * T - z0) / T,
    grav: g,
    r: 6,
    dmg: dmg(e, e.def.shot.dmg),
    life: T + 0.3,
    reflect: true,
    from: e,
    color: '#ff8a3d',
  }
  s.slam = { kind: 'slam', x: tx, y: ty, r: 30, warn: T, t: 0, life: 9, dmg: s.dmg, from: e, soft: true }
  w.shots.push(s)
  w.hazards.push(s.slam)
  w.sfx('shoot')
}

function actStep(w, e, dt) {
  const p = P(w)
  const k = e.kind
  e.frame = e.def.sprite[3]
  if (e.def.crew && crewAct(w, e)) return true
  if (k === 'shot' || k === 'sweep' || k === 'howl') {
    // the whirl's ring does the hitting (shots.js slam); a howl hits nobody
    if (e.t >= e.act) toRec(w, e, k === 'sweep' ? 0.9 : 0.45)
    return
  }
  const a = e.def.atk
  let range = a.range,
    depth = a.depth,
    d = a.dmg,
    kb = a.kb,
    down = a.down
  if (k === 'dash' || k === 'lunge' || k === 'bash') {
    range = e.def.w + 14
    depth = 10
    if (k === 'lunge') ({ dmg: d, kb, down } = e.def.lunge)
    if (k === 'bash') ({ dmg: d, kb } = e.def.bash)
    // EXPRESS: everything in its lane goes down, its own side too
    if (k === 'lunge' && e.def.lunge.bowl)
      for (const o of w.enemies) {
        if (o === e || o.dead || o.ally || o.st === 'enter' || o.def.boss || (e.bowled ||= new Set()).has(o))
          continue
        if (Math.abs(o.x - e.x) < bodyW(o) + 12 && Math.abs(o.y - e.y) < 12 && !(o.z > 20)) {
          e.bowled.add(o)
          w.hit(o, { dmg: 14, kind: 'proc', proc: true, juice: true, dir: e.dir, launch: [180, 170], hs: 3 })
        }
      }
    // a trail of two, not five: three lunging at once must not smear the crowd cyan; RAZOR FAN's
    // cuts leave one too, so the dash reads as a dash
    if ((k === 'lunge' || (k === 'dash' && a.steps)) && Math.floor(e.t * 60) % 4 === 0)
      w.addFx({
        type: 'after',
        x: e.x,
        y: e.y,
        z: 0,
        frame: e.frame,
        dir: e.dir,
        life: 0.15,
        color: k === 'dash' ? '#ffffff' : '#8fd8ff',
      })
  }
  // a raider swings at arm's length, whatever its own reach (RAZOR FAN's is a dash)
  if (k === 'raid') range = Math.min(range, 44)
  if (k === 'slash') ({ range, depth, dmg: d, kb } = e.def.blink)
  if (k === 'shove') ({ range, dmg: d, kb } = e.def.counter)
  // a raider's swing lands on the stall (and on you, if you stand in it)
  if (k === 'raid' && !e.stallHit && stallInReach(w, e, range)) {
    e.stallHit = true
    hitStall(w, e)
  }
  if (!e.hitDone) {
    const x0 = e.dir > 0 ? e.x - 4 : e.x - range,
      x1 = e.dir > 0 ? e.x + range : e.x + 4
    const px = p.x
    if (px + 9 >= x0 && px - 9 <= x1 && Math.abs(p.y - e.y) <= depth && p.z < 30) {
      if (w.hurt(dmg(e, d), e, { kb, down, dir: e.dir })) e.hitDone = true
      else if (p.inv > 0) e.hitDone = p.st !== 'dodge'
    }
  }
  if (e.t >= e.act) {
    // RAZOR FAN: a beat, then the second cut back toward you
    if (k === 'dash' && a.steps && e.sub < a.steps - 1) {
      e.sub++
      e.st = 'tell'
      e.t = 0
      e.tell = a.gap * e.tellMul
      e.hitDone = false
      e.vx = 0
      face(e, p)
      return
    }
    if (k === 'melee' && a.hits && e.sub < a.hits - 1) {
      e.sub++
      e.st = 'tell'
      e.t = 0
      e.tell = a.gap
      e.hitDone = false
      return
    }
    e.vx = k === 'dash' || (k === 'lunge' && !e.brake) || k === 'bash' ? e.vx * 0.2 : 0
    const rec = k === 'shove' ? e.def.counter.rec : k === 'bash' ? e.def.bash.rec : a.rec
    toRec(w, e, k === 'lunge' ? 0.7 : rec)
    if (k === 'dash' && e.def.ai === 'ninja') {
      // hop back after a cut
      e.st = 'air'
      e.hop = true
      e.vx = -e.dir * 150
      e.vz = 230
      e.t = 0
      w.releaseToken(e)
      e.cd = 1
    }
  }
}
function toRec(w, e, rec) {
  e.stallHit = false
  e.st = 'rec'
  e.t = 0
  e.rec = rec
}
