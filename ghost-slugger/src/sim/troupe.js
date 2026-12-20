// Sori controls space with the beat of the second input. Gangsoe can
// trade the rest of his string for control of one particular opponent.
// These act on confirmed hits, so a whiff never attracts a distant enemy.
import { bodyW, clamp, VW } from '../core/util.js'
import { CHARACTERS } from '../data/characters.js'
import { SPELL_GOLD } from '../data/spirit.js'
import { spellCharm } from './procs.js'

const PINK = '#ff88de'
const GOLD = '#ffb032'
const circle = { a0: -2.7, a1: 1.9, r: 40, th: 4, z: 33, trail: 1 }
const round = {
  kind: 'bat',
  pose: ['R1', 'K14', 'K15', 'B0'],
  start: 5,
  active: 10,
  rec: 13,
  reach: 49,
  back: 40,
  depth: 17,
  dmg: 11,
  hs: 4,
  kb: 15,
  stun: 0.32,
  lunge: 53,
  rehit: 5,
  lastLaunch: [180, 235],
  fin: true,
  spin: true,
  smear: circle,
  smearColor: PINK,
  sound: 'janggu',
}
const heaveHit = {
  kind: 'bat',
  pose: ['K0', 'K2', 'K3', 'B0'],
  start: 7,
  active: 6,
  rec: 13,
  reach: 45,
  back: 9,
  depth: 14,
  dmg: 25,
  hs: 9,
  lunge: 118,
  launch: [156, 303],
  breaks: true,
  fin: true,
  sound: 'heft',
  smearColor: GOLD,
  smear: { a0: 1.8, a1: -1.44, r: 34, z: 41, th: 6, trail: 1 },
}
export const TROUPE = {
  round,
  heaveHit,
  spinStep: {
    ...round,
    slide: true,
    pose: ['R1', 'B5', 'B6', 'B0'],
    start: 3,
    rec: 16,
    lunge: 280,
    dmg: 9,
    lastLaunch: [202, 196],
  },
  tackle: {
    ...heaveHit,
    pose: ['B8', 'R2', 'B10', 'B0'],
    start: 5,
    active: 10,
    rec: 17,
    lunge: 356,
    dmg: 19,
    reach: 34,
    launch: [308, 171],
    slide: true,
    smear: { a0: -0.53, a1: 0.31, r: 25, z: 28, th: 6, trail: 2 },
  },
  ribbon: {
    ...round,
    pose: ['K13', 'K14', 'K15', 'B7'],
    kind: 'charge',
    drive: 'ribbon',
    start: 3,
    active: 6,
    rec: 16,
    rehit: 0,
    dmg: 20,
    kb: 60,
    stun: 0.48,
    breaks: true,
    fin: false,
  },
  ram: {
    ...heaveHit,
    pose: ['R0', 'R2', 'B10', 'B0'],
    kind: 'charge',
    drive: 'ram',
    start: 4,
    active: 16,
    rec: 16,
    lunge: 632,
    reach: 37,
    depth: 20,
    hs: 8,
    dmg: 50,
    launch: [400, 226],
    smear: { a0: -0.52, a1: 0.52, r: 29, z: 29, th: 8, trail: 2 },
  },
}

export function ownSwing(p, id, a) {
  if (id !== 'j1' && id !== 'j2') return a
  if (p.sheet === 'sori') return { ...a, reach: a.reach + 5, depth: 13, smearColor: PINK }
  if (p.sheet === 'gangsoe')
    return {
      ...a,
      reach: a.reach - 1,
      dmg: a.dmg + 1,
      kb: 36,
      stun: 0.44,
      lunge: a.lunge + 10,
      smearColor: GOLD,
    }
  return a
}

// One echo per swing, centered on the first *unblocked* hit. Only
// neighbours outside the bat's path can receive it, never the source.
export function downbeat(w, p, e, a) {
  if (p.sheet !== 'sori' || !p.accent || p.echoAt === p.swingFrame || p.ride) return
  p.echoAt = p.swingFrame
  w.run.count('downbeats')
  w.sfx('janggu')
  w.addFx({ type: 'silk', x: e.x, y: e.y, z: 26 + e.z, r: 54, color: PINK, life: 0.35, dir: p.dir })
  for (const o of w.enemies) {
    if (o === e || !w.targetable(o) || o.st === 'grabbed' || p.hitSet.has(o)) continue
    const dx = (o.x - p.x) * p.dir
    if (Math.abs(o.y - p.y) <= a.depth + 3 && dx >= -a.back - bodyW(o) && dx <= a.reach + bodyW(o)) continue
    if (!w.inBox(o, e.x - 46, e.x + 46, e.y, 33, 0, 78)) continue
    if (
      w.hit(o, {
        dmg: 12,
        kind: 'bat',
        proc: true,
        combo: true,
        juice: true,
        hs: 2,
        dir: Math.sign(e.x - o.x) || p.dir,
        launch: [62, 130],
        spent: true,
        spark: PINK,
        color: PINK,
        swingFrame: p.swingFrame,
      })
    ) {
      p.hitSet.add(o)
      w.run.count('echoHits')
    }
  }
}

// A held direction is enough to walk into a conventional grab. The
// forward punch is faster but must catch a currently reeling body.
// A hook already promised the player its forward rush on that input.
export function clinchTarget(w, p, a) {
  if (!w.belt || p.sheet !== 'gangsoe' || !a.branch || a.hook || p.ride || p.aimY || p.aimX !== p.dir || p.z)
    return
  let d = Infinity,
    pick
  for (const e of p.hitSet) {
    if (!e.def || !w.targetable(e) || e.def.boss || e.bounty || e.st !== 'hurt' || e.z > 2) continue
    const dx = (e.x - p.x) * p.dir
    if (dx < 0 || dx > bodyW(e) + 45 || Math.abs(e.y - p.y) > 15 || dx >= d) continue
    pick = e
    d = dx
  }
  return pick
}

export function startHold(w, p, kind, cost = 0) {
  const g = p.grab
  g.tech = { kind, cost, dir: p.dir, t: 0 }
  p.inv = Math.max(p.inv, cost ? 0.7 : 0.23)
  p.buf.a = -9
  w.sfx(kind === 'kite' ? 'twine' : 'grab')
  if (cost)
    w.pop(
      p.x,
      p.y - 84,
      (kind === 'kite' ? '연날리기' : '천하장사') + (cost === 2 ? ' +' : ''),
      cost === 2 ? SPELL_GOLD : kind === 'kite' ? PINK : GOLD
    )
}

// Rotate a real captive over the shoulders. Holds share releaseGrab,
// including interruption, round end and swapping on a continue.
export function throwStep(w, p, g, dt) {
  const h = g.tech,
    { kind, cost, dir } = h,
    e = g.e,
    kite = kind === 'kite',
    twin = cost === 2
  const k = Math.min(1, (h.t += dt) / (kite ? 0.37 : cost ? 0.42 : 0.28))
  const lift = Math.sin(Math.PI * k)
  p.frame = k < 0.22 ? 'T0' : k < 0.72 ? 'T2' : 'T3'
  if (cost) p.inv = Math.max(p.inv, 0.21)
  const offset = kite ? 22 + Math.sin(2 * k * Math.PI) * 36 : 22 - 50 * k
  e.x = clamp(p.x + dir * offset, w.cam.x + 3, w.cam.x + VW - 3)
  e.y = p.y
  e.z = lift * (kite ? 37 : cost ? 68 : 45) + (kite ? k * 19 : 0)
  if (k < 1) return
  const face = kite ? dir : -dir
  const color = twin ? SPELL_GOLD : kite ? PINK : GOLD
  p.dir = face
  p.st = 'atk'
  p.t = 0
  p.atk = { kind: 'throw', pose: ['T3', 'T3', 'T3'], start: 0, active: 1, rec: 14, lunge: 0 }
  p.frame = 'T3'
  p.grab = null
  p.swung = p.whooshed = true
  p.hitSet = new Set([e])
  p.chargeArm = false
  p.inv = Math.max(p.inv, 0.2)
  e.st = 'hurt'
  e.t = 0
  const x = e.x,
    y = e.y
  w.run.count(kind)
  w.hit(e, {
    kind: 'throw',
    spent: !!cost,
    dir: face,
    dmg: twin ? 68 : cost ? 39 : 28,
    drop: !kite,
    breaks: true,
    launch: kite ? [440, 286] : [32, cost ? 328 : 255],
    hs: cost ? 10 : 8,
    spark: color,
    noHooks: true,
  })
  if (e.st === 'air')
    e.fly = { by: 'throw', hits: new Set([e]), power: twin ? 63 : cost ? 39 : 23, owner: 'p' }
  const r = twin ? 122 : cost ? 84 : 56
  w.shake = Math.max(w.shake, cost ? 8 : 5)
  w.kick(face, 4, 9)
  w.sfx(kite ? 'janggu' : 'heft')
  w.addFx({ type: kite ? 'silk' : 'fault', x, y, z: kite ? 32 : 0, r, dir: face, life: 0.47, color })
  for (const o of w.enemies) {
    if (
      e === o ||
      !w.targetable(o) ||
      o.st === 'grabbed' ||
      !w.inBox(o, x - r, x + r, y, cost ? 34 : 20, 0, kite ? 84 : 49)
    )
      continue
    const sign = Math.sign(o.x - x) || face
    w.hit(o, {
      kind: cost ? 'special' : 'throw',
      proc: true,
      juice: true,
      combo: true,
      spent: true,
      breaks: true,
      dir: kite ? face : sign,
      dmg: twin ? 63 : cost ? 35 : 17,
      launch: kite ? [293, 256] : [141, 217],
      hs: 4,
      spark: color,
      color,
    })
  }
}

// A silk circle gathers the outer lanes before batting across them.
// The wrestler catches low bodies. A second stock opens two further
// ridges outwards, stronger at the centre than at the edge.
export function startRite(w, p) {
  const silk = p.moves.special === 'circle'
  p.rite = { silk, step: 0, dir: p.dir }
  w.sfx(silk ? 'janggu' : 'heft')
  const ch = CHARACTERS[w.run.char]
  const name = p.twin ? ch.greatName : ch.spellName
  w.pop(p.x, p.y - 78, name, p.twin ? SPELL_GOLD : silk ? PINK : GOLD)
  w.run.count(p.moves.special)
}

export function riteStep(w, p) {
  const a = p.rite,
    { silk, dir } = a
  const twin = p.twin
  const i = a.step
  const n = silk ? (twin ? 4 : 3) : twin ? 3 : 1
  const t = p.t
  const unit = silk ? 0.148 : 0.185
  const color = twin ? SPELL_GOLD : silk ? PINK : GOLD
  const wind = silk ? 0.09 : 0.18
  p.vx = 0
  if (silk) {
    const index = Math.floor(t * 24) % 8
    p.frame = ['B4', 'K14', 'K15', 'R1', 'B5', 'K14', 'K15', 'R1'][index]
    p.dir = dir * (index < 4 ? 1 : -1)
  } else {
    p.frame = t < 0.12 ? 'K12' : t < 0.18 ? 'K13' : t < 0.41 ? 'K10' : 'B7'
    p.z = t < 0.18 ? Math.sin((Math.PI * t) / 0.18) * 12 : 0
  }
  if (i < n && t >= wind + i * unit) {
    a.step++
    const last = i === n - 1
    const radius = silk ? (twin ? 122 : 88) : twin ? 84 + 35 * i : 83
    const depth = silk ? (twin ? 54 : 38) : twin ? 45 : 32
    const dmg = silk ? (last ? (twin ? 36 : 23) : twin ? 17 : 13) : twin ? [42, 21, 28][i] : 49
    w.sfx(silk ? 'janggu' : 'heft')
    w.addFx({
      type: silk ? 'silk' : 'fault',
      x: p.x,
      y: p.y,
      z: silk ? 23 + i * 8 : 0,
      r: radius,
      color: i % 2 ? color : silk ? PINK : GOLD,
      dir: p.dir,
      life: silk ? 0.32 : 0.44,
    })
    if (!silk) w.shake = Math.max(w.shake, last ? 8 : 5)
    for (const e of w.enemies) {
      if (
        !w.targetable(e) ||
        e.st === 'grabbed' ||
        !w.inBox(e, p.x - radius, p.x + radius, p.y, depth, 0, silk ? 101 : i ? 84 : 35)
      )
        continue
      const away = Math.sign(e.x - p.x) || dir
      const pull = silk && !last
      const launch = last
        ? silk
          ? [274, 265]
          : [178, 328]
        : pull
          ? [clamp(Math.abs(p.x - e.x) * 3, 22, 204), 171]
          : [53, 202]
      const info = {
        kind: 'special',
        dmg,
        proc: true,
        combo: true,
        breaks: true,
        dir: last && silk ? dir : pull ? -away : away,
        launch,
        hs: last ? 7 : 3,
        spark: color,
        color,
      }
      if (!w.hit(e, info)) continue
      if (!last && e.st === 'air' && !e.def.boss && !e.bounty && !e.dead) {
        // The moving ring safely carries its audience up to the last beat.
        e.fly = null
        e.vy = silk ? clamp((p.y - e.y) * 3, -100, 100) : 0
      }
      spellCharm(w, e, info, i === 0)
    }
  }
  if (t > wind + (n - 1) * unit + 0.23) {
    p.rite = null
    p.st = 'idle'
    p.dir = dir
    p.z = 0
    p.inv = Math.max(p.inv, w.b.has.has('iron_special') ? 2 : 0.3)
  }
}
