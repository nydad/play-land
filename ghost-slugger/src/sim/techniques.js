// The stick only branches a connected string. A miss keeps the ordinary
// swings. Except on a run or a powered follow-up, open with a jab.
import { WEAVES } from './weave.js'
import { RALLIES, prepareVault } from './rally.js'
import { clamp } from '../core/util.js'

export function streetMoves(base) {
  return {
    ...base,
    ...RALLIES,
    ...WEAVES,
    j1: {
      ...base.j1,
      branch: true,
      pose: ['B1', 'B2', 'B3'],
      sound: 'knuckle',
      smear: { a0: -0.13, a1: 0.09, r: 33, th: 2, z: 47 },
      lunge: 81,
    },
    j2: {
      ...base.j2,
      branch: true,
      pose: ['B3', 'B5', 'B6'],
      sound: 'knock',
      smear: { a0: -1.25, a1: 0.38, r: 34, th: 3, z: 39 },
    },
    t3: {
      ...base.t3,
      branch: true,
      pose: ['B9', 'B11', 'B8'],
      sound: 'knuckle',
      hop: 11,
      smear: { a0: 0.55, a1: -0.5, r: 34, th: 3, z: 32 },
    },
    t4: { ...base.t4, pose: ['K0', 'K2', 'K3', 'K11'], sound: 'lift' },
    j3: {
      ...base.j3,
      pose: ['K13', 'K14', 'K15', 'B0'],
      sound: 'crack',
      smear: { a0: -0.65, a1: 0.4, r: 45, th: 5, z: 39, trail: 1 },
    },
    c1: { ...base.c1, pose: ['B4', 'B5', 'B7', 'B0'] },
    // the HOME RUN covers more of the lane than the string: it is the crowd answer
    c2: { ...base.c2, pose: ['K13', 'K14', 'K15', 'B7'], depth: 20, reach: 58 },
    comet: {
      ...base.c2,
      pose: ['K13', 'K14', 'K15', 'B7'],
      drive: 'comet',
      dmg: 55,
      hs: 11,
      smearColor: '#eb95ff',
    },
    doublecut: {
      ...base.c2,
      pose: ['K13', 'K14', 'K15', 'B7'],
      drive: 'doublecut',
      dmg: 24,
      hs: 6,
      homer: false,
      fin: false,
      launch: [35, 206],
      smearColor: '#c885ff',
    },
    slam: { ...base.slam, pose: ['K6', 'K7', 'K11', 'B0'], sound: 'pile' },
    pound: { ...base.pound, pose: ['K6', 'K7', 'K11'], sound: 'pile' },
    slide: { ...base.slide, pose: ['B9', 'K10', 'B15'], smear: { a0: 0.7, a1: -0.05, r: 29, th: 3, z: 13 } },
    knee: { ...base.knee, pose: ['B8', 'B10', 'B15'], sound: 'knuckle' },
    up: { ...base.up, rollUp: true, pose: ['K1', 'K2', 'K3', 'B0'], rise: true, sound: 'lift' },
    // Up: narrow, high, carries the target almost straight up. A guard
    // or an armoured tell can stop the launch. No air link in that case.
    lift: {
      pose: ['K0', 'K2', 'K3', 'B0'],
      start: 5,
      active: 5,
      rec: 17,
      dmg: 12,
      reach: 44,
      back: 7,
      depth: 13,
      launch: [43, 335],
      z1: 91,
      hs: 7,
      lunge: 74,
      rise: true,
      kind: 'bat',
      sound: 'lift',
      smear: { a0: 1.47, a1: -2.06, r: 34, th: 4, z: 43, trail: 1 },
      smearColor: '#68ffea',
    },
    chase: {
      pose: ['K4', 'K5', 'K6', 'B15'],
      start: 6,
      active: 5,
      rec: 14,
      dmg: 12,
      reach: 56,
      back: 10,
      depth: 17,
      launch: [21, 135],
      z1: 110,
      hs: 5,
      lunge: 118,
      hop: 44,
      airLink: true,
      chase: true,
      kind: 'air',
      sound: 'skyhit',
      smear: { a0: -0.82, a1: 0.28, r: 42, th: 4, z: 29 },
      smearColor: '#faffae',
    },
    spike: {
      pose: ['K6', 11, 'K7', 'B15'],
      start: 5,
      active: 5,
      rec: 17,
      dmg: 23,
      reach: 58,
      back: 12,
      depth: 18,
      launch: [115, 70],
      z1: 117,
      hs: 10,
      lunge: 38,
      airLink: true,
      spike: true,
      fin: true,
      kind: 'air',
      sound: 'pile',
      smear: { a0: -1.75, a1: 1.25, r: 43, th: 6, z: 24, trail: 1 },
      smearColor: '#ff964d',
    },
    // Down: a short sweep on each side with one contact per enemy. The
    // low arc slips under a flying foe, and sends enemies away from you.
    sweep: {
      pose: ['K8', 'K10', 'K11', 'B0'],
      start: 5,
      active: 8,
      rec: 18,
      dmg: 15,
      reach: 48,
      back: 48,
      depth: 18,
      launch: [207, 146],
      z1: 24,
      hs: 5,
      lunge: 34,
      kind: 'bat',
      sweep: true,
      sound: 'sweep',
      smear: { trail: -1 },
    },
  }
}

// The ball return and a shot batted back are the bat's work: a jab or a kick that would meet either
// one swings level instead, with the timing, the reach and the string of the move it stands in for.
const FISTS = new Set(['B2', 'B11'])
const PLATE = {
  pose: ['K13', 'K14', 'K15'],
  sound: 'knock',
  smear: { a0: -0.65, a1: 0.4, r: 45, th: 4, z: 39 },
  hop: 0,
}
export const plateSwing = (a) => (FISTS.has(a.pose?.[1]) ? { ...a, ...PLATE } : a)
// The thick end of the bat on a contact frame, from the feet: [ahead, up]. All four batters' sheets
// share the layout.
const LEVEL = [52, 42]
const BARREL = {
  K14: LEVEL,
  B5: [48, 51],
  K2: [42, 75],
  K5: [49, 36],
  K10: [40, 9],
  K11: [42, 11],
  R5: [40, 72],
  R6: LEVEL,
  R7: [22, 8],
  W1: [42, 68],
  W3: [52, 35],
  W5: LEVEL,
  W7: [42, 7],
  11: [35, 8],
}
export const barrel = (p) => BARREL[p.frame] ?? LEVEL
// A knee, a kick or a back-swing already under way when the ball or a shot reaches it: the bat comes
// round to it all the same, for the contact and its freeze. The next step goes on with the move.
export function bringBat(p) {
  if (p.st === 'atk' && typeof p.frame === 'string' && !BARREL[p.frame] && !p.atk.sweep) p.frame = 'K14'
}
// Will this swing's live frames meet an enemy shot that can be batted back? (player.js reflectShots)
export function meetsShot(w, p, a) {
  if (!a.reach) return false
  const as = w.b.atkSpeed * 60,
    mid = p.x + (p.dir * (a.reach - a.back)) / 2 + 6 * p.dir,
    span = (a.reach + a.back) / 2 + 14
  return w.shots.some((s) => {
    if (s.owner === 'p' || s.gone || !s.reflect) return false
    for (let f = a.start; f <= a.start + a.active; f++) {
      const t = f / as
      const z = (s.z || 0) + (s.vz || 0) * t - ((s.grav || 0) * t * t) / 2
      const near = Math.abs(s.x + s.vx * t - mid) <= span && Math.abs(z - 34) <= 40
      const lane = Math.abs(s.y + (s.vy || 0) * t - p.y) <= 14 || (s.petal && Math.abs(s.gap - p.y) <= 6)
      if (near && lane) return true
    }
    return false
  })
}

// Resolve the previous target before replacing hitSet. Dead bodies can
// finish the arc, but cannot yield a second KO, score, loot or spirit.
export function followable(p) {
  if (!p.hitSet?.size) return false
  for (const e of p.hitSet) {
    if (canCarry(p, e)) return true
  }
  return false
}
function canCarry(p, e) {
  const dx = (e.x - p.x) * p.dir
  return (
    !e.gone &&
    e.st === 'air' &&
    !e.def.boss &&
    !e.bounty &&
    !e.fly?.pitching &&
    !e.fly?.catcher &&
    (e.z > 0 || e.vz > 0) &&
    dx >= -10 &&
    dx <= 73 &&
    Math.abs(e.y - p.y) <= 18
  )
}

export function branch(p, next) {
  if (!p.atk?.branch || ![...p.hitSet].some((e) => e.def)) return next
  if (p.aimY) return p.aimY < 0 ? 'lift' : 'sweep'
  if (p.aimX === -p.dir && !p.atk.hook) return 'hook'
  if (p.aimX === p.dir && p.atk.next !== 'j2') return p.armor ? 'shoulder' : 'flying'
  return next
}

export function takeOff(w, p, a) {
  p.links = null
  p.bounceAt = null
  p.arc = null
  if (a.vault) prepareVault(w, p)
  if (!a.airLink) return
  p.links = new Set([...p.hitSet].filter((e) => canCarry(p, e)))
  const [foe] = p.links
  if (foe) p.y += clamp(foe.y - p.y, -4, 4)
  p.linkZ = p.z
  p.vz = 0
  // (the swing itself has its whoosh, player.js)
  if (a.chase) w.sfx('jump')
}

// A short suspended beat at the apex gives the third press time to land.
// The spike takes its height from the exact frame that cancelled the leap.
export function attackHeight(p, a, f) {
  if (a.chase) {
    const u = Math.min(1, f / (a.start + a.active + a.rec))
    p.z = a.hop * 4 * u * (1 - u)
  } else if (a.volley || (a.line && a.airLink)) {
    const u = clamp(f / (a.start + a.active + a.rec), 0, 1)
    p.z = (1 - u) * p.linkZ + 4 * u * (1 - u) * (a.volley ? 29 : 14)
  } else if (a.spike) {
    const u = clamp((f - a.start + 1) / a.active, 0, 1)
    p.z = p.linkZ * (1 - u * u)
  } else if (a.hop) p.z = f < a.start + a.active ? Math.sin((f / (a.start + a.active)) * Math.PI) * a.hop : 0
}

export function batKO(w, p, e, a) {
  if (!p.links?.has(e) || !canCarry(p, e)) return false
  e.vx = p.dir * a.launch[0]
  e.vz = a.spike ? -400 : 99
  e.t = 0
  w.hitstop = Math.max(w.hitstop, a.spike ? 6 : 3)
  w.addFx({
    type: 'spark',
    x: e.x,
    y: e.y,
    z: e.z + 23,
    life: 0.15,
    color: a.smearColor,
    size: 12,
    dir: p.dir,
  })
  w.sfx(a.sound)
  return true
}

export function spikeFloor(w, p) {
  if (!p.hitSet.size) return
  const x = p.x + p.dir * 26
  for (const e of w.enemies) {
    if (
      e.ally ||
      p.hitSet.has(e) ||
      !w.targetable(e) ||
      e.st === 'down' ||
      !w.inBox(e, x - 48, x + 48, p.y, 19, 0, 19)
    )
      continue
    w.hit(e, {
      dmg: 9,
      kind: 'air',
      proc: true,
      combo: true,
      juice: true,
      drop: true,
      dir: Math.sign(e.x - x) || p.dir,
      launch: [142, 176],
      hs: 3,
      spark: '#ffb143',
    })
  }
  w.addFx({ type: 'ring', x, y: p.y, z: 3, life: 0.28, color: '#ff964d', r: 56, flat: true })
}
