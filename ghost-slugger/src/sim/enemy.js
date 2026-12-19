// Regular enemies: shared states plus one small brain per type.
import { clamp, approach, W, VW } from '../core/util.js'
import { ENEMIES, STAGE_SCALE, AFFIXES } from '../data/enemies.js'
import { GRAV } from './world.js'
import { updateBoss, bossInit } from './boss.js'
import * as procs from './procs.js'

export function spawnEnemy(w, type, x, y, q = {}) {
  const def = ENEMIES[type]
  const sc = def.boss
    ? {
        hp: 1,
        dmg: (1 + w.stage * 0.1) * [1, 1, 1, 1, 0.95, 0.95][Math.min(5, w.stage)],
        speed: 1,
        tell: 1 - w.stage * 0.025,
      }
    : STAGE_SCALE[Math.min(5, w.stage)]
  const TUNE_D = [1, 1, 1, 0.98, 0.96, 0.95][Math.min(5, w.stage)],
    TUNE_B = [1, 1, 1, 1, 0.95, 0.93][Math.min(5, w.stage)]
  const gate = w.run.gate || 0
  const affix = new Set(q.affix || [])
  let hp =
    def.hp *
    sc.hp *
    (q.elite ? 1.6 : 1) *
    (1 + (gate >= 1 ? 0.15 : 0)) *
    (def.boss && gate >= 5 ? 1.2 : 1) *
    (def.boss ? TUNE_B : 1)
  if (affix.has('iron')) hp *= 1.3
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
    dmgMul: sc.dmg * TUNE_D * (q.elite ? 1.2 : 1) * (w.run.casual ? 0.6 : 1),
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
  }
  if (e.bonus) {
    e.hp = e.max = Math.round(def.hp * 0.6)
    e.speed = def.speed * 0.8
  }
  e.walk = e.seed * 4 // packs don't march in step
  if (def.boss) bossInit(w, e)
  return e
}

const dmg = (e, n) => Math.round(n * e.dmgMul)
const P = (w) => w.player

export function updateEnemy(w, e, dt) {
  e.bob = 0
  e.t += dt
  e.flash = Math.max(0, e.flash - dt)
  e.landT = Math.max(0, (e.landT || 0) - dt)
  e.inv = Math.max(0, e.inv - dt)
  if (e.dead) return deadStep(w, e, dt)
  if (e.def.boss && !['air', 'grabbed'].includes(e.st)) {
    updateBoss(w, e, dt)
    move(w, e, dt)
    return
  }
  e.cd -= dt
  // nobody starts an attack from off screen
  if (!w.onScreen(e.x, 6) && e.st === 'move') e.cd = Math.max(e.cd, 0.25)
  const p = P(w)
  switch (e.st) {
    case 'enter': {
      const tx = clamp(clamp(e.x, w.cam.x + 28, w.cam.x + VW - 28), w.left + 28, w.right - 28)
      e.vx = Math.sign(tx - e.x) * e.speed * 1.2
      e.vy = 0
      e.dir = Math.sign(tx - e.x) || e.dir
      walkFrame(e, dt)
      if (Math.abs(tx - e.x) < 3) {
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
      brain(w, e, dt)
      break
    case 'tell':
      e.vx = approach(e.vx, 0, 300 * dt)
      e.vy = 0
      e.frame = e.def.sprite[2]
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
        e.cd = (0.6 + w.rng.next() * 0.9) * (e.affix.has('swift') ? 0.7 : 1)
        w.releaseToken(e)
      }
      break
    case 'hurt':
      e.vx = approach(e.vx, 0, 350 * dt)
      e.vy = 0
      e.frame = e.def.hit[1]
      if (e.t >= e.stun) {
        e.st = 'move'
        e.t = 0
        e.cd = Math.max(e.cd, 0.35)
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
      e.frame = e.def.hit[1]
      e.vx = 0
      if (e.t > 0.28) {
        e.st = 'move'
        e.t = 0
        e.juggle = 0
        e.otgN = 0
        e.inv = 0.15
      }
      break
    case 'grabbed':
      e.frame = e.def.hit[1]
      e.vx = 0
      e.vy = 0
      return
  }
  move(w, e, dt)
}

function move(w, e, dt) {
  e.x += e.vx * dt
  e.y += e.vy * dt
  if (e.st !== 'enter') {
    // a batted body treats the screen edge as the wall, so every splat happens where you can see it
    const wl = Math.max(w.left, w.cam.x + 6),
      wr = Math.min(w.right, w.cam.x + VW - 6)
    if (e.st === 'air' && e.fly && (e.x < wl || e.x > wr)) {
      // wall splat / grand slam bounce
      const right = e.x > wr
      e.x = right ? wr : wl
      if (w.b.has.has('ball') && !e.fly.bounced) {
        e.fly.bounced = true
        e.vx = -e.vx * 0.85
        e.fly.hits = new Set([e])
      } else if (Math.abs(e.vx) > 160) {
        // wall splat: the body comes back off the wall toward the fight
        const speed = Math.abs(e.vx)
        if (!e.dead)
          w.hit(e, {
            dmg: 8 + speed * 0.02,
            kind: 'fly',
            proc: true,
            juice: true,
            wall: true,
            hs: 6,
            combo: true,
            dir: right ? -1 : 1,
            launch: [Math.min(260, speed * 0.4), 180],
          })
        else {
          e.vx = (right ? -1 : 1) * Math.min(260, speed * 0.4)
          e.vz = Math.max(e.vz, 140)
        }
        if (e.fly) {
          e.fly.hits = new Set([e])
          e.fly.floor = false
        }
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
        w.shake = Math.max(w.shake, 3)
        procs.flyLand(w, e, true)
        if (e.st === 'air' && !e.dead) e.pop = true
      } else e.vx = 0
    }
    e.x = clamp(e.x, w.left, w.right)
  }
  e.y = clamp(e.y, w.floor[0], w.floor[1])
}

// four beats: stride, pass, push-off, pass; the passing beats sit a pixel higher
function walkFrame(e, dt) {
  // the feet follow the ground covered, one beat per 12 units, so nobody skates
  e.walk += (Math.hypot(e.vx, e.vy) * dt) / 12
  const beat = Math.floor(e.walk) % 4
  const push = e.def.hit?.[0] != null && e.def.ai !== 'caster' ? e.def.hit[0] : e.def.sprite[1]
  e.frame = beat === 0 ? e.def.sprite[1] : beat === 2 ? push : e.def.sprite[0]
  e.bob = beat % 2 ? 1 : 0
}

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
  e.frame = e.def.hit[3]
  e.vx = approach(e.vx, 0, 400 * dt)
  e.x = clamp(e.x + e.vx * dt, w.left, w.right)
  if (e.affix.has('burning') && !e.blew && e.deathT > 0.5) {
    e.blew = true
    w.addFx({ type: 'burst', x: e.x, y: e.y, z: 10, r: 40, life: 0.4, color: '#ff6a3d' })
    w.sfx('burst')
    const p = P(w)
    if (Math.abs(p.x - e.x) < 42 && Math.abs(p.y - e.y) < 18 && p.z < 30)
      w.hurt(dmg(e, 12), null, { dir: Math.sign(p.x - e.x) || 1, down: true })
  }
  if (e.deathT > 0.9) e.gone = true
}

function airStep(w, e, dt) {
  e.vz -= GRAV * dt
  e.z += e.vz * dt
  e.frame = e.def.hit[2]
  // a flying body is a weapon
  if (e.fly && Math.abs(e.vx) > 120) {
    for (const o of w.enemies) {
      if (o === e || o.dead || o.ally || e.fly.hits.has(o) || o.st === 'enter') continue
      if (
        Math.abs(o.x - e.x) < o.def.w + e.def.w * 0.7 &&
        Math.abs(o.y - e.y) < 12 &&
        Math.abs(e.z - (o.z || 0)) < o.def.h
      )
        procs.flyHit(w, e, o)
    }
  }
  if (e.z <= 0) {
    e.z = 0
    // a hop it chose lands on its feet
    if (e.hop && !e.fly && !e.dead) {
      e.hop = false
      e.st = 'move'
      e.vz = 0
      e.vx = 0
      e.landT = 0.05
      return
    }
    const hard = e.vz < -230
    if (hard || (e.fly && !e.fly.floor)) {
      // first touchdown of a batted body: it bounces once and comes back up for more
      if (e.fly) e.fly.floor = true
      e.vz = hard ? -e.vz * 0.32 : Math.max(110, -e.vz * 0.45)
      e.vx *= hard ? 0.6 : 0.55
      e.landT = 0.05
      w.sfx('land')
      w.addFx({ type: 'dust', x: e.x, y: e.y, life: 0.3 })
      if (e.fly) {
        w.shake = Math.max(w.shake, 2)
        procs.flyLand(w, e, false)
      }
    } else {
      e.vz = 0
      e.vx *= 0.35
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
function seek(w, e, tx, ty, mul = 1) {
  // stay where the player can see you: the whole body, not just the feet
  const m = Math.min(40, (e.def.w || 12) * (e.scale || 1) * 2.2 + 4)
  tx = clamp(tx, w.cam.x + m, w.cam.x + VW - m)
  const dx = tx - e.x,
    dy = ty - e.y
  const sp = e.speed * mul
  e.vx = Math.abs(dx) > 3 ? Math.sign(dx) * sp : 0
  e.vy = Math.abs(dy) > 2 ? Math.sign(dy) * sp * 0.62 : 0
  // separation
  for (const o of w.enemies) {
    if (o === e || o.dead || o.st === 'enter') continue
    const ox = e.x - o.x,
      oy = e.y - o.y
    if (Math.abs(ox) < 20 && Math.abs(oy) < 9) {
      e.vx += Math.sign(ox || e.seed - 0.5) * 22
      e.vy += Math.sign(oy || e.seed - 0.5) * 14
    }
  }
  if (e.vx || e.vy) walkFrame(e, w.edt ?? 1 / 60)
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
function startTell(w, e, kind, tell) {
  e.st = 'tell'
  e.t = 0
  e.kind = kind
  e.tell = tell * e.tellMul
  e.sub = 0
  w.sfx('tell')
  if (e.def.heavy) w.addFx({ type: 'warn', x: e.x, y: e.y, z: e.def.h + 6, life: e.tell, color: '#ff4a5a' })
}

function brain(w, e, dt) {
  const p = P(w)
  const ai = e.def.ai
  face(e, p)
  const dx = Math.abs(p.x - e.x)
  const s = side(e, p)
  const playerDown =
    p.st === 'down' || p.st === 'knock' || p.st === 'dead' || p.st === 'out' || p.st === 'getup'
  if (e.bonus) {
    // derby pitch: they just walk into the strike zone
    seek(w, e, p.x + s * 22, p.y, 1)
    face(e, p)
    return
  }
  if (e.affix.has('ghost') && e.t > 2.5 && w.rng.chance(dt * 0.4)) {
    // phantom: blink behind the player
    w.addFx({ type: 'puff', x: e.x, y: e.y, z: 30, life: 0.3, color: '#8fe8ff' })
    e.x = clamp(p.x - p.dir * 40, w.left + 10, w.right - 10)
    e.y = p.y
    e.t = 0
    w.addFx({ type: 'puff', x: e.x, y: e.y, z: 30, life: 0.3, color: '#8fe8ff' })
  }
  if (ai === 'caster' || ai === 'fan') {
    const sh = e.def.shot
    // shooters keep their distance inside half a screen, so they stay in shot
    const want = Math.min(VW / 2 - 24, (sh.near + sh.far) / 2 + e.hoverOff)
    let tx = p.x + s * want
    if (tx < w.left + 16 || tx > w.right - 16) tx = p.x - s * want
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
    seek(
      w,
      e,
      clamp(tx, w.left + 14, w.right - 14),
      p.y + (e.cd > 0 ? e.yOff * 0.6 : 0),
      dx < sh.near * 0.7 ? 1.2 : 0.85
    )
    face(e, p)
    if (
      e.cd <= 0 &&
      aligned(e, p, ai === 'fan' ? 14 : 7) &&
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
    if (e.cd <= 0 && !playerDown) {
      if (dx > 130 && aligned(e, p, 8) && w.takeToken(e, 'ranged'))
        return startTell(w, e, 'shot', e.def.shot.tell)
      if (dx > 40 && dx < a.range && aligned(e, p, 6) && w.takeToken(e, 'melee'))
        return startTell(w, e, 'dash', a.tell)
    }
    // dance around at mid range
    const want = 80 + e.hoverOff
    seek(w, e, clamp(p.x + s * want, w.left + 10, w.right - 10), p.y + e.yOff * 0.5, 0.9)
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
    if (e.cd <= 0 && !playerDown) {
      if (dx > 70 && dx < 150 && w.onScreen(e.x, 10) && aligned(e, p, 9) && w.takeToken(e, 'melee'))
        return startTell(w, e, 'lunge', L.tell)
      if (dx < e.def.atk.range + 4 && aligned(e, p, 5) && w.takeToken(e, 'melee'))
        return startTell(w, e, 'melee', e.def.atk.tell)
    }
    const want = e.token ? e.def.atk.range - 2 : 110 + e.hoverOff
    seek(
      w,
      e,
      clamp(p.x + s * want, w.left + 10, w.right - 10),
      p.y + (e.token ? 0 : e.yOff),
      e.token ? 1 : 0.8
    )
    face(e, p)
    return
  }
  if (ai === 'guard') {
    if (e.cd <= 0 && !playerDown) {
      if (dx > 50 && dx < 120 && aligned(e, p, 7) && w.takeToken(e, 'melee'))
        return startTell(w, e, 'bash', e.def.bash.tell)
      if (dx < e.def.atk.range + 2 && aligned(e, p, 6) && w.takeToken(e, 'melee'))
        return startTell(w, e, 'melee', e.def.atk.tell)
    }
    const want = e.token || w.tokens.melee < w.cap.melee ? e.def.atk.range - 4 : 76 + e.hoverOff
    seek(w, e, clamp(p.x + s * want, w.left + 10, w.right - 10), p.y, 0.9)
    face(e, p)
    return
  }
  // brawler / sprinter / brute
  const a = e.def.atk
  const close = dx <= a.range + 2 && aligned(e, p, a.depth - 3)
  if (e.cd <= 0 && !playerDown && (e.token || w.takeToken(e, 'melee'))) {
    if (close) return startTell(w, e, 'melee', a.tell)
    let mul = 1
    if (ai === 'sprinter' && dx < 170 && dx > 50 && !e.burst) {
      e.burst = 0.32
      w.addFx({ type: 'dust', x: e.x, y: e.y, life: 0.3 })
    }
    if (e.burst > 0) {
      e.burst -= dt
      mul = 2.4
    }
    seek(w, e, p.x + s * (a.range - 3), p.y, mul)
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
  const want = 64 + e.hoverOff + (ai === 'brute' ? 10 : 0)
  let tx = p.x + s * want
  if (tx < w.left + 8 || tx > w.right - 8) tx = p.x - s * want
  seek(w, e, clamp(tx, w.left + 8, w.right - 8), p.y + e.yOff, 0.62)
  face(e, p)
  if (w.rng.chance(dt * 0.4)) {
    e.yOff = w.rng.range(-20, 20)
    e.hoverOff = w.rng.range(-14, 26)
  }
}

function actStart(w, e) {
  const p = P(w)
  const k = e.kind
  if (k === 'shot') {
    const sh = e.def.shot
    const n = sh.spread || 1
    for (let i = 0; i < n; i++) {
      const vy = n > 1 ? (i - (n - 1) / 2) * 34 : (p.y - e.y) * 0.6
      w.shots.push({
        owner: 'e',
        kind: sh.kind,
        x: e.x + e.dir * 18,
        y: e.y,
        z: 30,
        vx: e.dir * sh.speed * (w.run.gate >= 9 ? 1.2 : 1),
        vy,
        vz: 0,
        r: sh.kind === 'ghostfire' ? 6 : 5,
        dmg: dmg(e, sh.dmg),
        life: 4,
        reflect: true,
        from: e,
        color: sh.kind === 'ghostfire' ? '#7dffb0' : sh.kind === 'petal' ? '#ff8ad0' : '#d8d8ff',
      })
    }
    w.sfx('shoot')
    e.act = 0.12
  } else if (k === 'dash') {
    e.vx = e.dir * e.def.atk.dash
    e.act = e.def.atk.active
  } else if (k === 'lunge') {
    const L = e.def.lunge
    e.vx = e.dir * L.speed
    // runs through the player and a little past, not across the whole room
    e.act = Math.min(L.dist, Math.abs(P(w).x - e.x) + 50) / L.speed
    w.sfx('dodge')
  } else if (k === 'bash') {
    e.vx = e.dir * e.def.bash.dash
    e.act = e.def.bash.active
  } else {
    e.act = e.def.atk.active
    if (e.def.atk.zone) w.sfx('stomp')
  }
}

function actStep(w, e, dt) {
  const p = P(w)
  const k = e.kind
  e.frame = e.def.sprite[3]
  if (k === 'shot') {
    if (e.t >= e.act) toRec(w, e, 0.45)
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
    if (k === 'lunge' && Math.floor(e.t * 60) % 2 === 0)
      w.addFx({
        type: 'after',
        x: e.x,
        y: e.y,
        z: 0,
        frame: e.frame,
        dir: e.dir,
        life: 0.15,
        color: '#8fd8ff',
      })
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
    if (k === 'melee' && a.hits && e.sub < a.hits - 1) {
      e.sub++
      e.st = 'tell'
      e.t = 0
      e.tell = a.gap
      e.hitDone = false
      return
    }
    e.vx = k === 'dash' || k === 'lunge' || k === 'bash' ? e.vx * 0.2 : 0
    toRec(w, e, k === 'lunge' ? 0.7 : k === 'dash' ? a.rec : k === 'bash' ? e.def.bash.rec : a.rec)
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
  e.st = 'rec'
  e.t = 0
  e.rec = rec
}
