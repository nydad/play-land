// LOADED: fire, lightning and spirits never finish a street regular. The hit that would have leaves
// it glowing on its feet for a moment, and whatever really touches it next (the bat, a flying body,
// a returned ball, a SPECIAL, a thrown thing) sends it off as a clean line drive. Left alone, it
// falls to ash where it stands. So a charm sets the shot up and the bat always gets to hit it.
import { procMul } from '../data/charms.js'
import { STAGE_SCALE } from '../data/enemies.js'

// seconds one stays lit; the glow beats faster over the last LOAD_LATE of them (view/loaded.js)
export const LOAD_TIME = 1.6
export const LOAD_LATE = 0.6
// the line drive, and the weight it lands on the next body with (procs.js flyHit)
const SEND = [420, 190]
const SEND_POWER = 30
// frames within which a second one sent off is the same row: a note higher, and no freeze of its own
const ROW = 26

// Everyone on the street but a boss, its lieutenants and an arena's crowd
export const regular = (w, e) => !!w.belt && !w.arena && !e.def.boss && !e.bounty
// a charm's own hit, or the ball's fire, lightning and echo, which look the same: no body behind it
export const charmHit = (info) =>
  info.kind === 'proc' && !!(info.school || info.zap || info.burnTick || info.loads)

// The bat grows with the streets (data/charms.js procMul), and so does what it throws: her swings, a
// throw, and a body she sent into another or into the wall. Two grow by all of their HP: a HOME RUN
// and the body of a lit one. Each is worth on the last street what it was on the first.
const HERS = new Set(['bat', 'charge', 'air', 'throw'])
export function batGrow(w, e, info) {
  if (!regular(w, e)) return 1
  if ((info.homer && info.kind === 'charge') || info.litBody) return STAGE_SCALE[Math.min(5, w.stage)].hp
  return HERS.has(info.kind) || info.body || info.wall ? procMul(w.stage) : 1
}

// A charm's hit has taken the last of its life: light it. False for a body already flying off the
// bat, which the fire may finish on the way: that one has been hit.
export function load(w, e, info) {
  if (e.st === 'air' && e.fly) return false
  w.stats.damage += Math.max(0, e.hp - 1)
  e.hp = 1
  e.loaded = LOAD_TIME
  e.loadC = info.school || (info.burnTick ? 'fire' : info.zap ? 'thunder' : 'soul')
  w.releaseToken(e)
  e.hidden = e.hop = false
  e.juggle = e.owed = 0
  // it holds nothing up against the bat now
  if (e.def.shield) {
    e.guardBroken = true
    e.guardT = w.time + LOAD_TIME + 1
  }
  if (e.st !== 'grabbed') {
    e.vx = e.vy = 0
    // off the floor or out of its own leap it lands on its feet, where a level swing meets it
    if (e.st === 'down') {
      e.st = 'air'
      e.z = 1
      e.vz = 150
    } else if (e.st === 'air' || e.z > 0) {
      e.st = 'air'
      e.vz = Math.min(0, e.vz || 0)
    } else stand(e)
  }
  w.run.count('loaded')
  w.sfx('loaded')
  w.addFx({ type: 'loaded', x: e.x, y: e.y, z: (e.z || 0) + e.def.h * 0.5, school: e.loadC, life: 0.22 })
  return true
}
function stand(e) {
  e.st = 'hurt'
  e.t = 0
  e.stun = LOAD_TIME * 2
}
// back on the floor, still lit (enemy.js airStep)
export function landLoaded(e) {
  e.z = e.vz = e.vx = e.vy = 0
  e.fly = null
  e.landT = 0.05
  stand(e)
}
// One frame of being lit. The clock holds while she has it in her hands. True once it has gone.
export function loadedStep(w, e, dt) {
  if (e.st === 'grabbed') return false
  e.loaded = Math.max(0.001, e.loaded - dt)
  if (e.st === 'air') return false
  if (e.st !== 'hurt') stand(e)
  if (e.loaded > 0.001) return false
  w.run.count('ashes')
  w.kill(e, { kind: 'proc', proc: true, ash: true, dir: 0 })
  return true
}

// Something real has touched a lit one: the same hit, turned into the line drive.
export function sendOff(w, e, info) {
  const throwing = info.kind === 'throw'
  const far = Math.abs(info.launch?.[0] || 0) >= SEND[0] - 40
  const row = w.frames - (w.sentAt ?? -99) < ROW
  w.sentN = row ? (w.sentN || 0) + 1 : 0
  w.sentAt = w.frames
  e.loaded = 0
  e.juggle = 0
  w.run.count('sent')
  w.addFx({
    type: 'loaded',
    x: e.x,
    y: e.y,
    z: (e.z || 0) + e.def.h * 0.5,
    school: e.loadC,
    sent: true,
    life: 0.24,
  })
  // a throw keeps its own arc
  return {
    ...info,
    sent: true,
    row: w.sentN,
    breaks: true,
    spike: false,
    launch: throwing || far ? info.launch : SEND,
  }
}
// what the body carries into the next one
export const sentPower = (dmg) => Math.max(SEND_POWER, dmg)
