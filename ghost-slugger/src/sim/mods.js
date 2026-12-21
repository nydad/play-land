// FIGHT room modifiers (run.js MODS). The map shows which a node has before you pick it.
//   horde     the stage's whole pool at 0.6 HP, twice as many, the waves overlapping (one heavy
//             a wave from STAGE 4)
//   siege     three waves; a street stall stands in the room; about half of whoever can swing goes for it
//             instead of you. Hit one and it turns on you. The stall standing at the end pays.
//   blackout  the lights are out: the view draws only a pool round you, eyes and tells (view)
//   timed     a par clock: clear inside it for the bonus
//   lastcar   STAGE 3 only: three train cars in a row and the view rolls through them by itself.
//             The walls ride with the view, so nobody (her included) is ever left off screen; the
//             riders step out of the doors, drop from the racks or come down the aisle ahead. One
//             wave a car. Pays like TIME ATTACK: clear before the doors close (the par)
import { clamp, approach, W, H, VW, VH } from '../core/util.js'

export const MOD_PTS = { horde: 3000, siege: 5000, blackout: 3000, timed: 5000, lastcar: 5000 }
export const STALL_HP = 14

// speed: the roll while anyone is up (a slow walk); rush: while nobody is, so an empty car never
// drags. cue: how long the GO arrow shows once it starts.
export const LASTCAR = { plate: 'sideways2', cars: 3, intro: 1.8, speed: 30, rush: 84, cue: 1.2 }
// the sideways2 plate has a pair of doors 33 in from either end of each car
const DOOR = 33
// as world.js LEFT: her sprite reaches 25-29 either side of her feet
const WALL = 22

// the roll at its slow pace for part of the way, plus the riders' worth
export function lastCarPar(room, stage) {
  const roll = (LASTCAR.cars * W - VW) / LASTCAR.speed
  return Math.round(roll * 0.45 + room.cost * (0.6 + stage * 0.05) + LASTCAR.intro + 1)
}

export function setupMod(w) {
  w.mod = w.room.mod || null
  w.hordeKO = 0
  if (w.room.cars) {
    const len = w.room.cars.length * W
    w.strip = { len, end: len - VW, x: 0, v: 0, cue: 0, clack: 0, on: false }
    w.cam.x = 0
    w.left = WALL
    w.right = VW - WALL
    w.say('LAST CAR', '#9dff6a', '문이 닫힙니다', LASTCAR.intro)
    w.sfx('chime')
  }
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

// LAST CAR's camera, in place of the follow camera: it rolls while the fight is on and she is up,
// slow while anyone stands, fast while nobody does, and stops at the last car. The walls move with it.
export function rollStrip(w, dt) {
  const k = w.strip,
    c = w.cam,
    p = w.player
  c.y = H - VH
  const down = p.st === 'dead' || p.dying
  const go = w.phase === 'fight' && !down && k.x < k.end
  if (go && !k.on) {
    // the start: a horn, a lurch and the GO arrow
    k.on = true
    k.cue = LASTCAR.cue
    w.sfx('horn')
    w.kick(1, 3, 8)
  }
  k.cue = Math.max(0, k.cue - dt)
  const busy = w.enemies.some((e) => !e.dead && !e.ally && e.st !== 'enter')
  k.v = approach(k.v, go ? (busy ? LASTCAR.speed : LASTCAR.rush) : 0, 90 * dt)
  const dx = Math.min(k.end - k.x, k.v * dt)
  k.x += dx
  // a rail joint every 96 units: a one-unit jolt
  k.clack += dx
  if (k.clack >= 96) {
    k.clack -= 96
    w.kick(1, 1, 3)
  }
  c.x = k.x
  w.left = c.x + WALL
  w.right = c.x + VW - WALL
  // the back wall pushes her along; she is never left behind or run ahead of the view
  p.x = clamp(p.x, w.left, w.right)
  // coins and food the wall passes come to her instead of being lost
  for (const pk of w.pickups) if (pk.x < c.x + 12) pk.magnet = true
}
// the next car's wave comes when the view reaches it, not when the floor thins
export function stripDue(w) {
  const k = w.strip
  return k.x >= ((w.wave + 1) / w.room.waves.length) * k.end - 1
}
// the door nearest x inside the view and off her, or null (the rider drops from the rack instead)
export function doorX(w, x) {
  const c = w.cam
  let best = null
  for (let i = 0; i <= w.room.cars.length; i++)
    for (const d of [i * W - DOOR, i * W + DOOR]) {
      if (d < c.x + 30 || d > c.x + VW - 30 || Math.abs(d - w.player.x) < 44) continue
      if (best == null || Math.abs(d - x) < Math.abs(best - x)) best = d
    }
  return best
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
  // a raider's swing reaches 44 at most (enemy.js actStep), so a long-armed one still walks up
  return [clamp(k.x + s * (k.w + Math.min(e.def.atk.range, 44) * 0.6), w.left + 10, w.right - 10), k.y]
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
  if ((m === 'timed' || m === 'lastcar') && w.time > (w.room.par || 0)) return null
  return { horde: 'HORDE CLEAR', blackout: 'LIGHTS ON', timed: 'IN TIME', lastcar: 'ALL ABOARD' }[m]
}
