// Charm effects and the shared special-move effects. Called from world/player.
import { clamp, bodyW } from '../core/util.js'
import { openUp } from './bounty.js'
import { pitchBack } from './bonus.js'

const has = (w, k) => w.b.has.has(k)
const val = (w, k) => w.b.v[k] || 0

// ---------- primitives ----------
export function burn(w, e, dps, dur = 3) {
  if (e.dead || e.def.boss) dps *= e.def.boss ? 0.7 : 1
  e.burn = Math.max(e.burn || 0, dur)
  e.burnDps = Math.max(e.burnDps || 0, dps)
}
export function explode(w, x, y, r, dmg, color = '#ff6a3d', o = {}) {
  w.addFx({ type: 'burst', x, y, z: 12, r, life: 0.35, color })
  w.sfx('burst')
  w.shake = Math.max(w.shake, 4)
  for (const e of w.enemies) {
    if (e.dead || o.skip === e) continue
    if (Math.abs(e.x - x) < r + bodyW(e) && Math.abs(e.y - y) < r * 0.45 + 6 && (e.z || 0) < r + 20) {
      const d = Math.sign(e.x - x) || 1
      w.hit(e, { dmg, kind: 'proc', proc: true, dir: d, launch: o.launch ?? [120, 160], color })
      if (o.burn) burn(w, e, o.burn)
    }
  }
}
export function bolt(w, x, y, dmg) {
  // a lightning strike from the sky at a spot
  w.addFx({ type: 'bolt', x, y, life: 0.25, color: '#ffe14d', sky: true })
  w.sfx('zap')
  for (const e of w.enemies) {
    if (e.dead) continue
    if (Math.abs(e.x - x) < 16 + bodyW(e) && Math.abs(e.y - y) < 12) {
      w.hit(e, {
        dmg,
        kind: 'proc',
        proc: true,
        dir: Math.sign(e.x - x) || 1,
        stun: 0.4,
        color: '#ffe14d',
        zap: true,
      })
    }
  }
}
export function chain(w, from, dmg, jumps) {
  if (has(w, 'stormsoul')) jumps += 3
  const hit = new Set([from])
  let cur = from
  for (let i = 0; i < jumps; i++) {
    const next = w.nearest(cur.x, cur.y, hit, 130)
    if (!next) break
    hit.add(next)
    w.addFx({
      type: 'bolt',
      x: cur.x,
      y: cur.y,
      z: 40,
      x2: next.x,
      y2: next.y,
      z2: 40,
      life: 0.18,
      color: '#ffe14d',
    })
    w.hit(next, {
      dmg,
      kind: 'proc',
      proc: true,
      dir: Math.sign(next.x - cur.x) || 1,
      stun: 0.3,
      color: '#ffe14d',
      zap: true,
    })
    cur = next
  }
  if (hit.size > 1) w.sfx('zap')
}
// FLASHFIRE: any thunder hit (bolt, chain, VOLT BAT, FLASH STEP, LIGHTNING ROD) sets off a burning target
export function zapped(w, e) {
  if (has(w, 'plasma') && e.burn > 0 && !e.plasmaCd) {
    e.plasmaCd = 0.8
    explode(w, e.x, e.y, 34, 40, '#ff9a3d', { skip: null })
  }
}
export function wisp(w, x, y, z, dmg) {
  const n = has(w, 'legion') ? 2 : 1
  for (let i = 0; i < n; i++)
    w.shots.push({
      owner: 'p',
      kind: 'wisp',
      x,
      y,
      z,
      vx: (w.fxr.next() - 0.5) * 120,
      vy: (w.fxr.next() - 0.5) * 60,
      vz: 60,
      r: 6,
      dmg: dmg * (has(w, 'stormsoul') ? 1.5 : 1),
      life: 2.4,
      homing: 420,
      pierce: 0,
      hits: new Set(),
      color: '#5ef0ff',
    })
}
export function soulBall(w, x, y, dir, dmg) {
  w.shots.push({
    owner: 'p',
    kind: 'soulball',
    x: x + dir * 20,
    y,
    z: 30,
    vx: dir * 380,
    vy: 0,
    vz: 0,
    r: 10,
    dmg,
    life: 1.6,
    pierce: 99,
    hits: new Set(),
    color: '#5ef0ff',
  })
  w.sfx('shoot')
}
function trail(w, x, y, dps, dur, color = '#ff6a3d') {
  w.hazards.push({ owner: 'p', kind: 'flame', x, y, r: 12, dps, life: dur, t: 0, tick: 0, color })
}
export function tornado(w, x, y, dir, dps) {
  w.hazards.push({
    owner: 'p',
    kind: 'twister',
    x,
    y,
    vx: dir * 70,
    r: 26,
    dps,
    life: 2.5,
    t: 0,
    tick: 0,
    color: '#7dff9a',
  })
  w.sfx('dodge')
}
function decoy(w, x, y, dmg) {
  const n = has(w, 'legion') ? 2 : 1
  for (let i = 0; i < n; i++)
    w.hazards.push({
      owner: 'p',
      kind: 'decoy',
      x: x + i * 14,
      y,
      dmg,
      life: 1.0,
      t: 0,
      frame: w.player.sheet + ':0',
      dir: w.player.dir,
    })
}

// ---------- hooks ----------
export function roomStart(w) {
  const p = w.player
  if (!p) return
  if (has(w, 'mask')) p.sp = Math.min(300, p.sp + 50)
  const sp = (w.run.meta?.spirit || 0) * 30 + w.b.roomSp
  if (sp) p.sp = Math.min(300, p.sp + sp)
}
export function tick(w, dt) {
  const burnTick = (e) => {
    e.burnTickT = (e.burnTickT || 0) + dt
    if (e.burnTickT >= 0.5) {
      e.burnTickT = 0
      w.hit(e, {
        dmg: e.burnDps * 0.5,
        kind: 'proc',
        proc: true,
        dir: 0,
        kb: 0,
        stun: 0,
        color: '#ff8a3d',
        burnTick: true,
      })
      if (has(w, 'wildfire') && w.fxr.chance(0.35)) {
        const o = w.nearest(e.x, e.y, new Set([e]), 40)
        if (o && !(o.burn > 0)) burn(w, o, e.burnDps, 2.5)
      }
    }
  }
  for (const e of w.enemies) {
    if (e.plasmaCd) e.plasmaCd = Math.max(0, e.plasmaCd - dt)
    if (e.burn > 0 && !e.dead) {
      e.burn -= dt
      burnTick(e)
      if (e.burn <= 0) e.burnDps = 0
    }
  }
}
export function onHit(w, e, info) {
  const p = w.player
  if (info.kind === 'bat' || info.kind === 'air') {
    if (has(w, 'fire_bat')) burn(w, e, val(w, 'fire_bat'))
    if (has(w, 'thunder_bat')) {
      p.voltN = (p.voltN || 0) + 1
      if (p.voltN >= 4) {
        p.voltN = 0
        chain(w, e, val(w, 'thunder_bat'), 3)
        w.hit(e, { dmg: val(w, 'thunder_bat') * 0.5, kind: 'proc', proc: true, color: '#ffe14d', zap: true })
      }
    }
    if (has(w, 'soul_bat') && w.rng.chance(0.3)) wisp(w, p.x, p.y, 40, val(w, 'soul_bat'))
    if (has(w, 'wind_bat') && !info.fin) {
      for (const o of w.enemies)
        if (o !== e && !o.dead && !o.def.boss && Math.abs(o.x - p.x) < 90 && Math.abs(o.y - p.y) < 22)
          o.x += clamp(p.x + p.dir * 30 - o.x, -3, 3)
    }
  }
  if (info.fin) {
    if (has(w, 'thunder_swing')) bolt(w, e.x, e.y, val(w, 'thunder_swing'))
    if (has(w, 'soul_swing')) soulBall(w, p.x, p.y, p.dir, val(w, 'soul_swing'))
  }
}
export function onKill(w, e, info) {
  if (has(w, 'willo') && e.burn > 0) for (let i = 0; i < 3; i++) wisp(w, e.x, e.y, 40, 12)
}
export function onHurt(w, dmg, src) {
  if (has(w, 'rod')) {
    const p = w.player
    const set = new Set()
    for (let i = 0; i < 4; i++) {
      const e = w.nearest(p.x, p.y, set, 160)
      if (!e) break
      set.add(e)
      w.addFx({ type: 'bolt', x: p.x, y: p.y, z: 40, x2: e.x, y2: e.y, z2: 40, life: 0.2, color: '#ffe14d' })
      w.hit(e, {
        dmg: 30,
        kind: 'proc',
        proc: true,
        dir: Math.sign(e.x - p.x) || 1,
        stun: 0.5,
        color: '#ffe14d',
        zap: true,
      })
    }
    if (set.size) w.sfx('zap')
  }
}
export function onCharge(w, lvl) {
  const p = w.player
  if (has(w, 'wind_swing'))
    tornado(w, p.x + p.dir * 30, p.y, p.dir, val(w, 'wind_swing') * (lvl === 2 ? 1.4 : 1))
}
export function onDodge(w) {
  const p = w.player
  if (has(w, 'soul_dodge')) decoy(w, p.x, p.y, val(w, 'soul_dodge'))
  if (has(w, 'thunderrun')) bolt(w, p.x, p.y, 26)
  p.flashSet = new Set()
}
export function onDodgeEnd(w) {
  const p = w.player
  if (has(w, 'thunderrun')) bolt(w, p.x, p.y, 26)
  if (has(w, 'iron_dodge') && p.ironCd <= 0) {
    p.shield = Math.max(p.shield, 1)
    p.ironCd = val(w, 'iron_dodge')
    w.addFx({ type: 'ring', x: p.x, y: p.y, z: 34, life: 0.3, color: '#ffb54a', r: 16 })
  }
}
// called every frame while dodging (from shots.js hazards update) for trail/flash effects
export function dodgeTick(w, p) {
  if (has(w, 'fire_dodge') && Math.floor(p.t * 60) % 4 === 0) trail(w, p.x, p.y, val(w, 'fire_dodge'), 2)
  if (has(w, 'thunder_dodge')) {
    for (const e of w.enemies) {
      if (e.dead || p.flashSet?.has(e)) continue
      if (Math.abs(e.x - p.x) < bodyW(e) + 10 && Math.abs(e.y - p.y) < 12) {
        p.flashSet.add(e)
        w.addFx({ type: 'bolt', x: e.x, y: e.y, life: 0.2, color: '#ffe14d', sky: true })
        w.hit(e, {
          dmg: val(w, 'thunder_dodge'),
          kind: 'proc',
          proc: true,
          stun: 0.5,
          color: '#ffe14d',
          zap: true,
        })
        w.sfx('zap')
      }
    }
  }
}
export function perfectDodge(w, src) {
  const p = w.player
  p.perfected = true
  w.stats.perfect++
  w.run.tick('dodge', 'matador')
  w.slow = 0.75
  p.critNext = true
  w.spirit(25)
  w.score(500, true)
  w.pop(p.x, p.y - 84, 'JUST DODGE', '#5ef0ff', { big: true })
  w.sfx('just')
  w.addFx({ type: 'ring', x: p.x, y: p.y, z: 30, life: 0.4, color: '#5ef0ff', r: 30 })
  p.dodges = Math.min(w.b.dodges, p.dodges + 1)
  // bosses: a just dodge chips their poise; on a rush it leaves them wide open
  if (src?.bounty && src.sig?.rush && !src.dead) openUp(w, src)
  if (src?.def?.boss && !src.dead) {
    if (src.mv?.rush) src.forceStagger = true
    else src.poise = (src.poise || 0) + src.poiseMax * 0.3
  }
}
export function dropWave(w, p) {
  const r = 30 * w.b.wave
  w.addFx({ type: 'ring', x: p.x, y: p.y, z: 0, life: 0.3, color: '#fff6e0', r, flat: true })
  w.shake = Math.max(w.shake, 3)
  for (const e of w.enemies) {
    if (e.dead || p.hitSet?.has(e)) continue
    if (Math.abs(e.x - p.x) < r + bodyW(e) && Math.abs(e.y - p.y) < 13 && (e.z || 0) < 10)
      w.hit(e, {
        dmg: 8,
        kind: 'air',
        dir: Math.sign(e.x - p.x) || 1,
        launch: [50, 170],
        hs: 3,
        noHooks: true,
        drop: true,
      })
  }
}
export function kunai(w, p) {
  for (const dy of [-6, 6])
    w.shots.push({
      owner: 'p',
      kind: 'kunai',
      x: p.x,
      y: p.y + dy,
      z: 30,
      vx: p.dir * 360,
      vy: 0,
      vz: 0,
      r: 6,
      dmg: 10,
      life: 1,
      pierce: 1,
      hits: new Set(),
      color: '#c47bff',
    })
}
export function tiger(w, p) {
  const n = has(w, 'soul_special') ? 2 : 1
  w.hazards.push({
    owner: 'p',
    kind: 'tiger',
    x: p.x - p.dir * 50,
    y: p.y,
    dir: p.dir,
    vx: p.dir * 560,
    life: 1.4,
    t: 0,
    hits: new Set(),
    dmg: 48,
    passes: n,
    pass: 1,
  })
  w.shake = Math.max(w.shake, 6)
}
export function tigerHit(w, h, e) {
  const mult = h.pass === 2 ? val(w, 'soul_special') / 100 : 1
  w.hit(e, {
    dmg: h.dmg * mult,
    kind: 'special',
    dir: h.dir,
    launch: [220, 270],
    hs: 6,
    breaks: true,
    combo: true,
    proc: true,
    color: '#5ef0ff',
  })
  if (has(w, 'thunder_special')) bolt(w, e.x, e.y, val(w, 'thunder_special'))
}
export function tigerStep(w, h) {
  if (has(w, 'fire_special') && Math.floor(h.t * 60) % 3 === 0)
    trail(w, h.x, h.y, val(w, 'fire_special'), 2.5)
}
export function fireRing(w, p) {
  for (let i = 0; i < 6; i++)
    trail(w, p.x + Math.cos(i) * 30, p.y + Math.sin(i) * 10, val(w, 'fire_special'), 2)
}
// bat meets projectile
export function reflect(w, s, p, perfect, a) {
  if (s.pitch) return pitchBack(w, s, p)
  if (perfect) w.run.tick('justhit', 'backatyou')
  s.owner = 'p'
  s.hits = new Set()
  const dir = p.dir
  if (s.kind === 'lob') {
    // a STOKER's briquette batted out of the air is a line drive like your own
    if (s.slam) s.slam.gone = true
    Object.assign(s, {
      kind: 'coal',
      item: true,
      grav: 0,
      vz: 0,
      z: 30,
      vy: 0,
      vx: dir * 430,
      pierce: 0,
      dmg: 18,
      life: 0.6,
    })
    w.stats.reflect++
    w.addCombo()
    w.hitstop = Math.max(w.hitstop, 5)
    w.sfx('crack')
    w.addFx({ type: 'spark', x: s.x, y: s.y, z: s.z, life: 0.2, color: '#ffffff', size: 12, dir })
    if (perfect) w.pop(s.x, s.y - 50, 'JUST HIT', '#ffe14d')
    return
  }
  const boost = (perfect ? 2.2 : 1.6) * w.b.reflectMul
  s.vx = dir * Math.max(240, Math.abs(s.vx) * (perfect ? 2.4 : 1.7))
  // aim at the shooter if it is roughly in line, else straight
  const target = s.from && !s.from.dead ? s.from : w.nearest(p.x + dir * 60, p.y, null, 300)
  s.vy = target ? clamp((target.y - s.y) * 1.2, -60, 60) : 0
  s.vz = 0
  s.z = Math.max(s.z, 26)
  s.dmg = Math.round(s.dmg * 2.2 * boost)
  s.pierce = perfect ? 3 : 1
  s.life = 2
  s.reflected = true
  s.color = perfect ? '#ffe14d' : '#fff6e0'
  w.stats.reflect++
  w.addCombo()
  w.score(perfect ? 300 : 100, true)
  w.spirit(perfect ? 15 : 6)
  w.hitstop = Math.max(w.hitstop, perfect ? 6 : 3)
  w.sfx('reflect')
  w.addFx({
    type: 'spark',
    x: s.x,
    y: s.y,
    z: s.z,
    life: 0.2,
    color: perfect ? '#ffe14d' : '#ffffff',
    size: 10,
  })
  if (perfect) w.pop(s.x, s.y - 50, 'JUST HIT', '#ffe14d')
}
// a batted/thrown enemy slams into another
export function flyHit(w, flyer, victim) {
  const p = w.player
  const speed = Math.abs(flyer.vx)
  const base = 10 + speed * 0.04 + (flyer.fly.power || 0) * 0.35
  const dmg = base * w.b.flyMul
  const landed = w.hit(victim, {
    dmg,
    kind: 'fly',
    proc: true,
    combo: true,
    dir: Math.sign(flyer.vx) || 1,
    launch: [Math.min(320, speed * 0.6), 150],
    hs: 0,
  })
  if (!landed) return
  flyer.fly.hits.add(victim)
  // Recoil is damage, not a second launch with zero horizontal velocity.
  if (!flyer.dead) w.hit(flyer, { dmg: dmg * 0.5, kind: 'proc', proc: true, recoil: true, dir: Math.sign(flyer.vx) })
  w.hitstop = Math.max(w.hitstop, 4)
  w.sfx('heavy')
  w.shake = Math.max(w.shake, 4)
  const n = flyer.fly.hits.size - 1
  flyer.fly.count = n
  if (n >= 4) w.run.feat('grandslam')
  if (n >= 2) {
    w.stats.strike++
    const call = n >= 4 ? 'GRAND SLAM!!' : n >= 3 ? 'TRIPLE!' : 'DOUBLE!'
    w.pop(victim.x, victim.y - 70, call, '#ffcf3f', { big: n >= 3 })
    w.score(250 * n, true)
  }
  // LINE DRIVE: the body keeps going, a little faster with every one it goes through
  if (!has(w, 'gale')) flyer.vx *= 0.55
  else flyer.vx = Math.sign(flyer.vx) * Math.min(640, Math.abs(flyer.vx) * 1.15)
  if (has(w, 'fire_swing') && flyer.fly.by !== 'blast') {
    explode(w, victim.x, victim.y, 36, val(w, 'fire_swing'), '#ff6a3d', { burn: has(w, 'wildfire') ? 6 : 0 })
  }
}
// batted body lands or hits a wall
export function flyLand(w, flyer, wall) {
  if (
    has(w, 'fire_swing') &&
    flyer.fly &&
    !flyer.fly.blasted &&
    (flyer.fly.by === 'bat' || flyer.fly.by === 'charge' || flyer.fly.by === 'throw')
  ) {
    flyer.fly.blasted = true
    explode(w, flyer.x, flyer.y, 36, val(w, 'fire_swing'), '#ff6a3d')
  }
}
