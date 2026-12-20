// Things on the floor you can use. A tap of ATTACK with nobody in reach and no shot coming picks
// one up. One in hand goes on ATTACK unless a swing would land on someone right in front; with UP
// or DOWN held, ATTACK uses it whoever is there (the way to use one in a crowd). Holding ATTACK is
// still a CHARGE (see player.js 'atk').
//   BASEBALL, BRIQUETTE: held; ATTACK tosses it up and bats it as a line drive (the ball goes
//     through two, the briquette bursts into fire on the first thing it meets).
//   MANHOLE: too heavy to carry; picking it up heaves it down the lane at once.
//   FIRECRACKER: lit and lobbed a long step ahead; a second later it goes off and floors everyone
//     round it. Batted while it fizzes, it flies and goes off on the first thing it meets.
//   SOJU: thrown; the bottle breaks on the first thing it meets, the floor included, and the
//     spirit burns there as a strip of low blue flame for three seconds.
// A briquette, or a lit firecracker, lying on the floor can also be batted where it lies.
// Some ghosts carry one (data/enemies.js carry) and drop it when they fall (world.js kill).
import { clamp, bodyW } from '../core/util.js'
import { GRAV } from './world.js'
import * as procs from './procs.js'

export const ITEMS = {
  ball: { en: 'BASEBALL', kr: '야구공', uses: 3 },
  coal: { en: 'BRIQUETTE', kr: '연탄', uses: 1 },
  manhole: { en: 'MANHOLE', kr: '맨홀 뚜껑', uses: 2, heavy: true },
  cracker: { en: 'FIRECRACKER', kr: '폭죽', uses: 1, toss: true },
  soju: { en: 'SOJU', kr: '소주병', uses: 2, toss: true },
}
export const CRACKER = { fuse: 1.0, r: 44, dmg: 30 }
export const SOJU = { dmg: 12, dps: 10, life: 3, r: 30 }

// toss-and-bat: wind-up while the ball is in the air, contact, follow-through
export const FUNGO = {
  pose: [4, 6, 7],
  start: 11,
  active: 2,
  rec: 12,
  dmg: 0,
  reach: 0,
  back: 0,
  depth: 0,
  lunge: 0,
  kind: 'item',
  fungo: true,
  smear: { a0: -0.5, a1: 0.6, r: 34, th: 5, z: 36 },
}
// no bat: crouch, and the firecracker or the bottle leaves her hand on the rise
export const TOSS = {
  pose: [8, 'T3', 'T3'],
  start: 9,
  active: 2,
  rec: 12,
  dmg: 0,
  reach: 0,
  back: 0,
  depth: 0,
  lunge: 0,
  kind: 'item',
  toss: true,
  smear: { trail: -1 },
}
// lift overhead, heave
export const HEAVE = {
  pose: ['T2', 'T3', 'T3'],
  start: 16,
  active: 2,
  rec: 16,
  dmg: 0,
  reach: 0,
  back: 0,
  depth: 0,
  lunge: 0,
  kind: 'item',
  heave: true,
}

export function dropItem(w, x, y, kind, o = {}) {
  const it = {
    kind,
    x: clamp(x, w.left + 8, w.right - 8),
    y: clamp(y, w.floor[0] + 2, w.floor[1] - 2),
    z: o.z ?? 12,
    vz: o.vz ?? 150,
    vx: o.vx ?? w.rng.range(-40, 40),
    t: 0,
    // DEEP POCKETS: fresh ones come with more in them
    uses: o.uses ?? (ITEMS[kind].uses ?? 1) + w.b.itemUses,
  }
  w.items.push(it)
  return it
}

// someone you could hit instead: then ATTACK swings the bat
function foeInReach(w, p) {
  for (const e of w.enemies) {
    if (e.dead || e.ally || e.st === 'enter' || e.hidden) continue
    if (Math.abs(e.x - p.x) < 46 + bodyW(e) && Math.abs(e.y - p.y) < 14) return true
  }
  return false
}
// a shot on its way in gets the bat (JUST HIT), never a toss
function shotIncoming(w, p) {
  for (const s of w.shots) {
    if (s.owner === 'p' || s.gone || !s.reflect) continue
    const ahead = (p.x - s.x) * (Math.sign(s.vx) || 1)
    if (ahead > -10 && ahead < 130 && Math.abs(s.y - p.y) < 16) return true
  }
  return false
}
// a swing would land: someone inside the first swing's reach the way she faces (or turns to)
function swingLands(w, p) {
  const dir = p.inp.x || p.dir
  for (const e of w.enemies) {
    if (e.dead || e.ally || e.st === 'enter' || e.hidden || e.st === 'down') continue
    const dx = (e.x - p.x) * dir
    if (dx > -8 - bodyW(e) && dx < 44 + bodyW(e) && Math.abs(e.y - p.y) < 14 && (e.z || 0) < 66) return true
  }
  return false
}
export function underfoot(w, p) {
  let best = null,
    bd = 22 * w.b.pickReach
  for (const it of w.items) {
    if (it.gone || it.fly || it.lit != null || it.z > 2 || it.t < 0.3) continue
    const d = Math.hypot(it.x - p.x, (it.y - p.y) * 2)
    if (d < bd && Math.abs(it.y - p.y) < 10) {
      bd = d
      best = it
    }
  }
  return best
}
// ATTACK in idle/walk: true if an item took the press
export function tryItem(w, p, startAttack) {
  if (p.held) {
    // UP or DOWN with ATTACK: the item, whoever is in front. Otherwise a swing that would land, or
    // a shot to send back, gets the bat
    if (!p.inp.y && (swingLands(w, p) || shotIncoming(w, p))) return false
    startAttack(w, p, ITEMS[p.held.kind].toss ? 'toss' : 'fungo')
    return true
  }
  // empty-handed: stooping for it waits until nobody is close
  if (foeInReach(w, p) || shotIncoming(w, p)) return false
  const it = underfoot(w, p)
  if (!it) return false
  it.gone = true
  const def = ITEMS[it.kind]
  w.sfx('pickup')
  if (def.heavy) {
    p.dir = p.inp.x || p.dir
    p.heaveUses = it.uses
    startAttack(w, p, 'heave')
    return true
  } else {
    p.held = { kind: it.kind, uses: it.uses }
    w.pop(p.x, p.y - 84, def.en, '#ffcf3f')
  }
  p.st = 'pick'
  p.t = 0
  p.vx = p.vy = 0
  return true
}

// called on the contact frame of FUNGO / HEAVE / TOSS
export function release(w, p, a) {
  const dir = p.dir
  if (a.toss) return toss(w, p)
  if (a.heave) {
    w.items.push({
      kind: 'manhole',
      x: p.x + dir * 16,
      y: p.y,
      z: 30,
      vz: 60,
      vx: dir * 340,
      t: 0,
      uses: (p.heaveUses ?? 2) - 1,
      fly: { hits: new Set(), dist: 0, spin: 0 },
    })
    w.sfx('heavy')
    w.kick(dir, 4, 8)
    w.hitstop = Math.max(w.hitstop, 4)
    return
  }
  const h = p.held
  if (!h) return
  const coal = h.kind === 'coal'
  w.shots.push({
    owner: 'p',
    kind: h.kind,
    x: p.x + dir * 28,
    y: p.y,
    z: 36,
    vx: dir * (coal ? 430 : 560),
    vy: 0,
    vz: 0,
    r: coal ? 6 : 5,
    dmg: coal ? 18 : 22,
    life: coal ? 0.6 : 0.9,
    pierce: coal ? 0 : 2,
    hits: new Set(),
    item: true,
    color: coal ? '#ff8a3d' : '#ffffff',
  })
  // the crack of the bat on the ball: a short freeze, a white star where they met
  w.hitstop = Math.max(w.hitstop, 5)
  w.kick(dir, 3, 6)
  w.sfx('crack')
  w.addFx({ type: 'spark', x: p.x + dir * 26, y: p.y, z: 36, life: 0.2, color: '#ffffff', size: 12, dir })
  if (--h.uses <= 0) p.held = null
}

function toss(w, p) {
  const h = p.held
  if (!h) return
  const dir = p.dir
  if (h.kind === 'cracker') {
    // lit as it leaves her hand; it lands a long step ahead and fizzes, or at her feet with
    // someone at her elbow (she is never hurt by her own)
    const vx = dir * (swingLands(w, p) ? 60 : 170)
    const it = dropItem(w, p.x + dir * 14, p.y, 'cracker', { z: 26, vz: 190, vx, uses: 0 })
    it.lit = CRACKER.fuse
    w.sfx('fuse')
  } else {
    // the bottle goes end over end, about two body lengths
    w.items.push({
      kind: h.kind,
      x: p.x + dir * 16,
      y: p.y,
      z: 34,
      vz: 120,
      vx: dir * 300,
      t: 0,
      uses: 0,
      fly: { hits: new Set(), dist: 0, spin: 0 },
    })
    w.sfx('swing')
  }
  w.kick(dir, 2, 5)
  if (--h.uses <= 0) p.held = null
}
// the firecracker goes off: everyone round it is floored (a boss only flinches)
export function crackerBlast(w, x, y) {
  for (const e of w.enemies) {
    if (e.dead || e.ally || e.st === 'enter' || e.hidden) continue
    if (
      Math.abs(e.x - x) < CRACKER.r + bodyW(e) &&
      Math.abs(e.y - y) < CRACKER.r * 0.45 + 6 &&
      (e.z || 0) < 60
    ) {
      w.hit(e, {
        dmg: CRACKER.dmg,
        kind: 'item',
        proc: true,
        juice: true,
        combo: true,
        dir: Math.sign(e.x - x) || 1,
        launch: e.def.boss ? null : [170, 260],
        hs: 6,
        breaks: true,
        spark: '#ffcf3f',
      })
    }
  }
  w.addFx({ type: 'burst', x, y, z: 10, r: CRACKER.r * 0.8, life: 0.3, color: '#fff6e0' })
  w.addFx({ type: 'ring', x, y, z: 0, life: 0.3, color: '#ffcf3f', r: CRACKER.r, flat: true })
  // sparks every way, then red paper raining down
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + w.fxr.range(-0.3, 0.3)
    w.addFx({
      type: 'spark',
      x: x + Math.cos(a) * 18,
      y,
      z: 18 + Math.sin(a) * 14,
      life: 0.22,
      color: i % 2 ? '#ffcf3f' : '#ff4a5a',
      size: 9,
      dir: Math.cos(a) < 0 ? -1 : 1,
    })
  }
  for (let i = 0; i < 12; i++)
    w.addFx({
      type: 'chip',
      x,
      y,
      z: 14,
      vx: w.fxr.range(-120, 120),
      vy: w.fxr.range(-170, -60),
      grav: 380,
      life: 0.8,
      color: i % 3 ? '#e8343f' : '#ffcf3f',
    })
  w.kick(1, 6, 9)
  w.shake = Math.max(w.shake, 6)
  w.hitstop = Math.max(w.hitstop, 5)
  w.sfx('bang')
}
// the bottle breaks: glass, and a strip of low blue flame where the spirit landed
export function shatter(w, it, x, y) {
  it.gone = true
  x = clamp(x, w.left + 8, w.right - 8)
  y = clamp(y, w.floor[0], w.floor[1])
  w.hazards.push({
    owner: 'p',
    kind: 'flame',
    x,
    y,
    r: SOJU.r,
    dps: SOJU.dps,
    life: SOJU.life,
    t: 0,
    tick: 0,
    color: '#4ab8ff',
    tip: '#d8f4ff',
    licks: 8,
  })
  for (let i = 0; i < 9; i++)
    w.addFx({
      type: 'chip',
      x,
      y,
      z: Math.max(6, it.z),
      vx: w.fxr.range(-100, 100),
      vy: w.fxr.range(-140, -40),
      grav: 420,
      life: 0.5,
      color: i % 3 ? '#5fc88a' : '#e8fff0',
    })
  w.hitstop = Math.max(w.hitstop, 3)
  w.shake = Math.max(w.shake, 3)
  w.sfx('glass')
  w.sfx('fire')
}
// an item shot meets an enemy (from shots.js)
export function shotHit(w, s, e) {
  const dir = Math.sign(s.vx) || 1
  if (s.kind === 'coal') {
    burst(w, s.x, s.y, dir)
    s.gone = true
    return
  }
  w.hit(e, {
    dmg: s.dmg,
    kind: 'item',
    proc: true,
    juice: true,
    combo: true,
    dir,
    launch: [260, 170],
    hs: 7,
    spark: '#ffffff',
  })
  w.sfx('heavy')
  if (s.pierce-- <= 0) {
    s.gone = true
    // the ball pops up off the last one it hit
    w.addFx({ type: 'ball', x: s.x, y: s.y, z: s.z, vx: -dir * 60, vz: 150, life: 0.7 })
  }
}
// a briquette goes up: fire on every enemy near it and a patch of flame that keeps burning
export function burst(w, x, y, dir = 1) {
  procs.explode(w, x, y, 40, 24 * w.b.itemMul, '#ff6a3d', { burn: 10 * w.b.itemMul, launch: [150, 190] })
  w.hazards.push({
    owner: 'p',
    kind: 'flame',
    x,
    y,
    r: 16,
    dps: 8 * w.b.itemMul,
    life: 2.4,
    t: 0,
    tick: 0,
    color: '#ff6a3d',
  })
  w.kick(dir, 5, 8)
  w.hitstop = Math.max(w.hitstop, 5)
  w.sfx('fire')
  for (let i = 0; i < 6; i++)
    w.addFx({
      type: 'chip',
      x,
      y,
      z: 10,
      vx: w.fxr.range(-90, 90),
      vy: w.fxr.range(-150, -50),
      grav: 400,
      life: 0.6,
      color: i % 2 ? '#2a2630' : '#ff8a3d',
    })
}

// floor items: fall, bounce, settle; a batted briquette flies; a heaved manhole skims the floor
export function updateItems(w, dt) {
  for (const it of w.items) {
    if (it.gone) continue
    it.t += dt
    // a lit firecracker: the fuse burns down wherever it is, in flight or on the floor
    if (it.lit != null) {
      it.lit -= dt
      if (Math.floor(it.t * 30) % 3 === 0)
        w.addFx({
          type: 'chip',
          x: it.x,
          y: it.y,
          z: it.z + 12,
          vx: w.fxr.range(-40, 40),
          vy: w.fxr.range(-60, -20),
          grav: 200,
          life: 0.2,
          color: w.fxr.chance(0.5) ? '#ffcf3f' : '#ffffff',
        })
      if (Math.floor(it.t * 4) !== Math.floor((it.t - dt) * 4)) w.sfx('fuse')
      if (it.lit <= 0) {
        it.gone = true
        crackerBlast(w, it.x, it.y)
        continue
      }
    }
    if (it.fly) {
      flyStep(w, it, dt)
      continue
    }
    if (it.z > 0 || it.vz > 0) {
      it.vz -= GRAV * dt
      it.z += it.vz * dt
      it.x = clamp(it.x + it.vx * dt, w.left + 6, w.right - 6)
      if (it.z <= 0) {
        it.z = 0
        it.vz = it.vz < -80 ? -it.vz * 0.3 : 0
        it.vx *= 0.4
        if (it.kind === 'manhole') w.sfx('land')
      }
    }
  }
}
function flyStep(w, it, dt) {
  if (it.kind === 'soju') return bottleStep(w, it, dt)
  const f = it.fly
  const dir = Math.sign(it.vx) || 1
  it.x += it.vx * dt
  f.dist += Math.abs(it.vx) * dt
  f.spin += dt * 20
  it.vz -= GRAV * 0.35 * dt
  it.z = Math.max(it.kind === 'manhole' ? 6 : 0, it.z + it.vz * dt)
  if (it.kind === 'manhole' && it.z <= 6) it.vz = 0
  for (const e of w.enemies) {
    if (!w.targetable(e) || f.hits.has(e)) continue
    if (Math.abs(e.x - it.x) < bodyW(e) + 12 && Math.abs(e.y - it.y) < 13 && (e.z || 0) < 40) {
      f.hits.add(e)
      if (it.kind === 'coal') {
        it.gone = true
        return burst(w, it.x, it.y, dir)
      }
      if (it.kind === 'cracker') {
        it.gone = true
        return crackerBlast(w, it.x, it.y)
      }
      // the manhole cuts the legs out from everyone in its lane
      w.hit(e, {
        dmg: 26,
        kind: 'item',
        proc: true,
        juice: true,
        combo: true,
        dir,
        launch: e.def.boss ? null : [150, 230],
        hs: 6,
        breaks: true,
        spark: '#c8d0e0',
      })
      w.sfx('heavy')
      w.sfx('ping')
      it.vx *= 0.92
    }
  }
  const out = it.x < w.left + 4 || it.x > w.right - 4
  const far = f.dist > (it.kind === 'manhole' ? 300 : 230)
  if (out || far || Math.abs(it.vx) < 60) {
    if (it.kind === 'coal') {
      it.gone = true
      return burst(w, clamp(it.x, w.left, w.right), it.y, dir)
    }
    if (it.kind === 'cracker') {
      it.gone = true
      return crackerBlast(w, clamp(it.x, w.left, w.right), it.y)
    }
    // the manhole clangs down where it stops, ready for one more heave, or cracks
    it.fly = null
    it.x = clamp(it.x, w.left + 10, w.right - 10)
    it.z = 0
    it.vz = 90
    it.vx = -dir * 30
    w.sfx('clang')
    w.shake = Math.max(w.shake, 3)
    if (it.uses <= 0) {
      it.gone = true
      w.sfx('break')
      for (let i = 0; i < 6; i++)
        w.addFx({
          type: 'chip',
          x: it.x,
          y: it.y,
          z: 6,
          vx: w.fxr.range(-80, 80),
          vy: w.fxr.range(-120, -40),
          grav: 400,
          life: 0.6,
          color: '#6a7080',
        })
    }
  }
}
// a thrown bottle on its arc: it breaks on the first ghost it meets, or on the floor
function bottleStep(w, it, dt) {
  const dir = Math.sign(it.vx) || 1
  it.x += it.vx * dt
  it.fly.spin += dt * 24
  it.vz -= GRAV * dt
  it.z += it.vz * dt
  for (const e of w.enemies) {
    if (e.dead || e.ally || e.st === 'enter' || e.hidden) continue
    const ez = e.z || 0
    if (
      Math.abs(e.x - it.x) < bodyW(e) + 6 &&
      Math.abs(e.y - it.y) < 12 &&
      it.z >= ez - 4 &&
      it.z <= ez + e.def.h * (e.scale || 1)
    ) {
      w.hit(e, {
        dmg: SOJU.dmg,
        kind: 'item',
        proc: true,
        juice: true,
        combo: true,
        dir,
        launch: e.def.boss ? null : [100, 150],
        hs: 5,
        spark: '#e8fff0',
      })
      return shatter(w, it, e.x, it.y)
    }
  }
  if (it.z <= 0 || it.x < w.left || it.x > w.right) shatter(w, it, it.x, it.y)
}
// a bat swing over a briquette (or a lit firecracker) on the floor drives it like a ball
export function batItems(w, p, x0, x1, a) {
  for (const it of w.items) {
    if (it.gone || it.fly || it.z > 4) continue
    if (it.kind !== 'coal' && !(it.kind === 'cracker' && it.lit != null)) continue
    if (it.x > x0 - 6 && it.x < x1 + 6 && Math.abs(it.y - p.y) < a.depth + 4) {
      it.fly = { hits: new Set(), dist: 0, spin: 0 }
      it.vx = p.dir * (a.kind === 'charge' || a.fin ? 480 : 380)
      it.vz = 60
      it.z = 8
      w.sfx('crack')
      w.hitstop = Math.max(w.hitstop, 4)
      w.addFx({ type: 'spark', x: it.x, y: it.y, z: 8, life: 0.18, color: '#ffcf3f', size: 10, dir: p.dir })
    }
  }
}
// a hit that knocks you down makes you drop what you hold
export function dropHeld(w, p) {
  if (!p.held) return
  dropItem(w, p.x, p.y, p.held.kind, { uses: p.held.uses, vx: -p.dir * 60, vz: 180, z: 30 })
  p.held = null
}
