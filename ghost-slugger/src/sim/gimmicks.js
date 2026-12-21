// One thing per stage that is not an enemy. Every one shows itself before it acts, and every
// one hurts the ghosts as readily as it hurts you, so the trick is to stand them in its way.
// Each area rolls its own (sim/run.js rollGimmicks): the stage's, an earlier stage's, or none.
//   stove   S1  a briquette stove: bat it over and it blows (a red ring first)
//   cabinet S2  an arcade cabinet counting down CONTINUE; at zero a ghost climbs out. Smash it.
//   rush    S3  the last-train crowd: a lane lights up, a chime, then a stampede runs down it
//   gust    S4  wind off the river: petals and an arrow first, then everything slides downwind
//   bolt    S5  lightning finds the rooftops: a marked circle, then the strike
//   drum    S6  a shaman's drum: bat it and a ring runs out along the ground, flooring ghosts
import { clamp, bodyW, VW } from '../core/util.js'
import { STAGES } from '../data/stages.js'
import { dropItem } from './items.js'
import { dropCard } from './arcade.js'
import * as procs from './procs.js'

// short: the map footer's word for it
export const GIMMICKS = {
  stove: { en: 'BRIQUETTE STOVE', short: 'STOVE', kr: '연탄 화덕', color: '#ff6a3d' },
  cabinet: { en: 'CONTINUE?', short: 'CABINET', kr: '오락기', color: '#5ef0ff' },
  rush: { en: 'LAST-TRAIN RUSH', short: 'RUSH', kr: '막차 인파', color: '#ffcf3f' },
  gust: { en: 'RIVER GUST', short: 'GUST', kr: '강바람', color: '#ff8ad0' },
  bolt: { en: 'LIGHTNING', short: 'LIGHTNING', kr: '낙뢰', color: '#9ad8ff' },
  drum: { en: 'SHAMAN DRUM', short: 'DRUM', kr: '무당 북', color: '#ffcf3f' },
}
const PROP = { stove: 1, cabinet: 1, drum: 1 }

export function gimmickOf(w) {
  const k = w.room.kind
  // The landmark is this entrance's hazard and has its own cue.
  if (k === 'boss' || k === 'bonus' || w.room.field) return null
  // a room built by hand (tests) without the roll keeps the stage's own
  if (w.room.gims) return w.room.gims[w.area] ?? null
  return STAGES[w.room.stage]?.gimmick || null
}

// a fresh area: place the props, wind the timers
export function setupGimmick(w) {
  const kind = gimmickOf(w)
  w.gim = kind
    ? { kind, t: 0, next: kind === 'gust' ? 6 : kind === 'rush' ? 7 : 4.5, wind: 0, windDir: 1 }
    : null
  if (!kind || !PROP[kind]) return
  const n = kind === 'stove' ? w.rng.int(1, 2) : 1
  for (let i = 0; i < n; i++) {
    const x = w.rng.range(130, 350) + i * 60
    // the back half of the floor, out of the walk-in lane
    const y = w.rng.range(w.floor[0] + 6, (w.floor[0] + w.floor[1]) / 2)
    // the drum is a 'buk' so it never reads as the oil drums
    const pk = kind === 'drum' ? 'buk' : kind
    w.props.push({
      x,
      y,
      hp: kind === 'cabinet' ? 2 : 1,
      kind: pk,
      gim: true,
      count: 10,
      spawns: 0,
      cd: 0,
      z: 0,
    })
  }
}

// the bat (or anything thrown) meets a gimmick prop
export function strikeGimmick(w, k, dir) {
  // one knock per swing or body, however many frames it overlaps
  if (k.gone || k.knock > 0) return
  k.knock = 0.25
  if (k.kind === 'stove') {
    if (k.lit) return
    k.lit = true
    k.tip = dir
    w.sfx('fire')
    w.hitstop = Math.max(w.hitstop, 3)
    // the blast is a marked circle like any slam: stand clear when the ring closes
    w.hazards.push({
      kind: 'slam',
      x: k.x + dir * 6,
      y: k.y,
      r: 44,
      warn: 0.85,
      t: 0,
      life: 9,
      dmg: 14,
      from: null,
      gim: k,
    })
  } else if (k.kind === 'cabinet') {
    k.hp--
    k.shake = 0.2
    w.sfx('clang')
    w.sfx('ping')
    w.hitstop = Math.max(w.hitstop, 4)
    w.addFx({ type: 'spark', x: k.x - dir * 4, y: k.y, z: 22, life: 0.18, color: '#5ef0ff', size: 10, dir })
    if (k.hp <= 0) breakCabinet(w, k)
  } else if (k.kind === 'buk') {
    if (k.cd > 0) {
      w.sfx('land')
      return
    }
    k.cd = 6
    k.shake = 0.3
    w.sfx('boom')
    w.kick(dir, 4, 10)
    w.hitstop = Math.max(w.hitstop, 5)
    w.addFx({ type: 'ring', x: k.x, y: k.y, z: 16, life: 0.35, color: '#ffcf3f', r: 26 })
    // the ring floors ghosts only; it starts outside the drum's frame
    w.hazards.push({
      kind: 'drumring',
      x: k.x,
      y: k.y,
      r: 48,
      speed: 190,
      max: 300,
      t: 0,
      life: 9,
      dirs: [-1, 1],
      hits: new Set(),
    })
  }
}

function breakCabinet(w, k) {
  k.gone = true
  w.sfx('break')
  w.sfx('zap')
  w.pop(k.x, k.y - 44, 'TILT', '#5ef0ff')
  procs.explode(w, k.x, k.y, 42, 22, '#5ef0ff', { launch: [90, 150] })
  for (const e of w.enemies)
    if (!e.dead && Math.abs(e.x - k.x) < 60 && Math.abs(e.y - k.y) < 24) e.stun = Math.max(e.stun || 0, 0.8)
  for (let i = 0; i < 10; i++)
    w.addFx({
      type: 'chip',
      x: k.x,
      y: k.y,
      z: 20,
      vx: w.fxr.range(-110, 110),
      vy: w.fxr.range(-160, -50),
      grav: 420,
      life: 0.6,
      color: i % 3 ? '#2a2a4a' : '#5ef0ff',
    })
  for (let i = 0; i < 3; i++) w.drop(k.x + (i - 1) * 8, k.y, 'coins')
  // a tilted cabinet sometimes spits out its prize card
  if (w.rng.chance(0.4)) dropCard(w, k.x, k.y)
  w.score(500, true)
}

export function updateGimmick(w, dt) {
  const G = w.gim
  if (!G) return
  G.t += dt
  const live = w.enemies.some((e) => !e.dead && !e.ally && e.st !== 'enter')
  const fighting = w.phase === 'fight' && live
  for (const k of w.props) if (k.gim) updateProp(w, k, dt, fighting)
  for (const h of w.hazards) if (h.gim || h.kind === 'drumring' || h.kind === 'rush') updateHaz(w, h, dt)
  if (!fighting) {
    // the room is won: the weather lets up and nothing new is called in
    G.wind = G.warn = 0
    G.pending = null
    for (const h of w.hazards) if (h.rush || h.bolt) h.gone = true
    return
  }
  rushTick(w, dt)
  G.next -= dt
  if (G.kind === 'rush' && G.next <= 0) startRush(w, G)
  if (G.kind === 'gust') stepGust(w, G, dt)
  if (G.kind === 'bolt' && G.next <= 0) strikeBolt(w, G)
}

function updateProp(w, k, dt, fighting) {
  k.shake = Math.max(0, (k.shake || 0) - dt)
  k.knock = Math.max(0, (k.knock || 0) - dt)
  k.cd = Math.max(0, (k.cd || 0) - dt)
  // a body or a line drive sets it off as well as the bat
  if (k.kind !== 'cabinet' || k.hp > 0) {
    for (const e of w.enemies)
      if (
        e.fly &&
        Math.abs(e.vx) > 120 &&
        Math.abs(e.x - k.x) < bodyW(e) + 10 &&
        Math.abs(e.y - k.y) < 12 &&
        e.z < 40
      )
        strikeGimmick(w, k, Math.sign(e.vx))
    for (const s of w.shots)
      if (s.owner === 'p' && s.item && !s.gone && Math.abs(s.x - k.x) < 12 && Math.abs(s.y - k.y) < 12) {
        strikeGimmick(w, k, Math.sign(s.vx) || 1)
        s.gone = true
      }
    for (const it of w.items)
      if (it.fly && Math.abs(it.x - k.x) < 16 && Math.abs(it.y - k.y) < 12)
        strikeGimmick(w, k, Math.sign(it.vx) || 1)
  }
  if (k.kind === 'cabinet' && !k.gone && fighting && k.spawns < 2) {
    const before = Math.ceil(k.count)
    k.count -= dt
    const now = Math.ceil(k.count)
    if (now !== before && now <= 3 && now > 0) w.sfx('count')
    if (k.count <= 0) {
      k.spawns++
      k.count = 10
      const type = w.rng.pick(STAGES[w.room.stage]?.fodder || ['talgwi'])
      const e = w.spawn({ type, side: 'L' })
      // out of the screen, over the control panel
      e.x = k.x
      e.y = clamp(k.y + 6, w.floor[0], w.floor[1])
      e.z = 24
      e.st = 'air'
      e.vz = 160
      e.vx = 0
      e.hop = true
      e.drop = true
      e.dir = Math.sign(w.player.x - k.x) || 1
      w.sfx('tell')
      w.addFx({ type: 'ring', x: k.x, y: k.y, z: 30, life: 0.3, color: '#5ef0ff', r: 16 })
      if (k.spawns >= 2) k.over = true
    }
  }
}

function updateHaz(w, h, dt) {
  if (h.kind === 'slam' && h.gim) {
    // the stove's blast: the slam has already judged the player; this is for everyone else
    if (h.fired && !h.done) {
      h.done = true
      const k = h.gim
      k.gone = true
      w.sfx('boom')
      w.kick(1, 7, 12)
      w.hitstop = Math.max(w.hitstop, 4)
      const n0 = w.fx.length
      procs.explode(w, h.x, h.y, h.r, 28, '#ff6a3d', { burn: 10, launch: [160, 200] })
      // the blast draws its own fireball (view 'blast'), not the small burst every explosion has
      for (const f of w.fx.slice(n0)) if (f.type === 'burst') f.life = 0
      w.addFx({ type: 'blast', x: h.x, y: h.y, r: h.r, life: 0.8, seed: w.fxr.range(0, 6) })
      for (let i = 0; i < 16; i++)
        w.addFx({
          type: 'ember',
          x: h.x + w.fxr.range(-22, 22),
          y: h.y,
          z: w.fxr.range(4, 34),
          rise: w.fxr.range(25, 70),
          seed: w.fxr.range(0, 6),
          life: w.fxr.range(0.6, 1.2),
        })
      w.hazards.push({
        kind: 'flame',
        x: h.x,
        y: h.y,
        r: 18,
        dps: 8,
        t: 0,
        life: 2.4,
        tick: 0,
        owner: 'p',
        color: '#ff6a3d',
      })
      // the can in pieces: iron and a few lumps of burning coal
      for (let i = 0; i < 10; i++)
        w.addFx({
          type: 'debris',
          x: h.x,
          ox: h.x,
          y: h.y + w.fxr.range(-6, 6),
          z: 10,
          dvx: w.fxr.range(-110, 110),
          vz: w.fxr.range(90, 200),
          life: 1.1,
          color: i % 3 ? '#6a6672' : '#ff8a3d',
        })
      dropItem(w, k.x, k.y, 'coal')
    }
    return
  }
  if (h.kind === 'drumring') {
    h.r += h.speed * dt
    if (h.r > h.max) h.gone = true
    for (const e of w.enemies) {
      if (e.dead || e.ally || e.st === 'enter' || h.hits.has(e) || (e.z || 0) > 10) continue
      if (Math.abs(e.y - h.y) > 20) continue
      for (const d of h.dirs)
        if (Math.abs(e.x - (h.x + d * h.r)) < 10 + bodyW(e) * 0.5) {
          h.hits.add(e)
          w.hit(e, {
            dmg: 14,
            kind: 'proc',
            proc: true,
            juice: true,
            dir: d,
            launch: e.def.boss ? null : [70, 170],
            hs: 3,
          })
        }
    }
    return
  }
  if (h.bolt) return boltTick(w, h)
  // the stampede's lane rides with the camera, so it always marks where the crowd comes from
  if (h.kind === 'lane' && h.rush) {
    h.x = rushX(w, h.dir)
    return
  }
  if (h.kind === 'rush') {
    // the crowd's front: everyone in the lane is carried off
    h.x += h.vx * dt
    const p = w.player
    if (!h.hitP && Math.abs(p.y - h.y) < 11 && p.z < 30 && Math.abs(p.x - h.x) < 22) {
      // a train crowd hits like a STAGE 3 heavy: dodging it is the point
      if (w.hurt(20, null, { dir: h.dir, kb: 200, down: true })) h.hitP = true
    }
    for (const e of w.enemies) {
      if (e.dead || e.ally || e.st === 'enter' || h.hits.has(e)) continue
      if (Math.abs(e.y - h.y) < 12 && (e.z || 0) < 30 && Math.abs(e.x - h.x) < 22 + bodyW(e) * 0.5) {
        h.hits.add(e)
        w.hit(e, {
          dmg: 30,
          kind: 'proc',
          proc: true,
          juice: true,
          combo: true,
          dir: h.dir,
          launch: e.def.boss ? null : [300, 160],
          hs: 4,
        })
      }
    }
    if ((h.dir > 0 && h.x > w.cam.x + VW + 240) || (h.dir < 0 && h.x < w.cam.x - 200)) h.gone = true
  }
}

// ---- S3: the stampede ----
function startRush(w, G) {
  G.next = w.rng.range(10, 14)
  const p = w.player
  // half the time the lane you stand in, otherwise the busiest one
  let y = p.y
  if (w.rng.chance(0.5)) {
    const es = w.enemies.filter((e) => !e.dead && !e.ally)
    if (es.length) y = es[w.rng.int(0, es.length - 1)].y
  }
  y = clamp(y, w.floor[0] + 10, w.floor[1] - 10)
  const dir = w.rng.chance(0.5) ? 1 : -1
  // the lane stays lit 0.35 s past the chime's 1.4 s, until the crowd's front is on screen
  // at: when the crowd's front gets here, so the lane's fill is full as it hits (view dangerLane)
  const lane = {
    kind: 'lane',
    x: rushX(w, dir),
    y,
    dir,
    len: 400,
    t: 0,
    life: 1.75,
    at: 1.4,
    gim: true,
    rush: true,
  }
  w.hazards.push(lane)
  w.sfx('chime')
  G.pending = { y, dir, t: 1.4 }
}
// just off the edge of the view the crowd comes from (the camera may have moved since the chime)
const rushX = (w, dir) => (dir > 0 ? w.cam.x - 40 : w.cam.x + VW + 40)
function rushTick(w, dt) {
  const G = w.gim
  if (!G?.pending) return
  G.pending.t -= dt
  if (G.pending.t > 0) return
  const { y, dir } = G.pending
  G.pending = null
  w.sfx('rumble')
  const x = rushX(w, dir)
  w.hazards.push({ kind: 'rush', x: x - dir * 20, y, dir, vx: dir * 430, t: 0, life: 3, hits: new Set() })
}

// ---- S4: wind ----
function stepGust(w, G, dt) {
  if (G.next <= 0 && !G.warn && !G.wind) {
    G.warn = 1.2
    G.windDir = w.rng.chance(0.5) ? 1 : -1
    w.sfx('gust')
  }
  if (G.warn) {
    G.warn -= dt
    if (G.warn <= 0) {
      G.warn = 0
      G.wind = 2.6
    }
    return
  }
  if (!G.wind) return
  G.wind = Math.max(0, G.wind - dt)
  if (!G.wind) G.next = w.rng.range(8, 11)
  const d = G.windDir
  const p = w.player
  // she leans into it: walking upwind still gains ground, slowly
  if (p.z <= 0 && p.st !== 'dodge') p.x = clamp(p.x + d * 42 * dt, w.left + 8, w.right - 8)
  for (const e of w.enemies) {
    if (e.dead || e.def.boss || e.st === 'enter' || e.st === 'grabbed') continue
    if (e.fly) e.vx += d * 240 * dt
    else if ((e.z || 0) <= 0) e.x += d * 58 * dt
  }
  for (const s of w.shots) if (s.owner !== 'p') s.x += d * 30 * dt
}

// ---- S5: lightning ----
function strikeBolt(w, G) {
  G.next = w.rng.range(4.2, 6)
  const p = w.player
  // turn about: one on you, one on the thickest knot of ghosts
  G.turn = !G.turn
  let x = p.x,
    y = p.y
  if (!G.turn) {
    const es = w.enemies.filter((e) => !e.dead && !e.ally && e.st !== 'enter' && !e.def.boss)
    if (!es.length) return
    const best = es.reduce((a, b) => {
      const n = (q) => es.filter((o) => Math.abs(o.x - q.x) < 40 && Math.abs(o.y - q.y) < 14).length
      return n(b) > n(a) ? b : a
    })
    x = best.x
    y = best.y
  }
  x = clamp(x, w.cam.x + 20, w.cam.x + 300)
  w.hazards.push({
    kind: 'pillar',
    x,
    y,
    r: 26,
    warn: 1.1,
    t: 0,
    life: 1.5,
    dmg: 20, // on par with a STAGE 5 blow
    from: null,
    gim: true,
    bolt: true,
  })
  w.sfx('crackle')
}
function boltTick(w, h) {
  if (!h.bolt || !h.fired || h.struck) return
  h.struck = true
  w.flash = 0.25
  w.flashColor = '#dff4ff'
  w.sfx('thunder')
  w.kick(1, 5, 8)
  for (const e of w.enemies) {
    if (e.dead || e.ally || e.st === 'enter') continue
    if (((e.x - h.x) / (h.r + bodyW(e) * 0.5)) ** 2 + ((e.y - h.y) / (h.r * 0.45)) ** 2 < 1)
      w.hit(e, {
        dmg: 26,
        kind: 'proc',
        proc: true,
        juice: true,
        dir: Math.sign(e.x - h.x) || 1,
        launch: e.def.boss ? null : [60, 200],
        color: '#9ad8ff',
        hs: 4,
      })
  }
}
