// The doors out of a standing string. All of these moves need a contact
// first; walking into the opening swing never spends a direction.
import { clamp } from '../core/util.js'

const push = {
  rush: true,
  start: 7,
  active: 6,
  rec: 19,
  dmg: 18,
  reach: 42,
  back: 7,
  depth: 12,
  launch: [344, 159],
  hs: 8,
  lunge: 198,
  breaks: true,
  fin: true,
  lock: true,
  kind: 'bat',
  sound: 'rushhit',
  smearColor: '#ffbe51',
  smear: { a0: 0.63, a1: -0.5, r: 36, th: 4, z: 37, trail: 2 },
}
const line = {
  start: 5,
  active: 6,
  rec: 17,
  dmg: 20,
  reach: 65,
  back: 14,
  depth: 18,
  launch: [484, 94],
  hs: 9,
  lunge: 32,
  fin: true,
  lock: true,
  line: true,
  kind: 'air',
  sound: 'liner',
  smearColor: '#6afaff',
  smear: { a0: -0.25, a1: 0.12, r: 49, th: 6, z: 30, trail: 2 },
  z1: 116,
}
export const RALLIES = {
  // Wind from behind to the front. The slow catch brings every
  // unarmoured target into the same lane for the player's next input.
  hook: {
    pose: ['R0', 'R1', 'R0', 'B0'],
    start: 6,
    active: 6,
    rec: 16,
    dmg: 8,
    reach: 60,
    back: 47,
    depth: 23,
    kb: 8,
    stun: 0.42,
    hs: 5,
    lunge: 0,
    kind: 'bat',
    lock: true,
    hook: true,
    branch: true,
    next: 'j3',
    sound: 'hook',
    smear: { a0: -2.97, a1: 0.15, r: 48, th: 3, z: 30, trail: 1 },
    smearColor: '#74fdd7',
    title: '뒤걸이',
  },
  shoulder: { ...push, pose: ['R1', 'R2', 'R2', 'B0'], title: '어깨치기' },
  flying: {
    ...push,
    pose: ['R2', 'R3', 'K6', 'B0'],
    hop: 20,
    start: 5,
    dmg: 16,
    lunge: 241,
    reach: 50,
    launch: [280, 232],
    smearColor: '#84faff',
    title: '날아차기',
  },
  // Cross over a confirmed target. The landing point is picked once, so
  // a sidestep still beats it. With no space behind, kick off the wall.
  vault: {
    pose: ['R0', 'R3', 'K11', 'B0'],
    vault: true,
    rise: true,
    lock: true,
    start: 14,
    active: 5,
    rec: 16,
    dmg: 14,
    reach: 49,
    back: 17,
    depth: 16,
    launch: [35, 336],
    z1: 84,
    hs: 6,
    lunge: 0,
    kind: 'air',
    sound: 'rushhit',
    smear: { a0: -0.6, a1: 0.42, r: 44, th: 4, z: 16 },
    smearColor: '#abff75',
    title: '넘어차기',
  },
  // One extra bat at the apex. The second press must choose a finish.
  volley: {
    pose: ['R4', 'R5', 'R4', 'B15'],
    start: 4,
    active: 5,
    rec: 17,
    dmg: 10,
    reach: 62,
    back: 14,
    depth: 18,
    launch: [14, 207],
    hs: 5,
    lunge: 49,
    airLink: true,
    volley: true,
    z1: 122,
    kind: 'air',
    sound: 'volley',
    smear: { a0: 1.26, a1: -1.38, r: 38, th: 3, z: 31, trail: 1 },
    smearColor: '#b398ff',
    title: '공중 연타',
  },
  liner: { ...line, pose: ['R4', 'R6', 'K6', 'B15'], airLink: true, title: '직선타' },
  bound: {
    pose: ['R4', 'R7', 'K11', 'B0'],
    start: 5,
    active: 6,
    rec: 23,
    dmg: 13,
    reach: 59,
    back: 14,
    depth: 18,
    launch: [22, 50],
    hs: 7,
    lunge: 26,
    z1: 125,
    airLink: true,
    spike: true,
    bound: true,
    fin: true,
    kind: 'air',
    sound: 'pile',
    smear: { a0: -1.58, a1: 1.53, r: 45, th: 5, z: 25, trail: 1 },
    smearColor: '#ffd04a',
    title: '땅볼',
  },
  // Hit the ball off its first bounce. Different timing, sound, shapes
  // and trajectory to a regular bat. Can clip other standing enemies.
  fungoDrive: {
    ...line,
    pose: ['R0', 'K14', 'K15', 'B0'],
    start: 4,
    reach: 60,
    launch: [520, 255],
    lunge: 122,
    dmg: 27,
    hs: 11,
    smearColor: '#ffb137',
    smear: { a0: 0.89, a1: -0.92, r: 50, th: 6, z: 29, trail: 2 },
    title: '끝내기',
  },
  scissor: {
    ...line,
    pose: ['R2', 'R3', 'R5', 'B15'],
    hop: 27,
    start: 3,
    reach: 59,
    launch: [370, 270],
    lunge: 204,
    dmg: 24,
    hs: 9,
    smearColor: '#a5f4ff',
    title: '가위차기',
  },
}

export function contact(p) {
  for (const e of p.hitSet || []) if (e.def && !e.gone && !e.dead && !e.ally) return e
}
export function prepareVault(w, p) {
  const e = contact(p)
  const dir = Math.sign(e.x - p.x) || p.dir
  const x = clamp(e.x + dir * 25, w.left, w.right)
  const cross = (x - e.x) * dir >= 11
  p.arc = { x: p.x, y: p.y, dir, to: cross ? x : clamp(e.x - dir * 34, w.left, w.right), lane: e.y, cross }
  p.dir = dir
  p.vz = 0
  w.sfx('jump')
}
export function vaultStep(w, p, f) {
  const a = p.arc
  const u = clamp(f / 14, 0, 1)
  const h = clamp(f / 19, 0, 1)
  p.vx = 0
  p.z = 4 * 58 * h * (1 - h)
  p.x = a.x + (a.to - a.x) * u
  p.y = clamp(a.y + (a.lane - a.y) * u, ...w.floor)
  if (f >= 10) p.dir = a.cross ? -a.dir : a.dir
  if (f >= 3 && f < 14) p.frame = f < 9 ? 'R4' : 'R5'
  if (f >= 5 && f <= 11) p.inv = Math.max(p.inv, 0.055)
}

// A rebound creates a short, visible timing window at the real contact
// with the ground. Releasing ATTACK, then hitting during the gold ring,
// matters. An attack buffered in the preceding hit-stop does not count.
export function groundBounce(w, e) {
  if (!e.fly?.bound) return false
  e.fly.bound = false
  e.fly.floor = true
  e.vz = 237
  e.vx *= 0.45
  e.landT = 0.05
  w.sfx('bounce')
  w.addFx({ type: 'ring', x: e.x, y: e.y, z: 2, r: 34, flat: true, color: '#ffdd4d', life: 0.27 })
  if (!e.dead && w.player.atk?.bound && w.player.hitSet?.has(e)) w.player.bounceAt ??= w.time
  return true
}

export function resolveAir(p, a) {
  if (a.rise) return 'chase'
  if (p.aimY < 0 && !a.volley) return 'volley'
  if (p.aimY > 0) return 'bound'
  if (p.aimX === p.dir) return 'liner'
  return 'spike'
}

// Only a fresh input in recovery plays the accent. A mash in hit stop
// still links reliably, without the bonus chip or crown on the bat.
export function onBeat(p, f) {
  const a = p.atk
  return (
    p.st === 'atk' &&
    !!(a?.branch || a?.rise || a?.chase || a?.volley) &&
    f >= a.start + a.active &&
    f < a.start + a.active + 7 &&
    !!contact(p)
  )
}

export function rallyContact(w, p, e, a) {
  if (a.hook && e.st === 'hurt' && !e.bounty && !e.def.boss) {
    const limit = e.def.heavy ? 20 : 65
    const n = p.hitSet.size,
      offset = [-5, 6, 0, -9, 9][n % 5]
    e.reel = {
      x: e.x + clamp(p.x + p.dir * (e.def.heavy ? 35 : 28 + 10 * (n % 3)) - e.x, -limit, limit),
      y: clamp(p.y + offset, ...w.floor),
    }
  }
  if (
    a.bound &&
    e.st === 'air' &&
    e.fly &&
    !e.dead &&
    !e.bounty &&
    !e.def.boss &&
    e.juggle < 5 + w.b.juggleCap
  )
    e.fly.bound = true
  if (a.line && e.fly && !e.fly.aimed && e.st === 'air') {
    e.vz = a.airLink ? -52 : e.vz
    // The slugger can turn a high ball into a low, crowd-clearing drive.
    // Pick one *forward* lane at contact, no homing after the ball leaves.
    let mark
    let dx = 320
    for (const o of w.enemies) {
      const d = (o.x - e.x) * p.dir
      if (d < 22 || d >= dx || !w.targetable(o) || o.ally || o.st === 'air') continue
      dx = d
      mark = o
    }
    if (mark) e.vy = clamp(((mark.y - e.y) * Math.abs(e.vx)) / dx, -140, 140)
  }
  if (p.hitSet.size) return
  if (a.relay) {
    if (p.relayFrame !== p.swingFrame) {
      w.run.count('runHits')
      p.relayFrame = p.swingFrame
    }
    p.call = { title: a.title, gold: true, t: w.time }
    return
  }
  if (a.title)
    w.run.count(
      a.hook
        ? 'hooks'
        : a.vault
          ? 'vaults'
          : a.volley
            ? 'volleys'
            : a.bound
              ? 'bounds'
              : a.line
                ? a.airLink
                  ? 'liners'
                  : 'rebats'
                : 'rushes'
    )
  if (p.accent && !(a.rehit && p.pass > 0)) {
    w.spirit(3)
    w.run.count('accents')
    w.sfx('accent')
    w.addFx({ type: 'ring', x: e.x, y: e.y, z: e.z + 31, r: 31, color: '#ffde55', life: 0.25 })
  }
  if (a.title || p.accent) p.call = { title: a.title || '장단', gold: p.accent, t: w.time }
}
