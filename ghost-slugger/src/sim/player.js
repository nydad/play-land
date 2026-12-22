import {
  TROUPE,
  ownSwing,
  downbeat,
  clinchTarget,
  startHold,
  throwStep,
  startRite,
  riteStep,
} from './troupe.js'
import { SP_UNIT, SPELL_GOLD } from '../data/spirit.js'
// The slugger. Frame counts are at 60 fps; attack speed scales them.
import { confirmHit, dodgeEdge, beginWeave, canWeave, prepareWeave, weaveStep, weaveHit } from './weave.js'
import {
  streetMoves,
  followable,
  takeOff,
  branch,
  attackHeight,
  batKO,
  spikeFloor,
  plateSwing,
  meetsShot,
  barrel,
  bringBat,
} from './techniques.js'
import { contact, resolveAir, vaultStep, onBeat, rallyContact } from './rally.js'
import { focusBat, releaseDrive, launchDrive } from './drive.js'
import { ballInput, hitBack, feedBall, atPlate } from './ball.js'
import { batReturn } from './backstop.js'
import { batBrass } from './folk.js'
import { batPlay } from './breakthrough.js'
import { batPassage } from './procession.js'
import { batDevice } from './devices.js'
import { startFall } from './knockdown.js'
import { clamp, approach, bodyW, VW } from '../core/util.js'
import { cutKite } from './daljip.js'
import { spearTip, counterOpen, setCounter, COUNTER_SET, COUNTER_TELL, COUNTER_LATE } from './marks.js'
import { batGrow } from './loaded.js'
import { onBase, runningAttack, followThrough } from './hit-run.js'
import { blankFrame } from '../core/input.js'
import { CHARACTERS } from '../data/characters.js'
import { STAGE_POWER } from '../data/enemies.js'
import { GRAV, DT } from './world.js'
import * as procs from './procs.js'
import { FUNGO, HEAVE, TOSS } from '../data/item-swings.js'
import { tryItem, release, batItems, dropHeld } from './items.js'
import { sweepShot } from './yagwang.js'
import { felt, cleats, mittBeat, corked, corkPop, cleanRoll, edgeOut, BLADE } from './treasures.js'

// pose: [startup, active, recovery] frame indices on the character sheet
export const sweetAtRelease = (p, b, lead = 0) => p.chargeLvl === 2 && p.sweetT + lead < 0.16 * b.sweetWin

export const ATTACKS = {
  ...TROUPE,
  j1: {
    pose: [4, 6, 5], // wind-up, bat on the target line, pull back into j2's wind-up
    start: 4,
    active: 4,
    rec: 9,
    dmg: 10,
    reach: 43,
    back: 6,
    depth: 11,
    kb: 60,
    stun: 0.34,
    hs: 4,
    lunge: 50,
    next: 'j2',
    kind: 'bat',
    smear: { a0: -1.9, a1: 0.3, r: 24, th: 3, z: 40 },
  },
  j2: {
    pose: [5, 7, 7],
    start: 4,
    active: 4,
    rec: 10,
    dmg: 11,
    reach: 41,
    back: 6,
    depth: 11,
    kb: 70,
    stun: 0.36,
    hs: 5,
    lunge: 55,
    next: 'j3',
    kind: 'bat',
    smear: { a0: 0.8, a1: -1.3, r: 24, th: 3, z: 36 },
  },
  j3: {
    pose: [8, 6, 7],
    start: 8,
    active: 5,
    rec: 17,
    dmg: 20,
    reach: 46,
    back: 8,
    depth: 13,
    launch: [240, 210],
    hs: 10,
    lunge: 90,
    fin: true,
    kind: 'bat',
    smear: { a0: 1.3, a1: -1.5, r: 32, th: 5, z: 34 },
  },
  up: {
    pose: [12, 9, 9],
    start: 3,
    active: 6,
    rec: 15,
    dmg: 13,
    reach: 36,
    back: 6,
    depth: 12,
    launch: [40, 340],
    hs: 7,
    lunge: 60,
    kind: 'bat',
    z1: 90,
    smear: { a0: 1.5, a1: -1.9, r: 26, th: 4, z: 48 },
  },
  c1: {
    pose: [4, 6, 7],
    start: 2,
    active: 5,
    rec: 14,
    dmg: 26,
    reach: 48,
    back: 8,
    depth: 14,
    launch: [380, 170],
    hs: 10,
    lunge: 60,
    fin: true,
    kind: 'charge',
    breaks: true,
    smear: { a0: -0.5, a1: 0.6, r: 40, th: 6, z: 34, trail: 1 },
  },
  c2: {
    // the HOME RUN follows through: the bat rises past the shoulder in the second half of recovery
    pose: [4, 6, 7, 9],
    start: 2,
    active: 6,
    rec: 18,
    dmg: 46,
    reach: 54,
    back: 10,
    depth: 15,
    launch: [580, 230],
    hs: 13,
    lunge: 80,
    fin: true,
    kind: 'charge',
    breaks: true,
    homer: true,
    smear: { a0: -0.5, a1: 0.6, r: 48, th: 6, z: 34, trail: 2 },
  },
}
// TAEJIN swaps the third hit for two lighter ones: a thrust, then a rising golf swing.
ATTACKS.t3 = {
  pose: [5, 6, 6],
  start: 3,
  active: 4,
  rec: 9,
  dmg: 10,
  reach: 46,
  back: 4,
  depth: 11,
  kb: 50,
  stun: 0.36,
  hs: 4,
  lunge: 70,
  next: 't4',
  kind: 'bat',
  smear: { a0: -0.15, a1: 0.15, r: 34, th: 3, z: 36 },
}
ATTACKS.t4 = {
  pose: [4, 8, 9],
  start: 6,
  active: 5,
  rec: 15,
  dmg: 18,
  reach: 44,
  back: 8,
  depth: 13,
  launch: [200, 250],
  hs: 9,
  lunge: 80,
  fin: true,
  kind: 'bat',
  smear: { a0: 1.4, a1: -1.6, r: 30, th: 5, z: 32 },
}
// ATTACK next to a body on the floor: bat into the ground. Once per knockdown.
ATTACKS.pound = {
  // overhead (9), then the dive-smash frame planted on the floor: its bat lands in front (frame 8
  // has the bat on the floor behind her)
  pose: [9, 11, 8],
  start: 5,
  active: 3,
  rec: 14,
  dmg: 9,
  reach: 32,
  back: 4,
  depth: 10,
  z1: 20,
  kb: 0,
  hs: 5,
  lunge: 30,
  kind: 'bat',
  otg: true,
}
// RUN + ATTACK: a head-first slide. Two passes through the hitbox; the last one knocks down.
ATTACKS.slide = {
  pose: [12, 12, 8],
  start: 3,
  active: 16,
  rec: 13,
  dmg: 9,
  rehit: 8,
  reach: 30,
  back: 6,
  depth: 12,
  z1: 34,
  kb: 40,
  stun: 0.4,
  launch: null,
  lastLaunch: [180, 200],
  hs: 3,
  lunge: 250,
  kind: 'bat',
  slide: true,
}
// DANBI's POUND: the bat goes up over her head, then into the floor. Every body lying in reach
// bounces back up into her string.
ATTACKS.slam = {
  pose: [15, 11, 8],
  start: 8,
  active: 3,
  rec: 16,
  dmg: 15,
  reach: 44,
  back: 12,
  depth: 14,
  z1: 20,
  kb: 0,
  hs: 8,
  lunge: 26,
  kind: 'bat',
  otg: true,
  bounce: 290,
  slam: true,
  smear: { a0: -2.3, a1: 0.9, r: 30, th: 5, z: 44 },
}
// TAEJIN's RUN + ATTACK: a leap knees-first that goes through the line and pops the last one up
ATTACKS.knee = {
  pose: [10, 10, 8],
  start: 3,
  active: 15,
  rec: 12,
  dmg: 12,
  reach: 30,
  back: 8,
  depth: 12,
  z1: 70,
  kb: 40,
  stun: 0.4,
  launch: [160, 250],
  hs: 6,
  lunge: 330,
  hop: 22,
  kind: 'air',
  knee: true,
  smear: { trail: -1 }, // no bat arc: after-images instead
}
// TAEJIN's first air ATTACK: a rising swing that holds him up; the second press is the dive. The bat
// meets the ghost under him (11), comes up level (K5) and finishes high (K2).
ATTACKS.airswing = {
  pose: [10, 11, 'K2'],
  rise: 'K5',
  start: 3,
  active: 5,
  rec: 10,
  dmg: 11,
  reach: 40,
  back: 6,
  depth: 13,
  launch: [90, 240],
  hs: 5,
  kind: 'air',
  smear: { a0: 1.5, a1: -0.2, r: 32, th: 4, z: 26 },
}
ATTACKS.fungo = FUNGO
ATTACKS.heave = HEAVE
ATTACKS.toss = TOSS
const STREET_MOVES = streetMoves(ATTACKS)
// The COUNTER flash on this foe (view/world.js): a set tap begun now, swung its way. The opening
// swing and the foe it would step onto are hers; the rule is marks.js counterOpen.
const OPENING = {}
export function counterFlash(w, e) {
  const p = w.player,
    a = (OPENING[p.sheet] ??= ownSwing(p, 'j1', STREET_MOVES.j1))
  return counterOpen(w, e, a, aimTarget(w, p, a, Math.sign(e.x - p.x) || p.dir))
}
// Whether that tap would come from a set stance: still for COUNTER_SET by the next frame, when the
// tap is read (updatePlayer keeps stillSince the same way). The full star needs it, a hollow one
// says she is moving.
export function counterSet(w) {
  const p = w.player
  const still = (STANCE.has(p.st) && !(p.st === 'walk' && p.vx)) || p.parryBack
  return still && p.stillSince != null && w.time + DT - p.stillSince >= COUNTER_SET
}
// The star on this foe (view/world.js): 'full', or 'late' for the white last of it, when a set tap
// begun now counters; 'hollow' when only her stance is missing; null for none. A COUNTER already
// swung stays full until the bat lands (the rule street.js hit reads). In the air a tap is an air
// swing, which the star does not read, so there is none.
export function counterStar(w, e) {
  const p = w.player,
    a = p.atk,
    open = counterFlash(w, e)
  if (
    p.st === 'atk' &&
    a &&
    (a.kind === 'bat' || a.kind === 'air' || a.kind === 'charge') &&
    !p.hitSet.has(e) &&
    p.t * 60 * w.b.atkSpeed < a.start + a.active &&
    e.st === 'tell' &&
    e.tell >= COUNTER_TELL &&
    (e.x - p.x) * p.dir > 0 &&
    e.dir !== p.dir &&
    setCounter(p, w.time, e.tell - e.t)
  ) {
    if (open > COUNTER_LATE) return 'full'
    // past a fresh tap's window: on while what is left of this swing still lands before the blow
    // (counterOpen's steps from the frame she is on: she moves before the street, so frame j meets
    // the wind-up j - 1 enemy frames on; a pike's spear tip meets the bat further out)
    const as = w.b.atkSpeed,
      end = a.start + a.active,
      edt = w.edt ?? 1 / 60,
      f = p.t * 60 * as
    let gap = (e.x - p.x) * p.dir - (e.kind === 'pike' ? 50 : bodyW(e))
    for (let j = 1; f + j * as < end && e.tell - e.t - (j - 1) * edt > 1e-4; j++) {
      if (f + j * as >= a.start && gap <= a.reach && Math.abs(e.y - p.y) <= a.depth) return 'late'
      gap -= (a.lunge * (1 - (f + j * as) / end)) / 60
    }
    return open ? 'late' : null
  }
  if (!open || p.z > 0) return null
  return !counterSet(w) ? 'hollow' : open <= COUNTER_LATE ? 'late' : 'full'
}
const SPEED = 92,
  SPEED_Y = 58,
  RUN = 1.85 // run speed over walk speed

export function makePlayer(w, target = {}) {
  const run = w.run,
    b = w.b
  const ch = CHARACTERS[run.char]
  const p = Object.assign(target, {
    x: w.arena ? w.left + 40 : 70,
    y: (w.floor[0] + w.floor[1]) / 2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    dir: 1,
    st: 'idle',
    t: 0,
    hp: Math.min(run.hp ?? b.maxHp, b.maxHp),
    sp: run.sp ?? 0,
    shield: b.has.has('bell') ? 1 : 0,
    inv: 1,
    dodges: b.dodges,
    dodgeCd: 0,
    poise: 0,
    poiseT: 0,
    sheet: ch.sheet,
    moves: ch.moves || {},
    armor: !!ch.armor,
    dodgeChain: !!ch.dodgeChain,
    throwBase: ch.throwRow * 4,
    frame: 0,
    walk: 0,
    buf: { a: -9, b: -9, c: -9, d: -9 },
    inp: blankFrame(),
    atk: null,
    hitSet: null,
    chargeArm: false,
    charge: 0,
    guardianCd: 0,
    ironCd: 0,
    grabT: 0,
    perfectWin: 0.14,
    critNext: false,
  })
  p.feed = (inp) => {
    // a second tap of the same direction within 0.25 s starts a run
    if (inp.x && !p.inp.x) {
      if (inp.x === p.tapDir && w.time - p.tapT < 0.25) p.runReq = inp.x
      p.tapDir = inp.x
      p.tapT = w.time
    }
    if (inp.x !== p.runReq) p.runReq = 0
    p.inp = inp
    if (w.belt) dodgeEdge(w, p, inp)
    if (w.belt?.orb) ballInput(w, p, inp)
    // Keep the intended direction through a hit stop, including a brief
    // touch on the stick which may have ended by the first cancel frame.
    if (inp.pa) {
      p.aimY = inp.y
      p.aimX = inp.x
      p.timed = w.belt && p.buf.a < 0 && onBeat(p, p.t * 60 * w.b.atkSpeed) ? p.swingFrame : null
    }
    for (const k of ['a', 'b', 'c', 'd'])
      if (inp['p' + k]) {
        p.buf[k] = w.time
        p.lastKey = k
      }
  }
  p.launch = (dir, kb, vz) => {
    if (p.grab) releaseGrab(w, p, false)
    dropHeld(w, p)
    // a hit turns you to face it: the knockback always reads as being driven back
    if (dir) p.dir = -Math.sign(dir)
    p.setup = p.weave = null
    p.st = 'knock'
    // struck from the first frame: the blow itself is held (sim World.hurt)
    p.frame = 13
    p.t = 0
    p.vx = dir * kb
    p.vz = vz
    p.z = Math.max(p.z, 1)
    p.atk = null
    p.grab = null
    p.poise = 0
  }
  p.stagger = (dir, kb) => {
    if (p.dying || p.st === 'dead' || p.st === 'out') return
    if (p.z > 0) p.vz = Math.min(p.vz, 0)
    if (dir && p.st !== 'grab') p.dir = -Math.sign(dir)
    p.setup = p.weave = null
    p.st = 'hurt'
    p.frame = 13
    p.t = 0
    p.vx = dir * kb
    p.atk = null
    p.grab && releaseGrab(w, p, false)
    p.poiseT = 1.4
  }
  return p
}

// a character's own version of a move, or the shared one
const mv = (p, id) => p.moves[id] ?? id
const wants = (w, p, k, win = 0.16) => {
  if (w.time - p.buf[k] <= win) {
    p.buf[k] = -9
    return true
  }
  return false
}

// A midair action can replace the jump state. It still owns the same height and
// vertical velocity until the feet meet the floor.
function descend(p, dt) {
  if (p.z <= 0) return
  p.vz -= GRAV * dt
  p.z = Math.max(0, p.z + p.vz * dt)
  if (!p.z) {
    p.vz = 0
    p.airUsed = p.airSwung = false
  }
}

export function updatePlayer(w, p, dt) {
  const b = w.b,
    inp = p.inp
  p.t += dt
  // standing set: no swing, roll or stagger (a parried swing leaves her set, street.js)
  if (p.st !== 'atk') p.parryBack = false
  if (STANCE.has(p.st) || p.parryBack) p.calmSince ??= w.time
  else p.calmSince = null
  // still: set and not stepping along the street (a step up or down the lanes is still). It reads
  // the last frame's step, so a swing pressed with the stick toward the foe is still a still one.
  if ((STANCE.has(p.st) && !(p.st === 'walk' && p.vx)) || p.parryBack) p.stillSince ??= w.time
  else p.stillSince = null
  p.inv = Math.max(0, p.inv - dt)
  p.guardianCd = Math.max(0, p.guardianCd - dt)
  p.ironCd = Math.max(0, p.ironCd - dt)
  if (p.ironUntil && w.time >= p.ironUntil) {
    p.shield = 0
    p.ironUntil = 0
  }
  if (p.poiseT > 0) {
    p.poiseT -= dt
    if (p.poiseT <= 0) p.poise = 0
  }
  if (p.dodges < b.dodges) {
    p.dodgeCd += dt
    if (p.dodgeCd >= b.dodgeRefill) {
      p.dodgeCd = 0
      p.dodges++
    }
  }
  if (p.st === 'dodge' || p.st === 'jump') p.webUntil = 0
  if (p.setup && (p.setup.until < w.time || w.phase !== 'fight' || !['atk', 'walk', 'idle'].includes(p.st)))
    p.setup = null
  if (p.weave && !['idle', 'walk', 'dodge'].includes(p.st)) p.weave = null
  const footing = p.webUntil > w.time ? 0.52 : p.baseRun > w.time ? 1.44 : onBase(w, p) ? 1.25 : 1
  const spd = SPEED * b.speed * footing
  const as = b.atkSpeed
  switch (p.st) {
    case 'idle':
    case 'walk': {
      // (the pose waits for a boss to reach the floor)
      if (w.phase === 'clear' && w.phaseT > 0.6 && !(w.lastBoss && w.slow > 0) && !inp.x && !inp.y) {
        p.frame = 15
        break
      }
      p.running =
        (!!p.runReq && inp.x === p.runReq) ||
        ((w.phase === 'go' || w.belt?.rushing) && (w.belt?.winding || w.phaseT > 0.2) && inp.x > 0)
      if (act(w, p)) break
      p.vx = inp.x * spd * (p.running ? RUN : 1)
      // Steering into or out of the foreground stays responsive during a run.
      p.vy =
        inp.y *
        SPEED_Y *
        b.speed *
        footing *
        ((w.room.path || w.room.pass) && w.phase === 'go' ? (w.belt?.winding ? 1.82 : 1.55) : 1)
      if (inp.x) p.dir = inp.x
      p.st = inp.x || inp.y ? 'walk' : 'idle'
      if (p.st === 'walk') p.walk += dt * 9 * b.speed * (p.running ? 1.7 : 1)
      p.frame = p.st === 'walk' ? [1, 2, 3, 2][Math.floor(p.walk) % 4] : 0
      if ((w.room.path || w.room.pass) && inp.y && !inp.x)
        p.frame =
          'Y' +
          ((p.sheet === 'hero' || p.sheet === 'sori' ? 0 : 8) +
            (inp.y > 0 ? 4 : 0) +
            (Math.floor(p.walk) % 4))
      if (
        p.running &&
        Math.floor(p.walk) !== Math.floor(p.walk - dt * 15 * b.speed) &&
        Math.floor(p.walk) % 2
      )
        w.addFx({ type: 'dust', x: p.x - p.dir * 6, y: p.y, life: 0.25 })
      if (inp.a && p.chargeArm) {
        p.st = 'charge'
        p.t = 0
        p.charge = 0
        p.chargeArm = false
        p.chargeLvl = 0
        p.focus = 0
        break
      }
      if (!inp.a) p.chargeArm = false
      tryGrab(w, p, dt)
      break
    }
    case 'atk': {
      const a = p.atk
      const f = p.t * 60 * as
      const end = a.start + a.active + a.rec
      // ATTACK still held through the toss: it was a CHARGE all along, and the ball stays in hand
      if (a.fungo && inp.a && f >= 8 && f < a.start) {
        p.st = 'charge'
        p.t = 0
        p.charge = f / 60
        p.chargeLvl = 0
        p.focus = 0
        p.chargeArm = false
        p.atk = null
        break
      }
      if (f < a.start + a.active) p.vx = p.dir * a.lunge * (1 - f / (a.start + a.active))
      else p.vx = approach(p.vx, 0, 600 * dt)
      // Keep walking into the next target during a normal string. Releasing
      // the direction plants the feet, holding back never reverses a swing.
      if (w.belt && a.kind === 'bat' && !a.rehit && !a.hop && !a.sweep && inp.x === p.dir && !a.otg) {
        const close = p.hitSet.size > 0
        p.vx = p.dir * Math.max(p.vx * p.dir, (f < a.start ? 58 : close ? 16 : 35) * footing)
      }
      attackHeight(p, a, f)
      if (a.vault) vaultStep(w, p, f)
      if (a.knee && f < a.start + a.active && Math.floor(p.t * 60) % 3 === 0)
        w.addFx({
          type: 'after',
          x: p.x,
          y: p.y,
          z: p.z,
          frame: w.belt ? w.run.char + '_brawl:10' : p.sheet + ':10',
          dir: p.dir,
          life: 0.16,
          color: '#5ef0ff',
        })
      // multi-pass moves (the slide) clear the hit list every `rehit` frames
      if (a.rehit && f >= a.start && f < a.start + a.active) {
        const pass = Math.floor((f - a.start) / a.rehit)
        if (pass !== p.pass) {
          if (a.volt && p.hitSet.size) w.sfx('zap')
          p.pass = pass
          p.hitSet.clear()
          if (a.slide) w.addFx({ type: 'dust', x: p.x, y: p.y, life: 0.3 })
        }
      }
      p.vy = 0
      if (a.weave) weaveStep(w, p, a, f, dt)
      // Walk through an empty landing while swinging, just as on a
      // horizontal street. GO starts a run, so the slide and flying
      // knee must also steer here. A hit keeps its combat footing.
      if (
        (w.room.path || w.room.pass) &&
        w.phase === 'go' &&
        inp.y === (w.room.path?.dir ?? w.room.pass.dir) &&
        ((a.kind === 'bat' && !a.slide) || (w.room.path && (a.slide || a.knee))) &&
        !p.hitSet.size &&
        !a.rise &&
        !a.otg &&
        !a.sweep &&
        !a.rush
      ) {
        p.vy = inp.y * SPEED_Y * b.speed * footing
        if (!inp.x) p.vx = 0
      }
      // the whoosh leads the contact by two frames so the hit lands on its own beat
      if (!p.whooshed && f >= a.start - 2) {
        p.whooshed = true
        w.sfx(a.fin || a.kind === 'charge' ? 'bigswing' : 'swing')
      }
      if (f < a.start) {
        if (!a.vault || f < 3) p.frame = a.rise && !a.vault && !a.weave && f >= a.start - 2 ? 'K1' : a.pose[0]
      } else if (f < a.start + a.active) {
        p.frame = a.spin && f < a.start + 5 ? 'R1' : a.sweep && f < a.start + 3 ? 'K9' : a.pose[1]
        if (a.drive === 'ram') p.inv = Math.max(p.inv, 0.06)
        if (!p.swung) {
          p.swung = true
          if (a.kind === 'item') release(w, p, a)
          if (a.drive) launchDrive(w, p, a)
          if (a.sweep)
            w.addFx({
              type: 'sweep',
              x: p.x,
              y: p.y,
              dir: p.dir,
              life: 0.24,
              color: p.armor ? '#ffb643' : '#56f6ff',
            })
          const sm = a.heave ? { trail: -1 } : a.smear || { a0: -1.6, a1: 1.0, r: 24, th: 3, z: 34 }
          for (let i = 0; i <= (sm.trail || 0); i++)
            w.addFx({
              type: 'smear',
              x: p.x - p.dir * i * 5,
              y: p.y,
              dir: p.dir,
              life: 0.12 + i * 0.03,
              delay: i * 0.03,
              ...sm,
              z: sm.z + (a.airLink || a.hop ? p.z : 0),
              fade: i ? 0.5 : 1,
              color: a.smearColor || (a.kind === 'charge' ? '#ffcf3f' : '#ffffff'),
            })
        }
        strike(w, p, a)
        if ((a.slam || (a.otg && b.has.has('spikes'))) && !p.slammed) slamFloor(w, p, a)
      } else p.frame = a.pose[3] != null && f > a.start + a.active + a.rec * 0.45 ? a.pose[3] : a.pose[2]
      if (a.spike && f >= a.start + a.active - 1 && !p.slammed) {
        if (!slamFloor(w, p, a) && !a.bound) spikeFloor(w, p)
      }
      // TAEJIN can DODGE out of a swing the moment it lands
      const canCancel = f >= a.start + a.active || (p.dodgeChain && f >= a.start && p.hitSet.size > 0)
      // A hit-confirm dodge may interrupt a live swing without opening
      // every other cancel early. It always consumes a normal dodge.
      // A press made anywhere in the swing waits for the cancel, as ATTACK does, unless another
      // button came after it: the last press is the one she means, so mashing them all rolls out
      // of nothing it did not before.
      const held = p.lastKey === 'c' ? Math.max(0.3, (a.start + a.active + 2) / 60 / as) : 0.12
      if ((canCancel || p.setup) && p.dodges > 0 && wants(w, p, 'c', held)) {
        if (!a.airLink) p.z = 0
        startDodge(w, p)
        break
      }
      if (canCancel) {
        if (!p.z && w.phase === 'fight' && wants(w, p, 'd', 0.12)) {
          p.z = 0
          startSpecial(w, p)
          break
        }
        // Only the stroke that actually sent this body flying can
        // cancel its recovery. Keep air and dodge routes independent.
        if (
          a.fin &&
          !a.relay &&
          !a.airLink &&
          !p.z &&
          !a.drive &&
          followThrough(w, p) &&
          p.swingFrame === p.relay.swing &&
          f >= a.start + a.active &&
          wants(w, p, 'a', 0.22)
        ) {
          w.run.count('breakaways')
          startAttack(w, p, mv(p, 'slide'))
          break
        }
        if (w.belt && a.branch && contact(p) && wants(w, p, 'b', 0.24)) {
          // JUMP on contact commits to the far shoulder of the target.
          // A standing jump or a whiff cannot produce a teleport.
          p.buf.a = -9
          p.timed = null
          startAttack(w, p, 'vault')
          break
        }
        if (
          a.bound &&
          p.bounceAt != null &&
          p.buf.a >= p.bounceAt &&
          w.time - p.bounceAt < 0.26 &&
          followable(p) &&
          wants(w, p, 'a', 0.25)
        ) {
          startAttack(w, p, p.armor ? 'fungoDrive' : 'scissor')
          break
        }
        // A launcher needs a real airborne target. Holding attack is
        // still a charge, never an automatic pursuit.
        if (
          (a.rise || a.chase || a.volley) &&
          f >= a.start + 3 &&
          (!(a.chase || a.volley) || f < end - 3) &&
          followable(p) &&
          wants(w, p, 'a', 0.3)
        ) {
          startAttack(w, p, resolveAir(p, a))
          break
        }
        // Hold the same button through a connected jab and draw the bat
        // straight back into a short charge. A new tap still links normally.
        if (
          w.belt &&
          a.branch &&
          !a.weave &&
          !p.z &&
          inp.a &&
          p.buf.a < 0 &&
          f >= a.start + a.active + 2 &&
          p.setup &&
          contact(p)
        ) {
          p.st = 'charge'
          p.t = p.focus = 0
          p.charge = 0.48
          p.chargeLvl = 1
          p.lastAtk = a
          p.atk = p.setup = null
          p.chargeArm = false
          p.frame = 4
          w.sfx('charge', { lvl: 1 })
          w.addFx({ type: 'ring', x: p.x, y: p.y, z: 26, life: 0.18, r: 18, color: '#ffe17c' })
          w.run.count('draws')
          break
        }
        const nx = a.next && mv(p, a.next)
        if (nx && f >= a.start + a.active + 2 && wants(w, p, 'a', 0.3)) {
          // with a ball at the plate the stick aims the return, not a branch of the string
          const called = atPlate(w.belt?.orb, p)
          const catchable = !called && clinchTarget(w, p, a)
          if (catchable) {
            grabBody(w, p, catchable)
            p.inv = Math.max(p.inv, 0.14)
            p.call = { title: '샅바잡기', gold: false, t: w.time }
            w.run.count('clutches')
          } else startAttack(w, p, called ? nx : branch(p, nx))
          break
        }
      }
      if (f >= end) {
        p.st = 'idle'
        p.t = 0
        p.lastAtk = a
        p.links = null
        p.atk = null
        p.chargeArm =
          inp.a && (a.kind === 'bat' || a.kind === 'charge') && !a.rise && a.pose !== ATTACKS.up.pose
        if (p.chargeArm && w.time - p.buf.a > 0.2) {
          p.st = 'charge'
          p.charge = 0
          p.chargeLvl = 0
          p.focus = 0
          p.chargeArm = false
        }
      }
      break
    }
    case 'charge': {
      p.charge += dt * as * b.chargeSpeed
      const lvl = p.charge >= 0.8 ? 2 : p.charge >= 0.32 ? 1 : 0
      if (lvl > p.chargeLvl) {
        p.chargeLvl = lvl
        w.sfx('charge', { lvl })
        if (lvl === 2) p.sweetT = 0
        w.addFx({
          type: 'ring',
          x: p.x,
          y: p.y,
          z: 30,
          life: 0.25,
          color: lvl === 2 ? '#ffcf3f' : '#ffffff',
          r: 16,
        })
      }
      if (lvl === 2) {
        p.sweetT += dt
        mittBeat(w, p)
      }
      if (inp.a && w.belt) focusBat(w, p)
      // TWISTER at EPIC/LV3: no slowdown while the bat is back
      const cw = b.mods.has('wind_swing') ? 1 : w.belt ? 0.62 : 0.35
      p.vx = inp.x * spd * cw
      p.vy = inp.y * SPEED_Y * b.speed * cw * footing
      if (inp.x) p.dir = inp.x
      // shuffling while charged: the bat waggles once per 12 units covered, so the feet don't skate
      p.walk += (Math.hypot(p.vx, p.vy) * dt) / 12
      p.frame = p.focus > 0 ? 'K12' : p.vx || p.vy ? (Math.floor(p.walk) % 2 ? 5 : 4) : 4
      if (wants(w, p, 'c') && p.dodges > 0) {
        startDodge(w, p)
        break
      }
      if (wants(w, p, 'b')) {
        startJump(w, p)
        break
      }
      if (!inp.a) {
        if (lvl === 0) {
          // let go early: that was just the next swing of the string
          const nx = p.lastAtk?.next
          startAttack(w, p, (nx && mv(p, nx)) || 'j1')
          p.lastAtk = null
          break
        }
        const sweet = sweetAtRelease(p, b)
        const drive = lvl === 2 && !sweet && releaseDrive(w, p)
        startAttack(
          w,
          p,
          drive ? (p.moves.drive ?? (p.armor ? 'comet' : 'doublecut')) : lvl === 2 ? 'c2' : 'c1'
        )
        p.sweet = sweet
        if (sweet) felt(w, 'mitt')
        if (lvl === 2) corkPop(w, p)
        p.pitchY = inp.y
        procs.onCharge(w, lvl)
      }
      break
    }
    case 'jump':
    case 'airswing':
    case 'airatk': {
      p.vz -= GRAV * dt
      p.z += p.vz * dt
      p.vx = approach(p.vx, inp.x * spd * 1.05, 500 * dt)
      p.vy = approach(p.vy, inp.y * SPEED_Y * 0.7, 300 * dt)
      if (p.st === 'jump') {
        p.frame = 10
        if (!p.airUsed && wants(w, p, 'a')) {
          if (p.moves.air && !p.airSwung) startAirSwing(w, p)
          else startDive(w, p)
        }
        if (p.st === 'jump' && wants(w, p, 'c', 0.1) && p.dodges > 0) {
          startDodge(w, p)
          break
        }
      } else if (p.st === 'airswing') {
        const a = ATTACKS[p.moves.air]
        const f = p.t * 60 * as
        p.frame = a.pose[f < a.start ? 0 : f < a.start + a.active ? 1 : 2]
        if (f >= a.start + 2 && f < a.start + a.active) p.frame = a.rise
        // the swing holds him up for its active frames
        if (f < a.start + a.active) p.vz = Math.max(p.vz, 20)
        if (f >= a.start && f < a.start + a.active) {
          if (!p.swung) {
            p.swung = true
            w.addFx({ type: 'smear', x: p.x, y: p.y, dir: p.dir, life: 0.12, ...a.smear, z: p.z + a.smear.z })
          }
          const x0 = p.dir > 0 ? p.x - a.back : p.x - a.reach,
            x1 = p.dir > 0 ? p.x + a.reach : p.x + a.back
          for (const e of w.enemies) {
            if (p.hitSet.has(e) || e.dead || e.ally || e.st === 'down') continue
            if (!w.inBox(e, x0, x1, p.y, a.depth, p.z - 10, p.z + 60)) continue
            const [ahead, up] = barrel(p)
            if (
              w.hit(e, {
                dmg: a.dmg,
                kind: 'air',
                contactX: clamp(p.x + p.dir * ahead, e.x - bodyW(e), e.x + bodyW(e)),
                contactZ: clamp(p.z + up, e.z || 0, (e.z || 0) + e.def.h),
                dir: p.dir,
                launch: a.launch,
                hs: a.hs,
                atk: a,
                swingFrame: p.swingFrame,
              })
            )
              p.hitSet.add(e)
          }
          if (w.belt?.orb) hitBack(w, p)
          reflectShots(w, p, p.x + p.dir * 16, p.z + 30, 26, a)
        }
        // the second press is the dive, as soon as the swing is through
        if (f >= a.start + a.active && !p.airUsed && wants(w, p, 'a', 0.3)) startDive(w, p)
        else if (f >= a.start + a.active + a.rec) p.st = 'jump'
      } else {
        const f = p.t * 60 * as
        p.frame = f < 4 ? 10 : 11
        if (f >= 4) {
          p.vz -= GRAV * dt * 0.8 // dive
          for (const e of w.enemies) {
            if (p.hitSet.has(e) || e.dead) continue
            const x0 = p.dir > 0 ? p.x - 8 : p.x - 34,
              x1 = p.dir > 0 ? p.x + 34 : p.x + 8
            if (w.inBox(e, x0, x1, p.y, 13, p.z - 40, p.z + 34)) {
              if (
                w.hit(e, {
                  dmg: 13,
                  kind: 'air',
                  swingFrame: p.swingFrame,
                  dir: p.dir,
                  launch: e.z > 6 ? [60, 0] : [70, 120],
                  spike: true,
                  hs: 4,
                })
              )
                p.hitSet.add(e)
            }
          }
          if (w.belt?.orb) hitBack(w, p)
          reflectShots(w, p, p.x + p.dir * 14, p.z - 4, 26)
        }
      }
      if (p.z <= 0) {
        p.z = 0
        p.vz = 0
        w.sfx('land')
        if (p.st === 'airatk') {
          procs.dropWave(w, p)
          p.st = 'land'
          p.t = 0
        } else {
          p.st = 'idle'
          p.t = 0
        }
        p.airUsed = false
        p.airSwung = false
      }
      break
    }
    case 'swing':
      updateSwing(w, p, dt)
      break
    case 'pick':
      // a quick crouch to scoop it up
      p.vx = p.vy = 0
      p.frame = 8
      if (p.t > 0.14) {
        p.st = 'idle'
        // still holding ATTACK: the idle state turns it into a CHARGE
        p.chargeArm = inp.a
      }
      break
    case 'land':
      p.vx = approach(p.vx, 0, 900 * dt)
      p.vy = 0
      p.frame = 8
      if (p.t > 0.12 / as) p.st = 'idle'
      break
    case 'dodge': {
      const dur = 0.24
      descend(p, dt)
      // AFTERIMAGE at EPIC/LV3: untouchable for the whole of it
      if (p.t < (b.mods.has('soul_dodge') ? dur : 0.18)) p.inv = Math.max(p.inv, 0.02)
      p.frame = w.belt ? 'B' + Math.min(15, 12 + Math.floor((p.t * 4) / dur)) : 12
      if (Math.floor(p.t * 60) % 2 === 0)
        w.addFx({
          type: 'after',
          x: p.x,
          y: p.y,
          z: p.z,
          frame: w.belt ? w.run.char + '_brawl:' + p.frame.slice(1) : p.sheet + ':12',
          dir: p.dir,
          life: 0.18,
          color: '#5ef0ff',
        })
      // TAEJIN: a second DODGE straight out of the first
      if (p.dodgeChain && p.t > 0.1 && p.dodges > 0 && wants(w, p, 'c', 0.1)) {
        procs.onDodgeEnd(w)
        startDodge(w, p)
        break
      }
      if (p.weave && canWeave(w, p) && !p.z && wants(w, p, 'a', 0.34)) {
        procs.onDodgeEnd(w)
        returnBlow(w, p)
        break
      }
      // Hang on to an early press until the first grounded frame of the rising swing.
      if (!p.weave && p.t >= (w.belt ? 0.14 : 0.05) && p.z === 0 && wants(w, p, 'a', 0.2)) {
        procs.onDodgeEnd(w)
        const rise = !w.belt || p.rollTap || cleanRoll(w) || p.aimY < 0 || b.mods.has('iron_dodge')
        startAttack(w, p, rise ? 'up' : 'j1')
        // IRON STEP at EPIC/LV3: the rising swing breaks a guard and sends it high
        if (b.mods.has('iron_dodge')) p.atk = { ...p.atk, breaks: true, launch: [70, 430], hs: 9, dmg: 16 }
        p.vx *= 0.5
        if (b.has.has('kunai')) procs.kunai(w, p)
        break
      }
      if (p.t >= dur) {
        p.st = 'idle'
        p.t = 0
        p.vx *= 0.3
        p.vy *= 0.3
        procs.onDodgeEnd(w)
      }
      break
    }
    case 'hurt':
      // A light interruption during a jump still needs to land.
      descend(p, dt)
      p.frame = 13
      p.vx = approach(p.vx, 0, 400 * dt)
      p.vy = 0
      if (p.t > 0.3 && p.z <= 0) {
        p.st = 'idle'
        p.inv = Math.max(p.inv, 0.25)
      }
      break
    case 'knock':
      p.vz -= GRAV * dt
      p.z += p.vz * dt
      p.vy = 0
      p.frame = 13
      p.inv = Math.max(p.inv, 0.1)
      if (p.z <= 0) {
        p.z = 0
        if (p.vz < -200 && !p.bounced) {
          p.vz = 120
          p.bounced = true
          w.sfx('land')
        } else {
          p.bounced = false
          p.st = p.dying ? 'dead' : 'down'
          p.t = 0
          p.vz = 0
          w.shake = Math.max(w.shake, 3)
        }
      }
      break
    case 'down':
      p.frame = 14
      p.vx = approach(p.vx, 0, 500 * dt)
      p.inv = Math.max(p.inv, 0.1)
      if (p.t > 0.55 || (p.t > 0.25 && (inp.pa || inp.pb || inp.pc))) {
        p.st = 'getup'
        p.t = 0
      }
      break
    case 'getup':
      p.frame = 8
      p.vx = 0
      p.inv = Math.max(p.inv, 0.1)
      if (p.t > 0.2) {
        p.st = 'idle'
        p.inv = 0.9
        p.poise = 0
      }
      break
    case 'clinch': {
      // The ox throws over its shoulder. Jump before it turns, or have a
      // flying bat or a ghost break the hold. All exits release the player.
      const e = p.captor
      p.vx = p.vy = 0
      p.inv = Math.max(p.inv, 0.06)
      p.frame = 13
      if (!e || e.dead || e.st !== 'act' || e.kind !== 'clinch' || e.gone || p.t > 0.7) {
        p.captor = null
        p.st = 'idle'
        p.z = 0
        p.inv = 0.4
        break
      }
      if (p.t < 0.34 && wants(w, p, 'b', 0.12)) {
        p.captor = null
        p.inv = 0.4
        startJump(w, p)
        break
      }
      const k = clamp(p.t / 0.46, 0, 1)
      p.x = e.x + e.dir * 24 * Math.cos(k * Math.PI)
      p.y = e.y
      p.z = 48 * Math.sin(k * Math.PI)
      if (k === 1) {
        p.captor = null
        p.z = 0
        p.inv = 0
        p.st = 'idle'
        w.sfx('stomp')
        w.hurt(Math.round(8 * e.dmgMul), e, { dir: -e.dir, kb: 245, down: true })
        e.dir = -e.dir
      }
      break
    }
    case 'grab':
      updateGrab(w, p, dt)
      break
    case 'fungo':
      updateFungo(w, p, dt)
      break
    case 'bslam':
      updateBossSlam(w, p, dt)
      break
    case 'special': {
      p.vy = 0
      p.inv = Math.max(p.inv, 0.05)
      if (p.rite) {
        riteStep(w, p)
        break
      }
      if (p.wisp) {
        updateWisp(w, p, dt)
        break
      }
      p.vx = 0
      p.frame = 15
      if (!p.tigerOut && p.t > 0.14) {
        p.tigerOut = true
        procs.tiger(w, p, p.twin)
      }
      if (p.t > 0.5) {
        p.st = 'idle'
        p.inv = Math.max(p.inv, b.has.has('iron_special') ? 2 : 0.3)
      }
      break
    }
    case 'desp': {
      p.vx = 0
      p.vy = 0
      p.inv = Math.max(p.inv, 0.05)
      const k = Math.floor(p.t * 20)
      p.frame = k % 2 ? 7 : 5
      p.dir = k % 4 < 2 ? 1 : -1
      if (p.t > 0.04 && p.t < 0.32) {
        for (const e of w.enemies) {
          if (p.hitSet.has(e) || e.dead) continue
          if (Math.abs(e.x - p.x) < 44 + bodyW(e) && Math.abs(e.y - p.y) < 15 && (e.z || 0) < 60) {
            const d = Math.sign(e.x - p.x) || 1
            if (
              !w.hit(e, {
                dmg: 14,
                kind: 'special',
                dir: d,
                launch: [210, 200],
                hs: 4,
                breaks: true,
                noHooks: true,
              })
            )
              continue
            p.hitSet.add(e)
            if (!p.despPaid && !w.b.mods.has('fire_special')) {
              p.despPaid = true
              p.hp = Math.max(1, p.hp - 8)
              w.pop(p.x, p.y - 80, '-8', '#ff4a5a')
            }
          }
        }
        reflectShots(w, p, p.x, 30, 46)
      }
      if (p.t > 0.42) {
        p.st = 'idle'
        p.inv = 0.25
      }
      break
    }
    case 'dead':
      p.frame = 14
      p.vx = approach(p.vx, 0, 400 * dt)
      break
    case 'out':
      p.frame = 14
      break
  }
  // move
  p.x = clamp(p.x + p.vx * dt, w.left, w.right)
  p.y = clamp(p.y + p.vy * dt, w.floor[0], w.floor[1])
}

// Shared button handling for idle/walk.
function act(w, p) {
  if (w.phase === 'fight' && wants(w, p, 'd')) return startSpecial(w, p)
  if (p.weave && canWeave(w, p) && wants(w, p, 'a')) return returnBlow(w, p)
  // a called return comes before the running attack: she plants and swings the bat at it
  const called = !followThrough(w, p) && atPlate(w.belt?.orb, p)
  if (!called && (p.running || followThrough(w, p)) && wants(w, p, 'a')) {
    startAttack(w, p, mv(p, 'slide'))
    w.sfx('dodge')
    return true
  }
  if (p.running && wants(w, p, 'b')) {
    startJump(w, p)
    p.vx = p.dir * SPEED * w.b.speed * RUN * 1.1 // long jump
    return true
  }
  if (wants(w, p, 'c') && p.dodges > 0) {
    startDodge(w, p)
    return true
  }
  if (wants(w, p, 'b')) {
    startJump(w, p)
    return true
  }
  if (wants(w, p, 'a')) {
    // On a called return, the batter's attack takes priority over
    // stooping for an item or spending a weapon being carried.
    if (called) return startAttack(w, p, 'j1')
    if (tryItem(w, p, startAttack)) return true
    startAttack(w, p, groundTarget(w, p) ? mv(p, 'pound') : 'j1')
    return true
  }
  return false
}
// a downed enemy right in front, with nobody standing in reach
function groundTarget(w, p) {
  let down = null
  for (const e of w.enemies) {
    if (e.dead || e.ally || Math.abs(e.y - p.y) > 9) continue
    const dx = (e.x - p.x) * p.dir
    if (dx < -6 || dx > 40) continue
    if (e.st === 'down' && !e.otgN) down = e
    else if (e.st !== 'down' && e.st !== 'air') return null
  }
  return down
}
function aimTarget(w, p, a, dir) {
  if (!a.reach) return null
  let closest = null,
    best = Infinity
  for (const e of w.enemies) {
    if (!w.targetable(e) || (e.z || 0) > (a.z1 ?? 66)) continue
    if (a.otg ? e.st !== 'down' : e.st === 'down' && a.kind !== 'charge') continue
    const dx = (e.x - p.x) * dir,
      dy = Math.abs(e.y - p.y)
    if (dx < 0 || dx > a.reach + bodyW(e) + 4 || dy > a.depth + 4) continue
    const d = dx + dy * 2
    if (d < best) {
      best = d
      closest = e
    }
  }
  return closest
}
function returnBlow(w, p) {
  const id = prepareWeave(w, p)
  p.vx = p.vy = p.linkZ = 0
  startAttack(w, p, id)
  const iron = w.b.mods.has('iron_dodge')
  if (iron || p.returnStep.perfect) {
    p.atk = {
      ...p.atk,
      breaks: true,
      dmg: p.atk.dmg + (iron ? 4 : 0) + (p.returnStep.perfect ? 7 : 0),
      smearColor: '#ffe986',
    }
  }
  if (w.b.has.has('kunai')) procs.kunai(w, p)
  return true
}
function startAttack(w, p, id) {
  const set = setFor(w, p),
    still = stillFor(w, p)
  p.setup = p.weave = null
  let a = runningAttack(w, p, ownSwing(p, id, (w.belt ? STREET_MOVES : ATTACKS)[id]))
  const inp = p.inp
  const accent = p.st === 'atk' && p.timed != null && p.timed === p.swingFrame
  if (w.belt) takeOff(w, p, a)
  // A chase keeps facing the launched bodies, even if the player is
  // already steering for the landing.
  if (a.relay && p.aimX) p.dir = p.aimX
  else if (!a.airLink && !a.lock && inp.x) p.dir = inp.x
  else if (id === 'j1' || id === 'c1' || id === 'c2' || a.drive) {
    // Respect the stance when a hittable enemy is in front. An overlapping enemy at the
    // back of the shoulder must not steal a swing aimed down a crowded lane.
    const aim = a.drive === 'comet' ? { ...a, reach: VW, depth: 17 } : a
    const ahead = aimTarget(w, p, aim, p.dir)
    if (!ahead && aimTarget(w, p, aim, -p.dir)) p.dir *= -1
  }
  if (w.belt && (atPlate(w.belt.orb, p) || meetsShot(w, p, a))) a = plateSwing(a)
  const t = !a.airLink && aimTarget(w, p, a, p.dir)
  if (t && !a.weave && Math.abs(t.y - p.y) > 2) p.y += clamp(t.y - p.y, -4, 4)
  a = corked(w, a)
  p.st = 'atk'
  p.t = 0
  p.atk = a
  if (w.belt) {
    p.accent = !!accent
    p.timed = null
    p.swingFrame = w.frames
    swingClock(w, p, set, still)
  }
  // VOLT BAT at EPIC/LV3: the finisher lands three times, and only the last one sends them flying
  if (a.fin && a.kind === 'bat' && w.b.mods.has('thunder_bat'))
    p.atk = {
      ...a,
      active: Math.max(a.active, 9),
      rehit: 3,
      dmg: a.dmg * 0.55,
      launch: null,
      kb: 20,
      stun: 0.3,
      lastLaunch: a.lastLaunch ?? a.launch,
      volt: true,
    }
  // SHAMAN BLADE: the smear says the edge is out
  if (edgeOut(w)) {
    p.atk = { ...p.atk, smearColor: BLADE }
    felt(w, 'blade')
  }
  p.pass = -1
  p.running = false
  p.runReq = 0
  p.swung = false
  p.whooshed = a.start < 2
  if (p.whooshed) w.sfx(a.fin || a.kind === 'charge' ? 'bigswing' : 'swing')
  p.frame = a.pose[0]
  p.hitSet = new Set()
  p.shotSet = new Set()
  p.sweet = false
  p.slammed = false
  return true
}
// When this swing began and how long she stood set before it, in sim seconds (marks.js setCounter).
const STANCE = new Set(['idle', 'walk', 'charge', 'jump'])
const setFor = (w, p) => (p.calmSince != null ? w.time - p.calmSince : 0)
const stillFor = (w, p) => (p.stillSince != null ? w.time - p.stillSince : 0)
function swingClock(w, p, set = setFor(w, p), still = stillFor(w, p)) {
  p.swingT = w.time
  p.setFor = set
  p.stillFor = still
  p.parryBack = false
}
function startAirSwing(w, p) {
  if (w.belt?.edition >= 7) p.swingFrame = w.frames
  if (w.belt) swingClock(w, p)
  p.st = 'airswing'
  p.t = 0
  p.airSwung = true
  p.swung = false
  p.hitSet = new Set()
  if (p.inp.x) p.dir = p.inp.x
  w.sfx('swing')
}
function startDive(w, p) {
  if (w.belt?.edition >= 7) p.swingFrame = w.frames
  if (w.belt) swingClock(w, p)
  p.st = 'airatk'
  p.t = 0
  p.airUsed = true
  p.hitSet = new Set()
  w.sfx('swing')
  if (p.vz > 80) p.vz = 80
}
// SLAM: the bat meets the floor whether or not anything lies there. True when SPIKED CLEATS threw
// up whoever stood round it.
function slamFloor(w, p, a) {
  p.slammed = true
  const x = p.x + p.dir * 26
  w.addFx({ type: 'ring', x, y: p.y, z: 0, life: 0.3, color: '#ffcf3f', r: 26, flat: true })
  // the floor takes it: a white flash ring out wide, cracks, and grit thrown up
  w.addFx({ type: 'ring', x, y: p.y, z: 0, life: 0.16, color: '#fff6e0', r: 46, flat: true })
  w.addFx({ type: 'crack', x, y: p.y, life: 0.6, seed: w.fxr.range(0, 6) })
  for (let i = 0; i < 6; i++)
    w.addFx({
      type: 'chip',
      x: x + w.fxr.range(-8, 8),
      y: p.y - 2,
      vx: w.fxr.range(-70, 70),
      vy: w.fxr.range(-150, -70),
      grav: 560,
      life: 0.32,
      color: i % 3 ? '#b8a8c8' : '#fff6e0',
    })
  w.addFx({ type: 'dust', x, y: p.y, life: 0.35 })
  w.kick(p.dir, 3, 7)
  w.shake = Math.max(w.shake, 3)
  w.sfx('heavy')
  return cleats(w, p, x)
}
function startDodge(w, p) {
  // how long she stood set before this roll (procs.js perfectDodge); a chained roll is not
  p.rollSet = p.st === 'dodge' ? 0 : setFor(w, p)
  const inp = beginWeave(w, p),
    b = w.b
  // Cut the ascent, keep any faster descent. Even an apex dodge lands inside
  // the existing invulnerability window. A chain never resets the fall.
  p.z = Math.max(0, p.z)
  const landing = 0.15
  p.vz = p.z > 0 ? Math.min(p.vz, 0, (GRAV * landing) / 2 - p.z / landing) : 0
  p.dodges--
  // STRAW SANDALS: a roll past what her own feet have
  if (p.dodges < 2) felt(w, 'sandals')
  p.dodgeCd = 0
  p.st = 'dodge'
  p.t = 0
  p.perfected = false
  p.perfectWin = 0.14 * b.perfectWin
  let dx = inp.x,
    dy = inp.y
  if (!dx && !dy) dx = p.dir
  const len = Math.hypot(dx, dy * 0.8)
  const far = b.dodgeDist * (b.mods.has('soul_dodge') ? 1.5 : 1)
  p.vx = (dx / len) * 270 * far
  p.vy = (dy / len) * 170 * far
  if (dx) p.dir = Math.sign(dx)
  p.inv = Math.max(p.inv, 0.02)
  p.atk = null
  w.sfx('dodge')
  procs.onDodge(w)
  return true
}
function startJump(w, p) {
  p.st = 'jump'
  p.t = 0
  p.vz = 310 // apex ~42: a back-lane jump stays under the HUD
  p.z = 1
  p.vx = p.inp.x * SPEED * w.b.speed * 1.05
  p.airUsed = false
  p.airSwung = false
  w.sfx('jump')
  return true
}
function startSpecial(w, p) {
  if (p.sp >= SP_UNIT) {
    p.twin = procs.cast(w, p) === 2
    p.st = 'special'
    p.t = 0
    p.tigerOut = false
    p.atk = null
    // TAEJIN cuts through the lane himself, the way the stick points
    p.wisp =
      mv(p, 'special') === 'wisp'
        ? { i: -1, n: procs.wispCuts(w), dir: p.inp.x || p.dir, twin: p.twin, left: p.x, right: p.x }
        : null
    w.flash = 0.6
    w.flashColor = p.twin ? SPELL_GOLD : '#5ef0ff'
    p.rite = null
    if (p.moves.special === 'circle' || p.moves.special === 'quake') startRite(w, p)
    else if (p.twin) w.pop(p.x, p.y - 78, CHARACTERS[w.run.char].greatName, SPELL_GOLD)
    w.hitstop = Math.max(w.hitstop, 6)
    if (!p.rite) w.sfx(p.wisp ? 'wisp' : 'tiger')
    return true
  }
  if (p.hp > 9) {
    p.despPaid = false
    p.st = 'desp'
    p.t = 0
    p.hitSet = new Set()
    p.atk = null
    w.sfx('bigswing')
    w.addFx({ type: 'ring', x: p.x, y: p.y, z: 20, life: 0.35, color: '#ff6a3d', r: 40 })
    if (w.b.has.has('fire_special')) procs.fireRing(w, p)
    return true
  }
  w.sfx('deny')
  return false
}
// melee hit check for the current attack frame
function strike(w, p, a) {
  if (a.kind === 'throw') return
  // the fungo bat still meets a shot coming in on the contact frame
  if (w.belt?.orb) hitBack(w, p)
  if (a.kind === 'item') return a.fungo && reflectShots(w, p, p.x + p.dir * 24, 34, 30, a)
  const x0 = p.dir > 0 ? p.x - a.back : p.x - a.reach
  const x1 = p.dir > 0 ? p.x + a.reach : p.x + a.back
  for (const e of w.enemies) {
    if (p.hitSet.has(e) || e.ally) continue
    // Contact follows the bat. Cover the back first, then the front.
    if (a.sweep && (e.x - p.x) * p.dir > 0 && p.frame === 'K9') continue
    if (e.fly?.pitching && e.st === 'air' && !a.otg && w.inBox(e, x0, x1, p.y, a.depth, 0, a.z1 ?? 66)) {
      batReturn(w, p, e)
      p.hitSet.add(e)
      continue
    }
    if (a.airLink && (e.st !== 'air' || e.z < 1 || e.fly?.catcher)) continue
    if (e.dead) {
      if (a.airLink && batKO(w, p, e, a)) p.hitSet.add(e)
      continue
    }
    // swings pass over a body on the floor; only the pound and a charge reach it
    if (e.st === 'down' && !(a.otg && !e.otgN) && a.kind !== 'charge') continue
    if (a.otg && e.st !== 'down') continue
    if (!w.inBox(e, x0, x1, p.y, a.depth, 0, a.z1 ?? 66)) {
      if (
        w.belt &&
        e.kind === 'pike' &&
        p.dir === -e.dir &&
        !a.slide &&
        !p.z &&
        (a.kind === 'bat' || a.kind === 'charge') &&
        Math.abs(p.y - e.y) <= e.def.atk.depth
      ) {
        const tip = spearTip(e)
        if (
          tip?.active &&
          tip.x >= x0 - 3 &&
          tip.x <= x1 + 3 &&
          w.hit(e, {
            kind: a.kind,
            dmg: Math.max(29, a.dmg),
            dir: p.dir,
            fin: true,
            breaks: true,
            precise: true,
            contactX: tip.x,
            contactZ: tip.z,
            launch: [391, 195],
            aimY: p.aimY,
            swingFrame: p.swingFrame,
            atk: a,
          })
        ) {
          p.hitSet.add(e)
          w.run.count('spearReturns')
          w.sfx('reflect')
          w.addFx({
            type: 'shed',
            x: tip.x,
            y: tip.y,
            z: tip.z,
            dir: p.dir,
            material: 'iron',
            last: true,
            life: 0.36,
          })
          p.call = { title: '창 받아치기', gold: true, t: w.time }
        }
      }
      continue
    }
    const sweet = p.sweet
    const just = w.belt && (a.weave || a.rollUp) && cleanRoll(w)
    const lastPass = a.rehit && p.pass >= Math.floor((a.active - 1) / a.rehit)
    const launch = lastPass && a.lastLaunch ? a.lastLaunch : a.launch
    // a multi-pass finisher is only a finisher on its last pass
    const fin = a.fin && (!a.rehit || lastPass)
    const info = {
      crit: sweet || just,
      precise: !!(just || sweet || p.accent || a.line),
      aimY: a.kind === 'charge' ? p.pitchY : p.aimY,
      returned: !!just,
      contactX: clamp(e.x, x0, x1),
      contactZ: clamp(p.z + (a.sweep ? 12 : (a.smear?.z ?? 34)), e.z || 0, (e.z || 0) + e.def.h),
      dmg: a.dmg * (sweet ? 1.36 : p.accent ? 1.36 : 1),
      kind: a.kind,
      dir: a.sweep || a.spin ? Math.sign(e.x - p.x) || p.dir : p.dir,
      spike: a.spike,
      launch: launch ? (sweet ? [launch[0] * 1.25, launch[1]] : launch) : null,
      kb: a.kb,
      stun: a.stun,
      // SWEET SPOT: +5 here and the crit's +2 in hit() (c2: 13 -> 20 frames)
      hs: a.volt && !lastPass ? 3 : a.hs + (sweet ? 5 : 0),
      fin,
      homer: a.homer,
      // DIAMOND BAT at EPIC/LV3: every swing goes through a shield
      breaks: a.breaks || (a.kind === 'bat' && w.b.mods.has('iron_bat')),
      spark: a.volt || p.accent ? '#ffe14d' : a.smearColor,
      atk: a,
      swingFrame: p.swingFrame,
    }
    const landed = w.hit(e, info)
    // A HOME RUN on the street sends every body it meets down the lane as a clean line drive
    // that keeps its speed through the crowd (procs.js flyHit).
    if (landed && w.belt && a.homer && e.fly && e.st === 'air' && !e.def.boss && !e.bounty) {
      e.fly.clean = true
      e.fly.homer = true
    }
    // A rejected frame (walk-in, get-up, invulnerability) cannot spend the swing.
    if (landed) {
      if (w.belt && !info.blocked) {
        confirmHit(w, p, e, a)
        downbeat(w, p, e, a)
        if (a.weave) weaveHit(w, p, e, a)
      }
      if (w.belt && !info.blocked) rallyContact(w, p, e, a)
      if (w.belt && !p.hitSet.size) {
        if (a.sweep) w.run.count('sweeps')
        if (a.rise && e.st === 'air') w.run.count('launches')
        if (a.chase) w.run.count('chases')
        if (a.spike) w.run.count('spikes')
      }
      if (sweet && !info.caught && !p.hitSet.size) {
        w.sweetAt = w.time // (the first lesson of the night reads it: teach.js)
        if (!w.belt || !e.dead) w.pop(p.x, p.y - 88, 'SWEET SPOT', '#ffe14d')
      }
      p.hitSet.add(e)
      if (a.otg) e.otgN = 1
    }
  }
  if (a.airLink) return
  batItems(w, p, x0, x1, a)
  if (w.belt && w.hazards.length) {
    batBrass(w, p, x0, x1)
    cutKite(w, p, x0, x1, a)
  }
  if (w.play) batPlay(w, p, x0, x1, a)
  if (w.trial) batPassage(w, p, x0, x1, a)
  if (w.device) batDevice(w, p, x0, x1, a)
  for (const k of w.props) {
    if (k.gone) continue
    if (!k.fly && k.x > x0 - 8 && k.x < x1 + 8 && Math.abs(k.y - p.y) < a.depth + 4) w.batProp(k, p.dir, a)
  }
  // scrap the junk-eater wants to swallow
  for (const h of w.hazards) {
    if (h.kind !== 'scrap' || !h.landed || h.gone) continue
    if (h.x > x0 - 10 && h.x < x1 + 10 && Math.abs(h.y - p.y) < a.depth + 6) w.breakScrap(h)
  }
  reflectShots(w, p, p.dir > 0 ? (x0 + x1) / 2 + 6 : (x0 + x1) / 2 - 6, 34, (x1 - x0) / 2 + 8, a)
}
// The level swing takes a shot on the barrel, wherever in the swing it came in. How far it was moved
// for that: not at all with a foe in between, who takes it off the bat.
function toBarrel(w, p, s) {
  const [ahead, up] = barrel(p)
  if (p.frame !== 'K14' || (s.x - p.x) * p.dir < -8) return 0
  s.z = p.z + up
  const x = p.x + p.dir * (ahead - 5)
  const between = w.enemies.some(
    (e) =>
      w.targetable(e) &&
      Math.abs(e.y - s.y) < 16 &&
      (e.x - s.x) * p.dir > -bodyW(e) - s.r &&
      (e.x - x) * p.dir < bodyW(e) + s.r
  )
  if (between) return 0
  const dx = x - s.x
  s.x = x
  return dx
}
// bat vs projectiles: send them back
function reflectShots(w, p, cx, cz, radius, a) {
  const f = p.atk ? p.t * 60 * w.b.atkSpeed - p.atk.start : 0
  for (const s of w.shots) {
    if (s.owner === 'p' || s.gone || !s.reflect) continue
    const thread = s.petal && Math.abs(s.gap - p.y) <= 6 && p.z === 0 && p.inv <= 0
    if (Math.abs(s.x - cx) > radius || (!thread && Math.abs(s.y - p.y) > 14) || Math.abs(s.z - cz) > 40)
      continue
    const perfect = f <= 3 || (a && a.kind === 'charge')
    bringBat(p)
    const dx = s.pitch ? 0 : toBarrel(w, p, s)
    procs.reflect(w, s, p, perfect, a)
    // on along the line it would have flown from where it was met, so it reaches the same foes
    if (dx && s.vx * dx > 0 && !s.homing && s.volley?.returning !== s) s.y += (s.vy * dx) / s.vx
    if (w.belt?.edition >= 7 && !s.pitch)
      feedBall(w, { kind: 'reflect', precise: perfect, dir: p.dir, swingFrame: p.swingFrame })
  }
}
// ---------- grab and throw ----------
function tryGrab(w, p, dt) {
  const inp = p.inp
  // A diagonal step is a pass. Keep pushing horizontally for a deliberate grab.
  if (!inp.x || inp.y) {
    p.grabT = 0
    return
  }
  // Walking out of a corner she may still grab a reeling boss that stands in front of her: that is
  // the OPENING's verb. She only walks on when its feet are level with hers (she stepped through
  // it into the corner and is walking back out from under it).
  const leaving = inp.x > 0 ? p.x - w.left <= 46 : w.right - p.x <= 46
  const ahead = (e) => (e.x - p.x) * inp.x >= (leaving ? 6 : 0)
  const strong = w.b.has.has('gloves')
  const e = w.enemies.find(
    (e) =>
      !e.dead &&
      // a boss only while it reels from an OPENING; a heavy only in WORK GLOVES
      (e.def.boss
        ? e.st === 'stagger' && ahead(e)
        : (!e.def.heavy || strong) && (e.st === 'move' || e.st === 'hurt')) &&
      (!e.bounty || e.open) &&
      !e.ally &&
      !(e.slip > w.time) &&
      (!(e.z > 2) || (e.def.boss && e.st === 'stagger')) &&
      Math.abs(e.y - p.y) < 7 &&
      (e.x - p.x) * inp.x > 0 &&
      Math.abs(e.x - p.x) < bodyW(e) + (e.def.boss ? 16 : 13)
  )
  if (!e) {
    p.grabT = 0
    return
  }
  if (p.grabTarget !== e) {
    p.grabTarget = e
    p.grabT = 0
  }
  p.grabT += dt
  if (p.grabT < 0.1) return
  grabBody(w, p, e)
}
function grabBody(w, p, e) {
  p.atk = p.setup = p.weave = p.timed = null
  p.hitSet = null
  p.chargeArm = false
  p.running = false
  p.grabT = 0
  p.grabTarget = null
  const boss = !!e.def.boss
  p.st = 'grab'
  p.t = 0
  p.grab = { e, knees: 0, life: boss ? 1.2 : 1.6, act: 0, boss }
  p.dir = Math.sign(e.x - p.x) || p.dir
  if (p.sheet === 'gangsoe' && !boss) {
    p.x = clamp(e.x - 22 * p.dir, w.left, w.right)
    p.y = clamp(e.y, ...w.floor)
    p.frame = 'T0'
  }
  w.releaseToken(e)
  e.st = 'grabbed'
  e.t = 0
  if (boss) {
    // held where it stands; no POISE builds while it is in her hands
    e.vx = e.vy = e.z = 0
    e.poise = 0
    e.poiseLock = w.time + 99
  }
  w.sfx('grab')
}
function updateGrab(w, p, dt) {
  const g = p.grab
  const e = g.e
  p.vx = 0
  p.vy = 0
  if (!e || e.dead || e.st !== 'grabbed') {
    p.grab = null
    p.st = 'idle'
    return
  }
  if (g.tech) return g.tech.kind === 'heave' ? heaveStep(w, p, g, dt) : throwStep(w, p, g, dt)
  // held out at her hands, clear of her body; a boss is too big to move: she holds on to it, a
  // step into the screen from her so she draws in front
  if (!g.boss) {
    // never past the edge of the view (LAST CAR scrolls her to its left edge with a body in hand)
    e.x = clamp(p.x + p.dir * 22, w.cam.x + 2, w.cam.x + VW - 2)
    e.y = p.y
  } else e.y = Math.max(w.floor[0], p.y - 1)
  e.z = 0
  g.life -= dt
  g.act = Math.max(0, g.act - dt)
  p.frame = 'T' + (g.act > 0 ? 1 : 0)
  const inp = p.inp
  if (g.act > 0) return
  if (wants(w, p, 'c')) return releaseGrab(w, p, true)
  // SPECIAL in a grab with a bar of SPIRIT: the slugger's own super throw, and it costs no HP
  if (w.phase === 'fight' && wants(w, p, 'd')) {
    if (g.boss) return startBossSlam(w, p, procs.cast(w, p))
    if (p.sp >= SP_UNIT) return superThrow(w, p)
    w.sfx('deny')
  }
  if (wants(w, p, 'b')) return g.boss ? startBossSlam(w, p) : throwIt(w, p, -p.dir, true)
  if (wants(w, p, 'a')) {
    if (!g.boss && p.moves.super === 'crater' && p.aimY > 0) return startHold(w, p, 'ssireum')
    if (g.boss && (g.knees >= 2 || inp.x)) return startBossSlam(w, p)
    if (inp.x === -p.dir) return throwIt(w, p, -p.dir)
    if (g.knees >= 2 || inp.x === p.dir)
      return mv(p, 'throw') === 'swing' ? startSwing(w, p) : throwIt(w, p, p.dir)
    g.knees++
    g.act = 0.18
    w.hit(e, { dmg: 6, kind: 'bat', dir: p.dir, hs: 4, kb: 0, stun: 0.5, noHooks: false })
    if (e.dead) {
      p.grab = null
      p.st = 'idle'
      return
    }
    e.st = 'grabbed'
    return
  }
  if (g.life <= 0) releaseGrab(w, p, true)
}
export function releaseGrab(w, p, push) {
  const g = p.grab
  const e = g?.e
  p.grab = null
  if (p.st === 'grab' || p.st === 'swing' || p.st === 'fungo') p.st = 'idle'
  if (e) e.swung = false
  if (e && !e.dead && e.st === 'grabbed') {
    e.z = 0
    if (g.boss) return bossFree(w, e)
    e.st = 'hurt'
    e.t = 0
    e.stun = 0.25
    e.vx = p.dir * (push ? 120 : 60)
    // the coin runner wriggles free for good: the chase is on again (crew.js chaseBrain)
    if (e.chase) {
      e.slip = w.time + 2
      e.chase.bolt = 0.7
    }
  }
}
// let go of a boss, or it slammed: the OPENING is over and the next one is earned again
function bossFree(w, e) {
  e.st = 'move'
  e.t = 0
  e.z = 0
  e.moveCd = 0.6
  e.poise = 0
  e.poiseLock = w.time + 3
}
const THROW_BITE = 0.55
const THROW_SCORE = 300
// Up off its feet and over her head on the arms-up frame, then out of her hands as they come down.
// The lift is the first five frames of the old throw, so a throw still takes as long, and nothing
// can knock the body out of her hands on the way up.
const HEAVE_T = 5 / 60
function throwIt(w, p, dir, suplex = false) {
  // The ghosts in front stop to watch the body go up (enemy.js), so the throw bowls the lane it was
  // aimed down. A throw over the back leaves from that side of her, which makes up the time by itself.
  const front = (e) => (e.x - p.x) * dir > 0 && Math.abs(e.y - p.y) < 20
  const lane = dir === p.dir ? w.enemies.filter((e) => e !== p.grab.e && !e.def.boss && front(e)) : []
  p.grab.tech = { kind: 'heave', dir, suplex, t: 0, dir0: p.dir, lane }
  p.grab.e.swung = true
  p.inv = Math.max(p.inv, HEAVE_T + 0.02)
  w.sfx('bigswing')
}
function heaveStep(w, p, g, dt) {
  const h = g.tech,
    e = g.e
  const k = (h.t += dt) / HEAVE_T
  p.inv = Math.max(p.inv, 0.02)
  if (k < 0.99) {
    const u = Math.min(1, k * 1.3)
    p.frame = 'T2'
    e.x = clamp(p.x + h.dir0 * 22 * (1 - u), w.cam.x + 2, w.cam.x + VW - 2)
    e.y = p.y
    e.z = 56 * Math.sin((u * Math.PI) / 2)
    return
  }
  // out in front of the hands, low enough to bowl the lane as before
  e.swung = false
  e.x = clamp(p.x + h.dir * 24, w.left, w.right)
  e.z = 8
  letFly(w, p, h.dir, h.suplex)
}
function letFly(w, p, dir, suplex = false, spun = false, sup = false) {
  const e = p.grab.e
  const twin = sup && p.grab.twin
  felt(w, 'gloves')
  p.grab = null
  p.st = 'atk'
  p.t = 0
  p.frame = 'T3'
  p.atk = {
    pose: ['T3', 'T3', 'T3'],
    start: spun ? 4 : 0,
    active: spun ? 2 : 1,
    rec: 14,
    lunge: 0,
    kind: 'throw',
    dmg: 0,
    reach: 0,
    back: 0,
    depth: 0,
  }
  p.hitSet = new Set([e])
  p.swung = p.whooshed = true
  p.dir = dir
  e.st = 'hurt'
  // A throw takes a regular's life down by almost half whatever it has left (Final Fight's rule)
  // and scores like ten jabs. The body then bowls the lane (procs.js flyHit).
  const base = twin ? 72 : sup ? 36 : suplex ? 22 : spun ? 20 : 16
  const share = twin ? 0.95 : sup ? 0.6 : THROW_BITE
  // (the share is of its life, so the bat's growth by STAGE, sim/loaded.js batGrow, comes off it)
  const mul = w.b.dmg * w.b.throwMul * batGrow(w, e, { kind: 'throw' })
  const bite = w.belt && !e.def.boss && !e.bounty ? (e.hp * share) / mul : 0
  if (w.belt) w.score(THROW_SCORE)
  w.hit(e, {
    spent: sup,
    dmg: Math.max(base, bite),
    kind: 'throw',
    dir,
    launch: sup ? [520, 210] : suplex ? [160, 330] : spun ? [440, 190] : [360, 170],
    hs: sup ? 10 : 7,
    noHooks: true,
  })
  if (e.st === 'air')
    e.fly = { ...e.fly, by: 'throw', hits: new Set([e]), power: twin ? 68 : sup ? 46 : 22, owner: 'p' }
  if (twin) procs.tiger(w, p)
  w.sfx('heavy')
  w.shake = Math.max(w.shake, sup ? 7 : 4)
}
// SPECIAL in a grab uses the same tier as on the ground. DANBI whirls the TIGER SWING, TAEJIN hits a FUNGO.
function superThrow(w, p) {
  const twin = procs.cast(w, p) === 2
  p.grab.twin = twin
  const color = twin ? SPELL_GOLD : '#5ef0ff'
  w.flash = 0.5
  w.flashColor = color
  w.hitstop = Math.max(w.hitstop, 6)
  p.inv = Math.max(p.inv, 0.1)
  if (p.moves.super === 'kite' || p.moves.super === 'crater')
    return startHold(w, p, p.moves.super, twin ? 2 : 1)
  if (mv(p, 'super') === 'fungo') {
    w.pop(p.x, p.y - 84, twin ? 'FUNGO +' : 'FUNGO', color)
    w.sfx('wisp')
    return startFungo(w, p)
  }
  w.pop(p.x, p.y - 84, twin ? 'TIGER SWING +' : 'TIGER SWING', color)
  w.sfx('tiger')
  startSwing(w, p, true)
}
// DANBI's GIANT SWING: two turns with the foe held out at arm's length, everyone it passes is
// knocked flying, then it goes where she faces at the end. The TIGER SWING is three turns, wider,
// harder, untouchable, with a cyan ring on the floor at every half turn.
const SWING = { t: 0.8, r: 28, turns: 2, dmg: 12, launch: [250, 210], ring: '#fff6e0' }
const TSWING = { t: 1.1, r: 34, turns: 3, dmg: 20, launch: [300, 240], ring: '#5ef0ff' }
const DOUBLE_SWING = { ...TSWING, dmg: 38, r: 44, ring: SPELL_GOLD }
function startSwing(w, p, sup = false) {
  const g = p.grab
  p.st = 'swing'
  p.t = 0
  p.hitSet = new Set([g.e])
  g.dir0 = p.dir
  g.sup = sup
  g.e.swung = true
  w.sfx('bigswing')
}
function updateSwing(w, p, dt) {
  const g = p.grab
  const e = g?.e
  p.vx = p.vy = 0
  if (!e || e.dead || e.st !== 'grabbed') {
    if (e) e.swung = false
    p.grab = null
    p.st = 'idle'
    return
  }
  const S = g.twin ? DOUBLE_SWING : g.sup ? TSWING : SWING
  if (g.sup) p.inv = Math.max(p.inv, 0.05)
  const k = Math.min(1, p.t / S.t)
  // easing in: the first half turn is a heave, then it whirls
  const ang = (k * k * 0.35 + k * 0.65) * Math.PI * 2 * S.turns
  const cx = Math.cos(ang) * g.dir0,
    sy = Math.sin(ang)
  e.x = clamp(p.x + cx * S.r, w.left, w.right)
  e.y = clamp(p.y + sy * 9, w.floor[0], w.floor[1])
  e.z = 10 + Math.abs(cx) * 6
  e.dir = -Math.sign(cx) || e.dir
  // she faces the foe all the way round: the sprite flips each half turn
  if (Math.abs(cx) > 0.25) p.dir = Math.sign(cx)
  p.frame = 'T3'
  if (g.sup && Math.floor(p.t * 60) % 2 === 0)
    w.addFx({
      type: 'after',
      x: e.x,
      y: e.y,
      z: e.z,
      frame: e.frame,
      dir: e.dir,
      life: 0.16,
      color: '#5ef0ff',
    })
  const half = Math.floor((ang / Math.PI) * 2)
  if (half !== g.half) {
    g.half = half
    if (half % 2) {
      w.sfx('swing')
      // the floor ring sells the turn
      w.addFx({ type: 'ring', x: p.x, y: p.y, z: 0, life: 0.2, color: S.ring, r: S.r + 6, flat: true })
    }
  }
  for (const o of w.enemies) {
    if (o === e || o.dead || o.ally || p.hitSet.has(o) || o.st === 'enter') continue
    if (Math.abs(o.x - e.x) < bodyW(o) + 14 && Math.abs(o.y - e.y) < 13 && (o.z || 0) < 40) {
      const d = Math.sign(o.x - p.x) || 1
      if (
        w.hit(o, { spent: g.sup, dmg: S.dmg, kind: 'throw', dir: d, launch: S.launch, hs: 6, breaks: true })
      )
        p.hitSet.add(o)
    }
  }
  if (k < 1) return
  // let go: the foe flies on where she faces
  e.swung = false
  p.dir = g.dir0
  letFly(w, p, p.dir, false, true, g.sup)
}
// TAEJIN's FUNGO: up it goes off his hands, he winds the bat back while it hangs, and as it comes
// down to bat height he takes it out of the park. Untouchable throughout; the foe rides its own
// arc (held by the grab, so nothing else moves it).
const FUNGO_HIT = 0.62
function startFungo(w, p) {
  const g = p.grab
  p.st = 'fungo'
  p.t = 0
  g.e.swung = true
  w.sfx('jump')
}
function updateFungo(w, p, dt) {
  const g = p.grab
  const e = g?.e
  p.vx = p.vy = 0
  p.inv = Math.max(p.inv, 0.05)
  if (!e || e.dead || e.st !== 'grabbed') {
    if (e) e.swung = false
    p.grab = null
    p.st = 'idle'
    return
  }
  const k = Math.min(1, p.t / 0.75)
  e.x = clamp(p.x + p.dir * 26, w.left, w.right)
  e.y = p.y
  // apex 53 at 0.37 s (its head stays under the HUD); about 33, bat height, at the contact
  e.z = 6 + 190 * k * (1 - k)
  p.frame = p.t < 0.14 ? 'T2' : p.t < FUNGO_HIT - 0.07 ? 4 : 5
  if (p.t < FUNGO_HIT) return
  e.swung = false
  p.grab = null
  p.st = 'atk'
  p.t = 0
  // the follow-through of a HOME RUN: the arc and the frames, no hitbox (kind 'throw')
  p.atk = {
    pose: [6, 6, 7, 9],
    start: 0,
    active: 3,
    rec: 18,
    lunge: 20,
    kind: 'throw',
    dmg: 0,
    reach: 0,
    back: 0,
    depth: 0,
    smear: { ...ATTACKS.c2.smear, z: 44 },
    smearColor: '#ffcf3f',
  }
  p.hitSet = new Set([e])
  p.swung = false
  e.st = 'hurt'
  w.hit(e, {
    spent: true,
    dmg: g.twin ? 92 : 46,
    kind: 'throw',
    dir: p.dir,
    launch: [600, 230],
    hs: 14,
    homer: true,
    breaks: true,
    noHooks: true,
  })
  if (e.st === 'air')
    e.fly = { ...e.fly, by: 'throw', hits: new Set([e]), power: g.twin ? 68 : 46, owner: 'p' }
  if (g.twin) procs.crossCut(w, p, p.x, p.x + p.dir * 150, p.dir, e)
  w.sfx('crack')
  w.kick(p.dir, 7, 10)
}
// A boss on its OPENING is grabbed where it stands: two knees, then she hauls it off its feet and
// drives it into the floor. No flight; the slam ends the OPENING. ~40 x the STAGE's HP scale.
function startBossSlam(w, p, cost = 0) {
  const e = p.grab.e
  p.grab = null
  p.st = 'bslam'
  p.t = 0
  p.bslam = { e, hit: false, cost }
  w.sfx('bigswing')
}
function updateBossSlam(w, p, dt) {
  const g = p.bslam
  const e = g.e
  p.vx = p.vy = 0
  p.inv = Math.max(p.inv, 0.05)
  if (!g.hit) {
    p.frame = 'T2'
    // up off its feet
    if (!e.dead && e.st === 'grabbed') e.z = Math.min(18, (e.z || 0) + dt * 80)
    if (p.t < 0.3) return
    g.hit = true
    p.frame = 'T3'
    if (e.dead || e.st !== 'grabbed') return
    e.z = 0
    const dir = p.dir
    w.hit(e, {
      spent: g.cost,
      dmg: (40 + 26 * (g.cost || 0)) * (STAGE_POWER[w.stage] ?? 1),
      kind: 'throw',
      dir,
      hs: 12,
      breaks: true,
      noHooks: true,
      spark: '#ffcf3f',
    })
    w.pop(e.x, e.y - e.def.h * (e.scale || 1) - 8, g.cost === 2 ? 'SLAM!!' : 'SLAM!', '#ffcf3f', {
      big: true,
    })
    w.addFx({ type: 'ring', x: e.x, y: e.y, z: 0, life: 0.4, color: '#ffcf3f', r: 54, flat: true })
    for (let i = -1; i <= 1; i++) w.addFx({ type: 'dust', x: e.x + i * 22, y: e.y, life: 0.45 })
    w.kick(dir, 9, 12)
    w.shake = Math.max(w.shake, 10)
    w.sfx('stomp')
    w.sfx('heavy')
    if (!e.dead && e.st === 'grabbed') {
      bossFree(w, e)
      e.st = 'slammed'
      startFall(e, dir, true)
    }
    return
  }
  p.frame = 'T3'
  if (p.t > 0.62) {
    p.bslam = null
    p.st = 'idle'
    p.inv = Math.max(p.inv, 0.4)
  }
}
// TAEJIN's WISP DASH: three cuts through the lane (there, back, there again), each a fresh pass
// through everyone it crosses, untouchable throughout; cyan after-images draw the cut
const WISP = { start: 0.12, cut: 0.1, gap: 0.07, dist: 132, end: 0.18 }
function updateWisp(w, p, dt) {
  const k = p.wisp
  const per = WISP.cut + WISP.gap
  const t = p.t - WISP.start
  k.left = Math.min(k.left ?? p.x, p.x)
  k.right = Math.max(k.right ?? p.x, p.x)
  p.vx = 0
  if (t < 0) {
    p.frame = 4
    return
  }
  const i = Math.floor(t / per)
  if (i >= k.n) {
    p.frame = 7
    if (k.twin && !k.closed) {
      k.closed = true
      procs.crossCut(w, p, k.left, k.right, k.dir)
    }
    if (t > k.n * per + WISP.end) {
      p.wisp = null
      p.st = 'idle'
      p.inv = Math.max(p.inv, w.b.has.has('iron_special') ? 2 : 0.3)
    }
    return
  }
  const d = k.dir * (i % 2 ? -1 : 1)
  if (i !== k.i) {
    k.i = i
    k.hits = new Set()
    p.dir = d
    w.sfx('wisp', { gap: 0 })
    w.addFx({ type: 'ring', x: p.x, y: p.y, z: 0, life: 0.2, color: '#5ef0ff', r: 16, flat: true })
    // the cut itself: a hard line at bat height that runs with him and is gone behind him
    const x1 = clamp(p.x + d * WISP.dist, w.left, w.right)
    w.addFx({
      type: 'cut',
      x: p.x,
      y: p.y,
      z: 30,
      x1,
      grow: WISP.cut,
      life: WISP.cut + 0.1,
      color: '#5ef0ff',
    })
  }
  if (t - i * per >= WISP.cut) {
    p.frame = 7
    return
  }
  p.frame = 6
  p.vx = (d * WISP.dist) / WISP.cut
  // a ghost every third frame, not every frame: two clear copies a cut that are soon gone read as
  // speed, six overlapping ones as a smear
  if (Math.round((t - i * per) * 60) % 3 === 0)
    w.addFx({
      type: 'after',
      x: p.x,
      y: p.y,
      z: 0,
      frame: p.sheet + ':6',
      dir: d,
      life: 0.16,
      color: '#5ef0ff',
      step: true,
    })
  procs.tigerStep(w, { t: p.t, x: p.x, y: p.y })
  for (const e of w.enemies) {
    if (!w.targetable(e) || k.hits.has(e)) continue
    if (Math.abs(e.x - p.x) < bodyW(e) + 22 && Math.abs(e.y - p.y) < (k.twin ? 29 : 20) && (e.z || 0) < 60) {
      k.hits.add(e)
      procs.wispHit(w, p, e, i, k.n)
    }
  }
  for (const s of w.shots)
    if (s.owner !== 'p' && Math.abs(s.x - p.x) < 26 && Math.abs(s.y - p.y) < 20) sweepShot(w, s)
}
