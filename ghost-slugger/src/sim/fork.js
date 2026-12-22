import { SP_UNIT } from '../data/spirit.js'
import { Rng, VW } from '../core/util.js'
import { SEAMS, SEAM_IDS, MAX_SEAM } from '../data/seams.js'
import { ALLEYS } from '../data/night.js'
import { MIDDLE } from './passage.js'
import { forkOpen } from './teach.js'

export function firstBall(seed) {
  const first = new Rng(seed ^ 0x7365616d).pick(SEAM_IDS)
  return { first, levels: { [first]: 1 }, roads: Array(ALLEYS.length).fill(null) }
}

// One colour to each door. Prefer one new thread and a chance to
// strengthen something the player already likes. Never display a
// challenge for a level already at its ceiling. 1 + 5*2 = 11 before
// the last fork, so at least two of the five schools remain available.
export function offers(run) {
  const v = run.stitches.levels
  const rng = new Rng(run.seed ^ Math.imul(run.stage + 7, 0x4d107c51))
  const available = rng.shuffle(SEAM_IDS.filter((id) => !(v[id] >= MAX_SEAM)))
  const old = available.filter((id) => v[id])
  const fresh = available.filter((id) => !v[id])
  const gold = available.filter((id) => !(v[id] >= MAX_SEAM - 1))
  const up = gold.find((id) => v[id] && fresh.length && rng.chance(0.5)) ?? gold[0] ?? available[0]
  const down = (v[up] ? fresh : old).find((id) => id !== up) ?? available.find((id) => id !== up)
  return { up, down }
}
export function beforeFork(w) {
  return !!(
    forkOpen(w.run, w.stage) &&
    w.belt?.edition >= 7 &&
    w.run.stitches &&
    !!w.blocks[w.room.index + 1]?.alley &&
    !w.run.stitches.roads[w.stage]
  )
}
// A run's first fork has two new signs to read: they come up further out, the street rolls at a
// running pace under them (sim/street.js updateCamera), and the seam waits READ seconds where the
// block is too short for that. She runs on meanwhile. Later forks are quick.
const READ = 2.2
export const firstFork = (w) => !!w.run.stitches && !w.run.stitches.roads.some(Boolean)
export const signDistance = (w) => (firstFork(w) ? 520 : 290)
export function unveilFork(w) {
  if (!beforeFork(w) || w.belt.fork) return
  w.belt.fork = { ...offers(w.run), since: w.time }
  placeSigns(w)
  w.sfx('chime')
}
// The signs stand on the open side of the view (view/ball.js signpost) and stay there while they
// are read. They change sides only when the slugger is about to run into them, and never once the
// view has reached the seam: the road is being taken.
export function placeSigns(w) {
  const f = w.belt.fork
  if (!f) return
  const at = w.player.x - w.cam.x
  if (f.right == null) f.right = at <= VW * 0.5
  else if (w.cam.x < w.room.end - 1) f.right = f.right ? at <= VW * 0.64 : at < VW * 0.37
}
// The midpoint belongs to the easy street. A runner can change lanes
// right up to the seam, without aiming a stick at a menu or stopping.
export const upperLane = (w) => w.player.y < w.cam.y + MIDDLE - 3
// A throw can carry the camera all the way to the next block. Keep
// the fight live, but don't let the thrower pick an alley for the runner.
// A held turn gets up to one stride to cross the middle. As soon as the
// indicated row agrees with the feet (or the stick centres), go on.
export function forkReady(w) {
  const sign = w.belt.fork
  if (!sign) return true
  const p = w.player
  if (['clinch', 'hurt', 'knock', 'down', 'getup'].includes(p.st)) {
    sign.turnUntil = null
    return false
  }
  if (firstFork(w) && w.time - sign.since < READ) return false
  if (!p.inp.y || p.inp.y < 0 === upperLane(w)) return true
  sign.turnUntil ??= w.time + 1.15
  return w.time >= sign.turnUntil
}
// The rest stop gives back 40% of what is missing, never less than a
// snack. A full bar takes one SP stock instead. The sign shows the result.
const REST_MIN = 18,
  REST_SHARE = 0.4
const restAmount = (w) =>
  w.player.hp >= w.b.maxHp ? 0 : Math.max(REST_MIN, Math.round((w.b.maxHp - w.player.hp) * REST_SHARE))
export function restHeal(w) {
  const missing = Math.max(0, w.b.maxHp - w.player.hp)
  return Math.min(missing, Math.round(restAmount(w) * w.b.healMul))
}
// Crown points rise street by street: 10,000 on the first, 60,000 on the
// last. The star relic multiplies them like any score. They go on the
// table only: a crown never counts toward an EXTEND.
export const crownPoints = (stage) => 10000 * (stage + 1)
export const crownPay = (w) => Math.round(crownPoints(w.stage) * w.b.scoreMul)
// Both doors at a glance: the level each power reaches, what the crown
// adds on top and the rest stop's heal at this moment.
export function stakes(w) {
  const f = w.belt?.fork
  if (!f) return null
  const v = w.run.stitches.levels
  const up = (v[f.up] || 0) + 1,
    down = (v[f.down] || 0) + 1
  const heal = restHeal(w)
  return {
    up: {
      id: f.up,
      lv: up,
      crown: Math.min(MAX_SEAM, up + 1),
      sp: +(up >= MAX_SEAM),
      score: crownPay(w),
    },
    down: { id: f.down, lv: down, heal, sp: +!heal },
  }
}
export function chooseRoad(w) {
  const b = w.belt
  if (!b.fork || !beforeFork(w)) return false
  const up = upperLane(w)
  const id = up ? b.fork.up : b.fork.down
  const ball = w.run.stitches
  // gain: levels this alley added that a thief can still take back
  const choice = { up, id, bonus: false, gain: 1 }
  ball.roads[w.stage] = choice
  ball.levels[id] = (ball.levels[id] || 0) + 1
  b.fork = null
  w.run.count(up ? 'goldRoad' : 'restRoad')
  if (!up) {
    const n = restAmount(w)
    if (n) w.heal(n)
    else w.spirit(SP_UNIT, true)
  }
  return true
}

function notice(w, road, text) {
  const def = SEAMS[road.id]
  const lv = w.run.stitches.levels[road.id]
  w.belt.receipt = {
    text: text + '  ' + def.name + (lv === 3 ? ' 각성' : ' LV' + lv),
    color: def.color,
    t: w.time,
    life: 2.6,
  }
  w.sfx(lv === 3 ? 'extend' : 'power')
}
export function roadPrize(w) {
  const road = w.run.stitches.roads[w.stage]
  notice(w, road, road.up ? 'CROWN HUNT' : 'REST')
  // First clean contact in a new alley gets a live demonstration.
  w.belt.pulse = undefined
  w.belt.lastPitchAt = 0
  if (road.up) w.belt.hunt = { target: null, until: null }
}
export const HUNT_TIME = 6
export function goldTarget(w, e) {
  const hunt = w.belt.hunt
  if (!hunt || hunt.target) return
  hunt.target = e
  e.speed *= 1.15
  e.scale = (e.scale || 1) * 1.08
}
export function winGold(w) {
  const b = w.belt
  const hunt = b.hunt
  if (!hunt) return
  const road = w.run.stitches.roads[w.stage]
  ceaseFire(w)
  if (road.bonus) return
  road.bonus = true
  w.run.count('goldWon')
  const levels = w.run.stitches.levels
  if (levels[road.id] < MAX_SEAM) {
    levels[road.id]++
    road.gain = (road.gain ?? 1) + 1
  } else w.spirit(SP_UNIT, true)
  notice(w, road, 'CROWN')
  const points = crownPay(w)
  w.run.addScore(points, { ext: false })
  const a = hunt.target || w.player
  w.pop(a.x, a.y - 64, '+' + points.toLocaleString('en-US'), '#ffe96c', { big: true })
  w.addFx({ type: 'ring', x: a.x, y: a.y, z: 33, r: 49, life: 0.37, color: '#ffe96c' })
  w.sfx('goldCrown')
}
export function huntStep(w) {
  const b = w.belt,
    hunt = b.hunt
  if (!hunt) return
  // Cutting off the gate before the crown even steps out, or turning
  // the very same boulder against it, is a valid way to win the bet.
  if (b.bypass && w.blocks[b.index]?.alley) return winGold(w)
  const e = hunt.target
  if (!e) return
  if (e.dead) return winGold(w)
  if (hunt.until == null && w.targetable(e) && w.onScreen(e.x)) hunt.until = w.time + HUNT_TIME
  if (e.gone || (hunt.until != null && w.time >= hunt.until)) {
    ceaseFire(w)
    w.run.count('goldMiss')
    b.receipt = { text: 'CROWN LOST', color: '#ffb17a', t: w.time, life: 1.35 }
    return
  }
  if (hunt.until != null && !w.player.dying && w.player.hp > 0) castCoin(w, hunt)
}

function ceaseFire(w) {
  const h = w.belt.hunt
  for (const s of w.shots) if (s.from === h.target && s.kind === 'yeop' && s.owner === 'e') s.gone = true
  w.belt.hunt = null
}

// The carrier's crown casts one coin from the outer edge. The red lane
// is fixed three quarters of a second in advance, never led after that.
// Step aside, or bat the coin back for a clean win at any enemy HP.
export const COIN_TELL = 0.76
function castCoin(w, h) {
  if (h.spent || w.time < h.until - HUNT_TIME + 0.97) return
  const p = w.player
  if (!h.aim) {
    // The summons does not compete with a volley already crossing the lane.
    if (w.shots.some((s) => !s.gone && s.owner === 'e' && Math.abs(s.y - p.y) < 17)) return
    if (h.until - w.time < 2.42) return
    h.aim = { dir: p.x < w.midX ? -1 : 1, y: p.y, fire: w.time + COIN_TELL }
    w.sfx('warn')
    return
  }
  const mark = h.aim
  if (w.time < mark.fire) return
  const x = coinEdge(w, mark)
  h.aim = null
  h.spent = true
  if (Math.abs(p.x - x) < 60 || mark.y < w.floor[0] - 1 || mark.y > w.floor[1] + 1) return
  w.shots.push({
    from: h.target,
    owner: 'e',
    kind: 'yeop',
    x,
    y: mark.y,
    z: 33,
    vx: mark.dir * (182 + 6 * w.stage),
    vy: 0,
    vz: 0,
    r: 7,
    dmg: 7 + w.stage,
    life: 2.45,
    reflect: true,
    color: '#ffd44f',
  })
  w.sfx('shoot')
  w.run.count('crownCoins')
}
export const coinEdge = (w, mark) => w.cam.x + (mark.dir > 0 ? 14 : VW - 14)
