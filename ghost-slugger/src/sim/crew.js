// Specialists occupy different lanes from the brawlers. All attacks reserve
// the normal crowd tokens. Interrupting a wind-up cancels its projection.
import { festivalBrain, festivalTell, festivalStart, festivalAct } from './daljip.js'
import { folkTell, folkStart, folkBrain, folkAct } from './folk.js'
import { clamp, bodyW } from '../core/util.js'
import { inMelee, meleeBounds, inMark } from './marks.js'
import { ahead } from './path.js'

// The quiet stretch before the crowd at the door is a chase. The purse runs ahead of the batter, a
// little slower than her own run, weaving across the street and shedding a coin at a time; it waits
// for a batter who stops. Close in and it bolts, until its breath is gone. Every hit shakes a prize
// out (street-events.js looseChange) and leaves it limping, and at the end of the street it is off
// into the crowd. Speeds are shares of her run, distances px.
export const CHASE = {
  run: 0.84,
  bolt: 1.2,
  limp: 0.5,
  lead: 118, // it eases off past this, and stands and looks back at `wait`
  wait: 185,
  near: 54, // it bolts with her this close
  breath: 0.8, // seconds of bolting it has in it, half at a time
  coin: 1.2,
  worth: 3,
  exit: 150, // px of street left when it breaks for the door
  off: 1.8,
}
// Where two treasures wait up the road (street-loot.js roadStep) it is off sooner. The chase is
// shorter, so it is a little slower, tires sooner and drops faster: about the same purse.
export const SHORT = { ...CHASE, run: 0.8, breath: 0.3, coin: 0.72, exit: 960, off: 2.6 }
export const HER_RUN = 170
export function vanish(w, e) {
  e.gone = true
  w.addFx({ type: 'puff', x: e.x, y: e.y, z: 25, life: 0.3, color: '#ffe14d' })
}
function chaseBrain(w, e, dt, seek) {
  const C = w.belt.pairs ? SHORT : CHASE
  const p = w.player,
    own = HER_RUN * w.b.speed,
    gap = e.x - p.x,
    way = w.room.rest ? ahead(w) : { x: 1, y: 0 }
  const c = (e.chase ??= { breath: C.breath, coin: 0.5, bolt: 0, limp: 0, gifts: 0, t: 0 })
  c.t += dt
  if (c.gifts !== (e.gifts || 0)) {
    c.gifts = e.gifts
    c.limp = 1.4
  }
  c.limp = Math.max(0, c.limp - dt)
  c.bolt = Math.max(0, c.bolt - dt)
  // off for good once the street runs out, and never part of the crowd's fight
  const leaving = (c.off ||= !w.room.rest || (!way.y && w.room.end - w.cam.x < C.exit))
  // run past, it turns tail
  const lost = !way.y && gap < -16 && !c.limp
  if ((leaving && e.x > w.right - 12) || (!way.y && e.x < w.left + 6)) {
    vanish(w, e)
    return
  }
  let v = C.run
  if (lost && !leaving) v = -0.7
  else if (leaving) v = C.off
  else if (c.limp > 0) v = C.limp
  else {
    if (gap < C.near && c.breath > 0 && !c.bolt) {
      c.bolt = C.breath / 2
      c.breath -= c.bolt
      w.sfx('dodge')
      w.addFx({ type: 'dust', x: e.x - 8, y: e.y, life: 0.3 })
    }
    if (c.bolt > 0) v = C.bolt
    else v *= clamp((C.wait - gap) / (C.wait - C.lead), 0, 1)
  }
  v *= own
  const [lo, hi] = w.floor
  let ty = lo + (hi - lo) * (0.5 + 0.3 * Math.sin(c.t * 1.9))
  if (way.y) {
    // up or down the steps: it keeps to the far edge of the street, a few feet over from her
    ty = way.y > 0 ? hi - 6 : lo + 6
    if (!way.x) v = clamp((p.x + 46 - e.x) * 3, -120, 120)
  }
  if (Math.abs(v) < 20 && (!way.y || Math.abs(ty - e.y) < 6)) {
    // far enough: it stands and looks back at her
    e.vx = e.vy = 0
    e.dir = Math.sign(-gap) || -1
    e.frame = e.def.sprite[0]
    return
  }
  seek(w, e, e.x + Math.sign(v) * 60, ty, Math.max(60, Math.abs(v)) / e.speed)
  e.vx = v
  e.dir = v < -20 ? -1 : 1
  if (lost || leaving || c.bolt > 0) e.frame = e.def.sprite[3]
  else if (c.limp > 0) e.frame = e.def.sprite[2]
  c.coin -= dt
  if (c.coin > 0 || lost || !w.room.rest || !w.onScreen(e.x, 8)) return
  c.coin = C.coin
  w.drop(e.x - 10, e.y, 'coins')
  Object.assign(w.pickups.at(-1), { value: C.worth, vx: 0 })
}

export function crewBrain(w, e, dt, down, seek, startTell) {
  const p = w.player,
    role = e.def.ai
  const dx = Math.abs(e.x - p.x),
    dy = Math.abs(e.y - p.y),
    side = e.x < p.x ? -1 : 1
  const haste = e.howled > w.time
  const ready = e.cd <= 0 && !down
  const tryAttack = (kind, tell, token = 'melee') => {
    if (!ready || !w.takeToken(e, token)) return
    startTell(w, e, kind, tell)
    if (e.st !== 'tell') {
      w.releaseToken(e)
      return
    }
    e.vx = e.vy = 0
    e.hitDone = false
    if (e.def.daljip) return festivalTell(w, e)
    if (e.def.folk) return folkTell(w, e)
    if (kind === 'pike' || kind === 'blades' || kind === 'arrow' || kind === 'bite') {
      const len = kind === 'arrow' ? 280 : kind === 'blades' ? 76 : kind === 'pike' ? 96 : 56
      const lane = meleeBounds(e, len, kind === 'blades' ? 11 : kind === 'bite' ? 12 : 8, 0)
      e.aim = { kind: 'lane', ...lane, life: e.tell + 0.02, t: 0, source: e, attack: kind }
      w.hazards.push(e.aim)
    }
    if (kind === 'dive' || kind === 'talons') {
      const x = clamp(p.x + p.vx * 0.14, w.left + 6, w.right - 6)
      const duration = kind === 'dive' ? 0.38 : clamp(Math.hypot(e.x - x, e.y - p.y) / 420, 0.25, 0.5)
      e.aim = {
        kind: 'mark',
        x,
        y: p.y,
        r: kind === 'dive' ? 29 : 25,
        t: 0,
        life: e.tell + duration,
        travel: duration,
        source: e,
        attack: kind,
        landing: true,
        ox: e.x,
        oy: e.y,
      }
      w.hazards.push(e.aim)
      w.sfx(kind === 'dive' ? 'smoke' : 'windup', { dur: e.tell })
    }
    if (kind === 'spark' || kind === 'kick' || kind === 'parry') {
      const a = e.def.atk
      e.parried = false
      e.aim = {
        kind: 'lane',
        ...meleeBounds(e, a.range, a.depth, 0),
        life: e.tell,
        t: 0,
        source: e,
        attack: kind,
      }
      w.hazards.push(e.aim)
      if (kind === 'spark') w.sfx('windup', { dur: e.tell })
      if (kind === 'parry') w.sfx('clank')
    }
    if (kind === 'knife' || kind === 'spin' || kind === 'mitt') {
      const a = e.def.atk
      e.aim = {
        kind: 'lane',
        ...meleeBounds(e, kind === 'knife' ? 207 : a.range, a.depth, kind === 'spin' ? 22 : 0),
        life: e.tell + 0.02,
        t: 0,
        source: e,
        attack: kind,
      }
      w.hazards.push(e.aim)
      w.sfx(kind === 'spin' ? 'whirl' : 'windup', { dur: e.tell })
    }
    if (kind === 'case' || kind === 'broth') {
      e.aim = {
        kind: 'mark',
        x: clamp(e.x + e.dir * e.def.atk.range, w.left, w.right),
        y: e.y,
        r: kind === 'broth' ? 48 : 33,
        life: e.tell + 0.02,
        t: 0,
        source: e,
        attack: kind,
      }
      w.hazards.push(e.aim)
      w.sfx('foeswing', { pitch: 0.7 })
    }
    if (kind === 'clinch') {
      e.aim = { kind: 'lane', ...meleeBounds(e, 54, 13, 0), life: e.tell, t: 0, source: e, attack: kind }
      w.hazards.push(e.aim)
      w.sfx('roar')
    }
    if (kind === 'drum' || kind === 'prayer') {
      e.aim = {
        kind: 'mark',
        x: e.x,
        y: e.y,
        r: kind === 'drum' ? 64 : 122,
        t: 0,
        life: e.tell,
        source: e,
        attack: kind,
      }
      w.hazards.push(e.aim)
    }
    if (kind === 'arrow') w.sfx('windup', { dur: e.tell })
    if (kind === 'prayer') w.sfx('haste')
    if (kind === 'drum') w.sfx('stomp')
    if (kind === 'blades') w.sfx('cut', { n: 0 })
  }
  const line = (dist, pace, reach = 8) => {
    const tx = clamp(p.x + side * dist, w.left + 9, w.right - 9)
    const ty = ready ? p.y : clamp(p.y + (e.seed > 0.5 ? 1 : -1) * 18, w.floor[0], w.floor[1])
    seek(w, e, tx, ty, pace)
    return ready && dy <= reach
  }
  if (e.escortUntil > w.time && e.x > p.x && !w.landmark?.spent) {
    // Walk down the middle of the hill, leaving the pin on the upper
    // bank. A straight drive and a diagonal one now take different lines.
    seek(w, e, p.x + 31, clamp(e.escortY, ...w.floor), 1.16)
    return
  }
  if (e.rankUntil > w.time && e.x > p.x + 42) {
    // A two-deep screen in the opening market. The bow protects the
    // upper lane while the straw doll leads the polearm down the other.
    const row = clamp(p.y, w.floor[0] + 37, w.floor[1] - 18)
    if (e.rank === 2) {
      seek(w, e, p.x + 168, w.floor[0] + 12, 1.2)
      if (dy < 10 && dx < 249) {
        tryAttack('arrow', e.def.shot.tell, 'ranged')
        if (e.st === 'tell') e.rankUntil = 0
      }
    } else if (e.rank === 1) {
      seek(w, e, p.x + 107, row, 0.86)
    } else {
      seek(w, e, p.x + 26, row, 1.56)
    }
    return
  }
  if (e.def.daljip) return festivalBrain(w, e, ready, dx, dy, line, seek, tryAttack)
  if (e.def.folk) return folkBrain(w, e, ready, dx, dy, line, seek, tryAttack)
  if (role === 'courier') {
    if (w.room.rest || e.chase) return chaseBrain(w, e, dt, seek)
    if (!e.escape) {
      e.escape = w.time + 7.5
      e.turns = 0
      e.dir = 1
      e.nextY = w.floor[0] + 10
    }
    // Dash through the fight, scatter a prize on contact, then flee.
    // Escape does not count as a kill or hold the street closed.
    const leaving = w.time >= e.escape
    if (leaving && (e.x > w.right - 8 || w.time > e.escape + 3)) {
      e.gone = true
      w.addFx({ type: 'puff', x: e.x, y: e.y, z: 25, life: 0.3, color: '#ffe14d' })
      return
    }
    const right = leaving || e.turns % 2 === 0
    const dest = leaving ? w.right : right ? w.right - 16 : w.left + 16
    if (Math.abs(e.x - dest) < 12 && !leaving) {
      e.turns++
      e.nextY = e.turns % 2 ? w.floor[1] - 12 : w.floor[0] + 10
    }
    seek(w, e, dest, leaving ? e.y : e.nextY, 1.02)
    e.dir = right ? 1 : -1
    if (leaving) e.vx = e.speed * 1.65
    if (Math.abs(e.x - p.x) < 32) e.frame = e.def.sprite[2]
    else if (leaving) e.frame = e.def.sprite[3]
    return
  }
  if (role === 'fish') {
    if (line(119, dx < 66 ? 1.35 : 0.94, 8) && dx < 173) tryAttack('knife', e.def.atk.tell, 'ranged')
  } else if (role === 'chef') {
    if (line(52, 1.08, 16) && dx < 91) tryAttack('broth', e.def.atk.tell)
  } else if (role === 'spinner') {
    if (line(57, 1.08, 11) && dx < 90) tryAttack('spin', e.def.atk.tell)
  } else if (role === 'catcher') {
    // Set up behind a teammate in the batting lane, then close down
    // the player. Lone fielders never wait for a ball that cannot come.
    const waiting =
      e.t < 3.7 &&
      w.enemies.some(
        (other) =>
          other !== e &&
          !other.dead &&
          !other.ally &&
          Math.abs(other.y - p.y) < 16 &&
          Math.abs(other.x - p.x) < 87
      )
    const facing = line(waiting ? 108 : 34, waiting ? 1.3 : 1.14, 11)
    if (waiting && ready && facing) e.frame = e.def.sprite[2]
    if (facing && dx < 56) tryAttack('mitt', e.def.atk.tell)
  } else if (role === 'boxer' || role === 'porter' || role === 'leaper' || role === 'sentry') {
    const a = e.def.atk
    const [attack, standoff, reach] =
      role === 'boxer'
        ? ['spark', 54, 90]
        : role === 'porter'
          ? ['case', 31, 58]
          : role === 'leaper'
            ? ['kick', 76, 112]
            : ['parry', 34, 55]
    if (line(standoff, role === 'porter' ? 1.22 : 1.08, a.depth) && dx <= reach) tryAttack(attack, a.tell)
  } else if (role === 'diver' || role === 'swoop') {
    const bird = role === 'swoop'
    seek(w, e, p.x + side * (bird ? 124 : 78), clamp(p.y + (e.seed > 0.5 ? 21 : -21), ...w.floor), 1)
    if (bird) e.z = 13 + Math.sin(w.time * 7 + e.seed * 8) * 6
    if (ready && dx <= (bird ? 192 : 152)) tryAttack(bird ? 'talons' : 'dive', e.def.atk.tell)
  } else if (role === 'grappler') {
    if (line(29, 1.23, 11) && dx < 58) tryAttack('clinch', e.def.atk.tell)
  } else if (role === 'pike') {
    // Give ground behind the front line. Inside the point the shaft can
    // only shove, outside it the long forward step catches a stationary bat.
    if (line(67, dx < 35 ? 0.6 : 1.1) && dx <= 97) tryAttack('pike', dx < 29 ? 0.42 : 0.6)
  } else if (role === 'lancer') {
    if (line(138, 1.2, 11) && dx <= 260) tryAttack('lunge', e.def.lunge.tell)
  } else if (role === 'duelist') {
    // Approach diagonally and cut back across the same patch, with a real
    // gap after the return stroke. The second target is locked on the turn.
    if (line(38, 1.18, 10) && dx < 81) tryAttack('blades', e.def.atk.tell)
  } else if (role === 'spider') {
    if (line(24, 1.15, 11)) {
      if (dx < 54) tryAttack('bite', e.def.atk.tell)
      else if (dx > 75 && dx < 205) tryAttack('shot', e.def.shot.tell, 'ranged')
    }
  } else if (role === 'drummer') {
    if (line(46, 0.98, 18) && (dx < 64 || (!haste && e.t > 1.5))) tryAttack('drum', e.def.atk.tell)
  } else {
    const isShaman = role === 'shaman',
      rocket = role === 'rocketeer'
    if (
      isShaman &&
      !(e.prayer > w.time) &&
      w.enemies.some((o) => o !== e && !o.dead && !o.ally && !o.def.boss)
    ) {
      seek(w, e, p.x + side * 112, (w.floor[0] + w.floor[1]) / 2, 0.85)
      if (ready) tryAttack('prayer', 1.12, 'ranged')
      return
    }
    if (line(rocket ? 116 : 154, dx < 70 ? 1.24 : 0.82, rocket ? 62 : 9) && dx < 244)
      tryAttack(role === 'archer' ? 'arrow' : 'shot', e.def.shot.tell, 'ranged')
  }
}

const damage = (e, n) => Math.round(n * e.dmgMul)
export function crewStart(w, e) {
  e.frame = e.def.sprite[3]
  const kind = e.kind
  e.t = 0
  e.hitDone = false
  if (e.def.daljip) return festivalStart(w, e)
  if (e.def.folk) return folkStart(w, e)
  switch (kind) {
    case 'knife': {
      const x = e.x + e.dir * 17
      const end = clamp(w.player.x + e.dir * 43, w.left + 6, w.right - 6)
      const dist = clamp((end - x) * e.dir, 36, 180)
      w.shots.push({
        owner: 'e',
        kind: 'knife',
        x,
        y: e.y,
        z: 25,
        vx: e.dir * 208,
        vy: 0,
        vz: 0,
        r: 6,
        dmg: damage(e, e.def.atk.dmg),
        life: 2.15,
        turn: x + e.dir * dist,
        reflect: true,
        from: e,
        color: '#ffc373',
      })
      e.act = 0.23
      w.sfx('cut', { n: 0 })
      return true
    }
    case 'broth':
      spill(w, e, false)
      e.act = 0.33
      return true
    case 'spin':
      e.act = 0.92
      e.vx = e.dir * 157
      e.switched = false
      w.sfx('foeswing', { pitch: 0.8 })
      return true
    case 'mitt':
      e.act = 0.21
      e.vx = e.dir * 110
      w.sfx('foeswing', { pitch: 0.8 })
      return true
    case 'return':
      e.act = 0.31
      return true
    case 'dive':
    case 'talons':
      e.act = e.aim.travel
      e.hidden = kind === 'dive'
      e.aim.ox = e.x
      e.aim.oy = e.y
      w.sfx(kind === 'dive' ? 'smoke' : 'foxcut')
      return true
    case 'case': {
      const { x, y, r } = e.aim,
        p = w.player,
        a = e.def.atk
      e.act = 0.24
      w.sfx('slam')
      w.shake = Math.max(w.shake, 4)
      w.addFx({ type: 'ring', x, y, z: 1, flat: true, r, color: '#ffbf69', life: 0.22 })
      if (inMark(e.aim, p) && p.z < 12) w.hurt(damage(e, a.dmg), e, { dir: e.dir, kb: a.kb, down: true })
      return true
    }
    case 'spark':
    case 'kick':
    case 'parry':
      e.act = kind === 'kick' ? 0.43 : kind === 'spark' ? 0.25 : 0.18
      e.vx = e.dir * (kind === 'kick' ? 228 : kind === 'spark' ? 275 : e.parried ? 285 : 110)
      w.sfx(kind === 'kick' ? 'foeswing' : kind === 'spark' ? 'zap' : 'cut', { n: 0 })
      return true
    case 'clinch':
      e.vx = e.dir * 75
      e.act = 0.23
      w.sfx('foeswing', { pitch: 0.7 })
      return true
    case 'arrow': {
      const q = e.def.shot
      w.shots.push({
        owner: 'e',
        kind: 'arrow',
        x: e.x + e.dir * 24,
        y: e.y,
        z: 38,
        vx: e.dir * q.speed * (w.run.gate >= 9 ? 1.2 : 1),
        vy: 0,
        vz: 0,
        r: 4,
        dmg: damage(e, q.dmg),
        life: 2,
        reflect: true,
        from: e,
        color: '#ffcf3f',
      })
      w.sfx('shoot')
      e.act = 0.15
      break
    }
    case 'drum':
    case 'prayer': {
      const buff = kind === 'prayer'
      const color = buff ? '#7dffbf' : '#ffb052'
      w.sfx(buff ? 'shield' : 'stomp')
      for (const o of w.enemies) {
        if (o === e || o.dead || o.ally || o.def.boss || o.bounty || o.st === 'enter') continue
        if (Math.hypot(e.x - o.x, (e.y - o.y) * 1.6) > 130) continue
        if (buff) o.blessed = w.time + 5.5
        else o.howled = w.time + 3.2
        w.addFx({ type: 'ring', x: o.x, y: o.y, z: 26, color, life: 0.32, r: 24 })
      }
      if (buff) e.prayer = w.time + 6.5
      else {
        const p = w.player
        if (Math.hypot(p.x - e.x, (p.y - e.y) / 0.42) < 64 && p.z < 22)
          w.hurt(damage(e, 11), e, { kb: 170, down: true })
        w.shake = Math.max(w.shake, 4)
      }
      w.addFx({ type: 'ring', x: e.x, y: e.y, z: 2, flat: true, r: buff ? 122 : 64, color, life: 0.4 })
      e.act = 0.3
      break
    }
    case 'pike':
    case 'bite':
    case 'blades': {
      const sword = kind === 'blades'
      e.act = sword ? 0.22 : 0.15
      e.vx = e.dir * (sword ? 254 : kind === 'bite' ? 146 : 160)
      w.sfx(sword ? 'cut' : kind === 'bite' ? 'foxcut' : 'foeswing', { n: e.sub })
      break
    }
    default:
      return false
  }
  return true
}
export function crewAct(w, e) {
  if (e.def.daljip) return festivalAct(w, e)
  if (e.def.folk) return folkAct(w, e)
  if (e.kind === 'shot' || e.kind === 'lunge') return false
  const a = e.def.atk,
    sword = e.kind === 'blades'
  if (e.kind === 'dive' || e.kind === 'talons') {
    const h = e.aim,
      p = w.player
    const f = clamp(e.t / h.travel, 0, 1)
    e.x = h.ox + (h.x - h.ox) * f
    e.y = h.oy + (h.y - h.oy) * f
    e.vx = e.vy = 0
    if (e.kind === 'talons') {
      e.z = 48 * (1 - f)
      if (w.frames % 4 === 0)
        w.addFx({
          type: 'after',
          frame: e.frame,
          x: e.x,
          y: e.y,
          z: e.z,
          dir: e.dir,
          life: 0.13,
          color: '#85eaff',
        })
    } else if (w.frames % 3 === 0)
      w.addFx({ type: 'ring', x: e.x, y: e.y, z: 0, flat: true, r: 21, life: 0.23, color: '#51c9ef' })
    if (f < 1) return true
    e.hidden = false
    e.z = 0
    e.frame = e.def.sprite[3]
    h.gone = true
    w.sfx(e.kind === 'dive' ? 'stomp' : 'zap')
    const color = e.kind === 'talons' ? '#a893ff' : '#55e8ff'
    w.addFx({ type: 'ring', x: h.x, y: h.y, z: 2, flat: true, r: h.r, life: 0.25, color })
    for (let i = 0; i < 12; i++)
      w.addFx({
        type: 'chip',
        x: h.x,
        y: h.y,
        z: 6,
        life: 0.42,
        vx: w.fxr.range(-72, 72),
        vy: -w.fxr.range(46, 136),
        grav: 510,
        color,
      })
    if (p.z < 28 && inMark(h, p))
      w.hurt(damage(e, a.dmg), e, { dir: e.dir, kb: a.kb, down: e.kind === 'dive' })
    if (e.dead || e.st !== 'act') return true
  }
  if (e.kind === 'spark' || e.kind === 'kick' || e.kind === 'parry') {
    const p = w.player,
      kick = e.kind === 'kick',
      spark = e.kind === 'spark'
    if (kick) e.z = e.t < e.act ? Math.sin((e.t / e.act) * Math.PI) * 31 : 0
    if ((kick || spark || e.parried) && w.frames % 4 === 0)
      w.addFx({
        type: 'after',
        frame: e.frame,
        x: e.x,
        y: e.y,
        z: e.z,
        dir: e.dir,
        life: 0.16,
        color: spark ? '#48fff8' : e.parried ? '#ffbf3b' : '#b4ff65',
      })
    // The real fist/foot must reach the target. Its entire swept area
    // stays within the original projection, even after a shove.
    const reach = kick ? 22 : spark ? 28 : 40
    const dx = (p.x - e.x) * e.dir
    if (!e.hitDone && dx >= -6 && dx <= reach && p.z < (kick ? 44 : spark ? 18 : 31) && inMelee(e.aim, p)) {
      const n = a.dmg + (e.parried ? 4 : 0)
      if (w.hurt(damage(e, n), e, { dir: e.dir, kb: a.kb, down: kick || e.parried })) e.hitDone = true
    }
    if (kick && e.t >= e.act) w.addFx({ type: 'dust', x: e.x, y: e.y, life: 0.26 })
    if (e.dead || e.st !== 'act') return true
  }
  if (e.kind === 'spin' || e.kind === 'mitt') {
    const spin = e.kind === 'spin',
      p = w.player
    if (spin && e.t > 0.46 && !e.switched) {
      e.switched = true
      e.vx = -e.dir * 157
      w.sfx('cut', { n: 1 })
    }
    if (spin && w.frames % 5 === 0) w.addFx({ type: 'dust', x: e.x, y: e.y, z: 2, life: 0.2 })
    const check = spin ? Math.abs(e.x - p.x) < 28 : (p.x - e.x) * e.dir >= -5 && (p.x - e.x) * e.dir < 34
    if (!e.hitDone && check && p.z < (spin ? 19 : 32) && inMelee(e.aim, p)) {
      if (w.hurt(damage(e, a.dmg), e, { dir: Math.sign(p.x - e.x) || e.dir, kb: a.kb })) e.hitDone = true
    }
  }
  if (e.kind === 'clinch') {
    const p = w.player
    if (e.t >= 0.14) e.vx = 0
    if (p.z < 8 && !e.hitDone && inMelee(e.aim, p)) {
      const hit = w.hurt(damage(e, a.dmg), e, { dir: e.dir, kb: 0 })
      if (hit) e.hitDone = true
      if (hit === true && !e.dead && e.st === 'act' && p.st === 'hurt' && !p.dying) {
        w.sfx('grab')
        p.st = 'clinch'
        p.captor = e
        p.inv = 0.08
        p.t = 0
        e.vx = 0
        e.act = e.t + 0.66
      }
    }
  }
  if (e.st !== 'act' || e.dead) return true
  if (e.kind === 'pike' || sword || e.kind === 'bite') {
    const p = w.player
    if (
      !e.hitDone &&
      p.z < (e.kind === 'bite' ? 16 : 32) &&
      inMelee(meleeBounds(e, a.range, a.depth, 0), p)
    ) {
      const n = sword && e.sub ? 11 : e.kind === 'pike' && Math.abs(p.x - e.x) < 26 ? 6 : a.dmg
      if (w.hurt(damage(e, n), e, { dir: e.dir, kb: a.kb, down: sword && e.sub > 0 })) e.hitDone = true
    }
  }
  if (e.st !== 'act' || e.dead) return true
  if (e.t >= e.act) {
    e.vx = e.vy = 0
    e.t = 0
    if (sword && !e.sub) {
      e.sub = 1
      e.dir = Math.sign(w.player.x - e.x) || -e.dir
      e.st = 'tell'
      e.tell = 0.34
      e.aim = { kind: 'lane', ...meleeBounds(e, 76, 11, 0), life: e.tell, t: 0, source: e, attack: e.kind }
      w.hazards.push(e.aim)
    } else {
      e.st = 'rec'
      e.rec = a?.rec ?? 0.65
      e.recFrame =
        e.kind === 'spin' ? e.def.hit[1] : e.def.rise && e.kind === 'kick' ? e.def.sprite[2] : undefined
    }
  }
  return true
}

// Knock the pot back before the pour. Its contents land behind the
// cook and the hot patch will now launch pursuers instead of the player.
export function spill(w, e, friendly) {
  const x = friendly ? clamp(e.x - e.dir * 26, w.left, w.right) : e.aim.x
  const y = friendly ? e.y : e.aim.y
  const r = friendly ? 65 : e.aim.r
  w.hazards.push({
    kind: 'soup',
    x,
    y,
    r,
    t: 0,
    life: 1.46,
    from: e,
    dmg: damage(e, e.def.atk.dmg),
    friendly,
    hits: new Set(),
  })
  w.sfx('steam')
  if (friendly) w.run.count('spills')
  for (let i = 0; i < 12; i++)
    w.addFx({
      type: 'chip',
      x,
      y,
      z: 11,
      life: 0.42,
      grav: 440,
      vx: w.fxr.range(-97, 97),
      vy: w.fxr.range(-97, -42),
      color: i % 2 ? '#ffa028' : '#ff5030',
    })
}

// Two-pass separation after all AIs have moved. Adjust idle feet first,
// never drag a telegraph, a launched body, a victim or a boss off its mark.
export function spreadCrowd(w) {
  const actors = w.enemies.filter(
    (e) =>
      !e.dead &&
      !e.ally &&
      e.st !== 'enter' &&
      e.st !== 'down' &&
      e.st !== 'air' &&
      e.st !== 'grabbed' &&
      !e.hidden &&
      e.z < 6
  )
  const mobile = (e) => !e.bounty && !e.def.boss && (e.st === 'move' || e.st === 'rec')
  const pace = Math.min(1, (w.edt ?? 1 / 60) * 60)
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < actors.length; i++)
      for (let j = i + 1; j < actors.length; j++) {
        const a = actors[i],
          b = actors[j],
          dx = a.x - b.x,
          dy = a.y - b.y
        const gap = Math.max(32, bodyW(a) + bodyW(b) + 11)
        if (Math.abs(dx) >= gap || Math.abs(dy) >= 17) continue
        const ma = mobile(a),
          mb = mobile(b)
        if (!ma && !mb) continue
        const s = Math.sign(dx) || 1,
          t = Math.sign(dy) || 1
        // When only one foot can move, it does more of the work. Do not
        // let separation be the only animation running at full speed in slo-mo.
        const push = pace * (ma && mb ? 0.66 : 0.96)
        const shift = push * Math.min(1, (gap - Math.abs(dx)) * 0.16),
          drift = push * Math.min(0.61, (17 - Math.abs(dy)) * 0.12)
        if (ma) {
          a.x = clamp(a.x + s * shift, w.left, w.right)
          a.y = clamp(a.y + t * drift, w.floor[0], w.floor[1])
        }
        if (mb) {
          b.x = clamp(b.x - s * shift, w.left, w.right)
          b.y = clamp(b.y - t * drift, w.floor[0], w.floor[1])
        }
      }
}
