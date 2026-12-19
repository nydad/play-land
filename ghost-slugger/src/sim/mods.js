// FIGHT room modifiers (run.js MODS). The map shows which a node has before you pick it.
//   horde     the stage's whole pool at 0.6 HP, twice as many, the waves overlapping (one heavy
//             a wave from STAGE 4)
//   siege     three waves; a street stall stands in the room; about half of whoever can swing goes for it
//             instead of you. Hit one and it turns on you. The stall standing at the end pays.
//   blackout  the lights are out: the view draws only a pool round you, eyes and tells (view)
//   timed     a par clock: clear inside it for the bonus
import { clamp } from '../core/util.js'

export const MOD_PTS = { horde: 3000, siege: 5000, blackout: 3000, timed: 5000 }
export const STALL_HP = 14

export function setupMod(w) {
  w.mod = w.room.mod || null
  w.hordeKO = 0
  if (w.mod === 'siege') {
    // the stall: the middle of the first screen, at the back of the floor
    w.stall = {
      x: Math.round(w.cam.x + 200),
      y: Math.round(w.floor[0] + 10),
      hp: STALL_HP,
      max: STALL_HP,
      w: 22,
      shake: 0,
      hitT: -9,
    }
  }
}

// a raider's swing lands on the stall
export function hitStall(w, e) {
  const k = w.stall
  if (!k || k.hp <= 0) return
  k.hp = Math.max(0, k.hp - (e.def.heavy ? 2 : 1))
  k.shake = 0.2
  k.hitT = w.time
  w.sfx('break')
  w.addFx({ type: 'spark', x: k.x - e.dir * 10, y: k.y, z: 20, life: 0.18, color: '#ffcf3f', size: 8 })
  for (let i = 0; i < 3; i++)
    w.addFx({
      type: 'chip',
      x: k.x,
      y: k.y,
      z: 18,
      vx: w.fxr.range(-80, 80),
      vy: w.fxr.range(-120, -40),
      grav: 400,
      life: 0.5,
      color: i % 2 ? '#ff8a3d' : '#c98a4a',
    })
  if (k.hp > 0) return
  // down: the raiders go back to being ordinary trouble
  w.sfx('boom')
  w.kick(1, 5, 8)
  w.pop(k.x, k.y - 50, 'STALL LOST', '#ff4a5a', { big: true })
  for (const o of w.enemies) o.raid = false
}

export function updateMod(w, dt) {
  const k = w.stall
  if (k) k.shake = Math.max(0, k.shake - dt)
}

// is the stall where a raider standing at x could reach it
export function stallInReach(w, e, range) {
  const k = w.stall
  if (!k || k.hp <= 0) return false
  const dx = (k.x - e.x) * e.dir
  return dx > -4 && dx < range + k.w && Math.abs(k.y - e.y) <= 10
}
// where a raider stands to swing at the stall
export function raidSpot(w, e) {
  const k = w.stall
  const s = e.x < k.x ? -1 : 1
  return [clamp(k.x + s * (k.w + e.def.atk.range * 0.6), w.left + 10, w.right - 10), k.y]
}

// on CLEAR: what the modifier paid, as a line for the pop (null if it did not hold)
export function modResult(w) {
  const m = w.mod
  if (!m) return null
  if (m === 'siege') {
    if (!w.stall || w.stall.hp <= 0) return null
    // NIGHT WATCH: a late stall kept without a scratch (data/feats.js)
    if (w.stall.hp >= w.stall.max && w.room.stage >= 3) w.run.feat('watch')
    for (let i = 0; i < 4; i++) w.drop(w.stall.x + (i - 1.5) * 9, w.stall.y + 6, 'coins')
    w.drop(w.stall.x, w.stall.y + 8, 'rice')
    return 'STALL SAVED'
  }
  if (m === 'timed' && w.time > (w.room.par || 0)) return null
  return { horde: 'HORDE CLEAR', blackout: 'LIGHTS ON', timed: 'IN TIME' }[m]
}
